# Alcance, validación y modelo comercial

## Objetivo y áreas

Validar con una primera barbería un SaaS mensual que pueda extenderse a peluquerías, spas y centros estéticos. El administrador SaaS controla negocios, suscripciones y socios. Propietarios, administradores y trabajadores operan el negocio. Los clientes consultan la oferta y reservan por web.

## Demostración de extremo a extremo

Primera demostración comercial al cerrar P0, con datos ficticios y una única versión del producto.

1. Desde superadministración mostrar dos locales, cambiar un derecho en uno y comprobar la auditoría. Entrar como propietario y revisar trabajadores, horarios y comisiones.
2. Publicar identidad, fotos, precios y catálogo de servicios y productos. Desde un móvil reservar un corte y registrar en recepción a un cliente espontáneo sin desplazar la cita.
3. Registrar tres unidades de producto con mínimo dos. Finalizar el corte, consultar historial y cobrar servicio más una unidad. Verificar saldo dos, alerta de mínimo, comisión y caja.
4. Registrar ingreso y egreso, revisar ventas, espera y atenciones en el dashboard y conciliar el cierre. Mostrar que el segundo local conserva configuración y stock propios.

Medir tiempo de registro, reservas autónomas, espera promedio, diferencias de caja, tiempo de cálculo de comisiones, uso por trabajador y disposición a pagar S/ 120 mensuales. El principal indicador será que la barbería quiera seguir después de la prueba.

## Tensiones y supuestos pendientes

- El conjunto de módulos excede una primera demo. Incluir inventario básico y panel SaaS en el flujo diario, luego comercialización, finalmente expansión y SUNAT.
- Negocio como límite de datos y sucursal como unidad de cobro. Clientes y catálogo compartidos entre sucursales, precios y operación locales. Confirmar tratamiento de nuevas sucursales referidas.
- Acceso público sin contraseña con verificación configurable. Duraciones ajustables por profesional. Reservas y espontáneos comparten motor. Comisiones laborales variables con vigencia histórica.
- La demo gratuita usa datos ficticios. Producción requiere continuidad y recuperación verificadas. La instalación PWA no incluye operaciones críticas desconectadas.
- Confirmar duración del derecho a comisión, impagos, ajustes, impuestos incluidos en tarifa, retención de datos, tolerancias de agenda y políticas de suspensión. Nombre comercial, identidad visual y contratos quedan pendientes.

## Suscripción y referidos

Hipótesis por validar para un negocio con un establecimiento referido y pagado. Tarifa mensual configurable por sucursal activa de S/ 120. Socio comercial S/ 40 (33,33 %). Plataforma S/ 80 (66,67 %) antes de gastos e impuestos. Sin socio quedan S/ 120 antes de costes. Los importes no representan utilidad neta.

| Sucursales | Facturación mensual S/ | Socios S/ | Saldo mensual S/ | Saldo anual S/ |
|---:|---:|---:|---:|---:|
| 1 | 120 | 40 | 80 | 960 |
| 5 | 600 | 200 | 400 | 4800 |
| 10 | 1200 | 400 | 800 | 9600 |
| 25 | 3000 | 1000 | 2000 | 24000 |
| 50 | 6000 | 2000 | 4000 | 48000 |
| 100 | 12000 | 4000 | 8000 | 96000 |
| 250 | 30000 | 10000 | 20000 | 240000 |
| 500 | 60000 | 20000 | 40000 | 480000 |
| 1000 | 120000 | 40000 | 80000 | 960000 |

Escenario constante con una sucursal por cliente referido y todas las sucursales, activas y al día durante doce meses. Excluye infraestructura, soporte, impuestos, pasarelas y devoluciones.

Prueba configurable de 14 días. Primer pago activa la suscripción. Prueba vencida sin pago pasa a suspensión. Una cuota pendiente pasa de activa a vencida, con avisos y 5 días configurables de gracia antes de suspensión. La regularización reactiva. Permitir cancelación desde activa o suspendida. Durante suspensión, restringir nuevas reservas públicas y permitir consulta y recuperación limitada según política de conservación.

Proponer una comisión mensual por negocio referido activo y pagado, asociada a la cuota base íntegra conciliada de su local de referencia. Confirmar cómo elegir ese local en clientes multisucursal. Evitar duplicados al abrir locales. Estados generada, aprobada, pagada y revertida. Ajustar devoluciones con trazabilidad.

Los importes y plazos son hipótesis editables, nunca constantes de código. En P1 versionar tarifas, comisiones, prueba, gracia, descuentos y condiciones comerciales por vigencia. Aplicar el descuento pactado a la cuota o al adicional antes de conciliar. Una cuota gratuita no devenga comisión. Validar márgenes antes de combinar descuentos y comisiones. El saldo de S/ 80 se deriva del ejemplo sin descuento.

## Planes y adicionales propuestos

Mantener el ejemplo de S/ 120 y S/ 40 para la cuota base. Publicar versiones de planes con funcionalidades incluidas y precios por moneda. Cada sucursal conserva su versión hasta el cambio pactado. Ofrecer adicionales individuales con precio, periodicidad, ámbito y vigencia propios. Documentar excepciones comerciales con referencia y fecha de fin. Separar cargos adicionales de la cuota elegible para referidos hasta acordar comisiones, prorrateo y devoluciones.

Por ejemplo, un negocio contrata recordatorios para dos locales con agenda. Puede apagarlos en uno sin cancelar el contrato. Si termina el adicional, ambos pierden los envíos salvo que otra concesión vigente los cubra. Los turnos se conservan. Una activación gradual tampoco modifica la factura. Mostrar requisitos y disponibilidad antes de contratar. Aplicar las reglas de [cobertura y suspensión](../adr/ADR-015.md) por ámbito.

Durante la suspensión detener nuevas operaciones ordinarias del local, incluidas reservas públicas. Mantener regularización, recuperación y continuidad autorizada para compromisos previos. Al pagar, recalcular derechos con las vigencias actuales. La suspensión de un local no cancela el acuerdo empresarial ni altera otros locales. Una función empresarial requiere acuerdo propio y los informes consolidados solo incluirán locales autorizados y cubiertos.

Distinguir cuota base y cargos por acuerdo al conciliar pagos. Contar una sola vez en MRR cada cargo recurrente normalizado al mes, incluso si cubre varios locales. Excluir pagos únicos. Un cambio de flag no crea ingresos ni modifica comisiones. Quedan por acordar las condiciones de cobro durante la suspensión.

## Operación y reportes

Efectivo, Yape, Plin, tarjeta, transferencia y pago mixto. Registrar Yape y Plin manualmente sin atribuir confirmación automática. Separar ingresos digitales del efectivo físico en cierre y distinguir pagos operativos de cuotas SaaS.

**Negocio.** Ventas diarias, semanales y mensuales, atenciones, ticket promedio, clientes nuevos y recurrentes, servicios y productos más vendidos, ingresos por trabajador, comisiones, gastos y métodos de pago. Medir cancelaciones, inasistencias, espera, ocupación y resultado operativo estimado. Filtrar por sucursal o consolidar según permisos.

**Plataforma.** MRR contratado, ARR anualizado, negocios y sucursales activos, conversión de pruebas, cancelaciones (churn), morosidad, comisiones pendientes, cobros efectivos y saldo tras comisiones devengadas. Mantener separado el dinero de los negocios.
