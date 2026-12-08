ALTER TABLE partner_companies
  ADD COLUMN billing_email TEXT,
  ADD COLUMN external_content_visible BOOLEAN NOT NULL DEFAULT TRUE;

-- 公開先の個別指定に加え、会社単位の非公開を案件と要件の参照にも適用する。
CREATE POLICY project_visibilities_partner_directory_select ON project_visibilities
  AS RESTRICTIVE FOR SELECT TO app_tenant
  USING (
    app_is_host()
    OR EXISTS (
      SELECT 1 FROM partner_companies pc
      WHERE pc.tenant_id = app_tenant_id()
        AND pc.id = app_partner_id()
        AND pc.external_content_visible
    )
  );
