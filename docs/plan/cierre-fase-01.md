# Auditoría de cierre de la Fase 1

**21 de diciembre de 2026 · Arquitectura 1.3 · Cierre pendiente**

El entorno nativo funciona. De los seis [criterios de aceptación](fases.md), tres se cumplen, dos están bloqueados y uno se verificó parcialmente. Mantener abierta la Fase 1. La [aprobación técnica](../adr/README.md) no autoriza iniciar la Fase 2.

Se auditó el árbol local de feature/phase-1-infrastructure sobre HEAD 96612ec, incluidos cambios sin confirmar. Antes del informe había 26 archivos preparados y 35 sin seguimiento. El commit por sí solo no representa lo probado. Se preservó el índice. Alcance limitado a [TEC-01 a TEC-09](backlog.md), con datos ficticios, sin reiniciar Windows, publicar ni contratar servicios.

## Criterios y evidencia

| Criterio | Dictamen | Evidencia de esta ejecución |
|---|---|---|
| Levantar el entorno completo con Compose | Bloqueado | El modelo es válido. No existe el canal docker_engine y falta la CLI docker. No se construyeron imágenes ni se inició la pila |
| Comunicar React con la API | Cumplido | Edge a 360 × 720 con Vite y, en otra ejecución, Caddy y dist. Tres estados disponibles, sin desbordamiento horizontal, error 503 simulado y recuperación al reintentar |
| Conservar datos al reiniciar contenedores | Bloqueado | Dos reinicios de PostgreSQL nativo conservaron el valor 42. Falta comprobar el volumen de Docker |
| Comprobar salud de la API | Cumplido | Los dos registros nativos mostraron HTTP 200 en /api/health/live y /api/health/ready. xUnit verificó 503 con destino inaccesible, cuerpo limitado, correlación y no-store |
| Ejecutar pruebas automáticamente | Cumplido localmente | xUnit 2/2, Vitest 4/4 y dos recorridos automatizados de navegador. GitHub Actions sin ejecución remota |
| Reproducir desde la documentación | Parcial | Restauraciones bloqueadas y comandos del README correctos en el árbol local. Faltan checkout limpio y recorrido Compose |

## Resultados reproducibles

Windows 10 x64, SDK .NET 10.0.405, Node 24.24.0, npm 11.21.3, PostgreSQL 18.7 y Compose independiente 5.8.1. Desde la raíz, preparar PATH y el archivo local de credenciales según el [README](../../README.md). No imprimir .env ni el modelo Compose expandido.

~~~powershell
dotnet restore src/backend/SaaS.slnx --locked-mode
dotnet list src/backend/SaaS.slnx package --vulnerable --include-transitive
dotnet build src/backend/SaaS.slnx -c Release --no-restore -warnaserror
dotnet test src/backend/SaaS.slnx -c Release --no-build
Push-Location src/frontend
npm.cmd ci --no-fund
npm.cmd audit --audit-level=high
npm.cmd run lint
npm.cmd test
npm.cmd run build
Pop-Location
docker-compose config --quiet
docker-compose --profile mail config --quiet
actionlint .github/workflows/ci.yml
caddy validate --config src/frontend/Caddyfile --adapter caddyfile
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Test-Native.ps1
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Test-Native.ps1 -UseCaddy
~~~

- Release compiló sin advertencias ni errores. ESLint y TypeScript estricto pasaron. Vite 8.4.5 generó el frontend. NuGet con transitivas y npm sobre 145 paquetes no informaron vulnerabilidades en los catálogos consultados. Las imágenes no se auditaron.
- [Pruebas de API](../../tests/Integration/HealthTests.cs) y [frontend](../../src/frontend/src/health.test.ts) correctas. El 503 de navegador se inyectó en [Playwright](../../src/frontend/smoke.mjs). El 503 de xUnit usó una conexión fallida real.
- [Prueba nativa](../../scripts/Test-Native.ps1) con dos clústeres SCRAM. Comprobó que saas_app carece de superusuario, BYPASSRLS, creación de bases y de roles. La lectura del dato de prueba la hizo postgres. La API comprobó conectividad con saas_app. No se probó aislamiento empresarial.
- Ambas ejecuciones terminaron con PASS y detuvieron los servidores. Evidencias locales excluidas de Git en .local/run-4ee252e3817a4b4ab2cea2a015eab878 y .local/run-669adbaccc7e4731b474b55ea9331ec3, archivos api.log y postgres.log.
- [Compose](../../compose.yaml) resolvió postgres, api, web y el perfil opcional mailpit. La API y la base no publican puertos. Web y correo se enlazan a loopback. Caddy validó su configuración. El registro de Windows indica reinicio pendiente, wsl --status devolvió WSL_E_WSL_OPTIONAL_COMPONENT_REQUIRED y docker-compose ps no encontró el motor. No se ejecutó Test-Compose.ps1.

