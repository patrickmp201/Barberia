# Cierre técnico de Fase 2 · Seguridad y multi-tenant

**2026-12-21 · Arquitectura 1.3 · Verificación local completada, pendiente de aceptación del propietario**

El [registro de aprobación](../adr/README.md) cubre AUT-01 a AUT-08 y FUN-01. Rama `feature/phase-2-security-multitenant` sobre 8b68a7d. Solo datos ficticios y recursos locales. No se inició Fase 3.

## Evidencias de aceptación

| Historia | Resultado comprobado |
|---|---|
| AUT-01 | Inicio por correo y contraseña, rechazo sin CSRF, cierre e invalidación de una copia previa de la cookie |
| AUT-02 | Código recibido en Mailpit, cambio de contraseña, rechazo del segundo uso, sesión anterior invalidada y acceso con la nueva clave |
| AUT-03 | Alta en otro local, baja en el original, rechazo de revisión obsoleta y dos registros de auditoría del actor |
| AUT-04 | Trabajador sin permiso para listar ni modificar miembros. Se rechazó asignar el rol de propietario |
| AUT-05 | Dos negocios ficticios, Norte y Sur. Ana recibió sus dos contextos y el servidor rechazó el acceso a Sur |
| AUT-06 | PostgreSQL 18 real con SET LOCAL ROLE saas_app. Sin filas al omitir contexto, cambiar de negocio o reutilizar la conexión tras COMMIT |
| AUT-07 | Leo no pudo entrar en Parque antes del alta. Perdió acceso a Centro con la sesión todavía abierta |
| AUT-08 | Se rechazaron consultas y cambios entre negocios por API. RLS bloqueó inserción y actualización cruzadas, incluso con el mismo UUID de local en dos empresas |
| FUN-01 | Herencia en Centro y exclusión de agenda en Parque que bloqueó también cola. En Sur la cobertura local vencida impidió agenda. Pruebas de ciclos, ámbito, clave desconocida, permiso, apagado, reactivación, revisión obsoleta y reversión conjunta del derecho y su auditoría |

El [recorrido automatizado](../../src/frontend/security.mjs) terminó con PASS y el script Compose salió con código 0. Edge a 360 × 720 comprobó inicio, cambio de local, renovación de acciones y acceso a la lista sin desbordamiento inicial. PostgreSQL cambió de contenedor de 07778a8c423a a 65182580c9e7 y conservó 42. El proyecto desechable retiró sus contenedores, red y volumen. La imagen ASP.NET avisó de la ausencia de libgssapi_krb5.so.2 durante el alta local. La conexión con contraseña funcionó. No se utilizó Kerberos.

Compilación Release sin errores ni advertencias, xUnit 4/4, Vitest 4/4, ESLint, TypeScript y Vite correctos. Auditorías NuGet con transitivas y npm sin vulnerabilidades reportadas en la consulta. actionlint correcto. GitHub Actions remoto sin ejecutar.

## Revisión focalizada del 2026-12-22

- PostgreSQL 18.7 rechazó tenants nulos, tenants inexistentes y sucursales de otro negocio en derechos y eventos. También aceptó un derecho empresarial sin sucursal y generó su evento de auditoría. [Pruebas SQL](../../tests/Integration/tenant-integrity.sql).
- La prueba nativa conectó la misma API a PostgreSQL y comprobó que readiness devuelve 503 antes de 020, 503 con solo 020 aplicada y 200 tras aplicar 021. La prueba se ejecutó en un clúster desechable con credenciales efímeras. [Prueba nativa](../../scripts/Test-Native.ps1).
- Las pruebas de autenticación cubren la aceptación de HTTPS reenviado por el proxy autorizado, el rechazo de cabeceras ambiguas y de conexiones sin una IP autorizada, el vencimiento de la cookie alrededor de los 30 minutos y el rechazo de un código de recuperación expirado por Identity. El caso de recuperación comprueba la configuración de 15 minutos y fuerza el vencimiento en el proveedor durante la prueba. [Pruebas de autenticación](../../tests/Integration/AuthenticationTests.cs).

La compilación Release terminó sin errores ni advertencias y pasaron 14 de 14 pruebas xUnit. También pasaron la validación de la configuración de Compose, la adaptación del Caddyfile, la comprobación de sintaxis de `security.mjs` y `git diff --check`. Docker Engine no estaba disponible para repetir el recorrido HTTPS por Caddy dentro de Compose. La revisión usó PostgreSQL nativo y el servidor de pruebas de ASP.NET Core para los recorridos afectados. Los volúmenes existentes que ya tienen 020 requieren aplicar 021 con el procedimiento de abajo.

## Repetición desde la raíz

