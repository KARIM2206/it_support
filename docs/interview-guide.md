# Interview Presentation Guide & Technical Q&A

## 1. 90-Second Project Pitch

> "I built **IT Service Desk**, an internal IT operations web application modeled on how a real L1/L2 Help Desk team works daily. Employees report **Incidents** or **Service Requests**; the system assigns **SLA response and resolution deadlines** by priority; technicians investigate issues using a dedicated **Troubleshooting Case** module where they record Windows CMD and PowerShell diagnostics (`ipconfig /all`, `nslookup`, `arp -a`, `Test-NetConnection`, `sfc /scannow`), paste diagnostic output as evidence, and identify the root cause before resolving. It also includes **hardware asset inventory** with warranty alerts, **12 structured troubleshooting playbooks** that auto-suggest on matching tickets, **role-based access control** enforced server-side, and an **immutable transactional audit log**."

## 2. 5-Minute Live Demo Flow

1. **Log in as Employee (`user1@example.com`):**
   - Show scoped ticket list (sees only own tickets, Arabic & English titles render cleanly via `dir="auto"`).
   - Open a ticket → point out public replies and resolution summary (zero internal notes leaked).
   - Show **My Devices** (`/assets`) and search `169.254` in the **Knowledge Base** (`/kb`).
2. **Log in as L1 Technician (`tech1@example.com`):**
   - Open `/dashboard` → point out **SLA Breaches**, **At Risk**, priority/category distributions, and expiring warranties.
   - Open `INC-000002` (DNS failure) → show the **Troubleshooting Case** with `ping 8.8.8.8` PASS and `nslookup` FAIL, try resolving before filling Root Cause (show the **Resolve Guard** blocking incomplete resolutions!), fill Root Cause & Solution, link the suggested DNS KB playbook, and resolve.
   - Open `/users` → unlock `user4@example.com` (`LOCKED` account).
3. **Log in as Admin (`admin@example.com`):**
   - Show `/admin/sla` (live SLA target configuration) and `/admin/audit` (every login, status transition, unlock, and SLA edit recorded).

## 3. Common Interview Questions & Strong Answers

### Q1: A user calls saying "I have no internet" and `ipconfig` shows `169.254.48.112`. What does that mean and how do you fix it?

- **Answer:** `169.254.x.x` (`255.255.0.0`) is an **APIPA** address assigned by Windows when DHCP is enabled on the NIC, physical link is up, and the client sent a `DHCPDISCOVER` but received no `DHCPOFFER`. I verify physical link (`Get-NetAdapter`), run `ipconfig /release && ipconfig /renew`, check if other PCs on the same VLAN are affected (pointing to **DHCP scope exhaustion** or missing `ip helper-address`), and check the wall-jack switch port VLAN assignment. (Demonstrated in seeded case `INC-000003`.)

### Q2: `ping 8.8.8.8` works, but websites don't open. How do you diagnose it?

- **Answer:** Layer-3 routing and NAT to the internet are working; name resolution (DNS) or proxy/HTTP is failing. I run `ipconfig /all` to inspect configured DNS servers (checking for leftover static home DNS like `192.168.1.1`), test `nslookup` against the default resolver vs a known corporate DC DNS (`Resolve-DnsName <host> -Server 10.10.1.10`), reset DNS to automatic DHCP if misconfigured, and run `ipconfig /flushdns`. (Demonstrated in `INC-000002`.)

### Q3: Why aren't the diagnostic commands executed directly by your web server?

- **Answer:** Allowing a web endpoint to execute shell commands is a critical **Remote Code Execution (RCE)** risk, and in a cloud-hosted web app the server would run commands on the web container rather than the employee's Windows PC anyway. Treating commands and pasted outputs as **structured diagnostic evidence** gives real operational documentation with zero RCE surface.

### Q4: How did you enforce Role-Based Access Control (RBAC)?

- **Answer:** Hiding buttons in React is only UX, not security. Every Server Component calls `requireUser()` / `requireRole()`, and every Server Action calls `requireActionPermission()` backed by a pure, unit-tested `can(actor, action, resource)` policy (`src/domain/permissions.ts`). Additionally, for `USER` requests, internal comments and troubleshooting cases are excluded at the **Prisma query level** so they never leave the server, and unauthorized ticket IDs return `404` to prevent ID enumeration.

### Q5: How do you guarantee the Audit Log is never out of sync with database changes?

- **Answer:** Every mutation runs inside a single `db.$transaction(async (tx) => { ... })` that performs both the business table update and `writeAudit(tx, ...)`. If either step fails, PostgreSQL rolls back both atomically.

### Q6: Why soft-retire IT assets instead of deleting them?

- **Answer:** If a laptop or printer has 12 historical incidents and we hard-delete the asset row, we lose device failure history needed for repeat-fault analysis and warranty claims. `decideAssetRemoval()` checks linked ticket count and transitions linked devices to `RETIRED` while keeping clean hard-deletion for mistakenly created zero-ticket records.
