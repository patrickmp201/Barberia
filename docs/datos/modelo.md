# Modelo lógico de datos

[031](../../infrastructure/database/031-next-portal.sql) agrega publicaciones explícitas con slugs únicos por negocio y por local dentro de su negocio. Usa claves foráneas compuestas para el local principal, las publicaciones y la selección de trabajadores. La aplicación Next.js consulta una proyección pública con un rol sin acceso a las tablas privadas.

En Fase 3, [030](../../infrastructure/database/030-business.sql) incorpora `business_configuration`. Identifica el registro por negocio, ámbito, tipo e ID y exige una sucursal del mismo negocio para los tipos locales. Horarios y comisiones referencian un trabajador del mismo ámbito mediante una clave compuesta. La aplicación valida el esquema de cada tipo y persiste precios y porcentajes decimales. Los cambios conservan valores anteriores, alcance, actor, motivo y revisión en `security_event`. `platform_assignment` separa el permiso de plataforma de la membresía operativa. `feature_flag` conserva el control técnico separado de `entitlement`.

La [migración 020](../../infrastructure/database/020-security.sql) materializa Identity global y las tablas tenant, branch, membership, entitlement y security_event. La [migración 021](../../infrastructure/database/021-security-integrity.sql) exige un tenant existente y obligatorio para derechos y eventos. Ambos admiten branch_id nulo en el ámbito empresarial y usan la clave foránea compuesta cuando existe una sucursal. La clave de membresía combina negocio, local y cuenta. En esta fase se asigna un rol por local y usuario. Las vigencias se evalúan en UTC. Las revisiones y los cambios se registran en la misma transacción. El resto describe el modelo previsto. Cada esquema agrupa responsabilidades. Los datos empresariales incluyen TenantId aunque se omita en la tabla. Las entidades con identidad propia llevan Id UUID. Incluir BranchId cuando corresponda y claves compuestas con TenantId para impedir referencias cruzadas. Separar identidades globales y datos de administración SaaS de los registros operativos.

Aplicar CreatedAt, CreatedBy, UpdatedAt, UpdatedBy, Version de concurrencia e IsActive según corresponda. Importes numeric(18,2), cantidades decimales, instantes UTC en timestamptz y horarios locales con zona explícita. Valores iniciales America/Lima, PEN y español. Conservar precios, costes y reglas históricas. Anular o revertir movimientos financieros sin borrado físico.

