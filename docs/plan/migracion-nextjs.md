# Migración a Next.js · Fase 3
El propietario aprobó el cambio el 2026-12-22. La rama `feature/nextjs-fullstack-migration` conserva la Fase 3 en .NET y el rediseño previo, e incorpora `origin/main` con la landing de Alex en `apps/landing`. [ADR-017](../adr/ADR-017.md).
## Qué migra en esta entrega
| Área | Estado |
|---|---|
| Next.js App Router | Portal por negocio y sucursal, rutas de acceso y panel, y endpoint público bajo `/api/portal`. |
| PostgreSQL 18 | Proyección y roles aditivos de publicación en 031. El rol `saas_portal` de Node.js solo ejecuta la función que entrega datos públicos. |
| Autenticación y operación | La interfaz Next.js usa los contratos de .NET en el mismo origen. Identity, recuperación, MFA, membresías, permisos, derechos y escrituras RLS siguen ejecutándose en .NET durante la transición. |
| Identidad visual | Se conservan la dirección editorial y las fotografías WebP de Alex. El portal toma tema, logotipo, presentación, profesionales y oferta del servidor. El panel usa el rediseño de Fase 3. |
| Reservas | El botón informa que la reserva en línea todavía no está habilitada. No se generan turnos de muestra ni reservas reales. |
Los activos fotográficos están en `apps/landing/public/images` y proceden de la landing integrada. La documentación de Alex los identifica como originales generados para la demo. No se descargaron fotografías de sus referencias de diseño. No se efectuó una comprobación independiente de titularidad fuera del repositorio. [Registro de la landing visual](../producto/landing-visual.md).
## Resolución pública y privada
- `/{negocio}` muestra la sucursal principal configurada y `/{negocio}/{sucursal}` exige que ambos slugs correspondan al mismo negocio. El slug empresarial es globalmente único y el local es único dentro de su negocio. Las publicaciones ocultas, establecimientos inactivos, falta de cobertura y apagados devuelven 404. Los datos de trabajadores se limitan a nombre y puesto cuando el trabajador fue incluido explícitamente en la publicación.
- El endpoint público entrega el mismo resultado y usa `Cache-Control: no-store`. Las publicaciones son una configuración explícita. El hecho de figurar en una URL pública no concede permisos ni acceso al panel. Los productos requieren visibilidad del artículo y habilitación en la publicación, además de los controles compartidos del catálogo existente.
- `/acceso` completa el flujo de Identity, incluida la comprobación de MFA cuando se requiere, y navega a `/panel`. El panel vuelve a consultar contextos y acciones. La cookie en el servidor de Next.js solo indica si debe presentarse el acceso inicial. La sesión se verifica en la API antes de recibir datos privados. Se conserva el selector por UUID de asignación desde el servidor, en lugar de una ruta privada por slug.
## Arranque aislado
Con Node 24, Docker Linux y los puertos 9080, 9443 y 9025 libres, ejecutar desde la raíz.
```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Start-NextDemo.ps1
```
El script prepara un proyecto `nextdemo` y un archivo de entorno separado en `.local/nextdemo.env`. Conserva contraseñas y datos al repetir el arranque. Abrir [Nava Studio](https://localhost:9443/nava-studio), [Barbería Sur](https://localhost:9443/barberia-sur) o [Acceso](https://localhost:9443/acceso). El script imprime las credenciales ficticias al provisionar y, para la cuenta de plataforma, la clave del autenticador. Mailpit está en [el puerto 9025](http://127.0.0.1:9025). Caddy usa TLS local y el navegador necesita confiar en la CA de esa demo.
Si se usa en paralelo con la demo antigua de `localhost:8443`, abrir cada una en un perfil de navegador separado. Las cookies de sesión se asocian al host y ambas demos usan `localhost`.
```powershell
docker compose --env-file .local/nextdemo.env -f compose.yaml -f compose.next.yaml --profile mail -p nextdemo stop
```
Para ejecutar la suite aislada, detener primero la demo Next.js si ocupa esos puertos. Instalar las dependencias del navegador y especificar `BROWSER_CHANNEL` si se usa un navegador distinto de Edge.
```powershell
npm.cmd ci --prefix apps/landing
npm.cmd run lint --prefix apps/landing
npm.cmd test --prefix apps/landing
npm.cmd run build --prefix apps/landing
npm.cmd run typecheck --prefix apps/landing
$env:NEXT_DEMO_SCREENSHOTS = "$PWD/.local/next-visual"
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Start-NextDemo.ps1 -Verify
```
## Evidencia del 2026-12-22
- Pasaron el build de Next.js, TypeScript, ESLint, dos pruebas unitarias y 14 pruebas xUnit del backend que se conserva. `actionlint` y la validación de Caddy y Compose terminaron correctamente. GitHub Actions de la rama quedó configurado para repetir estas verificaciones.
- La suite Docker con PostgreSQL 18 real terminó con código 0. La prueba del rol rechazó la lectura de una tabla privada y comprobó la proyección entre dos negocios, el producto oculto, un profesional excluido y la desactivación de una sucursal. Pasaron también los casos RLS existentes.
- Edge comprobó los portales en 1440 × 960 y 390 × 844, el menú móvil, el inicio de sesión real, el cambio de sucursal, el diálogo con Escape, la autorización cruzada, las exclusiones de agenda, CSRF, cierre de sesión y recuperación por Mailpit con rechazo de un segundo uso del código. No se detectaron errores de CSP para scripts en ese recorrido. Las cuatro capturas se guardaron en `.local/next-visual`.
- Se eliminó únicamente el volumen desechable generado por la suite. El proveedor de Identity sigue usando claves locales del contenedor para esta demo. La revisión no ensayó restauración de un respaldo existente ni ejecutó GitHub Actions remoto de esta rama.
## Actualización y recuperación de un esquema existente
1. Detener escrituras, respaldar la base y los secretos locales fuera de Git, y comprobar que el respaldo se restaura en otro volumen. Usar un clúster de prueba antes de actualizar cualquier instalación existente.
2. Aplicar 020, 021 y 030 si faltan, en ese orden. Aplicar [031](../../infrastructure/database/031-next-portal.sql) una vez como operador. El rol es local al clúster. Provisionar su inicio de sesión con [el script de habilitación](../../infrastructure/database/enable-portal-role.sql), suministrando `PORTAL_DB_PASSWORD` de forma protegida al proceso psql y configurando el mismo valor en Next.js.
3. Registrar publicaciones explícitas en `portal_site` y `portal_location`, y elegir las fichas públicas en `portal_worker`. Validar visibilidad, aislamiento y permisos de lectura. Los datos existentes permanecen en sus tablas. No copiar fixtures sobre un volumen con datos de usuario.
4. Ante un fallo, conservar el volumen y volver a la configuración Compose previa. Las tablas nuevas son aditivas. Para recuperar el estado exacto anterior, restaurar en un volumen separado y comprobar seguridad y datos antes de cambiar de origen.
## Corte pendiente y alternativas de alojamiento
Queda pendiente migrar la API privada, gestión de publicaciones, identidad y MFA a módulos Node.js, y repetir paridad de ASP.NET Identity y RLS sobre esa implementación antes de cambiar el origen privado. La publicación de slugs, horario comercial y profesionales se hace actualmente por operación SQL controlada. Las claves de activación de módulos futuros permanecen fuera del catálogo ejecutable. Los hashes y cookies de Identity siguen en uso en esta entrega.
Better Auth es una opción para evaluar para credenciales, recuperación y sesiones persistidas. Su gestión de cookies y sesiones es propia. Compartir las cookies actuales requiere el almacén de claves y la configuración de ASP.NET Data Protection. La estrategia prevista es conservar el ID estable de la cuenta, revocar sesiones en una ventana de corte y emitir un restablecimiento de contraseña por el canal verificado. No se trasladan las claves de protección a Node.js ni se copian hashes como credenciales activas de otro proveedor. [Cookies de ASP.NET](https://learn.microsoft.com/en-us/aspnet/core/security/cookie-sharing) y [sesiones de Better Auth](https://better-auth.com/docs/concepts/session-management).
Docker en Linux permite mantener Caddy, servicios y PostgreSQL en redes privadas y controlar número de conexiones, persistencia, claves y restauraciones. Requiere un host y operación propios. Vercel puede alojar el runtime Next.js, pero este diseño transitorio todavía necesita acceso a .NET y PostgreSQL privados, persistencia de sesiones fuera del proceso y control del pool por instancia. Un pooler debe mantener la afinidad dentro de la transacción que establece el contexto RLS. Límites, almacenamiento, tráfico y costos deben validarse antes de un despliegue. No se contratan proveedores ni se cambia la demo visual previamente publicada. [Despliegue de Next.js](https://nextjs.org/docs/app/getting-started/deploying).
## Estado tras autorización de migración full stack

El backend privado de Next.js quedó implementado y pasó build, TypeScript, ESLint, tests unitarios y un recorrido aislado con PostgreSQL 18 y navegador. Las cuentas ASP.NET se vinculan después de confirmar el correo mediante un código de un solo uso; no se copian hashes ni cookies de Identity. Se añadieron sesión persistida, TOTP, recuperación, denegación por defecto, permisos, RLS transaccional y operaciones de publicaciones.

Para instalaciones existentes, aplicar 032 después de 031 y habilitar `saas_node` mediante `enable-node-role-on-existing.sql`, usando `NODE_DB_PASSWORD` de `.local/nextdemo.env`. El script `Start-NextDemo.ps1` realiza este paso de forma condicional según `security_schema` y vuelve a asegurar el inicio de sesión del rol.

La paridad aún requiere pruebas directas de TOTP y administración de plataforma, revisión de todas las operaciones de configuración y ensayo de actualización/restauración sobre una copia persistente. El Compose conserva .NET como referencia; no se retira hasta cerrar esos controles.
