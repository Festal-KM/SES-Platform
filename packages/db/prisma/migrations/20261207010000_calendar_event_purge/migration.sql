-- テナントの消去手順で、予定に含まれる件名や会議URLも消去する。
CREATE POLICY calendar_events_purge_scope_select ON calendar_events FOR SELECT TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());

CREATE POLICY calendar_events_purge_scope_update ON calendar_events FOR UPDATE TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on())
  WITH CHECK (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());

CREATE POLICY calendar_events_purge_scope_delete ON calendar_events FOR DELETE TO app_tenant
  USING (tenant_id = app_tenant_id() AND app_is_host() AND app_purge_scope_on());
