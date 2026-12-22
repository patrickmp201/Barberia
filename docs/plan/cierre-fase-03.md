# Fase 3 · Configuración empresarial

El cambio de arquitectura posterior al cierre técnico se documenta en el [informe de migración Next.js](migracion-nextjs.md). La validación del portal y la continuidad de .NET son hitos separados del corte de la API privada.

Autorizada el 2026-12-22 por el propietario conforme a la arquitectura 1.3. Rama `feature/phase-3-business-configuration` basada en `61e3c30`, que integra Fase 2. [CI de main completado correctamente](https://github.com/patrickmp201/Barberia/actions/runs/50982032875).

## Entrega

- Alta de negocio y primer local con autorización previa de una sola vez por cuenta. Alta de sucursales por un propietario con directorio disponible. Perfil empresarial heredado y perfil local con domicilio y zona IANA.
- Trabajadores sin cuenta obligatoria, servicios con precio decimal y duración, horarios y descansos por trabajador, y comisiones porcentuales. La configuración de horarios valida el incremento del local. La bitácora conserva las revisiones de precios y comisiones.
- Catálogo local con servicios y productos, precio, visibilidad e imagen PNG de hasta 128 KB y 1200 × 1200 píxeles, con texto alternativo. El portal usa una proyección explícita y ofrece tema claro u oscuro, color de marca, logotipo, título y descripción propios del local. El ajuste local de precios puede sustituir el valor del negocio.
- Panel SPA con selección de negocio y local, formularios de edición, estado de carga y respuesta a errores. Las operaciones de configuración exigen propietario, permiso y capacidad vigente. La reversión exige permiso específico, revisión vigente y motivo.
- El acceso usa una vista compacta. Tras iniciar sesión, se abre la primera sucursal autorizada. El [sistema de diseño](../producto/design-system.md#panel-de-configuración-empresarial) define la barra superior, la navegación, las tablas y la edición bajo demanda en un diálogo lateral.
- Administración de plataforma separada, con autenticador TOTP, asignación explícita a negocio y sucursal, activación y desactivación con revisión y motivo, derechos provisionales con vigencia y control binario de capacidades. Las exclusiones y apagados bloquean dependientes. Las reversiones generan otra revisión auditada y rechazan una segunda aplicación de la revisión original.

## Demostración local

Desde la raíz, con Docker Engine en modo Linux, puertos 8080, 8443 y 8025 libres, y [.env local preparado](../../README.md).

```powershell
if (!(Test-Path .env)) { powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/New-LocalEnv.ps1 }
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Start-BusinessDemo.ps1
```

Abrir https://localhost:8443 y entrar con `ana@example.invalid` y la contraseña impresa por el script. Seleccionar Norte · Centro para editar trabajadores, servicios y productos. El enlace **Abrir catálogo del local** permite ver la publicación de demostración. Para probar administración, registrar la clave impresa en un autenticador TOTP para `plataforma@example.invalid`, iniciar sesión con esa cuenta y elegir su ámbito. La segunda ejecución conserva los datos y las cuentas del proyecto `phase3demo`. Caddy usa TLS local. El navegador debe confiar en la CA de ese entorno. Para detener la demo y conservar sus datos, ejecutar `docker compose --profile mail -p phase3demo down`.

En Windows sin Docker, preparar las dependencias nativas indicadas en «Verificación y límites» y ejecutar `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Test-Native.ps1 -UseCaddy -Interactive`. Tras las pruebas, el entorno permanece abierto en la misma URL y muestra sus credenciales ficticias. Pulsar Entrar en esa consola para detenerlo.

## Compatibilidad y operación

Compose inicializa volúmenes nuevos con 020, 021 y [030](../../infrastructure/database/030-business.sql). En un volumen existente, detener escrituras, respaldar fuera de Git, comprobar la restauración en un entorno separado y aplicar las migraciones faltantes en orden. Con 020 y 021 ya aplicadas, ejecutar:

```powershell
Get-Content -Raw infrastructure/database/030-business.sql |
  docker compose exec -T postgres psql -X -U postgres -d saas -v ON_ERROR_STOP=1
docker compose --profile mail up -d --build --wait
```

Readiness exige las versiones 21 y 30. La migración es transaccional y se ejecuta una sola vez. No borra registros de Fase 2. Ante una reversión de aplicación, conservar las tablas y el respaldo y usar una versión de aplicación compatible con el esquema instalado. El equipo operador autoriza altas de negocios con una fila en `business_onboarding(actor)` usando el ID de una cuenta de Identity provisionada. El alta crea membresía inicial, pero la cobertura y los derechos se asignan por separado.

Los contratos están bajo `/api/security/registration`, `/api/security/{tenant}/{branch}/branches`, `/api/security/{tenant}/{branch}/configuration/{kind}` y `/api/security/platform`. Las mutaciones emplean la cookie, HTTPS y un token X-CSRF vigente. `POST /account/login` devuelve 202 para el segundo factor y `POST /account/verify` confirma el autenticador. La ruta pública `GET /api/catalog/{tenant}/{branch}` devuelve el catálogo visible del local, sujeto a cobertura y apagados.

## Verificación y límites

La revisión visual del panel se realizó en Edge a 1440 × 960 y 390 × 844 con respuestas ficticias de la API. Se comprobaron las vistas de negocio, trabajadores, servicios y productos, la apertura y el cierre del diálogo con Escape, la devolución del foco y el envío de un alta con su token CSRF. También pasaron ESLint, cuatro pruebas Vitest y la compilación del frontend. Esta revisión cambia la presentación y conserva los contratos del backend.

La compilación Release terminó sin errores ni advertencias. Pasaron 14 pruebas xUnit, 4 pruebas Vitest, ESLint, TypeScript y Vite. Se validaron la configuración de Compose, el Caddyfile y el workflow con `actionlint`.

El recorrido nativo terminó con código 0 en PostgreSQL 18, Caddy y Edge. Verificó las migraciones, readiness, RLS, alta de sucursal, intervalos inválidos, ajustes horarios, comisiones, imagen de producto y tema con logotipo. Comprobó publicación y aislamiento del catálogo en 360 y 1280 px, MFA de plataforma, exclusiones, apagado y reversión de flags, revisión obsoleta, reversión de un servicio y reactivación de una sucursal.

Para repetir las pruebas de navegador y PostgreSQL con Docker, ejecutar `scripts/Test-Compose.ps1`. Para el recorrido nativo en Windows, preparar el frontend con `npm ci` y `npm run build`, compilar Release, disponer de .NET, PostgreSQL, Caddy, Node y Edge, y ejecutar `scripts/Test-Native.ps1 -UseCaddy`. Este último crea un clúster desechable y usa los puertos 55432, 5080, 5173 y 8443. Incluye las [pruebas RLS](../../tests/Integration/business-rls.sql) y el [recorrido de navegador](../../src/frontend/business.mjs).

El motor Linux de Docker Desktop de esta máquina quedó detenido por `HCS_E_HYPERV_NOT_INSTALLED` en WSL. El workflow de la rama debe completar la ejecución Compose en su runner Linux antes del cierre definitivo. La configuración de horarios de esta fase guarda los intervalos semanales. El cálculo de disponibilidad y la reserva pertenecen a Fase 4. La publicación comprobada es la proyección servida de forma local.

El alta de autorizaciones para registro empresarial y la asignación del operador de plataforma se hacen por operación técnica. El panel MFA administra el estado, los derechos y los flags del ámbito concedido. Quedan pendientes un flujo de autoservicio para alta y rotación del autenticador de operadores y las pruebas con lector de pantalla y zoom al 200 %.
