# Organización prevista del repositorio

Nombre técnico provisional service-business-saas. Monorepositorio privado en GitHub. La Fase 2 incorpora Accounts, Authentication, Access y Features en SaaS.Api, Security en React y pruebas de aislamiento en tests/Integration y src/frontend/security.mjs. Desde Fase 1 existen src/backend/SaaS.slnx, SaaS.Api, src/frontend, tests/Integration, infrastructure/database, scripts, compose.yaml y el flujo ci.yml. Se usa el formato de solución XML de .NET 10. El árbol siguiente describe la estructura objetivo. Crear módulos cuando tengan casos de uso.

~~~text
service-business-saas/
├── AGENTS.md
├── README.md
├── .github/
│   ├── workflows/{ci.yml,security.yml,deploy.yml}
│   └── pull_request_template.md
├── src/
│   ├── backend/
│   │   ├── SaaS.slnx
│   │   ├── SaaS.Api/{Configuration,Middleware,Program.cs}
│   │   ├── BuildingBlocks/{Domain,Application,Persistence,MultiTenancy,Security}
│   │   └── Modules/
│   │       ├── Identity, Tenancy, Features, PlatformAdmin, Workforce, Catalog
│   │       ├── Scheduling, Customers, Sales, Inventory
│   │       ├── Cash, Reporting, Billing, Partners
│   │       └── Loyalty, Notifications, Audit
│   └── frontend/
│       ├── public/
│       ├── src/
│       │   ├── app, routes, layouts, components
│       │   ├── features/
│       │   │   ├── auth, dashboard, scheduling, queue
│       │   │   ├── customers, workers, catalog, sales
│       │   │   └── inventory, cash, billing, capabilities, platform-admin, public-portal
│       │   └── shared, hooks, api, styles, types
│       └── package.json
├── tests/{Unit,Integration,Architecture,Security,E2E}
├── infrastructure/{docker,caddy,database,scripts}
├── docs/{arquitectura,adr,datos,producto,plan,seguridad,operacion}
├── compose.yaml
├── compose.override.yaml
├── compose.production.yaml
├── .env.example
├── .editorconfig
└── .gitignore
~~~

Las listas separadas por comas representan elementos hermanos. Queue pertenece al dominio Scheduling. El portal público consume contratos de negocio. Documentar el contrato de API en docs/api al introducir los endpoints. Separar las capas internas según [diseño](diseno.md).

Features pertenece al backend. En frontend, capabilities consume las acciones permitidas y platform-admin administra configuración mediante contratos autorizados. Compartir artefactos entre clientes y reservar las diferencias comerciales para los datos del [ADR-015](../adr/ADR-015.md).

## Control de versiones

Proteger main si lo permite el plan. Ramas cortas como feature/authentication, feature/multi-tenancy, feature/scheduling, feature/point-of-sale, fix/booking-overlap y hotfix/payment-validation. Usar Conventional Commits, pull requests, pruebas previas, ADR y versiones semánticas.

| Versión tentativa | Entregable |
|---|---|
| v0.1.0 | Infraestructura y seguridad base |
| v0.2.0 | Negocios, oferta, trabajadores y panel básico |
| v0.3.0 | Agenda y portal público |
| v0.4.0 | Cola y atenciones |
| v0.5.0 | Ventas, inventario básico y caja |
| v0.6.0 | MVP integral con dashboard y PWA |
| v0.9.0 | Piloto comercial |
| v1.0.0 | Primera versión comercial |
