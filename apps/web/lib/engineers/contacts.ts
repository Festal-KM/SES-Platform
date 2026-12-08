// apps/web/lib/engineers/contacts.ts
// ✅ 2026-12-04（docs/04 §S-006 改訂 52。宮田の指示「基本情報に連絡先情報とかもないね」）:
//    人材詳細の「連絡先」セクションが読む値（メール・電話）。
//
// 🔴 読むのは**その人材を編集できる利用者のときだけ**（呼び出し側 = `page.tsx` が `canEdit` で判断する）。
//    `S-007`（`readEngineerForEdit`）で連絡先を見られるのと同じ範囲であり、`VIEWER` には出さない。
// 🔴 `GET /api/engineers/{id}`（#17）の応答には足さない（API の形は変えない。画面のサーバ部品だけが読む）。
// 🔴 監査ログは書かない —— 同じ画面の表示で `readEngineerDetail` が `engineer.view` を記録済み（連絡先は
//    その閲覧の一部として表示される）。境界外・不存在は `null`（RLS が行を返さない）。
//
// ✅ 2026-12-04（改訂 52）: 経歴サマリの AI 下書き（`S-007` と同じ `CareerSummaryDraftPanel` を詳細の経歴サマリの
//    セクションでも使う）。🔴 `readEngineerForEdit` と同じ条件 —— ホストの利用者が自社所属の人材を開いたときだけ非 null。
import {
  CAREER_SUMMARY_DRAFT_VIEW_SELECT,
  toCareerSummaryDraftView,
  withTenant,
  type AuthenticatedTenantCtx,
  type CareerSummaryDraftView,
} from '@ses/db';

export type EngineerContactView = { readonly email: string | null; readonly phone: string | null };

export type EngineerEditExtras = {
  readonly contact: EngineerContactView;
  readonly careerSummaryDraft: CareerSummaryDraftView | null;
};

export async function readEngineerEditExtras(ctx: AuthenticatedTenantCtx, engineerId: string): Promise<EngineerEditExtras | null> {
  return withTenant(ctx, async (db) => {
    const row = await db.engineer.findFirst({
      where: { id: engineerId },
      select: { contactEmail: true, contactPhone: true, ownerPartnerCompanyId: true, ...CAREER_SUMMARY_DRAFT_VIEW_SELECT },
    });
    if (row === null) return null;
    const draftVisible = ctx.partnerCompanyId === null && row.ownerPartnerCompanyId === null;
    return {
      contact: { email: row.contactEmail, phone: row.contactPhone },
      careerSummaryDraft: draftVisible ? toCareerSummaryDraftView(row) : null,
    };
  });
}
