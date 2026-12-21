# Diseño técnico propuesto

Un monolito modular reduce costes de despliegue y coordinación. Un frontend, una API y PostgreSQL compartido. Propietarios, trabajadores, clientes y administración SaaS acceden a áreas distintas.

~~~mermaid
flowchart LR
  U[Usuarios] --> W[React PWA]
  W -->|HTTPS REST| A[ASP.NET Core]
  W <-->|SignalR| A
  A --> I[Identidad y contexto]
  I --> M[Módulos empresariales]
  I --> P[Administración SaaS]
  M --> D[(PostgreSQL)]
  P --> D
~~~

## Tecnologías candidatas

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

Fijar versiones concretas tras aprobar y comprobar compatibilidad.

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
| P1 | Inventory | Existencias y movimientos |
| P1 | Billing, Partners | Cuotas SaaS, cobros, referidos y liquidaciones |
| P1 | Notifications | Comunicaciones y recordatorios |
| P2 | Loyalty | Fidelización |
| P3 | ElectronicInvoicing | Integración tributaria futura |

Agrupar por casos de uso, por ejemplo crear reserva, consultar disponibilidad, registrar espontáneo, iniciar, finalizar, cancelar y reprogramar. Domain contiene entidades, objetos de valor e invariantes. Application coordina validación y casos de uso. Infrastructure implementa persistencia e integraciones. Endpoints adapta HTTP. Dependencias hacia el dominio, sin ciclos ni acceso directo a escrituras ajenas.

## Coordinación

Consultas por contratos internos. Una operación financiera puede coordinar varios módulos en una única transacción PostgreSQL. Finalizar una atención permite crear una venta pendiente. Al cobrar, validar importes, registrar venta y pagos, aplicar movimientos de caja, comisiones e inventario cuando proceda. Ante error revertir el conjunto. Publicar actualizaciones de dashboard y avisos después de confirmar. Usar eventos de dominio para tareas secundarias. Preservar la operación al reintentar tras una respuesta perdida.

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
