# Quality Assurance, Motion & Security Checklist (Phase 5A)

## 1. Security Review

- [x] **Server-Side RBAC:** Every Server Component calls `requireUser()` / `requireRole()`; every Server Action calls `requireActionPermission()` or `requireActionUser()` + `can()`.
- [x] **Payload Isolation for `USER` Role:** Internal comments (`isInternal: true`) and `TroubleshootingCase` records are excluded in Prisma queries when `!can(user, "ticket.viewInternal")`. Unauthorized ticket IDs trigger `notFound()` (404) to prevent existence enumeration.
- [x] **Input Validation:** Every Server Action and URL filter parses inputs through Zod schemas (`src/validation/*`).
- [x] **No Arbitrary Command Execution:** Zero `child_process`, `exec`, or `spawn` imports in `src/`. Commands and outputs are stored strictly as text documentation.
- [x] **Safe Rendering (XSS Prevention):** Zero `dangerouslySetInnerHTML` in `src/`. Markdown in KB playbooks is sanitized via `react-markdown` + `rehype-sanitize`.
- [x] **Login Rate Limiting & Lockout:** 5 failed attempts per 15 minutes (`LoginAttempt`), plus auto-lockout behind `ACCOUNT_LOCKOUT_ENABLED`.
- [x] **HTTP Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` configured in `next.config.ts`.
- [x] **Secrets Hygiene:** `.env` is gitignored and verified absent from all commits (`git log --all --full-history -- .env`).

## 2. Animation & Accessibility QA

- [x] **Reduced Motion:** `MotionConfig reducedMotion="user"` wraps the application; `AnimatedBadge` pulse, `CountUp`, and `AnimatedBar` check `useReducedMotion()`.
- [x] **Performance:** `LazyMotion` with `domAnimation` (`strict`); animations animate `opacity`, `y`, `scale`, or `scaleX` only (`0.15s–0.45s`); list stagger capped at first 20 items on page 1.
- [x] **Bilingual / Arabic Support:** `dir="auto"` applied on ticket titles, descriptions, comments, resolution notes, troubleshooting findings, and KB articles; seeded Arabic Finance ticket (`INC-000025`) renders cleanly without breaking layout.
- [x] **Keyboard & Screen Reader Support:** Modals close on `Escape`, forms associate `<Label htmlFor>` with controls, errors announce with `role="alert"`, and `Toaster` uses `aria-live="polite"`.
