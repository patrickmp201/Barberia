BEGIN;
DO $$
DECLARE entry entitlement%ROWTYPE;
BEGIN
    SELECT * INTO STRICT entry FROM entitlement WHERE effect='exclude';
    IF (SELECT count(*) FROM security_event WHERE kind='entitlement')<>(SELECT count(*) FROM entitlement)
        THEN RAISE EXCEPTION 'missing trial history'; END IF;
    BEGIN
        UPDATE entitlement SET reason='stale' WHERE effect='exclude';
        RAISE EXCEPTION 'accepted stale revision';
    EXCEPTION WHEN raise_exception THEN
        IF SQLERRM<>'revision' THEN RAISE; END IF;
    END;
    UPDATE entitlement SET reason='end exclusion',revision=revision+1,ends=now() WHERE effect='exclude';
    IF NOT EXISTS(SELECT FROM security_event WHERE kind='entitlement' AND previous=to_jsonb(entry)
        AND tenant_id=entry.tenant_id AND branch_id=entry.branch_id AND actor=session_user
        AND current_value->>'revision'='2' AND reason='end exclusion')
        THEN RAISE EXCEPTION 'missing revision'; END IF;
END $$;
ROLLBACK;

BEGIN;
DO $$ BEGIN
    IF EXISTS(SELECT FROM security_event WHERE reason='end exclusion')
        OR EXISTS(SELECT FROM entitlement WHERE revision<>1) THEN RAISE EXCEPTION 'partial rollback'; END IF;
END $$;
SELECT set_config('app.actor',"Id",true) FROM "AspNetUsers" WHERE "Email"='ana@example.invalid';
SET LOCAL ROLE saas_app;
DO $$
BEGIN
    IF EXISTS(SELECT FROM membership) THEN RAISE EXCEPTION 'missing scope'; END IF;
    SET LOCAL app.tenant='00000000-0000-4000-8000-000000000001';
    SET LOCAL app.branch='00000000-0000-4000-8000-000000000003';
    IF (SELECT count(*) FROM membership)<>2 OR EXISTS(SELECT FROM entitlement WHERE tenant_id<>'00000000-0000-4000-8000-000000000001' OR branch_id='00000000-0000-4000-8000-000000000004')
        THEN RAISE EXCEPTION 'scope violation'; END IF;
    UPDATE membership SET active=false WHERE tenant_id='00000000-0000-4000-8000-000000000002' OR branch_id='00000000-0000-4000-8000-000000000004';
    IF FOUND THEN RAISE EXCEPTION 'cross update'; END IF;
    BEGIN
        INSERT INTO membership(tenant_id,branch_id,user_id,role)
        SELECT '00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003',"Id",'worker' FROM "AspNetUsers" WHERE "Email"='leo@example.invalid';
        RAISE EXCEPTION 'cross insert';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        UPDATE entitlement SET revision=revision+1;
        RAISE EXCEPTION 'business granted rights';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    SET LOCAL app.tenant='00000000-0000-4000-8000-000000000002';
    IF EXISTS(SELECT FROM branch) THEN RAISE EXCEPTION 'wrong actor'; END IF;
END $$;
COMMIT;
SET ROLE saas_app;
DO $$ BEGIN
    IF EXISTS(SELECT FROM membership) OR EXISTS(SELECT FROM contexts()) THEN RAISE EXCEPTION 'context leaked'; END IF;
END $$;
