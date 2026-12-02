-- ✅ 2026-12-02（宮田の指示）: 人材の「公開メモ」「内部メモ」。列の追加のみ（既存行は書き換えない。
-- RLS のポリシーは行単位であり変わらない。app_platform / app_gate_probe は列単位の GRANT なので、
-- 新しい列は読めないまま＝運営者にもゲートにも内容が届かない）。
ALTER TABLE "engineers" ADD COLUMN "public_memo" TEXT;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_public_memo_length_check"
  CHECK ("public_memo" IS NULL OR char_length("public_memo") <= 2000);
ALTER TABLE "engineers" ADD COLUMN "internal_memo" TEXT;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_internal_memo_length_check"
  CHECK ("internal_memo" IS NULL OR char_length("internal_memo") <= 2000);
