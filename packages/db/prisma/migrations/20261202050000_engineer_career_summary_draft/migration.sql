-- ✅ 2026-12-02（宮田の指示）: 人材の「経歴サマリ」を AI（`proposal-drafter`。CLAUDE.md §12.2）で下書きする。
-- 列の追加のみ（既存行は書き換えない。RLS のポリシーは行単位であり変わらない。app_platform / app_gate_probe は
-- 列単位の GRANT なので、新しい列は読めないまま＝運営者にもゲートにも内容が届かない）。
--
-- - career_summary_draft         … 都度承認（既定）のときの下書き。🔴 採用されるまで career_summary を書き換えない
-- - career_summary_ai_*          … 最後の生成の出所（ロール・プロンプト版・モデル・生成日時・入力のハッシュ）と帰結
-- - career_summary_ai_previous   … 自動承認で career_summary を上書きしたときの直前の値（巻き戻せるように。§12.4）
ALTER TABLE "engineers" ADD COLUMN "career_summary_draft" TEXT;
ALTER TABLE "engineers" ADD COLUMN "career_summary_ai_role" TEXT;
ALTER TABLE "engineers" ADD COLUMN "career_summary_ai_prompt_version" TEXT;
ALTER TABLE "engineers" ADD COLUMN "career_summary_ai_model" TEXT;
ALTER TABLE "engineers" ADD COLUMN "career_summary_ai_generated_at" TIMESTAMPTZ(3);
ALTER TABLE "engineers" ADD COLUMN "career_summary_ai_input_hash" TEXT;
ALTER TABLE "engineers" ADD COLUMN "career_summary_ai_outcome" TEXT;
ALTER TABLE "engineers" ADD COLUMN "career_summary_ai_outcome_at" TIMESTAMPTZ(3);
ALTER TABLE "engineers" ADD COLUMN "career_summary_ai_previous" TEXT;

ALTER TABLE "engineers" ADD CONSTRAINT "engineers_career_summary_draft_length_check"
  CHECK ("career_summary_draft" IS NULL OR char_length("career_summary_draft") <= 2000);
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_career_summary_ai_previous_length_check"
  CHECK ("career_summary_ai_previous" IS NULL OR char_length("career_summary_ai_previous") <= 2000);
-- 🔴 このロール以外の生成物を書かない（経歴サマリの下書きは proposal-drafter の成果物）。
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_career_summary_ai_role_check"
  CHECK ("career_summary_ai_role" IS NULL OR "career_summary_ai_role" = 'proposal-drafter');
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_career_summary_ai_input_hash_check"
  CHECK ("career_summary_ai_input_hash" IS NULL OR "career_summary_ai_input_hash" ~ '^[0-9a-f]{64}$');
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_career_summary_ai_outcome_check"
  CHECK ("career_summary_ai_outcome" IS NULL OR "career_summary_ai_outcome" IN
    ('DRAFT', 'AUTO_APPLIED', 'ADOPTED', 'DISCARDED', 'SKIPPED_QUOTA', 'SKIPPED_COST_LIMIT', 'FAILED'));
-- 🔴 生成物には出所を必ず添える（docs/05 §7.3 の記録の強制手段 ② と同じ。下書き・自動適用は出所が NOT NULL）。
-- ⚠️ 「帰結が DRAFT なら下書きがある」は課さない: 保持期間の削除（`PURGE_SPEC`）は下書きの列だけを NULL にするため、
--    課すと削除が CHECK で落ちる。下書きが NULL の DRAFT は「下書き無し」として扱う（採用・破棄は 409）。
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_career_summary_draft_provenance_check"
  CHECK (
    -- 🔴 `=` ではなく IS NOT DISTINCT FROM（帰結が NULL のとき `=` は NULL になり CHECK を素通りする）。
    ("career_summary_draft" IS NULL OR "career_summary_ai_outcome" IS NOT DISTINCT FROM 'DRAFT')
    AND (
      "career_summary_ai_outcome" IS NULL
      OR "career_summary_ai_outcome" NOT IN ('DRAFT', 'AUTO_APPLIED', 'ADOPTED', 'DISCARDED')
      OR (
        "career_summary_ai_role" IS NOT NULL
        AND "career_summary_ai_prompt_version" IS NOT NULL
        AND "career_summary_ai_model" IS NOT NULL
        AND "career_summary_ai_generated_at" IS NOT NULL
        AND "career_summary_ai_input_hash" IS NOT NULL
      )
    )
  );
