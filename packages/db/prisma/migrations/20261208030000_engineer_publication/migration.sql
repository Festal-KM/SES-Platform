-- Issue #266: 自社人材の匿名情報を、選ばれた取引先にだけ公開する。
ALTER TABLE review_gates DROP CONSTRAINT review_gates_target_type_check;
ALTER TABLE review_gates ADD CONSTRAINT "review_gates_target_type_check" CHECK (target_type IN (
  'PROPOSAL', 'SKILL_SHEET_SHARE', 'PROJECT_PUBLISH', 'ENGINEER_PUBLISH', 'CHAT_ATTACHMENT', 'CONTRACT_DOCUMENT'
));

CREATE OR REPLACE FUNCTION inherit_review_gate_owner() RETURNS trigger
LANGUAGE plpgsql AS $BODY$
DECLARE
  v_owner uuid;
BEGIN
  CASE NEW.target_type
    WHEN 'PROPOSAL' THEN
      SELECT owner_partner_company_id INTO v_owner
        FROM proposals WHERE id = NEW.target_id AND tenant_id = NEW.tenant_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION
          'inherit_review_gate_owner: proposals（id=%）が見つからないか参照できません（review_gates.owner_partner_company_id の継承元。docs/05 §4.4.1）',
          NEW.target_id;
      END IF;
    WHEN 'SKILL_SHEET_SHARE' THEN
      SELECT owner_partner_company_id INTO v_owner
        FROM skill_sheets WHERE id = NEW.target_id AND tenant_id = NEW.tenant_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION
          'inherit_review_gate_owner: skill_sheets（id=%）が見つからないか参照できません（review_gates.owner_partner_company_id の継承元。docs/05 §4.4.1）',
          NEW.target_id;
      END IF;
    WHEN 'CHAT_ATTACHMENT' THEN
      SELECT owner_partner_company_id INTO v_owner
        FROM messages WHERE id = NEW.target_id AND tenant_id = NEW.tenant_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION
          'inherit_review_gate_owner: messages（id=%）が見つからないか参照できません（review_gates.owner_partner_company_id の継承元。docs/05 §4.4.1）',
          NEW.target_id;
      END IF;
    WHEN 'ENGINEER_PUBLISH' THEN
      SELECT owner_partner_company_id INTO v_owner
        FROM engineers WHERE id = NEW.target_id AND tenant_id = NEW.tenant_id
          AND owner_partner_company_id IS NULL;
      IF NOT FOUND OR NOT app_is_host() THEN
        RAISE EXCEPTION '公開対象は自社人材に限ります';
      END IF;
    WHEN 'PROJECT_PUBLISH', 'CONTRACT_DOCUMENT' THEN
      v_owner := NULL;
    ELSE
      RAISE EXCEPTION
        'inherit_review_gate_owner: 未対応の target_type です: %（docs/05 §4.4.1。REVIEW_GATE_TARGET_TYPES に新しい値を足す場合はこの CASE にも追加すること）',
        NEW.target_type;
  END CASE;

  NEW.owner_partner_company_id := v_owner;
  RETURN NEW;
END;
$BODY$;

