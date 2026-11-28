# TASK 008 — Sifara Overseas Database Architecture & ERD

**Status:** Draft for business review  
**Branch:** task-008/database-architecture  
**Scope:** Requirements mapping, logical data model, entity relationships, accounting design, and integrity rules only.  
**Explicitly out of scope:** Prisma models, SQL DDL, migrations, Neon writes, seed data, and application implementation.

## 1. Purpose and baseline

This document translates the approved Sifara Overseas business proposal into a logical PostgreSQL data architecture before implementation.

Repository baseline inspected on 2026-11-28:

- Frontend: Next.js / React / TypeScript.
- Backend: Hono / TypeScript / Zod.
- Database: Neon PostgreSQL.
- ORM: Prisma 7 with the Neon adapter.
- Existing Prisma schema contains only the generator and PostgreSQL datasource; no business models exist yet.
- Existing database health checks have already verified a live SELECT 1 through the runtime PrismaNeon connection.
- No database schema, migration, or live data was changed for TASK 008.

The approved proposal defines eight integrated business modules and specifies passenger/passport OCR, agent and vendor ledgers, six-step visa processing, tickets and flights, invoices, Umrah and Hajj, multi-invoice payment allocation, cash/bank accounting, financial statements, reports, RBAC, and audit history.

## 2. Source requirements vs. proposed design

### 2.1 Requirements explicitly present in the proposal

1. Only office staff and authorized agents log in. Passengers have no login or signup.
2. Super Admin has full View/Add/Edit/Delete control. Staff and accounts roles are described as View/Add; permissions are module-specific.
3. Passenger records include passport details, expiry warnings, original-passport receipt, passenger category, agent attribution, and entry audit information.
4. Passport image OCR proposes auto-filled name, date of birth, passport number, and expiry; a human must verify the extracted values.
5. Passenger profile includes documents, visa, invoices, payments, status history, and activity.
6. Agents have passenger lists and running debit/credit ledgers. A Direct / Self Client system row is pinned and cannot be deleted.
7. Visa processing has six steps: Medical, Police Clearance, TCC, TF, BMET, and Ticket. Step feedback, documents, timeline, and vendor cost are required.
8. Medical records include center/vendor, test date, expiry date, Pending/Fit/Unfit result, report file, passenger fee, and center cost.
9. Air-ticket records include PNR, route, airline, flight date, vendor, purchase price, sale price, service charge, and ticket status.
10. Invoices cover tickets, visa, Umrah, and Hajj. The invoice workflow is Passenger → Agent → Purpose → Details → Payment.
11. Payments can be allocated across multiple due invoices. A receipt includes Cash/Bank, bank, reference, and voucher evidence.
12. Umrah groups track capacity, booked seats, available seats, package price, dates, members, and active/inactive state. Full groups must reject new members.
13. Hajj records include registration, year, package, amount paid/due, and installment history.
14. Vendors include purchase, payment, balance, and passenger-wise costing.
15. Cash/bank accounts support cash-to-bank and bank-to-bank transfers, expenses, statements, and balances.
16. Financial reporting includes Daily Cashbook, Bank Statement, Income vs Expense, P&L, Balance Sheet, and operational reports.
17. Audit history records actor, time, IP, and old/new values. The proposal describes automatic cleanup after two months.
18. Files such as passport scans, visa/medical documents, vouchers, and PDFs are intended for Cloudflare R2 object storage.

### 2.2 Proposed logical design decisions (not yet business-approved)

The following are architecture recommendations for review, not claims that the proposal has already settled them:

- One invoice is associated with one passenger. The invoice may be billed to an agent; if no agent is selected, it is treated as directly billed to the passenger.
- A PNR may appear on multiple passenger ticket records; PNR is therefore not globally unique.
- Vendor bills are the source of truth for vendor purchase costs. Ticket and medical screens may display those costs but must not create a second cost posting.
- Agent, passenger, vendor, and cash/bank ledgers are derived from posted journal lines, not separately editable running-balance fields.
- Posted financial documents are corrected through void/reversal or credit/debit documents rather than silently hard-deleted.
- Reports and dashboard counters are queries/projections, not duplicated manually maintained tables.
- R2 stores file bytes; PostgreSQL stores object metadata and references only.

These decisions must be confirmed before TASK 009 (Prisma schema implementation).

## 3. Logical domains and proposed entities

### 3.1 Access, identity, and security

