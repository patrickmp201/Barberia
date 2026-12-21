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
| Sale | BranchId, CustomerId?, AttentionId?, Subtotal, Discount, Total, Status |
| SaleItem | SaleId, ServiceId?, ProductId?, Quantity, UnitPrice, UnitCost |
| Payment | SaleId, PaymentMethodId, Amount, Reference?, Status |
| PaymentMethod | Name, Type |
| Refund | SaleId, PaymentId, Amount, Reason, AuthorizedBy |

### inventory — Existencias

| Entidad | Campos principales |
|---|---|
| StockBalance | BranchId, ProductId, Quantity |
| StockMovement | BranchId, ProductId, Type, Quantity, Reason |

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
| Plan | Name, MonthlyPrice, Currency |
| Subscription | BranchId, PlanId, Status, StartDate, NextBillingDate |
| SubscriptionInvoice | SubscriptionId, Period, Amount, DueDate, Status |
| SubscriptionPayment | InvoiceId, Amount, PaidAt, Reference |

### partners — Socios

| Entidad | Campos principales |
|---|---|
| Partner | Name, Contact, Status |
| Referral | PartnerId, BranchId, AssignedAt, Status |
| PartnerCommissionRule | PartnerId, Amount, EffectiveFrom, EffectiveTo? |
| PartnerCommission | ReferralId, InvoiceId, Amount, Status |
| PartnerPayout | PartnerId, Amount, PaidAt, Reference |
| PartnerPayoutItem | PayoutId, CommissionId |

Reservar loyalty para fidelización, audit para trazabilidad y platform para configuración general y operaciones internas. Sus campos se detallarán en la fase correspondiente.

## Integridad

- Una atención nace de reserva o cola, con un único origen y un trabajador principal en el MVP. No duplicar atención por origen ni venta por atención. Historial derivado de ventas y atenciones.
- Cada línea de venta corresponde a servicio o producto. Los pagos mixtos deben conciliar con el importe cobrado. Versionar comisiones de trabajador y socio por vigencia.
- Una ocupación activa por intervalo compatible según [agenda](../producto/agenda.md). Precisar en diseño físico la referencia de origen, márgenes, estados y claves de idempotencia.
- Saldo único por sucursal y producto. Conservar movimientos y prevenir sobreventa concurrente.
- Un referido vigente por sucursal y como máximo una comisión de socio por cuota elegible. No duplicar liquidaciones.
