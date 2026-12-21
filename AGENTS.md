# Instrucciones para agentes y colaboradores

Aplican a todo el repositorio. Leer [la propuesta](docs/README.md), los ADR relevantes y los criterios de la fase antes de trabajar.

## Estado y autoridad

Fase 0. Solo se autoriza documentación Markdown. Esperar aprobación explícita del propietario antes de implementar, instalar herramientas, inicializar Git, crear infraestructura o publicar. Actualizar esta sección y el índice al cambiar de fase. Ningún ADR propuesto implica aprobación. Registrar el alcance de cada aprobación, fecha y responsable sin presumir consentimiento para otras decisiones.

## Procedimiento de trabajo

1. Revisar las instrucciones locales, el estado del árbol y cambios del usuario. Preservar trabajo ajeno. Identificar historia, fase, criterios de aceptación, riesgos y módulos afectados.
2. Antes de cambiar un límite arquitectónico, documentar contexto, alternativas, decisión, consecuencias y verificación en un ADR numerado. Esperar aprobación para aplicar cambios de arquitectura. Conservar los ADR históricos y enlazar sus reemplazos.
3. Trabajar en cambios pequeños y trazables. Tras habilitar Git usar ramas cortas feature/, fix/ o hotfix/, Conventional Commits, PR hacia main y versiones semánticas. Evitar cambios destructivos, publicación y despliegues sin autorización.
4. Actualizar en el mismo cambio los documentos afectados de docs/, su índice, estados del backlog, criterios, contratos, permisos, modelo, operación y ADR. Separar funcionalidades efectivas de propuestas. Al cerrar cada fase revisar enlaces, registrar evidencias de aceptación, riesgos abiertos y fase siguiente.
5. Probar los recorridos afectados. Informar archivos, decisiones, pruebas ejecutadas, resultados y limitaciones. Nunca declarar verificaciones no realizadas. Si cambia un contrato, comprobar consumidores y documentar compatibilidad y migración.
6. Antes de integrar exigir compilación, análisis estático, pruebas pertinentes y revisión de seguridad. Para documentación pura comprobar enlaces, identificadores y coherencia. Documentar comandos reproducibles cuando existan los proyectos.

## Estándares propuestos para las fases aprobadas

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
