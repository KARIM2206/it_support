import type { PrismaClient } from "../../src/generated/prisma/client";
import {
  DEFAULT_SLA_POLICIES,
  computeDeadlines,
  type SlaPriority,
} from "../../src/domain/sla";
import type { SeedUserKey, SeededUser } from "./users";

const MIN = 60_000;
const HR = 60 * MIN;

interface SeedTicketSpec {
  title: string;
  description: string;
  kind: "INCIDENT" | "REQUEST";
  requestType?:
    | "PASSWORD_RESET"
    | "ACCOUNT_UNLOCK"
    | "ACCESS_REQUEST"
    | "SOFTWARE_INSTALL"
    | "HARDWARE_REQUEST"
    | "OTHER";
  category: "NETWORK" | "HARDWARE" | "SOFTWARE" | "ACCOUNT";
  priority: SlaPriority;
  status: "OPEN" | "IN_PROGRESS" | "ON_HOLD" | "RESOLVED" | "CLOSED";
  channel?: "PORTAL" | "PHONE" | "EMAIL" | "WALK_IN";
  requester: SeedUserKey;
  createdBy?: SeedUserKey;
  technician?: SeedUserKey;
  assetTag?: string;
  createdMinutesAgo: number;
  firstResponseAfterMin?: number;
  resolvedAfterMin?: number;
  resolutionNote?: string;
  comments?: Array<{
    author: SeedUserKey;
    body: string;
    isInternal?: boolean;
    afterMin: number;
  }>;
}

