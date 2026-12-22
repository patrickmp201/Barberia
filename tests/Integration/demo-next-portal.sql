BEGIN;
UPDATE entitlement SET ends=now()+interval '1 day',revision=revision+1,reason='Cobertura ficticia del portal'
WHERE tenant_id='00000000-0000-4000-8000-000000000002'
  AND branch_id='00000000-0000-4000-8000-000000000003' AND effect='coverage';

INSERT INTO portal_site(tenant_id,slug,primary_branch_id) VALUES
('00000000-0000-4000-8000-000000000001','nava-studio','00000000-0000-4000-8000-000000000003'),
('00000000-0000-4000-8000-000000000002','barberia-sur','00000000-0000-4000-8000-000000000003');
INSERT INTO portal_location(tenant_id,branch_id,slug,published,show_products,hours_label,picture,palette) VALUES
('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','centro',true,true,
 'Lunes a sábado · 09:00–20:00','studio-hero','noir'),
('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','parque',true,false,
 'Lunes a viernes · 10:00–19:00','studio-services','copper'),
('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','plaza',true,false,
 'Martes a sábado · 10:00–18:00','studio-services','ivory');

UPDATE business_configuration SET data='{"name":"Nava Studio","description":"Cortes de autor y cuidado de barba en Lima."}',
revision=revision+1,reason='Identidad ficticia del portal'
WHERE tenant_id='00000000-0000-4000-8000-000000000001' AND kind='business';
UPDATE business_configuration SET data='{"name":"Nava Studio","description":"Cortes de autor y cuidado de barba en Lima.","dark":true}',
revision=revision+1,reason='Tema ficticio del portal'
WHERE tenant_id='00000000-0000-4000-8000-000000000001'
  AND branch_id='00000000-0000-4000-8000-000000000003' AND kind='theme';

INSERT INTO business_configuration(tenant_id,branch_id,kind,id,data,reason) VALUES
('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','service',gen_random_uuid(),
 '{"name":"Corte Plaza","price":32,"duration":25,"visible":true}','Servicio ficticio'),
('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','product',gen_random_uuid(),
 '{"name":"Cera Plaza","price":38,"visible":true}','Producto excluido del portal'),
('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','theme','00000000-0000-4000-8000-000000000003',
 '{"name":"Barbería Sur","description":"Cuidado personal en el local Plaza.","dark":false}','Tema ficticio');

INSERT INTO portal_worker(tenant_id,branch_id,worker_id)
SELECT tenant_id,branch_id,id FROM business_configuration WHERE tenant_id='00000000-0000-4000-8000-000000000001'
  AND branch_id='00000000-0000-4000-8000-000000000003' AND kind='worker' AND data->>'name'='Mariano Vega';
COMMIT;
