BEGIN;

CREATE ROLE saas_node NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

CREATE TABLE node_account (
    user_id text PRIMARY KEY REFERENCES "AspNetUsers"("Id"),
    normalized_email text NOT NULL UNIQUE,
    email_confirmed boolean NOT NULL DEFAULT false,
    password_salt bytea,
    password_hash bytea,
    totp_secret bytea,
    totp_enabled boolean NOT NULL DEFAULT false,
    failed_attempts integer NOT NULL DEFAULT 0,
    locked_until timestamptz,
    credential_revision integer NOT NULL DEFAULT 1,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((password_salt IS NULL) = (password_hash IS NULL))
);
CREATE TABLE node_session (
    id_hash bytea PRIMARY KEY,
    user_id text NOT NULL REFERENCES node_account(user_id) ON DELETE CASCADE,
    mfa_verified boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    CHECK (expires_at > created_at)
);
CREATE INDEX node_session_expiry ON node_session(expires_at);
CREATE TABLE node_recovery (
    token_hash bytea PRIMARY KEY,
    user_id text NOT NULL REFERENCES node_account(user_id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    used_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE node_rate_limit (
    bucket text PRIMARY KEY,
    attempts integer NOT NULL,
    window_started timestamptz NOT NULL
);

CREATE POLICY portal_site_private ON portal_site USING (in_scope(tenant_id,primary_branch_id,true))
    WITH CHECK (in_scope(tenant_id,primary_branch_id,true));
CREATE POLICY portal_location_private ON portal_location USING (in_scope(tenant_id,branch_id,true))
    WITH CHECK (in_scope(tenant_id,branch_id,true));
CREATE POLICY portal_worker_private ON portal_worker USING (in_scope(tenant_id,branch_id,true))
    WITH CHECK (in_scope(tenant_id,branch_id,true));
GRANT SELECT,INSERT,UPDATE,DELETE ON portal_site,portal_location,portal_worker TO saas_node;

CREATE FUNCTION audit_portal_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public AS $$
DECLARE row_data jsonb := CASE WHEN TG_OP='DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
DECLARE t uuid := (row_data->>'tenant_id')::uuid;
DECLARE b uuid := nullif(row_data->>'branch_id','')::uuid;
BEGIN
    INSERT INTO security_event(tenant_id,branch_id,actor,kind,previous,current_value,reason)
    VALUES(t,b,coalesce(nullif(current_setting('app.actor',true),''),session_user),'portal_publication',
        CASE WHEN TG_OP='INSERT' THEN NULL ELSE to_jsonb(OLD) END,
        CASE WHEN TG_OP='DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END,
        coalesce(nullif(current_setting('app.reason',true),''),'Actualización de publicación'));
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION audit_portal_change() FROM PUBLIC;
CREATE TRIGGER portal_site_audit AFTER INSERT OR UPDATE OR DELETE ON portal_site FOR EACH ROW EXECUTE FUNCTION audit_portal_change();
CREATE TRIGGER portal_location_audit AFTER INSERT OR UPDATE OR DELETE ON portal_location FOR EACH ROW EXECUTE FUNCTION audit_portal_change();
CREATE TRIGGER portal_worker_audit AFTER INSERT OR DELETE ON portal_worker FOR EACH ROW EXECUTE FUNCTION audit_portal_change();

GRANT USAGE ON SCHEMA public TO saas_node;
GRANT SELECT ON "AspNetUsers" TO saas_node;
GRANT SELECT ON tenant,branch,membership,entitlement,security_event,business_configuration,feature_flag,
    platform_assignment,business_onboarding,security_schema TO saas_node;
GRANT SELECT,INSERT,UPDATE(origin,starts,ends,revision,reason) ON entitlement TO saas_node;
GRANT SELECT,INSERT,UPDATE(enabled,revision,reason) ON feature_flag TO saas_node;
GRANT SELECT,INSERT,UPDATE(role,active,revision) ON membership TO saas_node;
GRANT INSERT,UPDATE("Value") ON "AspNetUserTokens" TO saas_node;
GRANT SELECT,INSERT,UPDATE,DELETE ON node_account,node_session,node_recovery,node_rate_limit TO saas_node;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO saas_node;
GRANT EXECUTE ON FUNCTION contexts(),in_scope(uuid,uuid,boolean),can_register_business(),
    register_business(text,text,text),register_branch(uuid,uuid,text,text),platform_contexts(),
    platform_scope(uuid,uuid,boolean,boolean),platform_states(uuid,uuid),
    switch_platform_state(uuid,uuid,boolean,boolean,integer,text),public_catalog(uuid,uuid),read_portal(text,text)
    TO saas_node;

INSERT INTO security_schema(version) VALUES (32);
COMMIT;
