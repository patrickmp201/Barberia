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

## Objetivos iniciales sin medir

En entorno de referencia por definir, ensayar 50 usuarios virtuales, percentil 95 menor de 500 ms para consultas habituales y de 800 ms para disponibilidad. Refrescar agenda en menos de 2 segundos en condiciones normales. Validar interfaz desde 360 px y [metas de usabilidad](../producto/experiencia.md). Comprobar [recuperación](infraestructura.md) y [aceptación por fase](../plan/fases.md).
