BEGIN;
SET LOCAL app.reason='Datos ficticios de demostración';
INSERT INTO platform_assignment(actor,tenant_id,branch_id,manage_business,can_revert)
SELECT "Id",'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003',true,true
FROM "AspNetUsers" WHERE "Email"='plataforma@example.invalid';
INSERT INTO business_configuration(tenant_id,branch_id,kind,id,data,reason)
SELECT '00000000-0000-4000-8000-000000000001', b::uuid, kind,
    CASE WHEN kind='business' THEN '00000000-0000-4000-8000-000000000001'::uuid
         WHEN kind IN ('location','theme') THEN b::uuid ELSE gen_random_uuid() END, value::jsonb, 'Datos ficticios'
FROM (VALUES
    (NULL,'business','{"name":"Taller Norte","description":"Estudio de cuidado personal"}'),
    ('00000000-0000-4000-8000-000000000003','location','{"name":"Centro","address":"Av. de la Demostración 120","timeZone":"America/Lima"}'),
    ('00000000-0000-4000-8000-000000000003','worker','{"name":"Mariano Vega","title":"Barbero"}'),
    ('00000000-0000-4000-8000-000000000003','worker','{"name":"Elena Ríos","title":"Estilista"}'),
    ('00000000-0000-4000-8000-000000000003','service','{"name":"Corte clásico","price":35,"duration":30,"visible":true}'),
    ('00000000-0000-4000-8000-000000000003','service','{"name":"Perfilado de barba","price":25,"duration":20,"visible":true}'),
    ('00000000-0000-4000-8000-000000000003','product','{"name":"Pomada mate","price":48,"visible":true}'),
    ('00000000-0000-4000-8000-000000000003','theme','{"name":"Taller Norte · Centro","description":"Cortes y cuidado de barba","dark":false}'),
    ('00000000-0000-4000-8000-000000000004','theme','{"name":"Taller Norte · Parque","description":"Atención de barrio","dark":true}')
) AS demo(b,kind,value);
COMMIT;
