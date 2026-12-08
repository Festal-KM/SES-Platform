// packages/db/src/gate-target.ts
// 🔴 ゲートの対象を DB から読み、`GateInput`（docs/05 §11.3）に組み立てる。T-07-06。
//
// ============================================================================
// 🔴 「何を検査するか」をここで決める（ゲート本体に分岐を持たせない）
// ============================================================================
// 品質ゲートは `forbiddenTerms` と `knownPii` しか見ない。**「その公開範囲で出してはならないか」を
// 判断するのは本ファイルだけ**である。たとえば提案先へ提示する単価（`Proposal.offeredUnitPrice`）は
// 出してよく、案件の内部単価（`Project.internalUnitPrice`）は出してはならない —— この区別を
// ゲート側に持たせると、対象種別が増えるたびに判定が分岐し、どこかで必ず取りこぼす。
//
// ============================================================================
// 🔴 既知値は「欠けたら漏れる」ものである（docs/05 §7.13 ②-2）
// ============================================================================
// `mask()` の既知値置換（主）が拾えなかった表記は、パターン検出（補助）では拾えない
// （氏名に形の手掛かりが無いため）。機械的 PII 検出（§11.4）も同じ集合を使うので、
// **表記が 1 つ欠けると LLM への送信とゲートの検査の両方が同時に漏れる。**
// したがって台帳が持つ氏名の表記は**全部**渡す。
// ⚠️ 現在の `engineers` は氏名の列が `display_name` の 1 本だけである（docs/05 §3.4）。
//    カナ・ローマ字の列を足したら、**migration 20260918000000 の `GRANT` の列 / 2 関数の
//    `RETURNS TABLE` / `gate-engineer-facts.ts` の写像の 3 箇所に必ず足すこと**
//    （足し忘れがそのまま漏れになる。docs/05 §11.14 ⑥-4）。
//
// ============================================================================
// 🔴 台帳（`engineers` / `engineer_skills`）は `readGateEngineerFacts` の 1 経路で読む（docs/05 §11.14）
// ============================================================================
// `gate.run` はジョブのホスト文脈で走るため、C3 OWNER_SCOPED の台帳はパートナー所有行が見えない。
// **ホスト所属・パートナー所属で経路を分岐しない** —— 所有で経路が変わる実装は片方だけが古くなる。
// 提案の台帳由来の事実（PII 層の既知値 5 列 + 整合層の裏付け 3 列）は、`app_gate_probe` の
// SECURITY DEFINER 2 関数（鍵は `proposal_id`。`state='GATE_RUNNING'` の間だけ 1 人分）を
// `packages/db/src/gate-engineer-facts.ts` 経由で読む。本ファイルに `tx.engineer.*` /
// `tx.engineerSkill.*` のデリゲート参照を**復活させない**（`tests/static/gate-engineer-facts-single-path.test.ts`）。

import { Prisma } from '@prisma/client';
import { projectPublicContent } from './project-public-content.js';
import {
  frozenCareersToInspectionText,
  hasInspectableText,
  type FrozenCareer,
  type GateInput,
  type GateTargetType,
  type ProjectRequirementFacts,
  type SnapshotSkillFacts,
} from '@ses/domain';
import type { SystemTenantCtx } from './context.js';
import { readProjectRequirementTexts } from './gate-content-hash.js';
import { readGateEngineerFacts } from './gate-engineer-facts.js';
import { readProjectPublishRequest } from './project-publish.js';
import { runInTenantTransaction } from './with-tenant.js';

/**
 * 🔴 その対象の検査に必要な事実を読み出せない（docs/05 §11.1 / `F-020 AC-1`）。
 *
 * **PASS にも FAIL にも倒さない。** ゲートの結果を 1 行も書かないので、対象は共有状態へ進めない
 * （`ProjectVisibility` は `review_gate_id` NOT NULL、承認 CAS は `execution='DONE' AND 3 層 PASS`）。
 *
 * 🔴 `reason='ENGINEER_FACTS_UNAVAILABLE'`（T-09-13。docs/05 §11.14 ⑥-3）: `readGateEngineerFacts` が
 *    0 行を返した。到達するのは「`state` を読んだ直後に別トランザクションが状態を動かした
 *    （Read Committed の窓）」か「エンジニア行が無い」場合だけである。
 *    ⚠️ 旧 reason（パートナー所属の台帳が読めない。§11.9 ⑦）は §11.14 の限定経路で事象そのものが
 *    消えたため**欠番**にした（文字列をコードに残さない。§11.14 ⑩-3）。
 */
