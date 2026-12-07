import type { Topic } from '@/types/curriculum';

export const dmvpnArchitectureTopic: Topic = {
  id: 'dmvpn-architecture',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d2',
  blueprintCode: '2.3',
  title: 'DMVPN Phases 1–3, NHRP & IPsec',
  subtitle: 'Underlay/Overlay Separation, mGRE & NHRP Wire Headers, Phases 1–3, IGP/BGP Overlays, IPsec ESP & FVRF',
  summary:
    'Master DMVPN from wire headers upward: mGRE, NHRP, IPsec, and dynamic routing components; GRE and NHRP packet formats; Phases 1, 2, and 3 control/data planes; EIGRP, OSPF, and BGP overlays; IPsec Transport Mode, MTU/MSS, and Front-Door VRF isolation; and layered troubleshooting.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 65,
  protocolTags: ['DMVPN', 'EIGRP', 'OSPF', 'BGP', 'Security', 'VRF'],
  rfcReferences: ['RFC 2332', 'RFC 2784', 'RFC 2890', 'RFC 4303', 'RFC 3948', 'RFC 7296'],
  officialDocs: [
    {
      title: 'Security and VPN Configuration Guide: DMVPN, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_conn_dmvpn/configuration/xe-17/sec-conn-dmvpn-xe-17-guide.html',
      note: 'Covers DMVPN Phase 1–3, NAT-T aware DMVPN, per-tunnel QoS, and backup NHS.',
    },
    {
      title: 'RFC 2332 — NBMA Next Hop Resolution Protocol (NHRP)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2332',
    },
    {
      title: 'RFC 2784 & RFC 2890 — Generic Routing Encapsulation (GRE) and Key/Sequence Extensions',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2890',
    },
    {
      title: 'RFC 4303 — IP Encapsulating Security Payload (ESP)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4303',
    },
    {
      title: 'RFC 7296 — Internet Key Exchange Protocol Version 2 (IKEv2)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7296',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'DMVPN Hub (Next Hop Server - NHS)',
      roleInDomain:
        'Maintains the dynamic NHRP overlay-to-NBMA database, replicates multicast Hellos, summarizes spoke routes, and issues NHRP Redirect messages in Phase 3.',
      protocolExchange:
        'Terminates mGRE + IPsec tunnels from all spokes, responds to NHRP Registrations, and sends NHRP Traffic Indication (Redirect) packets.',
      failureImpact:
        'Without `ip nhrp map multicast dynamic` or `ip nhrp redirect`, routing adjacencies stall or spoke-to-spoke Phase 3 shortcuts never form.',
    },
    {
      equipmentType: 'DMVPN Spoke (Next Hop Client - NHC)',
      roleInDomain:
        'Registers its dynamic NBMA IP with the Hub NHS and establishes on-demand spoke-to-spoke mGRE/IPsec tunnels via NHRP Resolution.',
      protocolExchange:
        'Sends NHRP Registration Requests to the Hub, queries NHRP Resolution Requests for remote spoke LANs, and installs `%` CEF shortcuts (`ip nhrp shortcut`).',
      failureImpact:
        'Missing `ip nhrp shortcut` or conflicting `tunnel key` / `network-id` prevents spoke registration or leaves traffic hairpinned through the Hub.',
    },
    {
      equipmentType: 'ISP Underlay & NAT / Edge Firewall',
      roleInDomain:
        'Transports encrypted ESP / UDP 4500 (NAT-T) underlay traffic between Hub and Spoke public NBMA addresses.',
      protocolExchange:
        'Forwards IKEv2 (UDP 500/4500), IPsec ESP (Protocol 50), and translates spoke NBMA IPs when behind PAT/CGNAT.',
      failureImpact:
        'Blocking ESP/UDP 4500 or path MTU <1500 without `ip tcp adjust-mss 1360` breaks IPsec establishment or large TCP flows.',
    },
  ],
  prerequisites: ['eigrp-advanced', 'ospf-advanced', 'vrf-lite'],
  relatedTopicIds: [
    'eigrp-advanced',
    'ospf-advanced',
    'loop-prevention',
    'vrf-lite',
  ],
  sections: [
    {
      id: 'dmvpn-architecture-s1',
      heading: 'DMVPN Components & Overlay Architecture',
      summary:
        'Understand how mGRE, NHRP, IPsec, and dynamic routing combine to build zero-touch hub-and-spoke and on-demand spoke-to-spoke VPNs over an untrusted WAN underlay.',
      content: [
        'Dynamic Multipoint VPN (DMVPN) eliminates the `N(N-1)/2` configuration burden of static point-to-point site tunnels by pairing multipoint tunnel interfaces with dynamic peer discovery and encryption. This part introduces the four core technologies that make DMVPN work and explains how the physical underlay remains separated from the logical overlay.',
      ],
      equipmentDiagram: {
        id: 'eq-dmvpn-architecture',
        title: 'DMVPN Equipment Interaction & Multi-Plane Architecture',
        caption:
          'Spokes reach the Hub over the ISP underlay, authenticate with IPsec, register dynamically via NHRP, exchange overlay prefixes via IGP/BGP, and build on-demand spoke-to-spoke shortcuts in Phase 2/3.',
        nodes: [
          { id: 'spoke1', label: 'Spoke 1 (NHC)', role: 'mGRE + NHRP Client + FVRF', x: 14, y: 28, tone: 'blue' },
          { id: 'hub', label: 'Hub (NHS)', role: 'mGRE + NHRP Server + Redirect', x: 50, y: 24, tone: 'amber' },
          { id: 'spoke2', label: 'Spoke 2 (NHC)', role: 'mGRE + NHRP Client + FVRF', x: 86, y: 28, tone: 'emerald' },
          { id: 'isp', label: 'ISP Underlay & NAT/FW', role: 'ESP (Proto 50) / UDP 4500', x: 50, y: 76, tone: 'zinc' },
        ],
        links: [
          { fromId: 'spoke1', toId: 'hub', label: '1. IPsec + NHRP Reg + Overlay IGP/BGP', protocol: 'mGRE + IPsec', bidirectional: true },
          { fromId: 'hub', toId: 'spoke1', label: '2. NHRP Traffic Indication (Redirect)', protocol: 'NHRP Type 8', bidirectional: false },
          { fromId: 'spoke1', toId: 'spoke2', label: '3. NHRP Resolution + Direct Shortcut', protocol: 'mGRE + IPsec', bidirectional: true },
          { fromId: 'spoke1', toId: 'isp', label: 'Underlay NBMA (FVRF)', protocol: 'IPv4 / NAT-T', bidirectional: true },
          { fromId: 'hub', toId: 'isp', label: 'Static Public NBMA (203.0.113.1)', protocol: 'IPv4', bidirectional: true },
          { fromId: 'spoke2', toId: 'isp', label: 'Underlay NBMA (FVRF)', protocol: 'IPv4 / NAT-T', bidirectional: true },
        ],
      },
      lessons: [
        {
          id: 'dmvpn-architecture-s1-l1',
          heading: 'DMVPN Building Blocks (mGRE, NHRP, IPsec & Routing)',
          summary:
            'Explore the four layered protocols that let a single Hub Tunnel interface terminate unlimited dynamic spokes without per-spoke configuration.',
          content: [
            'Traditional site-to-site VPNs require static GRE tunnels and static crypto maps for every peer pair, forcing administrators to update Hub configurations whenever a branch is added or its ISP IP changes. DMVPN solves this scaling barrier by combining four complementary protocols that automate tunnel termination, peer discovery, encryption, and prefix exchange.',
            'First, Multipoint GRE (`mGRE`, Part 2) creates a single `Tunnel` interface without a fixed `tunnel destination`, allowing one interface to send encapsulated unicast and multicast packets to many peers. Second, Next Hop Resolution Protocol (`NHRP`, Part 3) acts like ARP for an NBMA cloud: spokes dynamically register their current public IP with the Hub, so the Hub provisions new spokes with zero per-spoke configuration.',
            'Third, IPsec (`tunnel protection ipsec profile`, Part 6) automatically spawns IKE and ESP Transport Mode Security Associations whenever NHRP learns a peer, replacing static crypto maps. Fourth, an overlay routing protocol (`EIGRP`, `OSPF`, or `BGP`, Part 5) advertises internal LAN subnets across `Tunnel0` without exposing private routes to the ISP.',
          ],
          comparisonTable: {
            headers: ['Building Block', 'Primary Role in DMVPN', 'Key IOS-XE Configuration', 'Deep Dive'],
            rows: [
              ['`mGRE` (`RFC 2784` / `2890`)', 'Single multipoint tunnel interface carrying unicast, multicast, and NHRP', '`tunnel mode gre multipoint`, `tunnel key <id>`', 'Part 2'],
              ['`NHRP` (`RFC 2332`)', 'Dynamic overlay-to-NBMA mapping, registration, and spoke-to-spoke resolution', '`ip nhrp nhs`, `ip nhrp map`, `ip nhrp redirect`/`shortcut`', 'Parts 3 & 4'],
              ['Dynamic Routing (`EIGRP`/`OSPF`/`BGP`)', 'Exchanges corporate LAN prefixes across the overlay `Tunnel0` subnet', '`no ip split-horizon`, `ip ospf network`, `bgp listen range`', 'Part 5'],
              ['`IPsec` (`RFC 4303` / `7296`)', 'Dynamic IKEv1/IKEv2 key exchange and ESP encryption per resolved peer', '`tunnel protection ipsec profile <name>` (`mode transport`)', 'Part 6'],
            ],
          },
          callout: {
            type: 'architecture',
            title: 'Zero-Touch Hub Provisioning',
            body: 'Because the Hub runs `mGRE` with dynamic NHRP registration and an `ipsec profile`, onboarding a new branch requires zero Hub configuration changes—provided the spoke uses valid IKE credentials, matching GRE `tunnel key` (Part 2), and the Hub’s static NBMA address.',
          },
          keyTakeaways: [
            'DMVPN integrates four protocols: `mGRE` for multipoint encapsulation, `NHRP` for dynamic peer mapping, `IPsec` for dynamic encryption, and `IGP`/`BGP` for overlay routing.',
            'Dynamic NHRP registration lets a Hub accept newly deployed spokes without static per-spoke peer entries.',
            'Spoke-to-spoke tunnels form on demand in Phase 2 and Phase 3 without maintaining permanent full-mesh configurations (Part 4).',
          ],
        },
        {
          id: 'dmvpn-architecture-s1-l2',
          heading: 'Underlay vs. Overlay Separation & Control/Data Planes',
          summary:
            'Distinguish NBMA underlay addresses from logical Tunnel overlay addresses and trace the startup sequence of a DMVPN cloud.',
          content: [
            'Every DMVPN router operates simultaneously in two distinct routing planes. The underlay network (Non-Broadcast Multi-Access, or NBMA) is the physical WAN transport—such as Internet broadband, LTE, or MPLS—that connects physical interface `GigabitEthernet0/0` addresses like `203.0.113.1` (Hub) and `198.51.100.11` (Spoke 1) and forwards encrypted ESP or NAT-T UDP `4500` packets (Part 6).',
            'The overlay network is the logical IP subnet shared by `Tunnel0` interfaces (such as `172.16.100.0/24`), along with all corporate branch LAN prefixes advertised across those tunnels. In NHRP terminology, the physical WAN IP is the NBMA address and the `Tunnel0` IP is the Protocol address.',
            'Separating these planes lets branches operate with dynamic DHCP or NATed public IPs on the underlay while keeping stable, deterministic IP addressing and routing policies on the overlay. Keeping underlay and overlay routing tables isolated (via Front-Door VRF, Part 6) prevents a router from accidentally routing underlay NBMA packets back into `Tunnel0`.',
          ],
          sequence: [
            {
              label: '1. Underlay IP Reachability',
              detail: 'Each spoke obtains a physical WAN IP and default route toward the ISP so it can reach the Hub’s fixed public NBMA IP (`203.0.113.1`).',
            },
            {
              label: '2. Dynamic IKE & IPsec Establishment',
              detail: 'When `Tunnel0` sends NHRP traffic toward `203.0.113.1`, the attached `ipsec profile` triggers IKEv1/IKEv2 and establishes an ESP Transport Mode SA (Part 6).',
            },
            {
              label: '3. NHRP Registration & Multicast Mapping',
              detail: 'Spoke 1 sends an NHRP Registration Request over the protected tunnel; the Hub records Spoke 1’s overlay-to-NBMA binding and adds it to dynamic multicast replication (Part 3).',
            },
            {
              label: '4. Overlay Routing & On-Demand Shortcuts',
              detail: 'EIGRP, OSPF, or BGP forms adjacencies across `Tunnel0` (Part 5), and in Phase 2/3 NHRP resolves remote spoke NBMA endpoints dynamically on demand (Part 4).',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Keep Underlay & Overlay Tables Separate',
            body: 'The Hub must maintain a reachable static or stable public NBMA IP on the underlay, whereas spokes can use dynamic DHCP or NATed WAN addresses. Never advertise the Hub’s underlay NBMA prefix inside the overlay routing protocol without Front-Door VRF isolation (Part 6).',
          },
          keyTakeaways: [
            'The underlay routes physical NBMA IP packets (`ESP` / `UDP 4500`); the overlay routes corporate traffic across logical `Tunnel0` Protocol addresses.',
            'DMVPN treats the WAN as an NBMA cloud where spokes do not natively receive Layer 2 broadcasts from one another.',
            'Startup follows a strict order: underlay IP reachability, IPsec SA setup, NHRP registration, and overlay IGP/BGP adjacency.',
          ],
        },
      ],
      keyTakeaways: [
        'DMVPN replaces static `N(N-1)/2` tunnel meshes with four coordinated layers: `mGRE`, `NHRP`, `IPsec`, and dynamic overlay routing.',
        'Dynamic NHRP registration allows a Hub to accept new spokes with zero per-spoke static peer configuration.',
        'Physical WAN NBMA addresses form the underlay plane, while logical `Tunnel0` Protocol addresses and branch LANs form the overlay plane.',
      ],
    },
    {
      id: 'dmvpn-architecture-s2',
      heading: 'GRE & Multipoint GRE (mGRE) Encapsulation',
      summary:
        'Inspect the RFC 2784 and RFC 2890 GRE wire header, calculate GRE encapsulation overhead, isolate clouds with tunnel key, and contrast point-to-point GRE with mGRE.',
      content: [
        'Generic Routing Encapsulation (GRE) wraps overlay IP packets, routing protocol multicasts, and NHRP signaling inside an outer IPv4 underlay packet (Protocol `47`). This part inspects every field in the RFC 2784 and RFC 2890 GRE header, explains `tunnel key` demultiplexing, and shows how multipoint GRE (`mGRE`) resolves outer destinations dynamically via NHRP.',
      ],
      lessons: [
        {
          id: 'dmvpn-architecture-s2-l1',
          heading: 'GRE Header Format & Fields (RFC 2784 / 2890)',
          summary:
            'Dissect the 4-byte base GRE header and RFC 2890 optional fields (`Checksum`, `Key`, and `Sequence Number`) on the wire.',
          content: [
            'IPsec Encapsulating Security Payload (ESP, Part 6) alone protects unicast IP packets between fixed endpoints, but it cannot natively carry routing protocol multicast traffic or NHRP control messages across multipoint links. GRE solves this by inserting a lightweight protocol-identifying shim header (IPv4 Protocol `47`) between the outer NBMA IPv4 header and the overlay payload.',
            'RFC 2784 defines a mandatory 4-byte base GRE header containing flag bits, a 3-bit `Version` (`0`), and a 16-bit `Protocol Type` carrying the EtherType of the encapsulated payload (`0x0800` for IPv4, `0x86DD` for IPv6, and `0x2001` for NHRP). RFC 2890 standardizes optional 4-byte `Key` and `Sequence Number` extensions controlled by the `K` and `S` flag bits.',
            'On Cisco IOS-XE DMVPN `Tunnel` interfaces, `C` (Checksum) and `S` (Sequence Number) default to `0` to minimize per-packet CPU overhead, while `K` is set to `1` whenever `tunnel key` is configured. A receiving router parses `C`, `K`, and `S` in strict wire order to determine how many optional 4-byte fields precede the inner payload.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-dmvpn-gre-header',
              title: 'GRE Header (RFC 2784 Base + RFC 2890 Optional Key & Sequence Extensions)',
              subtitle: 'Carried inside Outer IPv4 Protocol 47 (or encrypted inside IPsec ESP Transport Mode with Next Header 47).',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'Outer IPv4 (20 B, Protocol 47 GRE; or inside ESP Transport Mode)',
                'GRE Header (4 B base + 4 B Key when K=1)',
              ],
              totalOverheadBytes: '4 bytes base (8 bytes with RFC 2890 tunnel key; 28 bytes with Outer IPv4)',
              fields: [
                {
                  name: 'C (Checksum Present)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 0 (0x80)',
                  valueExample: '0 (DMVPN default)',
                  description: 'When set to 1, indicates that the optional 16-bit Checksum and 16-bit Reserved1 fields follow the base header. Defaults to 0 on Cisco IOS-XE DMVPN interfaces.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved (deprecated RFC 1701 R)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 1 (0x40)',
                  valueExample: '0 (RFC 2784/2890)',
                  description: 'Bit 1 carried R (Routing Present) in legacy RFC 1701; RFC 2784 deprecated source routing and folded bit 1 into reserved zero bits. Transmitted as 0 under RFC 2784/2890.',
                  colorTone: 'zinc',
                },
                {
                  name: 'K (Key Present)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 2 (0x20)',
                  valueExample: '1 (when tunnel key set)',
                  description: 'Defined in RFC 2890. Set to 1 when the optional 32-bit Key field is present to identify a specific GRE tunnel or DMVPN cloud.',
                  colorTone: 'amber',
                },
                {
                  name: 'S (Sequence Number Present)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 3 (0x10)',
                  valueExample: '0 (DMVPN default)',
                  description: 'Defined in RFC 2890. Set to 1 when the optional 32-bit Sequence Number field follows for strict packet ordering (tunnel sequence-datagrams).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Reserved0',
                  bits: '9 bits',
                  offset: 'Byte 0 bits 4–7 & Byte 1 bits 0–4',
                  valueExample: '0x000',
                  description: 'Reserved bits (replacing legacy RFC 1701 s, Recur, and Flags bits). Must be transmitted as 0 under RFC 2784/2890.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Ver (Version)',
                  bits: '3 bits',
                  offset: 'Byte 1, bits 5–7 (0x07)',
                  valueExample: '0 (RFC 2784 GRE)',
                  description: 'GRE protocol version number. Set to 0 for standard RFC 2784/2890 IP encapsulation (1 is reserved for PPTP GRE under RFC 2637).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Protocol Type',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x0800 (IPv4) | 0x2001 (NHRP)',
                  description: 'EtherType of the encapsulated inner packet: 0x0800 for IPv4 data, 0x86DD for IPv6 data, and 0x2001 for NHRP control messages.',
                  colorTone: 'blue',
                },
                {
                  name: 'Checksum (optional, if C=1)',
                  bits: '16 bits',
                  offset: 'Bytes 4–5 (present only if C=1)',
                  valueExample: 'Omitted when C=0',
                  description: 'One’s-complement IP checksum covering the GRE header and encapsulated payload; included only when C=1.',
                  colorTone: 'rose',
                },
                {
                  name: 'Reserved1 (optional, if C=1)',
                  bits: '16 bits',
                  offset: 'Bytes 6–7 (present only if C=1)',
                  valueExample: 'Omitted when C=0',
                  description: 'Must be zero on transmission when C=1 and ignored by the receiver.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Key (optional, if K=1)',
                  bits: '32 bits',
                  offset: 'Bytes 4–7 (when C=0, K=1; Bytes 8–11 if C=1)',
                  valueExample: '1000 (0x000003E8)',
                  description: 'RFC 2890 flow identifier populated from tunnel key <id>. Receiver verifies it matches the local Tunnel interface key to demultiplex multiple DMVPN clouds.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Sequence Number (optional, if S=1)',
                  bits: '32 bits',
                  offset: 'Bytes 8–11 (when C=0, K=1, S=1; Bytes 4–7 if C=0, K=0)',
                  valueExample: 'Omitted when S=0',
                  description: 'RFC 2890 monotonically increasing 32-bit packet counter used by receivers to detect or drop out-of-order datagrams.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          keyTakeaways: [
            'The mandatory GRE base header is `4` bytes (`Flags`, `Version=0`, `Protocol Type`) inside IPv4 Protocol `47`.',
            'GRE `Protocol Type` distinguishes inner payloads: `0x0800` (IPv4), `0x86DD` (IPv6), and `0x2001` (NHRP).',
            'Cisco IOS-XE DMVPN defaults to `C=0` and `S=0`, setting `K=1` (+4 bytes) whenever `tunnel key` is configured.',
          ],
        },
        {
          id: 'dmvpn-architecture-s2-l2',
          heading: 'GRE Overhead & Tunnel Key Cloud Isolation',
          summary:
            'Calculate total GRE encapsulation overhead and distinguish wire-carried `tunnel key` values from local `ip nhrp network-id` identifiers.',
          content: [
            'Standard GRE adds `24` bytes of overhead (`20`-byte outer IPv4 header plus `4`-byte base GRE header) before any optional fields or IPsec encryption. Enabling `tunnel key` adds the 4-byte RFC 2890 `Key` field (`28` bytes total for IPv4 + GRE), while enabling `tunnel checksum` or `tunnel sequence-datagrams` adds `4` bytes each.',
            'The `tunnel key <0-4294967295>` command is required when a router terminates multiple DMVPN clouds on the same physical source IP (for example, `Tunnel0` and `Tunnel1` both using `tunnel source GigabitEthernet0/0`). Because both tunnels share the same outer NBMA address and Protocol `47`, the 32-bit GRE `Key` is the only wire field that routes incoming decapsulated packets to the correct `Tunnel` interface.',
            'Do not confuse `tunnel key` with `ip nhrp network-id` (Part 3). The GRE `tunnel key` is transmitted in every GRE packet (`Bytes 4–7` when `C=0`) and must match across all Hub and Spoke routers in the same cloud; `ip nhrp network-id` is locally significant to each router’s NHRP database and is never placed in the GRE header.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'Mismatched tunnel key Silently Drops GRE Packets',
            body: 'If the Hub uses `tunnel key 1000` and a spoke uses `tunnel key 2000` (or omits `tunnel key` so `K=0`), outer IPsec SAs can still establish, yet every decapsulated GRE frame is silently discarded because the `Key` field fails interface demultiplexing.',
          },
          keyTakeaways: [
            'Unencrypted GRE overhead is `24` bytes (`20` B Outer IP + `4` B GRE), or `28` bytes when `tunnel key` (`K=1`) is configured.',
            'Matching `tunnel key` values across Hub and Spokes are mandatory for GRE decapsulation and multi-cloud isolation.',
            '`tunnel key` travels on the wire inside GRE; `ip nhrp network-id` is local to the router’s NHRP instance (Part 3).',
          ],
        },
        {
          id: 'dmvpn-architecture-s2-l3',
          heading: 'Point-to-Point GRE vs. Multipoint GRE (mGRE)',
          summary:
            'Contrast static `tunnel destination` lookups in point-to-point GRE against dynamic NHRP-driven encapsulation in mGRE.',
          content: [
            'Standard point-to-point GRE (`tunnel mode gre ip`) pairs a `tunnel source` with a single static `tunnel destination <nbma-ip>`. Every packet forwarded into that `Tunnel` interface inherits the exact same outer destination IP, restricting the interface to one peer (the model used by spokes in DMVPN Phase 1, Part 4).',
            'Multipoint GRE (`tunnel mode gre multipoint`) omits `tunnel destination` completely, turning a single `Tunnel` interface into a Non-Broadcast Multi-Access (NBMA) interface capable of communicating with hundreds of dynamic peers. To build the outer IPv4 header for an outgoing overlay packet, CEF queries the router’s NHRP cache (Part 3) using the overlay next-hop IP to obtain that peer’s underlay NBMA address.',
            'Because mGRE lacks a static peer mapping and does not support native Layer 2 broadcast discovery, an mGRE interface cannot forward any unicast or multicast packet until NHRP supplies a valid overlay-to-NBMA binding. Without a matching NHRP entry, CEF marks the adjacency incomplete and drops the packet with an encapsulation failure.',
          ],
          comparisonTable: {
            headers: ['Property', 'Point-to-Point GRE (gre ip)', 'Multipoint GRE (gre multipoint)'],
            rows: [
              ['Interface Mode', '`tunnel mode gre ip` (IOS-XE default)', '`tunnel mode gre multipoint`'],
              ['`tunnel destination` Command', 'Required (single fixed NBMA IP)', 'Omitted (forbidden on mGRE interfaces)'],
              ['Peers per `Tunnel` Interface', '1 peer only', 'Unlimited dynamic peers'],
              ['Outer Destination Lookup', 'Static from `tunnel destination` config', 'Dynamic per packet from NHRP mapping table'],
              ['DMVPN Role Usage', 'Phase 1 Spokes only (Part 4)', 'All Hubs (Phases 1–3) and Phase 2/3 Spokes'],
            ],
          },
          keyTakeaways: [
            'Point-to-point GRE hardcodes a single peer via `tunnel destination`; `mGRE` omits `tunnel destination` and resolves peers dynamically.',
            'An `mGRE` interface relies on the NHRP mapping table to populate the outer IPv4 destination address for every packet.',
            'Default GRE mode on Cisco IOS-XE is point-to-point; you must explicitly configure `tunnel mode gre multipoint`.',
          ],
        },
      ],
      keyTakeaways: [
        'GRE (RFC 2784/2890) adds a 4-byte base header (8 bytes with `tunnel key`) inside IPv4 Protocol `47` to transport IPv4 (`0x0800`), IPv6 (`0x86DD`), and NHRP (`0x2001`).',
        '`tunnel key` travels on the wire (`K=1`) to isolate multiple DMVPN clouds on one source interface and must match across peers.',
        '`mGRE` removes `tunnel destination` and delegates outer NBMA destination lookup to the NHRP control plane (Part 3).',
      ],
    },
    {
      id: 'dmvpn-architecture-s3',
      heading: 'NHRP Control Plane & Signaling',
      summary:
        'Master Next Hop Server and Client roles, dissect the RFC 2332 NHRP Fixed Header, Mandatory Part, and CIEs, inspect all eight NHRP message types, and manage dynamic spoke registration and holdtimes.',
      content: [
        'Next Hop Resolution Protocol (NHRP, RFC 2332) supplies the dynamic Layer 3-to-NBMA mapping database that allows multipoint GRE tunnels to operate without static per-spoke configuration. This part explains NHS and NHC roles, dissects the NHRP wire packet format, reviews every NHRP message type, and traces spoke registration and cache expiration.',
      ],
      lessons: [
        {
          id: 'dmvpn-architecture-s3-l1',
          heading: 'NHRP Architecture & Roles (NHS, NHC & Multicast Mapping)',
          summary:
            'Understand how Next Hop Server (NHS) and Next Hop Client (NHC) roles enable zero-touch spoke onboarding and multicast Hello replication.',
          content: [
            'On a traditional Ethernet segment, ARP resolves IP addresses to Layer 2 MAC addresses using broadcast frames. Because an IPsec/mGRE WAN underlay is a Non-Broadcast Multi-Access (NBMA) network with no native broadcast domain, DMVPN uses Next Hop Resolution Protocol (NHRP, RFC 2332) to dynamically map overlay `Tunnel0` Protocol addresses (and in Phase 3, remote LAN prefixes) to underlay NBMA IP addresses.',
            'NHRP divides devices into two roles. The Hub operates as the Next Hop Server (NHS), maintaining an authoritative mapping database learned dynamically from registering spokes. Each Spoke operates as a Next Hop Client (NHC), statically configured with the Hub’s overlay IP (`ip nhrp nhs <hub-tun>`), static NBMA mapping (`ip nhrp map <hub-tun> <hub-nbma>`, mandatory on mGRE spokes; Phase 1 spokes define `tunnel destination`, Part 4), and static multicast mapping (`ip nhrp map multicast <hub-nbma>`).',
            'Because GRE over IPv4 cannot broadcast or multicast natively on the underlay, the Hub configures `ip nhrp map multicast dynamic`. Whenever a spoke registers with the NHS, the Hub adds that spoke’s NBMA IP to a dynamic multicast replication list, automatically sending unicast-encapsulated copies of routing protocol Hellos (such as EIGRP `224.0.0.10` or OSPF `224.0.0.5`, Part 5) to every active spoke.',
          ],
          comparisonTable: {
            headers: ['Parameter / Mechanism', 'Hub (NHS)', 'Spoke (NHC)'],
            rows: [
              ['Static NHRP Peer Mapping', 'None required for dynamic spokes', '`ip nhrp map <hub-tun> <hub-nbma>` required'],
              ['NHS Pointer', 'Not configured (Hub is the NHS)', '`ip nhrp nhs <hub-tun>` points to Hub overlay IP'],
              ['Multicast Replication', '`ip nhrp map multicast dynamic` replicates to all registered spokes', '`ip nhrp map multicast <hub-nbma>` sends Hellos only to Hub'],
              ['`ip nhrp network-id <id>`', 'Mandatory to enable NHRP on interface (local significance)', 'Mandatory to enable NHRP on interface (local significance)'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'Local Significance of ip nhrp network-id',
            body: 'Although operational standards keep `ip nhrp network-id` identical across a cloud, the value is strictly locally significant on each router to separate multiple NHRP domains on the same chassis and is never carried inside NHRP packets—unlike GRE `tunnel key`, which travels on the wire and must match.',
          },
          keyTakeaways: [
            'NHRP acts as a client-server NBMA address resolver, pairing the Hub (`NHS`) with dynamically registering Spokes (`NHC`).',
            '`ip nhrp map multicast dynamic` on the Hub automatically replicates IGP multicast Hellos to all registered spokes without static per-spoke configuration.',
            '`ip nhrp network-id` enables NHRP locally on a `Tunnel` interface; omitting it disables NHRP processing completely.',
          ],
        },
        {
          id: 'dmvpn-architecture-s3-l2',
          heading: 'NHRP Fixed Header, Mandatory Part & CIE Format (RFC 2332)',
          summary:
            'Inspect every field of the 20-byte NHRP Fixed Header, the Mandatory Part, and the Client Information Entry (CIE) carried inside GRE Protocol 0x2001.',
          content: [
            'NHRP control messages travel encapsulated inside GRE with GRE `Protocol Type` set to `0x2001` (protected by IPsec ESP in production DMVPN). Per RFC 2332, every NHRP packet begins with a 20-byte Fixed Header containing address-family identifiers, hop count, packet length, checksum, extension offset, and the operation type (`ar$op.type`).',
            'Immediately following byte 19 of the Fixed Header is the Mandatory Part, which starts with 8 bytes of common control fields (`Src Proto Len`, `Dst Proto Len`, 16-bit `Flags`, and 32-bit `Request ID`) followed by the variable-length Source NBMA, Source Protocol, and Destination Protocol addresses. In `Error Indication` (`type 7`), the 4-byte `Request ID` slot instead holds `Error Code` and `Error Offset` ahead of the offending NHRP packet; `Traffic Indication` (`type 8`, Part 4) similarly echoes the hairpinned packet header.',
            'Request and reply packets carry one or more Client Information Entries (CIEs) after the Mandatory Part. Each CIE specifies a status `Code` (`0` for positive ACK), `Prefix Length`, client `MTU`, `Holding Time`, preference, and the resolved Client NBMA-to-Protocol mapping—allowing Phase 3 (Part 4) resolution replies to bind an entire spoke LAN prefix (such as `/24`) to the target spoke’s NBMA address.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-dmvpn-nhrp-fixed',
              title: 'NHRP Fixed Header (20 Bytes, RFC 2332)',
              subtitle: 'Encapsulated inside GRE (Protocol Type 0x2001) at bytes 0–19 of every NHRP message.',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'Outer IPv4 (20 B, Proto 47 GRE or inside ESP Transport Mode)',
                'GRE Header (4–8 B, Protocol Type 0x2001)',
                'NHRP Fixed Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes (precedes Mandatory Part and CIEs)',
              fields: [
                {
                  name: 'ar$afn (Address Family Number)',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '1 (0x0001 = IPv4)',
                  description: 'IANA Address Family Number specifying the NBMA underlay address family (1 for IPv4, 2 for IPv6).',
                  colorTone: 'zinc',
                },
                {
                  name: 'ar$pro.type (Protocol Type)',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x0800 (IPv4)',
                  description: 'Overlay internetwork protocol EtherType (0x0800 for IPv4, 0x86DD for IPv6, or 0x0080 for SNAP-encoded protocols).',
                  colorTone: 'blue',
                },
                {
                  name: 'ar$pro.snap',
                  bits: '40 bits',
                  offset: 'Bytes 4–8',
                  valueExample: '0x0000000000',
                  description: 'Five-octet IEEE SNAP OUI/PID qualifier used only when ar$pro.type is 0x0080; set to all zeros for standard IPv4/IPv6 overlay tunnels.',
                  colorTone: 'zinc',
                },
                {
                  name: 'ar$hopcnt (Hop Count)',
                  bits: '8 bits',
                  offset: 'Byte 9',
                  valueExample: '255',
                  description: 'Maximum number of NHS hops an NHRP packet can traverse. Decremented by 1 at each forwarding NHS and dropped if it reaches 0.',
                  colorTone: 'cyan',
                },
                {
                  name: 'ar$pktsz (Packet Size)',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '60 (or 68 with 8 B extension)',
                  description: 'Total length of the NHRP packet in octets, from byte 0 of the Fixed Header through all CIEs and optional extensions.',
                  colorTone: 'cyan',
                },
                {
                  name: 'ar$chksum (Checksum)',
                  bits: '16 bits',
                  offset: 'Bytes 12–13',
                  valueExample: '0x9B42',
                  description: 'Standard 16-bit one’s-complement IP checksum calculated across the entire NHRP packet starting at byte 0.',
                  colorTone: 'cyan',
                },
                {
                  name: 'ar$extoff (Extension Offset)',
                  bits: '16 bits',
                  offset: 'Bytes 14–15',
                  valueExample: '60 (or 0 if no extensions)',
                  description: 'Byte offset from the start of the NHRP Fixed Header to the first optional Extension TLV (0 if no extensions are present).',
                  colorTone: 'zinc',
                },
                {
                  name: 'ar$op.version (Version)',
                  bits: '8 bits',
                  offset: 'Byte 16',
                  valueExample: '1 (RFC 2332 NHRP)',
                  description: 'NHRP protocol version number (1 for RFC 2332). Receivers discard packets with unsupported version numbers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'ar$op.type (Packet Type)',
                  bits: '8 bits',
                  offset: 'Byte 17',
                  valueExample: '3 (Reg Req) | 1 (Res Req) | 8 (Traffic Ind)',
                  description: 'Identifies the NHRP operation: RFC 2332 defines 1 Resolution Req, 2 Resolution Reply, 3 Registration Req, 4 Registration Reply, 5 Purge Req, 6 Purge Reply, 7 Error Ind; DMVPN Phase 3 adds extension 8 Traffic Ind (Redirect).',
                  colorTone: 'amber',
                },
                {
                  name: 'ar$shtl (Src NBMA Type/Len)',
                  bits: '8 bits',
                  offset: 'Byte 18',
                  valueExample: '0x04 (Type 0, Len 4 B)',
                  description: 'Bit 7 is reserved (0), bit 6 indicates format (0 = NSAP/IP, 1 = E.164), and bits 5–0 carry Source NBMA octet length (4 for IPv4, 16 for IPv6).',
                  colorTone: 'emerald',
                },
                {
                  name: 'ar$sstl (Src Subaddr Type/Len)',
                  bits: '8 bits',
                  offset: 'Byte 19',
                  valueExample: '0x00 (Omitted)',
                  description: 'Encodes Source NBMA subaddress type and length (0 on IPv4/IPv6 NBMA networks where subaddresses are unused).',
                  colorTone: 'zinc',
                },
              ],
            },
            {
              id: 'hdr-dmvpn-nhrp-mandatory',
              title: 'NHRP Mandatory Part & Client Information Entry (RFC 2332)',
              subtitle: 'Follows immediately at byte 20 after the Fixed Header to convey addresses, flags, Request IDs, prefix masks, and holding times.',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'Outer IPv4 (20 B, Proto 47 GRE or inside ESP Transport Mode)',
                'GRE Header (4–8 B, Protocol Type 0x2001)',
                'NHRP Fixed Header (20 B)',
                'NHRP Mandatory Part + CIE (40 B for IPv4 with 1 CIE)',
              ],
              totalOverheadBytes: '40 bytes for IPv4 (20 B Mandatory Part + 20 B per IPv4 CIE)',
              fields: [
                {
                  name: 'Src Proto Len',
                  bits: '8 bits',
                  offset: 'Byte 0 (Packet byte 20)',
                  valueExample: '4 (IPv4)',
                  description: 'Length in octets of the Source Protocol Address (4 for IPv4, 16 for IPv6).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Dst Proto Len',
                  bits: '8 bits',
                  offset: 'Byte 1 (Packet byte 21)',
                  valueExample: '4 (IPv4)',
                  description: 'Length in octets of the Destination Protocol Address (4 for IPv4, 16 for IPv6).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags',
                  bits: '16 bits',
                  offset: 'Bytes 2–3 (Packet bytes 22–23)',
                  valueExample: '0x8002 (Reg: U=1, NAT=1) | 0x9000 (Res: Q=1, U=1)',
                  description: 'Message-specific flags. In Registration Req/Reply: bit 0 (0x8000) is U (Uniqueness) and bit 14 (0x0002) is Cisco NAT support. In Resolution Req/Reply: Q (0x8000, router), A (0x4000, authoritative), D (0x2000, destination stable in Reply), U (0x1000, uniqueness), and S (0x0800, source stable).',
                  colorTone: 'amber',
                },
                {
                  name: 'Request ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7 (Packet bytes 24–27)',
                  valueExample: '0x00000015',
                  description: 'Unique 32-bit identifier paired with Source Address to match Replies to pending Requests (in Error Indication, this 4-byte slot carries Error Code and Error Offset).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Source NBMA Address',
                  bits: '32 bits (IPv4)',
                  offset: 'Bytes 8–11 (Packet bytes 28–31)',
                  valueExample: '198.51.100.11',
                  description: 'Variable-length underlay NBMA address of the originating station (sized by ar$shtl).',
                  colorTone: 'blue',
                },
                {
                  name: 'Source Protocol Address',
                  bits: '32 bits (IPv4)',
                  offset: 'Bytes 12–15 (Packet bytes 32–35)',
                  valueExample: '172.16.100.11',
                  description: 'Variable-length overlay Tunnel IP address of the originating station (sized by Src Proto Len).',
                  colorTone: 'blue',
                },
                {
                  name: 'Destination Protocol Address',
                  bits: '32 bits (IPv4)',
                  offset: 'Bytes 16–19 (Packet bytes 36–39)',
                  valueExample: '10.20.2.1',
                  description: 'Variable-length target overlay address to resolve or register (sized by Dst Proto Len).',
                  colorTone: 'blue',
                },
                {
                  name: 'CIE Code',
                  bits: '8 bits',
                  offset: 'CIE Byte 0 (Packet byte 40)',
                  valueExample: '0 (Positive ACK)',
                  description: 'Response status for this CIE: 0 indicates positive acknowledgment, while non-zero values signal NAK reasons (such as 14 for non-unique address conflict).',
                  colorTone: 'emerald',
                },
                {
                  name: 'CIE Prefix Length',
                  bits: '8 bits',
                  offset: 'CIE Byte 1 (Packet byte 41)',
                  valueExample: '24 (or 32 for host)',
                  description: 'Equivalence-class prefix mask length in bits (32 for a single Tunnel IP, or /24 for a Phase 3 spoke LAN summary binding).',
                  colorTone: 'emerald',
                },
                {
                  name: 'CIE Unused',
                  bits: '16 bits',
                  offset: 'CIE Bytes 2–3 (Packet bytes 42–43)',
                  valueExample: '0x0000',
                  description: 'Reserved field in the CIE header; transmitted as zero and ignored by receivers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'CIE Maximum Transmission Unit (MTU)',
                  bits: '16 bits',
                  offset: 'CIE Bytes 4–5 (Packet bytes 44–45)',
                  valueExample: '1400 (or 0 = default)',
                  description: 'Client path MTU in octets; 0 instructs peers to use the default or locally configured interface MTU.',
                  colorTone: 'violet',
                },
                {
                  name: 'CIE Holding Time',
                  bits: '16 bits',
                  offset: 'CIE Bytes 6–7 (Packet bytes 46–47)',
                  valueExample: '600 (seconds)',
                  description: 'Remaining cache lifetime in seconds for this binding; cached entries expire when it reaches 0 (set to 0 on NAK replies).',
                  colorTone: 'violet',
                },
                {
                  name: 'CIE Client NBMA Addr T/L',
                  bits: '8 bits',
                  offset: 'CIE Byte 8 (Packet byte 48)',
                  valueExample: '0x04 (Len 4 B)',
                  description: 'Type and octet length of the Client NBMA Address field (4 for IPv4, 16 for IPv6).',
                  colorTone: 'emerald',
                },
                {
                  name: 'CIE Client NBMA Subaddr T/L',
                  bits: '8 bits',
                  offset: 'CIE Byte 9 (Packet byte 49)',
                  valueExample: '0x00 (Omitted)',
                  description: 'Type and length of the optional Client NBMA Subaddress (0x00 omits the subaddress on IPv4/IPv6 NBMA networks).',
                  colorTone: 'zinc',
                },
                {
                  name: 'CIE Client Protocol Addr Len',
                  bits: '8 bits',
                  offset: 'CIE Byte 10 (Packet byte 50)',
                  valueExample: '4 (IPv4)',
                  description: 'Octet length of the Client Protocol Address field (4 for IPv4, 16 for IPv6).',
                  colorTone: 'emerald',
                },
                {
                  name: 'CIE Preference',
                  bits: '8 bits',
                  offset: 'CIE Byte 11 (Packet byte 51)',
                  valueExample: '0',
                  description: 'Relative preference when multiple CIEs are returned for the same destination; per RFC 2332, higher numeric values indicate higher preference.',
                  colorTone: 'cyan',
                },
                {
                  name: 'CIE Client NBMA Address',
                  bits: '32 bits (IPv4)',
                  offset: 'CIE Bytes 12–15 (Packet bytes 52–55)',
                  valueExample: '198.51.100.12',
                  description: 'Resolved physical underlay NBMA endpoint IP address installed into the requester’s NHRP cache (followed by Subaddress only if Subaddr Len > 0).',
                  colorTone: 'emerald',
                },
                {
                  name: 'CIE Client Protocol Address',
                  bits: '32 bits (IPv4)',
                  offset: 'CIE Bytes 16–19 (Packet bytes 56–59)',
                  valueExample: '172.16.100.12',
                  description: 'Bound overlay Tunnel IP address paired with CIE Client NBMA Address and CIE Prefix Length for mGRE/CEF forwarding.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'The NHRP Fixed Header is always `20` bytes and specifies `ar$op.type`, `ar$hopcnt`, `ar$pktsz`, and `ar$shtl`.',
            'The Mandatory Part carries `Flags` (`Q`, `U`, `A`, `D`), `Request ID`, and the Source NBMA, Source Protocol, and Destination Protocol addresses.',
            'Each `CIE` provides the `Prefix Length`, `MTU`, `Holding Time`, and Client NBMA-to-Protocol mapping installed by the receiver.',
          ],
        },
        {
          id: 'dmvpn-architecture-s3-l3',
          heading: 'NHRP Message Types & Operational Functions',
          summary:
            'Differentiate all eight NHRP message types (`ar$op.type` 1–8), from Registration and Resolution to Purge, Error, and Traffic Indication.',
          content: [
            'NHRP coordinates dynamic multipoint tunnels using seven base message types defined in RFC 2332 (`ar$op.type` `1–7`) plus the `Traffic Indication` extension (`ar$op.type` `8`) used by DMVPN Phase 3. Every spoke and Hub uses these messages over GRE Protocol `0x2001` to maintain accurate mappings without manual intervention.',
            'Spoke onboarding begins with Registration Request (`3`) and Registration Reply (`4`), registering the spoke’s Tunnel-to-NBMA pair at the NHS Hub. Spoke-to-spoke tunnel discovery uses Resolution Request (`1`) and Resolution Reply (`2`), which travel hop-by-hop across NHS routers until the target spoke or authoritative NHS answers with the remote CIE.',
            'When a spoke’s WAN IP changes or its tunnel shuts down, Purge Request (`5`) and Purge Reply (`6`) flush stale cached entries across peers. Error Indication (`7`) notifies a sender of malformed headers or unsupported extensions, while Traffic Indication (`8`)—generated by `ip nhrp redirect` in Phase 3 (Part 4)—alerts an originating spoke that traffic hairpinned at the Hub and should be shortcut directly.',
          ],
          comparisonTable: {
            headers: ['ar$op.type', 'Message Name', 'Direction', 'Function in DMVPN'],
            rows: [
              ['`1`', 'Resolution Request', 'Spoke -> Hub -> Target Spoke', 'Queries the NBMA address for a remote spoke Tunnel IP (Phase 2) or LAN IP (Phase 3, Part 4)'],
              ['`2`', 'Resolution Reply', 'Target Spoke -> Hub -> Spoke', 'Returns the target CIE (`NBMA`, `Prefix Length`, `Holding Time`) to build a direct tunnel'],
              ['`3`', 'Registration Request', 'Spoke (NHC) -> Hub (NHS)', 'Registers spoke Tunnel IP and dynamic physical NBMA IP with the Hub'],
              ['`4`', 'Registration Reply', 'Hub (NHS) -> Spoke (NHC)', 'Confirms registration (`Code=0`) or rejects with NAK (`Code > 0`, e.g., duplicate IP)'],
              ['`5` / `6`', 'Purge Request / Reply', 'Spoke or Hub -> Peers', 'Invalidates obsolete dynamic NHRP cache entries when NBMA bindings change'],
              ['`7`', 'Error Indication', 'Receiver -> Sender', 'Reports NHRP header errors, invalid extensions, or hop-count exhaustion'],
              ['`8`', 'Traffic Indication (Redirect)', 'Hub -> Originating Spoke', 'Phase 3 redirect sent when spoke-to-spoke traffic hairpins on Hub `Tunnel0` (Part 4)'],
            ],
          },
          keyTakeaways: [
            '`ar$op.type` values `3`/`4` handle spoke-to-Hub registration; `1`/`2` handle dynamic spoke-to-spoke resolution.',
            '`Purge Request` (`5`) flushes stale NHRP mappings when a spoke changes its NBMA address.',
            '`Traffic Indication` (`8`) carries part of the hairpinned packet header back to the source spoke to trigger Phase 3 shortcuts (Part 4).',
          ],
        },
        {
          id: 'dmvpn-architecture-s3-l4',
          heading: 'Spoke Registration Flow, NHRP Cache & Holdtime',
          summary:
            'Trace dynamic spoke registration step by step and understand how `ip nhrp holdtime` controls refresh intervals and dynamic entry expiration.',
          content: [
            'When a spoke interface comes up, it relies on its static `ip nhrp map` entry to send an NHRP Registration Request (`type 3`) to the Hub’s overlay IP (`ip nhrp nhs`). The Hub validates the request (checking uniqueness if the `U` flag is set), inserts a `dynamic` entry into its local NHRP cache (`show ip nhrp`), updates its dynamic multicast replication list (`ip nhrp map multicast dynamic`), and returns a Registration Reply (`type 4`, `Code=0`).',
            'Each dynamic entry carries a Holding Time (`ip nhrp holdtime <seconds>`). On Cisco IOS-XE, the default NHRP holdtime is `7200` seconds (2 hours), though deployments with DHCP or NATed spokes typically lower it to `300–600` seconds so stale bindings clear rapidly after an IP change. Contrary to a common misconception, configuring `ip nhrp holdtime` does not disable expiration—it sets the exact lifetime before an unrefreshed dynamic entry expires and is purged.',
            'To keep its Hub registration alive continuously, a spoke re-transmits Registration Requests automatically at one-third of its configured `holdtime` (e.g., every `200` seconds when `holdtime` is `600` s). Dynamic spoke-to-spoke mappings created via Resolution Replies (`type 2`), by contrast, are removed once their `Holding Time` counts down to `0` if traffic stops.',
          ],
          sequence: [
            {
              label: '1. Static Hub Lookup on Spoke',
              detail: 'Spoke reads `ip nhrp nhs 172.16.100.1` and resolves `172.16.100.1` to `203.0.113.1` using its local static `ip nhrp map` entry.',
            },
            {
              label: '2. Registration Request (Type 3)',
              detail: 'Spoke transmits an NHRP Registration Request containing its `Tunnel0` IP, current NBMA IP, `U` flag, and configured `Holding Time`.',
            },
            {
              label: '3. Hub Cache & Multicast Update',
              detail: 'Hub installs the spoke’s `dynamic` NHRP mapping, binds its NBMA IP to the dynamic multicast table, and answers with Registration Reply (`type 4`, `Code=0`).',
            },
            {
              label: '4. Periodic Refresh & Aging',
              detail: 'Spoke refreshes registration at `holdtime / 3` intervals; if a spoke goes offline, the Hub ages out its NHRP entry and drops its multicast copy once `Holding Time` expires.',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Tune ip nhrp holdtime for Dynamic WAN & NAT Spokes',
            body: 'Leaving `ip nhrp holdtime` at the 2-hour (`7200` s) default can leave dead spoke bindings and stale NAT translations in the Hub NHRP cache after a broadband outage. Tuning `ip nhrp holdtime 300` or `600` ensures rapid refresh (every `100–200` s) and timely stale-entry cleanup.',
          },
          keyTakeaways: [
            'Spokes need static `ip nhrp map`, `ip nhrp map multicast`, and `ip nhrp nhs` commands targeting the Hub; the Hub learns all spoke NBMA entries dynamically.',
            '`ip nhrp holdtime` sets the expiration lifetime in seconds (IOS-XE default `7200` s); it never disables dynamic tunnel expiration.',
            'Spokes refresh registrations every `holdtime / 3` seconds while dynamic spoke-to-spoke entries age out if idle until `Holding Time` reaches `0`.',
          ],
        },
      ],
      keyTakeaways: [
        'Hub (`NHS`) uses `ip nhrp map multicast dynamic` to learn spoke NBMA bindings and replicate multicast Hellos automatically.',
        'Every NHRP packet carries a `20`-byte Fixed Header (`ar$op.type` `1–8`), Mandatory Part, and `CIE` bindings inside GRE `0x2001`.',
        'Spokes register dynamically via `type 3`/`4` messages and refresh every `holdtime / 3` seconds (default holdtime `7200` s).',
      ],
    },
    {
      id: 'dmvpn-architecture-s4',
      heading: 'DMVPN Phases 1, 2 & 3 Control and Data Planes',
      summary:
        'Compare Phase 1 hub-and-spoke transit, Phase 2 next-hop preservation, and Phase 3 NHRP Redirect/Shortcut signaling across control and data planes.',
      content: [
        'DMVPN evolved across three architectural phases to solve spoke-to-spoke latency while preserving routing summarization and scale. This part contrasts the tunnel modes, routing next-hop constraints, and packet flows of DMVPN Phase 1, Phase 2, and Phase 3.',
      ],
      lessons: [
        {
          id: 'dmvpn-architecture-s4-l1',
          heading: 'DMVPN Phase 1: Hub-and-Spoke Point-to-Point Spoke Tunnels',
          summary:
            'Understand how Phase 1 combines an mGRE Hub with point-to-point GRE spoke tunnels and supports unrestricted Hub summarization.',
          content: [
            'DMVPN Phase 1 was designed strictly for hub-and-spoke topologies where central inspection, firewalling, or WAN policy enforcement at the Hub is acceptable or desired. While the Hub configures `tunnel mode gre multipoint` and `ip nhrp map multicast dynamic`, every spoke configures a traditional point-to-point GRE tunnel (`tunnel mode gre ip` with `tunnel destination <hub-nbma>`).',
            'Even in Phase 1, spokes still run NHRP (`ip nhrp nhs`, `ip nhrp network-id`, and `ip nhrp map multicast`, alongside optional static `ip nhrp map`) so the Hub learns spoke NBMA addresses dynamically without manual per-spoke Hub entries. However, because each spoke’s `Tunnel0` is hard-bound to the Hub’s `tunnel destination`, spokes cannot form direct spoke-to-spoke tunnels and all inter-spoke traffic permanently hairpins through the Hub.',
            'Because every packet flows through the Hub regardless of routing next-hop details, Phase 1 places no restriction on Hub route summarization. The Hub can advertise a single aggregate prefix or `0.0.0.0/0` default route with itself as the next hop, shrinking spoke routing tables substantially.',
          ],
          sequence: [
            {
              label: '1. Control Plane Advertises Hub Next Hop',
              detail: 'The Hub advertises spoke LAN prefixes, an aggregate summary, or `0.0.0.0/0` with `172.16.100.1` as the routing next hop.',
            },
            {
              label: '2. Spoke 1 Encapsulates to Fixed Hub NBMA',
              detail: 'Spoke 1 forwards traffic for Spoke 2’s LAN into point-to-point GRE `Tunnel0`, encapsulating every packet to `tunnel destination 203.0.113.1`.',
            },
            {
              label: '3. Hub Decapsulates and Re-Encapsulates',
              detail: 'The Hub receives the packet on `Tunnel0`, checks its NHRP cache for Spoke 2 (`198.51.100.12`), and forwards the packet back out `Tunnel0` to Spoke 2.',
            },
          ],
          keyTakeaways: [
            'In DMVPN Phase 1, only the Hub runs `mGRE`; spokes run point-to-point GRE (`tunnel destination <hub-nbma>`).',
            'All spoke-to-spoke data traffic permanently transits the Hub because point-to-point spoke tunnels cannot talk directly.',
            'Hub route summarization and default-route injection operate without restriction in Phase 1.',
          ],
        },
        {
          id: 'dmvpn-architecture-s4-l2',
          heading: 'DMVPN Phase 2: mGRE Spokes & Next-Hop Preservation',
          summary:
            'Trace how Phase 2 enables direct spoke-to-spoke tunnels via mGRE and why it forbids Hub route summarization and next-hop modification.',
          content: [
            'To eliminate hub-and-spoke hairpinning for voice, video, and branch-to-branch traffic, DMVPN Phase 2 replaces point-to-point GRE on spokes with `tunnel mode gre multipoint` (removing `tunnel destination`). With mGRE on both Hub and Spokes, any spoke can build an on-demand IPsec/mGRE tunnel straight to another spoke once NHRP resolves the remote NBMA address.',
            'However, Phase 2 ties data-plane tunnel discovery directly to the overlay routing table. When Spoke 1 sends a packet to `10.20.2.1` (Spoke 2’s LAN), Spoke 1 queries NHRP for the routing next-hop IP listed in its RIB. Therefore, Phase 2 requires the Hub to preserve the originating spoke’s `Tunnel0` IP (`172.16.100.12`) as the next hop—requiring `no ip next-hop-self` in EIGRP, `next-hop-unchanged` in eBGP, or `broadcast` network type in OSPF (Part 5).',
            'This strict next-hop preservation rule creates Phase 2’s primary limitation: the Hub cannot summarize spoke routes or advertise a default-only route toward spokes. Summarization forces the Hub to advertise itself (`172.16.100.1`) as the next hop, causing Spoke 1’s NHRP query to resolve the Hub rather than Spoke 2 and pinning traffic permanently via the Hub.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'Phase 2 Breaks If the Hub Summarizes or Rewrites Next Hop',
            body: 'In DMVPN Phase 2, leaving EIGRP `ip next-hop-self` enabled on the Hub, using OSPF `point-to-multipoint`, or configuring a Hub summary address hides the originating spoke’s `Tunnel0` IP—preventing direct spoke-to-spoke NHRP resolution.',
          },
          keyTakeaways: [
            'Phase 2 runs `mGRE` (`tunnel mode gre multipoint`) on both Hub and Spokes so NHRP can build dynamic spoke-to-spoke tunnels.',
            'Phase 2 requires the routing protocol to preserve the originating spoke’s overlay IP as the next hop.',
            'Hub route summarization and `0.0.0.0/0` default-only propagation break direct spoke-to-spoke tunneling in Phase 2.',
          ],
        },
        {
          id: 'dmvpn-architecture-s4-l3',
          heading: 'DMVPN Phase 3: NHRP Redirect, Shortcut & Phase Comparison',
          summary:
            'Decouple overlay routing from data-plane shortcuts using `ip nhrp redirect` and `ip nhrp shortcut` so Hub summarization and direct tunnels work together.',
          content: [
            'DMVPN Phase 3 removes Phase 2’s routing restrictions by decoupling control-plane route advertisements from data-plane shortcut forwarding. Two IOS-XE commands enable Phase 3: `ip nhrp redirect` on the Hub `Tunnel0` interface (paired with `no ip redirects` so ICMP redirects do not interfere) and `ip nhrp shortcut` on every Spoke `Tunnel0` interface.',
            'With Phase 3 active, the Hub can advertise a single aggregate summary (`10.20.0.0/16`) or `0.0.0.0/0` default route with itself (`172.16.100.1`) as the next hop. Initial packets from Spoke 1 to Spoke 2’s LAN flow to the Hub, which detects `Tunnel0`-in / `Tunnel0`-out hairpinning, forwards the initial packet onward to Spoke 2, and returns an NHRP `Traffic Indication` (`type 8`) to Spoke 1.',
            'Because `ip nhrp shortcut` is enabled on Spoke 1, receiving the Traffic Indication triggers an NHRP `Resolution Request` (`type 1`) for the target LAN IP (`10.20.2.1`). Spoke 2 replies (`type 2`) with its NBMA IP (`198.51.100.12`) and CIE prefix mask (`10.20.2.0/24`), and Spoke 1 installs a `%`-marked NHRP override in the RIB (`show ip route`) and CEF (`Flags: router rib nho` in `show ip nhrp`) directly to Spoke 2 (`Attrb D` in `show dmvpn`).',
          ],
          sequence: [
            {
              label: '1. Spoke 1 Sends Initial Flow via Hub Summary',
              detail: 'Using the Hub’s summary or default route (`via 172.16.100.1`), Spoke 1 forwards the first packet for `10.20.2.1` to the Hub.',
            },
            {
              label: '2. Hub Hairpins Data & Sends NHRP Traffic Indication (Type 8)',
              detail: 'The Hub forwards the packet out `Tunnel0` to Spoke 2 and, via `ip nhrp redirect`, sends an NHRP Traffic Indication (`type 8`) back to Spoke 1.',
            },
            {
              label: '3. Spoke 1 Queries NHRP Resolution (Type 1 & Type 2)',
              detail: 'Spoke 1 (`ip nhrp shortcut`) sends an NHRP Resolution Request (`type 1`) for `10.20.2.1` via the Hub; Spoke 2 answers with its NBMA IP (`198.51.100.12`) and `/24` CIE.',
            },
            {
              label: '4. Direct Tunnel & CEF % Shortcut Installation',
              detail: 'Spoke 1 and Spoke 2 establish a dynamic IPsec/mGRE SA (`Attrb D` in `show dmvpn`), and Spoke 1 installs a `%`-flagged NHRP shortcut route bypassing the Hub.',
            },
          ],
          comparisonTable: {
            headers: ['Feature / Requirement', 'DMVPN Phase 1', 'DMVPN Phase 2', 'DMVPN Phase 3'],
            rows: [
              ['Hub Tunnel Mode', '`mGRE` (`gre multipoint`)', '`mGRE` (`gre multipoint`)', '`mGRE` (`gre multipoint`)'],
              ['Spoke Tunnel Mode', 'Point-to-Point GRE (`tunnel destination`)', '`mGRE` (no `tunnel destination`)', '`mGRE` (no `tunnel destination`)'],
              ['Spoke-to-Spoke Data Plane', 'Always transits Hub', 'Direct dynamic tunnel', 'Direct dynamic tunnel via NHRP shortcut'],
              ['Next-Hop Preservation Required', 'No (Hub next hop allowed)', 'Yes (`no ip next-hop-self` / OSPF `broadcast`)', 'No (Hub next hop overridden by NHRP shortcut)'],
              ['Hub Summarization / `0.0.0.0/0`', 'Fully supported', 'Not supported (breaks direct tunnels)', 'Fully supported'],
              ['Phase 3 NHRP Commands', 'None', 'None', 'Hub: `ip nhrp redirect` | Spoke: `ip nhrp shortcut`'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Both redirect (Hub) and shortcut (Spokes) Are Mandatory',
            body: 'If `ip nhrp shortcut` is omitted on a spoke, the spoke ignores the Hub’s Traffic Indication packets and `show dmvpn` continues showing only the Hub static `S` entry; conversely, omitting `ip nhrp redirect` on the Hub prevents Traffic Indications from ever being sent.',
          },
          keyTakeaways: [
            'Phase 3 combines Hub route summarization with direct spoke-to-spoke shortcuts via `ip nhrp redirect` (Hub) and `ip nhrp shortcut` (Spokes).',
            'First packet(s) transit the Hub cleanly while NHRP Traffic Indication (`type 8`) and Resolution (`type 1`/`2`) establish the direct tunnel.',
            'Active Phase 3 shortcuts install as dynamic `D` entries in `show dmvpn`, `Flags: router rib nho` in `show ip nhrp`, and `%`-marked NHRP override routes in `show ip route`.',
          ],
        },
      ],
      keyTakeaways: [
        'Phase 1 uses point-to-point GRE on spokes (hub-only transit, summarization allowed); Phase 2 uses `mGRE` on spokes (direct tunnels, no summarization, preserved next hop).',
        'Phase 3 adds `ip nhrp redirect` (Hub) and `ip nhrp shortcut` (Spokes) to achieve direct spoke-to-spoke tunnels alongside Hub summarization.',
        'In Phase 3, `show ip route` marks dynamic spoke shortcuts with `%`, and `show dmvpn` moves spoke-to-spoke peers to `UP` with `Attrb D`.',
      ],
    },
    {
      id: 'dmvpn-architecture-s5',
      heading: 'Routing Over DMVPN (EIGRP, OSPF & BGP)',
      summary:
        'Design EIGRP split-horizon and stub boundaries, choose OSPF network types and DR priorities across DMVPN phases, and scale 500+ spoke clouds with BGP dynamic listen ranges.',
      content: [
        'Overlay routing protocols exchange corporate LAN prefixes across `Tunnel0` without interacting with the physical NBMA underlay. Because a multipoint Hub `Tunnel0` terminates many spokes on a single logical interface, default distance-vector, link-state, and path-vector behaviors require targeted tuning covered in this part.',
      ],
      lessons: [
        {
          id: 'dmvpn-architecture-s5-l1',
          heading: 'EIGRP Over DMVPN (Split Horizon, Next-Hop-Self & Stub)',
          summary:
            'Disable Hub split horizon, align `ip next-hop-self` with Phase 2 vs. Phase 3 rules, and contain EIGRP SIA query storms with `eigrp stub`.',
          content: [
            'By default, EIGRP enforces distance-vector split horizon on every interface, blocking routes received on `Tunnel0` from being advertised back out `Tunnel0`. On a DMVPN Hub, this silently prevents Spoke 1’s LAN routes from ever reaching Spoke 2. Every DMVPN Hub running EIGRP must configure `no ip split-horizon eigrp <as>` (or `no split-horizon` under `af-interface Tunnel0` in Named Mode).',
            'EIGRP also enables `ip next-hop-self eigrp <as>` by default on interfaces, rewriting advertised routes to use the Hub’s `Tunnel0` IP as the next hop. In DMVPN Phase 2, you must configure `no ip next-hop-self eigrp <as>` on the Hub so Spoke 2’s overlay IP remains preserved; in Phase 1 and Phase 3, default `next-hop-self` works cleanly and permits `ip summary-address eigrp` on the Hub.',
            'In large deployments, if a single spoke subnet goes Active without a Feasible Successor, the Hub floods EIGRP Queries down `Tunnel0` to every other spoke; one slow WAN link can trigger a Stuck-in-Active (SIA) neighbor reset. Configuring `eigrp stub connected summary` on all spokes tells the Hub not to query spokes, keeping EIGRP Queries tightly bounded.',
          ],
          comparisonTable: {
            headers: ['EIGRP Feature', 'DMVPN Phase 1', 'DMVPN Phase 2', 'DMVPN Phase 3'],
            rows: [
              ['Hub `no ip split-horizon eigrp <as>`', 'Required (unless Hub sends default only)', 'Required', 'Required (unless Hub sends default only)'],
              ['Hub `no ip next-hop-self eigrp <as>`', 'Not needed (default `next-hop-self` OK)', 'Mandatory (`no ip next-hop-self`)', 'Not needed (NHRP shortcut overrides)'],
              ['Hub `ip summary-address eigrp`', 'Supported', 'Forbidden (breaks direct tunnels)', 'Supported (with `ip nhrp redirect`)'],
              ['Spoke `eigrp stub connected summary`', 'Recommended (prevents SIA queries)', 'Recommended (prevents SIA queries)', 'Recommended (prevents SIA queries)'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Always Make DMVPN Spokes EIGRP Stubs',
            body: 'Enabling `eigrp stub connected summary` on spokes prevents the Hub from sending EIGRP Queries to spoke routers during topology changes and prevents spokes from transiting traffic between two Hubs in dual-Hub designs.',
          },
          keyTakeaways: [
            'Configure `no ip split-horizon eigrp <as>` on Hub `Tunnel0` so spoke routes advertise to other spokes.',
            'DMVPN Phase 2 requires `no ip next-hop-self eigrp <as>` on the Hub; Phase 1 and Phase 3 allow default `next-hop-self` and Hub summarization.',
            'Configure `eigrp stub connected summary` on spokes to stop SIA query storms across the WAN.',
          ],
        },
        {
          id: 'dmvpn-architecture-s5-l2',
          heading: 'OSPF Network Types & DR Control Across DMVPN Phases',
          summary:
            'Select between `broadcast` and `point-to-multipoint` OSPF network types over mGRE, enforce `ip ospf priority 0` on spokes, and avoid `/32` LSDB bloat.',
          content: [
            'On Cisco IOS-XE, GRE and mGRE `Tunnel` interfaces default to OSPF network type `point-to-point`, which allows only a single neighbor adjacency per interface. Once a second spoke sends OSPF Hellos (`224.0.0.5`) to the Hub, existing adjacencies drop or flap continuously. Using `non-broadcast` (`NBMA`) avoids that limit only if you statically configure `neighbor` commands on the Hub for every spoke, breaking zero-touch provisioning.',
            'Configuring `ip ospf network broadcast` (Hello `10` s / Dead `40` s) discovers all dynamic spokes via NHRP multicast without manual `neighbor` statements and preserves the originating spoke’s overlay IP as the OSPF next hop without flooding `/32` host routes. However, in `broadcast` mode you must configure `ip ospf priority 0` on every spoke (and `ip ospf priority 255` on the Hub) so a spoke can never win DR/BDR election—otherwise spoke-to-spoke LSA flooding fails because spokes lack direct multicast mappings to each other.',
            'Configuring `ip ospf network point-to-multipoint` (Hello `30` s / Dead `120` s) eliminates DR/BDR election altogether, making it straightforward for Phase 1. However, `point-to-multipoint` overwrites the OSPF next hop to the Hub and injects `/32` host routes for every spoke tunnel IP into Type 1 LSAs, increasing LSDB size and breaking Phase 2 direct tunnels—making `broadcast` with spoke `priority 0` generally preferred in Phase 2 and Phase 3 clouds.',
          ],
          comparisonTable: {
            headers: ['OSPF Network Type', 'Timers (Hello/Dead)', 'DR Election', 'Next Hop & /32 Host Routes', 'DMVPN Phase Suitability'],
            rows: [
              ['`point-to-point` (Default)', '10 s / 40 s', 'None', 'Single peer only', 'Broken for multi-spoke mGRE (1 peer limit)'],
              ['`non-broadcast` (NBMA)', '30 s / 120 s', 'Yes (Hub must be DR)', 'Preserved; requires static `neighbor` commands', 'Avoid (breaks zero-touch dynamic spokes)'],
              ['`broadcast`', '10 s / 40 s', 'Yes (`priority 0` on all spokes)', 'Preserves spoke next hop; no `/32` bloat', 'Mandatory for Phase 2; optimal for Phase 3'],
              ['`point-to-multipoint`', '30 s / 120 s', 'None', 'Rewrites next hop to Hub; adds `/32` host routes', 'Good for Phase 1; sub-optimal LSDB in Phase 3'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Spoke Winning OSPF DR Election Breaks Broadcast Mode',
            body: 'In OSPF `broadcast` mode over DMVPN, forgetting `ip ospf priority 0` on spokes allows the first-booting spoke to become DR. Because spokes map multicast traffic solely to the Hub (`ip nhrp map multicast <hub-nbma>`), LSA updates (`224.0.0.5`/`224.0.0.6`) fail to reach sibling spokes and OSPF adjacencies cannot converge across the cloud.',
          },
          keyTakeaways: [
            'Default OSPF `point-to-point` mode on GRE supports only one neighbor and fails with multiple spokes.',
            '`ip ospf network broadcast` with `ip ospf priority 0` on all spokes preserves spoke next hops without `/32` host-route bloat in Phase 2 and Phase 3.',
            '`ip ospf network point-to-multipoint` requires no DR election (clean for Phase 1), but rewrites next hops to the Hub and injects `/32` tunnel host routes.',
          ],
        },
        {
          id: 'dmvpn-architecture-s5-l3',
          heading: 'BGP Over DMVPN for Large-Scale Clouds',
          summary:
            'Eliminate IGP multicast Hello replication at 500+ spokes using unicast BGP, `bgp listen range` dynamic peer groups, and Phase 3 shortcuts.',
          content: [
            'IGPs send periodic multicast Hellos that the Hub must replicate as individual unicast GRE/IPsec packets to every registered spoke (`ip nhrp map multicast dynamic`), consuming substantial Hub CPU and bandwidth above several hundred spokes. BGP eliminates periodic multicast replication by running unicast TCP `179` sessions with incremental updates and rich policy control.',
            'To preserve zero-touch spoke provisioning in BGP, the Hub configures a dynamic peer group using `bgp listen range 172.16.100.0/24 peer-group SPOKES` (optionally bounded by `bgp listen limit`). Newly deployed spokes initiate TCP `179` sessions to the Hub’s `Tunnel0` IP and are accepted automatically without adding per-spoke `neighbor` statements on the Hub.',
            'In iBGP DMVPN designs, all routers share one ASN and the Hub configures `neighbor SPOKES route-reflector-client` to reflect spoke prefixes while leaving `NEXT_HOP` unchanged (ideal for Phase 2 or Phase 3). In eBGP designs, the Hub defaults to rewriting `NEXT_HOP` to itself—requiring `neighbor SPOKES next-hop-unchanged` in Phase 2, or pairing default Hub `NEXT_HOP` (plus `aggregate-address` / `default-information originate`) with Phase 3 `ip nhrp redirect` and `ip nhrp shortcut`.',
          ],
          callout: {
            type: 'architecture',
            title: 'Shared Branch ASN Under eBGP DMVPN',
            body: 'If all branches reuse one standardized remote ASN (e.g., `65100`) while the Hub runs `65000`, spokes drop prefixes originated by sibling spokes due to `AS_PATH` loop checks unless the Hub configures `neighbor SPOKES as-override` (or spokes configure `allowas-in`).',
          },
          keyTakeaways: [
            'BGP uses unicast TCP `179` and avoids Hub multicast Hello replication, scaling cleanly past `500+` spokes.',
            '`bgp listen range <subnet> peer-group <name>` accepts dynamic spoke BGP sessions without static Hub neighbor entries.',
            'iBGP uses a Hub Route Reflector (`route-reflector-client`); eBGP uses `next-hop-unchanged` for Phase 2 or default Hub next-hop with Phase 3 NHRP shortcuts.',
          ],
        },
      ],
      keyTakeaways: [
        'EIGRP requires `no ip split-horizon eigrp <as>` on Hub `Tunnel0`, `no ip next-hop-self` only in Phase 2, and `eigrp stub` on spokes.',
        'OSPF `broadcast` (`ip ospf priority 0` on spokes) supports dynamic spoke discovery without `/32` LSDB bloat; `point-to-multipoint` avoids DR election but alters next hops and injects `/32` host routes.',
        'BGP scales large DMVPN topologies using `bgp listen range` dynamic peer groups and Hub Route Reflection (iBGP) or `next-hop-unchanged` / Phase 3 shortcuts (eBGP).',
      ],
    },
    {
      id: 'dmvpn-architecture-s6',
      heading: 'IPsec Protection, MTU/MSS & Front-Door VRF',
      summary:
        'Protect dynamic mGRE tunnels with IKEv1/IKEv2 and IPsec ESP Transport Mode, dissect the RFC 4303 ESP header and trailer, calculate tunnel MTU/MSS, and isolate underlays with Front-Door VRF.',
      content: [
        'IPsec provides confidentiality, data integrity, and anti-replay protection for every Hub-to-Spoke and Spoke-to-Spoke GRE packet without requiring static per-peer crypto maps. This part covers dynamic `ipsec profile` negotiation, the RFC 4303 ESP wire layout, Transport vs. Tunnel Mode overhead, MTU/MSS tuning, and Front-Door VRF (`FVRF`) underlay isolation.',
      ],
      lessons: [
        {
          id: 'dmvpn-architecture-s6-l1',
          heading: 'IKEv1 / IKEv2 Negotiation, NAT-T & IPsec Profile Binding',
          summary:
            'Understand how `tunnel protection ipsec profile` replaces static crypto maps and how IKE negotiates dynamic Security Associations, including behind NAT.',
          content: [
            'Classic crypto maps require a static peer IP and matching crypto ACL for every site, making dynamic spoke-to-spoke tunnels impossible to maintain at scale. DMVPN instead attaches `tunnel protection ipsec profile <name>` directly to `Tunnel0`, telling IOS-XE to trigger IKE and IPsec Security Associations (SAs) dynamically for any peer resolved by NHRP (add `shared` if multiple `Tunnel` interfaces share one physical `tunnel source`).',
            'In IKEv2 (RFC 7296), initial exchanges (`IKE_SA_INIT` and `IKE_AUTH` over UDP `500`, analogous to IKEv1 Phase 1) authenticate peers via pre-shared keys (`PSK`) or PKI certificates and perform a Diffie-Hellman exchange to build an encrypted control channel (the IKE SA). PKI certificates scale far better than wildcard `0.0.0.0` pre-shared keys because revoking one compromised spoke does not force re-keying every router.',
            'Next, child SA negotiation (`CREATE_CHILD_SA` in IKEv2, or Quick Mode in legacy IKEv1) negotiates the IPsec SA (`transform-set` encryption, integrity, and optional PFS) protecting GRE (`Protocol 47`) between the two NBMA endpoints. If a spoke sits behind PAT or CGNAT, IKE NAT Traversal (NAT-T, RFC 3948) detects the translation during initial negotiation and encapsulates both IKE and ESP inside UDP port `4500`, adding `8` bytes of UDP header overhead.',
          ],
          sequence: [
            {
              label: '1. NHRP Supplies Peer NBMA IP',
              detail: 'CEF or NHRP submits an encapsulated GRE packet toward a peer NBMA address (`203.0.113.1` or `198.51.100.12`), triggering `ipsec profile` protection.',
            },
            {
              label: '2. IKE Phase 1 Authenticates & Builds IKE SA',
              detail: 'Peers exchange `IKE_SA_INIT` and `IKE_AUTH` (UDP `500`, switching to UDP `4500` if NAT-T is detected) to verify PSK or PKI certificates.',
            },
            {
              label: '3. IKE Phase 2 Negotiates IPsec ESP SA',
              detail: 'Peers agree on `transform-set` ciphers (`AES-GCM` or `AES-CBC` + `SHA256`), SPI values, and lifetimes for GRE (`Protocol 47`) traffic.',
            },
            {
              label: '4. Dynamic Encrypted mGRE Forwarding',
              detail: 'GRE packets encrypt into ESP (`Protocol 50` or UDP `4500`); in `show dmvpn`, NATed spokes appear with attribute `N`.',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Only Spokes Support PAT/NAT-T Behind Firewalls',
            body: 'Spokes behind PAT/CGNAT operate cleanly over UDP `4500` NAT-T when communicating with a Hub that holds a static public NBMA IP (and even spoke-to-spoke behind cone NATs), whereas placing the Hub behind dynamic PAT prevents reliable inbound spoke registration.',
          },
          keyTakeaways: [
            '`tunnel protection ipsec profile <name>` dynamically creates IPsec SAs for GRE (`Protocol 47`) traffic whenever NHRP resolves a peer.',
            'IKEv2 uses `IKE_SA_INIT`/`IKE_AUTH` (Phase 1) and `CREATE_CHILD_SA` (Phase 2) over UDP `500`, or UDP `4500` when NAT-T (RFC 3948) is active.',
            'PKI digital certificates avoid wildcard shared keys and simplify spoke revocation in large DMVPN networks.',
          ],
        },
        {
          id: 'dmvpn-architecture-s6-l2',
          heading: 'ESP Header, Trailer & Transport vs. Tunnel Mode Overhead (RFC 4303)',
          summary:
            'Inspect the RFC 4303 ESP wire format and see why `mode transport` saves 20 bytes per packet over `mode tunnel` in DMVPN.',
          content: [
            'IPsec Encapsulating Security Payload (ESP, RFC 4303, IP Protocol `50`) wraps GRE packets to provide encryption, integrity, origin authentication, and anti-replay protection. On the wire, ESP places an 8-byte unencrypted header (`SPI` + `Sequence Number`) and a cipher-specific `IV` ahead of the encrypted payload, followed by an encrypted ESP trailer (`Padding`, `Pad Length`, `Next Header`) and a trailing unencrypted `ICV` authentication tag.',
            'Because GRE already supplies a 20-byte outer IPv4 header carrying the Hub and Spoke NBMA addresses, DMVPN transform-sets should specify `mode transport`. In Transport Mode, ESP encrypts directly from the GRE header onward (`Next Header = 47`), avoiding a redundant 20-byte inner IP header; in default Tunnel Mode, ESP inserts an extra duplicated 20-byte IP header (`Next Header = 4`) inside the encrypted payload, wasting `20` bytes per packet.',
            'Depending on the cipher suite (`AES-GCM` with `8`-byte IV, `2–5`-byte aligned trailer, and `16`-byte ICV vs. `AES-CBC` with `16`-byte IV, `2–17`-byte block padding + trailer, and `16`-byte `SHA-256` ICV), GRE (`8` B with Key) plus ESP Transport Mode adds `42–65` bytes to the inner IP packet. Adding the 20-byte Outer IPv4 header yields `62–85` bytes (`70–93` bytes with `8`-byte NAT-T UDP `4500`, or up to `~101–109` bytes with `32`-byte `HMAC-SHA-512` ICV).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-dmvpn-esp-header',
              title: 'IPsec ESP Header, Trailer & ICV (RFC 4303, Transport Mode over mGRE)',
              subtitle: 'Carried inside Outer IPv4 Protocol 50 (or UDP 4500 under NAT-T), encrypting the GRE header and inner corporate packet.',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'Outer IPv4 (20 B, Proto 50 ESP; or Proto 17 + UDP 4500 for NAT-T)',
                'ESP Header (8 B) + IV (8–16 B)',
                'Encrypted Payload (GRE 4–8 B + Inner IPv4 + L4)',
                'ESP Trailer (2–17 B, encrypted) + ICV (12–16 B)',
              ],
              totalOverheadBytes: '42–65 B GRE+ESP Transport (62–85 B w/ Outer IP; 70–93 B w/ NAT-T; +20 B if Tunnel Mode)',
              fields: [
                {
                  name: 'SPI (Security Parameters Index)',
                  bits: '32 bits',
                  offset: 'Bytes 0–3 of ESP Header',
                  valueExample: '0xA3F1092C',
                  description: 'Unencrypted 32-bit identifier combined with destination NBMA IP and Protocol 50 to select the receiver’s inbound IPsec SA keys and cipher parameters.',
                  colorTone: 'rose',
                },
                {
                  name: 'Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 4–7 of ESP Header',
                  valueExample: '0x0000014A',
                  description: 'Monotonically increasing 32-bit counter incremented per transmitted packet; receiver checks a sliding anti-replay window to reject duplicated packets.',
                  colorTone: 'rose',
                },
                {
                  name: 'IV (Initialization Vector)',
                  bits: '64 or 128 bits',
                  offset: 'Bytes 8–15 (GCM) or 8–23 (CBC)',
                  valueExample: '8 B (AES-GCM) | 16 B (AES-CBC)',
                  description: 'Explicit per-packet cryptographic IV or nonce placed immediately before the encrypted payload so the receiver can decrypt independent packets.',
                  colorTone: 'amber',
                },
                {
                  name: 'Encrypted Payload Data',
                  bits: 'Variable',
                  offset: 'Follows IV',
                  valueExample: 'GRE (4–8 B) + Inner IPv4 (20 B) + TCP/Data',
                  description: 'Confidentiality-protected payload. In mode transport, encryption begins at the GRE header; in mode tunnel, a redundant 20-byte IP header precedes GRE.',
                  colorTone: 'blue',
                },
                {
                  name: 'Padding',
                  bits: '0–2040 bits (0–255 B)',
                  offset: 'Trailer (encrypted)',
                  valueExample: '0–15 bytes',
                  description: 'Appended bytes aligning (Payload + Padding + Pad Length + Next Header) to the cipher block size (16 B for AES-CBC) and the mandatory 32-bit (4-byte) boundary so ICV stays aligned (e.g., for AES-GCM).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Pad Length',
                  bits: '8 bits',
                  offset: 'Penultimate encrypted byte',
                  valueExample: '6',
                  description: 'Records exact Padding length in octets (0–255) so the receiver strips padding cleanly after decrypting the payload and trailer.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Next Header',
                  bits: '8 bits',
                  offset: 'Final encrypted byte',
                  valueExample: '47 (GRE) in Transport Mode | 4 (IPv4) in Tunnel Mode',
                  description: 'Identifies the decrypted inner header protocol: 47 (GRE) when using Transport Mode, or 4 (IP-in-IP) when using Tunnel Mode.',
                  colorTone: 'emerald',
                },
                {
                  name: 'ICV (Integrity Check Value)',
                  bits: '96 or 128 bits (variable)',
                  offset: 'Trailing 12–16 B after Next Header',
                  valueExample: '16 B (AES-GCM / HMAC-SHA256-128)',
                  description: 'Unencrypted authentication tag computed over SPI through Next Header (plus upper ESN bits if active), verifying integrity and sender authenticity.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['IPsec Mode in transform-set', 'Encapsulated Inside ESP', 'ESP Next Header', 'Total Outer IP + GRE + ESP Overhead'],
            rows: [
              ['`mode transport` (DMVPN Standard)', '`GRE` + Inner IPv4 + Data', '`47` (`GRE`)', '`62–85` B (`70–93` B with NAT-T UDP `4500`; `~101–109` B w/ SHA-512)'],
              ['`mode tunnel` (IOS-XE Default)', 'Extra 20 B IPv4 + `GRE` + Inner IPv4 + Data', '`4` (`IPv4`)', '`82–105` B (`90–113` B with NAT-T UDP `4500`)'],
            ],
          },
          keyTakeaways: [
            'ESP wraps GRE in `SPI` (`4` B), `Sequence Number` (`4` B), `IV` (`8–16` B), encrypted payload + trailer (`Pad Length` + `Next Header`), and `ICV` (`12–16` B).',
            'Configure `mode transport` in the IPsec `transform-set` (`Next Header = 47`) to avoid duplicating the outer 20-byte IP header already created by GRE.',
            'Outer IP + GRE (with Key) + ESP Transport consumes `62–85` B (`70–93` B with NAT-T UDP `4500`, and up to `~101–109` B with `SHA-512`).',
          ],
        },
        {
          id: 'dmvpn-architecture-s6-l3',
          heading: 'Tunnel MTU, TCP MSS Adjustment & PMTUD Blackholes',
          summary:
            'Calculate `ip mtu` and `ip tcp adjust-mss` from the WAN underlay MTU to eliminate post-encryption fragmentation and silent PMTUD blackholes.',
          content: [
            'On an Ethernet WAN interface with a `1500`-byte MTU, IOS-XE defaults GRE `ip mtu` to `1476` bytes (`1500 - 24` bytes for basic IPv4 + GRE) without accounting for GRE keys, IPsec ESP headers, cipher padding, or NAT-T UDP `4500`. Consequently, a `1476`-byte inner packet expands well beyond `1500` bytes after encryption, forcing costly post-encryption fragmentation on the router or dropping silently if `DF=1` is set.',
            'When an intermediate ISP router drops an oversized `DF=1` encrypted packet and intermediate firewalls filter ICMP Type 3 Code 4 (`Fragmentation Needed`), Path MTU Discovery (PMTUD) fails completely. In that PMTUD blackhole, small pings succeed, yet HTTPS, SSH bulk transfers, SMB, and large OSPF DBD packets hang indefinitely.',
            'To maintain safe headroom for worst-case GRE + IPsec + NAT-T overhead (`~85–100` bytes), subtract `100` bytes from the WAN underlay MTU and set TCP MSS `40` bytes lower (`20` B IPv4 + `20` B TCP). On standard `1500`-byte Ethernet underlays, configure `ip mtu 1400` and `ip tcp adjust-mss 1360` on `Tunnel0`; on `1492`-byte PPPoE links, configure `ip mtu 1392` and `ip tcp adjust-mss 1352`.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Pair ip mtu 1400 with ip tcp adjust-mss 1360',
            body: 'Setting `ip mtu 1400` handles non-TCP payloads and triggers router-level ICMP feedback locally before encryption, while `ip tcp adjust-mss 1360` rewrites TCP `SYN` / `SYN-ACK` MSS options in transit so end hosts never emit oversized segments (`>1400` B) in the first place. Adding `tunnel path-mtu-discovery` further adapts to tighter ISP links.',
          },
          keyTakeaways: [
            'Default GRE `ip mtu 1476` ignores IPsec ESP and NAT-T overhead, causing post-encryption fragmentation or PMTUD blackholes.',
            'Subtract `~100` bytes from the underlay MTU (`ip mtu 1400` for `1500` B Ethernet; `1392` for `1492` B PPPoE) and set `ip tcp adjust-mss` `40` bytes lower (`1360` or `1352`).',
            'ICMP `ping` succeeds while large TCP sessions or OSPF DBD packets stall whenever tunnel MTU/MSS tuning is missing.',
          ],
        },
        {
          id: 'dmvpn-architecture-s6-l4',
          heading: 'Recursive Routing & Front-Door VRF (FVRF)',
          summary:
            'Eliminate `%TUN-5-RECURDOWN` tunnel flap loops permanently by isolating physical WAN interfaces inside a Front-Door VRF.',
          content: [
            'A severe operational hazard in DMVPN occurs when the overlay routing protocol running across `Tunnel0` advertises a prefix (such as `0.0.0.0/0` or a public summary) that covers the Hub’s underlay NBMA IP (`203.0.113.1`) with a better administrative distance or longer prefix match than the underlay route. The spoke’s RIB then resolves `203.0.113.1` via `Tunnel0` itself, forcing GRE encapsulation into an infinite recursive loop.',
            'IOS-XE detects this self-referential lookup and immediately shuts `Tunnel0` down for `60` seconds with syslog `%TUN-5-RECURDOWN: Tunnel0 temporarily disabled due to recursive routing`. Dropping `Tunnel0` withdraws the overlay default route, allowing `Tunnel0` to recover a minute later and repeat the flap loop endlessly.',
            'The cleanest architectural fix is Front-Door VRF (FVRF): move the physical WAN interface into an isolated underlay VRF (`vrf forwarding WAN_UNDERLAY`) carrying the ISP default route, while keeping `Tunnel0` in the global corporate table (or an internal corporate VRF, `IVRF`) and adding `tunnel vrf WAN_UNDERLAY` under `interface Tunnel0`. Underlay NBMA lookups now stay strictly inside `WAN_UNDERLAY`, completely immune to overlay routing advertisements.',
          ],
          sequence: [
            {
              label: '1. Overlay Corporate Packet Lookup',
              detail: 'Host traffic destined to `10.20.2.1` hits the Global (or internal `IVRF`) RIB, which routes it into `Tunnel0` (`172.16.100.12`).',
            },
            {
              label: '2. NHRP & GRE Encapsulation',
              detail: 'mGRE resolves `172.16.100.12` via NHRP to NBMA `198.51.100.12` and builds the GRE + ESP header.',
            },
            {
              label: '3. FVRF Underlay Lookup (tunnel vrf)',
              detail: 'Because `tunnel vrf WAN_UNDERLAY` is configured on `Tunnel0`, IOS-XE resolves `198.51.100.12` strictly inside the `WAN_UNDERLAY` FIB rather than the Global RIB.',
            },
            {
              label: '4. Physical WAN Egress',
              detail: 'The encrypted packet exits `GigabitEthernet0/0` (bound to `vrf forwarding WAN_UNDERLAY`) toward the ISP gateway without ever consulting overlay routes.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'IKEv2 Profiles Must Match the FVRF When Using tunnel vrf',
            body: 'When placing the physical WAN interface in an FVRF (`tunnel vrf WAN_UNDERLAY`), ensure your IKEv2 keyring/profile (or ISAKMP keyring) includes `match fvrf WAN_UNDERLAY` (or `vrf WAN_UNDERLAY` on the keyring), because IKE packets arrive on the physical FVRF interface.',
          },
          keyTakeaways: [
            '`%TUN-5-RECURDOWN` indicates the router learned a route to a tunnel NBMA endpoint through `Tunnel0` itself.',
            'Front-Door VRF (`vrf forwarding <fvrf>` on the WAN link + `tunnel vrf <fvrf>` on `Tunnel0`) separates underlay NBMA lookups from overlay routing completely.',
            'With FVRF enabled, the Hub can safely advertise `0.0.0.0/0` across `Tunnel0` without risking recursive routing.',
          ],
        },
      ],
      keyTakeaways: [
        '`tunnel protection ipsec profile <name>` dynamically negotiates IKEv1/IKEv2 and ESP (`Protocol 50` or NAT-T UDP `4500`) SAs per NHRP peer.',
        'Use IPsec `mode transport` (`Next Header = 47` GRE) to save `20` bytes per packet over `mode tunnel`, and tune `ip mtu 1400` / `ip tcp adjust-mss 1360` (`1392`/`1352` on `1492`-byte PPPoE).',
        'Front-Door VRF (`tunnel vrf <fvrf>`) prevents `%TUN-5-RECURDOWN` recursive routing loops cleanly.',
      ],
    },
    {
      id: 'dmvpn-architecture-s7',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Follow a bottom-up verification methodology across underlay, IPsec, NHRP, overlay routing, and MTU/CEF planes, and isolate every common DMVPN failure signature back to Parts 1–6.',
      content: [
        'Because DMVPN stacks underlay transport, IPsec encryption, NHRP signaling, and overlay routing, a break in a lower layer disguises itself as a routing or reachability failure above it. This final part presents a layered verification workflow and maps the core DMVPN failure signatures back to the protocol rules in Parts 1–6.',
      ],
      lessons: [
        {
          id: 'dmvpn-architecture-s7-l1',
          heading: 'Layered DMVPN Verification Workflow (show dmvpn, show ip nhrp, Crypto & CEF)',
          summary:
            'Isolate faults bottom-up across underlay reachability, IKE/IPsec SAs, NHRP cache flags, overlay RIB shortcuts, and data-plane Path MTU.',
          content: [
            'Effective DMVPN troubleshooting validates one plane at a time from the physical wire upward. Start by testing underlay NBMA connectivity (`ping vrf WAN_UNDERLAY <hub-nbma>`) and confirming firewalls permit UDP `500`, UDP `4500` (NAT-T), and IP Protocol `50` (ESP) (Parts 1 and 6).',
            'Next, inspect `show dmvpn` alongside `show crypto ikev2 sa` (or `show crypto isakmp sa`) and `show crypto ipsec sa`. In `show dmvpn`, State `IKE` or `NHRP` pinpoints the exact stalled phase: `IKE` indicates Phase 1/2 IPsec negotiation failed before NHRP could register, while `NHRP` indicates IPsec succeeded yet NHRP Registration (`type 3`) or Resolution (`type 1`) did not complete (Parts 3 and 6).',
            'Once `show dmvpn` reports `UP`, inspect `show ip nhrp` and `show ip route` to verify routing adjacencies and Phase 3 shortcuts (Parts 4 and 5). A healthy spoke-to-spoke Phase 3 shortcut displays `Attrb D` in `show dmvpn`, `Flags: router rib nho` in `show ip nhrp`, and a `%`-marked NHRP override route in `show ip route`, followed by clean end-to-end `ping <spoke-lan> size 1400 df-bit` and `traceroute` bypassing the Hub.',
          ],
          sequence: [
            {
              label: '1. Verify Underlay & FVRF Reachability',
              detail: 'Confirm `GigabitEthernet0/0` is `up/up`, verify `ping vrf <fvrf> <hub-nbma>`, and check `tunnel vrf` on `Tunnel0` (Parts 1 and 6).',
            },
            {
              label: '2. Verify IKE & IPsec SAs',
              detail: 'Run `show crypto ikev2 sa` (or `show crypto session`) and `show crypto ipsec sa` to verify `UP-ACTIVE` state and incrementing `pkts encaps`/`decaps`.',
            },
            {
              label: '3. Inspect show dmvpn & show ip nhrp',
              detail: 'Confirm Hub peer `UP` (`Attrb S` on spokes, `D` on Hub) and check whether dynamic spoke-to-spoke entries (`D`) and `Flags: router rib nho` appear (Parts 3 and 4).',
            },
            {
              label: '4. Check Overlay Routing & % CEF Shortcuts',
              detail: 'Verify `show ip eigrp neighbors`, `show ip ospf neighbor`, or `show bgp summary`, plus `show ip route | include %` and `show ip cef <dest>` (Parts 4 and 5).',
            },
            {
              label: '5. Validate Data Plane & Path MTU',
              detail: 'Run `traceroute` between spoke LANs to prove traffic skips the Hub and `ping <dest> size 1400 df-bit` to rule out PMTUD blackholes (Part 6).',
            },
          ],
          comparisonTable: {
            headers: ['show dmvpn Indicator', 'Plane & Meaning', 'Next Inspection Command'],
            rows: [
              ['State `IKE`', 'IKE Phase 1/2 SA stalled; NHRP cannot send packets', '`show crypto ikev2 sa` / `debug crypto ikev2`'],
              ['State `NHRP`', 'IPsec SA established, waiting on NHRP Registration or Resolution reply', '`show ip nhrp` / `debug nhrp packet`'],
              ['State `UP` | `Attrb S`', 'Static NHRP mapping to Hub (normal on Spokes for Hub peer)', '`show ip nhrp` (verify `Flags: used`)'],
              ['State `UP` | `Attrb D`', 'Dynamic peer learned via NHRP Registration (on Hub) or Shortcut (on Spokes)', '`show ip route | include %`'],
              ['`Attrb N` (with `S` or `D`)', 'Peer is behind NAT/PAT using UDP `4500` NAT-T', '`show crypto ipsec sa` (look for UDP encap)'],
              ['`Attrb I` or `X`', 'Incomplete NHRP resolution (`I`) or no active socket/tunnel down (`X`)', '`show interfaces Tunnel0` / check `tunnel key`'],
            ],
          },
          keyTakeaways: [
            'Always troubleshoot DMVPN bottom-up: underlay -> IPsec SA -> NHRP -> overlay routing -> MTU/data plane.',
            '`show dmvpn` State `IKE` points to Phase 1/2 crypto failures, whereas State `NHRP` points to GRE `tunnel key` or NHRP registration/resolution breaks.',
            'Confirm active Phase 3 shortcuts using `Attrb D` in `show dmvpn`, `Flags: router rib nho` in `show ip nhrp`, and `%` in `show ip route`.',
          ],
        },
        {
          id: 'dmvpn-architecture-s7-l2',
          heading: 'Diagnosing DMVPN Control, Shortcut & Data-Plane Faults',
          summary:
            'Correlate classic DMVPN fault symptoms—hairpinned traffic, 60-second tunnel flaps, stalled IGP neighbors, and hung TCP transfers—to exact configuration fixes.',
          content: [
            'Four recurring fault signatures dominate ENARSI DMVPN troubleshooting scenarios. First, when spoke-to-spoke pings succeed yet `traceroute` proves traffic stays pinned through the Hub and spoke `show dmvpn` lists only the static `S` Hub entry, inspect NHRP signaling: missing `ip nhrp shortcut` on the spoke, missing `ip nhrp redirect` on the Hub, active `ip redirects`, or Phase 2 Hub summarization/`next-hop-self` prevents dynamic spoke tunnels (Part 4).',
            'Second, when `Tunnel0` flaps every `60` seconds with `%TUN-5-RECURDOWN: Tunnel0 temporarily disabled due to recursive routing`, the overlay routing table is advertising a route (such as `0.0.0.0/0`) covering the Hub NBMA IP through `Tunnel0` itself. Moving the physical WAN link into an FVRF and binding `tunnel vrf` on `Tunnel0` fixes the recursion immediately (Part 6).',
            'Third, when `show dmvpn` is `UP` yet EIGRP or OSPF adjacencies never form or miss remote spoke prefixes, check Hub `ip nhrp map multicast dynamic`, Hub `no ip split-horizon eigrp`, OSPF network type (`point-to-point` default supports only one spoke), and spoke `ip ospf priority 0` in `broadcast` mode (Parts 3 and 5). Fourth, when small pings pass while TCP sessions or OSPF DBD exchanges hang, verify `ip mtu 1400` and `ip tcp adjust-mss 1360` (Part 6).',
          ],
          callout: {
            type: 'best-practice',
            title: 'Verify Both show dmvpn and show ip route | include %',
            body: 'A spoke can display an active Hub entry (`UP` / `S`) and full IP reachability even when Phase 3 shortcuts are completely broken. Running `traceroute` between spoke LANs alongside `show dmvpn` and `show ip route | include %` immediately separates hub-hairpinned forwarding from direct spoke-to-spoke tunnels.',
          },
          keyTakeaways: [
            'Spoke `show dmvpn` showing only `S` during spoke-to-spoke traffic indicates missing `ip nhrp shortcut`, missing Hub `ip nhrp redirect`, or Phase 2 next-hop/summarization errors.',
            '`%TUN-5-RECURDOWN` is solved cleanly with Front-Door VRF (`vrf forwarding` on WAN + `tunnel vrf` on `Tunnel0`).',
            'Missing `ip mtu 1400` and `ip tcp adjust-mss 1360` breaks large TCP transfers and OSPF `EXSTART` DBD exchange while small ICMP pings still pass.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'GRE tunnel key or NHRP network-id Misconfiguration',
          triggerCondition: 'Hub and Spokes use mismatched `tunnel key` values, omit `tunnel key` asymmetrically, or leave `ip nhrp network-id` unconfigured on `Tunnel0`.',
          behavior:
            'With mismatched `tunnel key`, IPsec SAs can establish, yet GRE silently drops decapsulated packets because the 32-bit `Key` field fails interface demultiplexing (see Part 2). Missing `ip nhrp network-id` disables NHRP registration completely, stalling `show dmvpn` in `NHRP` (see Part 3).',
          remediation:
            'Configure identical `tunnel key <id>` values across every Hub and Spoke sharing the cloud and ensure `ip nhrp network-id <id>` is applied on every `Tunnel0`.',
          relatedProtocol: 'GRE / NHRP (Parts 2 & 3)',
        },
        {
          title: 'Phase 2 next-hop-self & Hub Summarization Pinning Traffic via Hub',
          triggerCondition: 'Hub runs DMVPN Phase 2 without `ip nhrp redirect` while leaving EIGRP `ip next-hop-self` enabled, summarizing spoke routes, or using OSPF `point-to-multipoint`.',
          behavior:
            'Spokes learn `172.16.100.1` (the Hub) as the routing next hop for remote spoke LANs, so NHRP Resolution resolves the Hub’s NBMA IP instead of the remote spoke—keeping all spoke-to-spoke data traffic hairpinned through the Hub (see Parts 4 and 5).',
          remediation:
            'Disable `ip next-hop-self` and Hub summarization (and use OSPF `broadcast`) for Phase 2, or migrate to Phase 3 with `ip nhrp redirect` and `ip nhrp shortcut`.',
          relatedProtocol: 'DMVPN Phase 2 (Parts 4 & 5)',
        },
        {
          title: 'Phase 3 Spoke-to-Spoke Shortcut Fails (Missing redirect / shortcut)',
          triggerCondition: 'Spokes lack `ip nhrp shortcut`, Hub lacks `ip nhrp redirect`, or `ip redirects` remains enabled on `Tunnel0`.',
          behavior:
            'Hub forwards traffic between spokes without sending NHRP `Traffic Indication` (`type 8`), or spokes ignore received redirects—leaving `show dmvpn` on spokes displaying only the Hub `S` entry and preventing `%` CEF shortcuts (see Part 4).',
          remediation:
            'Configure `ip nhrp redirect` and `no ip redirects` on Hub `Tunnel0`, and configure `ip nhrp shortcut` on every Spoke `Tunnel0`.',
          relatedProtocol: 'NHRP Phase 3 (Part 4)',
        },
        {
          title: 'Multi-Spoke IGP Stalls From Missing Multicast Mapping or EIGRP Split Horizon',
          triggerCondition: 'Hub omits `ip nhrp map multicast dynamic` or retains default EIGRP split horizon on `Tunnel0`.',
          behavior:
            'Without `ip nhrp map multicast dynamic`, the Hub cannot replicate multicast EIGRP/OSPF Hellos to dynamically registering spokes (see Part 3); with default EIGRP split horizon active on Hub `Tunnel0`, spoke prefixes fail to propagate to sibling spokes (see Part 5).',
          remediation:
            'Configure `ip nhrp map multicast dynamic` and `no ip split-horizon eigrp <as>` on Hub `Tunnel0`, and `eigrp stub connected summary` on Spokes.',
          relatedProtocol: 'NHRP / EIGRP (Parts 3 & 5)',
        },
        {
          title: 'OSPF Default Point-to-Point Limit or Spoke Winning Broadcast DR',
          triggerCondition: 'Engineer leaves GRE’s default OSPF `point-to-point` mode across multiple spokes, or configures `ip ospf network broadcast` without setting `ip ospf priority 0` on spokes.',
          behavior:
            'Default OSPF `point-to-point` mode allows only one OSPF neighbor per interface, flapping adjacencies as multiple spokes register; in `broadcast` mode, a spoke with default priority `1` can win DR election and break flooding because spokes lack spoke-to-spoke multicast NHRP maps, stalling adjacencies in `EXSTART` or `2WAY` (see Part 5).',
          remediation:
            'Configure `ip ospf network broadcast` with `ip ospf priority 255` on Hub and `ip ospf priority 0` on every Spoke (or `point-to-multipoint` in Phase 1).',
          relatedProtocol: 'OSPF over DMVPN (Part 5)',
        },
        {
          title: 'Recursive Tunnel Routing Flap (%TUN-5-RECURDOWN) Without FVRF',
          triggerCondition: 'Hub advertises `0.0.0.0/0` or a prefix covering the Hub NBMA IP into `Tunnel0` while the physical WAN link and `Tunnel0` share the Global Routing Table (or `tunnel vrf` is missing).',
          behavior:
            'Spoke learns a better route to the Hub’s public NBMA address out `Tunnel0` itself, causing GRE encapsulation recursion and shutting down `Tunnel0` in a 60-second `%TUN-5-RECURDOWN` flap loop (see Parts 1 and 6).',
          remediation:
            'Bind the physical WAN interface to an underlay VRF (`vrf forwarding WAN_UNDERLAY`), add `tunnel vrf WAN_UNDERLAY` on `Tunnel0`, and configure `match fvrf` in the IKEv2/ISAKMP profile.',
          relatedProtocol: 'Front-Door VRF (Parts 1 & 6)',
        },
        {
          title: 'PMTUD Blackholes & Post-Encryption Fragmentation',
          triggerCondition: '`Tunnel0` retains default `1476`-byte MTU without `ip tcp adjust-mss` over a `1500`-byte WAN link carrying GRE Key + ESP + optional NAT-T UDP `4500`.',
          behavior:
            'Encapsulated frames exceed the `1500`-byte WAN MTU; small ICMP pings succeed, while `DF=1` HTTPS, SSH, SMB, and OSPF `EXSTART` DBD packets drop silently or fragment after encryption (see Parts 2 and 6).',
          remediation:
            'Configure `ip mtu 1400` and `ip tcp adjust-mss 1360` on every Hub and Spoke `Tunnel0` (`1392`/`1352` on `1492`-byte PPPoE links), optionally adding `tunnel path-mtu-discovery`.',
          relatedProtocol: 'IPsec / MTU (Parts 2 & 6)',
        },
      ],
      keyTakeaways: [
        'Troubleshoot bottom-up from underlay (`ping vrf`) and IPsec (`show crypto ikev2 sa`) through NHRP (`show dmvpn`, `show ip nhrp`) to RIB `%` shortcuts and DF-bit Path MTU tests.',
        'Verify both `ip nhrp redirect` (Hub) and `ip nhrp shortcut` (Spokes) for Phase 3, `no ip split-horizon` for EIGRP, and `ip ospf priority 0` on spokes for OSPF `broadcast`.',
        'Pair `ip mtu 1400` / `ip tcp adjust-mss 1360` with Front-Door VRF (`tunnel vrf`) to prevent PMTUD blackholes and `%TUN-5-RECURDOWN` flaps.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-dmvpn-p3-hub-spoke',
      title: 'DMVPN Phase 3 Hub & Spoke with IPsec & FVRF',
      mode: 'Interface Config',
      syntax: 'tunnel mode gre multipoint / ip nhrp redirect / ip nhrp shortcut',
      purpose:
        'Deploy a scalable DMVPN Phase 3 Hub and Spoke protected by IPsec transport mode and Front-Door VRF isolation.',
      exampleConfig: `! === HUB ===
interface Tunnel0
 ip address 172.16.100.1 255.255.255.0
 no ip redirects
 ip mtu 1400
 ip tcp adjust-mss 1360
 ip nhrp map multicast dynamic
 ip nhrp network-id 100
 ip nhrp redirect
 no ip split-horizon eigrp 100
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
 tunnel key 1000
 tunnel vrf WAN_UNDERLAY
 tunnel protection ipsec profile DMVPN_PROF
!
! === SPOKE1 ===
interface Tunnel0
 ip address 172.16.100.11 255.255.255.0
 no ip redirects
 ip mtu 1400
 ip tcp adjust-mss 1360
 ip nhrp map 172.16.100.1 203.0.113.1
 ip nhrp map multicast 203.0.113.1
 ip nhrp network-id 100
 ip nhrp nhs 172.16.100.1
 ip nhrp shortcut
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
 tunnel key 1000
 tunnel vrf WAN_UNDERLAY
 tunnel protection ipsec profile DMVPN_PROF`,
      sampleOutput: `SPOKE1# show dmvpn
Legend: Attrb --> S - Static, D - Dynamic, I - Incomplete
      N - NATed, L - Local, X - No Socket
Entr  Peer NBMA Addr Peer Tunnel Add State  UpDn Tm Attrb
----- --------------- --------------- ----- -------- -----
  1 203.0.113.1        172.16.100.1    UP 00:41:12     S
  1 198.51.100.12     172.16.100.12    UP 00:02:18     D`,
      annotations: [
        {
          token: 'ip nhrp redirect / ip nhrp shortcut',
          explanation: 'Core Phase 3 signaling pair enabling spoke-to-spoke shortcuts behind hub summaries.',
        },
        {
          token: 'tunnel vrf WAN_UNDERLAY',
          explanation: 'FVRF isolation preventing overlay routes from overriding underlay NBMA paths.',
        },
        {
          token: 'State UP / Attrb D',
          explanation: 'Confirms dynamic spoke-to-spoke NHRP/IPsec tunnel established between Spoke1 and Spoke2.',
        },
      ],
    },
    {
      id: 'cmd-dmvpn-nhrp-verify',
      title: 'Inspect NHRP Cache & Phase 3 Shortcut Routes',
      mode: 'Privileged EXEC',
      syntax: 'show ip nhrp [detail] / show ip route nhrp',
      purpose:
        'Verify NHRP Next-Hop-Server registration, dynamic spoke NBMA bindings, and CEF shortcut overrides (%).',
      exampleConfig: `SPOKE1# show ip nhrp
SPOKE1# show ip route | include %`,
      sampleOutput: `172.16.100.1/32 via 172.16.100.1
 Tunnel0 created 00:41:12, never expire
 Type: static, Flags: used
 NBMA address: 203.0.113.1
10.20.2.0/24 via 172.16.100.12
 Tunnel0 created 00:02:18, expire 01:57:42
 Type: dynamic, Flags: router rib nho
 NBMA address: 198.51.100.12
D %     10.20.2.0/24 [90/2688000] via 172.16.100.12, 00:02:18, Tunnel0`,
      annotations: [
        {
          token: 'Flags: router rib nho',
          explanation: 'Indicates Phase 3 NHRP Next-Hop Override installed for remote spoke LAN 10.20.2.0/24.',
        },
        {
          token: 'D %',
          explanation: 'The % symbol in the RIB confirms traffic bypasses the Hub directly to 172.16.100.12.',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'eigrp-advanced',
      targetTitle: 'EIGRP Classic & Named Mode',
      relationship: 'interacts-with',
      explanation:
        'EIGRP over DMVPN requires disabling split horizon on the Hub Tunnel interface and configuring spokes as eigrp stub to contain SIA Queries.',
      examScenario:
        'In Phase 2, forgetting no ip next-hop-self eigrp on the Hub breaks direct spoke-to-spoke tunneling; Phase 3 solves this with NHRP redirect/shortcut.',
    },
    {
      targetTopicId: 'ospf-advanced',
      targetTitle: 'OSPF v2 & v3 Advanced Operations',
      relationship: 'interacts-with',
      explanation:
        'OSPF network type determines DMVPN scalability: Point-to-Multipoint works cleanly in Phase 1/3 without DR election, while Broadcast requires ip ospf priority 0 on spokes for Phase 2.',
      examScenario:
        'A spoke accidentally wins OSPF DR election on Tunnel0 (Broadcast mode), breaking OSPF adjacency across the DMVPN cloud.',
    },
    {
      targetTopicId: 'vrf-lite',
      targetTitle: 'VRF-Lite & Route Leaking',
      relationship: 'depends-on',
      explanation:
        'Front-Door VRF (FVRF) uses VRF-Lite on the physical WAN interface paired with tunnel vrf on Tunnel0 to prevent recursive routing flaps.',
      examScenario:
        'Spoke1 logs %TUN-5-RECURDOWN because it learned the Hub public IP through Tunnel0; moving the WAN link into an FVRF resolves the loop.',
    },
  ],
  labGuide: {
    title: 'Deploying DMVPN Phase 3 with EIGRP, IPsec & Front-Door VRF',
    estimatedMinutes: 45,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-dmvpn-p3',
    objectives: [
      'Isolate WAN underlay interfaces into VRF WAN_UNDERLAY using Front-Door VRF.',
      'Configure DMVPN Phase 3 mGRE tunnels with NHRP Redirect/Shortcut and IPsec profile protection.',
      'Run EIGRP over Tunnel0 with hub summarization and verify direct spoke-to-spoke % shortcut creation.',
    ],
    devices: [
      {
        name: 'HUB',
        role: 'DMVPN NHS & EIGRP Hub',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (203.0.113.1/24 VRF WAN_UNDERLAY)', 'Tu0 (172.16.100.1/24)'],
      },
      {
        name: 'SPOKE1',
        role: 'DMVPN Spoke 1',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (198.51.100.11/24 VRF WAN_UNDERLAY)', 'Tu0 (172.16.100.11/24)', 'Lo1 (10.20.1.1/24)'],
      },
      {
        name: 'SPOKE2',
        role: 'DMVPN Spoke 2',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (198.51.100.12/24 VRF WAN_UNDERLAY)', 'Tu0 (172.16.100.12/24)', 'Lo2 (10.20.2.1/24)'],
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Configure Underlay FVRF & IPsec Profile',
        instruction:
          'Place Gi1 on HUB, SPOKE1, and SPOKE2 into VRF WAN_UNDERLAY with underlay reachability, and configure an IKEv2/IKEv1 IPsec profile in transport mode.',
        verificationCommand: 'ping vrf WAN_UNDERLAY 203.0.113.1',
        expectedResult: 'Both spokes reach HUB NBMA address over the underlay VRF.',
      },
      {
        stepNumber: 2,
        title: 'Bring Up DMVPN Phase 3 Overlay & EIGRP',
        instruction:
          'Configure mGRE Tunnel0 with tunnel vrf WAN_UNDERLAY, ip nhrp redirect on HUB, ip nhrp shortcut on spokes, and advertise 10.20.0.0/16 summary from HUB EIGRP.',
        cliHint: 'HUB Tu0: ip nhrp redirect & no ip split-horizon eigrp 100',
        verificationCommand: 'show dmvpn',
        expectedResult: 'HUB shows both spokes UP (Attrb D); EIGRP neighbors form over Tunnel0.',
      },
      {
        stepNumber: 3,
        title: 'Trigger & Verify Phase 3 Spoke-to-Spoke Shortcut',
        instruction:
          'Ping 10.20.2.1 from SPOKE1 Lo1 and inspect NHRP cache and RIB shortcut indicator.',
        verificationCommand: 'show ip nhrp',
        expectedResult:
          'First packet transits HUB; subsequent traffic flows directly between 198.51.100.11 and 198.51.100.12 with D % entry in RIB.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom:
          'SPOKE1 Tunnel0 flaps every 30 seconds with %TUN-5-RECURDOWN: Tunnel0 temporarily disabled due to recursive routing.',
        rootCause:
          'The overlay routing protocol advertised a route covering HUB NBMA 203.0.113.1 through Tunnel0 without FVRF separation.',
        fix: 'Move Gi1 into vrf WAN_UNDERLAY and configure tunnel vrf WAN_UNDERLAY under Tunnel0.',
      },
      {
        symptom:
          'Spoke1 and Spoke2 reach each other, but traceroute proves every packet still transits HUB permanently.',
        rootCause:
          'ip nhrp redirect is missing on HUB Tunnel0 (or ip nhrp shortcut is missing on Spokes), or ip redirects is still enabled interfering with NHRP.',
        fix: 'Configure ip nhrp redirect and no ip redirects on HUB Tunnel0 and ip nhrp shortcut on all Spokes.',
      },
    ],
  },
};
