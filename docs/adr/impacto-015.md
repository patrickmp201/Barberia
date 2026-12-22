# Impacto transversal del ADR-015 y revisión técnica y comercial

**21 de diciembre de 2026 · Arquitectura 1.3 · Aprobación técnica · Fase 1**

Sobre la revisión 1.2 se precisan doce ADR. Se conservan ADR-006, ADR-008 y ADR-011 porque los contratos REST, la exclusión de reservas y el repositorio común continúan cubriendo el alcance. A1 y A2 representan locales del mismo negocio. Los números de dependencia remiten a ADR relacionados, sin imponer dependencias de código.

## Decisiones

| Documento | Cambio requerido | Justificación técnica | Dependencias | Riesgo | Criterio de aceptación |
|---|---|---|---|---|---|
| [ADR-001 · Módulos](ADR-001.md) | Separar Features, Billing e Identity e incluir Inventory y PlatformAdmin en P0 | Cada regla necesita un único responsable | 003, 005 | Dependencia circular | Evaluar un derecho sin consultar Billing |
| [ADR-002 · React](ADR-002.md) | Compartir componentes y marca por contexto | Un usuario puede operar varios locales | 006, 012 | Vista residual | Cambiar tema y local sin datos residuales ni pérdida de contraste |
| [ADR-003 · API](ADR-003.md) | Verificar propósito y origen de eventos externos | HTTP y trabajos comparten casos de uso | 001, 007 | Omitir controles en colas | Rechazar cuenta ajena y deduplicar evento válido |
| [ADR-004 · RLS](ADR-004.md) | Separar catálogo global y filas empresariales | Los medios y saldos son locales | 005 | Lectura cruzada | Denegar acceso cruzado a imágenes, saldos y derechos |
| [ADR-005 · Ámbito](ADR-005.md) | Separar cliente referido de sucursal facturada | Un cliente puede pagar varias cuotas | 004 | Comisión duplicada | Alta de A2 conserva un solo referido |
| [ADR-006 · REST](ADR-006.md) | Conservar capacidades y conflictos REST | El cliente necesita una vista vigente | 002, 003 | Sobrescritura concurrente | Una edición obsoleta devuelve 409 sin cambios |
| [ADR-007 · Identity](ADR-007.md) | Exigir MFA en superadministración P0 | Las vigencias cambian durante la sesión | 003, 005 | Permiso residual | Denegar acceso de plataforma sin MFA |
| [ADR-008 · Agenda](ADR-008.md) | Conservar motor y validación de canales | Todos comparten ocupaciones | 003, 005 | Liberar citas por error | Apagar portal y conservar bloqueos en cola |
| [ADR-009 · Finanzas](ADR-009.md) | Incluir stock en venta mixta P0 | Los módulos activos pueden variar | 001, 004 | Duplicar stock o caja | Repetir anulación tras baja y compensar una vez |
| [ADR-010 · Compose](ADR-010.md) | Separar ambientes con objetivo S/ 0 | Evitar dependencias de pago en demo | Infraestructura | Entornos mezclados | Misma imagen admite A1 y A2 sin secretos reales |
| [ADR-011 · Monorepositorio](ADR-011.md) | Conservar repositorio único | Los planes son datos versionados | 001, 010 | Ramas permanentes por cliente | Dos planes operan con el mismo artefacto |
| [ADR-012 · PWA](ADR-012.md) | Exigir conexión para stock y configuración | La política puede caducar sin conexión | 002, 006 | Repetir un cobro | Consultar resultado previo antes de cualquier reintento |
| [ADR-013 · Referidos](ADR-013.md) | Limitar devengo por negocio y periodo | Los adicionales tienen ciclos propios | 005, 009 | Comisiones indebidas | Dos locales pagados generan una comisión mensual en el supuesto propuesto |
| [ADR-014 · Rubros](ADR-014.md) | Separar rubro de marca local | Un rubro no determina el contrato | 001, 005 | Alta implícita | Cambiar plantilla conserva derechos y permisos |
| [ADR-015 · Funcionalidades](ADR-015.md) | P0 manual y binario, P1 comercial y P2 progresivo | La cobertura precede a la facturación automática | 001–014 | Concesión por defecto | Sin cobertura denegar incluso con flag activo |

## Documentos de apoyo

