-- ✅ 2026-12-02（宮田の指示）: 自社人材管理の一覧の「所属区分」（自社プロパー / 自社フリーランス）と、
-- 希望勤務形態「週○日リモート希望」の日数を持つ。どちらも列の追加のみ（RLS のポリシーは行単位であり変わらない）。
ALTER TABLE "engineers" ADD COLUMN "employment_type" TEXT;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_employment_type_check"
  CHECK ("employment_type" IN ('PROPER', 'FREELANCE'));
ALTER TABLE "engineers" ADD COLUMN "remote_days_per_week" INTEGER;
ALTER TABLE "engineers" ADD CONSTRAINT "engineers_remote_days_per_week_check"
  CHECK ("remote_days_per_week" BETWEEN 1 AND 5);
-- 既存の自社人材は「自社プロパー」とする（取引先の人材は未設定のまま）。
-- 🔴 `app_migrator` は NOBYPASSRLS かつ `engineers` は FORCE ROW LEVEL SECURITY のため、素の UPDATE は
--    0 行で「成功」する（HANDOFF の 2026-10-16 の事故。`20261016010000_project_status_two_values` と同じ手順）。
--    FORCE 解除 → UPDATE → 残存 0 件の検査（FORCE を戻す前）→ FORCE 復帰 → カタログ検査。
ALTER TABLE "engineers" NO FORCE ROW LEVEL SECURITY;

UPDATE "engineers" SET "employment_type" = 'PROPER'
 WHERE "owner_partner_company_id" IS NULL AND "employment_type" IS NULL;

DO $$
DECLARE remaining bigint;
BEGIN
  SELECT count(*) INTO remaining FROM "engineers"
   WHERE "owner_partner_company_id" IS NULL AND "employment_type" IS NULL;
  IF remaining <> 0 THEN
    RAISE EXCEPTION 'engineers.employment_type の移送が完了していません（残 % 行）', remaining;
  END IF;
END $$;

ALTER TABLE "engineers" FORCE ROW LEVEL SECURITY;

DO $$
DECLARE unforced text;
BEGIN
  SELECT string_agg(c.relname, ', ' ORDER BY c.relname) INTO unforced
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
     AND c.relrowsecurity AND NOT c.relforcerowsecurity;
  IF unforced IS NOT NULL THEN
    RAISE EXCEPTION 'FORCE ROW LEVEL SECURITY が戻っていない表があります: %', unforced;
  END IF;
END $$;
