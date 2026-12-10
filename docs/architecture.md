# System Architecture & Database Design

## 1. High-Level Architecture

**IT Service Desk** is a full-stack internal IT operations application built on **Next.js 16.5 (App Router, TypeScript strict)**, **PostgreSQL on Neon**, **Prisma ORM 7**, **Auth.js v5 (Credentials + JWT)**, **Zod**, **Tailwind CSS**, and **Framer Motion (`motion/react`)**.

```mermaid
flowchart LR
    Browser["Browser (Client Islands + Motion)"] -->|"GET route"| Proxy["src/proxy.ts (Coarse Cookie Gate)"]
    Proxy --> RSC["Server Component Page (<Suspense>)"]
    RSC -->|"requireUser() / requireRole()"| Auth["Auth.js v5 JWT Session"]
    RSC --> Queries["src/server/*/queries.ts"]
    Browser -->|"Form / Mutation"| Action["Server Action ('use server')"]
    Action --> Auth
    Action --> Zod["Zod Schema Validation"]
    Zod --> RBAC["src/domain/permissions.ts can()"]
    RBAC --> Domain["Pure Domain Rules (SLA, Transitions, Guards)"]
    Domain --> Tx["Prisma Interactive Transaction ($transaction)"]
    Tx --> Audit["AuditLog Insert (Same Transaction)"]
    Queries --> Prisma["Prisma 7 Client (@prisma/adapter-pg)"]
    Tx --> Prisma
    Prisma --> Neon[("Neon Serverless PostgreSQL")]
```

## 2. Layered Module Boundaries

| Directory                | Responsibility                                                                                                                                                                                                                        | Rules                                                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/`            | Pure business logic (`sla.ts`, `ticket-status.ts`, `permissions.ts`, `troubleshooting.ts`, `commands.ts`, `network.ts`, `warranty.ts`, `kb-suggest.ts`, `kb-draft.ts`, `metrics.ts`, `user-admin.ts`, `timeline.ts`, `rate-limit.ts`) | Zero Next.js or database imports. Unit-tested with Vitest (>95% coverage).                                                                                        |
| `src/validation/`        | Shared Zod schemas (`ticket.ts`, `troubleshooting.ts`, `asset.ts`, `kb.ts`, `admin.ts`)                                                                                                                                               | Enforces lengths, enums, IPv4/MAC normalization, and cross-field refinements.                                                                                     |
| `src/server/`            | Server-only queries and `"use server"` actions                                                                                                                                                                                        | Every mutation follows: **Authenticate → Validate (Zod) → Authorize (`can()`) → Domain Rule → Prisma `$transaction` (Change + `writeAudit`) → `revalidatePath`**. |
| `src/components/motion/` | Shared Framer Motion layer (`LazyMotion` + `domAnimation` + `MotionConfig reducedMotion="user"`)                                                                                                                                      | Central fast timings (`0.15s–0.35s`), transform/opacity animations only, stagger capped at first 20 items.                                                        |
| `src/app/`               | Next.js 16.5 App Router routes                                                                                                                                                                                                        | Server Components wrapped in `<Suspense>` for Cache Components compatibility; small Client Components only for interactive forms/controls.                        |

## 3. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    Department ||--o{ User : "employs"
    Department ||--o{ Asset : "owns"
    User ||--o{ Ticket : "requests (requesterId)"
    User ||--o{ Ticket : "logs (createdById)"
    User ||--o{ Ticket : "resolves (technicianId)"
    User ||--o{ Comment : "authors"
    User ||--o{ Asset : "assignedTo"
    User ||--o{ TroubleshootingCase : "leads"
    User ||--o{ DiagnosticStep : "performs"
    User ||--o{ KbArticle : "writes"
    User ||--o{ AuditLog : "actor"
    Asset ||--o{ Ticket : "linked to"
    Ticket ||--o{ Comment : "contains"
    Ticket ||--o| TroubleshootingCase : "investigated in"
    TroubleshootingCase ||--o{ DiagnosticStep : "evidence steps"
    TroubleshootingCase |o--o{ KbArticle : "derives"
    Ticket ||--o{ TicketKbLink : "links"
    KbArticle ||--o{ TicketKbLink : "referenced by"
```

## 4. Security Architecture

1. **Defense-in-Depth Authorization:** `src/proxy.ts` performs fast cookie-presence redirects, while every Server Component calls `requireUser()` / `requireRole()` and every Server Action calls `requireActionPermission()` backed by `can()`.
2. **No Remote Command Execution:** Windows CMD and PowerShell commands in `TroubleshootingCase` and `KbArticle` come from a static documentation catalog (`src/domain/commands.ts`) or technician text input and are never executed on the server.
3. **XSS & Injection Prevention:** All DB access uses parameterized Prisma queries (except a static zero-parameter `TRUNCATE` in the local seed script). Markdown in KB articles is sanitized via `react-markdown` + `rehype-sanitize`; command outputs and comments render as escaped React text nodes.
4. **Brute-Force & Lockout Protection:** DB-backed `LoginAttempt` sliding window (5 failed attempts / 15 minutes per `email|IP`) plus optional account auto-lockout (`ACCOUNT_LOCKOUT_ENABLED`).
