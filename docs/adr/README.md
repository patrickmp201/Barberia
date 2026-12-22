# Registro de decisiones arquitectónicas

## 2026-12-22 · Propietario · Landing visual

Autorizó Next.js para la demo visual responsive y su publicación en Vercel. El alcance y los límites de la migración se registran en [ADR-016](ADR-016.md).

## 2026-12-21 · Propietario · Segunda autorización

Cierre de Fase 1 e inicio autónomo de Fase 2, exclusivamente AUT-01 a AUT-08 y FUN-01 conforme a 1.3. Sin gastos, despliegues externos ni Fase 3.

## Aprobación técnica 1.3

**Fecha** — 2026-12-21, Lima. **Responsable** — Propietario del proyecto. **Referencia** — Instrucción expresa en esta sesión «Apruebo la arquitectura técnica propuesta en la versión 1.3, incluyendo las decisiones arquitectónicas ADR-001 al ADR-015 y el alcance funcional del MVP».

Aceptación técnica de los quince ADR y del alcance P0. La orden «Autorizo iniciar exclusivamente la Fase 1: infraestructura técnica» limita la ejecución a infraestructura local, pruebas y configuración de CI. La ampliación posterior se registra al inicio. No publicar, contratar servicios ni usar datos reales.

Las condiciones comerciales, precios, comisiones, retención y estimaciones siguen configurables y pendientes de validación comercial. En ADR-005 y ADR-013 se acepta el soporte técnico de las reglas y su trazabilidad, sin fijar la unidad comercial ni los importes.

- [ADR-001 · Monolito modular](ADR-001.md)
- [ADR-002 · React y TypeScript](ADR-002.md)
- [ADR-003 · ASP.NET Core](ADR-003.md)
- [ADR-004 · PostgreSQL compartido y RLS](ADR-004.md)
- [ADR-005 · Negocio y sucursal](ADR-005.md)
- [ADR-006 · REST y OpenAPI](ADR-006.md)
- [ADR-007 · Identity y cookies](ADR-007.md)
- [ADR-008 · Agenda centralizada](ADR-008.md)
- [ADR-009 · Movimientos financieros reversibles](ADR-009.md)
- [ADR-010 · Docker Compose](ADR-010.md)
- [ADR-011 · Monorepositorio GitHub](ADR-011.md)
- [ADR-012 · PWA con operaciones en línea](ADR-012.md)
- [ADR-013 · Comisiones de referidos](ADR-013.md)
- [ADR-014 · Dominio configurable por rubro](ADR-014.md)
- [ADR-015 · Gestión dinámica de funcionalidades por negocio y sucursal](ADR-015.md)

La [matriz de impacto del ADR-015](impacto-015.md) registra la revisión 1.3 y los criterios pendientes de comprobación.

## Migración de Fase 3

El propietario autorizó el 2026-12-22 cambiar frontend y backend a Next.js con TypeScript y PostgreSQL 18, adoptar la dirección visual de Alex y migrar Fase 3 con preservación de .NET hasta verificar el reemplazo. Sin publicación, gastos ni Fase 4. [ADR-017](ADR-017.md).

## Procedimiento

El 2026-12-22, el propietario autorizó la Fase 3 según arquitectura 1.3 y ADR-001 a ADR-015. Alcance aprobado NEG, INV-01, SAA-10, FUN-02 y FUN-07, con configuración empresarial, datos ficticios, pruebas y commits en rama feature. La Fase 4, el merge a main y los despliegues externos requieren autorización adicional.

Asignar el siguiente número libre y documentar contexto, alternativas, propuesta, consecuencias y verificación. Tras decisión expresa registrar estado (aceptado o rechazado), fecha, responsable, alcance y referencia a la aprobación. Actualizar este resumen y los documentos afectados. Si cambia una decisión aceptada, crear otro ADR y marcar el previo como sustituido con enlaces recíprocos. Conservar el historial.
