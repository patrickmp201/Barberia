# Backlog priorizado

Autorizados TEC, AUT y FUN-01. Ver [cierre de seguridad](cierre-fase-02.md). Las marcas reflejan trabajo local verificado según las [evidencias de fase](fases.md). P0 cubre el MVP, P1 el piloto y comercialización, P2 el crecimiento y P3 la expansión tributaria. Marcar completados con referencia a evidencia en [fases](fases.md). Los prefijos conservan la numeración original. CRM y POS corresponden a la épica 6, CAJ y REP a la 7.

| Prioridad | Historias | Entrega propuesta |
|---|---:|---|
| P0 | 70 | MVP integral y demo con datos ficticios |
| P1 | 19 | Piloto, gestión comercial y conciliación |
| P2 | 9 | Crecimiento, despliegues progresivos e integraciones |
| P3 | 1 | Facturación electrónica SUNAT |

INV-01 pertenece al catálogo de productos de la fase 3 y precede a la publicación de NEG-09. INV-02 a INV-05 cubren movimientos y alertas en la fase 6.

Consultar [Fase 3](cierre-fase-03.md) para el alcance implementado de NEG, INV-01, SAA-10, FUN-02 y FUN-07 y para las comprobaciones pendientes de CI.

- [ ] FID-01 · Propuesta pendiente de autorización · Registrar puntos y canjes reversibles tras ventas confirmadas, con membresía opcional y reglas versionadas. Depende de ventas y reversiones de Fase 6, consentimiento, aislamiento por negocio y ADR-015. Aceptación prevista: venta duplicada no duplica puntos, anulación compensa el movimiento, canje concurrente no deja saldo negativo y ningún negocio lee ni canjea puntos de otro.

Catálogo previsto sin activación hasta su fase autorizada: `sales`, `stock`, `loyalty`, `reports`, `digital-payments` y `sunat`. Las claves de ejecución actuales se conservan; el portal publica productos existentes bajo la cobertura del directorio y la configuración explícita del local.

## Fundamentos

- [x] TEC-01 · P0 · Preparar repositorio y herramientas
- [x] TEC-02 · P0 · Configurar solución ASP.NET Core
- [x] TEC-03 · P0 · Configurar React y TypeScript
- [x] TEC-04 · P0 · Configurar PostgreSQL
- [x] TEC-05 · P0 · Configurar Docker Compose · Arranque y persistencia tras recreación verificados
- [x] TEC-06 · P0 · Configurar GitHub Actions · Flujo local, sin ejecución remota
- [x] TEC-07 · P0 · Manejo global de errores
- [x] TEC-08 · P0 · Logging y auditoría base · Trazas HTTP con identificador, ruta y estado. Auditoría de negocio diferida
- [x] TEC-09 · P0 · Pruebas automatizadas

## Identidad y aislamiento

- [x] AUT-01 · P0 · Iniciar y cerrar sesión
- [x] AUT-02 · P0 · Recuperar contraseña
- [x] AUT-03 · P0 · Gestionar membresías
- [x] AUT-04 · P0 · Roles y permisos
- [x] AUT-05 · P0 · Resolver tenant activo
- [x] AUT-06 · P0 · Implementar RLS
- [x] AUT-07 · P0 · Validar acceso a sucursales
- [x] AUT-08 · P0 · Probar aislamiento entre negocios

## Configuración empresarial

- [x] NEG-01 · P0 · Registrar negocio con autorización de alta de una sola vez
- [x] NEG-02 · P0 · Registrar sucursales
- [x] NEG-03 · P0 · Configurar horarios
- [x] NEG-04 · P0 · Gestionar trabajadores
- [x] NEG-05 · P0 · Gestionar servicios
- [x] NEG-06 · P0 · Configurar precios y duraciones
- [x] NEG-07 · P0 · Configurar comisiones
- [x] NEG-08 · P0 · Personalizar página pública

- [x] NEG-09 · P0 · Publicar catálogo local de productos y servicios con precios, fotos y visibilidad
- [ ] NEG-10 · P0 · Aplicar marca, tema y componentes accesibles del [sistema de diseño](../producto/design-system.md)

## Agenda y reservas

- [ ] AGE-01 · P0 · Agenda diaria
- [ ] AGE-02 · P0 · Calcular disponibilidad
- [ ] AGE-03 · P0 · Crear reserva manual
- [ ] AGE-04 · P0 · Crear reserva pública
- [ ] AGE-05 · P0 · Cancelar reserva
- [ ] AGE-06 · P0 · Reprogramar reserva
- [ ] AGE-07 · P0 · Bloquear horarios
- [ ] AGE-08 · P0 · Impedir superposiciones
- [ ] AGE-09 · P0 · Actualizar agenda en tiempo real
- [ ] AGE-10 · P1 · Registrar inasistencias

## Cola y atenciones

- [ ] COL-01 · P0 · Registrar espontáneo
- [ ] COL-02 · P0 · Estimar espera
- [ ] COL-03 · P0 · Recomendar trabajador compatible
- [ ] COL-04 · P0 · Proteger reservas confirmadas
- [ ] COL-05 · P0 · Iniciar atención
- [ ] COL-06 · P0 · Finalizar atención
- [ ] COL-07 · P0 · Detectar retrasos
- [ ] COL-08 · P0 · Gestionar abandono de cola

