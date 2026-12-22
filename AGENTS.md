# Instrucciones para agentes y colaboradores

Aplican a todo el repositorio. Leer [la propuesta](docs/README.md), los ADR relevantes y los criterios de la fase antes de trabajar.

## Estado y autoridad

Fase 1 · Infraestructura técnica. El 2026-12-21 el propietario aprobó la arquitectura 1.3, ADR-001 a ADR-015 y el alcance P0. Autorizó exclusivamente TEC-01 a TEC-09, con monorepositorio, API, frontend, PostgreSQL, Compose, pruebas y CI localmente configurada. Detenerse antes de la Fase 2 hasta autorización expresa. Sin publicación, contratación, datos reales ni reinicios automáticos. Objetivo S/ 0. Mantener configurables y pendientes de validación las condiciones comerciales, precios, comisiones, retención y estimaciones. Registrar futuras aprobaciones con alcance, fecha y responsable en el [registro](docs/adr/README.md).

### Autonomía de la Fase 1

El 2026-12-21 el propietario autorizó la ejecución autónoma de las tareas de esta fase. Crear y modificar archivos, instalar dependencias del proyecto, ejecutar comandos, compilar, probar y levantar contenedores locales sin solicitar confirmación rutinaria. Pedir autorización previa para cambios administrativos en Windows, operaciones destructivas, gastos, despliegues externos o modificaciones significativas de arquitectura. Esta autorización no amplía el alcance a la Fase 2 ni permite reiniciar el equipo automáticamente.

## Procedimiento de trabajo

1. Revisar las instrucciones locales, el estado del árbol y cambios del usuario. Preservar trabajo ajeno. Identificar historia, fase, criterios de aceptación, riesgos y módulos afectados.
2. Antes de cambiar un límite arquitectónico, documentar contexto, alternativas, decisión, consecuencias y verificación en un ADR numerado. Esperar aprobación para aplicar cambios de arquitectura. Conservar los ADR históricos y enlazar sus reemplazos.
3. Trabajar en cambios pequeños y trazables. Tras habilitar Git usar ramas cortas feature/, fix/ o hotfix/, Conventional Commits, PR hacia main y versiones semánticas. Evitar cambios destructivos, publicación y despliegues sin autorización.
4. Actualizar en el mismo cambio los documentos afectados de docs/, su índice, estados del backlog, criterios, contratos, permisos, modelo, operación y ADR. Separar funcionalidades efectivas de propuestas. Al cerrar cada fase revisar enlaces, registrar evidencias de aceptación, riesgos abiertos y fase siguiente.
5. Probar los recorridos afectados. Informar archivos, decisiones, pruebas ejecutadas, resultados y limitaciones. Nunca declarar verificaciones no realizadas. Si cambia un contrato, comprobar consumidores y documentar compatibilidad y migración.
6. Antes de integrar exigir compilación, análisis estático, pruebas pertinentes y revisión de seguridad. Para documentación pura comprobar enlaces, identificadores y coherencia. Documentar comandos reproducibles cuando existan los proyectos.

## Estándares para las fases aprobadas

- Nombres técnicos en inglés, interfaz y documentación en español. UTF-8, formato consistente con EditorConfig. Comentarios para explicar decisiones difíciles. Evitar duplicación de reglas y abstracciones especulativas.
- C# con nulabilidad habilitada, PascalCase en tipos y miembros públicos, camelCase en parámetros y locales. E/S asíncrona con CancellationToken. Validar en servidor, manejar errores centralmente y evitar detalles internos en respuestas. Contratos REST documentados con OpenAPI.
- TypeScript estricto, evitar any y conversiones inseguras. Componentes funcionales PascalCase, hooks use…, formularios validados, estados de carga, vacío y error. Diseño móvil, navegación por teclado, etiquetas y contraste accesibles. Mantener separado el estado del servidor.
- Respetar el monolito modular. Dominio independiente de infraestructura y HTTP. Cada módulo controla sus escrituras. Usar contratos explícitos y evitar ciclos. Compartir solo elementos transversales. Ninguna regla central exclusiva de barberías.
- Persistencia mediante migraciones revisadas y reproducibles. Planificar compatibilidad, respaldo y recuperación antes de cambios de datos. Importes decimales, instantes UTC, horarios locales con zona explícita. Versionar precios y comisiones. Revertir operaciones financieras con trazabilidad.
- Usar un único motor de disponibilidad. Asegurar exclusión de intervalos en PostgreSQL, idempotencia de cobros y transacciones atómicas en operaciones relacionadas.

## Seguridad obligatoria

- Denegar por defecto. Validar identidad, membresía, tenant, sucursal, permiso y recurso en servidor. Nunca confiar en identificadores enviados por el cliente. Separar administración SaaS, soporte auditado y operación de negocios.
- Exigir filtros de aplicación, RLS y claves compuestas en datos empresariales. Contexto transaccional por operación, sin privilegios de propietario ni BYPASSRLS en ejecución. Aislar también archivos, cachés, SignalR, exportaciones y trabajos diferidos.
- No versionar secretos, credenciales, datos reales ni respaldos. Usar datos ficticios en pruebas y demo. Evitar datos sensibles en logs, errores y caché PWA. Aplicar HTTPS, cookies seguras, CSRF, límites de solicitudes y mínimo privilegio.
- Añadir pruebas negativas de permisos y acceso cruzado para cada recurso protegido. Usar PostgreSQL real para integración, concurrencia y RLS. Probar reintentos, reversión y fallos parciales en operaciones críticas. Añadir pruebas de regresión con cada corrección.
- Antes de producción verificar restauración, gestión de secretos, privacidad, observabilidad y autorización de despliegue. Escalar al propietario cualquier riesgo de exposición o pérdida de datos.

## Reglas obligatorias de trabajo para el [ADR-015](docs/adr/ADR-015.md)

Aplicar estas restricciones al diseño y a cualquier implementación futura autorizada. La aprobación técnica no autoriza anticipar funcionalidades. No contratar infraestructura ni servicios de pago sin aprobación expresa.

- Mantener un único producto y catálogo de claves estables. Prohibir bifurcaciones por cliente. Separar derechos contratados, flags técnicos, permisos del actor y ajustes del módulo. Las plantillas y los flags nunca conceden derechos.
- Resolver en servidor ámbito, vigencia, exclusiones, cobertura, dependencias transitivas y autorización por recurso. Denegar ante ausencia o error. Validar los mismos límites en API, portal, SignalR, exportaciones, procesos y reintentos. En frontend renovar las acciones al cambiar de contexto.
- Validar esquemas, rechazar ciclos y evitar escrituras con revisiones obsoletas. Auditar actor, ámbito, motivo, diferencias sin secretos, fecha y revisión en la misma transacción. Conservar historia al desactivar y exigir permiso específico para continuidad y reversión idempotente.
- Aislar credenciales por entorno, tenant, proveedor y local aplicable. Separar las de plataforma. Usar referencias protegidas y rotación auditable. Nunca devolver valores al frontend ni guardarlos en logs o colas.
- Probar automáticamente acceso cruzado y denegación por cada control, concurrencia de reservas, consistencia de caja y stock, reintentos y bajas. Exigir pruebas funcionales e integración con PostgreSQL real. Usar exclusivamente datos ficticios en la primera demostración.
