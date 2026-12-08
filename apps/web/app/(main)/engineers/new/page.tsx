// apps/web/app/(main)/engineers/new/page.tsx
// `S-007` エンジニアの登録（新規）。docs/04 §S-007 / `F-008` / `F-010` / docs/05 §6.4 #16。T-05-01。
//
// 🔴 **`VIEWER` は到達できない**（docs/04 §S-007 権限差分）。画面で止めるのは補助であり、
//    拒否の本体は `#16` の `requireRole` / `requireNotViewer` である（`F-004 AC-9`）。
// 🔴 パートナー所属の利用者も到達してよい（自社エンジニアを登録する。`F-008` 関連ロール）。
//    所有パートナーは ctx から決まるので、画面に選択肢を出さない（`F-008 AC-2`）。
// 🔴 スキル辞書はサーバコンポーネントから直接読む（自己 fetch しない。`S-014` と同じ方針）。
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { PageBody } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { listSkills } from '../../../../lib/skills/service';
import { EngineerForm } from '../_form/engineer-form';
import { EngineerRegistration } from './engineer-registration';
import {
  availabilityOptions,
  EMPTY_ENGINEER_FORM_VALUES,
  ENGINEER_FORM_CANCEL_HREF,
  engineerFormMessages,
  ownershipLabel,
  prefectureOptions,
  remoteModeOptions,
  skillLevelOptions,
} from '../_form/form-props';
import { PageHeading } from '../../_shell/page-heading';
import { ENGINEER_NEW_TRAIL } from '../../../../lib/shell/page-trail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('engineers.new.title') };

const HOME_PATH = '/';

export default async function NewEngineerPage() {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.role === 'VIEWER') redirect(HOME_PATH);

  // 🔴 T-05-03: 辞書の読み取りは `#23`（`GET /api/skills`）と**同じ関数**を通す
  //    （`lib/skills/service.ts`）。画面用に別の読み取りを書くと、並び順と絞り込みが
  //    API と画面でずれる。
  const skillDictionary = (await listSkills(outcome.ctx, {})).items;

  return (
    // 🔴 幅は `PageBody` の 3 クラスが決める（`docs/04` §7.1 / `U-23`）。画面ファイルに
    //    `max-w-*` を書かない（検査 (c) / (k)）。
    // ⚠️ **2026-10-05: クラス C（読み幅 720px）→ クラス A（全幅）に変えた。** 人間提示の
    //    ワイヤーフレーム「SES Hub 新規人材登録ダッシュボード.png」が **3 カラム**
    //    （左: 縦ステッパー + 登録のポイント / 中央: 書類 + 基本情報 / 右: 諸条件 + 確認）であり、
    //    720px では成立しない。🔴 **クラス C の根拠（入力欄が伸びるとラベルと値の対応が
    //    追えない）は捨てていない** —— 左 224px / 右 320px を固定幅にして、入力欄が画面幅に
    //    つれて伸びるのは中央カラムだけにしてある（`engineer-form.tsx` の 🔴）。
    //    🔴 `docs/04` §7.1 の表は `S-007` を C に割り当てたままであり、**食い違いは完了報告で
    //    上流へ申し送る**（`CLAUDE.md` §8.7。本タスクは `docs/**` を触らない）。
    <main className="py-6">
      <PageBody widthClass="full">
      {/* 🔴 T-05-09 / T-12-21: 「人材」は `S-005`（一覧）へのリンクである（戻り経路を文字だけにしない）。
          パンくずの表は `lib/shell/page-trail.ts`（保存・キャンセルの戻り先と同じ値）。 */}
      {/* ✅ 2026-12-03: ホストの登録画面は見出しと手順（ステッパー）を同じ行に置くため、見出しは画面側で描く。 */}
      <PageHeading trail={ENGINEER_NEW_TRAIL} title={outcome.ctx.partnerCompanyId === null ? null : t('engineers.new.title')} />
      {/* ✅ 2026-12-03（宮田の指示）: ホストは「AI で自動入力 / 手動で入力」の登録画面。
          取引先の利用者は AI の取り込み（`POST /api/ai-intake` はホスト専用）を使えないので、従来のフォーム。 */}
      {outcome.ctx.partnerCompanyId === null ? (
        <EngineerRegistration
          initial={EMPTY_ENGINEER_FORM_VALUES}
          skillDictionary={skillDictionary}
          availabilityOptions={availabilityOptions}
          remoteModeOptions={remoteModeOptions}
          prefectureOptions={prefectureOptions}
          cancelHref={ENGINEER_FORM_CANCEL_HREF}
          messages={engineerFormMessages(ownershipLabel(outcome.ctx.partnerCompanyId))}
        />
      ) : (
        <EngineerForm
          mode="CREATE"
          canUseResidence={false}
          engineerId={null}
          initial={EMPTY_ENGINEER_FORM_VALUES}
          skillDictionary={skillDictionary}
          availabilityOptions={availabilityOptions}
          remoteModeOptions={remoteModeOptions}
          prefectureOptions={prefectureOptions}
          levelOptions={skillLevelOptions}
          cancelHref={ENGINEER_FORM_CANCEL_HREF}
          messages={engineerFormMessages(ownershipLabel(outcome.ctx.partnerCompanyId))}
        />
      )}
      </PageBody>
    </main>
  );
}
