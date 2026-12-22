# Diseño técnico aprobado · 1.3

Un monolito modular reduce costes de despliegue y coordinación. Un frontend, una API y PostgreSQL compartido. Propietarios, trabajadores, clientes y administración SaaS acceden a áreas distintas.

~~~mermaid
flowchart LR
  U[Usuarios] --> W[React PWA]
  W -->|HTTPS REST| A[ASP.NET Core]
  W <-->|SignalR| A
  A --> I[Identidad y contexto]
  I --> M[Módulos empresariales]
  I --> P[Administración SaaS]
  P --> F[Features]
  M --> F
  F --> D
  M --> D[(PostgreSQL)]
  P --> D
~~~

## Tecnologías por fase

| Área | Selección |
|---|---|
| Web | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router |
| Datos y formularios | TanStack Query, Zustand solo si hace falta estado local compartido, React Hook Form, Zod |
| Gráficos y sincronización | Recharts y SignalR |
| API | ASP.NET Core sobre .NET 10 LTS, REST, OpenAPI, Identity, autorización por políticas |
| Persistencia | PostgreSQL 18, Entity Framework Core y Npgsql |
| Observabilidad | Serilog, auditoría y comprobación de salud |
| Calidad | xUnit, Testcontainers, Vitest, Playwright |
| Entrega | GitHub, Actions, Docker Compose, Caddy |

Fase 1 utiliza React, TypeScript, Vite, ASP.NET Core 10, EF Core, Npgsql y PostgreSQL 18. Las versiones de paquetes están en los archivos de bloqueo. La página de estado consume las [rutas de salud y OpenAPI](../../README.md). Se utilizan logs JSON integrados para trazabilidad técnica. Los módulos de negocio y controles de Fase 2 en adelante siguen planificados.

## Límites funcionales

| Prioridad | Módulo | Propiedad |
|---|---|---|
| P0 | Identity, Tenancy | Identidades, permisos, negocios, sucursales y membresías |
| P0 | Workforce, Catalog | Trabajadores, horarios, comisiones, productos, servicios y precios |
| P0 | Scheduling con Queue | Disponibilidad, reservas, espera, asignaciones y atenciones |
| P0 | Customers | CRM, preferencias e historial |
| P0 | Sales, Cash | Ventas, pagos, sesiones, egresos y reversiones |
| P0 | Reporting, Audit | Indicadores, consultas y trazabilidad |
| P0 | PublicPortal | Perfil público, catálogo y reservas mediante contratos de módulos |
| P0 | Features | Catálogo, derechos, configuración, dependencias y evaluación de despliegues |
| P0 | Inventory | Entradas, salidas, ajustes, mínimos y compensaciones por local |
| P0 | PlatformAdmin | Panel básico que coordina Tenancy, Features y Audit por contrato |
| P1 | Billing, Partners | Cuotas SaaS, cobros, referidos y liquidaciones |
| P1 | Notifications | Comunicaciones y recordatorios |
| P2 | Loyalty | Fidelización |
| P3 | ElectronicInvoicing | Integración tributaria futura |

Agrupar por casos de uso, por ejemplo crear reserva, consultar disponibilidad, registrar espontáneo, iniciar, finalizar, cancelar y reprogramar. Domain contiene entidades, objetos de valor e invariantes. Application coordina validación y casos de uso. Infrastructure implementa persistencia e integraciones. Endpoints adapta HTTP. Dependencias hacia el dominio, sin ciclos ni acceso directo a escrituras ajenas.

## Coordinación

Consultas por contratos internos. Una operación financiera puede coordinar varios módulos en una única transacción PostgreSQL. Finalizar una atención permite crear una venta pendiente. Al cobrar, validar importes, registrar venta y pagos, aplicar movimientos de caja, comisiones e inventario cuando proceda. Ante error revertir el conjunto. Publicar actualizaciones de dashboard y avisos después de confirmar. Usar eventos de dominio para tareas secundarias. Preservar la operación al reintentar tras una respuesta perdida.

En P0 registrar productos antes de publicar la oferta. Al vender un producto controlado exigir inventario habilitado y saldo disponible. Bloquear esa línea si se desactiva el módulo. Las ventas independientes de servicios siguen disponibles con sus propios permisos. Emitir alertas internas de mínimo después de confirmar el movimiento.

## Límites de integración propuestos

| Propósito | Responsable | Registro y conciliación |
|---|---|---|
| Cuota SaaS o adicional | Billing | Plataforma como beneficiaria, cuenta de plataforma, contrato y ámbito facturado. No impacta la caja del local |
| Venta a cliente final | Sales y Cash | Establecimiento como beneficiario, cuenta del negocio y pagos de venta. No activa suscripciones |
| Documento electrónico | ElectronicInvoicing | Referencia a la venta del emisor y estado fiscal independiente del pago |
| WhatsApp y correo | Notifications | Plantilla, destinatario autorizado, consentimiento y resultado por canal y negocio |

