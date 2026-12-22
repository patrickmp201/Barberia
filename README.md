# Plataforma de gestión para negocios de servicios

**Arquitectura 1.3 aprobada · Fase 2 · Seguridad y multi-tenant**

La base técnica del SaaS incluye una página de estado, la API y PostgreSQL. La primera demostración comercial prevista recorre una jornada completa con datos ficticios, desde el catálogo y la agenda hasta la venta, el inventario y el cierre de caja.

Consultar el [índice y aprobaciones](docs/README.md), el [sistema de diseño](docs/producto/design-system.md), la [matriz de impacto](docs/adr/impacto-015.md), el [backlog](docs/plan/backlog.md) y las [fases](docs/plan/fases.md).

El 2026-12-21 el propietario cerró la Fase 1 y autorizó AUT-01 a AUT-08 y FUN-01. Ver [contratos, migración y evidencias](docs/plan/cierre-fase-02.md). Las [reglas](AGENTS.md) mantienen pendientes condiciones comerciales, precios, comisiones, retención y estimaciones. Sin datos reales, publicación ni servicios de pago.

## Ejecución local con Compose

Comprobar que `docker version` muestra un servidor Linux y que `docker compose version` responde. En Windows con WSL, verificar también `wsl --status`.

Desde la raíz en PowerShell, con Docker Engine para Linux y el complemento Compose. Generar .env solo si falta. Guardarlo fuera del control de versiones. El volumen conserva las contraseñas iniciales, por lo que sustituir el archivo no rota credenciales existentes.

~~~powershell
if (!(Test-Path .env)) { powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/New-LocalEnv.ps1 }
docker compose config --quiet
docker compose --profile mail up -d --build --wait
Invoke-RestMethod http://127.0.0.1:8080/api/health/ready
docker compose ps
~~~

Para seguridad usar [acceso HTTPS](https://localhost:8443) con el certificado local de Caddy. La recuperación requiere el perfil mail. Los volúmenes nuevos reciben las migraciones automáticamente. Para un volumen anterior seguir [el procedimiento de migración](docs/plan/cierre-fase-02.md#migración-y-recuperación) antes de iniciar la API. El entorno arranca sin cuentas ni datos empresariales.

Para mostrar el panel empresarial con trabajadores, servicios y productos ficticios, seguir la [demostración de Fase 3](docs/plan/cierre-fase-03.md#demostración-local). Los volúmenes previos a Fase 3 requieren [aplicar 030](docs/plan/cierre-fase-03.md#compatibilidad-y-operación).

La rama de migración incorpora el [portal y panel Next.js](docs/plan/migracion-nextjs.md#arranque-aislado) en un proyecto Compose aparte. El servicio .NET continúa atendiendo la API privada.

Abrir [estado local](http://127.0.0.1:8080). Caddy sirve el frontend compilado y dirige /api al backend por red interna. El puerto HTTP se enlaza exclusivamente a la interfaz local. Reintentar la consulta si la API está arrancando. El perfil opcional mail añade Mailpit en 127.0.0.1:8025. Detener con `docker compose --profile mail down` para conservar el volumen. No añadir -v.

## Alternativa Windows sin Docker para diagnóstico de fase 1

Requiere .NET SDK 10, Node.js 24 con npm, binarios PostgreSQL 18 y Edge. En este equipo se prepararon herramientas portátiles bajo .tools, excluidas de Git. En otro equipo usar herramientas equivalentes en PATH. Ejecutar desde la raíz con los puertos locales 5080, 5173 y 55432 libres.

~~~powershell
if (Test-Path .tools/dotnet/dotnet.exe) {
  $env:DOTNET_ROOT = "$PWD\.tools\dotnet"
  $env:PATH = "$PWD\.tools\node;$env:DOTNET_ROOT;$PWD\.tools\pgsql\bin;$PWD\.tools;$env:PATH"
  $env:DOTNET_CLI_HOME = "$PWD\.tools"
  $env:NUGET_PACKAGES = "$PWD\.tools\packages"
  $env:npm_config_cache = "$PWD\.tools\npm"
}
if (!(Test-Path .env)) { powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/New-LocalEnv.ps1 }
dotnet restore src/backend/SaaS.slnx --locked-mode
dotnet build src/backend/SaaS.slnx -c Release --no-restore -warnaserror
dotnet test src/backend/SaaS.slnx -c Release --no-build
Push-Location src/frontend
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
Pop-Location
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Test-Native.ps1 -Interactive
~~~

El script crea un clúster ficticio independiente en .local por ejecución, reinicia PostgreSQL, verifica el dato, abre Edge sin interfaz y comprueba la recuperación. En modo interactivo visitar [la web local](http://127.0.0.1:5173) y pulsar Entrar en la consola para detener los procesos. Omitir -Interactive para cierre automático. Añadir -UseCaddy para servir la compilación de dist mediante Caddy en lugar de Vite. Requiere caddy.exe en PATH y haber ejecutado npm run build. Los datos de prueba y registros permanecen en .local. La directiva RemoteSigned solo afecta al proceso abierto.

## Contrato y pruebas de contenedores

- GET /api/health/live devuelve 200 con estado ok si responde el proceso.
- GET /api/health/ready devuelve 200 con estado ok o 503 con estado unavailable según la conexión mediante EF Core y Npgsql.
- GET /api/openapi/v1.json expone el contrato inicial. El consumidor web interpreta el campo status y permite reintentar. No hay migraciones de negocio ni contratos anteriores.
- Con los puertos 8080, 8443 y 8025 libres, Docker Compose, .env, Node, dependencias frontend y Edge, ejecutar `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Test-Compose.ps1`. Usa un proyecto aleatorio, recrea PostgreSQL con el mismo volumen, comprueba que cambió el ID del contenedor y que se conserva el valor 42, ejecuta la suite de seguridad con Mailpit, PostgreSQL real y navegador y elimina exclusivamente el volumen de esa prueba.
- [CI](.github/workflows/ci.yml) configura compilación, pruebas, auditorías npm y NuGet (incluidas dependencias transitivas) y verificación Compose con Chrome. Sin publicación ni despliegue. Para validar localmente el flujo y el proxy, usar `actionlint .github/workflows/ci.yml` y `caddy validate --config src/frontend/Caddyfile --adapter caddyfile`. Consultar [evidencias y límites](docs/plan/fases.md).
