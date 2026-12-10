import type { Prisma, PrismaClient } from "../../src/generated/prisma/client";
import type { SeedUserKey, SeededUser } from "./users";

export async function seedKbArticles(
  db: PrismaClient,
  users: Record<SeedUserKey, SeededUser>,
  ticketIds: number[]
) {
  const articles: Array<{
    title: string;
    category: "NETWORK" | "HARDWARE" | "SOFTWARE" | "ACCOUNT";
    issueType:
      | "DHCP"
      | "DNS"
      | "IP_CONFIGURATION"
      | "DEFAULT_GATEWAY"
      | "NETWORK_CONNECTIVITY"
      | "WINDOWS_PERFORMANCE"
      | "PRINTER"
      | "ACCOUNT_ACCESS";
    problem: string;
    symptoms: string;
    possibleCauses: string;
    diagnosticSteps: string;
    commands: Array<{
      shell: "CMD" | "POWERSHELL";
      command: string;
      purpose: string;
    }>;
    solution: string;
    tags: string[];
    author: SeedUserKey;
    linkedTicketIndices: number[]; // 1-based into ticketIds
  }> = [
    {
      title: "PC gets a 169.254.x.x address (DHCP failure / APIPA)",
      category: "NETWORK",
      issueType: "DHCP",
      problem:
        "Windows assigns an Automatic Private IP Addressing (APIPA) address in 169.254.0.0/16 when a DHCP-enabled client fails to receive a DHCPOFFER.",
      symptoms:
        "Yellow warning icon on Ethernet/Wi-Fi, 'Unidentified network - No internet', ipconfig shows Autoconfiguration IPv4 169.254.x.x and empty Default Gateway.",
      possibleCauses:
        "Exhausted DHCP scope on VLAN, missing IP helper-address (DHCP relay) on L3 switch, access port on wrong/untagged VLAN, or stopped DHCP Server service.",
      diagnosticSteps: `1. Verify adapter DHCP mode and check for \`169.254.x.x\`:
   \`\`\`text
   ipconfig /all
   \`\`\`
2. Verify physical link state on the NIC:
   \`\`\`text
   Get-NetAdapter
   \`\`\`
3. Release and renew lease while watching for timeout vs refusal:
   \`\`\`text
   ipconfig /release && ipconfig /renew
   \`\`\``,
      commands: [
        {
          shell: "CMD",
          command: "ipconfig /all",
          purpose: "Confirm DHCP Enabled = Yes and detect 169.254.x.x APIPA",
        },
        {
          shell: "CMD",
          command: "ipconfig /release",
          purpose: "Drop stale/APIPA binding",
        },
        {
          shell: "CMD",
          command: "ipconfig /renew",
          purpose: "Trigger fresh DHCP DORA broadcast",
        },
      ],
      solution: `1. Check switch port VLAN assignment matches the department subnet.
2. Check DHCP server MMC / firewall DHCP pool utilization; expand range or reclaim stale leases if 100% full.
3. Run \`ipconfig /renew\` and confirm valid IP, gateway, and \`ping\` to default gateway.`,
      tags: ["dhcp", "apipa", "169.254", "ipconfig", "vlan"],
      author: "tech2",
      linkedTicketIndices: [3],
    },
    {
      title: "Internet works by IP but not by name (DNS resolution failure)",
      category: "NETWORK",
      issueType: "DNS",
      problem:
        "Layer-3 IP routing to external/internal hosts succeeds, but hostname resolution fails or times out.",
      symptoms:
        "ping 8.8.8.8 succeeds, browser shows DNS_PROBE_FINISHED_NXDOMAIN or ERR_NAME_NOT_RESOLVED, internal FQDN shares fail.",
      possibleCauses:
        "Manual static DNS server left on Wi-Fi/Ethernet NIC, unreachable/down corporate DNS server, UDP/TCP 53 blocked, or poisoned/stale local DNS cache.",
      diagnosticSteps: `1. Confirm raw IP reachability vs name lookup:
   \`\`\`text
   ping -n 3 8.8.8.8
   ping -n 3 www.microsoft.com
   \`\`\`
2. Inspect configured DNS servers on active interfaces:
   \`\`\`text
   ipconfig /all
   \`\`\`
3. Query default DNS server and compare against known good DNS:
   \`\`\`text
   nslookup intranet.corp.example.local
   Resolve-DnsName www.microsoft.com -Server 10.10.1.10
   \`\`\``,
      commands: [
        {
          shell: "CMD",
          command: "ping 8.8.8.8",
          purpose: "Confirm Layer-3 routing works independent of DNS",
        },
        {
          shell: "CMD",
          command: "nslookup <hostname>",
          purpose: "Test configured DNS resolver response",
        },
        {
          shell: "CMD",
          command: "ipconfig /flushdns",
          purpose: "Clear local Windows DNS resolver cache",
        },
        {
          shell: "POWERSHELL",
          command: "Resolve-DnsName <name> -Server 10.10.1.10",
          purpose: "Test specific corporate DNS server directly",
        },
      ],
      solution: `1. Reset manual IPv4/IPv6 DNS settings to **Obtain DNS server address automatically** (or corporate DC DNS IPs).
2. Run \`ipconfig /flushdns\` and \`ipconfig /registerdns\`.
3. Verify forward resolution with \`nslookup\` and test browser navigation.`,
      tags: ["dns", "nslookup", "flushdns", "nxdomain"],
      author: "tech1",
      linkedTicketIndices: [2],
    },
    {
      title: '"Windows has detected an IP address conflict"',
      category: "NETWORK",
      issueType: "IP_CONFIGURATION",
      problem:
        "Two interfaces on the same broadcast domain claim the same IPv4 address, causing intermittent packet drops as ARP caches flip between MAC addresses.",
      symptoms:
        "Windows pop-up warning 'IP address conflict', intermittent connection drops, ping shows alternating latencies or sudden timeouts.",
      possibleCauses:
        "Printer/server configured with a static IP inside the active DHCP pool without an exclusion/reservation, or rogue static IP on a workstation.",
      diagnosticSteps: `1. Check the affected workstation's IP and MAC:
   \`\`\`text
   ipconfig /all
   \`\`\`
2. From another host on the same VLAN, ping the conflicting IP and inspect ARP MAC vendor OUI:
   \`\`\`text
   ping -n 2 <conflicting-ip>
   arp -a | findstr <conflicting-ip>
   \`\`\``,
      commands: [
        {
          shell: "CMD",
          command: "ipconfig /all",
          purpose: "Identify victim IP, MAC, and DHCP lease details",
        },
        {
          shell: "CMD",
          command: "arp -a",
          purpose: "Identify rogue device MAC address claiming the IP",
        },
      ],
      solution: `1. Locate the device matching the conflicting MAC on the access switch MAC address table.
2. Move static infrastructure devices outside the dynamic DHCP range (or create a DHCP reservation).
3. Run \`ipconfig /release && ipconfig /renew\` on the affected workstation.`,
      tags: ["ip-conflict", "arp", "static-ip", "dhcp"],
      author: "tech1",
      linkedTicketIndices: [1],
    },
    {
      title: "Cannot reach the default gateway",
      category: "NETWORK",
      issueType: "DEFAULT_GATEWAY",
      problem:
        "Host has a seemingly valid IPv4 address but cannot communicate outside its own NIC or reach its configured default gateway.",
      symptoms:
        "Destination host unreachable or Request timed out when pinging default gateway; arp -a shows incomplete/invalid gateway MAC.",
      possibleCauses:
        "Wrong subnet mask or static IP for the wall jack's VLAN, switch port assigned to wrong access VLAN, or local firewall/VLAN ACL.",
      diagnosticSteps: `1. Verify IP, subnet mask, and Default Gateway belong to the same subnet:
   \`\`\`text
   ipconfig /all
   \`\`\`
2. Ping gateway and inspect ARP resolution:
   \`\`\`text
   ping <gateway-ip>
   arp -a
   \`\`\`
3. Check local routing table for conflicting default routes:
   \`\`\`text
   route print -4
   \`\`\``,
      commands: [
        {
          shell: "CMD",
          command: "ping <gateway-ip>",
          purpose: "Test first-hop ICMP reachability",
        },
        {
          shell: "CMD",
          command: "arp -a",
          purpose: "Verify Layer-2 ARP MAC resolution of gateway",
        },
        {
          shell: "CMD",
          command: "tracert -d 10.10.1.10",
          purpose: "Confirm Layer-3 forwarding past first hop",
        },
      ],
      solution: `1. Confirm wall jack -> patch panel -> switch port VLAN matches the workstation's department VLAN.
2. Correct access VLAN on switch port or enable DHCP on workstation NIC.
3. Confirm \`arp -a\` resolves gateway MAC and \`tracert -d\` traverses hop 1.`,
      tags: ["gateway", "vlan", "arp", "routing", "tracert"],
      author: "tech2",
      linkedTicketIndices: [4],
    },
    {
      title: "Wi-Fi connected but no internet access",
      category: "NETWORK",
      issueType: "NETWORK_CONNECTIVITY",
      problem:
        "Wireless client associates with SSID, but traffic fails to reach internal/external networks.",
      symptoms:
        "Wi-Fi globe icon 'Connected, no internet', captive portal stuck, or weak roaming stickiness.",
      possibleCauses:
        "Captive portal pending on Guest SSID, AP trunk VLAN tagging issue, DHCP exhaustion on WLAN VLAN, or 802.1X certificate/password failure.",
      diagnosticSteps: `1. Check connected SSID, BSSID (AP MAC), band, channel, and signal %:
   \`\`\`text
   netsh wlan show interfaces
   \`\`\`
2. Check IP, gateway, and DNS received on Wireless LAN adapter:
   \`\`\`text
   ipconfig /all
   \`\`\`
3. Test gateway ping vs external IP ping vs DNS lookup:
   \`\`\`text
   ping <wlan-gateway>
   ping 8.8.8.8
   nslookup www.cloudflare.com
   \`\`\``,
      commands: [
        {
          shell: "CMD",
          command: "netsh wlan show interfaces",
          purpose: "Check SSID, AP BSSID, radio band, and signal strength",
        },
        {
          shell: "CMD",
          command: "ipconfig /all",
          purpose: "Inspect Wi-Fi DHCP lease and DNS",
        },
      ],
      solution: `1. Ensure corporate laptops connect to **Corp-WiFi** (802.1X) rather than **Guest-WiFi**.
2. Forget and re-join SSID if cached 802.1X credentials expired after a password reset.
3. If multiple users on one AP fail, inspect AP switch port trunk VLANs and reboot/re-provision the AP.`,
      tags: ["wifi", "wlan", "netsh", "ap", "no-internet"],
      author: "tech2",
      linkedTicketIndices: [10, 30],
    },
    {
      title: "Slow internet: step-by-step diagnosis",
      category: "NETWORK",
      issueType: "NETWORK_CONNECTIVITY",
      problem:
        "Users report high latency, sluggish SaaS apps, or low download throughput.",
      symptoms:
        "Pages take >10s to load, video calls stutter/drop frames, file transfers crawl.",
      possibleCauses:
        "Congested 2.4 GHz Wi-Fi channel, low link speed / duplex mismatch on wired port, high WAN link utilization, or packet loss on ISP hop.",
      diagnosticSteps: `1. Check wired link speed or Wi-Fi band/signal first:
   \`\`\`text
   Get-NetAdapter
   netsh wlan show interfaces
   \`\`\`
2. Measure baseline latency/jitter to local gateway vs WAN edge vs public IP:
   \`\`\`text
   ping -n 10 <gateway-ip>
   tracert -d 8.8.8.8
   pathping -n 8.8.8.8
   \`\`\``,
      commands: [
        {
          shell: "POWERSHELL",
          command: "Get-NetAdapter",
          purpose: "Confirm 1 Gbps wired link vs degraded 10/100 Mbps",
        },
        {
          shell: "CMD",
          command: "tracert -d 8.8.8.8",
          purpose: "Locate latency jump across LAN vs ISP hops",
        },
        {
          shell: "CMD",
          command: "pathping -n 8.8.8.8",
          purpose: "Measure per-hop packet loss over sampling window",
        },
      ],
      solution: `1. If latency spikes on hop 1: move client to 5 GHz Wi-Fi (non-overlapping channels 36/52/149) or replace degraded patch cord.
2. If latency spikes at firewall/WAN edge: check FortiGate bandwidth monitors for backup/update saturation and apply QoS traffic shaping.
3. Escalate \`pathping\` output to ISP NOC if packet loss occurs beyond the CPE router.`,
      tags: ["slow-internet", "latency", "tracert", "pathping", "wifi"],
      author: "tech2",
      linkedTicketIndices: [9, 30],
    },
    {
      title: "Windows PC running slow (high CPU/disk, corrupted system files)",
      category: "SOFTWARE",
      issueType: "WINDOWS_PERFORMANCE",
      problem:
        "Workstation experiences severe UI lag, slow boot, or 100% disk/CPU utilization.",
      symptoms:
        "6+ minute login, Explorer 'Not Responding', fan running loud continuously, Excel/Outlook freezing.",
      possibleCauses:
        "System drive <10% free space causing pagefile thrashing, corrupted Windows component store / system files, runaway background updater, or failing SSD.",
      diagnosticSteps: `1. Identify top CPU and memory consumers:
   \`\`\`text
   Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,Id,CPU,WorkingSet
   \`\`\`
2. Check C: drive free capacity and NTFS volume health:
   \`\`\`text
   chkdsk C: /scan
   \`\`\`
3. Repair component store and verify protected system files:
   \`\`\`text
   DISM /Online /Cleanup-Image /RestoreHealth
   sfc /scannow
   \`\`\``,
      commands: [
        {
          shell: "POWERSHELL",
          command:
            "Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,Id,CPU,WorkingSet",
          purpose: "Spot runaway CPU/RAM processes",
        },
        {
          shell: "CMD",
          command: "DISM /Online /Cleanup-Image /RestoreHealth",
          purpose: "Repair Windows component store (WinSxS)",
        },
        {
          shell: "CMD",
          command: "sfc /scannow",
          purpose: "Repair corrupted protected Windows system files",
        },
        {
          shell: "CMD",
          command: "chkdsk C: /scan",
          purpose: "Online NTFS filesystem integrity check",
        },
      ],
      solution: `1. Free at least 15–20% disk capacity (Storage Sense, temp files, old Windows.old).
2. Run \`DISM /Online /Cleanup-Image /RestoreHealth\` followed by \`sfc /scannow\` in an elevated prompt.
3. Disable non-essential startup entries in Task Manager and reboot to verify boot time.`,
      tags: ["performance", "slow-pc", "sfc", "dism", "chkdsk", "disk-100"],
      author: "tech1",
      linkedTicketIndices: [6],
    },
    {
      title: "Network printer offline or not found (incl. stuck print spooler)",
      category: "HARDWARE",
      issueType: "PRINTER",
      problem:
        "Shared or direct IP network printer appears Offline or jobs stall indefinitely in the print queue.",
      symptoms:
        "Queue status 'Error - Printing' or 'Printer Offline', new jobs stuck behind a 0-byte or corrupt job.",
      possibleCauses:
        "Printer rebooted onto a new DHCP IP (no reservation), corrupt `.SPL`/`.SHD` file hanging Windows Print Spooler, or TCP 9100/515 unreachable.",
      diagnosticSteps: `1. Inspect configured printer port IP and queue state:
   \`\`\`text
   Get-Printer | Format-Table Name,PortName,PrinterStatus
   \`\`\`
2. Test network and RAW TCP 9100 connectivity to the printer IP:
   \`\`\`text
   Test-NetConnection <printer-ip> -Port 9100
   \`\`\`
3. Check local or print-server Print Spooler service status:
   \`\`\`text
   Get-Service Spooler
   \`\`\``,
      commands: [
        {
          shell: "POWERSHELL",
          command: "Get-Printer | Format-Table Name,PortName,PrinterStatus",
          purpose: "Verify target TCP/IP port address",
        },
        {
          shell: "POWERSHELL",
          command: "Test-NetConnection <printer-ip> -Port 9100",
          purpose: "Verify ICMP ping and TCP 9100 JetDirect port",
        },
        {
          shell: "POWERSHELL",
          command: "Restart-Service Spooler -Force",
          purpose: "Restart hung Windows Print Spooler service",
        },
      ],
      solution: `1. Always bind network printers to a **MAC-based DHCP reservation** (or static IP outside the DHCP pool) and disable "SNMP Status Enabled" on the TCP/IP port if false-offline occurs.
2. To clear a jammed spooler: stop \`Spooler\`, delete stuck files inside \`C:\\Windows\\System32\\spool\\PRINTERS\`, and run \`Restart-Service Spooler -Force\`.
3. Print a Windows test page to confirm queue drains cleanly.`,
      tags: ["printer", "spooler", "port-9100", "offline", "dhcp-reservation"],
      author: "tech1",
      linkedTicketIndices: [7],
    },
    {
      title: "User account locked out repeatedly (stale saved credentials)",
      category: "ACCOUNT",
      issueType: "ACCOUNT_ACCESS",
      problem:
        "Employee account locks out repeatedly within minutes of being unlocked, usually right after a password change.",
      symptoms:
        "Login error 'The referenced account is currently locked out', mobile mail/Wi-Fi prompts, repeated failed-auth events.",
      possibleCauses:
        "Saved old password in Windows Credential Manager, mapped network drive reconnect, disconnected RDP session on a jump host, or mobile phone corporate Wi-Fi (802.1X) / Exchange profile.",
      diagnosticSteps: `1. List saved credentials in Windows Credential Manager on the user's PC:
   \`\`\`text
   cmdkey /list
   \`\`\`
2. Check active/disconnected sessions or background scheduled tasks running as the user.
3. Check mobile devices connected to corporate 802.1X Wi-Fi.`,
      commands: [
        {
          shell: "CMD",
          command: "cmdkey /list",
          purpose: "Inspect stored domain/SMB/RDP credentials",
        },
        {
          shell: "CMD",
          command: "whoami /groups",
          purpose: "Verify current logon session token after re-login",
        },
      ],
      solution: `1. Verify caller identity per Service Desk security procedure before unlocking.
2. Have user temporarily turn off phone Wi-Fi / update corporate Wi-Fi & mail password.
3. Remove stale entries via Credential Manager (\`cmdkey /delete:<target>\`), sign out of old RDP sessions, then unlock the account.`,
      tags: ["lockout", "credentials", "cmdkey", "account", "wifi-8021x"],
      author: "tech1",
      linkedTicketIndices: [8, 28],
    },
    {
      title:
        "Shared folder access denied (share/NTFS permissions, SMB port 445)",
      category: "ACCOUNT",
      issueType: "ACCOUNT_ACCESS",
      problem:
        "User cannot open a UNC file share (`\\\\server\\share`), receiving Access Denied or Network Path Not Found.",
      symptoms:
        "Error 0x80070005 (Access is denied) or 0x80070035 (The network path was not found).",
      possibleCauses:
        "TCP port 445 blocked by Windows Firewall ('Public' network profile) or VLAN ACL, user missing required security group, or user hasn't signed out/in to refresh Kerberos group token.",
      diagnosticSteps: `1. Distinguish network/firewall block (0x80070035) from permission denial (0x80070005):
   \`\`\`text
   Test-NetConnection fs01.corp.example.local -Port 445
   \`\`\`
2. Check whether the required security group is present in the user's current logon token:
   \`\`\`text
   whoami /groups
   \`\`\`
3. Check active network profile (DomainAuthenticated vs Public):
   \`\`\`text
   Get-NetIPConfiguration -Detailed
   \`\`\``,
      commands: [
        {
          shell: "POWERSHELL",
          command: "Test-NetConnection <file-server> -Port 445",
          purpose: "Verify SMB TCP 445 reachability",
        },
        {
          shell: "CMD",
          command: "whoami /groups",
          purpose: "Check security groups in current Kerberos token",
        },
      ],
      solution: `1. If \`TcpTestSucceeded : False\` on 445: ensure NIC is on \`DomainAuthenticated\` / \`Private\` profile and VLAN firewall allows SMB 445.
2. If Access Denied: verify approved access request, confirm both Share and NTFS permissions grant the department security group access, and have the user **sign out and sign back in** to refresh their group token.`,
      tags: ["smb", "port-445", "shared-folder", "ntfs", "permissions"],
      author: "tech1",
      linkedTicketIndices: [16, 25, 32],
    },
    {
      title: "Remote Desktop (RDP) connection fails",
      category: "NETWORK",
      issueType: "NETWORK_CONNECTIVITY",
      problem:
        "Client cannot establish an `mstsc.exe` Remote Desktop session to a target Windows workstation or jump host.",
      symptoms:
        "'Remote Desktop can't connect to the remote computer' or CredSSP / NLA authentication error.",
      possibleCauses:
        "Target PC powered off/asleep, Remote Desktop disabled, TCP 3389 blocked by firewall/VPN policy, user not in Remote Desktop Users group, or mismatched CredSSP patch level.",
      diagnosticSteps: `1. Test DNS resolution and TCP 3389 reachability to the remote host:
   \`\`\`text
   Test-NetConnection <remote-host> -Port 3389
   \`\`\`
2. On the target host (via management tool/console), verify TermService is running and listening on 3389:
   \`\`\`text
   netstat -ano | findstr :3389
   \`\`\``,
      commands: [
        {
          shell: "POWERSHELL",
          command: "Test-NetConnection <remote-host> -Port 3389",
          purpose: "Test DNS, ICMP, and TCP 3389 RDP handshake",
        },
        {
          shell: "CMD",
          command: "netstat -ano",
          purpose: "Confirm RDP listener active on port 3389",
        },
      ],
      solution: `1. Confirm VPN tunnel is connected and splits/routes the target subnet.
2. Enable Remote Desktop with Network Level Authentication (NLA) and permit Windows Firewall rule *Remote Desktop - User Mode (TCP-In)*.
3. For CredSSP errors, apply matching monthly cumulative security updates on both client and host.`,
      tags: ["rdp", "port-3389", "remote-desktop", "credssp", "vpn"],
      author: "tech1",
      linkedTicketIndices: [31],
    },
    {
      title: "Duplex mismatch / CRC errors on a switch port",
      category: "NETWORK",
      issueType: "NETWORK_CONNECTIVITY",
      problem:
        "Wired link stays Up, but throughput is asymmetrically terrible (<2 Mbps in one direction) with corrupted frames and retransmissions.",
      symptoms:
        "Large file copies or print jobs corrupt/stall while simple pings look normal; switch interface logs FCS/CRC, runts, or late collisions.",
      possibleCauses:
        "One side hardcoded to `100 Mbps / Full Duplex` while the peer is set to `Auto-Negotiate` (forcing IEEE fallback to `100 / Half Duplex`), or damaged twisted-pair cabling.",
      diagnosticSteps: `1. Inspect workstation NIC negotiated speed and duplex state:
   \`\`\`text
   Get-NetAdapter | Format-List Name,Status,LinkSpeed,FullDuplex
   \`\`\`
2. On the managed switch, inspect interface error counters (\`show interfaces Gi1/0/x\`) for CRC/FCS, collisions, and half-duplex mismatch.`,
      commands: [
        {
          shell: "POWERSHELL",
          command: "Get-NetAdapter",
          purpose: "Verify NIC LinkSpeed and duplex status",
        },
        {
          shell: "CMD",
          command: "ping -l 1400 -n 20 <gateway-ip>",
          purpose: "Stress-test link with larger 1400-byte frames for drops",
        },
      ],
      solution: `1. Set **both** the managed switch port and the endpoint NIC/printer to **Auto-Negotiate** (IEEE 802.3ab standard for Gigabit).
2. If CRC errors persist under Auto-Negotiate, replace the patch cord and certify the horizontal wall run.
3. Clear switch interface counters and run large-payload test transfers to verify zero new CRC increments.`,
      tags: ["duplex", "crc", "switch", "layer-1", "throughput"],
      author: "tech2",
      linkedTicketIndices: [33],
    },
  ];

  for (const art of articles) {
    const authorId = users[art.author].id;
    const created = await db.kbArticle.create({
      data: {
        title: art.title,
        category: art.category,
        issueType: art.issueType,
        problem: art.problem,
        symptoms: art.symptoms,
        possibleCauses: art.possibleCauses,
        diagnosticSteps: art.diagnosticSteps,
        commands: art.commands as unknown as Prisma.InputJsonValue,
        solution: art.solution,
        tags: art.tags,
        createdById: authorId,
      },
    });

    for (const idx1 of art.linkedTicketIndices) {
      const tid = ticketIds[idx1 - 1];
      if (tid) {
        await db.ticketKbLink.create({
          data: {
            ticketId: tid,
            articleId: created.id,
            linkedById: authorId,
          },
        });
      }
    }
  }
}
