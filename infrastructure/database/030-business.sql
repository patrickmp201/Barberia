BEGIN;

CREATE TABLE business_configuration (
    tenant_id uuid NOT NULL REFERENCES tenant(id),
    branch_id uuid,
    scope_id uuid GENERATED ALWAYS AS (coalesce(branch_id,tenant_id)) STORED,
    id uuid NOT NULL,
    kind text NOT NULL CHECK (kind IN ('business','location','worker','service','hours','commission','product','theme','settings','business-settings','schedule-settings')),
    data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
    active boolean NOT NULL DEFAULT true,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 1 AND 160),
    worker_id uuid GENERATED ALWAYS AS ((data->>'workerId')::uuid) STORED,
    worker_kind text GENERATED ALWAYS AS ('worker'::text) STORED,
    CHECK ((kind IN ('business','business-settings')) = (branch_id IS NULL)),
    PRIMARY KEY (tenant_id, scope_id, kind, id),
    FOREIGN KEY (tenant_id, branch_id) REFERENCES branch(tenant_id, id),
    FOREIGN KEY (tenant_id, branch_id, worker_kind, worker_id)
        REFERENCES business_configuration(tenant_id, scope_id, kind, id)
);
ALTER TABLE business_configuration ENABLE ROW LEVEL SECURITY;
CREATE POLICY business_configuration_owner ON business_configuration
    USING (in_scope(tenant_id, branch_id, true))
    WITH CHECK (in_scope(tenant_id, branch_id, true));
GRANT SELECT, INSERT, UPDATE (data,active,revision,reason) ON business_configuration TO saas_app;
CREATE TRIGGER business_configuration_change AFTER INSERT OR UPDATE ON business_configuration
    FOR EACH ROW EXECUTE FUNCTION record_change();