| Entity | Responsibility |
|---|---|
| users | Staff and agent login identities; password hash, active state, optional linked agent |
| roles | Named roles such as Super Admin, Accounts Manager, Staff, and Agent |
| permissions | Module/action permissions such as View, Add, Edit, Delete, and approved workflow actions |
| user_roles | User-to-role assignments |
| role_permissions | Role-to-permission assignments |
| user_sessions | Hashed session/token records, expiry, revocation, device/IP metadata |
| password_reset_tokens | Hashed, expiring, single-use password recovery tokens |

An agent portal user is linked to an agent and is restricted to that agent's permitted records. Passenger identities are business records, not login accounts.

### 3.2 Passenger, passport, documents, and workflow

| Entity | Responsibility |
|---|---|
| agents | Agent profile, contact details, system Direct/Self row, active state |
| passengers | Person profile, category (Adult/Child/Infant), contact details, referring agent, creator |
| passenger_passports | Current and historical passport details, issuing country, number, issue/expiry dates, original received date |
| file_objects | R2 object metadata: bucket/key, filename, MIME type, byte size, checksum, uploader |
| passenger_documents | Document type, status, received/expiry dates, file reference |
| passenger_status_history | Passenger-level status timeline and actor |
| visa_cases | A passenger's visa-processing case |
| visa_steps | The six defined steps and their current status, completion date, feedback, vendor/cost references |
| visa_step_events | Append-only history of changes to a visa step |
| vendors | Airline, medical, training, travel-agency, and other supplier profiles |
| medical_records | Medical center, test/expiry dates, result, report file, fee charged, center cost |

A passenger may have multiple passport records over time, but only one passport should be marked current at a time. Passport expiry warnings are calculated from the current passport expiry date.

The six visa step codes are fixed initially: MEDICAL, POLICE_CLEARANCE, TCC, TF, BMET, TICKET. Status labels/colors may be configured, but step identity/order must not be accidentally changed by a normal user.

### 3.3 Tickets, invoices, collections, Umrah, Hajj, and vendors

| Entity | Responsibility |
|---|---|
| air_tickets | Passenger ticket, PNR, route, airline, flight date, vendor, status, sale/service values |
| invoices | Invoice header, passenger, optional bill-to agent, purpose, date, totals, status, creator |
| invoice_items | Service lines, description, quantity, unit price, line total, optional link to a service record |
| payments | Incoming receipt header, payer (agent or passenger), date, method, bank/reference, voucher file |
| payment_allocations | Amount from one receipt applied to one invoice; supports one receipt across many invoices |
| umrah_groups | Package, dates, seat capacity, price, active/inactive state |
| umrah_members | Passenger-to-group membership, booking state, booking date |
| hajj_registrations | Passenger, registration number, Hajj year, package, status, custom fields |
| hajj_installment_schedules | Planned installment number, due date, and due amount |
| hajj_installment_receipts | Allocation of received payment amounts to Hajj installment schedule rows |
| vendor_bills | Supplier purchase/bill header, vendor, date, reference, status, totals |
| vendor_bill_items | Cost lines, service/purpose, passenger attribution, quantity, unit cost |
| vendor_payments | Outgoing supplier payment receipt, account/method/reference/voucher |
| vendor_payment_allocations | Amount from a supplier payment applied to a vendor bill |

### 3.4 Accounting, reporting, and administration

| Entity | Responsibility |
|---|---|
| chart_of_accounts | Account code, name, type, parent account, active/control flags |
| cash_bank_accounts | Cash box or bank account details linked to a chart-of-account ledger |
| account_transfers | Cash-to-bank or bank-to-bank transfer header |
| expenses | Office expense record, expense account, payment account, date, amount, evidence |
| journal_entries | Posted accounting event header, source reference, posting date, idempotency key |
| journal_lines | Debit/credit lines with account and optional agent/passenger/vendor/cash-bank dimensions |
| audit_logs | Actor, action, entity, record ID, IP, timestamp, old/new JSON values |
| company_settings | Company identity, logo, invoice/receipt header/footer, numbering prefixes |
| work_list_items | Configurable operational work-list items |
| status_masters | Configurable status labels, colors, ordering, and module association |

Dashboard cards, pending/received lists, due lists, P&L, cashbook, bank statements, passenger costing, and the reports hub should be generated from these operational records and posted ledger data. They should not be treated as independent sources of financial truth.

## 4. Entity Relationship Diagrams

