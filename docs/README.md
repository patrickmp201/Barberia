# Plataforma SaaS de gestión de negocios de servicios

**Propuesta 1.1 · Fase 0 · Pendiente de aprobación**

El primer objetivo es demostrar a una barbería una jornada completa, desde la reserva web o llegada espontánea hasta el cobro y cierre de caja. La extensión prevista incluye peluquerías, spas y centros estéticos. Solo se ha autorizado documentar. Las tecnologías, reglas comerciales, controles y metas describen la propuesta.

## Guía de lectura

| Responsabilidad | Documento |
|---|---|
| Objetivo, alcance, inconsistencias, validación, suscripciones, referidos e indicadores | [Negocio y modelo comercial](producto/negocio.md) |
| Motor de disponibilidad, concurrencia, estados y retrasos | [Agenda y cola](producto/agenda.md) |
| Bocetos, interacciones, portal y PWA | [Experiencia de usuario](producto/experiencia.md) |
| Tecnologías, módulos, comunicación y expansión | [Diseño técnico](arquitectura/diseno.md) |
| Organización futura, ramas y versiones | [Repositorio](arquitectura/repositorio.md) |
| Diagrama, entidades, campos e integridad | [Modelo lógico](datos/modelo.md) |
| Tenant, roles, permisos, riesgos y privacidad | [Seguridad](seguridad/aislamiento.md) |
| Priorización de historias | [Backlog](plan/backlog.md) |
| Estimaciones y criterios verificables | [Fases](plan/fases.md) |
| Contenedores, CI/CD, coste y recuperación | [Infraestructura](operacion/infraestructura.md) |
| Pruebas críticas y objetivos de rendimiento | [Calidad](operacion/calidad.md) |
| Decisiones pendientes y procedimiento | [Registro ADR](adr/README.md) |
| Reglas y mantenimiento durante todas las fases | [AGENTS.md](../AGENTS.md) |

## Lista de aprobación del propietario

Las casillas vacías indican decisiones pendientes. Registrar aprobación explícita y alcance en los ADR correspondientes y actualizar este índice antes de pasar a implementación.

- [ ] Monolito modular multi-tenant.
- [ ] PostgreSQL compartido con RLS.
- [ ] Aislamiento por negocio.
- [ ] Suscripción por sucursal.
- [ ] Tarifa mensual inicial de S/ 120 por sucursal.
- [ ] Comisión de S/ 40 por sucursal referida y pagada.
- [ ] Reserva pública sin cuenta obligatoria.
- [ ] Motor único de reservas y espontáneos.
- [ ] Cuenta de acceso opcional para trabajadores.
- [ ] Demo local con Docker Compose.
- [ ] PWA instalable con operaciones críticas en línea.
- [ ] Prueba configurable de 14 días.
- [ ] Gracia configurable de 5 días.
- [ ] MVP operativo antes de automatizar suscripciones.
- [ ] Integración SUNAT futura e independiente.
- [ ] [Gestión dinámica de funcionalidades, contratos y despliegues por ámbito](adr/ADR-015.md).

## Historial

| Versión | Fase | Cambio |
|---|---|---|
| 1.0 | 0 | Propuesta inicial organizada por responsabilidad y 14 ADR propuestos |
| 1.1 | 0 | ADR-015 y planificación de funcionalidades por negocio y sucursal |

En cada fase revisar documentos afectados, enlaces, estado de historias, evidencias de aceptación y decisiones. Conservar la distinción entre propuesta, aprobación y resultado verificado.
