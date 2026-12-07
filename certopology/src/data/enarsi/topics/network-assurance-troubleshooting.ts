import type { Topic } from '@/types/curriculum';

export const networkAssuranceTroubleshootingTopic: Topic = {
  id: 'network-assurance-troubleshooting',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d4',
  blueprintCode: '4.3',
  title: 'Network Assurance: IP SLA, NetFlow & Debugs',
  subtitle:
    'Methodology, ICMP & Debug Safety, IP SLA + Object Tracking, Flexible NetFlow/IPFIX, SPAN/RSPAN/ERSPAN & EPC',
  summary:
    'Structured IOS-XE troubleshooting and proactive network assurance: ICMP packet diagnostics and conditional debug safety, IP SLA probing with Enhanced Object Tracking, Flexible NetFlow v9 and IPFIX telemetry, SPAN/RSPAN/ERSPAN mirroring, and Embedded Packet Capture (EPC).',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 75,
  protocolTags: ['Troubleshooting', 'Services', 'PBR', 'Routing'],
  rfcReferences: [
    'RFC 7011 (IPFIX Protocol)',
    'RFC 3954 (Cisco NetFlow v9)',
    'RFC 2784 (GRE Encapsulation for ERSPAN)',
    'RFC 792 (ICMP)',
    'RFC 2890 (GRE Key and Sequence Number Extensions)',
    'RFC 5880 (Bidirectional Forwarding Detection)',
  ],
  officialDocs: [
    {
      title: 'IP SLAs Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipsla/configuration/xe-17/ipsla-xe-17-book.html',
      note: 'Covers ICMP echo, UDP jitter, IP SLA Responder, schedules, and Enhanced Object Tracking.',
    },
    {
      title: 'Flexible NetFlow Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/fnetflow/configuration/xe-17/fnetflow-xe-17-book.html',
      note: 'Details flow records (match vs. collect), exporters (NetFlow v9 / IPFIX), active/inactive cache timeouts, and monitors.',
    },
    {
      title: 'Embedded Packet Capture Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/epc/configuration/xe-17/epc-xe-17-book.html',
      note: 'IOS-XE `monitor capture` inline ACL/class-map filtering, buffer limits, and bootflash `.pcap` export.',
    },
    {
      title: 'RFC 7011: Specification of the IP Flow Information Export (IPFIX) Protocol',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7011',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'WAN Edge / Aggregation Router (R1)',
      roleInDomain: 'IP SLA Source, NetFlow Exporter, ERSPAN Source & EPC Capture Point',
      protocolExchange:
        'Injects active IP SLA probes, withdraws tracked RIB/PBR paths on failure, exports NetFlow v9/IPFIX Templates + Data Sets (UDP 2055/9995), and encapsulates ERSPAN frames over GRE (0x88BE).',
      failureImpact:
        'Unscheduled IP SLA probes keep `track` permanently Down, missing exporter VRF blackholes telemetry, and unfiltered `debug ip packet` starves CPU.',
    },
    {
      equipmentType: 'Remote IP SLA Responder / ISP Target',
      roleInDomain: 'Probe Echo / UDP-Jitter Hardware Timestamp Responder',
      protocolExchange:
        'Replies to standard ICMP echo (no responder needed) or performs precise ingress/egress hardware timestamping for `udp-jitter` / `udp-echo` when `ip sla responder` is enabled.',
      failureImpact:
        'Without `ip sla responder` on the target router, `udp-jitter` probes time out immediately even when IP reachability exists.',
    },
    {
      equipmentType: 'NetFlow / IPFIX & ERSPAN Analyzer (NMS-1)',
      roleInDomain: 'Telemetry Collector & Remote Packet Sniffer',
      protocolExchange:
        'Parses UDP 2055/9995 NetFlow v9/IPFIX Data Sets using received Template Sets, and decapsulates GRE Type 0x88BE ERSPAN packets for Wireshark inspection.',
      failureImpact:
        'Collector drops flows before Template refresh arrives or rejects oversized ERSPAN frames fragmented below collector/path MTU.',
    },
    {
      equipmentType: 'Campus Access / Distribution Switches',
      roleInDomain: 'Local SPAN & RSPAN Transit Switches',
      protocolExchange:
        'Mirrors ingress/egress frames locally (`SPAN`) or carries mirrored frames across Layer 2 trunks inside a dedicated `remote-span` VLAN with MAC learning disabled.',
      failureImpact:
        'Forgetting `remote-span` on any transit switch causes unknown-unicast flooding of all mirrored traffic across the entire campus VLAN.',
    },
  ],
  prerequisites: ['route-maps-pbr', 'device-management'],
  relatedTopicIds: ['route-maps-pbr', 'ad-route-selection', 'device-management'],
  sections: [
    {
      id: 'network-assurance-troubleshooting-s1',
      heading: 'Troubleshooting Methodology, ICMP Diagnostics & Debug Safety',
      summary:
        'Apply structured troubleshooting models alongside proactive assurance, decode ICMPv4 wire headers for ping and traceroute, and scope live debugs safely on production IOS-XE routers.',
      content: [
        'Effective fault isolation starts with a repeatable methodology before touching live router debugs. This part introduces structured troubleshooting workflows, proactive assurance and fast failure detection tools, the ICMPv4 packet headers behind `ping` and `traceroute`, and safe conditional debugging controls.',
      ],
      lessons: [
        {
          id: 'network-assurance-troubleshooting-s1-l1',
          heading: 'Structured Troubleshooting Methodology & Proactive Assurance',
          summary:
            'Select bottom-up, top-down, or divide-and-conquer workflows and recognize how BFD and Catalyst Center Assurance detect faults proactively.',
          content: [
            'Guessing through random `show` commands wastes time during an outage. Structured troubleshooting narrows the fault domain systematically using three standard OSI-layered methods: bottom-up (checking physical links and Layer 2 before Layer 3 routing), top-down (validating application behavior down toward transport and routing), and divide-and-conquer (testing a middle control point such as Layer 3 reachability first and branching up or down).',
            'Enterprise networks also pair reactive isolation with proactive assurance. Standard routing protocol hello timers (such as OSPF 10s/40s or EIGRP 5s/15s) take several seconds to notice a failed link; Bidirectional Forwarding Detection (`BFD`, RFC 5880) runs lightweight asynchronous hellos independent of the routing protocol to deliver sub-second link-failure notification, while IP SLA (Part 2) verifies multi-hop path health.',
            'At the management plane, Cisco Catalyst Center (formerly Cisco DNA Center) centralizes telemetry inside its `Assurance` workspace, applying AI-driven analytics to surface client and device degradations proactively. Within `Assurance`, the `Path Trace` tool renders a hop-by-hop visual forwarding path and ACL/routing state between two endpoints without manually hopping across CLI sessions.',
          ],
          comparisonTable: {
            headers: ['Approach / Tool', 'Operational Focus', 'Detection / Isolation Scope', 'When to Choose'],
            rows: [
              ['Bottom-Up', 'Layer 1 physical -> Layer 2 -> Layer 3 -> Layer 7', 'Single link or local host failures', 'Interface errors, cabling faults, or Layer 2 trunk mismatches'],
              ['Top-Down', 'Application / DNS -> transport -> network', 'Single-service complaints on healthy links', 'Users reach some apps but one specific TCP port fails'],
              ['Divide-and-Conquer', 'Test Layer 3 `ping` / `traceroute` first, then branch', 'Complex multi-hop enterprise outages', 'Fastest triage when symptoms span routing, ACLs, and apps'],
              ['`BFD` (RFC 5880)', 'Sub-second neighbor/link liveness sessions', 'Point-to-point or single-hop forwarding path', 'When default IGP/BGP hello timers are too slow for convergence'],
              ['Catalyst Center `Assurance` & `Path Trace`', 'AI telemetry analytics + hop-by-hop path map', 'Campus/WAN visibility across managed devices', 'Proactive anomaly detection and visual multi-hop path verification'],
            ],
          },
          keyTakeaways: [
            'Divide-and-conquer typically isolates multi-hop network faults fastest by testing Layer 3 reachability first and branching up or down.',
            'Bidirectional Forwarding Detection (`BFD`) detects adjacent link failures in sub-second intervals independent of routing protocol hello timers.',
            'Cisco Catalyst Center `Assurance` provides proactive AI-driven telemetry health, while `Path Trace` visualizes hop-by-hop forwarding between endpoints.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s1-l2',
          heading: 'ICMPv4 Packet Structure & Protocol Codes',
          summary:
            'Inspect the RFC 792 ICMPv4 Echo and Error headers carried inside IPv4 Protocol 1 and map Type/Code fields to diagnostic feedback.',
          content: [
            'Internet Control Message Protocol version 4 (ICMPv4, RFC 792) reports IPv4 reachability, path errors, and MTU constraints inside IPv4 `Protocol 1` datagrams. Every ICMPv4 message starts with a 4-byte common prefix containing `Type`, `Code`, and a 16-bit `Checksum`, followed by a 4-byte type-specific field and optional payload.',
            'Active `ping` probes use Echo Request (`Type 8`, `Code 0`) and Echo Reply (`Type 0`, `Code 0`), placing a 16-bit `Identifier` and 16-bit `Sequence Number` in bytes 4–7 so the sender correlates replies to sessions. Error messages such as Time Exceeded (`Type 11`) and Destination Unreachable (`Type 3`) instead embed the offending packet’s original IPv4 header plus the first 8 bytes of its Layer 4 payload so the sender identifies which flow failed.',
          ],
          headerDiagrams: [
            {
              id: 'nat-icmp-echo-hdr',
              title: 'ICMPv4 Echo Request / Echo Reply Header (8 Bytes, RFC 792)',
              subtitle: 'Wire layout of Echo Request (Type 8) and Echo Reply (Type 0) messages used by ping and IP SLA icmp-echo probes',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 1)',
                'ICMPv4 Echo Header (8 B)',
              ],
              totalOverheadBytes: '8 bytes (plus variable Echo Data payload)',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '8 (Echo Request) / 0 (Echo Reply)',
                  description: 'Identifies the ICMPv4 message category: 8 requests an echo response and 0 returns the echo response.',
                  colorTone: 'blue',
                },
                {
                  name: 'Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0',
                  description: 'Message subtype qualifier. Always 0 for both Echo Request and Echo Reply messages per RFC 792.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x4D5A',
                  description: '16-bit one’s complement of the one’s complement sum over the entire ICMPv4 message (header plus data) with the Checksum field zeroed during calculation.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Identifier',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x001A',
                  description: 'Session identifier set by the sender to distinguish concurrent ping or IP SLA (Part 2) processes; echoed verbatim by the responder.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Sequence Number',
                  bits: '16 bits',
                  offset: 'Bytes 6–7',
                  valueExample: '1, 2, 3...',
                  description: 'Incrementing counter per probe packet so the sender detects lost or reordered replies and measures per-packet RTT.',
                  colorTone: 'cyan',
                },
              ],
            },
            {
              id: 'nat-icmp-error-hdr',
              title: 'ICMPv4 Error Header: Time Exceeded & Destination Unreachable (8 Bytes + Quoted Packet)',
              subtitle: 'RFC 792 / RFC 1191 layout returned by transit routers during traceroute (Type 11) or unreachable/PMTUD events (Type 3)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 1)',
                'ICMPv4 Error Header (8 B + Quoted IP/L4)',
              ],
              totalOverheadBytes: '8 bytes (followed by 20+ byte original IPv4 header and first 8 bytes of original payload)',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '11 (Time Exceeded) / 3 (Dest Unreachable)',
                  description: 'Type 11 indicates TTL reached zero in transit (or fragment reassembly timed out); Type 3 reports a routing, port, or MTU delivery failure.',
                  colorTone: 'rose',
                },
                {
                  name: 'Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0 (TTL Exceeded) / 3 (Port Unreach) / 4 (Frag Needed)',
                  description: 'For Type 11: 0 = TTL exceeded in transit. For Type 3: 0 = Net unreachable, 1 = Host unreachable, 3 = Port unreachable (traceroute endpoint), 4 = Fragmentation needed and DF set.',
                  colorTone: 'amber',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x91C2',
                  description: '16-bit one’s complement checksum covering the 8-byte error header and quoted original datagram bytes.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Unused',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x0000',
                  description: 'Reserved zero padding in both Type 11 and Type 3 messages.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Next-Hop MTU (RFC 1191)',
                  bits: '16 bits',
                  offset: 'Bytes 6–7',
                  valueExample: '1400 (Type 3 Code 4) / 0 (Unused)',
                  description: 'Carries the egress interface MTU when Type 3 Code 4 (Fragmentation Needed and DF Set) is returned for Path MTU Discovery; set to 0 for all other codes.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['ICMPv4 Type', 'Code', 'Message Name', 'Diagnostic Trigger'],
            rows: [
              ['`8`', '`0`', 'Echo Request', 'Sent by `ping` or IP SLA (Part 2) `icmp-echo` probes'],
              ['`0`', '`0`', 'Echo Reply', 'Returned by target host (`!` in IOS-XE `ping`)'],
              ['`11`', '`0`', 'Time Exceeded (TTL in transit)', 'Returned by each intermediate hop during `traceroute`'],
              ['`3`', '`0` / `1`', 'Net / Host Unreachable', 'Missing route or ARP failure (`U` in IOS-XE `ping`, `!N`/`!H` in `traceroute`)'],
              ['`3`', '`3`', 'Port Unreachable', 'Returned by final destination host when IOS-XE `traceroute` probes unused UDP ports'],
              ['`3`', '`4`', 'Fragmentation Needed & DF Set', 'Path MTU too small for `ping ... df-bit` (`M` indicator)'],
            ],
          },
          keyTakeaways: [
            'ICMPv4 rides inside IPv4 `Protocol 1` with a 4-byte `Type`/`Code`/`Checksum` prefix plus 4 type-specific bytes.',
            'Echo Request (`Type 8`) and Reply (`Type 0`) correlate probes using 16-bit `Identifier` and `Sequence Number` fields.',
            'Traceroute relies on ICMP `Type 11 Code 0` from intermediate hops and `Type 3 Code 3` from the final host.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s1-l3',
          heading: 'Extended Ping & Traceroute Mechanics',
          summary:
            'Use extended ping and traceroute flags to test exact source IPs, VRFs, packet sizes, and DF-bit MTU paths across multi-hop topologies.',
          content: [
            'Running standard `ping <dst>` uses the router’s outgoing physical interface IP as the source address, which often passes even when LAN users fail due to missing return routes, NAT rules, or ACLs. Extended `ping` (invoked by typing `ping` with no arguments or inline flags like `ping vrf CORP 10.20.20.1 source Loopback0 size 1500 df-bit repeat 20`) lets you control the source interface, VRF context, datagram size, `DF` bit, and DSCP/ToS marking.',
            'Cisco IOS-XE `traceroute` sends UDP datagrams by default (3 probes per hop starting at destination port `33434` and incrementing by 1 per probe) rather than ICMP Echo, incrementing IPv4 `TTL` from `1` upward until reaching the destination. Selecting extended `traceroute` options (`source`, `vrf`, `probe`, `timeout`, `port`) ensures probes follow the exact customer VRF and source policy path.',
            'In IOS-XE `ping` output, `!` marks a received Echo Reply, `.` indicates a timeout, `U` indicates Destination Unreachable, `Q` indicates Source Quench, and `M` indicates inability to fragment with `DF=1`. In `traceroute`, `* * *` means either a router filtered or rate-limited ICMP Time Exceeded generation, or the hop lacks a return route back to your chosen source IP.',
          ],
          sequence: [
            {
              label: 'Send TTL=1 UDP Probe (Port 33434)',
              detail: 'IOS-XE transmits three UDP packets with `TTL=1` toward an unused high port (`33434`, `33435`, `33436`) from the specified source IP.',
            },
            {
              label: 'Hop 1 Returns ICMP Time Exceeded',
              detail: 'The first-hop router decrements `TTL` to `0`, drops the probe, and replies with ICMP `Type 11 Code 0`, revealing Hop 1’s IP and RTT.',
            },
            {
              label: 'Increment TTL Per Hop',
              detail: 'The source increments `TTL` (`2`, `3`, ...) and UDP port number (`33437+`) for each successive router along the path.',
            },
            {
              label: 'Destination Replies Port Unreachable',
              detail: 'When a probe reaches the target host with `TTL >= 1`, the host sees no daemon on UDP `334xx` and returns ICMP `Type 3 Code 3`, ending the trace.',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Always Source Tests from the User or Loopback Interface',
            body: 'Always test end-to-end reachability with `ping <dst> source <lan-or-loopback>` (and `vrf <name>` when segmented) so intermediate firewalls, PBR policies, and return routes process the probe identically to real user traffic.',
          },
          keyTakeaways: [
            'Extended `ping` tests specific `source`, `vrf`, `size`, `df-bit`, and `repeat` parameters to catch asymmetric routing and MTU drops.',
            'IOS-XE `traceroute` sends 3 UDP probes per hop starting at port `33434`, eliciting ICMP `Type 11 Code 0` in transit and `Type 3 Code 3` at the target.',
            'Seeing `* * *` at one hop followed by valid replies later indicates ICMP rate-limiting or ACL filtering rather than a forwarding blackhole.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s1-l4',
          heading: 'Production Debug Safety & Conditional Debugging',
          summary:
            'Protect production router CPU stability with no logging console, buffered logging, debug condition filters, and clean teardown commands.',
          content: [
            'Unfiltered debugging such as `debug ip packet` forces transit packets to punt from CEF hardware/fast-path to the route processor CPU and print synchronously to the slow serial console port. On a multi-gigabit production router, unfiltered debugging rapidly saturates CPU cycles and can lock out SSH management sessions.',
            'To inspect live control-plane behavior safely, first disable serial console flooding (`no logging console`), keep logs in RAM (`logging buffered`), and enable `terminal monitor` on your SSH/VTY session. Next, apply `debug condition` filters (`interface`, `vrf`, `ip`, or `mac-address`) before activating the protocol debug so IOS-XE only emits output matching that specific interface, VRF, or peer. For high-rate data-plane packet inspection, prefer filtered Embedded Packet Capture (Part 5) instead of `debug ip packet`.',
            'Always verify active scope with `show debug` and `show debug condition` before and during troubleshooting. When removing a single filter without stopping other active debug sessions, use `no debug condition interface <intf>`; when finishing completely, run `undebug all` (or `no debug all`) to stop active debugs and then `no debug condition all` to clear remaining condition filters.',
          ],
          sequence: [
            {
              label: 'Silence Console & Enable Buffer/VTY',
              detail: 'Run `no logging console`, verify `logging buffered`, and run `terminal monitor` on your SSH session so output never blocks the serial port.',
            },
            {
              label: 'Scope with debug condition',
              detail: 'Apply targeted criteria such as `debug condition interface GigabitEthernet0/2` and `debug condition vrf VRF_CORP` before starting protocol debugs.',
            },
            {
              label: 'Run Targeted Protocol Debug',
              detail: 'Enable the narrowest protocol debug (for example `debug ip bgp updates`) or combine with an ACL (`debug ip packet detail <acl>`).',
            },
            {
              label: 'Stop Debugs & Clear Conditions',
              detail: 'Clear one filter with `no debug condition interface <intf>`, or stop all active debugs with `undebug all` followed by `no debug condition all`.',
            },
          ],
          comparisonTable: {
            headers: ['Command', 'Scope / Effect', 'Production Safety Role'],
            rows: [
              ['`no logging console`', 'Stops debug/syslog output to serial console', 'Prevents slow serial UART interrupts from spiking CPU'],
              ['`logging buffered`', 'Stores logs/debugs in local RAM buffer', 'Captures high-rate diagnostic events safely'],
              ['`terminal monitor`', 'Mirrors logs/debugs to current VTY/SSH session', 'Displays filtered output without enabling console logging'],
              ['`debug condition interface <intf>`', 'Restricts all active debugs to one interface', 'Prevents global multi-interface debug floods'],
              ['`debug condition vrf <name>`', 'Restricts active debugs to one VRF instance', 'Isolates multi-tenant protocol troubleshooting'],
              ['`no debug condition interface <intf>`', 'Removes only that interface condition', 'Cleans up one filter without stopping other active debugs'],
              ['`undebug all` (`no debug all`)', 'Disables all active debug flags immediately', 'Stops debug output; condition filters still remain active'],
              ['`no debug condition all`', 'Removes all conditional debug filters', 'Run after `undebug all` to clear leftover filters cleanly'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Surgical Filter Removal vs. Global Debug Shutdown',
            body: 'Use `no debug condition interface <intf>` when you need to clear a specific conditional filter without interrupting other active global debugs; when shutting down all debugging, run `undebug all` first and then `no debug condition all` so removing filters cannot unleash an unfiltered debug flood.',
          },
          keyTakeaways: [
            'Pair `no logging console` and `logging buffered` with `debug condition {interface | vrf | ip}` to troubleshoot live routers without CPU starvation.',
            '`terminal monitor` routes debug output to your current VTY session without altering global console safety.',
            'Use `no debug condition interface <intf>` to clear one filter selectively, and run `undebug all` followed by `no debug condition all` when finished.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'diag-network-assurance-mesh',
        title: 'Proactive Assurance & Telemetry Architecture',
        caption: 'IP SLA probing, Flexible NetFlow export, ERSPAN mirroring, and on-box EPC from WAN edge R1.',
        nodes: [
          { id: 'r1', label: 'R1 (WAN Edge)', role: 'IP SLA / FNF / ERSPAN / EPC', x: 18, y: 50, tone: 'blue' },
          { id: 'ispa', label: 'ISP-A + Responder', role: 'Primary Path + UDP 1967', x: 58, y: 20, tone: 'emerald' },
          { id: 'ispb', label: 'ISP-B Backup', role: 'AD 250 / PBR Fallback', x: 58, y: 80, tone: 'amber' },
          { id: 'nms', label: 'Assurance Collector', role: 'NetFlow (2055/4739) + ERSPAN', x: 86, y: 50, tone: 'violet' },
        ],
        links: [
          { fromId: 'r1', toId: 'ispa', label: 'IP SLA ICMP / UDP-Jitter', protocol: 'Track 10', bidirectional: true },
          { fromId: 'r1', toId: 'ispb', label: 'Failover on Track 10 Down', protocol: 'RIB / PBR', bidirectional: true },
          { fromId: 'r1', toId: 'nms', label: 'FNF v9/IPFIX + ERSPAN GRE', protocol: 'UDP 2055 / 0x88BE', bidirectional: false },
        ],
      },
      keyTakeaways: [
        'Use divide-and-conquer methodology, `BFD` for sub-second neighbor detection, and Catalyst Center `Assurance` / `Path Trace` for proactive visibility.',
        'ICMPv4 Echo (`Type 8`/`0`) and Error (`Type 11`/`3`) headers drive `ping`, `traceroute` (UDP `33434+`), and Path MTU Discovery (`Code 4`).',
        'Extended `ping` (`source`, `vrf`, `size`, `df-bit`) exposes asymmetric return paths and MTU limits hidden from un-scoped pings.',
        'Protect production CPUs with `no logging console`, `debug condition` filters, `terminal monitor`, and `undebug all` plus `no debug condition all` cleanup.',
      ],
    },
    {
      id: 'network-assurance-troubleshooting-s2',
      heading: 'IP SLA Probing & Enhanced Object Tracking',
      summary:
        'Measure real-time WAN health beyond link-up status with IP SLA probes and UDP 1967 responders, and convert results into automated static, PBR, HSRP, and EEM actions using Enhanced Object Tracking.',
      content: [
        'Physical interface line-protocol status cannot detect silent upstream ISP brownouts where links remain up/up while dropping traffic beyond the first hop. This part examines IP SLA operation types, the `UDP 1967` IP SLA Responder control channel, scheduling and threshold defaults, Enhanced Object Tracking (`reachability`, `state`, delays, and boolean lists), and integration with static routes, PBR, HSRP, and EEM.',
      ],
      lessons: [
        {
          id: 'network-assurance-troubleshooting-s2-l1',
          heading: 'IP SLA Operation Types & Probe Selection',
          summary:
            'Choose the right IP SLA probe type—ICMP echo, UDP jitter, TCP connect, DNS, or HTTP—to match the path or application SLA metric.',
          content: [
            'Cisco IOS-XE IP Service Level Agreements (IP SLA) actively transmits synthetic probe traffic on a fixed cadence to measure reachability, latency, packet loss, and application responsiveness end to end. Choosing the right operation type depends on whether you need basic Layer 3 reachability or real-time media quality metrics.',
            'An `icmp-echo` operation sends standard ICMPv4 Echo Requests (Part 1) and works against any reachable IP address, router, or server without responder software. By contrast, a `udp-jitter` operation is purpose-built for VoIP and video assurance: it transmits periodic bursts of `UDP` packets (for example with a G.711 codec payload) to measure packet loss, round-trip delay, directional one-way delay, inter-packet jitter, and Mean Opinion Score (`MOS`).',
            'When monitoring application-layer availability rather than pure IP forwarding, IP SLA also provides `tcp-connect` (three-way handshake RTT to a specific TCP port), `dns` (hostname resolution latency), `http` (`GET` response time), and `udp-echo`. Use the lightest probe that proves the required service health—typically `icmp-echo` for WAN failover tracking and `udp-jitter` for voice/video SLA compliance.',
          ],
          comparisonTable: {
            headers: ['Operation Type', 'Protocol / Metric Measured', 'Responder Required?', 'Primary Use Case'],
            rows: [
              ['`icmp-echo`', 'ICMPv4 RTT and reachability (`OK` / `Timeout`)', 'No (any ICMP target)', 'ISP gateway reachability and static/PBR failover'],
              ['`udp-echo`', 'UDP round-trip latency and reachability', 'Yes (`ip sla responder`)', 'Testing UDP forwarding paths when ICMP is filtered'],
              ['`udp-jitter`', 'Packet loss, RTT, one-way delay, jitter, VoIP `MOS`', 'Yes (`ip sla responder`)', 'Real-time voice/video SLA monitoring and threshold alerts'],
              ['`tcp-connect`', 'TCP 3-way handshake setup time', 'No (listening TCP port)', 'Validating remote server socket availability (e.g., HTTPS/443)'],
              ['`dns` / `http`', 'Query resolution or `HTTP GET` completion time', 'No (DNS/Web server)', 'End-to-end application responsiveness verification'],
            ],
          },
          keyTakeaways: [
            '`icmp-echo` requires no peer configuration and suits simple WAN reachability failover.',
            '`udp-jitter` is engineered specifically to measure packet loss, round-trip delay, and inter-packet jitter for VoIP traffic.',
            'Application probes (`tcp-connect`, `dns`, `http`) verify transport or Layer 7 service availability beyond IP ping.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s2-l2',
          heading: 'IP SLA Responder (UDP 1967), Scheduling & Thresholds',
          summary:
            'Activate probes with ip sla schedule, understand the UDP 1967 control handshake, and tune IOS-XE frequency, timeout, and threshold defaults.',
          content: [
            'Operations such as `udp-jitter` and `udp-echo` rely on `ip sla responder` enabled globally on the target Cisco IOS-XE router. The responder listens on `UDP` port `1967` for the IP SLA Control Protocol so the sender can dynamically negotiate test ports and session parameters before transmitting probe traffic.',
            'Upon receiving a probe packet, the responder records precision ingress and egress timestamps inside the response payload. Subtracting the responder’s internal processing time eliminates remote CPU scheduling jitter from the sender’s delay and jitter calculations. Edge ACLs and CoPP policies along the path must permit both `UDP 1967` control traffic and the configured probe port.',
            'On Cisco IOS-XE, IP SLA operations default to `frequency 60` seconds, `timeout 5000` milliseconds, and `threshold 5000` milliseconds. Defining `ip sla <id>` alone leaves the operation inactive—`show ip sla configuration <id>` reports `Next scheduled start time: Pending trigger` until you run `ip sla schedule <id> life forever start-time now` (or attach an explicit start trigger).',
          ],
          sequence: [
            {
              label: 'Configure Target Responder',
              detail: 'Enable `ip sla responder` globally on the remote IOS-XE router so it listens on control port `UDP 1967`.',
            },
            {
              label: 'Define Probe & Timers',
              detail: 'Create `ip sla <id>`, select `udp-jitter` or `icmp-echo`, and override defaults (`frequency`, `timeout`, `threshold`) as needed.',
            },
            {
              label: 'Control Handshake (UDP 1967)',
              detail: 'For `udp-jitter`, the source negotiates test parameters with the responder over `UDP 1967` before sending the probe burst.',
            },
            {
              label: 'Activate with ip sla schedule',
              detail: 'Execute `ip sla schedule <id> life forever start-time now` to transition the probe out of `Pending trigger` into active execution.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Pending Trigger Means the Probe Was Never Scheduled',
            body: 'If `show ip sla configuration` shows `Next scheduled start time: Pending trigger`, the probe is not sending any packets regardless of valid target or port settings. Always run `ip sla schedule <id> life forever start-time now`.',
          },
          keyTakeaways: [
            'The IP SLA Control Protocol uses `UDP 1967` to coordinate `udp-jitter` and `udp-echo` sessions with `ip sla responder`.',
            'IOS-XE IP SLA defaults are `frequency 60` s, `timeout 5000` ms, and `threshold 5000` ms.',
            'Omitting `ip sla schedule <id> life forever start-time now` leaves the operation in `Pending trigger` state with zero probes sent.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s2-l3',
          heading: 'Enhanced Object Tracking: State, Reachability, Delays & Boolean Lists',
          summary:
            'Distinguish track reachability from state, compute delay down/up state timelines, and combine multiple tracks with boolean and threshold lists.',
          content: [
            'An IP SLA operation only records statistics; Enhanced Object Tracking (`track <obj> ip sla <id> ...`) converts those probe return codes into an `Up` or `Down` state that routing and policy features can subscribe to. Understanding the two tracking qualifiers prevents unintended failovers on congested links.',
            'Configuring `track <obj> ip sla <id> reachability` keeps the track `Up` when the IP SLA return code is `OK` or `OverThreshold` (latency exceeded `threshold` ms without packet loss) and marks it `Down` only on `Timeout` or disconnect. Configuring `track <obj> ip sla <id> state` is stricter: it transitions to `Down` on `OverThreshold` as well as `Timeout`, triggering failover whenever RTT crosses the millisecond threshold.',
            'To prevent rapid flapping during transient loss, `delay down <d> up <u>` requires continuous failure for `<d>` seconds before transitioning `Down`, and continuous recovery for `<u>` seconds before transitioning back to `Up`. For example, with `delay down 15 up 45`, if IP SLA fails at `t=0s` and recovers at `t=21s`, Track transitions `Down` at `t=15s` and restores `Up` at `t=66s` (`21 + 45`).',
            'Multiple track objects can be aggregated using `track <obj> list`: `boolean or` stays `Up` as long as at least one member object is `Up` (failing over only when all fail), `boolean and` requires every member to be `Up` (with optional `not` per `object`), and `threshold weight` or `threshold percentage` evaluates cumulative `up`/`down` thresholds.',
          ],
          comparisonTable: {
            headers: ['Tracking Construct', 'Evaluation Logic', 'Transitions Down When...', 'Best Fit'],
            rows: [
              ['`track <o> ip sla <id> reachability`', '`OK` and `OverThreshold` = `Up`', 'Probe returns `Timeout` / no reply', 'Connectivity-only WAN failover without latency flapping'],
              ['`track <o> ip sla <id> state`', 'Only `OK` = `Up`', 'Probe times out or RTT exceeds `threshold`', 'Strict latency-sensitive failover'],
              ['`delay down <d> up <u>`', 'Hysteresis hold timers in seconds', 'Failed continuously for `<d>` s; restores `<u>` s after recovery', 'Dampening noisy links and avoiding premature failback'],
              ['`track <o> list boolean or`', 'Logical `or` across `object` members', 'All member objects are `Down`', 'Dual-probe DNS/ISP health where either alive keeps primary `Up`'],
              ['`track <o> list boolean and`', 'Logical `and` across `object` members', 'Any single member object goes `Down`', 'Requiring both underlay and overlay checks healthy'],
              ['`track <o> list threshold {weight | percentage}`', 'Sum of `Up` member weights or `%`', 'Active total drops to or below `down` limit', 'Multi-uplink capacity tracking across redundant paths'],
            ],
          },
          keyTakeaways: [
            '`reachability` ignores `OverThreshold` latency spikes and drops only on `Timeout`; `state` drops on both `Timeout` and `OverThreshold`.',
            '`delay down <d> up <u>` waits `<d>` seconds of failure to go `Down` and `<u>` seconds after recovery (`t_recover + u`) to go `Up`.',
            'Use `track <id> list boolean or` to stay `Up` while at least one probe succeeds, and `boolean and` to require all probes healthy.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s2-l4',
          heading: 'Integrating Track Objects with Static Routes, PBR, HSRP & EEM',
          summary:
            'Bind track objects to reliable static routes, PBR verify-availability, HSRP/VRRP priority decrements, and EEM diagnostic applets, with /32 probe pinning.',
          content: [
            'Once a `track` object reflects end-to-end health, IOS-XE features subscribe to it for automated remediation. For reliable static routing, `ip route 0.0.0.0 0.0.0.0 <primary-nh> track <obj>` installs the primary default route only while the track is `Up` and withdraws it automatically when `Down`, exposing a higher-AD floating static route (`ip route 0.0.0.0 0.0.0.0 <backup-nh> 200`).',
            'In Policy-Based Routing (PBR), `set ip next-hop verify-availability <nh> <seq> track <obj>` instructs the route-map to forward via `<nh>` only when `<obj>` is `Up`, falling through to the next `verify-availability` hop or standard RIB lookup on failure. First-hop redundancy uses `standby <grp> track <obj> decrement <val>` (paired with `standby <grp> preempt`) so an HSRP active router steps down if its upstream path fails silently.',
            'Track state transitions can also drive Embedded Event Manager (`EEM`) automation. An `event manager applet` configured with `event track <obj> state down` triggers the instant `track` goes `Down`, emitting custom syslog alerts and running diagnostic `show` or capture CLI commands without waiting for an operator.',
            'When tracking a remote target IP such as `8.8.8.8` to validate a primary ISP default route, you must pin the probe target via a `/32` host route (`ip route 8.8.8.8 255.255.255.255 <primary-nh>`) or local PBR policy. Without `/32` pinning, withdrawing the primary default route sends the next SLA probe over the backup ISP, making the probe succeed again and causing endless oscillation (Part 6).',
          ],
          callout: {
            type: 'best-practice',
            title: 'Pin Remote IP SLA Targets with a /32 Host Route',
            body: 'If a tracked default route is the only path to a remote IP SLA target (such as `8.8.8.8`), add a `/32` static route pointing that target strictly through the monitored primary next-hop so probes fail cleanly when the primary ISP goes down instead of routing via the backup ISP.',
          },
          keyTakeaways: [
            '`ip route ... track <obj>` withdraws a failing static route from the RIB so a higher-AD floating static route takes over.',
            'PBR `set ip next-hop verify-availability ... track <obj>` prevents PBR blackholes, while `standby ... track <obj> decrement` drives HSRP failover.',
            'Pairing `event manager applet` (`event track <obj> state down`) with `track` automates instant syslog alerts and CLI diagnostics.',
          ],
        },
      ],
      keyTakeaways: [
        'Use `icmp-echo` for reachability tracking and `udp-jitter` (requiring `ip sla responder` on `UDP 1967`) for VoIP delay, loss, and jitter.',
        'Always schedule probes with `ip sla schedule <id> life forever start-time now` so they do not sit in `Pending trigger` state.',
        'Choose `reachability` vs `state`, dampen flaps with `delay down/up`, and aggregate probes using `track ... list boolean {or | and}`.',
        'Bind `track` objects to static routes (with `/32` probe pinning), PBR `verify-availability`, HSRP, and EEM applets.',
      ],
    },
    {
      id: 'network-assurance-troubleshooting-s3',
      heading: 'Flexible NetFlow & IPFIX Telemetry',
      summary:
        'Separate flow keys from non-key counters using flow records, exporters, and monitors, tune cache timers, decode NetFlow v9 FlowSets, and compare IPFIX.',
      content: [
        'Traditional NetFlow v5 fixed the exported flow schema to a rigid IPv4 7-tuple, leaving no room for IPv6, MPLS labels, or VRF metadata. This part covers Cisco IOS-XE Flexible NetFlow (`FNF`) architecture (`record`, `exporter`, `monitor`), cache timeout behavior, the NetFlow v9 wire format (`RFC 3954`), and IETF IPFIX (`RFC 7011`) differences.',
      ],
      lessons: [
        {
          id: 'network-assurance-troubleshooting-s3-l1',
          heading: 'Flow Keys, Non-Key Fields & Flexible NetFlow Building Blocks',
          summary:
            'Combine flow record match keys and collect counters with flow exporter and flow monitor blocks attached to interfaces.',
          content: [
            'Flexible NetFlow separates flow schema design from transport and interface attachment using three reusable building blocks: a `flow record`, a `flow exporter`, and a `flow monitor`. Unlike packet mirroring (Part 4), NetFlow exports compact flow metadata summarizing conversations rather than full packet payloads.',
            'Inside a `flow record`, `match` statements define key fields that uniquely identify a flow entry in the cache—typically the 5-tuple (`ipv4 protocol`, `ipv4 source address`, `ipv4 destination address`, `transport source-port`, `transport destination-port`) plus optional `interface input` or `ipv4 tos`. `collect` statements define non-key telemetry values accumulated for that flow, such as `counter bytes long`, `counter packets long`, `timestamp sys-uptime first`, and `routing next-hop address ipv4`.',
            'A `flow exporter` specifies where and how telemetry travels: collector `destination <ip> [vrf <name>]`, `source <intf>`, `transport udp 2055` (or `4739` / `9995`), `export-protocol {netflow-v9 | ipfix}`, and `template data timeout <sec>`. Finally, a `flow monitor` binds one `record`, one or more `exporter` entries, and cache timers before attaching directly to an interface with `ip flow monitor <name> {input | output}`.',
          ],
          sequence: [
            {
              label: 'Define flow record',
              detail: 'Select `match` key fields to differentiate flows and `collect` non-key fields for byte/packet counters, timestamps, and routing context.',
            },
            {
              label: 'Define flow exporter',
              detail: 'Configure collector IP, optional `vrf`, `source` interface, UDP port (`2055` or `4739`), `export-protocol`, and `template data timeout`.',
            },
            {
              label: 'Bind in flow monitor',
              detail: 'Link the `record`, `exporter`, and `cache timeout` timers inside a single `flow monitor` instance.',
            },
            {
              label: 'Apply to Interface',
              detail: 'Attach `ip flow monitor <name> input` (or `output`, or `ipv6 flow monitor`) on target Layer 3 interfaces.',
            },
          ],
          comparisonTable: {
            headers: ['FNF Component', 'Purpose', 'Key Subcommands', 'Reusable Across Interfaces?'],
            rows: [
              ['`flow record`', 'Defines flow cache schema', '`match` (key fields) and `collect` (non-key telemetry)', 'Yes (bound to monitors)'],
              ['`flow exporter`', 'Defines collector transport and protocol', '`destination [vrf]`, `source`, `transport udp`, `export-protocol`', 'Yes (shared by multiple monitors)'],
              ['`flow monitor`', 'Binds record, exporter, and cache timers', '`record`, `exporter`, `cache timeout active/inactive`', 'Yes (attached via `ip flow monitor`)'],
            ],
          },
          keyTakeaways: [
            'Flexible NetFlow separates definition into `flow record` (`match` keys / `collect` non-keys), `flow exporter`, and `flow monitor`.',
            'Exporters never attach straight to interfaces; interfaces always reference a `flow monitor` via `ip flow monitor <name> {input | output}`.',
            'Changing any `match` field creates separate flow entries per distinct tuple value, whereas `collect` fields aggregate within the same flow.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s3-l2',
          heading: 'NetFlow Cache Lifecycle & Timeout Tuning',
          summary:
            'Prevent dashboard spikes and stale cache exhaustion by tuning active and inactive cache timeouts in Cisco IOS-XE.',
          content: [
            'Flexible NetFlow meters packets in a local RAM cache (`cache type normal` by default) before exporting summarized records. When an incoming packet arrives, the monitor hashes its `match` key fields: if no entry exists, IOS-XE allocates a new cache slot; if a matching entry exists, it increments the `collect` byte and packet counters.',
            'Flows leave a normal cache and export to the collector when one of four conditions occurs: the `inactive` timer expires with no new matching packets, the `active` timer expires for an ongoing flow, the cache reaches capacity and replaces older entries, or an operator clears the cache manually. Collecting `transport tcp flags` records whether `FIN` or `RST` occurred inside the exported record, while normal cache entries still rely on `inactive` timeout to age out.',
            'On Cisco IOS-XE, `cache timeout active` defaults to `1800` seconds (30 minutes) and `cache timeout inactive` defaults to `15` seconds. Leaving the 30-minute active timeout untouched causes long-lived VPN or backup transfers to stay invisible for 29 minutes and then appear as massive single-interval spikes; setting `cache timeout active 60` forces interim exports every minute.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Set Active Timeout to 60 Seconds for Smooth Reporting',
            body: 'Configure `cache timeout active 60` and `cache timeout inactive 15` under `flow monitor` so continuous transfers emit interim telemetry every minute instead of 30-minute spikes.',
          },
          keyTakeaways: [
            'IOS-XE defaults are `cache timeout active 1800` s (30 minutes) and `cache timeout inactive 15` s.',
            'Normal Flexible NetFlow caches age entries on `inactive` and `active` timers rather than immediately on TCP `FIN` or `RST` packets.',
            'Tuning `cache timeout active 60` forces long-lived flows to emit interim records once per minute.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s3-l3',
          heading: 'NetFlow v9 Export Header, Template FlowSets & Data FlowSets (RFC 3954)',
          summary:
            'Inspect the 20-byte NetFlow v9 header and trace how Template FlowSets (ID 0) define schemas for packed Data FlowSets (ID >= 256).',
          content: [
            'NetFlow version 9 (RFC 3954) eliminates rigid fixed-record formats by separating schema announcement from data delivery inside UDP datagrams (commonly `UDP 2055` or `9995`). Every NetFlow v9 export packet begins with a 20-byte Packet Header followed by one or more FlowSets.',
            'A Template FlowSet (`FlowSet ID = 0`) teaches the collector how future Data FlowSets are structured: each Template Record assigns a `Template ID` (`256` or higher) and lists `(Field Type, Field Length)` pairs corresponding to the `match` and `collect` fields configured in the router’s `flow record`. Options Template FlowSets (`FlowSet ID = 1`) similarly describe exporter metadata such as sampling rates or interface tables.',
            'Once the template is announced, Data FlowSets (`FlowSet ID >= 256`, matching the announced `Template ID`) pack raw flow record values back-to-back without per-field headers or delimiters. Because a collector discards Data FlowSets whenever it lacks the matching Template ID, IOS-XE retransmits templates periodically via `template data timeout` (`600` seconds by default, commonly tuned to `60` seconds under `flow exporter`).',
          ],
          headerDiagrams: [
            {
              id: 'nat-nfv9-header',
              title: 'NetFlow v9 Export Packet Header (20 Bytes, RFC 3954)',
              subtitle: 'Fixed 20-byte big-endian header preceding Template, Options Template, and Data FlowSets over UDP',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17)',
                'UDP (Dst Port 2055 / 9995)',
                'NetFlow v9 Packet Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes',
              fields: [
                {
                  name: 'Version',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x0009 (9)',
                  description: 'NetFlow export format version. Always 9 (0x0009) for RFC 3954 exports.',
                  colorTone: 'blue',
                },
                {
                  name: 'Count',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '12',
                  description: 'Total number of Template, Options Template, and Data records carried across all FlowSets in this export packet.',
                  colorTone: 'cyan',
                },
                {
                  name: 'SysUptime',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '84291000',
                  description: 'Milliseconds elapsed since the exporting device last booted; used by collectors to anchor relative flow start/end uptime stamps.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Unix Secs',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '1796674800',
                  description: 'Seconds since 00:00 UTC January 1, 1970 (Unix epoch) when the packet left the exporter, requiring NTP synchronization.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '48102',
                  description: 'Cumulative counter of all NetFlow v9 export packets transmitted by this Source ID, allowing collectors to detect lost UDP datagrams.',
                  colorTone: 'amber',
                },
                {
                  name: 'Source ID',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '0x00000001',
                  description: 'Identifies the exporter observation domain (chassis/linecard) so collectors isolate Template ID namespaces per router.',
                  colorTone: 'violet',
                },
              ],
            },
            {
              id: 'nat-nfv9-template-flowset',
              title: 'NetFlow v9 Template FlowSet (FlowSet ID 0, RFC 3954)',
              subtitle: 'Schema block declaring Template ID >= 256 and ordered (Field Type, Field Length) descriptors',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17)',
                'UDP (Dst Port 2055 / 9995)',
                'NetFlow v9 Packet Header (20 B)',
                'Template FlowSet (FlowSet ID 0)',
              ],
              totalOverheadBytes: '4-byte FlowSet header + 4-byte Template Record header + 4 bytes per field specifier',
              fields: [
                {
                  name: 'FlowSet ID',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0 (Template FlowSet)',
                  description: 'Identifies the FlowSet type: 0 = Template FlowSet, 1 = Options Template FlowSet, 2–255 = Reserved, 256–65535 = Data FlowSet.',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '28',
                  description: 'Total length in bytes of this Template FlowSet, including the 4-byte FlowSet header and all enclosed Template Records.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Template ID',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '256',
                  description: 'Unique schema identifier (>= 256) scoped to the exporter Source ID; subsequent Data FlowSets reference this value in their FlowSet ID.',
                  colorTone: 'violet',
                },
                {
                  name: 'Field Count',
                  bits: '16 bits',
                  offset: 'Bytes 6–7',
                  valueExample: '5',
                  description: 'Number of (Field Type, Field Length) field specifiers defining each record in this template.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Field Type (N)',
                  bits: '16 bits',
                  offset: 'Bytes 8–9 (Field 1, +4 B per specifier)',
                  valueExample: '8 (IPV4_SRC_ADDR)',
                  description: 'Numeric field identifier from the flow record (e.g., 8 = IPv4 Src Addr, 12 = IPv4 Dst Addr, 1 = IN_BYTES, 2 = IN_PKTS).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Field Length (N)',
                  bits: '16 bits',
                  offset: 'Bytes 10–11 (Field 1, +4 B per specifier)',
                  valueExample: '4',
                  description: 'Exact byte width of Field N inside subsequent Data Records (e.g., 4 bytes for IPv4 address, 8 bytes for counter bytes long).',
                  colorTone: 'amber',
                },
              ],
            },
            {
              id: 'nat-nfv9-data-flowset',
              title: 'NetFlow v9 Data FlowSet (FlowSet ID >= 256, RFC 3954)',
              subtitle: 'Compact binary flow records decoded sequentially using the matching cached Template ID',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17)',
                'UDP (Dst Port 2055 / 9995)',
                'NetFlow v9 Packet Header (20 B)',
                'Data FlowSet (FlowSet ID >= 256)',
              ],
              totalOverheadBytes: '4-byte FlowSet header + packed flow records (+ 0–3 byte 32-bit alignment padding)',
              fields: [
                {
                  name: 'FlowSet ID',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '256',
                  description: 'Matches a previously received Template ID (256–65535). If the collector has not cached this Template ID, it drops the Data FlowSet.',
                  colorTone: 'rose',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '104',
                  description: 'Total length in bytes of this Data FlowSet including header, all packed records, and optional trailing padding.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Packed Data Records',
                  bits: 'Variable',
                  offset: 'Bytes 4+',
                  valueExample: '10.10.10.5 | 198.51.100.10 | TCP | 482900B',
                  description: 'Consecutive raw field values laid out with zero per-field headers; parsed strictly by walking the cached Template Field Lengths.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Padding',
                  bits: '0–24 bits',
                  offset: 'End of FlowSet',
                  valueExample: '0x0000',
                  description: 'Optional zero-value padding bytes appended so the Data FlowSet finishes on a 32-bit (4-byte) word boundary.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          keyTakeaways: [
            'NetFlow v9 starts with a 20-byte header (`Version = 9`, `Count`, `SysUptime`, `Unix Secs`, `Sequence Number`, `Source ID`).',
            'Template FlowSets (`FlowSet ID = 0`) register `Template ID >= 256` schemas; Data FlowSets (`FlowSet ID >= 256`) transmit packed values.',
            'Collectors cannot parse Data FlowSets until the matching Template FlowSet arrives; IOS-XE defaults `template data timeout` to `600` s (commonly tuned to `60` s).',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s3-l4',
          heading: 'IPFIX (RFC 7011) Differences & Transport Ports',
          summary:
            'Compare IETF IPFIX (Version 10, 16-byte header, Set IDs 2/3, port 4739) against Cisco NetFlow v9 (Version 9, 20-byte header, port 2055).',
          content: [
            'IP Flow Information Export (IPFIX, RFC 7011) standardized NetFlow v9 as an open IETF protocol (`Version 10`, `0x000A`). While both protocols share template-driven parsing, IPFIX simplifies the message header, updates Set IDs, and formalizes vendor extensions and transport options.',
            'The IPFIX Message Header shrinks to `16` bytes by removing `SysUptime` and replacing NetFlow v9’s record `Count` field with total message byte `Length`. `Source ID` is renamed `Observation Domain ID`, `Template Set` uses `Set ID = 2` (rather than `0`), and `Options Template Set` uses `Set ID = 3` (rather than `1`).',
            'IPFIX also adds an Enterprise (`E`) bit to Template Field Specifiers (`E=1` appends a 32-bit Private Enterprise Number so vendors can export custom Information Elements cleanly) and reserves IANA port `4739` over `SCTP`, `TCP`, or `UDP`, whereas Cisco NetFlow v9 commonly defaults to `UDP 2055` or `9995`.',
          ],
          headerDiagrams: [
            {
              id: 'nat-ipfix-header',
              title: 'IPFIX Message Header (16 Bytes, RFC 7011)',
              subtitle: 'Streamlined 16-byte IETF header replacing NetFlow v9 SysUptime and Count with total byte Length',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17, 6, or 132)',
                'UDP, TCP, or SCTP (Dst Port 4739)',
                'IPFIX Message Header (16 B)',
              ],
              totalOverheadBytes: '16 bytes',
              fields: [
                {
                  name: 'Version Number',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x000A (10)',
                  description: 'IPFIX protocol version number, fixed at 10 (0x000A) per RFC 7011.',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '512',
                  description: 'Total length of the IPFIX Message in bytes (including the 16-byte header and all Sets), enabling stream framing over TCP or SCTP.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Export Time',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '1796674800',
                  description: 'Unix epoch seconds (since 00:00 UTC Jan 1, 1970) when the IPFIX Message left the exporter.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '91044',
                  description: 'Cumulative count of Data Records exported on this stream/session (note: NetFlow v9 counts packets, whereas IPFIX counts Data Records).',
                  colorTone: 'amber',
                },
                {
                  name: 'Observation Domain ID',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0x00000001',
                  description: '32-bit identifier locally unique to the Exporting Process that scopes Template IDs for the metered domain.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Feature', 'NetFlow v9 (RFC 3954)', 'IPFIX (RFC 7011)'],
            rows: [
              ['Version Number', '`9` (`0x0009`)', '`10` (`0x000A`)'],
              ['Message Header Size', '`20` bytes (includes `SysUptime`)', '`16` bytes (`SysUptime` removed)'],
              ['Header Framing Field', '`Count` (total records in packet)', '`Length` (total message bytes)'],
              ['Sequence Number Counts', 'Exported UDP packets', 'Exported Data Records'],
              ['Template / Options Set IDs', 'FlowSet ID `0` / `1`', 'Set ID `2` / `3`'],
              ['Common Ports & Transport', '`UDP 2055` (commonly `9995`)', 'IANA port `4739` (`SCTP`, `UDP`, or `TCP`)'],
              ['Vendor Extensions', 'Unstructured field ID ranges', 'Standardized `E` bit + 32-bit Enterprise ID'],
            ],
          },
          keyTakeaways: [
            'IPFIX (`Version 10`) trims the header to `16` bytes, replaces `Count` with byte `Length`, and drops `SysUptime`.',
            'IPFIX Template Sets use `Set ID = 2` (Options = `3`), count Data Records in `Sequence Number`, and support `E`-bit Enterprise IDs.',
            'Standard ports are `UDP 2055` (commonly `9995`) for NetFlow v9 and `4739` (`SCTP`/`UDP`/`TCP`) for IPFIX.',
          ],
        },
      ],
      keyTakeaways: [
        'Flexible NetFlow combines `flow record` (`match` / `collect`), `flow exporter`, and `flow monitor` attached to interfaces.',
        'Tune `cache timeout active 60` and `template data timeout 60` to replace 30-minute default spikes with smooth 1-minute telemetry.',
        'NetFlow v9 uses a 20-byte header with FlowSet ID `0` (Templates) and `>= 256` (Data) over `UDP 2055`.',
        'IPFIX (`RFC 7011`) uses `Version 10`, a 16-byte header, Set ID `2`/`3`, Enterprise IDs, and standard port `4739`.',
      ],
    },
    {
      id: 'network-assurance-troubleshooting-s4',
      heading: 'Packet Mirroring: SPAN, RSPAN & ERSPAN',
      summary:
        'Mirror full Layer 2 frames locally with SPAN, across Layer 2 trunk domains using remote-span VLANs, and across Layer 3 routed networks via GRE/ERSPAN.',
      content: [
        'While Flexible NetFlow records summarized metadata, deep packet troubleshooting requires full Layer 2 through Layer 7 payloads. This part compares Local SPAN, Layer 2 Remote SPAN (`RSPAN`), and Layer 3 Encapsulated Remote SPAN (`ERSPAN`), including the GRE and ERSPAN Type II wire headers and path MTU constraints.',
      ],
      lessons: [
        {
          id: 'network-assurance-troubleshooting-s4-l1',
          heading: 'Local SPAN & Remote SPAN (RSPAN) Mechanics',
          summary:
            'Compare local switch port mirroring against multi-switch Layer 2 RSPAN VLANs and understand why RSPAN stops at Layer 3 boundaries.',
          content: [
            'Switch Port Analyzer (`SPAN`) duplicates ingress (`rx`), egress (`tx`), or bidirectional (`both`) frames from monitored interfaces or VLANs to a capture interface attached to a protocol analyzer. Local SPAN (`monitor session 1 source ...` and `destination interface ...`) keeps source and destination ports on the same chassis.',
            'By default, a SPAN destination port disables normal Layer 2 switching on that interface (unless `ingress` forwarding is configured) and strips Layer 2 control frames such as `CDP` and STP `BPDUs` unless `encapsulation replicate` is appended. Monitoring both an uplink trunk and an access VLAN on the same switch can also deliver duplicate copies if packets cross both sources.',
            'Remote SPAN (`RSPAN`) extends mirroring across intermediate Layer 2 switches by transporting copies inside a dedicated VLAN configured with `remote-span` (`vlan 900` -> `remote-span`). That keyword disables MAC address learning on the RSPAN VLAN so mirrored frames traverse trunks without polluting CAM tables, yet RSPAN still fails across Layer 3 routed hops because routers terminate Layer 2 VLAN broadcast domains.',
          ],
          comparisonTable: {
            headers: ['Mirroring Method', 'Transport Boundary', 'Key Configuration', 'Primary Limitation / Risk'],
            rows: [
              ['Local `SPAN`', 'Single switch / router chassis', '`monitor session <id> source ...` -> `destination interface ...`', 'Analyzer must attach locally; risk of destination port oversubscription'],
              ['`RSPAN`', 'Contiguous Layer 2 trunk domain', 'Dedicated `vlan <id>` with `remote-span` on all switches', 'Cannot cross Layer 3 routed boundaries; requires `remote-span` on every switch'],
              ['`ERSPAN`', 'Any routed Layer 3 / MPLS / WAN path', '`monitor session <id> type erspan-source` (`erspan-id`)', 'Adds `36–40` bytes GRE/ERSPAN overhead; requires path MTU headroom'],
            ],
          },
          keyTakeaways: [
            'Local SPAN mirrors traffic within one switch; RSPAN crosses Layer 2 trunks inside a dedicated `remote-span` VLAN with MAC learning disabled.',
            'RSPAN cannot reach a packet analyzer across Layer 3 routed boundaries because routers do not extend Layer 2 VLANs.',
            'Enable `encapsulation replicate` on SPAN destination ports when you need `802.1Q` tags, `CDP`, or STP `BPDUs` preserved.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s4-l2',
          heading: 'ERSPAN Architecture & GRE / ERSPAN Type II Wire Headers',
          summary:
            'Inspect the 8-byte GRE header (Protocol Type 0x88BE, Sequence flag) and 8-byte ERSPAN Type II header used to carry mirrored frames over Layer 3.',
          content: [
            'Encapsulated Remote SPAN (`ERSPAN`) solves RSPAN’s Layer 2 reach limit by encapsulating every mirrored Ethernet frame inside a `GRE` tunnel (`IP` protocol `47`). Because the outer `IPv4` header routes normally across OSPF, BGP, VRF, or MPLS WAN links, an edge router or switch can stream packet captures directly to a centralized Wireshark collector.',
            'In ERSPAN Type II (`monitor session <id> type erspan-source`), the source device wraps the original Layer 2 frame with an 8-byte ERSPAN Type II feature header (`Ver = 1`), an 8-byte GRE header carrying `Protocol Type 0x88BE` and the `S` Sequence Number bit set (`0x1000`), and an outer `IPv4` header (`Protocol 47`).',
            'ERSPAN Type III (`Ver = 2`, GRE `Protocol Type 0x22EB`) expands the feature header to `12` bytes (with optional subheaders) to add a 32-bit hardware timestamp and port direction metadata. Wireshark natively decodes both Type II and Type III headers and renders the original inner frame transparently.',
          ],
          sequence: [
            {
              label: 'Copy Transit Frame on Source',
              detail: 'The switch or router mirrors the ingress or egress Layer 2 frame matching `source interface` or `source vlan` in hardware.',
            },
            {
              label: 'Prepend ERSPAN Type II Header (8 B)',
              detail: 'Hardware tags the frame with `Ver=1`, original `VLAN` and `COS`, truncation bit `T`, 10-bit `Session ID` (`erspan-id`), and port `Index`.',
            },
            {
              label: 'Prepend GRE Header (8 B, 0x88BE)',
              detail: 'GRE sets `Flag S = 1` (`0x1000`), `Protocol Type = 0x88BE`, and an incrementing 32-bit `Sequence Number` so collectors detect packet loss.',
            },
            {
              label: 'Route Outer IPv4 Packet (Protocol 47)',
              detail: 'The router encapsulates the GRE payload in Outer IPv4 (`origin ip address` -> analyzer `ip address` in the configured `vrf`) and forwards across Layer 3.',
            },
          ],
          headerDiagrams: [
            {
              id: 'nat-erspan-gre-hdr',
              title: 'GRE Header for ERSPAN Type II (8 Bytes, RFC 2890)',
              subtitle: 'Sequence-enabled GRE header carrying Protocol Type 0x88BE over IPv4 Protocol 47',
              encapsulationStack: [
                'Outer Ethernet II (EtherType 0x0800)',
                'Outer IPv4 (Protocol 47)',
                'GRE Header (8 B)',
              ],
              totalOverheadBytes: '8 bytes (4-byte base GRE header + 4-byte Sequence Number)',
              fields: [
                {
                  name: 'Flag C (Checksum Present)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 0',
                  valueExample: '0',
                  description: 'Checksum Present bit per RFC 2784/2890. Set to 0 for ERSPAN because GRE Checksum and Reserved1 fields are omitted.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved0 (Bit 1)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 1',
                  valueExample: '0',
                  description: 'Legacy RFC 1701 Routing bit position; always transmitted as 0 in RFC 2784/2890 GRE headers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag K (Key Present)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 2',
                  valueExample: '0',
                  description: 'Key Present flag (RFC 2890). Set to 0 because ERSPAN identifies sessions via Session ID inside the ERSPAN header rather than a GRE Key.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag S (Sequence Number Present)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 3',
                  valueExample: '1 (GRE flags 0x1000)',
                  description: 'Sequence Number Present flag (RFC 2890). Set to 1 for ERSPAN Type II so the 32-bit Sequence Number follows Protocol Type.',
                  colorTone: 'blue',
                },
                {
                  name: 'Reserved0 (Bits 4–12)',
                  bits: '9 bits',
                  offset: 'Byte 0, bits 4–7 & Byte 1, bits 0–4',
                  valueExample: '0',
                  description: 'Reserved zero bits per RFC 2890; ignored on receipt by ERSPAN decoders.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Ver (GRE Version)',
                  bits: '3 bits',
                  offset: 'Byte 1, bits 5–7',
                  valueExample: '0',
                  description: 'GRE version number; always 0 for standard RFC 2784/2890 GRE encapsulation.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Protocol Type',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x88BE (ERSPAN Type II)',
                  description: 'EtherType identifying the encapsulated ERSPAN header: 0x88BE for ERSPAN Type I/II (0x22EB for ERSPAN Type III).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '4812',
                  description: 'Monotonically incrementing counter per ERSPAN packet allowing Wireshark or erspan-destination devices to detect lost or reordered mirrored frames.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'nat-erspan-type2-hdr',
              title: 'ERSPAN Type II Feature Header (8 Bytes)',
              subtitle: 'Metadata header placed between GRE (0x88BE) and the captured inner Layer 2 Ethernet frame',
              encapsulationStack: [
                'Outer Ethernet II (EtherType 0x0800)',
                'Outer IPv4 (Protocol 47)',
                'GRE Header (8 B, Protocol Type 0x88BE)',
                'ERSPAN Type II Header (8 B)',
              ],
              totalOverheadBytes: '8 bytes (36 bytes total Outer IPv4 + GRE + ERSPAN Type II before inner Ethernet frame)',
              fields: [
                {
                  name: 'Ver (ERSPAN Version)',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 0–3',
                  valueExample: '1 (Type II)',
                  description: 'ERSPAN header version: 1 identifies Type II (8-byte feature header); 2 identifies Type III (12+ byte timestamped header).',
                  colorTone: 'blue',
                },
                {
                  name: 'VLAN',
                  bits: '12 bits',
                  offset: 'Byte 0, bits 4–7 & Byte 1',
                  valueExample: '10',
                  description: 'Original IEEE 802.1Q VLAN ID of the mirrored frame (0 if captured on an untagged routed port).',
                  colorTone: 'violet',
                },
                {
                  name: 'COS',
                  bits: '3 bits',
                  offset: 'Byte 2, bits 0–2',
                  valueExample: '0',
                  description: 'Original 3-bit 802.1p Class of Service priority copied from the mirrored Ethernet frame.',
                  colorTone: 'amber',
                },
                {
                  name: 'En (Encapsulation Type)',
                  bits: '2 bits',
                  offset: 'Byte 2, bits 3–4',
                  valueExample: '2 (0b10 = originally 802.1Q)',
                  description: 'Indicates trunk encapsulation status of the original frame on the monitored port (00 none, 01 ISL, 10 802.1Q, 11 preserved).',
                  colorTone: 'zinc',
                },
                {
                  name: 'T (Truncated)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 5',
                  valueExample: '0',
                  description: 'Set to 1 if the source truncated the mirrored frame to honor a configured ERSPAN mtu limit; 0 if the full frame is intact.',
                  colorTone: 'rose',
                },
                {
                  name: 'Session ID (erspan-id)',
                  bits: '10 bits',
                  offset: 'Byte 2, bits 6–7 & Byte 3',
                  valueExample: '101',
                  description: 'ERSPAN session identifier (1–1023) used by an erspan-destination switch or collector to demultiplex concurrent mirror streams.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Reserved',
                  bits: '12 bits',
                  offset: 'Byte 4 & Byte 5, bits 0–3',
                  valueExample: '0x000',
                  description: '12-bit zero-padded reserved field preceding the 20-bit source index.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Index',
                  bits: '20 bits',
                  offset: 'Byte 5, bits 4–7 & Bytes 6–7',
                  valueExample: '12',
                  description: 'Platform-dependent 20-bit identifier encoding the source port or interface index on the exporting device.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            'ERSPAN wraps mirrored Ethernet frames inside Outer IPv4 (`Protocol 47`), 8-byte `GRE` (`S=1`, `0x88BE`), and an 8-byte ERSPAN Type II header.',
            'Type II carries `Ver=1`, original `VLAN`, `COS`, truncation bit `T`, 10-bit `erspan-id`, and 20-bit `Index`.',
            'ERSPAN Type III (`0x22EB`) expands the feature header to `12+` bytes to include hardware timestamps.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s4-l3',
          heading: 'ERSPAN Deployment Rules, MTU Overhead & VRF Routing',
          summary:
            'Plan path MTU headroom for 36–40 byte ERSPAN encapsulation, bind origin IPs and VRFs accurately, and activate sessions with no shutdown.',
          content: [
            'Configuring `monitor session <id> type erspan-source` requires four mandatory destination parameters: a matching `erspan-id` (`1–1023`), the collector `ip address`, an `origin ip address` on the source device, and `no shutdown` inside the monitor session. If the analyzer resides in a management VRF, include `vrf <name>` inside the destination block so GRE packets route in the right table.',
            'Encapsulating a `1514`-byte or `1518`-byte inner Ethernet frame inside Outer `IPv4` (`20 B`), `GRE` (`8 B`), and ERSPAN Type II (`8 B`, or `12 B` for Type III) creates `1550`–`1558`-byte IP packets. If the routed core strictly enforces a `1500`-byte MTU, ERSPAN packets fragment heavily or drop when `DF` is set.',
            'To avoid mirroring blackholes or bandwidth exhaustion on WAN uplinks, raise core path MTU to at least `1550`–`1600` bytes (or configure `mtu <bytes>` inside ERSPAN destination mode to truncate mirrored payloads cleanly) and filter or scope capture sessions to the specific troubled interface rather than mirroring high-rate trunk bundles indefinitely.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'ERSPAN Requires no shutdown and Matching VRF Context',
            body: 'IOS-XE creates `monitor session <id> type erspan-source` in `shutdown` state and resolves the destination `ip address` in the global routing table by default. Always configure `no shutdown` under the session and specify `vrf <name>` when targeting a collector in a separate VRF.',
          },
          keyTakeaways: [
            'ERSPAN adds `36` bytes (Type II) or `40` bytes (Type III) of IP/GRE/ERSPAN overhead on top of the inner Ethernet frame.',
            'Ensure routed path MTU is at least `1550–1600` bytes or apply ERSPAN `mtu` truncation to prevent fragmentation and drops.',
            'Always specify `origin ip address`, `erspan-id`, `vrf` (when needed), and `no shutdown` under `erspan-source` sessions.',
          ],
        },
      ],
      keyTakeaways: [
        'Local SPAN stays on one switch, RSPAN spans Layer 2 trunks via a `remote-span` VLAN, and ERSPAN routes across Layer 3 via GRE (`0x88BE`).',
        'ERSPAN Type II adds an 8-byte GRE header (`S=1`, `Sequence Number`) plus an 8-byte ERSPAN header (`Ver=1`, `VLAN`, `erspan-id`, `Index`).',
        'Account for `36–40` bytes of encapsulation overhead, configure `vrf` when needed, and enable `no shutdown` on ERSPAN sessions.',
      ],
    },
    {
      id: 'network-assurance-troubleshooting-s5',
      heading: 'Embedded Packet Capture (EPC)',
      summary:
        'Capture live transit or control-plane packets directly on Cisco IOS-XE routers without an external sniffer using filtered DRAM buffers and .pcap exports.',
      content: [
        'Remote branches and WAN edge routers often lack dedicated SPAN ports or external packet analyzers. Cisco IOS-XE Embedded Packet Capture (`EPC`) captures matching data-plane or control-plane packets directly into local `DRAM` buffers and exports standard `.pcap` traces for Wireshark inspection without risking the CPU starvation caused by unfiltered packet debugs.',
      ],
      lessons: [
        {
          id: 'network-assurance-troubleshooting-s5-l1',
          heading: 'IOS-XE EPC Architecture, Capture Points & Inline Filtering',
          summary:
            'Attach EPC capture points to interfaces or the control plane in Privileged EXEC mode and filter traffic before packets enter the buffer.',
          content: [
            'Embedded Packet Capture (`EPC`) gives engineers Wireshark-grade packet visibility directly inside Cisco IOS-XE without deploying external probes or GRE ERSPAN tunnels. Unlike legacy IOS `monitor capture point` syntax, modern IOS-XE uses unified `monitor capture <name> ...` commands executed entirely in Privileged EXEC mode (`#`).',
            'Each capture instance binds to an attachment point—either `interface <intf> {in | out | both}` for transit forwarding or `control-plane {in | out | both}` for traffic punted to or originated by the router CPU. Note that on encrypted WAN interfaces, capturing `out` on the physical WAN interface sees post-encryption ESP packets, whereas capturing `in` on the LAN/tunnel interface sees plaintext payloads.',
            'Before starting any capture on a busy router, apply a filter using inline `match` syntax (`monitor capture CAP1 match ipv4 protocol 89 any any` or `match ipv4 host <src> host <dst>`), an `access-list`, or a `class-map`. Filtering restricts capture buffering strictly to relevant flows rather than filling RAM with unrelated production traffic.',
          ],
          comparisonTable: {
            headers: ['Feature', 'Embedded Packet Capture (`EPC`)', '`ERSPAN`', 'Conditional `debug`'],
            rows: [
              ['Where Capture Lives', 'Local router `DRAM` -> `.pcap` on `bootflash:`', 'Remote collector across Layer 3 GRE', 'Local RAM log buffer or VTY terminal'],
              ['External Sniffer Needed?', 'No (fully on-box)', 'Yes (remote analyzer / Wireshark)', 'No (CLI text output)'],
              ['CLI Mode & Persistence', 'Privileged EXEC (`#`), transient in `DRAM`', 'Global Config (`(config)#`), saved in `running-config`', 'Privileged EXEC (`#`), transient'],
              ['Best Diagnostic Use', 'Intermittent GRE/IPsec/routing packet drops on edge routers', 'Continuous multi-port campus/WAN mirroring', 'Control-plane state machines (BGP/OSPF/IKE)'],
            ],
          },
          keyTakeaways: [
            'IOS-XE EPC commands (`monitor capture <name> ...`) run in Privileged EXEC mode (`#`) and do not appear in `running-config`.',
            'Bind EPC to `interface <intf> {in | out | both}` or `control-plane {in | out | both}`.',
            'Always attach `match` criteria, an ACL, or a `class-map` before starting capture so only target packets enter the buffer.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s5-l2',
          heading: 'Capture Buffer Sizing, Modes & Lifecycle Workflow',
          summary:
            'Configure linear or circular capture buffers, rate/packet limits, and execute the full start-to-cleanup EPC lifecycle safely.',
          content: [
            'EPC stores captured packets in a bounded `DRAM` allocation configured via `monitor capture <name> buffer [circular] size <MB>` (`1–100` MB, defaulting to `linear` mode and `1` or `10` MB depending on the IOS-XE platform). Choosing `linear` mode stops recording automatically once the buffer fills, preserving the initial packets around an event trigger; choosing `circular` mode overwrites the oldest packets continuously so the buffer retains the most recent traffic right before you stop it.',
            'To guard against unexpected traffic bursts, you can also cap capture duration, packet count, packet-per-second rate, or snapshot byte length (`limit duration <sec> packets <num> packet-len <bytes>`). Truncating `packet-len` to `128` bytes captures full L2–L4 headers for troubleshooting while multiplying how many packets fit inside the buffer.',
            'After reproducing the fault, stop the capture immediately with `monitor capture <name> stop` and free `DRAM` once done with `no monitor capture <name>`. Leaving unused capture instances allocated in `DRAM` wastes router memory until the next reload.',
          ],
          sequence: [
            {
              label: 'Define Interface & Direction',
              detail: 'Run `monitor capture CAP1 interface GigabitEthernet0/1 both` to specify the capture point and direction.',
            },
            {
              label: 'Apply Filter & Buffer Bounds',
              detail: 'Attach `match ipv4 ...` (or `access-list`) and `buffer size 10 linear` (or `circular`) plus optional `limit` parameters.',
            },
            {
              label: 'Start & Reproduce Traffic',
              detail: 'Run `monitor capture CAP1 start`, trigger or wait for the intermittent fault, and watch counters with `show monitor capture CAP1`.',
            },
            {
              label: 'Stop, Inspect & Clean Up',
              detail: 'Run `monitor capture CAP1 stop`, review or export the trace, and release `DRAM` with `no monitor capture CAP1`.',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Linear vs. Circular Buffer Selection',
            body: 'Use `linear` mode when you want to preserve the exact start of a handshake or failure before the buffer fills, and `circular` mode when waiting for an intermittent fault where you will run `monitor capture <name> stop` right after the symptom occurs.',
          },
          keyTakeaways: [
            'IOS-XE EPC buffers support `1–100` MB in `DRAM` and default to `linear` (stop when full) rather than `circular` (ring overwrite) mode.',
            'Use `limit duration`, `packets`, or `packet-len` to bound capture resource consumption on busy links.',
            'Always run `monitor capture <name> stop` and `no monitor capture <name>` after troubleshooting to release router `DRAM`.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s5-l3',
          heading: 'On-Box Inspection & Exporting .pcap Files for Wireshark',
          summary:
            'Triage captured packets directly via show monitor capture buffer brief/detailed and export standard .pcap traces off-box.',
          content: [
            'Once a capture is stopped (or even while a circular capture is active after stopping), IOS-XE lets you inspect packets directly from the CLI before transferring files off-box. `show monitor capture <name> buffer brief` displays one summary line per packet—packet index, size, timestamp delta, source IP, destination IP, DSCP, and protocol—for rapid triage.',
            'Adding `detailed` decodes full protocol headers per packet on the CLI, while `dump` prints raw hexadecimal and ASCII bytes. For multi-packet GRE, IPsec, BGP, or TCP retransmission analysis, export the buffer to a standard `.pcap` file using `monitor capture <name> export bootflash:<filename>.pcap` (or directly to `scp://`, `tftp://`, or `ftp://` servers).',
            'Verify the exported file on local storage with `dir bootflash:` and transfer it via SCP/SFTP to your workstation to open in Wireshark. Because exported `.pcap` files remain on flash until deleted, remove old captures from `bootflash:` during post-incident cleanup.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'EPC Order of Operations & Non-Persistent State',
            body: 'The valid IOS-XE EPC sequence is `monitor capture <name> interface <intf> both` -> `match` -> `start` -> `stop` -> `export bootflash:<file>.pcap`. Remember that EPC definitions live in Privileged EXEC (`DRAM`) and are never saved in `startup-config`.',
          },
          keyTakeaways: [
            'Use `show monitor capture <name> buffer brief` for quick CLI triage and `detailed` for full on-box header decoding.',
            '`monitor capture <name> export bootflash:<file>.pcap` writes a standard `.pcap` file ready for Wireshark via SCP/TFTP.',
            'Clean up both `DRAM` (`no monitor capture <name>`) and `bootflash:` `.pcap` files after concluding root-cause analysis.',
          ],
        },
      ],
      keyTakeaways: [
        'IOS-XE EPC (`monitor capture`) runs in Privileged EXEC mode (`#`) and captures live packets into bounded `DRAM` buffers without external sniffers.',
        'Always pair EPC with `match` filters (or ACLs), choose `linear` vs `circular` buffer mode, and cap size/duration safely.',
        'Inspect summaries via `show monitor capture <name> buffer brief`, export via `export bootflash:<file>.pcap`, and clean up with `no monitor capture <name>`.',
      ],
    },
    {
      id: 'network-assurance-troubleshooting-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Isolate IP SLA schedule, responder, and self-oscillation bugs, NetFlow template/VRF drops, RSPAN flooding, ERSPAN MTU fragmentation, and debug or EPC blind spots.',
      content: [
        'Network assurance features fail silently when schedules, VRFs, path MTUs, or scoping filters are misconfigured, leaving failover policies stuck or monitoring dashboards blank. This final part walks through systematic diagnosis for IP SLA and Object Tracking, Flexible NetFlow and SPAN/RSPAN/ERSPAN, and live debugging or EPC sessions, tying every failure signature back to the underlying mechanisms in Parts 1–5.',
      ],
      lessons: [
        {
          id: 'network-assurance-troubleshooting-s6-l1',
          heading: 'Diagnosing IP SLA & Object Tracking Failures',
          summary:
            'Correlate show ip sla configuration, show ip sla statistics, show track, and show ip route to resolve Pending trigger, Timeout, OverThreshold, and flapping states.',
          content: [
            'When a tracked static route, PBR policy, or HSRP group fails to switch paths—or oscillates continuously—verify the assurance pipeline from bottom to top: probe schedule, probe return code, track state/delay timers, and probe routing.',
            'First inspect `show ip sla configuration <id>`. Seeing `Next scheduled start time: Pending trigger` proves the probe was defined without `ip sla schedule <id> life forever start-time now`, so zero probes ever leave the router (Part 2). Next check `show ip sla statistics <id>`: `Return code: Timeout` on a `udp-jitter` or `udp-echo` probe typically indicates missing `ip sla responder` on the target router or an ACL/CoPP rule blocking `UDP 1967` or the test port.',
            'Finally inspect `show track <obj>` and `show ip route <target-ip>`. If `show track` shows rapid state changes (`8 changes`) on a public target such as `8.8.8.8`, confirm a `/32` static host route pins the probe out the primary ISP next-hop so withdrawing the primary default route does not redirect the probe over the backup path and trigger infinite oscillation.',
          ],
          comparisonTable: {
            headers: ['Observed Symptom', 'Root Cause', 'Diagnostic Command', 'Remediation'],
            rows: [
              ['`Next scheduled start time: Pending trigger`', 'Missing `ip sla schedule` command', '`show ip sla configuration <id>`', 'Run `ip sla schedule <id> life forever start-time now`'],
              ['`udp-jitter` shows `Return code: Timeout`', 'No `ip sla responder` or `UDP 1967` blocked', '`show ip sla statistics <id>`', 'Enable `ip sla responder` on target; permit `UDP 1967` + probe port'],
              ['Failover happens despite 0% packet loss', '`track ... state` trips on `OverThreshold` RTT', '`show track <obj>`', 'Switch to `track ... reachability` or raise `threshold` / `delay down`'],
              ['Primary route flaps Up/Down continuously', 'Unpinned public probe target reroutes via backup ISP', '`show ip route <probe-ip>`', 'Add `/32` static route pinning probe IP via primary next-hop'],
            ],
          },
          keyTakeaways: [
            '`Pending trigger` in `show ip sla configuration` always points to a missing `ip sla schedule` command.',
            'Probe self-oscillation happens when withdrawing a tracked default route lets the SLA probe succeed over the backup ISP; fix it with `/32` pinning.',
            'Check `reachability` vs `state` and `delay down/up` in `show track` when links fail over prematurely during congestion.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s6-l2',
          heading: 'Diagnosing Flexible NetFlow & Mirroring (RSPAN/ERSPAN) Failures',
          summary:
            'Trace missing NetFlow charts across cache and exporter counters and fix RSPAN VLAN flooding, Layer 3 RSPAN drops, and ERSPAN MTU blackholes.',
          content: [
            'When a NetFlow collector displays empty dashboards, distinguish local flow metering from UDP export delivery. Start with `show flow monitor <name> statistics`: if `Current entries` and `Flows added` stay at `0`, the monitor is not bound to an active interface via `ip flow monitor <name> {input | output}`. If `Flows added` increments normally, inspect `show flow exporter <name> statistics`.',
            'When `Flows added` grows while the collector receives zero UDP datagrams, check whether the collector lives in a VRF (`destination <ip> vrf MGMT`) or uses an unreachable `source` interface. If UDP packets arrive yet charts remain blank, the collector lacks the NetFlow v9/IPFIX Template Set—configure `template data timeout 60` (Part 3)—or `cache timeout active` remains at the 1800-second default, hiding active long-lived transfers.',
            'For packet mirroring faults, verify `show monitor session <id>` and `show vlan remote-span`. RSPAN stops dead at any Layer 3 router hop—switch to `type erspan-source` for Layer 3 transport (Part 4)—and omitting `remote-span` on even one Layer 2 transit switch turns mirrored unicast frames into campus-wide flooding. On ERSPAN, verify `no shutdown`, matching `erspan-id`, `vrf`, and at least `1550` bytes of path MTU.',
          ],
          keyTakeaways: [
            'Compare `show flow monitor ... statistics` against `show flow exporter ... statistics` to isolate interface binding vs exporter VRF routing.',
            'Blank collector charts with arriving UDP packets usually indicate missing templates (`template data timeout 60`) or 1800s active timeout delays.',
            'Verify `vlan <id>` -> `remote-span` on every RSPAN switch, and check `no shutdown`, `vrf`, and `>= 1550` B path MTU on ERSPAN.',
          ],
        },
        {
          id: 'network-assurance-troubleshooting-s6-l3',
          heading: 'Isolating Debug & EPC Capture Blind Spots',
          summary:
            'Resolve missing debug output from stale debug condition filters or disabled terminal monitor, and troubleshoot empty EPC capture buffers.',
          content: [
            'Troubleshooting sessions fail silently when residual debug filters or misplaced EPC parameters hide the very packets you expect to observe. Before enabling any new debug, run `show debug` and `show debug condition` to verify no leftover condition from an earlier task (such as `debug condition vrf MGMT`) is suppressing global-table routing events.',
            'If `show debug` confirms the debug is active yet your SSH session shows nothing, verify `terminal monitor` and `logging monitor debugging` on the VTY session—never re-enable `logging console` on a busy production box just to see output (Part 1). Because `undebug all` stops active debugs without removing `debug condition` filters, run `no debug condition interface <intf>` to clear one filter or `no debug condition all` after `undebug all` to clear every filter cleanly.',
            'When an Embedded Packet Capture buffer remains empty or misses expected frames, inspect `show monitor capture <name>` to confirm `Status: Active`, validate the `match` filter or ACL direction, check whether a `linear` buffer already reached `100%` full before the failure event occurred, and remember that IPsec encrypts payloads before physical WAN interface `out` capture points (Part 5).',
          ],
          keyTakeaways: [
            'Check `show debug condition` before starting new debugs so stale VRF or interface filters do not hide target events.',
            'Use `terminal monitor` for SSH visibility while keeping `no logging console` active, and clear stale filters with `no debug condition ...` after `undebug all`.',
            'Verify EPC `Active` status, `match` direction, `linear` buffer exhaustion, and pre-encryption vs post-encryption attachment points.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'IP SLA Probe Self-Oscillation Without a Pinned /32 Host Route',
          triggerCondition:
            'A tracked primary default route (`track 10`) relies on itself to reach a remote IP SLA target such as `8.8.8.8` or `198.51.100.254` with no `/32` static pinning route.',
          behavior:
            'When `track 10` goes Down, withdrawing the primary default route forces the next SLA probe out the backup ISP, where it succeeds, restores `track 10`, and oscillates indefinitely (see Part 2).',
          remediation:
            'Install a `/32` host route pinning the IP SLA target strictly through the primary next-hop (or apply local PBR policy excluding the probe).',
          relatedProtocol: 'IP SLA / Static Routing',
        },
        {
          title: 'Dormant IP SLA Probe (`Pending trigger`) or Missing UDP 1967 Responder',
          triggerCondition:
            'An engineer configures `ip sla <id>` without `ip sla schedule`, or runs `udp-jitter` toward a peer missing `ip sla responder` or blocking `UDP 1967`.',
          behavior:
            '`show ip sla configuration` reports `Next scheduled start time: Pending trigger` with zero executions, or `show ip sla statistics` logs `Timeout`, holding dependent `track` objects Down (see Part 2).',
          remediation:
            'Add `ip sla schedule <id> life forever start-time now`, enable `ip sla responder` globally on the destination IOS-XE router, and permit `UDP 1967` plus target test ports.',
          relatedProtocol: 'IP SLA Responder',
        },
        {
          title: '`track ... state` vs. `track ... reachability` Threshold Failover',
          triggerCondition:
            'An engineer sets `threshold 50` on `ip sla 10` and attaches `track 10 ip sla 10 state` over a WAN link averaging 65 ms RTT with zero loss.',
          behavior:
            'Because `OverThreshold` causes `state` to evaluate false, `track 10` flips Down despite 100% reachability, whereas `reachability` would remain Up (see Part 2).',
          remediation:
            'Use `track <obj> ip sla <id> reachability` when only connectivity loss should trigger failover, or tune `threshold` and `delay down/up` for strict latency SLAs.',
          relatedProtocol: 'Enhanced Object Tracking',
        },
        {
          title: 'Flexible NetFlow Exporter Missing VRF, Delayed Templates, or 1800s Active Spikes',
          triggerCondition:
            'Collector resides inside `vrf MGMT` omitted from `flow exporter`, `template data timeout` exceeds collector restarts, or `cache timeout active` stays at the 1800s default.',
          behavior:
            '`show flow monitor` counts flows while zero UDP packets reach the VRF collector, collectors drop Data Sets waiting for Template IDs, or long-lived flows spike dashboards every 30 minutes (see Part 3).',
          remediation:
            'Configure `destination <ip> vrf <name>` and `source <intf>`, set `template data timeout 60` under `flow exporter`, and set `cache timeout active 60` under `flow monitor`.',
          relatedProtocol: 'Flexible NetFlow / IPFIX',
        },
        {
          title: 'RSPAN Flooding Without `remote-span` Keyword or ERSPAN MTU Fragmentation',
          triggerCondition:
            'A transit switch omits `remote-span` on the RSPAN VLAN, RSPAN crosses a Layer 3 router, or ERSPAN sends 1550+ byte GRE packets over a 1500-byte MTU core.',
          behavior:
            'Omitting `remote-span` enables CAM learning and floods mirrored frames across trunks; Layer 3 hops drop RSPAN entirely; ERSPAN frames fragment or drop unless MTU accommodates 36–40 bytes of GRE/ERSPAN overhead (see Part 4).',
          remediation:
            'Configure `vlan <id>` -> `remote-span` on every RSPAN switch, use `type erspan-source` (`no shutdown`, matching `erspan-id`) across Layer 3 hops, and raise core path MTU to >= 1550 bytes or enable ERSPAN `mtu` truncation.',
          relatedProtocol: 'RSPAN / ERSPAN',
        },
        {
          title: 'Stale `debug condition` Filter or Unfiltered `debug ip packet` CPU Exhaustion',
          triggerCondition:
            'An engineer runs unfiltered `debug ip packet` with serial `logging console` active, or forgets a stale `debug condition` while troubleshooting another VRF/interface.',
          behavior:
            'Unfiltered console debugging saturates the CPU via software-punted prints, whereas a stale `debug condition` silently suppresses valid protocol debugs and `linear` EPC stops early once full (see Part 1 and Part 5).',
          remediation:
            'Always check `show debug condition`, use `no logging console` + `logging buffered` + `debug condition`, prefer filtered EPC (`monitor capture`) for transit packets, and clean up with `undebug all` followed by `no debug condition all` (or `no debug condition interface <intf>`).',
          relatedProtocol: 'IOS-XE Debug / EPC',
        },
      ],
      keyTakeaways: [
        'Trace IP SLA outages sequentially across `show ip sla configuration`, `show ip sla statistics`, `show track`, and `/32` probe pinning routes.',
        'Separate Flexible NetFlow collection (`show flow monitor statistics`) from export delivery (`show flow exporter statistics`) and template/active timeouts.',
        'Check `remote-span` across L2 transit switches, `no shutdown` and `>= 1550` B MTU on ERSPAN, and `show debug condition` / EPC buffer status before troubleshooting live traffic.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'ipsla-track-static-cli',
      title: 'IP SLA ICMP Echo + Object Tracking for Static Route & PBR Failover',
      mode: 'Global Config',
      syntax:
        'ip sla <ID>\n icmp-echo <TARGET_IP> source-interface <INTF>\n frequency <SEC>\nip sla schedule <ID> life forever start-time now\ntrack <OBJ> ip sla <ID> reachability\nip route 0.0.0.0 0.0.0.0 <NEXT_HOP> track <OBJ>',
      purpose:
        'Monitors end-to-end reachability beyond the directly connected WAN link and fails over to a backup static route or PBR fallback upon probe timeout.',
      exampleConfig: `ip sla 10
 icmp-echo 198.51.100.254 source-interface GigabitEthernet1
 threshold 150
 timeout 1000
 frequency 5
ip sla schedule 10 life forever start-time now

track 10 ip sla 10 reachability
 delay down 10 up 15

! Host route pins probe strictly out primary Gi1
ip route 198.51.100.254 255.255.255.255 198.51.100.2
! Tracked primary default & floating backup default
ip route 0.0.0.0 0.0.0.0 198.51.100.2 track 10
ip route 0.0.0.0 0.0.0.0 203.0.113.2 250

route-map PBR_WAN permit 10
 match ip address LAN_TRAFFIC
 set ip next-hop verify-availability 198.51.100.2 10 track 10`,
      sampleOutput: `R1# show track 10
Track 10
IP SLA 10 reachability
Reachability is Up
  3 changes, last change 00:14:22
Delay up 15 secs, down 10 secs
Latest operation return code: OK
Latest RTT (millisecs) 4
Tracked by:
  STATIC-IP-ROUTING 0
  ROUTE-MAP 0`,
      annotations: [
        { token: 'ip sla schedule 10 life forever start-time now', explanation: 'Required to start the probe; without it the SLA never runs.' },
        { token: 'reachability', explanation: 'Tracks OK/OverThreshold as Up and Timeout as Down (unlike `state`, which drops on threshold breach).' },
        { token: 'delay down 10 up 15', explanation: 'Dampens rapid failover oscillation by waiting 10s before declaring Down and 15s before restoring Up.' },
        { token: 'verify-availability ... track 10', explanation: 'PBR checks `track 10` before redirecting; if Down, traffic falls back to RIB routing.' },
      ],
    },
    {
      id: 'fnf-erspan-cli',
      title: 'Flexible NetFlow & ERSPAN Capture Configuration',
      mode: 'Global Config',
      syntax:
        'flow record <REC>\n match ...\n collect ...\nflow exporter <EXP>\n destination <IP>\n export-protocol netflow-v9\nflow monitor <MON>\n record <REC>\n exporter <EXP>',
      purpose:
        'Exports custom NetFlow v9 records to an external collector and mirrors traffic over GRE (`0x88BE`) using ERSPAN.',
      exampleConfig: `flow record FNF_REC_V4
 match ipv4 protocol
 match ipv4 source address
 match ipv4 destination address
 match transport source-port
 match transport destination-port
 collect interface input
 collect counter bytes long
 collect counter packets long
 collect timestamp sys-uptime first

flow exporter FNF_EXP_COLLECTOR
 destination 10.255.10.30 vrf MGMT
 source GigabitEthernet0/0
 transport udp 2055
 export-protocol netflow-v9
 template data timeout 60

flow monitor FNF_MON_EDGE
 exporter FNF_EXP_COLLECTOR
 record FNF_REC_V4
 cache timeout active 60
 cache timeout inactive 15

interface GigabitEthernet1
 ip flow monitor FNF_MON_EDGE input

monitor session 1 type erspan-source
 source interface GigabitEthernet1 both
 destination
erspan-id 101
ip address 10.255.10.30
vrf MGMT
origin ip address 10.255.10.1
 no shutdown`,
      sampleOutput: `R1# show flow monitor FNF_MON_EDGE statistics
Cache type:                               Normal (Platform cache)
Cache size:                                10000
Current entries:                             142
Flows added:                                4891
Flows aged:                                 4749`,
      annotations: [
        { token: 'match / collect', explanation: '`match` defines unique flow key tuples; `collect` adds non-key telemetry counters and timestamps.' },
        { token: 'template data timeout 60', explanation: 'Refreshes NetFlow v9/IPFIX Template Sets every 60s so collectors always decode Data Sets.' },
        { token: 'cache timeout active 60', explanation: 'Forces long-lived flows to export interim statistics every 60 seconds.' },
        { token: 'type erspan-source', explanation: 'Encapsulates mirrored Ethernet frames in GRE (IP proto 47, `0x88BE`) toward `10.255.10.30`.' },
      ],
    },
    {
      id: 'epc-cond-debug-cli',
      title: 'Conditional Debugging & Embedded Packet Capture (EPC)',
      mode: 'Privileged EXEC',
      syntax:
        'debug condition interface <INTF>\nmonitor capture <NAME> interface <INTF> both match ipv4 any any\nmonitor capture <NAME> start',
      purpose:
        'Safely scopes live debugs to one interface and captures transit packets directly on the IOS-XE router into a `.pcap` buffer.',
      exampleConfig: `R1# terminal monitor
R1# debug condition interface GigabitEthernet1
R1# debug ip ospf adj
! --- Start EPC on GigabitEthernet1 ---
R1# monitor capture CAP_GI1 interface GigabitEthernet1 both
R1# monitor capture CAP_GI1 match ipv4 protocol 89 any any
R1# monitor capture CAP_GI1 buffer size 10
R1# monitor capture CAP_GI1 start
! ... wait for traffic ...
R1# monitor capture CAP_GI1 stop
R1# show monitor capture CAP_GI1 buffer brief
R1# monitor capture CAP_GI1 export bootflash:ospf_gi1.pcap
R1# undebug all`,
      sampleOutput: `R1# show monitor capture CAP_GI1 buffer brief
 ----------------------------------------------------------------------------
 #   size   timestamp     source             destination      dscp protocol
 ----------------------------------------------------------------------------
 0   98    0.000000   198.51.100.1    -> 224.0.0.5        CS6  OSPF
 1   98    9.984120   198.51.100.2    -> 224.0.0.5        CS6  OSPF`,
      annotations: [
        { token: 'terminal monitor', explanation: 'Enables live Syslog and debug output on the active SSH/VTY session.' },
        { token: 'debug condition interface', explanation: 'Restricts debug output across active debugs exclusively to events touching GigabitEthernet1.' },
        { token: 'monitor capture CAP_GI1 match', explanation: 'Filters captured packets inline (here IP protocol 89 OSPF) to preserve buffer space.' },
        { token: 'export bootflash:ospf_gi1.pcap', explanation: 'Writes the capture buffer to a standard PCAP file readable in Wireshark.' },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'route-maps-pbr',
      targetTitle: 'Route-Maps & Policy-Based Routing (PBR)',
      relationship: 'monitors',
      explanation:
        'PBR can bind `set ip next-hop verify-availability <ip> <seq> track <obj>` directly to an IP SLA object tracker so traffic falls back to normal RIB routing if the PBR next-hop loses end-to-end SLA reachability.',
      examScenario:
        'PBR continues blackholing traffic toward a dead ISP firewall because `verify-availability ... track` was omitted; adding IP SLA + tracking resolves silent brownouts.',
    },
    {
      targetTopicId: 'ad-route-selection',
      targetTitle: 'Administrative Distance & Route Selection',
      relationship: 'interacts-with',
      explanation:
        'Tracked static routes combine IP SLA reachability with floating Administrative Distance (`250`) so the RIB automatically selects the backup path whenever the primary SLA probe fails.',
      examScenario:
        'The primary static route disappears when `track 10` goes Down, exposing the AD 250 floating static route in `show ip route`.',
    },
    {
      targetTopicId: 'device-management',
      targetTitle: 'Device Management: SSH, SNMPv3 & Syslog',
      relationship: 'depends-on',
      explanation:
        'NetFlow/IPFIX flow timestamps and Syslog `%TRACK-6-STATE` notifications depend on accurate NTP synchronization and `terminal monitor` / `logging trap` delivery.',
      examScenario:
        'NetFlow collector graphs show skewed timestamps because NTP failed to sync on the exporter router.',
    },
  ],
  labGuide: {
    title: 'Assurance & Surgical Troubleshooting with IP SLA, Flexible NetFlow & EPC',
    estimatedMinutes: 45,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-sec-services',
    objectives: [
      'Configure an IP SLA ICMP echo probe + `track` object driving primary/backup static route and PBR `verify-availability` failover.',
      'Deploy Flexible NetFlow (`flow record`, `flow exporter`, `flow monitor`) and verify active cache flows + Template export.',
      'Capture and inspect live transit traffic on an IOS-XE interface using Embedded Packet Capture (EPC) and conditional debugging.',
    ],
    devices: [
      { name: 'R1', role: 'WAN Edge Router', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi0/0 (MGMT VRF)', 'Gi1 (Primary ISP)', 'Gi2 (Backup ISP)'] },
      { name: 'ISP-A', role: 'Primary ISP / SLA Target', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi1 (198.51.100.2)', 'Lo0 (198.51.100.254)'] },
      { name: 'NMS-1', role: 'NetFlow / ERSPAN Collector', platform: 'Linux Server', interfaces: ['eth0 (10.255.10.30/24)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Configure IP SLA & Tracked Static Route',
        instruction:
          'Create `ip sla 10` pinging `198.51.100.254`, schedule it (`life forever start-time now`), bind `track 10 ip sla 10 reachability`, pin the `/32` host route, and configure tracked primary (`AD 1`) + floating backup (`AD 250`) default routes.',
        cliHint: 'ip sla schedule 10 life forever start-time now',
        verificationCommand: 'show track 10',
        expectedResult: '`Reachability is Up` and `show ip route 0.0.0.0` points to `198.51.100.2`.',
      },
      {
        stepNumber: 2,
        title: 'Trigger & Verify Brownout Failover',
        instruction:
          'Shut down `Lo0` on `ISP-A` (leaving the physical Gi1 link Up) and observe `track 10` transitioning to Down and R1 failing over to `203.0.113.2`.',
        verificationCommand: 'show ip route 0.0.0.0',
        expectedResult: 'Default route switches to `203.0.113.2` with distance 250 without Gi1 going down.',
      },
      {
        stepNumber: 3,
        title: 'Enable Flexible NetFlow Monitor',
        instruction:
          'Define `FNF_REC_V4`, `FNF_EXP_COLLECTOR` pointing to `10.255.10.30` UDP 2055 (`vrf MGMT`, `template data timeout 60`), and apply `FNF_MON_EDGE` inbound on `Gi1`.',
        verificationCommand: 'show flow monitor FNF_MON_EDGE cache',
        expectedResult: 'Active flow entries list source/destination IPs, ports, byte counts, and packet counts.',
      },
      {
        stepNumber: 4,
        title: 'Capture Transit Packets with EPC',
        instruction:
          'Configure `monitor capture CAP_GI1` on `Gi1`, start the capture while generating test traffic, stop it, and inspect the brief buffer.',
        verificationCommand: 'show monitor capture CAP_GI1 buffer brief',
        expectedResult: 'Captured packet summary displays timestamps, source/destination IPs, and protocols.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: '`track 10` remains permanently in `Down` state immediately after creation, and `show ip sla statistics` shows 0 successes and 0 failures.',
        rootCause: 'The `ip sla schedule 10 life forever start-time now` command was omitted, so the probe was defined but never started.',
        fix: 'Run `ip sla schedule 10 life forever start-time now` in global configuration mode.',
      },
      {
        symptom: 'Flexible NetFlow shows `Flows added` incrementing, yet `NMS-1` receives zero NetFlow v9 UDP 2055 packets.',
        rootCause: 'The `flow exporter` lacked `vrf MGMT` on `destination 10.255.10.30`, causing R1 to look up the collector in the global routing table instead of the management VRF.',
        fix: 'Configure `destination 10.255.10.30 vrf MGMT` and `source GigabitEthernet0/0` inside `flow exporter FNF_EXP_COLLECTOR`.',
      },
    ],
  },
};
