# Agenda, cola y atenciones

## Configuración

| Servicio ilustrativo | Minutos | Precio en S/ |
|---|---:|---:|
| Corte clásico | 30 | 25 |
| Corte degradado | 45 | 35 |
| Barba | 20 | 15 |
| Corte y barba | 50 | 45 |
| Lavado | 10 | 8 |

Cada servicio define duración, precio, preparación y limpieza. Considerar habilitación y precio por sucursal, profesionales compatibles y duración específica por trabajador. Sumar los intervalos necesarios de los servicios solicitados y márgenes. Conservar duración y precio confirmados.

## Motor único

1. Recibir servicio, sucursal, preferencia de profesional o primera disponibilidad. El espontáneo puede ser anónimo.
2. Intersectar horarios de sucursal y trabajador. Excluir descansos, excepciones, ausencias, bloqueos y ocupaciones activas, incluso en otra sucursal.
3. Calcular duración por candidato. Solo ofrecer huecos completos compatibles con las citas confirmadas.
4. Priorizar disponibilidad, preferencia, orden de llegada, espera acumulada y reparto equilibrado. Permitir adelantar un servicio corto si el largo no cabe. Definir con el piloto un límite de adelantamientos para evitar espera indefinida.
5. Si existe espacio, recomendar trabajador y confirmar asignación en transacción. Si no, estimar próxima disponibilidad, comunicar espera e incorporar a cola. Recalcular al cambiar el estado.
6. Iniciar y finalizar la atención por acciones explícitas. Compartir historial, cobro y comisiones entre ambos orígenes.

A las 10:00 llega un cliente que requiere 40 minutos. Carlos tiene cita a las 10:30, Miguel a las 11:00 y Luis a las 10:15. Solo Miguel dispone del intervalo completo. Terminaría a las 10:40 sin márgenes adicionales.

## Cambios de disponibilidad funcional

Según el [ADR-008](../adr/ADR-008.md), exigir agenda activa más el canal correspondiente para nuevas reservas públicas, internas o asignaciones de cola. Comprobar al consultar y al confirmar bajo la misma política de concurrencia. Si se revoca el canal, rechazar la operación nueva sin insertar ocupaciones. Los demás canales siguen considerando todas las citas previas, incluso de otros locales.

Con agenda inactiva detener recordatorios dependientes. Conservar las citas y permitir solo consulta, atención de compromisos existentes o cancelación con autorización de continuidad. Validar el enlace y la política pública para cancelar. Una reprogramación que ocupa otro intervalo requiere capacidad vigente.

## Entrega al punto de venta en P0

Al finalizar, conservar el historial de atención y ofrecer una venta pendiente con los servicios y precios confirmados. Añadir productos desde el POS sin modificar la ocupación original. Si falla la venta por stock insuficiente, mantener la atención finalizada y la venta pendiente de corrección. La transacción de cobro no deja pagos, movimientos ni comisiones parciales. Consultar el [diseño de coordinación](../arquitectura/diseno.md).

## Integridad y concurrencia

ScheduleAllocation concentra la ocupación de reservas, bloqueos y asignaciones espontáneas. Usar intervalos [inicio, fin) con fin mayor que inicio. Dos citas 10:00–10:30 y 10:30–11:00 son válidas sin márgenes. Excluir solapamientos activos por tenant, trabajador y rango temporal en PostgreSQL. Revalidar al confirmar, manejar conflicto mostrando alternativas y mantener idempotencia. Cancelar libera el intervalo. Reprogramar sustituye atómicamente la ocupación. SignalR refresca las vistas.

Registrar tiempo real separado del planificado. Ante sobretiempo alertar, recalcular espera, recomendar trabajador alterno y registrar intervenciones. Reprogramar citas confirmadas solo con autorización. Definir tolerancia de llegada tardía, caducidad de pendientes y política de inasistencias antes del piloto.

| Flujo | Estados previstos |
|---|---|
| Reserva | Pendiente, confirmada, cliente presente, cancelada, no asistió, completada |
| Cola | En espera, asignada, atendida, abandonada, cancelada |
| Atención | Preparada, en curso, finalizada, cancelada |

Referencia técnica sobre [rangos y exclusión en PostgreSQL](https://www.postgresql.org/docs/current/rangetypes.html).
