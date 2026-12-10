# Ticket Lifecycle & SLA Rules

## 1. Incident vs. Service Request (ITIL Classification)

| Classification      | ID Prefix    | Definition                                                                               | Examples in App                                                                                    |
| ------------------- | ------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **Incident**        | `INC-000001` | Unplanned interruption or reduction in quality of an IT service ("something is broken"). | DHCP `169.254.x.x` APIPA failure, DNS timeout, offline network printer, repeated account lockouts. |
| **Service Request** | `REQ-000016` | Formal employee request for standard access, software, password reset, or equipment.     | Read access to `\\fs01\Finance-Reports`, Power BI Desktop install, USB-C headset replacement.      |

Technicians and Admins can also open tickets **on behalf of** callers across intake channels (`PORTAL`, `PHONE`, `WALK_IN`, `EMAIL`) — essential when an employee is locked out or lacks network connectivity.

## 2. Allowed Status Transitions

Status transitions are strictly enforced server-side by `validateTransition()` in `src/domain/ticket-status.ts`:

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> IN_PROGRESS : Technician assigned or starts work
    IN_PROGRESS --> ON_HOLD : Waiting on vendor / part / approval
    ON_HOLD --> IN_PROGRESS : Work resumed
    IN_PROGRESS --> RESOLVED : Resolution note + complete case required
    RESOLVED --> IN_PROGRESS : Reopen ticket
    RESOLVED --> CLOSED : Confirmed & archived
    CLOSED --> [*]
```

### Mandatory Resolution Guards

1. **Resolution Note Required:** Moving `IN_PROGRESS → RESOLVED` requires a non-empty, employee-facing `resolutionNote`.
2. **Troubleshooting Case Guard (`canResolveWithCase`):** If a technician started a `TroubleshootingCase` on the ticket, resolving is blocked until the case has **at least 1 diagnostic step**, an **identified root cause**, and a **documented solution**.
3. **Auto-Progress on Assignment:** Assigning an `OPEN` ticket automatically transitions it to `IN_PROGRESS` and records `firstResponseAt` (if not already set).

## 3. SLA Calculation & States

Default policies (editable by `ADMIN` at `/admin/sla`):

| Priority     | First Response Target | Resolution Target |
| ------------ | --------------------: | ----------------: |
| **CRITICAL** |           60 min (1h) |      240 min (4h) |
| **HIGH**     |          240 min (4h) |      480 min (8h) |
| **MEDIUM**   |          480 min (8h) |   1,440 min (24h) |
| **LOW**      |       1,440 min (24h) |   4,320 min (72h) |

### SLA State Evaluation (`getSlaState` in `src/domain/sla.ts`)

- **On track (`ON_TRACK`):** Active ticket with ≥ 25% of its total resolution window (`dueAt - createdAt`) remaining.
- **At risk (`AT_RISK`):** Active ticket with **< 25%** of its resolution window remaining (`now <= dueAt`).
- **Breached (`BREACHED`):** Active ticket past `dueAt` (`now > dueAt`), **or** a resolved/closed ticket whose `resolvedAt > dueAt`.
- **SLA Met (`MET`):** Resolved or closed ticket where `resolvedAt <= dueAt`.

> **Known Simplification:** SLA deadlines are computed in **24/7 calendar minutes** and the SLA clock is **not paused while a ticket is `ON_HOLD`**. Business-hours calendars and pause-on-hold timers are documented extension points.
