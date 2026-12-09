# IT Service Desk — Executable Phases

> Derived from **PLAN.md Revision 2** (still the single source of truth for architecture, data model, RBAC and decisions).
> This file is the **execution checklist**: I tick boxes here *and* in PLAN.md at the end of every phase.
>
> **Status:** 🟢 Phase 0 complete (awaiting "continue" for Phase 1A) · **Current phase:** 0 · **Last updated:** 2026-12-09

---

## Decisions applied (2026-12-07)

| # | Decision |
|---|---|
| 1 | Built **from scratch** — no BugFlow code is reused. |
| 2 | **Q1 yes:** auto-lock after 5 failed logins behind `ACCOUNT_LOCKOUT_ENABLED` (`true` locally, `false` on public deploys). |
| 3 | **Q2 yes:** technicians may reset passwords / unlock **USER-role** accounts; role changes, disabling and access approvals are **ADMIN-only**. |
| 4 | **Q3 yes, last:** Impact × Urgency priority matrix is the **very last optional item** (P2-6). |
| 5 | **MVP cut line:** 0, 1A, 1B, 1C, 2A, 2B, 2C, 3A (no SoftwareInstall), 3B, 4A. Everything in "Project Phase 2" starts **only after you confirm**. |
| 6 | **Preview deploy** to Vercel + Neon right after 2C (new phase **2D**). |
| 7 | KB seed = exactly **12 articles** (list in Phase 3B). |
| 8 | README states the **SLA clock is not paused while ON_HOLD** (known simplification). |

### Consequences for the plan (logged in PLAN.md §10)

- **Schema grows per phase** instead of all at once: MVP migrations create only MVP models; `SoftwareInstall` and `AccountRequest` get their own migrations in Project Phase 2. (Why: each migration then matches a feature you can verify, and the MVP schema has no unused tables.)
- **Forced password change (`/change-password`) moves from 1C to P2-1**, because in the MVP nothing sets `mustChangePassword` yet (no admin user creation, no reset). The column still exists from 1A.
- **Account-request rules (`domain/account-requests.ts`) move from 1B to P2-2**, together with the feature that uses them.
- **Seed strategy refined:** `npm run seed` **resets demo data** (truncate app tables + restart IDs, then insert deterministic data). It's idempotent by construction and gives **stable ticket numbers** (e.g. `INC-000001`) that verification steps can reference. Guard: refuses to run when `VERCEL_ENV=production`.
- **Not placed by your cut list:** 4B (SLA editor + audit viewer), 5A (polish), 5B (README), 5C (production deploy). I placed them as **"MVP release"**, right after 4A, because the original spec requires them and the MVP isn't presentable without a README. Departments CRUD and the extended `docs/` set stay in Project Phase 2. → **Please confirm.**

---

## Phase overview

| Phase | Goal | Track | Est. hours |
|---|---|---|---|
| **0** | Next.js + tooling + Prisma/Neon + health route + motion layer | MVP | 2–3 |
| **1A** | MVP schema, migrations, reset-style seed (users, departments, assets, tickets) | MVP | 4–5 |
| **1B** | Pure domain rules + Vitest (SLA, transitions, resolve guard, account status, RBAC, network) | MVP | 3 |
| **1C** | Auth.js login, account status, rate limit + lockout, guards, audit helper, app shell | MVP | 3–4 |
| **2A** | Ticket list (filters/search/pagination/SLA) + create (Incident vs Request, on-behalf-of) | MVP | 5–6 |
| **2B** | Ticket detail, timeline, comments/internal notes, assignment, status/priority, link asset | MVP | 5–6 |
| **2C** | Troubleshooting module: cases, diagnostic steps, command catalog, resolve guard, 8 seeded cases | MVP | 6–8 |
| **2D** | **Preview deploy** (GitHub → Vercel preview + Neon `preview` branch) | MVP | 1–2 |
| **3A** | Assets: hardware inventory, list/filter, CRUD, maintenance status, retire, history (**no software**) | MVP | 4–5 |
| **3B** | Structured KB, 12 articles, ticket links, suggestions, create-from-case | MVP | 5–6 |
| **4A** | Operational dashboard (KPIs, priority/category, assets, workload) | MVP | 4–5 |
| ┄┄ | **═══ MVP CUT LINE ═══** | | **~42–53** |
| **4B** | Admin: SLA policy editor + audit log viewer | MVP release *(confirm)* | 2–3 |
| **5A** | Polish, accessibility, motion QA, security review | MVP release *(confirm)* | 4–5 |
| **5B** | README (core portfolio documentation) | MVP release *(confirm)* | 3–4 |
| **5C** | Production deploy + smoke test | MVP release *(confirm)* | 1 |
| ┄┄ | **═══ MVP RELEASED — STOP, wait for your go-ahead for Project Phase 2 ═══** | | **~10–13** |
| **P2-1** | User administration (create, edit, disable/enable, role change, forced password change) | Project Phase 2 | 3–4 |
| **P2-2** | Account requests (password reset, lockout incident, access request + approval) | Project Phase 2 | 5–6 |
| **P2-3** | Software inventory (`SoftwareInstall`) | Project Phase 2 | 2–3 |
| **P2-4** | Full employee directory + profiles + departments admin CRUD | Project Phase 2 | 3–4 |
| **P2-5** | Extended `docs/` set (lifecycle, scenarios, assets, accounts, concepts, interview guide, AD labs) | Project Phase 2 | 3–4 |
| **P2-6** | *(optional, last)* Impact × Urgency → Priority matrix | Project Phase 2 | 1–2 |
| | **Total** | | **~70–89** |

### Dependency order

```mermaid
flowchart TD
    P0["0 Setup"] --> P1A["1A Schema + seed"]
    P1A --> P1B["1B Domain rules"]
    P1B --> P1C["1C Auth + shell"]
    P1C --> P2A["2A Ticket list/create"]
    P2A --> P2B["2B Ticket workflow"]
    P2B --> P2C["2C Troubleshooting"]
    P2C --> P2D["2D Preview deploy"]
    P2D --> P3A["3A Assets"]
    P2D --> P3B["3B Knowledge base"]
    P3A --> P4A["4A Dashboard"]
    P3B --> P4A
    P4A --> CUT{{"MVP CUT LINE"}}
    CUT --> P4B["4B SLA editor + audit viewer"]
    P4B --> P5A["5A Polish + QA"]
    P5A --> P5B["5B README"]
    P5B --> P5C["5C Production deploy"]
    P5C --> GATE{{"Your confirmation"}}
    GATE --> P21["P2-1 User admin"]
    P21 --> P22["P2-2 Account requests"]
    GATE --> P23["P2-3 Software inventory"]
    P21 --> P24["P2-4 Directory + departments"]
    P22 --> P25["P2-5 Extended docs"]
    P23 --> P25
    P24 --> P25
    P25 --> P26["P2-6 Priority matrix (optional)"]
```

Linear execution order: **0 → 1A → 1B → 1C → 2A → 2B → 2C → 2D → 3A → 3B → 4A** ║ **4B → 5A → 5B → 5C** ║ *(confirm)* **P2-1 → P2-2 → P2-3 → P2-4 → P2-5 → P2-6**

---

## Working rules (every phase)

1. One phase at a time. At the end of each: `npm run lint`, `npm run typecheck`, `npm test`, start the app, tick boxes **here and in PLAN.md**, report what changed and how you verify it, then **STOP** until you say **"continue"**.
2. Packages are listed in the phase **before** I install them; local installs only (`npm install` inside this folder). `npx` tools run temporarily, with no global installs.
3. Small conventional commits. `.env*` is never committed (only `.env.example`).
4. Nothing outside this folder without asking first. I'll never ask you to paste secrets in chat; I'll tell you **which file or dashboard field** to edit.
5. Short "why" notes for non-obvious decisions. No features beyond the plan without asking.

### Demo accounts (created in 1A, password documented in README)

| Email | Role | Notes |
|---|---|---|
| `admin@example.com` | ADMIN | IT Manager |
| `tech1@example.com` | TECHNICIAN | Service Desk L1 |
| `tech2@example.com` | TECHNICIAN | Desktop Support |
| `user1@example.com` … `user3@example.com` | USER | Finance / HR / Sales employees |
| `user4@example.com` | USER | **LOCKED** (lockout demo) |
| `user5@example.com` | USER | **DISABLED** (leaver demo) |

Demo password for all: `Demo@12345` (fake demo credential, documented on purpose; not a secret).

Standard check block used below:

```powershell
npm run lint; npm run typecheck; npm test
npm run dev    # then open http://localhost:3000
```

---

# MVP

## Phase 0 — Setup & foundations

**Goal:** a running Next.js app connected to Neon, with tooling and the motion layer in place.
**Why now:** everything else depends on the project skeleton, DB connection and tooling.