CREATE FUNCTION register_branch(t uuid,source uuid,location_name text,reason text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE location uuid := gen_random_uuid();
BEGIN
    IF NOT in_scope(t,source,true) OR length(trim(location_name)) NOT BETWEEN 1 AND 100
       OR length(trim(reason)) NOT BETWEEN 1 AND 160 THEN
        RETURN NULL;
    END IF;
    INSERT INTO branch(tenant_id,id,name) VALUES(t,location,trim(location_name));
    PERFORM set_config('app.reason',reason,true);
    INSERT INTO membership(tenant_id,branch_id,user_id,role)
    VALUES(t,location,current_setting('app.actor'), 'owner');
    INSERT INTO security_event(tenant_id,branch_id,actor,kind,current_value,reason)
    VALUES(t,location,current_setting('app.actor'),'branch',jsonb_build_object('id',location,'name',trim(location_name)),reason);
    RETURN location;
END $$;
REVOKE ALL ON FUNCTION register_branch(uuid,uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION register_branch(uuid,uuid,text,text) TO saas_app;

CREATE TABLE business_onboarding(
    actor text PRIMARY KEY REFERENCES "AspNetUsers"("Id"),
    tenant_id uuid REFERENCES tenant(id)
);
ALTER TABLE business_onboarding ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION can_register_business() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
    SELECT EXISTS (SELECT FROM business_onboarding
        WHERE actor=current_setting('app.actor',true) AND tenant_id IS NULL)
$$;
CREATE FUNCTION register_business(business_name text,location_name text,reason text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE business uuid := gen_random_uuid(); location uuid := gen_random_uuid();
DECLARE owner_id text := current_setting('app.actor',true);
BEGIN
    PERFORM 1 FROM business_onboarding WHERE actor=owner_id AND tenant_id IS NULL FOR UPDATE;
    IF NOT FOUND OR length(trim(business_name)) NOT BETWEEN 1 AND 100
       OR length(trim(location_name)) NOT BETWEEN 1 AND 100 OR length(trim(reason)) NOT BETWEEN 1 AND 160 THEN
        RETURN NULL;
    END IF;
    INSERT INTO tenant(id,name) VALUES(business,trim(business_name));
    INSERT INTO branch(tenant_id,id,name) VALUES(business,location,trim(location_name));
    PERFORM set_config('app.reason',reason,true);
    INSERT INTO membership(tenant_id,branch_id,user_id,role) VALUES(business,location,owner_id,'owner');
    INSERT INTO security_event(tenant_id,branch_id,actor,kind,current_value,reason)
    VALUES(business,location,owner_id,'business_registration',
        jsonb_build_object('name',trim(business_name),'location',trim(location_name)),reason);
    UPDATE business_onboarding SET tenant_id=business WHERE actor=owner_id;
    RETURN business;
END $$;
REVOKE ALL ON FUNCTION can_register_business(),register_business(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION can_register_business(),register_business(text,text,text) TO saas_app;

CREATE FUNCTION sync_configuration_name() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
    IF NEW.active AND NEW.kind='business' THEN
        UPDATE tenant SET name=NEW.data->>'name' WHERE id=NEW.tenant_id;
    ELSIF NEW.active AND NEW.kind='location' THEN
        UPDATE branch SET name=NEW.data->>'name' WHERE (tenant_id,id)=(NEW.tenant_id,NEW.branch_id);
    END IF;
    RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION sync_configuration_name() FROM PUBLIC;
CREATE TRIGGER sync_configuration_name AFTER INSERT OR UPDATE ON business_configuration
    FOR EACH ROW EXECUTE FUNCTION sync_configuration_name();

ALTER TABLE security_event ADD COLUMN id bigint GENERATED ALWAYS AS IDENTITY UNIQUE;
ALTER TABLE tenant ADD COLUMN admin_revision integer NOT NULL DEFAULT 1;
ALTER TABLE branch ADD COLUMN admin_revision integer NOT NULL DEFAULT 1;

CREATE TABLE platform_assignment(
    actor text REFERENCES "AspNetUsers"("Id"),
    tenant_id uuid,
    branch_id uuid,
    manage_business boolean NOT NULL DEFAULT false,
    can_revert boolean NOT NULL DEFAULT false,
    PRIMARY KEY(actor,tenant_id,branch_id),
    FOREIGN KEY(tenant_id,branch_id) REFERENCES branch(tenant_id,id)
);
ALTER TABLE platform_assignment ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION platform_scope(t uuid,b uuid,business boolean DEFAULT false,reverse_change boolean DEFAULT false)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
    SELECT current_setting('app.platform_mfa',true) IS NOT DISTINCT FROM 'true' AND EXISTS(
        SELECT FROM platform_assignment p JOIN branch l ON (l.tenant_id,l.id)=(p.tenant_id,p.branch_id)
        JOIN tenant x ON x.id=p.tenant_id
        WHERE p.actor=current_setting('app.actor',true)
          AND p.tenant_id=t AND p.tenant_id::text=current_setting('app.tenant',true)
          AND p.branch_id::text=current_setting('app.branch',true)
          AND (b=p.branch_id OR (b IS NULL AND p.manage_business))
          AND (NOT business OR p.manage_business) AND (NOT reverse_change OR p.can_revert))
$$;
CREATE FUNCTION platform_contexts() RETURNS TABLE(tenant_id uuid,branch_id uuid,business text,location text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
    SELECT t.id,b.id,t.name,b.name FROM platform_assignment p
    JOIN tenant t ON t.id=p.tenant_id JOIN branch b ON (b.tenant_id,b.id)=(p.tenant_id,p.branch_id)
    WHERE current_setting('app.platform_mfa',true)='true'
      AND p.actor=current_setting('app.actor',true)
$$;
REVOKE ALL ON FUNCTION platform_scope(uuid,uuid,boolean,boolean),platform_contexts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION platform_scope(uuid,uuid,boolean,boolean),platform_contexts() TO saas_app;

CREATE FUNCTION platform_states(t uuid,b uuid) RETURNS TABLE(business boolean,active boolean,revision integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
    SELECT false,l.active,l.admin_revision FROM branch l
    WHERE (l.tenant_id,l.id)=(t,b) AND platform_scope(t,b)
    UNION ALL
    SELECT true,x.active,x.admin_revision FROM tenant x
    WHERE x.id=t AND platform_scope(t,NULL,true)
$$;
CREATE FUNCTION switch_platform_state(t uuid,b uuid,business boolean,enabled boolean,expected integer,reason text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE previous_state boolean; scope uuid := CASE WHEN business THEN NULL ELSE b END;
BEGIN
    IF NOT platform_scope(t,scope,true) OR length(trim(reason)) NOT BETWEEN 1 AND 160 THEN RETURN false; END IF;
    IF business THEN
        SELECT active INTO previous_state FROM tenant WHERE id=t AND admin_revision=expected FOR UPDATE;
        IF NOT FOUND THEN RETURN false; END IF;
        UPDATE tenant SET active=enabled,admin_revision=admin_revision+1 WHERE id=t;
    ELSE
        SELECT active INTO previous_state FROM branch WHERE (tenant_id,id)=(t,b) AND admin_revision=expected FOR UPDATE;
        IF NOT FOUND THEN RETURN false; END IF;
        UPDATE branch SET active=enabled,admin_revision=admin_revision+1 WHERE (tenant_id,id)=(t,b);
    END IF;
    INSERT INTO security_event(tenant_id,branch_id,actor,kind,previous,current_value,reason)
    VALUES(t,scope,current_setting('app.actor'),'platform_state',
        jsonb_build_object('active',previous_state,'revision',expected),
        jsonb_build_object('active',enabled,'revision',expected+1),reason);
    RETURN true;
END $$;
REVOKE ALL ON FUNCTION platform_states(uuid,uuid),switch_platform_state(uuid,uuid,boolean,boolean,integer,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION platform_states(uuid,uuid),switch_platform_state(uuid,uuid,boolean,boolean,integer,text) TO saas_app;
CREATE POLICY entitlement_platform ON entitlement
    USING (platform_scope(tenant_id,branch_id)) WITH CHECK (platform_scope(tenant_id,branch_id));
GRANT INSERT,UPDATE(origin,starts,ends,revision,reason) ON entitlement TO saas_app;
CREATE POLICY security_event_platform ON security_event FOR SELECT
    USING (kind IN ('entitlement','feature_flag','platform_state') AND platform_scope(tenant_id,branch_id));

CREATE TABLE feature_flag(
    tenant_id uuid NOT NULL REFERENCES tenant(id),
    branch_id uuid,
    feature text NOT NULL CHECK(feature IN ('directory','schedule','queue')),
    enabled boolean NOT NULL,
    revision int NOT NULL DEFAULT 1,
    reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 160),
    CHECK(feature <> 'directory' OR branch_id IS NULL),
    UNIQUE NULLS NOT DISTINCT(tenant_id,branch_id,feature),
    FOREIGN KEY(tenant_id,branch_id) REFERENCES branch(tenant_id,id)
);
ALTER TABLE feature_flag ENABLE ROW LEVEL SECURITY;
CREATE POLICY feature_flag_read ON feature_flag FOR SELECT USING(in_scope(tenant_id,branch_id));
CREATE POLICY feature_flag_platform ON feature_flag
    USING (platform_scope(tenant_id,branch_id)) WITH CHECK (platform_scope(tenant_id,branch_id));
GRANT SELECT,INSERT,UPDATE(enabled,revision,reason) ON feature_flag TO saas_app;
GRANT INSERT,UPDATE("Value") ON "AspNetUserTokens" TO saas_app;
CREATE TRIGGER feature_flag_change AFTER INSERT OR UPDATE ON feature_flag
    FOR EACH ROW EXECUTE FUNCTION record_change();

CREATE FUNCTION public_catalog(t uuid,b uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
    SELECT jsonb_build_object(
        'name', l.name,
        'theme', (SELECT data FROM business_configuration WHERE tenant_id=t AND branch_id=b AND kind='theme' AND active),
        'items', coalesce((SELECT jsonb_agg(jsonb_build_object('kind',i.kind,'name',i.data->'name',
            'duration',i.data->'duration','image',i.data->'image','alt',i.data->'alt',
            'price', CASE WHEN coalesce((SELECT data->'displayPrices' = 'true'::jsonb FROM business_configuration
                WHERE tenant_id=t AND branch_id=b AND kind='settings' AND active),
                (SELECT data->'displayPrices' = 'true'::jsonb FROM business_configuration
                WHERE tenant_id=t AND branch_id IS NULL AND kind='business-settings' AND active),true)
                THEN i.data->'price' END)
            ORDER BY i.kind,i.data->>'name')
            FROM business_configuration i WHERE i.tenant_id=t AND i.branch_id=b AND i.active
                AND i.kind IN ('product','service') AND i.data->'visible'='true'::jsonb),'[]'::jsonb))
    FROM branch l JOIN tenant x ON x.id=l.tenant_id
    WHERE l.tenant_id=t AND l.id=b AND l.active AND x.active
      AND EXISTS (SELECT FROM entitlement WHERE tenant_id=t AND branch_id IS NULL AND feature='*'
           AND effect='coverage' AND starts<=now() AND ends>now())
      AND EXISTS (SELECT FROM entitlement WHERE tenant_id=t AND branch_id=b AND feature='*'
           AND effect='coverage' AND starts<=now() AND ends>now())
      AND EXISTS (SELECT FROM entitlement WHERE tenant_id=t AND branch_id IS NULL AND feature='directory'
           AND effect='grant' AND starts<=now() AND ends>now())
      AND NOT EXISTS (SELECT FROM entitlement WHERE tenant_id=t AND (branch_id IS NULL OR branch_id=b)
           AND feature IN ('directory','*') AND effect IN ('exclude','disabled') AND starts<=now() AND ends>now())
      AND NOT EXISTS (SELECT FROM feature_flag WHERE tenant_id=t AND branch_id IS NULL AND feature='directory' AND NOT enabled)
$$;
REVOKE ALL ON FUNCTION public_catalog(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public_catalog(uuid,uuid) TO saas_app;
INSERT INTO security_schema(version) VALUES (30);
COMMIT;
