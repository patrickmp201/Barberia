# Plataforma SaaS de gestión de negocios de servicios

**Fase 3 · Configuración empresarial y transición a Next.js**

El [ADR-017](adr/ADR-017.md) adapta la arquitectura 1.3 a Next.js y PostgreSQL 18 preservando .NET durante la transición. Consultar [migración, demo y evidencias](plan/migracion-nextjs.md).

El primer objetivo es demostrar a una barbería una jornada completa, desde la reserva web o llegada espontánea hasta el cobro y cierre de caja. La extensión prevista incluye peluquerías, spas y centros estéticos. El propietario aprobó técnicamente los 15 ADR y el alcance P0 el 2026-12-21. El propietario cerró la Fase 1 y autorizó la Fase 2. Consultar [ejecución local](../README.md) y [registro de aprobación](adr/README.md).

### Estado de verificación

Fase 1 verificada localmente en Windows y Docker. La [Fase 2](plan/cierre-fase-02.md) está integrada en main con CI verde. El propietario autorizó la Fase 3 el 2026-12-22. Consultar los [resultados de Fase 3](plan/cierre-fase-03.md) y los [criterios de aceptación](plan/fases.md).

## MVP integral aprobado · P0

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
| Landing visual, variantes y componentes | [Demo Next.js](producto/landing-visual.md) |
| Tecnologías, módulos, comunicación y expansión | [Diseño técnico](arquitectura/diseno.md) |
| Organización futura, ramas y versiones | [Repositorio](arquitectura/repositorio.md) |
| Diagrama, entidades, campos e integridad | [Modelo lógico](datos/modelo.md) |
| Tenant, roles, permisos, riesgos y privacidad | [Seguridad](seguridad/aislamiento.md) |
| Priorización de historias | [Backlog](plan/backlog.md) |
| Estimaciones y criterios verificables | [Fases](plan/fases.md) |
| Evidencias, desviaciones y bloqueos | [Auditoría de cierre de Fase 1](plan/cierre-fase-01.md) |
| Contenedores, CI/CD, coste y recuperación | [Infraestructura](operacion/infraestructura.md) |
| Pruebas críticas y objetivos de rendimiento | [Calidad](operacion/calidad.md) |
| Decisiones técnicas y procedimiento | [Registro ADR](adr/README.md) |
| Cambios, riesgos y aceptación | [Matriz de impacto del ADR-015](adr/impacto-015.md) |
| Reglas y mantenimiento durante todas las fases | [AGENTS.md](../AGENTS.md) |

## Lista de aprobación del propietario

Las casillas marcadas indican aprobación de alcance, sin implicar implementación. Las demás requieren validación independiente.

- [x] Monolito modular multi-tenant.
- [x] PostgreSQL compartido con RLS.
- [x] Aislamiento por negocio.
- [x] Soporte técnico de suscripción por sucursal.
- [ ] Validación comercial de la unidad de cobro y tratamiento de clientes con varios locales.
- [ ] Hipótesis mensual de S/ 120 por establecimiento y S/ 80 de saldo de referencia tras comisión.
- [ ] Hipótesis de S/ 40 por cliente referido activo y pagado al mes. Confirmar unidad multisucursal y duración.
- [x] Reserva pública sin cuenta obligatoria.
- [x] Motor único de reservas y espontáneos.
- [x] Cuenta de acceso opcional para trabajadores.
- [x] Demo local con Docker Compose.
- [x] PWA instalable con operaciones críticas en línea.
- [ ] Prueba configurable de 14 días.
- [ ] Gracia configurable de 5 días.
- [x] MVP operativo antes de automatizar suscripciones.
- [x] Integración SUNAT futura e independiente.
- [x] [Gestión dinámica de funcionalidades, contratos y despliegues por ámbito](adr/ADR-015.md).
- [x] Alcance P0 y sistema de diseño 1.3.
- [ ] Validar estimaciones y calendario.
- [ ] Composición de planes, descuentos, adicionales, condiciones y retención.
- [x] Aprobación técnica de los 15 ADR, cierre de Fase 1 y autorización de Fase 2.
- [ ] Autorizar la Fase 2 tras revisar evidencias.
- [ ] Evaluar por separado publicación, proveedores, gastos y uso de datos reales antes del piloto.

## Historial

| Versión | Fase | Cambio |
|---|---|---|
| 1.0 | 0 | Propuesta inicial organizada por responsabilidad y 14 ADR propuestos |
| 1.1 | 0 | ADR-015 y planificación de funcionalidades por negocio y sucursal |
| 1.2 | 0 | 2026-12-21 · Revisión transversal de los 15 ADR y documentos relacionados. Se conservan ADR-010 y ADR-011 sin cambios |
| 1.3 | 0 | 2026-12-21 · Revisión técnica y comercial, MVP integral, diseño visual, integraciones y reestimación |
| 1.3 | 1 | 2026-12-21 · Aprobación técnica por el propietario e inicio exclusivo de infraestructura |

En cada fase revisar documentos afectados, enlaces, estado de historias, evidencias de aceptación y decisiones. Conservar la distinción entre propuesta, aprobación y resultado verificado.
