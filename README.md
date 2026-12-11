# IT Service Desk — Ticketing, Troubleshooting, Asset Inventory & Knowledge Base

A portfolio-grade internal **IT Service Desk & Technical Support operations platform** built with **Next.js 16 (App Router, TypeScript strict)**, **PostgreSQL on Neon**, **Prisma ORM 7**, **Auth.js v5**, **Zod**, **Tailwind CSS**, **Framer Motion**, and **Vitest**.

Designed to demonstrate practical **Junior IT Support / Help Desk (L1/L2) / Technical Support / IT Support & Development Engineer** competencies: ITIL Incident vs. Service Request classification, SLA response & resolution tracking, structured Windows/network troubleshooting documentation, hardware asset lifecycle management, knowledge-centered support playbooks, least-privilege RBAC, and transactional audit logging.

---

## Table of Contents

1. [Project Objectives & IT Support Concepts](#1-project-objectives--it-support-concepts)
2. [Main Application Features](#2-main-application-features)
3. [System Architecture & ERD](#3-system-architecture--erd)
4. [Ticket Lifecycle & SLA Rules](#4-ticket-lifecycle--sla-rules)
5. [Key Technical Decisions](#5-key-technical-decisions)
6. [Demo Accounts](#6-demo-accounts)
7. [Local Setup & Installation (Windows PowerShell)](#7-local-setup--installation-windows-powershell)
8. [Environment Variables Reference](#8-environment-variables-reference)
9. [Testing & Quality Checks](#9-testing--quality-checks)
10. [Deployment (Vercel + Neon)](#10-deployment-vercel--neon)
11. [Screenshots](#11-screenshots)
12. [Known Limitations & Honesty Boundaries](#12-known-limitations--honesty-boundaries)
13. [What I Learned](#13-what-i-learned)
14. [How to Present This Project in an Interview](#14-how-to-present-this-project-in-an-interview)
15. [Detailed Documentation Index (`docs/`)](#15-detailed-documentation-index-docs)

---

## 1. Project Objectives & IT Support Concepts

| Domain Skill                                     | How It Is Demonstrated                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Incident vs. Service Request (ITIL)**          | Distinct workflows and human-readable IDs (`INC-000001` vs `REQ-000016`), plus technician intake on behalf of callers (`PHONE`, `WALK_IN`, `EMAIL`, `PORTAL`).                                                                                                                                                                                 |
| **SLA Prioritization & Breach Triage**           | Automatic `respondBy` and `dueAt` calculation from configurable `SlaPolicy` tiers; pure `getSlaState()` classifies `On track`, `At risk (<25% left)`, `Breached`, and `SLA Met`.                                                                                                                                                               |
| **Structured Windows & Network Troubleshooting** | Dedicated `TroubleshootingCase` per ticket with ordered diagnostic steps, a **29-command Windows CMD/PowerShell reference catalog** (`ipconfig /all`, `nslookup`, `arp -a`, `tracert`, `Test-NetConnection`, `DISM`, `sfc /scannow`, `cmdkey /list`, `Restart-Service Spooler`), pasted evidence outputs, root cause, and a **Resolve Guard**. |
| **IT Asset Management (CMDB-lite)**              | Asset tags (`IT-LAP-0001`), serial uniqueness, hardware/OS specs, validated IPv4 & normalized MAC addresses, 30-day warranty alerts, ticket history, and **soft retirement** (`RETIRED`) when linked to historical tickets.                                                                                                                    |
| **Knowledge-Centered Service (KCS)**             | **12 structured troubleshooting playbooks** (Problem → Symptoms → Causes → Diagnostic Steps → Commands → Solution), auto-suggested on matching tickets, plus one-click **Create Playbook from Solved Case**.                                                                                                                                   |
| **Least-Privilege RBAC & Account Governance**    | Server-side `can()` policy across `USER`, `TECHNICIAN`, and `ADMIN`; L1 technicians can unlock `LOCKED` employee accounts, while role changes, user creation, and SLA policies require `ADMIN`.                                                                                                                                                |
| **Accountability & Audit Trail**                 | Every create, status transition, assignment, diagnostic step, asset edit, login/lockout, and admin change writes an immutable `AuditLog` record inside the **same Prisma database transaction**.                                                                                                                                               |

---

## 2. Main Application Features

- **Authentication & Account Protection (`/login`):** Auth.js Credentials login with `bcryptjs`, DB-backed sliding-window rate limiting (5 failures / 15 min per `email|IP`), and automatic account lockout (`LOCKED` after 5 consecutive failures when `ACCOUNT_LOCKOUT_ENABLED=true`).
- **Support Tickets Queue (`/tickets`, `/tickets/new`, `/tickets/[id]`):** Multi-criteria filtering (status, kind, category, priority, SLA state, assignee), search by title/symptoms or `INC-000003`, Arabic-safe rendering (`dir="auto"`), public replies vs. IT-only internal notes, assignment, priority recomputation, and asset linking.
- **Troubleshooting Cases (`/troubleshooting`, `/troubleshooting/[id]`):** Internal technician workspace linked 1:1 to tickets; command catalog picker with _"what to look for"_ guidance; collapsible monospace output evidence; blocks ticket resolution until steps, root cause, and solution are documented.
- **IT Asset Inventory (`/assets`, `/assets/new`, `/assets/[id]`):** Searchable inventory with warranty badges (`Expiring ≤ 30d`, `Warranty Expired`), maintenance toggling (`UNDER_MAINTENANCE`), soft-retire protection, and employee **My Devices** view.
- **Structured Knowledge Base (`/kb`, `/kb/new`, `/kb/[id]`):** Sanitized Markdown rendering (`react-markdown` + `rehype-sanitize`), command tables, bidirectional ticket/case links, and contextual suggestions on ticket detail pages.
- **Operational Dashboard (`/dashboard`):** Count-up KPI cards, animated priority/category/asset distribution bars, technician workload table, expiring warranties, and recent audit activity.
- **Administration (`/users`, `/admin/sla`, `/admin/audit`):** Employee account provisioning & lockout unlocking, live SLA tier configuration, and filterable Audit Log viewer with collapsible JSON metadata.

---

## 3. System Architecture & ERD

```mermaid
flowchart LR
    Browser["Browser (Client Islands + Motion)"] -->|"GET"| Proxy["src/proxy.ts"]
    Proxy --> RSC["Server Components (<Suspense>)"]
    RSC -->|"requireUser()"| Auth["Auth.js JWT Session"]
    RSC --> Queries["src/server/*/queries.ts"]
    Browser -->|"Mutation"| SA["Server Action"]
    SA --> Auth
    SA --> Zod["Zod Validation"]
    Zod --> RBAC["domain/permissions can()"]
    RBAC --> Domain["Pure Domain Rules"]
    Domain --> Tx["Prisma $transaction"]
    Tx --> Audit["AuditLog (Same Tx)"]
    Queries --> Prisma["Prisma 7 (@prisma/adapter-pg)"]
    Tx --> Prisma
    Prisma --> Neon[("Neon PostgreSQL")]
```

```mermaid
erDiagram
    Department ||--o{ User : "has"
    Department ||--o{ Asset : "owns"
    User ||--o{ Ticket : "requests"
    User ||--o{ Ticket : "assigned to"
    User ||--o{ Comment : "writes"
    User ||--o{ Asset : "assigned"
    User ||--o{ TroubleshootingCase : "leads"
    User ||--o{ KbArticle : "authors"
    User ||--o{ AuditLog : "performs"
    Asset ||--o{ Ticket : "affected"
    Ticket ||--o{ Comment : "has"
    Ticket ||--o| TroubleshootingCase : "documented by"
    TroubleshootingCase ||--o{ DiagnosticStep : "contains"
    TroubleshootingCase |o--o{ KbArticle : "derives"
    Ticket ||--o{ TicketKbLink : "links"
    KbArticle ||--o{ TicketKbLink : "linked to"
```

---

## 4. Ticket Lifecycle & SLA Rules

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> IN_PROGRESS : Assign technician / start triage
    IN_PROGRESS --> ON_HOLD : Waiting on part / vendor / approval
    ON_HOLD --> IN_PROGRESS : Resume work
    IN_PROGRESS --> RESOLVED : Resolution note + complete case required
    RESOLVED --> IN_PROGRESS : Reopen
    RESOLVED --> CLOSED : Confirmed & archived
    CLOSED --> [*]
```

- **Default SLA Policies:** `CRITICAL` (1h respond / 4h resolve), `HIGH` (4h / 8h), `MEDIUM` (8h / 24h), `LOW` (24h / 72h).
- **SLA States:** `ON_TRACK` (≥25% time remaining), `AT_RISK` (<25% remaining), `BREACHED` (`now > dueAt` while open, or resolved after `dueAt`), `MET` (resolved on or before `dueAt`).
- **First Response (`firstResponseAt`):** Recorded automatically upon the first technician assignment or first **public** technician/admin comment (internal notes do not count as customer response).

---

## 5. Key Technical Decisions

| Decision                                                  | Justification                                                                                                                                                |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Pure `src/domain/` Layer**                              | Keeps SLA math, status transitions, RBAC, warranty logic, and KB scoring framework-free and unit-tested in milliseconds with Vitest.                         |
| **Transactional Audit Logging**                           | Writing business mutations and `AuditLog` rows in one `db.$transaction()` guarantees an accurate, tamper-evident operational history.                        |
| **Static Command Catalog (Never Executed)**               | Prevents Remote Code Execution (RCE) while giving technicians realistic CMD/PowerShell syntax and diagnostic checklists.                                     |
| **Prisma 7 + Neon Pooled/Direct URLs**                    | Uses pooled `DATABASE_URL` via `@prisma/adapter-pg` for serverless runtime scalability and direct `DIRECT_URL` in `prisma7.config.ts` for schema migrations. |
| **Framer Motion (`LazyMotion` + `reducedMotion="user"`)** | Small client bundle, fast `0.15s–0.35s` transform/opacity transitions, and automatic compliance with OS reduced-motion accessibility settings.               |

---

## 6. Demo Accounts

All seeded demo accounts use fake `@example.com` addresses and share the demo password **`Demo@12345`**:

| Email               | Role         | Status     | Profile                                             |
| ------------------- | ------------ | ---------- | --------------------------------------------------- |
| `admin@example.com` | `ADMIN`      | `ACTIVE`   | Karim Hassan — IT Service Desk Manager              |
| `tech1@example.com` | `TECHNICIAN` | `ACTIVE`   | Omar Tarek — IT Help Desk Specialist (L1)           |
| `tech2@example.com` | `TECHNICIAN` | `ACTIVE`   | Sara Mahmoud — Desktop & Network Support Technician |
| `user1@example.com` | `USER`       | `ACTIVE`   | Nadia Adel — Senior Accountant (Finance)            |
| `user2@example.com` | `USER`       | `ACTIVE`   | Mona Ibrahim — HR Operations Coordinator            |
| `user3@example.com` | `USER`       | `ACTIVE`   | Youssef Samir — Account Executive (Sales)           |
| `user4@example.com` | `USER`       | `LOCKED`   | Tarek Nabil — Locked account (lockout/unlock demo)  |
| `user5@example.com` | `USER`       | `DISABLED` | Hany Mostafa — Disabled leaver account              |

---

## 7. Local Setup & Installation (Windows PowerShell)

### Prerequisites

- **Node.js 20.19+ or 22/24 LTS** (`node -v`)
- A **PostgreSQL** database (free serverless instance on [Neon](https://neon.tech))

### Step-by-Step Setup

```powershell
# 1. Install dependencies (also triggers postinstall -> prisma generate)
npm install

# 2. Create your local .env from .env.example and fill in DATABASE_URL, DIRECT_URL, and AUTH_SECRET
Copy-Item .env.example .env

# Generate a strong AUTH_SECRET in PowerShell:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# 3. Apply Prisma migrations to your database
npx prisma migrate deploy

# 4. Seed realistic demo users, 25 assets, 38 tickets, 8 troubleshooting cases, and 12 KB playbooks
npm run seed

# 5. Start the development server
npm run dev
```

Open **http://localhost:3000** (and **http://localhost:3000/api/health** to verify `{"status":"ok","db":"up"}`).

---

## 8. Environment Variables Reference

| Variable                  | Required | Description                                                                                                                                               |
| ------------------------- | :------: | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`            |   Yes    | Pooled PostgreSQL connection string used by the Next.js runtime (`...-pooler...neon.tech/...`).                                                           |
| `DIRECT_URL`              |   Yes    | Direct (unpooled) PostgreSQL connection string used by Prisma CLI migrations and seeding.                                                                 |
| `AUTH_SECRET`             |   Yes    | 32-byte random base64 secret used by Auth.js to sign HTTP-only JWT session cookies.                                                                       |
| `AUTH_TRUST_HOST`         |   Yes    | Set to `"true"` for local development and Vercel deployments.                                                                                             |
| `ACCOUNT_LOCKOUT_ENABLED` | Optional | `"true"` locally (auto-locks accounts after 5 consecutive bad passwords); set `"false"` on public demo deployments so visitors cannot lock demo accounts. |

---

## 9. Testing & Quality Checks

```powershell
npm test               # Run all Vitest unit test suites (58 tests)
npm run test:coverage  # Run Vitest with v8 coverage report (src/domain > 95%)
npm run typecheck      # Strict TypeScript check (tsc --noEmit)
npm run lint           # ESLint check
npm run format:check   # Prettier formatting check
npm run build          # Full production build verification
```

---

## 10. Deployment (Vercel + Neon)

1. Push the repository to **GitHub** (verify `.env` is ignored via `git status`).
2. Create a production branch/database in **Neon** and copy its pooled (`DATABASE_URL`) and direct (`DIRECT_URL`) strings.
3. Import the GitHub repository into **Vercel**:
   - **Build Command:** `npm run vercel-build` (`prisma generate && prisma migrate deploy && next build`)
   - **Environment Variables:** `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST=true`, `ACCOUNT_LOCKOUT_ENABLED=false`.
4. Seed the remote database once from your local machine by placing the remote URLs in `.env.production.local` (gitignored) and running:
   ```powershell
   npm run seed:prod
   ```
5. Verify `/api/health` returns `200 {"status":"ok","db":"up"}` and test sign-in across `admin`, `tech1`, and `user1`.

---

## 11. Screenshots

Place captured UI screenshots in `docs/screenshots/`:

- `docs/screenshots/01-dashboard.png` — Operational KPIs, SLA breaches, priority/category & asset bars
- `docs/screenshots/02-tickets-queue.png` — Ticket list with pulsing `Breached` SLA badges & filters
- `docs/screenshots/03-troubleshooting-case.png` — Ticket detail with CMD/PowerShell diagnostic steps & output evidence
- `docs/screenshots/04-knowledge-base.png` — Structured troubleshooting playbook (`169.254.x.x` DHCP / APIPA)
- `docs/screenshots/05-assets-inventory.png` — Hardware inventory with warranty expiration badges
- `docs/screenshots/06-audit-log.png` — Admin Audit Log viewer with collapsible JSON metadata

---

## 12. Known Limitations & Honesty Boundaries

1. **SLA Clock on Hold:** The SLA clock runs in **24/7 calendar minutes** and **is not paused while a ticket is `ON_HOLD`** (documented simplification; business-hours calendars and pause-on-hold timers are natural extensions).
2. **Diagnostic Commands Are Documentation Only:** Commands and console outputs are recorded as technician evidence and are **never executed** by the web server.
3. **Simulated Internal Account Directory:** User provisioning and lockout unlocking operate on this application's PostgreSQL `User` table and do **not** integrate with Microsoft Active Directory. Companion AD home-lab exercises are documented separately in [`docs/active-directory-labs.md`](docs/active-directory-labs.md).

---

## 13. What I Learned

- Translating real ITIL Service Desk operations (Incident vs. Request, First Response vs. Resolution SLA, L1 escalation, and KCS playbooks) into clean, pure TypeScript domain modules.
- Enforcing **defense-in-depth RBAC** in Next.js App Router so sensitive internal notes and diagnostic outputs are filtered out at the database query layer rather than hidden in client UI.
- Configuring **Prisma 7** driver adapters (`@prisma/adapter-pg`) with Neon pooled vs. direct connections and atomic `$transaction` audit trails.
- Building accessible, reduced-motion-safe micro-interactions with **Framer Motion (`LazyMotion`)** inside a Server-Component-first Next.js 16 architecture.

---

## 14. How to Present This Project in an Interview

See the full walkthrough and Q&A in [`docs/interview-guide.md`](docs/interview-guide.md):

- **Lead with operational workflow, not CRUD:** Walk from an employee reporting an `INCIDENT` (`169.254.x.x` or DNS failure) → automatic SLA deadlines → technician assignment (`firstResponseAt`) → structured CMD/PowerShell diagnostic evidence & root cause → Resolve Guard → linking/creating a KB playbook → Admin Audit Log verification.
- **Highlight security & data integrity:** Point out server-side `can()` checks, 404 masking against ticket ID enumeration, soft asset retirement (`RETIRED`) to preserve device failure history, and atomic audit logging.

---

## 15. Detailed Documentation Index (`docs/`)

- [`docs/stakeholders-and-feature-cycles.md`](docs/stakeholders-and-feature-cycles.md) — دليل أصحاب المصلحة (`USER`, `TECHNICIAN`, `ADMIN`) ودورة حياة كل ميزة والتفاعل بينهم (Arabic + Mermaid diagrams)
- [`docs/architecture.md`](docs/architecture.md) — System architecture, Server Action security pipeline, and ERD
- [`docs/ticket-lifecycle.md`](docs/ticket-lifecycle.md) — Status transitions, SLA math, and resolution guards
- [`docs/troubleshooting-scenarios.md`](docs/troubleshooting-scenarios.md) — All 8 seeded Windows & network troubleshooting cases
- [`docs/asset-and-account-management.md`](docs/asset-and-account-management.md) — Asset lifecycle, warranty tracking, and account governance
- [`docs/it-support-concepts.md`](docs/it-support-concepts.md) — Core IT Support & Help Desk concepts demonstrated
- [`docs/interview-guide.md`](docs/interview-guide.md) — Demo script and 6+ common IT Support & engineering interview Q&As
- [`docs/active-directory-labs.md`](docs/active-directory-labs.md) — Companion Windows Server Active Directory home-lab guide
- [`docs/qa-checklist.md`](docs/qa-checklist.md) — Security, accessibility, Arabic `dir="auto"`, and motion QA checklist
