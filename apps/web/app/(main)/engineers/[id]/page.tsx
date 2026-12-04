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
// ✅✅ 2026-12-04 改訂 50（宮田の指示「人材詳細ページの UI 改善」+ UI 画像。docs/04 §S-006）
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
import type { ReactNode } from 'react';
import { z } from 'zod';
import {
  Badge,
  CARD_ACTION_LINK_CLASSES,
  Card,
  INLINE_TEXT_LINK_CLASSES,
  PageBody,
  SECONDARY_BUTTON_LINK_CLASSES,
  SECONDARY_LINK_CLASSES,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn,
} from '@ses/ui';
import { PAGE_SIZE_MAX } from '@ses/config';
import { t } from '@ses/i18n';
import { NotFoundError } from '../../../../lib/api/errors';
import { readRequestMeta, resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { engineerDetailFreeSkillRows, engineerDetailSkillRows } from '../../../../lib/engineers/detail';
import {
  ACTIVITY_CARD_LIMIT,
  engineerActivityItems,
  engineerBasicGrid,
  engineerCareerTimeline,
  engineerExperienceSummary,
  engineerProfileFacts,
  engineerProfileSubline,
  engineerSkillGroups,
  engineerSkillSheetItems,
  type EngineerActivityItem,
  type EngineerCareerTimelineItem,
  type EngineerInfoRow,
} from '../../../../lib/engineers/detail-profile';
import { isEngineerShareRole } from '../../../../lib/engineer-shares/policy';
import { ENGINEER_AVAILABILITY_MESSAGE_KEYS, engineerOwnershipLabel } from '../../../../lib/engineers/labels';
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
import { canDownloadSkillSheet, isSkillSheetShareable } from '../../../../lib/skill-sheets/policy';
import { listSkillSheetVersionsForDetail } from '../../../../lib/skill-sheets/service';
import { EngineerProposalSections, type EngineerSnapshotDiffState } from './engineer-proposal-sections';
import { engineerProposalSectionsMessages } from './proposal-sections-props';
import {
  EngineerDetailMoreMenu,
  EngineerDetailTabs,
  SkillSheetDownloadButton,
  type DropdownMenuItems,
  type TabsItems,
} from './engineer-detail-client';
import { ExpandableText } from '../../../_components/expandable-text';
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

/** 基本情報タブの経歴カードに出す件数（残りは経歴タブ）。 */
const CAREER_CARD_LIMIT = 3;

const jstDay = (iso: string): string => toJstIsoDay(new Date(iso));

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
  const proposals = await listProposals(
    outcome.ctx,
    proposalListQuerySchema.parse({ engineerId: view.id, limit: PAGE_SIZE_MAX }),
  );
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

  // ✅ 2026-12-04: スキルシートの版（メタデータだけ。監査ログは書かない —— 氏名を出すこの画面の閲覧は上で記録済み）。
  const skillSheetVersions = await listSkillSheetVersionsForDetail(outcome.ctx, view.id);

  // 🔴 所属区分は**行の値ではなく ctx** から作る（`F-008 AC-2`）。
  const ownership = engineerOwnershipLabel(outcome.ctx.partnerCompanyId);
  const currentMonth = toJstIsoDay(new Date()).slice(0, 7);
  const facts = engineerProfileFacts(view);
  const subline = engineerProfileSubline(view);
  const grid = engineerBasicGrid(view, ownership);
  const ownershipText = grid.left[0]?.value ?? ownership;
  const freeSkills = view.freeSkills ?? [];
  const skillRows = engineerDetailSkillRows(view.skills);
  const freeSkillRows = engineerDetailFreeSkillRows(freeSkills);
  const skillGroups = engineerSkillGroups(view.skills, freeSkills);
  const experience = engineerExperienceSummary(view.skills, freeSkills);
  // 🔴 T-09-12: 応答の配列順 = 表示順（サーバ側で確定済み。ここでソートしない）。
  const timeline = engineerCareerTimeline(view.careers, currentMonth);
  const sheetItems = engineerSkillSheetItems(skillSheetVersions, jstDay);
  const activity = engineerActivityItems({
    proposals: history,
    skillSheets: skillSheetVersions,
    createdAt: view.createdAt,
    updatedAt: view.updatedAt,
    toJstDay: jstDay,
  });
  // 🔴 `VIEWER` は `S-007` に到達できない（docs/04 §S-007 権限差分）。押しても戻されるだけの導線を描かない。
  const canEdit = outcome.ctx.role !== 'VIEWER';
  // 🔴 T-08-02: `S-015`（匿名共有の設定）は取引先ロールだけ（`lib/engineer-shares/policy.ts`）。
  const canManageShares = isEngineerShareRole(outcome.ctx.role);
  // 🔴 T-05-07: `VIEWER` はダウンロードの導線を持たない（`F-012 AC-3`）。判定は API と同じ関数。
  const canDownload = canDownloadSkillSheet(outcome.ctx.role);
  const editHref = `/engineers/${view.id}/edit`;
  const skillSheetsHref = `/engineers/${view.id}/skill-sheets`;

  const moreItems: DropdownMenuItems = canManageShares
    ? [
        { kind: 'link', label: t('engineers.detail.action.skillSheets'), href: skillSheetsHref },
        { kind: 'link', label: t('engineerShares.open'), href: '/engineer-shares' },
      ]
    : [{ kind: 'link', label: t('engineers.detail.action.skillSheets'), href: skillSheetsHref }];

  // ------------------------------------------------------------------ タブの中身
  const careerEmpty = (
    <div data-testid="engineer-detail-career-empty">
      <p className="m-0 text-body text-fg-muted">{t('engineers.careers.empty')}</p>
      {canEdit ? (
        <p className="mt-2 mb-0 text-body">
          <Link className={CARD_ACTION_LINK_CLASSES} href={editHref} data-testid="engineer-detail-career-edit-link">
            {t('engineers.careers.empty.editLink')}
          </Link>
        </p>
      ) : null}
    </div>
  );

  const basicTab = (
    <div className="flex flex-col gap-4">
      <SectionCard title={t('engineers.detail.section.basic')} section="basic">
        <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
          <InfoRows rows={grid.left} />
          <InfoRows rows={grid.right} />
        </div>
        {grid.wide === null ? null : (
          <div className="mt-1 border-t border-border-row pt-3">
            <InfoRows rows={[grid.wide]} />
          </div>
        )}
        {/* 🔴 `BR-52` / `F-008 AC-1`: 集めていない情報を明示する。 */}
        <p className="mt-3 mb-0 text-xs text-fg-muted" data-testid="engineer-detail-collection-scope">
          {t('engineers.detail.collectionScope')}
        </p>
      </SectionCard>

      <SectionCard title={t('engineers.careerSummary.label')} section="career-summary">
        {view.careerSummary ? (
          <ExpandableText
            text={view.careerSummary}
            moreLabel={t('engineers.detail.more')}
            lessLabel={t('engineers.detail.less')}
            data-testid="engineer-detail-basic-careerSummary"
          />
        ) : (
          <EmptyLine text={t('engineers.detail.empty.careerSummary')} actionHref={canEdit ? editHref : null} />
        )}
      </SectionCard>

      <SectionCard
        title={t('engineers.detail.section.careers')}
        note={t('engineers.detail.card.careersNote')}
        action={timeline.length > CAREER_CARD_LIMIT ? <a className={CARD_ACTION_LINK_CLASSES} href="#careers">{t('engineers.detail.link.seeAll')}</a> : null}
        section="careers"
      >
        {timeline.length === 0 ? careerEmpty : <CareerTimeline items={timeline.slice(0, CAREER_CARD_LIMIT)} />}
      </SectionCard>
    </div>
  );

  const skillsTab = (
    <SectionCard title={t('engineers.detail.section.skills')} section="skills">
      {skillRows.length === 0 && freeSkillRows.length === 0 ? (
        <p className="m-0 text-body text-fg-muted" data-testid="engineer-detail-skill-empty">
          {t('engineers.skills.empty')}
        </p>
      ) : (
        <Table data-testid="engineer-detail-skill-table">
          <TableHeader>
            <TableRow>
              <TableHead>{t('engineers.skills.column.skill')}</TableHead>
              <TableHead>{t('engineers.skills.column.years')}</TableHead>
              <TableHead>{t('engineers.skills.column.level')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {skillRows.map((row) => (
              <TableRow key={row.skillId}>
                <TableCell whitespace="normal">{row.name}</TableCell>
                <TableCell>{row.years}</TableCell>
                <TableCell>{row.level}</TableCell>
              </TableRow>
            ))}
            {/* ✅ 2026-12-03: 辞書に無いスキル（辞書に加わるまで検索・マッチングには使われない）。 */}
            {freeSkillRows.map((row) => (
              <TableRow key={`free-${row.label}`} data-testid="engineer-detail-free-skill-row">
                <TableCell whitespace="normal">
                  <span className="inline-flex items-center gap-2">
                    {row.label}
                    <Badge variant="neutral" shape="outline">{t('engineers.intake.skillFreeCategory')}</Badge>
                  </span>
                </TableCell>
                <TableCell>{row.years}</TableCell>
                <TableCell>{t('engineers.detail.valueNone')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </SectionCard>
  );

  const careersTab = (
    <SectionCard title={t('engineers.detail.section.careers')} note={t('engineers.detail.card.careersNote')} section="careers-all">
      {timeline.length === 0 ? (
        careerEmpty
      ) : (
        <>
          <p className="mt-0 mb-2 text-xs text-fg-muted" data-testid="engineer-detail-career-order-note">
            {t('engineers.careers.detailOrderNote')}
          </p>
          <CareerTimeline items={timeline} />
        </>
      )}
    </SectionCard>
  );

  const memoBlocks = (collapsedLines: 3 | 6) => (
    <div className="flex flex-col gap-3">
      <MemoBlock label={t('engineers.publicMemo.label')} text={view.publicMemo ?? null} collapsedLines={collapsedLines} field="publicMemo" />
      <MemoBlock
        label={t('engineers.internalMemo.label')}
        privateMark={t('engineers.intake.confirm.private')}
        text={view.internalMemo ?? null}
        collapsedLines={collapsedLines}
        field="internalMemo"
      />
    </div>
  );
  const hasMemo = Boolean(view.publicMemo) || Boolean(view.internalMemo);

  const memosTab = (
    <div className="flex flex-col gap-4">
      <SectionCard
        title={t('engineers.detail.card.memos')}
        action={canEdit ? <Link className={CARD_ACTION_LINK_CLASSES} href={editHref}>{t('engineers.detail.link.edit')}</Link> : null}
        section="memos-all"
      >
        {hasMemo ? memoBlocks(6) : <EmptyLine text={t('engineers.detail.empty.memos')} actionHref={null} />}
      </SectionCard>
      <SectionCard title={t('engineers.detail.card.activity')} section="activity-all">
        <ActivityList items={activity} />
        <p className="mt-3 mb-0 text-xs text-fg-muted">{t('engineers.detail.activity.scopeNote')}</p>
      </SectionCard>
    </div>
  );

  const tabs: TabsItems = [
    { value: 'basic', label: t('engineers.detail.tab.basic'), content: basicTab, testId: 'engineer-detail-tab-basic' },
    { value: 'skills', label: t('engineers.detail.tab.skills'), content: skillsTab, testId: 'engineer-detail-tab-skills' },
    { value: 'careers', label: t('engineers.detail.tab.careers'), content: careersTab, testId: 'engineer-detail-tab-careers' },
    {
      value: 'proposals',
      label: t('engineers.detail.tab.proposals'),
      // 🔴 提案履歴・凍結情報との差分は従来の部品をそのまま使う（T-12-16）。
      content: (
        <div className="flex flex-col gap-4">
          <EngineerProposalSections history={history} diff={diff} messages={engineerProposalSectionsMessages()} />
        </div>
      ),
      testId: 'engineer-detail-tab-proposals',
    },
    { value: 'memos', label: t('engineers.detail.tab.memos'), content: memosTab, testId: 'engineer-detail-tab-memos' },
  ];

  return (
    // 🔴 幅は `PageBody` の 3 クラスが決める（画面ファイルに `max-w-*` を書かない）。改訂 50 で `full`。
    <main className="py-6">
      <PageBody widthClass="full">
        {/* 🔴 「人材」は `S-005`（一覧）へのリンク（`lib/shell/page-trail.ts`）。タイトルは氏名（下の h1）なので帯に渡さない。 */}
        <PageHeading trail={ENGINEER_DETAIL_TRAIL} linkTestId="engineer-detail-list-link" />

        {/* ---------------- プロフィールヘッダー（写真・アバターを置かない。人間の指示 §4） ---------------- */}
        <Card className="mb-4" data-testid="engineer-detail-profile">
          <div className="flex flex-wrap items-start gap-4 px-5 py-4 xl:flex-nowrap xl:items-center xl:gap-5">
            {/* 1 行目 = 氏名と稼働状況、2 行目 = 所属区分・イニシャル・性別（1280px でも 4 項目と操作が 1 行に収まる幅にする）。 */}
            <div className="order-1 min-w-0 flex-1 xl:flex-none xl:basis-64">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="m-0 min-w-0 break-words text-title font-semibold text-fg" data-testid="engineer-detail-name">
                  {view.displayName}
                </h1>
                <StatusBadge
                  dot
                  entity="engineer"
                  state={view.availability}
                  label={t(ENGINEER_AVAILABILITY_MESSAGE_KEYS[view.availability])}
                  data-testid="engineer-detail-headline-availability"
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-body text-fg-muted">
                <Badge variant="neutral" shape="outline" data-testid="engineer-detail-ownership">
                  {ownershipText}
                </Badge>
                {subline === null ? null : <span data-testid="engineer-detail-profile-subline">{subline}</span>}
              </div>
            </div>

            {/* 🔴 移動中に見る値（`CLAUDE.md` §13.3）。モバイルでも折りたたまず、2 列に折り返す。
                xl 未満は 氏名と操作の行 → この 4 項目 の 2 段（`order-*`）、xl 以上は 1 行に並べる。 */}
            {/* 値の長さに合わせて横に並べ、入らなければ項目ごと折り返す（値の途中で改行させない）。 */}
            <dl className="order-3 m-0 grid min-w-0 basis-full grid-cols-2 gap-x-3 gap-y-3 md:flex md:flex-wrap md:items-start xl:order-2 xl:flex-1 xl:basis-auto xl:border-l xl:border-border xl:pl-5" data-testid="engineer-detail-headline">
              {facts.map((fact, index) => (
                <div key={fact.key} className={cn('min-w-0', index > 0 && 'md:border-l md:border-border md:pl-3')}>
                  <dt className="text-xs text-fg-muted">{fact.label}</dt>
                  <dd
                    className={cn('m-0 mt-1 break-words md:whitespace-nowrap', fact.unset ? 'text-body text-fg-muted' : 'text-lg font-semibold text-fg')}
                    data-testid={`engineer-detail-headline-${fact.key}`}
                  >
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="order-2 flex shrink-0 items-center gap-2 xl:order-3 xl:self-start">
              {canEdit ? (
                <Link className={SECONDARY_BUTTON_LINK_CLASSES} href={editHref} data-testid="engineer-detail-edit-link">
                  {t('engineers.detail.action.edit')}
                </Link>
              ) : null}
              <EngineerDetailMoreMenu items={moreItems} label={t('engineers.detail.action.more')} />
            </div>
          </div>
        </Card>

        {/* ---------------- 本体（lg 以上で左 2/3 = タブ / 右 1/3 = 常に表示。狭い幅は縦に積む） ---------------- */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <EngineerDetailTabs
              items={tabs}
              initialTab={selectedDiffId === null ? 'basic' : 'proposals'}
              label={t('engineers.detail.tabs.label')}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <SectionCard
              title={t('engineers.detail.section.skills')}
              action={<a className={CARD_ACTION_LINK_CLASSES} href="#skills">{t('engineers.detail.link.skillDetail')}</a>}
              section="skill-groups"
            >
              {skillGroups.length === 0 ? (
                <p className="m-0 text-body text-fg-muted">{t('engineers.skills.empty')}</p>
              ) : (
                <dl className="m-0 flex flex-col gap-2">
                  {skillGroups.map((group) => (
                    <div key={group.key} className="flex gap-3">
                      <dt className="w-28 shrink-0 text-cell text-fg-muted">{group.label}</dt>
                      <dd className="m-0 flex min-w-0 flex-wrap gap-1.5">
                        {group.names.map((name) => (
                          <Badge key={name} variant="neutral">{name}</Badge>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </SectionCard>

            {/* 🔴 年数を算出できるデータが無ければセクションごと出さない（人間の指示 §7-2）。 */}
            {experience.length === 0 ? null : (
              <SectionCard title={t('engineers.detail.card.experience')} section="experience">
                <dl className="m-0 flex flex-col">
                  {experience.map((row) => (
                    <div key={row.key} className="flex items-baseline justify-between gap-3 border-b border-border-row py-1.5 last:border-b-0">
                      <dt className="min-w-0 break-words text-body text-fg">{row.name}</dt>
                      <dd className="m-0 shrink-0 text-body font-semibold text-fg tabular-nums">{row.years}</dd>
                    </div>
                  ))}
                </dl>
              </SectionCard>
            )}

            {/* 🔴 T-05-06: 版の管理（アップロード・最新の切替・削除・中身の閲覧）は `S-008` に一本化する。 */}
            <SectionCard
              title={t('engineers.detail.card.files')}
              action={
                <Link className={CARD_ACTION_LINK_CLASSES} href={skillSheetsHref} data-testid="engineer-detail-skill-sheets-link">
                  {t('engineers.detail.link.manageFiles')}
                </Link>
              }
              section="skill-sheets"
            >
              {sheetItems.length === 0 ? (
                <p className="m-0 text-body text-fg-muted" data-testid="engineer-detail-skill-sheets-lead">
                  {t('engineers.detail.empty.files')}
                </p>
              ) : (
                <ul className="m-0 flex list-none flex-col p-0">
                  {sheetItems.map((item) => (
                    <li key={item.id} className="flex items-start gap-3 border-b border-border-row py-2 first:pt-0 last:border-b-0 last:pb-0" data-testid={`engineer-detail-file-${item.id}`}>
                      <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-xs border border-border bg-bg-subtle text-micro font-semibold text-fg-muted">
                        {item.format}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <p className="m-0 flex flex-wrap items-center gap-2 text-body font-medium text-fg">
                            {item.title}
                            {item.isLatest ? <Badge variant="success">{t('skillSheets.versions.latestBadge')}</Badge> : null}
                          </p>
                          {/* 🔴 ダウンロードは `CLEAN` かつ `VIEWER` でないときだけ描く（`F-011 AC-1` / `F-012 AC-3`）。 */}
                          {canDownload && isSkillSheetShareable(item.scanStatus) ? (
                            <SkillSheetDownloadButton
                              skillSheetId={item.id}
                              label={t('skillSheets.actions.download')}
                              submittingLabel={t('skillSheets.actions.downloadSubmitting')}
                              errorLabel={t('engineers.detail.files.downloadError')}
                            />
                          ) : null}
                        </div>
                        <p className={cn('m-0 mt-1 text-xs', item.scanStatus === 'CLEAN' ? 'text-fg-muted' : item.scanStatus === 'INFECTED' ? 'text-danger' : 'text-warning')}>
                          {item.size} ・ {item.uploadedOn} ・ {item.scanLabel}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title={t('engineers.detail.card.memos')}
              action={<a className={CARD_ACTION_LINK_CLASSES} href="#memos">{t('engineers.detail.link.seeAll')}</a>}
              section="memos"
            >
              {hasMemo ? memoBlocks(3) : <EmptyLine text={t('engineers.detail.empty.memos')} actionHref={canEdit ? editHref : null} />}
            </SectionCard>

            <SectionCard
              title={t('engineers.detail.card.activity')}
              note={activity.length > 0 ? t('engineers.detail.card.activityNote').replace('{count}', String(Math.min(activity.length, ACTIVITY_CARD_LIMIT))) : undefined}
              action={activity.length > ACTIVITY_CARD_LIMIT ? <a className={CARD_ACTION_LINK_CLASSES} href="#memos">{t('engineers.detail.link.seeAll')}</a> : null}
              section="activity"
            >
              <ActivityList items={activity.slice(0, ACTIVITY_CARD_LIMIT)} />
            </SectionCard>

            {/* 🔴 T-08-02: `S-015`（匿名共有の設定）への導線は取引先ロールだけ。三点リーダーにもあるが、
                「稼働が決まったので共有を止める」を 1 手で辿れるよう右カラムの下端にも残す。
                ⚠️ この画面から共有を切り替えない（`S-015` の確認ステップを必ず通す）。 */}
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
      </PageBody>
    </main>
  );
}

// ============================================================================
// この画面の器（いずれも状態を持たない。面は `Card` だけが持つ）
// ============================================================================

function SectionCard({
  title,
  note,
  action,
  section,
  children,
}: {
  readonly title: string;
  readonly note?: string;
  readonly action?: ReactNode;
  /** `engineer-detail-${section}`（`id` と `data-testid`）。 */
  readonly section: string;
  readonly children: ReactNode;
}) {
  return (
    <Card id={`engineer-detail-${section}`} data-testid={`engineer-detail-${section}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="m-0 text-lg font-semibold text-fg">
          {title}
          {note === undefined ? null : <span className="ml-1 text-xs font-normal text-fg-muted">{note}</span>}
        </h2>
        {action ?? null}
      </div>
      <div className="px-4 py-4">{children}</div>
    </Card>
  );
}

function InfoRows({ rows }: { readonly rows: readonly EngineerInfoRow[] }) {
  return (
    <dl className="m-0">
      {rows.map((row) => (
        <div key={row.key} className="flex gap-3 border-b border-border-row py-2 last:border-b-0">
          <dt className="w-28 shrink-0 text-body text-fg-muted">{row.label}</dt>
          <dd
            className={cn('m-0 min-w-0 whitespace-pre-wrap break-words text-body', row.unset ? 'text-fg-muted' : 'text-fg')}
            data-testid={`engineer-detail-basic-${row.key}`}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function EmptyLine({ text, actionHref }: { readonly text: string; readonly actionHref: string | null }) {
  return (
    <p className="m-0 flex flex-wrap items-center gap-3 text-body text-fg-muted">
      {text}
      {actionHref === null ? null : (
        <Link className={CARD_ACTION_LINK_CLASSES} href={actionHref}>
          {t('engineers.detail.link.edit')}
        </Link>
      )}
    </p>
  );
}

function CareerTimeline({ items }: { readonly items: readonly EngineerCareerTimelineItem[] }) {
  return (
    <ol className="m-0 list-none p-0" data-testid="engineer-detail-career-table">
      {items.map((item) => (
        <li
          key={item.id}
          className="grid grid-cols-1 gap-2 border-b border-border-row py-3 first:pt-0 last:border-b-0 last:pb-0 sm:grid-cols-4 sm:gap-4"
          data-testid={`engineer-detail-career-row-${item.id}`}
        >
          <div className="flex gap-2 sm:flex-col sm:gap-0">
            <p className="m-0 text-body font-semibold text-fg tabular-nums">{item.period}</p>
            {item.duration === null ? null : <p className="m-0 text-cell text-fg-muted">（{item.duration}）</p>}
          </div>
          <div className="min-w-0 sm:col-span-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="m-0 break-words text-body font-semibold text-fg">{item.role}</p>
              <span className="text-micro text-fg-muted">{item.source}</span>
            </div>
            {/* 業務内容は折り返して全文（改行も保つ）。 */}
            <p className="mt-1 mb-0 whitespace-pre-wrap break-words text-body leading-relaxed text-fg">{item.description}</p>
            {item.technologies.length === 0 ? null : (
              <ul className="mt-2 mb-0 flex list-none flex-wrap gap-1.5 p-0">
                {item.technologies.map((tech) => (
                  <li key={tech}>
                    <Badge variant="neutral">{tech}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function MemoBlock({
  label,
  privateMark,
  text,
  collapsedLines,
  field,
}: {
  readonly label: string;
  readonly privateMark?: string;
  readonly text: string | null;
  readonly collapsedLines: 3 | 6;
  readonly field: 'publicMemo' | 'internalMemo';
}) {
  if (!text) return null;
  return (
    <div>
      <p className="m-0 text-cell font-medium text-fg-muted">
        {label}
        {privateMark === undefined ? null : <span className="ml-2 text-warning">{privateMark}</span>}
      </p>
      <ExpandableText
        className="mt-1"
        text={text}
        collapsedLines={collapsedLines}
        moreLabel={t('engineers.detail.more')}
        lessLabel={t('engineers.detail.less')}
        data-testid={`engineer-detail-basic-${field}`}
      />
    </div>
  );
}

function ActivityList({ items }: { readonly items: readonly EngineerActivityItem[] }) {
  if (items.length === 0) return <p className="m-0 text-body text-fg-muted">{t('engineers.detail.empty.activity')}</p>;
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {items.map((item) => (
        <li key={item.key} className="flex items-start gap-3 border-b border-border-row py-2 first:pt-0 last:border-b-0 last:pb-0">
          <Badge variant={item.kind === 'PROPOSAL' ? 'brand' : 'neutral'} className="w-16 shrink-0">
            {item.kindLabel}
          </Badge>
          <span className="shrink-0 text-cell text-fg-muted tabular-nums">{item.date}</span>
          {item.href === null ? (
            <span className="min-w-0 break-words text-cell text-fg">{item.text}</span>
          ) : (
            <Link className={cn('min-w-0 break-words', INLINE_TEXT_LINK_CLASSES)} href={item.href}>
              {item.text}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
