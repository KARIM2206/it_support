# IT Service Desk — Project Plan (Revision 2)

> **Single source of truth.** After each phase: tick checkboxes, log deviations in the [Changelog](#10-changelog--deviations), and adjust later phases if needed.
>
> **Status:** 🟢 Phase 0 complete (awaiting "continue" for Phase 1A) · **Execution checklist:** [PHASES.md](PHASES.md) · **Current phase:** 0 · **Last updated:** 2026-12-09
>
> **Decisions 2026-12-07:** built from scratch (no BugFlow code) · Q1 yes · Q2 yes · Q3 yes as the very last optional item · **MVP = 0, 1A, 1B, 1C, 2A, 2B, 2C, 2D (new preview deploy), 3A without SoftwareInstall, 3B, 4A** · everything else after the MVP release and only on confirmation. Phase-level details live in PHASES.md; deviations are logged in §10.

**What changed in Revision 2 (summary):** new **Troubleshooting module** (diagnostic steps, commands, outputs, root cause), **enhanced asset + software inventory**, **user & access management** (account status, password resets, lockouts, access requests), **structured troubleshooting KB** linked to tickets/cases, an explicit **end-to-end support workflow**, a richer **dashboard**, and a full **docs/** portfolio set. Stack, architecture, and phase structure are unchanged; phases were split/extended where scope grew. Full diff in [§10](#10-changelog--deviations).

---

## 1. Project Overview & Goals

**IT Service Desk** is an internal web app that simulates a real IT support team's daily work:

- **Employees (USER)** report **Incidents** (something is broken) and **Service Requests** (something is needed: access, password reset, software).
- **Technicians** triage, take ownership, diagnose with documented **troubleshooting cases** (steps → commands → output → finding), identify the **root cause**, document the **solution**, and resolve under **SLA**.
- **Assets** (hardware + basic software inventory) are tracked with specs, IP/MAC, owner, department, warranty, and ticket history.
- **Account administration** workflows (password reset, account unlock, access requests with approval, disable/enable) are simulated on the app's own user directory.
- Fixes become **structured knowledge-base articles** linked back to tickets and cases.
- **Admins** manage roles, SLA policies, and review the **audit log** and **dashboard**.

> [!IMPORTANT]
> **Honesty boundaries (stated in the app and README):** the app **does not execute commands** — commands and outputs are *documentation and diagnostic evidence* entered by technicians. It **does not integrate with Active Directory** — account workflows act only on this application's own users. AD lab exercises are documented separately in `docs/active-directory-labs.md`.

### Job skills this project proves

| IT Support skill | Where it shows |
|---|---|
| Ticket lifecycle, Incident vs Service Request (ITIL vocabulary) | Ticket kinds, request types, status workflow, reopen, resolution notes |
| SLA awareness & prioritisation | Respond-by / resolve-by, On track / At risk / Breached, breach KPIs |
| Structured troubleshooting methodology | Troubleshooting cases: symptoms → diagnostic steps → evidence → root cause → solution |
| Windows & networking diagnostics | CMD/PowerShell command catalog (`ipconfig`, `ping`, `tracert`, `nslookup`, `arp -a`, `sfc /scannow`, `Test-NetConnection`…) used in cases and KB |
| IT asset management | Asset tags, hardware specs, OS, IP/MAC, department, warranty, software/licence status, asset ↔ user ↔ ticket history |
| Account & access administration | Account status (Active/Disabled/Locked), identity verification, password resets, unlocks, access requests with approval, least privilege |
| Documentation / knowledge management | Structured KB articles, "create article from case", article ↔ ticket links |
| Security & accountability | Server-side RBAC, audit log, hashed passwords, login rate limiting and lockout |
| Reporting | Operational dashboard (volumes, SLA, resolution time, workload, asset distribution) |
| Development (IT Support & Development Engineer roles) | Next.js full-stack, PostgreSQL, Prisma migrations, unit tests, cloud deployment |

---

## 2. Final Architecture

### 2.1 Stack (unchanged)

| Layer | Choice |
|---|---|
| Framework | Next.js (latest stable, App Router, TypeScript strict) — Server Components + Server Actions + Route Handlers |
| Database | PostgreSQL on **Neon** |
| ORM | **Prisma** (schema, migrations, typed client) |
| Auth | **Auth.js (NextAuth v5)** Credentials provider, **JWT sessions**, role in session; `bcryptjs` |
| Validation | **Zod** (shared client/server schemas) |
| UI | **Tailwind CSS** + **shadcn/ui** primitives, `lucide-react` icons |
| Animation | **Motion** (`motion/react`, official Framer Motion package) with `LazyMotion` + `domAnimation` |
| Markdown | `react-markdown` + `remark-gfm` + `rehype-sanitize` |
| Tests | **Vitest** (pure domain logic) |
| Quality | ESLint + Prettier (+ `prettier-plugin-tailwindcss`) |
| Hosting | **Vercel** + **Neon** |

### 2.2 Folder structure (target)

```text
it_support_nodejs/
├─ PLAN.md · README.md · .env.example (committed) · .env (gitignored)
├─ docs/
│  ├─ architecture.md            # architecture + data flow + ERD
│  ├─ ticket-lifecycle.md        # workflow, statuses, SLA rules
│  ├─ troubleshooting-scenarios.md
│  ├─ asset-management.md
│  ├─ account-management.md
│  ├─ it-support-concepts.md     # concepts demonstrated by the app
│  ├─ interview-guide.md         # questions + answers + design decisions
│  ├─ active-directory-labs.md   # template for SEPARATE AD lab work (not part of the app)
│  └─ screenshots/
├─ prisma/
│  ├─ schema.prisma · migrations/
│  └─ seed/                      # modular, idempotent: index.ts + one file per module
│     ├─ index.ts  ├─ sla.ts  ├─ departments.ts  ├─ users.ts  ├─ assets.ts
│     ├─ tickets.ts  ├─ troubleshooting.ts  ├─ kb.ts  └─ account-requests.ts
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx · page.tsx · login/ · change-password/
│  │  ├─ (app)/                  # authenticated shell
│  │  │  ├─ layout.tsx · template.tsx
│  │  │  ├─ dashboard/
│  │  │  ├─ tickets/  (list, new, [id])
│  │  │  ├─ troubleshooting/  (list, [id])         # cases are created from a ticket
│  │  │  ├─ assets/  (list, new, [id], [id]/edit)
│  │  │  ├─ kb/  (list, new, [id], [id]/edit)
│  │  │  ├─ users/  (directory, new, [id])          # account administration
│  │  │  └─ admin/  (sla, audit, departments)
│  │  └─ api/ health/ · auth/[...nextauth]/
│  ├─ auth.ts · middleware.ts (or proxy.ts on Next 16+)
│  ├─ lib/       db.ts · session.ts · errors.ts · rate-limit.ts · utils.ts
│  ├─ domain/    # PURE, framework-free, unit-tested
│  │  ├─ sla.ts · ticket-status.ts · permissions.ts
│  │  ├─ troubleshooting.ts      # case completeness / resolve guard
│  │  ├─ account-requests.ts     # request type rules, approval, who may reset/unlock whom
│  │  ├─ account-status.ts       # login eligibility, lockout threshold
│  │  ├─ commands.ts             # static CMD/PowerShell command catalog (documentation only)
│  │  ├─ network.ts              # IPv4 / MAC validation & normalisation
│  │  ├─ kb-suggest.ts
│  │  └─ __tests__/
│  ├─ server/    # server-only: queries + Server Actions (auth → zod → rbac → tx + audit)
│  │  ├─ audit.ts · tickets/ · troubleshooting/ · assets/ · kb/ · users/ · account-requests/
│  │  ├─ dashboard/ · admin/
│  ├─ validation/   # Zod schemas per module
│  └─ components/
│     ├─ ui/ (shadcn) · motion/ · layout/ · shared/
│     └─ tickets/ · troubleshooting/ · assets/ · kb/ · users/ · dashboard/ · admin/
└─ vitest.config.ts · eslint.config.mjs · .prettierrc · tsconfig.json · next.config.ts · package.json
```

### 2.3 Main modules

| Module | Responsibility |
|---|---|
| **Tickets** | Incidents & service requests, SLA, assignment, status workflow, comments, timeline |
| **Troubleshooting** | One case per ticket: symptoms, ordered diagnostic steps (command + output + finding), root cause, solution; internal to IT staff |
| **Assets** | Hardware inventory + software installs; links to users, departments, tickets |
| **Knowledge Base** | Structured articles; linked to tickets; suggested on tickets; can be created from a case |
| **Users & Access** | Employee directory, account status, role changes, password reset / unlock / access request workflows (each backed by a ticket) |
| **Dashboard / Admin** | KPIs, SLA policy editor, departments, audit log viewer |
| **domain/** | Pure business rules → unit-tested, explainable in interviews |
| **server/** | Every mutation: **authenticate → validate (Zod) → authorize (`can()`) → domain rule → Prisma transaction (change + AuditLog) → revalidate** |

### 2.4 Data flow

```mermaid
flowchart LR
    B["Browser (client islands + Motion)"] -->|"GET page"| RSC["Server Component page"]
    RSC -->|"requireUser()"| AUTH["Auth.js session (JWT cookie)"]
    RSC --> Q["server/* queries"]
    B -->|"form submit"| SA["Server Action"]
    SA --> AUTH
    SA --> ZOD["Zod validation"]
    ZOD --> RBAC["domain/permissions can()"]
    RBAC --> DOM["domain rules: SLA, transitions, resolve guard, account rules"]
    DOM --> TX["Prisma transaction"]
    TX --> AUDIT["AuditLog row (same tx)"]
    Q --> PRISMA["Prisma Client"]
    TX --> PRISMA
    PRISMA --> NEON[("PostgreSQL on Neon")]
    SA -->|"revalidatePath + result"| B
```

### 2.5 End-to-end support workflow (what the app demonstrates)

```mermaid
sequenceDiagram
    actor E as Employee (USER)
    actor T as Technician
    actor A as Admin
    participant S as Service Desk app
    E->>S: Report issue (portal) — or T logs it on E's behalf (phone/walk-in)
    S->>S: Create ticket: kind, category, priority → SLA respondBy/dueAt
    T->>S: Assign to me (firstResponseAt set, OPEN→IN_PROGRESS)
    T->>S: Open troubleshooting case (symptoms, issue type)
    loop Diagnosis
        T->>S: Add step: command (CMD/PowerShell) + pasted output + finding
    end
    T->>S: Record root cause + solution, link KB article
    T->>S: Resolve (resolution note required; case must have root cause + solution)
    E->>S: Sees public resolution note (internal notes/case hidden)
    T->>S: Close ticket
    A->>S: Reviews audit log + dashboard (SLA met/breached)
```

Service requests follow the same lifecycle; **access requests** add an **approval** step (ADMIN approves/rejects) before fulfilment; **password reset / unlock** add an **identity-verification** step.

### 2.6 ERD (Revision 2)

```mermaid
erDiagram
    Department ||--o{ User : "has"
    Department ||--o{ Asset : "owns"
    User ||--o{ Ticket : "requests"
    User ||--o{ Ticket : "assigned to"
    User ||--o{ Comment : "writes"
    User ||--o{ Asset : "uses"
    User ||--o{ TroubleshootingCase : "responsible tech"
    User ||--o{ KbArticle : "authors"
    User ||--o{ AuditLog : "performs"
    User ||--o{ AccountRequest : "target user"
    Asset ||--o{ Ticket : "affected asset"
    Asset ||--o{ SoftwareInstall : "has installed"
    Ticket ||--o{ Comment : "has"
    Ticket ||--o| TroubleshootingCase : "documented by"
    Ticket ||--o| AccountRequest : "details"
    TroubleshootingCase ||--o{ DiagnosticStep : "contains"
    Ticket ||--o{ TicketKbLink : ""
    KbArticle ||--o{ TicketKbLink : ""
    TroubleshootingCase |o--o{ KbArticle : "source of"

    Department { string id PK
        string name UK }
    User { string id PK
        string name
        string email UK
        string passwordHash
        Role role
        string departmentId FK
        string jobTitle
        AccountStatus status "ACTIVE|DISABLED|LOCKED"
        boolean mustChangePassword
        int failedLoginCount
        datetime lockedAt
        datetime lastLoginAt
        datetime createdAt }
    Asset { string id PK
        string assetTag UK "IT-LAP-0001"
        string name
        AssetType type
        string manufacturer
        string model
        string serial UK
        string osName
        string osVersion
        string cpu
        int ramGb
        int storageGb
        string ipAddress
        string macAddress
        string assignedToId FK
        string departmentId FK
        string location
        datetime purchaseDate
        datetime warrantyEnd
        AssetStatus status "ACTIVE|UNDER_MAINTENANCE|RETIRED" }
    SoftwareInstall { string id PK
        string assetId FK
        string name
        string version
        datetime installedAt
        LicenseStatus licenseStatus
        string licenseNote "no keys stored" }
    Ticket { int id PK "INC-000123 / REQ-000123"
        string title
        string description
        TicketKind kind
        RequestType requestType "REQUEST only"
        Category category
        Priority priority
        TicketStatus status
        Channel channel "PORTAL|PHONE|EMAIL|WALK_IN"
        string requesterId FK
        string createdById FK
        string technicianId FK
        string assetId FK
        datetime createdAt
        datetime firstResponseAt
        datetime respondBy
        datetime dueAt
        datetime resolvedAt
        string resolutionNote }
    Comment { string id PK
        int ticketId FK
        string authorId FK
        string body
        boolean isInternal
        datetime createdAt }
    TroubleshootingCase { string id PK
        int ticketId FK "unique"
        string technicianId FK
        IssueType issueType
        string reportedIssue
        string symptoms
        string rootCause
        string solution
        string resolutionNotes
        datetime createdAt
        datetime solvedAt }
    DiagnosticStep { string id PK
        string caseId FK
        int order
        string action "what and why"
        Shell shell "CMD|POWERSHELL|NONE"
        string command
        string output "max 20k chars"
        StepResult result "PASS|FAIL|INFO"
        string finding
        string authorId FK
        datetime performedAt }
    KbArticle { string id PK
        string title
        Category category
        IssueType issueType
        string problem
        string symptoms
        string possibleCauses
        string diagnosticSteps "markdown"
        json commands "shell, command, purpose"
        string solution "markdown"
        string_array tags
        string sourceCaseId FK
        string createdById FK
        datetime updatedAt }
    TicketKbLink { int ticketId PK
        string articleId PK
        string linkedById FK
        datetime createdAt }
    AccountRequest { string id PK
        int ticketId FK "unique"
        AccountRequestType type "PASSWORD_RESET|ACCOUNT_UNLOCK|ACCESS_REQUEST"
        string targetUserId FK
        boolean identityVerified
        string verificationMethod
        string resource "ACCESS_REQUEST"
        AccessLevel accessLevel "READ|MODIFY|FULL"
        string justification
        ApprovalStatus approvalStatus "NOT_REQUIRED|PENDING|APPROVED|REJECTED"
        string decidedById FK
        datetime decidedAt
        datetime fulfilledAt }
    AuditLog { string id PK
        string userId FK
        string action
        string entity
        string entityId
        json metadata
        datetime createdAt }
    SlaPolicy { Priority priority PK
        int respondMinutes
        int resolveMinutes }
    LoginAttempt { string id PK
        string key "email+IP"
        boolean success
        datetime createdAt }
```

### 2.7 Schema changes vs Revision 1

| Model | Change | Reason |
|---|---|---|
| **Department** | **NEW** | Department on users and assets without free-text typos; filters & dashboard |
| **User** | + `departmentId`, `jobTitle`, `status`, `mustChangePassword`, `failedLoginCount`, `lockedAt`, `lastLoginAt` | Employee info, account status, lockout & password-reset workflows |
| **Asset** | + `assetTag` (unique), `manufacturer`, `model`, `osName`, `osVersion`, `cpu`, `ramGb`, `storageGb`, `departmentId`, `purchaseDate`; status `IN_REPAIR` → **`UNDER_MAINTENANCE`** | Realistic hardware inventory |
| **SoftwareInstall** | **NEW** | Basic software inventory + licence status (no licence keys stored) |
| **Ticket** | + `requestType` (`PASSWORD_RESET`, `ACCOUNT_UNLOCK`, `ACCESS_REQUEST`, `SOFTWARE_INSTALL`, `HARDWARE_REQUEST`, `OTHER`; only for REQUEST), `channel`, `createdById` | Clear Incident vs Request distinction; technicians log tickets on behalf of callers (a locked-out user can't use the portal) |
| **TroubleshootingCase**, **DiagnosticStep** | **NEW** | Troubleshooting module |
| **KbArticle** | `steps` replaced by `problem`, `possibleCauses`, `diagnosticSteps`, `commands` (JSON), `solution`; + `issueType`, `sourceCaseId`, `createdAt` | Structured troubleshooting articles |
| **TicketKbLink** | **NEW** (many-to-many) | Technicians link articles to tickets; KB shows related tickets/cases |
| **AccountRequest** | **NEW** (1:1 with Ticket) | Password reset / lockout / access request details, identity verification, approval |
| **LoginAttempt** | + `success` | Rate limiting + lockout counting |
| Enums | + `AccountStatus`, `RequestType`, `Channel`, `IssueType` (`IP_CONFIGURATION`, `DNS`, `DHCP`, `DEFAULT_GATEWAY`, `NETWORK_CONNECTIVITY`, `WINDOWS_PERFORMANCE`, `PRINTER`, `ACCOUNT_ACCESS`, `OTHER`), `Shell`, `StepResult`, `LicenseStatus` (`LICENSED`, `TRIAL`, `EXPIRED`, `FREE`, `UNLICENSED`), `AccountRequestType`, `AccessLevel`, `ApprovalStatus` | |

**Avoided duplication:** the ticket's `resolutionNote` stays the **user-facing** summary; the case's `rootCause`/`solution` are the **technical** record (resolve dialog pre-fills the note from the case). Account workflows are **tickets with an `AccountRequest` detail row**, not a parallel ticketing system. The timeline is still derived from `AuditLog` + comments + diagnostic steps. Commands are a **static catalog in code**, not a table.

Indexes: `Ticket(status)`, `Ticket(technicianId)`, `Ticket(requesterId)`, `Ticket(dueAt)`, `Comment(ticketId, createdAt)`, `DiagnosticStep(caseId, order)`, `AuditLog(entity, entityId)`, `AuditLog(createdAt)`, `Asset(warrantyEnd)`, `Asset(type, status)`, `User(status)`.

---

## 3. Roles & Permissions (Revision 2)

| Capability | USER | TECHNICIAN | ADMIN |
|---|:-:|:-:|:-:|
| Create ticket for self (portal) | ✅ | ✅ | ✅ |
| Create ticket **on behalf of** an employee (phone/email/walk-in) | — | ✅ | ✅ |
| View / comment own tickets | ✅ | ✅ | ✅ |
| View all tickets, internal notes, assign to self, change status/priority, link asset/KB | — | ✅ | ✅ |
| Assign to another technician | — | — | ✅ |
| Troubleshooting cases (create/edit steps, root cause, solution) | — | ✅ | ✅ |
| View assets | own only | ✅ | ✅ |
| Set asset status Active ↔ Under Maintenance, edit software inventory | — | ✅ | ✅ |
| Create/edit/retire assets | — | — | ✅ |
| KB read | ✅ | ✅ | ✅ |
| KB create/edit (incl. from case) / delete | — | ✅ / — | ✅ / ✅ |
| Employee directory (read) | — | ✅ | ✅ |
| **Unlock account / reset password** of **USER-role** accounts (identity verified) | — | ✅ | ✅ (any non-self account) |
| Create user, edit employee info, disable/enable, change role | — | — | ✅ |
| Approve/reject access requests | — | — | ✅ |
| SLA policies, departments, audit log viewer | — | — | ✅ |
| Dashboard | — | ✅ | ✅ (+ recent audit) |

Rationale: L1 technicians handle resets/unlocks in real service desks (least privilege: only for standard users); privilege changes and access approvals require an admin/approver (separation of duties).

---

## 4. Features → Phases

| # | Feature | Phase |
|---|---|---|
| F1 | Setup, health check, motion foundation | 0 |
| F2 | Full schema + modular idempotent seed (base data) | 1A |
| F3 | Domain rules + unit tests | 1B |
| F4 | Auth, account-status-aware login, lockout, forced password change, app shell, audit helper | 1C |
| F5 | Ticket list + create (Incident vs Request, channel, on-behalf-of) | 2A |
| F6 | Ticket detail, comments, workflow, assignment, asset link | 2B |
| F7 | **Troubleshooting module** + command catalog + resolve guard | 2C |
| F8 | **Enhanced assets** + software inventory | 3A |
| F9 | **Structured KB**, ticket links, suggestions, create-from-case | 3B |
| F10 | **Users & access management** + account request workflows | 3C |
| F11 | **Dashboard** (expanded metrics) | 4A |
| F12 | Admin: SLA editor, departments, audit viewer | 4B |
| F13 | Polish, a11y, motion QA, security review | 5A |
| F14 | **Portfolio documentation** (README + docs/ + screenshots) | 5B |
| F15 | Deploy to Vercel + Neon | 5C |

### 4.1 Feature dependencies

```mermaid
flowchart TD
    P0["0 Setup"] --> P1A["1A Schema + base seed"]
    P1A --> P1B["1B Domain rules + tests"]
    P1B --> P1C["1C Auth + shell + audit"]
    P1C --> P2A["2A Tickets list/create"]
    P2A --> P2B["2B Ticket detail + workflow"]
    P2B --> P2C["2C Troubleshooting"]
    P2B --> P3A["3A Assets + software"]
    P2C --> P3B["3B Structured KB"]
    P2A --> P3C["3C Users + account requests"]
    P1C --> P3C
    P2C --> P4A["4A Dashboard"]
    P3A --> P4A
    P3B --> P4A
    P3C --> P4A
    P1C --> P4B["4B Admin: SLA, departments, audit"]
    P4A --> P5A["5A Polish + QA"]
    P4B --> P5A
    P5A --> P5B["5B Documentation"]
    P5B --> P5C["5C Deploy"]
```

---

## 5. Phase-by-Phase Roadmap

**Checkpoint rule:** I stop at the end of **every sub-phase**, run lint/typecheck/tests/app, tick this file, report what changed + how to verify, and wait for **"continue"**.

**Seed strategy:** `prisma/seed/` is modular and idempotent. *(Deviation 2026-12-07: instead of upserts, `npm run seed` resets demo data — truncate + restart identities, then deterministic inserts — giving stable ticket numbers; guarded against `VERCEL_ENV=production`.)* Each phase adds its own seed module, so `npm run seed` always reflects the features built so far.

Common verification (PowerShell, project root):

```powershell
npm run lint; npm run typecheck; npm test
npm run dev        # http://localhost:3000
```

---

### Phase 0 — Setup & foundations

**Goal:** running Next.js app connected to Neon, tooling and motion layer in place.

- [x] `git init`, commit `PLAN.md` *(done — `7acf8c0`)*
- [x] `.env` with Neon pooled `DATABASE_URL` + direct `DIRECT_URL` *(created, gitignored)*
- [x] Scaffold with `npx create-next-app@latest` (TS, App Router, Tailwind, ESLint, `src/`, `@/*`) into a temp subfolder, move files in, merge `.gitignore`
- [x] TS `strict` + `noUncheckedIndexedAccess`; Prettier + `prettier-plugin-tailwindcss` + `eslint-config-prettier`; scripts `lint`, `format`, `typecheck`, `test`
- [x] Vitest config + placeholder test
- [x] Prisma init; `.env.example` (`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `ACCOUNT_LOCKOUT_ENABLED`); minimal first migration (`SlaPolicy`)
- [x] `src/lib/db.ts` Prisma singleton; `GET /api/health` → 200 `{status:"ok",db:"up"}` / 503 without stack traces
- [x] Install `motion`; `components/motion/{config,variants,MotionProvider,FadeIn}` with `LazyMotion` + `MotionConfig reducedMotion="user"`
- [x] Basic home page

**Deps:** scaffold deps, `@prisma/client`, `motion` · dev: `prisma`, `prettier`, `prettier-plugin-tailwindcss`, `eslint-config-prettier`, `vitest`, `tsx`
**Done when:** home page renders; `/api/health` → `db: "up"`; lint/typecheck/test pass.
**Verify:** `npm install; npx prisma migrate status; npm run dev` → http://localhost:3000 and http://localhost:3000/api/health
**Commits:** `chore: scaffold next.js app` · `chore: configure prettier, eslint and vitest` · `feat(db): init prisma with neon` · `feat(api): add health check` · `feat(ui): add motion provider with reduced-motion support`
**Risks:** spaces in project path; Neon cold start; Prisma 7 may need `prisma.config.ts` + driver adapter.
**Effort:** 2–3 h

---

### Phase 1A — Data model & base seed

**Goal:** complete Revision-2 schema and base seed data.

- [ ] All enums and models from §2.6, relations, indexes; migration `init_schema`
- [ ] Seed modules: `sla` (defaults CRITICAL 60/240, HIGH 240/480, MEDIUM 480/1440, LOW 1440/4320), `departments` (IT, Finance, HR, Sales, Operations, Management), `users` (1 admin, 2 technicians, 5 employees — fake names, `@example.com`, job titles, departments, one LOCKED and one DISABLED account for demos), `assets` (~25 with tags, specs, OS, private IPs `10.10.x.x`/`192.168.x.x`, MACs, departments, purchase/warranty dates incl. expiring ≤ 30 days, some UNDER_MAINTENANCE/RETIRED, 2–5 software installs on computers), `tickets` (~40 across kinds/request types/categories/priorities/statuses/channels, some breached & at-risk, comments, matching audit rows)
- [ ] Scripts: `seed`, `db:migrate`, `db:reset`, `db:studio`; `postinstall: prisma generate`
- [ ] `domain/sla.ts#computeDeadlines` written here (needed by seed); tested in 1B

**Deps:** `bcryptjs`
**Done when:** `npm run seed` twice → identical counts; Prisma Studio shows data.
**Verify:** `npx prisma migrate dev; npm run seed; npm run seed; npx prisma studio`
**Commits:** `feat(db): add full schema and init migration` · `feat(db): add modular idempotent seed for users, departments, assets and tickets`
**Effort:** 4–5 h

---

### Phase 1B — Domain logic & unit tests

**Goal:** all business rules as pure, tested functions.

- [ ] `sla.ts`: `computeDeadlines`, `getSlaState` (On track / At risk <25% left / Breached; resolved → Met/Breached), `isResponseBreached`
- [ ] `ticket-status.ts`: transitions `OPEN→IN_PROGRESS`, `IN_PROGRESS↔ON_HOLD`, `IN_PROGRESS→RESOLVED`, `RESOLVED→CLOSED`, `RESOLVED→IN_PROGRESS`; RESOLVED requires `resolutionNote`
- [ ] `troubleshooting.ts`: `canResolveWithCase(case)` — if a case exists it must have ≥1 step, `rootCause` and `solution`
- [ ] `account-status.ts`: `canLogin(status)`, `shouldLock(failedCount, threshold=5)`
- [ ] `account-requests.ts`: identity must be verified before reset/unlock; access requests must be APPROVED before fulfilment; TECH may act only on USER-role targets; nobody acts on own account; request type ↔ ticket kind consistency (lockout = INCIDENT, reset/access = REQUEST)
- [ ] `permissions.ts`: `can(user, action, resource?)` implementing §3
- [ ] `network.ts`: IPv4 (incl. private-range helper) and MAC validation/normalisation
- [ ] Tests for all of the above (boundaries, every valid/invalid transition, full RBAC matrix)

**Done when:** `npm test` green; `domain/` coverage ≥ 90% (`npm run test:coverage`).
**Commits:** `feat(domain): sla, status transitions and resolve guard` · `feat(domain): account status and account request rules` · `feat(domain): rbac policy and network validators` · `test(domain): cover business rules`
**Effort:** 3–4 h

---

### Phase 1C — Auth, account status, guards, app shell

**Goal:** secure login respecting account status, plus the authenticated layout.

- [ ] Auth.js v5 Credentials (Zod, `bcrypt.compare`), JWT with `id`, `role`, `mustChangePassword`; typed session
- [ ] Login blocked for `DISABLED`/`LOCKED` with clear but non-enumerating messages
- [ ] Rate limit 5 failures / 15 min per email+IP (`LoginAttempt`); **auto-lock** after 5 consecutive failures when `ACCOUNT_LOCKOUT_ENABLED=true` (sets `LOCKED`, `lockedAt`, audit `ACCOUNT_LOCKED`)
- [ ] `mustChangePassword` → forced redirect to `/change-password` (used after admin/tech reset)
- [ ] `lib/session.ts` guards; middleware/proxy coarse redirect; `lib/errors.ts`; `server/audit.ts` (`LOGIN_SUCCESS`, `LOGIN_FAILED`, `PASSWORD_CHANGED`)
- [ ] `/login`, logout, app shell with role-based nav (Dashboard, Tickets, Troubleshooting, Assets, KB, Users, Admin), `template.tsx` page transition, motion toaster

**Deps:** `next-auth@beta`, `zod`, shadcn init (`npx shadcn@latest init`) + its local deps
**Done when:** each role logs in; locked/disabled seed accounts can't; 5 bad passwords lock a test account (flag on); forced password change works; USER can't open `/dashboard`, `/users`, `/admin/*`.
**Commits:** `feat(auth): credentials login with roles and account status` · `feat(auth): rate limiting, lockout and forced password change` · `feat(core): guards, errors and audit helper` · `feat(ui): app shell, navigation and toasts`
**Risks:** Auth.js v5 beta → fallback `jose` signed cookie (only if blocking, explained first).
**Effort:** 4–5 h

---

### Phase 2A — Tickets: list & create

**Goal:** browse and create tickets; Incident vs Request clearly distinguished.

- [ ] List with filters (status, kind, request type, category, priority, assignee incl. unassigned/me, SLA state, channel), search (title/description/`INC-123`), 20/page, URL search params; USER scoped to own tickets
- [ ] Create form with **kind switch**: *Incident* ("something is broken": affected asset, symptoms in description) vs *Service Request* (request type: software install, hardware request, access, password reset, other)
- [ ] TECH/ADMIN: **create on behalf of** an employee + channel (PHONE/EMAIL/WALK_IN); portal tickets = PORTAL
- [ ] SLA deadlines from `SlaPolicy`; `TICKET_CREATED` audit in same tx; `dir="auto"` on user content
- [ ] Motion: list stagger (first page), AnimatePresence + layout on filter change, animated badges (Breached pulse), form error collapse, success check
- [ ] Loading skeleton, empty and error states

**Done when:** visibility rules hold; filters/search/pagination work; deadlines correct; on-behalf tickets show requester ≠ creator.
**Commits:** `feat(tickets): list with filters, search and pagination` · `feat(tickets): create incidents and service requests with sla` · `feat(ui): animate ticket list and badges`
**Effort:** 5–6 h

---

### Phase 2B — Tickets: detail & workflow

**Goal:** full ticket lifecycle with business rules and audit.

- [ ] Detail: header (ID, kind/request type, badges, requester, creator/channel, assignee, asset, deadlines), description, timeline (comments + audit events; internal items filtered server-side for USER)
- [ ] Actions: `addComment` (public/internal; first public TECH/ADMIN reply sets `firstResponseAt`), `assignToMe` / `assignTo` (ADMIN), `changeStatus` (transition rules; resolve dialog with required note), `changePriority` (recompute SLA, audited old→new), `linkAsset`
- [ ] Placeholders for Troubleshooting (2C), KB links & suggestions (3B), Account request panel (3C)
- [ ] `notFound()` for missing **or unauthorized** tickets
- [ ] Motion: timeline items animate in, modal/dropdown animations, toasts, hover/tap feedback

**Done when:** full lifecycle incl. reopen works; invalid transitions rejected server-side; USER never receives internal content in the payload; every change audited.
**Commits:** `feat(tickets): detail page and timeline` · `feat(tickets): comments and internal notes` · `feat(tickets): assignment, status and priority workflow` · `feat(tickets): link assets`
**Effort:** 5–6 h

---

### Phase 2C — Troubleshooting module *(NEW)*

**Goal:** technicians document real diagnostics as evidence linked to tickets.

- [ ] `domain/commands.ts` **static catalog** (documentation only, never executed): CMD — `ipconfig /all`, `ipconfig /release`, `ipconfig /renew`, `ipconfig /flushdns`, `ipconfig /displaydns`, `ping`, `tracert`, `pathping`, `nslookup`, `arp -a`, `route print`, `netstat -ano`, `netsh wlan show interfaces`, `sfc /scannow`, `DISM /Online /Cleanup-Image /RestoreHealth`, `chkdsk`, `tasklist`, `gpupdate /force`, `gpresult /r`, `whoami /groups`; PowerShell — `Test-NetConnection`, `Resolve-DnsName`, `Get-NetIPConfiguration`, `Get-NetAdapter`, `Get-Printer`, `Get-Service Spooler`, `Restart-Service Spooler`, `Get-Process | Sort-Object CPU -Descending`. Each: shell, syntax, purpose, "what to look for", related issue types
- [ ] Ticket detail → **Troubleshooting panel** (TECH/ADMIN only): start case (issue type, reported issue, symptoms; responsible technician = assignee by default)
- [ ] Diagnostic steps: ordered list; add/edit/delete/reorder; command picker from catalog **or** free text; shell; pasted output (plain text, ≤ 20,000 chars, rendered escaped in `<pre>` with monospace + copy button); result PASS/FAIL/INFO; finding
- [ ] Root cause, solution, resolution notes; "mark solved"
- [ ] **Resolve guard:** resolving a ticket with a case requires steps + root cause + solution; resolve dialog pre-fills user-facing note from case solution
- [ ] Steps and case events appear in the ticket timeline (internal only); all changes audited
- [ ] `/troubleshooting` list: filter by issue type, technician, solved/open; search symptoms/root cause; case detail page
- [ ] Seed module `troubleshooting.ts`: **8 realistic cases** with plausible command outputs — IP configuration (static IP wrong subnet), DNS failure, DHCP/APIPA 169.254.x.x, default gateway unreachable, network connectivity (cable/switch port), slow Windows (disk 100%, `sfc`/`DISM`), printer offline (IP changed / spooler), user account access (locked + stale credentials)
- [ ] Motion: steps animate in/reorder with `layout`, output panel collapse

**Done when:** a technician documents a full case from a ticket; USER sees none of it; resolve is blocked until case is complete; 8 seeded cases browse cleanly.
**Verify:** as `tech1` open a seeded NETWORK incident → Start case → add `ipconfig /all` step with pasted output → try Resolve (blocked) → add root cause + solution → Resolve. As `user1` view the same ticket.
**Commits:** `feat(troubleshooting): command catalog` · `feat(troubleshooting): cases and diagnostic steps on tickets` · `feat(troubleshooting): resolve guard and timeline integration` · `feat(troubleshooting): case list and seeded scenarios`
**Effort:** 6–8 h

---

### Phase 3A — Enhanced assets & software inventory

**Goal:** realistic hardware + basic software inventory.

- [ ] List: search (tag, name, serial, IP, MAC, assigned user), filters (type, status, department, location, warranty expiring/expired), pagination; USER sees only own assets (read-only)
- [ ] Create/edit (ADMIN): all §2.6 fields; Zod with `network.ts` validators; unique tag/serial handled gracefully; type-aware form (CPU/RAM/storage/OS hidden for printers/network gear)
- [ ] TECH: status Active ↔ Under Maintenance; software inventory add/edit/remove (name, version, install date, licence status, licence note — **no licence keys**)
- [ ] Detail: specs, OS, network, assignment (user + department), purchase/warranty with "expiring ≤ 30 days"/"expired" badges, software table, **ticket history**, **change history** (from AuditLog)
- [ ] Retire rule: linked to tickets → `RETIRED` (soft); otherwise hard delete; audited
- [ ] Motion: list/grid stagger + layout, card hover, form collapse + success check

**Done when:** ADMIN full CRUD, TECH maintenance + software, USER read-own; asset ↔ user ↔ ticket relationships visible both ways.
**Commits:** `feat(assets): list, search and filters` · `feat(assets): create/edit with hardware specs and validation` · `feat(assets): software inventory` · `feat(assets): detail with ticket and change history`
**Effort:** 5–6 h

---

### Phase 3B — Structured troubleshooting knowledge base

**Goal:** structured articles connected to tickets and cases.

- [ ] List + search (title, problem, symptoms, tags), filters (category, issue type)
- [ ] Article page sections: Problem · Symptoms · Possible causes · Diagnostic steps (markdown) · Commands used (table: shell, command, purpose — from catalog or custom) · Solution (step-by-step markdown) · Tags · **Related tickets** · **Related troubleshooting cases** · source case link
- [ ] Editor (TECH/ADMIN) with markdown preview; delete ADMIN; audited
- [ ] **Link article to ticket** (TECH/ADMIN) from ticket detail; unlink
- [ ] **Suggested articles** on ticket detail: issue type (if case) > category > keyword overlap (`domain/kb-suggest.ts` + tests); top 3; one-click "link"
- [ ] **Create article from case** — pre-fills problem/symptoms/causes/steps/commands/solution from a solved case
- [ ] Seed module `kb.ts`: **exactly 12 articles** — DHCP failure (169.254.x.x / APIPA), DNS resolution failure, IP address conflict, default gateway unreachable, Wi-Fi connected but no internet, slow internet diagnosis, slow Windows performance, network printer offline or not found (incl. stuck print spooler), account locked out repeatedly, shared folder access denied (permissions / SMB 445), RDP connection fails, duplex mismatch / CRC errors *(printer + spooler merged; exact titles in PHASES.md)*
- [ ] Motion: card grid stagger + layout on search, preview tab crossfade

**Done when:** searching "169.254" finds the DHCP article; a DNS case suggests the DNS article first; `<script>` in markdown renders inert; KB ↔ ticket ↔ case links navigable.
**Deps:** `react-markdown`, `remark-gfm`, `rehype-sanitize`
**Commits:** `feat(kb): structured articles, list and search` · `feat(kb): editor with sanitized markdown` · `feat(kb): link articles to tickets and suggestions` · `feat(kb): create article from troubleshooting case` · `feat(kb): seed troubleshooting articles`
**Effort:** 5–6 h

---

### Phase 3C — Users & access management *(NEW, absorbs Rev-1 admin user management)*

**Goal:** simulate IT account administration on the app's own user directory.

- [ ] **Employee directory** (TECH read, ADMIN manage): search/filter by department, role, status; profile page (info, department, job title, status, assigned assets, tickets, account requests, account history from AuditLog)
- [ ] ADMIN: create user (temp password + `mustChangePassword`), edit employee info, **disable/enable**, **change role** (no self-demotion, never remove the last admin)
- [ ] **Account requests** — each is a ticket (category ACCOUNT) + `AccountRequest` row, created by the employee (portal) or by a technician on their behalf:
  - [ ] **Password reset request** (REQUEST): tech records **identity verification** (method e.g. "callback to registered phone", "employee ID + manager confirmation") → "Reset password" generates a one-time temp password shown once, sets `mustChangePassword`
  - [ ] **Account lockout incident** (INCIDENT): records lock time & suspected cause (e.g. stale saved credentials on phone) → identity verification → "Unlock account" (status ACTIVE, counter reset); links to troubleshooting case if diagnosed
  - [ ] **Access request** (REQUEST): resource (e.g. `\\fs01\Finance`, VPN, CRM), access level READ/MODIFY/FULL, justification → **ADMIN approve/reject** → tech marks **fulfilled** (documented; no real system is changed) → resolve
- [ ] Rules enforced via `domain/account-requests.ts` and audited (`PASSWORD_RESET`, `ACCOUNT_UNLOCKED`, `ACCOUNT_DISABLED`, `ROLE_CHANGED`, `ACCESS_APPROVED`, …)
- [ ] Ticket detail shows the **Account request panel** with the correct next action for the current role
- [ ] Seed module `account-requests.ts`: a few of each type in different states
- [ ] Motion: side panel for create user, status badge transitions, temp-password reveal

**Done when:** each account workflow runs end-to-end with the right role gates; temp password works and forces change at login; unlock lets the locked seed user log in again.
**Verify:** as `tech1` log a phone ticket for the locked user → verify identity → Unlock → log in as that user. As `user2` request Finance folder access → as `admin` approve → as `tech1` fulfil and resolve.
**Commits:** `feat(users): employee directory and profiles` · `feat(users): admin user management, roles and account status` · `feat(access): password reset and account unlock workflows` · `feat(access): access requests with approval`
**Effort:** 6–8 h

---

### Phase 4A — Operational dashboard

**Goal:** focused IT support KPIs for TECH/ADMIN.

- [ ] KPI cards (count-up): total tickets, open, pending (ON_HOLD), resolved (incl. closed), SLA breaches, average resolution time (last 30 days)
- [ ] Tickets by **priority** and by **category** (animated bars, no chart lib)
- [ ] **Asset distribution** by type and by status
- [ ] **Technician workload** (open / resolved per tech)
- [ ] Warranty expiring ≤ 30 days; recent audit entries (ADMIN) / my recent activity (TECH)
- [ ] `groupBy`/`count`/`aggregate` in parallel; `loading.tsx` shimmer skeleton; bars `whileInView once`

**Done when:** numbers match filtered lists (e.g. breaches = `/tickets?sla=BREACHED`); reduced motion shows final values instantly.
**Commits:** `feat(dashboard): kpi queries and cards` · `feat(dashboard): priority, category, asset and workload widgets` · `feat(ui): animate dashboard`
**Effort:** 4–5 h

---

### Phase 4B — Admin: SLA, departments, audit log

- [ ] SLA policy editor (positive ints, respond ≤ resolve; applies to new tickets & later priority changes); audited old→new
- [ ] Departments: list/add/rename (no delete if in use)
- [ ] Audit log viewer: filters (user, action, entity, date range), pagination, collapsible metadata
- [ ] All pages & actions `requireRole("ADMIN")`

**Done when:** changes reflected in new tickets and in the audit viewer; TECH/USER blocked on pages and actions.
**Commits:** `feat(admin): sla policy editor` · `feat(admin): departments` · `feat(admin): audit log viewer`
**Effort:** 3 h

---

### Phase 5A — Polish, QA & security review

- [ ] Motion QA (reduced motion, ≤ 0.5s except count-up, transform/opacity only, stagger first page only)
- [ ] Mobile QA (375px, 4× CPU throttle), Lighthouse CLS ≈ 0
- [ ] Accessibility: labels, focus, keyboard dialogs/menus, contrast, `aria-live` toasts
- [ ] Arabic content check (`dir="auto"`), loading/empty/error/not-found everywhere
- [ ] Security review: every action guarded, inputs Zod-validated, no `dangerouslySetInnerHTML`, command outputs rendered as text, no secrets committed, security headers
- [ ] `npm run build` clean

**Effort:** 4–5 h · **Commits:** `fix(ui): motion, accessibility and responsive polish` · `chore(security): headers and review fixes`

---

### Phase 5B — Portfolio documentation *(expanded)*

- [ ] **README.md**: overview & objectives, feature list, architecture diagram, ERD, tech decisions, setup & installation (PowerShell), **environment variables table**, demo accounts, testing, deployment, screenshots gallery, links to docs
- [ ] `docs/architecture.md` — architecture, request pipeline, ERD, folder structure
- [ ] `docs/ticket-lifecycle.md` — Incident vs Request, statuses & transitions diagram, SLA rules, escalation/assignment, audit
- [ ] `docs/troubleshooting-scenarios.md` — the 8 scenarios: symptoms → commands → expected output → root cause → fix
- [ ] `docs/asset-management.md` — asset lifecycle (procure → assign → maintain → retire), software inventory, warranty tracking
- [ ] `docs/account-management.md` — password reset, lockout, access request workflows; identity verification; separation of duties; explicit "not AD-integrated" note
- [ ] `docs/it-support-concepts.md` — **IT support concepts demonstrated** (ITIL incident/request, SLA, prioritisation, first response, escalation, root cause vs workaround, CMDB/asset mgmt, least privilege, audit trail, knowledge-centered support, OSI-based troubleshooting)
- [ ] `docs/interview-guide.md` — likely interview questions with answers (e.g. "walk me through a ticket", "how do you troubleshoot a 169.254 address?", "how is SLA computed?", "how did you enforce permissions?") + key design decisions
- [ ] `docs/active-directory-labs.md` — template for your separate AD practice (lab setup, OU/user/group tasks, GPO, screenshots) — clearly separate from the app
- [ ] Screenshots (captured by me from the running app or by you) in `docs/screenshots/`

**Effort:** 4–6 h · **Commits:** `docs: readme` · `docs: architecture, lifecycle and workflows` · `docs: troubleshooting scenarios and interview guide`

---

### Phase 5C — Deploy (Vercel + Neon)

- [ ] Push to GitHub (you create the empty repo; I give the commands)
- [ ] Neon production branch; Vercel import via dashboard; env vars `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST`, `ACCOUNT_LOCKOUT_ENABLED=false` (so visitors can't lock demo accounts)
- [ ] Build: `prisma migrate deploy && next build`; seed production once from local
- [ ] Smoke test: each role login, create incident, troubleshooting case, KB link, resolve/close, password reset flow, access approval, dashboard, audit, `/api/health`
- [ ] Live URL + demo accounts in README; tick PLAN.md

**Effort:** 1–2 h · **Commits:** `chore(deploy): vercel build with prisma migrations` · `docs: add live demo link`

---

### Effort summary

| Phase | Rev 1 | Rev 2 |
|---|---|---|
| 0 Setup | 2–3 h | 2–3 h |
| 1A Schema + seed | 3–4 h | 4–5 h |
| 1B Domain + tests | 2–3 h | 3–4 h |
| 1C Auth + shell | 3–4 h | 4–5 h |
| 2A Tickets list/create | 4–5 h | 5–6 h |
| 2B Ticket workflow | 5–6 h | 5–6 h |
| 2C Troubleshooting | — | 6–8 h |
| 3A Assets | 3–4 h | 5–6 h |
| 3B KB | 3–4 h | 5–6 h |
| 3C Users & access | (in 4B) | 6–8 h |
| 4A Dashboard | 3 h | 4–5 h |
| 4B Admin | 3–4 h | 3 h |
| 5A Polish | 3–4 h | 4–5 h |
| 5B Docs | (in 5A) | 4–6 h |
| 5C Deploy | 1–2 h | 1–2 h |
| **Total** | **~35–45 h** | **~61–78 h** |

---

## 6. Key Technical Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Next.js App Router full-stack | One codebase/deploy; Server Components keep data on the server. |
| D2 | PostgreSQL (Neon) | Relational constraints, enums, arrays, JSON — fits the domain; free hosting that pairs with Vercel. |
| D3 | Prisma | Typed, parameterized queries; versioned migrations. |
| D4 | Pooled `DATABASE_URL` + direct `DIRECT_URL` | Serverless runtime needs pooling; migrations need a direct connection. |
| D5 | Auth.js Credentials + JWT | Spec requires credentials; no session table; works on serverless. |
| D6 | `bcryptjs` | No native build tools on Windows/Vercel. |
| D7 | Server Actions for mutations | Less boilerplate, same-origin protection, progressive forms. |
| D8 | Pure `can()` policy + guards in every action/page | Single, testable authorization source; middleware is not the security boundary. |
| D9 | DB-backed rate limit & lockout counter | In-memory counters don't work across serverless instances. |
| D10 | Audit row in the same transaction as the change | No change without an audit trail. |
| D11 | Timeline derived from AuditLog + comments + steps | No duplicate event table. |
| D12 | Ticket IDs `INC-000123` / `REQ-000123` | How real service desks reference tickets. |
| D13 | Pure `src/domain` modules | Fast unit tests; easy to explain. |
| D14 | SLA in 24/7 calendar minutes, no pause on hold | Simplest correct reading; business hours noted as extension. |
| D15 | Filters in URL search params | Server-rendered, shareable, back-button friendly. |
| D16 | Motion with `LazyMotion` + `m.*` | Official package, small initial bundle. |
| D17 | `MotionConfig reducedMotion="user"` + central config | Global accessibility + consistent timing. |
| D18 | Animations in tiny client wrappers | Pages stay Server Components. |
| D19 | No chart library | A few bar charts don't justify a dependency. |
| D20 | shadcn/ui primitives, overlays/toasts animated by Motion | Accessible Radix behaviour, one animation system. |
| D21 | `react-markdown` + `rehype-sanitize` | No raw HTML injection. |
| D22 | UTC storage, `Africa/Cairo` display | Correct storage, local display. |
| **D23** | **Commands = static catalog + pasted output text; never executed** | Documentation/evidence only — executing commands from a web app would be a remote-code-execution risk. |
| **D24** | **Troubleshooting case 1:1 with ticket, steps 1:N** | Each investigation belongs to a ticket; reopened tickets continue the same case. |
| **D25** | **Account workflows = Ticket + `AccountRequest` detail** | Reuses SLA, assignment, timeline, audit instead of a parallel system. |
| **D26** | **Temp passwords shown once, never stored in plain text or logs** | Mirrors real reset practice; audit records *that* a reset happened, not the password. |
| **D27** | **Lockout behind `ACCOUNT_LOCKOUT_ENABLED`** | Real lockout locally; disabled on the public demo so visitors can't lock demo accounts. |
| **D28** | **`Department` table instead of free text** | Clean filters/reporting; tiny cost. |
| **D29** | **Software inventory without licence keys** | Licence keys are secrets; status + note is enough for a portfolio. |

---

## 7. Assumptions

1. `firstResponseAt` = first **public** TECH/ADMIN comment or first assignment.
2. Assigning an OPEN ticket auto-moves it to IN_PROGRESS.
3. TECH assigns only to self; ADMIN assigns anyone; unassign = ADMIN.
4. USER can't change status/priority or close; no auto-close job.
5. Priority change recomputes deadlines from `createdAt`; SLA edits affect new tickets/later changes only.
6. Resolved tickets show **Met**/**Breached**; open tickets show On track / At risk / Breached.
7. At risk = < 25% of `(dueAt − createdAt)` remaining.
8. Users are never deleted (disable instead); KB delete = ADMIN (hard, audited).
9. A troubleshooting case is **optional** per ticket (many service requests don't need one) but, once started, must be complete before resolving.
10. Troubleshooting cases and diagnostic output are **internal** (TECH/ADMIN only); the employee sees the resolution note.
11. Comments are plain text; KB diagnostic steps/solution are markdown; command output is plain text.
12. Pagination 20/page; stagger only on first page.
13. "Pending" on the dashboard = `ON_HOLD`.
14. Access-request fulfilment is **documented**, not executed against any real system.

---

## 8. Risks & Open Questions

### Risks
| Risk | Mitigation |
|---|---|
| Scope grew ~70% | Strict sub-phase checkpoints; optional extras listed separately, not built unless approved |
| Auth.js v5 beta | Pin version; `jose` fallback only if blocking |
| Prisma / Next.js major-version changes (`prisma.config.ts`, `proxy.ts`) | Follow installed version, log deviation |
| Neon cold starts / limits | Pooled URL, Prisma singleton |
| Large pasted command outputs | 20k-char limit, collapsed by default |
| Sensitive data in pasted outputs | UI hint to redact; fake data only in seed |
| Public demo data altered by visitors | Re-seed instructions; lockout disabled in production |
| DB password was shared in chat | Rotate it in Neon (Roles → Reset password) before deployment and update `.env` |

### Open questions — resolved 2026-12-07
1. **Lockout:** ✅ yes — auto-lock after 5 failures behind `ACCOUNT_LOCKOUT_ENABLED` (false on public deploys).
2. **Technician permissions:** ✅ yes — TECH resets/unlocks USER-role accounts; role changes, disabling, access approvals ADMIN-only.
3. **Impact × Urgency matrix:** ✅ yes — as the very last optional item (PHASES.md P2-6).
4. *(Pending confirmation)* Placement of 4B (SLA editor + audit viewer), 5A, 5B (README), 5C as "MVP release" right after 4A.

### Installs
All local (`npm install` in this folder); `npx` tools run temporarily. **No global installs.** I'll list each phase's packages before installing.

---

## 9. Definition of Done

- [ ] PLAN.md approved and reflects final state (all phases ticked)
- [ ] `npm install`, `npm run dev`, `npm run seed` work; tests pass; lint clean
- [ ] All three roles complete their workflows, incl. the end-to-end support workflow (§2.5), troubleshooting cases and account requests; permissions enforced server-side
- [ ] SLA states and breaches visible on lists and dashboard
- [ ] Animations consistent, subtle, reduced-motion aware, no mobile jank
- [ ] README + `docs/` complete with screenshots; app deployed with working demo logins

---

## 10. Changelog / Deviations

| Date | Phase | Note |
|---|---|---|
| 2026-12-06 | plan | Revision 1 created and committed (`7acf8c0`) |
| 2026-12-06 | 0 (prep) | `.env` created with Neon URLs (gitignored via a temporary `.gitignore`); no packages installed, no app code |
| 2026-12-09 | 0 | Completed Phase 0. Deviations: Prisma 7.10.1 uses `prisma7.config.ts` (stripping `channel_binding=require` for the Windows schema engine), `@prisma/adapter-pg` + `pg` + `dotenv`, and generated client in `src/generated/prisma` (gitignored). Next.js 16.5.0 enables `cacheComponents: true`, so `export const dynamic = "force-dynamic"` was omitted from `/api/health`. Vitest config uses `.mts` (`vitest.config.mts`) for native ESM loading. `@types/node` upgraded to `^24` to match Node 24 and Vitest 5. |
| 2026-12-07 | plan | **Decisions + PHASES.md:** built from scratch; Q1–Q3 yes (Q3 last); MVP cut line (see status header); new **2D preview deploy** after 2C; KB fixed to 12 titles (printer + spooler merged); README must state SLA clock not paused on hold; **schema now grows per phase** (`SoftwareInstall` → P2-3, `AccountRequest` → P2-2, impact/urgency → P2-6); **forced password change moved 1C → P2-1**; **account-request rules moved 1B → P2-2**; 3C split into P2-1 (user admin) + P2-2 (account requests); directory + departments CRUD → P2-4; extended docs → P2-5; seed = reset-style; estimate now ~70–89 h (MVP ~42–53 h) |
| 2026-12-07 | plan | **Revision 2:** + Troubleshooting module (2C), enhanced assets & software inventory (3A), structured KB with ticket/case links and create-from-case (3B), Users & access management with account requests (3C, absorbs Rev-1 user admin from 4B), expanded dashboard (4A), departments in admin (4B), documentation split into its own phase (5B); schema changes in §2.7; RBAC matrix §3; dependency graph §4.1; estimate 35–45 h → 61–78 h |
