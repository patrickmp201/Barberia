# Entornos, entrega y recuperación

## Desarrollo, pruebas, demo y producción

Docker Compose local con web (React), api (ASP.NET Core), postgres persistente, proxy (Caddy para enrutamiento y HTTPS) y mailpit solo para correo de desarrollo. Caddy sirve web y API bajo un origen. La API accede a PostgreSQL y almacenamiento local. Separar credenciales, bases y configuración de producción. Test cubre pruebas automáticas. Demo usa exclusivamente datos ficticios.

Objetivo de coste incremental de demostración S/ 0 al mes, condicionado a equipo, conexión, licencias y cuotas de GitHub y Actions disponibles. Usar computadora local, disco local, dirección temporal y acceso móvil por red local o túnel HTTPS temporal autorizado. Instalación PWA móvil completa con HTTPS válido.

Antes de clientes reales validar servidor persistente, continuidad, monitorización, copias externas y recuperación. Al crecer evaluar PostgreSQL administrado, objetos y caché. En demanda avanzada evaluar réplicas de aplicación y extracción selectiva según métricas. Diferir Kubernetes, microservicios, RabbitMQ y Redis hasta justificar necesidad.

### Separación y costes

| Ambiente | Datos y dependencias | Límite |
|---|---|---|
| Desarrollo | Compose y correo local, datos sintéticos | Volúmenes y claves exclusivos |
| Pruebas | PostgreSQL aislado y adaptadores simulados | Recrear datos por ejecución |
| Demostración | Datos exclusivamente ficticios, imágenes autorizadas y conexiones simuladas | Priorizar red local y acceso temporal revocable |
| Producción | Recursos y secretos independientes, respaldos y recuperación ensayada | Requiere aprobación expresa antes de desplegar |

Objetivo incremental conjunto de desarrollo y demo de S/ 0. Si se necesita acceso remoto evaluar un túnel HTTPS temporal o alojamiento gratuito compatible con API y persistencia. Revisar cuotas, caducidad, privacidad y condiciones antes de publicar. Ante límites volver a la demo local. No habilitar cobros automáticos ni contratar servicios de pago sin autorización expresa. Cerrar el acceso temporal al terminar.

## Operación propuesta de funcionalidades

En P0 usar interruptores binarios por entorno con datos ficticios. Vigilar errores y denegaciones por clave. Ampliar cohortes gradualmente solo en P2. Ante regresión activar el apagado de emergencia, comprobar API y trabajos y restaurar la revisión anterior con motivo auditado. Conciliar derechos con contratos después de restaurar respaldos. Verificar vínculos con el gestor de secretos y rotación antes de reanudar integraciones según [seguridad](../seguridad/aislamiento.md).

Reutilizar una imagen por versión con datos y reglas independientes por entorno. En demo usar referencias y proveedores simulados. En producción aprovisionar secretos fuera de imágenes y respaldos de aplicación. Probar rotación y recuperación independiente del gestor antes del piloto con integraciones reales.

Tras restaurar, mantener suspendidas escrituras comerciales, envíos y tareas afectadas hasta comparar revisiones con contratos vigentes, bajas y revocaciones posteriores a la copia. Si falta una fuente verificable mantener bloqueado el ámbito y escalar al responsable. Registrar diferencias y reanudar solo tras conciliación auditada. Revertir un despliegue mediante nueva revisión sin restaurar automáticamente contratos ni secretos antiguos.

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
