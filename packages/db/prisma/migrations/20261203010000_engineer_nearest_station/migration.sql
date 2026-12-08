-- ✅ 2026-12-03（宮田の指示）: 人材の「最寄り駅」。自由記述（50 文字まで）。列の追加のみ
-- （既存行は書き換えない。RLS のポリシーは行単位であり変わらない。app_platform / app_gate_probe は列単位の
-- GRANT なので、新しい列は読めないまま＝運営者にもゲートにも内容が届かない）。
ALTER TABLE "engineers" ADD COLUMN "nearest_station" TEXT;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_nearest_station_length_check"
  CHECK ("nearest_station" IS NULL OR char_length("nearest_station") <= 50);
