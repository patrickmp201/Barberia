# Fases y aceptación

## Fase 0 · Arquitectura y aprobación

Cerrada el 2026-12-21 por [aprobación técnica del propietario](../adr/README.md) sobre la versión 1.3 y el alcance P0. La autorización de ejecución se limita a la Fase 1. Condiciones comerciales, precios, comisiones, retención y estimaciones pendientes de validación. Registrar al cierre de cada fase versión, historias, evidencias, riesgos y decisión de avance.

Propuesta 1.3 para un desarrollador full stack dedicado, fases consecutivas con pruebas y documentación incluidas. Contar desde la autorización. Las semanas son rangos de planificación sin velocidad medida. Excluyen esperas de aprobación, certificaciones e integraciones reales.

| Entrega | Fases | Semanas acumuladas |
|---|---|---|
| Revisión interna de agenda y portal | 1–4 | 7–11 |
| MVP y primera demostración comercial completa | 1–7 | 13–20 |
| Piloto | 1–8 | 15–23 |
| Comercialización | 1–9 | 18–28 |

Secuencia del [backlog](backlog.md) por fase. 1 TEC, 2 AUT y FUN-01, 3 NEG, INV-01, SAA-10, FUN-02 y FUN-07, 4 AGE y publicación del portal, 5 COL, 6 CRM, POS, INV-02 a INV-05 y CAJ, 7 REP y FUN-03. Completar solo P0 hasta aquí. En 8 abordar pendientes operativos P1, FUN-04 y EXT-01. En 9 abordar SAA y FUN comerciales P1. Reservar P2 y P3 para 10.

- [x] Aprobación técnica de los 15 ADR y del MVP registrada. No se aprueban gastos ni calendario.

## Fase 1 · Infraestructura técnica · Actual

Estimación en semanas — 1–2

- [ ] Levantar el entorno completo con Docker Compose
- [x] Comunicar React con API
- [ ] Conservar datos al reiniciar contenedores
- [x] Comprobar salud de la API
- [x] Ejecutar pruebas automatizadas localmente. El flujo remoto está configurado sin ejecución en GitHub
- [ ] Reproducir entorno desde la documentación

### Evidencias del 2026-12-21 · Arquitectura 1.3

La [auditoría de cierre](cierre-fase-01.md) confirmó tres criterios, dos bloqueados y uno parcial. Quedan pendientes la reproducción desde un checkout limpio y las pruebas con Docker Engine.

Implementación local de TEC-01 a TEC-09 en feature/phase-1-infrastructure. [Instrucciones y contrato HTTP](../../README.md) y [pruebas](../operacion/calidad.md). Compilación Release, 2 pruebas xUnit, 4 Vitest, ESLint, TypeScript, Vite y recorrido Edge correctos. El reinicio de PostgreSQL nativo conservó el dato ficticio. La configuración de Compose pasó la validación estática. Caddy y Vite superaron el recorrido nativo por separado. actionlint validó el flujo de CI.

Aceptación parcial. Windows requiere reinicio tras habilitar WSL y Virtual Machine Platform (DISM 3010). Con autorización del propietario se instaló el paquete oficial WSL 3.0.5.0 y se configuró WSL 2 como predeterminado, ambos comandos con salida 0. Sin reinicio automático ni instalación de una distribución Linux. Falta el motor Docker Linux. Pendientes el arranque de las imágenes, la persistencia en volumen Docker y la reproducción integral de Compose mediante scripts/Test-Compose.ps1. No se ejecutó GitHub Actions ni se publicó el repositorio. Mantener esta fase abierta y detenerse antes de Fase 2 hasta aprobación expresa.

## Fase 2 · Seguridad y multi-tenant

Estimación en semanas — 2–3

- [ ] FUN-01 · Probar dos tenants, herencia, exclusiones, ciclos y auditoría con coberturas ficticias de prueba y caducidad explícita sin depender de Billing
- [ ] Crear dos negocios independientes
- [ ] Iniciar y cerrar sesión
- [ ] Limitar acceso a negocios y sucursales autorizados
- [ ] Denegar recursos ajenos aunque cambie el identificador
- [ ] Restringir filas mediante PostgreSQL
- [ ] Automatizar pruebas de lectura y escritura cruzadas
- [ ] Restringir acciones sensibles por permisos

## Fase 3 · Configuración empresarial

Estimación en semanas — 2–3

- [ ] FUN-02 · Validar ajustes por módulo y denegar una acción sin permiso o cobertura en ruta directa y API. Repetir al incorporar cada módulo
- [ ] SAA-10 y FUN-07 · Cambiar derechos manuales y flag binario en un local, verificar exclusiones y revertir con auditoría sin acceder a ventas
- [ ] INV-01, NEG-09 y NEG-10 · Registrar productos, servicios, imágenes y temas con configuración por local
- [ ] Configurar negocio como propietario
- [ ] Registrar varias sucursales
- [ ] Agregar trabajadores
- [ ] Definir servicios, precios y duraciones
- [ ] Definir horarios y descansos
- [ ] Asignar comisiones distintas

