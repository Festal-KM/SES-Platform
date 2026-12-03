-- ✅ 2026-12-03（宮田の指示「名前と経験年数ごと保存する」）: 辞書（skills）に無いスキルを人材の行に持つ。
-- 形は [{ "label": "…", "yearsOfExperience": n }]（アプリの Zod が検証する）。辞書に加わるまでの置き場であり、
-- 検索・マッチング・匿名候補・提案の凍結・AI 入力には使わない。列の追加のみ（既存行は '[]'）。
-- RLS は行単位であり engineers の C3 がそのまま効く。app_platform / app_gate_probe は列単位の GRANT なので
-- この列は読めないまま（運営者にもゲートにも内容が届かない）。
ALTER TABLE "engineers" ADD COLUMN "free_skills" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_free_skills_shape_check"
  CHECK (jsonb_typeof("free_skills") = 'array' AND jsonb_array_length("free_skills") <= 50);