export class GateFactsUnavailableError extends Error {
  constructor(
    readonly targetType: GateTargetType,
    readonly targetId: string,
    readonly reason: string,
  ) {
    super(
      `ゲートの検査に必要な事実を読み出せません（targetType=${targetType} / targetId=${targetId} / reason=${reason}）。` +
        '検査できない対象を PASS として扱うことはできません（docs/05 §11.1 / F-020 AC-1）。',
    );
    this.name = 'GateFactsUnavailableError';
  }
}

/**
 * 🔴 ゲートを実行できない対象種別。理由は 2 つあり、**どちらも PASS にしない**。
 *
 *   ① まだ配線されていない（`CHAT_ATTACHMENT` は Phase 2、`CONTRACT_DOCUMENT` は Phase 3）
 *   ② 🔴 **Phase 1 に検査対象の本文が存在しない**（`SKILL_SHEET_SHARE`。docs/05 §11.11 ⑤）
 *
 * **「対応していないので PASS」を作らない**（`CLAUDE.md` §11.1 の「未設定ならモック」と同型の事故）。
 */
export class UnsupportedGateTargetError extends Error {
  constructor(readonly targetType: GateTargetType, detail: string) {
    super(
      `targetType='${targetType}' のゲート入力はまだ組み立てられません。${detail}` +
        ' 検査していない対象を共有状態へ進めることはできません（F-020 AC-1）。',
    );
    this.name = 'UnsupportedGateTargetError';
  }
}

/**
 * 対象の読み出し結果。
 *
 * `NOT_FOUND` = **検査すべき対象が無い**（削除済み / 別テナント / 🔴 提案が `GATE_RUNNING` でない
 * 〔T-09-13。docs/05 §11.14 ⑥-2〕/ 公開要求が無い）。🔴 存在の有無を呼び出し側へ返すだけ（§4.8）。
 * `gate.run` が正当に走る 3 経路（#39 のレビュー依頼 / #39 の失敗ジョブ再依頼 / `gate.hold-release`）は
 * すべて `GATE_RUNNING` の対象に対して発火する（§11.10 ⑤）ので、正常系の挙動は変わらない。
 * 利用者が編集して `DRAFT` に戻した / 他の実行が先に確定させた対象は**入口で止まり**、
 * 行き場のない `ReviewGate` を残さない。
 */
export type GateTargetLookup = { readonly kind: 'FOUND'; readonly input: GateInput } | { readonly kind: 'NOT_FOUND' };

/** 🔴 `Decimal(12,2)` を「桁だけを見る照合器」（`mask()` の単価ルール）へ渡せる整数表記にする。 */
function unitPriceTerm(value: Prisma.Decimal | null): string[] {
  if (value === null) return [];
  // 🔴 小数点以下を落とす。落とさないと `800000.00` が「80000000」として照合されてしまう
  //    （`mask()` の単価ルールは非数字を取り除いて桁を並べるため）。SES の単価は円単位である。
  const text = value.toFixed(0);
  return text.length === 0 ? [] : [text];
}

function nonEmpty(values: readonly (string | null | undefined)[]): string[] {
  const unique = new Set<string>();
  for (const value of values) {
    if (typeof value === 'string' && value.trim().length > 0) unique.add(value);
  }
  return [...unique];
}

type SnapshotSkillRow = {
  readonly skillId?: unknown;
  readonly name?: unknown;
  readonly years?: unknown;
  readonly level?: unknown;
};

