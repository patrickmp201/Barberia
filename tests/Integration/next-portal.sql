BEGIN;
SET LOCAL ROLE saas_portal;
DO $$
DECLARE north jsonb := read_portal('nava-studio',NULL);
DECLARE south jsonb := read_portal('barberia-sur','plaza');
BEGIN
    IF north IS NULL OR south IS NULL
        OR north->'catalog'->'theme'->>'name' IS DISTINCT FROM 'Nava Studio'
        OR south->'catalog'->'theme'->>'name' IS DISTINCT FROM 'Barbería Sur'
        OR south::text LIKE '%Pomada mate%' OR south::text LIKE '%Cera Plaza%'
        OR north::text LIKE '%Corte Plaza%' OR north::text LIKE '%Elena Ríos%'
        OR north::text NOT LIKE '%Mariano Vega%' OR north::text NOT LIKE '%Pomada mate%'
        OR read_portal('nava-studio','plaza') IS NOT NULL
        THEN RAISE EXCEPTION 'Portal visibility mismatch';
    END IF;
    BEGIN
        PERFORM id FROM tenant;
        RAISE EXCEPTION 'Portal role accessed a private table';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END $$;
RESET ROLE;
UPDATE branch SET active=false WHERE tenant_id='00000000-0000-4000-8000-000000000002';
SET LOCAL ROLE saas_portal;
DO $$ BEGIN
    IF read_portal('barberia-sur','plaza') IS NOT NULL THEN RAISE EXCEPTION 'Inactive branch is visible'; END IF;
END $$;
ROLLBACK;
