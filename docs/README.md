# Plataforma SaaS de gestión de negocios de servicios

**Propuesta 1.3 · Fase 0 · Pendiente de aprobación**

El primer objetivo es demostrar a una barbería una jornada completa, desde la reserva web o llegada espontánea hasta el cobro y cierre de caja. La extensión prevista incluye peluquerías, spas y centros estéticos. Solo se ha autorizado documentar. Las tecnologías, reglas comerciales, controles y metas describen la propuesta.

## MVP integral propuesto · P0

- Autenticación, permisos, negocios, sucursales, trabajadores, horarios y comisiones.
- Agenda única, reservas, espontáneos, CRM e historial de atenciones.
- Venta de productos y servicios, entradas, salidas, ajustes, mínimos, caja, ingresos, egresos e indicadores operativos.
- Portal personalizable por establecimiento, catálogo público de productos y servicios y PWA móvil.
- Superadministración básica con MFA, derechos manuales por negocio o local, dependencias, ajustes, flags binarios y auditoría.

Primera demostración comercial al cierre de la fase 7 en 13–20 semanas estimadas desde la autorización. P1 incorpora piloto y gestión comercial. P2 incorpora despliegues progresivos, pasarelas y mensajería real. SUNAT queda en P3. Consultar el [README del repositorio](../README.md).

## Guía de lectura

| Responsabilidad | Documento |
|---|---|
| Objetivo, alcance, inconsistencias, validación, suscripciones, referidos e indicadores | [Negocio y modelo comercial](producto/negocio.md) |
| Motor de disponibilidad, concurrencia, estados y retrasos | [Agenda y cola](producto/agenda.md) |
| Bocetos, interacciones, portal y PWA | [Experiencia de usuario](producto/experiencia.md) |
| Componentes, marca y accesibilidad | [Sistema de diseño](producto/design-system.md) |
| Tecnologías, módulos, comunicación y expansión | [Diseño técnico](arquitectura/diseno.md) |
| Organización futura, ramas y versiones | [Repositorio](arquitectura/repositorio.md) |
| Diagrama, entidades, campos e integridad | [Modelo lógico](datos/modelo.md) |
| Tenant, roles, permisos, riesgos y privacidad | [Seguridad](seguridad/aislamiento.md) |
| Priorización de historias | [Backlog](plan/backlog.md) |
| Estimaciones y criterios verificables | [Fases](plan/fases.md) |
| Contenedores, CI/CD, coste y recuperación | [Infraestructura](operacion/infraestructura.md) |
| Pruebas críticas y objetivos de rendimiento | [Calidad](operacion/calidad.md) |
| Decisiones pendientes y procedimiento | [Registro ADR](adr/README.md) |
| Cambios, riesgos y aceptación | [Matriz de impacto del ADR-015](adr/impacto-015.md) |
| Reglas y mantenimiento durante todas las fases | [AGENTS.md](../AGENTS.md) |

## Lista de aprobación del propietario

Las casillas vacías indican decisiones pendientes. Registrar aprobación explícita y alcance en los ADR correspondientes y actualizar este índice antes de pasar a implementación.

- [ ] Monolito modular multi-tenant.
- [ ] PostgreSQL compartido con RLS.
- [ ] Aislamiento por negocio.
- [ ] Suscripción por sucursal.
- [ ] Hipótesis mensual de S/ 120 por establecimiento y S/ 80 de saldo de referencia tras comisión.
- [ ] Hipótesis de S/ 40 por cliente referido activo y pagado al mes. Confirmar unidad multisucursal y duración.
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
- [ ] Alcance P0, sistema de diseño y calendario 1.3.
- [ ] Composición de planes, descuentos, adicionales, condiciones y retención.
- [ ] Resolver individualmente los 15 ADR y autorizar expresamente el paso a fase 1.
- [ ] Evaluar por separado publicación, proveedores, gastos y uso de datos reales antes del piloto.

## Historial

| Versión | Fase | Cambio |
|---|---|---|
| 1.0 | 0 | Propuesta inicial organizada por responsabilidad y 14 ADR propuestos |
| 1.1 | 0 | ADR-015 y planificación de funcionalidades por negocio y sucursal |
| 1.2 | 0 | 2026-12-21 · Revisión transversal de los 15 ADR y documentos relacionados. Se conservan ADR-010 y ADR-011 sin cambios |
| 1.3 | 0 | 2026-12-21 · Revisión técnica y comercial, MVP integral, diseño visual, integraciones y reestimación |

En cada fase revisar documentos afectados, enlaces, estado de historias, evidencias de aceptación y decisiones. Conservar la distinción entre propuesta, aprobación y resultado verificado.