/**
 * `EngineerSnapshot.skills`（JSON）を整合層の入力に写す。
 *
 * 🔴 形が壊れていたら**握り潰さない**。整合層は「主張が要件と台帳に裏付けられるか」を見る層であり、
 *    主張を読めないまま PASS にすると `F-020` の中核が空回りする。
 */
function toSnapshotSkills(value: unknown, targetId: string): SnapshotSkillFacts[] {
  if (!Array.isArray(value)) {
    throw new GateFactsUnavailableError('PROPOSAL', targetId, 'SNAPSHOT_SKILLS_NOT_ARRAY');
  }
  return value.map((row: SnapshotSkillRow) => {
    const skillId = row.skillId;
    const name = row.name;
    const years = row.years;
    const level = row.level;
    if (typeof skillId !== 'string' || typeof name !== 'string' || typeof years !== 'number') {
      throw new GateFactsUnavailableError('PROPOSAL', targetId, 'SNAPSHOT_SKILL_SHAPE');
    }
    return {
      skillId,
      // 🔴 `label` は指摘の `excerpt` に出る（docs/05 §11.8 ④）。辞書名であり PII を含まない。
      label: name,
      years,
      level: typeof level === 'number' ? level : null,
    };
  });
}

type FrozenCareerRow = {
  readonly periodFrom?: unknown;
  readonly periodTo?: unknown;
  readonly role?: unknown;
  readonly description?: unknown;
  readonly technologies?: unknown;
};

/**
 * `EngineerSnapshot.careers`（JSON）を凍結行に写す（T-09-12。docs/05 §6.5「凍結行はゲートの検査対象である」）。
 *
 * 🔴 `toSnapshotSkills` と同じ規律で、形が壊れていたら握り潰さない。凍結行は提案先に届く内容そのもの
 *    であり、読めないまま PASS にすると PII 層・商流層が経歴の側から素通りする（`BR-15` / `F-020 AC-1`）。
 * 🔴 `null` は許さない（0 行は `[]` で保存する規約。§3.6）。
 */
function toFrozenCareers(value: unknown, targetId: string): FrozenCareer[] {
  if (!Array.isArray(value)) {
    throw new GateFactsUnavailableError('PROPOSAL', targetId, 'SNAPSHOT_CAREERS_NOT_ARRAY');
  }
  return value.map((row: FrozenCareerRow) => {
    const { periodFrom, periodTo, role, description, technologies } = row;
    if (
      typeof periodFrom !== 'string' ||
      !(periodTo === null || typeof periodTo === 'string') ||
      typeof role !== 'string' ||
      typeof description !== 'string' ||
      typeof technologies !== 'string'
    ) {
      throw new GateFactsUnavailableError('PROPOSAL', targetId, 'SNAPSHOT_CAREER_SHAPE');
    }
    return { periodFrom, periodTo, role, description, technologies };
  });
}

/**
 * 🔴 対象を読み、`GateInput` を組み立てる（`gate.run` の最初の手順。docs/05 §11.2 の BUILD）。
 *
 * @throws GateFactsUnavailableError 検査に必要な事実が読めないとき（PASS に倒さない）。
 * @throws UnsupportedGateTargetError まだ配線されていない対象種別のとき。
 */
