import type { PrismaClient } from "../../src/generated/prisma/client";
import type { SeedUserKey, SeededUser } from "./users";

const MIN = 60_000;

export async function seedTroubleshootingCases(
  db: PrismaClient,
  users: Record<SeedUserKey, SeededUser>,
  ticketIds: number[],
  now: Date
) {
  const t = (idx1Based: number) => ticketIds[idx1Based - 1]!;

  const scenarios: Array<{
    ticketId: number;
    tech: SeedUserKey;
    issueType:
      | "IP_CONFIGURATION"
      | "DNS"
      | "DHCP"
      | "DEFAULT_GATEWAY"
      | "NETWORK_CONNECTIVITY"
      | "WINDOWS_PERFORMANCE"
      | "PRINTER"
      | "ACCOUNT_ACCESS";
    reportedIssue: string;
    symptoms: string;
    rootCause: string | null;
    solution: string | null;
    solvedMinutesAgo?: number;
    steps: Array<{
      action: string;
      shell: "CMD" | "POWERSHELL" | "NONE";
      command?: string;
      output?: string;
      result: "PASS" | "FAIL" | "INFO";
      finding: string;
    }>;
  }> = [
    {
      ticketId: t(1),
      tech: "tech1",
      issueType: "IP_CONFIGURATION",
      reportedIssue:
        "Workstation FIN-WS-02 shows Ethernet link up, cannot reach file shares or web",
      symptoms:
        "Ethernet icon shows 'No internet', \\\\fs01\\Finance unreachable, other Finance PCs working normally.",
      rootCause:
        "NIC IPv4 properties had a leftover manual static IP (10.10.99.45/24, gateway 10.10.99.1) instead of Finance VLAN 20 DHCP (10.10.20.0/24).",
      solution:
        "Re-enabled DHCP for IPv4 and DNS on Ethernet adapter, ran ipconfig /renew, confirmed 10.10.20.113 lease and SMB port 445 access to fs01.",
      solvedMinutesAgo: 46 * 60,
      steps: [
        {
          action: "Inspect IPv4 adapter settings and DHCP status",
          shell: "CMD",
          command: "ipconfig /all",
          output: `Ethernet adapter Ethernet:
   Connection-specific DNS Suffix  . : corp.example.local
   DHCP Enabled. . . . . . . . . . . : No
   IPv4 Address. . . . . . . . . . . : 10.10.99.45(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.10.99.1`,
          result: "FAIL",
          finding:
            "DHCP is disabled; static 10.10.99.45 does not match Finance VLAN 20 (10.10.20.0/24).",
        },
        {
          action: "Test ping to configured gateway",
          shell: "CMD",
          command: "ping 10.10.99.1",
          output: `Pinging 10.10.99.1 with 32 bytes of data:
Reply from 10.10.99.45: Destination host unreachable.
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)`,
          result: "FAIL",
          finding: "ARP cannot resolve 10.10.99.1 on VLAN 20 broadcast domain.",
        },
        {
          action: "Switch adapter to DHCP and renew lease",
          shell: "CMD",
          command: "ipconfig /renew",
          output: `Ethernet adapter Ethernet:
   Connection-specific DNS Suffix  . : corp.example.local
   IPv4 Address. . . . . . . . . . . : 10.10.20.113
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.10.20.1`,
          result: "PASS",
          finding:
            "Workstation obtained valid VLAN 20 lease 10.10.20.113 and reached file server.",
        },
      ],
    },
    {
      ticketId: t(2),
      tech: "tech1",
      issueType: "DNS",
      reportedIssue:
        "Sales EliteBook can ping 8.8.8.8 but all domain names fail with NXDOMAIN / timeout",
      symptoms:
        "Browser fails with DNS_PROBE_FINISHED_NXDOMAIN; direct IP connections succeed.",
      rootCause: null,
      solution: null,
      steps: [
        {
          action: "Verify Layer-3 internet connectivity by IP",
          shell: "CMD",
          command: "ping -n 3 8.8.8.8",
          output: `Pinging 8.8.8.8 with 32 bytes of data:
Reply from 8.8.8.8: bytes=32 time=24ms TTL=116
Reply from 8.8.8.8: bytes=32 time=23ms TTL=116
Reply from 8.8.8.8: bytes=32 time=25ms TTL=116`,
          result: "PASS",
          finding: "IP routing and NAT to internet are healthy.",
        },
        {
          action: "Test DNS query against configured resolver",
          shell: "CMD",
          command: "nslookup intranet.corp.example.local",
          output: `DNS request timed out.
    timeout was 2 seconds.
Server:  UnKnown
Address:  192.168.1.1

*** Request to UnKnown timed-out`,
          result: "FAIL",
          finding:
            "Wi-Fi adapter has manual home-router DNS 192.168.1.1 configured instead of corporate DNS 10.10.1.10.",
        },
      ],
    },
    {
      ticketId: t(3),
      tech: "tech2",
      issueType: "DHCP",
      reportedIssue:
        "Finance desktop FIN-WS-01 stuck on 169.254.48.112 APIPA address",
      symptoms:
        "No intranet or ERP connectivity after morning boot; yellow warning triangle on network tray icon.",
      rootCause:
        "Finance VLAN 20 DHCP scope (10.10.20.100–10.10.20.180) reached 100% lease exhaustion due to 8-day lease duration and guest laptops.",
      solution:
        "Expanded VLAN 20 DHCP pool to 10.10.20.100–10.10.20.220, shortened lease time to 24h, and ran ipconfig /renew on FIN-WS-01.",
      solvedMinutesAgo: 34 * 60,
      steps: [
        {
          action: "Check current IP configuration",
          shell: "CMD",
          command: "ipconfig /all",
          output: `Ethernet adapter Ethernet:
   DHCP Enabled. . . . . . . . . . . : Yes
   Autoconfiguration IPv4 Address. . : 169.254.48.112(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :`,
          result: "FAIL",
          finding:
            "Windows assigned 169.254.x.x APIPA because no DHCPOFFER was received.",
        },
        {
          action: "Attempt DHCP lease renewal before scope expansion",
          shell: "CMD",
          command: "ipconfig /renew",
          output: `An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.`,
          result: "FAIL",
          finding:
            "DHCP server reachable from VLAN 20, but DHCP server logs showed 0 free addresses in scope.",
        },
        {
          action: "Renew lease after expanding VLAN 20 DHCP pool",
          shell: "CMD",
          command: "ipconfig /renew",
          output: `Ethernet adapter Ethernet:
   IPv4 Address. . . . . . . . . . . : 10.10.20.112
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.10.20.1`,
          result: "PASS",
          finding: "Valid lease 10.10.20.112 acquired and ERP reachable.",
        },
      ],
    },
    {
      ticketId: t(4),
      tech: "tech2",
      issueType: "DEFAULT_GATEWAY",
      reportedIssue:
        "Operations PC OPS-WS-01 cannot reach gateway 10.10.50.1 after moving to Bay B4",
      symptoms:
        "Link light green on wall jack B4, static Operations IP 10.10.50.31 configured, zero connectivity.",
      rootCause:
        "Patch panel port B4 mapped to switch SW-FL2-ACC01 Gi1/0/14 which was configured on isolated Guest VLAN 90 rather than Operations VLAN 50.",
      solution:
        "Changed switch port Gi1/0/14 access VLAN from 90 to 50, flushed ARP cache, and verified gateway ping and traceroute.",
      solvedMinutesAgo: 68 * 60,
      steps: [
        {
          action: "Ping Operations default gateway and inspect ARP table",
          shell: "CMD",
          command: "ping -n 2 10.10.50.1 & arp -a",
          output: `Request timed out.
Interface: 10.10.50.31 --- 0xc
  Internet Address      Physical Address      Type
  10.10.50.1            00-00-00-00-00-00     invalid`,
          result: "FAIL",
          finding:
            "ARP resolution for 10.10.50.1 failed completely (wrong L2 VLAN).",
        },
        {
          action: "Verify hop-by-hop path after switch port VLAN change",
          shell: "CMD",
          command: "tracert -d 10.10.1.10",
          output: `Tracing route to 10.10.1.10 over a maximum of 30 hops
  1    <1 ms    <1 ms    <1 ms  10.10.50.1
  2     1 ms     1 ms     1 ms  10.10.1.10
Trace complete.`,
          result: "PASS",
          finding: "Gateway 10.10.50.1 responds in <1ms and routes to core.",
        },
      ],
    },
    {
      ticketId: t(5),
      tech: "tech2",
      issueType: "NETWORK_CONNECTIVITY",
      reportedIssue:
        "Ethernet adapter shows 'Network cable unplugged' at Floor 2 HR desk",
      symptoms:
        "No link LEDs on laptop RJ45 or wall jack F2-19; Wi-Fi works slowly.",
      rootCause:
        "Crushed RJ45 latch and broken pair on desk Cat6 patch cable under chair casters.",
      solution:
        "Replaced 2m Cat6 patch cord with tested cable and verified 1 Gbps link via Get-NetAdapter.",
      solvedMinutesAgo: 117 * 60,
      steps: [
        {
          action: "Check NIC operational status and link speed",
          shell: "POWERSHELL",
          command: "Get-NetAdapter -Name Ethernet",
          output: `Name       InterfaceDescription                    ifIndex Status       LinkSpeed
----       --------------------                    ------- ------       ---------
Ethernet   Intel(R) Ethernet Connection I219-LM          7 Disconnected 0 bps`,
          result: "FAIL",
          finding: "Physical Layer-1 link down (0 bps, Disconnected).",
        },
        {
          action: "Re-test NIC after swapping desk Cat6 patch cable",
          shell: "POWERSHELL",
          command: "Get-NetAdapter -Name Ethernet",
          output: `Name       InterfaceDescription                    ifIndex Status       LinkSpeed
----       --------------------                    ------- ------       ---------
Ethernet   Intel(R) Ethernet Connection I219-LM          7 Up           1 Gbps`,
          result: "PASS",
          finding: "Negotiated 1 Gbps full-duplex link cleanly.",
        },
      ],
    },
    {
      ticketId: t(6),
      tech: "tech1",
      issueType: "WINDOWS_PERFORMANCE",
      reportedIssue:
        "HR ThinkPad T14 suffering 100% disk spikes, slow boot, and Explorer freezes",
      symptoms:
        "6-minute login time, frequent 'Not Responding' in File Explorer and Excel.",
      rootCause:
        "Corrupted system files after hard power-off during update, combined with 96% full SSD (only 9 GB free) and heavy startup updaters.",
      solution:
        "Cleared temp/delivery-optimization cache (freed 28 GB), ran DISM /RestoreHealth followed by sfc /scannow, and disabled 5 non-essential startup apps.",
      solvedMinutesAgo: 89 * 60,
      steps: [
        {
          action: "Check top CPU and memory consumers",
          shell: "POWERSHELL",
          command:
            "Get-Process | Sort-Object CPU -Descending | Select-Object -First 5 Name,Id,CPU,WorkingSet",
          output: `Name            Id     CPU WorkingSet
----            --     --- ----------
TiWorker      4812  412.50  389120000
MsMpEng       2940  285.10  312400000
SearchIndexer 3316  198.40  145200000`,
          result: "INFO",
          finding:
            "Windows Modules Installer (TiWorker) retrying failed component repair.",
        },
        {
          action: "Repair component store and run System File Checker",
          shell: "CMD",
          command: "DISM /Online /Cleanup-Image /RestoreHealth && sfc /scannow",
          output: `Deployment Image Servicing and Management tool
[==========================100.0%==========================] The restore operation completed successfully.

Beginning system scan. This process will take some time.
Verification 100% complete.
Windows Resource Protection found corrupt files and successfully repaired them.`,
          result: "PASS",
          finding:
            "Component store and corrupted protected system binaries repaired; boot time dropped to 28 seconds.",
        },
      ],
    },
    {
      ticketId: t(7),
      tech: "tech1",
      issueType: "PRINTER",
      reportedIssue:
        "Floor 2 HP LaserJet M428 offline for HR department after power flicker",
      symptoms: "Print queue shows 'Error - Printing / Offline'; jobs pile up.",
      rootCause:
        "Printer lacked a DHCP reservation and booted onto 10.10.20.247 after power flicker while Windows print port targeted 10.10.20.240; local spooler also had a corrupt stuck .SPL job.",
      solution:
        "Created MAC DHCP reservation locking 3C:D9:2B:4A:10:01 to 10.10.20.240, rebooted printer, cleared stuck spool file, and restarted Print Spooler.",
      solvedMinutesAgo: 57 * 60,
      steps: [
        {
          action: "Test TCP 9100 RAW print port at expected printer IP",
          shell: "POWERSHELL",
          command: "Test-NetConnection 10.10.20.240 -Port 9100",
          output: `ComputerName           : 10.10.20.240
RemotePort             : 9100
PingSucceeded          : False
TcpTestSucceeded       : False`,
          result: "FAIL",
          finding:
            "Printer unreachable at 10.10.20.240; printer LCD showed new DHCP IP 10.10.20.247.",
        },
        {
          action:
            "Verify TCP 9100 after setting DHCP reservation and restart spooler",
          shell: "POWERSHELL",
          command:
            "Restart-Service Spooler -Force; Test-NetConnection 10.10.20.240 -Port 9100",
          output: `ComputerName           : 10.10.20.240
RemoteAddress          : 10.10.20.240
RemotePort             : 9100
TcpTestSucceeded       : True`,
          result: "PASS",
          finding:
            "Printer back on reserved IP 10.10.20.240:9100 and HR test page printed.",
        },
      ],
    },
    {
      ticketId: t(8),
      tech: "tech1",
      issueType: "ACCOUNT_ACCESS",
      reportedIssue:
        "User Tarek Nabil (user4) experiences repeated account lockouts every 15 minutes",
      symptoms:
        "Account locks out minutes after password change even while laptop is idle.",
      rootCause: null,
      solution: null,
      steps: [
        {
          action:
            "Inspect stored credentials in Windows Credential Manager on laptop",
          shell: "CMD",
          command: "cmdkey /list",
          output: `Currently stored credentials:
    Target: Domain:target=fs01.corp.example.local
    Type: Domain Password
    User: CORP\\tnabil`,
          result: "FAIL",
          finding:
            "Found stale cached SMB credential for fs01 plus mobile corporate Wi-Fi profile retrying old password.",
        },
      ],
    },
  ];

  for (const s of scenarios) {
    const techId = users[s.tech].id;
    const solvedAt =
      s.solvedMinutesAgo !== undefined
        ? new Date(now.getTime() - s.solvedMinutesAgo * MIN)
        : null;

    const createdCase = await db.troubleshootingCase.create({
      data: {
        ticketId: s.ticketId,
        technicianId: techId,
        issueType: s.issueType,
        reportedIssue: s.reportedIssue,
        symptoms: s.symptoms,
        rootCause: s.rootCause,
        solution: s.solution,
        solvedAt,
      },
    });

    for (let i = 0; i < s.steps.length; i++) {
      const step = s.steps[i]!;
      await db.diagnosticStep.create({
        data: {
          caseId: createdCase.id,
          order: i + 1,
          action: step.action,
          shell: step.shell,
          command: step.command ?? null,
          output: step.output ?? null,
          result: step.result,
          finding: step.finding,
          authorId: techId,
        },
      });
    }
  }
}
