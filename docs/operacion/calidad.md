# Estrategia de pruebas

xUnit para reglas, cálculos y arquitectura. Testcontainers con PostgreSQL real para persistencia, transacciones, API, RLS y concurrencia. Vitest para frontend. Playwright para recorridos completos. Incorporar pruebas de seguridad, rendimiento bajo carga y recuperación. Registrar entorno, datos ficticios, resultados y desviaciones en cada fase.

## Seguridad de Fase 2

[Suite reproducible](../plan/cierre-fase-02.md) con xUnit para el grafo de funciones y Playwright para la API y el navegador. El script Test-Compose usa PostgreSQL 18 real, dos negocios y tres asignaciones de local, además de Mailpit. Las comprobaciones de fase 1 siguientes son históricas.

## Evidencias locales de Fase 1 · 2026-12-21

Windows 10 x64, compilación 19045. Git 2.56.1 y WinGet 1.30.320 disponibles. Sin dotnet, Node, npm, Docker ni psql en PATH inicialmente. Herramientas en .tools fuera de Git. SDK .NET 10.0.405, Node 24.24.0, npm 11.21.3, PostgreSQL 18.7 y Compose independiente 5.8.1. Ejecutar desde la raíz según el [README](../../README.md).

| Verificación | Evidencia |
|---|---|
| Restauración | NuGet en modo bloqueado y npm ci correctos. Auditorías NuGet con transitivas y npm sin vulnerabilidades reportadas en la consulta |
| API | Compilación Release sin advertencias ni errores. xUnit 2/2 verificó disponibilidad del proceso, OpenAPI, error de conexión 503, cabecera de correlación y ausencia de caché |
| Frontend | ESLint, TypeScript estricto, Vite y 4/4 pruebas Vitest correctas |
| PostgreSQL | Clúster efímero local con autenticación SCRAM. Rol sin superusuario, BYPASSRLS ni creación de bases o roles. Dato 42 conservado tras reinicio. Servidor detenido al terminar |
| Navegador | Edge sin interfaz a 360 px, Vite y compilación estática con Caddy 2.11.9 hacia API real, estado disponible, fallo 503 simulado y recuperación tras reintento |
| Compose | Perfil mail validado estáticamente. Pila principal y Edge correctos. PostgreSQL conservó 42 al cambiar de contenedor sobre pgdata |
| CI | actionlint correcto. Restauración con auditoría NuGet directa y transitiva, advertencias como errores. Ejecución remota pendiente |

El entorno aislado impidió la conexión del ejecutor inicial de xUnit. La repetición fuera de ese aislamiento pasó. La comprobación de rol técnico no cubre RLS ni autenticación empresarial. Los siguientes escenarios se reservan para sus fases autorizadas.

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
| Dos administradores editan la misma revisión | Confirmar un cambio con auditoría y rechazar el obsoleto con 409. Fallo de auditoría revierte el cambio |
| Cambio A1 a A2 con respuesta tardía y reconexión | Descartar A1 y renovar capacidades sin usar caché privada |
| Fin exacto de gracia con adicional empresarial | Denegar en A1 desde el límite UTC y conservar A2 |
| Revocar portal entre consulta y confirmación | Ninguna ocupación nueva y las citas previas siguen bloqueando la cola |
| P2 · Misma cohorte en dos instancias y flag de variante | Resultado estable con la misma semilla. Fuera de cohorte usar versión estable o denegar si falta |
| Evaluador inaccesible o sin sesión en ruta privada | 503 o 401 respectivamente sin efectos. Probar también 403 en ámbito propio y 404 en ajeno |
| Rotar secreto de A y solicitarlo desde B | Denegar a B, usar versión vigente en A y verificar ausencia de valores en logs, colas y auditoría |
| Restaurar copia anterior a una baja | Bloquear trabajos hasta conciliar con fuentes vigentes |
| Migrar piloto con discrepancia o fallo parcial | Conservar estado previo sin ampliación. Reintentar con equivalencia y un solo origen activo |
| P1 · Conciliar adicional, cuota gratuita y cuotas pagadas de dos locales de un referido | Cero comisiones por adicional o cuota gratuita y una sola por cliente elegible en el mes |
| Cambiar plantilla de rubro y publicar otro plan | Mantener permisos, derechos y precios históricos hasta cambio contractual expreso |

## Aceptación por entrega propuesta

| Prioridad | Prueba | Resultado exigido |
|---|---|---|
| P0 | Playwright con dos perfiles de marca, teclado, zoom y móvil de 360 px | Contraste válido en ambos temas, catálogo correcto y ausencia de borradores o costes privados |
| P0 | Repetir venta mixta con saldo tres y mínimo dos | Un cobro, saldo dos, alerta, caja y comisión conciliadas |
| P0 | Fallar después de descontar stock y competir por la última unidad en PostgreSQL | Fallo sin efectos parciales, atención finalizada intacta y máximo una venta confirmada de la última unidad |
| P0 | Ajustar stock ajeno y publicar un medio de otro tenant | Denegación en API y base de datos, sin exposición en portal |
| P0 | Cambiar flag binario, ajuste y permiso por separado con sesión abierta | Cada restricción se aplica al ejecutar y la auditoría identifica al responsable sin secretos |
| P0 | Repetir el guion comercial con datos ficticios y sin proveedores externos | Completar jornada, consultar historial y reconciliar cierre e indicadores |
| P1 | Cambiar prueba, descuento y tarifa tras emitir cuota | Mantener importes originales y aplicar vigencia solo a periodos correspondientes |
| P2 | Repetir evento de pago y cruzar cuentas de plataforma y negocio | Un efecto en el registro correcto. Rechazar evento ajeno sin activar suscripción ni modificar caja |
| P2–P3 | Retirar consentimiento y simular fallo del proveedor fiscal | Detener mensajes pendientes y conservar la venta sin duplicar la emisión al reintentar |

Automatizar reglas, integración y recorridos críticos. Complementar con revisión manual de foco, lector de pantalla y tiempos de interacción. Registrar evidencias por fase. Los escenarios de proveedores reales se ejecutarán solo tras autorización.

## Objetivos iniciales sin medir

En entorno de referencia por definir, ensayar 50 usuarios virtuales, percentil 95 menor de 500 ms para consultas habituales y de 800 ms para disponibilidad. Refrescar agenda en menos de 2 segundos en condiciones normales. Validar interfaz desde 360 px y [metas de usabilidad](../producto/experiencia.md). Comprobar [recuperación](infraestructura.md) y [aceptación por fase](../plan/fases.md).
