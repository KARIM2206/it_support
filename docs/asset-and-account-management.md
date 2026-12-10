# IT Asset & Account Administration Workflows

## 1. Hardware Inventory Lifecycle (`/assets`)

1. **Registration (`ADMIN`):** Devices are registered with structured tags (`IT-LAP-0001`, `IT-PRN-0001`), serial numbers (unique), manufacturer/model, hardware specs (OS, CPU, RAM, SSD — automatically hidden for non-compute gear like switches/printers), validated IPv4 addresses, and normalized MAC addresses (`AA:BB:CC:DD:EE:FF`).
2. **Assignment & Visibility:**
   - **Employees (`USER`)** see only devices assigned to them under **My Devices** (`/assets`) and can attach them when opening tickets.
   - **Technicians (`TECHNICIAN`)** can browse/filter the full inventory and toggle devices between `ACTIVE` and `UNDER_MAINTENANCE`.
3. **Warranty Tracking:** `getWarrantyState()` flags devices whose `warrantyEnd` falls within the next **30 days** (`Expiring ≤ 30d`) or in the past (`Warranty Expired`), surfaced both on `/assets` and on the operational `/dashboard`.
4. **Safe Soft-Retirement (`decideAssetRemoval`):**
   - Attempting to delete an asset that is linked to **one or more support tickets** automatically performs a **soft retire** (`status = RETIRED`, `assignedToId = null`) so historical tickets and audit logs remain intact.
   - Assets with zero linked tickets can be cleanly deleted by an Administrator.

## 2. User & Account Administration (`/users`)

> **Scope & Honesty Note:** Account administration simulates internal IT Help Desk directory workflows on the application's own PostgreSQL `User` directory. It does **not** claim integration with Microsoft Active Directory / Entra ID.

### Least-Privilege Account Rules (`src/domain/user-admin.ts`)

- **Account States:** `ACTIVE`, `LOCKED` (unable to sign in; triggered after 5 consecutive failed logins when `ACCOUNT_LOCKOUT_ENABLED=true`), and `DISABLED` (offboarded/leaver account).
- **L1 Technician Unlock Scope:** Technicians can view the employee directory and **unlock `LOCKED` standard employee (`USER`) accounts**, resetting `failedLoginCount = 0` and writing an `ACCOUNT_UNLOCKED` audit entry. They cannot modify staff/admin accounts, change roles, or disable users.
- **Administrator Governance:** Administrators provision new accounts (no public self-registration), assign roles (`USER`, `TECHNICIAN`, `ADMIN`), and disable/enable accounts. Self-demotion and disabling/demoting the last active `ADMIN` are blocked server-side.
