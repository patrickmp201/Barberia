# Fases y aceptación

## Fase 0 · Arquitectura y aprobación

Única fase actual. Documentación previa a implementación. Falta autorización expresa del propietario. Al cerrar cada fase registrar fecha, versión, historias, pruebas, evidencia, incidencias y decisión de avance en este archivo. Ninguna prueba está ejecutada.

Estimaciones preliminares en semanas para un desarrollador full stack dedicado, ajustables tras observar la velocidad real. Demo parcial al terminar fase 4. MVP al terminar fase 7 en 9–12 semanas estimadas. Piloto y comercialización en fases 8 y 9.

Secuencia de historias en [backlog](backlog.md) por prefijo. TEC → AUT → NEG → AGE → COL → CRM/POS/CAJ → REP y validación transversal → INV y pendientes operativos P1 → SAA → EXT. Reservar EXT-01 para P1. Las pruebas y la seguridad acompañan cada fase.

## Fase 1 · Infraestructura técnica

Estimación en semanas — 1

- [ ] Levantar el entorno completo con Docker Compose
- [ ] Comunicar React con API
- [ ] Conservar datos al reiniciar contenedores
- [ ] Comprobar salud de la API
- [ ] Ejecutar pruebas automáticamente
- [ ] Reproducir entorno desde la documentación

## Fase 2 · Seguridad y multi-tenant

Estimación en semanas — 1–2

- [ ] Crear dos negocios independientes
- [ ] Iniciar y cerrar sesión
- [ ] Limitar acceso a negocios y sucursales autorizados
- [ ] Denegar recursos ajenos aunque cambie el identificador
- [ ] Restringir filas mediante PostgreSQL
- [ ] Automatizar pruebas de lectura y escritura cruzadas
- [ ] Restringir acciones sensibles por permisos

## Fase 3 · Configuración empresarial

Estimación en semanas — 1

- [ ] Configurar negocio como propietario
- [ ] Registrar varias sucursales
- [ ] Agregar trabajadores
- [ ] Definir servicios, precios y duraciones
- [ ] Definir horarios y descansos
- [ ] Asignar comisiones distintas

## Fase 4 · Agenda y reservas públicas

Estimación en semanas — 2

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

## Fase 6 · Ventas, comisiones, CRM y caja

Estimación en semanas — 2

- [ ] Cobrar directamente una atención finalizada
- [ ] Evitar duplicados al repetir cobro
- [ ] Registrar los distintos métodos de pago
- [ ] Aplicar reglas de comisión vigentes
- [ ] Separar pagos digitales y efectivo
- [ ] Revertir movimientos al anular
- [ ] Mostrar diferencias al cerrar caja
- [ ] Consultar historial del cliente

## Fase 7 · Dashboard, PWA y validación

Estimación en semanas — 1–2

- [ ] Mostrar resultados diarios al propietario
- [ ] Validar uso móvil
- [ ] Instalar PWA en dispositivos compatibles
- [ ] Preparar barbería con datos ficticios
- [ ] Probar flujo completo de extremo a extremo
- [ ] Restaurar una copia de seguridad
- [ ] Resolver errores críticos

## Fase 8 · Inventario y piloto

Estimación en semanas — 1–2

- [ ] Descontar existencias al vender
- [ ] Evitar stock inválido bajo concurrencia
- [ ] Auditar ajustes
- [ ] Revertir stock al anular
- [ ] Ejecutar jornada piloto completa tras validar privacidad e infraestructura

## Fase 9 · Suscripciones y socios

Estimación en semanas — 1–2

- [ ] Asignar suscripción por sucursal
- [ ] Detectar vencimientos
- [ ] Registrar socios y referidos
- [ ] Generar como máximo una comisión por cuota válida
- [ ] Excluir cuotas impagadas
- [ ] Ajustar devoluciones
- [ ] Limitar al socio a sus referidos

## Fase 10 · Expansión

Estimación en semanas — Continua

- [ ] Definir antes de cada entrega sus criterios específicos y dependencias
- [ ] Verificar compatibilidad con los flujos existentes al incorporar nuevos rubros
