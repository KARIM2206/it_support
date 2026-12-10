# IT Support Concepts Demonstrated by This Project

This application was designed specifically to prove practical readiness for **Junior IT Support, Help Desk (L1/L2), Technical Support, and Desktop Support** roles.

## 1. Incident Management vs. Request Fulfillment

- **Incident (`INC-*`):** Restoring normal service operation as quickly as possible after an unplanned failure (e.g., DHCP failure, printer offline).
- **Service Request (`REQ-*`):** Fulfilling standard, pre-defined employee requests (software installation, folder permissions, hardware peripherals).

## 2. Service Level Agreements (SLAs) & Triage

- Every ticket computes two distinct targets from `SlaPolicy`: **First Response (`respondBy`)** and **Target Resolution (`dueAt`)**.
- Proactive triage highlights tickets that are **At Risk (<25% time left)** before they become **Breached**, mirroring real Service Desk queue monitoring.

## 3. Structured OSI & Windows Troubleshooting

- Rather than guessing fixes, technicians follow an evidence-driven loop in `TroubleshootingCase`:
  **Reported Issue → Observed Symptoms → Ordered Diagnostic Steps (Command + Output + Finding) → Root Cause → Verified Solution**.
- Demonstrates bottom-up and divide-and-conquer network isolation:
  - **Layer 1 / 2:** `Get-NetAdapter` (link state/speed/duplex), `arp -a` (gateway MAC resolution / VLAN verification).
  - **Layer 3:** `ipconfig /all` (APIPA `169.254.x.x` vs valid subnet), `ping`, `tracert -d`, `pathping -n`, `route print -4`.
  - **Layer 4–7:** `Test-NetConnection -Port 445|3389|9100`, `nslookup`, `Resolve-DnsName`, `ipconfig /flushdns`.
  - **Windows OS & Print Subsystem:** `DISM /Online /Cleanup-Image /RestoreHealth`, `sfc /scannow`, `Get-Service Spooler`, `cmdkey /list`, `whoami /groups`.

## 4. Internal vs. Customer-Facing Communication

- Technicians separate **internal diagnostic notes and command outputs** (`isInternal: true` and `TroubleshootingCase`) from clean, non-jargon **public replies and resolution summaries**.
- Server-side filtering ensures `USER` accounts never receive internal notes or troubleshooting cases in the HTML/RSC payload.

## 5. CMDB-Lite Asset Lifecycle & Data Integrity

- Tracks devices by asset tag, serial, specs, IP/MAC, owner, department, and warranty end date.
- Preserves historical ticket integrity through **soft retirement** (`RETIRED`) whenever a device has past tickets.

## 6. Knowledge-Centered Service (KCS)

- Solved troubleshooting cases can be converted into structured **Knowledge Base playbooks** in one click (`/kb/new?fromCase=<id>`).
- The ticket page automatically **suggests top matching KB playbooks** by scenario, category, and symptom keywords so L1 technicians resolve recurring issues faster.

## 7. Principle of Least Privilege & Accountability

- Three distinct roles (`USER`, `TECHNICIAN`, `ADMIN`) enforced on the server.
- Every state change writes an `AuditLog` entry inside the **same database transaction** as the business mutation.
