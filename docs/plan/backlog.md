# Backlog priorizado

Todos los elementos están pendientes. P0 cubre el MVP, P1 el piloto y comercialización, P2 el crecimiento y P3 la expansión tributaria. Marcar completados con referencia a evidencia en [fases](fases.md). Los prefijos conservan la numeración original. CRM y POS corresponden a la épica 6, CAJ y REP a la 7.

## Fundamentos

- [ ] TEC-01 · P0 · Preparar repositorio y herramientas
- [ ] TEC-02 · P0 · Configurar solución ASP.NET Core
- [ ] TEC-03 · P0 · Configurar React y TypeScript
- [ ] TEC-04 · P0 · Configurar PostgreSQL
- [ ] TEC-05 · P0 · Configurar Docker Compose
- [ ] TEC-06 · P0 · Configurar GitHub Actions
- [ ] TEC-07 · P0 · Manejo global de errores
- [ ] TEC-08 · P0 · Logging y auditoría base
- [ ] TEC-09 · P0 · Pruebas automatizadas

## Identidad y aislamiento

- [ ] AUT-01 · P0 · Iniciar y cerrar sesión
- [ ] AUT-02 · P0 · Recuperar contraseña
- [ ] AUT-03 · P0 · Gestionar membresías
- [ ] AUT-04 · P0 · Roles y permisos
- [ ] AUT-05 · P0 · Resolver tenant activo
- [ ] AUT-06 · P0 · Implementar RLS
- [ ] AUT-07 · P0 · Validar acceso a sucursales
- [ ] AUT-08 · P0 · Probar aislamiento entre negocios

## Configuración empresarial

- [ ] NEG-01 · P0 · Registrar negocio
- [ ] NEG-02 · P0 · Registrar sucursales
- [ ] NEG-03 · P0 · Configurar horarios
- [ ] NEG-04 · P0 · Gestionar trabajadores
- [ ] NEG-05 · P0 · Gestionar servicios
- [ ] NEG-06 · P0 · Configurar precios y duraciones
- [ ] NEG-07 · P0 · Configurar comisiones
- [ ] NEG-08 · P0 · Personalizar página pública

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
- [ ] POS-06 · P1 · Vender productos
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

- [ ] INV-01 · P1 · Registrar productos
- [ ] INV-02 · P1 · Registrar entradas y salidas
- [ ] INV-03 · P1 · Descontar existencias por venta
- [ ] INV-04 · P1 · Alertar sobre stock mínimo
- [ ] INV-05 · P1 · Ajustes auditados
- [ ] INV-06 · P2 · Transferencias entre sucursales

## Funcionalidades por ámbito · [ADR-015](../adr/ADR-015.md)

- [ ] FUN-01 · P0 · Resolver catálogo, dependencias y derechos por negocio y local con aislamiento y auditoría
- [ ] FUN-02 · P0 · Validar configuración independiente y aplicar capacidades y permisos en servidor y frontend
- [ ] FUN-03 · P0 · Probar baja, conservación, reversión y reactivación
- [ ] FUN-04 · P1 · Controlar despliegues progresivos y aislar secretos antes de integrar proveedores
- [ ] FUN-05 · P1 · Administrar planes versionados, adicionales, acuerdos y derechos desde el panel SaaS
- [ ] FUN-06 · P1 · Previsualizar, auditar y revertir ajustes y flags por ámbito desde el panel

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

## Crecimiento

- [ ] EXT-01 · P1 · Recordatorios de reservas
- [ ] EXT-02 · P2 · Programa de puntos
- [ ] EXT-03 · P2 · Campañas de fidelización
- [ ] EXT-04 · P2 · Dominios personalizados
- [ ] EXT-05 · P2 · Recursos físicos reservables
- [ ] EXT-06 · P2 · Nuevos rubros
- [ ] EXT-07 · P2 · Pagos automáticos
- [ ] EXT-08 · P3 · Facturación electrónica SUNAT