**Tasks**
- [x] `git init`, commit `PLAN.md` (`7acf8c0`)
- [x] `.env` with Neon `DATABASE_URL` (pooled) + `DIRECT_URL` (direct), gitignored
- [x] Scaffold with `npx create-next-app@latest` (TypeScript, App Router, Tailwind, ESLint, `src/`, alias `@/*`) in a temp subfolder `temp-scaffold`, move files to root, delete `temp-scaffold` (why: create-next-app refuses a folder that already contains `PLAN.md` and disallows `_` prefix)
- [x] Merge `.gitignore` (keep `.env*`, add `!.env.example`, `/src/generated/prisma`)
- [x] `tsconfig.json`: confirm `strict: true`, add `noUncheckedIndexedAccess: true`
- [x] Prettier (`.prettierrc`, `.prettierignore`) + `prettier-plugin-tailwindcss`; `eslint-config-prettier` in `eslint.config.mjs`
- [x] Scripts: `dev`, `build`, `start`, `lint`, `format`, `format:check`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:watch`, `postinstall`
- [x] `vitest.config.mts` (node env, `@/` alias) + `src/domain/__tests__/smoke.test.ts`
- [x] `npx prisma init`; Prisma 7 uses `prisma7.config.ts` (`DIRECT_URL ?? DATABASE_URL`, stripping `channel_binding=require` for the Windows schema engine) + `@prisma/adapter-pg`
- [x] Minimal model `SlaPolicy` → migration `20261209043934_0_init_sla` (proves migrations work; the real schema comes in 1A)
- [x] `.env.example`: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST`, `ACCOUNT_LOCKOUT_ENABLED` (placeholders only)
- [x] `src/lib/db.ts`: Prisma singleton (why: Next.js hot reload would otherwise open a new connection pool on every change)
- [x] `src/app/api/health/route.ts`: `SELECT 1` through Prisma → `200 {status:"ok", db:"up", time}` or `503 {status:"error", db:"down"}`; errors are logged on the server, never sent to the client
- [x] Motion: `src/components/motion/config.ts` (durations `fast 0.15`, `base 0.25`, `slow 0.35`; ease-out `[0.22, 1, 0.36, 1]`), `variants.ts` (fadeIn, fadeUp, stagger), `MotionProvider.tsx` (`"use client"`, `LazyMotion features={domAnimation} strict` + `MotionConfig reducedMotion="user"`), `FadeIn.tsx`
- [x] `src/app/layout.tsx` wraps children in `MotionProvider`; `src/app/page.tsx` shows a simple landing with `FadeIn` and a health indicator link

**Files:** `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.env.example`, `vitest.config.ts`, `prisma/schema.prisma`, `prisma/migrations/*_0_init_sla/`, `src/lib/db.ts`, `src/app/{layout,page}.tsx`, `src/app/globals.css`, `src/app/api/health/route.ts`, `src/components/motion/{config.ts,variants.ts,MotionProvider.tsx,FadeIn.tsx}`, `src/domain/__tests__/smoke.test.ts`