export async function loadGateInput(
  ctx: SystemTenantCtx,
  key: { readonly targetType: GateTargetType; readonly targetId: string; readonly contentHash: string },
): Promise<GateTargetLookup> {
  switch (key.targetType) {
    case 'PROPOSAL':
      return loadProposalGateInput(ctx, key.targetId, key.contentHash);
    case 'PROJECT_PUBLISH':
      return loadProjectPublishGateInput(ctx, key.targetId, key.contentHash);
    case 'SKILL_SHEET_SHARE':
      // 🔴 T-07-09 の決着（docs/05 §11.11 ⑤）: **Phase 1 には検査対象の本文が存在しない。**
      //    原本（xlsx / docx / pdf）の中身は読めず（構造化抽出 `sheet-parser` は Phase 2 の
      //    `F-032`）、原本そのものを LLM に渡すことは `BR-11` と `packages/ai` の型
      //    （`image` / `document` ブロックを受け取れない。T-07-02）で不可能である。
      //    版のメモ（`SkillSheet.note`）だけを検査して PASS にすると、**原本を 1 バイトも
      //    見ていないのに「ゲートを通した」ことになり**、`F-020 AC-1` を静かに破る。
      //    したがって **Phase 1 では PASS にしない**（配線漏れではなく、決めたうえでの fail-closed）。
      throw new UnsupportedGateTargetError(
        key.targetType,
        'Phase 1 には検査できる本文が無い（原本は読めず、抽出テキストは Phase 2 の F-032 である）。' +
          '共有の側で「外部共有にはゲート PASS が要る」を課しているため、スキルシートの外部共有は Phase 1 では成立しない。',
      );
    case 'ENGINEER_PUBLISH':
      throw new UnsupportedGateTargetError(key.targetType, '人材の匿名公開は固定項目を同期検査する。');
    case 'CHAT_ATTACHMENT':
      throw new UnsupportedGateTargetError(key.targetType, 'チャット添付は Phase 2（F-038）である。');
    case 'CONTRACT_DOCUMENT':
      throw new UnsupportedGateTargetError(key.targetType, '契約書は Phase 3（F-047）である。');
    default: {
      // 🔴 `GateTargetType` に値を足したらここでコンパイルエラーになる（取りこぼせない）。
      const exhaustive: never = key.targetType;
      throw new UnsupportedGateTargetError(exhaustive, '未知の対象種別である。');
    }
  }
}

/**
 * 提案（越境経路 2 / 提案先はテナント外の企業）。
 *
 * 🔴 **検査する本文は件名・本文と、凍結された経歴（`field='snapshot'`）である。**
 *    `EngineerSnapshot` の**氏名・所属会社名・スキル・単価**は PII 層・商流層の本文には入れない ——
 *    スナップショットは経路 2 で**ホストが読む**ための凍結コピーであり、氏名と所属会社名を持っているのが
 *    正常である（`CLAUDE.md` §3.1 経路 2）。本文に入れると既知値が必ず一致し、**すべての提案が直しようの
 *    ない PII FAIL になる**。外部へ出るのは件名・本文であり、そこに氏名が残っていれば FAIL になる（`F-020 AC-5`）。
 * 🔴 **凍結された経歴（`careers`）だけは本文に載せる**（T-09-12。docs/05 §6.5「凍結行はゲートの検査対象
 *    である」/ §11.3）。業務内容にはエンド企業名・現場名・現所属会社名が書かれるのが常態であり、外すと
 *    商流層と PII 層が経歴の側から素通りする（`BR-15` / `F-014 AC-3`）。載せるのは自由入力の 3 項目
 *    （`role` / `description` / `technologies`）を行の区切りが分かる形で連結した 1 本の文字列で、指摘の
 *    `offsetStart` / `offsetEnd` はこの連結後の位置を指す（`GateFinding.field='snapshot'`）。
 *    整合層（`decideConsistency`）は経歴を合否の材料にしない（`CLAUDE.md` §12.3 の 🔴）。
 */
