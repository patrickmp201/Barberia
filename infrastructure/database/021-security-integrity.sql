BEGIN;
ALTER TABLE entitlement ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE security_event
    ALTER COLUMN tenant_id SET NOT NULL,
    ADD CONSTRAINT security_event_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenant(id);

CREATE TABLE security_schema(version integer PRIMARY KEY);
INSERT INTO security_schema(version) VALUES (21);
GRANT SELECT ON security_schema TO saas_app;
COMMIT;
