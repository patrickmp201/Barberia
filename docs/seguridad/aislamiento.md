# Aislamiento, permisos y riesgo

## Ámbito

Tenant representa la empresa, Branch un local, User una identidad global, Membership su relación activa con un negocio, Worker un trabajador con cuenta opcional y Customer un cliente de la empresa. Un propietario puede pertenecer a varias empresas. Compartir clientes, identidad corporativa, trabajadores y servicios dentro del negocio. Asignar personal, precios, horarios, inventario, reservas, caja y suscripción por sucursal. Consolidar reportes solo con autorización.

| Estrategia | Coste | Aislamiento | Complejidad |
|---|---|---|---|
| Base por negocio | Alto | Muy alto | Alta |
| Esquema por negocio | Medio | Alto | Media-alta |
| Tablas compartidas con RLS | Bajo | Alto si se validan controles | Media |

## Controles acumulativos

1. Identificar usuario, validar membresía activa, sucursal, permiso y recurso en cada operación. Resolver contexto en servidor. En portal público resolver por perfil publicado y limitar el contrato a datos públicos y operaciones permitidas.
2. Aplicar filtros EF Core, claves foráneas compuestas por tenant y políticas PostgreSQL RLS sobre lectura y escritura. Sin contexto válido denegar acceso. Establecer contexto local a cada transacción, también en procesos en segundo plano.
3. Separar rol de ejecución de migraciones y propiedad de tablas. Evitar superusuario y BYPASSRLS. Probar conexiones reutilizadas y ausencia de contexto.
4. Aislar archivos, claves de caché, reportes, exportaciones, trabajos diferidos y grupos de SignalR. Controlar operaciones administrativas de plataforma mediante rutas y políticas propias.

Referencias de diseño sobre [RLS en PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) y [seguridad multi-tenant de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html).

## Permisos iniciales

| Acción | Propietario | Administrador | Recepción | Cajero | Trabajador |
|---|---|---|---|---|---|
| Configurar negocio | Sí | Parcial | — | — | — |
| Gestionar trabajadores | Sí | Sí | — | — | — |
| Reservas | Sí | Sí | Sí | — | Propias |
| Cola | Sí | Sí | Sí | — | Parcial |
| Iniciar atención | Sí | Sí | — | — | Propia |
| Cobrar | Sí | Sí | Opcional | Sí | Opcional |
| Abrir y cerrar caja | Sí | Sí | — | Sí | — |
| Consultar ingresos totales | Sí | Sí | — | Parcial | — |
| Comisiones | Sí | Sí | — | — | Propias |
| Inventario | Sí | Sí | — | Opcional | — |
| Consultar suscripción y solicitar cambios | Sí | — | — | — | — |
| Ajustes delegados y rotación de vínculos propios | Opcional | — | — | — | — |
| Publicar planes, conceder derechos o cambiar flags | — | — | — | — | — |
| Consultar historial tras baja | Opcional | Opcional | — | — | — |
| Cerrar pendientes o revertir tras baja | Opcional | Opcional | — | Opcional | — |

El guion deniega acceso. Los permisos opcionales requieren asignación explícita. Definir alcance parcial antes de habilitarlo. Roles configurables sujetos al ámbito autorizado. Superadministrador gestiona la plataforma, soporte accede temporalmente con justificación y auditoría, socio solo consulta referidos y comisiones propios.

## Autenticación y protección transversal

Identity con cookies HttpOnly y Secure bajo el mismo origen, protección CSRF, expiración, revocación, recuperación segura, límites de intentos y MFA para administración SaaS. HTTPS, cabeceras seguras, validación en servidor, consultas parametrizadas, prevención de XSS, límites de formato y tamaño de archivos. Enlaces públicos de alcance limitado. Revisar dependencias automáticamente. Auditar accesos, cambios de permisos, soporte, acciones financieras e intervenciones manuales. Excluir contraseñas, tokens y datos sensibles de los registros.

## Controles propuestos para el [ADR-015](../adr/ADR-015.md)

Separar permisos de publicar planes, asignar derechos, gestionar flags, editar ajustes delegados y rotar credenciales. El propietario solo podrá modificar ajustes delegados y gestionar conexiones propias con permiso explícito. El superadministrador operará sobre un ámbito seleccionado y validado con MFA, sin acceso implícito a datos operativos. Registrar cada cambio y su motivo en una bitácora inmutable dentro de la transacción. Rechazar revisiones obsoletas y cambios sin auditoría.

Revalidar capacidad y permiso en API, exportaciones, suscripciones y entregas SignalR, trabajos y reintentos. En consultas consolidadas filtrar cada sucursal antes de agregar. Para reservas anónimas resolver el local desde el perfil publicado y exigir acción pública habilitada. Descartar decisiones de interfaz al cambiar de contexto. Evitar caché compartida de capacidades.

Guardar credenciales cifradas en un gestor de secretos separado por entorno, tenant, proveedor y sucursal cuando proceda. Resolver la referencia desde el vínculo autorizado en servidor. Solo el proceso de integración podrá leer el valor con privilegio mínimo. Permitir sustitución sin lectura posterior en el panel. Excluir valores de respuestas, logs, diffs, PWA y colas. Auditar uso, rotación y revocación por metadatos. Ante baja bloquear el vínculo afectado sin revocar credenciales compartidas con otros locales activos. Ante fallo denegar la integración sin recurrir a credenciales globales.

Cada acción opcional requiere permiso independiente. Para continuidad exigir recurso previo a la baja, contexto válido y autorización específica por operación. Limitar al efecto original y registrar actor y motivo. Una suspensión permite gestionar la regularización por un canal administrativo independiente. Un trabajador, socio o agente de soporte no puede autoconcederse derechos. Los procesos diferidos deben usar identidad de servicio limitada y revalidar la delegación cuando actúen por un usuario.

El servidor selecciona la referencia de integración y comprueba su pertenencia antes de solicitar el secreto. Invalidar el vínculo anterior al rotar y comprobar que trabajos pendientes obtienen únicamente la versión vigente. La administración de flags globales requiere permiso de plataforma separado del permiso de editar un destino empresarial.

## Registro de riesgos

| Riesgo | Impacto | Mitigación y comprobación |
|---|---|---|
| Filtración entre empresas | Crítico | Capas de aislamiento y pruebas cruzadas |
| Reservas duplicadas | Crítico | Exclusión temporal y concurrencia |
| Doble cobro | Crítico | Idempotencia, unicidad y reintentos |
| Pérdida de información | Crítico | C