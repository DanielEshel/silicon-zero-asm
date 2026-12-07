import type { Topic } from '@/types/curriculum';

export const mplsOperationsTopic: Topic = {
  id: 'mpls-operations',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d2',
  blueprintCode: '2.1',
  title: 'MPLS Operations & LDP',
  subtitle: 'Shim Header Framing, LIB/LFIB/FIB Forwarding, PHP, LDP Protocol & OAM Troubleshooting',
  summary:
    'Master MPLS from wire headers upward: LER/LSR roles, FECs, the 32-bit shim header and reserved labels, LIB/LFIB/FIB forwarding, PHP and Explicit Null, TTL propagation, LDP discovery/session framing, LDP-IGP sync, label filtering, MPLS MTU, and OAM troubleshooting.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 65,
  protocolTags: ['MPLS', 'Routing', 'OSPF', 'Troubleshooting'],
  rfcReferences: ['RFC 3031', 'RFC 3032', 'RFC 5036', 'RFC 5443', 'RFC 5462', 'RFC 8029'],
  officialDocs: [
    {
      title: 'MPLS Configuration Guide, Cisco IOS XE 17.x',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/mpls/config_guide/17-xe/mp-xe-17-x-book.html',
      note: 'Core MPLS label switching, MTU, TTL propagation, and verification.',
    },
    {
      title: 'MPLS Label Distribution Protocol (LDP), Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/mpls/config_guide/17-xe/mp-ldp-config-xe-17.html',
      note: 'LDP discovery, TCP/646 session parameters, LDP-IGP sync, and Explicit Null.',
    },
    {
      title: 'RFC 3031 — Multiprotocol Label Switching Architecture',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc3031',
    },
    {
      title: 'RFC 3032 — MPLS Label Stack Encoding',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc3032',
    },
    {
      title: 'RFC 5036 — LDP Specification',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc5036',
    },
    {
      title: 'RFC 5443 — LDP IGP Synchronization',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc5443',
      note: 'Defines maximum-metric advertisement in OSPF and IS-IS until LDP completes label exchange.',
    },
    {
      title: 'RFC 8029 — Detecting Multiprotocol Label Switched (MPLS) Data-Plane Failures',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc8029',
      note: 'Standardizes UDP port 3503 MPLS LSP Ping and Traceroute echo requests and replies.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Ingress / Egress Provider Edge (PE / LER)',
      roleInDomain:
        'Originates and terminates Label Switched Paths (LSPs), pushing labels via the CEF FIB at ingress and receiving popped or Explicit Null frames at egress.',
      protocolExchange:
        'Advertises its /32 Loopback0 in the IGP, originates Implicit Null (Label 3) or Explicit Null (Label 0) via LDP, and runs CEF push/pop.',
      failureImpact:
        'A missing /32 loopback advertisement or broken LDP session leaves PE CEF entries untagged, breaking end-to-end MPLS transport.',
    },
    {
      equipmentType: 'Core Provider Router (P / LSR)',
      roleInDomain:
        'Switches labeled frames at wire speed using only the LFIB without inspecting the inner IP payload.',
      protocolExchange:
        'Forms OSPF/IS-IS adjacencies and LDP UDP/TCP 646 sessions with adjacent PE and P routers; swaps outer labels or pops on the penultimate hop.',
      failureImpact:
        'Missing `mpls ip` on any transit link, insufficient `mpls mtu`, or filtered TCP/646 breaks the LSP across the core.',
    },
    {
      equipmentType: 'IGP Area Border Router (ABR)',
      roleInDomain:
        'Propagates exact /32 PE Loopback FECs across IGP areas without summarization.',
      protocolExchange:
        'Exchanges OSPF Type 3 summary LSAs (or IS-IS L1/L2 LSPs) preserving exact /32 host routes for LDP FEC binding.',
      failureImpact:
        'Summarizing PE loopbacks at an ABR breaks the exact prefix/mask match required by LDP, severing inter-area LSPs.',
    },
  ],
  prerequisites: ['ospf-advanced', 'ad-route-selection'],
  relatedTopicIds: [
    'mpls-l3vpn',
    'ospf-advanced',
    'vrf-lite',
    'network-assurance-troubleshooting',
  ],
  sections: [
    {
      id: 'mpls-operations-s1',
      heading: 'MPLS Architecture, Roles & Shim Header',
      summary:
        'Explore LER/LSR/PE/P router roles, Forwarding Equivalence Classes (FECs), the 32-bit MPLS shim header, special-purpose labels 0–15, and label spaces.',
      content: [
        'Multiprotocol Label Switching (MPLS) separates IP control-plane route learning from data-plane forwarding by switching fixed-length labels between Layer 2 and Layer 3. This part introduces router roles across an MPLS domain, how Forwarding Equivalence Classes map to labels, the 32-bit shim header on the wire, and reserved label values.',
      ],
      equipmentDiagram: {
        id: 'eq-mpls-ldp-core',
        title: 'MPLS Core Equipment Interaction & Label Switching Path',
        caption:
          'OSPF advertises /32 Loopback0 routes; LDP exchanges UDP 646 Hellos and TCP 646 label bindings; data plane pushes at PE1, swaps at P1, and pops via PHP before PE2.',
        nodes: [
          { id: 'ce1', label: 'CE1', role: 'Customer Edge (Unlabeled IP)', x: 12, y: 50, tone: 'zinc' },
          { id: 'pe1', label: 'PE1 (Ingress LER)', role: 'CEF Push Label 18', x: 37, y: 50, tone: 'blue' },
          { id: 'p1', label: 'P1 (Core LSR)', role: 'LFIB Swap / PHP Pop Label', x: 63, y: 50, tone: 'amber' },
          { id: 'pe2', label: 'PE2 (Egress LER)', role: 'Advertises imp-null (3)', x: 88, y: 50, tone: 'emerald' },
        ],
        links: [
          { fromId: 'ce1', toId: 'pe1', label: 'Unlabeled IPv4', protocol: 'IP Routing', bidirectional: true },
          { fromId: 'pe1', toId: 'p1', label: 'UDP/TCP 646 | Label 18', protocol: 'OSPF + LDP', bidirectional: true },
          { fromId: 'p1', toId: 'pe2', label: 'UDP/TCP 646 | PHP Pop (imp-null)', protocol: 'OSPF + LDP', bidirectional: true },
        ],
      },
      lessons: [
        {
          id: 'mpls-operations-s1-l1',
          heading: 'MPLS Roles (LER, LSR, PE, P) & Forwarding Equivalence Classes',
          summary: 'Understand edge vs. core router functions and how FECs bind IP prefixes to unidirectional Label Switched Paths.',
          content: [
            'Traditional IP routers inspect the destination IP address at every hop using Longest-Prefix-Match (LPM) lookups, requiring every core router to carry full routing tables such as Internet or customer BGP prefixes. MPLS solves this by performing a single IP-to-label mapping at the domain edge and switching fixed-length labels across the core along unidirectional Label Switched Paths (LSPs).',
            'Every MPLS domain separates routers by position. A Label Edge Router (LER), called a Provider Edge (PE) router in service-provider cores, sits at the MPLS boundary where unlabeled packets enter (`Push`) or labeled packets exit (`Pop`). A transit Label Switch Router (LSR), called a Provider (P) router, sits inside the core and switches labels (`Swap`) without inspecting inner IP headers.',
            'A Forwarding Equivalence Class (FEC) is a group of packets treated identically by the forwarding plane—most commonly an IPv4 prefix and exact mask length in the routing table, such as a PE router’s `/32` `Loopback0`. The IGP (`OSPF` or `IS-IS`) calculates reachability to each FEC, while Label Distribution Protocol (LDP, Part 3) binds labels to non-BGP FECs across the core.',
          ],
          sequence: [
            {
              label: 'IGP Populates Reachability',
              detail: 'OSPF or IS-IS advertises exact `/32` PE loopback routes and core transit links into every PE and P routing table.',
            },
            {
              label: 'LDP Binds Labels to FECs',
              detail: 'Each LSR assigns a locally significant label to non-BGP FECs and advertises bindings to LDP peers (Part 3).',
            },
            {
              label: 'Ingress LER Imposes Label',
              detail: 'Ingress PE1 looks up the destination IP in CEF FIB (Part 2) and pushes the downstream transport label onto the packet.',
            },
            {
              label: 'Core LSR Switches & Egress Pops',
              detail: 'Core P routers swap labels using the LFIB (Part 2) until the penultimate router or egress PE removes the transport label.',
            },
          ],
          comparisonTable: {
            headers: ['Role / Term', 'Position in Domain', 'Primary Forwarding Table', 'Typical Label Operation'],
            rows: [
              ['Ingress `LER` (`PE1`)', 'MPLS domain entry boundary', 'CEF FIB (`show ip cef`)', 'Pushes one or more MPLS labels onto IP packet'],
              ['Core `LSR` (`P`)', 'Transit backbone hop', 'LFIB (`show mpls forwarding-table`)', 'Swaps incoming top label to downstream label (or PHP pops)'],
              ['Egress `LER` (`PE2`)', 'MPLS domain exit boundary', 'LFIB / CEF FIB (or VRF table)', 'Receives PHP-popped IP/VPN packet or pops final label'],
              ['`CE` Router', 'Outside MPLS domain', 'Customer IP RIB / FIB', 'Sends and receives standard unlabeled IP packets'],
            ],
          },
          callout: {
            type: 'architecture',
            title: 'How MPLS Enables a BGP-Free Core',
            body: 'Because core `P` routers switch exclusively on the outer LDP transport label bound to egress PE `/32` loopbacks, `P` routers do not need BGP enabled or customer/Internet BGP routes in their RIB—only PE routers run MP-BGP.',
          },
          keyTakeaways: [
            'MPLS maps packets to Forwarding Equivalence Classes (FECs) at the edge and forwards by fixed-length labels in the core.',
            '`LER` (`PE`) routers push and pop labels at the boundary; `LSR` (`P`) routers swap labels in transit without reading IP headers.',
            'LSPs are unidirectional: return traffic uses a separate reverse LSP signaled for the opposite PE loopback FEC.',
          ],
        },
        {
          id: 'mpls-operations-s1-l2',
          heading: '32-Bit MPLS Shim Header & Label Stack Framing',
          summary: 'Inspect the wire position, EtherTypes, and exact bit layout of the 4-byte MPLS Label Stack Entry.',
          content: [
            'On frame-mode media such as Ethernet, MPLS inserts one or more 32-bit (4-byte) Label Stack Entries—commonly called the shim header—between the Layer 2 header and the Layer 3 payload (RFC 3032). To tell the receiving NIC and forwarding engine that an MPLS stack follows Layer 2 instead of plain IPv4 (`0x0800`), Ethernet II sets EtherType `0x8847` for MPLS unicast or `0x8848` for MPLS multicast.',
            'Each 4-byte shim entry holds four fields: a 20-bit `Label`, 3 `TC` (`Traffic Class`, formerly `EXP`) bits for QoS markings, 1 `S` (`Bottom of Stack`) bit, and an 8-bit `TTL` hop counter. Multiple labels can be stacked back to back—for example, MPLS L3VPN pushes an outer LDP transport label above an inner MP-BGP VPN label.',
            'The `S` bit indicates where label parsing ends: outer labels carry `S=0`, while only the innermost label directly preceding the Layer 3 packet carries `S=1`. Once a router pops the `S=1` entry, it identifies the underlying protocol (such as IPv4 `0x4` or IPv6 `0x6` in the first payload nibble, or from the popped label context).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-mpls-shim',
              title: '32-Bit MPLS Label Stack Entry (Shim Header, RFC 3032 / 5462)',
              subtitle: 'Inserted between Layer 2 (Ethernet II EtherType 0x8847/0x8848) and the Layer 3 packet or inner MPLS label.',
              encapsulationStack: [
                'Ethernet II (EtherType 0x8847 unicast / 0x8848 multicast)',
                'MPLS Label Stack Entry (4 B)',
              ],
              totalOverheadBytes: '4 bytes per label (8 bytes for 2-label L3VPN stack)',
              fields: [
                {
                  name: 'Label',
                  bits: '20 bits',
                  offset: 'Bytes 0–2 (bits 0–19)',
                  valueExample: '24 (16–1048575)',
                  description: 'Locally significant 20-bit FEC identifier used by the LFIB (Part 2) to swap or pop. Values 0–15 are reserved special-purpose labels; 16–1048575 are assignable (Cisco IOS-XE dynamic default pool is 16–100000).',
                  colorTone: 'blue',
                },
                {
                  name: 'TC (formerly EXP)',
                  bits: '3 bits',
                  offset: 'Byte 2, bits 4–6 (0x0E)',
                  valueExample: '5 (EF / CS5 map)',
                  description: 'Traffic Class bits (renamed from Experimental by RFC 5462) carrying DiffServ CoS and ECN markings across the MPLS core. Copied or mapped from IP DSCP/Precedence at imposition.',
                  colorTone: 'amber',
                },
                {
                  name: 'S (Bottom of Stack)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 7 (0x01)',
                  valueExample: '1 (Bottom) / 0 (Stacked)',
                  description: 'Set to 1 on the innermost label immediately preceding the Layer 3 payload, and 0 on all outer stacked labels. Signals that no further MPLS shim headers follow.',
                  colorTone: 'emerald',
                },
                {
                  name: 'TTL',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '63',
                  description: 'Time-to-Live counter decremented by 1 at each LSR hop to prevent infinite forwarding loops. Initialized from IP TTL or set to 255 when TTL propagation is disabled (Part 2).',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'EXP Renamed to TC in RFC 5462',
            body: 'RFC 5462 formally renamed the 3-bit `EXP` (Experimental) field to `TC` (Traffic Class) to reflect its universal DiffServ QoS role. Cisco IOS-XE QoS syntax still retains the legacy `experimental` keyword in commands such as `match mpls experimental topmost`.',
          },
          keyTakeaways: [
            'MPLS unicast uses Ethernet II EtherType `0x8847` (`0x8848` for multicast) with a 4-byte shim header per label.',
            'Exact 32-bit layout: `Label` (`20 bits`), `TC`/`EXP` (`3 bits`), `S` (`1 bit`), and `TTL` (`8 bits`).',
            '`S=1` marks the bottom-of-stack label directly above Layer 3; stacked outer labels carry `S=0`.',
          ],
        },
        {
          id: 'mpls-operations-s1-l3',
          heading: 'Special-Purpose Labels (0–15) & Per-Platform Label Spaces',
          summary: 'Identify RFC 3032 reserved labels 0–15 and compare per-platform vs. per-interface label allocation.',
          content: [
            'RFC 3032 reserves label values `0` through `15` (designated base Special-Purpose Labels in RFC 7274) for control signaling and special forwarding behaviors rather than standard FEC bindings. Normal static and dynamic protocol labels (such as LDP and MP-BGP) begin at value `16` and extend up to `1048575`.',
            'Four reserved values appear across ENARSI operations: `0` (`IPv4 Explicit NULL`), `1` (`Router Alert`), `2` (`IPv6 Explicit NULL`), and `3` (`Implicit NULL`). Label `3` is signaled only inside control-plane messages (Part 3) to trigger Penultimate Hop Popping (Part 2) and never appears on the wire inside a data packet. Values `4–15` are reserved for IETF special-purpose extensions such as Generic Associated Channel (`13`) and OAM Alert (`14`).',
            'When an LSR assigns dynamic labels (`16–100000` by default on Cisco IOS-XE via `mpls label range`), it allocates them from either a per-platform or per-interface label space. On frame-mode Ethernet and point-to-point links, IOS-XE uses a **per-platform label space** (indicated by `:0` in LDP Identifiers such as `10.255.0.1:0`), sharing one global label pool across all interfaces so any link can accept the same incoming label for a FEC.',
          ],
          comparisonTable: {
            headers: ['Label Value', 'RFC Name', 'Appears on Wire?', 'Operational Meaning'],
            rows: [
              ['`0`', 'IPv4 Explicit NULL', 'Yes', 'Preserves outer shim entry (`TC`/`TTL`) to egress; egress pops and forwards (IPv4 or inner label per RFC 4182)'],
              ['`1`', 'Router Alert Label', 'Yes (non-BoS)', 'Instructs transit LSR to punt packet to software/control plane while preserving label context'],
              ['`2`', 'IPv6 Explicit NULL', 'Yes', 'IPv6 counterpart of Label `0`; preserves outer `TC`/`TTL` to egress for IPv6 or stacked forwarding'],
              ['`3`', 'Implicit NULL', 'No (control plane only)', 'Advertised via LDP so the penultimate LSR pops the outer label (`Pop Label` in LFIB) before forwarding'],
              ['`4–15`', 'Reserved / Special-Purpose', 'Varies (e.g., `13` GAL, `14` OAM)', 'Reserved by IETF (`7` Entropy Label Indicator, `13` GAL, `14` OAM Alert, `15` Extension)'],
              ['`16–1048575`', 'Assignable Label Pool', 'Yes', 'Dynamic LDP/BGP/RSVP and static labels (IOS-XE default dynamic pool `16–100000`)'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'Per-Platform (:0) vs. Legacy Per-Interface (:n) Label Space',
            body: 'Legacy ATM and Frame Relay cell-mode links used per-interface label spaces (`10.255.0.1:1`, `:2`) tied to physical VPI/VCI or DLCI ranges. Modern Cisco IOS-XE Ethernet cores use per-platform label space (`:0`), avoiding label exhaustion and simplifying ECMP and rerouting.',
          },
          keyTakeaways: [
            'Labels `0–15` are reserved; dynamic and static FEC labels use `16–1048575` (`16–100000` default pool on IOS-XE).',
            'Label `3` (`Implicit NULL`) exists only in control-plane signaling (`imp-null`); Labels `0` and `2` (`Explicit NULL`) travel on the wire.',
            'Per-platform label space (`:0`) lets any MPLS-enabled interface on a router switch the same incoming label for a FEC.',
          ],
        },
      ],
      keyTakeaways: [
        'MPLS decouples control-plane routing from data-plane switching by binding labels to Forwarding Equivalence Classes (FECs).',
        'A 32-bit MPLS shim header (`Label` 20 bits, `TC` 3 bits, `S` 1 bit, `TTL` 8 bits) sits after Ethernet II EtherType `0x8847` (`0x8848` multicast).',
        'Values `0–15` are special-purpose labels (`0`/`2` Explicit NULL, `1` Router Alert, `3` Implicit NULL); IOS-XE uses per-platform label space (`:0`).',
      ],
    },
    {
      id: 'mpls-operations-s2',
      heading: 'MPLS Forwarding Plane & Label Operations',
      summary:
        'Trace how RIB, LIB, LFIB, and CEF FIB cooperate to execute Push, Swap, and Pop actions, Penultimate Hop Popping (PHP), Explicit Null QoS preservation, and TTL propagation.',
      content: [
        'Once labels are bound to FECs, an MPLS router relies on coordinated control-plane and data-plane tables to move packets across an LSP. This part traces how the RIB, LIB, LFIB, and CEF FIB translate bindings into Push, Swap, and Pop actions, why Penultimate Hop Popping uses Implicit vs. Explicit Null, and how TTL propagation exposes or hides core hops.',
      ],
      lessons: [
        {
          id: 'mpls-operations-s2-l1',
          heading: 'Control-to-Data Plane Tables: RIB, LIB, LFIB & CEF FIB',
          summary: 'Separate the control-plane label repository (LIB) from data-plane switching tables (CEF FIB and LFIB).',
          content: [
            'MPLS separates storing every candidate label mapping from forwarding live packets at line rate. Rather than inspecting all received labels on every packet, Cisco IOS-XE compiles active forwarding decisions from the IP Routing Information Base (RIB) and Label Information Base (LIB) into two data-plane tables: the CEF Forwarding Information Base (FIB) and the Label Forwarding Information Base (LFIB).',
            'When LDP (Part 3) exchanges label bindings, the router populates the LIB (`show mpls ldp bindings`) with both its own locally assigned label and every label advertised by every LDP neighbor for a given FEC. Because Cisco IOS-XE defaults to Liberal Retention (Part 3), the LIB holds backup labels from non-best-path neighbors so failover requires no new signaling.',
            'For forwarding, ingress routers look up unlabeled IP packets in the CEF FIB (`show ip cef`), which combines the RIB best path with the downstream peer’s label to program an outgoing `Push` action. Transit LSRs look up labeled packets in the LFIB (`show mpls forwarding-table`), which pairs the local incoming label with the single best outgoing label and interface matching the current RIB next hop.',
          ],
          comparisonTable: {
            headers: ['Table', 'Plane', 'IOS-XE Command', 'Lookup Key & Role'],
            rows: [
              ['`RIB`', 'Control Plane', '`show ip route`', 'IP prefix/mask; determines best next-hop interface and IP via IGP/static/BGP'],
              ['`LIB`', 'Control Plane', '`show mpls ldp bindings`', 'FEC prefix; stores local label plus all neighbor-advertised labels'],
              ['`CEF FIB`', 'Data Plane (Ingress)', '`show ip cef <prefix>`', 'Unlabeled destination IP; triggers initial label `Push` at ingress PE'],
              ['`LFIB`', 'Data Plane (Transit/Egress)', '`show mpls forwarding-table`', 'Incoming local label; executes `Swap`, `Pop Label`, or `No Label`'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'CEF Is Mandatory for MPLS Forwarding',
            body: 'Ingress PE routers impose MPLS transport labels inside the CEF FIB adjacency rewrite (`ip cef`, enabled globally by default in IOS-XE), making active CEF mandatory for MPLS label imposition.',
          },
          keyTakeaways: [
            'The `LIB` (`show mpls ldp bindings`) is a control-plane database holding local and all neighbor labels for every FEC.',
            'The `CEF FIB` (`show ip cef`) pushes the initial label(s) onto unlabeled IP traffic entering the ingress PE.',
            'The `LFIB` (`show mpls forwarding-table`) switches incoming labeled packets using only the label matching the active RIB next hop.',
          ],
        },
        {
          id: 'mpls-operations-s2-l2',
          heading: 'Push, Swap, Pop & LFIB Forwarding Actions',
          summary: 'Decode Push, Swap, Pop Label, No Label, and Aggregate forwarding entries in Cisco IOS-XE.',
          content: [
            'Across an LSP, a packet undergoes three fundamental stack operations: `Push` (imposition) adds one or more 4-byte shim headers at the ingress LER, `Swap` replaces the topmost label at each transit LSR, and `Pop` (disposition) strips the topmost label at the penultimate or egress router.',
            'On an ingress PE, `show ip cef <prefix> detail` reveals the outgoing label stack pushed onto arriving IP packets. On a transit P router, `show mpls forwarding-table` displays each local incoming label alongside an `Outgoing Label` action that determines what leaves the router.',
            'Four `Outgoing Label` values appear in IOS-XE LFIB output: a numeric label (e.g., `24`) indicates a `Swap`; `Pop Label` strips the top label (leaving either plain IP or an inner VPN label); `No Label` strips the label stack and performs an IP lookup because the IGP next hop sent no LDP binding; and `Aggregate` pops the label for a summarized or connected VRF lookup.',
          ],
          sequence: [
            {
              label: 'Ingress PE Push',
              detail: 'PE1 matches destination IP in `CEF FIB`, pushes downstream label `18` (and inner VPN label if L3VPN), and sets Ethernet EtherType `0x8847`.',
            },
            {
              label: 'Core P Swap',
              detail: 'P1 matches incoming label `18` in `LFIB`, swaps it to P2’s advertised label `24`, decrements `TTL`, and forwards toward P2.',
            },
            {
              label: 'Penultimate Pop',
              detail: 'P2 matches label `24` with `Outgoing Label: Pop Label`, strips outer label `24`, and forwards remaining payload to egress PE2.',
            },
            {
              label: 'Egress Disposition',
              detail: 'PE2 receives either unlabeled IP (routed via FIB) or an exposed inner VPN label (switched directly in a single lookup).',
            },
          ],
          comparisonTable: {
            headers: ['LFIB Outgoing Label', 'Action Taken on Packet', 'Typical Cause'],
            rows: [
              ['Numeric (e.g., `24`)', 'Replaces top incoming label with `24` (`Swap`)', 'Normal transit hop where downstream LSR advertised label `24`'],
              ['`Pop Label`', 'Removes top MPLS label only (`imp-null`)', 'Penultimate hop before egress PE or directly connected route'],
              ['`No Label`', 'Strips label stack and performs IP RIB/FIB lookup', 'Downstream next hop is non-MPLS or failed to send an LDP binding'],
              ['`Aggregate`', 'Removes label and looks up aggregate/VRF prefix', 'Local summary route (`Null0`) or VRF multi-access connected prefix'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Pop Label vs. No Label in the LFIB',
            body: '`Pop Label` removes only the topmost label (preserving any inner L3VPN label) because the downstream neighbor signaled `Implicit Null` (`3`). `No Label` means no downstream label exists at all—signaling either an MPLS domain edge or a broken downstream LDP binding (Part 5).',
          },
          keyTakeaways: [
            'Ingress `Push` happens in `CEF FIB`; transit `Swap` and penultimate `Pop Label` happen in the `LFIB`.',
            '`Pop Label` strips only the outer transport label; `No Label` removes the stack because no downstream label exists.',
            '`Aggregate` triggers a secondary IP lookup for summarized or connected VRF prefixes.',
          ],
        },
        {
          id: 'mpls-operations-s2-l3',
          heading: 'Penultimate Hop Popping (PHP): Implicit Null vs. Explicit Null',
          summary: 'Compare Label 3 Implicit Null (PHP) against Label 0/2 Explicit Null for preserving outer TC/EXP QoS markings.',
          content: [
            'Without Penultimate Hop Popping (PHP), an egress PE receiving a labeled packet would perform two forwarding lookups: first an LFIB lookup to pop the outer transport label, then a second lookup on the exposed IP packet or inner VPN label. PHP eliminates that redundant LFIB pass at the egress edge.',
            'By default, an egress PE advertises reserved label `3` (`Implicit Null`, shown as `imp-null` in the LIB) via LDP for its directly connected and loopback prefixes. When the penultimate P router installs that binding, its LFIB records `Pop Label`—stripping the outer transport label one hop early so the egress PE performs only one final lookup.',
            'Popping the outer label prematurely creates a QoS limitation: the 3-bit `TC` (`EXP`) field inside that outer shim header is discarded before reaching the egress PE. When DiffServ Pipe or Short-Pipe QoS policies require the egress PE to inspect outer `TC` bits, configure `mpls ldp explicit-null` on the egress PE so it advertises reserved label `0` (IPv4) or `2` (IPv6) instead of `3`, keeping the outer header intact to egress.',
          ],
          comparisonTable: {
            headers: ['Attribute', 'Implicit Null (Default PHP)', 'Explicit Null'],
            rows: [
              ['Control-Plane Label Value', '`3` (`imp-null`)', '`0` (IPv4 `exp-null`) / `2` (IPv6)'],
              ['Appears on Wire?', 'No (triggers `Pop Label` at penultimate P)', 'Yes (penultimate P swaps outer label to `0` or `2`)'],
              ['Egress PE Lookup Count', 'Single lookup (exposed IP or inner VPN label)', 'Pop Explicit Null + IP/inner label lookup'],
              ['Outer `TC`/`EXP` QoS Preserved?', 'No (erased when outer label is popped at P)', 'Yes (outer `TC` bits arrive intact at egress PE)'],
              ['Cisco IOS-XE Command', 'Enabled by default', '`mpls ldp explicit-null` (on egress PE)'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Configure Explicit Null on the Egress PE',
            body: 'Because Explicit Null changes what the egress edge advertises upstream, `mpls ldp explicit-null` must be configured on the **egress PE** (optionally filtered with `for <prefix-acl> to <peer-acl>`), not on the penultimate P router.',
          },
          keyTakeaways: [
            'PHP uses `Implicit Null` (Label `3`) so the penultimate P router pops the outer transport label (`Pop Label`), saving an egress lookup.',
            'PHP erases outer `TC`/`EXP` QoS bits before the packet reaches the egress PE.',
            'Configuring `mpls ldp explicit-null` on the egress PE swaps the final hop to Label `0` (IPv4) or `2` (IPv6), preserving `TC`/`EXP` bits.',
          ],
        },
        {
          id: 'mpls-operations-s2-l4',
          heading: 'MPLS TTL Propagation & Core Hop Hiding',
          summary: 'Control how IP TTL interacts with MPLS shim TTL and hide internal core P hops from customer traceroutes.',
          content: [
            'To prevent infinite forwarding loops in the label data plane, every LSR decrements the topmost MPLS `TTL` field by `1` on arrival and drops any packet whose `TTL` reaches `0`. RFC 3443 defines two models for initializing that MPLS `TTL` at ingress imposition: Uniform mode (`TTL` propagation enabled) and Pipe mode (`TTL` propagation disabled).',
            'By default on Cisco IOS-XE (`mpls ip propagate-ttl`), ingress PEs copy `IP TTL - 1` into the MPLS shim `TTL` at imposition, and egress routers copy the smaller MPLS `TTL` back into the IP header on disposition. Consequently, when a customer runs `traceroute`, intermediate P routers decrement the MPLS `TTL` to `0` and generate ICMP Time Exceeded messages—exposing internal core hops.',
            'Disabling TTL propagation with `no mpls ip propagate-ttl` forces the ingress PE to write `255` into the MPLS `TTL` regardless of the incoming IP `TTL`. The IP `TTL` decrements only once at ingress PE and once at egress PE, making the transit MPLS core between ingress and egress PEs appear as a single hop to customers. Use `no mpls ip propagate-ttl forwarded` to hide core hops for transit traffic while preserving visibility for PE-originated traceroutes.',
          ],
          comparisonTable: {
            headers: ['IOS-XE Configuration', 'Imposed MPLS TTL', 'Customer Traceroute Sees Core Hops?', 'PE-Originated Traceroute Sees Core Hops?'],
            rows: [
              ['`mpls ip propagate-ttl` (Default)', 'Copied from `IP TTL - 1`', 'Yes (every P hop responds)', 'Yes'],
              ['`no mpls ip propagate-ttl`', 'Set to `255`', 'No (core appears as 1 hop)', 'No'],
              ['`no mpls ip propagate-ttl forwarded`', '`255` for transit; copied from IP TTL for local', 'No (transit traffic hides core)', 'Yes (local PE probes see P hops)'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Consistent PE Deployment for TTL Hiding',
            body: 'TTL imposition occurs only at the ingress PE where an unlabeled IP packet enters an LSP. Deploy `no mpls ip propagate-ttl` consistently on every PE router (and across core devices for uniformity) so both forward and return paths hide core hops.',
          },
          keyTakeaways: [
            'Default `mpls ip propagate-ttl` copies IP TTL into the MPLS shim header, exposing core P hops in customer `traceroute`.',
            '`no mpls ip propagate-ttl` initializes MPLS TTL to `255` at ingress PE imposition, hiding internal core hops.',
            'Adding `forwarded` hides transit customer traffic while allowing provider PEs to traceroute internal P hops.',
          ],
        },
      ],
      keyTakeaways: [
        '`LIB` stores all candidate LDP labels; `CEF FIB` handles ingress `Push`; `LFIB` handles transit `Swap` and penultimate `Pop Label`.',
        '`Pop Label` indicates downstream `Implicit Null` (`3`), while `No Label` indicates no downstream label binding exists.',
        'Configuring `mpls ldp explicit-null` (Label `0`/`2`) on egress PEs preserves outer `TC`/`EXP` QoS bits across the final hop.',
        'Disabling `mpls ip propagate-ttl` sets MPLS TTL to `255` at imposition so core P routers stay hidden from customer `traceroute`.',
      ],
    },
    {
      id: 'mpls-operations-s3',
      heading: 'Label Distribution Protocol (LDP)',
      summary:
        'Examine LDP discovery via UDP 646 Hellos, the LDP PDU, message, and TLV wire formats, TCP 646 session establishment, and label distribution/retention/control modes.',
      content: [
        'Label Distribution Protocol (LDP, RFC 5036) is the native Cisco IOS-XE protocol that binds labels to IGP routing prefixes across an MPLS core. This part follows the wire flow from UDP port 646 discovery and Transport Address selection through LDP PDU/TLV framing, TCP port 646 session setup, and label distribution modes.',
      ],
      lessons: [
        {
          id: 'mpls-operations-s3-l1',
          heading: 'LDP Discovery: Link & Targeted Hellos (UDP 646) and Router ID',
          summary: 'Trace multicast link discovery, unicast targeted Hellos, LDP Router ID selection, and the LDP PDU + Hello header.',
          content: [
            'Before two LSRs can exchange label bindings, they must discover one another using UDP port `646` Hello messages. On interfaces enabled with `mpls ip` (or `mpls ldp autoconfig` under OSPF/IS-IS), Cisco IOS-XE transmits **Basic Link Hellos** to the link-local multicast address `224.0.0.2` (`AllRouters`, IP `TTL 1`) every `5` seconds with a default `15`-second hold time.',
            'For non-directly-connected peers—such as L2VPN pseudowires (`AToM`), Remote LFA, or LDP Session Protection (Part 4)—LDP uses **Targeted Hellos** sent as unicast UDP port `646` packets with the `T` flag set to `1` (`10`-second interval and `90`-second default hold time on Cisco IOS-XE; `45`-second hold-time default per RFC 5036). Every LDP packet begins with a 10-byte LDP PDU Header carrying the 48-bit `LDP Identifier` (`<LSR ID>:<Label Space ID>`, e.g., `10.255.0.1:0`).',
            'Each Hello advertises the router’s `IPv4 Transport Address TLV` (`0x0401`), which defaults to the LDP Router ID: highest `up/up` loopback IPv4 address, else highest `up/up` non-loopback IPv4 address, or explicitly pinned via `mpls ldp router-id <intf> force`. Because the follow-up TCP session targets this Transport Address, both peers must hold an active IGP route to each other’s Transport Address unless overridden per link with `mpls ldp discovery transport-address interface`.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-ldp-pdu-hello',
              title: 'LDP PDU Header (10 B) & Hello Message (UDP 646, RFC 5036)',
              subtitle: 'Every LDP packet begins with a 10-byte PDU Header; Link and Targeted Hellos carry Common Hello Parameters (0x0400) and IPv4 Transport Address (0x0401) TLVs.',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17 UDP; dst 224.0.0.2 TTL 1 for link, unicast for targeted)',
                'UDP (src/dst port 646)',
                'LDP PDU Header (10 B) + Hello Message',
              ],
              totalOverheadBytes: '10-byte LDP PDU Header + 8-byte Hello Header + 16-byte Hello TLVs (34 B total)',
              fields: [
                {
                  name: 'Version',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '1 (0x0001)',
                  description: 'LDP protocol version number (always 1 per RFC 5036). Receivers drop PDUs with unsupported versions.',
                  colorTone: 'zinc',
                },
                {
                  name: 'PDU Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '30',
                  description: 'Total length in octets of the PDU excluding Version and PDU Length (total PDU bytes minus 4, covering the 6-byte LDP Identifier plus all enclosed messages).',
                  colorTone: 'cyan',
                },
                {
                  name: 'LDP Identifier: LSR ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '10.255.0.1',
                  description: 'Globally unique 32-bit LSR Router ID formatted like an IPv4 address (defaults to highest loopback IP on Cisco IOS-XE).',
                  colorTone: 'blue',
                },
                {
                  name: 'LDP Identifier: Label Space',
                  bits: '16 bits',
                  offset: 'Bytes 8–9',
                  valueExample: '0 (per-platform)',
                  description: 'Identifies the label space on the LSR. Value 0 indicates per-platform label space; non-zero values identify per-interface label spaces.',
                  colorTone: 'blue',
                },
                {
                  name: 'U-Bit & Hello Msg Type',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '0x0100 (U=0, Hello)',
                  description: '1-bit Unknown flag (0) plus 15-bit Message Type 0x0100 identifying an LDP Hello message.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Message Length',
                  bits: '16 bits',
                  offset: 'Bytes 12–13',
                  valueExample: '20',
                  description: 'Length in octets of the Message ID plus all Hello TLVs (excludes the 4 bytes of Type and Length).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Message ID',
                  bits: '32 bits',
                  offset: 'Bytes 14–17',
                  valueExample: '0x00000001',
                  description: 'Sender-assigned 32-bit message sequence identifier used to correlate messages and notifications.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Common Hello TLV Header',
                  bits: '32 bits',
                  offset: 'Bytes 18–21',
                  valueExample: 'Type 0x0400, Len 4',
                  description: 'Mandatory Hello TLV header (U=0, F=0, Type 0x0400, Length 4 octets) introducing the 4-byte Hello parameter value.',
                  colorTone: 'amber',
                },
                {
                  name: 'Hold Time',
                  bits: '16 bits',
                  offset: 'Bytes 22–23',
                  valueExample: '15 (IOS-XE link)',
                  description: 'Maximum seconds to retain the Hello adjacency without a new Hello. Value 0 requests defaults (15s link, 45s targeted); 0xFFFF means infinite.',
                  colorTone: 'amber',
                },
                {
                  name: 'T (Targeted Hello)',
                  bits: '1 bit',
                  offset: 'Byte 24, bit 0 (0x80)',
                  valueExample: '0 (Link) / 1 (Targeted)',
                  description: 'Set to 0 for multicast Link Hellos on directly connected interfaces and 1 for unicast Targeted Hellos across routed hops.',
                  colorTone: 'rose',
                },
                {
                  name: 'R (Request Targeted)',
                  bits: '1 bit',
                  offset: 'Byte 24, bit 1 (0x40)',
                  valueExample: '0 (Link) / 1 (Request)',
                  description: 'When set to 1, asks the receiving LSR to send periodic Targeted Hellos back to the originator.',
                  colorTone: 'rose',
                },
                {
                  name: 'Reserved',
                  bits: '14 bits',
                  offset: 'Bytes 24–25, bits 2–15',
                  valueExample: '0',
                  description: 'Must be zero on transmission and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'IPv4 Transport Address TLV',
                  bits: '64 bits',
                  offset: 'Bytes 26–33',
                  valueExample: '0x0401, Len 4, 10.255.0.1',
                  description: 'Optional TLV (Type 0x0401, Length 4) carrying the 32-bit IPv4 address used as the TCP port 646 session endpoint; defaults to UDP source IP if omitted.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Pinning LDP Router ID with force',
            body: 'Cisco IOS-XE selects the LDP Router ID non-preemptively at startup unless `mpls ldp router-id Loopback0 force` is configured. Adding `force` immediately tears down and re-establishes LDP sessions using `Loopback0` without requiring a process reload.',
          },
          keyTakeaways: [
            'Basic Link Hellos use UDP `646` multicast to `224.0.0.2` (`TTL 1`, `5s` hello / `15s` hold on IOS-XE); Targeted Hellos use unicast UDP `646` (`T=1`).',
            'Every LDP PDU opens with a 10-byte header containing `Version`, `PDU Length`, and the 48-bit `LDP Identifier` (`<LSR-ID>:0`).',
            'The Hello `IPv4 Transport Address TLV` (`0x0401`) advertises the TCP `646` endpoint—requiring IGP reachability to `Loopback0`.',
          ],
        },
        {
          id: 'mpls-operations-s3-l2',
          heading: 'LDP Message Header, TLV Format & Message Types',
          summary: 'Decode the 8-byte LDP Message Header, 4-byte TLV encoding, and all RFC 5036 message categories.',
          content: [
            'Inside an LDP PDU, one or more LDP messages follow a uniform Type-Length-Value architecture defined in RFC 5036 Sections 3.2–3.4. Each message begins with an 8-byte Message Header specifying the `U` (Unknown) bit, 15-bit `Message Type`, 16-bit `Message Length`, and 32-bit `Message ID`, followed by mandatory and optional TLV parameters.',
            'Every parameter inside an LDP message uses a 4-byte TLV header (`U` bit, `F` bit, 14-bit `Type`, 16-bit `Length`) plus a variable `Value` payload. If an LSR does not recognize a TLV Type, `U=0` tells it to abort the message and return a `Notification`, whereas `U=1` lets it ignore the unknown TLV (`F=1` permits forwarding the unknown TLV unmodified if the message is relayed).',
            'LDP defines four functional message families across UDP discovery and TCP sessions: Discovery (`Hello`), Session Management (`Initialization`, `KeepAlive`), Advertisement (`Address`, `Address Withdraw`, `Label Mapping`, `Label Request`, `Label Withdraw`, `Label Release`, `Label Abort Request`), and error signaling (`Notification`).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-ldp-msg-tlv',
              title: 'LDP Message Header (8 B) & Generic TLV Format (RFC 5036)',
              subtitle: 'Standard 8-byte LDP Message Header followed by 4-byte-header Type-Length-Value (TLV) parameters inside UDP/TCP 646 PDUs.',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6 TCP / Protocol 17 UDP)',
                'TCP 646 (Session) / UDP 646 (Hello)',
                'LDP PDU Header (10 B)',
                'LDP Message Header (8 B) + TLV',
              ],
              totalOverheadBytes: '8-byte Message Header + 4-byte TLV Header per parameter',
              fields: [
                {
                  name: 'U (Unknown Message)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 0 (0x80)',
                  valueExample: '0',
                  description: 'Governs unrecognized Message Types: 0 returns an Unknown Message Notification; 1 silently ignores the message.',
                  colorTone: 'rose',
                },
                {
                  name: 'Message Type',
                  bits: '15 bits',
                  offset: 'Bytes 0–1 (bits 1–15)',
                  valueExample: '0x0400 (Label Mapping)',
                  description: 'Identifies the message function: 0x0001 Notification, 0x0100 Hello, 0x0200 Init, 0x0201 KeepAlive, 0x0300 Address, 0x0400 Label Mapping.',
                  colorTone: 'blue',
                },
                {
                  name: 'Message Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '24',
                  description: 'Length in octets of the 4-byte Message ID plus all Mandatory and Optional TLVs in this message.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Message ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x0000001A',
                  description: '32-bit sender-assigned identifier echoed in Notification or Label Abort Request messages to reference a specific exchange.',
                  colorTone: 'zinc',
                },
                {
                  name: 'TLV U (Unknown TLV)',
                  bits: '1 bit',
                  offset: 'Byte 8, bit 0 (0x80)',
                  valueExample: '0',
                  description: 'When 0 and TLV Type is unknown, receiver notifies sender and rejects the whole message; when 1, unknown TLV is ignored.',
                  colorTone: 'rose',
                },
                {
                  name: 'TLV F (Forward Unknown)',
                  bits: '1 bit',
                  offset: 'Byte 8, bit 1 (0x40)',
                  valueExample: '0',
                  description: 'Used when U=1 and a relayed message carries an unknown TLV: 1 forwards the TLV unchanged; 0 drops the TLV before forwarding.',
                  colorTone: 'amber',
                },
                {
                  name: 'TLV Type',
                  bits: '14 bits',
                  offset: 'Bytes 8–9 (bits 2–15)',
                  valueExample: '0x0100 (FEC) / 0x0200 (Label)',
                  description: 'Identifies how the TLV Value is decoded (e.g., 0x0100 FEC, 0x0200 Generic Label, 0x0400 Common Hello, 0x0500 Common Session).',
                  colorTone: 'emerald',
                },
                {
                  name: 'TLV Length',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '8',
                  description: 'Length in octets of the TLV Value field only (excludes the 4-byte TLV Header).',
                  colorTone: 'cyan',
                },
                {
                  name: 'TLV Value',
                  bits: 'Variable',
                  offset: 'Bytes 12+',
                  valueExample: 'Prefix FEC 10.255.0.3/32 (Len 8) / Label 18 (Len 4)',
                  description: 'Variable-length parameter payload such as an 8-byte IPv4 /32 Prefix FEC element (0x0100) or a 4-byte Generic Label carrying a 20-bit label (0x0200).',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Category', 'Message Name (Hex Type)', 'Transport', 'Operational Purpose'],
            rows: [
              ['Discovery', '`Hello` (`0x0100`)', 'UDP `646`', 'Discovers directly connected or targeted peers and advertises Transport Address'],
              ['Session', '`Initialization` (`0x0200`) / `KeepAlive` (`0x0201`)', 'TCP `646`', 'Negotiates session parameters and verifies TCP session liveness'],
              ['Advertisement', '`Address` (`0x0300`) / `Address Withdraw` (`0x0301`)', 'TCP `646`', 'Advertises/removes all local interface IP addresses so peers map next hops to LDP IDs'],
              ['Label Binding', '`Label Mapping` (`0x0400`) / `Request` (`0x0401`)', 'TCP `646`', 'Distributes or requests FEC-to-label bindings (`FEC` `0x0100` + `Generic Label` `0x0200`)'],
              ['Label Cleanup', '`Label Withdraw` (`0x0402`) / `Release` (`0x0403`) / `Abort` (`0x0404`)', 'TCP `646`', 'Revokes stale FEC bindings, acknowledges release, or cancels pending requests'],
              ['Notification', '`Notification` (`0x0001`)', 'TCP `646`', 'Signals fatal errors or advisory status updates (e.g., bad session parameters)'],
            ],
          },
          keyTakeaways: [
            'LDP messages use an 8-byte header (`U`, `Type`, `Length`, `Message ID`) followed by 4-byte-header TLVs.',
            '`U` and `F` bits dictate whether an LSR rejects, ignores, or forwards unrecognized message types and TLVs.',
            '`Address` (`0x0300`) binds interface IPs to an LSR ID so peers correlate physical IGP next hops with LDP label bindings.',
          ],
        },
        {
          id: 'mpls-operations-s3-l3',
          heading: 'LDP Session Establishment (TCP 646) & State Machine',
          summary: 'Walk through Transport Address role election, TCP port 646 handshake, Initialization negotiation, and Oper convergence.',
          content: [
            'Once UDP port `646` Hellos establish bidirectional discovery, the two LSRs bring up a reliable TCP port `646` control session between their advertised Transport Addresses. To avoid duplicate simultaneous TCP connections, both peers compare their Transport Addresses as unsigned 32-bit integers: the router with the **numerically higher Transport Address** assumes the **active** role and initiates the TCP connection, while the lower address listens passively on port `646`.',
            'Immediately after the TCP three-way handshake completes (`Initialized`), the active LSR sends an `Initialization` (`0x0200`) message carrying the `Common Session Parameters TLV` (`0x0500`) and enters `OpenSent`. That TLV negotiates protocol version (`1`), `KeepAlive` hold time (Cisco IOS-XE default `180` seconds hold time, sending `KeepAlive` messages every `60` seconds when idle), advertisement discipline (DU vs. DoD), loop detection, maximum PDU length, and receiver LDP Identifier.',
            'If the passive LSR accepts those parameters, it replies with its own `Initialization` and `KeepAlive` (`OpenRec`). Once each side receives the peer’s `KeepAlive`, both transition to `Operational` (`State: Oper` in `show mpls ldp neighbor`) and immediately exchange `Address` and `Label Mapping` messages.',
          ],
          sequence: [
            {
              label: '1. Bidirectional UDP 646 Discovery',
              detail: 'Both LSRs exchange `Hello` messages (`224.0.0.2` or unicast targeted) containing their `LDP Identifier` and `IPv4 Transport Address`.',
            },
            {
              label: '2. Active vs. Passive Role Election',
              detail: 'Each peer compares local and remote 32-bit Transport Addresses; the numerically higher IP becomes active and opens TCP `646` toward the peer.',
            },
            {
              label: '3. TCP 646 Handshake (Initialized)',
              detail: 'TCP three-way handshake completes between the two Transport Addresses (`Loopback0` by default); both peers enter `Initialized`.',
            },
            {
              label: '4. Initialization Exchange (OpenSent / OpenRec)',
              detail: 'Active LSR sends `Initialization` (`OpenSent`); passive LSR validates `0x0500` parameters and replies with `Initialization` + `KeepAlive` (`OpenRec`), and active LSR responds with `KeepAlive` (`OpenRec`).',
            },
            {
              label: '5. KeepAlive Confirmation (Operational / Oper)',
              detail: 'Both sides receive `KeepAlive`, transition to `Operational` (`State: Oper`), and maintain TCP liveness (`60s` interval / `180s` holdtime default on IOS-XE).',
            },
            {
              label: '6. Address & Label Mapping Exchange',
              detail: 'Peers transmit `Address` TLVs listing all local IPs and stream `Label Mapping` messages to populate each other’s LIB.',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Securing LDP TCP/646 Sessions with MD5',
            body: 'Configure `mpls ldp neighbor <transport-ip> password <secret>` on both peers to enable TCP MD5 Signature Option (`Option 19`) on the TCP `646` session, preventing spoofed label-mapping injections.',
          },
          keyTakeaways: [
            'The peer with the numerically higher IPv4 Transport Address acts as the active peer and initiates TCP port `646`.',
            'LDP FSM states progress from `Initialized` through `OpenSent`/`OpenRec` to `Operational` (`State: Oper`).',
            'Cisco IOS-XE defaults to a `180s` LDP session hold time (`60s` KeepAlive timer) over TCP `646`.',
          ],
        },
        {
          id: 'mpls-operations-s3-l4',
          heading: 'Label Distribution, Retention & Control Modes',
          summary: 'Contrast Downstream Unsolicited vs. on Demand, Liberal vs. Conservative retention, and Independent vs. Ordered control.',
          content: [
            'RFC 3031 and RFC 5036 define three orthogonal policy modes that dictate when an LSR advertises labels, how long it keeps unused peer bindings, and whether it waits for downstream labels before advertising upstream. Understanding these modes explains why frame-mode MPLS converges rapidly during IGP reroutes.',
            'First, **Label Distribution Mode** governs who initiates bindings: **Downstream Unsolicited (DU)** pushes `Label Mapping` messages proactively to all LDP peers as soon as a route enters the RIB, whereas **Downstream on Demand (DoD)** advertises a label only after receiving an explicit `Label Request` (used in legacy ATM cell-mode). Second, **Label Retention Mode** governs storage: **Liberal Retention** stores all received labels in the LIB—even from non-best-path neighbors—allowing instant LFIB switchover on IGP reroute, whereas **Conservative Retention** discards labels not matching the current IGP next hop.',
            'Third, **LSP Control Mode** governs binding creation: **Independent Control** lets an LSR allocate and advertise a local label for a FEC immediately when the prefix exists in its RIB, while **Ordered Control** waits until the router is the egress LER or receives a downstream binding first. On frame-mode Ethernet interfaces, Cisco IOS-XE defaults to **Downstream Unsolicited**, **Liberal Retention**, and **Independent Control**, and by default binds labels only to non-BGP RIB prefixes.',
          ],
          comparisonTable: {
            headers: ['Mode Dimension', 'Options (RFC 3031 / 5036)', 'Cisco IOS-XE Frame-Mode Default', 'Operational Behavior'],
            rows: [
              ['Label Distribution', 'Downstream Unsolicited (`DU`) vs. Downstream on Demand (`DoD`)', '`Downstream Unsolicited`', 'LSRs push `Label Mapping` advertisements proactively without waiting for `Label Request`'],
              ['Label Retention', '`Liberal` vs. `Conservative`', '`Liberal`', 'LIB retains backup bindings from non-best-path peers for sub-second IGP failover'],
              ['LSP Control', '`Independent` vs. `Ordered`', '`Independent`', 'Each LSR assigns and advertises local labels immediately from its RIB without waiting downstream'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'Why Default IOS-XE LDP Excludes BGP Prefixes',
            body: 'Cisco IOS-XE LDP allocates labels exclusively for IGP, connected, and static non-BGP routes in the global RIB—never for BGP prefixes—so core `P` routers label only PE `/32` loopbacks while MP-BGP handles customer/Internet prefixes.',
          },
          keyTakeaways: [
            'Cisco IOS-XE frame-mode LDP defaults to `Downstream Unsolicited`, `Liberal Retention`, and `Independent Control`.',
            'Liberal Retention stores non-best-path labels in the LIB so LFIB cutover happens immediately after an IGP path change.',
            'LDP omits BGP routes by default, keeping core label tables focused on PE `/32` loopbacks and IGP FECs.',
          ],
        },
      ],
      keyTakeaways: [
        'LDP uses UDP `646` (`224.0.0.2` link / unicast targeted) for discovery and TCP `646` between Transport Addresses (`Loopback0`) for sessions.',
        'LDP PDUs share a 10-byte PDU Header, 8-byte Message Header (`U`, `Type`, `Length`, `ID`), and 4-byte-header TLVs (`U`, `F`, `Type`, `Length`).',
        'The numerically higher Transport Address opens TCP `646` (`Initialized` -> `OpenSent`/`OpenRec` -> `Oper`).',
        'IOS-XE frame-mode LDP runs `Downstream Unsolicited`, `Liberal Retention`, and `Independent Control` for non-BGP RIB routes.',
      ],
    },
    {
      id: 'mpls-operations-s4',
      heading: 'LDP Operational & Scalability Features',
      summary:
        'Configure LDP-IGP Synchronization (RFC 5443), LDP Session Protection, label allocation and advertisement filtering, and MPLS MTU sizing.',
      content: [
        'Production MPLS cores require safeguards beyond basic LDP adjacency so link flaps do not blackhole traffic, large label tables do not exhaust control-plane memory, and stacked labels do not exceed physical Ethernet limits. This part covers LDP-IGP Synchronization, Session Protection, inbound/outbound label filtering, and MPLS MTU overhead.',
      ],
      lessons: [
        {
          id: 'mpls-operations-s4-l1',
          heading: 'LDP-IGP Synchronization (RFC 5443)',
          summary: 'Prevent transient post-recovery blackholes by holding IGP link metric at maximum until LDP converges.',
          content: [
            'When a failed core link recovers, OSPF or IS-IS typically establishes a neighbor adjacency and recalculates SPF in under a second—before LDP completes its TCP port `646` handshake and finishes exchanging label bindings. Without synchronization, the IGP immediately shifts traffic onto the recovered link while the LFIB still lacks outgoing labels, blackholing MPLS L3VPN traffic.',
            'LDP-IGP Synchronization (RFC 5443) coordinates IGP routing preference with LDP readiness. When enabled via `mpls ldp sync` under `router ospf <pid>` (or `router isis`), the IGP advertises the link at maximum cost (`65535` in OSPF; maximum link metric in IS-IS) as long as the LDP session across that link is not yet synchronized.',
            'While the link carries maximum metric, the IGP routes traffic along healthy alternate MPLS paths if one exists. Once LDP reaches `Oper` and finishes initial label convergence, the IGP automatically restores the configured link metric. Operators can tune `mpls ldp igp sync holddown <msec>` globally to bound waiting if LDP never comes up, or `mpls ldp igp sync delay <sec>` per interface to allow extra label settling time.',
          ],
          sequence: [
            {
              label: '1. Core Link Recovers',
              detail: 'Physical interface returns to `up/up` and OSPF/IS-IS forms an adjacency ahead of LDP.',
            },
            {
              label: '2. IGP Advertises Max Metric',
              detail: 'Because LDP on the link is not yet synchronized, OSPF sets the link cost to `65535` so traffic remains on backup LSP paths.',
            },
            {
              label: '3. LDP Converges on TCP 646',
              detail: 'LDP finishes TCP `646` handshake (`State: Oper`) and exchanges initial `Label Mapping` bindings for all FECs.',
            },
            {
              label: '4. Normal Metric Restored',
              detail: 'LDP notifies the IGP (after any optional `sync delay`); OSPF restores the true link cost and shifts traffic cleanly onto the ready LSP.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'mpls ldp autoconfig vs. mpls ldp sync',
            body: '`mpls ldp autoconfig` under `router ospf` automatically enables `mpls ip` on OSPF interfaces, whereas `mpls ldp sync` prevents premature IGP traffic shift by holding OSPF cost at `65535` until LDP completes convergence.',
          },
          keyTakeaways: [
            'Without synchronization, faster IGP convergence drops MPLS packets while LDP TCP `646` is still exchanging bindings.',
            '`mpls ldp sync` under `router ospf` advertises link metric `65535` (RFC 5443) until LDP reaches `Oper` and syncs labels.',
            '`mpls ldp igp sync holddown` bounds wait time if LDP stays down, while `sync delay` waits briefly after `Oper` before restoring metric.',
          ],
        },
        {
          id: 'mpls-operations-s4-l2',
          heading: 'LDP Session Protection',
          summary: 'Preserve TCP 646 LDP sessions and LIB bindings across physical link flaps using automatic Targeted Hellos.',
          content: [
            'By default, an LDP session relies on Link Hellos (`224.0.0.2`) over directly connected interfaces. If a single physical link flaps—even when an alternate routed path connects the two routers’ `Loopback0` Transport Addresses—loss of Link Hellos tears down the TCP `646` session and purges all learned LIB bindings, forcing full session re-establishment and label relearning when the link returns.',
            'Enabling `mpls ldp session protection` globally instructs the router to establish unicast UDP `646` Targeted Hellos (`T=1`, Part 3) automatically with directly connected LDP peers using their `Loopback0` Transport Addresses. Because an alternate IGP path keeps those loopbacks reachable during a link flap, Targeted Hellos keep the discovery relationship alive.',
            'As a result, the TCP `646` session stays in `State: Oper` and retains every label binding inside the LIB (`Liberal Retention`). When the physical link recovers, link Hellos resume and the LFIB immediately switches back without TCP reconnection. Optionally restrict scope with `for <peer-acl>` or cap how long the targeted protection persists using `duration <seconds>` (unlimited by default on IOS-XE).',
          ],
          callout: {
            type: 'architecture',
            title: 'LDP Session Protection Complements LDP-IGP Sync',
            body: 'Session Protection keeps the TCP `646` session and LIB warm during single-link flaps across redundant rings, while LDP-IGP Sync ensures traffic does not return to a newly recovered link before label bindings are verified.',
          },
          keyTakeaways: [
            '`mpls ldp session protection` automatically triggers unicast Targeted Hellos (`UDP 646`) over alternate IGP paths.',
            'Preserving the TCP `646` session keeps learned labels inside the LIB during a direct-link flap, speeding up restoration.',
            'Use `for <acl>` and `duration <sec>` to limit which peers are protected and how long sessions survive without link Hellos.',
          ],
        },
        {
          id: 'mpls-operations-s4-l3',
          heading: 'LDP Label Allocation & Advertisement Filtering',
          summary: 'Scale MPLS control-plane memory by restricting LDP label allocation and peer advertisements to /32 loopbacks.',
          content: [
            'Out of the box, Cisco IOS-XE assigns and advertises an LDP label for every non-BGP prefix in the RIB, including point-to-point transit `/30` or `/31` subnets and campus/infrastructure networks. In large cores—especially MPLS L3VPN backbones that require LSPs strictly between PE `/32` loopbacks—allocating labels for transit links wastes LIB/LFIB memory and slows convergence.',
            'Cisco IOS-XE provides three filtering layers. First, **Local Label Allocation Filtering** (`mpls ldp label allocate global host-routes` or `prefix-list <name>`) stops the router from generating local labels for anything other than `/32` host routes or matched prefixes. Second, **Outbound Advertisement Filtering** suppresses default wildcard advertisements using `no mpls ldp advertise-labels`, then selectively permits them with `mpls ldp advertise-labels for <prefix-acl> [to <peer-acl>]`.',
            'Third, **Inbound Label Filtering** (`mpls ldp neighbor <transport-ip> labels accept <prefix-acl>`) drops unwanted `Label Mapping` entries received from a neighbor before installing them into the local LIB. While outbound `advertise-labels` changes withdraw filtered labels immediately, applying an inbound `labels accept` filter on an active session requires `clear mpls ldp neighbor` so the peer resends permitted bindings cleanly.',
          ],
          comparisonTable: {
            headers: ['Filtering Scope', 'Cisco IOS-XE Command', 'What It Filters'],
            rows: [
              ['Local Allocation', '`mpls ldp label allocate global {host-routes | prefix-list <name>}`', 'Restricts which RIB routes receive a local label in the LIB/LFIB'],
              ['Outbound Advertisement', '`no mpls ldp advertise-labels` + `mpls ldp advertise-labels for <acl> [to <peer-acl>]`', 'Controls which local label bindings are advertised to specific LDP peers'],
              ['Inbound Acceptance', '`mpls ldp neighbor <ip> labels accept <acl>`', 'Filters which neighbor-advertised FEC bindings enter the local LIB'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Disable Default Advertisements Before Applying for <acl>',
            body: 'Because IOS-XE defaults to advertising all local labels (`mpls ldp advertise-labels`), configuring `mpls ldp advertise-labels for ACL_LOOPBACKS` alone leaves wildcard advertising active unless preceded by `no mpls ldp advertise-labels`.',
          },
          keyTakeaways: [
            'Restricting labels to PE/P `/32` loopbacks shrinks LIB/LFIB size and reduces LDP churn across core transit links.',
            '`mpls ldp label allocate global host-routes` prevents local label generation for non-`/32` RIB prefixes.',
            'Outbound filtering requires `no mpls ldp advertise-labels` followed by `mpls ldp advertise-labels for <prefix-acl>`.',
          ],
        },
        {
          id: 'mpls-operations-s4-l4',
          heading: 'MPLS MTU Overhead & Jumbo-Frame Alignment',
          summary: 'Calculate 4-byte-per-label frame growth and align mpls mtu with Layer 2 switch jumbo MTU across the core.',
          content: [
            'Every 32-bit MPLS shim header inserted between Layer 2 and Layer 3 adds `4` bytes of encapsulation overhead. A standard `1500`-byte customer IPv4 packet carrying 1 transport label grows to `1504` bytes; a 2-label MPLS L3VPN packet (outer LDP transport + inner MP-BGP VPN label) grows to `1508` bytes; and a 3-label stack (e.g., MPLS TE/FRR + L3VPN) reaches `1512` bytes.',
            'If a router pushes labels onto a `1500`-byte IP packet with the `DF` (`Don’t Fragment`) bit set above its `mpls mtu`—or forwards a `1508`-byte labeled frame through an Ethernet switch whose Layer 2 payload limit is `1500` bytes—the oversized frame is silently dropped in transit (Part 5).',
            'To support stacked labels cleanly without fragmentation, raise physical/L2 MTU across intermediate Ethernet switches (such as `system mtu jumbo` or baby-giant MTU `1530`–`9216`) and configure `mpls mtu 1508` (or `1512+` / `1520` for 3+ labels) on core router interfaces. On IOS-XE, `mpls mtu` sets the maximum labeled packet size before fragmentation/drop and should match or stay within the physical interface `mtu`.',
          ],
          comparisonTable: {
            headers: ['Deployment Stack', 'Labels in Stack', 'Shim Overhead', 'Minimum Core MPLS MTU Needed'],
            rows: [
              ['Pure LDP IPv4 Transport', '1 label (Transport)', '`4` bytes', '`1504` bytes'],
              ['MPLS L3VPN (LDP + VPN)', '2 labels (Transport + VPN)', '`8` bytes', '`1508` bytes'],
              ['MPLS TE / FRR + L3VPN', '3 labels (FRR/TE + Transport + VPN)', '`12` bytes', '`1512` bytes'],
              ['Carrier Supporting Carrier / L2VPN + TE', '4+ labels', '`16+` bytes', '`1516+` bytes (commonly `1530`–`9000` baby-giant/jumbo)'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Raise L2 Switch MTU Alongside Router mpls mtu',
            body: 'Configuring `mpls mtu 1512` on a router interface alone fails if an intermediate Catalyst/Ethernet switch trunk still enforces a `1500`-byte Layer 2 payload limit and drops `1508`-byte frames (`0x8847`) on ingress.',
          },
          keyTakeaways: [
            'Each MPLS label stack entry adds `4` bytes (`1504 B` for 1 label, `1508 B` for 2-label L3VPN, `1512 B` for 3 labels).',
            'Exceeding interface `mpls mtu` (with `DF=1`) or intermediate L2 switch MTU causes silent drops for oversized labeled frames.',
            'Align `mpls mtu` (`1508`/`1512+`) on routers with baby-giant/jumbo MTU (`mtu` / `system mtu`) on every intermediate switch.',
          ],
        },
      ],
      keyTakeaways: [
        'LDP-IGP Synchronization (`mpls ldp sync`, RFC 5443) holds OSPF cost at `65535` until LDP reaches `Oper` and syncs labels.',
        'LDP Session Protection (`mpls ldp session protection`) uses Targeted Hellos over alternate IGP paths to keep TCP `646` alive across link flaps.',
        'Outbound label filtering requires `no mpls ldp advertise-labels` plus `mpls ldp advertise-labels for <acl>`, while `allocate global host-routes` limits local labels to `/32`s.',
        'Core interfaces require `mpls mtu 1508` (2 labels) or `1512+` (3 labels) and matching L2 switch MTU to prevent oversized frame drops.',
      ],
    },
    {
      id: 'mpls-operations-s5',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Isolate label-plane faults using MPLS OAM (ping/traceroute mpls) and diagnose broken LDP TCP sessions, /32 loopback FEC mismatches, No Label LFIB entries, and MTU blackholes.',
      content: [
        'Because MPLS traffic can silently fail inside the label plane even when standard IP reachability succeeds, troubleshooting requires checking both IGP/LDP control-plane alignment and LFIB data-plane switching. This final part covers MPLS OAM probing and maps the classic MPLS failure signatures back to Parts 1–4.',
      ],
      lessons: [
        {
          id: 'mpls-operations-s5-l1',
          heading: 'MPLS OAM: LSP Ping & LSP Traceroute (UDP 3503)',
          summary: 'Test pure label-plane forwarding and verify control-to-data-plane consistency with RFC 8029 echo probes.',
          content: [
            'Standard IP `ping` and `traceroute` fail to isolate MPLS forwarding breaks reliably because routers may fall back to unlabeled global IP routing if an LSP breaks partway across the core—hiding LFIB drops that still blackhole MPLS L3VPN traffic. MPLS OAM (`ping mpls ipv4` and `traceroute mpls ipv4`, RFC 8029) validates the label-switched data plane directly.',
            'An MPLS Echo Request encapsulates a UDP port `3503` payload inside an IPv4 packet destined to a loopback subnet address (`127.0.0.0/8`, such as `127.0.0.1`) with IP `TTL` set to `1`, then pushes the target FEC’s MPLS label stack on top. Because `127.0.0.0/8` is unroutable across transit interfaces, any LSR that loses its label or pops prematurely cannot forward the probe over plain IP and immediately reports the break.',
            'When running `traceroute mpls ipv4 <pe-lo0> 255.255.255.255`, successive probes increment the outer MPLS `TTL` (`1`, `2`, `3`, ...), listing each transit LSR’s label stack, downstream interface MTU, and return code (`!` for egress FEC match, `L` for normal transit label switch, or failure codes when an LSR lacks a valid FEC mapping).',
          ],
          sequence: [
            {
              label: '1. Verify IGP /32 Loopbacks',
              detail: 'Run `show ip route ospf` (or IS-IS) on every PE and P router to confirm exact `/32` reachability to all LDP Transport Addresses.',
            },
            {
              label: '2. Verify LDP Discovery & Oper Sessions',
              detail: 'Check `show mpls ldp discovery` and `show mpls ldp neighbor` to confirm UDP `646` Hellos progress to TCP `646` `State: Oper`.',
            },
            {
              label: '3. Verify CEF Push & LFIB Swap/Pop',
              detail: 'Inspect `show ip cef <pe-lo0> detail` on ingress PE and `show mpls forwarding-table <pe-lo0>` on P routers for missing or `No Label` entries.',
            },
            {
              label: '4. Trace the Label Plane with OAM',
              detail: 'Execute `ping mpls ipv4 <pe-lo0> 255.255.255.255` and `traceroute mpls ipv4 <pe-lo0> 255.255.255.255` to pinpoint the exact failing LSR hop.',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Why MPLS Echo Uses 127.0.0.0/8',
            body: 'Setting the inner IP destination to `127.0.0.1` guarantees that if a broken transit P router drops out of the LSP (`No Label`) and attempts IP fallback, it will not route the probe to the target PE—forcing the broken hop to expose itself.',
          },
          keyTakeaways: [
            'MPLS LSP Ping and Traceroute (`UDP 3503`, inner destination `127.0.0.0/8`) test pure label switching without silent IP fallback.',
            '`traceroute mpls ipv4 <prefix> <mask>` reveals each transit hop’s label mapping and downstream MTU.',
            'Always specify exact prefix and mask (e.g., `10.255.0.3 255.255.255.255`) matching the FEC in the LIB/LFIB.',
          ],
        },
        {
          id: 'mpls-operations-s5-l2',
          heading: 'Diagnosing Broken LDP Sessions, Missing /32 FECs & MTU Blackholes',
          summary: 'Correlate common CLI fault signatures with Transport Address reachability, loopback masks, label filters, and MTU mismatches.',
          content: [
            'Most ENARSI MPLS forwarding failures fall into four recognizable CLI patterns. When `show mpls ldp discovery` shows `xmit/recv` Hellos alongside `no route to transport addr` while `show mpls ldp neighbor` remains empty, the peer’s `Loopback0` is missing from the IGP or an ACL/CoPP policy is blocking TCP port `646` (Part 3).',
            'When `show mpls ldp neighbor` is `Oper` yet `show mpls forwarding-table` displays `No Label` (or ingress `show ip cef` shows `untagged`), check for an exact prefix/mask mismatch: configuring `Loopback0` as `/24` while OSPF defaults to advertising it as a `/32` stub host (without `ip ospf network point-to-point`), or summarizing PE loopbacks at an OSPF ABR, breaks LDP’s exact FEC match (Parts 1 and 2). Also verify `mpls ip` on every transit link and inspect outbound/allocation label filters (Part 4).',
            'Finally, when small ICMP pings succeed across the core while large TCP sessions or BGP updates hang, inspect physical/L2 switch MTU and router `mpls mtu`. Stacked 2-label (`1508` B) or 3-label (`1512` B) frames with `DF=1` drop silently wherever core interfaces remain at `1500` bytes (Part 4).',
          ],
          comparisonTable: {
            headers: ['Observed Symptom', 'Likely Root Cause', 'Diagnostic Command', 'Remediation'],
            rows: [
              ['`no route to transport addr` in `discovery`; `neighbor` empty', 'Peer `Loopback0` not in IGP, or ACL blocking TCP `646`', '`show mpls ldp discovery` / `show ip route <rid>`', 'Advertise `/32` `Loopback0` in OSPF/IS-IS and permit TCP `646`'],
              ['LFIB shows `No Label` or CEF shows `untagged`', 'Missing `mpls ip` on link, `/24` vs `/32` mask mismatch, ABR summary, or label filter', '`show mpls forwarding-table` / `show mpls ldp bindings`', 'Enable `mpls ip`, use `/32` loopbacks, stop ABR summarization, check label ACLs'],
              ['Brief packet loss right after link recovery', 'OSPF converged ahead of LDP TCP `646` label exchange', '`show mpls ldp igp sync`', 'Enable `mpls ldp sync` under `router ospf` / `router isis`'],
              ['Small pings pass; large TCP (`DF=1`) flows drop', 'Core L2 or router `mpls mtu` stuck at `1500` B for `1508–1512` B stacks', '`show mpls interfaces` / `show interfaces`', 'Raise L2 switch `system mtu jumbo` and set `mpls mtu 1508` (`1512+`)'],
              ['Egress PE QoS policy misses outer `TC`/`EXP` bits', 'Default PHP (`Implicit Null 3`) popped outer header at penultimate P', '`show mpls ldp bindings <pe-lo0>`', 'Configure `mpls ldp explicit-null` on the egress PE'],
            ],
          },
          keyTakeaways: [
            '`no route to transport addr` points directly to missing IGP reachability to the peer’s `Loopback0` Transport Address.',
            'LDP binds strictly to exact prefix/mask matches: `/24` loopback masks and ABR summarization break end-to-end FECs.',
            'Asymmetric `No Label` entries or missing `mpls ip` on a single transit P interface break L3VPN traffic even when global IP pings pass.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'UDP/646 Discovery Succeeds While TCP/646 Session Fails',
          triggerCondition: 'LDP is enabled on transit link (`mpls ip`), yet `Loopback0` is missing from OSPF/IS-IS or TCP `646` is filtered.',
          behavior:
            '`show mpls ldp discovery` reports `xmit/recv` Hellos with `no route to transport addr` (see Part 3), while `show mpls ldp neighbor` remains empty because the active peer cannot connect to TCP port `646`.',
          remediation:
            'Advertise `/32` `Loopback0` into the IGP on every core router, verify TCP `646` is permitted, or override link transport via `mpls ldp discovery transport-address interface` when loopback reachability is intentionally absent.',
          relatedProtocol: 'LDP (Part 3)',
        },
        {
          title: 'Non-/32 Loopback Mask & OSPF Summarization Mismatch',
          triggerCondition: 'PE `Loopback0` uses a `/24` mask while OSPF advertises a `/32` stub host, or an OSPF ABR summarizes PE loopbacks.',
          behavior:
            'Because LDP binds labels to exact prefix/mask FECs (see Parts 1 and 2), PE2 advertises a binding for `/24` while transit P routers hold `/32` in the RIB—leaving `No Label` in the LFIB and dropping L3VPN traffic.',
          remediation:
            'Configure PE/P `Loopback0` interfaces with `/32` masks (or `ip ospf network point-to-point`) and never summarize PE loopback `/32` routes at ABRs.',
          relatedProtocol: 'OSPF / LDP (Parts 1 & 2)',
        },
        {
          title: 'LFIB No Label / Untagged Traffic Drop on Transit Link',
          triggerCondition: 'LDP session is down on one transit link, `mpls ip` was omitted on one interface, or an outbound/allocation filter blocked the PE `/32` FEC.',
          behavior:
            'Transit P router displays `No Label` in `show mpls forwarding-table` (see Part 2) and strips the entire label stack, dropping L3VPN packets that have no global IP route.',
          remediation:
            'Verify `mpls ip` on every core transit interface, confirm `show mpls ldp neighbor` is `Oper`, and audit `mpls ldp label allocate` / `advertise-labels` ACLs (see Part 4).',
          relatedProtocol: 'LDP LFIB (Parts 2 & 4)',
        },
        {
          title: 'MTU Blackholing from Stacked MPLS Labels',
          triggerCondition: '1500-byte `DF=1` IP packets receive 2–3 MPLS labels (`1508–1512` bytes) across switches or routers limited to `1500`-byte MTU.',
          behavior:
            'Small ICMP pings and control protocols succeed while large TCP transfers stall or silently drop at transit links (see Part 4).',
          remediation:
            'Increase Layer 2 switch MTU (`mtu` / `system mtu jumbo`) and configure `mpls mtu 1508` (or `1512+` for 3-label stacks) across all core interfaces.',
          relatedProtocol: 'MPLS MTU (Part 4)',
        },
        {
          title: 'LDP-IGP Synchronization Blackhole After Link Recovery',
          triggerCondition: 'A failed core link recovers; OSPF reconverges in under a second while LDP TCP `646` requires several seconds to exchange bindings.',
          behavior:
            'Without synchronization (see Part 4), OSPF shifts traffic onto the recovered link before the LFIB receives outgoing labels, blackholing MPLS traffic until LDP finishes.',
          remediation:
            'Configure `mpls ldp sync` under `router ospf` (or `router isis`) so the IGP advertises maximum cost (`65535`) until LDP reaches `Oper` and completes sync.',
          relatedProtocol: 'OSPF / LDP (Part 4)',
        },
        {
          title: 'Implicit Null Stripping MPLS TC/EXP QoS Markings',
          triggerCondition: 'Egress PE enforces QoS matching MPLS `TC`/`EXP` bits toward a CE, while PHP pops the outer label at the penultimate P router.',
          behavior:
            'Default `Implicit Null` (Label `3`, see Part 2) instructs the penultimate P router to execute `Pop Label`, erasing outer `TC`/`EXP` markings before reaching the egress PE.',
          remediation:
            'Configure `mpls ldp explicit-null` on the egress PE so the penultimate P router swaps to Label `0` (`exp-null`), keeping `TC`/`EXP` bits intact.',
          relatedProtocol: 'MPLS QoS / PHP (Part 2)',
        },
        {
          title: 'Asymmetric TTL Propagation Configuration',
          triggerCondition: 'Provider disables TTL propagation (`no mpls ip propagate-ttl`) on PE1 but leaves default propagation enabled on PE2 or uses `forwarded` inconsistently.',
          behavior:
            'Forward traceroutes hide core P hops (`TTL 255` at imposition, see Part 2) while return paths expose internal P routers—or `forwarded` hides customer traceroutes while exposing hops to PE-originated probes.',
          remediation:
            'Apply `no mpls ip propagate-ttl` (or `no mpls ip propagate-ttl forwarded` intentionally) uniformly across every PE router.',
          relatedProtocol: 'MPLS TTL (Part 2)',
        },
        {
          title: 'BGP Prefixes Remain Unlabeled Under Default LDP Rules',
          triggerCondition: 'Operator expects LDP to assign labels to BGP-learned prefixes in `show mpls ldp bindings`.',
          behavior:
            'By default (see Part 3), Cisco IOS-XE LDP allocates labels solely for IGP, connected, and static non-BGP prefixes, preserving a BGP-free core via outer PE `/32` transport LSPs.',
          remediation:
            'Verify outer transport labels for BGP next-hop PE `/32` loopbacks rather than individual BGP prefixes, and use MP-BGP or BGP-LU for service/BGP labels.',
          relatedProtocol: 'BGP / LDP (Part 3)',
        },
      ],
      keyTakeaways: [
        'Use `ping mpls ipv4` and `traceroute mpls ipv4` (`UDP 3503`, `127.0.0.0/8`) to catch label-plane breaks hidden by IP fallback.',
        '`no route to transport addr` signals missing IGP reachability to `Loopback0`; `No Label` signals missing `mpls ip`, `/24` vs `/32` mismatch, or filtering.',
        'Coordinate `mpls mtu` with L2 switch jumbo MTU (`1508`/`1512+`), enable `mpls ldp sync`, and apply `explicit-null` / `no propagate-ttl` consistently on PEs.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-mpls-ldp-enable',
      title: 'Enable MPLS LDP with Router-ID & LDP-IGP Sync',
      mode: 'Global Config',
      syntax: 'mpls ldp router-id <intf> [force] / mpls ip',
      purpose:
        'Pin the LDP transport address to Loopback0, enable MPLS on core interfaces, and configure OSPF LDP sync.',
      exampleConfig: `mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface GigabitEthernet0/1
 ip address 10.0.12.1 255.255.255.252
 ip ospf network point-to-point
 mpls ip
 mpls mtu 1508
!
router ospf 1
 mpls ldp sync`,
      sampleOutput: `PE1# show mpls ldp neighbor
  Peer LDP Ident: 10.255.0.2:0; Local LDP Ident 10.255.0.1:0
      TCP connection: 10.255.0.2.646 - 10.255.0.1.51234
      State: Oper; Msgs sent/rcvd: 45/46; Downstream
      Up time: 00:34:12
      LDP discovery sources:
        GigabitEthernet0/1, Src IP addr: 10.0.12.2
      Addresses bound to peer LDP Ident:
        10.0.12.2       10.255.0.2`,
      annotations: [
        {
          token: 'mpls ldp router-id Loopback0 force',
          explanation: 'Locks LDP Transport Address to Loopback0 immediately without waiting for process reload.',
        },
        {
          token: 'State: Oper',
          explanation: 'Confirms TCP port 646 session is operational and exchanging label bindings.',
        },
        {
          token: 'mpls ldp sync',
          explanation: 'Holds OSPF link metric at 65535 after link-up until LDP session finishes converging.',
        },
      ],
    },
    {
      id: 'cmd-mpls-forwarding-table',
      title: 'Inspect LFIB & LIB Label Bindings',
      mode: 'Privileged EXEC',
      syntax: 'show mpls forwarding-table [<prefix>]',
      purpose:
        'Verify local-to-outgoing label mappings, PHP Pop Label entries, and outgoing interfaces in the LFIB.',
      exampleConfig: `P1# show mpls forwarding-table`,
      sampleOutput: `Local      Outgoing   Prefix           Bytes Label   Outgoing   Next Hop
Label      Label      or Tunnel Id     Switched      interface
16         Pop Label  10.255.0.1/32    1240          Gi0/1      10.0.12.1
17         Pop Label  10.255.0.3/32    2890          Gi0/2      10.0.23.2
18         21         10.255.0.4/32    0             Gi0/2      10.0.23.2`,
      annotations: [
        {
          token: 'Pop Label',
          explanation: 'Penultimate Hop Popping (PHP) triggered by Implicit Null (3) from directly connected PE.',
        },
        {
          token: '18 -> 21',
          explanation: 'P1 swaps incoming label 18 to outgoing label 21 toward downstream LSR.',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'mpls-l3vpn',
      targetTitle: 'MPLS Layer 3 VPN & MP-BGP',
      relationship: 'transports',
      explanation:
        'MPLS LDP provides the outer transport LSP between PE Loopback0 addresses that carries MP-BGP VPNv4 inner-labeled customer packets across P routers.',
      examScenario:
        'MP-BGP VPNv4 routes exist in VRF tables on PE1 and PE2, but data-plane pings fail because LDP is disabled on P1 or PE2 Loopback0 was summarized.',
    },
    {
      targetTopicId: 'ospf-advanced',
      targetTitle: 'OSPF v2 & v3 Advanced Operations',
      relationship: 'depends-on',
      explanation:
        'LDP relies on OSPF (or IS-IS) for exact /32 PE loopback reachability, next-hop selection, and mpls ldp autoconfig / mpls ldp sync.',
      examScenario:
        'Trace why LDP fails to form TCP 646 session despite UDP discovery succeeding: Loopback0 was omitted from OSPF area 0.',
    },
    {
      targetTopicId: 'network-assurance-troubleshooting',
      targetTitle: 'Network Assurance & Troubleshooting',
      relationship: 'monitors',
      explanation:
        'MPLS LSP ping and traceroute (ping mpls ipv4 / traceroute mpls ipv4) pinpoint broken label swaps inside an MPLS core.',
      examScenario:
        'Use traceroute mpls ipv4 10.255.0.3/32 to locate which transit P router dropped an LSP due to an ACL or missing mpls ip.',
    },
  ],
  labGuide: {
    title: 'Building an MPLS LDP Core & Verifying End-to-End Label Switching',
    estimatedMinutes: 35,
    difficulty: 'Intermediate',
    topologyPresetId: 'enarsi-mpls-vpn',
    objectives: [
      'Configure OSPF Area 0 underlay with /32 Loopback0 advertisements across PE1, P1, and PE2.',
      'Enable MPLS LDP with mpls ldp router-id Loopback0 force and mpls ldp sync.',
      'Verify Push, Swap, and PHP Pop Label actions across the LSP.',
    ],
    devices: [
      {
        name: 'PE1',
        role: 'Ingress Provider Edge LER',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.1/30)', 'Gi2 (CE1 link)', 'Lo0 (10.255.0.1/32)'],
      },
      {
        name: 'P1',
        role: 'Core Provider LSR',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.2/30)', 'Gi2 (10.0.23.1/30)', 'Lo0 (10.255.0.2/32)'],
      },
      {
        name: 'PE2',
        role: 'Egress Provider Edge LER',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.23.2/30)', 'Gi2 (CE2 link)', 'Lo0 (10.255.0.3/32)'],
      },
      {
        name: 'CE1',
        role: 'Customer Edge (Reference)',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (192.168.1.2/30)'],
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Verify OSPF /32 Loopback Reachability',
        instruction:
          'Confirm PE1, P1, and PE2 advertise their /32 Loopback0 interfaces in OSPF Area 0 without summarization.',
        verificationCommand: 'show ip route ospf',
        expectedResult: 'Every core router holds /32 OSPF routes for all peer Loopback0 addresses.',
      },
      {
        stepNumber: 2,
        title: 'Enable MPLS LDP on Core Interfaces',
        instruction:
          'Configure mpls ldp router-id Loopback0 force globally and mpls ip on PE1-P1 and P1-PE2 links.',
        cliHint: 'interface Gi1 -> mpls ip; router ospf 1 -> mpls ldp sync',
        verificationCommand: 'show mpls ldp neighbor',
        expectedResult: 'LDP sessions reach State: Oper between PE1-P1 and P1-PE2.',
      },
      {
        stepNumber: 3,
        title: 'Verify Push, Pop, and MPLS Traceroute',
        instruction:
          'Inspect show ip cef 10.255.0.3 on PE1 and show mpls forwarding-table on P1, then run traceroute mpls ipv4 10.255.0.3 255.255.255.255.',
        verificationCommand: 'show mpls forwarding-table 10.255.0.3',
        expectedResult: 'PE1 pushes an outer label; P1 executes Pop Label (imp-null) toward PE2.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom:
          'show mpls ldp discovery lists P1 on PE1 Gi1, but show mpls ldp neighbor is completely empty.',
        rootCause:
          'PE1 or P1 lacks an IGP route to the neighbor’s LDP Transport Address (Loopback0), or TCP port 646 is blocked.',
        fix: 'Ensure Loopback0 is advertised in OSPF Area 0 and verify TCP 646 connectivity.',
      },
      {
        symptom:
          'PE1 show ip cef 10.255.0.3 shows "no label" / untagged despite LDP Oper with P1.',
        rootCause:
          'PE2 Loopback0 was configured as a /24 and summarized, or an LDP label-allocation filter blocked /32 bindings.',
        fix: 'Configure PE2 Loopback0 as /32 (or ip ospf network point-to-point) and clear any restrictive mpls ldp label allocate filters.',
      },
    ],
  },
};
