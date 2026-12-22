# Impacto transversal del ADR-015

**21 de diciembre de 2026 · Propuesta 1.2 · Fase 0 · Pendiente de aprobación**

La revisión parte del borrador 1.1. Se conservan las decisiones originales y se precisan doce ADR. ADR-010 y ADR-011 mantienen su texto porque el cambio afecta a la configuración y a la organización interna, sin alterar la topología ni el modelo de repositorio. Los números de dependencia remiten a ADR relacionados, sin imponer dependencias de código.

## Decisiones

| Documento | Cambio requerido | Justificación técnica | Dependencias | Riesgo | Criterio de aceptación |
|---|---|---|---|---|---|
| [ADR-001 · Módulos](ADR-001.md) | Separar Features, Billing e Identity | Cada regla necesita un único responsable | 003, 005 | Dependencia circular | Evaluar un derecho sin consultar Billing |
| [ADR-002 · React](ADR-002.md) | Consumir acciones por contexto | Un usuario puede operar varios locales | 006, 012 | Vista residual | Cambiar a A2 y descartar respuesta tardía de A1 |
| [ADR-003 · API](ADR-003.md) | Aplicar política en cada entrada | HTTP y trabajos comparten casos de uso | 001, 007 | Omitir controles en colas | Revocar antes del reintento e impedir el efecto |
| [ADR-004 · RLS](ADR-004.md) | Separar catálogo global y filas empresariales | Las claves globales se comparten | 005 | Lectura cruzada | Sin contexto no se leen ni escriben derechos |
| [ADR-005 · Ámbito](ADR-005.md) | Diferenciar alcance de contratación y ejecución | Un adicional empresarial puede cubrir locales | 004 | Elevar derechos desde una sucursal | Suspender A1 sin afectar A2 |
| [ADR-006 · REST](ADR-006.md) | Describir capacidades y conflictos | El cliente necesita una vista vigente | 002, 003 | Sobrescritura concurrente | Una edición obsoleta devuelve 409 sin cambios |
| [ADR-007 · Identity](ADR-007.md) | Separar sesión, permiso y contrato | Las vigencias cambian durante la sesión | 003, 005 | Permiso residual | Una cookie válida no basta tras la baja |
| [ADR-008 · Agenda](ADR-008.md) | Controlar canales antes de reservar | Todos comparten ocupaciones | 003, 005 | Liberar citas por error | Apagar portal y conservar bloqueos en cola |
| [ADR-009 · Finanzas](ADR-009.md) | Compensar efectos originales | Los módulos activos pueden variar | 001, 004 | Duplicar stock o caja | Repetir anulación tras baja y compensar una vez |
| [ADR-010 · Compose](ADR-010.md) | Conservar topología | Las reglas se resuelven en la aplicación | Infraestructura | Entornos mezclados | Misma imagen admite A1 y A2 sin secretos reales |
| [ADR-011 · Monorepositorio](ADR-011.md) | Conservar repositorio único | Los planes son datos versionados | 001, 010 | Ramas permanentes por cliente | Dos planes operan con el mismo artefacto |
| [ADR-012 · PWA](ADR-012.md) | Renovar capacidades al reconectar | La política puede caducar sin conexión | 002, 006 | Repetir un cobro | Consultar resultado previo antes de cualquier reintento |
| [ADR-013 · Referidos](ADR-013.md) | Delimitar cuota elegible | Los adicionales tienen ciclos propios | 005, 009 | Comisiones indebidas | Pagar solo adicional genera cero comisiones |
| [ADR-014 · Rubros](ADR-014.md) | Limitar plantillas a preferencias | Un rubro no determina el contrato | 001, 005 | Alta implícita | Cambiar plantilla conserva derechos y permisos |
| [ADR-015 · Funcionalidades](ADR-015.md) | Definir precedencia y transición del MVP | La cobertura precede a la facturación automática | 001–014 | Concesión por defecto | Sin cobertura denegar incluso con flag activo |

## Documentos de apoyo

| Documento | Cambio requerido | Justificación técnica | Dependencias | Riesgo | Criterio de aceptación |
|---|---|---|---|---|---|
| [Diseño](../arquitectura/diseno.md) | Definir proyección comercial y revisiones | Evitar llamadas circulares | 001, 003, 006 | Política obsoleta | Cambio confirmado impide la siguiente escritura |
| [Repositorio](../arquitectura/repositorio.md) | Ubicar Features y panel | Separar dominio de vistas | 001, 011 | Duplicar reglas | Una política compartida para todos los clientes |
| [Datos](../datos/modelo.md) | Vincular origen, cobertura, cargos y compensaciones | Reconstruir vigencias y saldos | 004, 009, 013 | Derechos huérfanos | Rechazar origen ajeno y conservar versión facturada |
| [Seguridad](../seguridad/aislamiento.md) | Delimitar administración y secretos | El contrato no identifica al actor | 004, 007 | Filtrar credenciales | Denegar referencia ajena y auditar rotación sin valor |
| [Agenda](../producto/agenda.md) | Validar canal al confirmar | Puede cambiar durante la selección | 008 | Reserva tras baja | Denegar confirmación tardía sin ocupar hueco |
| [Experiencia](../producto/experiencia.md) | Renovar contexto y resolver conflictos | La vista puede quedar atrasada | 002, 006, 012 | Cambios perdidos | Mostrar conflicto y recuperar revisión vigente |
| [Comercial](../producto/negocio.md) | Separar suspensión, cargos y referidos | La disponibilidad técnica varía | 005, 013 | Cobro o comisión duplicados | Apagado conserva factura y cuota elegible |
| [Backlog](../plan/backlog.md) | Vincular FUN con historias existentes | Evitar duplicar alcance | SAA, INV, EXT | Trabajo sin responsable funcional | Cada FUN tiene fase y criterio |
| [Fases](../plan/fases.md) | Escalonar cobertura, piloto y conciliación | Billing llega después del MVP | FUN-01 a FUN-06 | Bloquear demo o habilitar por defecto | Ensayar transición sin ampliar acceso |
| [Infraestructura](../operacion/infraestructura.md) | Aislar entornos y reconciliar restauraciones | Una copia puede preceder a una baja | 010, 012 | Reactivar conexiones revocadas | Mantener trabajos detenidos ante discrepancia |
| [Pruebas](../operacion/calidad.md) | Ampliar pruebas negativas y de transición | Existen múltiples rutas de acceso | 003, 004, 015 | Falso positivo en interfaz | Contrastar API, trabajos, portal y PWA |
| [Índice general](../README.md) | Registrar versión y revisión | Distinguir cambios de aprobaciones | Fase 0 | Asumir autorización | Casillas pendientes y matriz accesible |
| [Registro ADR](../adr/README.md) | Enlazar impacto y conservar numeración | Mantener trazabilidad | 001–015 | Estado contradictorio | Quince encabezados propuestos y enlazados |

## Registro de revisión

- 1.1 — Borrador inicial de capacidades y seis historias FUN.
- 1.2 — Revisión transversal previa a aprobación. Se precisan el origen provisional de los derechos, la conciliación con Billing, el alcance de las excepciones y la conservación de efectos históricos. Se mantienen los límites de negocio, el motor único, el cobro por sucursal y la entrega común.
- La revisión documental comprueba correspondencia entre reglas, contratos, datos y planificación. Los criterios de comportamiento son pruebas futuras. Registrar evidencias en [fases](../plan/fases.md). Quedan abiertos precios, comisiones sobre adicionales, retención y estimaciones. No hay aprobación registrada.