Usar los [requisitos del proyecto](../../README.md), Docker para Linux, SDK .NET 10, Node 24, Edge y puertos 8080, 8443 y 8025 libres. La prueba genera credenciales efímeras y aplica [fixtures](../../tests/Integration/fixtures.sql) y [pruebas SQL](../../tests/Integration/rls.sql) en un proyecto aleatorio.

~~~powershell
if (!(Test-Path .env)) { powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/New-LocalEnv.ps1 }
dotnet restore src/backend/SaaS.slnx --locked-mode -p:NuGetAudit=true -p:NuGetAuditMode=all -warnaserror
dotnet build src/backend/SaaS.slnx -c Release --no-restore -warnaserror
dotnet test src/backend/SaaS.slnx -c Release --no-build
Push-Location src/frontend
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd audit --audit-level=high
Pop-Location
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Test-Compose.ps1
~~~

Para repetir las comprobaciones focalizadas de PostgreSQL y readiness en Windows, ejecutar `scripts/Test-Native.ps1` tras compilar Release y preparar las dependencias del frontend. Requiere .NET, PostgreSQL, Node y Edge, con las herramientas de consola en PATH y los puertos 55432, 5080 y 5173 libres.

## Migración y recuperación

En un volumen nuevo, Compose aplica init.sql, [020-security.sql](../../infrastructure/database/020-security.sql) y [021-security-integrity.sql](../../infrastructure/database/021-security-integrity.sql). Las migraciones son transaccionales y se aplican una vez por volumen. Requieren el rol saas_app previo. El usuario de ejecución solo lee el registro de versión. El inicializador de PostgreSQL solo corre en volúmenes vacíos.

Para actualizar un volumen existente, detener escrituras, conservar el archivo de entorno y crear un respaldo fuera de Git. Verificar la restauración en un entorno separado. Con PostgreSQL de ese proyecto activo, ejecutar 020 únicamente si falta y después 021. La 021 rechaza filas con tenants nulos o inexistentes y revierte toda la operación si encuentra alguna. Corregir esas filas con evidencia del negocio al que pertenecen antes de reintentar.

~~~powershell
Get-Content -Raw infrastructure/database/020-security.sql | docker compose exec -T postgres psql -X -U postgres -d saas -v ON_ERROR_STOP=1
if ($LASTEXITCODE) { throw 'Migración interrumpida' }
Get-Content -Raw infrastructure/database/021-security-integrity.sql | docker compose exec -T postgres psql -X -U postgres -d saas -v ON_ERROR_STOP=1
if ($LASTEXITCODE) { throw 'Migración interrumpida' }
docker compose --profile mail up -d --build --wait
~~~

Ante error, comprobar la reversión de la transacción antes de reintentar. Para regresar a la aplicación anterior conservar las tablas nuevas y el volumen. Para recuperar el estado previo completo restaurar la copia en un volumen separado y verificar antes de cambiar de origen. Se probó la inicialización desde cero. No se migró un volumen personal ni se ensayó restauración de respaldos.

## Contrato local

La interfaz de acceso usa https://localhost:8443 con TLS interno de Caddy. El navegador necesita confiar en la CA de ese entorno. Playwright acepta el certificado local solo en la prueba. Mailpit está en http://127.0.0.1:8025 y recibe códigos de prueba. Evitar datos reales. No hay registro público. El alta técnica de cuentas ficticias se hace con `docker compose exec -T api dotnet SaaS.Api.dll --provision ana@example.invalid` pasando la clave por entrada estándar. Para reproducir el ejemplo manual, crear ana, leo y sol con ese dominio en una base desechable vacía y aplicar fixtures.sql con psql como en la migración. Las coberturas de prueba vigentes duran un día.