**Packages to install**
- From the scaffold: `next`, `react`, `react-dom`, `typescript`, `@types/*`, `tailwindcss`, `@tailwindcss/postcss`, `eslint`, `eslint-config-next`
- Runtime: `@prisma/client`, `motion`
- Dev: `prisma`, `prettier`, `prettier-plugin-tailwindcss`, `eslint-config-prettier`, `vitest`, `tsx`
- *Conditional:* if the installed Prisma major requires a driver adapter (Prisma 7), `@prisma/adapter-pg` (I'll confirm before installing)

**Database changes:** `SlaPolicy` table only (migration `0_init_sla`). No seed yet.

**Tests:** `smoke.test.ts` (proves Vitest runs).

**Done when**
- `npm run dev` shows the landing page with a fade-in.
- `GET /api/health` returns `200` with `"db":"up"`.
- `npm run lint`, `npm run typecheck`, `npm test` all pass.
- `npx prisma migrate status` reports "Database schema is up to date".
- `git status` doesn't show `.env`.

**Verify (you)**
```powershell
cd "d:\express learn about document\it_support_nodejs"
npm install
npx prisma migrate status
npm run lint; npm run typecheck; npm test
npm run dev
```
- Open http://localhost:3000 → landing page fades in.
- Open http://localhost:3000/api/health → `{"status":"ok","db":"up",...}`.
- Windows **Settings → Accessibility → Visual effects → Animation effects = Off**, reload → no fade (reduced motion respected).
- `git log --oneline` and `git status` → `.env` isn't listed.

**Commits:** `chore: scaffold next.js app with typescript and tailwind` · `chore: configure prettier, eslint and vitest` · `feat(db): init prisma with neon and first migration` · `feat(api): add health check route` · `feat(ui): add motion config and provider with reduced-motion support` · `docs: tick phase 0`

**Risks & assumptions:** the path has spaces (I'll quote all paths). Neon cold start can make the first health call take ~1–2 s. Prisma/Next major versions may change config (`prisma.config.ts`, `proxy.ts`), and I'll follow whatever is installed and log it. **Recommended before 2D:** reset the Neon password (it appeared in chat) and update `.env` yourself.

**Effort:** 2–3 h

---

## Phase 1A — MVP data model & seed

**Goal:** the complete MVP schema and realistic demo data.
**Why now:** auth, domain rules (the seed uses `computeDeadlines`) and every feature need tables and data.

**Tasks**
- [ ] Enums: `Role`, `AccountStatus`, `AssetType` (LAPTOP, DESKTOP, PRINTER, SWITCH, ROUTER, AP, PHONE, OTHER), `AssetStatus` (ACTIVE, UNDER_MAINTENANCE, RETIRED), `TicketKind`, `RequestType` (PASSWORD_RESET, ACCOUNT_UNLOCK, ACCESS_REQUEST, SOFTWARE_INSTALL, HARDWARE_REQUEST, OTHER), `Category`, `Priority`, `TicketStatus`, `Channel`, `IssueType`, `Shell`, `StepResult`
- [ ] Models: `Department`, `User` (incl. `status`, `mustChangePassword`, `failedLoginCount`, `lockedAt`, `lastLoginAt`, `departmentId`, `jobTitle`), `Asset` (all hardware fields), `Ticket` (Int autoincrement id, `requestType`, `channel`, `createdById`), `Comment`, `TroubleshootingCase`, `DiagnosticStep`, `KbArticle` (structured fields), `TicketKbLink`, `AuditLog`, `SlaPolicy`, `LoginAttempt`
- [ ] Relations, `onDelete` rules (Restrict on users; Cascade comment→ticket, step→case), indexes from PLAN §2.7
- [ ] Migration `1_mvp_schema`
- [ ] `src/domain/sla.ts#computeDeadlines(createdAt, policy)` (tested in 1B)
- [ ] `prisma/seed/index.ts`: guard (refuse if `VERCEL_ENV=production`), print target DB host, `TRUNCATE … RESTART IDENTITY CASCADE` (static SQL), run modules in order, print counts
- [ ] `seed/sla.ts`: CRITICAL 60/240, HIGH 240/480, MEDIUM 480/1440, LOW 1440/4320
- [ ] `seed/departments.ts`: IT, Finance, HR, Sales, Operations, Management
- [ ] `seed/users.ts`: 8 demo accounts (table above), fake names, job titles, departments, bcrypt hashes (cost 10)
- [ ] `seed/assets.ts`: ~25 assets with tags `IT-LAP-0001`…, manufacturer/model, OS, CPU/RAM/storage on computers, IPs `10.10.x.x` / `192.168.x.x`, valid MACs, purchase dates, ~3 warranties expiring ≤ 30 days and 2 expired, 2 UNDER_MAINTENANCE, 2 RETIRED
- [ ] `seed/tickets.ts`: ~40 tickets across kinds, request types, categories, priorities, statuses, channels; dates relative to "now" so that ~5 are **breached** and ~4 **at risk**; resolved ones have resolution notes; public + internal comments; matching `AuditLog` rows (TICKET_CREATED, ASSIGNED, STATUS_CHANGED…); **8 scenario tickets** (`INC-000001`…`INC-000008`) reserved for the 2C troubleshooting cases
- [ ] Scripts: `seed` (`tsx prisma/seed/index.ts`), `db:migrate`, `db:deploy`, `db:studio`, `postinstall: prisma generate`

**Files:** `prisma/schema.prisma`, `prisma/migrations/*_1_mvp_schema/`, `prisma/seed/{index,sla,departments,users,assets,tickets}.ts`, `src/domain/sla.ts`, `package.json`

**Packages to install:** `bcryptjs` (+ `@types/bcryptjs` dev, only if the package doesn't ship its own types)

**Database changes:** migration `1_mvp_schema`. All MVP models. **Not yet:** `SoftwareInstall`, `AccountRequest` (Project Phase 2).

**Tests:** none new (seed is verified by counts). `computeDeadlines` tests come in 1B.

**Done when**
- The migration applies cleanly to Neon.
- `npm run seed` run twice prints **identical counts** (8 users, 6 departments, ~25 assets, ~40 tickets, 4 SLA policies).
- Prisma Studio shows the data and the relations resolve.

**Verify (you)**
```powershell
npx prisma migrate dev
npm run seed
npm run seed
npx prisma studio      # http://localhost:5555
```
- In Studio: `User` has 8 rows (user4 LOCKED, user5 DISABLED); `Ticket` IDs start at 1; open a ticket → requester/technician links work; `AuditLog` has rows.

**Commits:** `feat(db): add mvp schema and migration` · `feat(db): add reset-style idempotent seed for users, departments, assets and tickets` · `docs: tick phase 1A`

**Risks & assumptions:** seeding over the network to Neon is slow, so I use `createMany` where possible. Truncating wipes manual test data (that's the intended "reset demo" behaviour, documented). Dates are relative to "now", so SLA states stay realistic whenever you seed.

**Effort:** 4–5 h

---

## Phase 1B — Domain rules & unit tests

**Goal:** all MVP business rules as pure, tested functions.
**Why now:** auth (1C) and every ticket action (2A–2C) call these rules; testing them first keeps later phases simple.

**Tasks**
- [ ] `sla.ts`: `getSlaState(ticket, now)` → `ON_TRACK | AT_RISK | BREACHED | MET`. Breached = not resolved and `now > dueAt`; At risk = remaining < 25% of `(dueAt − createdAt)`; resolved/closed → `MET` if `resolvedAt ≤ dueAt`, else `BREACHED`. Also `isResponseBreached(ticket, now)` and `slaWhereClause(state, now)` (Prisma filter builder kept consistent with `getSlaState`)
- [ ] `ticket-status.ts`: transition map, `canTransition`, `nextStatuses`, `validateTransition(from, to, resolutionNote)` (RESOLVED requires a non-empty note)
- [ ] `troubleshooting.ts`: `canResolveWithCase(caseOrNull)` (a case, if present, needs ≥ 1 step + `rootCause` + `solution`)
- [ ] `account-status.ts`: `canLogin(status)`, `shouldLock(failedCount, threshold = 5)`
- [ ] `permissions.ts`: `can(user, action, resource?)` for MVP actions: `ticket.view`, `ticket.create`, `ticket.createOnBehalf`, `ticket.comment`, `ticket.commentInternal`, `ticket.viewInternal`, `ticket.assignSelf`, `ticket.assignAny`, `ticket.changeStatus`, `ticket.changePriority`, `ticket.linkAsset`, `ticket.linkKb`, `case.manage`, `asset.view`, `asset.manage`, `asset.setMaintenance`, `kb.read`, `kb.write`, `kb.delete`, `dashboard.view`, `admin.sla`, `admin.audit`
- [ ] `network.ts`: `isValidIPv4`, `isPrivateIPv4`, `normalizeMac` (accepts `-`/`:`/`.` formats → `AA:BB:CC:DD:EE:FF`), `isValidMac`
- [ ] Coverage script `test:coverage` (`@vitest/coverage-v8`)

**Files:** `src/domain/{sla,ticket-status,troubleshooting,account-status,permissions,network}.ts`, `src/domain/__tests__/{sla,ticket-status,troubleshooting,account-status,permissions,network}.test.ts`

**Packages to install:** dev `@vitest/coverage-v8`

**Database changes:** none.

**Tests to write**
- SLA: deadlines for all 4 priorities; exactly 25% remaining (boundary), exactly at `dueAt`, 1 ms after; resolved on time / late; response breach.
- Transitions: every allowed pair ✅ and a table of disallowed pairs ❌ (e.g. OPEN→RESOLVED, CLOSED→anything, ON_HOLD→RESOLVED); resolve without a note ❌.
- Resolve guard: no case ✅; case without steps / root cause / solution ❌; complete ✅.
- Account status: ACTIVE ✅, LOCKED/DISABLED ❌; lock at 5, not at 4.
- RBAC matrix: every action × 3 roles; USER viewing another user's ticket ❌; USER never `viewInternal`.
- Network: valid/invalid IPv4, private ranges, MAC normalisation.

**Done when:** `npm test` is green and `npm run test:coverage` shows **≥ 90%** for `src/domain`.

**Verify (you)**
```powershell
npm test
npm run test:coverage
```
- Coverage table shows `src/domain` ≥ 90% lines.

**Commits:** `feat(domain): add sla calculation and state` · `feat(domain): add ticket status transitions and resolve guard` · `feat(domain): add account status rules and network validators` · `feat(domain): add rbac permission policy` · `test(domain): cover business rules` · `docs: tick phase 1B`

**Risks & assumptions:** SLA runs on 24/7 calendar minutes with **no pause on hold** (documented simplification).

**Effort:** 3 h

---

## Phase 1C — Auth, account status, guards, app shell

**Goal:** secure login that respects account status, server-side guards, an audit helper, and the authenticated layout.
**Why now:** every page from 2A on needs a session, role and the shell.

**Tasks**
- [ ] `AUTH_SECRET` generation: you run `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` and paste the output into **`.env`** yourself (not in chat)
- [ ] `src/auth.ts`: Auth.js v5, Credentials provider (Zod `{email, password}`), `bcrypt.compare`, JWT strategy; callbacks put `id`, `role`, `name` in token/session; `types/next-auth.d.ts` augmentation
- [ ] `authorize()` flow: rate limit check → find user → status check (`canLogin`) → password check → on failure record `LoginAttempt` + increment `failedLoginCount` → if `ACCOUNT_LOCKOUT_ENABLED=true` and `shouldLock` → set `LOCKED`, `lockedAt`, audit `ACCOUNT_LOCKED` → on success reset the counter, set `lastLoginAt`, audit `LOGIN_SUCCESS`
- [ ] Generic error messages ("Invalid email or password"; "Account is locked or disabled, contact the Service Desk") that don't reveal whether an email exists
- [ ] `src/lib/rate-limit.ts`: max 5 failed attempts per `email+IP` per 15 min (DB-backed)
- [ ] `src/lib/session.ts`: `requireUser()`, `requireRole(...roles)` (pages → redirect; actions → `AppError(403)`)
- [ ] `src/lib/errors.ts`: `AppError`, `toActionResult()` → `{ ok, error?, fieldErrors? }`; server-side logging only
- [ ] `src/server/audit.ts`: `writeAudit(tx, {...})`
- [ ] `src/middleware.ts` (or `proxy.ts`): redirect unauthenticated users to `/login` (convenience only; real checks live in pages/actions)
- [ ] `/login` page: accessible form, animated error collapse, submit loading state
- [ ] App shell `src/app/(app)/layout.tsx`: sidebar (desktop) / drawer (mobile), role-based nav (Dashboard, Tickets, Troubleshooting, Assets, Knowledge Base, Admin — Admin shown in 4B), user menu with logout (animated dropdown)
- [ ] `src/app/(app)/template.tsx`: page transition (fade + 8px y)
- [ ] Toast system: `components/motion/Toaster.tsx` + `useToast()` (`aria-live="polite"`)
- [ ] `/` redirects: ADMIN/TECH → `/dashboard` (placeholder page until 4A), USER → `/tickets` (placeholder until 2A)
- [ ] shadcn/ui init + primitives: `button`, `input`, `label`, `card`, `dropdown-menu`, `sheet` (overlay animations driven by Motion, not CSS keyframes)

**Files:** `src/auth.ts`, `src/types/next-auth.d.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/middleware.ts`, `src/lib/{session,errors,rate-limit,utils}.ts`, `src/server/audit.ts`, `src/app/login/page.tsx`, `src/components/auth/LoginForm.tsx`, `src/app/(app)/{layout,template}.tsx`, `src/app/(app)/dashboard/page.tsx` (placeholder), `src/app/(app)/tickets/page.tsx` (placeholder), `src/components/layout/{Sidebar,MobileNav,UserMenu}.tsx`, `src/components/motion/{Toaster,Collapse}.tsx`, `src/components/ui/*`, `components.json`

**Packages to install:** `next-auth@beta`, `zod`; via `npx shadcn@latest init` / `add`: `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`, `@radix-ui/*` (only the primitives listed)

**Database changes:** none (uses `User`, `LoginAttempt`, `AuditLog` from 1A).

**Tests to write:** `rate-limit` window logic extracted as a pure function (`isRateLimited(attempts, now)`) + test; session-guard role mapping test.

**Done when**
- All 3 roles can log in and out.
- `user4` (LOCKED) and `user5` (DISABLED) are refused.
- With the flag on, 5 wrong passwords lock a test account, and further attempts get the rate-limit message.
- USER visiting `/dashboard` is redirected.
- Audit rows `LOGIN_SUCCESS`, `LOGIN_FAILED` and `ACCOUNT_LOCKED` exist.

**Verify (you)**
```powershell
npm run lint; npm run typecheck; npm test
npm run dev
```
1. http://localhost:3000 → redirected to `/login`.
2. Log in `admin@example.com` / `Demo@12345` → lands on `/dashboard` placeholder; logout from user menu.
3. Log in `user1@example.com` → lands on `/tickets`; type http://localhost:3000/dashboard → redirected away.
4. Log in `user4@example.com` → "locked or disabled" message. Same for `user5`.
5. Type a wrong password 5× for `user2@example.com` → account becomes LOCKED (check `npx prisma studio` → User → user2 status). Re-seed to restore: `npm run seed`.
6. Browser DevTools → Application → Cookies → session cookie is `HttpOnly`.

**Commits:** `feat(auth): add auth.js credentials login with roles` · `feat(auth): enforce account status, rate limiting and lockout` · `feat(core): add session guards, error handling and audit helper` · `feat(ui): add app shell, navigation, page transitions and toasts` · `docs: tick phase 1C`

**Risks & assumptions:** Auth.js v5 is still beta. If it blocks, the fallback is a `jose`-signed cookie with the same guards, and I'd explain before switching. Lockout + rate limit interact: rate limit triggers per email+IP, lockout per account.

**Effort:** 3–4 h

---

## Phase 2A — Tickets: list & create

**Goal:** browse and create tickets, with Incidents and Service Requests clearly distinguished.
**Why now:** core entity; needs auth (1C), SLA rules (1B) and seed data (1A).

**Tasks**
- [ ] `src/validation/ticket.ts`: create schema (discriminated union on `kind`: INCIDENT → optional `assetId`; REQUEST → required `requestType`), filters schema (parses `searchParams` safely)
- [ ] `src/server/tickets/queries.ts#listTickets(user, filters)`: USER scoped to `requesterId = me`; filters status, kind, requestType, category, priority, assignee (`me`, `unassigned`, id), SLA state (via `slaWhereClause`), channel; search on title/description (case-insensitive) or `INC-12` / `REQ-12` / `12` → id; order by `createdAt desc`; 20/page; returns total for pagination
- [ ] `src/server/tickets/actions.ts#createTicket`: auth → Zod → `can(ticket.create / createOnBehalf)` → load `SlaPolicy` → `computeDeadlines` → transaction (ticket + `TICKET_CREATED` audit) → `revalidatePath` → redirect
- [ ] List page `/tickets`: filter bar (URL params, debounced search), table on desktop / cards on mobile, columns: ID, title, kind, category, priority, status, SLA, assignee, created
- [ ] Badges: `StatusBadge`, `PriorityBadge`, `SlaBadge` (BREACHED gets a subtle 2s opacity pulse; disabled under reduced motion), `KindBadge`
- [ ] Create page `/tickets/new`: kind toggle (Incident: "Something is broken"; Service Request: "I need something"), request type select (REQUEST), category, priority, title, description, affected asset (USER: own assets; TECH: any)
- [ ] TECH/ADMIN only: "On behalf of" employee picker + channel (PHONE / EMAIL / WALK_IN); USER tickets → `PORTAL`, `createdById = requesterId`
- [ ] `dir="auto"` on titles/descriptions everywhere
- [ ] `loading.tsx` skeleton rows, empty state ("No tickets match these filters" + clear filters), `error.tsx`
- [ ] Motion: `StaggerList` (first 20 rows, 0.03 s stagger), `AnimatePresence` + `layout` on filter changes, `Collapse` for field errors, `SuccessCheck` then redirect to the new ticket

**Files:** `src/validation/ticket.ts`, `src/server/tickets/{queries,actions}.ts`, `src/app/(app)/tickets/{page,loading,error}.tsx`, `src/app/(app)/tickets/new/page.tsx`, `src/components/tickets/{TicketTable,TicketCard,TicketFilters,TicketForm,StatusBadge,PriorityBadge,SlaBadge,KindBadge}.tsx`, `src/components/shared/{Pagination,EmptyState,ErrorState,SkeletonRows}.tsx`, `src/components/motion/{StaggerList,AnimatedBadge,SuccessCheck}.tsx`, `src/lib/format.ts` (ticket number, Cairo dates)

**Packages to install:** shadcn `table`, `select`, `textarea`, `badge`, `skeleton`, `radio-group` (local Radix deps)

**Database changes:** none.

**Tests to write:** `validation/ticket` (incident vs request rules, filters parsing rejects garbage), `parseTicketSearch("INC-000012") → 12`, ticket number formatting.

**Done when**
- USER sees only their own tickets; TECH/ADMIN see all.
- All filters, search and pagination work and survive refresh (URL params).
- A new CRITICAL incident gets `respondBy = createdAt + 60 min` and `dueAt = createdAt + 240 min`.
- An on-behalf ticket shows requester ≠ creator with the right channel.
- A `TICKET_CREATED` audit row exists.

**Verify (you)**
1. Log in `user1@example.com` → `/tickets` → only user1's tickets.
2. Click **New ticket** → Incident → Network, Critical → submit → success check → detail URL (detail page itself comes in 2B; shows a placeholder).
3. In Prisma Studio, check the new ticket's `respondBy` / `dueAt` (60/240 min after `createdAt`).
4. Log in `tech1@example.com` → http://localhost:3000/tickets?sla=BREACHED&category=NETWORK → only breached network tickets, with pulsing red badge.
5. Search `INC-000003` → exactly that ticket.
6. As `tech1` → New ticket → Service Request → Password reset → On behalf of `user2`, channel Phone → submit.
7. Enable reduced motion → no stagger, no pulse.

**Commits:** `feat(tickets): add ticket list with filters, search and pagination` · `feat(tickets): add create form for incidents and service requests with sla deadlines` · `feat(tickets): allow technicians to log tickets on behalf of employees` · `feat(ui): animate ticket list and badges` · `docs: tick phase 2A`

**Risks & assumptions:** the SLA filter is computed at query time, so "at risk" needs a DB expression (`dueAt - (dueAt-createdAt)*0.25 < now`). If Prisma can't express it, I'll use a parameterized `$queryRaw` for the ID list, documented.

**Effort:** 5–6 h

---

## Phase 2B — Tickets: detail & workflow

**Goal:** the complete ticket lifecycle with business rules and audit entries.
**Why now:** builds on 2A tickets. The troubleshooting panel (2C) and KB panel (3B) plug into this page.

**Tasks**
- [ ] `/tickets/[id]`: `notFound()` if missing **or not visible** to the user (don't leak existence)
- [ ] Header: number, title, kind/request type, status/priority/SLA badges, requester, created by + channel, assignee, asset link, respond-by / due (relative time + Cairo time), first response
- [ ] Timeline: merge comments + audit events (status, priority, assignment, asset link) sorted by time. **USER payload excludes** internal comments and internal-only events (filtered in the query, not in the UI)
- [ ] `addComment` (USER: public, own tickets; TECH/ADMIN: public or internal). The first **public** TECH/ADMIN comment sets `firstResponseAt`
- [ ] `assignToMe` (TECH/ADMIN): sets technician, `firstResponseAt` if empty, auto OPEN→IN_PROGRESS; `assignTo(technicianId)` + unassign (ADMIN)
- [ ] `changeStatus`: `validateTransition` server-side; **Resolve dialog** with required resolution note, sets `resolvedAt`; reopen (RESOLVED→IN_PROGRESS) clears `resolvedAt`; CLOSED is final
- [ ] `changePriority`: recompute `respondBy`/`dueAt` from `createdAt`; audit old→new
- [ ] `linkAsset` / unlink (TECH/ADMIN): searchable picker (active assets)
- [ ] Every action: auth → Zod → `can()` → domain rule → transaction (change + audit) → `revalidatePath`; returns `{ok, error}` → toast
- [ ] Empty slots on the page for **Troubleshooting** (2C) and **Knowledge base** (3B)
- [ ] Motion: `TimelineItem` enter animation (new items only), `Modal` (scale/fade, `AnimatePresence`), status dropdown animation, hover/tap on buttons, toasts on success/error

**Files:** `src/app/(app)/tickets/[id]/{page,loading,not-found}.tsx`, `src/server/tickets/{queries,actions,timeline}.ts`, `src/validation/{comment,ticket-actions}.ts`, `src/components/tickets/{TicketHeader,Timeline,CommentForm,StatusControl,PriorityControl,AssignControl,AssetPicker,ResolveDialog}.tsx`, `src/components/motion/{Modal,TimelineItem}.tsx`

**Packages to install:** shadcn `dialog`, `popover`, `command` (asset picker)

**Database changes:** none.

**Tests to write:** `timeline.ts` merge/sort + **internal filtering for USER** (pure function); `firstResponse` rule (`shouldSetFirstResponse(actor, comment, ticket)`).

**Done when**
- A full lifecycle OPEN → IN_PROGRESS → ON_HOLD → IN_PROGRESS → RESOLVED → (reopen) → RESOLVED → CLOSED works.
- Invalid transitions are rejected by the server.
- USER's page source contains no internal notes.
- Every change produces an audit row and a timeline entry.

**Verify (you)**
1. Log in `tech1@example.com` → open an OPEN ticket → **Assign to me** → status becomes In progress, first response set (timeline shows both).
2. Add an **internal note** "Checked switch port" and a **public reply** "We're looking into it".
3. **Change status → On hold → In progress**. Then **Resolve** with an empty note → blocked with an error. Add a note → Resolved.
4. **Reopen** → In progress → Resolve again → **Close**.
5. Change priority on another ticket from Low to High → due date moves earlier; timeline shows "Priority Low → High".
6. Log in `user1@example.com`, open one of user1's tickets → public reply visible, internal note **not** visible. Press `Ctrl+U` (view source) and search "Checked switch port" → no match.
7. As `user1`, open http://localhost:3000/tickets/2 (owned by another user) → 404.

**Commits:** `feat(tickets): add ticket detail page and timeline` · `feat(tickets): add comments and internal notes with first response tracking` · `feat(tickets): add assignment, status and priority workflow` · `feat(tickets): link assets to tickets` · `docs: tick phase 2B`

**Risks & assumptions:** timeline is derived from AuditLog (no events table). Internal events for USER = internal comments only; status changes stay visible to the requester (realistic).

**Effort:** 5–6 h

---

## Phase 2C — Troubleshooting module

**Goal:** technicians document diagnostics as evidence linked to tickets: steps, commands, outputs, root cause, solution.
**Why now:** needs the ticket detail page (2B). It's the project's key differentiator, so it's built and deployed (2D) early.

**Tasks**
- [ ] `src/domain/commands.ts` — **static catalog, documentation only, never executed**. Each entry: `id`, `shell` (CMD/POWERSHELL), `syntax`, `purpose`, `whatToLookFor`, `issueTypes[]`
  - CMD: `ipconfig /all`, `ipconfig /release`, `ipconfig /renew`, `ipconfig /flushdns`, `ipconfig /displaydns`, `ping <host>`, `tracert <host>`, `pathping <host>`, `nslookup <name>`, `arp -a`, `route print`, `netstat -ano`, `netsh wlan show interfaces`, `sfc /scannow`, `DISM /Online /Cleanup-Image /RestoreHealth`, `chkdsk C: /scan`, `tasklist`, `gpupdate /force`, `gpresult /r`, `whoami /groups`
  - PowerShell: `Test-NetConnection <host> -Port <n>`, `Resolve-DnsName <name>`, `Get-NetIPConfiguration`, `Get-NetAdapter`, `Get-Printer`, `Get-Service Spooler`, `Restart-Service Spooler`, `Get-Process | Sort-Object CPU -Descending | Select-Object -First 10`
- [ ] `src/validation/troubleshooting.ts`: case + step schemas (output ≤ 20,000 chars, command ≤ 500, required action/finding)
- [ ] `src/server/troubleshooting/{queries,actions}.ts`: `startCase`, `updateCase` (issue type, reported issue, symptoms, root cause, solution, resolution notes, responsible tech), `addStep`, `updateStep`, `deleteStep`, `reorderSteps`, `markSolved`; all TECH/ADMIN only (`case.manage`), audited (`CASE_STARTED`, `STEP_ADDED`, `ROOT_CAUSE_SET`, `CASE_SOLVED`…)
- [ ] **Resolve guard** wired into `changeStatus` → RESOLVED: `canResolveWithCase` server-side; the resolve dialog pre-fills the user-facing note from the case solution
- [ ] Ticket detail → **Troubleshooting panel** (TECH/ADMIN only; never queried for USER): "Start troubleshooting" → case form; ordered steps list; **command picker** (search the catalog by name/issue type, shows purpose + "what to look for") or free-text command; shell selector; output textarea (monospace) with a "redact sensitive data" hint; result PASS/FAIL/INFO; finding
- [ ] Output display: `<pre>` (React-escaped text, never HTML), collapsed after 12 lines with "Show more", copy button
- [ ] Case events appear in the ticket timeline as internal items
- [ ] `/troubleshooting` list (TECH/ADMIN): filters issue type, technician, open/solved; search symptoms/root cause; links to case detail
- [ ] `/troubleshooting/[id]`: read-friendly case report (problem → steps with evidence → root cause → solution), link back to ticket
- [ ] `seed/troubleshooting.ts`: **8 cases** on `INC-000001…008` with realistic outputs:
  1. IP configuration: static IP in wrong subnet (`ipconfig /all`, `ping` gateway fails) → set DHCP
  2. DNS failure: `ping 8.8.8.8` OK, `nslookup` times out → wrong DNS server, fixed + `ipconfig /flushdns`
  3. DHCP: `169.254.x.x` APIPA (`ipconfig /all`, `ipconfig /renew` fails) → DHCP scope exhausted
  4. Default gateway unreachable: `ping` gateway fails, `arp -a` missing entry → VLAN mis-assignment on switch port
  5. Network connectivity: "Network cable unplugged", `Get-NetAdapter` Disconnected → faulty patch cable
  6. Slow Windows: disk 100%, `sfc /scannow` found corrupt files → `DISM` + `sfc`, disabled startup apps
  7. Printer offline: `Test-NetConnection` printer IP fails, printer DHCP IP changed → DHCP reservation + port update; spooler restart
  8. User account access: repeated lockouts → stale saved credentials on phone (Wi-Fi), cleared + unlocked
- [ ] Motion: steps enter/reorder with `layout`, output `Collapse`, panel open/close

**Files:** `src/domain/commands.ts`, `src/validation/troubleshooting.ts`, `src/server/troubleshooting/{queries,actions}.ts`, `src/server/tickets/actions.ts` (resolve guard), `src/app/(app)/troubleshooting/{page,loading}.tsx`, `src/app/(app)/troubleshooting/[id]/page.tsx`, `src/components/troubleshooting/{TroubleshootingPanel,CaseForm,StepList,StepForm,CommandPicker,CommandOutput,CaseReport}.tsx`, `prisma/seed/troubleshooting.ts`

**Packages to install:** none expected (reuses shadcn `command`, `tabs` if needed).

**Database changes:** none (models exist since 1A). New seed module `troubleshooting.ts`.

**Tests to write:** `commands.ts` catalog integrity (unique ids, every issue type covered by ≥ 1 command, required fields); `filterCommands(query, issueType)`; resolve-guard integration via `validateResolve(ticket, case)`; step reorder helper.

**Done when**
- A technician can start a case, add steps with commands and pasted output, set root cause/solution, and resolve.
- Resolving is blocked while the case is incomplete.
- USER sees none of the case (not even in the payload).
- 8 seeded cases browse cleanly in `/troubleshooting`.
- No code path executes commands (grep shows no `child_process`/`exec`).

**Verify (you)**
```powershell
npm run seed
npm run dev
```
1. Log in `tech1@example.com` → open an OPEN NETWORK incident (not 1–8) → **Assign to me** → **Start troubleshooting** → issue type DNS, fill symptoms.
2. **Add step** → command picker → type "nslookup" → pick `nslookup <name>` → paste output:
   `DNS request timed out. timeout was 2 seconds. *** Request to UnKnown timed-out` → result FAIL → finding "DNS server not responding".
3. Try **Resolve** → blocked ("Troubleshooting case needs root cause and solution").
4. Fill root cause + solution → Resolve → the note is pre-filled from the solution → confirm.
5. http://localhost:3000/troubleshooting → filter **DHCP** → open the seeded APIPA case → evidence shows `169.254.x.x`.
6. Log in `user1@example.com`, open one of user1's resolved tickets → only the resolution note; no troubleshooting panel. `Ctrl+U` → search "ipconfig" → no match.
7. `Select-String -Path src -Pattern "child_process","exec(" -Recurse` → no results in app code.

**Commits:** `feat(troubleshooting): add windows command catalog` · `feat(troubleshooting): add cases and diagnostic steps on tickets` · `feat(troubleshooting): enforce resolve guard and timeline integration` · `feat(troubleshooting): add case list and report pages` · `feat(db): seed 8 troubleshooting scenarios` · `docs: tick phase 2C`

**Risks & assumptions:** pasted outputs could contain real hostnames or usernames (UI hint to redact; seed uses fake data only). Case is optional per ticket, but once started it must be complete to resolve.

**Effort:** 6–8 h

---

## Phase 2D — Preview deploy (Vercel + Neon)

**Goal:** prove the app builds and runs on Vercel with Neon **before** adding more features.
**Why now:** catches serverless, Prisma, Auth.js and env-var problems early, while the codebase is still small.

**Tasks**
- [ ] **You:** reset the Neon password (it appeared in chat): Neon Console → *Roles* → `neondb_owner` → *Reset password*, then update both URLs in **`.env`** yourself
- [ ] **You:** create a Neon branch `preview` (Neon Console → *Branches* → *Create branch* from `main`) and copy its pooled + direct URLs into a new local file **`.env.preview`** (gitignored)
- [ ] **You:** create an **empty** GitHub repo (no README); I give you `git remote add origin …` + `git push -u origin main`
- [ ] `package.json`: `vercel-build` = `prisma migrate deploy && next build`; `seed:preview` = `tsx --env-file=.env.preview prisma/seed/index.ts`
- [ ] `.gitignore` confirms `.env*` ignored, `!.env.example`
- [ ] **You (Vercel dashboard):** *Add New → Project → Import* the GitHub repo; Build Command `npm run vercel-build`; env vars for **Preview + Production** scopes: `DATABASE_URL`, `DIRECT_URL` (preview branch URLs), `AUTH_SECRET` (new value generated locally), `AUTH_TRUST_HOST=true`, `ACCOUNT_LOCKOUT_ENABLED=false`
- [ ] Seed the preview DB from your machine: `npm run seed:preview`
- [ ] Smoke test on the Vercel URL (below); fix any deploy-only issues
- [ ] Note the preview URL in PHASES.md (not yet in README)

**Files:** `package.json`, `.gitignore`, possibly `next.config.ts` (only if a deploy fix is needed)

**Packages to install:** none (no Vercel CLI; dashboard only).

**Database changes:** none. Migrations are applied to the Neon `preview` branch by `prisma migrate deploy` during the Vercel build.

**Tests to write:** none new; CI-equivalent run of `npm run build` locally first.

**Done when**
- The Vercel deployment is green.
- `/api/health` on the Vercel URL → `db: "up"`.
- `admin`, `tech1`, `user1` can log in.
- The 2C verification flow works on the deployed app.

**Verify (you)**
```powershell
npm run build          # must pass locally before pushing
git push
npm run seed:preview
```
- Open `https://<your-project>.vercel.app/api/health` → `"db":"up"`.
- Log in `tech1@example.com` / `Demo@12345` → open `/troubleshooting` → seeded cases visible.
- Log in `user1@example.com` → `/tickets` → only own tickets.
- Wrong password 6× for `user2` → rate-limited, but **not locked** (flag is false).

**Commits:** `chore(deploy): add vercel build script with prisma migrate deploy` · `chore(deploy): add preview seed script` · `docs: tick phase 2D`

**Risks & assumptions:** Vercel free (Hobby) plan; Neon free tier branch limits; Auth.js may need `AUTH_TRUST_HOST` / `AUTH_URL` on Vercel. Visitors can edit demo data (re-run `npm run seed:preview`).

**Effort:** 1–2 h

---

## Phase 3A — Assets (hardware inventory, no software)

**Goal:** realistic hardware inventory linked to users, departments and tickets.
**Why now:** the asset link on tickets (2B) already uses seeded assets; this adds full management. The dashboard (4A) needs it.

**Tasks**
- [ ] `src/validation/asset.ts`: all fields, `network.ts` validators (IPv4, MAC normalised), tag pattern `IT-XXX-0000`, dates (warranty ≥ purchase), RAM/storage positive ints; type-aware (CPU/RAM/storage/OS optional/hidden for PRINTER, SWITCH, ROUTER, AP, PHONE)
- [ ] `src/server/assets/queries.ts`: list (search tag/name/serial/IP/MAC/assigned user; filters type, status, department, location, warranty `expiring` ≤ 30 days / `expired`; 20/page). USER → only own assets (read-only)
- [ ] `src/server/assets/actions.ts`: `createAsset`, `updateAsset` (ADMIN), `setAssetStatus` ACTIVE ↔ UNDER_MAINTENANCE (TECH/ADMIN), `retireOrDeleteAsset` (ADMIN: linked to tickets → RETIRED; else hard delete); unique tag/serial → friendly field error; all audited with changed fields in metadata
- [ ] `/assets` list (table/cards), badges: status, **Warranty expiring** (≤ 30 days), **Expired**
- [ ] `/assets/new`, `/assets/[id]/edit` (ADMIN)
- [ ] `/assets/[id]`: specs, OS, network (IP/MAC), assigned user + department, location, purchase/warranty, **ticket history** (with status/SLA badges), **change history** (from AuditLog)
- [ ] USER "My devices" view (same list, scoped)
- [ ] Motion: list stagger + layout on filter changes, card hover, form error collapse, success check

**Files:** `src/validation/asset.ts`, `src/server/assets/{queries,actions}.ts`, `src/app/(app)/assets/{page,loading,error}.tsx`, `src/app/(app)/assets/new/page.tsx`, `src/app/(app)/assets/[id]/{page,loading}.tsx`, `src/app/(app)/assets/[id]/edit/page.tsx`, `src/components/assets/{AssetTable,AssetFilters,AssetForm,AssetSpecs,WarrantyBadge,AssetStatusBadge,AssetHistory}.tsx`, `src/domain/warranty.ts`

**Packages to install:** none expected.

**Database changes:** none (Asset model exists). Seed unchanged.

**Tests to write:** `warranty.ts` (`getWarrantyState(warrantyEnd, now)` → ok / expiring / expired, 30-day boundary); `validation/asset` (invalid MAC/IP, printer without CPU OK, warranty before purchase ❌); retire-vs-delete decision (`decideAssetRemoval(linkedTicketCount)`).

**Done when**
- ADMIN can create/edit/retire/delete.
- TECH can toggle maintenance only.
- USER sees only own devices.
- Retiring a linked asset keeps its ticket history.
- Warranty badges are correct.

**Verify (you)**
1. Log in `admin@example.com` → `/assets` → filter **Warranty: expiring** → ~3 assets with an amber badge.
2. **New asset** → type Laptop, MAC `aa-bb-cc-dd-ee-ff` → saved as `AA:BB:CC:DD:EE:FF`; enter IP `10.10.300.5` → field error.
3. Create with an existing serial → "Serial already exists" field error.
4. Open an asset that has tickets → **Delete** → becomes **Retired** (history kept). Delete an asset with no tickets → removed.
5. Log in `tech1@example.com` → asset detail → **Set Under maintenance** works; Edit button hidden; http://localhost:3000/assets/new → redirected/403.
6. Log in `user1@example.com` → `/assets` → only user1's devices, no edit controls.

**Commits:** `feat(assets): add asset list with search and filters` · `feat(assets): add create/edit with hardware specs and validation` · `feat(assets): add maintenance status and retire rule` · `feat(assets): add detail page with ticket and change history` · `docs: tick phase 3A`

**Risks & assumptions:** software inventory is deferred to **P2-3**. Department on an asset is independent of the assigned user's department (shared devices such as printers).

**Effort:** 4–5 h

---

## Phase 3B — Structured troubleshooting knowledge base

**Goal:** structured KB articles connected to tickets and troubleshooting cases.
**Why now:** needs tickets (2B) and cases (2C) for links, suggestions and "create from case".

**Tasks**
- [ ] `src/validation/kb.ts`: title, category, issue type, problem, symptoms, possible causes, diagnostic steps (markdown ≤ 20k), commands (array `{shell, command, purpose}` ≤ 30), solution (markdown ≤ 20k), tags (≤ 10, lowercase)
- [ ] `src/server/kb/{queries,actions}.ts`: list/search (title, problem, symptoms, tags), filters (category, issue type); `createArticle`, `updateArticle` (TECH/ADMIN), `deleteArticle` (ADMIN); `linkArticleToTicket` / `unlink` (TECH/ADMIN); all audited
- [ ] `/kb` list (cards), `/kb/[id]` sections: **Problem · Symptoms · Possible causes · Diagnostic steps · Commands used** (table) **· Solution · Tags · Related tickets · Related troubleshooting cases · Source case**
- [ ] `Markdown` component: `react-markdown` + `remark-gfm` + `rehype-sanitize`; code blocks styled for CMD/PowerShell; no `dangerouslySetInnerHTML`
- [ ] Editor `/kb/new`, `/kb/[id]/edit`: write/preview tabs, command rows (pick from catalog or custom)
- [ ] **Create from case:** button on solved cases → `/kb/new?fromCase=<id>` pre-fills problem, symptoms, causes (root cause), diagnostic steps (generated from steps), commands (from steps), solution; sets `sourceCaseId`
- [ ] `src/domain/kb-suggest.ts`: score = issue type match (if case) + category match + keyword overlap (title/description tokens vs title/symptoms/tags, stop-words removed); top 3
- [ ] Ticket detail → **Knowledge base panel** (TECH/ADMIN): linked articles + suggestions with one-click **Link**; USER sees linked articles as "Helpful articles"
- [ ] `seed/kb.ts`: **exactly 12 articles**, each with problem, symptoms, possible causes, diagnosis using `ipconfig /all`, `ping`, `nslookup`, `tracert`, `Test-NetConnection` (as relevant), commands table, step-by-step fix; seeded links to related seeded tickets
  1. PC gets a 169.254.x.x address (DHCP failure / APIPA)
  2. Internet works by IP but not by name (DNS resolution failure)
  3. "Windows has detected an IP address conflict"
  4. Cannot reach the default gateway
  5. Wi-Fi connected but no internet access
  6. Slow internet: step-by-step diagnosis
  7. Windows PC running slow (high CPU/disk, corrupted system files)
  8. Network printer offline or not found (incl. stuck print spooler)
  9. User account locked out repeatedly (stale saved credentials)
  10. Shared folder access denied (share/NTFS permissions, SMB port 445)
  11. Remote Desktop (RDP) connection fails
  12. Duplex mismatch / CRC errors on a switch port
  *(Merged "network printer not found" + "print spooler stuck" into #8 to reach 12.)*
- [ ] Motion: card grid stagger + layout on search, write/preview crossfade

**Files:** `src/validation/kb.ts`, `src/server/kb/{queries,actions}.ts`, `src/domain/kb-suggest.ts`, `src/app/(app)/kb/{page,loading}.tsx`, `src/app/(app)/kb/new/page.tsx`, `src/app/(app)/kb/[id]/{page,loading}.tsx`, `src/app/(app)/kb/[id]/edit/page.tsx`, `src/components/kb/{ArticleCard,ArticleView,Markdown,ArticleEditor,CommandRows,KbPanel,SuggestedArticles}.tsx`, `prisma/seed/kb.ts`

**Packages to install:** `react-markdown`, `remark-gfm`, `rehype-sanitize`

**Database changes:** none (models exist). New seed module `kb.ts` (+ `TicketKbLink` rows).

**Tests to write:** `kb-suggest` (DNS case → DNS article first; category-only fallback; stop-words ignored; top-3 limit); `validation/kb` (limits, tags normalisation); `caseToArticleDraft(case)` mapping.

**Done when**
- Searching "169.254" returns article #1.
- A DNS case ticket suggests article #2 first.
- Article ↔ ticket ↔ case links navigate both ways.
- `<script>` in markdown renders as inert text.
- Create-from-case pre-fills correctly.

**Verify (you)**
1. Log in `user1@example.com` → `/kb` → search `169.254` → "PC gets a 169.254.x.x address…" → open → commands table shows `ipconfig /all`, `ipconfig /renew`.
2. Log in `tech1@example.com` → open `INC-000002` (DNS case) → KB panel suggests "Internet works by IP but not by name" first → **Link**.
3. Open that article → **Related tickets** shows `INC-000002`, **Related cases** shows its case.
4. `/troubleshooting` → open the case you solved in 2C → **Create KB article** → form pre-filled → save.
5. Edit any article → add `<script>alert(1)</script>` in the solution → save → no alert, text shown or stripped.
6. Log in `user1@example.com` → http://localhost:3000/kb/new → redirected/403.

**Commits:** `feat(kb): add structured articles, list and search` · `feat(kb): add editor with sanitized markdown preview` · `feat(kb): link articles to tickets and suggest related articles` · `feat(kb): create article from troubleshooting case` · `feat(db): seed 12 troubleshooting articles` · `docs: tick phase 3B`

**Risks & assumptions:** keyword suggestion is simple token overlap (no full-text search engine). Enough for a portfolio and explainable in interviews.

**Effort:** 5–6 h

---

## Phase 4A — Operational dashboard

**Goal:** focused IT support KPIs for technicians and admins.
**Why now:** needs tickets, cases, assets and KB data to be meaningful. Last MVP feature.

**Tasks**
- [ ] `src/server/dashboard/queries.ts` (parallel `Promise.all` of `count`/`groupBy`/`aggregate`):
  - KPI: total tickets, open (OPEN + IN_PROGRESS), pending (ON_HOLD), resolved (RESOLVED + CLOSED), SLA breaches (open breached + resolved late), average resolution time (resolved in last 30 days)
  - Tickets by priority, by category (open tickets)
  - Asset distribution by type and by status
  - Technician workload (open assigned / resolved last 30 days per tech)
  - Warranty expiring ≤ 30 days (top 5)
  - Recent audit entries (ADMIN: last 10 overall; TECH: own last 10)
- [ ] `/dashboard` page (TECH/ADMIN; USER redirected): KPI cards link to the matching filtered list (e.g. breaches → `/tickets?sla=BREACHED`)
- [ ] Components: `KpiCard` + `CountUp` (≤ 1 s, final value immediately under reduced motion), `BarList` with `AnimatedBar` (`whileInView`, `once: true`, `scaleX` transform), `WorkloadTable`, `WarrantyList`, `RecentActivity`
- [ ] `loading.tsx` shimmer skeleton matching the layout (no layout shift)
- [ ] `src/domain/metrics.ts`: `averageResolutionMinutes`, `formatDuration`

**Files:** `src/server/dashboard/queries.ts`, `src/domain/metrics.ts`, `src/app/(app)/dashboard/{page,loading}.tsx`, `src/components/dashboard/{KpiCard,BarList,WorkloadTable,WarrantyList,RecentActivity}.tsx`, `src/components/motion/{CountUp,AnimatedBar}.tsx`

**Packages to install:** none.

**Database changes:** none.

**Tests to write:** `metrics.ts` (average with none/one/many, duration formatting `1d 4h`); breach counting consistency with `getSlaState` on fixtures.

**Done when**
- Every KPI matches the corresponding filtered list.
- Bars and count-up animate once.
- With reduced motion, final values show instantly.
- USER can't access the dashboard.
- No layout shift between skeleton and content.

**Verify (you)**
1. Log in `admin@example.com` → `/dashboard` → numbers count up, bars grow.
2. Click **SLA breaches** → `/tickets?sla=BREACHED` → the list total equals the KPI.
3. Compare **Tickets by category → Network** with `/tickets?category=NETWORK&status=OPEN` (+ in progress).
4. Asset distribution totals equal `/assets` total.
5. Log in `tech1@example.com` → dashboard shows "My recent activity" instead of the global audit list.
6. Log in `user1@example.com` → http://localhost:3000/dashboard → redirected to `/tickets`.
7. DevTools → Performance → enable 4× CPU throttle → reload → no jank; reduced motion on → numbers appear instantly.

**Commits:** `feat(dashboard): add kpi queries and cards` · `feat(dashboard): add priority, category, asset and workload widgets` · `feat(ui): animate dashboard kpis and bars with skeleton loading` · `docs: tick phase 4A`

**Risks & assumptions:** "Pending" = ON_HOLD. Average resolution uses `resolvedAt − createdAt` (calendar time, consistent with the SLA simplification).

**Effort:** 4–5 h

---

# ═══════════════ MVP CUT LINE ═══════════════

> Everything above is the MVP feature set. The **MVP release** phases below make it presentable and production-deployed. *(Placement to be confirmed by you; see "Consequences" at the top.)*

## Phase 4B — Admin: SLA policy editor & audit log viewer *(MVP release)*

**Goal:** the admin tools required by the original spec (departments CRUD deferred to P2-4).
**Why now:** small, self-contained; README screenshots and the interview story (audit trail, SLA config) need it.

**Tasks**
- [ ] `/admin/sla`: table of 4 priorities, edit respond/resolve minutes (Zod: positive ints, respond ≤ resolve, ≤ 30 days); audited old→new; helper text: "applies to new tickets and later priority changes"
- [ ] `/admin/audit`: filters (user, action, entity, date range), 50/page, collapsible JSON metadata (rendered as escaped text), link to the entity when it exists
- [ ] Nav: "Admin" section visible to ADMIN only; every page/action `requireRole("ADMIN")`

**Files:** `src/app/(app)/admin/{layout.tsx,sla/page.tsx,audit/page.tsx,audit/loading.tsx}`, `src/server/admin/{sla,audit}.ts`, `src/validation/{sla,audit-filters}.ts`, `src/components/admin/{SlaPolicyForm,AuditTable,AuditFilters,JsonViewer}.tsx`

**Packages to install:** none.

**Database changes:** none.

**Tests to write:** `validation/sla` (respond > resolve ❌, zero ❌); audit filter parsing; `can(admin.*)` already covered.

**Done when:** SLA changes affect new tickets; the audit viewer filters correctly; TECH/USER are blocked on pages **and** actions.

**Verify (you)**
1. `admin@example.com` → `/admin/sla` → set HIGH to 120 / 360 → save → toast.
2. Create a HIGH ticket → due = created + 360 min.
3. `/admin/audit` → filter action `SLA_POLICY_UPDATED` → your change with old/new values.
4. `tech1@example.com` → http://localhost:3000/admin/sla → redirected/403.

**Commits:** `feat(admin): add sla policy editor` · `feat(admin): add audit log viewer with filters` · `docs: tick phase 4B`

**Effort:** 2–3 h

---

## Phase 5A — Polish, accessibility, motion QA, security review *(MVP release)*

**Goal:** production-quality UX and a security pass.
**Why now:** all MVP features exist; polish once rather than per feature.

**Tasks**
- [ ] Motion QA: reduced motion → no transforms/pulses; no animation > 0.5 s except count-up; only `transform`/`opacity`; stagger limited to first page
- [ ] Mobile QA at 375 px + 4× CPU throttle; Lighthouse mobile CLS ≈ 0, a11y ≥ 95
- [ ] Accessibility: labels/`aria-describedby` on errors, visible focus rings, keyboard for dialogs/menus/command picker, contrast AA, `aria-live` toasts
- [ ] Arabic check: create ticket/comment/KB with Arabic text → layout intact (`dir="auto"`)
- [ ] Loading / empty / error / `not-found.tsx` on every route; global `error.tsx` without stack traces
- [ ] Security: every Server Action calls `requireUser` + `can()` (checklist per file); every input Zod-parsed; no `dangerouslySetInnerHTML`; outputs/metadata rendered as text; security headers in `next.config.ts` (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`); `.env` not in git history
- [ ] `npm run build` with zero warnings that matter

**Files:** various components, `next.config.ts`, `src/app/{not-found,error,global-error}.tsx`, `docs/qa-checklist.md` (results)

**Packages to install:** none.

**Database changes:** none.

**Tests to write:** add missing tests found during review (e.g. a permission edge case).

**Done when:** QA checklist complete in `docs/qa-checklist.md`; `npm run build` clean; Lighthouse results recorded.

**Verify (you)**
```powershell
npm run build; npm start     # http://localhost:3000 (production mode)
git log --all --full-history -- .env    # must print nothing
```
- Chrome DevTools → Lighthouse → Mobile → run on `/tickets` and `/dashboard`.
- Tab through `/tickets/new` with the keyboard only → every field reachable, errors announced.

**Commits:** `fix(ui): motion, accessibility and responsive polish` · `chore(security): add security headers and review fixes` · `docs: add qa checklist results` · `docs: tick phase 5A`

**Effort:** 4–5 h

---

## Phase 5B — README (core portfolio documentation) *(MVP release)*

**Goal:** a README that lets a recruiter or interviewer understand, run and evaluate the project in 5 minutes.
**Why now:** features are final, so screenshots and descriptions stay accurate.

**Tasks**
- [ ] README sections: overview & objectives; feature list; **IT support concepts demonstrated** (short section: ITIL incident vs request, SLA, first response, escalation, root cause, asset management, least privilege, audit trail, knowledge-centered support); architecture (Mermaid); ERD (Mermaid); **ticket lifecycle** (status diagram + SLA rules); troubleshooting scenarios summary (8 cases, table); asset management workflow (short); tech decisions; **setup & installation** (PowerShell); **environment variables table**; demo accounts; testing; deployment; screenshots; known limitations; "What I learned"; **"How to present this project in an interview"** (lifecycle, SLA, RBAC, audit log, troubleshooting, design decisions + likely questions)
- [ ] **Known limitations** include: *"The SLA clock is not paused while a ticket is On hold (24/7 calendar time) — a known simplification; business hours and pause-on-hold are possible extensions."* Also: commands are documentation only, never executed; no Active Directory integration
- [ ] Screenshots → `docs/screenshots/` (login, ticket list, ticket detail + troubleshooting panel, KB article, assets, dashboard, audit log, mobile view)

**Files:** `README.md`, `docs/screenshots/*.png`

**Packages to install:** none.

**Database changes:** none.

**Tests to write:** none.

**Done when:** a fresh clone can be set up by following the README alone; you've reviewed it.

**Verify (you)**
- Read README on GitHub (Mermaid renders there).
- Optional fresh-clone test: clone to a new folder → follow README → app runs.

**Commits:** `docs: write readme with architecture, lifecycle and interview guide` · `docs: add screenshots` · `docs: tick phase 5B`

**Effort:** 3–4 h

---

## Phase 5C — Production deploy & smoke test *(MVP release)*

**Goal:** public demo on the production Neon branch.
**Why now:** everything is polished and documented; preview deploy (2D) already proved the pipeline.

**Tasks**
- [ ] **You:** create a Neon branch `production` (or use `main`) and put its URLs in Vercel **Production** env vars (keep the `preview` branch for Preview deployments); `ACCOUNT_LOCKOUT_ENABLED=false`; fresh `AUTH_SECRET`
- [ ] Add a local gitignored `.env.production.local` (you fill it in) + script `seed:prod` = `tsx --env-file=.env.production.local prisma/seed/index.ts` (seed guard allows it because `VERCEL_ENV` isn't set locally)
- [ ] Promote/redeploy production; run `npm run seed:prod` once
- [ ] Smoke test (below) on the production URL
- [ ] README: live URL + demo accounts; tick PLAN.md + PHASES.md MVP sections

**Packages to install:** none.

**Database changes:** migrations applied to the production branch by `vercel-build`.

**Done when:** live URL passes the smoke test for all 3 roles.

**Verify (you): smoke test**
- [ ] `/api/health` → db up
- [ ] `user1`: create incident, see own tickets only, read KB article
- [ ] `tech1`: assign to me, troubleshooting case with a step, link KB article, resolve with note, close
- [ ] `admin`: dashboard numbers, SLA editor, audit log shows the actions above
- [ ] `user4` (locked) refused; wrong password 6× → rate-limited but not locked
- [ ] Mobile phone check of `/tickets` and `/dashboard`

**Commits:** `chore(deploy): add production seed script` · `docs: add live demo link` · `docs: tick mvp release`

**Effort:** 1 h

---

# ═══════ MVP RELEASED — STOP: Project Phase 2 starts only after your confirmation ═══════

# Project Phase 2

## P2-1 — User administration *(from PLAN 3C, part 1)*

**Goal:** ADMIN manages accounts; forced password change works.
**Why first in Phase 2:** password resets (P2-2) rely on `mustChangePassword` and the `/change-password` flow.

**Tasks**
- [ ] `/users` (ADMIN): list with search + filters (role, status, department)
- [ ] Create user (name, email, department, job title, role, temp password ≥ 10 chars, shown once) → `mustChangePassword = true`
- [ ] Edit employee info; **disable / enable**; **change role** (no self-demotion, never remove the last ADMIN); **unlock** (ADMIN any non-self; TECH USER-role only, via `can()`)
- [ ] `/change-password` + middleware/layout redirect when `mustChangePassword` (session refreshed after change)
- [ ] `domain/user-admin.ts`: `canChangeRole(actor, target, newRole, adminCount)`, `canUnlock(actor, target)`
- [ ] Audit: `USER_CREATED`, `USER_UPDATED`, `ACCOUNT_DISABLED`, `ACCOUNT_ENABLED`, `ACCOUNT_UNLOCKED`, `ROLE_CHANGED`, `PASSWORD_CHANGED`
- [ ] Extend `permissions.ts` with `user.*` actions

**Files:** `src/app/(app)/users/{page,new/page,[id]/edit/page}.tsx`, `src/app/change-password/page.tsx`, `src/server/users/{queries,actions}.ts`, `src/validation/user.ts`, `src/domain/user-admin.ts` (+ test), `src/components/users/*`

**Packages:** none · **DB changes:** none (columns exist since 1A)

**Tests:** `user-admin` (last-admin rule, self-demotion, TECH unlocking ADMIN ❌); password policy schema; extended RBAC matrix.

**Done when:** a created user must change the password at first login; role/disable/unlock rules hold server-side.

**Verify:** `admin` → `/users/new` → create `newhire@example.com` → logout → log in as newhire → forced to `/change-password` → set password → lands on `/tickets`. `admin` → demote yourself → blocked. `tech1` → unlock `user4` → OK; `tech1` → try to disable `user1` → no control / 403.

**Commits:** `feat(users): add admin user list and creation` · `feat(users): add role change, disable/enable and unlock rules` · `feat(auth): force password change after reset or creation` · `docs: tick P2-1`

**Effort:** 3–4 h

---

## P2-2 — Account requests: password reset, lockout incident, access request *(from PLAN 3C, part 2)*

**Goal:** realistic account-administration workflows, each backed by a ticket.
**Why now:** needs P2-1 (forced password change, unlock).

**Tasks**
- [ ] Prisma: `AccountRequest` model + enums `AccountRequestType`, `AccessLevel`, `ApprovalStatus` → migration `2_account_requests`
- [ ] `domain/account-requests.ts` (+ tests): identity verified before reset/unlock; access requests APPROVED before fulfilment; TECH acts only on USER-role targets; no self-service on own account; type ↔ kind consistency (lockout = INCIDENT, reset/access = REQUEST)
- [ ] Ticket create form: when request type is PASSWORD_RESET / ACCOUNT_UNLOCK / ACCESS_REQUEST, extra fields (target user, resource, access level, justification); lockout logged by a technician on behalf (phone)
- [ ] Ticket detail → **Account request panel** with next action per role: *Verify identity* (method) → *Reset password* (temp shown once, `mustChangePassword`) / *Unlock account*; access: *Approve / Reject* (ADMIN) → *Mark fulfilled* (TECH, documented only) → resolve
- [ ] Audit: `IDENTITY_VERIFIED`, `PASSWORD_RESET`, `ACCOUNT_UNLOCKED`, `ACCESS_APPROVED`, `ACCESS_REJECTED`, `ACCESS_FULFILLED` (never the password itself)
- [ ] `seed/account-requests.ts`: 2 of each type in different states

**Files:** `prisma/schema.prisma`, `prisma/migrations/*_2_account_requests/`, `prisma/seed/account-requests.ts`, `src/domain/account-requests.ts` (+ test), `src/server/account-requests/{queries,actions}.ts`, `src/validation/account-request.ts`, `src/components/account-requests/*`

**Packages:** none · **DB changes:** new model + migration + seed module

**Tests:** full rule matrix for `account-requests.ts`.

**Done when:** all three workflows complete end-to-end with correct role gates and audit trail.

**Verify:** `tech1` → New ticket on behalf of `user4`, Phone, Account unlock → verify identity "callback to registered phone" → **Unlock** → log in as `user4` ✅. `user2` → Service Request → Access request → `\\fs01\Finance`, Read, justification → `tech1` can't approve → `admin` **Approve** → `tech1` **Mark fulfilled** → Resolve. `user3` → password reset request → `tech1` verify → reset → log in as user3 with temp → forced change.

**Commits:** `feat(db): add account request model` · `feat(access): add password reset and unlock workflows` · `feat(access): add access requests with admin approval` · `feat(db): seed account requests` · `docs: tick P2-2`

**Effort:** 5–6 h

---

## P2-3 — Software inventory

**Goal:** basic software inventory per asset.
**Why now:** independent of P2-1/2; deferred from 3A by the MVP cut.

**Tasks**
- [ ] Prisma: `SoftwareInstall` + enum `LicenseStatus` → migration `3_software_inventory`
- [ ] Asset detail → **Software** table; add/edit/remove (TECH/ADMIN): name, version, installed date, licence status, licence note (**no licence keys**, with UI hint)
- [ ] Asset list filter "has unlicensed/expired software"
- [ ] Audit `SOFTWARE_ADDED/UPDATED/REMOVED`; seed 2–5 installs per computer

**Files:** `prisma/schema.prisma`, migration, `prisma/seed/software.ts`, `src/server/assets/software.ts`, `src/validation/software.ts`, `src/components/assets/SoftwareTable.tsx`

**Packages:** none · **DB changes:** new model + migration + seed module

**Tests:** `validation/software` (required fields, length limits, licence status enum); RBAC for `asset.software`.

**Done when:** TECH/ADMIN manage software; USER sees own device software read-only.

**Verify:** `tech1` → open a laptop → add "Microsoft 365 Apps 2408, Licensed" → appears + audit row. Filter assets by "Unlicensed software".

**Commits:** `feat(db): add software install model` · `feat(assets): add software inventory` · `docs: tick P2-3`

**Effort:** 2–3 h

---

## P2-4 — Full employee directory, profiles & departments CRUD

**Goal:** employee directory for technicians plus department administration.
**Why now:** builds on P2-1 users and P2-2 requests (shown on profiles).

**Tasks**
- [ ] `/users` readable by TECH (directory mode: no admin controls)
- [ ] `/users/[id]` profile: info, department, job title, status, **assigned assets**, **tickets**, **account requests**, **account history** (AuditLog)
- [ ] `/admin/departments`: list, add, rename; delete only if unused; audited
- [ ] Department filter on users/assets/tickets

**Files:** `src/app/(app)/users/[id]/page.tsx`, `src/app/(app)/admin/departments/page.tsx`, `src/server/admin/departments.ts`, `src/validation/department.ts`, `src/components/users/Profile*.tsx`

**Packages:** none · **DB changes:** none

**Tests:** department delete-guard (`canDeleteDepartment(userCount, assetCount)`); RBAC directory read vs manage.

**Done when:** TECH can browse profiles; ADMIN manages departments safely.

**Verify:** `tech1` → `/users` → open `user1` → sees assets, tickets, history; no edit buttons. `admin` → `/admin/departments` → add "Legal" → rename → try deleting "Finance" (in use) → blocked.

**Commits:** `feat(users): add employee directory and profiles` · `feat(admin): add departments management` · `docs: tick P2-4`

**Effort:** 3–4 h

---

## P2-5 — Extended documentation set

**Goal:** the full `docs/` portfolio set from PLAN §5B.
**Why now:** documents the complete feature set incl. Project Phase 2.

**Tasks**
- [ ] `docs/architecture.md`, `docs/ticket-lifecycle.md`, `docs/troubleshooting-scenarios.md` (8 scenarios: symptoms → commands → expected output → root cause → fix), `docs/asset-management.md`, `docs/account-management.md` (explicitly "not AD-integrated"), `docs/it-support-concepts.md`, `docs/interview-guide.md` (questions + answers + decisions), `docs/active-directory-labs.md` (template for your separate AD practice)
- [ ] README links to all docs; update screenshots for Phase 2 features

**Packages:** none · **DB changes:** none · **Tests:** none

**Done when:** all docs exist, are accurate, and are linked from README.

**Verify:** browse `docs/` on GitHub; Mermaid diagrams render.

**Commits:** `docs: add architecture and lifecycle docs` · `docs: add troubleshooting, asset and account guides` · `docs: add it support concepts and interview guide` · `docs: tick P2-5`

**Effort:** 3–4 h

---

## P2-6 — *(Optional, very last)* Impact × Urgency → Priority matrix

**Goal:** ITIL-style priority suggestion for incidents.
**Why last:** optional extra, approved as the final item.

**Tasks**
- [ ] Prisma: `Ticket.impact`, `Ticket.urgency` (enum LOW/MEDIUM/HIGH, nullable) → migration `4_impact_urgency`
- [ ] `domain/priority-matrix.ts`: 3×3 matrix → LOW / MEDIUM / HIGH / CRITICAL (+ tests for all 9 cells)
- [ ] Incident form: impact + urgency selectors → suggested priority shown; TECH/ADMIN may override (audited `PRIORITY_OVERRIDDEN`)
- [ ] README/interview guide: matrix table

**Packages:** none · **DB changes:** 2 nullable columns + migration

**Tests:** all 9 matrix cells; override audit metadata.

**Done when:** new incidents get a suggested priority from impact × urgency.

**Verify:** `user1` → New incident → Impact High + Urgency High → suggested **Critical**; Low + Low → **Low**.

**Commits:** `feat(tickets): add impact x urgency priority matrix` · `docs: tick P2-6`

**Effort:** 1–2 h

---

## Changelog

| Date | Note |
|---|---|
| 2026-12-07 | PHASES.md created from PLAN.md Rev 2 with decisions 1–8; MVP cut line; preview deploy 2D; 12 KB titles fixed; README SLA note; forced password change → P2-1; account-request rules → P2-2; reset-style seed |
