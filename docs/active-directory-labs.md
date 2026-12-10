# Separate Portfolio Lab Guide: Active Directory Home Lab

> **Note:** The **IT Service Desk** web application intentionally simulates account workflows on its own PostgreSQL user table and does **not** connect to Active Directory. Use this companion template to document hands-on Windows Server AD lab exercises alongside the web app in your portfolio.

## Recommended Local VM Lab Topology

- **Hypervisor:** VirtualBox / Hyper-V / VMware Workstation Player (Internal Network `10.10.10.0/24`)
- **DC01:** Windows Server 2022 Evaluation (`10.10.10.10`, AD DS + DNS + DHCP, domain `corp.example.local`)
- **CLIENT01:** Windows 10/11 Pro Evaluation (domain-joined workstation)

## Practical Exercises to Document

1. **OU & Group Hierarchy:** Create OUs (`Finance`, `HR`, `Sales`, `IT`, `Workstations`) and role-based Security Groups (`SG-Finance-Read`, `SG-Finance-Modify`, `SG-HelpDesk-L1`).
2. **Delegation of Control (Least Privilege):** Use the _Delegation of Control Wizard_ so `SG-HelpDesk-L1` can **reset passwords and unlock user accounts** inside employee OUs, but **cannot** reset accounts in the `IT / Admins` OU.
3. **Account Lockout & Password Policy GPO:** Configure lockout threshold (`5 invalid attempts`), lockout duration (`15 minutes`), and audit policy (_Audit Account Lockout_ → Event ID `4740` in Security Event Viewer).
4. **SMB File Share + NTFS Permissions:** Create `\\DC01\Finance-Reports`, set Share permission (`Authenticated Users: Change`) and granular NTFS permissions (`SG-Finance-Read: Read & Execute`, `SG-Finance-Modify: Modify`), and verify with `Test-NetConnection DC01 -Port 445` and `whoami /groups`.
5. **Group Policy Drive & Printer Deployment:** Map `F:` drive to `\\DC01\Finance-Reports` via Group Policy Preferences item-level targeting and verify on `CLIENT01` using `gpupdate /force` and `gpresult /r`.
