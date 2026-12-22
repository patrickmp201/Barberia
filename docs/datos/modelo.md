# Modelo lógico de datos

Propuesta previa al diseño físico. Cada esquema agrupa responsabilidades. Los datos empresariales incluyen TenantId aunque se omita en la tabla. Las entidades con identidad propia llevan Id UUID. Incluir BranchId cuando corresponda y claves compuestas con TenantId para impedir referencias cruzadas. Separar identidades globales y datos de administración SaaS de los registros operativos.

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
  Branch ||--o| Referral : procede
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
| PublicProfile | BranchId?, Slug, Logo, Colors, Description |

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
| BranchService | BranchId, ServiceId, Price, IsAvailable |
| Product | SKU, Name, Cost, BasePrice |
| BranchProduct | BranchId, ProductId, Price, MinimumStock |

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
| StockMovement | BranchId, ProductId, SaleItemId?, ReversesMovementId?, Type, Quantity, Reason |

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
| PlanVersion | PlanId, Version, MonthlyPrice, Currency, PublishedAt |
| PlanFeature | PlanVersionId, FeatureId |
| AddOnVersion | Code, Version, FeatureId, Scope, Price, Currency, Period |
| CommercialAgreement | BranchId?, AddOnVersionId?, Reference, Status, StartsAt, EndsAt?, AgreedPrice, Currency |
| Subscription | BranchId, PlanVersionId, Status, StartDate, NextBillingDate, GraceUntil? |
| SubscriptionTerm | SubscriptionId, PlanVersionId, StartsAt, EndsAt? |
| SubscriptionInvoice | SubscriptionId, SubscriptionTermId, Period, Amount, Currency, DueDate, Status |
| AgreementCharge | AgreementId, Period, Amount, Currency, DueDate, Status |
| AgreementPayment | ChargeId, Amount, PaidAt, Reference |
| SubscriptionPayment | InvoiceId, Amount, PaidAt, Reference |

Plan, versiones y composición son globales. Mantener periodos sin solapamiento por suscripción y sincronizar la versión actual con el periodo vigente. Un acuerdo empresarial puede cubrir funciones propias del negocio sin reemplazar suscripciones locales. Registrar la contratación individual mediante un acuerdo con versión de adicional.

### features — Funcionalidades propuestas en el [ADR-015](../adr/ADR-015.md)

| Entidad | Campos principales |
|---|---|
| Feature | Key, Module, ExecutionScope, Status, StableVersion?, Revision |
| FeatureDependency | FeatureId, RequiredFeatureId |
| Coverage | BranchId?, SourceType, SourceId, SourceRevision, Status, StartsAt, EndsAt?, GraceUntil?, Revision |
| Entitlement | BranchId?, FeatureId, Effect, CoverageId, StartsAt, EndsAt?, Revision |
| ModuleSettings | BranchId?, Module, Enabled, SchemaVersion, Values, Revision |
| RolloutRule | FeatureId, Environment, Mode, TargetKind, Variant?, Percentage, Seed, StartsAt, EndsAt?, Revision |
| RolloutTarget | RuleId, BranchId? |
| IntegrationBinding | BranchId?, Module, Provider, SecretRef, SecretVersion, Status, RotatedAt? |
| ConfigurationChange | ActorId, Scope, Target, PreviousRevision?, Revision, RedactedDiff, Reason, OccurredAt, CorrelationId |

Feature, dependencias y reglas generales son globales. Los destinos, derechos, ajustes y vínculos exigen TenantId. BranchId ausente representa el negocio. Separar la auditoría global de la empresarial. Aplicar claves compuestas de negocio y sucursal a referencias locales y RLS. Cada derecho procede de exactamente un periodo o acuerdo del mismo ámbito, con efecto de concesión o exclusión y vigencia limitada por el origen. Evitar duplicados por origen, clave y revisión.

Exigir clave de catálogo única, pares de dependencias únicos sin ciclos, porcentajes de 0 a 100 y una regla vigente por entorno y clave. Mantener una revisión actual de ajustes por módulo y ámbito, incluido el empresarial. Conservar revisiones anteriores. Values excluye secretos y SecretRef identifica una entrada externa.

### partners — Socios

| Entidad | Campos principales |
|---|---|
| Partner | Name, Contact, Status |
| Referral | PartnerId, BranchId, AssignedAt, Status |
| PartnerCommissionRule | PartnerId, Amount, EffectiveFrom, EffectiveTo? |
| PartnerCommission | ReferralId, InvoiceId, RuleId, Amount, Status |
| PartnerPayout | PartnerId, Amount, PaidAt, Reference |
| PartnerPayoutItem | PayoutId, CommissionId |

Reservar loyalty para fidelización, audit para trazabilidad y platform para configuración general y operaciones internas. Sus campos se detallarán en la fase correspondiente.

### Integridad de la transición y de los cargos

Coverage proyecta una fuente de prueba, acuerdo manual de piloto, periodo de suscripción o acuerdo comercial. Para las dos primeras, conservar el registro provisional en Features con referencia, responsable, ámbito y vigencia. Para las definitivas exigir referencia al periodo o acuerdo correspondiente, con claves foráneas específicas por tipo y ámbito. Validar unicidad por origen y revisión y una sola cobertura base vigente por sucursal. Las coberturas de adicionales pueden coexistir. Un derecho heredado conserva su origen empresarial.

Facturar la cuota base una vez por suscripción y periodo, verificando que el periodo contratado pertenece a esa suscripción. Facturar cada adicional una vez por acuerdo y periodo. PartnerCommission solo referencia SubscriptionInvoice. Conservar importes y versiones de origen al cambiar la oferta. Exigir clave de operación única por negocio para ventas y una sola compensación total por movimiento original.

## Integridad

- Una atención nace de reserva o cola, con un único origen y un trabajador principal en el MVP. No duplicar atención por origen ni venta por atención. Historial derivado de ventas y atenciones.
- Cada línea de venta corresponde a servicio o producto. Los pagos mixtos deben conciliar con el importe cobrado. Versionar comisiones de trabajador y socio por vigencia.
- Una ocupación activa por intervalo compatible según [agenda](../producto/agenda.md). Precisar en diseño físico la referencia de origen, márgenes, estados y claves de idempotencia.
- Saldo único por sucursal y producto. Conservar movimientos y prevenir sobreventa concurrente.
- Un referido vigente por sucursal y como máximo una comisión de socio por cuota elegible. No duplicar liquidaciones.
