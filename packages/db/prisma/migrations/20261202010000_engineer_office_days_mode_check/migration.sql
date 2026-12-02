-- ✅ 2026-12-02: 「週○回まで出社可能」の回数は、勤務形態が PARTIAL_REMOTE の行にしか持たせない
-- （サービスの `officeDaysToStore` と同じ規則を DB でも担保する二重防御。コードレビューの指摘）。
-- 🔴 既存行の書き換えは無い（日数の列は直前の migration で入ったばかりで、サービスは規則外の値を書かない）。
--    万一の規則外の行があれば ADD CONSTRAINT が失敗して止まる（黙って直さない）。
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_office_days_mode_check"
  CHECK ("office_days_per_week" IS NULL OR "remote_mode" = 'PARTIAL_REMOTE');