| Documento | Cambio requerido | Justificación técnica | Dependencias | Riesgo | Criterio de aceptación |
|---|---|---|---|---|---|
| [Diseño](../arquitectura/diseno.md) | Separar cobros SaaS y POS y aislar adaptadores | Beneficiarios y libros distintos | 001, 003, 006 | Conciliación errónea | Un pago POS no activa suscripciones |
| [Repositorio](../arquitectura/repositorio.md) | Ubicar Features y panel | Separar dominio de vistas | 001, 011 | Duplicar reglas | Una política compartida para todos los clientes |
| [Datos](../datos/modelo.md) | Versionar descuentos, marca y movimientos | Reconstruir vigencias y saldos | 004, 009, 013 | Derechos huérfanos | Rechazar origen ajeno y conservar versión facturada |
| [Seguridad](../seguridad/aislamiento.md) | Delimitar administración y secretos | El contrato no identifica al actor | 004, 007 | Filtrar credenciales | Denegar referencia ajena y auditar rotación sin valor |
| [Agenda](../producto/agenda.md) | Separar atención finalizada y venta pendiente | El POS puede rechazar una línea | 008, 009 | Pérdida de historial | Fallo de stock conserva atención y permite corregir venta |
| [Experiencia](../producto/experiencia.md) | Incorporar venta mixta y marca local | Uso móvil frecuente | 002, 006, 012 | Cobro parcial | Agotamiento conserva borrador sin cobrar |
| [Comercial](../producto/negocio.md) | Validar 120, 40 y 80 como hipótesis en soles | La disponibilidad técnica varía | 005, 013 | Cobro o comisión duplicados | Apagado conserva factura y cuota elegible |
| [Backlog](../plan/backlog.md) | Priorizar POS-06, INV-01 a INV-05 y SAA-10 en P0 | Evitar duplicar alcance | SAA, INV, EXT | Trabajo sin responsable funcional | Registrar producto antes de publicar oferta y venderlo en fase 6 |
| [Fases](../plan/fases.md) | Reestimar MVP integral en 13–20 semanas | Billing llega después del MVP | FUN-01 a FUN-08 | Bloquear demo o habilitar por defecto | Ensayar transición sin ampliar acceso |
| [Infraestructura](../operacion/infraestructura.md) | Aislar entornos y reconciliar restauraciones | Una copia puede preceder a una baja | 010, 012 | Reactivar conexiones revocadas | Mantener trabajos detenidos ante discrepancia |
| [Pruebas](../operacion/calidad.md) | Probar venta mixta, temas y pagos aislados | Existen múltiples rutas de acceso | 003, 004, 015 | Falso positivo en interfaz | Contrastar API, trabajos, portal y PWA |
| [Índice general](../README.md) | Registrar versión y revisión | Distinguir cambios de aprobaciones | Fase 1 | Asumir autorización | Aprobación técnica y pendientes comerciales separados |
| [Registro ADR](../adr/README.md) | Enlazar impacto y conservar numeración | Mantener trazabilidad | 001–015 | Estado contradictorio | Quince encabezados aceptados técnicamente y enlazados |
| [Sistema de diseño](../producto/design-system.md) | Definir componentes y temas | Un portal por establecimiento | 002, 014 | Inaccesibilidad | Validar ambos temas a 360 px con teclado |
| [AGENTS](../../AGENTS.md) | Exigir reglas de ADR-015 | Mantener controles en cambios futuros | 015 | Omisión en procesos | Revisar aislamiento, auditoría y pruebas en cada entrega |
| [README raíz](../../README.md) | Publicar guía local de lectura | Fijar alcance de infraestructura | Fase 1 | Confundir propuesta con entrega | Enlazar versión y pendientes |

## Registro de revisión

- 1.1 — Borrador inicial de capacidades y seis historias FUN.
- 1.2 — Revisión transversal previa a aprobación. Se precisan el origen provisional de los derechos, la conciliación con Billing, el alcance de las excepciones y la conservación de efectos históricos. Se mantienen los límites de negocio, el motor único, el cobro por sucursal y la entrega común.
- 1.3 — MVP integral, diseño visual, separación de proveedores y nueva estimación. Se mantienen las tecnologías propuestas. Los criterios corresponden a la fase de cada funcionalidad.
- La revisión documental comprueba correspondencia entre reglas, contratos, datos y planificación. Los criterios de comportamiento son pruebas futuras. Registrar evidencias en [fases](../plan/fases.md). Quedan abiertos precios, comisiones sobre adicionales, retención y estimaciones. [Aprobación técnica registrada](README.md) por el propietario el 2026-12-21. Solo Fase 1 autorizada.
