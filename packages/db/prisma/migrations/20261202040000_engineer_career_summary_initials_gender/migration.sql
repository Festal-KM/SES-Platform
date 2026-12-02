-- ✅ 2026-12-02（宮田の指示）: 人材の「経歴サマリ」「イニシャル」「性別」。いずれもコピペ用サマリだけに載る
-- （経歴サマリは最後の【経歴サマリ】、イニシャルと性別は先頭の【氏名】Y.Y(29歳/男性)）。列の追加のみ
-- （既存行は書き換えない。RLS のポリシーは行単位であり変わらない。app_platform / app_gate_probe は列単位の
-- GRANT なので、新しい列は読めないまま＝運営者にもゲートにも内容が届かない）。
ALTER TABLE "engineers" ADD COLUMN "career_summary" TEXT;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_career_summary_length_check"
  CHECK ("career_summary" IS NULL OR char_length("career_summary") <= 2000);
ALTER TABLE "engineers" ADD COLUMN "initials" VARCHAR(10);
-- 🔴 頭文字だけ（名字そのものを入れさせない。アプリの ENGINEER_INITIALS_PATTERN と同じ式）。
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_initials_format_check"
  CHECK ("initials" IS NULL OR "initials" ~ '^[A-Z]((\. ?| )[A-Z]){0,3}\.?$');
ALTER TABLE "engineers" ADD COLUMN "gender" TEXT;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_gender_check"
  CHECK ("gender" IS NULL OR "gender" IN ('MALE', 'FEMALE', 'OTHER'));