async function loadProposalGateInput(
  ctx: SystemTenantCtx,
  targetId: string,
  contentHash: string,
): Promise<GateTargetLookup> {
  return runInTenantTransaction(
    { tenantId: ctx.tenantId, partnerCompanyId: null, actorUserId: ctx.userId },
    async (tx): Promise<GateTargetLookup> => {
      const proposal = await tx.proposal.findUnique({
        where: { id: targetId },
        select: {
          id: true,
          projectId: true,
          ownerPartnerCompanyId: true,
          state: true,
          subject: true,
          body: true,
        },
      });
      if (proposal === null) return { kind: 'NOT_FOUND' };
      // 🔴 T-09-13（docs/05 §11.14 ⑥-2）: 実行中でない対象は入口で止める。`readGateEngineerFacts` も
      //    `state='GATE_RUNNING'` を条件にするので、ここを外しても 1 行も読めないが、
      //    「対象が無い」と「事実が読めない」を区別して返すためにここで見る。
      if (proposal.state !== 'GATE_RUNNING') return { kind: 'NOT_FOUND' };

      const snapshot = await tx.engineerSnapshot.findUnique({
        where: { proposalId: proposal.id },
        select: { displayName: true, affiliationLabel: true, skills: true, careers: true },
      });
      if (snapshot === null) {
        // 🔴 提案時点の凍結コピーが無ければ、整合層が照合する「主張」が存在しない。
        throw new GateFactsUnavailableError('PROPOSAL', targetId, 'SNAPSHOT_MISSING');
      }

      // 🔴 台帳（PII 層の既知値 5 列 + 整合層の裏付け 3 列）は所有を問わずこの 1 経路で読む
      //    （本ファイル冒頭の 🔴 / docs/05 §11.14 ⑥-1）。
      const facts = await readGateEngineerFacts(tx, proposal.id);
      if (facts === null) {
        // 🔴 `state` を読んだ直後に状態が動いた（Read Committed の窓）か、エンジニア行が無い。
        //    PASS に倒さず、`ReviewGate` を 1 行も書かずに落とす（F-020 AC-1）。
        throw new GateFactsUnavailableError('PROPOSAL', targetId, 'ENGINEER_FACTS_UNAVAILABLE');
      }

      const project = await tx.project.findUnique({
        where: { id: proposal.projectId },
        select: { endClientName: true, internalUnitPrice: true },
      });
      if (project === null) throw new GateFactsUnavailableError('PROPOSAL', targetId, 'PROJECT_MISSING');

      const requirements = await tx.projectRequirement.findMany({
        where: { projectId: proposal.projectId },
        select: { kind: true, requiredYears: true, skill: { select: { id: true, name: true } } },
      });

      const partners = await tx.partnerCompany.findMany({ select: { id: true, name: true } });

      const requirementFacts: ProjectRequirementFacts[] = requirements.map((row) => ({
        kind: row.kind === 'MUST' ? 'MUST' : 'NICE',
        skill: row.skill === null ? null : { id: row.skill.id, label: row.skill.name },
        requiredYears: row.requiredYears === null ? null : Number(row.requiredYears),
      }));

      return {
        kind: 'FOUND',
        input: {
          targetType: 'PROPOSAL',
          targetId: proposal.id,
          contentHash,
          // 🔴 提案先は**テナント外の企業**である（取引先＝パートナーではない）。
          audience: { kind: 'EXTERNAL_CLIENT', partnerCompanyIds: [] },
          sections: [
            { field: 'subject', text: proposal.subject ?? '' },
            { field: 'body', text: proposal.body ?? '' },
            // 🔴 T-09-12: 凍結された経歴（0 行なら空文字 = 検査対象から外れる。`hasInspectableText`）。
            {
              field: 'snapshot',
              text: frozenCareersToInspectionText(toFrozenCareers(snapshot.careers, targetId)),
            },
          ],
          forbiddenTerms: {
            // 🔴 提示単価（`offeredUnitPrice`）は出してよい。禁じるのは案件の**内部単価**である。
            unitPrices: unitPriceTerm(project.internalUnitPrice),
            endClientNames: nonEmpty([project.endClientName]),
            // 🔴 提案元の会社名は「他社」ではなく**エンジニアの現所属会社**（PII 層の担当）である。
            //    ここに入れると同じ箇所が 2 層で二重に指摘される。
            otherCompanyNames: nonEmpty(
              partners
                .filter((partner) => partner.id !== proposal.ownerPartnerCompanyId)
                .map((partner) => partner.name),
            ),
          },
          knownPii: {
            // 🔴 台帳（`facts.knownPii`）と凍結コピーの**両方**の表記を渡す（片方だけだと改名後に漏れる）。
            fullNames: nonEmpty([...facts.knownPii.fullNames, snapshot.displayName]),
            birthDates: facts.knownPii.birthDates,
            emails: facts.knownPii.emails,
            phones: facts.knownPii.phones,
            affiliations: nonEmpty([
              ...facts.knownPii.affiliations,
              snapshot.affiliationLabel,
              partners.find((partner) => partner.id === proposal.ownerPartnerCompanyId)?.name ?? null,
            ]),
          },
          consistency: {
            subject: {
              snapshot: { skills: toSnapshotSkills(snapshot.skills, targetId) },
              requirements: requirementFacts,
              registeredSkills: facts.registeredSkills,
            },
          },
        },
      };
    },
  );
}