## Fase 4 · Agenda y reservas públicas

Estimación en semanas — 2–3

- [ ] FUN-02 · Revocar el canal público durante la selección y conservar las citas existentes
- [ ] Publicar solo oferta habilitada, comparar dos marcas y temas desde 360 px y comprobar teclado y contraste
- [ ] Reservar desde navegador móvil sin cuenta
- [ ] Mostrar solo horarios válidos
- [ ] Respetar horarios, descansos y ausencias
- [ ] Impedir dos confirmaciones incompatibles simultáneas
- [ ] Liberar el horario al cancelar

## Fase 5 · Cola inteligente y atenciones

Estimación en semanas — 1–2

- [ ] Registrar cliente sin reserva
- [ ] Estimar espera
- [ ] Asignar trabajador compatible
- [ ] Respetar citas confirmadas
- [ ] Recalcular ante cambios
- [ ] Alertar sobre incidencias y retrasos

## Fase 6 · Ventas, inventario, comisiones, CRM y caja

Estimación en semanas — 3–4

- [ ] INV-02 a INV-05 y POS-06 · Registrar entradas, salidas y ajustes auditados. Cobrar producto y servicio juntos, alertar al alcanzar el mínimo, impedir sobreventa concurrente y revertir stock al anular
- [ ] Registrar ingresos y egresos y conciliar el cierre
- [ ] Cobrar directamente una atención finalizada
- [ ] Evitar duplicados al repetir cobro
- [ ] Registrar los distintos métodos de pago
- [ ] Aplicar reglas de comisión vigentes
- [ ] Separar pagos digitales y efectivo
- [ ] Revertir movimientos al anular
- [ ] Mostrar diferencias al cerrar caja
- [ ] Consultar historial del cliente

## Fase 7 · Dashboard, PWA y validación

Estimación en semanas — 2–3

- [ ] FUN-03 · Desactivar y reactivar sin perder historial ni duplicar efectos. Verificar revocación con sesión abierta
- [ ] FUN-03 · Repetir anulación con inventario deshabilitado y verificar una compensación por movimiento
- [ ] Ejecutar el [guion comercial](../producto/negocio.md) con dos locales ficticios y comprobar indicadores, historial y aislamiento
- [ ] Mostrar resultados diarios al propietario
- [ ] Validar uso móvil
- [ ] Instalar PWA en dispositivos compatibles
- [ ] Preparar barbería con datos ficticios
- [ ] Probar flujo completo de extremo a extremo
- [ ] Restaurar una copia de seguridad
- [ ] Resolver errores críticos

## Fase 8 · Piloto y preparación de integraciones

Estimación en semanas — 2–3

- [ ] FUN-04 y EXT-01 · Verificar revocación, restauración y rotación aislada con correo simulado antes del piloto
- [ ] FUN-01 · Registrar y caducar acuerdos manuales de piloto con auditoría y verificar denegación al vencer
- [ ] Probar inasistencias, preferencias, descuentos de venta, reportes por periodo y exportaciones aisladas
- [ ] Ejecutar jornada piloto completa tras validar privacidad e infraestructura

## Fase 9 · Suscripciones y socios

Estimación en semanas — 3–5

- [ ] FUN-05 y FUN-06 · Desde superadministración publicar otra versión, asignar un adicional, previsualizar dependencias y revertir un cambio auditado sin alterar cuotas anteriores
- [ ] FUN-05 · Comparar derechos del piloto con Billing, bloquear discrepancias y probar reversión transaccional sin doble concesión
- [ ] Asignar suscripción por sucursal y separar cargos adicionales sin comisión de referido
- [ ] SAA-11 · Cambiar condiciones, descuentos y comisiones sin alterar periodos facturados. Verificar dashboard SaaS y liquidaciones
- [ ] Detectar vencimientos
- [ ] Registrar socios y referidos
- [ ] Generar como máximo una comisión por cliente referido activo y pagado al mes aunque tenga dos sucursales
- [ ] Excluir cuotas impagadas
- [ ] Ajustar devoluciones
- [ ] Limitar al socio a sus referidos

## Fase 10 · Expansión

Estimación en semanas — Continua

- [ ] FUN-08 · Probar porcentaje estable, cohortes, variantes y apagado de emergencia
- [ ] EXT-07 a EXT-09 · Validar pasarelas independientes, mensajería y SUNAT por entrega, con proveedores y costes previamente autorizados
- [ ] Definir antes de cada entrega sus criterios específicos y dependencias
- [ ] Verificar compatibilidad con los flujos existentes al incorporar nuevos rubros
