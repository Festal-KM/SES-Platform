// apps/web/app/(main)/engineers/[id]/page.tsx
// `S-006` エンジニア詳細。docs/04 §S-006 / `F-008` / docs/05 §6.4 #17。T-05-02。
//
// 🔴 **閲覧を `AuditLog` に記録する**（`BR-27` / `F-008 AC-4`）。記録は `readEngineerDetail` の
//    業務トランザクションの内側で書かれ、**書けなければ内容が返らない**（`F-012 AC-2` と同じ規律）。
//    画面と `GET /api/engineers/{id}`（#17）が同じ関数を通るので、**経路によって記録が漏れない**。
// 🔴 **境界外の ID は 404**（docs/05 §4.8 / `F-008 AC-3`）。母集団を絞るのは `engineers` の
//    RLS（C3）であり、この画面に `where` を足さない。
// 🔴 `VIEWER` は**到達できる**（閲覧のみ。`F-012 AC-3` / `BR-31`）。編集・ダウンロードへの導線だけを出さない。
//
// ============================================================================
// ✅✅ 2026-12-04 改訂 51（宮田の指示: タブは基本情報と経歴の 2 本 / 右カラムはスキルシート・コピペ用サマリ・メモ /
//    詳細ページの中で編集を完結させる）。docs/04 §S-006 改訂 51。
// ============================================================================
// - 編集単位 = 基本情報（ヘッダーの「編集」）/ 稼働状況（バッジのメニュー）/ スキル / 経歴（側面フォーム）/ メモ。
//   保存はどれも既存の `PATCH /api/engineers/{id}`（#16）であり、権限・監査・検証は API 側のまま。
//   状態を持つ部分は `engineer-detail-{edit,basic,skills,careers,memos}.tsx`（クライアント）。この画面は読むだけ。
// - 🔴 編集の導線は `VIEWER` に出さない（`canEdit`）。スキル辞書は編集できるロールのときだけ読む。
// - 🔴 コピペ用サマリはホストだけ（自社人材管理の人材サマリと同じ組み立て。`readEngineerCopySummary`）。
//
// ============================================================================
// ✅✅ 2026-12-04 改訂 50（一部は改訂 51 で置き換え）（宮田の指示「人材詳細ページの UI 改善」+ UI 画像。docs/04 §S-006）
// ============================================================================
// | 変えたもの | 🔴 変えていないもの |
// |---|---|
// | 幅 `split` + 副カラム → **`full`**。プロフィールヘッダー（全幅）+ 2 カラム（lg 以上で左 2/3・右 1/3） | 🔴 取得経路（`readEngineerDetail` / `listProposals` / `readProposalSnapshotDiff`）・監査記録・権限判定・URL |
// | 左カラム = **5 タブ**（基本情報 / スキル / 経歴 / 提案履歴 / メモ・活動）。切替はクライアント側（読み直さない = 監査ログを積まない） | 🔴 凍結 testid（ヘッダー・基本情報・スキル表・経歴・提案履歴・スキルシートの導線・閲覧の記録） |
// | 右カラム（タブを替えても常に表示）= スキル分類 / 実務経験サマリ / スキルシート / メモ / 活動履歴 | 🔴 連絡先を出さない（`EngineerDetailView` が持たない） |
// | 経歴 = 表 → **タイムライン**（新しい順。期間と長さを左、役割・業務内容・使用技術のタグを右） | 🔴 並び順（サーバが確定。ここでソートしない）・入力元ラベル・編集は `S-007` |
// | 稼働状況 = **状態バッジ（点 + 文字）**。色は `STATUS_BADGE_APPEARANCES.engineer` の 1 つの表 | — |
//
// 🔴 **画像から意図して落としたもの**（docs/04 §S-006 改訂 50「画像との差分」）:
//    - **「この人材を提案」** —— `/proposals/new` は案件と人材の両方を必須に取り、人材から案件を選ぶ画面が無い
//      （押すと 404 になる導線を置かない。`engineerDetailPrimaryAction` の注記。Q-04-13 で人間の判断待ち）。
//    - **年齢 / 得意領域・強み・担当工程・マネジメント経験 / プロジェクト名 / メモの日時・登録者 / 面談の活動** ——
//      DB に列・記録が無い。登録されていない情報を推測で作らない。
//    - **見出しとファイル種別のアイコン** —— アイコンは規約上チャットの画面のボタン・見出しに限る（`UI_GUIDELINES.md` §1）。
//      ファイル種別は文字のラベル（XLSX / PDF）で示す。
//    - **万円表記の単価** —— 単価を確定させる面では円表記のまま（`lib/format/number.ts` の注記）。
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { z } from 'zod';
import { PageBody, SECONDARY_LINK_CLASSES } from '@ses/ui';
import { PAGE_SIZE_MAX } from '@ses/config';
import { t } from '@ses/i18n';
import { NotFoundError } from '../../../../lib/api/errors';
import { readRequestMeta, resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { engineerOwnershipText, engineerSkillSheetItems } from '../../../../lib/engineers/detail-profile';
import { readEngineerEditExtras } from '../../../../lib/engineers/contacts';
import { isEngineerShareRole } from '../../../../lib/engineer-shares/policy';
import {
  ENGINEER_AFFILIATION_KIND_MESSAGE_KEYS,
  ENGINEER_AFFILIATION_KIND_OPTIONS,
  ENGINEER_COMMERCIAL_TIER_MESSAGE_KEYS,
  ENGINEER_COMMERCIAL_TIER_OPTIONS,
  ENGINEER_GENDER_MESSAGE_KEYS,
  ENGINEER_GENDER_OPTIONS,
  engineerOwnershipLabel,
} from '../../../../lib/engineers/labels';
import { readEngineerCopySummary } from '../../../../lib/engineers/list';
import {
  ENGINEER_DETAIL_DIFF_PARAM,
  engineerProposalHistoryRows,
  snapshotDiffRows,
} from '../../../../lib/engineers/proposal-sections-rows';
import { readEngineerDetail } from '../../../../lib/engineers/service';
import { toJstIsoDay } from '../../../../lib/format/datetime';
import { listProposals } from '../../../../lib/proposals/list';
import { proposalListQuerySchema } from '../../../../lib/proposals/schemas';
import { readProposalSnapshotDiff } from '../../../../lib/proposals/snapshot-diff';
import { canDownloadSkillSheet, canManageSkillSheets } from '../../../../lib/skill-sheets/policy';
import { listSkillSheetVersionsForDetail } from '../../../../lib/skill-sheets/service';
import { listSkills } from '../../../../lib/skills/service';
import { CopySummaryPane } from '../../_shared/copy-summary-pane';
import { availabilityOptions, engineerFormMessages, prefectureOptions, remoteModeOptions } from '../_form/form-props';
import { EngineerProposalSections, type EngineerSnapshotDiffState } from './engineer-proposal-sections';
import { engineerProposalSectionsMessages } from './proposal-sections-props';
import { EngineerDetailTabs, type TabsItems } from './engineer-detail-client';
import { EngineerEditSession } from './engineer-detail-edit';
import {
  EngineerBasicInfoCard,
  EngineerCareerSummaryCard,
  EngineerConditionsCard,
  EngineerContactCard,
  EngineerDetailProvider,
  EngineerProfileHeader,
} from './engineer-detail-basic';
import { EngineerSkillSheetsCard } from './engineer-detail-skill-sheets';
import { EngineerDetailColumnSync } from './column-sync';
import { EngineerSkillsCard } from './engineer-detail-skills';
import { EngineerCareersTab } from './engineer-detail-careers';
import { EngineerMemosCard } from './engineer-detail-memos';
import { PublicationPopup } from '../../_shared/publication-popup';
import { executionDenialMessageKey } from '../../../../lib/api/guards';
import { ENGINEER_PUBLICATION_ROLES, readEngineerPublication } from '../../../../lib/engineers/publication';
import { SectionCard } from './section-card';
import { PageHeading } from '../../_shell/page-heading';
import { ENGINEER_DETAIL_TRAIL } from '../../../../lib/shell/page-trail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * 🔴 タイトルに氏名を入れない（ブラウザの履歴・タブ・共有時のプレビューに PII が残るため）。
 *    氏名は本文の見出しにだけ出す。
 */
export const metadata: Metadata = { title: t('engineers.detail.title') };

/** `?diff=<proposalId>`（提案履歴の行 → 凍結情報との差分の選択）。形が違えば未選択として扱う（探らせない）。 */
const detailSearchParamsSchema = z.object({ [ENGINEER_DETAIL_DIFF_PARAM]: z.uuid().optional() });

const jstDay = (iso: string): string => toJstIsoDay(new Date(iso));

/**
 * ✅ 2026-12-04（宮田の指示「提案履歴セクションは一旦非表示にしておいて」）: 提案履歴・凍結情報との差分（T-12-16）を出さない。
 * 部品・データの経路は残す（戻すときはこの値を `true` にするだけ）。E2E `audit-k7.spec.ts` ⑤ も同じ間 skip している。
 */
const SHOW_PROPOSAL_SECTIONS: boolean = false;

export default async function EngineerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');

  const { id } = await params;
  const meta = await readRequestMeta();

  const view = await readEngineerDetail(outcome.ctx, id, { ipAddress: meta.ipAddress }).catch(
    (error: unknown) => {
      // 🔴 境界外・不存在のどちらも 404 に畳む（区別すると存在を教えることになる）。
      if (error instanceof NotFoundError) notFound();
      throw error;
    },
  );

  // --- 提案履歴（T-12-16。#45 と同じ関数・同じ射影。母集団は `proposals` の RLS〔C5〕）---
  // ✅ 2026-12-04（宮田の指示「提案履歴セクションは一旦非表示にしておいて」）: 表示しない間は読みもしない。
  const proposals = SHOW_PROPOSAL_SECTIONS
    ? await listProposals(outcome.ctx, proposalListQuerySchema.parse({ engineerId: view.id, limit: PAGE_SIZE_MAX }))
    : { items: [] };
  const parsedSearch = detailSearchParamsSchema.safeParse(await searchParams);
  const requestedDiffId = parsedSearch.success ? (parsedSearch.data[ENGINEER_DETAIL_DIFF_PARAM] ?? null) : null;
  // 🔴 選択は提案履歴の行に限る（行に無い ID は未選択）。
  const selectedDiffId = requestedDiffId !== null && proposals.items.some((item) => item.id === requestedDiffId) ? requestedDiffId : null;
  const history = engineerProposalHistoryRows(proposals.items, view.id, selectedDiffId);

  // --- 凍結情報との差分（T-12-16。#46b と同じ関数。`engineer.view`〔SNAPSHOT_DIFF〕は関数の中で記録される）---
  const diff: EngineerSnapshotDiffState =
    selectedDiffId === null
      ? { kind: 'NONE' }
      : await readProposalSnapshotDiff(outcome.ctx, selectedDiffId, { ipAddress: meta.ipAddress }).then(
          (result): EngineerSnapshotDiffState => ({ kind: 'READY', rows: snapshotDiffRows(selectedDiffId, result) }),
          (error: unknown): EngineerSnapshotDiffState => {
            // 🔴 現在値を参照できない（404）は理由を語らず「参照できません」だけ（docs/05 §4.8）。それ以外は落とす。
            if (error instanceof NotFoundError) return { kind: 'UNAVAILABLE' };
            throw error;
          },
        );

  // 🔴 `VIEWER` は `S-007` に到達できない（docs/04 §S-007 権限差分）。編集の導線を 1 つも描かない。
  const canEdit = outcome.ctx.role !== 'VIEWER';
  const isHost = outcome.ctx.partnerCompanyId === null;
  const today = toJstIsoDay(new Date());

  // ✅ 2026-12-04: スキルシートの版（メタデータだけ）・コピペ用サマリ（ホストだけ）・スキル辞書（編集できるときだけ）。
  //    いずれも監査ログを書かない —— 氏名を出すこの画面の閲覧は上で記録済み。
  //    ✅ 2026-12-04（改訂 52）: 連絡先（編集できるときだけ。`S-007` で見られるのと同じ範囲）。
  const [skillSheetVersions, copySummary, skillDictionary, editExtras] = await Promise.all([
    listSkillSheetVersionsForDetail(outcome.ctx, view.id),
    readEngineerCopySummary(outcome.ctx, view.id, today),
    canEdit ? listSkills(outcome.ctx, {}).then((list) => list.items) : Promise.resolve([]),
    canEdit ? readEngineerEditExtras(outcome.ctx, view.id) : Promise.resolve(null),
  ]);
  const contact = editExtras?.contact ?? null;

  // 🔴 所属区分は**行の値ではなく ctx** から作る（`F-008 AC-2`）。
  const ownership = engineerOwnershipLabel(outcome.ctx.partnerCompanyId);
  const publication = isHost ? await readEngineerPublication(outcome.ctx, view.id) : null;
  const canPublish = ENGINEER_PUBLICATION_ROLES.some((role) => role === outcome.ctx.role)
    && executionDenialMessageKey(outcome.ctx.lifecycleState) === null;
  const publishedToCount = publication?.choices.filter(({ published }) => published).length ?? 0;
  const sheetItems = engineerSkillSheetItems(skillSheetVersions, jstDay);
  // 🔴 T-08-02: `S-015`（匿名共有の設定）は取引先ロールだけ（`lib/engineer-shares/policy.ts`）。
  const canManageShares = isEngineerShareRole(outcome.ctx.role);
  // 🔴 T-05-07: `VIEWER` はダウンロードの導線を持たない（`F-012 AC-3`）。判定は API と同じ関数。
  const canDownload = canDownloadSkillSheet(outcome.ctx.role);
  const formMessages = engineerFormMessages(ownership);
  const basicOptions = {
    availability: availabilityOptions,
    prefecture: prefectureOptions,
    remoteMode: remoteModeOptions,
    employmentType: [
      { value: 'PROPER', label: t('engineers.employmentType.option.PROPER') },
      { value: 'FREELANCE', label: t('engineers.employmentType.option.FREELANCE') },
    ],
    // ✅ 2026-12-04（暫定: Issue #254）: 所属（自社 / BP）と商流（何社先）。
    affiliationKind: ENGINEER_AFFILIATION_KIND_OPTIONS.map((value) => ({ value, label: t(ENGINEER_AFFILIATION_KIND_MESSAGE_KEYS[value]) })),
    commercialTier: ENGINEER_COMMERCIAL_TIER_OPTIONS.map((value) => ({ value: String(value), label: t(ENGINEER_COMMERCIAL_TIER_MESSAGE_KEYS[value]) })),
    gender: ENGINEER_GENDER_OPTIONS.map((value) => ({ value, label: t(ENGINEER_GENDER_MESSAGE_KEYS[value]) })),
  };

  // ------------------------------------------------------------------ タブの中身
  const basicTab = (
    <div className="flex flex-col gap-4">
      <EngineerBasicInfoCard collectionScope={t('engineers.detail.collectionScope')} />
      <EngineerConditionsCard />
      {contact === null ? null : <EngineerContactCard contact={contact} />}
      <EngineerSkillsCard
        skills={view.skills}
        freeSkills={view.freeSkills ?? []}
        dictionary={skillDictionary.map((skill) => ({ id: skill.id, name: skill.name, category: skill.category }))}
      />
      <EngineerCareerSummaryCard aiDraft={editExtras?.careerSummaryDraft ?? null} />
      {/* 🔴 提案履歴・凍結情報との差分は従来の部品をそのまま使う（T-12-16）。✅ 2026-12-04: 一旦非表示（`SHOW_PROPOSAL_SECTIONS`）。 */}
      {SHOW_PROPOSAL_SECTIONS ? (
        <EngineerProposalSections history={history} diff={diff} messages={engineerProposalSectionsMessages()} />
      ) : null}
    </div>
  );

  const tabs: TabsItems = [
    { value: 'basic', label: t('engineers.detail.tab.basic'), content: basicTab, testId: 'engineer-detail-tab-basic' },
    {
      value: 'careers',
      label: t('engineers.detail.tab.careers'),
      content: (
        <EngineerCareersTab
          careers={view.careers}
          currentMonth={today.slice(0, 7)}
          canEditLink={canEdit}
          validationMessages={{
            careerErrorPeriodFrom: formMessages.careerErrorPeriodFrom,
            careerErrorPeriodTo: formMessages.careerErrorPeriodTo,
            careerErrorPeriodOrder: formMessages.careerErrorPeriodOrder,
            careerErrorRole: formMessages.careerErrorRole,
            careerErrorDescription: formMessages.careerErrorDescription,
          }}
        />
      ),
      testId: 'engineer-detail-tab-careers',
    },
  ];

  return (
    // 🔴 幅は `PageBody` の 3 クラスが決める（画面ファイルに `max-w-*` を書かない）。改訂 50 で `full`。
    <main className="py-6">
      <PageBody widthClass="full">
        <EngineerEditSession engineerId={view.id} canEdit={canEdit}>
          <EngineerDetailProvider
            view={view}
            contact={contact}
            ownershipText={engineerOwnershipText(view, ownership)}
            canUseResidence={isHost}
            options={basicOptions}
          >
            {/* 🔴 「人材」は `S-005`（一覧）へのリンク（`lib/shell/page-trail.ts`）。タイトルは氏名（下の h1）なので帯に渡さない。 */}
            <PageHeading trail={ENGINEER_DETAIL_TRAIL} linkTestId="engineer-detail-list-link" />

            {/* ---------------- プロフィールヘッダー（閲覧専用。編集は各セクション） ---------------- */}
            <EngineerProfileHeader />

            {/* ---------------- 本体（lg 以上で左 2/3 = タブ / 右 1/3 = 常に表示。狭い幅は縦に積む） ----------------
                ✅ 改訂 52: 右カラムの上端をタブの先頭のカードに、スキルシートの高さを基本情報に揃える（`column-sync.tsx`）。 */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3" data-detail-grid>
              <EngineerDetailColumnSync />
              <div className="min-w-0 lg:col-span-2">
                <EngineerDetailTabs items={tabs} initialTab="basic" label={t('engineers.detail.tabs.label')} />
              </div>

              <div className="flex min-w-0 flex-col gap-4 lg:pt-(--detail-right-offset)">
                {publication === null ? null : (
                  <SectionCard title={t('engineers.publication.title')} section="publication">
                    <div className="flex flex-col gap-3" data-testid="engineer-publication-section">
                      <p className="m-0 text-body">
                        {publishedToCount > 0 ? t('engineers.publication.count').replace('{count}', String(publishedToCount))
                          : t('partners.directory.private')}
                      </p>
                      {canPublish && <PublicationPopup resource="engineers" id={view.id}
                        choices={publication.choices} canRevoke={publication.hasPublication} />}
                    </div>
                  </SectionCard>
                )}
                {/* 🔴 スキルシートの追加はここ（S-008 と同じ経路・ウイルス検査つき）。版の切替・削除は `S-008`。 */}
                <EngineerSkillSheetsCard
                  engineerId={view.id}
                  items={sheetItems}
                  canManage={canManageSkillSheets(outcome.ctx.role)}
                  canDownload={canDownload}
                  careers={view.careers}
                  skillNames={skillDictionary.map((skill) => skill.name)}
                  currentMonth={today.slice(0, 7)}
                />

                {/* 🔴 コピペ用サマリはホストだけ（社外に貼る文面。氏名・連絡先・内部メモを載せない = `lib/engineers/copy-summary.ts`）。 */}
                {copySummary === null ? null : (
                  <SectionCard title={t('engineers.detail.copy.title')} section="copy-summary" flush>
                    <CopySummaryPane
                      kind="engineerDetail"
                      rows={10}
                      text={copySummary}
                      messages={{
                        label: t('engineers.detail.copy.title'),
                        hint: t('engineers.list.panel.copy.hint'),
                        copy: t('projects.list.panel.copy.action'),
                        copied: t('projects.list.panel.copy.copied'),
                        failed: t('projects.list.panel.copy.failed'),
                      }}
                    />
                  </SectionCard>
                )}

                <EngineerMemosCard publicMemo={view.publicMemo ?? null} internalMemo={view.internalMemo ?? null} />

                {/* 🔴 T-08-02: `S-015`（匿名共有の設定）への導線は取引先ロールだけ。
                    「稼働が決まったので共有を止める」を 1 手で辿れるよう右カラムの下端にも残す。 */}
                {canManageShares ? (
                  <Link className={SECONDARY_LINK_CLASSES} href="/engineer-shares" data-testid="engineer-detail-share-link">
                    {t('engineerShares.open')}
                  </Link>
                ) : null}

                {/* 🔴 `BR-27` / `F-008 AC-4`: 閲覧が記録されることを利用者にも明示する。 */}
                <p className="m-0 text-xs text-fg-muted" data-testid="engineer-detail-view-recorded">
                  {t('engineers.detail.viewRecorded')}
                </p>
              </div>
            </div>
          </EngineerDetailProvider>
        </EngineerEditSession>
      </PageBody>
    </main>
  );
}