## Clientes

- [ ] CRM-01 · P0 · Registrar y buscar clientes
- [ ] CRM-02 · P0 · Consultar historial
- [ ] CRM-03 · P1 · Registrar preferencias

## Ventas

- [ ] POS-01 · P0 · Generar venta desde atención
- [ ] POS-02 · P0 · Registrar métodos de pago
- [ ] POS-03 · P0 · Pagos mixtos
- [ ] POS-04 · P0 · Calcular comisiones
- [ ] POS-05 · P0 · Anular con autorización
- [ ] POS-06 · P0 · Vender productos solos o junto con servicios
- [ ] POS-07 · P1 · Descuentos avanzados

## Caja

- [ ] CAJ-01 · P0 · Abrir caja
- [ ] CAJ-02 · P0 · Registrar ingresos
- [ ] CAJ-03 · P0 · Registrar egresos
- [ ] CAJ-04 · P0 · Cerrar caja
- [ ] CAJ-05 · P0 · Calcular diferencias de efectivo

## Reportes

- [ ] REP-01 · P0 · Dashboard diario
- [ ] REP-02 · P0 · Reporte por trabajador
- [ ] REP-03 · P0 · Reporte de comisiones
- [ ] REP-04 · P1 · Reportes por periodo
- [ ] REP-05 · P1 · Exportación de reportes

## Inventario

- [x] INV-01 · P0 · Registrar productos
- [ ] INV-02 · P0 · Registrar entradas y salidas
- [ ] INV-03 · P0 · Descontar existencias por venta
- [ ] INV-04 · P0 · Alertar sobre stock mínimo
- [ ] INV-05 · P0 · Ajustes auditados
- [ ] INV-06 · P2 · Transferencias entre sucursales

## Funcionalidades por ámbito · [ADR-015](../adr/ADR-015.md)

- [x] FUN-01 · P0 · Resolver catálogo, dependencias y derechos por negocio y local con aislamiento y auditoría
- [x] FUN-02 · P0 · Validar configuración independiente y aplicar capacidades y permisos en servidor y frontend
- [ ] FUN-03 · P0 · Probar baja, conservación, reversión y reactivación
- [ ] FUN-04 · P1 · Aislar, rotar y revocar secretos antes de conectar proveedores
- [ ] FUN-05 · P1 · Administrar planes versionados, adicionales, acuerdos y derechos desde el panel SaaS
- [ ] FUN-06 · P1 · Gestionar revisiones comerciales y previsualizar cambios masivos desde el panel
- [x] FUN-07 · P0 · Gestionar catálogo, derechos manuales, ajustes y apagado técnico binario con historial y reversión
- [ ] FUN-08 · P2 · Desplegar por porcentaje, cohorte y variante con reversión controlada

FUN-01 acompaña AUT-05 a AUT-08 y cubre orígenes provisionales. FUN-02 aplica a cada flujo desde NEG y AGE. FUN-03 verifica POS-05 y se amplía con INV-03. FUN-04 precede a EXT-01 y a cualquier integración real. FUN-05 aporta a SAA-01 a SAA-04 la migración desde el piloto, las versiones y los cargos separados. SAA-07 solo considera cuotas base elegibles. FUN-07 usa SAA-10. FUN-06 amplía ese panel con SAA-09. FUN-08 extiende el control binario. Ver [aceptación por fase](fases.md).

## Administración SaaS

- [ ] SAA-01 · P1 · Gestionar planes
- [ ] SAA-02 · P1 · Gestionar suscripciones
- [ ] SAA-03 · P1 · Registrar pagos mensuales
- [ ] SAA-04 · P1 · Gestionar vencimientos
- [ ] SAA-05 · P1 · Gestionar socios
- [ ] SAA-06 · P1 · Registrar referidos
- [ ] SAA-07 · P1 · Generar comisiones mensuales
- [ ] SAA-08 · P1 · Registrar liquidaciones
- [ ] SAA-09 · P1 · Dashboard de plataforma

- [x] SAA-10 · P0 · Superadministrar negocios y locales con MFA, alcance explícito y bitácora
- [ ] SAA-11 · P1 · Versionar precios, descuentos, prueba, gracia, condiciones y comisiones comerciales

## Crecimiento

- [ ] EXT-01 · P1 · Recordatorios de reservas por correo con proveedor simulado
- [ ] EXT-02 · P2 · Programa de puntos
- [ ] EXT-03 · P2 · Campañas de fidelización
- [ ] EXT-04 · P2 · Dominios personalizados
- [ ] EXT-05 · P2 · Recursos físicos reservables
- [ ] EXT-06 · P2 · Nuevos rubros
- [ ] EXT-07 · P2 · Integrar pasarelas separadas para cuotas SaaS y ventas del local
- [ ] EXT-08 · P3 · Facturación electrónica SUNAT
- [ ] EXT-09 · P2 · Integrar WhatsApp y correo real con consentimiento y aislamiento
