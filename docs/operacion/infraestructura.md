# Entornos, entrega y recuperación

## Desarrollo, pruebas, demo y producción

Docker Compose local con web (React), api (ASP.NET Core), postgres persistente, proxy (Caddy para enrutamiento y HTTPS) y mailpit solo para correo de desarrollo. Caddy sirve web y API bajo un origen. La API accede a PostgreSQL y almacenamiento local. Separar credenciales, bases y configuración de producción. Test cubre pruebas automáticas. Demo usa exclusivamente datos ficticios.

Objetivo de coste incremental de demostración S/ 0 al mes, condicionado a equipo, conexión, licencias y cuotas de GitHub y Actions disponibles. Usar computadora local, disco local, dirección temporal y acceso móvil por red local o túnel HTTPS temporal autorizado. Instalación PWA móvil completa con HTTPS válido.

Antes de clientes reales validar servidor persistente, continuidad, monitorización, copias externas y recuperación. Al crecer evaluar PostgreSQL administrado, objetos y caché. En demanda avanzada evaluar réplicas de aplicación y extracción selectiva según métricas. Diferir Kubernetes, microservicios, RabbitMQ y Redis hasta justificar necesidad.

## Operación propuesta de funcionalidades

Usar reglas separadas por entorno. Validar primero con datos ficticios, ampliar la cohorte gradualmente y vigilar errores y denegaciones por clave. Ante regresión activar el apagado de emergencia, comprobar API y trabajos y restaurar la revisión anterior con motivo auditado. Conciliar derechos con contratos después de restaurar respaldos. Verificar vínculos con el gestor de secretos y rotación antes de reanudar integraciones según [seguridad](../seguridad/aislamiento.md).

## Flujo propuesto en GitHub Actions

1. En push o pull request instalar dependencias. Compilar backend y frontend, ejecutar lint y comprobación TypeScript.
2. Ejecutar pruebas unitarias, frontend, integración, aislamiento, E2E y revisión de seguridad.
3. Construir imágenes Docker tras controles satisfactorios. Publicar artefactos solo en eventos y entornos autorizados.
4. Desplegar con aprobación, migraciones controladas, respaldo y plan de recuperación. Validar salud posterior.

## Objetivos comerciales de recuperación

| Indicador | Meta propuesta |
|---|---|
| RPO, pérdida máxima de datos | 1 hora |
| RTO, tiempo máximo de recuperación | 4 horas |
| Retención inicial de copias | 30 días |
| Copias externas | Obligatorias |
| Ensayo de restauración | Mensual |

Dimensionar respaldos automatizados y mecanismos de recuperación para esos objetivos. Medir pérdida y tiempo durante restauraciones de prueba antes de ofrecer garantías. No se dispone aún de infraestructura ni resultados verificados.
