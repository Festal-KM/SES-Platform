CREATE TABLE calendar_events (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day text NOT NULL,
  title text NOT NULL,
  start text NOT NULL,
  "end" text NOT NULL,
  meeting text NOT NULL,
  shared boolean NOT NULL DEFAULT false
);

CREATE INDEX calendar_events_tenant_id_day_idx ON calendar_events (tenant_id, day);

ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events FORCE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON calendar_events TO app_tenant;

-- 利用者が共有を選んだ予定は、同じ所属の有効なメンバーにだけ表示する。
CREATE POLICY calendar_events_select ON calendar_events FOR SELECT TO app_tenant USING (
  tenant_id = app_tenant_id()
  AND (owner_id = app_actor_user_id() OR (
    shared AND EXISTS (
      SELECT 1 FROM memberships
      WHERE memberships.tenant_id = calendar_events.tenant_id
        AND memberships.user_id = calendar_events.owner_id
        AND memberships.revoked_at IS NULL
        AND memberships.partner_company_id IS NOT DISTINCT FROM app_partner_id()
    )
  ))
);

CREATE POLICY calendar_events_insert ON calendar_events FOR INSERT TO app_tenant WITH CHECK (
  tenant_id = app_tenant_id() AND owner_id = app_actor_user_id()
);

CREATE POLICY calendar_events_update ON calendar_events FOR UPDATE TO app_tenant USING (
  tenant_id = app_tenant_id() AND owner_id = app_actor_user_id()
) WITH CHECK (tenant_id = app_tenant_id() AND owner_id = app_actor_user_id());

CREATE POLICY calendar_events_delete ON calendar_events FOR DELETE TO app_tenant USING (
  tenant_id = app_tenant_id() AND owner_id = app_actor_user_id()
);