Definir contratos internos de solicitud, consulta de estado y recepción de resultado por propósito. Resolver adaptador, parámetros validados y referencia de credencial por entorno, ámbito y proveedor. Separar las cuentas recaudadoras de plataforma de las configuradas por los negocios. Verificar origen y correspondencia de cuenta, operación, importe y moneda antes de conciliar pagos. Deduplicar eventos y solicitudes. Registrar pendientes en PostgreSQL y procesarlos tras confirmar sin mantener abierta una transacción durante llamadas externas.

En P0 registrar cobros de ventas manualmente y simular proveedores. En P1 registrar cuotas y probar correo local. Reservar pasarelas y mensajería real para P2 y SUNAT para P3. Mantener el monolito, Compose y la pila propuesta sin introducir colas o servicios distribuidos en el MVP.

## Funcionalidades dinámicas propuestas

Según el [ADR-015](../adr/ADR-015.md), Features es dueño de las reglas y sus revisiones. Desde P1 Billing controla precios y contratos SaaS. Catalog mantiene los precios operativos. En P0 usar el catálogo central de funcionalidades, concesiones manuales, ajustes y flags binarios. Reservar cohortes y variantes para P2. Al cambiar una contratación, coordinar en la misma transacción la actualización de derechos por contrato y revisión, idempotente ante reintentos. Identity mantiene permisos independientes. Cada módulo declara claves para sus acciones y valida su propio esquema de ajustes. Combinar valores por defecto, negocio y sucursal solo en campos delegables, sin relajar bloqueos superiores. Las plantillas de rubro aportan valores iniciales.

El contrato interno de evaluación recibe clave, contexto verificado e instante del servidor y devuelve disponibilidad, motivo interno, revisión y próxima caducidad. Application combina la decisión con autorización antes de ejecutar. En escrituras críticas serializar el control de revisión con los cambios de política. Invalidar vistas tras confirmar y reevaluar al vencer la vigencia.

Proponer en OpenAPI GET /me/capabilities para la PWA autenticada con ámbito validado, claves y acciones permitidas, revisión y vencimiento. El portal recibirá solo acciones públicas aplicables. Los endpoints protegidos devolverán 403 ante denegación en ámbito conocido y 404 para recursos ajenos sin revelar contratos. Incorporar el contrato de forma aditiva, comprobar consumidores web y móviles y asignar explícitamente cobertura inicial a cada ámbito existente antes de exigirla. Sin asignación válida, denegar.

### Contratos, concurrencia y transición

El coordinador de aplicación entrega a Features el estado comercial de cada origen, vigencia y revisión. Registrar cobertura y derechos en la transacción de Billing. Ignorar repeticiones idénticas y rechazar revisiones antiguas o contradictorias. El evaluador consulta esa proyección local. Durante el MVP y piloto usar los orígenes provisionales del [ADR-015](../adr/ADR-015.md). Al migrar, conservar el historial y revertir el cambio completo ante fallo.

GET /me/capabilities usa el contexto activo autorizado. Devolver acciones por clave, revisión efectiva, vencimiento más próximo y ámbito validado, sin información de proveedores ni condiciones comerciales. Recalcular al cambiar de sesión o sucursal. Usar 401 ante sesión ausente, 403 y 404 según el alcance anterior y 409 ante conflicto de revisión en ediciones administrativas. Las mutaciones requieren motivo y revisión esperada. Tras un conflicto recargar y volver a confirmar. Ante indisponibilidad del evaluador responder 503 sin ejecutar la operación.

La revisión efectiva incluye catálogo, dependencias, cobertura, derechos, ajustes, reglas y autorización del actor. Revalidar también el reloj en el punto de escritura. Los avisos posteriores a la confirmación aceleran el refresco. La denegación en servidor sigue vigente aunque se pierda el aviso.

## Extensión por rubro

| Concepto | Barbería | Peluquería | Spa | Centro estético |
|---|---|---|---|---|
| Worker | Barbero | Estilista | Terapeuta | Especialista |
| Service | Corte | Tinte | Masaje | Tratamiento |
| Branch | Local | Salón | Sede | Centro |
| Resource | Sillón | Estación | Cabina | Equipo |
| Attention | Atención | Sesión | Sesión | Procedimiento |
| Customer | Cliente | Cliente | Cliente | Cliente |

Plantillas por rubro para terminología, categorías, servicios, duraciones, agenda, colores y funciones. En P2 extender disponibilidad con recursos físicos y compatibilidad de profesionales. Mantener el núcleo independiente del sector.
