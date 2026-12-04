-- ✅ 2026-12-04（宮田の指示）: フリーランスの「本人希望単価」（月額・円。社内だけの仕入れ値）。列の追加のみ
-- （既存行は書き換えない。RLS は行単位で変わらない。app_platform / app_gate_probe は列単位の GRANT なので、
-- 新しい列は読めないまま＝運営者にもゲートにも値が届かない）。
ALTER TABLE "engineers" ADD COLUMN "desired_unit_price" INTEGER;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_desired_unit_price_check"
  CHECK ("desired_unit_price" IS NULL OR "desired_unit_price" >= 0);