~~~mermaid
erDiagram
  Tenant ||--o{ Branch : administra
  Tenant ||--o{ Membership : admite
  User ||--o{ Membership : participa
  Membership ||--o{ MembershipRole : recibe
  Role ||--o{ MembershipRole : asigna
  Tenant ||--o{ Worker : emplea
  Branch ||--o{ WorkerBranch : asigna
  Worker ||--o{ WorkerBranch : trabaja
  Tenant ||--o{ Service : ofrece
  Worker ||--o{ WorkerService : realiza
  Service ||--o{ WorkerService : habilita
  Tenant ||--o{ Customer : registra
  Customer ||--o{ Appointment : reserva
  Branch ||--o{ Appointment : recibe
  Worker ||--o{ Appointment : atiende
  Worker ||--o{ ScheduleAllocation : ocupa
  Branch ||--o{ QueueEntry : organiza
  Customer o|--o{ QueueEntry : espera
  Appointment o|--o| Attention : origina
  QueueEntry o|--o| Attention : origina
  Worker ||--o{ Attention : realiza
  Attention o|--o| Sale : genera
  Sale ||--|{ SaleItem : contiene
  Sale ||--o{ Payment : recibe
  SaleItem ||--o{ WorkerCommission : genera
  Tenant ||--o{ Product : comercializa
  Product ||--o{ StockMovement : registra
  Branch ||--o{ StockMovement : controla
  Branch ||--o{ CashSession : abre
  CashSession ||--o{ CashMovement : registra
  Branch ||--o{ Subscription : contrata
  Plan ||--o{ PlanVersion : publica
  PlanVersion ||--o{ Subscription : define
  PlanVersion ||--o{ PlanFeature : incluye
  Feature ||--o{ PlanFeature : integra
  Tenant ||--o{ Entitlement : recibe
  Branch o|--o{ Entitlement : delimita
  Feature ||--o{ Entitlement : habilita
  CommercialAgreement ||--o{ AgreementCharge : genera
  Coverage ||--o{ Entitlement : origina
  SubscriptionTerm ||--o{ SubscriptionInvoice : determina

  Subscription ||--o{ SubscriptionInvoice : genera
  Partner ||--o{ Referral : consigue
  Tenant ||--o{ Referral : registra
  Branch ||--o{ Referral : referencia
  Referral ||--o{ PartnerCommission : produce
~~~

## Diccionario por esquema

El signo ? indica un vínculo o dato opcional. El catálogo recoge campos principales, sujeto a revisión antes de crear migraciones.

### tenancy — Negocios

| Entidad | Campos principales |
|---|---|
| BusinessType | Name, Code |
| Tenant | BusinessTypeId, Name, LegalName, TaxId, Status |
| Branch | Name, Address, Phone, TimeZone, Status |
| BranchSchedule | BranchId, DayOfWeek, StartTime, EndTime |
| BranchException | BranchId, Date, Reason, IsClosed |
| BusinessSettings | Currency, Locale, Configuration |
| PublicProfile | BranchId?, Slug, LogoAssetId?, CoverAssetId?, Colors, Theme, Description, Contact, Status, Revision |
| PublicAsset | BranchId?, StorageKey, MediaType, AltText, SortOrder, PublicationStatus |

Mantener un perfil base por empresa y una sustitución opcional por local. Vincular cada medio al ámbito autorizado. Exponer solo recursos publicados y permitir galería por perfil.

### identity — Acceso

| Entidad | Campos principales |
|---|---|
| User | Email, Phone, PasswordHash, Status |
| Membership | UserId, Status |
| Role | Name |
| Permission | Code, Description |
| RolePermission | RoleId, PermissionId |
| MembershipRole | MembershipId, RoleId |
| BranchAccess | MembershipId, BranchId |

### workforce — Personal

| Entidad | Campos principales |
|---|---|
| Worker | UserId?, Name, Phone, Status |
| WorkerBranch | WorkerId, BranchId |
| WorkerSchedule | WorkerId, BranchId, DayOfWeek, StartTime, EndTime |
| WorkerAbsence | WorkerId, StartAt, EndAt, Reason |
| WorkerService | WorkerId, ServiceId, DurationOverride? |
| CommissionRule | WorkerId, Type, Value, EffectiveFrom, EffectiveTo? |
| WorkerCommission | SaleItemId, WorkerId, BaseAmount, Amount, Status |

### catalog — Oferta

| Entidad | Campos principales |
|---|---|
| Category | Name, Type |
| Service | Name, DurationMinutes, BasePrice |
| BranchService | BranchId, ServiceId, Price, IsAvailable, IsPublished, ImageAssetId? |
| Product | SKU, Name, Cost, BasePrice |
| BranchProduct | BranchId, ProductId, Price, MinimumStock, IsAvailable, IsPublished, ImageAssetId? |

### scheduling — Agenda y cola

| Entidad | Campos principales |
|---|---|
| Appointment | BranchId, CustomerId, WorkerId, StartAt, EndAt, Status |
| AppointmentItem | AppointmentId, ServiceId, Duration, Price |
| ScheduleAllocation | WorkerId, BranchId, StartAt, EndAt, Source, Status |
| QueueEntry | BranchId, CustomerId?, ArrivalAt, Status |
| QueueItem | QueueEntryId, ServiceId, Duration |
| Attention | WorkerId, AppointmentId?, QueueEntryId?, StartedAt, EndedAt? |
| AttentionItem | AttentionId, ServiceId, WorkerId, Price, Duration |
| ScheduleBlock | WorkerId, BranchId, StartAt, EndAt, Reason |

### crm — Clientes

| Entidad | Campos principales |
|---|---|
| Customer | FullName, Phone, Email?, BirthDate? |
| CustomerNote | CustomerId, AuthorId, Content |
| CustomerConsent | CustomerId, Purpose, GrantedAt, RevokedAt? |
| CustomerPreference | CustomerId, PreferredWorkerId?, Preferences |

### sales — Ventas

| Entidad | Campos principales |
|---|---|
| Sale | BranchId, CustomerId?, AttentionId?, OperationKey, PolicyRevision, Subtotal, Discount, Total, Status |
| SaleItem | SaleId, ServiceId?, ProductId?, Quantity, UnitPrice, UnitCost |
| Payment | SaleId, PaymentMethodId, Amount, Reference?, Status |
| PaymentMethod | Name, Type |
| Refund | SaleId, PaymentId, Amount, Reason, AuthorizedBy |

### inventory — Existencias

| Entidad | Campos principales |
|---|---|
| StockBalance | BranchId, ProductId, Quantity |
| StockMovement | BranchId, ProductId, SaleItemId?, ReversesMovementId?, OperationKey, Type, Quantity, Reason, ActorId, OccurredAt |

### finance — Caja

| Entidad | Campos principales |
|---|---|
| CashRegister | BranchId, Name |
| CashSession | RegisterId, OpenedBy, OpeningAmount, ClosingAmount?, Status |
| CashMovement | SessionId, Type, Amount, PaymentId?, Description |
| Expense | BranchId, CategoryId, Amount, PaymentMethodId, Description |
| ExpenseCategory | Name |

### billing — Suscripciones

| Entidad | Campos principales |
|---|---|
| Plan | Name, Status |
| PlanVersion | PlanId, Version, MonthlyPrice, Currency, TrialDays, GraceDays, TermsVersion, PublishedAt |
| PlanFeature | PlanVersionId, FeatureId |
| AddOnVersion | Code, Version, FeatureId, Scope, Price, Currency, Period |
| CommercialAgreement | BranchId?, AddOnVersionId?, Reference, Status, StartsAt, EndsAt?, AgreedPrice, Currency |
| Subscription | BranchId, PlanVersionId, Status, StartDate, NextBillingDate, GraceUntil? |
| SubscriptionTerm | SubscriptionId, PlanVersionId, StartsAt, EndsAt? |
| SubscriptionInvoice | SubscriptionId, SubscriptionTermId, Period, GrossAmount, DiscountRuleId?, DiscountAmount, Amount, Currency, DueDate, Status |
| AgreementCharge | AgreementId, Period, GrossAmount, DiscountRuleId?, DiscountAmount, Amount, Currency, DueDate, Status |
| AgreementPayment | ChargeId, Amount, PaidAt, Reference |
| DiscountRule | Code, Version, Kind, Value, StartsAt, EndsAt? |
| SubscriptionPayment | InvoiceId, Amount, PaidAt, Reference |

Plan, versiones y composición son globales. Mantener periodos sin solapamiento por suscripción y sincronizar la versión actual con el periodo vigente. Un acuerdo empresarial puede cubrir funciones propias del negocio sin reemplazar suscripciones locales. Registrar la contratación individual mediante un acuerdo con versión de adicional.

### features — Funcionalidades propuestas en el [ADR-015](../adr/ADR-015.md)

| Entidad | Campos principales |
|---|---|
| Feature | Key, Module, ExecutionScope, Status, StableVersion?, Revision |
| FeatureDependency | FeatureId, RequiredFeatureId |
| ProvisionalAgreement | BranchId?, Kind, Reference, AuthorizedBy, StartsAt, EndsAt |
| Coverage | BranchId?, Kind, ProvisionalAgreementId?, SubscriptionTermId?, AgreementId?, SourceRevision, Status, StartsAt, EndsAt?, GraceUntil?, Revision |
| Entitlement | BranchId?, FeatureId, Effect, CoverageId, StartsAt, EndsAt?, Revision |
| ModuleSettings | BranchId?, Module, Enabled, SchemaVersion, Values, Revision |
| RolloutRule | FeatureId, Environment, Mode, TargetKind, Variant?, Percentage, Seed, StartsAt, EndsAt?, Revision |
| RolloutTarget | RuleId, BranchId? |
| IntegrationBinding | BranchId?, Module, Provider, SecretRef, SecretVersion, Status, RotatedAt? |
| ConfigurationChange | ActorId, Scope, Target, PreviousRevision?, Revision, RedactedDiff, Reason, OccurredAt, CorrelationId |

Feature, dependencias y reglas generales son globales. Los destinos, coberturas, derechos, ajustes y vínculos exigen TenantId. BranchId ausente representa el negocio. Separar la auditoría global de la empresarial. Aplicar claves compuestas de negocio y sucursal a referencias locales y RLS. Cada derecho procede de una cobertura del mismo ámbito, con efecto de concesión o exclusión y vigencia limitada por el origen. Evitar duplicados por origen, clave y revisión.

Exigir clave de catálogo única, pares de dependencias únicos sin ciclos, porcentajes de 0 a 100 y una regla vigente por entorno y clave. Mantener una revisión actual de ajustes por módulo y ámbito, incluido el empresarial. Conservar revisiones anteriores. Values excluye secretos y SecretRef identifica una entrada externa.

### partners — Socios

| Entidad | Campos principales |
|---|---|
| Partner | Name, Contact, Status |
| Referral | PartnerId, ReferenceBranchId, AssignedAt, EndsAt?, Status |
| PartnerCommissionRule | PartnerId, Amount, EffectiveFrom, EffectiveTo? |
| PartnerCommission | ReferralId, InvoiceId, RuleId, Period, Amount, Status |
| PartnerPayout | PartnerId, Amount, PaidAt, Reference |
| PartnerPayoutItem | PayoutId, CommissionId |

Reservar loyalty para fidelización, audit para trazabilidad y platform para configuración general y operaciones internas. Sus campos se detallarán en la fase correspondiente.

### Integridad de la transición y de los cargos

En Coverage exigir exactamente una referencia de origen. Kind distingue base local, acuerdo empresarial y adicional. Desglosar acuerdos que excluyan futuros locales en acuerdos locales desde el alta. En ProvisionalAgreement distinguir prueba de piloto. Coverage proyecta una fuente de prueba, acuerdo manual de piloto, periodo de suscripción o acuerdo comercial. Para las dos primeras, conservar el registro provisional en Features con referencia, responsable, ámbito y vigencia. Para las definitivas exigir referencia al periodo o acuerdo correspondiente, con claves foráneas específicas por tipo y ámbito. Validar unicidad por origen y revisión y una sola cobertura base vigente por sucursal. Las coberturas de adicionales pueden coexistir. Un derecho heredado conserva su origen empresarial.

Facturar la cuota base una vez por suscripción y periodo, verificando que el periodo contratado pertenece a esa suscripción. Facturar cada adicional una vez por acuerdo y periodo. PartnerCommission solo referencia SubscriptionInvoice. Conservar importes y versiones de origen al cambiar la oferta. Exigir clave de operación única por negocio para ventas y una sola compensación total por movimiento original.

## Alcance y consistencia por entrega

- P0 incluye oferta, perfiles, movimientos, coberturas provisionales y reglas binarias. Reservar Percentage, Seed, Variant y RolloutTarget para P2. No exigir tablas de conciliación comercial para ejecutar la demo.
- Calcular alerta cuando Quantity sea menor o igual a MinimumStock. Mantener saldo y movimiento en la misma transacción. Deduplicar por local, operación, producto y línea cuando proceda. En ajustes manuales exigir motivo.
- En P1 fijar versión de condiciones y prueba al contratar. Validar descuentos de importe fijo o porcentaje, moneda y vigencia. El neto de cuota o adicional es bruto menos descuento y nunca negativo. Conservar regla e importes originales.
- Para integraciones futuras distinguir IntegrationBinding empresarial de PlatformBinding de cobros SaaS, accesible solo a Billing. Registrar eventos con propósito, proveedor, cuenta, identificador externo único dentro de esa combinación, estado y referencia a la operación. Separar eventos comerciales y operativos por esquema, con TenantId y claves compuestas hacia el recurso correspondiente. Mantener secretos fuera de ambos registros.

## Integridad

- Una atención nace de reserva o cola, con un único origen y un trabajador principal en el MVP. No duplicar atención por origen ni venta por atención. Historial derivado de ventas y atenciones.
- Cada línea de venta corresponde a servicio o producto. Los pagos mixtos deben conciliar con el importe cobrado. Versionar comisiones de trabajador y socio por vigencia.
- Una ocupación activa por intervalo compatible según [agenda](../producto/agenda.md). Precisar en diseño físico la referencia de origen, márgenes, estados y claves de idempotencia.
- Saldo único por sucursal y producto. Conservar movimientos y prevenir sobreventa concurrente.
- Un referido vigente por negocio y como máximo una comisión por negocio y periodo mensual, con referencia única a la cuota base elegible. No duplicar liquidaciones.
