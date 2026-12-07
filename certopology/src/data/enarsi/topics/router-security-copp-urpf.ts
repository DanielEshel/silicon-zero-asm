import type { Topic } from '@/types/curriculum';

export const routerSecurityCoppUrpfTopic: Topic = {
  id: 'router-security-copp-urpf',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d3',
  blueprintCode: '3.2',
  title: 'Router Security: uRPF, CoPP & ACLs',
  subtitle: 'Router Planes & Punt Path, IPv4/IPv6 & Time-Based ACLs, uRPF Anti-Spoofing, CoPP MQC & Routing Auth',
  summary:
    'Hardening Cisco IOS-XE routers across the data, control, and management planes using standard, extended, IPv6, time-based, and object-group ACLs, Strict and Loose uRPF anti-spoofing, Modular QoS CLI Control Plane Policing (CoPP), OSPF/EIGRP/BGP cryptographic authentication, and BGP GTSM.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 75,
  protocolTags: ['Security', 'Routing', 'OSPF', 'BGP'],
  rfcReferences: [
    'RFC 3704 (uRPF / BCP 84)',
    'RFC 5709 (OSPFv2 HMAC-SHA)',
    'RFC 2385 / RFC 5925 (BGP MD5/TCP-AO)',
    'RFC 5082 (GTSM)',
    'RFC 791 / RFC 9293 (IPv4 & TCP)',
    'RFC 4861 / RFC 8200 (IPv6 ND & Header)',
    'RFC 7166 (OSPFv3 Auth Trailer)',
    'RFC 7868 (EIGRP Auth TLV)',
  ],
  officialDocs: [
    {
      title: 'Unicast Reverse Path Forwarding Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_data_urpf/configuration/xe-17/',
      note: 'Covers Strict (`rx`) vs Loose (`any`), `allow-default`, `allow-self-ping`, and exception ACLs.',
    },
    {
      title: 'Cisco IOS XE 17 Configuration Guides Hub (Security & CoPP)',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ship/xe-17/config-guide-books.html',
      note: 'Platform QoS/Security guides detailing Control Plane Policing (CoPP) MQC class-maps and policers.',
    },
    {
      title: 'RFC 3704 — Ingress Filtering for Multihomed Networks (BCP 84 / uRPF)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc3704',
    },
    {
      title: 'RFC 5709 — OSPFv2 HMAC-SHA Cryptographic Authentication',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc5709',
    },
    {
      title: 'RFC 5082 — Generalized TTL Security Mechanism (GTSM)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc5082',
    },
    {
      title: 'RFC 5925 — The TCP Authentication Option (TCP-AO)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc5925',
    },
    {
      title: 'RFC 7166 — Supporting Authentication Trailer for OSPFv3',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7166',
    },
    {
      title: 'RFC 7868 — Cisco’s Enhanced Interior Gateway Routing Protocol (EIGRP)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7868',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Stub Customer / Spoofing Host',
      roleInDomain:
        'Originates legitimate stub traffic (and DHCP `0.0.0.0` requests) or forged-source DDoS/ICMP floods toward the router edge.',
      protocolExchange:
        'Ingress packets undergo CEF uRPF source validation at the router edge before reaching forwarding or control-plane punt queues.',
      failureImpact:
        'Legitimate DHCPDISCOVER (`0.0.0.0`) drops under Strict uRPF unless permitted by an exception ACL.',
    },
    {
      equipmentType: 'IOS-XE Edge Router (uRPF + CoPP Enforcer)',
      roleInDomain:
        'Separates hardware CEF fast-path transit from CPU-punted control traffic via MQC CoPP policies and enforces ingress uRPF.',
      protocolExchange:
        'Evaluates `ip verify unicast source reachable-via` in CEF and polices punted BGP/OSPF/SSH/ICMP traffic under `control-plane`.',
      failureImpact:
        'Policing `class-default` aggressively without matching ARP/NDP/routing breaks neighbor adjacencies.',
    },
    {
      equipmentType: 'Multi-Homed ISP Peers (ISP-A & ISP-B)',
      roleInDomain:
        'Exchange asymmetric eBGP Internet traffic secured with BGP MD5/TCP-AO and GTSM (`ttl-security hops`).',
      protocolExchange:
        'Peers TCP/179 eBGP with TCP Option 19 MD5 and TTL=255 GTSM enforcement.',
      failureImpact:
        'Applying Strict uRPF (`rx`) on asymmetric multi-homed links drops valid return traffic arriving from the secondary ISP.',
    },
  ],
  prerequisites: ['bgp-advanced', 'ospf-advanced', 'route-maps-pbr'],
  relatedTopicIds: ['device-access-aaa', 'device-management', 'bgp-advanced', 'ospf-advanced'],
  sections: [
    {
      id: 'router-security-copp-urpf-s1',
      heading: 'Router Planes & IOS-XE Punt Architecture',
      summary:
        'Separate the router data, control, and management planes and trace how hardware CEF transit forwarding diverges from the CPU punt pipeline.',
      content: [
        'Every hardening feature on a Cisco IOS-XE router protects a specific operational plane or the boundary between them. This part distinguishes the data, control, and management planes and explains how Cisco Express Forwarding (CEF) handles transit packets in hardware while punting router-destined and exception frames to the Route Processor CPU.',
      ],
      lessons: [
        {
          id: 'router-security-copp-urpf-s1-l1',
          heading: 'Data Plane, Control Plane & Management Plane Separation',
          summary: 'Contrast the responsibilities, forwarding engines, and security controls of each router plane.',
          content: [
            'Modern routers divide packet handling into three logical planes so transit traffic forwarding remains fast even while routing protocols converge or administrators manage the device. Identifying which plane a packet targets clarifies why different hardening tools sit at different points in the architecture.',
            'The data plane switches customer transit packets from ingress interface to egress interface using hardware ASICs and CEF tables (`FIB` and adjacency entries) without interrupting the Route Processor CPU. The control plane runs on the CPU to compute routing topologies (`BGP`, `OSPF`, `EIGRP`), resolve neighbors (`ARP`, `NDP`), and program the `FIB`, while the management plane handles administrative sessions (`SSH`, `SNMP`, `TACACS+`, `NTP`, `Syslog`) terminating on the device.',
            'Each plane relies on distinct safeguards: ingress and egress ACLs (Part 2) alongside uRPF (Part 3) filter packets on the data plane before forwarding or punting, Control Plane Policing (Part 4) limits the rate of packets delivered to the CPU, and cryptographic authentication with GTSM (Part 5) validates routing neighbors inside the control plane.',
          ],
          comparisonTable: {
            headers: ['Router Plane', 'Primary Function', 'Processing Path', 'Representative Traffic', 'Primary Hardening Controls'],
            rows: [
              ['Data Plane', 'High-speed transit packet forwarding interface to interface', 'Hardware ASIC / CEF fast path', 'User IPv4/IPv6 flows, transit TCP/UDP', 'Interface ACLs (`Part 2`), uRPF (`Part 3`)'],
              ['Control Plane', 'Topology computation, neighbor state, and FIB programming', 'Route Processor CPU via punt queues', '`BGP`, `OSPF`, `EIGRP`, `BFD`, `ARP`/`NDP`', 'CoPP (`Part 4`), routing auth & GTSM (`Part 5`)'],
              ['Management Plane', 'Device administration, telemetry, and clock sync', 'Route Processor CPU via punt queues', '`SSH`, `TACACS+`, `SNMP`, `NTP`, `Syslog`', 'VTY ACLs (`Part 2`), CoPP (`Part 4`)'],
            ],
          },
          keyTakeaways: [
            'Data-plane packets traverse hardware CEF ASICs interface to interface without touching the Route Processor CPU.',
            'Both control-plane routing traffic and management-plane administrative sessions terminate on the Route Processor CPU.',
            'Complete router security layers ingress data-plane filtering (ACLs, uRPF) with CPU punt policing (CoPP) and neighbor authentication.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s1-l2',
          heading: 'CEF Fast-Path Forwarding vs. the CPU Punt Pipeline',
          summary: 'Follow how IOS-XE separates normal CEF transit traffic from for-us and exception packets sent up the CPU punt path.',
          content: [
            'Because the Route Processor CPU has far lower packet-per-second capacity than forwarding ASICs, IOS-XE processes packets through a hardware-first pipeline. Normal transit flows resolve in CEF and leave out an egress interface immediately without entering CPU queues.',
            'Only two traffic categories enter the punt path toward the CPU: packets addressed directly to a router IP or control multicast group (such as `224.0.0.5`, `224.0.0.10`, or local loopbacks for `BGP` and `SSH`), and exception packets that hardware cannot complete alone. Common exceptions include `TTL <= 1` expirations, IP packets carrying IP Options, `ARP` or `IPv6` Neighbor Discovery frames, `ICMP` unreachables, and CEF glean events for unresolved next hops.',
            'This separation creates a specific attack vector: high-rate transit floods pass through hardware without slowing the CPU, whereas floods of spoofed `TTL = 1` packets, IP Options frames, or forged `SYN` packets addressed to a router interface force continuous punting. CoPP (Part 4) sits directly ahead of the CPU punt queues to protect control-plane stability.',
          ],
          sequence: [
            {
              label: 'Ingress Interface & Input ACL',
              detail: 'Packet arrives on an interface and undergoes inbound Layer 3/Layer 4 ACL inspection (Part 2) before forwarding checks.',
            },
            {
              label: 'uRPF Source Validation (CEF)',
              detail: 'If enabled, CEF extracts the `Source IP` and verifies reverse reachability against the FIB (Part 3), dropping spoofed sources early.',
            },
            {
              label: 'CEF Destination Lookup',
              detail: 'Hardware searches the CEF FIB for the `Destination IP` to determine whether the packet transits onward or belongs to the router.',
            },
            {
              label: 'Hardware Transit vs. Punt Classifier',
              detail: 'Valid transit packets rewrite L2 headers and exit via hardware fast path; for-us packets and `TTL <= 1` or IP Options exceptions punt upward.',
            },
            {
              label: 'CoPP MQC Queue & CPU',
              detail: 'Punted packets pass through the `control-plane` MQC policy (Part 4) so rate limits drop floods before they starve Route Processor CPU cycles.',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'CoPP Governs Punted Traffic, Not Transit Data Flows',
            body: 'Control Plane Policing (Part 4) evaluates only packets punted or destined to the Route Processor CPU. Normal transit traffic forwarded interface to interface in CEF hardware bypasses CoPP completely.',
          },
          keyTakeaways: [
            'CEF fast-path forwarding keeps normal transit traffic off the Route Processor CPU and outside CoPP evaluation.',
            'Packets addressed to router IPs or triggering exceptions (`TTL <= 1`, IP Options, `ARP`/`NDP`, glean) enter the CPU punt pipeline.',
            'Ingress ACLs and uRPF drop unauthorized traffic before it reaches forwarding or punt queues, while CoPP rate-limits remaining punts.',
          ],
        },
      ],
      keyTakeaways: [
        'Routers separate hardware data-plane transit forwarding from CPU-processed control and management planes.',
        'Only for-us packets (routing protocols, management sessions) and exception frames (`TTL <= 1`, IP Options, `ARP`/`NDP`, glean) punt to the CPU.',
        'ACLs (`Part 2`) and uRPF (`Part 3`) filter at ingress interfaces, whereas CoPP (`Part 4`) protects the CPU punt boundary.',
        'Routing authentication and GTSM (`Part 5`) validate peer legitimacy inside the control plane.',
      ],
      equipmentDiagram: {
        id: 'eq-copp-urpf-edge',
        title: 'Edge Router uRPF Anti-Spoofing & CoPP Protection Topology',
        caption: 'Strict uRPF (`rx`, Part 3) guards single-homed stub edges; Loose uRPF (`any`, Part 3) permits asymmetric ISP return flows; CoPP (Part 4) protects CPU punt queues for eBGP and OSPF alongside protocol auth (Part 5).',
        nodes: [
          { id: 'stub', label: 'Stub Client / Spoofer', role: 'Strict uRPF (rx) + DHCP Bypass', x: 14, y: 50, tone: 'rose' },
          { id: 'r1', label: 'IOS-XE Edge (R1)', role: 'CEF uRPF + CoPP MQC', x: 46, y: 50, tone: 'blue' },
          { id: 'isps', label: 'ISP-A / ISP-B', role: 'Loose uRPF (any) + BGP MD5/GTSM', x: 84, y: 26, tone: 'amber' },
          { id: 'r2', label: 'Core OSPF (R2)', role: 'OSPFv2 HMAC-SHA-256', x: 84, y: 74, tone: 'emerald' },
        ],
        links: [
          { fromId: 'stub', toId: 'r1', label: 'Ingress uRPF Strict (rx)', protocol: 'CEF + ACL', bidirectional: true },
          { fromId: 'r1', toId: 'isps', label: 'Asymmetric eBGP (Loose any + GTSM)', protocol: 'TCP/179 MD5', bidirectional: true },
          { fromId: 'r1', toId: 'r2', label: 'IP Proto 89 (CoPP Class 1)', protocol: 'OSPFv2 SHA-256', bidirectional: true },
        ],
      },
    },
    {
      id: 'router-security-copp-urpf-s2',
      heading: 'Access Control Lists: IPv4, IPv6, Time-Based & Object-Groups',
      summary:
        'Filter transit and management flows with standard, extended, named, IPv6, time-based, and object-group ACLs mapped directly to IPv4, TCP, UDP, and IPv6 headers.',
      content: [
        'Access Control Lists (ACLs) perform stateless packet filtering at Layer 3 and Layer 4 across router interfaces, VTY lines, and CoPP class-maps (Part 4). This part maps ACL matching rules directly to IPv4, TCP, UDP, and IPv6 header fields and covers `established`, implicit IPv6 Neighbor Discovery permits, `time-range` scheduling, and object-groups.',
      ],
      lessons: [
        {
          id: 'router-security-copp-urpf-s2-l1',
          heading: 'Standard, Extended & Named IPv4 ACLs: Evaluation & Placement',
          summary: 'Contrast standard and extended IPv4 ACL inspection fields, sequential top-down matching, implicit deny, and placement strategy.',
          content: [
            'IPv4 ACLs evaluate packets sequentially from lowest sequence number upward (`10`, `20`, `30` by default for named ACLs) and stop immediately on the first matching entry. Any packet reaching the end of an interface-bound ACL hits an invisible implicit `deny any` entry and is dropped immediately.',
            'Standard ACLs (`1`–`99`, `1300`–`1999`, or `ip access-list standard`) inspect only the 32-bit `Source IPv4 Address` (`Bytes 12–15`). Because a standard ACL cannot distinguish destinations or protocols, place it as close to the destination as possible so filtering does not block unrelated traffic toward other subnets.',
            'Extended ACLs (`100`–`199`, `2000`–`2699`, or `ip access-list extended`) inspect source and destination IP addresses, IP `Protocol` (`Byte 9`), `DSCP`, and Layer 4 TCP/UDP ports or flags. Place extended ACLs as close to the source as possible to discard unauthorized flows before they consume core or WAN bandwidth. Interface filtering uses `ip access-group <name|num> {in | out}`, while VTY management access uses `access-class <name|num> {in | out} [vrf-also]`.',
          ],
          comparisonTable: {
            headers: ['ACL Type', 'CLI Syntax & Range', 'Inspected Header Fields', 'Optimal Placement', 'Primary Attachment'],
            rows: [
              ['Standard IPv4', '`1–99`, `1300–1999`, or `ip access-list standard <NAME>`', 'IPv4 `Source IP` (`Bytes 12–15`) only', 'Close to destination', 'VTY `access-class`, NAT, route matching, legacy filters'],
              ['Extended IPv4', '`100–199`, `2000–2699`, or `ip access-list extended <NAME>`', 'Source/Dest IP, `Protocol`, `DSCP`, L4 ports, `established`', 'Close to source', '`ip access-group <NAME> in|out`, CoPP, PBR'],
            ],
          },
          keyTakeaways: [
            'ACLs evaluate rules top-down, stop at the first match, and append an invisible implicit `deny any`.',
            'Standard ACLs inspect only the Source IPv4 address and belong close to the destination; extended ACLs belong close to the source.',
            'Interface IPv4 packet filtering uses `ip access-group <name> {in | out}`, whereas VTY line filtering uses `access-class`.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s2-l2',
          heading: 'IPv4, TCP & UDP Header Fields Matched by Extended ACLs',
          summary: 'Inspect every IPv4, TCP, and UDP wire field evaluated by extended ACLs, including IHL offset calculation and the TCP established flag check.',
          content: [
            'When an extended ACL inspects an IPv4 packet (`RFC 791`), it reads `Source IPv4 Address` (`Bytes 12–15`), `Destination IPv4 Address` (`Bytes 16–19`), `DSCP` (`Byte 1`), fragment flags (`Bytes 6–7`), and `Protocol` (`Byte 9`: `1` ICMP, `6` TCP, `17` UDP, `47` GRE, `88` EIGRP, `89` OSPF). The 4-bit `IHL` field (`Byte 0, bits 4–7`) tells the router how many 32-bit words the IPv4 header occupies (`IHL * 4` bytes) so it can locate the Layer 4 header.',
            'For `TCP` (`Protocol 6`, `RFC 9293`) and `UDP` (`Protocol 17`, `RFC 768`), extended ACLs match `Source Port` (`Bytes 0–1`) and `Destination Port` (`Bytes 2–3`) using `eq`, `neq`, `gt`, `lt`, or `range` operators. Non-initial IP fragments (`Fragment Offset > 0`) carry no Layer 4 port header, matching only Layer 3 rules or an explicit `fragments` ACE.',
            'Adding the `established` keyword to a TCP rule inspects Control Flags (`Byte 13`) and matches segments with `ACK = 1` (`bit 3`, `0x10`) or `RST = 1` (`bit 5`, `0x04`). Placing `permit tcp any any established` inbound permits return replies for internally initiated TCP sessions while rejecting unsolicited inbound `SYN`-only (`SYN = 1, ACK = 0`) connection attempts.',
          ],
          headerDiagrams: [
            {
              id: 'sec-ipv4-acl-header',
              title: 'IPv4 Packet Header Matched by Extended ACLs (20 Bytes Base)',
              subtitle: 'RFC 791 / RFC 2474 / RFC 3168 fields evaluated by standard and extended IPv4 ACLs',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 Header (20 B base)',
              ],
              totalOverheadBytes: '20 bytes (base header without options; up to 60 bytes with IP Options)',
              fields: [
                {
                  name: 'Version',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 0–3',
                  valueExample: '4',
                  description: 'IP protocol version (`4`). Packets with other version values are discarded before IPv4 ACL processing.',
                  colorTone: 'zinc',
                },
                {
                  name: 'IHL',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 4–7',
                  valueExample: '5 (20 bytes)',
                  description: 'Internet Header Length in 32-bit words (`5` to `15`). Tells the ACL engine where the TCP/UDP header starts (`IHL * 4` bytes).',
                  colorTone: 'blue',
                },
                {
                  name: 'DSCP',
                  bits: '6 bits',
                  offset: 'Byte 1, bits 0–5',
                  valueExample: '46 (EF)',
                  description: 'Differentiated Services Code Point (`0`–`63`). Matched by extended ACL `dscp` rules (upper 3 bits matched by `precedence`).',
                  colorTone: 'amber',
                },
                {
                  name: 'ECN',
                  bits: '2 bits',
                  offset: 'Byte 1, bits 6–7',
                  valueExample: '0 (Not-ECT)',
                  description: 'Explicit Congestion Notification bits (`RFC 3168`). Evaluated only if legacy `tos` matching is configured.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Total Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '60',
                  description: 'Total IPv4 datagram size in bytes (`20`–`65535`). Indicates packet payload bounds.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Identification',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x1B4C',
                  description: 'Sender-assigned datagram identifier shared by all fragments of an original IPv4 packet.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: Reserved',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 0',
                  valueExample: '0',
                  description: 'Must be zero (`RFC 791`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: DF',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 1',
                  valueExample: '1',
                  description: 'Don’t Fragment flag (`1` forbids intermediate routers from fragmenting the packet).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: MF',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 2',
                  valueExample: '0',
                  description: 'More Fragments flag (`1` on all fragments except the last; `0` on unfragmented or final fragment packets).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Fragment Offset',
                  bits: '13 bits',
                  offset: 'Bytes 6–7 (bits 3–15)',
                  valueExample: '0 (Initial / Unfragmented)',
                  description: 'Position in 8-byte blocks. Non-zero values lack L4 TCP/UDP headers and match only L3 rules or the `fragments` ACL keyword.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Time to Live (TTL)',
                  bits: '8 bits',
                  offset: 'Byte 8',
                  valueExample: '64',
                  description: 'Hop counter decremented by `1` per routed hop; packets arriving with `TTL <= 1` punt to CPU (Part 1) and are checked by GTSM (Part 5).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Protocol',
                  bits: '8 bits',
                  offset: 'Byte 9',
                  valueExample: '6 (TCP)',
                  description: 'Upper-layer protocol (`1` ICMP, `6` TCP, `17` UDP, `47` GRE, `88` EIGRP, `89` OSPF). Matched by extended ACL protocol selectors.',
                  colorTone: 'blue',
                },
                {
                  name: 'Header Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '0x9F21',
                  description: 'IPv4 header-only checksum verified at ingress before forwarding.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Source IPv4 Address',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '10.10.20.5',
                  description: 'Sender IPv4 address. The sole field matched by standard ACLs, first address pair in extended ACLs, and lookup key for uRPF (Part 3).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Destination IPv4 Address',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '198.51.100.10',
                  description: 'Target IPv4 address. Second address/wildcard pair in extended ACLs and normal CEF forwarding key.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'sec-tcp-acl-header',
              title: 'TCP Segment Header Matched by Extended ACLs (20 Bytes Base)',
              subtitle: 'RFC 9293 fields evaluated by TCP port operators and the stateless established keyword',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP Base Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes (base header without TCP options; up to 60 bytes with options)',
              fields: [
                {
                  name: 'Source Port',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '52314',
                  description: 'Sender TCP port (`0`–`65535`). Evaluated by extended ACL source port operators (`eq`, `neq`, `gt`, `lt`, `range`).',
                  colorTone: 'violet',
                },
                {
                  name: 'Destination Port',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '443 (HTTPS)',
                  description: 'Target TCP port (`0`–`65535`), such as `22` (`SSH`), `179` (`BGP`), `49` (`TACACS+`), or `443` (`HTTPS`).',
                  colorTone: 'violet',
                },
                {
                  name: 'Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x4C109822',
                  description: 'TCP byte-stream sequence number; not inspected by stateless ACLs.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Acknowledgment Number',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0x12004A11',
                  description: 'Next expected peer sequence byte when `ACK = 1`; not tracked by stateless ACLs.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Data Offset',
                  bits: '4 bits',
                  offset: 'Byte 12, bits 0–3',
                  valueExample: '5 (20 bytes)',
                  description: 'TCP header size in 32-bit words (`5` = 20 B base; `10` = 40 B with TCP Option 19 MD5 in Part 5).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved',
                  bits: '4 bits',
                  offset: 'Byte 12, bits 4–7',
                  valueExample: '0',
                  description: 'Reserved bits set to zero (`RFC 9293`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: CWR',
                  bits: '1 bit',
                  offset: 'Byte 13, bit 0',
                  valueExample: '0',
                  description: 'Congestion Window Reduced (`RFC 3168` ECN notification).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: ECE',
                  bits: '1 bit',
                  offset: 'Byte 13, bit 1',
                  valueExample: '0',
                  description: 'ECN-Echo congestion indication bit.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: URG',
                  bits: '1 bit',
                  offset: 'Byte 13, bit 2',
                  valueExample: '0',
                  description: 'Urgent Pointer significant flag; matchable with `match-all +urg`.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: ACK',
                  bits: '1 bit',
                  offset: 'Byte 13, bit 3',
                  valueExample: '1',
                  description: 'Acknowledgment flag (`0x10`). Extended ACL `established` permits any TCP segment where `ACK = 1` or `RST = 1`.',
                  colorTone: 'amber',
                },
                {
                  name: 'Flag: PSH',
                  bits: '1 bit',
                  offset: 'Byte 13, bit 4',
                  valueExample: '1',
                  description: 'Push flag requesting immediate delivery to receiving application.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: RST',
                  bits: '1 bit',
                  offset: 'Byte 13, bit 5',
                  valueExample: '0',
                  description: 'Reset flag (`0x04`). Also satisfies the extended ACL `established` match alongside `ACK = 1`.',
                  colorTone: 'amber',
                },
                {
                  name: 'Flag: SYN',
                  bits: '1 bit',
                  offset: 'Byte 13, bit 6',
                  valueExample: '0',
                  description: 'Synchronize flag (`0x02`). Initial connection requests have `SYN = 1, ACK = 0` and therefore fail `established`.',
                  colorTone: 'rose',
                },
                {
                  name: 'Flag: FIN',
                  bits: '1 bit',
                  offset: 'Byte 13, bit 7',
                  valueExample: '0',
                  description: 'Finish flag (`0x01`) closing a TCP direction.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Window',
                  bits: '16 bits',
                  offset: 'Bytes 14–15',
                  valueExample: '65535',
                  description: 'Advertised receive buffer size in bytes (scaled by Window Scale option).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0xA412',
                  description: 'Covers pseudo-header (Src/Dst IP, Proto `6`, TCP Length), TCP header, options, and payload.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Urgent Pointer',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '0',
                  description: 'Offset from sequence number to end of urgent data when `URG = 1`.',
                  colorTone: 'zinc',
                },
              ],
            },
            {
              id: 'sec-udp-acl-header',
              title: 'UDP Datagram Header Matched by Extended ACLs (8 Bytes)',
              subtitle: 'RFC 768 fixed 8-byte transport header evaluated by extended ACL port operators',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 17) or IPv6 (Next Header 17)',
                'UDP Header (8 B)',
              ],
              totalOverheadBytes: '8 bytes',
              fields: [
                {
                  name: 'Source Port',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '54120',
                  description: 'Sender UDP port (`0`–`65535`). Matched by ACL source port clauses (such as `bootpc` port `68` in Part 3).',
                  colorTone: 'violet',
                },
                {
                  name: 'Destination Port',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '123 (NTP)',
                  description: 'Target UDP service port (`0`–`65535`), such as `53` (`DNS`), `123` (`NTP`), `161` (`SNMP`), or `514` (`Syslog`).',
                  colorTone: 'violet',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '56',
                  description: 'Total length in bytes of the UDP header (`8` B) plus UDP payload; minimum legal value is `8`.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 6–7',
                  valueExample: '0x3E19',
                  description: 'Covers IPv4/IPv6 pseudo-header, UDP header, and payload; optional (`0`) in IPv4 but mandatory in IPv6.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'ACL established Is Stateless and TCP-Only',
            body: 'The `established` keyword inspects only whether TCP `ACK = 1` or `RST = 1` (`Byte 13`) without maintaining a stateful session table, so forged `ACK`-flagged probe packets still match. It cannot be used on `UDP` rules because UDP has no control flag bits.',
          },
          keyTakeaways: [
            'Extended ACLs read IPv4 `IHL` (`Byte 0`) to jump to Layer 4 and `Protocol` (`Byte 9`) to interpret TCP or UDP ports.',
            'TCP `established` matches segments with `ACK = 1` or `RST = 1` (`Byte 13`), blocking unsolicited `SYN`-only connections.',
            'UDP provides only an 8-byte header (`Source Port`, `Destination Port`, `Length`, `Checksum`) with no state flags.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s2-l3',
          heading: 'IPv6 Access Lists & Implicit Neighbor Discovery Permits',
          summary: 'Apply named IPv6 ACLs with ipv6 traffic-filter and preserve Neighbor Solicitation and Advertisement resolution.',
          content: [
            'Cisco IOS-XE IPv6 ACLs (`ipv6 access-list <NAME>`) are always named rather than numbered and inherently support extended criteria (`Source IPv6`, `Destination IPv6`, `Next Header`, L4 ports, `dscp`, and `flow-label`). Unlike IPv4’s `ip access-group`, IPv6 binds ACLs to interfaces via `ipv6 traffic-filter <NAME> {in | out}` and to VTY lines via `ipv6 access-class`.',
            'Because IPv6 replaces Layer 2 `ARP` with Layer 3 `ICMPv6` Neighbor Discovery (`Next Header 58`, RFC 4861), applying a restrictive IPv6 ACL without ICMPv6 rules would break L3-to-MAC address resolution. To prevent accidental outages, IOS-XE automatically appends `permit icmp any any nd-na` (Type `136`) and `permit icmp any any nd-ns` (Type `135`) directly above the trailing `deny ipv6 any any`.',
            'Two operational caveats govern these implicit permits. First, Router Solicitation (`router-solicitation`) and Router Advertisement (`router-advertisement`) messages are not implicitly permitted and require explicit rules when SLAAC or router discovery is needed. Second, adding an explicit `deny ipv6 any any` or `deny icmp any any` at the end of an IPv6 ACL executes before the hidden lines and drops `nd-na`/`nd-ns` unless permitted explicitly above it.',
          ],
          headerDiagrams: [
            {
              id: 'sec-ipv6-acl-header',
              title: 'IPv6 Base Header Fields Inspected by IPv6 ACLs & uRPF (40 Bytes)',
              subtitle: 'RFC 8200 fixed 40-byte IPv6 header preceding extension headers and Layer 4 protocols',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 Base Header (40 B)',
              ],
              totalOverheadBytes: '40 bytes (fixed base header; extension headers follow when present)',
              fields: [
                {
                  name: 'Version',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 0–3',
                  valueExample: '6',
                  description: 'IP version (`6` for IPv6).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Traffic Class',
                  bits: '8 bits',
                  offset: 'Bytes 0–1, bits 4–11',
                  valueExample: '0xB8 (DSCP 46 EF)',
                  description: 'Upper 6 bits carry `DSCP` (matched by `dscp` keyword); lower 2 bits carry `ECN`.',
                  colorTone: 'amber',
                },
                {
                  name: 'Flow Label',
                  bits: '20 bits',
                  offset: 'Bytes 0–3, bits 12–31',
                  valueExample: '0x1A2B3',
                  description: 'Per-flow identifier matchable via `flow-label` inside IPv6 ACL entries.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Payload Length',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '32',
                  description: 'Size in bytes of everything after the 40-byte IPv6 base header, including extension headers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Next Header',
                  bits: '8 bits',
                  offset: 'Byte 6',
                  valueExample: '58 (ICMPv6)',
                  description: 'Identifies first extension header or upper-layer protocol (`6` TCP, `17` UDP, `58` ICMPv6 for ND, `89` OSPFv3, `50`/`51` ESP/AH).',
                  colorTone: 'blue',
                },
                {
                  name: 'Hop Limit',
                  bits: '8 bits',
                  offset: 'Byte 7',
                  valueExample: '255 (NDP / GTSM)',
                  description: 'Decremented by `1` per hop (replaces IPv4 `TTL`). NDP mandates `255`; BGP GTSM checks `>= 255 - hops` (Part 5).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Source Address',
                  bits: '128 bits',
                  offset: 'Bytes 8–23',
                  valueExample: '2001:DB8:1::10',
                  description: 'Originating IPv6 address evaluated by IPv6 ACLs and IPv6 uRPF (`ipv6 verify unicast source`, Part 3).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Destination Address',
                  bits: '128 bits',
                  offset: 'Bytes 24–39',
                  valueExample: 'FF02::1:FF00:1',
                  description: 'Target IPv6 unicast or multicast address evaluated by IPv6 ACLs and CEF forwarding.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Binding Syntax & Explicit Deny Override in IPv6 ACLs',
            body: 'Always apply IPv6 interface ACLs with `ipv6 traffic-filter <NAME> in|out` rather than `ip access-group`. If you add an explicit `deny ipv6 any any` for hit-count logging, you must add `permit icmp any any nd-na` and `permit icmp any any nd-ns` above it or Neighbor Discovery fails.',
          },
          keyTakeaways: [
            'IPv6 ACLs bind to interfaces via `ipv6 traffic-filter <NAME> {in | out}` and use `ipv6 access-list <NAME>` syntax.',
            'IOS-XE implicitly inserts `permit icmp any any nd-na` and `permit icmp any any nd-ns` before the trailing `deny ipv6 any any`.',
            'Explicit `deny ipv6 any any` entries override the hidden Neighbor Discovery permits unless `nd-na` and `nd-ns` are permitted explicitly.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s2-l4',
          heading: 'Time-Based ACLs & Object-Groups',
          summary: 'Schedule ACL enforcement windows using time-range with NTP sync, and simplify rule sets with network and service object-groups.',
          content: [
            'Time-based ACLs attach a `time-range <NAME>` schedule to individual extended ACEs (`permit tcp ... eq 22 time-range MAINT_WINDOW`). Inside `time-range` configuration mode, administrators combine `periodic` intervals (such as `weekdays 08:00 to 18:00` or `weekend 02:00 to 06:00`) with optional `absolute start ... end ...` timestamps; an ACE evaluates only while its `time-range` is `active`.',
            'Operators verify operational state using `show time-range [<NAME>]` (reporting `active` or `inactive`) and `show access-lists` (displaying `(active)` or `(inactive)` beside each scheduled ACE). Because `time-range` relies on the router’s software clock (`show clock`), authenticated NTP synchronization and accurate `clock timezone` / `clock summer-time` settings are prerequisites for consistent schedule enforcement.',
            'Object-groups reduce ACL sprawl by abstracting address sets into `object-group network <NAME>` (`host`, `<network> <subnet-mask>`, or `range`) and protocol/port sets into `object-group service <NAME>` (`tcp`, `udp`, `tcp-udp`, or `icmp`). An extended ACE then references `permit object-group <SVC> object-group <SRC> object-group <DST>`, allowing one object edit to update dozens of interface or CoPP rules consistently.',
          ],
          comparisonTable: {
            headers: ['Construct', 'Key CLI Syntax', 'Primary Operational Benefit', 'Verification Command'],
            rows: [
              ['Time-Based ACL', '`time-range <NAME>` (`periodic` / `absolute`) + ACE `time-range <NAME>`', 'Activates specific ACEs only during business or maintenance hours', '`show time-range` / `show access-lists`'],
              ['Network Object-Group', '`object-group network <NAME>` (`host`, subnet, `group-object`)', 'Consolidates multiple hosts or subnets into one ACL operand', '`show object-group <NAME>`'],
              ['Service Object-Group', '`object-group service <NAME>` (`tcp`/`udp`/`icmp` ports)', 'Bundles multiple L4 ports and protocols across a single ACE', '`show object-group <NAME>`'],
            ],
          },
          keyTakeaways: [
            'Scheduled ACEs depend on the router’s local NTP-synchronized clock and timezone; verify status with `show time-range`.',
            'When a `time-range` is `inactive`, the ACE is skipped and evaluation continues down the ACL to later rules or implicit `deny`.',
            '`object-group network` and `object-group service` eliminate repetitive ACE expansion and simplify ongoing maintenance.',
          ],
        },
      ],
      keyTakeaways: [
        'Place standard ACLs (source IP only) near destinations and extended ACLs (L3/L4 header fields) near sources.',
        'Extended ACLs use IPv4 `IHL` and `Protocol` to match TCP/UDP ports and TCP `ACK`/`RST` (`established`) bits.',
        'IPv6 ACLs attach via `ipv6 traffic-filter` and include implicit `nd-na` / `nd-ns` permits ahead of the implicit deny.',
        '`time-range` ACLs require reliable NTP/timezone state, while object-groups centralize host and service lists.',
      ],
    },
    {
      id: 'router-security-copp-urpf-s3',
      heading: 'Unicast Reverse Path Forwarding (uRPF)',
      summary:
        'Validate ingress packet source addresses dynamically against the CEF FIB using Strict and Loose uRPF, ECMP matching, default-route options, Null0 blackholing, and exception ACLs.',
      content: [
        'Static anti-spoofing ACLs (Part 2) require manual updates whenever routes shift across multi-homed edges. Unicast Reverse Path Forwarding (uRPF, RFC 3704 / BCP 84) dynamically verifies the packet Source IP against the live Cisco Express Forwarding (CEF) FIB at ingress. This part details the uRPF lookup pipeline, Strict versus Loose verification, ECMP handling, `allow-default`, `Null0` blackholing, and exception ACL rules.',
      ],
      lessons: [
        {
          id: 'router-security-copp-urpf-s3-l1',
          heading: 'CEF Source-Address Lookup Pipeline in uRPF',
          summary: 'Trace how uRPF inspects the packet Source IP field against the CEF FIB before forwarding or CPU punting.',
          content: [
            'Unicast Reverse Path Forwarding (`ip verify unicast source reachable-via` for IPv4, `ipv6 verify unicast source reachable-via` for IPv6) blocks IP source-address spoofing directly at ingress before packets consume forwarding bandwidth or enter CPU punt queues (Part 1). Because uRPF relies on hardware-accelerated forwarding tables, global CEF (`ip cef` or `ipv6 cef`) must be enabled before activating uRPF on any interface.',
            'Whereas normal routing inspects the `Destination IPv4 Address` (`Bytes 16–19`, Part 2) or `IPv6 Destination Address` (`Bytes 24–39`, Part 2) to select an egress link, uRPF reverses the lookup by extracting the `Source IPv4 Address` (`Bytes 12–15`) or `IPv6 Source Address` (`Bytes 8–23`) and checking whether a valid reverse path exists in the CEF FIB.',
            'Every ingress packet traverses a fixed decision sequence: CEF extracts the source IP, performs a longest-prefix FIB match, immediately discards sources pointing to `Null0`, applies Strict (`rx`) or Loose (`any`) interface and `allow-default` rules, and evaluates an optional exception ACL only when that FIB check fails.',
          ],
          sequence: [
            {
              label: 'Ingress Packet Arrival',
              detail: 'Packet enters an interface configured with `ip verify unicast source reachable-via` while global `ip cef` is active.',
            },
            {
              label: 'Extract Source IP Field',
              detail: 'CEF reads the 32-bit IPv4 `Source IP` (`Bytes 12–15`) or 128-bit IPv6 `Source Address` (`Bytes 8–23`) from the L3 header (Part 2).',
            },
            {
              label: 'CEF FIB Longest-Prefix Lookup',
              detail: 'Router looks up the best matching FIB prefix for the source address; missing routes or `Null0` entries fail immediately.',
            },
            {
              label: 'Apply Mode & Default Rules',
              detail: 'Strict (`rx`) confirms the ingress interface matches a best FIB egress path; Loose (`any`) accepts any non-`Null0` interface; `0.0.0.0/0` passes only if `allow-default` is set.',
            },
            {
              label: 'Evaluate Exception ACL on Failure',
              detail: 'Only if the FIB check fails, an attached exception ACL runs: `permit` bypasses the drop while `deny` drops and logs.',
            },
          ],
          keyTakeaways: [
            'Global CEF (`ip cef` / `ipv6 cef`) is a mandatory prerequisite for uRPF on Cisco IOS-XE.',
            'uRPF evaluates the Layer 3 `Source Address` field against the live CEF FIB prior to forwarding or CPU punting.',
            'An exception ACL attached to uRPF executes only after the FIB lookup fails, never on packets that pass FIB verification.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s3-l2',
          heading: 'Strict Mode (rx) vs. Loose Mode (any) & ECMP Behavior',
          summary: 'Compare Strict and Loose uRPF validation, multi-path ECMP acceptance, and asymmetric multi-homed drop behavior.',
          content: [
            'In Strict Mode (`ip verify unicast source reachable-via rx`), the router checks both that a valid non-`Null0` FIB entry exists for the source IP and that the best reverse path egresses the exact interface on which the packet arrived. When the FIB holds Equal-Cost Multipath (`ECMP`) entries toward that source prefix—for example, equal paths via both `Gi0/1` and `Gi0/2`—Strict Mode permits packets arriving on either valid `ECMP` interface.',
            'Strict Mode breaks whenever traffic follows asymmetric routing across multi-homed connections. If an enterprise router sends outbound traffic toward `198.51.100.0/24` out `ISP-B` (`Gi0/2`) while return traffic from `198.51.100.10` enters via `ISP-A` (`Gi0/1`), Strict uRPF on `Gi0/1` sees the reverse route pointing out `Gi0/2` and drops all incoming packets from that source. Reserve Strict Mode for single-homed customer edges and stub access subnets.',
            'In Loose Mode (`ip verify unicast source reachable-via any`), the router verifies only that the source IP matches a valid non-`Null0` route anywhere in the CEF FIB, regardless of which egress interface points back to it. Loose Mode supports asymmetric routing cleanly on multi-homed WAN and ISP peering edges while still blocking packets sourced from unroutable or unallocated prefixes.',
          ],
          comparisonTable: {
            headers: ['Property', 'Strict Mode (`reachable-via rx`)', 'Loose Mode (`reachable-via any`)'],
            rows: [
              ['CLI Command', '`ip verify unicast source reachable-via rx`', '`ip verify unicast source reachable-via any`'],
              ['CEF FIB Check', 'Source prefix in FIB and best path points back out ingress interface', 'Source prefix exists in FIB via any non-`Null0` interface'],
              ['`ECMP` Handling', 'Permits packet if ingress matches any equal-cost best path in FIB', 'Permits packet regardless of which interface(s) hold the route'],
              ['Asymmetric Paths', 'Drops legitimate asymmetric return packets', 'Permits asymmetric traffic safely'],
              ['Default Route (`0.0.0.0/0`)', 'Ignored unless `allow-default` is appended', 'Ignored unless `allow-default` is appended'],
              ['`Null0` Route', 'Drops immediately', 'Drops immediately'],
              ['Best Deployment', 'Single-homed customer and stub access interfaces', 'Multi-homed WAN and ISP peering links'],
            ],
          },
          keyTakeaways: [
            'Strict uRPF (`rx`) requires symmetric return routing and drops asymmetric traffic on multi-homed links.',
            'Strict uRPF permits traffic when the ingress interface matches one of multiple `ECMP` best paths in the FIB.',
            'Loose uRPF (`any`) verifies only that a non-`Null0` FIB route exists for the source IP, making it safe for asymmetric peering.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s3-l3',
          heading: 'allow-default, Null0 Blackholing, allow-self-ping & Exception ACLs',
          summary: 'Control default-route matching, enforce source-based Null0 filtering, permit self-pings, and configure failure-only exception ACLs.',
          content: [
            'By default, both Strict and Loose uRPF ignore a default route (`0.0.0.0/0` or `::/0`) in the FIB, forcing every permitted source address to match a more-specific route. Appending `allow-default` allows the default route to satisfy the check, which helps default-routed stub interfaces under Strict Mode. However, combining Loose Mode with `allow-default` (`reachable-via any allow-default`) on an Internet interface lets spoofed `RFC 1918` (`10.0.0.0/8`, `192.168.0.0/16`) and bogon packets pass unless explicitly blackholed.',
            'If the longest-prefix CEF route for a packet’s source IP points to `Null0`—for example, a BGP-triggered blackhole route or bogon discard static—both Strict and Loose uRPF immediately drop the packet, even when `allow-default` is configured. This behavior enables high-speed source-based Remotely Triggered Black Hole (`RTBH`) filtering directly in hardware CEF. Appending `allow-self-ping` lets a router ping its own interface IP address through Strict uRPF.',
            'Appending an ACL (`ip verify unicast source reachable-via {rx | any} <ACL>`) creates an exception bypass evaluated only when the FIB check fails. Any packet permitted by that ACL (such as `permit udp host 0.0.0.0 eq bootpc host 255.255.255.255 eq bootps` for DHCP discovery) bypasses the uRPF drop, whereas packets denied by the ACL drop and increment `verification drops` in `show ip interface <intf> | include verify|drops`.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'Exception ACLs Only Trigger on uRPF FIB Failures',
            body: 'An exception ACL attached to `ip verify unicast source` runs solely when a packet fails the FIB check. Permitting `192.0.2.0/24` in that ACL allows spoofed `192.0.2.50` packets with no FIB entry to pass, whereas DHCP clients sending from `0.0.0.0` require an explicit `bootpc` permit to survive Strict uRPF.',
          },
          keyTakeaways: [
            'Default routes (`0.0.0.0/0`) never satisfy uRPF unless `allow-default` is configured; avoid `allow-default` with Loose Mode on Internet edges.',
            'Source prefixes resolving to `Null0` always fail both Strict and Loose uRPF, enabling source-based `RTBH` filtering.',
            'Monitor uRPF counters via `show ip interface <intf> | include verify|drops`; exception ACL permits bypass drops only after a FIB check failure.',
          ],
        },
      ],
      keyTakeaways: [
        'uRPF requires global CEF (`ip cef`) and evaluates the packet `Source IP` against the FIB at ingress.',
        'Strict Mode (`rx`) checks both FIB presence and ingress interface match (including `ECMP` paths); Loose Mode (`any`) checks FIB presence only.',
        'Default routes require `allow-default`, while `Null0` routes force immediate drops under both modes.',
        'Exception ACLs run only after a uRPF FIB failure to exempt specific sources such as `0.0.0.0` DHCP clients.',
      ],
    },
    {
      id: 'router-security-copp-urpf-s4',
      heading: 'Control Plane Policing (CoPP)',
      summary:
        'Design, order, audit, and enforce Modular QoS CLI (MQC) policies under control-plane to rate-limit punted CPU traffic without interrupting routing.',
      content: [
        'Even when ingress ACLs (Part 2) and uRPF (Part 3) filter spoofed sources, valid-source floods or exception bursts punted along the CPU path (Part 1) can exhaust Route Processor cycles. Control Plane Policing (CoPP) applies Modular QoS CLI (MQC) classification and rate limiting at the CPU punt boundary. This part covers MQC structure, class ordering, policing actions, `class-default` traps, and staged rollout verification.',
      ],
      lessons: [
        {
          id: 'router-security-copp-urpf-s4-l1',
          heading: 'CoPP MQC Hierarchy & control-plane Attachment',
          summary: 'Build extended ACLs, class-maps, and policy-maps and bind service-policy input under global control-plane.',
          content: [
            'Control Plane Policing (`CoPP`) protects Route Processor CPU resources by classifying and rate-limiting control and management packets punted to the CPU while leaving hardware CEF transit traffic unaffected. Global CEF (`ip cef`) must be active so hardware fast-path forwarding bypasses the CPU punt pipeline (Part 1).',
            'CoPP follows the three-stage Modular QoS CLI (`MQC`) hierarchy: extended ACLs identify protocol flows (`COPP_ROUTING`, `COPP_MGMT`, `COPP_ICMP`), `class-map match-any` (or `match-all`) objects group those ACLs or `match protocol` classifiers, and a `policy-map` assigns `police <cir> <bc> [<be>] conform-action ... exceed-action ...` (or `drop`) per class before binding via `control-plane` and `service-policy input <PMAP>`.',
            'Two MQC rules prevent subtle errors. First, a `deny` ACE inside a CoPP classification ACL does not drop the packet—it excludes the packet from that `class-map` so it falls through to subsequent classes or `class-default`; always use `permit` ACEs to match traffic into a rate-limited or drop class. Second, deploy `service-policy input` to police incoming punt floods; `service-policy output` applies only to router-originated control traffic and lacks hardware policing support on many IOS-XE platforms.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'ACL deny Statements Inside CoPP Class-Maps Fall Through',
            body: 'In an MQC `class-map`, a `deny` statement inside a referenced ACL means "do not match this class" rather than "drop the packet". Traffic rejected by that ACL falls down to later classes or `class-default`; use `permit` ACEs to capture undesirable flows into a drop class.',
          },
          keyTakeaways: [
            'CoPP uses MQC (`class-map`, `policy-map`, `control-plane` -> `service-policy input <PMAP>`) and requires `ip cef`.',
            'CoPP filters only CPU-punted and router-destined packets; hardware CEF transit flows pass without policing.',
            'Always use `permit` ACEs in CoPP classification ACLs, because `deny` ACEs simply fall through to lower classes.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s4-l2',
          heading: 'Class Ordering, Policing Actions & class-default Design',
          summary: 'Prioritize critical routing protocols ahead of management and ICMP, size burst headroom, and avoid class-default starvation.',
          content: [
            'MQC evaluates `policy-map` classes top-down and stops at the first matching `class-map`. If `CM_COPP_ICMP` polices ICMP at `128000` bps (`128` kbps) with `exceed-action drop`, incoming router-destined ICMP at `250` kbps transmits up to `128` kbps and drops excess packets directly in `CM_COPP_ICMP` without ever falling through to `class-default`.',
            'Production policies order classes from most vital to least vital: place critical routing and adjacency protocols first (`BGP` TCP `179`, `OSPF` IP `89`, `EIGRP` IP `88`, `LDP` TCP/UDP `646`, `BFD`, `HSRP`/`VRRP`) with high `cir` rates and generous normal/excess burst (`bc`/`be`) headroom to absorb convergence micro-bursts. Place management (`SSH` `22`, `TACACS+` `49`, `SNMP` `161`, `NTP` `123`) next, followed by monitoring (`ICMP` echo/reply) and explicit undesirable traffic (IP Options, fragments, Telnet) before `class-default`.',
            'Unmatched control traffic—including `ARP`, `IPv6` `NDP`, or any routing protocol omitted from higher classes—falls into `class-default`. Applying `drop` or a tight policer (such as `police 8000 conform-action transmit exceed-action drop`) to `class-default` allows matched `SSH` sessions in `CM_MGMT` to stay stable while starving unclassified `BGP`, `OSPF`, or `LDP` packets during convergence bursts.',
          ],
          comparisonTable: {
            headers: ['Priority Tier', 'Typical Protocols Matched', 'Policer Strategy', 'Risk if Omitted or Under-Sized'],
            rows: [
              ['1. Routing & Liveness', '`BGP` (`179`), `OSPF` (`89`), `EIGRP` (`88`), `LDP` (`646`), `BFD`', 'High `cir`, generous `bc`/`be`; `exceed-action transmit` during audit', 'Adjacency flaps or drops during table convergence bursts'],
              ['2. Management & AAA', '`SSH` (`22`), `TACACS+` (`49`), `RADIUS` (`1812`), `SNMP`, `NTP`', 'Moderate `cir` restricted to management subnets; `exceed-action drop`', 'Admin lockout during DoS floods if unprioritized'],
              ['3. Monitoring', '`ICMP` Echo, Echo-Reply, Time-Exceeded, Unreachable', 'Low `cir` (`128` kbps) with `exceed-action drop`', 'ICMP floods saturate CPU punt queues'],
              ['4. Undesirable & `class-default`', 'IP Options, Telnet, plus catch-all `ARP`/`NDP`', 'Drop undesirable explicitly; keep conservative rate on `class-default`', 'Tight `class-default` policer drops `ARP`/`NDP` or omitted protocols'],
            ],
          },
          keyTakeaways: [
            'CoPP stops at the first matching `class`; excess traffic failing a class policer drops there rather than cascading to `class-default`.',
            'Order classes as Routing/Control -> Management -> Monitoring -> Undesirable -> `class-default` with burst headroom (`bc`/`be`) for routing.',
            'Omitting `BGP`, `OSPF`, `LDP`, or `ARP`/`NDP` sends them to `class-default`, where a strict policer causes routing outages.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s4-l3',
          heading: 'Safe CoPP Rollout, Monitoring Mode & Verification',
          summary: 'Validate punt baselines using exceed-action transmit before enforcing drops and read show policy-map control-plane.',
          content: [
            'Enabling `exceed-action drop` immediately on a production core router can sever essential control traffic whose burst rates were underestimated. Cisco recommends deploying every new CoPP policy in non-destructive monitoring mode first by setting `conform-action transmit exceed-action transmit` across all classes.',
            'While running in monitoring mode, observe steady-state traffic and routing convergence events using `show policy-map control-plane`. Inspect the `conformed` and `exceeded` packet and byte counters for each `class-map` and `class-default`, confirming that all expected routing and management protocols hit their dedicated classes rather than `class-default`.',
            'Once baseline rates are validated and any `exceeded` bursts in critical routing classes are eliminated by raising `cir` or `bc`, transition non-critical classes (`CM_COPP_MGMT`, `CM_COPP_ICMP`, `CM_COPP_DROP`) to `exceed-action drop` while leaving critical routing classes with ample burst allowance or `exceed-action transmit`.',
          ],
          sequence: [
            {
              label: 'Classify Control & Management Flows',
              detail: 'Create extended ACLs (`permit` ACEs) and ordered `class-map` entries covering routing, management, ICMP, and undesirable traffic.',
            },
            {
              label: 'Deploy in Monitoring Mode',
              detail: 'Configure `police <cir> <bc> conform-action transmit exceed-action transmit` in the `policy-map` and apply `service-policy input` under `control-plane`.',
            },
            {
              label: 'Audit Counters Under Load',
              detail: 'Run `show policy-map control-plane` during normal operations and convergence to verify expected `conformed` hits and zero unintended `class-default` hits.',
            },
            {
              label: 'Enforce Drops Safely',
              detail: 'Switch management, ICMP, and undesirable classes to `exceed-action drop` and re-verify `exceeded` drop counters.',
            },
          ],
          keyTakeaways: [
            'Always roll out new CoPP policies with `exceed-action transmit` (monitoring mode) before enforcing `drop`.',
            'Use `show policy-map control-plane` to compare `conformed` versus `exceeded` counters per class and tune `cir`/`bc`.',
            'Confirm zero critical routing or `ARP`/`NDP` hits land in `class-default` before tightening default policing.',
          ],
        },
      ],
      keyTakeaways: [
        'CoPP attaches an MQC `service-policy input` under `control-plane` to protect the RP CPU from punted floods without slowing CEF transit.',
        'ACL `deny` rules inside CoPP `class-map` objects fall through rather than drop; use `permit` ACEs to match policed traffic.',
        'Classify routing, management, and `ICMP` above `class-default` so a tight default policer never starves `BGP`, `OSPF`, `LDP`, or `ARP`/`NDP`.',
        'Deploy in `exceed-action transmit` audit mode first and verify counters with `show policy-map control-plane`.',
      ],
    },
    {
      id: 'router-security-copp-urpf-s5',
      heading: 'Routing Protocol Protection: Auth & GTSM',
      summary:
        'Authenticate OSPFv2/v3, EIGRP, and BGP sessions using cryptographic headers, key chains, TCP MD5/TCP-AO options, and BGP GTSM hop-limit filtering.',
      content: [
        'CoPP (Part 4) limits CPU punt rates, yet it cannot verify whether a control-plane packet originated from a legitimate routing peer or a spoofed neighbor. Routing protocol protection adds cryptographic message authentication across OSPF, EIGRP, and BGP alongside Generalized TTL Security Mechanism (GTSM) so forged or off-path packets are rejected before corrupting the RIB.',
      ],
      lessons: [
        {
          id: 'router-security-copp-urpf-s5-l1',
          heading: 'OSPFv2 & OSPFv3 Cryptographic Authentication (AuType, Key Chains & Trailers)',
          summary: 'Inspect the OSPFv2 AuType=2 header, RFC 5709 key chains, OSPFv3 IPsec, and RFC 7166 Authentication Trailers.',
          content: [
            'Every 24-byte OSPFv2 Common Header includes `AuType` (`Bytes 14–15`: `0` Null, `1` Simple password, `2` Cryptographic) and an 8-byte `Authentication` block (`Bytes 16–23`). When `AuType = 2`, the OSPF `Checksum` (`Bytes 12–13`) is zeroed, Bytes `18–19` carry `Key ID` and `Auth Data Length`, Bytes `20–23` hold a monotonically increasing `Cryptographic Sequence Number` against replay attacks, and the `16`-byte MD5 or `32`-byte HMAC-SHA-256 digest is appended after the OSPF payload.',
            'Legacy OSPFv2 MD5 uses interface `ip ospf message-digest-key <id> md5 <key>` paired with `ip ospf authentication message-digest` (note that `area <id> authentication message-digest` sets only the authentication mode, not the key). Modern `RFC 5709` OSPFv2 uses `key chain <NAME>` (`cryptographic-algorithm hmac-sha-256`) bound via `ip ospf authentication key-chain <NAME>`, supporting hitless rotation through overlapping NTP-synchronized `accept-lifetime` and `send-lifetime` windows.',
            'OSPFv3 (`RFC 5340`) removed `AuType` and `Authentication` from its 16-byte Common Header. Cisco IOS-XE secures OSPFv3 either with native IPv6 IPsec (`ipv6 ospf authentication ipsec spi <spi> {md5|sha1} <hex>` in legacy OSPFv3 or `ospfv3 <pid> {ipv4 | ipv6} authentication ipsec` in AF mode, inserting an AH or ESP extension header) or `RFC 7166` Authentication Trailers (`ospfv3 <pid> {ipv4 | ipv6} authentication key-chain <NAME>`), which append a 16-byte trailer header and HMAC-SHA digest after the OSPF packet.',
          ],
          headerDiagrams: [
            {
              id: 'sec-ospfv2-crypto-auth',
              title: 'OSPFv2 Common Header with Cryptographic Auth (AuType = 2)',
              subtitle: 'RFC 2328 / RFC 5709 24-byte header with Key ID, Cryptographic Sequence Number, and appended digest',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89, TTL 1, dst 224.0.0.5 / .6)',
                'OSPFv2 Common Header (24 B, AuType=2)',
                'OSPFv2 Body + Appended Digest (16 B MD5 or 32 B HMAC-SHA-256)',
              ],
              totalOverheadBytes: '24 bytes common header + 16 bytes (MD5) or 32 bytes (HMAC-SHA-256) appended digest',
              fields: [
                {
                  name: 'Version',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '2',
                  description: 'OSPF protocol version (`2` for OSPFv2).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '1 (Hello)',
                  description: 'Packet type (`1` Hello, `2` DBD, `3` LSR, `4` LSU, `5` LSAck).',
                  colorTone: 'blue',
                },
                {
                  name: 'Packet Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '48',
                  description: 'Length in bytes of the OSPF header plus OSPF body, excluding the appended cryptographic digest.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Router ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '10.255.0.1',
                  description: '32-bit OSPF Router ID of the sending router.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Area ID',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0.0.0.0',
                  description: 'Area identifier (`0.0.0.0` for backbone).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 12–13',
                  valueExample: '0x0000',
                  description: 'Set to zero whenever `AuType = 2` cryptographic authentication is active.',
                  colorTone: 'zinc',
                },
                {
                  name: 'AuType',
                  bits: '16 bits',
                  offset: 'Bytes 14–15',
                  valueExample: '2 (Cryptographic)',
                  description: 'Authentication scheme (`0` Null, `1` Simple password, `2` Cryptographic). Mismatch drops packet silently.',
                  colorTone: 'violet',
                },
                {
                  name: 'Zero Padding',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0x0000',
                  description: 'Reserved two-octet prefix of the 64-bit Authentication field under `AuType = 2`, always set to zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Key ID',
                  bits: '8 bits',
                  offset: 'Byte 18',
                  valueExample: '1',
                  description: 'Identifies which active key in the `key chain` (or `message-digest-key`) signed the packet for hitless key rotation.',
                  colorTone: 'blue',
                },
                {
                  name: 'Auth Data Length',
                  bits: '8 bits',
                  offset: 'Byte 19',
                  valueExample: '32 (HMAC-SHA-256)',
                  description: 'Byte length of the appended digest (`16` for MD5, `32` for HMAC-SHA-256).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Cryptographic Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 20–23',
                  valueExample: '0x0000014A',
                  description: 'Non-decreasing sequence counter protecting against packet replay attacks.',
                  colorTone: 'amber',
                },
                {
                  name: 'Appended Cryptographic Digest',
                  bits: '128 or 256 bits',
                  offset: 'After OSPF body (Bytes 48+ here)',
                  valueExample: '32-byte HMAC-SHA-256 Digest',
                  description: 'Keyed digest computed over the OSPF packet (using `Apad` in RFC 5709) and verified before accepting Hellos or LSAs.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'sec-ospfv3-auth-trailer',
              title: 'OSPFv3 Authentication Trailer (RFC 7166)',
              subtitle: '16-byte trailer header and HMAC-SHA digest appended after the OSPFv3 packet when not using IPsec AH/ESP',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 89, Hop Limit 1, dst FF02::5 / ::6)',
                'OSPFv3 Common Header (16 B) + Body',
                'OSPFv3 Authentication Trailer (16 B + Digest)',
              ],
              totalOverheadBytes: '16 bytes trailer header + HMAC digest (e.g., 32 bytes for HMAC-SHA-256 = 48 bytes)',
              fields: [
                {
                  name: 'Auth Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '1 (HMAC Cryptographic)',
                  description: 'Trailer authentication mechanism (`1` for RFC 7166 HMAC cryptographic authentication).',
                  colorTone: 'violet',
                },
                {
                  name: 'Auth Data Len',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '48 (16 B + 32 B)',
                  description: 'Total length in octets of this entire Authentication Trailer including the 16-byte header and appended digest.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Reserved',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x0000',
                  description: 'Reserved bits transmitted as zero and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Security Association ID (SA ID)',
                  bits: '16 bits',
                  offset: 'Bytes 6–7',
                  valueExample: '1',
                  description: 'Selects the Security Association (Key ID and algorithm from the `key chain`) protecting the packet.',
                  colorTone: 'blue',
                },
                {
                  name: 'Cryptographic Sequence Number',
                  bits: '64 bits',
                  offset: 'Bytes 8–15',
                  valueExample: '0x000000000000014A',
                  description: '64-bit monotonically increasing replay-protection sequence counter.',
                  colorTone: 'amber',
                },
                {
                  name: 'Authentication Data',
                  bits: 'Variable (e.g., 256 bits)',
                  offset: 'Bytes 16+',
                  valueExample: '32-byte HMAC-SHA-256 Digest',
                  description: 'HMAC digest computed across the OSPFv3 packet and trailer (binding the IPv6 source address inside `Apad` initialization).',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'OSPFv2 cryptographic auth sets `AuType = 2`, zeroes `Checksum`, and carries `Key ID`, `Auth Data Length`, and a 32-bit sequence counter.',
            'Use `key chain` with `cryptographic-algorithm hmac-sha-256` and overlapping `accept-lifetime`/`send-lifetime` windows for hitless OSPFv2 rotation.',
            'OSPFv3 secures packets via native IPv6 IPsec AH/ESP (`ipv6 ospf authentication ipsec`) or RFC 7166 Authentication Trailers.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s5-l2',
          heading: 'EIGRP Authentication TLV (0x0002): MD5 & HMAC-SHA-256',
          summary: 'Protect EIGRP IP Protocol 88 packets via the General Authentication TLV (0x0002) in Classic and Named Modes.',
          content: [
            'EIGRP (`RFC 7868`) secures control-plane traffic over IP Protocol `88` by embedding the `AUTHENTICATION_TYPE` General TLV (`Type 0x0002`) inside every Hello, Update, Query, Reply, and Ack packet immediately after the 20-byte EIGRP Common Header. Receiving peers silently discard any packet missing the TLV or failing digest validation.',
            'As defined in `RFC 7868` Section 6.7.2, the `0x0002` TLV encodes a 16-bit `Type` (`0x0002`), 16-bit `Length` (total TLV size in octets), 8-bit `Auth Type` (`0x02` for MD5 or `0x03` for SHA2-256), 8-bit `Auth Length` (`16` bytes for MD5 or `32` bytes for SHA-256), and variable-length `Auth Data` carrying the computed cryptographic digest.',
            'On Cisco IOS-XE, Classic EIGRP supports MD5 exclusively via interface commands `ip authentication mode eigrp <as> md5` and `ip authentication key-chain eigrp <as> <CHAIN>` (or `ipv6 authentication ...` for EIGRPv6). Named Mode (`router eigrp <NAME>`) adds `HMAC-SHA-256` under `af-interface` via `authentication mode hmac-sha-256 <secret>`, which can also be paired with `authentication key-chain <CHAIN>` so the key chain overrides the inline fallback secret for hitless scheduled rollover.',
          ],
          headerDiagrams: [
            {
              id: 'sec-eigrp-auth-tlv',
              title: 'EIGRP AUTHENTICATION_TYPE TLV (Type 0x0002)',
              subtitle: 'RFC 7868 Section 6.7.2 General TLV carried inside authenticated EIGRP Hello and RTP packets',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 88) or IPv6 (Next Header 88)',
                'EIGRP Common Header (20 B)',
                'Authentication TLV (0x0002)',
              ],
              totalOverheadBytes: '6 bytes TLV header + 16 bytes (MD5) or 32 bytes (SHA-256) Auth Data',
              fields: [
                {
                  name: 'Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x0002',
                  description: 'General TLV identifier for `AUTHENTICATION_TYPE` (`Protocol ID 0x00`, `TLV Code 0x02`).',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '38 (0x0026)',
                  description: 'Total length of this TLV in octets including Type and Length (`22` B for MD5; `38` B for SHA2-256).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Auth Type',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '0x03 (SHA2-256)',
                  description: 'Cryptographic algorithm selector: `0x02` = MD5 authentication, `0x03` = SHA2-256 authentication.',
                  colorTone: 'violet',
                },
                {
                  name: 'Auth Length',
                  bits: '8 bits',
                  offset: 'Byte 5',
                  valueExample: '32',
                  description: 'Byte length of the `Auth Data` block (`16` for MD5, `32` for SHA2-256).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Auth Data',
                  bits: 'Variable (128 or 256 bits)',
                  offset: 'Bytes 6+',
                  valueExample: '32-byte HMAC-SHA-256 Digest',
                  description: 'Cryptographic hash calculated over the EIGRP PDU and active local secret from the configured key chain.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'EIGRP authenticates IP Protocol `88` messages via the `0x0002` TLV supporting MD5 (`0x02`) and SHA2-256 (`0x03`).',
            'Classic EIGRP supports MD5 key chains only; Named Mode adds `HMAC-SHA-256` inside `af-interface`.',
            'Invalid or missing `0x0002` Authentication TLVs cause the receiving neighbor to discard packets silently.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s5-l3',
          heading: 'BGP TCP MD5 (Option 19), TCP-AO (Option 29) & GTSM',
          summary: 'Authenticate BGP TCP segments with Option 19 MD5 or Option 29 TCP-AO and drop off-path floods with GTSM TTL verification.',
          content: [
            'BGP authenticates—rather than encrypts—every segment over TCP Port `179` (`SYN`, `SYN-ACK`, `OPEN`, `UPDATE`, `KEEPALIVE`) by embedding a cryptographic option inside the TCP header (`Bytes 20+` when `Data Offset > 5`). Configuring `neighbor <ip> password <secret>` activates TCP MD5 Signature Option `19` (`RFC 2385`), appending a fixed `18`-byte option (`Kind = 19`, `Length = 18`, `16`-byte MD5 digest); password mismatches log `%TCP-6-BADAUTH` and prevent TCP handshake completion.',
            'Modern TCP Authentication Option (`TCP-AO`, `RFC 5925`, TCP Option `29`) replaces MD5 with stronger `HMAC-SHA` or `AES-CMAC` traffic keys and encodes explicit `KeyID` and `RNextKeyID` bytes inside the option header. Including `RNextKeyID` lets BGP peers coordinate hitless key rollovers dynamically without tearing down the TCP socket.',
            'Because verifying MD5 or HMAC-SHA digests on spoofed TCP `179` floods consumes CPU cycles, Generalized TTL Security Mechanism (`GTSM`, `RFC 5082`, `neighbor <ip> ttl-security hops <n>`) flips eBGP TTL logic. Each peer sends BGP packets with `TTL = 255` (`Hop Limit = 255` in IPv6) and drops any inbound packet arriving with `TTL < (255 - n)` (`TTL < 254` for `hops 1`), discarding remote off-path attacks before hashing occurs. Note that `ttl-security hops` is mutually exclusive with `ebgp-multihop` and must be enabled symmetrically on both peers.',
          ],
          headerDiagrams: [
            {
              id: 'sec-tcp-md5-option19',
              title: 'BGP TCP MD5 Signature Option (Option 19, RFC 2385)',
              subtitle: '18-byte TCP option carrying a 16-byte keyed MD5 digest across TCP pseudo-header, header, and payload',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP Base Header (20 B, Port 179)',
                'TCP Option 19: MD5 Signature (18 B + 2 B NOP)',
              ],
              totalOverheadBytes: '18 bytes option (20 bytes padded to 32-bit TCP boundary)',
              fields: [
                {
                  name: 'Kind',
                  bits: '8 bits',
                  offset: 'Byte 0 (of option)',
                  valueExample: '19',
                  description: 'TCP option kind `19` identifying the RFC 2385 TCP MD5 Signature Option.',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '8 bits',
                  offset: 'Byte 1 (of option)',
                  valueExample: '18',
                  description: 'Fixed total length in bytes (`1` Kind + `1` Length + `16` Digest = `18` bytes).',
                  colorTone: 'zinc',
                },
                {
                  name: 'MD5 Digest',
                  bits: '128 bits',
                  offset: 'Bytes 2–17 (of option)',
                  valueExample: '16-byte MD5 Hash',
                  description: 'MD5 digest over TCP pseudo-header, base TCP header (checksum zeroed), payload, and shared secret. Mismatch logs `%TCP-6-BADAUTH`.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'sec-tcp-ao-option29',
              title: 'BGP TCP Authentication Option — TCP-AO (Option 29, RFC 5925)',
              subtitle: 'Modern TCP option adding KeyID and RNextKeyID coordination for hitless BGP key rotation',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP Base Header (20 B, Port 179)',
                'TCP Option 29: TCP-AO (16+ B)',
              ],
              totalOverheadBytes: '4 bytes fixed option header + MAC length (typically 12 bytes = 16 bytes total)',
              fields: [
                {
                  name: 'Kind',
                  bits: '8 bits',
                  offset: 'Byte 0 (of option)',
                  valueExample: '29',
                  description: 'TCP option kind `29` identifying the RFC 5925 TCP Authentication Option.',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '8 bits',
                  offset: 'Byte 1 (of option)',
                  valueExample: '16',
                  description: 'Total option length in bytes (`>= 4`; `16` bytes when carrying a 12-byte MAC).',
                  colorTone: 'zinc',
                },
                {
                  name: 'KeyID',
                  bits: '8 bits',
                  offset: 'Byte 2 (of option)',
                  valueExample: '1',
                  description: 'Master Key Tuple identifier used by the sender to compute the MAC on this TCP segment.',
                  colorTone: 'amber',
                },
                {
                  name: 'RNextKeyID',
                  bits: '8 bits',
                  offset: 'Byte 3 (of option)',
                  valueExample: '2',
                  description: 'KeyID the sender wants the remote peer to use on subsequent return segments, enabling hitless key rollover.',
                  colorTone: 'violet',
                },
                {
                  name: 'MAC',
                  bits: 'Variable (e.g., 96 bits)',
                  offset: 'Bytes 4+ (of option)',
                  valueExample: '12-byte HMAC-SHA-1-96 / AES-CMAC',
                  description: 'Message Authentication Code protecting the TCP pseudo-header, header, options, and payload with traffic keys derived per direction.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Mechanism', 'RFC & Wire Location', 'Protection Provided', 'Hitless Key Rollover', 'Key CLI / Constraint'],
            rows: [
              ['BGP TCP MD5', '`RFC 2385` TCP Option `19` (`18` B)', 'Authenticates every TCP `179` segment (no encryption)', 'Manual password change drops session', '`neighbor <ip> password <str>`'],
              ['BGP TCP-AO', '`RFC 5925` TCP Option `29` (`16+` B)', 'Stronger HMAC-SHA / AES-CMAC segment authentication', 'Yes, via `KeyID` and `RNextKeyID`', '`key chain <NAME> tcp` + `neighbor <ip> ao <NAME>`'],
              ['BGP GTSM', '`RFC 5082` IPv4 `TTL` / IPv6 `Hop Limit`', 'Discards off-path spoofed packets before crypto hashing', 'N/A (hop-count check)', '`ttl-security hops <n>`; mutually exclusive with `ebgp-multihop`'],
            ],
          },
          keyTakeaways: [
            'BGP `neighbor password` uses TCP Option `19` (MD5, RFC 2385) to authenticate—not encrypt—TCP `179` segments.',
            'TCP-AO (Option `29`, RFC 5925) introduces `KeyID` and `RNextKeyID` for stronger cryptography and hitless BGP key rotation.',
            'GTSM (`ttl-security hops <n>`) sends `TTL = 255`, rejects packets with `TTL < 255 - n`, and cannot be combined with `ebgp-multihop`.',
          ],
        },
      ],
      keyTakeaways: [
        'OSPFv2 uses `AuType = 2` with `key chain` HMAC-SHA-256 (`RFC 5709`), while OSPFv3 uses native IPsec or `RFC 7166` Authentication Trailers.',
        'EIGRP protects IP Protocol `88` packets using the `0x0002` Authentication TLV (`0x02` MD5 or `0x03` SHA2-256).',
        'BGP authenticates TCP `179` via Option `19` (MD5) or Option `29` (TCP-AO) and stops off-path attacks with GTSM (`ttl-security hops`).',
        'Overlapping `key chain` `send-lifetime` and `accept-lifetime` windows depend on accurate NTP clock alignment across routing peers.',
      ],
    },
    {
      id: 'router-security-copp-urpf-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Diagnose and remediate ACL misplacements, IPv6 ND drops, inactive time-ranges, asymmetric uRPF loss, CoPP class-default starvation, and routing auth mismatches.',
      content: [
        'Hardening controls across the data, control, and management planes often present as asymmetric packet loss, dropped routing adjacencies, or unexpected SSH lockouts when misconfigured. This part provides a methodical verification workflow across ACLs, uRPF, CoPP, and routing authentication alongside concrete failure modes tied back to Parts 1 through 5.',
      ],
      lessons: [
        {
          id: 'router-security-copp-urpf-s6-l1',
          heading: 'Troubleshooting ACLs, IPv6 ND & Time-Range Failures',
          summary: 'Isolate misplaced ACLs, explicit IPv6 ND drops, and inactive time-range schedules caused by NTP or timezone drift.',
          content: [
            'When legitimate transit or management traffic fails after applying an ACL (Part 2), inspect `show access-lists` to watch hit counters increment on `permit` versus `deny` ACEs, and confirm interface binding direction via `show ip interface <intf>` or `show ipv6 interface <intf>`. Standard ACLs applied close to the source drop traffic toward unintended destinations, while extended ACLs missing `established` block return TCP replies.',
            'If IPv6 neighbors stop resolving link-layer addresses immediately after binding `ipv6 traffic-filter <NAME> in|out`, inspect the tail of the IPv6 ACL. An explicit `deny ipv6 any any` or `deny icmp any any` overrides IOS-XE’s hidden `nd-na` (`136`) and `nd-ns` (`135`) permits unless explicit `permit icmp any any nd-na` and `permit icmp any any nd-ns` rules appear above the deny.',
            'When a scheduled policy fails during business or maintenance hours, run `show time-range [<NAME>]` and `show access-lists` to verify whether the schedule reads `active` or `inactive`. If `show time-range` reports `inactive` after a reload, run `show clock detail` and `show ntp associations`—missing NTP sync or unconfigured `clock timezone` leaves the software clock outside the `periodic` window.',
          ],
          comparisonTable: {
            headers: ['Observed Symptom', 'Root Cause', 'Diagnostic Command', 'Remediation'],
            rows: [
              ['Over-blocked transit destinations', 'Standard ACL (`Source IP` only) placed near traffic source', '`show ip interface` / `show access-lists`', 'Move standard ACL near destination or switch to extended ACL near source'],
              ['IPv6 neighbors fail after ACL applied', 'Explicit `deny ipv6 any any` shadows hidden `nd-na`/`nd-ns` permits', '`show ipv6 access-list` / `show ipv6 neighbors`', 'Add `permit icmp any any nd-na` and `nd-ns` above the explicit deny'],
              ['Scheduled SSH blocked during allowed hours', '`time-range` reads `inactive` due to clock/NTP drift or missing timezone', '`show time-range` / `show clock detail`', 'Restore authenticated NTP sync and verify `clock timezone`'],
              ['Asymmetric return TCP traffic fails', 'Inbound extended ACL omits `established` (`ACK`/`RST` match) for return leg', '`show access-lists`', 'Add `permit tcp ... established` or explicit bidirectional flow ACEs'],
            ],
          },
          keyTakeaways: [
            'Verify interface direction and per-ACE hit counters with `show access-lists` and `show ip/ipv6 interface`.',
            'Explicit `deny ipv6 any any` blocks IPv6 Neighbor Discovery unless `nd-na` and `nd-ns` are permitted explicitly.',
            'Always confirm `show time-range` operational state alongside `show clock detail` and NTP sync after a reload.',
          ],
        },
        {
          id: 'router-security-copp-urpf-s6-l2',
          heading: 'Troubleshooting uRPF Drops, CoPP Starvation & Routing Auth Failures',
          summary: 'Pinpoint CEF uRPF verification drops, CoPP exceeded counters, and OSPF, EIGRP, or BGP authentication and GTSM disconnects.',
          content: [
            'To confirm uRPF drops (Part 3), inspect `show ip interface <intf> | include verify|drops` for rising `verification drops` and check the reverse path with `show ip cef <source-ip>`. Strict Mode (`rx`) drops traffic whenever asymmetric multi-homed paths point out another interface; switch those peering links to Loose Mode (`any`). If `show ip cef` resolves to `Null0` or `0.0.0.0/0` without `allow-default`, check for an `RTBH` discard route or missing prefix, and confirm exception ACLs do not permit spoofed traffic unintentionally.',
            'When routing protocols flap during convergence bursts while SSH remains stable, inspect `show policy-map control-plane` (Part 4). Rising `exceeded` drops inside `class-default` prove an unclassified protocol (`BGP`, `OSPF`, `LDP`, or `ARP`/`NDP`) is hitting `class-default`; rising `exceeded` drops in `CM_COPP_ROUTING` mean `cir` or `bc`/`be` bursts are undersized for convergence traffic.',
            'For routing adjacency failures under security policies (Part 5), check console logs and interface auth output. BGP TCP MD5 mismatches log `%TCP-6-BADAUTH` and stall in `Active`/`Connect`, whereas one-sided `ttl-security hops` silently drops `TTL = 1` eBGP frames before TCP establishes. For OSPFv2, OSPFv3, and EIGRP, verify `show ip ospf interface`, `show ospfv3 interface`, and `show key chain` to catch `AuType`, algorithm (`MD5` vs. `HMAC-SHA-256`), `Key ID`, or clock-skewed lifetime mismatches.',
          ],
          sequence: [
            {
              label: 'Separate Data-Plane vs. Punt Drops',
              detail: 'Check `show ip interface <intf> | include verify|drops` for uRPF drops and `show policy-map control-plane` for CPU punt drops.',
            },
            {
              label: 'Inspect CEF Reverse Path & Null0',
              detail: 'Run `show ip cef <source-ip>` to detect asymmetric exit interfaces, `Null0` `RTBH` entries, or `0.0.0.0/0` fallback.',
            },
            {
              label: 'Audit CoPP Class & Default Counters',
              detail: 'Compare `conformed` versus `exceeded` packet counts in every CoPP class and verify zero routing hits land in `class-default`.',
            },
            {
              label: 'Validate Key Chains, NTP & GTSM',
              detail: 'Verify `show key chain`, `show clock`, `%TCP-6-BADAUTH` logs, and symmetric `ttl-security hops` on both eBGP peers.',
            },
          ],
          keyTakeaways: [
            'Rising `verification drops` with a valid FIB route on another interface indicates Strict uRPF breaking asymmetric routing.',
            '`show policy-map control-plane` exposes `exceeded` drops in `class-default` when routing or `ARP`/`NDP` protocols lack explicit classes.',
            '`%TCP-6-BADAUTH` indicates a BGP MD5 mismatch, whereas silent eBGP stalls can indicate asymmetric `ttl-security hops` settings.',
          ],
        },
      ],
      keyTakeaways: [
        'Trace packet loss systematically from ingress ACLs (`show access-lists`) and uRPF (`show ip cef`) up to CoPP (`show policy-map control-plane`).',
        'Verify NTP clock sync whenever `time-range` ACLs or `key chain` rollovers behave unexpectedly.',
        'Switch asymmetric multi-homed links from Strict uRPF (`rx`) to Loose uRPF (`any`), and keep `allow-default` off Internet edges.',
        'Always classify routing protocols and `ARP`/`NDP` explicitly above `class-default`, and check symmetric `ttl-security hops` on eBGP peers.',
      ],
      edgeCases: [
        {
          title: 'CoPP `class-default` Starving OSPF, BGP, LDP, or ARP/NDP',
          triggerCondition: 'Engineer applies `drop` or a tight policer (such as `8000` bps `exceed-action drop`) to `class-default` without classifying `BGP`, `OSPF`, `LDP`, `ARP`, or `NDP`.',
          behavior: 'Unmatched control protocols fall into `class-default` (see Part 1 and Part 4) and exhaust the small policer during updates, causing routing adjacencies to flap while explicitly classified `SSH` management stays stable.',
          remediation: 'Explicitly match every required routing and neighbor protocol above `class-default`, configure generous `bc`/`be` burst headroom, and audit with `exceed-action transmit` before enforcing drops.',
          relatedProtocol: 'CoPP',
        },
        {
          title: 'ACL `deny` Statements Inside CoPP Class-Maps Failing to Drop Traffic',
          triggerCondition: 'An extended ACL referenced by a CoPP `class-map` uses `deny` ACEs to block unwanted traffic before a `permit` rule.',
          behavior: 'In MQC `class-map` evaluation (see Part 4), a `deny` ACE excludes the packet from that class so it falls down to subsequent classes or `class-default` instead of dropping.',
          remediation: 'Use `permit` ACEs inside CoPP classification ACLs to place unwanted flows into an explicit drop or rate-limited `policy-map` class.',
          relatedProtocol: 'CoPP',
        },
        {
          title: 'Strict uRPF (`rx`) Dropping Asymmetric Multi-Homed Return Traffic',
          triggerCondition: 'Dual-homed edge sends outbound traffic via ISP-B (`Gi0/2`) while return traffic arrives via ISP-A (`Gi0/1`) configured with `reachable-via rx`.',
          behavior: 'Strict uRPF checks whether the best CEF reverse path points back out ingress `Gi0/1` (see Part 3); finding `Gi0/2` in the FIB, it drops 100% of asymmetric return packets.',
          remediation: 'Change multi-homed peering links to Loose Mode (`ip verify unicast source reachable-via any`), reserving Strict Mode for single-homed stub edges.',
          relatedProtocol: 'uRPF',
        },
        {
          title: 'Loose uRPF + `allow-default` Permitting Spoofed RFC 1918 & Bogon Sources',
          triggerCondition: 'Engineer enables `ip verify unicast source reachable-via any allow-default` on an ISP-facing interface holding `0.0.0.0/0`.',
          behavior: 'Because `0.0.0.0/0` satisfies any source address not specifically routed to `Null0` (see Part 3), spoofed private (`10.0.0.0/8`, `192.168.0.0/16`) and bogon packets pass Loose uRPF.',
          remediation: 'Remove `allow-default` on Loose uRPF Internet links holding full routing tables, or pair with ingress anti-bogon ACLs and `Null0` discard routes.',
          relatedProtocol: 'uRPF',
        },
        {
          title: 'Exception ACLs Permitting Spoofed Sources After uRPF FIB Failure',
          triggerCondition: 'An interface runs `ip verify unicast source reachable-via any EXC_ACL` where `EXC_ACL` permits a prefix absent from the FIB (or omits `0.0.0.0` DHCP under Strict uRPF).',
          behavior: 'IOS-XE consults the exception ACL solely after the FIB lookup fails (see Part 3); any `permit` ACE exempts matching unroutable sources from being dropped, while omitting `0.0.0.0` `bootpc` breaks DHCP discovery under Strict mode.',
          remediation: 'Restrict uRPF exception ACL `permit` entries strictly to known valid exceptions such as `udp host 0.0.0.0 eq bootpc host 255.255.255.255 eq bootps`.',
          relatedProtocol: 'uRPF',
        },
        {
          title: 'Explicit `deny ipv6 any any` Breaking IPv6 Neighbor Discovery',
          triggerCondition: 'Engineer adds an explicit `deny ipv6 any any` (or `deny icmp any any`) at the bottom of an IPv6 ACL bound with `ipv6 traffic-filter`.',
          behavior: 'Explicit trailing `deny` rules execute ahead of IOS-XE’s implicit `nd-na` (`136`) and `nd-ns` (`135`) permits (see Part 2), dropping Neighbor Solicitation and Advertisement packets and breaking link resolution.',
          remediation: 'Insert `permit icmp any any nd-na` and `permit icmp any any nd-ns` above any explicit `deny ipv6 any any` statement.',
          relatedProtocol: 'IPv6 ACL',
        },
        {
          title: 'BGP GTSM Asymmetric Config or `ebgp-multihop` Conflict & Clock Drift',
          triggerCondition: 'Engineer configures `ttl-security hops` alongside `ebgp-multihop` (or on only one eBGP peer), or NTP drift desynchronizes `key chain` / `time-range` windows.',
          behavior: 'IOS-XE rejects `ebgp-multihop` when `ttl-security hops` is configured, and asymmetric GTSM drops standard `TTL = 1` eBGP peers silently (see Part 5); meanwhile, NTP clock skew causes `time-range` ACLs (see Part 2) and `key chain` lifetimes (see Part 5) to mismatch.',
          remediation: 'Remove `ebgp-multihop` and configure `ttl-security hops` identically on both peers, and synchronize all routers via authenticated NTP with overlapping `accept-lifetime` intervals.',
          relatedProtocol: 'BGP / OSPF',
        },
      ],
    },
  ],
  cliCommands: [
    {
      id: 'copp-mqc-cli',
      title: 'Control Plane Policing (CoPP) MQC Policy',
      mode: 'Global Config',
      syntax:
        'class-map match-any <CLASS>\n match access-group name <ACL>\npolicy-map <PMAP>\n class <CLASS>\n  police <CIR_BPS> <BC> exceed-action drop\ncontrol-plane\n service-policy input <PMAP>',
      purpose:
        'Protects the IOS-XE control plane by rate-limiting management and ICMP traffic while prioritizing BGP/OSPF.',
      exampleConfig: `ip access-list extended COPP_ROUTING
 permit tcp any any eq bgp
 permit tcp any eq bgp any
 permit ospf any any
 permit eigrp any any

ip access-list extended COPP_MGMT
 permit tcp 10.255.10.0 0.0.0.255 any eq 22
 permit tcp 10.255.10.0 0.0.0.255 eq 49 any established

ip access-list extended COPP_ICMP
 permit icmp any any echo
 permit icmp any any echo-reply

class-map match-any CM_COPP_ROUTING
 match access-group name COPP_ROUTING
class-map match-any CM_COPP_MGMT
 match access-group name COPP_MGMT
class-map match-any CM_COPP_ICMP
 match access-group name COPP_ICMP

policy-map PM_COPP
 class CM_COPP_ROUTING
police 2000000 64000 conform-action transmit exceed-action transmit
 class CM_COPP_MGMT
police 1000000 32000 conform-action transmit exceed-action drop
 class CM_COPP_ICMP
police 128000 8000 conform-action transmit exceed-action drop
 class class-default
police 512000 16000 conform-action transmit exceed-action drop

control-plane
 service-policy input PM_COPP`,
      sampleOutput: `R1# show policy-map control-plane
 Control Plane

Service-policy input: PM_COPP

  Class-map: CM_COPP_ROUTING (match-any)
    842 packets, 69124 bytes
    Match: access-group name COPP_ROUTING
    police:
        cir 2000000 bps, bc 64000 bytes
      conformed 842 packets, 69124 bytes; actions: transmit
      exceeded 0 packets, 0 bytes; actions: transmit

  Class-map: CM_COPP_ICMP (match-any)
    1250 packets, 125000 bytes
    police:
        cir 128000 bps, bc 8000 bytes
      conformed 310 packets, 31000 bytes; actions: transmit
      exceeded 940 packets, 94000 bytes; actions: drop`,
      annotations: [
        { token: 'match-any', explanation: 'Matches if any listed ACL or protocol condition evaluates true.' },
        { token: 'exceed-action transmit', explanation: 'Monitors/audits routing burst traffic without risking BGP/OSPF adjacency drops.' },
        { token: 'control-plane', explanation: 'Enters global Control Plane submode to bind the input MQC policy to all punted CPU traffic.' },
      ],
    },
    {
      id: 'urpf-interface-cli',
      title: 'uRPF Strict & Loose Configuration + Verification',
      mode: 'Interface Config',
      syntax: 'ip verify unicast source reachable-via {rx | any} [allow-default] [allow-self-ping] [<ACL>]',
      purpose: 'Enables CEF-based anti-spoofing verification on ingress interfaces.',
      exampleConfig: `ip cef
! Single-homed customer facing link (Strict + DHCP bypass ACL)
ip access-list extended URPF_BYPASS_DHCP
 permit udp host 0.0.0.0 eq bootpc host 255.255.255.255 eq bootps

interface GigabitEthernet1
 description Customer-Edge-Single-Homed
 ip address 192.0.2.1 255.255.255.252
 ip verify unicast source reachable-via rx URPF_BYPASS_DHCP

! Multi-homed WAN peering link (Loose Mode)
interface GigabitEthernet2
 description ISP-BGP-Peer-Asymmetric
 ip address 198.51.100.1 255.255.255.252
 ip verify unicast source reachable-via any`,
      sampleOutput: `R1# show ip interface GigabitEthernet1 | include verify|drops
IP verify source reachable-via RX, allow list URPF_BYPASS_DHCP
 142 verification drops
 18 suppressed verification drops`,
      annotations: [
        { token: 'reachable-via rx', explanation: 'Enforces Strict uRPF: best reverse path must point back out GigabitEthernet1.' },
        { token: 'reachable-via any', explanation: 'Enforces Loose uRPF: any non-Null0 FIB route for the source IP passes.' },
        { token: 'URPF_BYPASS_DHCP', explanation: 'ACL evaluated only when uRPF fails; permit logs/bypasses drop, deny drops and logs.' },
      ],
    },
    {
      id: 'ospf-sha-time-acl-cli',
      title: 'OSPFv2 HMAC-SHA Key Chain & Time-Based ACL',
      mode: 'Global Config',
      syntax:
        'key chain <NAME>\n key <ID>\n  key-string <STR>\n  cryptographic-algorithm hmac-sha-256\ntime-range <NAME>\n periodic <DAYS> <START> to <END>',
      purpose:
        'Configures hitless OSPFv2 SHA-256 neighbor authentication and scheduled administrative ACL filtering.',
      exampleConfig: `key chain OSPF_SHA256
 key 1
key-string C1sc0OspfKey1!
cryptographic-algorithm hmac-sha-256
accept-lifetime 00:00:00 Jan 1 2026 infinite
send-lifetime 00:00:00 Jan 1 2026 infinite

interface GigabitEthernet3
 ip ospf authentication key-chain OSPF_SHA256

time-range MAINT_WINDOW
 periodic weekend 02:00 to 06:00

ip access-list extended VTY_SCHEDULED
 permit tcp 10.255.10.0 0.0.0.255 any eq 22 time-range MAINT_WINDOW`,
      sampleOutput: `R1# show ip ospf interface GigabitEthernet3 | include Cryptographic|Key
Cryptographic authentication enabled
  Youngest key id is 1, using algorithm HMAC-SHA-256`,
      annotations: [
        { token: 'hmac-sha-256', explanation: 'Selects RFC 5709 HMAC-SHA-256 instead of legacy MD5.' },
        { token: 'ip ospf authentication key-chain', explanation: 'Binds the key chain directly to the OSPF interface (no separate `message-digest` command needed).' },
        { token: 'time-range MAINT_WINDOW', explanation: 'Activates the ACE only during Saturday/Sunday 02:00–06:00 per router NTP clock.' },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'bgp-advanced',
      targetTitle: 'BGP Path Selection, Communities & Filtering',
      relationship: 'secures',
      explanation:
        'BGP peers rely on TCP MD5 (`neighbor password`), GTSM (`ttl-security hops`), CoPP protection for TCP 179, and Loose uRPF on multi-homed eBGP edges to survive spoofing floods without dropping legitimate asymmetric traffic.',
      examScenario:
        'Enabling Strict uRPF on a dual-homed eBGP router drops half of inbound Internet traffic due to asymmetric routing; switching to `reachable-via any` restores connectivity.',
    },
    {
      targetTopicId: 'ospf-advanced',
      targetTitle: 'OSPF Multi-Area, LSAs & Authentication',
      relationship: 'secures',
      explanation:
        'OSPFv2 key-chain SHA-256 authentication (and OSPFv3 IPsec) prevents unauthorized routers from injecting LSAs, while CoPP ensures IP protocol 89 hellos/LSUs are not starved during congestion.',
      examScenario:
        'OSPF adjacency flaps between R1 and R2 when ICMP flood saturates CPU, or fails to form due to mismatched `key-chain` algorithms.',
    },
    {
      targetTopicId: 'device-management',
      targetTitle: 'Device Management: SSH, SNMPv3 & Syslog',
      relationship: 'depends-on',
      explanation:
        'Time-based ACLs (`time-range`) and `key chain` send/accept lifetimes depend directly on synchronized NTP time; Syslog captures `%TCP-6-BADAUTH` and uRPF/CoPP violation logs.',
      examScenario:
        'A time-based ACL blocks maintenance SSH access because NTP authentication failed and the router clock drifted to 1993.',
    },
  ],
  labGuide: {
    title: 'Implementing CoPP, Strict/Loose uRPF, and OSPFv2 SHA-256 Auth',
    estimatedMinutes: 40,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-sec-services',
    objectives: [
      'Deploy an MQC Control Plane Policing policy protecting OSPF/BGP and rate-limiting ICMP floods.',
      'Configure Strict uRPF on a stub customer link and Loose uRPF on an asymmetric dual-homed link.',
      'Upgrade OSPFv2 neighbor authentication to HMAC-SHA-256 via `key chain`.',
    ],
    devices: [
      { name: 'R1', role: 'Edge Aggregation Router', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi1 (Stub Edge)', 'Gi2 (ISP-A)', 'Gi3 (Core OSPF)'] },
      { name: 'R2', role: 'Core OSPF Neighbor', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi3 (Core OSPF)', 'Gi4 (ISP-B)'] },
      { name: 'HOST-1', role: 'Stub Client / Spoof Tester', platform: 'Linux Host', interfaces: ['eth0 (192.0.2.2/30)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Build and Apply CoPP Policy',
        instruction:
          'Create ACLs and class-maps for routing (`CM_COPP_ROUTING`), management (`CM_COPP_MGMT`), and ICMP (`CM_COPP_ICMP`), attach them to `PM_COPP`, and bind under `control-plane`.',
        cliHint: 'control-plane -> service-policy input PM_COPP',
        verificationCommand: 'show policy-map control-plane',
        expectedResult: 'All four classes appear under `Service-policy input: PM_COPP` with incrementing conformed counters.',
      },
      {
        stepNumber: 2,
        title: 'Verify CoPP ICMP Rate Limiting',
        instruction:
          'Send a rapid ICMP flood (`ping -f` or repeated rapid pings) toward R1 Gi1 and inspect `CM_COPP_ICMP` drop counters while verifying OSPF on Gi3 stays `FULL`.',
        verificationCommand: 'show policy-map control-plane class CM_COPP_ICMP',
        expectedResult: '`exceeded` packet counter increases with `actions: drop`, while `show ip ospf neighbor` remains stable.',
      },
      {
        stepNumber: 3,
        title: 'Enable Strict and Loose uRPF',
        instruction:
          'Configure `ip verify unicast source reachable-via rx` on R1 Gi1 and `reachable-via any` on Gi2. Send a spoofed packet from source `10.99.99.99` into Gi1.',
        cliHint: 'ip verify unicast source reachable-via rx',
        verificationCommand: 'show ip interface Gi1 | include verify|drops',
        expectedResult: 'Spoofed packets increment `verification drops` on Gi1.',
      },
      {
        stepNumber: 4,
        title: 'Configure OSPFv2 Key-Chain HMAC-SHA-256',
        instruction:
          'Define `key chain OSPF_SHA256` with `cryptographic-algorithm hmac-sha-256` on both R1 and R2 and apply `ip ospf authentication key-chain OSPF_SHA256` on Gi3.',
        verificationCommand: 'show ip ospf interface Gi3',
        expectedResult: 'OSPF adjacency re-establishes FULL and interface output reports `HMAC-SHA-256`.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'After enabling uRPF Strict Mode on dual-homed uplink Gi2, users report 50% packet loss for traffic returning from the Internet.',
        rootCause: 'Return traffic from remote prefixes arrives on Gi2 while R1 prefers Gi4 (via R2) to reach those prefixes—failing the Strict `rx` reverse-path check.',
        fix: 'Change Gi2 from `reachable-via rx` to Loose Mode (`ip verify unicast source reachable-via any`).',
      },
      {
        symptom: 'After configuring `PM_COPP` on `control-plane`, SSH management works when idle but OSPF adjacencies drop whenever someone copies a large file or runs debugs.',
        rootCause: 'OSPF protocol 89 was accidentally omitted from `COPP_ROUTING` and fell into a tight `class-default` policer with `exceed-action drop`.',
        fix: 'Add `permit ospf any any` to `COPP_ROUTING` and verify hits with `show policy-map control-plane class CM_COPP_ROUTING`.',
      },
    ],
  },
};