### 4.1 Identity, passenger, documents, and visa workflow

~~~mermaid
erDiagram
    AGENTS ||--o{ USERS : "agent portal accounts"
    USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : grants
    ROLES ||--o{ ROLE_PERMISSIONS : contains
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : maps

    AGENTS ||--o{ PASSENGERS : refers
    USERS ||--o{ PASSENGERS : creates
    PASSENGERS ||--o{ PASSENGER_PASSPORTS : holds
    PASSENGERS ||--o{ PASSENGER_DOCUMENTS : has
    FILE_OBJECTS o|--o{ PASSENGER_PASSPORTS : stores
    FILE_OBJECTS o|--o{ PASSENGER_DOCUMENTS : stores
    PASSENGERS ||--o{ PASSENGER_STATUS_HISTORY : tracks
    USERS ||--o{ PASSENGER_STATUS_HISTORY : updates

    PASSENGERS ||--o{ VISA_CASES : has
    VISA_CASES ||--o{ VISA_STEPS : contains
    VISA_STEPS ||--o{ VISA_STEP_EVENTS : history
    USERS ||--o{ VISA_STEP_EVENTS : records
    VENDORS o|--o{ MEDICAL_RECORDS : center
    PASSENGERS ||--o{ MEDICAL_RECORDS : tested
    FILE_OBJECTS o|--o{ MEDICAL_RECORDS : report
~~~

### 4.2 Service, invoice, payment, Umrah, Hajj, and vendor workflow

~~~mermaid
erDiagram
    PASSENGERS ||--o{ AIR_TICKETS : travels
    VENDORS o|--o{ AIR_TICKETS : supplies

    PASSENGERS ||--o{ INVOICES : billed_for
    AGENTS o|--o{ INVOICES : bill_to_agent
    INVOICES ||--|{ INVOICE_ITEMS : contains
    AIR_TICKETS o|--o{ INVOICE_ITEMS : referenced_by

    AGENTS o|--o{ PAYMENTS : pays
    PASSENGERS o|--o{ PAYMENTS : pays
    PAYMENTS ||--o{ PAYMENT_ALLOCATIONS : allocates
    INVOICES ||--o{ PAYMENT_ALLOCATIONS : receives

    UMRAH_GROUPS ||--o{ UMRAH_MEMBERS : contains
    PASSENGERS ||--o{ UMRAH_MEMBERS : joins

    PASSENGERS ||--o{ HAJJ_REGISTRATIONS : registers
    HAJJ_REGISTRATIONS ||--o{ HAJJ_INSTALLMENT_SCHEDULES : schedules
    HAJJ_INSTALLMENT_SCHEDULES ||--o{ HAJJ_INSTALLMENT_RECEIPTS : receives
    PAYMENT_ALLOCATIONS ||--o{ HAJJ_INSTALLMENT_RECEIPTS : funds

    VENDORS ||--o{ VENDOR_BILLS : billed_by
    VENDOR_BILLS ||--|{ VENDOR_BILL_ITEMS : contains
    VENDORS ||--o{ VENDOR_PAYMENTS : paid_to
    VENDOR_PAYMENTS ||--o{ VENDOR_PAYMENT_ALLOCATIONS : allocates
    VENDOR_BILLS ||--o{ VENDOR_PAYMENT_ALLOCATIONS : settled_by
~~~

### 4.3 Double-entry accounting and account balances

~~~mermaid
erDiagram
    CHART_OF_ACCOUNTS ||--o{ JOURNAL_LINES : classifies
    JOURNAL_ENTRIES ||--|{ JOURNAL_LINES : contains
    CASH_BANK_ACCOUNTS ||--o{ JOURNAL_LINES : dimension
    AGENTS o|--o{ JOURNAL_LINES : subledger
    PASSENGERS o|--o{ JOURNAL_LINES : subledger
    VENDORS o|--o{ JOURNAL_LINES : subledger

    CHART_OF_ACCOUNTS ||--o| CASH_BANK_ACCOUNTS : maps
    CASH_BANK_ACCOUNTS ||--o{ ACCOUNT_TRANSFERS : source_account
    CASH_BANK_ACCOUNTS ||--o{ ACCOUNT_TRANSFERS : destination_account
    USERS ||--o{ JOURNAL_ENTRIES : posts
    USERS ||--o{ AUDIT_LOGS : performs
~~~

Journal entries use a typed source reference (for example, invoice, receipt, vendor bill, vendor payment, expense, or transfer) plus a unique idempotency key. The source document relationship is validated by the posting service. The diagrams show the logical model; final Prisma relation names and optionality will be defined in TASK 009.

## 5. Critical accounting architecture

### 5.1 Financial source of truth

PostgreSQL journal entries and journal lines are the accounting source of truth. Operational documents remain the evidence/source records; posting them creates the corresponding journal entry in the same database transaction.

Example posting patterns (illustrative account names; final chart of accounts requires business approval):

| Business event | Debit | Credit |
|---|---|---|
| Issue passenger invoice | Accounts Receivable — Agent or Passenger | Service Revenue |
| Receive passenger/agent payment | Cash or Bank | Accounts Receivable — same party |
| Record vendor bill | Service Cost / Expense | Accounts Payable — Vendor |
| Pay vendor | Accounts Payable — Vendor | Cash or Bank |
| Office expense paid immediately | Office Expense | Cash or Bank |
| Cash-to-bank transfer | Bank | Cash |
| Bank-to-bank transfer | Destination Bank | Source Bank |
| Refund/credit note | Approved revenue/receivable reversal accounts | As defined by the approved refund policy |

Every posted journal entry must balance: total debit equals total credit. Amounts use fixed-precision Decimal fields; floating-point types must never be used for money.

### 5.2 Subledgers and balances

- Agent ledger: journal lines tagged with agent ID, with invoice/payment references.
- Passenger due ledger: journal lines tagged with passenger ID where the passenger is the debtor.
- Vendor ledger: journal lines tagged with vendor ID.
- Cash/bank balance: journal lines tagged with cash/bank account ID.
- P&L: posted journal lines classified to income and expense accounts.
- Balance Sheet: posted account balances by asset, liability, and equity classification.

Do not allow a user to type over a calculated running balance. Opening balances, if required, must be entered as approved opening journal entries.

### 5.3 Atomic posting requirements

The following must be atomic: either every required write succeeds, or all are rolled back.

1. Invoice creation and its journal posting.
2. Receipt creation, allocations across invoices, and its journal posting.
3. Vendor bill creation and its journal posting.
4. Vendor payment, bill allocations, and its journal posting.
5. Account transfer and its two-sided journal posting.
6. Expense creation and its journal posting.
7. Hajj installment receipt allocation and its linked payment allocation.

Posting must be idempotent so a retry cannot create duplicate journal entries. Allocation totals, invoice outstanding amounts, and vendor bill outstanding amounts must be checked inside the transaction.

## 6. Integrity, security, and operational rules

1. Use UUID primary keys (or another single consistent generated ID strategy) and explicit foreign keys.
2. Use fixed-precision Decimal for all monetary columns; never JavaScript floating-point arithmetic for financial totals.
3. Use database Date fields for business-only dates (flight date, test date, due date) and UTC timestamps for event/audit times. Display in the business timezone configured for Sifara Overseas.
4. Passport number uniqueness should be scoped by issuing country; historical passports must remain available. A database rule should allow only one current passport per passenger.
5. PNR is not globally unique; multiple passengers can share one PNR.
6. A payment receipt may have many invoice allocations. The same invoice should not be duplicated within one receipt. Allocation sum must not exceed the receipt amount or invoice outstanding balance.
7. Exactly one payer must be identified for an incoming receipt: either an agent or a passenger. Enforce this with a PostgreSQL CHECK constraint in the future migration.
8. An Umrah group cannot exceed its seat capacity. The booking service must lock/check the group inside a transaction; a simple frontend check is insufficient.
9. A Hajj installment receipt must reference a real payment allocation and a schedule row belonging to the same Hajj registration.
10. A Direct/Self agent and Office Self/Manpower Self vendor are protected system records and cannot be deleted by ordinary CRUD operations.
11. Posted financial records must be immutable to normal edit/delete operations. Corrections use approved reversal/credit/debit flows and are audit logged.
12. Agent portal queries must be scoped server-side to the linked agent. Hiding records in the UI is not authorization.
13. Passengers have no login account. Passport, medical, visa, and voucher files are private R2 objects; store object keys and metadata in PostgreSQL, not file bytes.
14. Audit logs must redact passwords, session tokens, and unnecessary sensitive passport data. The two-month retention policy from the proposal requires a scheduled cleanup process and a decision about legal/accounting retention exceptions.
15. Audit records should be append-only for normal users.
16. Use database indexes for frequently filtered columns: passport number, passenger name/phone, agent, visa status, flight date, invoice number/date/status, payment date, vendor, and journal account/date.
17. Use database transactions for financial operations and concurrency-sensitive seat allocation.
18. Do not store derived totals as independently editable values. Any cached aggregate must be rebuildable from source documents or journal lines.

## 7. Cloud file storage design

The database stores file metadata only:

- storage provider and bucket
- object key
- original filename
- MIME type and file size
- checksum/hash
- uploaded-by user
- created timestamp
- optional scan/verification state

The file bytes remain in Cloudflare R2. Access should use short-lived signed URLs or an authenticated download endpoint. Never expose a public passport/document bucket. File ownership references are attached to passport, passenger document, medical record, visa-step event, payment voucher, or vendor evidence records.

## 8. Dashboard and report derivation

| Screen/report | Data source |
|---|---|
| 9 pending/received dashboard counters | Passport/document, medical, visa-step, ticket, and payment/invoice statuses |
| Passenger expiry alert | Current passenger passport expiry date |
| Agent due list and running ledger | Posted journal lines tagged to agent |
| Passenger due list | Posted journal lines tagged to passenger |
| Flight schedule and pre-flight due alert | Air tickets joined to passenger, invoice, and outstanding receivable |
| Umrah seat meter | Active group capacity and qualifying member count |
| Hajj installment progress | Installment schedule and linked payment allocation receipts |
| Vendor purchase/payment/due | Vendor bills, vendor payment allocations, and vendor-tagged journal lines |
| Cashbook and bank statement | Journal lines tagged to cash/bank account |
| Income vs Expense and P&L | Posted journal lines grouped by account type/date |
| Balance Sheet | Posted account balances by account classification |
| Passenger-wise costing | Passenger-tagged vendor bill items and relevant service revenue |
| Audit activity | Audit logs and status history |

## 9. Decisions requiring business confirmation before TASK 009

These questions are intentionally left open rather than silently assumed.

| ID | Decision | Proposed default for review |
|---|---|---|
| D-01 | Can one invoice include multiple passengers? | **APPROVED — Option A:** exactly one passenger per invoice. A passenger may have many invoices. If an agent is selected, the agent is the bill-to party/debtor; otherwise the passenger is the bill-to party. A payment may settle multiple invoices through separate allocation rows, subject to payer matching and allocation limits. |
| D-02 | Who is billed when an agent is selected? | **APPROVED — Option A:** the agent is the bill-to party and debtor; the passenger is the service beneficiary. The invoice appears in the agent's due ledger, agent payments settle that agent's allocated invoices, and the passenger's service history links to the invoice. |
| D-03 | Can agents pay a lump sum against invoices for different passengers? | **APPROVED — Option A:** one agent payment may be allocated across multiple invoices for different passengers, provided every selected invoice is billed to that same agent. Each allocation identifies its invoice; allocation totals must not exceed the payment amount or each invoice's outstanding balance. |
| D-04 | Currency support | **APPROVED — Option A: BDT only.** All invoices, payments, vendor bills, expenses, account balances, and accounting reports use Bangladeshi Taka (BDT). No foreign-currency transaction storage, exchange-rate conversion, or FX gain/loss accounting is included in the initial system. Any future multi-currency expansion requires a separately approved change. |
| D-05 | Ticket PNR and passenger count | **APPROVED — Option A:** one PNR booking may contain multiple passengers. Each passenger has an individual ticket record, passenger link, ticket number/details where applicable, and independent ticket status. The shared PNR/booking record is the parent of those passenger ticket records. |
| D-06 | Ticket/vendor cost entry | **APPROVED — Option A:** the Vendor Bill is the source of truth for ticket purchase cost. The ticket module displays the linked vendor bill/item cost and must not create a duplicate accounting posting for the same cost. |
| D-07 | Refund and re-issue accounting | **APPROVED — Option A: Proper Accounting Reversal.** Preserve the original ticket and invoice history. A refund is recorded using a Credit Note / accounting reversal; an actual money refund has a separate refund payment record. A reissue creates a new ticket record and, where applicable, a new invoice linked to the original ticket/invoice. All actions are audit logged; posted records are not overwritten or silently deleted. |
| D-08 | Staff and Accounts permissions | **SELECTED FOR CLIENT REVIEW — Option C: Granular Role-Based Permissions.** Configure permissions per module and action (View, Add, Edit, Delete) and separately authorize workflow actions such as visa-step updates, medical approval, ticket-status changes, and payment recording. Super Admin manages user/role permissions. This selection is not final until the client confirms it. |
| D-09 | Deletion policy | **SELECTED FOR CLIENT REVIEW — Option A: Controlled deletion with financial reversal.** Only Super Admin may delete draft/unposted operational records when deletion is appropriate. Posted financial documents must never be hard-deleted, including by Super Admin; corrections must use void/reversal/credit/debit note workflows as applicable. Every deletion, void, and reversal must be audit logged. This selection is not final until the client confirms it. |
| D-10 | Hajj installments | **SELECTED FOR CLIENT REVIEW — Option C: Hybrid installment collection.** Each Hajj registration/package has a predefined installment schedule with installment amounts and due dates. Payments can be allocated to scheduled installments, and additional/unscheduled payments are also supported, including partial and advance payments. Preserve payment allocation history and calculate outstanding balances from the schedule and allocations. This selection is not final until the client confirms it. |
| D-11 | Opening balances | **SELECTED FOR CLIENT REVIEW — Option A: Import all verified opening balances.** At the approved go-live cut-off date, import verified Agent, Vendor, Cash, and Bank opening balances. Record opening balances through appropriate opening journal entries and retain supporting reconciliation evidence. Validate that sub-ledger totals reconcile to the corresponding general ledger control accounts before go-live. This selection is not final until the client confirms it. |
| D-12 | Audit retention | **SELECTED FOR CLIENT REVIEW — Option B: Different retention policy.** Routine activity logs are retained for two months. Financial and security audit logs are retained longer under a separately approved retention policy, taking applicable legal, regulatory, contractual, and business requirements into account. Financial transaction history and posted accounting records must never be removed by audit-log cleanup. The exact longer retention periods must be confirmed before implementation. This selection is not final until the client confirms it. |

## 10. TASK 008 acceptance checklist

- [x] Inspect existing repository and Prisma baseline.
- [x] Map the eight proposal modules to logical data domains.
- [x] Identify the core entities and their relationships.
- [x] Define the proposed double-entry accounting architecture.
- [x] Define multi-invoice and vendor-payment allocation flows.
- [x] Define file metadata vs. R2 object storage responsibility.
- [x] Document integrity, authorization, and audit rules.
- [x] Record unresolved business decisions explicitly.
- [x] Keep the work on a separate Git branch.
- [x] Do not edit Prisma schema, create migrations, or write to Neon.
- [x] Obtain business approval for D-01 (Option A — one passenger per invoice).
- [x] Obtain business approval for D-02 (Option A — agent is bill-to party/debtor; passenger is beneficiary).
- [x] Obtain business approval for D-03 (Option A — one agent payment can be allocated across multiple invoices billed to that same agent).
- [x] Obtain business approval for D-04 (Option A — BDT only; no initial FX conversion).
- [x] Obtain business approval for D-05 (Option A — one PNR booking can contain multiple passengers, each with an individual ticket record).
- [x] Obtain business approval for D-06 (Option A — Vendor Bill is the source of truth for ticket purchase cost; no duplicate posting).
- [x] Obtain business approval for D-07 (Option A — Credit Note/reversal, separate refund payment record, and linked new ticket/invoice for reissue).
- [ ] Obtain client confirmation for D-08 (selected Option C — granular module/action and workflow permissions).
- [ ] Obtain client confirmation for D-09 (selected Option A — controlled deletion of draft/unposted operational records by Super Admin; no hard-delete of posted financial records; audit-logged reversal/correction).
- [ ] Obtain client confirmation for D-10 (selected Option C — predefined Hajj installment schedule plus additional/unscheduled, partial, and advance payments).
- [ ] Obtain client confirmation for D-11 (selected Option A — import verified Agent, Vendor, Cash and Bank opening balances with opening journal entries and reconciliation evidence).
- [ ] Obtain client confirmation for D-12 (selected Option B — routine activity logs retained for two months; financial/security audit logs retained longer under an approved policy; financial history excluded from cleanup).
- [ ] After approval, proceed to TASK 009 (Prisma schema implementation).

## 11. Next task boundary

TASK 009 may translate this approved logical design into Prisma 7 models and validation rules. It must not run a migration against Neon until the schema has been reviewed and the direct non-pooler DIRECT_URL configuration has been corrected and verified.

**End of TASK 008 design draft.**