/**
 * 案件の公開（越境経路 1）。
 *
 * 🔴 **検査するのは「公開先が実際に読む自由入力の欄」の全部である**（T-07-09。docs/05 §11.11 ⑧）:
 *    案件名（`Project.name`）/ 公開用の記載（`publicSummary`）/ 要件のフリーテキスト
 *    （`ProjectRequirement.freeText`）。母集団は `apps/web/lib/projects/service.ts` の
 *    `PARTNER_PROJECT_DETAIL_SELECT` であり、そのうち語が潜り込めるのはこの 3 つだけである
 *    （状態・人数・開始日・単価レンジ・都道府県・リモート可否は列挙値と数値）。
 *    🔴 要件のうち検査するのは `free_text` だけである —— スキル指定の要件が公開先に見せるのは
 *    **辞書の名前**（`Skill.name`）であり、グローバル辞書はテナントから編集できない
 *    （`BR-02` / `F-010 AC-2`）。任意の語を書き込めるのはフリーテキスト欄だけである。
 *    ⚠️ **`publicSummary` だけを見ていた実装は誤りだった** —— 案件名にエンド企業名を書けば
 *    商流層を素通りし、`F-014 AC-3` が成立しない。
 *    🔴 欄は `apps/web/lib/projects/publish-preview.ts` の `PUBLISHED_FIELDS` と 1 対 1 である
 *    （画面の警告とゲートの合否が別の母集団を見ていると、
 *    「プレビューでは何も出ないのに FAIL する」という直しようのない状態になる）。
 * 🔴 `endClientName` / `internalUnitPrice` は**内部限定**であり、公開表示に出れば商流層 FAIL
 *    （`F-014 AC-3`）。
 *
 * 🔴 **他社名は「その公開範囲で出してはならない社名」であって「公開先以外の社名」ではない**
 *    （docs/05 §11.11 ⑨ / `F-014 AC-4` / `BR-07`）。2 社以上へ**同じ公開文**を出す以上、
 *    公開文に書かれた A 社の名前は B 社にも届く —— それは `CLAUDE.md` §3.1 の 🔴
 *    （パートナー同士が相互に参照できる経路を 1 つも作らない）そのものである。
 *    したがって**自社名を許すのは公開先がちょうど 1 社のときだけ**にする。
 *
 * 🔴 **`audience.partnerCompanyIds` は「すでに公開済み ∪ これから公開する」の和である**
 *    （T-07-09。docs/05 §11.11 ①。§11.9 ⑧-5 の申し送りの解消）。後者は
 *    `ProjectPublishRequest`（中間テーブル）が運ぶ —— `project_visibilities` は
 *    `review_gate_id` NOT NULL なのでゲート PASS 前には 1 行も作れず、公開先を置く場所が
 *    そこには無いためである。運ばないと、**新規公開先の社名が公開文に書かれていても
 *    「他社名」として検出されない**（`F-014 AC-3` が素通りする）。
 *
 * 🔴 **公開要求が無い / 内容のハッシュが一致しない場合は `NOT_FOUND` を返す**（PASS にしない）。
 *    要求が差し替えられたか、既に確定している ＝ **この実行が公開すべき相手はもう無い**。
 *    ここで「公開済みの相手だけ」で検査を続けると、結果は残るのに誰にも公開されない
 *    行き場のない `ReviewGate` が増える。
 */