export async function seedTickets(
  db: PrismaClient,
  users: Record<SeedUserKey, SeededUser>,
  assets: Record<string, string>,
  now: Date
): Promise<number[]> {
  const specs: SeedTicketSpec[] = [
    // 1..8: Reserved for Phase 2C troubleshooting scenarios
    {
      title: "Cannot reach Finance file server after adapter edit",
      description:
        "Workstation FIN-WS-02 shows Ethernet connected, but cannot reach internal shares or internet after temporary local configuration.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "HIGH",
      status: "RESOLVED",
      channel: "PHONE",
      requester: "user1",
      createdBy: "tech1",
      technician: "tech1",
      assetTag: "IT-DSK-0002",
      createdMinutesAgo: 48 * 60,
      firstResponseAfterMin: 15,
      resolvedAfterMin: 95,
      resolutionNote:
        "Reverted manual static IP (10.10.99.45) back to DHCP on VLAN 20; confirmed connectivity to gateway 10.10.20.1 and file shares.",
      comments: [
        {
          author: "tech1",
          body: "Checking IP configuration remotely via console session.",
          afterMin: 18,
        },
        {
          author: "tech1",
          body: "NIC had static 10.10.99.45/24 left over from vendor test.",
          isInternal: true,
          afterMin: 40,
        },
      ],
    },
    {
      title: "Internet works by IP (8.8.8.8) but websites fail to resolve",
      description:
        "Sales laptop can ping external IPs over VPN/office Wi-Fi, but browser says DNS_PROBE_FINISHED_NXDOMAIN for internal and external domains.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "HIGH",
      status: "IN_PROGRESS",
      channel: "PORTAL",
      requester: "user3",
      technician: "tech1",
      assetTag: "IT-LAP-0003",
      createdMinutesAgo: 210, // HIGH resolve=480 -> ON_TRACK
      firstResponseAfterMin: 20,
      comments: [
        {
          author: "tech1",
          body: "Assigned to me. Running nslookup diagnostics against internal DNS.",
          afterMin: 20,
        },
      ],
    },
    {
      title: "Finance PC has no network access — IP shows 169.254.48.112",
      description:
        "Desktop FIN-WS-01 shows yellow warning icon on Ethernet and cannot open ERP or intranet this morning.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "CRITICAL",
      status: "RESOLVED",
      channel: "PHONE",
      requester: "user1",
      createdBy: "tech2",
      technician: "tech2",
      assetTag: "IT-DSK-0001",
      createdMinutesAgo: 36 * 60,
      firstResponseAfterMin: 12,
      resolvedAfterMin: 110,
      resolutionNote:
        "Expanded VLAN 20 DHCP scope after lease exhaustion and renewed workstation lease (10.10.20.112).",
    },
    {
      title: "Operations PC cannot reach default gateway after desk relocation",
      description:
        "Moved OPS-WS-01 to Bay B4 wall jack; PC gets old static settings or fails to ping gateway 10.10.50.1.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "MEDIUM",
      status: "RESOLVED",
      channel: "WALK_IN",
      requester: "user2",
      createdBy: "tech2",
      technician: "tech2",
      assetTag: "IT-DSK-0003",
      createdMinutesAgo: 72 * 60,
      firstResponseAfterMin: 35,
      resolvedAfterMin: 220,
      resolutionNote:
        "Reconfigured switch port Gi1/0/14 on SW-FL2-ACC01 from guest VLAN 90 to Operations VLAN 50.",
    },
    {
      title: "Ethernet displays 'Network cable unplugged' on Floor 2 desk",
      description:
        "Docking station Ethernet port shows no link light; user currently falling back to slow guest Wi-Fi.",
      kind: "INCIDENT",
      category: "HARDWARE",
      priority: "MEDIUM",
      status: "CLOSED",
      channel: "PORTAL",
      requester: "user2",
      technician: "tech2",
      assetTag: "IT-LAP-0002",
      createdMinutesAgo: 120 * 60,
      firstResponseAfterMin: 45,
      resolvedAfterMin: 180,
      resolutionNote:
        "Replaced damaged Cat6 patch cord at wall jack F2-19 and verified 1 Gbps full-duplex link.",
    },
    {
      title:
        "HR ThinkPad extremely slow — 100% disk usage and Explorer freezes",
      description:
        "Boot takes 6+ minutes and Excel hangs when opening payroll sheets.",
      kind: "INCIDENT",
      category: "SOFTWARE",
      priority: "MEDIUM",
      status: "RESOLVED",
      channel: "PORTAL",
      requester: "user2",
      technician: "tech1",
      assetTag: "IT-LAP-0002",
      createdMinutesAgo: 96 * 60,
      firstResponseAfterMin: 60,
      resolvedAfterMin: 410,
      resolutionNote:
        "Repaired corrupted system files via DISM and SFC, trimmed heavy startup apps, and freed 28 GB disk space.",
    },
    {
      title: "Floor 2 HP LaserJet M428 showing Offline for all HR users",
      description:
        "Print jobs queue up and stay stuck after brief morning power flicker on Floor 2.",
      kind: "INCIDENT",
      category: "HARDWARE",
      priority: "HIGH",
      status: "RESOLVED",
      channel: "PHONE",
      requester: "user2",
      createdBy: "tech1",
      technician: "tech1",
      assetTag: "IT-PRN-0001",
      createdMinutesAgo: 60 * 60,
      firstResponseAfterMin: 25,
      resolvedAfterMin: 140,
      resolutionNote:
        "Created DHCP reservation for printer at 10.10.20.240 and restarted Print Spooler service.",
    },
    {
      title: "Account Tarek Nabil (user4) keeps locking out every 15 minutes",
      description:
        "Caller reports being locked out repeatedly even after entering the right password on his laptop.",
      kind: "INCIDENT",
      category: "ACCOUNT",
      priority: "HIGH",
      status: "IN_PROGRESS",
      channel: "PHONE",
      requester: "user4",
      createdBy: "tech1",
      technician: "tech1",
      assetTag: "IT-LAP-0004",
      createdMinutesAgo: 400, // HIGH resolve=480 -> 80m left (80/480 = 16.6% < 25%) -> AT_RISK!
      firstResponseAfterMin: 10,
      comments: [
        {
          author: "tech1",
          body: "Suspecting cached corporate Wi-Fi (802.1X) or mail profile on mobile phone.",
          isInternal: true,
          afterMin: 25,
        },
      ],
    },

    // 9..14: Active BREACHED tickets (open past dueAt)
    {
      title: "Core firewall VPN tunnel to Alexandria branch flapping",
      description:
        "Branch users lose ERP session every 10 minutes; packet loss observed across site-to-site tunnel.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "CRITICAL",
      status: "IN_PROGRESS",
      channel: "PHONE",
      requester: "user1",
      createdBy: "tech2",
      technician: "tech2",
      assetTag: "IT-RTR-0001",
      createdMinutesAgo: 380, // CRITICAL due=240 -> BREACHED
      firstResponseAfterMin: 18,
      comments: [
        {
          author: "tech2",
          body: "Escalated to ISP NOC for line quality check; monitoring DPD timeouts.",
          isInternal: true,
          afterMin: 90,
        },
      ],
    },
    {
      title: "Floor 3 Wi-Fi dropping connections in Open Office",
      description:
        "Multiple laptops disconnect from Corp-WiFi near East conference room.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "HIGH",
      status: "OPEN",
      channel: "PORTAL",
      requester: "user1",
      assetTag: "IT-AP-0002",
      createdMinutesAgo: 620, // HIGH due=480 -> BREACHED & unassigned
    },
    {
      title: "Brother printer in Dispatch jamming on tray 1",
      description:
        "Shipping labels jam every third page; rollers making clicking noise.",
      kind: "INCIDENT",
      category: "HARDWARE",
      priority: "MEDIUM",
      status: "ON_HOLD",
      channel: "WALK_IN",
      requester: "user3",
      createdBy: "tech2",
      technician: "tech2",
      assetTag: "IT-PRN-0003",
      createdMinutesAgo: 2100, // MEDIUM due=1440 -> BREACHED (SLA clock does not pause on hold)
      firstResponseAfterMin: 50,
      comments: [
        {
          author: "tech2",
          body: "Waiting on pickup roller kit from supplier (ETA tomorrow morning).",
          afterMin: 300,
        },
      ],
    },
    {
      title: "Outlook search index returning zero results after update",
      description:
        "Cannot search older invoice emails in Outlook desktop client.",
      kind: "INCIDENT",
      category: "SOFTWARE",
      priority: "MEDIUM",
      status: "IN_PROGRESS",
      channel: "PORTAL",
      requester: "user1",
      technician: "tech1",
      assetTag: "IT-LAP-0001",
      createdMinutesAgo: 1700, // MEDIUM due=1440 -> BREACHED
      firstResponseAfterMin: 120,
    },
    {
      title: "Password reset needed for shared Finance scanner mailbox",
      description:
        "Scan-to-email stopped authenticating on Canon copier in Copy Room.",
      kind: "REQUEST",
      requestType: "PASSWORD_RESET",
      category: "ACCOUNT",
      priority: "HIGH",
      status: "OPEN",
      channel: "EMAIL",
      requester: "user1",
      assetTag: "IT-PRN-0002",
      createdMinutesAgo: 540, // HIGH due=480 -> BREACHED
    },

    // 15..18: Active AT_RISK tickets (<25% resolve window remaining)
    {
      title: "ERP client certificate warning on Finance workstation",
      description:
        "Browser warns internal ERP TLS certificate expires soon or chain incomplete.",
      kind: "INCIDENT",
      category: "SOFTWARE",
      priority: "CRITICAL",
      status: "IN_PROGRESS",
      channel: "PORTAL",
      requester: "user1",
      technician: "tech2",
      assetTag: "IT-DSK-0001",
      createdMinutesAgo: 205, // CRITICAL due=240 -> 35m left (14.5%) -> AT_RISK
      firstResponseAfterMin: 15,
    },
    {
      title: "Access request: read permission on \\\\fs01\\Finance-Reports",
      description:
        "Need read-only access to Q4 budget archive folder for audit preparation.",
      kind: "REQUEST",
      requestType: "ACCESS_REQUEST",
      category: "ACCOUNT",
      priority: "MEDIUM",
      status: "ON_HOLD",
      channel: "PORTAL",
      requester: "user3",
      technician: "tech1",
      createdMinutesAgo: 1200, // MEDIUM due=1440 -> 240m left (16.6%) -> AT_RISK
      firstResponseAfterMin: 90,
      comments: [
        {
          author: "tech1",
          body: "Awaiting Finance manager approval before adding security group.",
          afterMin: 100,
        },
      ],
    },
    {
      title: "Install Power BI Desktop on Sales EliteBook",
      description:
        "Need latest approved Power BI Desktop build for pipeline reporting.",
      kind: "REQUEST",
      requestType: "SOFTWARE_INSTALL",
      category: "SOFTWARE",
      priority: "LOW",
      status: "IN_PROGRESS",
      channel: "PORTAL",
      requester: "user3",
      technician: "tech1",
      assetTag: "IT-LAP-0003",
      createdMinutesAgo: 3600, // LOW due=4320 -> 720m left (16.6%) -> AT_RISK
      firstResponseAfterMin: 300,
    },

    // 19..28: Active ON_TRACK tickets (OPEN / IN_PROGRESS / ON_HOLD)
    {
      title: "Yealink desk phone showing 'No Service' at Desk 12",
      description: "SIP extension 301 lost registration after desk cable tidy.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "MEDIUM",
      status: "OPEN",
      channel: "PORTAL",
      requester: "user1",
      assetTag: "IT-PHN-0001",
      createdMinutesAgo: 95,
    },
    {
      title: "Request external 24-inch monitor for HR workstation",
      description: "Second screen requested for side-by-side CV review.",
      kind: "REQUEST",
      requestType: "HARDWARE_REQUEST",
      category: "HARDWARE",
      priority: "LOW",
      status: "OPEN",
      channel: "PORTAL",
      requester: "user2",
      createdMinutesAgo: 320,
    },
    {
      title: "Install Adobe Acrobat Reader DC and 7-Zip",
      description: "Standard productivity tools needed on laptop.",
      kind: "REQUEST",
      requestType: "SOFTWARE_INSTALL",
      category: "SOFTWARE",
      priority: "LOW",
      status: "IN_PROGRESS",
      channel: "PORTAL",
      requester: "user2",
      technician: "tech1",
      assetTag: "IT-LAP-0002",
      createdMinutesAgo: 400,
      firstResponseAfterMin: 45,
    },
    {
      title: "Teams microphone muted/undetected during client calls",
      description:
        "Realtek audio input disappears after laptop wakes from sleep.",
      kind: "INCIDENT",
      category: "HARDWARE",
      priority: "MEDIUM",
      status: "IN_PROGRESS",
      channel: "PORTAL",
      requester: "user3",
      technician: "tech2",
      assetTag: "IT-LAP-0003",
      createdMinutesAgo: 180,
      firstResponseAfterMin: 30,
    },
    {
      title: "VPN access request for remote work on Thursday",
      description: "Requesting FortiClient SSL-VPN profile for Sales group.",
      kind: "REQUEST",
      requestType: "ACCESS_REQUEST",
      category: "ACCOUNT",
      priority: "MEDIUM",
      status: "OPEN",
      channel: "PORTAL",
      requester: "user3",
      createdMinutesAgo: 140,
    },
    {
      title: "Reception kiosk PC booting into BIOS date/time prompt",
      description:
        "CMOS battery warning appears every morning after power off.",
      kind: "INCIDENT",
      category: "HARDWARE",
      priority: "LOW",
      status: "IN_PROGRESS",
      channel: "WALK_IN",
      requester: "user2",
      createdBy: "tech2",
      technician: "tech2",
      assetTag: "IT-DSK-0004",
      createdMinutesAgo: 600,
      firstResponseAfterMin: 90,
    },
    {
      title: "تعذر فتح ملفات المشاركة باللغة العربية على خادم القسم المالي",
      description:
        "يظهر خطأ في صلاحيات الوصول عند محاولة فتح مجلد التقارير الشهرية من جهاز الحسابات.",
      kind: "INCIDENT",
      category: "ACCOUNT",
      priority: "MEDIUM",
      status: "OPEN",
      channel: "PORTAL",
      requester: "user1",
      assetTag: "IT-LAP-0001",
      createdMinutesAgo: 75,
      comments: [
        {
          author: "user1",
          body: "المشكلة بدأت بعد تحديث كلمة المرور صباح اليوم.",
          afterMin: 10,
        },
      ],
    },
    {
      title: "Spare Sales ProBook battery swelling inspection",
      description:
        "Trackpad slightly raised on IT-LAP-0008; moved to repair bench.",
      kind: "INCIDENT",
      category: "HARDWARE",
      priority: "HIGH",
      status: "ON_HOLD",
      channel: "WALK_IN",
      requester: "user3",
      createdBy: "tech2",
      technician: "tech2",
      assetTag: "IT-LAP-0008",
      createdMinutesAgo: 150,
      firstResponseAfterMin: 10,
      comments: [
        {
          author: "tech2",
          body: "Battery removed safely; awaiting OEM replacement quote.",
          isInternal: true,
          afterMin: 40,
        },
      ],
    },
    {
      title: "Request new USB-C headset for daily customer demos",
      description: "Current 3.5mm headset right ear stopped working.",
      kind: "REQUEST",
      requestType: "HARDWARE_REQUEST",
      category: "HARDWARE",
      priority: "LOW",
      status: "OPEN",
      channel: "PORTAL",
      requester: "user3",
      createdMinutesAgo: 510,
    },
    {
      title: "Unlock account request logged via reception phone",
      description:
        "Operations analyst locked out after password expiry prompt.",
      kind: "REQUEST",
      requestType: "ACCOUNT_UNLOCK",
      category: "ACCOUNT",
      priority: "HIGH",
      status: "OPEN",
      channel: "PHONE",
      requester: "user4",
      createdBy: "tech1",
      createdMinutesAgo: 30,
    },

    // 29..40: Historical RESOLVED and CLOSED tickets (some resolved late = BREACHED, most MET)
    {
      title: "Server room UPS self-test warning alarm",
      description: "APC Smart-UPS emitted periodic beep during weekly test.",
      kind: "INCIDENT",
      category: "HARDWARE",
      priority: "CRITICAL",
      status: "CLOSED",
      channel: "EMAIL",
      requester: "admin",
      technician: "tech2",
      assetTag: "IT-OTH-0001",
      createdMinutesAgo: 10 * 24 * 60,
      firstResponseAfterMin: 15,
      resolvedAfterMin: 310, // CRITICAL due=240 -> resolved late (BREACHED)
      resolutionNote:
        "Reseated battery cartridge connector and passed manual self-test via management card.",
    },
    {
      title: "Slow download speeds on Floor 2 East Wi-Fi",
      description: "Throughput capped around 8 Mbps in afternoon peak.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "MEDIUM",
      status: "CLOSED",
      channel: "PORTAL",
      requester: "user3",
      technician: "tech2",
      assetTag: "IT-AP-0001",
      createdMinutesAgo: 9 * 24 * 60,
      firstResponseAfterMin: 80,
      resolvedAfterMin: 360,
      resolutionNote:
        "Moved 5 GHz radio from congested channel 36 to channel 52 and disabled legacy 802.11b rates.",
    },
    {
      title: "Remote Desktop to Finance jump host fails with CredSSP error",
      description: "RDP connection rejected after monthly Windows patching.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "HIGH",
      status: "CLOSED",
      channel: "PORTAL",
      requester: "user1",
      technician: "tech1",
      assetTag: "IT-LAP-0001",
      createdMinutesAgo: 8 * 24 * 60,
      firstResponseAfterMin: 30,
      resolvedAfterMin: 190,
      resolutionNote:
        "Applied matching cumulative update on jump host and verified TCP 3389 with Test-NetConnection.",
    },
    {
      title: "Canon copier scan-to-SMB folder failing on port 445",
      description: "Scanned PDFs fail with transmission error code #801.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "MEDIUM",
      status: "CLOSED",
      channel: "PHONE",
      requester: "user1",
      createdBy: "tech1",
      technician: "tech1",
      assetTag: "IT-PRN-0002",
      createdMinutesAgo: 7 * 24 * 60,
      firstResponseAfterMin: 60,
      resolvedAfterMin: 280,
      resolutionNote:
        "Updated SMBv3 service account credentials on Canon address book and verified NTFS Modify rights.",
    },
    {
      title: "Switch port Gi1/0/8 logging CRC errors and duplex mismatch",
      description: "Users on Floor 2 printer VLAN seeing corrupt print jobs.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "MEDIUM",
      status: "RESOLVED",
      channel: "EMAIL",
      requester: "admin",
      technician: "tech2",
      assetTag: "IT-SWT-0002",
      createdMinutesAgo: 6 * 24 * 60,
      firstResponseAfterMin: 45,
      resolvedAfterMin: 210,
      resolutionNote:
        "Set both switch port and printer NIC to auto-negotiation (1000/Full) and cleared interface counters.",
    },
    {
      title: "Onboard new HR intern software bundle",
      description: "Install Office apps, Teams, and Chrome on HR laptop.",
      kind: "REQUEST",
      requestType: "SOFTWARE_INSTALL",
      category: "SOFTWARE",
      priority: "LOW",
      status: "CLOSED",
      channel: "PORTAL",
      requester: "user2",
      technician: "tech1",
      assetTag: "IT-LAP-0002",
      createdMinutesAgo: 12 * 24 * 60,
      firstResponseAfterMin: 200,
      resolvedAfterMin: 900,
      resolutionNote:
        "Installed standard HR app bundle and verified SSO sign-in.",
    },
    {
      title: "Excel macro security policy blocking signed Finance template",
      description: "Monthly reconciliation workbook macro disabled on open.",
      kind: "INCIDENT",
      category: "SOFTWARE",
      priority: "MEDIUM",
      status: "CLOSED",
      channel: "PORTAL",
      requester: "user1",
      technician: "tech1",
      assetTag: "IT-LAP-0001",
      createdMinutesAgo: 5 * 24 * 60,
      firstResponseAfterMin: 70,
      resolvedAfterMin: 1600, // MEDIUM due=1440 -> resolved late (BREACHED)
      resolutionNote:
        "Added internal Finance share to Trusted Locations via GPO and verified macro signature.",
    },
    {
      title: "Password reset after returning from annual leave",
      description: "Forgot Windows login password after two-week vacation.",
      kind: "REQUEST",
      requestType: "PASSWORD_RESET",
      category: "ACCOUNT",
      priority: "HIGH",
      status: "CLOSED",
      channel: "WALK_IN",
      requester: "user3",
      createdBy: "tech1",
      technician: "tech1",
      createdMinutesAgo: 11 * 24 * 60,
      firstResponseAfterMin: 5,
      resolvedAfterMin: 20,
      resolutionNote:
        "Verified employee ID badge in person and issued temporary password.",
    },
    {
      title: "Replace frayed laptop charger for Dell Latitude 5440",
      description: "USB-C 65W adapter strain relief damaged.",
      kind: "REQUEST",
      requestType: "HARDWARE_REQUEST",
      category: "HARDWARE",
      priority: "LOW",
      status: "CLOSED",
      channel: "PORTAL",
      requester: "user1",
      technician: "tech2",
      assetTag: "IT-LAP-0001",
      createdMinutesAgo: 14 * 24 * 60,
      firstResponseAfterMin: 180,
      resolvedAfterMin: 600,
      resolutionNote:
        "Issued spare OEM Dell 65W USB-C power adapter from stock.",
    },
    {
      title: "Configure out-of-office auto-reply for former Sales associate",
      description: "Forward incoming client inquiries to Sales team lead.",
      kind: "REQUEST",
      requestType: "OTHER",
      category: "ACCOUNT",
      priority: "LOW",
      status: "CLOSED",
      channel: "EMAIL",
      requester: "user3",
      technician: "tech1",
      createdMinutesAgo: 15 * 24 * 60,
      firstResponseAfterMin: 240,
      resolvedAfterMin: 720,
      resolutionNote:
        "Disabled user5 account per HR offboarding and enabled mailbox forwarding to Sales queue.",
    },
    {
      title: "Windows Update 0x80070002 error on Operations laptop",
      description: "Cumulative security update fails at 94% and rolls back.",
      kind: "INCIDENT",
      category: "SOFTWARE",
      priority: "LOW",
      status: "RESOLVED",
      channel: "PORTAL",
      requester: "user4",
      technician: "tech1",
      assetTag: "IT-LAP-0004",
      createdMinutesAgo: 4 * 24 * 60,
      firstResponseAfterMin: 300,
      resolvedAfterMin: 1100,
      resolutionNote:
        "Reset SoftwareDistribution cache, ran Windows Update troubleshooter, and installed KB cleanly.",
    },
    {
      title: "Reception SIP phone display time off by one hour",
      description: "DST offset incorrect on ground floor reception phone.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "LOW",
      status: "CLOSED",
      channel: "PHONE",
      requester: "user2",
      createdBy: "tech2",
      technician: "tech2",
      assetTag: "IT-PHN-0002",
      createdMinutesAgo: 13 * 24 * 60,
      firstResponseAfterMin: 120,
      resolvedAfterMin: 400,
      resolutionNote:
        "Updated NTP timezone profile to Africa/Cairo on PBX provisioning template.",
    },
  ];

  const createdIds: number[] = [];

  for (const s of specs) {
    const createdAt = new Date(now.getTime() - s.createdMinutesAgo * MIN);
    const policy = DEFAULT_SLA_POLICIES[s.priority];
    const { respondBy, dueAt } = computeDeadlines(createdAt, policy);

    const firstResponseAt =
      s.firstResponseAfterMin !== undefined
        ? new Date(createdAt.getTime() + s.firstResponseAfterMin * MIN)
        : null;
    const resolvedAt =
      s.resolvedAfterMin !== undefined
        ? new Date(createdAt.getTime() + s.resolvedAfterMin * MIN)
        : null;

    const requesterId = users[s.requester].id;
    const createdById = users[s.createdBy ?? s.requester].id;
    const technicianId = s.technician ? users[s.technician].id : null;
    const assetId = s.assetTag ? (assets[s.assetTag] ?? null) : null;

    const ticket = await db.ticket.create({
      data: {
        title: s.title,
        description: s.description,
        kind: s.kind,
        requestType: s.kind === "REQUEST" ? (s.requestType ?? "OTHER") : null,
        category: s.category,
        priority: s.priority,
        status: s.status,
        channel: s.channel ?? "PORTAL",
        requesterId,
        createdById,
        technicianId,
        assetId,
        createdAt,
        firstResponseAt,
        respondBy,
        dueAt,
        resolvedAt,
        resolutionNote: s.resolutionNote ?? null,
      },
    });

    createdIds.push(ticket.id);

    const auditRows: Array<{
      userId: string;
      action: string;
      entity: string;
      entityId: string;
      metadata: object;
      createdAt: Date;
    }> = [
      {
        userId: createdById,
        action: "TICKET_CREATED",
        entity: "Ticket",
        entityId: String(ticket.id),
        metadata: {
          kind: s.kind,
          priority: s.priority,
          category: s.category,
          channel: s.channel ?? "PORTAL",
        },
        createdAt,
      },
    ];

    if (technicianId && s.technician) {
      auditRows.push({
        userId: technicianId,
        action: "TICKET_ASSIGNED",
        entity: "Ticket",
        entityId: String(ticket.id),
        metadata: {
          technicianId,
          technicianName: users[s.technician].name,
        },
        createdAt: firstResponseAt ?? new Date(createdAt.getTime() + 10 * MIN),
      });
    }

    if (s.status !== "OPEN") {
      auditRows.push({
        userId: technicianId ?? createdById,
        action: "STATUS_CHANGED",
        entity: "Ticket",
        entityId: String(ticket.id),
        metadata: { from: "OPEN", to: "IN_PROGRESS" },
        createdAt: firstResponseAt ?? new Date(createdAt.getTime() + 15 * MIN),
      });
    }

    if (s.status === "ON_HOLD") {
      auditRows.push({
        userId: technicianId ?? createdById,
        action: "STATUS_CHANGED",
        entity: "Ticket",
        entityId: String(ticket.id),
        metadata: { from: "IN_PROGRESS", to: "ON_HOLD" },
        createdAt: new Date(createdAt.getTime() + 2 * HR),
      });
    }

    if (resolvedAt && (s.status === "RESOLVED" || s.status === "CLOSED")) {
      auditRows.push({
        userId: technicianId ?? createdById,
        action: "STATUS_CHANGED",
        entity: "Ticket",
        entityId: String(ticket.id),
        metadata: { from: "IN_PROGRESS", to: "RESOLVED" },
        createdAt: resolvedAt,
      });
    }

    if (s.status === "CLOSED" && resolvedAt) {
      auditRows.push({
        userId: technicianId ?? createdById,
        action: "STATUS_CHANGED",
        entity: "Ticket",
        entityId: String(ticket.id),
        metadata: { from: "RESOLVED", to: "CLOSED" },
        createdAt: new Date(resolvedAt.getTime() + 30 * MIN),
      });
    }

    await db.auditLog.createMany({ data: auditRows });

    if (s.comments && s.comments.length > 0) {
      await db.comment.createMany({
        data: s.comments.map((c) => ({
          ticketId: ticket.id,
          authorId: users[c.author].id,
          body: c.body,
          isInternal: c.isInternal ?? false,
          createdAt: new Date(createdAt.getTime() + c.afterMin * MIN),
        })),
      });
    }
  }

  return createdIds;
}
