BEGIN;
INSERT INTO "AspNetUsers"("Id","EmailConfirmed","PhoneNumberConfirmed","TwoFactorEnabled","LockoutEnabled","AccessFailedCount")
VALUES ('test-owner',true,false,false,false,0),('test-platform',true,false,true,false,0);
INSERT INTO tenant(id,name) VALUES ('30000000-0000-4000-8000-000000000001','Norte'),('30000000-0000-4000-8000-000000000002','Sur');
INSERT INTO branch(tenant_id,id,name) SELECT id,'30000000-0000-4000-8000-000000000003','Centro' FROM tenant
WHERE id IN ('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002');
SET LOCAL app.reason='Prueba ficticia';
INSERT INTO membership(tenant_id,branch_id,user_id,role)
VALUES ('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000003','test-owner','owner');
INSERT INTO platform_assignment(actor,tenant_id,branch_id,manage_business,can_revert)
VALUES ('test-platform','30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000003',true,true);
INSERT INTO business_configuration(tenant_id,branch_id,kind,id,data,reason)
SELECT tenant_id,id,'worker','30000000-0000-4000-8000-000000000004','{"name":"Alex","title":"Profesional"}','Prueba'
FROM branch WHERE tenant_id IN ('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002');
SET LOCAL ROLE saas_app;
SET LOCAL app.actor='test-owner';
SET LOCAL app.tenant='30000000-0000-4000-8000-000000000001';
SET LOCAL app.branch='30000000-0000-4000-8000-000000000003';
DO $$
BEGIN
    IF (SELECT count(*) FROM business_configuration)<>1 THEN RAISE EXCEPTION 'cross-tenant read'; END IF;
    UPDATE business_configuration SET revision=revision+1 WHERE tenant_id='30000000-0000-4000-8000-000000000002';
    IF FOUND THEN RAISE EXCEPTION 'cross-tenant write'; END IF;
    BEGIN
        INSERT INTO feature_flag(tenant_id,branch_id,feature,enabled,reason)
        VALUES ('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000003','schedule',false,'Prueba');
        RAISE EXCEPTION 'business owner set platform flag';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    SET LOCAL app.actor='test-platform';
    IF platform_scope('30000000-0000-4000-8000-000000000001',NULL) THEN RAISE EXCEPTION 'missing MFA'; END IF;
    SET LOCAL app.platform_mfa='true';
    IF NOT platform_scope('30000000-0000-4000-8000-000000000001',NULL,false,true)
       OR platform_scope('30000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003')
       THEN RAISE EXCEPTION 'wrong platform scope'; END IF;
    IF EXISTS (SELECT FROM business_configuration) THEN RAISE EXCEPTION 'platform read business configuration'; END IF;
    INSERT INTO feature_flag(tenant_id,branch_id,feature,enabled,reason)
    VALUES ('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000003','schedule',false,'Prueba');
    IF NOT EXISTS (SELECT FROM security_event WHERE kind='feature_flag' AND actor='test-platform')
        THEN RAISE EXCEPTION 'missing platform audit'; END IF;
END $$;
ROLLBACK;
