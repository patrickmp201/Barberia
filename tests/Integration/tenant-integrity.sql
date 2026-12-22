BEGIN;
DO $$
DECLARE
    business uuid := gen_random_uuid();
    other_business uuid := gen_random_uuid();
    location uuid := gen_random_uuid();
    missing uuid := gen_random_uuid();
    relation text;
    failed_relation text;
BEGIN
    INSERT INTO tenant(id,name) VALUES (business,'Integridad'),(other_business,'Otro negocio');
    INSERT INTO branch(tenant_id,id,name) VALUES (other_business,location,'Otro local');
    INSERT INTO entitlement(tenant_id,feature,effect,origin,starts,ends,reason)
    VALUES (business,'directory','grant','trial',now(),now()+interval '1 day','Integridad');
    IF NOT EXISTS (SELECT FROM security_event WHERE tenant_id=business AND branch_id IS NULL
                   AND kind='entitlement') THEN
        RAISE EXCEPTION 'Missing tenant-wide audit event';
    END IF;

    FOREACH relation IN ARRAY ARRAY['entitlement','security_event'] LOOP
        BEGIN
            EXECUTE format('UPDATE %I SET tenant_id=NULL WHERE tenant_id=$1',relation) USING business;
            RAISE EXCEPTION '% accepted a null tenant',relation;
        EXCEPTION WHEN not_null_violation THEN NULL;
        END;
        BEGIN
            IF relation='entitlement' THEN
                INSERT INTO entitlement(tenant_id,feature,effect,origin,starts,ends,reason)
                VALUES (missing,'directory','grant','trial',now(),now()+interval '1 day','Integridad');
            ELSE
                INSERT INTO security_event(tenant_id,actor,kind,current_value,reason)
                VALUES (missing,'test','test','{}','Integridad');
            END IF;
            RAISE EXCEPTION '% accepted a missing tenant',relation;
        EXCEPTION WHEN foreign_key_violation THEN
            GET STACKED DIAGNOSTICS failed_relation = TABLE_NAME;
            IF failed_relation <> relation THEN RAISE; END IF;
        END;
        BEGIN
            IF relation='entitlement' THEN
                INSERT INTO entitlement(tenant_id,branch_id,feature,effect,origin,starts,ends,reason)
                VALUES (business,location,'schedule','grant','trial',now(),now()+interval '1 day','Integridad');
            ELSE
                INSERT INTO security_event(tenant_id,branch_id,actor,kind,current_value,reason)
                VALUES (business,location,'test','test','{}','Integridad');
            END IF;
            RAISE EXCEPTION '% accepted a branch from another tenant',relation;
        EXCEPTION WHEN foreign_key_violation THEN
            GET STACKED DIAGNOSTICS failed_relation = TABLE_NAME;
            IF failed_relation <> relation THEN RAISE; END IF;
        END;
    END LOOP;
END $$;
ROLLBACK;
