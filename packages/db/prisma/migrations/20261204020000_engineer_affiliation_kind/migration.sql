-- ✅ 2026-12-04（宮田の指示。暫定: Issue #254 で確認中）: 自社台帳の人材の「所属」（自社 / BP）と、BP のときの「商流（何社先）」。
-- 所属区分（employment_type: プロパー / フリーランス）とは独立した軸。所属企業名は既存の affiliation_label を使う。
-- 列の追加のみ（既存行は既定値 OWN）。app_platform / app_gate_probe は列単位の GRANT なので、新しい列は読めないまま。
ALTER TABLE "engineers" ADD COLUMN "affiliation_kind" TEXT NOT NULL DEFAULT 'OWN';
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_affiliation_kind_check"
  CHECK ("affiliation_kind" IN ('OWN', 'BP'));
ALTER TABLE "engineers" ADD COLUMN "commercial_tier" INTEGER;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_commercial_tier_check"
  CHECK ("commercial_tier" IS NULL OR ("commercial_tier" BETWEEN 1 AND 5));
