export type CommandShell = "CMD" | "POWERSHELL";

export type CommandIssueType =
  | "IP_CONFIGURATION"
  | "DNS"
  | "DHCP"
  | "DEFAULT_GATEWAY"
  | "NETWORK_CONNECTIVITY"
  | "WINDOWS_PERFORMANCE"
  | "PRINTER"
  | "ACCOUNT_ACCESS"
  | "OTHER";

export interface DiagnosticCommandEntry {
  id: string;
  shell: CommandShell;
  syntax: string;
  purpose: string;
  whatToLookFor: string;
  issueTypes: readonly CommandIssueType[];
}

/**
 * Static Windows CMD & PowerShell reference catalog.
 * Commands are stored strictly as diagnostic documentation — never executed by the server.
 */
export const DIAGNOSTIC_COMMANDS: readonly DiagnosticCommandEntry[] = [
  {
    id: "cmd-ipconfig-all",
    shell: "CMD",
    syntax: "ipconfig /all",
    purpose:
      "Display full TCP/IP configuration for all adapters (IP, subnet mask, gateway, DHCP/DNS servers, MAC).",
    whatToLookFor:
      "Check DHCP Enabled, 169.254.x.x APIPA address, wrong subnet/mask, missing Default Gateway, or stale DNS server IPs.",
    issueTypes: [
      "IP_CONFIGURATION",
      "DHCP",
      "DNS",
      "DEFAULT_GATEWAY",
      "NETWORK_CONNECTIVITY",
    ],
  },
  {
    id: "cmd-ipconfig-release",
    shell: "CMD",
    syntax: "ipconfig /release",
    purpose:
      "Release the current DHCP IPv4 lease on all DHCP-enabled adapters.",
    whatToLookFor:
      "Confirm adapter releases old/conflicting lease cleanly before requesting a new lease.",
    issueTypes: ["DHCP", "IP_CONFIGURATION"],
  },
  {
    id: "cmd-ipconfig-renew",
    shell: "CMD",
    syntax: "ipconfig /renew",
    purpose: "Request a fresh IPv4 lease from the DHCP server.",
    whatToLookFor:
      "Timeout ('unable to contact your DHCP server') indicates VLAN/helper-address or DHCP scope exhaustion.",
    issueTypes: ["DHCP", "IP_CONFIGURATION"],
  },
  {
    id: "cmd-ipconfig-flushdns",
    shell: "CMD",
    syntax: "ipconfig /flushdns",
    purpose: "Purge the local Windows DNS resolver cache.",
    whatToLookFor:
      "Confirmation 'Successfully flushed the DNS Resolver Cache' after fixing stale/split-horizon DNS records.",
    issueTypes: ["DNS"],
  },
  {
    id: "cmd-ipconfig-displaydns",
    shell: "CMD",
    syntax: "ipconfig /displaydns",
    purpose: "Inspect cached DNS records and remaining TTLs on the client.",
    whatToLookFor:
      "Stale A/CNAME records or cached negative (name does not exist) responses.",
    issueTypes: ["DNS"],
  },
  {
    id: "cmd-ping",
    shell: "CMD",
    syntax: "ping <target-ip-or-host>",
    purpose:
      "Test ICMP reachability, round-trip latency, and packet loss to loopback, gateway, or remote host.",
    whatToLookFor:
      "Compare ping to gateway vs 8.8.8.8 vs hostname to isolate L2/L3 routing vs DNS failure.",
    issueTypes: [
      "NETWORK_CONNECTIVITY",
      "DEFAULT_GATEWAY",
      "DNS",
      "IP_CONFIGURATION",
      "PRINTER",
    ],
  },
  {
    id: "cmd-tracert",
    shell: "CMD",
    syntax: "tracert -d <target>",
    purpose:
      "Trace Layer-3 hop-by-hop path to identify where packets stop or latency spikes.",
    whatToLookFor:
      "First-hop timeout points to local gateway/VLAN; failure after WAN edge points to ISP or VPN tunnel.",
    issueTypes: ["DEFAULT_GATEWAY", "NETWORK_CONNECTIVITY"],
  },
  {
    id: "cmd-pathping",
    shell: "CMD",
    syntax: "pathping -n <target>",
    purpose:
      "Combine tracert and per-hop packet-loss sampling over ~25 seconds per hop.",
    whatToLookFor:
      "High loss percentage on an intermediate router link vs harmless ICMP rate-limiting.",
    issueTypes: ["NETWORK_CONNECTIVITY"],
  },
  {
    id: "cmd-nslookup",
    shell: "CMD",
    syntax: "nslookup <hostname> [dns-server]",
    purpose:
      "Query a DNS server directly to test forward/reverse name resolution.",
    whatToLookFor:
      "'DNS request timed out' (unreachable/blocked UDP 53) vs 'Non-existent domain (NXDOMAIN)' vs wrong internal IP.",
    issueTypes: ["DNS"],
  },
  {
    id: "cmd-arp-a",
    shell: "CMD",
    syntax: "arp -a",
    purpose: "Display IPv4-to-MAC ARP neighbor table per interface.",
    whatToLookFor:
      "Missing or 'incomplete' MAC for the Default Gateway (L2/VLAN issue) or duplicate IP bound to an unexpected MAC.",
    issueTypes: ["DEFAULT_GATEWAY", "IP_CONFIGURATION", "NETWORK_CONNECTIVITY"],
  },
  {
    id: "cmd-route-print",
    shell: "CMD",
    syntax: "route print -4",
    purpose: "Inspect the local IPv4 routing table and interface metrics.",
    whatToLookFor:
      "Multiple 0.0.0.0/0 default routes (e.g. split-tunnel VPN conflict) or wrong interface metric.",
    issueTypes: ["DEFAULT_GATEWAY", "IP_CONFIGURATION", "NETWORK_CONNECTIVITY"],
  },
  {
    id: "cmd-netstat-ano",
    shell: "CMD",
    syntax: "netstat -ano",
    purpose:
      "List active TCP/UDP connections, listening ports, and owning PIDs.",
    whatToLookFor:
      "SYN_SENT stalls on blocked firewall ports (e.g. 445, 3389) or unexpected processes holding sockets.",
    issueTypes: ["NETWORK_CONNECTIVITY", "WINDOWS_PERFORMANCE"],
  },
  {
    id: "cmd-netsh-wlan",
    shell: "CMD",
    syntax: "netsh wlan show interfaces",
    purpose:
      "Inspect Wi-Fi SSID, BSSID (AP MAC), band/channel, signal %, and auth state.",
    whatToLookFor:
      "Weak signal (<60%), stuck on crowded 2.4 GHz channel, or 'Authenticating' loop on 802.1X.",
    issueTypes: ["NETWORK_CONNECTIVITY", "ACCOUNT_ACCESS"],
  },
  {
    id: "cmd-sfc-scannow",
    shell: "CMD",
    syntax: "sfc /scannow",
    purpose:
      "Scan protected Windows system files and repair corrupted files from component store.",
    whatToLookFor:
      "'Windows Resource Protection found corrupt files and successfully repaired them' (or CBS.log failure requiring DISM).",
    issueTypes: ["WINDOWS_PERFORMANCE"],
  },
  {
    id: "cmd-dism-restorehealth",
    shell: "CMD",
    syntax: "DISM /Online /Cleanup-Image /RestoreHealth",
    purpose:
      "Repair the Windows component store (WinSxS) before running sfc /scannow.",
    whatToLookFor:
      "'The restore operation completed successfully' (100.0%) without error 0x800f081f.",
    issueTypes: ["WINDOWS_PERFORMANCE"],
  },
  {
    id: "cmd-chkdsk-scan",
    shell: "CMD",
    syntax: "chkdsk C: /scan",
    purpose: "Run an online NTFS filesystem health check on the system volume.",
    whatToLookFor:
      "Bad sectors or NTFS metadata corruption contributing to 100% disk freezes.",
    issueTypes: ["WINDOWS_PERFORMANCE"],
  },
  {
    id: "cmd-tasklist",
    shell: "CMD",
    syntax: "tasklist /v",
    purpose:
      "List running processes with memory footprint, CPU time, and user.",
    whatToLookFor:
      "Runaway background agents, stuck antivirus scans, or hung Office/spooler processes.",
    issueTypes: ["WINDOWS_PERFORMANCE"],
  },
  {
    id: "cmd-gpupdate-force",
    shell: "CMD",
    syntax: "gpupdate /force",
    purpose:
      "Force immediate refresh of Computer and User Group Policy settings.",
    whatToLookFor:
      "Failures contacting domain controller / SYSVOL over SMB or slow link detection.",
    issueTypes: ["ACCOUNT_ACCESS", "OTHER"],
  },
  {
    id: "cmd-gpresult",
    shell: "CMD",
    syntax: "gpresult /r",
    purpose:
      "Display Resultant Set of Policy (RSoP) applied GPOs and security group memberships.",
    whatToLookFor:
      "Confirm expected drive-mapping, printer, or trusted-location GPO actually applied.",
    issueTypes: ["ACCOUNT_ACCESS", "PRINTER"],
  },
  {
    id: "cmd-whoami-groups",
    shell: "CMD",
    syntax: "whoami /groups",
    purpose:
      "Show security groups present in the user's current logon access token.",
    whatToLookFor:
      "Newly granted security group missing from token until the user signs out and back in.",
    issueTypes: ["ACCOUNT_ACCESS"],
  },
  {
    id: "ps-test-netconnection",
    shell: "POWERSHELL",
    syntax: "Test-NetConnection <host> -Port <tcp-port>",
    purpose:
      "Test DNS lookup, source IP/route selection, ICMP ping, and TCP port handshake (e.g. 445 SMB, 3389 RDP, 9100 RAW print).",
    whatToLookFor:
      "'TcpTestSucceeded : True' vs 'False' (firewall/ACL block or target service stopped).",
    issueTypes: ["NETWORK_CONNECTIVITY", "PRINTER", "DNS", "DEFAULT_GATEWAY"],
  },
  {
    id: "ps-resolve-dnsname",
    shell: "POWERSHELL",
    syntax: "Resolve-DnsName <name> -Server <dns-ip>",
    purpose:
      "Query specific record types (A, AAAA, SRV, PTR) against a chosen DNS server.",
    whatToLookFor: "Compare response from internal DC DNS vs public resolver.",
    issueTypes: ["DNS"],
  },
  {
    id: "ps-get-netipconfiguration",
    shell: "POWERSHELL",
    syntax: "Get-NetIPConfiguration -Detailed",
    purpose:
      "Structured view of interface status, network profile (DomainAuthenticated vs Public), IP, gateway, and DNS.",
    whatToLookFor:
      "NIC mistakenly set to 'Public' firewall profile blocking SMB/RDP.",
    issueTypes: ["IP_CONFIGURATION", "NETWORK_CONNECTIVITY", "DEFAULT_GATEWAY"],
  },
  {
    id: "ps-get-netadapter",
    shell: "POWERSHELL",
    syntax: "Get-NetAdapter",
    purpose:
      "Check physical/virtual NIC operational status, link speed, and MAC address.",
    whatToLookFor:
      "'Disconnected' media state (bad patch cable/port) or 100 Mbps half-duplex negotiation.",
    issueTypes: ["NETWORK_CONNECTIVITY", "IP_CONFIGURATION"],
  },
  {
    id: "ps-get-printer",
    shell: "POWERSHELL",
    syntax: "Get-Printer | Format-Table Name,PortName,PrinterStatus",
    purpose: "List installed queues, TCP/IP port bindings, and status flags.",
    whatToLookFor:
      "PortName pointing to an outdated DHCP IP after printer reboot.",
    issueTypes: ["PRINTER"],
  },
  {
    id: "ps-get-spooler",
    shell: "POWERSHELL",
    syntax: "Get-Service Spooler",
    purpose: "Verify whether the Windows Print Spooler service is Running.",
    whatToLookFor:
      "Stopped status caused by corrupt driver or stuck print job in C:\\Windows\\System32\\spool\\PRINTERS.",
    issueTypes: ["PRINTER"],
  },
  {
    id: "ps-restart-spooler",
    shell: "POWERSHELL",
    syntax: "Restart-Service Spooler -Force",
    purpose: "Restart the Print Spooler service to clear hung print queues.",
    whatToLookFor:
      "Service returns cleanly to Running and queued test page prints.",
    issueTypes: ["PRINTER"],
  },
  {
    id: "ps-top-cpu-processes",
    shell: "POWERSHELL",
    syntax:
      "Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,Id,CPU,WorkingSet",
    purpose: "Identify top 10 CPU and memory consumers on a sluggish PC.",
    whatToLookFor:
      "Processes pegging CPU or exhausting RAM causing heavy pagefile thrashing.",
    issueTypes: ["WINDOWS_PERFORMANCE"],
  },
  {
    id: "cmd-cmdkey-list",
    shell: "CMD",
    syntax: "cmdkey /list",
    purpose:
      "List stored credentials in Windows Credential Manager for SMB/RDP/HTTP.",
    whatToLookFor:
      "Stale saved domain credentials repeatedly authenticating with an old password and locking the account.",
    issueTypes: ["ACCOUNT_ACCESS"],
  },
];

export function filterDiagnosticCommands(options?: {
  query?: string;
  issueType?: CommandIssueType | "";
  shell?: CommandShell | "";
}): DiagnosticCommandEntry[] {
  const q = options?.query?.trim().toLowerCase() ?? "";
  const issueType = options?.issueType ?? "";
  const shell = options?.shell ?? "";

  return DIAGNOSTIC_COMMANDS.filter((entry) => {
    if (shell && entry.shell !== shell) return false;
    if (issueType && !entry.issueTypes.includes(issueType)) return false;
    if (!q) return true;
    return (
      entry.syntax.toLowerCase().includes(q) ||
      entry.purpose.toLowerCase().includes(q) ||
      entry.whatToLookFor.toLowerCase().includes(q)
    );
  });
}
