# Auditoría de cierre de la Fase 1

**21 de diciembre de 2026 · Arquitectura 1.3 · Cierre técnico local · 6 de 6 criterios cumplidos**

Tras el reinicio manual se resolvieron los bloqueos de la primera auditoría. Se clonó localmente feature/phase-1-infrastructure en aa4ce16. Solo en la copia se registraron los cambios de prueba y CI en 73385e8. Un segundo clon limpio de esa revisión en .local/verify1 generó su propio .env. Se reutilizaron herramientas y cachés del equipo. El árbol original mantuvo su rama. Alcance [TEC-01 a TEC-09](backlog.md), sin publicación, gasto ni inicio de Fase 2.

## Criterios y evidencia

| Criterio | Dictamen | Evidencia de esta ejecución |
|---|---|---|
| Levantar el entorno completo con Compose | Cumplido | Docker Desktop 4.103.0, Engine 29.10.2 linux/amd64, WSL 2 y Compose 5.8.1. Web con Caddy, API y PostgreSQL operativos en el proyecto de prueba |
| Comunicar React con la API | Cumplido | Edge a 360 × 720 con Vite y, en otra ejecución, Caddy y dist. Tres estados disponibles, sin desbordamiento horizontal, error 503 simulado y recuperación al reintentar |
| Conservar datos al reiniciar contenedores | Cumplido | Tras insertar 42, up --force-recreate --no-deps --wait postgres cambió el ID de 33cd22cd82d3 a 58e0efaedd6f. ready volvió a ok y SELECT devolvió 42 sobre pgdata. Solo al finalizar se retiraron los contenedores, la red y el volumen de prueba |
| Comprobar salud de la API | Cumplido | Los dos registros nativos mostraron HTTP 200 en /api/health/live y /api/health/ready. xUnit verificó 503 con destino inaccesible, cuerpo limitado, correlación y no-store |
| Ejecutar pruebas automáticamente | Cumplido localmente | xUnit 2/2, Vitest 4/4 y dos recorridos automatizados de navegador. GitHub Actions sin ejecución remota |
| Reproducir desde la documentación | Cumplido | Checkout limpio, restauración bloqueada, npm ci y [Test-Compose.ps1](../../scripts/Test-Compose.ps1) con salida 0, incluido Edge. Registro local en .local/verify1.log |

## Resultados reproducibles

Windows 10 x64, SDK .NET 10.0.405, Node 24.24.0, npm 11.21.3, PostgreSQL 18.7 y Compose 5.8.1. Desde la raíz, con puerto 8080 libre y sin .env previo, preparar PATH según el [README](../../README.md). No imprimir .env ni el modelo Compose expandido.

~~~powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/New-LocalEnv.ps1
dotnet restore src/backend/SaaS.slnx --locked-mode -p:NuGetAudit=true -p:NuGetAuditMode=all -warnaserror
dotnet list src/backend/SaaS.slnx package --vulnerable --include-transitive --no-restore
dotnet build src/backend/SaaS.slnx -c Release --no-restore -warnaserror
dotnet test src/backend/SaaS.slnx -c Release --no-build
Push-Location src/frontend
npm.cmd ci --no-fund
npm.cmd audit --audit-level=high
npm.cmd run lint
npm.cmd test
npm.cmd run build
Pop-Location
docker compose --profile mail config --quiet
actionlint .github/workflows/ci.yml
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Test-Compose.ps1
git status --short
~~~

- Release compiló sin advertencias ni errores. ESLint y TypeScript estricto pasaron. Vite 8.4.5 generó el frontend. NuGet con transitivas y npm sobre 145 paquetes no informaron vulnerabilidades en los catálogos consultados. Las imágenes no se auditaron.
- [Pruebas de API](../../tests/Integration/HealthTests.cs) y [frontend](../../src/frontend/src/health.test.ts) correctas. El 503 de navegador se inyectó en [Playwright](../../src/frontend/smoke.mjs). El 503 de xUnit usó una conexión fallida real.
- [Prueba nativa](../../scripts/Test-Native.ps1) con dos clústeres SCRAM. Comprobó que saas_app carece de superusuario, BYPASSRLS, creación de bases y de roles. La lectura del dato de prueba la hizo postgres. La API comprobó conectividad con saas_app. No se probó aislamiento empresarial.
- Ambas ejecuciones terminaron con PASS y detuvieron los servidores. Evidencias locales excluidas de Git en .local/run-4ee252e3817a4b4ab2cea2a015eab878 y .local/run-669adbaccc7e4731b474b55ea9331ec3, archivos api.log y postgres.log.
- [Compose](../../compose.yaml) resolvió postgres, api, web y el perfil opcional mailpit. La API y la base no publican puertos. Web y correo se enlazan a loopback. Caddy validó su configuración. Mailpit solo se validó en la configuración. La prueba usa postgres:18 con digest sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579.

## Contraste con arquitectura y reglas del repositorio

| Referencia | Resultado para la Fase 1 |
|---|---|
| ADR-001, 003 y 011 | Una solución y API ASP.NET Core 10 con EF Core y Npgsql, sin servicios de dominio adicionales. Monorepositorio reproducido desde Git. Aún no existen módulos para evaluar ciclos |
| ADR-002 y 012 | React, TypeScript estricto y diagnóstico móvil en línea. La instalación PWA se reserva para la Fase 7 |
| ADR-004 y 005 | PostgreSQL 18 y rol de ejecución limitado. Sin entidades empresariales. RLS, filtros y claves por ámbito corresponden a fases posteriores |
| ADR-006 | REST y OpenAPI disponibles. La prueba comprueba que aparece la ruta de disponibilidad, sin validar todo el esquema. SignalR no tiene consumidores en esta fase |
| ADR-007 y 015 | Solo diagnóstico técnico local. Sin identidad, derechos ni operaciones protegidas. No declarar comprobadas las políticas de acceso |
| ADR-008, 009, 013 y 014 | Agenda, finanzas, referidos y rubros fuera del alcance TEC. Su ausencia es coherente con la autorización |
| ADR-010 | Caddy integrado en web y Mailpit opcional. Arranque y persistencia verificados en un proyecto aislado |
| [AGENTS.md](../../AGENTS.md) | Rama feature, nulabilidad, cancelación, errores centralizados y trazas técnicas. .env, .tools y .local ignorados. Las trazas no acreditan auditoría transaccional de negocio |

## CI/CD

[ci.yml](../../.github/workflows/ci.yml) pasó actionlint. Declara ejecución manual, PR hacia main y push en main. Usa Ubuntu, permisos de lectura, checkout sin persistir credenciales, restauración bloqueada, compilación, pruebas, ESLint, auditorías npm y NuGet con transitivas y prueba Compose con Chrome. La ejecución local usó Windows y Edge. No se verificó el runner Linux. No hay publicación de imágenes ni despliegue automático, coherente con la autorización.

La restauración de CI activa NuGetAuditMode=all y trata las advertencias como errores. El listado posterior muestra los resultados de la consulta. Ambas comprobaciones pasaron localmente.

## Límites

- Solo datos ficticios y HTTP en loopback. Antes de una demo externa validar HTTPS, separación de credenciales y volúmenes y obtener autorización.
- Las etiquetas de imágenes pueden cambiar. La auditoría de paquetes no cubre las imágenes.
- Los clones y registros de .local quedan fuera de Git. Revisar espacio antes de nuevas pruebas.
- La [aprobación técnica](../adr/README.md) se limita a la Fase 1. La Fase 2 requiere autorización expresa.
