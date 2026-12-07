import type { Topic } from '@/types/curriculum';

export const adRouteSelectionTopic: Topic = {
  id: 'ad-route-selection',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d1',
  blueprintCode: '1.1',
  title: 'Administrative Distance & Route Selection',
  subtitle: 'RIB-to-CEF Pipeline, Longest Prefix Match, Administrative Distance Tuning, Multi-Protocol Design & Troubleshooting',
  summary:
    'Master how Cisco IOS-XE selects and installs routes from protocol databases into the RIB and CEF FIB: longest prefix match, administrative distance, ECMP, recursive resolution, per-protocol AD manipulation, floating and IP SLA-tracked statics, BGP backdoor, redistribution loop prevention, VRF isolation, and RIB-failure diagnostics.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 55,
  protocolTags: ['Routing', 'OSPF', 'EIGRP', 'BGP', 'Redistribution'],
  rfcReferences: ['RFC 1812', 'RFC 4632', 'RFC 791'],
  officialDocs: [
    {
      title: 'Administrative Distance in Cisco IOS Routing',
      source: 'Cisco TechNote',
      url: 'https://www.cisco.com/c/en/us/support/docs/ip/border-gateway-protocol-bgp/15986-admin-distance.html',
      note: 'Covers default AD table, local significance, and AD tie-breaking behavior.',
    },
    {
      title: 'IP Routing: Protocol-Independent Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_pi/configuration/xe-17/iri-xe-17-book.html',
      note: 'Reference for static routes, floating statics, PBR, and RIB route selection.',
    },
    {
      title: 'RFC 1812 — Requirements for IP Version 4 Routers (Section 5.2 Forwarding)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc1812',
      note: 'Defines longest-match next-hop forwarding independent of routing protocol origin.',
    },
    {
      title: 'RFC 791 — Internet Protocol (Section 3.1 Internet Header Format)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc791',
      note: 'Defines the 20-byte IPv4 header carrying the Protocol demultiplexer and 32-bit Destination Address.',
    },
    {
      title: 'CCNP ENARSI (300-410) Exam Topics Blueprint',
      source: 'Cisco Exam Blueprint',
      url: 'https://learningnetwork.cisco.com/s/enarsi-exam-topics',
      note: 'Domain 1.1 covers troubleshooting administrative distance and route selection.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Distribution L3 Switch (Catalyst 9300/9500)',
      roleInDomain: 'Aggregates VLAN SVIs and runs dual IGP boundaries (EIGRP/OSPF) toward access and core.',
      protocolExchange: 'Installs connected SVIs at AD 0 and compares OSPF (AD 110) vs. EIGRP (AD 90/170) into hardware TCAM FIB.',
      failureImpact: 'If an SVI drops to down/down, AD 0 connected route vanishes and traffic silently falls back to a less-specific summary or floating static.',
    },
    {
      equipmentType: 'WAN Edge Router (Catalyst 8000 / ISR 4000)',
      roleInDomain: 'Peers eBGP with MPLS/ISP providers (AD 20) while maintaining DMVPN/IGP overlay reachability (AD 90/110).',
      protocolExchange: 'Exchanges eBGP prefixes (AD 20), iBGP routes (AD 200), and internal IGP routes with backdoor or distance tuning.',
      failureImpact: 'Without BGP backdoor or AD tuning, eBGP (AD 20) overrides higher-bandwidth internal IGP paths (AD 90/110) and hairpins corporate traffic over WAN.',
    },
    {
      equipmentType: 'Next-Gen Stateful Firewall (Firepower / ASA)',
      roleInDomain: 'Sits between core and WAN edge; relies on floating static defaults or OSPF/BGP routes for symmetric inspection.',
      protocolExchange: 'Receives default route via OSPF Type 5/NSSA or static route tracked by IP SLA.',
      failureImpact: 'An un-tracked static route pointing to a multi-access switch interface stays in the RIB at AD 1 even when the firewall is dead, blackholing traffic.',
    },
  ],
  prerequisites: [],
  relatedTopicIds: [
    'route-redistribution',
    'loop-prevention',
    'eigrp-advanced',
    'ospf-advanced',
    'bgp-advanced',
  ],
  sections: [
    {
      id: 'ad-route-selection-s1',
      heading: 'How a Router Picks a Route',
      summary:
        'Trace the path from protocol databases to the RIB, CEF FIB, and adjacency table, and master longest prefix match, administrative distance, ECMP, and recursive resolution.',
      content: [
        'A Cisco IOS-XE router separates learning candidate routes in the control plane from forwarding transit packets in the data plane. This part follows a route from its protocol database into the Routing Information Base (RIB) and Cisco Express Forwarding (CEF) Forwarding Information Base (FIB), then establishes the exact rules for longest prefix match, administrative distance, metric tie-breaking, equal-cost multipath, and recursive next-hop resolution.',
      ],
      lessons: [
        {
          id: 'ad-route-selection-s1-l1',
          heading: 'Protocol Databases, RIB, CEF FIB & Adjacency Table',
          summary: 'Understand the pipeline from per-protocol routing tables to the RIB, CEF FIB, and Layer 2 adjacency table.',
          content: [
            'Routing protocols do not program forwarding hardware directly. Each routing process maintains an isolated protocol database—such as the OSPF Link-State Database (LSDB), EIGRP topology table, or BGP Loc-RIB—to compute its own best paths before submitting candidates to the central RIB, which holds the single winning route per prefix/mask for forwarding and redistribution (Part 3).',
            'When Cisco Express Forwarding (CEF) is enabled (the default on Cisco IOS-XE), the RIB downloads active routes into the FIB multiway trie (`mtrie`) and resolves each entry against the Adjacency Table (`show ip cef`, `show adjacency`). Pre-building Layer 2 frame headers in the Adjacency Table lets the data plane switch transit packets without per-packet CPU interrupts.',
          ],
          sequence: [
            {
              label: 'Protocol Database Calculation',
              detail: 'Each protocol runs its native algorithm (SPF in OSPF, DUAL in EIGRP, best-path in BGP) to pick candidate routes and metrics.',
            },
            {
              label: 'RIB Arbitration',
              detail: 'For identical prefix and mask lengths, the RIB installs only the source with the lowest Administrative Distance (`show ip route`).',
            },
            {
              label: 'CEF FIB Compilation',
              detail: 'Installed RIB routes populate the CEF FIB `mtrie`, pre-resolving recursive next hops to physical or logical egress interfaces (`show ip cef`).',
            },
            {
              label: 'Adjacency Table Binding',
              detail: 'Each FIB leaf points to an Adjacency entry storing the pre-built Layer 2 frame header rewrite for fast switching (`show adjacency`).',
            },
          ],
          callout: {
            type: 'architecture',
            title: 'Redistribution Inspects the RIB, Not Protocol Databases',
            body: 'Because redistribution reads strictly from the RIB (Part 3), if EIGRP learns `10.50.1.0/24` in its topology table while a lower-AD static route occupies `10.50.1.0/24` in the RIB, `redistribute eigrp` omits `10.50.1.0/24`.',
          },
          keyTakeaways: [
            'Protocol databases calculate protocol-best paths, the RIB arbitrates competing sources, and CEF FIB plus Adjacency tables drive packet forwarding.',
            'Redistribution reads only routes installed in the RIB by the source protocol (Part 3).',
            'CEF builds pre-resolved Layer 2 rewrites so transit packets forward without per-packet CPU interrupts.',
          ],
        },
        {
          id: 'ad-route-selection-s1-l2',
          heading: 'Longest Prefix Match & Data-Plane Forwarding',
          summary: 'Separate data-plane longest-prefix matching in CEF from control-plane administrative distance evaluation.',
          content: [
            'During packet forwarding, Administrative Distance (the control-plane trust rating covered in the next lesson) is never consulted. Per RFC 1812 and RFC 4632, the router examines the 32-bit Destination IPv4 Address in the packet header and selects the installed FIB entry with the longest matching subnet mask (Longest Prefix Match, or LPM), regardless of routing protocol or AD.',
            'For example, if a router installs `10.40.0.0/16` via eBGP (`AD 20`), `10.40.12.0/24` via OSPF (`AD 110`), and `10.40.12.128/25` via iBGP (`AD 200`), all three routes coexist in the RIB because their mask lengths differ. When forwarding a packet to `10.40.12.130`, CEF chooses the `/25` iBGP entry because `25` matching bits beat `24` and `16`.',
          ],
          headerDiagrams: [
            {
              id: 'ad-ipv4-lpm-header',
              title: 'IPv4 Packet Header (20 Bytes, RFC 791)',
              subtitle: 'Wire fields driving CEF Longest Prefix Match (Bytes 16–19) and routing protocol demultiplexing (Byte 9); AD never appears on the wire',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 Header (20 B, RFC 791)',
              ],
              totalOverheadBytes: '20 bytes (standard IPv4 header without options)',
              fields: [
                {
                  name: 'Version',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 0–3',
                  valueExample: '4',
                  description: 'IP version number (`4` for IPv4). Routers discard packets with unsupported version values.',
                  colorTone: 'zinc',
                },
                {
                  name: 'IHL',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 4–7',
                  valueExample: '5 (20 bytes)',
                  description: 'Internet Header Length in 32-bit words (legal values `5`–`15`, i.e., `20`–`60` bytes). Routers use IHL to locate the payload and drop packets with IHL below `5`.',
                  colorTone: 'zinc',
                },
                {
                  name: 'DSCP / ECN',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x00 (or 0xC0 CS6)',
                  description: '6-bit Differentiated Services Code Point plus 2-bit Explicit Congestion Notification (formerly Type of Service); routing control packets commonly mark `CS6` (`0xC0`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Total Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '84',
                  description: 'Total IPv4 datagram length in octets including the 20-byte header and encapsulated payload.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Identification',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x4A12',
                  description: 'Datagram identifier used to reassemble IPv4 fragments at the destination host.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags',
                  bits: '3 bits',
                  offset: 'Byte 6, bits 0–2',
                  valueExample: '010 (DF=1)',
                  description: 'Bit 0 is reserved (`0`), bit 1 is Don’t Fragment (`DF`), and bit 2 is More Fragments (`MF`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Fragment Offset',
                  bits: '13 bits',
                  offset: 'Bytes 6–7 (low 13 bits)',
                  valueExample: '0',
                  description: 'Offset of this fragment relative to the original datagram payload in 8-octet units.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Time to Live (TTL)',
                  bits: '8 bits',
                  offset: 'Byte 8',
                  valueExample: '64',
                  description: 'Hop limit (`1`–`255`) decremented by `1` at each L3 router (`1` for link-local OSPF/EIGRP packets and `1` by default for eBGP peers). When TTL reaches `0`, the router discards the packet and sends ICMP Time Exceeded.',
                  colorTone: 'amber',
                },
                {
                  name: 'Protocol',
                  bits: '8 bits',
                  offset: 'Byte 9',
                  valueExample: '89 (OSPF) / 88 (EIGRP) / 6 (TCP)',
                  description: 'Upper-layer demultiplexer: `88` delivers updates to EIGRP, `89` to OSPF, and `6` (TCP port `179`) to BGP. No field in any protocol header carries AD.',
                  colorTone: 'violet',
                },
                {
                  name: 'Header Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '0xB7C1',
                  description: 'One’s-complement checksum over the IPv4 header, verified on receipt (invalid packets are silently discarded) and recomputed at each hop when TTL decrements.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Source IPv4 Address',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '192.0.2.10',
                  description: '32-bit IPv4 address of the packet sender (checked by uRPF if enabled).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Destination IPv4 Address',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '10.40.12.130',
                  description: '32-bit destination key matched by CEF against the FIB `mtrie` using Longest Prefix Match; the most specific matching prefix wins regardless of AD.',
                  colorTone: 'blue',
                },
              ],
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'RFC 4632 CIDR Longest-Match Independence',
            body: 'Under RFC 4632 Classless Inter-Domain Routing, forwarding lookups ignore historical classful boundaries. Even if `0.0.0.0/0` (`AD 1`) and `192.168.0.0/16` (`AD 90`) sit in the RIB, a `/24` iBGP route (`AD 200`) wins every lookup inside that `/24`.',
          },
          keyTakeaways: [
            'Prefixes with different mask lengths never compete on AD; all distinct prefixes install into the RIB simultaneously.',
            'CEF Longest Prefix Match selects the most specific subnet mask covering the IPv4 `Destination IPv4 Address`.',
            'Even an iBGP route (`AD 200`) beats a static default route (`AD 1`) if its prefix mask is longer.',
          ],
        },
        {
          id: 'ad-route-selection-s1-l3',
          heading: 'Administrative Distance, AD 255 & Local Significance',
          summary: 'Use the Cisco IOS-XE default AD table, understand AD 255 suppression, and recognize why AD is strictly router-local.',
          content: [
            'When multiple routing sources advertise the exact same prefix and mask length (for example, `172.16.10.0/24` learned from both OSPF and EIGRP), the RIB breaks the tie using Administrative Distance (AD). AD is an 8-bit trust rating from `0` (most trusted) to `255` (completely untrusted), and the lowest numerical AD enters the RIB.',
            'AD is purely local control-plane policy on each router and is never encoded or propagated inside OSPF LSAs, EIGRP updates, or BGP path attributes. Assigning an AD of `255` marks a route as untrusted and instructs Cisco IOS-XE to keep it out of the RIB even if no alternative route exists—a behavior frequently combined with `distance` filtering (Part 2).',
          ],
          comparisonTable: {
            headers: ['Route Source', 'Default AD', 'Scope & Notes'],
            rows: [
              ['Connected interface', '`0`', 'Highest trust; interface is `up/up` with an IP address configured'],
              ['Static route', '`1`', 'Both next-hop IP and exit-interface static routes default to `1` in IOS-XE'],
              ['EIGRP summary route', '`5`', 'Auto-installed discard route to `Null0` when manual or auto summary is active'],
              ['External BGP (`eBGP`)', '`20`', 'Routes learned from a peer in a different Autonomous System'],
              ['Internal EIGRP (`D`)', '`90`', 'Intra-AS EIGRP routes'],
              ['OSPF (all route types)', '`110`', 'Intra-area (`O`), Inter-area (`O IA`), and External (`O E1`/`E2`, `O N1`/`N2`)'],
              ['IS-IS', '`115`', 'Level 1 and Level 2 routes'],
              ['RIPv1 / RIPv2', '`120`', 'Hop-count distance vector (`100` belonged to legacy IGRP)'],
              ['External EIGRP (`D EX`)', '`170`', 'Routes redistributed into EIGRP'],
              ['Internal BGP (`iBGP`)', '`200`', 'Routes learned from a peer in the same Autonomous System'],
              ['Unknown / Untrusted', '`255`', 'Never installed into the RIB'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'OSPF Defaults to AD 110 Across All LSA Types',
            body: 'Cisco IOS-XE assigns default AD `110` uniformly to OSPF intra-area (`O`), inter-area (`O IA`), and external (`O E1`/`O E2`/`O N1`/`O N2`) routes. Only EIGRP separates internal (`90`) and external (`170`) ADs by default.',
          },
          keyTakeaways: [
            'Lower AD wins RIB installation only when comparing identical prefix/mask pairs.',
            'AD `255` designates an untrusted route that IOS-XE refuses to install in the RIB.',
            'AD is locally significant per router and never crosses the wire in routing protocol packets.',
          ],
        },
        {
          id: 'ad-route-selection-s1-l4',
          heading: 'Protocol Metric Tie-Breaking & ECMP (maximum-paths)',
          summary: 'See when protocol metrics apply and how Equal-Cost Multipath load sharing operates within a single routing source.',
          content: [
            'Protocol metrics are never compared across different routing protocols because each protocol measures cost differently—for instance, OSPF cumulative bandwidth cost cannot be weighed against EIGRP composite metric or RIP hop count. Metrics are evaluated only among equal-AD candidate paths inside the same routing protocol instance.',
            'When two or more equal-AD paths within that protocol also tie on lowest metric (or in BGP, tie on all best-path attributes through IGP metric to `NEXT_HOP`), Cisco IOS-XE performs Equal-Cost Multipath (ECMP) load sharing up to the configured `maximum-paths` limit. On most IOS-XE platforms, `maximum-paths` defaults to `4` for OSPF and EIGRP and `1` for BGP.',
          ],
          keyTakeaways: [
            'Metrics break ties only among equal-AD routes inside the same routing protocol instance.',
            'ECMP installs multiple next hops into the RIB and CEF FIB up to `maximum-paths` (default `4` for OSPF/EIGRP, `1` for BGP).',
            'CEF distributes packets across equal-cost paths using per-flow or per-packet load sharing (`traffic share count`).',
          ],
        },
        {
          id: 'ad-route-selection-s1-l5',
          heading: 'Recursive Next-Hop Resolution',
          summary: 'Follow how IOS-XE resolves indirect BGP and static next hops down to connected Layer 2 interfaces.',
          content: [
            'Many routes enter the RIB with a next-hop IP address that is not directly attached to any local interface—most commonly `iBGP` routes carrying a remote loopback `NEXT_HOP`, multihop `eBGP` routes, or static routes pointing to a distant IP. Recursive next-hop resolution resolves that indirect next hop through the RIB until it reaches a directly connected subnet.',
            'CEF executes recursive resolution once when programming the FIB rather than on every transit packet. If the underlying resolving IGP route disappears from the RIB, the dependent route loses reachability and withdraws from active forwarding immediately.',
          ],
          sequence: [
            {
              label: 'Receive Indirect Next-Hop',
              detail: 'BGP installs `192.168.50.0/24` with `NEXT_HOP 10.255.0.2`, which is not on a local connected interface.',
            },
            {
              label: 'Recursive LPM Lookup',
              detail: 'The RIB/CEF engine performs Longest Prefix Match for `10.255.0.2` and finds OSPF route `10.255.0.2/32` via `10.0.12.2` on `Gi0/0`.',
            },
            {
              label: 'Flatten CEF Adjacency',
              detail: 'CEF binds `192.168.50.0/24` directly to the connected `Gi0/0 -> 10.0.12.2` L2 adjacency so data-plane packets forward in a single lookup.',
            },
            {
              label: 'Withdraw on Resolution Loss',
              detail: 'If `10.255.0.2/32` leaves the RIB (or loses its resolving IGP path, see Part 3), the dependent route stops forwarding immediately.',
            },
          ],
          keyTakeaways: [
            'Recursive resolution maps non-adjacent next hops (such as iBGP loopbacks) down to a connected egress interface.',
            'CEF flattens recursion into a direct L2 adjacency pointer during control-plane programming.',
            'Loss of the underlying resolving IGP route immediately invalidates all dependent recursive routes.',
          ],
        },
      ],
      keyTakeaways: [
        'Protocol databases feed the RIB, which installs the lowest-AD route per identical prefix/mask and programs CEF FIB plus Adjacency entries.',
        'CEF Longest Prefix Match (LPM) always wins data-plane forwarding regardless of AD or protocol.',
        'AD (`0`–`255`) is strictly router-local, never crosses the wire, and suppresses RIB installation when set to `255`.',
        'Metric comparison and `maximum-paths` ECMP occur only inside the same winning protocol after AD ties; indirect next hops resolve recursively via CEF.',
      ],
    },
    {
      id: 'ad-route-selection-s2',
      heading: 'Modifying Administrative Distance & Floating Statics',
      summary:
        'Tune administrative distance globally by route class or selectively by neighbor/RID and prefix ACL, and configure floating static backup routes.',
      content: [
        'Network engineers override default Administrative Distance values to prioritize one routing domain over another, separate internal from external route trust, or provide standby backup paths. This part details OSPF, EIGRP, and BGP `distance` commands, highlights key matching differences across protocols, and explains floating static routes.',
      ],
      lessons: [
        {
          id: 'ad-route-selection-s2-l1',
          heading: 'OSPF AD Tuning: distance ospf & Per-Source RID Matching',
          summary: 'Adjust AD across OSPF route classes with distance ospf and target specific LSA originators using Advertising Router ID.',
          content: [
            'By default, Cisco IOS-XE assigns AD `110` to every OSPF route class. Under `router ospf`, the `distance ospf {intra-area <ad> | inter-area <ad> | external <ad>}` command overrides AD independently for intra-area (`O`), inter-area (`O IA`), and external (`O E1`/`O E2`/`O N1`/`O N2`) routes—covering both Type 5 AS-External and Type 7 NSSA external LSAs.',
            'For finer granularity, OSPF also supports `distance <ad> <source-rid> <wildcard> [acl]`. Unlike distance-vector protocols, OSPF matches `<source-rid>` against the 32-bit `Advertising Router` ID stored in the OSPF LSA header, not the physical interface IP address of the directly connected neighbor. An optional standard ACL at the end matches the destination network prefixes whose AD should change.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'OSPF Per-Source Distance Matches RID, Not Neighbor IP',
            body: 'Configuring `distance 95 10.12.0.2 0.0.0.0` when the neighbor interface IP is `10.12.0.2` but its OSPF Router ID is `2.2.2.2` matches zero LSAs and leaves the prefix at AD `110`. For Type 3 and Type 5/7 LSAs, supply the ABR or ASBR Router ID.',
          },
          keyTakeaways: [
            '`distance ospf` separates trust among intra-area, inter-area, and external (Type 5 and Type 7) OSPF routes.',
            'OSPF `distance <ad> <rid> <wildcard> [acl]` matches the LSA `Advertising Router` ID rather than the neighbor link IP.',
            'Any optional ACL on the `distance` command filters the destination network prefixes, not the advertising router.',
          ],
        },
        {
          id: 'ad-route-selection-s2-l2',
          heading: 'EIGRP & BGP Global vs. Per-Source AD Commands',
          summary: 'Configure distance eigrp, distance bgp, and per-neighbor distance commands while avoiding EIGRP external AD pitfalls.',
          content: [
            'In EIGRP, `distance eigrp <internal-ad> <external-ad>` alters the default AD for all internal (`90`) and external (`170`) routes globally; in EIGRP Named mode, this command moves inside `topology base`. EIGRP also allows `distance <ad> <neighbor-ip> <wildcard> [acl]`, which matches the advertising neighbor’s link IP address rather than an OSPF-style Router ID.',
            'However, Cisco IOS-XE restricts EIGRP per-neighbor `distance` commands strictly to internal EIGRP (`D`) routes and silently ignores external (`D EX`) routes. Under `router bgp`, `distance bgp <external> <internal> <local>` changes defaults for eBGP (`20`), iBGP (`200`), and locally originated networks/aggregates (`200`), while `distance <ad> <peer-ip> <wildcard> [acl]` adjusts AD per BGP peer IP.',
          ],
          comparisonTable: {
            headers: ['Protocol', 'Command', 'Matching Key', 'Defaults & Critical Limitation'],
            rows: [
              ['OSPF', '`distance ospf {intra-area|inter-area|external} <ad>`', 'LSA route class', 'Defaults `110`/`110`/`110`; `external` applies to both Type 5 and Type 7 LSAs'],
              ['OSPF', '`distance <ad> <rid> <wc> [acl]`', 'LSA Advertising Router ID + prefix ACL', 'For Type 3/5/7 LSAs, RID is the ABR/ASBR, never the next-hop interface IP'],
              ['EIGRP', '`distance eigrp <int> <ext>`', 'Global internal vs external', 'Defaults `90`/`170`; placed under `topology base` in EIGRP Named mode'],
              ['EIGRP', '`distance <ad> <nbr-ip> <wc> [acl]`', 'Neighbor interface IP + prefix ACL', 'Modifies only internal (`D`) routes; silently ignores `D EX` (`170`) routes'],
              ['BGP', '`distance bgp <ext> <int> <loc>`', 'Global eBGP / iBGP / local', 'Defaults `20`/`200`/`200`; lowering iBGP AD below IGP risks recursion loops (Part 3)'],
              ['BGP', '`distance <ad> <peer-ip> <wc> [acl]`', 'BGP neighbor peering IP + prefix ACL', 'Matches the BGP `neighbor` peering address, not necessarily the `NEXT_HOP` attribute'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'EIGRP Per-Source Distance Ignores External (D EX) Routes',
            body: 'Entering `distance 105 10.0.12.2 0.0.0.0 ACL_99` under `router eigrp` never overrides an external `D EX` prefix (`AD 170`). Use `distance eigrp` globally—or raise OSPF external AD (Part 3)—to alter preference for `D EX` routes.',
          },
          keyTakeaways: [
            'EIGRP per-neighbor `distance` matches the neighbor’s interface IP and affects only internal (`D`) routes.',
            'Changing EIGRP external (`D EX`) AD requires `distance eigrp <int> <ext>` globally (under `topology base` in Named mode).',
            '`distance bgp <ext> <int> <loc>` tunes global eBGP/iBGP/local ADs, while per-peer `distance` targets specific BGP neighbors.',
          ],
        },
        {
          id: 'ad-route-selection-s2-l3',
          heading: 'Floating Static Routes',
          summary: 'Deploy standby static routes with an elevated AD so dynamic failover takes place automatically on primary withdrawal.',
          content: [
            'A static route (`ip route <prefix> <mask> <next-hop | interface> [<ad>]`) defaults to AD `1` in Cisco IOS-XE, whether configured with a next-hop IP or an exit interface. A floating static route specifies an explicit AD higher than `1`—and higher than the primary dynamic protocol’s AD—so it stays dormant outside the RIB until the preferred dynamic route withdraws.',
            'For instance, if `distance ospf external 125` raises an OSPF external route (`172.20.10.0/24`) to AD `125`, a reachable floating static at AD `120` immediately wins RIB installation (`120 < 125`). Conversely, a floating static at AD `120` behind a healthy `AD 110` OSPF route enters the RIB only after the OSPF route disappears (and stays installed only while its next hop resolves, see Part 3 for IP SLA tracking).',
          ],
          keyTakeaways: [
            'A floating static route uses an explicit AD greater than `1` and above the primary dynamic route so it acts only as backup.',
            'When a protocol’s AD is raised above the floating static’s AD (for example, OSPF external `125` vs. static `120`), the floating static takes over the RIB immediately.',
            'Floating static routes withdraw only if their own egress interface goes down or their next hop stops resolving, unless paired with IP SLA tracking (Part 3).',
          ],
        },
        {
          id: 'ad-route-selection-s2-l4',
          heading: 'Static Route Exit-Interface vs. Next-Hop IP & Proxy ARP',
          summary: 'Contrast exit-interface-only and next-hop IP static routes on multi-access Ethernet segments and understand Proxy ARP dependency.',
          content: [
            'Both exit-interface-only (`ip route 10.77.0.0 255.255.0.0 Gi0/1`) and next-hop IP (`ip route 10.77.0.0 255.255.0.0 192.0.2.1`) static routes default to AD `1` in Cisco IOS-XE. However, specifying only an exit interface on a broadcast Ethernet link changes how the router resolves Layer 2 destination MAC addresses.',
            'An exit-interface static route tells IOS-XE that the entire target subnet is directly attached to `Gi0/1`, causing the router to broadcast an ARP Request for every individual destination IP (such as `10.77.5.10`) and rely on the neighbor’s Proxy ARP (`ip proxy-arp`, see Part 4 for `no ip proxy-arp` drops). Specifying the next-hop IP causes the router to ARP once for the gateway router’s MAC address instead.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Include the Next-Hop IP on Multi-Access Static Routes',
            body: 'Reserve exit-interface-only static routes for point-to-point links. On broadcast Ethernet interfaces, always specify the next-hop IP (`ip route <net> <mask> [<intf>] <next-hop-ip> [<ad>]`) so the router ARPs once for the gateway instead of relying on Proxy ARP.',
          },
          keyTakeaways: [
            'Both next-hop IP and exit-interface static routes default to AD `1` in Cisco IOS-XE.',
            'Exit-interface-only statics on Ethernet treat remote destinations as directly attached and trigger per-destination ARP Requests relying on Proxy ARP.',
            'Adding the next-hop IP on multi-access segments resolves a single gateway ARP entry and eliminates Proxy ARP dependence.',
          ],
        },
      ],
      keyTakeaways: [
        '`distance ospf` overrides AD by OSPF route class (`intra-area`, `inter-area`, `external`), whereas per-source `distance` matches LSA Advertising Router ID.',
        'EIGRP per-source `distance` matches neighbor link IP and ignores external (`D EX`) routes; changing `D EX` requires `distance eigrp`.',
        'Floating static routes carry an AD above `1` (and above the primary dynamic source) and should always specify a next-hop IP on Ethernet links.',
      ],
    },
    {
      id: 'ad-route-selection-s3',
      heading: 'AD in Multi-Protocol Designs',
      summary:
        'Apply BGP backdoor, IP SLA-tracked static routes, redistribution AD tuning, and VRF-isolated RIB separation across enterprise edge topologies.',
      content: [
        'Enterprise WAN and data center edges routinely run multiple routing protocols, backup static paths, and isolated VRFs simultaneously. This part examines surgical BGP backdoor tuning, IP SLA object tracking for static failover, preventing two-way redistribution suboptimal paths, asymmetric firewall flows, and per-VRF RIB isolation.',
      ],
      lessons: [
        {
          id: 'ad-route-selection-s3-l1',
          heading: 'BGP Backdoor & Symmetric WAN Edge AD Alignment',
          summary: 'Use BGP network backdoor to prefer internal IGP links over eBGP while retaining automatic WAN failover and firewall symmetry.',
          content: [
            'When a router learns `192.168.50.0/24` over both an internal IGP path (EIGRP `AD 90` or OSPF `AD 110`) and an external WAN eBGP peer (`AD 20`), eBGP automatically wins the RIB. Lowering IGP AD or raising global eBGP AD with `distance bgp` affects transit and Internet routes; instead, `network 192.168.50.0 mask 255.255.255.0 backdoor` under `router bgp` raises local eBGP AD from `20` to `200` for that exact prefix.',
            'Because `backdoor` alters local AD to `200` and suppresses local BGP origination rather than filtering the prefix out of the BGP table, OSPF (`110`) or EIGRP (`90`) stays active while healthy, and the eBGP route immediately enters the RIB if the IGP path fails. On redundant edge routers behind a stateful firewall, configure `backdoor` identically on every edge node so forward and return packets do not split across separate firewalls.',
          ],
          callout: {
            type: 'architecture',
            title: 'Local AD Mismatches Break Stateful Firewalls',
            body: 'Because AD never crosses the wire (Part 1), configuring BGP `backdoor` on Edge 2 without Edge 1 causes Edge 1 to forward outbound SYNs via eBGP (`AD 20`) while Edge 2 returns traffic via EIGRP (`AD 90`), bypassing stateful inspection.',
          },
          keyTakeaways: [
            'BGP `network <prefix> mask <mask> backdoor` raises local eBGP AD for that prefix from `20` to `200` and stops local advertisement.',
            'The eBGP route remains in the BGP table as an automatic AD `200` backup if the IGP path withdraws.',
            'Align `backdoor` and AD policy symmetrically across dual WAN edge routers to prevent stateful firewall drops.',
          ],
        },
        {
          id: 'ad-route-selection-s3-l2',
          heading: 'IP SLA-Tracked Static & Floating Static Routes',
          summary: 'Bind static and floating static routes to IP SLA track objects so upstream link failures trigger automatic RIB withdrawal.',
          content: [
            'A standard or floating static route remains in the RIB as long as its outgoing interface stays `up/up` and its next-hop IP resolves. On Ethernet links attached through Layer 2 switches, WAN CPE modems, or stateful firewalls, the router’s physical port often stays `up/up` even when the upstream ISP or remote firewall fails, leaving an un-tracked static route blackholing traffic.',
            'Binding a static route to an IP SLA `track` object converts passive interface-state monitoring into active end-to-end reachability probing. When probes fail, IOS-XE removes the tracked primary static route from the RIB, permitting a higher-AD floating static or dynamic route to take over automatically.',
          ],
          sequence: [
            {
              label: 'Configure Active IP SLA Probe',
              detail: 'Create an `ip sla <id>` operation (such as `icmp-echo` to an upstream target with `frequency`) and activate it via `ip sla schedule <id> life forever start-time now`.',
            },
            {
              label: 'Create Reachability Track Object',
              detail: 'Bind the probe with `track <num> ip sla <id> reachability` and optionally apply `delay down <sec> up <sec>` to dampen transient flaps.',
            },
            {
              label: 'Attach Track to Static Route',
              detail: 'Append `track <num>` to the primary static (`ip route 0.0.0.0 0.0.0.0 192.0.2.1 track 1`) alongside a higher-AD floating backup (`AD 120`).',
            },
            {
              label: 'Trigger Failover Withdrawal',
              detail: 'When Track 1 transitions to `Down`, IOS-XE immediately withdraws the primary static from the RIB and promotes the backup route; similarly, OSPF `default-information originate` (without `always`) or `default-information originate route-map` matching an IP SLA-tracked static prefix withdraws `0.0.0.0/0` cleanly.',
            },
          ],
          keyTakeaways: [
            'Un-tracked static routes stay in the RIB whenever the local Ethernet interface remains `up/up`, risking silent blackholes.',
            '`ip route ... track <num>` withdraws the static route from the RIB as soon as its IP SLA reachability object goes `Down`.',
            'Pair OSPF `default-information originate` (without `always`) or a `route-map` matching an IP SLA-tracked static prefix when an edge firewall must withdraw `0.0.0.0/0` (`AD 110`) on ISP loss.',
          ],
        },
        {
          id: 'ad-route-selection-s3-l3',
          heading: 'AD Effects on Two-Way Redistribution',
          summary: 'Prevent suboptimal hairpins and domain-feedback loops caused by OSPF AD 110 beating EIGRP external AD 170.',
          content: [
            'Mutual two-way redistribution between protocols with asymmetric default ADs creates suboptimal routing even before metrics are evaluated. On dual ASBRs (`R1` and `R2`) redistributing between EIGRP (`D EX` AD `170`) and OSPF (Type 5/7 external AD `110`), an external prefix injected into EIGRP is preferred via OSPF once redistributed.',
            'To fix suboptimal hairpins cleanly without distorting native OSPF intra-area (`110`) or inter-area (`110`) paths, configure `distance ospf external 175` under `router ospf` on both ASBRs alongside route-map tag filtering. Raising OSPF external AD above `170` makes native EIGRP `D EX` (`170`) win over redistributed OSPF `O E2` (`175`), while route tags prevent re-advertisement across boundaries.',
          ],
          sequence: [
            {
              label: 'External Prefix Enters EIGRP',
              detail: 'Router `R3` redistributes `198.51.100.0/24` into EIGRP AS `100` as an external prefix (`D EX`, AD `170`).',
            },
            {
              label: 'ASBR-1 Redistributes Into OSPF',
              detail: '`R1` redistributes `198.51.100.0/24` from EIGRP into OSPF Area `0` as a Type 5 External LSA (`O E2`).',
            },
            {
              label: 'ASBR-2 Compares AD 110 vs 170',
              detail: 'Without tuning, `R2` receives `198.51.100.0/24` via OSPF (`AD 110`) and prefers that path back through `R1` over its direct EIGRP `D EX` path (`AD 170`).',
            },
            {
              label: 'Restore Native Path With AD 175 + Tags',
              detail: 'Setting `distance ospf external 175` on `R1` and `R2` keeps `D EX` (`170`) preferred locally while route-map tags block redistribution feedback loops.',
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Raise OSPF External AD Rather Than Lowering EIGRP External AD',
            body: 'Lowering EIGRP `D EX` AD below `110` globally can cause routers to prefer external redistributed routes over native OSPF intra-area links. Prefer `distance ospf external 175` paired with route-map tagging.',
          },
          keyTakeaways: [
            'In mutual OSPF/EIGRP redistribution, OSPF `AD 110` beats EIGRP `D EX` `AD 170` and creates suboptimal cross-domain paths.',
            'Configuring `distance ospf external 175` restores preference for native EIGRP `D EX` (`170`) without altering OSPF intra/inter-area routes.',
            'Always pair AD adjustments with route-tag filtering across dual ASBRs to guarantee loop-free redistribution.',
          ],
        },
        {
          id: 'ad-route-selection-s3-l4',
          heading: 'VRF-Isolated RIBs & MPLS PE-CE AD',
          summary: 'Scope Administrative Distance competition per VRF routing table across VRF-Lite and MPLS L3VPN edge routers.',
          content: [
            'On VRF-Lite and MPLS L3VPN Provider Edge (PE) routers, each Virtual Routing and Forwarding instance maintains a completely separate RIB and CEF FIB. Administrative Distance comparisons happen strictly inside each individual table—a static route (`AD 1`) or OSPF route (`AD 110`) in `VRF_A` never competes with or overrides the same prefix inside `VRF_B` or the global routing table.',
            'In MPLS L3VPN, MP-iBGP VPNv4 routes imported into a PE VRF install at iBGP AD `200`, whereas PE-CE eBGP sessions install at AD `20` and PE-CE OSPF or EIGRP processes use `110` or `90`/`170` inside that VRF. Always target per-tenant queries with `show ip route vrf <name> <prefix>` rather than global table commands.',
          ],
          keyTakeaways: [
            'VRF RIBs and CEF FIBs are strictly isolated; AD arbitration never crosses between separate VRFs or the global routing table.',
            'MP-iBGP VPNv4 routes imported into a PE VRF carry AD `200`, while PE-CE eBGP routes carry AD `20`.',
            'Inspect per-tenant AD winners using `show ip route vrf <name> <prefix>`.',
          ],
        },
        {
          id: 'ad-route-selection-s3-l5',
          heading: 'iBGP AD Overrides & Recursive Next-Hop Oscillation',
          summary: 'Avoid recursive route oscillation caused by lowering iBGP Administrative Distance below the resolving IGP.',
          content: [
            'Because iBGP relies on recursive next-hop resolution (Part 1) to reach remote `NEXT_HOP` addresses via an underlying IGP, Cisco IOS-XE defaults iBGP AD to `200`—higher than EIGRP (`90`/`170`), OSPF (`110`), IS-IS (`115`), and RIP (`120`). This hierarchy ensures the IGP route resolving a BGP `NEXT_HOP` always stays in the RIB.',
            'Across both global and VRF tables, never lower iBGP AD below the resolving IGP AD (such as `distance bgp 20 80 200` over OSPF `110` or EIGRP `90`). If an iBGP prefix overlaps and overrides the IGP route resolving its own `NEXT_HOP`, recursive lookup breaks, BGP withdraws the route, the IGP route returns, and the RIB oscillates indefinitely.',
          ],
          sequence: [
            {
              label: 'Receive iBGP Prefix With Loopback Next-Hop',
              detail: 'BGP learns `10.255.0.0/16` via iBGP with `NEXT_HOP 10.255.0.2`, resolved recursively via OSPF route `10.255.0.2/32` (or an overlapping IGP summary).',
            },
            {
              label: 'Lowered iBGP AD Overrides IGP',
              detail: 'With iBGP AD lowered below `110`, the iBGP prefix (`AD 80`) beats the resolving IGP route (`AD 110`) for the same prefix/mask in the RIB.',
            },
            {
              label: 'Recursive Lookup Fails & BGP Withdraws',
              detail: 'Because its `NEXT_HOP` no longer resolves through a valid IGP route, CEF/BGP marks the next hop inaccessible and removes the iBGP entry.',
            },
            {
              label: 'IGP Returns & Oscillation Repeats',
              detail: 'The IGP route immediately reinstalls into the RIB, restoring `NEXT_HOP` reachability so BGP re-installs at `AD 80` and repeats the flap.',
            },
          ],
          keyTakeaways: [
            'iBGP defaults to AD `200` so underlying IGPs (`90`/`110`/`115`) always retain ownership of `NEXT_HOP` reachability.',
            'Lowering iBGP AD below the resolving IGP triggers continuous RIB oscillation whenever an iBGP route overrides its own recursive `NEXT_HOP` path.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'ad-asymmetric-fw-diagram',
        title: 'WAN Edge / Firewall Asymmetric Routing via AD Mismatch',
        caption: 'WAN Edge 1 prefers eBGP (AD 20) while WAN Edge 2 uses EIGRP via BGP backdoor (AD 200 -> IGP 90), breaking stateful firewall return flows.',
        nodes: [
          { id: 'core', label: 'Core L3 Switch', role: 'EIGRP 100 (AD 90)', x: 78, y: 130, tone: 'blue' },
          { id: 'edge1', label: 'WAN Edge 1', role: 'eBGP AD 20 (No Backdoor)', x: 245, y: 48, tone: 'rose' },
          { id: 'fw', label: 'Stateful Firewall', role: 'Tracks TCP State', x: 425, y: 48, tone: 'amber' },
          { id: 'edge2', label: 'WAN Edge 2', role: 'eBGP Backdoor (AD 200)', x: 245, y: 212, tone: 'emerald' },
          { id: 'dc', label: 'Remote DC Peer', role: 'AS 65002 (10.50.0.0/16)', x: 602, y: 130, tone: 'violet' },
        ],
        links: [
          { fromId: 'core', toId: 'edge1', label: 'Forward via eBGP (AD 20)', protocol: 'eBGP / IPv4' },
          { fromId: 'edge1', toId: 'fw', label: 'SYN Path', protocol: 'TCP SYN' },
          { fromId: 'fw', toId: 'dc', label: 'Inspects Session', protocol: 'MPLS eBGP' },
          { fromId: 'dc', toId: 'edge2', label: 'Return via DMVPN', protocol: 'EIGRP (AD 90)' },
          { fromId: 'edge2', toId: 'core', label: 'Bypasses FW', protocol: 'Asymmetric Return' },
        ],
      },
      keyTakeaways: [
        'BGP `backdoor` (`AD 200`) preserves internal IGP paths over eBGP (`AD 20`) while keeping automatic WAN backup.',
        'Bind multi-access static routes and OSPF defaults to IP SLA `track` objects so remote failures trigger RIB withdrawal.',
        'Use `distance ospf external 175` with route-tag filtering to eliminate OSPF (`110`) vs. EIGRP `D EX` (`170`) hairpins in mutual redistribution.',
        'Verify AD per VRF and keep iBGP AD above IGP AD to avoid recursive next-hop oscillation.',
      ],
    },
    {
      id: 'ad-route-selection-s4',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Verify RIB, CEF, protocol AD settings, and BGP RIB-failures, and resolve silent overrides, Proxy ARP drops, and asymmetric edge flows.',
      content: [
        'Route selection failures rarely generate syslog errors because Cisco IOS-XE quietly forwards packets using whichever prefix or AD winner sits in the RIB and CEF FIB. This final part pairs core IOS-XE verification commands with systematic failure modes tied to the mechanisms in Parts 1–3.',
      ],
      lessons: [
        {
          id: 'ad-route-selection-s4-l1',
          heading: 'Verifying RIB, CEF, Protocol AD & BGP RIB-Failure',
          summary: 'Inspect active RIB winners, CEF longest-match entries, configured AD policies, and BGP routes rejected by the RIB.',
          content: [
            'Because Administrative Distance never crosses the wire in routing packets (Part 1), diagnosing an unexpected path requires inspecting local router tables directly. Combining four verification commands exposes what won the RIB, which mask CEF matched during forwarding, what AD overrides are active, and which BGP best paths were suppressed.',
            'In particular, an `r` (RIB-failure) entry in `show ip bgp` or `show ip bgp rib-failure` indicates that BGP accepted a path and elected it best, yet the RIB rejected installation because another routing source already owns that exact prefix/mask with a lower AD. When troubleshooting multi-tenant deployments, include `vrf <name>` on route and CEF queries so global-table entries do not mask VRF state (Part 3).',
          ],
          sequence: [
            {
              label: 'Inspect RIB Winner',
              detail: 'Run `show ip route <prefix> [<mask>]` (or `show ip route vrf <name> <prefix>`) to view the single installed protocol, active `distance`, metric, and ECMP next hops.',
            },
            {
              label: 'Verify CEF LPM & Adjacency',
              detail: 'Run `show ip cef <destination-ip> detail` and `show adjacency <interface> detail` to confirm which longest-match prefix forwards the packet and verify its L2 rewrite.',
            },
            {
              label: 'Audit Active AD Overrides',
              detail: 'Run `show ip protocols` to inspect per-protocol `Distance:` settings (`intra-area`, `inter-area`, `external`, per-source entries) and `maximum-paths` limits.',
            },
            {
              label: 'Identify Suppressed BGP Routes',
              detail: 'Run `show ip bgp rib-failure` to list BGP best paths blocked from RIB installation by lower-AD static, connected, or IGP routes (`Higher admin distance`).',
            },
          ],
          comparisonTable: {
            headers: ['Command', 'Plane / Table', 'What It Exposes', 'Common Fault Revealed'],
            rows: [
              ['`show ip route <prefix>`', 'Control plane (RIB)', 'Winning source, AD, metric, ECMP share count', 'Static `AD 1` hiding EIGRP/OSPF, or OSPF `110` beating `D EX` `170`'],
              ['`show ip cef <ip> detail`', 'Data plane (FIB)', 'Exact LPM prefix used and recursive interface resolution', 'More specific `/25` or `/28` route overriding `/16`, or `incomplete` adjacency'],
              ['`show ip protocols`', 'Control-plane policy', 'Active AD overrides (`distance ospf`/`eigrp`/`bgp`) and `maximum-paths`', 'Missing `distance ospf external` or non-matching per-source `distance`'],
              ['`show ip bgp rib-failure`', 'BGP-to-RIB arbitration', 'Valid BGP best paths excluded from the RIB (`r` flag)', 'Expected with BGP `backdoor` (`200`), or unintended lower-AD static/IGP'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Separate BGP RIB-Failure From BGP Filtering',
            body: 'If a prefix appears in `show ip bgp rib-failure` with reason `Higher admin distance`, BGP received and selected the path properly; the RIB simply preferred a lower-AD static, connected, or IGP route for that identical prefix and mask.',
          },
          keyTakeaways: [
            '`show ip route <prefix>` reveals the winning protocol and AD, while `show ip cef <ip>` shows the exact LPM mask used to forward packets.',
            '`show ip protocols` exposes active `distance` overrides and `maximum-paths` settings per routing process.',
            '`show ip bgp rib-failure` identifies valid BGP best paths blocked from entering the RIB by a lower-AD source.',
          ],
        },
        {
          id: 'ad-route-selection-s4-l2',
          heading: 'Isolating AD Overrides, Proxy ARP Drops & Asymmetric Flows',
          summary: 'Separate prefix-length forwarding effects from unmatched distance filters, static Proxy ARP blackholes, and firewall asymmetry.',
          content: [
            'When traffic takes an unexpected path, first check prefix lengths in `show ip route` and `show ip cef`: if the competing sources advertise different masks (for example, `/24` vs. `/25`), Longest Prefix Match—not AD—governs forwarding (Part 1). Only when two sources advertise the identical prefix and mask length does AD arbitration apply.',
            'If identical prefixes show the wrong AD winner, examine `show ip protocols` and `show running-config` for OSPF `distance` entries referencing an interface IP instead of a Router ID or EIGRP per-source `distance` entries attempting to match `D EX` routes (Part 2). If the expected static route is installed yet packets still drop, inspect `show arp` and `show ip interface` for Proxy ARP state or compare symmetric AD alignment across redundant WAN edge routers (Part 3).',
          ],
          keyTakeaways: [
            'Verify whether competing routes share an identical prefix/mask before assuming AD caused the forwarding decision.',
            'Confirm OSPF per-source `distance` targets the LSA Router ID and remember EIGRP per-source `distance` ignores `D EX` routes.',
            'Check `show arp` and `show ip interface` (`ip proxy-arp`) whenever an exit-interface static route on Ethernet drops remote traffic.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'Exit-Interface Static Route Fails With no ip proxy-arp',
          triggerCondition: 'Configuring `ip route 10.77.0.0 255.255.0.0 GigabitEthernet0/1` without a next-hop IP on Ethernet toward a neighbor with `no ip proxy-arp`.',
          behavior: 'The router considers `10.77.0.0/16` directly reachable on `Gi0/1` (see Part 2) and broadcasts an ARP Request for each destination IP such as `10.77.5.10`; with Proxy ARP disabled upstream, ARP times out and packets drop.',
          remediation: 'Always include the next-hop IP on multi-access static routes (`ip route 10.77.0.0 255.255.0.0 Gi0/1 192.0.2.1`) so the router ARPs only for the gateway.',
          relatedProtocol: 'Static / ARP (Part 2)',
        },
        {
          title: 'EIGRP Per-Source Distance Silently Ignores D EX Routes',
          triggerCondition: 'Configuring `distance 105 10.0.12.2 0.0.0.0 ACL_99` under `router eigrp 100` to lower a `D EX` prefix from `170` to `105`.',
          behavior: 'Cisco IOS-XE applies per-neighbor `distance` statements strictly to internal EIGRP routes (see Part 2); the `D EX` route remains at AD `170` in `show ip route` and continues losing to OSPF (`110`).',
          remediation: 'Configure `distance eigrp 90 105` globally (under `topology base` in Named mode), or raise OSPF external AD with `distance ospf external 175` (see Part 3).',
          relatedProtocol: 'EIGRP (Part 2)',
        },
        {
          title: 'OSPF Per-Source Distance Uses Interface IP Instead of RID',
          triggerCondition: 'Configuring `distance 95 10.12.0.2 0.0.0.0` under `router ospf 1` where `10.12.0.2` is the neighbor link IP and `2.2.2.2` is its OSPF Router ID.',
          behavior: 'OSPF evaluates the source parameter against the `Advertising Router` ID in the LSA header rather than the neighbor interface IP (see Part 2), so the command matches zero LSAs and leaves the route at AD `110`.',
          remediation: 'Inspect `show ip ospf neighbor` or `show ip ospf database` to locate the exact Advertising Router ID (the ABR or ASBR RID for Type 3/5/7 LSAs).',
          relatedProtocol: 'OSPF (Part 2)',
        },
        {
          title: 'AD 1 Static Route Suppresses Dynamic Backup & Redistribution',
          triggerCondition: 'A static route (`AD 1`) exists for the exact same `/24` prefix learned via EIGRP (`AD 90`) or BGP (`AD 20`/`200`).',
          behavior: 'The AD `1` static route wins the RIB (see Part 1), pushing BGP into `show ip bgp rib-failure` and preventing `redistribute eigrp` from advertising that prefix because redistribution reads only from the RIB.',
          remediation: 'Raise the static route AD above the dynamic protocol to create a floating static, or redistribute static routes explicitly with a route-map.',
          relatedProtocol: 'RIB / Redistribution (Part 1)',
        },
        {
          title: 'Un-Tracked Floating Static Blocked or Blackholed on Up/Up Port',
          triggerCondition: 'A floating static (`AD 115`) sits behind an OSPF default (`AD 110`), or a primary static points to an Ethernet switch interface that remains `up/up` when the upstream peer dies.',
          behavior: 'While any OSPF neighbor advertises `0.0.0.0/0` at AD `110`, the AD `115` floating static stays out of the RIB; conversely, an un-tracked primary static never withdraws across an `up/up` Ethernet port (see Part 3).',
          remediation: 'Attach `ip sla` and `track` objects to multi-access static routes, and let OSPF `default-information originate` depend on that tracked default (or a `route-map` matching a tracked static prefix).',
          relatedProtocol: 'Static / IP SLA (Part 3)',
        },
        {
          title: 'Two-Way Redistribution Suboptimal Path (OSPF 110 vs. EIGRP D EX 170)',
          triggerCondition: 'Dual ASBRs (`R1` and `R2`) perform mutual EIGRP-OSPF redistribution and `R1` redistributes an external EIGRP prefix (`D EX`, AD `170`) into OSPF (`AD 110`).',
          behavior: '`R2` learns the redistributed OSPF Type 5 route at AD `110` and prefers that backbone path back through `R1` over its direct EIGRP `D EX` route at AD `170` (see Part 3), creating suboptimal hairpins or loops.',
          remediation: 'Enforce route-map tag filtering on both ASBRs and set `distance ospf external 175` so EIGRP `D EX` (`170`) remains preferred locally.',
          relatedProtocol: 'Redistribution (Part 3)',
        },
        {
          title: 'iBGP AD Below Resolving IGP Triggers RIB Oscillation',
          triggerCondition: 'Lowering iBGP AD below the resolving IGP (`distance bgp 20 80 200` over OSPF `110` or EIGRP `90`).',
          behavior: 'The iBGP prefix overrides the IGP route resolving its own `NEXT_HOP` (see Parts 1 and 3), causing recursive lookup to fail, BGP to withdraw, and the IGP route to return in a continuous RIB flap.',
          remediation: 'Keep iBGP AD (`200`) strictly higher than underlying IGP ADs (`90`/`110`/`115`).',
          relatedProtocol: 'BGP / IGP Recursion (Parts 1 & 3)',
        },
        {
          title: 'Asymmetric BGP Backdoor Drops Stateful Firewall Flows',
          triggerCondition: 'Enabling BGP `network ... backdoor` on one WAN edge router while omitting it on the redundant edge router behind a stateful firewall.',
          behavior: 'Because AD is local and never crosses the wire (see Parts 1 and 3), one edge router forwards outbound SYNs via eBGP (`AD 20`) while the peer returns traffic via IGP (`AD 90`/`110`), bypassing stateful inspection.',
          remediation: 'Apply BGP `backdoor` and AD policy identically across all redundant WAN edge routers.',
          relatedProtocol: 'BGP / Firewall (Part 3)',
        },
      ],
      keyTakeaways: [
        'Use `show ip route`, `show ip cef`, `show ip protocols`, and `show ip bgp rib-failure` to separate LPM effects from AD overrides and suppressed routes.',
        'Verify OSPF LSA Router IDs, EIGRP `D EX` global `distance eigrp` limits, and Ethernet next-hop IP specifications to avoid silent misconfigurations.',
        'Pair IP SLA tracking, `distance ospf external 175`, and symmetric WAN edge policies to keep failover and stateful inspection predictable.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-ad-distance-ospf',
      title: 'OSPF Granular Administrative Distance',
      mode: 'Router Config',
      syntax: 'distance ospf {intra-area <ad> | inter-area <ad> | external <ad>}',
      purpose:
        'Differentiate trust levels among OSPF intra-area, inter-area, and external routes to prevent redistribution domain-loop preferences.',
      exampleConfig: `router ospf 1
 router-id 10.255.0.1
 distance ospf external 175 inter-area 110 intra-area 110`,
      sampleOutput: `R1# show ip protocols | section ospf 1
Routing Protocol is "ospf 1"
Outgoing update filter list for all interfaces is not set
Incoming update filter list for all interfaces is not set
Router ID 10.255.0.1
Distance: (default is 110)
  Address-family IPv4:
    Intra-area: 110 Inter-area: 110 External: 175`,
      annotations: [
        {
          token: 'distance ospf',
          explanation: 'Configures AD overrides specific to OSPF route classifications.',
        },
        {
          token: 'external 175',
          explanation:
            'Sets OSPF Type 5/7 external routes above EIGRP external AD (170) so EIGRP native/external paths are preferred.',
        },
        {
          token: 'intra-area 110',
          explanation: 'Keeps O (Type 1/2) routes at the default AD of 110.',
        },
      ],
    },
    {
      id: 'cmd-ad-bgp-backdoor',
      title: 'BGP Backdoor & Distance Tuning',
      mode: 'Router Config',
      syntax: 'network <prefix> mask <mask> backdoor',
      purpose:
        'Keep an internal IGP path preferred over an eBGP path for a shared prefix without filtering the eBGP advertisement.',
      exampleConfig: `router bgp 65001
 bgp log-neighbor-changes
 neighbor 198.51.100.2 remote-as 65002
 network 10.50.0.0 mask 255.255.0.0 backdoor`,
      sampleOutput: `R1# show ip route 10.50.0.0
Routing entry for 10.50.0.0/16
Known via "eigrp 100", distance 90, metric 3072, type internal
Redistributing via eigrp 100
Last update from 10.1.12.2 on GigabitEthernet0/1, 00:04:12 ago`,
      annotations: [
        {
          token: 'network 10.50.0.0 mask 255.255.0.0',
          explanation: 'Identifies the exact prefix/mask learned via both eBGP and IGP.',
        },
        {
          token: 'backdoor',
          explanation:
            'Changes the local eBGP AD for this prefix from 20 to 200 and suppresses advertising it to other BGP peers as a local network.',
        },
      ],
    },
    {
      id: 'cmd-ad-show-ip-route',
      title: 'Verify RIB Selection and AD',
      mode: 'Privileged EXEC',
      syntax: 'show ip route [<prefix> [<mask>]]',
      purpose:
        'Inspect the active RIB entry, administrative distance, metric, and next-hop chosen for a destination prefix.',
      exampleConfig: `R1# show ip route 172.16.10.0 255.255.255.0`,
      sampleOutput: `Routing entry for 172.16.10.0/24
Known via "eigrp 100", distance 90, metric 130816, type internal
Redistributing via eigrp 100
Last update from 10.0.12.2 on GigabitEthernet0/0, 00:12:41 ago
Routing Descriptor Blocks:
* 10.0.12.2, from 10.0.12.2, 00:12:41 ago, via GigabitEthernet0/0
    Route metric is 130816, traffic share count is 1`,
      annotations: [
        {
          token: 'distance 90',
          explanation: 'Confirms the winning AD installed in the RIB.',
        },
        {
          token: 'type internal',
          explanation: 'Indicates EIGRP internal (D) rather than external redistributed (D EX).',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'route-redistribution',
      targetTitle: 'Route Redistribution',
      relationship: 'interacts-with',
      explanation:
        'Two-way redistribution between OSPF (AD 110) and EIGRP (external AD 170) causes routers to prefer OSPF-learned external routes over native EIGRP D EX routes.',
      examScenario:
        'On dual-ASBR redistribution between EIGRP 100 and OSPF 1, R2 learns an EIGRP external prefix via OSPF (AD 110) instead of EIGRP (AD 170), creating a suboptimal path or routing loop.',
    },
    {
      targetTopicId: 'loop-prevention',
      targetTitle: 'Loop Prevention Mechanisms',
      relationship: 'secures',
      explanation:
        'Selective AD adjustments (such as raising OSPF external AD above 170) act alongside route tags to prevent domain-feedback loops.',
      examScenario:
        'When asked to fix a suboptimal path without modifying route-maps on an ASBR, raising OSPF external AD to 175 restores preference for EIGRP D EX routes.',
    },
    {
      targetTopicId: 'bgp-advanced',
      targetTitle: 'BGP Path Selection & Scaling',
      relationship: 'interacts-with',
      explanation:
        'eBGP carries AD 20 while iBGP carries AD 200, intentionally prioritizing internal IGPs over iBGP and eBGP over IGPs unless BGP backdoor is configured.',
      examScenario:
        'A branch prefix learned over both DMVPN (EIGRP AD 90) and MPLS eBGP (AD 20) prefers MPLS until backdoor or AD tuning is applied.',
    },
  ],
  labGuide: {
    title: 'Resolving Competing Routing Sources with AD & Floating Statics',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    topologyPresetId: 'enarsi-l3-core',
    objectives: [
      'Observe LPM overriding AD when different prefix lengths exist across OSPF and EIGRP.',
      'Configure a floating static backup route and validate failover behavior.',
      'Tune OSPF external AD on dual ASBRs to eliminate suboptimal routing.',
    ],
    devices: [
      {
        name: 'R1',
        role: 'Core / Redistribution ASBR 1',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.1/30)', 'Gi2 (10.0.13.1/30)', 'Lo0 (10.255.0.1/32)'],
      },
      {
        name: 'R2',
        role: 'Core / Redistribution ASBR 2',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.2/30)', 'Gi2 (10.0.24.1/30)', 'Lo0 (10.255.0.2/32)'],
      },
      {
        name: 'R3',
        role: 'OSPF Area 0 Transit Router',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.13.2/30)', 'Gi2 (10.0.34.1/30)', 'Lo0 (10.255.0.3/32)'],
      },
      {
        name: 'R4',
        role: 'EIGRP Branch Edge',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.24.2/30)', 'Gi2 (10.0.34.2/30)', 'Lo10 (172.16.40.1/24)'],
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Baseline Dual-Protocol Prefix Visibility',
        instruction:
          'Advertise 172.16.40.0/24 in EIGRP AS 100 on R4 and redistribute EIGRP into OSPF on R1 and R2.',
        cliHint: 'router ospf 1 -> redistribute eigrp 100 subnets',
        verificationCommand: 'show ip route 172.16.40.0',
        expectedResult:
          'R1 or R2 shows 172.16.40.0/24 via EIGRP internal (AD 90), whereas an external EIGRP prefix (170) is overridden by OSPF E2 (AD 110).',
      },
      {
        stepNumber: 2,
        title: 'Validate LPM Independence from AD',
        instruction:
          'Configure a more specific static route 172.16.40.128/25 with AD 210 on R3 and verify RIB and CEF installation.',
        cliHint: 'ip route 172.16.40.128 255.255.255.128 10.0.34.2 210',
        verificationCommand: 'show ip cef 172.16.40.200',
        expectedResult:
          'Both /24 (AD 110) and /25 (AD 210) appear in the RIB; CEF selects the /25 entry for 172.16.40.200.',
      },
      {
        stepNumber: 3,
        title: 'Tune OSPF External AD for External EIGRP Prefixes',
        instruction:
          'Redistribute a connected loopback on R4 as external EIGRP (D EX, AD 170) and adjust OSPF external AD to 175 on R1 and R2.',
        cliHint: 'router ospf 1 -> distance ospf external 175',
        verificationCommand: 'show ip protocols | include Distance|External',
        expectedResult:
          'R1 and R2 install the EIGRP D EX route (AD 170) over the OSPF Type 5 LSA (AD 175).',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom:
          'R2 forwards traffic destined to an EIGRP external prefix through the OSPF backbone (R3) instead of directly to R4.',
        rootCause:
          'R1 redistributed the EIGRP external route (AD 170) into OSPF (AD 110). R2 prefers OSPF E2 (110) over EIGRP D EX (170).',
        fix: 'Set distance ospf external 175 under router ospf 1 on R1 and R2 (and enforce route-tag filtering).',
      },
      {
        symptom:
          'A floating static route with AD 120 never activates even though the primary OSPF route is supposed to fail over.',
        rootCause:
          'A more specific /25 OSPF route remained in the RIB, or the primary /24 OSPF route was still being learned from an alternate path.',
        fix: 'Verify exact prefix/mask match in show ip route and attach IP SLA object tracking to the floating static route.',
      },
    ],
  },
};