## Contraste con arquitectura y reglas del repositorio

| Referencia | Resultado para la Fase 1 |
|---|---|
| ADR-001, 003 y 011 | Una solución y API ASP.NET Core 10 con EF Core y Npgsql, sin servicios de dominio adicionales. Falta consolidar el monorepositorio en Git. Aún no existen módulos para evaluar ciclos |
| ADR-002 y 012 | React, TypeScript estricto y diagnóstico móvil en línea. La instalación PWA se reserva para la Fase 7 |
| ADR-004 y 005 | PostgreSQL 18 y rol de ejecución limitado. Sin entidades empresariales. RLS, filtros y claves por ámbito corresponden a fases posteriores |
| ADR-006 | REST y OpenAPI disponibles. La prueba comprueba que aparece la ruta de disponibilidad, sin validar todo el esquema. SignalR no tiene consumidores en esta fase |
| ADR-007 y 015 | Solo diagnóstico técnico local. Sin identidad, derechos ni operaciones protegidas. No declarar comprobadas las políticas de acceso |
| ADR-008, 009, 013 y 014 | Agenda, finanzas, referidos y rubros fuera del alcance TEC. Su ausencia es coherente con la autorización |
| ADR-010 | Caddy integrado en web y Mailpit opcional. Falta comprobar despliegue local, separación de ambientes y persistencia en contenedores |
| [AGENTS.md](../../AGENTS.md) | Rama feature, nulabilidad, cancelación, errores centralizados y trazas técnicas. .env, .tools y .local ignorados. Las trazas no acreditan auditoría transaccional de negocio |

## CI/CD

[ci.yml](../../.github/workflows/ci.yml) pasó actionlint. Declara ejecución manual, PR hacia main y push en main. Usa Ubuntu, permisos de lectura, checkout sin persistir credenciales, restauración bloqueada, compilación, pruebas, ESLint, auditoría npm y prueba Compose con Chrome. La ejecución local usó Windows y Edge. No se verificó el runner Linux. No hay publicación de imágenes ni despliegue automático, coherente con la autorización.

## Hallazgos y condiciones de cierre

| Prioridad | Hallazgo y efecto | Acción verificable |
|---|---|---|
| Bloqueante | Windows requiere reinicio y falta Docker Engine. La sintaxis válida no acredita funcionamiento | Tras reinicio manual comprobar wsl --status, docker version y docker compose version. Ejecutar [Test-Compose.ps1](../../scripts/Test-Compose.ps1) con puerto 8080 libre y registrar salida, salud y persistencia |
| Bloqueante para reproducibilidad | Al inicio git ls-files --cached -- src tests .github compose.yaml scripts infrastructure no devolvió archivos. El índice omite código, pruebas, CI y configuraciones | Revisar y versionar el conjunto sin secretos. Repetir desde un checkout limpio con .env nuevo. No publicar para esta comprobación |
| Alta | El script de Compose reinicia el mismo contenedor. Su capa escribible también conserva datos, de modo que el ensayo podría pasar sin volumen funcional | Complementar con recreación del contenedor conservando el volumen y verificar el mismo dato antes de retirar el proyecto de prueba |
| Media | El estado de Compose solo exige salud de PostgreSQL. El arranque de web y API no garantiza que respondan. El script espera ready y compensa parcialmente esta limitación | Comprobar ready después de cada arranque y automatizar el control de web y API |
| Media | [AGENTS.md](../../AGENTS.md) exige HTTPS. La configuración actual usa HTTP local. El perfil mail no separa por sí solo desarrollo y demo | Mantener loopback y datos ficticios. Validar HTTPS, credenciales y volúmenes separados antes de exponer una demo |
| Media | Etiquetas de imágenes móviles, incluido mailpit:latest. El flujo audita npm pero no replica el listado explícito de vulnerabilidades NuGet transitivas | Registrar versiones o digests probados, revisar imágenes y añadir la comprobación NuGet al flujo |
| Baja | El script nativo conserva un clúster y registros por ejecución en .local | Controlar ocupación de disco y acordar limpieza explícita sin eliminar evidencias activas |

La auditoría no modificó el código ni resolvió los bloqueos. Registrar la revisión reproducible, los resultados de Docker y las incidencias restantes en [fases](fases.md) antes de proponer el cierre. Cualquier avance a la Fase 2 requiere decisión expresa del propietario.