CREATE TABLE engineer_publications (
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  engineer_id uuid NOT NULL,
  partner_company_id uuid NOT NULL,
  review_gate_id uuid NOT NULL REFERENCES review_gates(id) ON DELETE CASCADE,
  id uuid NOT NULL UNIQUE,
  UNIQUE (tenant_id, partner_company_id, id),
  PRIMARY KEY (tenant_id, engineer_id, partner_company_id),
  FOREIGN KEY (tenant_id, engineer_id) REFERENCES engineers(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, partner_company_id) REFERENCES partner_companies(tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX engineer_publications_tenant_partner_idx ON engineer_publications(tenant_id, partner_company_id);

ALTER TABLE engineer_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE engineer_publications FORCE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON engineer_publications TO app_tenant;
CREATE POLICY engineer_publications_host ON engineer_publications
  FOR ALL TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host())
  WITH CHECK (tenant_id = app_tenant_id() AND app_is_host());
-- 取引先が読む表には、台帳の ID や検査結果への参照を持たせない。
CREATE TABLE engineer_publication_profiles (
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  partner_company_id uuid NOT NULL,
  id uuid PRIMARY KEY,
  snapshot jsonb NOT NULL CHECK (
    snapshot ?& ARRAY['skills', 'yearsBand', 'priceBand', 'availabilityBand', 'prefecture', 'remoteMode']
    AND snapshot - ARRAY['skills', 'yearsBand', 'priceBand', 'availabilityBand', 'prefecture', 'remoteMode'] = '{}'::jsonb
  ),
  UNIQUE (tenant_id, partner_company_id, id),
  FOREIGN KEY (tenant_id, partner_company_id) REFERENCES partner_companies(tenant_id, id) ON DELETE CASCADE,
  CONSTRAINT engineer_pub_profiles_publication_fkey FOREIGN KEY (tenant_id, partner_company_id, id) REFERENCES engineer_publications(tenant_id, partner_company_id, id) ON DELETE CASCADE
);
CREATE INDEX engineer_publication_profiles_tenant_partner_idx ON engineer_publication_profiles(tenant_id, partner_company_id);
ALTER TABLE engineer_publication_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE engineer_publication_profiles FORCE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON engineer_publication_profiles TO app_tenant;
CREATE POLICY engineer_publication_profiles_host ON engineer_publication_profiles
  FOR ALL TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host())
  WITH CHECK (tenant_id = app_tenant_id() AND app_is_host());
CREATE POLICY engineer_publication_profiles_recipient ON engineer_publication_profiles
  FOR SELECT TO app_tenant USING (
    tenant_id = app_tenant_id() AND partner_company_id = app_partner_id()
    AND EXISTS (
      SELECT 1 FROM partner_companies AS pc
      WHERE pc.tenant_id = engineer_publication_profiles.tenant_id
        AND pc.id = engineer_publication_profiles.partner_company_id AND pc.external_content_visible
    )
  );

-- ゲートを通過した自社人材の公開行だけを作成できる。
CREATE FUNCTION enforce_engineer_publication_gate() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $BODY$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM review_gates AS g
    WHERE g.id = NEW.review_gate_id AND g.tenant_id = NEW.tenant_id
      AND g.target_type = 'ENGINEER_PUBLISH' AND g.target_id = NEW.engineer_id
      AND g.execution = 'DONE' AND g.pii_verdict = 'PASS'
      AND g.commerce_verdict = 'PASS' AND g.consistency_verdict = 'PASS'
  ) THEN
    RAISE EXCEPTION '通過済みの人材公開の検査結果が必要です';
  END IF;
  RETURN NEW;
END;
$BODY$;
CREATE TRIGGER engineer_publications_gate BEFORE INSERT ON engineer_publications
  FOR EACH ROW EXECUTE FUNCTION enforce_engineer_publication_gate();

CREATE POLICY engineer_publications_purge_scope_select ON engineer_publications FOR SELECT TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());
CREATE POLICY engineer_publications_purge_scope_update ON engineer_publications FOR UPDATE TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on())
  WITH CHECK (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());

CREATE POLICY engineer_publication_profiles_purge_scope_select ON engineer_publication_profiles FOR SELECT TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());
CREATE POLICY engineer_publication_profiles_purge_scope_update ON engineer_publication_profiles FOR UPDATE TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on())
  WITH CHECK (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());

GRANT DELETE ON engineer_publication_profiles TO app_tenant;
CREATE POLICY engineer_publication_profiles_purge_scope_delete ON engineer_publication_profiles FOR DELETE TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());

-- 台帳の保持期限で個人情報が削除されたとき、公開済みの匿名情報も同時に取り下げる。
CREATE FUNCTION revoke_purged_engineer_publication() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $BODY$
BEGIN
  DELETE FROM engineer_publications WHERE tenant_id = NEW.tenant_id AND engineer_id = NEW.id;
  RETURN NEW;
END;
$BODY$;
CREATE TRIGGER engineers_revoke_purged_publication AFTER UPDATE OF pii_purged_at ON engineers
  FOR EACH ROW WHEN (OLD.pii_purged_at IS NULL AND NEW.pii_purged_at IS NOT NULL)
  EXECUTE FUNCTION revoke_purged_engineer_publication();

CREATE POLICY engineer_publications_purge_scope_delete ON engineer_publications FOR DELETE TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());