La API acepta un único valor `https` de `X-Forwarded-Proto` cuando la IP de la conexión directa corresponde a Caddy. Compose fija Caddy en `172.30.250.2` dentro de `172.30.250.0/28` y limita las asignaciones dinámicas de la red proxy a `172.30.250.8/29`. Si hay solapamiento con otra red, configurar juntos `TRUSTED_PROXY_SUBNET`, `TRUSTED_PROXY_DYNAMIC_RANGE` y `TRUSTED_PROXY_ADDRESS`. El rango dinámico debe quedar dentro de la subred y la IP de Caddy debe quedar dentro de la subred y fuera del rango dinámico. Caddy reemplaza el esquema enviado por el cliente con el de la conexión que recibe. [IPAM de Compose](https://docs.docker.com/reference/compose-file/networks/#ipam) y [cabeceras de Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#defaults).

El trabajo de GitHub Actions del 2026-12-22 registró que API arrancó antes de que Docker rechazara el inicio de web por una dirección ocupada. Antes de separar el rango dinámico, la API podía recibir la IP fija de Caddy. El log no registró la IP asignada a la API. Para aplicar la configuración IPAM a un proyecto local existente, recrear la red con `docker compose --profile mail down` y luego `docker compose --profile mail up -d --build --wait`. El primer comando conserva el volumen de PostgreSQL cuando se ejecuta sin `--volumes`. [Trabajo fallido](https://github.com/patrickmp201/Barberia/actions/runs/50980395828/job/157386846987).

Se validó la configuración renderizada por Compose con los valores predeterminados y con una subred alternativa. En ambos casos la API conserva asignación dinámica y su configuración de confianza coincide con la IP fija de Caddy. La prueba de arranque quedó bloqueada porque WSL no pudo iniciar Docker Engine (`HCS_E_HYPERV_NOT_INSTALLED`).

`GET /api/health/ready` exige la versión 21 del esquema de seguridad y responde 503 con `{"status":"unavailable"}` si falta o la base no es accesible. `GET /api/health/live` comprueba que el proceso responde.

Rutas bajo `/api/security`, documentadas también en `/api/openapi/v1.json`. Para cada mutación obtener antes GET /csrf y enviar token en X-CSRF con la cookie correspondiente. Renovar el token tras el cambio de identidad.

| Método y ruta | Entrada y resultado |
|---|---|
| POST /account/login | email y password. Devuelve 204 o 401 |
| POST /account/logout | Revoca todas las sesiones de la cuenta. Devuelve 204 |
| POST /account/recover | email. Devuelve 202 ante correo válido, sin confirmar existencia |
| POST /account/reset | email, code y password. Devuelve 204 o 400 |
| GET /contexts | Asignaciones activas de la identidad con negocio, sucursal y rol |
| GET /{tenant}/{branch}/actions | UUID de negocio y local. Devuelve permisos del rol y claves utilizables tras aplicar derechos |
| GET /{tenant}/{branch}/members | Propietario del local. Lista correo, rol, actividad y revisión |
| PUT /{tenant}/{branch}/members | email, role, active, revision y reason sin secretos. Revisión cero para alta, actual para cambios. 204 o 409 por conflicto |

La cookie HttpOnly, Secure y SameSite Strict dura 30 minutos. Identity verifica el sello de seguridad en cada solicitud. Los códigos duran 15 minutos. Se aplican bloqueo de cuenta al quinto fallo y un límite global local de 30 solicitudes de cuenta por minuto. Sin sesión se responde 401, sin autorización 403 y ante exceso 429. Las claves de protección son locales al contenedor. Recrearlo puede invalidar sesiones y códigos.

## Aislamiento y derechos

[Access](../../src/backend/SaaS.Api/Access.cs) resuelve la identidad desde la cookie y consulta las asignaciones activas en cada petición. Los UUID de ruta solo seleccionan un contexto autorizado. EF Core usa consultas parametrizadas con ámbito explícito. RLS revalida actor, negocio y sucursal mediante valores locales a la transacción. La función contexts solo devuelve asignaciones activas del actor. La cuenta global queda separada de los datos empresariales. El rol de aplicación nunca debe entregarse a clientes ni usarse para ejecutar SQL arbitrario.

Propietario y administrador cuentan con permisos de lectura de directorio, agenda y cola. Solo el propietario gestiona accesos de otros usuarios de su local. Recepción dispone de agenda y cola, caja de directorio y trabajador de agenda. Estos permisos sirven para evaluar el catálogo. Las operaciones de esos módulos pertenecen a fases posteriores.

[Features](../../src/backend/SaaS.Api/Features.cs) declara directory empresarial, schedule local dependiente de directory y queue local dependiente de schedule. El apagado por entorno, por ejemplo Features__schedule=false, bloquea dependientes. La [suite del catálogo](../../tests/Integration/FeatureTests.cs) valida el grafo. En PostgreSQL, coverage exige ámbito propio. grant puede heredarse, exclude y disabled prevalecen. Se evalúa inicio incluido y fin excluido. Los orígenes provisionales trial y pilot requieren caducidad. El rol de ejecución solo lee derechos. Los cambios administrativos provisionales se realizan por SQL controlado, con motivo, revisión creciente y registro transaccional de actor, fecha, ámbito y valores anteriores y nuevos. No existe panel SaaS, Billing ni emisión de derechos desde el negocio.

## Límites de la verificación

La revisión inicial probó permisos, revocación y reutilización de código. La revisión focalizada añade pruebas de expiración. Quedan pendientes las pruebas de saturación del límite global y fallos de entrega SMTP. El correo es local. Antes de una exposición externa revisar protección de claves, límites, correo, respaldos, auditoría y certificados. Se requiere autorización adicional para Fase 3.
