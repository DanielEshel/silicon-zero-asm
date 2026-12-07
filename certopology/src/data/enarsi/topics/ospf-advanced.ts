import type { Topic } from '@/types/curriculum';

export const ospfAdvancedTopic: Topic = {
  id: 'ospf-advanced',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d1',
  blueprintCode: '1.7',
  title: 'OSPF v2 & v3 Advanced Operations',
  subtitle: 'Protocol 89 Framing, Neighbor FSM, LSDB Sync, LSA Types 1–7, Special Areas & OSPFv3 Address Families',
  summary:
    'Master OSPFv2 and OSPFv3 from wire headers upward: link-state SPF fundamentals, Hello adjacency rules, network types and DR/BDR elections, DBD/LSR/LSU/LSAck synchronization, LSA Types 1–7 and Forwarding Address behavior, Stub/NSSA/Virtual-Link design, RFC 5838 Address Families, and systematic troubleshooting.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 80,
  protocolTags: ['OSPF', 'IPv6', 'Routing', 'Troubleshooting'],
  rfcReferences: ['RFC 2328', 'RFC 3101', 'RFC 4576', 'RFC 5340', 'RFC 5838', 'RFC 7166'],
  officialDocs: [
    {
      title: 'IP Routing: OSPF Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_ospf/configuration/xe-17/iro-xe-17-book.html',
      note: 'Covers OSPFv2/v3 areas, NSSA, Virtual Links, authentication, and RFC 5838 Address Families.',
    },
    {
      title: 'OSPF Design Guide (TechNote 7039)',
      source: 'Cisco Design Guide',
      url: 'https://www.cisco.com/c/en/us/support/docs/ip/open-shortest-path-first-ospf/7039-1.html',
      note: 'Reference on LSA flooding, Stub/NSSA trade-offs, Virtual-Link constraints, and area sizing.',
    },
    {
      title: 'RFC 2328 — OSPF Version 2',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2328',
      note: 'Authoritative specification for IP Protocol 89 headers, LSA types 1–5, and SPF calculation.',
    },
    {
      title: 'RFC 5340 & RFC 5838 — OSPF for IPv6 & Address Families',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc5340',
      note: 'Defines OSPFv3 link-local next-hop mechanics and LSA Types 8/9; extended by RFC 5838 for IPv4 AF.',
    },
    {
      title: 'RFC 7166 — Supporting Authentication Trailer for OSPFv3',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7166',
      note: 'Specifies HMAC-SHA cryptographic authentication trailers as an alternative to IPsec ESP/AH for OSPFv3.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Area 0 / Area X ABR (IOS XE Router)',
      roleInDomain: 'Separates flooding domains, generates Type 3/4 LSAs, and translates NSSA Type 7 to Type 5.',
      protocolExchange:
        'Maintains separate LSDBs per attached area; highest-RID ABR in an NSSA sets P-bit translation into Area 0 Type 5 LSAs.',
      failureImpact:
        'Missing Area 0 adjacency or misconfigured area stub/nssa flags blocks inter-area reachability or drops Type 7->5 translation.',
    },
    {
      equipmentType: 'Campus L3 Switch (Catalyst 9300/9500)',
      roleInDomain: 'Forms Broadcast or P2P adjacencies across SVIs and routed trunk links.',
      protocolExchange:
        'Exchanges IP Protocol 89 Hellos (224.0.0.5 / 224.0.0.6 DR/BDR) and validates Interface MTU inside DBD packets.',
      failureImpact:
        'System MTU jumbo-frame mismatch (e.g., 9000 vs 1500) traps neighbors indefinitely in EXSTART/EXCHANGE.',
    },
    {
      equipmentType: 'ASBR / Edge Firewall',
      roleInDomain: 'Redistributes external routes (Type 5/7) and sets Forwarding Address (FA) on shared segments.',
      protocolExchange:
        'Originates Type 5 or Type 7 LSAs; sets non-zero FA when the next-hop interface is also OSPF-enabled.',
      failureImpact:
        'If FA is filtered or unadvertised in OSPF intra-area/inter-area routes, every downstream router silently omits the external prefix from its RIB.',
    },
    {
      equipmentType: 'DMVPN Hub / WAN Aggregation Router',
      roleInDomain: 'Runs Point-to-Multipoint or Broadcast network types over GRE/IPsec overlays.',
      protocolExchange:
        'Uses Point-to-Multipoint (30s/120s, no DR) or OSPFv3 link-local FE80:: adjacencies over tunnel interfaces.',
      failureImpact:
        'Mismatched Broadcast vs. P2P network types with manually aligned timers reach FULL adjacency yet install zero routes into the RIB.',
    },
  ],
  prerequisites: ['ad-route-selection', 'route-summarization'],
  relatedTopicIds: [
    'loop-prevention',
    'route-redistribution',
    'route-summarization',
    'dmvpn-architecture',
    'mpls-l3vpn',
  ],
  sections: [
    {
      id: 'ospf-advanced-s1',
      heading: 'OSPF Fundamentals & Packet Framing',
      summary: 'Explore the link-state SPF model, IP Protocol 89 transport, Router ID election, area hierarchy, and the 24-byte OSPFv2 common header.',
      content: [
        'Open Shortest Path First (OSPF) is a classless link-state interior gateway protocol standardized in RFC 2328 for IPv4 and RFC 5340 for IPv6. This part establishes the architectural foundations—how routers model topology with a Link-State Database (LSDB), select a Router ID, and frame every control message on the wire.',
      ],
      lessons: [
        {
          id: 'ospf-advanced-s1-l1',
          heading: 'Link-State Model, LSDB & SPF Algorithm',
          summary: 'How OSPF routers synchronize an identical area topology graph and compute loop-free paths independently.',
          content: [
            'Unlike distance-vector protocols that exchange second-hand route tables, OSPF floods Link-State Advertisements (LSAs) describing each router’s interfaces, costs, and neighbors. Every router inside an area collects these LSAs into an identical Link-State Database (LSDB), giving each node a complete map of that area.',
            'Because every router in an area holds the exact same LSDB, each router independently runs Dijkstra’s Shortest Path First (SPF) algorithm with itself as the root to build a loop-free shortest-path tree. To keep the LSDB and SPF workload bounded in large networks, OSPF divides domains into areas centered on backbone Area 0, with Area Border Routers (ABRs) and Autonomous System Boundary Routers (ASBRs) connecting domains (see Part 6).',
          ],
          sequence: [
            {
              label: 'Discover Neighbors',
              detail: 'Routers exchange Hello packets on OSPF-enabled interfaces to verify link parameters and establish bidirectional reachability.',
            },
            {
              label: 'Synchronize LSDB',
              detail: 'Adjacent peers compare LSA summaries and exchange missing LSAs until both share an identical area LSDB.',
            },
            {
              label: 'Run Dijkstra SPF',
              detail: 'Each router calculates lowest cumulative interface cost from itself to every node and prefix inside the area.',
            },
            {
              label: 'Install RIB & FIB Routes',
              detail: 'Best intra-area, inter-area, and external paths are submitted to the routing table (default administrative distance `110` on Cisco IOS-XE).',
            },
          ],
          keyTakeaways: [
            'Every router inside the same OSPF area maintains an identical LSDB and runs SPF independently.',
            'Areas contain full SPF topology flooding; inter-area routes cross ABRs as summary vectors (Part 6).',
            'Cisco IOS-XE assigns a default administrative distance of `110` to all OSPF routes.',
          ],
        },
        {
          id: 'ospf-advanced-s1-l2',
          heading: 'IP Protocol 89, Multicast Addresses & Router ID Selection',
          summary: 'Understand direct IP encapsulation, link-local multicast destinations, and deterministic 32-bit Router ID election.',
          content: [
            'OSPFv2 encapsulates directly inside IPv4 with Protocol number `89`, bypassing TCP and UDP and providing its own sequencing and acknowledgment mechanisms. Standard packets target IPv4 link-local multicast addresses `224.0.0.5` (`AllSPFRouters`) and `224.0.0.6` (`AllDRouters`, Part 3) with IP `TTL` set to `1`, ensuring packets never leave the local subnet except across unicast virtual links (Part 6).',
            'Every OSPF speaker requires a unique 32-bit Router ID (RID) formatted like an IPv4 address. On Cisco IOS-XE, the process selects its RID at startup in strict priority: first a manually configured `router-id` command, second the highest IPv4 address among `up/up` loopback interfaces, and third the highest IPv4 address among `up/up` non-loopback interfaces.',
            'Router ID election is non-preemptive. Adding a higher loopback IP or changing `router-id` on an active process does not take effect until the operator runs `clear ip ospf process` or reloads the router. A Router ID does not have to be reachable or advertised into OSPF, because it acts purely as an identifier.',
          ],
          callout: {
            type: 'rfc-note',
            title: 'Why Router ID Uniqueness Matters Across an Area',
            body: 'The Router ID serves as both the `Link State ID` and `Advertising Router` for Type 1 Router LSAs (Part 5). If two routers share the same RID, each treats the other’s Type 1 LSA as a conflicting self-originated LSA and continuously increments its sequence number to override it (Part 8).',
          },
          keyTakeaways: [
            'OSPFv2 uses IP Protocol `89` with link-local multicast `224.0.0.5` (`AllSPFRouters`) and `224.0.0.6` (`AllDRouters`).',
            'RID priority: manual `router-id` > highest up loopback IPv4 > highest up non-loopback IPv4.',
            'RID changes are non-preemptive and require `clear ip ospf process` on Cisco IOS-XE.',
          ],
        },
        {
          id: 'ospf-advanced-s1-l3',
          heading: 'OSPFv2 Common Packet Header & Message Types',
          summary: 'Inspect every field of the 24-byte OSPFv2 common header and compare the five OSPF control packet types.',
          content: [
            'Every OSPFv2 packet begins with the same 24-byte Common Header defined in RFC 2328 Appendix A.3.1. Before examining the Hello, DBD, LSR, LSU, or LSAck payload, the receiving router validates the header fields to verify protocol version, area attachment, packet integrity, and authentication.',
            'A router discards an incoming packet if `Version` is not `2`, if `Area ID` does not match the receiving interface (except unicast packets traversing a virtual link (Part 6) for Area `0.0.0.0`), or if the `AuType` and `Authentication` credentials fail verification. Once accepted, the `Type` byte routes the body to the appropriate state-machine handler.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-v2-common-header',
              title: 'OSPFv2 Common Packet Header (24 Bytes)',
              subtitle: 'Shared outer header prepended to all five OSPFv2 packet types (RFC 2328 Appendix A.3.1)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89, TTL 1, dst 224.0.0.5 / .6)',
                'OSPFv2 Common Header (24 B)',
              ],
              totalOverheadBytes: '24 bytes (OSPFv2 common header) + 20 bytes (IPv4)',
              fields: [
                {
                  name: 'Version',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '2',
                  description: 'OSPF protocol version number (2 for OSPFv2). Receivers discard packets with any other version.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '1 (Hello)',
                  description: 'OSPF packet type: 1=Hello, 2=Database Description, 3=Link State Request, 4=Link State Update, 5=Link State Acknowledgment.',
                  colorTone: 'blue',
                },
                {
                  name: 'Packet Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '48',
                  description: 'Total length of the OSPF packet in bytes including this 24-byte header, excluding any cryptographic digest appended after the packet.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Router ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '10.255.0.1',
                  description: '32-bit OSPF Router ID of the packet originator. Identifies the neighbor in peer tables and LSA headers.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Area ID',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0.0.0.0',
                  description: '32-bit identifier of the area to which the sending interface belongs (0.0.0.0 for backbone and virtual-link packets). Must match the receiving interface.',
                  colorTone: 'amber',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 12–13',
                  valueExample: '0x0000 (if AuType 2)',
                  description: 'Standard IP 16-bit one’s-complement checksum over the packet excluding the 64-bit Authentication field. Set to 0 when AuType=2 cryptographic authentication is active.',
                  colorTone: 'zinc',
                },
                {
                  name: 'AuType',
                  bits: '16 bits',
                  offset: 'Bytes 14–15',
                  valueExample: '2 (Cryptographic)',
                  description: 'Authentication scheme: 0=Null, 1=Simple password, 2=Cryptographic (MD5 or HMAC-SHA). Receivers reject packets whose AuType differs from local interface config.',
                  colorTone: 'violet',
                },
                {
                  name: 'Authentication',
                  bits: '64 bits',
                  offset: 'Bytes 16–23',
                  valueExample: 'Key ID 1, Len 16, Seq 0x104',
                  description: 'For AuType=1, holds an 8-byte cleartext password. For AuType=2, Bytes 16–17 are 0, Byte 18 is Key ID, Byte 19 is Auth Data Length, and Bytes 20–23 carry the non-decreasing Cryptographic Sequence Number.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Type', 'Packet Name', 'Typical Destination', 'Primary Role', 'Reliable Delivery'],
            rows: [
              ['`1`', 'Hello', '`224.0.0.5` (or unicast on NBMA)', 'Neighbor discovery, parameter check, DR/BDR election, keepalive', 'No (periodic timer)'],
              ['`2`', 'Database Description (`DBD`)', 'Unicast (or `224.0.0.5` on P2P)', 'ExStart master/slave election, MTU check, and LSDB summary headers', 'Yes (DD Sequence + poll)'],
              ['`3`', 'Link State Request (`LSR`)', 'Unicast (or `224.0.0.5` on P2P)', 'Requests full LSAs missing or older than neighbor’s DBD summary', 'Yes (retransmitted until LSU)'],
              ['`4`', 'Link State Update (`LSU`)', '`224.0.0.5` / `224.0.0.6` / unicast', 'Floods one or more complete LSAs in response to LSRs or topology changes', 'Yes (explicit LSAck)'],
              ['`5`', 'Link State Acknowledgment (`LSAck`)', '`224.0.0.5` / `224.0.0.6` / unicast', 'Confirms receipt of flooded LSAs using 20-byte LSA headers', 'N/A (acknowledgment)'],
            ],
          },
          keyTakeaways: [
            'All five OSPFv2 packet types share the 24-byte Common Header with `Area ID` and `AuType` validated on arrival.',
            'Cryptographic authentication (`AuType 2`) zeroes the 16-bit Checksum and places the Key ID and Sequence Number in Bytes 16–23.',
            'Hello packets rely on periodic timers; DBD, LSR, and LSU messages implement explicit reliability.',
          ],
        },
      ],
      keyTakeaways: [
        'OSPF routers in an area synchronize an identical LSDB and run Dijkstra SPF independently to avoid loops.',
        'OSPFv2 uses IP Protocol `89` over `224.0.0.5` and `224.0.0.6` (`TTL 1`) and requires unique 32-bit Router IDs.',
        'The 24-byte Common Header validates `Version`, `Area ID`, and authentication before dispatching Types 1–5.',
      ],
    },
    {
      id: 'ospf-advanced-s2',
      heading: 'Neighbor Discovery & State Machine',
      summary: 'Decode the Hello packet body including every Options bit, map adjacency requirements to header fields, and trace the Down-to-Full state machine.',
      content: [
        'Before routers can exchange Link-State Advertisements, they must discover one another and verify compatible link settings. This part inspects the Hello packet wire layout, maps each adjacency requirement to its header field, and walks through the OSPF neighbor finite-state machine from `Down` to `Full`.',
      ],
      lessons: [
        {
          id: 'ospf-advanced-s2-l1',
          heading: 'Hello Packet Anatomy & Options Byte',
          summary: 'Inspect every field in the OSPFv2 Hello body and all eight flags of the Options byte.',
          content: [
            'The OSPF Hello packet (`Type 1`) handles neighbor discovery, parameter verification, DR/BDR election signaling, and liveness keepalives. Every `HelloInterval`, a router transmits a Hello containing its interface parameters and the Router IDs of all valid neighbors heard on that link within the `RouterDeadInterval`.',
            'On broadcast and point-to-point interfaces, routers send Hellos to multicast `224.0.0.5` with `TTL 1`. On Non-Broadcast Multi-Access (NBMA) and point-to-multipoint non-broadcast interfaces, Hellos are sent via unicast to statically configured `neighbor` addresses.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-v2-hello-body',
              title: 'OSPFv2 Hello Packet Body & Options Byte',
              subtitle: 'Payload following the 24-byte OSPFv2 Common Header for Type 1 Hello packets (RFC 2328 Appendix A.3.2 & RFC 5250)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89, TTL 1, dst 224.0.0.5)',
                'OSPFv2 Common Header (24 B)',
                'OSPFv2 Hello Body',
              ],
              totalOverheadBytes: '20 bytes fixed + 4 bytes per listed neighbor RID',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '255.255.255.0',
                  description: 'Subnet mask of the sending interface. Set to 0.0.0.0 on unnumbered point-to-point links and virtual links; must match on broadcast, NBMA, and P2MP links.',
                  colorTone: 'blue',
                },
                {
                  name: 'HelloInterval',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '10',
                  description: 'Seconds between Hello transmissions (Cisco default 10s on Broadcast/P2P, 30s on NBMA/P2MP). Neighbors drop Hellos with a mismatched HelloInterval.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Options: DN (Down)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 0 (0x80)',
                  valueExample: '0',
                  description: 'Down bit (RFC 4576). Unused (0) in Hellos; set in Type 3, 5, and 7 LSAs by MPLS VPN PE routers to prevent PE-CE redistribution loops.',
                  colorTone: 'amber',
                },
                {
                  name: 'Options: O (Opaque)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 1 (0x40)',
                  valueExample: '1',
                  description: 'Opaque LSA capability (RFC 5250). Signals support for Type 9, 10, and 11 Opaque LSAs; mismatch does not block adjacency.',
                  colorTone: 'amber',
                },
                {
                  name: 'Options: DC (Demand)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 2 (0x20)',
                  valueExample: '0',
                  description: 'Demand Circuit capability (RFC 1793). Indicates support for DoNotAge LSAs and Hello suppression on demand circuits.',
                  colorTone: 'amber',
                },
                {
                  name: 'Options: EA (Ext Attr)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 3 (0x10)',
                  valueExample: '0',
                  description: 'Historical External-Attributes-LSA capability bit (RFC 1745). Unused and cleared (0) in modern IOS-XE.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: N/P (NSSA)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 4 (0x08)',
                  valueExample: '0 (1 in NSSA)',
                  description: 'NSSA capability bit in Hellos and DBDs (RFC 3101). Must be 1 on all speakers inside an NSSA (with E=0). Acts as Propagate (P) bit inside Type 7 LSAs.',
                  colorTone: 'rose',
                },
                {
                  name: 'Options: MC (Multicast)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 5 (0x04)',
                  valueExample: '0',
                  description: 'Legacy Multicast OSPF (MOSPF) capability bit (RFC 1584). Ignored for adjacency formation.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: E (External)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 6 (0x02)',
                  valueExample: '1 (Standard)',
                  description: 'External routing capability (RFC 2328). Set to 1 in standard and backbone areas, 0 in Stub and NSSA areas. Must match between neighbors.',
                  colorTone: 'rose',
                },
                {
                  name: 'Options: MT (Multi-Topo)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 7 (0x01)',
                  valueExample: '0',
                  description: 'Multi-Topology routing capability (RFC 4915). Signals support for multiple OSPF topologies.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Rtr Pri',
                  bits: '8 bits',
                  offset: 'Byte 7',
                  valueExample: '1',
                  description: '8-bit Router Priority (0–255, Cisco default 1) used during DR/BDR election. Value 0 excludes the router from DR and BDR eligibility.',
                  colorTone: 'violet',
                },
                {
                  name: 'RouterDeadInterval',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '40',
                  description: 'Seconds a router waits without receiving a Hello before declaring the neighbor Down (Cisco default 4x HelloInterval). Must match exactly.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Designated Router',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '10.0.12.2',
                  description: 'Interface IPv4 address (not RID) of the segment DR as seen by the sender, or 0.0.0.0 if no DR is elected yet.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Backup Designated Router',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '10.0.12.1',
                  description: 'Interface IPv4 address of the segment BDR as seen by the sender, or 0.0.0.0 if no BDR is elected yet.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Neighbor',
                  bits: 'Variable (32 bits each)',
                  offset: 'Bytes 20+',
                  valueExample: '10.255.0.2, 10.255.0.3',
                  description: 'Zero or more 32-bit Router IDs of peers whose valid Hellos were received within RouterDeadInterval. Finding your own RID here confirms 2-Way communication.',
                  colorTone: 'blue',
                },
              ],
            },
          ],
          keyTakeaways: [
            'Hello packets carry link timers, subnet mask, Options flags, DR/BDR interface IPs, and heard neighbor RIDs.',
            'Of the eight Options bits, only the `E`-bit and `N`-bit are mandatory adjacency-matching checks in Hello packets.',
            'The `Neighbor` list confirms bidirectional reachability when a router sees its own RID inside a peer’s Hello.',
          ],
        },
        {
          id: 'ospf-advanced-s2-l2',
          heading: 'Adjacency Requirements Mapped to Hello & Common Headers',
          summary: 'Verify every field checked before an OSPF neighbor transitions beyond Down.',
          content: [
            'When a router receives a Hello packet, it runs strict equality checks before recording the sender as a valid neighbor. If any mandatory field disagrees, the receiver silently drops the Hello and never adds the sender’s Router ID to its own outgoing `Neighbor` list.',
            'On Cisco IOS-XE, changing `ip ospf hello-interval <sec>` automatically updates the default `RouterDeadInterval` to `4 * HelloInterval` unless `ip ospf dead-interval` is explicitly configured. For example, setting `ip ospf hello-interval 3` sets the Dead interval to `12` seconds.',
            'Notice that `Interface MTU` is not carried in Hello packets—it is checked later during Database Description exchange (Part 4). Likewise, `passive-interface` stops both sending and processing Hellos on that interface while still advertising the connected subnet into OSPF.',
          ],
          comparisonTable: {
            headers: ['Parameter', 'Packet Location', 'Must Match?', 'Failure Symptom on Mismatch'],
            rows: [
              ['`Area ID`', 'Common Header (Bytes 8–11)', 'Yes', 'Hello silently dropped; no neighbor entry (`%OSPF-4-ERRRCV`)'],
              ['`AuType` & Credentials', 'Common Header (Bytes 14–23)', 'Yes', 'Hello silently dropped; adjacency never forms'],
              ['`HelloInterval`', 'Hello Body (Bytes 4–5)', 'Yes', 'Hello silently dropped; timers mismatch'],
              ['`RouterDeadInterval`', 'Hello Body (Bytes 8–11)', 'Yes', 'Hello silently dropped; timers mismatch'],
              ['`Options` `E` & `N` bits', 'Hello Body (Byte 6)', 'Yes', 'Hello dropped; Stub/NSSA mismatch (`E=0` vs `E=1`, `N=1` vs `N=0`)'],
              ['`Network Mask`', 'Hello Body (Bytes 0–3)', 'Broadcast / NBMA / P2MP only', 'Hello dropped on multi-access; ignored on numbered P2P'],
              ['`Router ID`', 'Common Header (Bytes 4–7)', 'Must be unique', 'Adjacency stalls or flaps when peers share the same RID'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Network Mask Check on Point-to-Point Links',
            body: 'Per RFC 2328 Section 10.5, OSPF ignores the `Network Mask` field on numbered point-to-point interfaces and virtual links. Two peers on a point-to-point link with mismatched subnet masks still reach `FULL`, though routing or forwarding over the mismatched subnet fails.',
          },
          keyTakeaways: [
            'Cisco IOS-XE defaults `RouterDeadInterval` to `4` times `HelloInterval` when only the Hello timer is tuned.',
            'Both `Area ID`, authentication, Hello/Dead timers, and `E`/`N` Option bits must match before `Init` or `2-Way` occurs.',
            'MTU is absent from Hellos and is validated later in `DBD` packets during `ExStart` (Part 4).',
          ],
        },
        {
          id: 'ospf-advanced-s2-l3',
          heading: 'Neighbor State Machine (Down to Full)',
          summary: 'Trace every OSPF neighbor state transition, its trigger event, and the packets exchanged.',
          content: [
            'OSPF tracks each peer on an interface through an eight-state finite-state machine defined in RFC 2328 Section 10.1. Separating neighbor verification (`Down` through `2-Way`) from database exchange (`ExStart` through `Full`) prevents routers from flooding LSAs to unverified peers or across unnecessary DROTHER pairs.',
            'In `2-Way`, multi-access segments elect a DR and BDR (Part 3). Only pairs that must synchronize databases—such as point-to-point peers, or DR/BDR with each neighbor—proceed to `ExStart`, `Exchange`, and `Loading`, whose packet mechanics are detailed in Part 4.',
          ],
          sequence: [
            {
              label: 'Down',
              detail: 'Initial state with no recent Hellos received; interface begins transmitting periodic `Hello` packets out multicast `224.0.0.5` (or unicast on NBMA).',
            },
            {
              label: 'Attempt (NBMA Only)',
              detail: 'Triggered on NBMA/P2MP-NB interfaces when the router sends unicast `Hello` packets to a statically configured `neighbor` before hearing a reply.',
            },
            {
              label: 'Init',
              detail: 'Entered when a valid `Hello` arrives from a neighbor whose `Neighbor` list does not yet include this router’s own Router ID (one-way communication).',
            },
            {
              label: '2-Way',
              detail: 'Entered when a received `Hello` lists this router’s own RID inside its `Neighbor` field. Bidirectional communication is confirmed and DR/BDR election occurs here (Part 3).',
            },
            {
              label: 'ExStart',
              detail: 'First synchronization state for peers forming full adjacency; empty `DBD` packets negotiate Master/Slave roles and check `Interface MTU` (Part 4).',
            },
            {
              label: 'Exchange',
              detail: 'Peers exchange `DBD` packets containing 20-byte LSA headers summarizing their LSDBs and record any missing or newer LSAs onto a request list (Part 4).',
            },
            {
              label: 'Loading',
              detail: 'Router sends `LSR` packets for needed LSAs; neighbor responds with `LSU` packets carrying complete LSAs, confirmed via `LSAck` (Part 4).',
            },
            {
              label: 'Full',
              detail: 'All requested LSAs are received and synchronized; the adjacency is advertised in Router/Network LSAs (Part 5) and SPF includes the link.',
            },
          ],
          keyTakeaways: [
            '`Init` means one-way Hello visibility; `2-Way` confirms bidirectional visibility when your RID appears in the neighbor’s Hello.',
            'DR and BDR election happens at `2-Way`; DROTHER pairs remain in `2-Way` permanently by design.',
            'LSDB synchronization begins at `ExStart` and finishes only after `Exchange` and `Loading` complete (`Full`).',
          ],
        },
      ],
      keyTakeaways: [
        'Hello (`Type 1`) packets verify timers, area flags (`E` and `N` bits), authentication, and subnet masks (on multi-access links).',
        'Default Dead interval in Cisco IOS-XE equals `4x` the Hello interval unless explicitly overridden.',
        'The neighbor FSM moves from `Down` (`Attempt` on NBMA) -> `Init` -> `2-Way` -> `ExStart` -> `Exchange` -> `Loading` -> `Full`.',
      ],
    },
    {
      id: 'ospf-advanced-s3',
      heading: 'OSPF Network Types & DR/BDR Election',
      summary: 'Compare all six Cisco IOS-XE OSPF network types, default timers, non-preemptive DR/BDR election, Priority 0 exclusion, and 2-Way DROTHER behavior.',
      content: [
        'OSPF adapts its neighbor discovery, timers, DR/BDR election, and LSA topology representation to match the underlying link media. This part covers all six Cisco IOS-XE OSPF network types and explains how the Designated Router (DR) and Backup Designated Router (BDR) election scales multi-access segments.',
      ],
      lessons: [
        {
          id: 'ospf-advanced-s3-l1',
          heading: 'OSPF Network Types & Default Timers',
          summary: 'Contrast Broadcast, Non-Broadcast, Point-to-Point, Point-to-Multipoint, P2MP Non-Broadcast, and Loopback behaviors.',
          content: [
            'An interface’s OSPF network type controls whether it elects a DR/BDR, which Hello and Dead timers it defaults to, whether it discovers peers via multicast or static `neighbor` statements, and how it models the segment in Type 1 and Type 2 LSAs (Part 5).',
            'On Cisco IOS-XE, Ethernet interfaces default to `Broadcast` (`10s` Hello / `40s` Dead), while HDLC and PPP serial interfaces default to `Point-to-Point` (`10s` Hello / `40s` Dead, no DR/BDR). Frame Relay and NBMA multi-access interfaces default to `Non-Broadcast` (`30s` Hello / `120s` Dead, DR/BDR elected, unicast Hellos).',
            '`Point-to-Multipoint` (`30s` / `120s`) skips DR election, uses multicast `224.0.0.5`, and advertises `/32` host routes for each neighbor interface, making it well suited to hub-and-spoke overlays. `Point-to-Multipoint Non-Broadcast` adds manual unicast `neighbor` configuration and per-neighbor `cost`. `Loopback` sends no Hellos and advertises a `/32` stub host route regardless of configured mask unless overridden with `ip ospf network point-to-point`.',
          ],
          comparisonTable: {
            headers: ['OSPF Network Type', 'Cisco Default Media', 'Hello / Dead / Wait', 'DR / BDR', 'Discovery & LSA Model'],
            rows: [
              ['`Broadcast`', 'Ethernet / SVI', '`10s / 40s / 40s`', 'Yes', 'Multicast `224.0.0.5` & `.6`; generates Type 2 Network LSA'],
              ['`Non-Broadcast` (`NBMA`)', 'Multipoint Frame Relay / ATM', '`30s / 120s / 120s`', 'Yes', 'Unicast via `neighbor`; full mesh required or hub DR priority'],
              ['`Point-to-Point`', 'Serial HDLC / PPP / GRE P2P', '`10s / 40s / 40s (unused)`', 'No', 'Multicast `224.0.0.5`; Type 1 Router LSA links only'],
              ['`Point-to-Multipoint`', 'Manual (`ip ospf network`)', '`30s / 120s / 120s (unused)`', 'No', 'Multicast `224.0.0.5`; injects `/32` host routes for each peer'],
              ['`Point-to-Multipoint Non-Broadcast`', 'Manual (`ip ospf network`)', '`30s / 120s / 120s (unused)`', 'No', 'Unicast via `neighbor`; allows per-neighbor `cost`; `/32` hosts'],
              ['`Loopback`', 'Loopback interfaces', 'None (no Hellos)', 'No', 'Advertised as `/32` stub host unless set to `point-to-point`'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Use Point-to-Point on Routed /30 and /31 Links',
            body: 'Configuring `ip ospf network point-to-point` on routed `/30` and `/31` Ethernet links eliminates the 40-second Wait timer and Type 2 Network LSA, speeding convergence. Because `Broadcast` and `Point-to-Point` share `10s / 40s` timers, mismatched sides still reach `FULL` even though their Type 1/Type 2 LSA models conflict in SPF (Part 8).',
          },
          keyTakeaways: [
            'Cisco IOS-XE assigns `Point-to-Point` by default to serial HDLC/PPP interfaces and `Broadcast` to Ethernet interfaces.',
            'Only `Broadcast` and `Non-Broadcast` elect a DR and BDR; `Point-to-Point` and both `Point-to-Multipoint` modes suppress DR/BDR election.',
            'Loopback interfaces advertise `/32` host routes by default unless configured with `ip ospf network point-to-point`.',
          ],
        },
        {
          id: 'ospf-advanced-s3-l2',
          heading: 'DR/BDR Election, Non-Preemption & Priority 0',
          summary: 'Walk through the DR/BDR election algorithm, non-preemptive stability, Priority 0 exclusion, and why DROTHERs stay in 2-Way.',
          content: [
            'On a broadcast or NBMA segment with `n` routers, forming full-mesh LSDB adjacencies requires `n * (n - 1) / 2` flooding sessions. OSPF reduces this overhead by electing one Designated Router (DR) to represent the segment as a Type 2 Network LSA pseudonode and one Backup Designated Router (BDR) for sub-second failover.',
            'Each router eligible for election (`Rtr Pri` between `1` and `255`, Cisco default `1`) participates once its Hello reaches `2-Way` and the interface Wait timer expires (or a neighbor already reports an active DR/BDR). Setting `ip ospf priority 0` permanently excludes an interface from DR and BDR candidacy, leaving that router as a `DROTHER`—useful for spoke routers on NBMA or management appliances attached to a transit LAN.',
            'DR and BDR roles are strictly non-preemptive. If a new router with `Rtr Pri 255` and a higher Router ID joins an already-converged segment, the existing DR and BDR keep their roles and the newcomer remains a `DROTHER` until the current DR fails or the OSPF process is cleared.',
          ],
          sequence: [
            {
              label: 'Wait Timer & Candidate Filtering',
              detail: 'Interface starts in `Waiting` state for `RouterDeadInterval`; only routers with `Rtr Pri >= 1` enter the election.',
            },
            {
              label: 'Elect BDR First',
              detail: 'Among eligible routers not already claiming to be DR, highest `Rtr Pri` wins BDR; ties break on highest OSPF `Router ID`.',
            },
            {
              label: 'Promote or Elect DR',
              detail: 'If no active DR exists, the newly chosen BDR promotes immediately to DR and a second pass elects a new BDR.',
            },
            {
              label: 'Hold Roles Non-Preemptively',
              detail: 'Joining routers with higher priority or RID become `DROTHER` and do not preempt the active DR or BDR.',
            },
            {
              label: 'Maintain 2-Way Between DROTHERs',
              detail: 'Every `DROTHER` forms `FULL` adjacencies only with the DR and BDR (using `224.0.0.6` to send updates and `224.0.0.5` to receive them); `DROTHER`-to-`DROTHER` neighbors stay in `2-Way` permanently.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: '2-Way Between DROTHERs Is Expected Operation',
            body: 'Seeing `2WAY/DROTHER` in `show ip ospf neighbor` between two non-DR routers on an Ethernet segment is normal and reduces LSA duplication. Only if every router on the link has `Rtr Pri 0` will no DR be elected and all peers stall in `2-Way`.',
          },
          keyTakeaways: [
            'DR/BDR election compares highest non-zero `Rtr Pri` first, then highest `Router ID`, and is strictly non-preemptive.',
            'Setting `ip ospf priority 0` prevents an interface from ever becoming DR or BDR.',
            '`DROTHER` peers intentionally stay in `2-Way` with each other while maintaining `FULL` adjacencies with the DR and BDR.',
          ],
        },
      ],
      keyTakeaways: [
        'Broadcast and NBMA elect a DR/BDR; Point-to-Point and Point-to-Multipoint types omit DR/BDR election completely.',
        'Serial HDLC/PPP interfaces default to `Point-to-Point` (`10s`/`40s`), while Ethernet defaults to `Broadcast` (`10s`/`40s`).',
        'DR/BDR election is non-preemptive, Priority `0` excludes routers from candidacy, and `2-Way` between `DROTHER` routers is healthy.',
      ],
    },
    {
      id: 'ospf-advanced-s4',
      heading: 'Database Synchronization & Reliable Flooding',
      summary: 'Trace DBD master/slave negotiation and MTU verification, LSR/LSU/LSAck mechanics, retransmission timers, 30-minute LSA refreshes, and MaxAge flushing.',
      content: [
        'Once neighbors advance past `2-Way` to form a full adjacency, they synchronize their Link-State Databases using Database Description (`DBD`), Link State Request (`LSR`), Link State Update (`LSU`), and Link State Acknowledgment (`LSAck`) packets. This part examines those four packet payloads and the timers that keep every router’s LSDB identical.',
      ],
      lessons: [
        {
          id: 'ospf-advanced-s4-l1',
          heading: 'DBD Exchange, Master/Slave Negotiation & MTU Check',
          summary: 'Inspect the DBD body, trace ExStart/Exchange sequence numbers, and diagnose Interface MTU mismatches.',
          content: [
            'Database Description (`Type 2`) packets synchronize LSDB inventories without transmitting full LSAs. During `ExStart`, peers send empty `DBD` packets to elect a Master and validate `Interface MTU`; during `Exchange`, they send `DBD` packets populated with 20-byte LSA headers.',
            'Per RFC 2328 Section 10.6, a router rejects any incoming `DBD` whose `Interface MTU` exceeds the receiving interface’s IP MTU (`0` on virtual links). When Router A has `ip mtu 1500` and Router B has `ip mtu 9000`, B accepts A’s smaller MTU and moves to `EXCHANGE`, while A drops B’s `DBD` and remains stuck in `EXSTART` retransmitting every `5` seconds.',
            'Applying `ip ospf mtu-ignore` on the lower-MTU side (or both interfaces) bypasses the `DBD` MTU check so the adjacency reaches `FULL`. However, the underlying link MTU discrepancy still remains.',
          ],
          sequence: [
            {
              label: 'ExStart Initialization',
              detail: 'Both neighbors send empty `DBD` packets with `I=1`, `M=1`, `MS=1`, local `Interface MTU`, and a random initial `DD Sequence Number`.',
            },
            {
              label: 'Master/Slave Election',
              detail: 'The neighbor with the higher 32-bit OSPF `Router ID` wins Master; the lower-RID peer yields as Slave (`MS=0`) and adopts the Master’s sequence number.',
            },
            {
              label: 'Exchange Sequence Echoing',
              detail: 'In `Exchange`, both routers set `I=0` and send LSA headers. The Master increments `DD Sequence Number` by `1` per poll, and the Slave echoes that exact number to acknowledge receipt.',
            },
            {
              label: 'Exit Exchange',
              detail: 'When both sides transmit `M=0` and receive confirmation of their final `DBD`, peers move to `Loading` (if any LSAs are needed) or directly to `Full`.',
            },
          ],
          headerDiagrams: [
            {
              id: 'ospf-v2-dbd-body',
              title: 'OSPFv2 Database Description (DBD) Packet Body',
              subtitle: 'Type 2 payload carrying Interface MTU, ExStart/Exchange flags, DD Sequence Number, and 20-byte LSA headers (RFC 2328 Appendix A.3.3)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89, dst unicast or 224.0.0.5)',
                'OSPFv2 Common Header (24 B)',
                'OSPFv2 DBD Body',
              ],
              totalOverheadBytes: '8 bytes fixed + 20 bytes per LSA header',
              fields: [
                {
                  name: 'Interface MTU',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '1500',
                  description: 'Largest IP datagram size in bytes that can leave the sending interface unfragmented (0 on virtual links). Receivers reject DBDs whose Interface MTU exceeds local IP MTU unless ip ospf mtu-ignore is configured.',
                  colorTone: 'rose',
                },
                {
                  name: 'Options',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '0x02 (E-bit)',
                  description: 'OSPF capability flags matching the Hello Options byte (DN, O, DC, EA, N/P, MC, E, MT).',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved (0)',
                  bits: '5 bits',
                  offset: 'Byte 3, bits 0–4',
                  valueExample: '00000',
                  description: 'Five unused high-order bits in the DBD flags byte; must be zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'I (Init) Bit',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 5 (0x04)',
                  valueExample: '1 (ExStart) / 0 (Exchange)',
                  description: 'Set to 1 on initial ExStart DBD packets during master/slave negotiation; cleared to 0 once Exchange begins.',
                  colorTone: 'blue',
                },
                {
                  name: 'M (More) Bit',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 6 (0x02)',
                  valueExample: '1',
                  description: 'Set to 1 when additional DBD packets remain to send; cleared to 0 on the router’s final DBD packet.',
                  colorTone: 'blue',
                },
                {
                  name: 'MS (Master/Slave) Bit',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 7 (0x01)',
                  valueExample: '1 (Master) / 0 (Slave)',
                  description: '1 indicates the sender is acting as or asserting Master (highest RID wins); 0 indicates Slave.',
                  colorTone: 'emerald',
                },
                {
                  name: 'DD Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x00001A2B',
                  description: 'Sequence number chosen and incremented by the Master and echoed by the Slave to guarantee reliable, ordered DBD delivery.',
                  colorTone: 'violet',
                },
                {
                  name: 'LSA Headers',
                  bits: 'Variable (20 bytes each)',
                  offset: 'Bytes 8+',
                  valueExample: 'Type 1 / 2 / 3 / 5 headers',
                  description: 'List of 20-byte LSA headers summarizing the sender’s LSDB entries (omitted in empty ExStart DBDs).',
                  colorTone: 'cyan',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'ip ospf mtu-ignore Only Bypasses the Control-Plane Check',
            body: 'Configuring `ip ospf mtu-ignore` allows neighbors with mismatched `Interface MTU` values to reach `FULL`, but large multi-LSA `LSU` packets or transit data packets with `DF=1` will still drop if the L2 path cannot pass the larger frame. Always align physical and `ip mtu` values end to end.',
          },
          keyTakeaways: [
            'During `ExStart`, highest OSPF `Router ID` wins Master (`MS=1`) and dictates `DD Sequence Number` progression.',
            'A router drops `DBD` packets with `Interface MTU` larger than its own IP MTU, often leaving one side in `EXSTART` and the peer in `EXCHANGE`.',
            '`ip ospf mtu-ignore` skips the `DBD` check only and does not cure underlying path MTU drops.',
          ],
        },
        {
          id: 'ospf-advanced-s4-l2',
          heading: 'LSR, LSU & LSAck Packets',
          summary: 'Follow how routers request missing LSAs, flood complete updates, and confirm reliable receipt.',
          content: [
            'Whenever a neighbor’s `DBD` header reveals an LSA that is absent from the local LSDB—or carries a newer instance—the router adds that LSA identifier to its Link-State Request list. During `Loading`, it sends Link State Request (`LSR`, `Type 3`) packets specifying each needed LSA.',
            'The neighbor responds with Link State Update (`LSU`, `Type 4`) packets containing the complete requested LSAs (each consisting of a 20-byte header plus body). `LSU` packets also flood ongoing topology changes across `224.0.0.5` (`AllSPFRouters`) or `224.0.0.6` (`AllDRouters`).',
            'Every flooded `LSU` must be acknowledged with Link State Acknowledgment (`LSAck`, `Type 5`), which echoes the 20-byte header of each received LSA. Routers batch multiple acknowledgments into delayed multicast `LSAck` packets by default, or send immediate unicast `LSAck` replies for duplicate or older LSAs.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-v2-lsr-body',
              title: 'OSPFv2 Link State Request (LSR) Packet Body',
              subtitle: 'Type 3 payload requesting missing or newer LSAs using 12-byte identifier tuples (RFC 2328 Appendix A.3.4)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89, dst unicast or 224.0.0.5)',
                'OSPFv2 Common Header (24 B)',
                'OSPFv2 LSR Body',
              ],
              totalOverheadBytes: '12 bytes per requested LSA',
              fields: [
                {
                  name: 'LS Type',
                  bits: '32 bits',
                  offset: 'Bytes 0–3 (per entry)',
                  valueExample: '1 (Router LSA)',
                  description: '32-bit LSA type being requested (1=Router, 2=Network, 3=Summary, 4=ASBR Summary, 5=AS-External, 7=NSSA). Note that LSR encodes LS Type as 32 bits rather than 8 bits.',
                  colorTone: 'blue',
                },
                {
                  name: 'Link State ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7 (per entry)',
                  valueExample: '10.255.0.2',
                  description: 'Link State ID identifying the specific topology object or prefix requested.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Advertising Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11 (per entry)',
                  valueExample: '10.255.0.2',
                  description: '32-bit Router ID of the router that originated the requested LSA.',
                  colorTone: 'amber',
                },
              ],
            },
            {
              id: 'ospf-v2-lsu-body',
              title: 'OSPFv2 Link State Update (LSU) Packet Body',
              subtitle: 'Type 4 payload flooding one or more full LSAs across an adjacency (RFC 2328 Appendix A.3.5)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89, dst 224.0.0.5 / .6 or unicast)',
                'OSPFv2 Common Header (24 B)',
                'OSPFv2 LSU Body',
              ],
              totalOverheadBytes: '4 bytes + complete LSA payloads',
              fields: [
                {
                  name: '# LSAs',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '4',
                  description: 'Total count of complete Link-State Advertisements packed into this LSU packet.',
                  colorTone: 'blue',
                },
                {
                  name: 'LSAs (Full Advertisements)',
                  bits: 'Variable',
                  offset: 'Bytes 4+',
                  valueExample: 'Type 1 + Type 2 + Type 3 LSAs',
                  description: 'Sequential list of complete LSAs, each starting with a 20-byte LSA Header followed by its type-specific body (Part 5).',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'ospf-v2-lsack-body',
              title: 'OSPFv2 Link State Acknowledgment (LSAck) Packet Body',
              subtitle: 'Type 5 payload echoing 20-byte LSA headers to confirm reliable LSU delivery (RFC 2328 Appendix A.3.6)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89, dst 224.0.0.5 / .6 or unicast)',
                'OSPFv2 Common Header (24 B)',
                'OSPFv2 LSAck Body',
              ],
              totalOverheadBytes: '20 bytes per acknowledged LSA header',
              fields: [
                {
                  name: 'LS Age',
                  bits: '16 bits',
                  offset: 'Bytes 0–1 (per entry)',
                  valueExample: '14',
                  description: 'Echoed LS Age from the acknowledged LSA’s 20-byte header.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options',
                  bits: '8 bits',
                  offset: 'Byte 2 (per entry)',
                  valueExample: '0x02',
                  description: 'Echoed 8-bit Options byte from the acknowledged LSA header.',
                  colorTone: 'amber',
                },
                {
                  name: 'LS Type',
                  bits: '8 bits',
                  offset: 'Byte 3 (per entry)',
                  valueExample: '1 (Router)',
                  description: 'Echoed 8-bit LS Type identifying the LSA category (1–5 or 7).',
                  colorTone: 'blue',
                },
                {
                  name: 'Link State ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7 (per entry)',
                  valueExample: '10.255.0.2',
                  description: 'Echoed Link State ID of the acknowledged LSA.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Advertising Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11 (per entry)',
                  valueExample: '10.255.0.2',
                  description: 'Echoed Router ID of the LSA’s originating router.',
                  colorTone: 'emerald',
                },
                {
                  name: 'LS Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 12–15 (per entry)',
                  valueExample: '0x80000003',
                  description: 'Echoed sequence number confirming which exact LSA instance was received.',
                  colorTone: 'violet',
                },
                {
                  name: 'LS Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 16–17 (per entry)',
                  valueExample: '0x9B12',
                  description: 'Echoed Fletcher checksum from the acknowledged LSA header.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 18–19 (per entry)',
                  valueExample: '48',
                  description: 'Echoed total length in bytes of the acknowledged LSA; repeats every 20 bytes for additional acknowledgments.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`LSR` packets use 12-byte tuples (`LS Type`, `Link State ID`, `Advertising Router`) with a 32-bit `LS Type` field.',
            '`LSU` packets bundle one or more complete LSAs in response to `LSR` requests or topology events.',
            '`LSAck` packets acknowledge delivery by repeating each received LSA’s 20-byte header.',
          ],
        },
        {
          id: 'ospf-advanced-s4-l3',
          heading: 'Reliable Flooding, Retransmission & LSDB Aging',
          summary: 'Understand retransmission pacing, 30-minute paranoid refreshes, and MaxAge flushing across an area.',
          content: [
            'Because OSPF runs over raw IP Protocol `89` rather than TCP, every `LSU` placed on a link is added to that neighbor’s Link-State Retransmission list. Until the peer returns a matching `LSAck` (or floods the same instance back), the sender retransmits the `LSU` via unicast every `RxmtInterval` (default `5` seconds).',
            'To prevent CPU thrashing during link flaps, RFC 2328 enforces `MinLSInterval` (`5` seconds) between consecutive originations of the same LSA and `MinLSArrival` (`1` second) before accepting a newer instance of an identical LSA from flooding neighbors.',
            'Even in a completely stable network, each originating router refreshes its own LSAs every `LSRefreshTime` (`1800` seconds / `30` minutes) by incrementing `LS Sequence Number`, resetting `LS Age` to `0`, and re-flooding. If an originator crashes without flushing its LSAs, every router’s copy counts up to `MaxAge` (`3600` seconds / `60` minutes), at which point the LSA is re-flooded with `LS Age = 3600` and purged from the LSDB.',
          ],
          comparisonTable: {
            headers: ['RFC 2328 Constant', 'Default Value', 'Mechanism Controlled'],
            rows: [
              ['`RxmtInterval`', '`5` seconds', 'Unicast retransmission timer for unacknowledged `DBD`, `LSR`, and `LSU` packets'],
              ['`MinLSInterval`', '`5` seconds', 'Minimum delay before a router may re-originate an updated copy of the same LSA'],
              ['`MinLSArrival`', '`1` second', 'Minimum interval between accepting flooded updates of the same LSA from peers'],
              ['`LSRefreshTime`', '`1800`s (`30` min)', 'Originator re-floods its own LSA with `LS Age = 0` and incremented sequence number'],
              ['`MaxAge`', '`3600`s (`60` min)', 'Maximum LSA lifetime; reaching `3600` triggers flooding and removal from the LSDB'],
            ],
          },
          keyTakeaways: [
            'Unacknowledged `LSU`, `LSR`, and `DBD` packets retransmit via unicast every `5` seconds (`RxmtInterval`).',
            'Originators refresh every LSA every `30` minutes (`1800`s) while `LS Age` counts upward toward `MaxAge` (`3600`s).',
            'An LSA is explicitly flushed across the area by re-flooding it with `LS Age` set to `3600` (`MaxAge`).',
          ],
        },
      ],
      keyTakeaways: [
        '`DBD` (`Type 2`) validates `Interface MTU` and elects Master/Slave (`ExStart`) before summarizing LSA headers (`Exchange`).',
        '`LSR`, `LSU`, and `LSAck` implement reliable per-link LSDB synchronization and topology flooding over IP Protocol `89`.',
        'OSPF refreshes LSAs every `30` minutes (`1800`s) and flushes stale entries at `MaxAge` (`3600`s).',
      ],
    },
    {
      id: 'ospf-advanced-s5',
      heading: 'OSPF LSA Types (1–7) & Route Selection',
      summary: 'Examine the 20-byte LSA header, wire layouts and roles of LSA Types 1–7, Forwarding Address and P-bit mechanics, and O/O IA/E1/E2/N1/N2 path preference.',
      content: [
        'Every entry in the OSPF Link-State Database is a Link-State Advertisement sharing a common 20-byte header followed by a type-specific body. This part dissects LSA Types 1 through 7 in wire order, explains Type 7-to-5 translation and Forwarding Address resolution, and establishes the strict OSPF route preference hierarchy.',
      ],
      lessons: [
        {
          id: 'ospf-advanced-s5-l1',
          heading: 'Common 20-Byte LSA Header & Instance Selection',
          summary: 'Decode the 20-byte header shared by all OSPFv2 LSAs and learn how routers compare newer LSA instances.',
          content: [
            'Every OSPFv2 LSA begins with the 20-byte LSA Header defined in RFC 2328 Appendix A.4.1. An LSA is uniquely identified in the LSDB by three fields: `LS Type`, `Link State ID`, and `Advertising Router`.',
            'When a router receives an LSA that already exists in its LSDB, it selects the fresher copy using a deterministic order: highest signed 32-bit `LS Sequence Number` (from `0x80000001` up to `0x7FFFFFFF`), then larger `LS Checksum`, then an instance with `LS Age = 3600` (`MaxAge`), and finally the instance with the smaller `LS Age` if they differ by more than `MaxAgeDiff` (`900` seconds).',
          ],
          headerDiagrams: [
            {
              id: 'ospf-lsa-common-header',
              title: 'OSPFv2 Common LSA Header (20 Bytes)',
              subtitle: 'Universal header prepended to LSA Types 1–5 and 7 inside DBD, LSU, and LSAck packets (RFC 2328 Appendix A.4.1)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'OSPFv2 LSA Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes per LSA header',
              fields: [
                {
                  name: 'LS Age',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '42',
                  description: 'Seconds elapsed since LSA origination (0 to 3600). High-order bit (0x8000) is the DoNotAge flag on Demand Circuits; 3600 triggers MaxAge flushing.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '0x02 (E) or 0x08 (P)',
                  description: 'Capability flags (DN, O, DC, EA, N/P, MC, E, MT). In Type 7 LSAs, N/P bit (0x08) acts as the Propagate (P) bit; DN bit (0x80) signals MPLS VPN PE-CE loop prevention.',
                  colorTone: 'amber',
                },
                {
                  name: 'LS Type',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '1, 2, 3, 4, 5, or 7',
                  description: 'Identifies LSA category and flooding scope: 1=Router, 2=Network, 3=Network Summary, 4=ASBR Summary, 5=AS-External, 7=NSSA External.',
                  colorTone: 'blue',
                },
                {
                  name: 'Link State ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '10.255.0.1 (or 172.16.0.0)',
                  description: 'Object identifier depending on LS Type: originating RID (Type 1), DR interface IP (Type 2), subnet prefix (Type 3/5/7), or target ASBR RID (Type 4).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Advertising Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '10.255.0.1',
                  description: '32-bit OSPF Router ID of the router that generated this LSA.',
                  colorTone: 'emerald',
                },
                {
                  name: 'LS Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0x80000005',
                  description: 'Signed 32-bit linear sequence number starting at 0x80000001 and incrementing on each update or 30-minute refresh.',
                  colorTone: 'violet',
                },
                {
                  name: 'LS Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0x7D42',
                  description: 'Fletcher checksum covering the entire LSA (header and body) excluding the LS Age field.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '48',
                  description: 'Total length in bytes of the complete LSA including this 20-byte header.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          keyTakeaways: [
            'The tuple (`LS Type`, `Link State ID`, `Advertising Router`) uniquely identifies an LSA in an area or AS LSDB.',
            'Newer LSAs win primarily by `LS Sequence Number`, breaking ties via `LS Checksum` and `MaxAge` (`3600`s).',
            'The `Options` byte carries both the Type 7 `P`-bit (`0x08`) and the MPLS VPN `DN`-bit (`0x80`).',
          ],
        },
        {
          id: 'ospf-advanced-s5-l2',
          heading: 'Type 1 Router LSA',
          summary: 'Inspect the Type 1 Router LSA body, V/E/B role flags, and Link ID / Link Data semantics for Link Types 1–4.',
          content: [
            'Every OSPF router generates one Type 1 Router LSA per attached area (`LS Type 1`, area-scoped). It declares the router’s roles (`V` virtual link endpoint, `E` ASBR, `B` ABR) and enumerates all OSPF-enabled interfaces and neighbor links inside that area.',
            'Type 1 LSAs never cross an ABR. Each link entry carries a 1-byte `Type` (`1` through `4`), a 4-byte `Link ID`, a 4-byte `Link Data`, and a 16-bit `Metric` (`TOS 0`). On a numbered point-to-point interface, IOS-XE emits two entries: a `Type 1` link pointing to the neighbor RID and a `Type 3` stub link advertising the subnet prefix.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-lsa-type1-body',
              title: 'OSPFv2 Type 1 Router-LSA Body',
              subtitle: 'Area-scoped topology body describing router flags and per-interface link entries (RFC 2328 Appendix A.4.2)',
              encapsulationStack: [
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B)',
                'Type 1 Router-LSA Body',
              ],
              totalOverheadBytes: '4 bytes fixed + 12 bytes per link (assuming # TOS = 0)',
              fields: [
                {
                  name: 'Flags: Reserved / Nt',
                  bits: '5 bits',
                  offset: 'Byte 0, bits 0–4',
                  valueExample: '00000',
                  description: 'High-order flag bits set to 0, except bit 3 (Nt, 0x10) set by an NSSA ABR configured for always Type 7-to-5 translation (RFC 3101).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags: V (Virtual Link)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 5 (0x04)',
                  valueExample: '0',
                  description: 'Set to 1 when the router is an endpoint of one or more fully adjacent virtual links traversing this area.',
                  colorTone: 'amber',
                },
                {
                  name: 'Flags: E (External / ASBR)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 6 (0x02)',
                  valueExample: '1 (ASBR)',
                  description: 'Set to 1 if the originating router is an ASBR performing redistribution (always 0 inside Stub areas).',
                  colorTone: 'rose',
                },
                {
                  name: 'Flags: B (Border / ABR)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 7 (0x01)',
                  valueExample: '1 (ABR)',
                  description: 'Set to 1 if the router is an Area Border Router attached to more than one area.',
                  colorTone: 'blue',
                },
                {
                  name: 'Reserved (0)',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x00',
                  description: 'Must be zero.',
                  colorTone: 'zinc',
                },
                {
                  name: '# links',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '3',
                  description: 'Count of router link descriptors included in this Router LSA.',
                  colorTone: 'violet',
                },
                {
                  name: 'Link ID (per link)',
                  bits: '32 bits',
                  offset: 'Bytes 4–7 (link 1)',
                  valueExample: '10.255.0.2',
                  description: 'Identifies what the link connects to; meaning depends on Link Type (neighbor RID, DR IP, stub subnet number, or virtual neighbor RID).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Link Data (per link)',
                  bits: '32 bits',
                  offset: 'Bytes 8–11 (link 1)',
                  valueExample: '10.0.12.1',
                  description: 'Provides interface IP address (or MIB-II ifIndex for unnumbered P2P), or the subnet mask for Link Type 3 stub networks.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Link Type (per link)',
                  bits: '8 bits',
                  offset: 'Byte 12 (link 1)',
                  valueExample: '1 (Point-to-Point)',
                  description: 'Link classification: 1=Point-to-Point, 2=Transit network, 3=Stub network, 4=Virtual link.',
                  colorTone: 'blue',
                },
                {
                  name: '# TOS (per link)',
                  bits: '8 bits',
                  offset: 'Byte 13 (link 1)',
                  valueExample: '0',
                  description: 'Number of additional Type-of-Service metrics appended after TOS 0; always 0 in modern OSPF.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Metric / TOS 0 (per link)',
                  bits: '16 bits',
                  offset: 'Bytes 14–15 (link 1)',
                  valueExample: '10',
                  description: '16-bit outgoing OSPF cost of this interface/link.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Link Type', 'Description', 'Link ID Meaning', 'Link Data Meaning'],
            rows: [
              ['`1`', 'Point-to-Point connection to another router', 'Neighbor’s `Router ID`', 'Local interface IP (or `ifIndex` if unnumbered)'],
              ['`2`', 'Connection to a Transit network (Broadcast / NBMA)', 'Interface IP address of the `DR`', 'Local router’s interface IP address'],
              ['`3`', 'Connection to a Stub network (no active peers / passive / loopback)', 'IP network/subnet address', 'Subnet mask (e.g., `255.255.255.255` for loopback)'],
              ['`4`', 'Virtual Link across transit area', 'Neighbor ABR’s `Router ID`', 'Local router’s transit interface IP address'],
            ],
          },
          keyTakeaways: [
            'Type 1 Router LSAs stay strictly inside their originating area and identify ABRs (`B`), ASBRs (`E`), and Virtual Link endpoints (`V`).',
            'Link Type `3` encodes the subnet prefix in `Link ID` and the subnet mask in `Link Data`.',
            'Link Types `1`, `2`, and `4` carry topology adjacency pointers rather than subnet masks.',
          ],
        },
        {
          id: 'ospf-advanced-s5-l3',
          heading: 'Type 2 Network LSA',
          summary: 'Understand how the Designated Router models multi-access segments as Type 2 Network LSAs.',
          content: [
            'On every Broadcast or NBMA segment with at least one fully adjacent neighbor, the Designated Router (DR) originates a single Type 2 Network LSA (`LS Type 2`, area-scoped). Its `Link State ID` is the DR’s own interface IPv4 address, and its `Advertising Router` is the DR’s Router ID.',
            'Type 2 LSAs replace full-mesh router-to-router links with a shared transit pseudonode. In the SPF graph, the cost from each attached router to the Type 2 pseudonode is its interface cost (`Link Type 2` in Type 1), while the cost from the Type 2 pseudonode out to every listed `Attached Router` is `0`.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-lsa-type2-body',
              title: 'OSPFv2 Type 2 Network-LSA Body',
              subtitle: 'DR-originated multi-access segment descriptor flooded within a single area (RFC 2328 Appendix A.4.3)',
              encapsulationStack: [
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B)',
                'Type 2 Network-LSA Body',
              ],
              totalOverheadBytes: '4 bytes fixed + 4 bytes per attached router',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '255.255.255.0',
                  description: 'Subnet mask of the broadcast or NBMA segment. Combined with the LSA Header Link State ID (DR IP) to compute the segment prefix.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attached Routers',
                  bits: 'Variable (32 bits each)',
                  offset: 'Bytes 4+',
                  valueExample: '10.255.0.1, 10.255.0.2, 10.255.0.3',
                  description: 'Router IDs of all routers fully adjacent to the DR on this segment, including the DR itself. SPF traverses from the pseudonode to each router at zero additional cost.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'Only the segment DR originates a Type 2 Network LSA, using its interface IP as `Link State ID`.',
            'Point-to-Point and Point-to-Multipoint links never produce Type 2 Network LSAs.',
            'Mismatched Broadcast vs. Point-to-Point sides break SPF because one side builds a Type 2 pseudonode while the other expects a Type 1 neighbor link (Part 8).',
          ],
        },
        {
          id: 'ospf-advanced-s5-l4',
          heading: 'Type 3 Network Summary LSA',
          summary: 'Follow how ABRs advertise inter-area prefixes using Type 3 LSAs without leaking intra-area topology.',
          content: [
            'To isolate SPF topology calculations per area, Area Border Routers (ABRs) translate intra-area routes (`Type 1`/`Type 2`) from one area into Type 3 Network Summary LSAs (`LS Type 3`) flooded into adjacent areas. Specifically, an ABR injects non-backbone prefixes into Area 0 and re-originates Area 0 Type 3 LSAs into other non-backbone areas.',
            'Because Type 3 LSAs advertise only a subnet prefix, mask, and the ABR’s cumulative cost (`O IA`), topology changes inside Area 1 trigger only partial SPF calculations in Area 0 unless the ABR’s cost changes. Downstream routers add their intra-area cost to the ABR to the `Metric` inside the Type 3 LSA.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-lsa-type3-body',
              title: 'OSPFv2 Type 3 Network Summary-LSA Body',
              subtitle: 'ABR-originated inter-area prefix advertisement carrying subnet mask and ABR-to-destination cost (RFC 2328 Appendix A.4.4)',
              encapsulationStack: [
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B)',
                'Type 3 Network Summary Body',
              ],
              totalOverheadBytes: '8 bytes body (+ 20 bytes LSA header = 28 B)',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '255.255.255.0',
                  description: 'Subnet mask of the inter-area prefix identified by Link State ID in the LSA Header.',
                  colorTone: 'blue',
                },
                {
                  name: 'Reserved (0)',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '0x00',
                  description: 'Unused TOS byte for TOS 0 summary metric; must be zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Metric',
                  bits: '24 bits',
                  offset: 'Bytes 5–7',
                  valueExample: '11',
                  description: '24-bit cost from the advertising ABR to the destination subnet. Receiving routers add their own cost to reach the ABR.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            'ABRs originate Type 3 LSAs to summarize or leak IP prefixes across area boundaries without sharing Type 1/2 topology.',
            'Every ABR crossing regenerates the Type 3 LSA with its own `Advertising Router` RID and cumulative `Metric`.',
            'Type 3 LSAs received via a non-backbone area are ignored by an ABR that holds an active Area 0 connection (OSPF loop prevention).',
          ],
        },
        {
          id: 'ospf-advanced-s5-l5',
          heading: 'Type 4 ASBR Summary LSA',
          summary: 'Understand why ABRs generate Type 4 LSAs to provide remote areas with a path to an ASBR.',
          content: [
            'Type 5 AS-External LSAs (next lesson) flood unchanged across all non-stub areas (Part 6), preserving the original ASBR’s Router ID in `Advertising Router`. Routers in the ASBR’s home area can reach that ASBR via its Type 1 Router LSA, whereas routers in other areas have no Type 1 LSA for it.',
            'Whenever an ABR sees a Type 1 Router LSA with the `E` (ASBR) bit set inside Area X, the ABR originates a Type 4 ASBR Summary LSA (`LS Type 4`) into Area 0 (and other attached non-stub areas). Its `Link State ID` equals the ASBR’s Router ID and its `Network Mask` is `0.0.0.0`, giving remote routers a cumulative cost vector to reach the ASBR.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-lsa-type4-body',
              title: 'OSPFv2 Type 4 ASBR Summary-LSA Body',
              subtitle: 'ABR-originated reachability vector pointing to a remote ASBR Router ID (RFC 2328 Appendix A.4.4)',
              encapsulationStack: [
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B)',
                'Type 4 ASBR Summary Body',
              ],
              totalOverheadBytes: '8 bytes body (+ 20 bytes LSA header = 28 B)',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '0.0.0.0',
                  description: 'Always set to 0.0.0.0 because Link State ID identifies an ASBR Router ID rather than an IP subnet.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved (0)',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '0x00',
                  description: 'Unused TOS byte; must be zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Metric',
                  bits: '24 bits',
                  offset: 'Bytes 5–7',
                  valueExample: '10',
                  description: '24-bit cost from this ABR to reach the target ASBR Router ID named in Link State ID.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            'ABRs generate Type 4 LSAs solely to advertise the cost to reach an ASBR located in another area.',
            'A Type 4 LSA sets `Network Mask` to `0.0.0.0` and places the target ASBR’s RID in `Link State ID`.',
            'If a Type 5 LSA carries a non-zero `Forwarding Address`, routers bypass the Type 4 lookup and resolve the FA instead.',
          ],
        },
        {
          id: 'ospf-advanced-s5-l6',
          heading: 'Type 5 AS-External LSA & Forwarding Address',
          summary: 'Decode Type 5 External LSA fields, E1 versus E2 metric handling, and non-zero Forwarding Address resolution.',
          content: [
            'ASBRs originate Type 5 AS-External LSAs (`LS Type 5`) when redistributing external prefixes into OSPF. Type 5 LSAs have Autonomous System flooding scope—ABRs flood them unchanged into all normal areas and Area 0, while Stub and NSSA areas (Part 6) block them.',
            'Inside the 16-byte body, the `E` bit selects External Type 1 (`E=0`, `E1`, which adds internal OSPF cost to the external metric) or External Type 2 (`E=1`, `E2`, Cisco IOS-XE default metric `20`, which keeps external cost constant regardless of internal hops). The 32-bit `External Route Tag` carries policy markers across redistribution boundaries.',
            'Normally `Forwarding Address` (`FA`) is `0.0.0.0`, instructing routers to forward toward the ASBR (`Type 1` locally or `Type 4` remotely). However, if the external route’s next-hop interface is OSPF-enabled (non-passive `Broadcast` or `NBMA`—not `Point-to-Point` or `Point-to-Multipoint`), the ASBR sets `FA` to that next-hop IP—requiring every router to hold an OSPF `O` or `O IA` route to the `FA` itself, ignoring Type 4.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-lsa-type5-body',
              title: 'OSPFv2 Type 5 AS-External-LSA Body',
              subtitle: 'AS-wide external route payload carrying E1/E2 metric, Forwarding Address, and Route Tag (RFC 2328 Appendix A.4.5)',
              encapsulationStack: [
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B)',
                'Type 5 AS-External Body',
              ],
              totalOverheadBytes: '16 bytes body (+ 20 bytes LSA header = 36 B)',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '255.255.255.0',
                  description: 'Subnet mask of the external network carried in Link State ID (0.0.0.0 for an external default route).',
                  colorTone: 'blue',
                },
                {
                  name: 'E (External Type) Bit',
                  bits: '1 bit',
                  offset: 'Byte 4, bit 0 (0x80)',
                  valueExample: '1 (E2)',
                  description: '0 indicates External Type 1 (E1: adds internal cost to external metric); 1 indicates External Type 2 (E2: compares external metric only, breaking ties on internal cost).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Reserved (0)',
                  bits: '7 bits',
                  offset: 'Byte 4, bits 1–7',
                  valueExample: '0000000',
                  description: 'Unused TOS bits for standard TOS 0 external routing; set to zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Metric',
                  bits: '24 bits',
                  offset: 'Bytes 5–7',
                  valueExample: '20',
                  description: '24-bit external seed metric (Cisco IOS-XE defaults to 20 for redistributed IGP/static routes and 1 for redistributed BGP).',
                  colorTone: 'amber',
                },
                {
                  name: 'Forwarding Address',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0.0.0.0 (or 10.0.34.4)',
                  description: '0.0.0.0 directs packets toward the ASBR RID. Any non-zero IP forces all OSPF routers to resolve an intra-area or inter-area OSPF route to this exact address instead of the ASBR.',
                  colorTone: 'rose',
                },
                {
                  name: 'External Route Tag',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '100',
                  description: '32-bit administrative tag ignored by SPF, used by route-maps for redistribution loop prevention and BGP/MPLS route tagging.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Non-Zero Forwarding Address Must Be Reachable via OSPF',
            body: 'When `Forwarding Address != 0.0.0.0`, an OSPF speaker validates that the FA is reachable via an intra-area (`O`) or inter-area (`O IA`) OSPF route—a static, connected-only, or external route to the FA is not enough. If the FA subnet is filtered, the Type 5 LSA remains in the LSDB and never enters the RIB (Part 8).',
          },
          keyTakeaways: [
            'Type 5 LSAs flood across all normal areas and Area 0, skipping Stub and NSSA areas.',
            'Cisco IOS-XE defaults redistributed routes into OSPF as `E2` with seed metric `20` (`1` for BGP).',
            'A non-zero `Forwarding Address` overrides Type 4 ASBR lookups and requires an OSPF `O` or `O IA` route to the FA.',
          ],
        },
        {
          id: 'ospf-advanced-s5-l7',
          heading: 'Type 7 NSSA External LSA & P-Bit Translation',
          summary: 'Trace Type 7 NSSA external advertisements, P-bit translation by the highest-RID ABR, and dual-role ABR/ASBR defaults.',
          content: [
            'Because Not-So-Stubby Areas (NSSAs, RFC 3101; Part 6) reject Type 5 LSAs (`E=0`, `N=1` in Hello Options), an ASBR inside an NSSA redistributes external routes as Type 7 NSSA External LSAs (`LS Type 7`). Type 7 uses the exact same 16-byte body format as Type 5, but floods strictly within the originating NSSA.',
            'The `P` (Propagate) bit in the 20-byte LSA Header `Options` byte (`Byte 2, bit 4`, `0x08`) instructs NSSA ABRs whether to translate the Type 7 LSA into a Type 5 LSA for Area 0. When multiple NSSA ABRs exist, only the ABR with the highest OSPF Router ID translates Type 7 LSAs with `P=1` into Type 5 LSAs (preserving a non-zero `Forwarding Address` pointing to the NSSA ASBR unless `area <id> nssa translate type7 suppress-fa` is configured).',
            'If an NSSA ABR is also the ASBR redistributing external routes directly into OSPF, Cisco IOS-XE inserts Type 5 LSAs directly into Area 0 and originates Type 7 LSAs into the NSSA with the `P`-bit cleared (`0`) by default—preventing other NSSA ABRs from translating that Type 7 back into a duplicate Type 5.',
          ],
          headerDiagrams: [
            {
              id: 'ospf-lsa-type7-body',
              title: 'OSPFv2 Type 7 NSSA External-LSA Body',
              subtitle: 'NSSA-scoped external payload sharing Type 5’s 16-byte layout while relying on LSA Header P-bit (0x08) for translation (RFC 3101)',
              encapsulationStack: [
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B, Options P-bit)',
                'Type 7 NSSA External Body',
              ],
              totalOverheadBytes: '16 bytes body (+ 20 bytes LSA header = 36 B)',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '255.255.255.0',
                  description: 'Subnet mask of the redistributed external prefix in Link State ID (0.0.0.0 for an NSSA Type 7 default route).',
                  colorTone: 'blue',
                },
                {
                  name: 'E (External Type) Bit',
                  bits: '1 bit',
                  offset: 'Byte 4, bit 0 (0x80)',
                  valueExample: '1 (N2)',
                  description: '0 selects N1 (internal + external metric); 1 selects N2 (fixed external metric, default).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Reserved (0)',
                  bits: '7 bits',
                  offset: 'Byte 4, bits 1–7',
                  valueExample: '0000000',
                  description: 'Unused TOS bits set to zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Metric',
                  bits: '24 bits',
                  offset: 'Bytes 5–7',
                  valueExample: '20',
                  description: '24-bit external metric assigned at redistribution (default 20).',
                  colorTone: 'amber',
                },
                {
                  name: 'Forwarding Address',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '10.0.34.4',
                  description: 'RFC 3101 requires a non-zero FA chosen from an active NSSA-enabled interface (preferring an NSSA loopback) whenever P=1. Copied into the translated Type 5 unless suppress-fa is enabled on the ABR.',
                  colorTone: 'rose',
                },
                {
                  name: 'External Route Tag',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '100',
                  description: '32-bit administrative tag preserved across Type 7-to-5 translation.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          keyTakeaways: [
            'Type 7 LSAs carry redistributed routes inside an NSSA (`N1`/`N2`) and never cross directly into Area 0.',
            'Only the highest-RID ABR in an NSSA translates Type 7 LSAs with `P=1` into Area 0 Type 5 LSAs, carrying a non-zero FA unless `suppress-fa` is used.',
            'An NSSA ABR acting also as ASBR clears `P=0` on its Type 7 LSAs and injects Type 5 LSAs directly into Area 0.',
          ],
        },
        {
          id: 'ospf-advanced-s5-l8',
          heading: 'Route Types (O, O IA, E1, E2, N1, N2) & Preference Order',
          summary: 'Apply OSPF’s RFC 3101 route-type preference hierarchy and E1/E2/N1/N2 tie-breaking rules.',
          content: [
            'When an OSPF router learns the same prefix through multiple LSA paths, RFC 2328 and RFC 3101 enforce a strict hierarchy before comparing costs across tiers: Intra-Area (`O`) > Inter-Area (`O IA`) > External Type 1 (`E1` / `N1`) > External Type 2 (`E2` / `N2`). An `O` route with cost `5000` always beats an `O IA` route with cost `10`, and any Type 1 external path always beats any Type 2 external path.',
            'Within the Type 1 external tier (`E1` vs `N1`), routers compare total cost (`external + forward cost`) first; if costs tie under RFC 3101 (modern Cisco IOS-XE default), `N1` beats `E1`. Within the Type 2 tier (`E2` vs `N2`), routers compare external metric first, then forward cost to the ASBR or FA, and break remaining ties in favor of `N2` over `E2` (reversing legacy RFC 1587 preference).',
          ],
          comparisonTable: {
            headers: ['Code', 'Route Category', 'Source LSA(s)', 'Metric Evaluation & Preference'],
            rows: [
              ['`O`', 'Intra-Area', 'Type 1 / Type 2', 'Tier 1 (highest); lowest cumulative intra-area cost'],
              ['`O IA`', 'Inter-Area', 'Type 3', 'Tier 2; lowest cost to ABR + Type 3 summary metric'],
              ['`E1` / `N1`', 'External Type 1 (Type 5 / 7)', 'Type 5 / 7 (`E=0`)', 'Tier 3; lowest total cost (`external + internal`), tie breaks `N1` > `E1` (RFC 3101)'],
              ['`E2` / `N2`', 'External Type 2 (Type 5 / 7)', 'Type 5 / 7 (`E=1`)', 'Tier 4 (lowest); lowest external metric, then internal forward cost, tie breaks `N2` > `E2`'],
            ],
          },
          keyTakeaways: [
            'OSPF evaluates route tiers strictly regardless of cost: `O` > `O IA` > External Type 1 (`E1`/`N1`) > External Type 2 (`E2`/`N2`).',
            'Under RFC 3101 (Cisco IOS-XE), `E1` and `N1` compare total cost first and break ties in favor of `N1` (`N2` > `E2` similarly when Type 2 costs tie).',
            'Equal-cost winners within the same tier load-balance up to `maximum-paths` (Cisco IOS-XE default `4`).',
          ],
        },
      ],
      keyTakeaways: [
        'Type 1 and Type 2 LSAs stay inside their area; ABRs inject Type 3 (prefixes) and Type 4 (ASBR reachability) across areas.',
        'Type 5 LSAs flood AS-wide (except Stub/NSSA), while Type 7 LSAs stay in an NSSA until the highest-RID ABR translates `P=1` entries into Type 5.',
        'A non-zero `Forwarding Address` requires an OSPF `O` or `O IA` route to the FA; OSPF ranks `O` > `O IA` > `E1`/`N1` > `E2`/`N2`.',
      ],
    },
    {
      id: 'ospf-advanced-s6',
      heading: 'Multi-Area Design, Special Areas, Cost & Filtering',
      summary: 'Design Area 0 topologies with ABRs, Virtual Links, Stub and NSSA areas, tune reference bandwidth cost, and control LSA versus RIB filtering.',
      content: [
        'Scaling OSPF across enterprise topologies requires Area 0 hub-and-spoke discipline, special area types to trim LSDB size, accurate cost metrics across multi-gigabit links, and targeted filtering. This part covers multi-area roles, area types, reference bandwidth tuning, and inter-area or local RIB filtering.',
      ],
      lessons: [
        {
          id: 'ospf-advanced-s6-l1',
          heading: 'Backbone Architecture, ABR/ASBR Roles & Virtual Links',
          summary: 'Understand Area 0 transit rules, ABR/ASBR responsibilities, and Virtual Link configuration constraints.',
          content: [
            'OSPF organizes areas in a two-tier hub-and-spoke hierarchy around backbone Area `0` (`0.0.0.0`). Every non-backbone area must attach to Area `0` through an Area Border Router (ABR, `B`-bit set) so all inter-area Type 3 traffic transits Area `0`, guaranteeing loop-free inter-area forwarding. An ABR maintains a separate LSDB per attached area, while Autonomous System Boundary Routers (ASBRs, `E`-bit set) inject external routes into OSPF as Type 5 or Type 7 LSAs (Part 5).',
            'When physical topology partitions Area `0` or strands an area two hops from the backbone, an OSPF Virtual Link (`area <transit-area> virtual-link <peer-rid>`) builds a logical Area `0` adjacency across a single transit area. The peer argument must be the remote ABR’s OSPF `Router ID`, never its interface IP. Only OSPF control packets (Area `0` Hellos, DBDs, LSRs, LSUs, and LSAcks over IP Protocol `89`) traverse the virtual link via unicast, while user data packets forward natively across standard routing paths.',
            'Virtual Links obey two strict RFC 2328 constraints: the transit area cannot be configured as Stub, Totally Stubby, or NSSA (because it must permit Area `0` Type 5 flooding and transit capability), and if Area `0` uses authentication, the virtual link configuration must also carry matching Area `0` authentication parameters.',
          ],
          callout: {
            type: 'rfc-note',
            title: 'Cisco IOS-XE ABR Requirement',
            body: 'On Cisco IOS-XE, a router acts as a true ABR (`B`-bit set in Type 1 LSA) only if it has at least one active (`up/up`) interface in Area `0` and at least one interface in a non-backbone area. Connecting Areas `1` and `2` without an Area `0` attachment prevents Type 3 summary generation.',
          },
          keyTakeaways: [
            'All inter-area OSPF traffic must transit Area `0` via ABRs (`B`-bit set) that hold an active Area `0` interface.',
            'Virtual links connect partitioned or remote Area `0` segments using the peer ABR’s `Router ID` and unicast Area `0` packets.',
            'A virtual link cannot traverse a Stub, Totally Stubby, or NSSA transit area and inherits Area `0` authentication.',
          ],
        },
        {
          id: 'ospf-advanced-s6-l2',
          heading: 'Special Areas: Stub, Totally Stubby, NSSA & Totally NSSA',
          summary: 'Compare LSA filtering and default-route injection across Standard, Stub, Totally Stubby, NSSA, and Totally NSSA areas.',
          content: [
            'Edge and branch areas often do not need external (`Type 5`) or inter-area (`Type 3`) prefixes when all traffic exits through one or two ABRs. Special areas configure routers in the area to block specific LSA categories via matching `E` and `N` Option bits in Hello packets (Part 2).',
            'A `Stub` area blocks `Type 4` and `Type 5` LSAs and receives an ABR-originated Type 3 `0.0.0.0/0` default route automatically. A Cisco-proprietary `Totally Stubby` area (`area <id> stub no-summary` on the ABR) blocks `Type 3`, `Type 4`, and `Type 5` LSAs, leaving only `Type 1`/`2` plus a single Type 3 `0.0.0.0/0` default.',
            'A `Not-So-Stubby Area` (`NSSA`) blocks `Type 4` and `Type 5` LSAs (`E=0`, `N=1`) while permitting an internal ASBR to inject redistributed routes as `Type 7` LSAs. Unlike Stub, Totally Stubby, and `Totally NSSA` (`area <id> nssa no-summary`), an ordinary `NSSA` generates no automatic default route unless the ABR includes `default-information-originate` (which injects a Type 7 `0.0.0.0/0` default).',
            'On standard ASBRs in non-stub areas, `default-information originate` injects a Type 5 `0.0.0.0/0` default only if `0.0.0.0/0` already exists in the local RIB (preventing blackholes if the upstream link fails). Adding `always` (`default-information originate always`) advertises the Type 5 default unconditionally regardless of local RIB state.',
          ],
          comparisonTable: {
            headers: ['Area Type', 'ABR / Internal Config', 'Hello Options', 'Permitted LSAs', 'Default Route Injected'],
            rows: [
              ['`Standard`', 'Default (no area modifier)', '`E=1, N=0`', 'Types 1, 2, 3, 4, 5', 'None (unless ASBR uses `default-information originate`)'],
              ['`Stub`', 'All: `area <id> stub`', '`E=0, N=0`', 'Types 1, 2, 3', 'Automatic Type 3 `0.0.0.0/0` from ABR'],
              ['`Totally Stubby`', 'ABR: `stub no-summary`; Int: `stub`', '`E=0, N=0`', 'Types 1, 2 (+ Type 3 default)', 'Automatic Type 3 `0.0.0.0/0` from ABR'],
              ['`NSSA`', 'All: `area <id> nssa`', '`E=0, N=1`', 'Types 1, 2, 3, 7', 'None by default; optional Type 7 with `default-information-originate`'],
              ['`Totally NSSA`', 'ABR: `nssa no-summary`; Int: `nssa`', '`E=0, N=1`', 'Types 1, 2, 7 (+ Type 3 default)', 'Automatic Type 3 `0.0.0.0/0` from ABR'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Ordinary NSSA Does Not Inject a Default Route Automatically',
            body: 'Configuring `area 20 nssa` alone blocks incoming Type 5 LSAs without generating `0.0.0.0/0`, isolating branch routers from external networks. Add `no-summary` on the ABR for a Type 3 default (`Totally NSSA`) or `area 20 nssa default-information-originate` for a Type 7 default.',
          },
          keyTakeaways: [
            'All routers in a Stub or NSSA area must match the `E` and `N` area flags; `no-summary` is configured only on ABRs.',
            '`Totally NSSA` blocks Type 3, Type 4, and Type 5 LSAs while permitting local Type 7 redistribution and injecting a Type 3 default.',
            'Normal `default-information originate` requires `0.0.0.0/0` in the RIB; adding `always` advertises a Type 5 default unconditionally.',
          ],
        },
        {
          id: 'ospf-advanced-s6-l3',
          heading: 'Cost Calculation, Reference Bandwidth & Path Selection',
          summary: 'Compute OSPF interface costs and tune auto-cost reference-bandwidth for Gigabit and multi-Gigabit links.',
          content: [
            'OSPF computes each outgoing interface metric as `Cost = Reference Bandwidth / Interface Bandwidth`, rounded down to an integer with a minimum value of `1`. On Cisco IOS-XE, the default reference bandwidth is `100` Mbps (`100,000,000` bps). Within each winning route-type tier (Part 5), SPF sums link costs along candidate paths, picks the lowest cumulative total, and load-balances equal-cost winners up to `maximum-paths` (default `4` on IOS-XE).',
            'Because fractional values truncate to `1`, the default `100` Mbps baseline assigns the exact same cost of `1` to `100` Mbps FastEthernet, `1` Gbps GigabitEthernet, `10` Gbps TenGigabitEthernet, and `100` Gbps interfaces—causing suboptimal routing over slower links.',
            'Configuring `auto-cost reference-bandwidth <mbps>` consistently across every router in the domain (for instance, `auto-cost reference-bandwidth 100000` for a `100` Gbps baseline) restores differentiation: `1` Gbps computes to cost `100` (`100000 / 1000`), `10` Gbps computes to cost `10` (`100000 / 10000`), and `100` Gbps computes to `1`. Explicit per-interface `ip ospf cost <1–65535>` overrides auto-cost calculation directly.',
          ],
          comparisonTable: {
            headers: ['Interface Speed', 'Default Ref BW (100 Mbps)', 'Ref BW 10,000 Mbps (10G)', 'Ref BW 100,000 Mbps (100G)'],
            rows: [
              ['`100` Mbps (FastEthernet)', '`1`', '`100`', '`1000`'],
              ['`1` Gbps (GigabitEthernet)', '`1` (ties with 100M/10G)', '`10`', '`100`'],
              ['`10` Gbps (TenGigabitEthernet)', '`1` (ties with 1G)', '`1`', '`10`'],
              ['`100` Gbps (HundredGigE)', '`1` (ties with 1G/10G)', '`1` (ties with 10G)', '`1`'],
            ],
          },
          keyTakeaways: [
            'Cisco IOS-XE defaults OSPF reference bandwidth to `100` Mbps, making `100M`, `1G`, and `10G` interfaces all cost `1`.',
            'With `auto-cost reference-bandwidth 100000` (`100` Gbps), a `1` Gbps link costs `100` and a `10` Gbps link costs `10`.',
            'Always configure identical `auto-cost reference-bandwidth` values on all routers or set `ip ospf cost` explicitly.',
          ],
        },
        {
          id: 'ospf-advanced-s6-l4',
          heading: 'Inter-Area & Intra-Area Route Filtering',
          summary: 'Control LSA propagation on ABRs and ASBRs versus local LSDB-to-RIB filtering with distribute-lists.',
          content: [
            'Because every router inside an OSPF area must maintain an identical LSDB for loop-free SPF, routers cannot filter intra-area Type 1 or Type 2 LSAs out of the LSDB. Filtering occurs either at area boundaries (`ABRs`), redistribution boundaries (`ASBRs`), or locally between the LSDB and RIB.',
            'On an ABR, `area <id> filter-list prefix <name> {in | out}` filters Type 3 Summary LSAs entering (`in`) or leaving (`out`) that area, stopping suppressed prefixes from appearing in neighbor area LSDBs. Similarly, `area <id> range <net> <mask> not-advertise` suppresses an entire area range at the ABR, while `summary-address <net> <mask> not-advertise` suppresses Type 5/7 external prefixes at an ASBR or NSSA translator.',
            'Conversely, `distribute-list <acl | prefix | route-map> in` under `router ospf` prevents matched routes from entering the local router’s RIB only—the underlying LSAs remain in the LSDB and continue flooding normally. Using `distribute-list out` works only on an ASBR to filter redistributed routes before generating Type 5/7 LSAs.',
          ],
          keyTakeaways: [
            '`area <id> filter-list prefix <name> {in | out}` filters Type 3 LSAs on ABRs across area borders.',
            '`area <id> range ... not-advertise` and `summary-address ... not-advertise` suppress Type 3 and Type 5/7 LSAs at ABRs and ASBRs.',
            '`distribute-list ... in` blocks local RIB installation only while leaving the LSDB unchanged, risking blackholes if asymmetric.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'ospf-equipment-diagram',
        title: 'Multi-Area OSPF v2/v3 & Forwarding Address Topology',
        caption: 'ABR translates NSSA Type 7 to Type 5 with Forwarding Address; Catalyst switches and edge firewalls enforce Area, MTU, and RID consistency.',
        nodes: [
          { id: 'abr1', label: 'Core-ABR1', role: 'Area 0 / Area 20 ABR (Translator)', x: 50, y: 22, tone: 'blue' },
          { id: 'core2', label: 'Area0-Peer', role: 'IOS XE Backbone Router', x: 18, y: 22, tone: 'emerald' },
          { id: 'cat20', label: 'Dist-C9300', role: 'Area 20 L3 Switch (MTU 1500)', x: 50, y: 78, tone: 'amber' },
          { id: 'asbr4', label: 'Edge-FW-ASBR', role: 'Area 20 NSSA ASBR (Type 7)', x: 85, y: 78, tone: 'rose' },
          { id: 'dmvpn', label: 'WAN-OSPFv3', role: 'DMVPN P2MP / OSPFv3 AF', x: 85, y: 22, tone: 'violet' },
        ],
        links: [
          { fromId: 'core2', toId: 'abr1', label: 'Type 1/2/3 + Translated Type 5', protocol: 'Area 0', bidirectional: true },
          { fromId: 'abr1', toId: 'cat20', label: 'Totally NSSA (Type 3 Default)', protocol: 'Area 20 NSSA', bidirectional: true },
          { fromId: 'cat20', toId: 'asbr4', label: 'Type 7 External (FA=10.0.34.4)', protocol: 'OSPF NSSA', bidirectional: true },
          { fromId: 'abr1', toId: 'dmvpn', label: 'FE80:: Link-Local Dual-Stack', protocol: 'OSPFv3 AF', bidirectional: true },
        ],
      },
      keyTakeaways: [
        'Every non-backbone area must connect to Area `0`, either directly via an ABR or across a standard transit area via a Virtual Link.',
        'Stub, Totally Stubby, and Totally NSSA inject automatic Type 3 `0.0.0.0/0` defaults; ordinary NSSA requires explicit default origination.',
        'Tune `auto-cost reference-bandwidth` uniformly above `100` Mbps and use `area filter-list` rather than asymmetric `distribute-list in` for inter-area policy.',
      ],
    },
    {
      id: 'ospf-advanced-s7',
      heading: 'OSPFv3, Address Families & Security',
      summary: 'Examine OSPFv3 header and Hello differences, LSA function codes, prefix decoupling, RFC 5838 Address Families, and IPsec or RFC 7166 authentication.',
      content: [
        'OSPFv3 (RFC 5340) redesigns OSPF for IPv6 while retaining the core link-state SPF engine, and RFC 5838 extends it to carry multiple address families including IPv4 unicast. This part examines the streamlined 16-byte header, link-local Hellos, LSA function codes, Address Family deployment, and IPsec or RFC 7166 cryptographic trailers.',
      ],
      lessons: [
        {
          id: 'ospf-advanced-s7-l1',
          heading: 'OSPFv3 Architecture & 16-Byte Common Header',
          summary: 'Contrast OSPFv3 against OSPFv2 and inspect the streamlined 16-byte header with Instance ID.',
          content: [
            'OSPFv3 operates over IPv6 Next Header `89` using link-local `FE80::` source addresses and IPv6 link-local multicast destinations `FF02::5` (`AllSPFRouters`) and `FF02::6` (`AllDRouters`). Neighbors are identified strictly by 32-bit `Router ID` rather than interface IP addresses, and every OSPFv3 router still requires a 32-bit RID even if no IPv4 interfaces exist.',
            'To shrink overhead and isolate security to IPsec or a trailer, the OSPFv3 Common Header shrinks from `24` bytes to `16` bytes by dropping `AuType` and `Authentication`. In their place, `Byte 14` introduces an 8-bit `Instance ID` allowing multiple OSPF processes or address families to coexist independently on the same physical link (`0–31` for IPv6 unicast and `64–95` for IPv4 unicast per RFC 5838).',
          ],
          headerDiagrams: [
            {
              id: 'ospfv3-common-header',
              title: 'OSPFv3 Common Packet Header (16 Bytes)',
              subtitle: 'Streamlined IPv6 Next Header 89 header adding Instance ID and dropping inline auth fields (RFC 5340 Appendix A.3.1)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 89, Hop Limit 1, src FE80::, dst FF02::5 / ::6)',
                'OSPFv3 Common Header (16 B)',
              ],
              totalOverheadBytes: '16 bytes (OSPFv3 header) + 40 bytes (IPv6)',
              fields: [
                {
                  name: 'Version',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '3',
                  description: 'OSPF protocol version number (3 for OSPFv3).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '1 (Hello)',
                  description: 'OSPFv3 packet type: 1=Hello, 2=DBD, 3=LSR, 4=LSU, 5=LSAck.',
                  colorTone: 'blue',
                },
                {
                  name: 'Packet Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '40',
                  description: 'Total length in bytes of the OSPFv3 packet including this 16-byte header, excluding any RFC 7166 authentication trailer.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Router ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '10.255.0.1',
                  description: '32-bit OSPF Router ID of the sending router. Mandatory even on pure IPv6-only routers.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Area ID',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0.0.0.0',
                  description: '32-bit identifier of the area on which the packet is transmitted.',
                  colorTone: 'amber',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 12–13',
                  valueExample: '0x8C41',
                  description: 'Standard IPv6 checksum computed over the OSPFv3 packet prepended with the IPv6 pseudo-header (source/dest IPv6, length, Next Header 89). Set to 0x0000 and omitted when an RFC 7166 Authentication Trailer is active.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Instance ID',
                  bits: '8 bits',
                  offset: 'Byte 14',
                  valueExample: '0 (IPv6) / 64 (IPv4)',
                  description: 'Permits multiple independent OSPFv3 instances or address families per link. RFC 5838 assigns 0–31 to IPv6 unicast and 64–95 to IPv4 unicast; neighbors must match Instance ID.',
                  colorTone: 'violet',
                },
                {
                  name: 'Reserved (0)',
                  bits: '8 bits',
                  offset: 'Byte 15',
                  valueExample: '0x00',
                  description: 'Reserved octet set to 0 on transmission and ignored on receipt.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          keyTakeaways: [
            'OSPFv3 uses a `16`-byte header over IPv6 Next Header `89`, sourcing from `FE80::` link-local addresses to `FF02::5` / `FF02::6`.',
            '`Instance ID` (`Byte 14`) separates multiple OSPFv3 processes and address families on a shared link (`0` for IPv6, `64` for IPv4).',
            'Every OSPFv3 router requires a 32-bit `Router ID`, and the checksum covers an IPv6 pseudo-header.',
          ],
        },
        {
          id: 'ospf-advanced-s7-l2',
          heading: 'OSPFv3 Hello Packet & Link-Local Adjacency',
          summary: 'Inspect the OSPFv3 Hello body where Interface ID and 24-bit Options replace OSPFv2’s Network Mask.',
          content: [
            'Because OSPFv3 exchanges packets over link-local IPv6 addresses (`FE80::`) and allows neighbors on different global prefixes to share a physical segment, the OSPFv3 Hello packet removes the `Network Mask` field entirely. Neighbors no longer need matching global IPv6 subnets to form an adjacency.',
            'In place of `Network Mask`, bytes `0–3` carry a 32-bit `Interface ID` locally assigned by the sending router, and the `Options` field expands from `8` bits to `24` bits (`Bytes 5–7`) containing `V6`, `E`, `N`, `R`, `DC`, `AF`, and `AT` capability flags. Likewise, `Designated Router` and `Backup Designated Router` now hold 32-bit Router IDs rather than interface IP addresses.',
          ],
          headerDiagrams: [
            {
              id: 'ospfv3-hello-body',
              title: 'OSPFv3 Hello Packet Body',
              subtitle: 'Link-local Hello payload carrying Interface ID, 24-bit Options, and RID-based DR/BDR fields (RFC 5340 Appendix A.3.2)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 89, Hop Limit 1, dst FF02::5)',
                'OSPFv3 Common Header (16 B)',
                'OSPFv3 Hello Body',
              ],
              totalOverheadBytes: '20 bytes fixed + 4 bytes per neighbor RID',
              fields: [
                {
                  name: 'Interface ID',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '3',
                  description: 'Locally unique 32-bit interface index assigned by the sending router; replaces OSPFv2 Network Mask and binds Type 1/2 topology links.',
                  colorTone: 'blue',
                },
                {
                  name: 'Rtr Pri',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '1',
                  description: '8-bit DR/BDR election priority (0–255, default 1); 0 excludes the router from DR/BDR candidacy.',
                  colorTone: 'violet',
                },
                {
                  name: 'Options',
                  bits: '24 bits',
                  offset: 'Bytes 5–7',
                  valueExample: '0x000013 (or 0x000113 AF)',
                  description: '24-bit capability mask: V6 (0x000001), E (0x000002), MC (0x000004), N (0x000008), R (0x000010 forwarding router), DC (0x000020), AF (0x000100 RFC 5838 multi-AF), AT (0x000400 RFC 7166 trailer).',
                  colorTone: 'amber',
                },
                {
                  name: 'HelloInterval',
                  bits: '16 bits',
                  offset: 'Bytes 8–9',
                  valueExample: '10',
                  description: 'Seconds between Hello packets; must match between neighbors.',
                  colorTone: 'emerald',
                },
                {
                  name: 'RouterDeadInterval',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '40',
                  description: 'Seconds before declaring an unresponsive neighbor down; must match between neighbors.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Designated Router ID',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '10.255.0.2',
                  description: '32-bit Router ID (not IP address) of the segment DR, or 0.0.0.0 if none elected.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Backup Designated Router ID',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '10.255.0.1',
                  description: '32-bit Router ID of the segment BDR, or 0.0.0.0 if none elected.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Neighbor IDs',
                  bits: 'Variable (32 bits each)',
                  offset: 'Bytes 20+',
                  valueExample: '10.255.0.2',
                  description: '32-bit Router IDs of peers heard on this link within RouterDeadInterval.',
                  colorTone: 'blue',
                },
              ],
            },
          ],
          keyTakeaways: [
            'OSPFv3 Hello drops `Network Mask` and starts with the sender’s 32-bit `Interface ID`.',
            'The `DR` and `BDR` fields inside OSPFv3 Hellos hold 32-bit Router IDs rather than IP addresses.',
            'The 24-bit `Options` field adds `V6`, `R`, `AF` (`0x000100`), and `AT` (`0x000400`) flags alongside `E` and `N`.',
          ],
        },
        {
          id: 'ospf-advanced-s7-l3',
          heading: 'OSPFv3 LSA Function Codes & Prefix Decoupling',
          summary: 'Decode OSPFv3’s 16-bit LS Type scoping bits and see how Type 8 Link and Type 9 Intra-Area-Prefix LSAs separate prefixes from topology.',
          content: [
            'OSPFv3 cleanly separates topology from addressing. Type `0x2001` Router LSAs and Type `0x2002` Network LSAs carry zero IP prefixes; they describe only Router IDs and `Interface ID` links. Because IP prefixes live separately in Type `0x0008` Link LSAs and Type `0x2009` Intra-Area-Prefix LSAs, adding or changing a subnet prefix no longer triggers full SPF recalculation.',
            'In the 20-byte OSPFv3 LSA Header, the 8-bit `Options` byte is removed (relocated inside individual LSA bodies as 24 bits) and `LS Type` expands to `16` bits (`U | S2 | S1 | Function Code`). Bits `S2:S1` encode flooding scope directly (`00` link-local `0x0000`, `01` area `0x2000`, `10` AS-wide `0x4000`), while `U` specifies whether an unknown LSA should still be flooded across that scope (`U=1`) or treated as link-local (`U=0`). Configuring `prefix-suppression` under `router ospfv3` (or `router ospf`) omits non-passive transit interface prefixes from `0x0008`/`0x2009` LSAs (and OSPFv2 Type 1 stub links) while keeping loopbacks and passive interfaces.',
          ],
          headerDiagrams: [
            {
              id: 'ospfv3-lsa-header',
              title: 'OSPFv3 Common LSA Header (20 Bytes)',
              subtitle: 'Header with 16-bit scoped LS Type (U | S2 | S1 | Function Code) and no Options byte (RFC 5340 Appendix A.4.2)',
              encapsulationStack: [
                'IPv6 (Next Header 89)',
                'OSPFv3 Common Header (16 B)',
                'LSU Count (4 B)',
                'OSPFv3 LSA Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes per OSPFv3 LSA header',
              fields: [
                {
                  name: 'LS Age',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '18',
                  description: 'Seconds since origination (0–3600); 0x8000 bit marks DoNotAge; 3600 triggers MaxAge flushing.',
                  colorTone: 'zinc',
                },
                {
                  name: 'LS Type: U-Bit',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 0 (0x8000)',
                  valueExample: '0',
                  description: 'Unrecognized LSA handling: 0 treats unknown LSA function codes as link-local scope; 1 floods them according to S2:S1.',
                  colorTone: 'rose',
                },
                {
                  name: 'LS Type: S2-S1 Scope',
                  bits: '2 bits',
                  offset: 'Byte 2, bits 1–2 (0x6000)',
                  valueExample: '01 (Area 0x2000)',
                  description: 'Flooding scope encoded in wire header: 00=Link-local (0x0000), 01=Area (0x2000), 10=AS-wide (0x4000), 11=Reserved.',
                  colorTone: 'amber',
                },
                {
                  name: 'LS Type: Function Code',
                  bits: '13 bits',
                  offset: 'Bytes 2–3 (low 13 bits)',
                  valueExample: '1 (Router 0x2001)',
                  description: 'LSA type code: 1=Router, 2=Network, 3=Inter-Area-Prefix, 4=Inter-Area-Router, 5=AS-External, 7=NSSA, 8=Link, 9=Intra-Area-Prefix.',
                  colorTone: 'blue',
                },
                {
                  name: 'Link State ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0.0.0.1',
                  description: 'Disambiguating 32-bit identifier when a router originates multiple LSAs of the same type (e.g., Interface ID for Link LSAs).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Advertising Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '10.255.0.1',
                  description: '32-bit Router ID of the originating OSPFv3 router.',
                  colorTone: 'emerald',
                },
                {
                  name: 'LS Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0x80000004',
                  description: 'Signed 32-bit sequence number starting at 0x80000001.',
                  colorTone: 'violet',
                },
                {
                  name: 'LS Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0x4E1B',
                  description: 'Fletcher checksum over the LSA excluding LS Age.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '40',
                  description: 'Total length in bytes of the OSPFv3 LSA including this 20-byte header.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Hex Code', 'OSPFv3 LSA Name', 'Scope', 'Originator & Purpose'],
            rows: [
              ['`0x2001`', 'Router LSA', 'Area', 'Every router; lists `Interface ID` links and metrics without IP prefixes'],
              ['`0x2002`', 'Network LSA', 'Area', 'DR; lists attached Router IDs on multi-access segments without IP prefixes'],
              ['`0x2003`', 'Inter-Area-Prefix LSA', 'Area', 'ABR; equivalent to OSPFv2 Type 3 inter-area prefix advertisement'],
              ['`0x2004`', 'Inter-Area-Router LSA', 'Area', 'ABR; equivalent to OSPFv2 Type 4 ASBR reachability advertisement'],
              ['`0x4005`', 'AS-External LSA', 'AS-wide', 'ASBR; floods external prefixes across all non-stub areas'],
              ['`0x2007`', 'NSSA LSA', 'Area', 'NSSA ASBR; carries external prefixes locally within an NSSA'],
              ['`0x0008`', 'Link LSA', 'Link-local', 'Every router per link; advertises link-local `FE80::` next-hop and interface prefixes to peers on that link'],
              ['`0x2009`', 'Intra-Area-Prefix LSA', 'Area', 'Every router (and DR for transit prefixes); advertises intra-area stub and transit IP prefixes'],
            ],
          },
          keyTakeaways: [
            'OSPFv3 embeds flooding scope (`0x0000` link, `0x2000` area, `0x4000` AS) inside the 16-bit `LS Type` field.',
            'Type `0x0008` Link LSAs never leave the local segment and provide neighbors with the interface’s `FE80::` address and prefixes.',
            'Type `0x2009` Intra-Area-Prefix LSAs carry area prefixes separately from Type `0x2001`/`0x2002` topology graphs.',
          ],
        },
        {
          id: 'ospf-advanced-s7-l4',
          heading: 'OSPFv3 Address Families (RFC 5838) & Authentication (IPsec / RFC 7166)',
          summary: 'Deploy unified dual-stack OSPFv3 Address Families over link-local transport and secure packets with IPsec or HMAC trailers.',
          content: [
            'Legacy `ipv6 router ospf <pid>` (RFC 5340) routes IPv6 only. Modern Cisco IOS-XE uses unified `router ospfv3 <pid>` (RFC 5838) with `address-family ipv4 unicast` and `address-family ipv6 unicast`, enabled on interfaces via `ospfv3 <pid> {ipv4 | ipv6} area <id>`.',
            'Even when running only the IPv4 address family (`ospfv3 1 ipv4 area 0`), every OSPFv3 packet still travels inside IPv6 `FE80::` link-local packets (`Instance ID 64` and `AF` bit `0x000100` set). Therefore, every participating interface must have `ipv6 enable` (or an IPv6 address) configured, and the process still needs a 32-bit `router-id`.',
            'For security, OSPFv3 supports RFC 4552 IPsec transport authentication (`area <id> authentication ipsec spi <spi> {md5 | sha1} <key>` under `router ospfv3` or `ospfv3 authentication ipsec spi ...` on an interface, supporting `MD5` and `SHA-1` hashes) or the modern RFC 7166 Authentication Trailer (`area <id> authentication key-chain <name>` in AF mode or interface `ospfv3 <pid> {ipv4 | ipv6} authentication key-chain <name>`, supporting `HMAC-SHA-1`, `HMAC-SHA-256`, `HMAC-SHA-384`, and `HMAC-SHA-512` via key chains, while cleartext and DES are unsupported).',
          ],
          headerDiagrams: [
            {
              id: 'ospfv3-auth-trailer',
              title: 'OSPFv3 Authentication Trailer (RFC 7166)',
              subtitle: 'Appended after the OSPFv3 payload (excluded from Packet Length) when AT-bit (0x000400) is set',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 89)',
                'OSPFv3 Common Header (16 B) + Payload',
                'OSPFv3 Authentication Trailer (RFC 7166)',
              ],
              totalOverheadBytes: '16 bytes fixed + HMAC digest (e.g., 32 B for HMAC-SHA-256 = 48 B)',
              fields: [
                {
                  name: 'Authentication Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '1 (HMAC Cryptographic)',
                  description: 'Identifies the trailer authentication mechanism (1 = HMAC cryptographic authentication; 0 = Reserved).',
                  colorTone: 'blue',
                },
                {
                  name: 'Auth Data Len',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '48',
                  description: 'Total length in octets of the complete Authentication Trailer including this 16-byte header and the appended digest.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x0000',
                  description: 'Reserved field set to zero on transmission.',
                  colorTone: 'zinc',
                },
                {
                  name: 'SA ID (Key ID)',
                  bits: '16 bits',
                  offset: 'Bytes 6–7',
                  valueExample: '1',
                  description: 'Security Association Identifier matching the local key-chain Key ID and HMAC algorithm on both neighbors.',
                  colorTone: 'violet',
                },
                {
                  name: 'Cryptographic Sequence Number',
                  bits: '64 bits',
                  offset: 'Bytes 8–15',
                  valueExample: '0x000000000000014A',
                  description: '64-bit monotonically increasing replay-protection sequence counter (High 32 bits + Low 32 bits) tracked per neighbor and packet type.',
                  colorTone: 'amber',
                },
                {
                  name: 'Authentication Data',
                  bits: 'Variable (e.g., 256 bits)',
                  offset: 'Bytes 16+',
                  valueExample: 'HMAC-SHA-256 Digest (32 B)',
                  description: 'Cryptographic HMAC digest computed across the OSPFv3 packet and Authentication Trailer (with OSPFv3 Checksum zeroed and Authentication Data initialized to Apad containing the IPv6 source address) using the protocol-specific key derived from the key-chain secret.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'IPv6 Link-Local Required for OSPFv3 IPv4 Address Family',
            body: 'Enabling `ospfv3 1 ipv4 area 0` without `ipv6 enable` (or an IPv6 address) on the interface causes OSPFv3 to remain inactive on that link because all OSPFv3 packets require `FE80::` link-local IPv6 transport.',
          },
          keyTakeaways: [
            'Modern Cisco IOS-XE OSPFv3 uses `router ospfv3 <pid>` with `address-family ipv4` / `ipv6` unicast.',
            'OSPFv3 IPv4 AF carries IPv4 prefixes inside IPv6 `FE80::` packets (`Instance ID 64`), requiring `ipv6 enable` on interfaces.',
            'OSPFv3 supports `MD5`/`SHA-1` via IPsec SAs and `HMAC-SHA` (`hmac-sha-256`) via RFC 7166 Authentication Trailers; cleartext is unsupported.',
          ],
        },
      ],
      keyTakeaways: [
        'OSPFv3 (`16`-byte header, `Instance ID`) runs over `FE80::` link-local IPv6 transport and drops `Network Mask` from Hellos.',
        'LSA function codes encode flooding scope (`0x0008` Link, `0x2009` Intra-Area-Prefix), decoupling prefixes from Type `0x2001`/`0x2002` topology.',
        '`router ospfv3` Address Families route both IPv4 (`Instance ID 64`) and IPv6 (`Instance ID 0`), secured via IPsec or RFC 7166 HMAC trailers.',
      ],
    },
    {
      id: 'ospf-advanced-s8',
      heading: 'Troubleshooting & Failure Modes',
      summary: 'Diagnose stuck neighbor states, network-type mismatches, duplicate Router IDs, unreachable Forwarding Addresses, VRF-Lite DN-bit drops, area flag mismatches, and filtering faults.',
      content: [
        'Effective OSPF troubleshooting isolates faults at the exact protocol layer where they occur: Hello parameter validation, DBD/LSR/LSU synchronization, SPF graph matching, or LSDB-to-RIB filtering. This final part maps every stuck neighbor state and silent RIB failure back to the packet and LSA mechanisms covered in Parts 1–7.',
      ],
      lessons: [
        {
          id: 'ospf-advanced-s8-l1',
          heading: 'Stuck Neighbor States (Init, 2-Way, ExStart/Exchange, Loading)',
          summary: 'Pinpoint why an OSPF adjacency stops at Down, Init, 2-Way, ExStart/Exchange, or Loading.',
          content: [
            'When `show ip ospf neighbor` (or `show ospfv3 neighbor`) fails to show `FULL`, the neighbor state identifies the exact packet exchange that failed. Empty neighbor tables (`Down`) mean incoming Hellos fail `Common Header` or `Hello Body` checks (`Area ID`, authentication, Hello/Dead timers, subnet mask on multi-access links, or `E`/`N` Options bits — see Part 2).',
            '`Init` indicates asymmetric Hello delivery (inbound ACL blocking `224.0.0.5`, L2 multicast drop, or one-sided NBMA `neighbor`). `2-Way` is normal between `DROTHER`s, or signals every router has `Priority 0` (Part 3). `ExStart` or `Exchange` stalls come from `Interface MTU` mismatches or duplicate Router IDs between peers (Part 4). `Loading` stalls indicate retransmitted `LSR`/`LSU` failures or oversized `LSU` packets dropped by physical MTU.',
          ],
          comparisonTable: {
            headers: ['Observed State', 'Primary Root Causes', 'Verification Command', 'Remediation'],
            rows: [
              ['No neighbor / `Down`', 'Mismatched `Area ID`, auth, Hello/Dead timers, mask (multi-access), `E`/`N` bits, or `passive-interface`', '`debug ip ospf adj` / `show ip ospf interface`', 'Align Hello/header parameters and disable `passive-interface` if peer expected'],
              ['Stuck in `Init`', 'One-way Hello (ACL/CoPP blocking `224.0.0.5` or IP `89`, L2 switch drop, missing NBMA `neighbor`)', '`show access-lists` / `show ip ospf interface`', 'Permit IP Protocol `89` and multicast `224.0.0.5`/`.6` inbound on both ends'],
              ['Stuck in `2-Way`', 'Normal between `DROTHER` peers; fault only if all routers on segment have `ip ospf priority 0`', '`show ip ospf interface` (Priority)', 'Normal for `DROTHER`s; set non-zero `ip ospf priority` on intended DR/BDR'],
              ['Stuck in `ExStart` / `Exchange`', '`DBD` `Interface MTU` mismatch (lower-MTU side stuck in `ExStart`, peer in `Exchange`) or duplicate RID on link', '`show interface` (MTU) / `show ip ospf`', 'Match `ip mtu` on both interfaces (or `ip ospf mtu-ignore` temporarily); ensure unique RIDs'],
              ['Stuck in `Loading`', 'Corrupt LSAs, `LSR` retransmission loop, or large `LSU` packets dropped by mismatched data-plane MTU', '`show ip ospf neighbor detail` / `debug ip ospf adj`', 'Fix physical/L2 path MTU (`mtu` / `ip mtu`) and verify clean link errors'],
            ],
          },
          keyTakeaways: [
            'No neighbor entry points to Common Header or Hello parameter mismatches (`Area ID`, timers, mask, auth, `E`/`N` bits).',
            '`Init` means one-way Hellos; `2-Way` is healthy between `DROTHER`s unless every router uses `Priority 0`.',
            '`ExStart`/`Exchange` loops almost always indicate an `Interface MTU` mismatch or duplicate Router ID.',
          ],
        },
        {
          id: 'ospf-advanced-s8-l2',
          heading: 'LSDB-to-RIB Failures: Network-Type, FA, DN-Bit & Filtering',
          summary: 'Resolve silent route-installation failures where adjacencies are FULL and LSAs exist in the LSDB.',
          content: [
            'Reaching `FULL` adjacency does not guarantee routes enter the RIB. If one interface uses `Broadcast` (`10s`/`40s`) and its neighbor uses `Point-to-Point` (`10s`/`40s`), both reach `FULL` because timers match—yet SPF installs zero routes because one builds a Type 2 pseudonode while the other expects a Type 1 neighbor link (Parts 3 and 5).',
            'Similarly, external Type 5 or translated Type 7 LSAs stay trapped in the LSDB when their non-zero `Forwarding Address` lacks an `O` or `O IA` OSPF route (Parts 5 and 6). In VRF-Lite deployments (`router ospf <pid> vrf <name>`), CE routers drop received Type 3/5/7 LSAs whose `DN` bit (`0x80`, Part 5) is set by an upstream PE router unless `capability vrf-lite` is configured under the VRF OSPF process.',
            'Finally, verify area-border and local filtering: `area <id> filter-list` and `area range ... not-advertise` remove prefixes from downstream area LSDBs, while `distribute-list ... in` suppresses local RIB installation while leaving the LSDB intact (Part 6). For RFC 5838 OSPFv3 IPv4 Address Families, ensure `ipv6 enable`, matching `Instance ID` (`Byte 14`), and an explicit 32-bit `router-id` are present on every participating link and router (Part 7).',
          ],
          callout: {
            type: 'best-practice',
            title: 'Three-Command OSPF Isolation Workflow',
            body: 'Verify local link settings with `show ip ospf interface`, confirm neighbor state and DR/BDR roles with `show ip ospf neighbor`, and inspect `show ip ospf database` plus `show ip ospf rib` to separate LSDB absence from SPF/FA/DN-bit rejection.',
          },
          keyTakeaways: [
            'Aligned-timer `Broadcast` vs `Point-to-Point` mismatches reach `FULL` yet fail SPF and install zero routes.',
            'Non-zero `Forwarding Address` entries require an OSPF `O` or `O IA` route to the FA (or `suppress-fa` on the NSSA ABR).',
            'VRF-Lite routers require `capability vrf-lite` to install LSAs arriving with the `DN` bit set.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'MTU Mismatch Stall in ExStart / Exchange',
          triggerCondition: 'Router A has `ip mtu 1500` while Switch B SVI has `system mtu 9198` (or subinterface vs physical MTU differs).',
          behavior:
            'After reaching `2-Way` (see Part 4), Router B accepts A’s `1500`-byte `DBD` and enters `EXCHANGE`, while Router A drops B’s `9198`-byte `DBD` and stalls in `EXSTART` retransmitting every `5` seconds.',
          remediation:
            'Match `ip mtu` on both interfaces (preferred so large `LSU` and `DF=1` packets succeed) or apply `ip ospf mtu-ignore` temporarily.',
          relatedProtocol: 'OSPF DBD (Part 4)',
        },
        {
          title: 'Broadcast vs. Point-to-Point Network-Type Mismatch',
          triggerCondition: 'One side uses default `Broadcast` (`10s`/`40s`) and the peer configures `ip ospf network point-to-point` (`10s`/`40s`).',
          behavior:
            'Timers match so adjacency reaches `FULL`, yet SPF fails to match a Type 2 Network LSA against a Type 1 router link (see Parts 3 and 5) and installs zero OSPF routes into the RIB.',
          remediation:
            'Run `show ip ospf interface` on both ends and standardize both sides to `point-to-point` or `broadcast`.',
          relatedProtocol: 'OSPF SPF (Parts 3 & 5)',
        },
        {
          title: 'Non-Zero Forwarding Address (FA) Unreachable in OSPF',
          triggerCondition: 'NSSA ABR translates Type 7 into Type 5 with `FA = 10.0.34.4`, and `area 20 range ... not-advertise` or filtering blocks `10.0.34.0/30`.',
          behavior:
            'Area 0 routers store the Type 5 LSA in `show ip ospf database external` (see Part 5), yet omit the prefix from `show ip route` because `10.0.34.4` has no `O` or `O IA` OSPF route.',
          remediation:
            'Advertise the FA subnet into Area 0 without `not-advertise` or configure `area 20 nssa translate type7 suppress-fa` on the ABR.',
          relatedProtocol: 'OSPF Type 5/7 FA (Parts 5 & 6)',
        },
        {
          title: 'VRF-Lite DN-Bit Loop Check Drops Upstream LSAs',
          triggerCondition: 'A VRF-Lite CE router running `router ospf 10 vrf CORP` receives Type 3, 5, or 7 LSAs with the `DN` bit (`0x80`) set from an upstream hub or PE.',
          behavior:
            'Per RFC 4576 (see Part 5), a VRF OSPF process treats `DN`-bit LSAs as potential MPLS VPN PE-CE routing loops: the LSAs appear in `show ip ospf database`, yet zero prefixes enter the `CORP` VRF RIB.',
          remediation:
            'Configure `capability vrf-lite` under `router ospf 10 vrf CORP` on the VRF-Lite router so it disables the PE `DN`-bit and domain-tag loop checks.',
          relatedProtocol: 'OSPF VRF-Lite (Part 5)',
        },
        {
          title: 'Duplicate Router ID Across Non-Adjacent Routers',
          triggerCondition: 'Two routers inside the same area share the same loopback IP or manual `router-id`.',
          behavior:
            'Each router treats the other’s Type 1 Router LSA (see Parts 1 and 5) as a conflicting self-originated LSA and immediately floods a higher `LS Sequence Number` every `5` seconds (`MinLSInterval`), causing continuous route flapping.',
          remediation:
            'Assign globally unique `router-id` values under every `router ospf` / `router ospfv3` process and run `clear ip ospf process`.',
          relatedProtocol: 'OSPF Type 1 LSA (Parts 1 & 5)',
        },
        {
          title: 'Area-Type Flag Mismatch (E-Bit / N-Bit)',
          triggerCondition: 'One neighbor configures `area 20 stub` (`E=0, N=0`) while the peer uses standard (`E=1`) or `area 20 nssa` (`E=0, N=1`).',
          behavior:
            'Hello `Options` mismatch (see Parts 2 and 6) causes both neighbors to drop incoming Hellos silently before `Init` and never form an adjacency.',
          remediation:
            'Match `stub` or `nssa` area type consistently across every router inside the area.',
          relatedProtocol: 'OSPF Hello Options (Parts 2 & 6)',
        },
        {
          title: 'Asymmetric Local Filtering via distribute-list in',
          triggerCondition: 'A transit router applies `distribute-list <acl | prefix> in` under `router ospf` to block a remote prefix locally.',
          behavior:
            'Because `distribute-list in` filters only the local LSDB-to-RIB step (see Part 6), the router keeps the LSA in its LSDB and continues flooding it downstream, creating traffic blackholes when downstream routers forward packets toward it.',
          remediation:
            'Filter inter-area prefixes at ABR boundaries with `area <id> filter-list` or `area <id> range ... not-advertise` rather than local `distribute-list in`.',
          relatedProtocol: 'OSPF Inter-Area Filtering (Part 6)',
        },
      ],
      keyTakeaways: [
        'Use neighbor state (`Down`, `Init`, `2-Way`, `ExStart`/`Exchange`, `Loading`) to isolate Hello checks, MTU, or RID collisions immediately.',
        'Check network-type symmetry, `Forwarding Address` reachability, `DN` bit (`capability vrf-lite`), and ABR/local filtering when `FULL` peers lack RIB routes.',
        'Verify `ipv6 enable` and explicit 32-bit `router-id` values whenever deploying RFC 5838 OSPFv3 IPv4 Address Families.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-ospf-nssa-totally',
      title: 'OSPF Totally NSSA, Point-to-Point & SHA/MD5 Auth',
      mode: 'Router Config',
      syntax: 'area <id> nssa no-summary / area <id> nssa translate type7 suppress-fa',
      purpose:
        'Block Type 3/4/5 LSAs into Area 20 while translating local Type 7 LSAs into Area 0 Type 5 LSAs.',
      exampleConfig: `router ospf 1
 router-id 10.255.0.1
 area 20 nssa no-summary
 area 20 nssa translate type7 suppress-fa
!
interface GigabitEthernet0/2
 ip ospf network point-to-point
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 OspfCoreKey`,
      sampleOutput: `R1# show ip ospf database nssa-external
          OSPF Router with ID (10.255.0.1) (Process ID 1)
              Type-7 AS External Link States (Area 20)
LS age: 18
Options: (No TOS-capability, Type 7/5 translation, DC, P-bit set)
LS Type: AS External Link
Link State ID: 172.16.99.0 (External Network Number)
Advertising Router: 10.255.0.4
Forward Address: 10.0.34.4`,
      annotations: [
        {
          token: 'area 20 nssa no-summary',
          explanation: 'Applied on the ABR to inject a single Type 3 default route and drop Type 3/4/5 LSAs.',
        },
        {
          token: 'suppress-fa',
          explanation: 'Forces the Type 7->5 ABR to set FA=0.0.0.0 in the resulting Type 5 LSA when NSSA transit subnets are suppressed.',
        },
        {
          token: 'Forward Address: 10.0.34.4',
          explanation: 'Non-zero FA requires an OSPF RIB path to 10.0.34.4 unless suppress-fa is active.',
        },
      ],
    },
    {
      id: 'cmd-ospfv3-af',
      title: 'OSPFv3 Dual-Stack Address Family (RFC 5838)',
      mode: 'Router Config',
      syntax: 'router ospfv3 <pid> -> address-family {ipv4 | ipv6} unicast',
      purpose:
        'Run unified OSPFv3 for both IPv4 and IPv6 routing over IPv6 link-local adjacencies.',
      exampleConfig: `interface GigabitEthernet0/1
 ip address 10.0.12.1 255.255.255.252
 ipv6 address 2001:db8:12::1/64
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
!
router ospfv3 1
 router-id 10.255.0.1
 !
 address-family ipv4 unicast
 exit-address-family
 !
 address-family ipv6 unicast
 exit-address-family`,
      sampleOutput: `R1# show ospfv3 neighbor
OSPFv3 1 address-family ipv4 (router-id 10.255.0.1)
Neighbor ID     Pri   State           Dead Time   Interface ID    Interface
10.255.0.2        1   FULL/DR         00:00:34    3               GigabitEthernet0/1
OSPFv3 1 address-family ipv6 (router-id 10.255.0.1)
Neighbor ID     Pri   State           Dead Time   Interface ID    Interface
10.255.0.2        1   FULL/DR         00:00:34    3               GigabitEthernet0/1`,
      annotations: [
        {
          token: 'ospfv3 1 ipv4 area 0',
          explanation: 'Enables OSPFv3 IPv4 AF on an interface that also carries an IPv6 link-local address.',
        },
        {
          token: 'router-id 10.255.0.1',
          explanation: 'Mandatory 32-bit RID required by OSPFv3.',
        },
      ],
    },
    {
      id: 'cmd-ospf-virtual-link',
      title: 'OSPF Virtual Link Across Authenticated Transit Area',
      mode: 'Router Config',
      syntax: 'area <transit-area-id> virtual-link <peer-rid> [authentication ...]',
      purpose:
        'Bridge a discontiguous Area 0 across a standard non-stub transit area while preserving Area 0 authentication.',
      exampleConfig: `router ospf 1
 router-id 10.255.0.2
 area 0 authentication message-digest
 area 10 virtual-link 10.255.0.1 message-digest-key 1 md5 Area0Secret`,
      sampleOutput: `R2# show ip ospf virtual-links
Virtual Link OSPF_VL0 to router 10.255.0.1 is up
Run as demand circuit
Transit area 10, via interface GigabitEthernet0/1
Hello due in 00:00:06; Simple/MD5 authentication enabled`,
      annotations: [
        {
          token: '10.255.0.1',
          explanation: 'Must be the peer ABR’s OSPF Router ID, never its interface IP.',
        },
        {
          token: 'Transit area 10',
          explanation: 'Cannot be a Stub, Totally Stubby, or NSSA area.',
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
        'Redistributing into an NSSA creates Type 7 LSAs; ABR translation sets a non-zero Forwarding Address that must remain reachable.',
      examScenario:
        'An external route sits in the OSPF LSDB with FA=10.0.34.4 but fails to install in the RIB because 10.0.34.0/30 was filtered.',
    },
    {
      targetTopicId: 'route-summarization',
      targetTitle: 'Route Summarization',
      relationship: 'interacts-with',
      explanation:
        'ABRs use area range for Type 3 aggregation and summary-address for Type 7->5 translation.',
      examScenario:
        'Aggregate Area 10 prefixes on the ABR without accidentally suppressing an NSSA Forwarding Address subnet.',
    },
    {
      targetTopicId: 'mpls-l3vpn',
      targetTitle: 'MPLS Layer 3 VPN & MP-BGP',
      relationship: 'interacts-with',
      explanation:
        'MPLS L3VPN superbackbone uses the DN-bit and sham-links to preserve intra-area OSPF preferences over customer backdoor links.',
      examScenario:
        'Fix a customer backdoor link beating the MPLS core by deploying an OSPF sham-link between PE VRF loopbacks.',
    },
  ],
  labGuide: {
    title: 'Multi-Area OSPF: Stranded Area 30 Virtual-Link, Totally Stubby & Totally NSSA',
    estimatedMinutes: 50,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-l3-core',
    objectives: [
      'Bring up a six-router multi-area OSPF domain and verify why discontiguous Area 30 is unreachable without an Area 0 interface on R2-ABR1.',
      'Convert Area 40 to Totally Stubby and Area 20 to Totally NSSA while keeping Transit Area 10 as a standard non-stub area.',
      'Extend Area 0 across Transit Area 10 with a Virtual-Link (R2-ABR1 ↔ R3-ABR2) to restore inter-area reachability for Area 30.',
      'Redistribute external prefixes in Totally NSSA Area 20 and verify Type 7→5 translation, Forwarding Address resolution, and stub shielding.',
    ],
    devices: [
      { name: 'R1-Remote', role: 'Area 30 Discontiguous Branch', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.30.12.1/30)', 'Lo30 (10.30.30.1/24)'] },
      { name: 'R2-ABR1', role: 'Area 30 / Area 10 Border (VL Peer)', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.30.12.2/30)', 'Gi2 (10.10.23.1/30)'] },
      { name: 'R3-ABR2', role: 'Area 10 / Area 0 / Area 40 ABR', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.10.23.2/30)', 'Gi2 (10.0.34.1/30)', 'Gi3 (10.40.36.1/30)'] },
      { name: 'R6-Stub', role: 'Area 40 Totally Stubby Campus', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.40.36.2/30)', 'Lo40 (10.40.40.1/24)'] },
      { name: 'R4-ABR3', role: 'Area 0 / Area 20 ABR (7→5 Translator)', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.34.2/30)', 'Gi2 (10.20.45.1/30)'] },
      { name: 'R5-ASBR', role: 'Area 20 Totally NSSA ASBR', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.20.45.2/30)', 'Lo50 (192.168.200.1/24)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Build Multi-Area OSPF & Observe Stranded Area 30',
        instruction:
          'Configure OSPF Process 1 with point-to-point links across Area 0, Transit Area 10, Area 20, Area 40, and discontiguous Area 30. Verify R2-ABR1 does not become an ABR and 10.30.30.0/24 is absent on R4-ABR3.',
        verificationCommand: 'show ip route ospf',
        expectedResult: 'Area 40 (10.40.40.0/24) is reachable across Area 0, while stranded Area 30 (10.30.30.0/24) is missing.',
      },
      {
        stepNumber: 2,
        title: 'Configure Totally Stubby Area 40 & Totally NSSA Area 20',
        instruction:
          'Configure area 40 stub no-summary on R3-ABR2 (area 40 stub on R6-Stub) and area 20 nssa no-summary on R4-ABR3 (area 20 nssa on R5-ASBR). Keep Transit Area 10 standard so it can carry the Virtual-Link.',
        cliHint: 'router ospf 1 -> area 40 stub no-summary / area 20 nssa no-summary',
        verificationCommand: 'show ip ospf database',
        expectedResult: 'R6-Stub holds only Area 40 Type-1 LSAs plus a single 0.0.0.0/0 Type-3 default route; Area 20 is active as NSSA.',
      },
      {
        stepNumber: 3,
        title: 'Rescue Area 30 via Virtual-Link Across Transit Area 10',
        instruction:
          'Configure area 10 virtual-link 10.255.7.3 on R2-ABR1 and area 10 virtual-link 10.255.7.2 on R3-ABR2 using peer Router IDs. Verify R2-ABR1 transitions to ABR status and advertises 10.30.30.0/24 into Area 0.',
        cliHint: 'router ospf 1 -> area 10 virtual-link <peer-router-id>',
        verificationCommand: 'show ip ospf virtual-links',
        expectedResult: 'Virtual Link OSPF_VL0 is UP/FULL and R4-ABR3 installs O IA 10.30.30.0/24.',
      },
      {
        stepNumber: 4,
        title: 'Inject External Routes in Totally NSSA & Verify Type 7→5',
        instruction:
          'Redistribute 192.168.200.0/24 on R5-ASBR as a Type-7 NSSA External LSA. Confirm R4-ABR3 translates it to Type-5 (FA 10.20.45.2) so R1-Remote installs O E2 192.168.200.0/24 while R6-Stub remains shielded with O*IA 0.0.0.0/0.',
        verificationCommand: 'show ip ospf database external 192.168.200.0',
        expectedResult: 'R1-Remote learns O E2 192.168.200.0/24 (FA 10.20.45.2); R6-Stub routes via O*IA 0.0.0.0/0 only.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'Virtual-Link OSPF_VL0 between R2-ABR1 and R3-ABR2 never comes up after configuring area 10 stub.',
        rootCause: 'RFC 2328 forbids running a Virtual-Link across a Stub, Totally Stubby, or NSSA transit area.',
        fix: 'Remove stub/nssa from Transit Area 10 so it remains a standard area capable of carrying Area 0 control traffic.',
      },
      {
        symptom: 'Type 5 LSA for 192.168.200.0/24 exists in R1-Remote’s LSDB, but R1-Remote never installs it into the RIB.',
        rootCause: 'The translated Type-5 LSA carries a non-zero Forwarding Address (10.20.45.2) that is not reachable via an OSPF intra-area/inter-area route.',
        fix: 'Ensure 10.20.45.0/30 is advertised in OSPF or configure area 20 nssa translate type7 suppress-fa on R4-ABR3.',
      },
    ],
  },
};
