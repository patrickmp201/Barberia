# Estrategia de pruebas

xUnit para reglas, cálculos y arquitectura. Testcontainers con PostgreSQL real para persistencia, transacciones, API, RLS y concurrencia. Vitest para frontend. Playwright para recorridos completos. Incorporar pruebas de seguridad, rendimiento bajo carga y recuperación. Registrar entorno, datos ficticios, resultados y desviaciones en cada fase.

## Escenarios obligatorios

| Estímulo | Resultado esperado |
|---|---|
| Dos reservas simultáneas para mismo trabajador y horario | Una confirmación |
| Servicio de 45 minutos con reserva en 30 | Descartar trabajador |
| Consultar venta de otra empresa | Denegación |
| Reutilizar conexión entre empresas | Sin contexto residual |
| Doble pulsación de cobro | Un único cobro |
| Cambiar porcentaje tras venta | Importe histórico intacto |
| Anular venta | Ajustar caja, comisión e inventario |
| Dos compradores de la última unidad | Una venta autorizada |
| Repetir cálculo de referidos | Sin duplicación |
| Trabajador consulta ingresos ajenos sin permiso | Denegación |
| Pérdida de conexión al cobrar | Recuperar resultado sin duplicar |

### Matriz propuesta para el [ADR-015](../adr/ADR-015.md)

| Escenario | Resultado esperado |
|---|---|
| Negocio A con locales A1 y A2, negocio B con otros derechos | En PostgreSQL real negar referencias cruzadas y lecturas ajenas con RLS incluso al reutilizar conexión |
| Plan y adicional conceden la misma función | Al expirar uno sigue el otro. Una exclusión en A2 solo bloquea A2 |
| Permiso sin contrato, contrato sin permiso o flag activo sin derecho | La API deniega la acción incluso con URL directa y la PWA la retira |
| Retirar agenda con recordatorios en cola | Detener envíos y conservar reservas. Rechazar dependencias cíclicas |
| Suspensión o apagado con sesión abierta | Bloquear reservas públicas nuevas, trabajos y emisiones afectadas aun con vista antigua |
| Baja de inventario y anulación repetida | Compensar una sola vez y conservar el historial al reactivar |
| Dos administradores editan la misma revisión | Confirmar un cambio con auditoría y rechazar el obsoleto. Fallo de auditoría revierte el cambio |

## Objetivos iniciales sin medir

En entorno de referencia por definir, ensayar 50 usuarios virtuales, percentil 95 menor de 500 ms para consultas habituales y de 800 ms para disponibilidad. Refrescar agenda en menos de 2 segundos en condiciones normales. Validar interfaz desde 360 px y [metas de usabilidad](../producto/experiencia.md). Comprobar [recuperación](infraestructura.md) y [aceptación por fase](../plan/fases.md).
