ALTER TABLE calendar_events ADD COLUMN invited_user_ids uuid[] NOT NULL DEFAULT '{}';

ALTER POLICY calendar_events_select ON calendar_events USING (
  tenant_id = app_tenant_id()
  AND (owner_id = app_actor_user_id() OR (
    (shared OR app_actor_user_id() = ANY(invited_user_ids)) AND EXISTS (
      SELECT 1 FROM memberships
      WHERE memberships.tenant_id = calendar_events.tenant_id
        AND memberships.user_id = calendar_events.owner_id
        AND memberships.revoked_at IS NULL
        AND memberships.partner_company_id IS NOT DISTINCT FROM app_partner_id()
    )
  ))
);
