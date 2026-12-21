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
| Suscripción | Sí | — | — | — | — |

El guion deniega acceso. Los permisos opcionales requieren asignación explícita. Definir alcance parcial antes de habilitarlo. Roles configurables sujetos al ámbito autorizado. Superadministrador gestiona la plataforma, soporte accede temporalmente con justificación y auditoría, socio solo consulta referidos y comisiones propios.

## Autenticación y protección transversal

Identity con cookies HttpOnly y Secure bajo el mismo origen, protección CSRF, expiración, revocación, recuperación segura, límites de intentos y MFA para administración SaaS. HTTPS, cabeceras seguras, validación en servidor, consultas parametrizadas, prevención de XSS, límites de formato y tamaño de archivos. Enlaces públicos de alcance limitado. Revisar dependencias automáticamente. Auditar accesos, cambios de permisos, soporte, acciones financieras e intervenciones manuales. Excluir contraseñas, tokens y datos sensibles de los registros.

## Registro de riesgos

| Riesgo | Impacto | Mitigación y comprobación |
|---|---|---|
| Filtración entre empresas | Crítico | Capas de aislamiento y pruebas cruzadas |
| Reservas duplicadas | Crítico | Exclusión temporal y concurrencia |
| Doble cobro | Crítico | Idempotencia, unicidad y reintentos |
| Pérdida de información | Crítico | Copias externas y restauración ensayada |
| Abuso administrativo | Crítico | MFA, privilegio mínimo y auditoría |
| Manipulación de caja | Alto | Autorización y reversión trazable |
| Reservas falsas | Alto | Límites y verificación configurable |
| Comisión incorrecta | Alto | Versionado e historial |
| Exposición de datos personales | Alto | Minimización y acceso restringido |
| Agenda desactualizada | Alto | Fuente central, refresco y alertas |
| Inventario inconsistente | Alto | Transacciones y validación concurrente |
| Caída de infraestructura gratuita | Alto | Limitar a demostración |
| Dependencia de proveedores | Medio | Adaptadores y contenedores |
| Crecimiento del alcance | Alto | Prioridades y aceptación por fase |
| Complejidad prematura | Alto | Modularidad y dependencias justificadas |
| Baja adopción | Alto | Flujos rápidos y validación en campo |

## Pendientes antes del piloto real

Validar en Perú privacidad, avisos, consentimiento para comunicaciones, retención, eliminación, responsabilidades de plataforma y negocio, proveedores, tributación y comprobantes. Separar el registro de venta interna de la futura emisión electrónica SUNAT. La revisión normativa sigue pendiente.