async function loadProjectPublishGateInput(
  ctx: SystemTenantCtx,
  targetId: string,
  contentHash: string,
): Promise<GateTargetLookup> {
  return runInTenantTransaction(
    { tenantId: ctx.tenantId, partnerCompanyId: null, actorUserId: ctx.userId },
    async (tx): Promise<GateTargetLookup> => {
      const project = await tx.project.findUnique({
        where: { id: targetId },
        select: {
          id: true,
          name: true,
          publicSummary: true,
          publicMemo: true,
          locationDetail: true,
          endClientName: true,
          internalUnitPrice: true,
        },
      });
      if (project === null) return { kind: 'NOT_FOUND' };

      // 🔴 同じトランザクションで読む（検査した公開先と、確定する公開先をずらさない）。
      // 🔴 T-12-10: 案件ごとに最大 2 行（`PUBLISH` / `RECHECK`）あるので `contentHash` で引く。
      const pending = await readProjectPublishRequest(tx, project.id, contentHash);
      if (pending === null) return { kind: 'NOT_FOUND' };

      const visibilities = await tx.projectVisibility.findMany({
        where: { projectId: project.id, revokedAt: null },
        select: { partnerCompanyId: true },
      });
      const audienceIds = [
        ...new Set([
          ...visibilities.map((row) => row.partnerCompanyId),
          ...pending.partnerCompanyIds,
        ]),
      ];
      const partners = await tx.partnerCompany.findMany({ select: { id: true, name: true } });
      // 🔴 要件のフリーテキストは**ハッシュを取る側と同じ 1 実装・同じ順序**で読む
      //    （ずれると「ハッシュを取った内容」と「検査した内容」が別物になる）。
      const requirementTexts = await readProjectRequirementTexts(tx, project.id);

      // 🔴 公開先がちょうど 1 社のときだけ、その 1 社の名前を「他社名」から外す（上の 🔴）。
      //    2 社以上なら**どの社名も他社名である** —— 同じ公開文が全社に届くためである。
      const soleAudienceId = audienceIds.length === 1 ? audienceIds[0] : null;

      const input: GateInput = {
        targetType: 'PROJECT_PUBLISH',
        targetId: project.id,
        contentHash,
        // 🔴 T-12-10: この実行の契機（消費する公開要求の `kind`）。`holdReviewGate` /
        //    `completeReviewGate` がそのまま `review_gates.run_trigger` に書く（docs/05 §11.11
        //    「T-12-10 の実装の決着」⑪）。**検査の内容は 1 ビットも変わらない。**
        runTrigger: pending.kind,
        audience: { kind: 'PARTNER', partnerCompanyIds: audienceIds },
        sections: [
          { field: 'project_name', text: project.name },
          { field: 'public_summary', text: projectPublicContent(project) ?? '' },
          // 🔴 1 欄に綴じる（1 件ごとに欄を並べると、欄別のオフセット表が衝突する。§11.11 ⑧）。
          { field: 'requirement', text: requirementTexts.join('\n') },
        ],
        forbiddenTerms: {
          unitPrices: unitPriceTerm(project.internalUnitPrice),
          endClientNames: nonEmpty([project.endClientName]),
          otherCompanyNames: nonEmpty(
            partners
              .filter((partner) => partner.id !== soleAudienceId)
              .map((partner) => partner.name),
          ),
        },
        // 🔴 案件はエンジニアについて何も主張しないので、台帳の PII を照合対象にしない。
        knownPii: { fullNames: [], birthDates: [], emails: [], phones: [], affiliations: [] },
        // 🔴 照合する「主張」が無い ＝ 整合層は PASS（docs/05 §11.8 ②）。
        consistency: {},
      };
      // 🔴 非空の欄が 1 つも無い入力を返さない（`packages/ai` の `EmptyGateContentError` が
      //    前提にしている契約を、契約を守る側で満たす。docs/05 §11.11 ⑧）。
      //    ⚠️ 案件名は `NOT NULL` かつ空文字を許さないので、実際にここへ来ることは無い。
      if (!hasInspectableText(input)) {
        throw new GateFactsUnavailableError('PROJECT_PUBLISH', targetId, 'NO_INSPECTABLE_TEXT');
      }
      return { kind: 'FOUND', input };
    },
  );
}
