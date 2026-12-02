-- ✅ 2026-12-02: 「週○日リモート希望」の日数は、勤務形態が PARTIAL_REMOTE の行にしか持たせない
-- （サービスの `remoteDaysToStore` と同じ規則を DB でも担保する二重防御。コードレビューの指摘）。
-- 🔴 既存行の書き換えは無い（日数の列は直前の migration で入ったばかりで、サービスは規則外の値を書かない）。
--    万一の規則外の行があれば ADD CONSTRAINT が失敗して止まる（黙って直さない）。
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_remote_days_mode_check"
  CHECK ("remote_days_per_week" IS NULL OR "remote_mode" = 'PARTIAL_REMOTE');
