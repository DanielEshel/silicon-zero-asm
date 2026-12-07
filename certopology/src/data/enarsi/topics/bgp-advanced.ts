import type { Topic } from '@/types/curriculum';

export const bgpAdvancedTopic: Topic = {
  id: 'bgp-advanced',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d1',
  blueprintCode: '1.8',
  title: 'BGP Path Selection & Scaling',
  subtitle: 'TCP 179 Framing, Session FSM, Path Attributes, 13-Step Best-Path Selection, Route Reflectors & Soft Reset',
  summary:
    'Master BGP-4 and Multiprotocol BGP from wire headers upward: eBGP/iBGP session setup and TCP 179 framing, Finite State Machine and OPEN/KEEPALIVE/NOTIFICATION/ROUTE-REFRESH messages, UPDATE TLV and Path Attributes, Cisco 13-step best-path selection and multipath, Route Reflectors, Confederations, next-hop-self, soft-reconfiguration, and systematic troubleshooting.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 85,
  protocolTags: ['BGP', 'Routing', 'Troubleshooting'],
  rfcReferences: ['RFC 4271', 'RFC 4456', 'RFC 2918', 'RFC 1997', 'RFC 4760', 'RFC 5065', 'RFC 4360', 'RFC 6793'],
  officialDocs: [
    {
      title: 'IP Routing: BGP Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_bgp/configuration/xe-17/irg-xe-17-book.html',
      note: 'Covers BGP Best-Path tuning, Route Reflectors, Peer Templates, Communities, and Soft Reset.',
    },
    {
      title: 'BGP Best Path Selection Algorithm (TechNote 13753)',
      source: 'Cisco TechNote',
      url: 'https://www.cisco.com/c/en/us/support/docs/ip/border-gateway-protocol-bgp/13753-25.html',
      note: 'Official reference for the sequential Cisco BGP tie-breaking algorithm and MED/RID edge cases.',
    },
    {
      title: 'RFC 4271 — A Border Gateway Protocol 4 (BGP-4)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4271',
      note: 'Defines TCP Port 179 transport, 19-byte common header, OPEN/UPDATE/NOTIFICATION/KEEPALIVE, and Path Attributes.',
    },
    {
      title: 'RFC 4456 — BGP Route Reflection: An Alternative to Full Mesh IBGP',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4456',
      note: 'Specifies ORIGINATOR_ID, CLUSTER_LIST loop prevention, and client/non-client reflection rules.',
    },
    {
      title: 'RFC 4760 — Multiprotocol Extensions for BGP-4',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4760',
      note: 'Defines Address Family capability negotiation, MP_REACH_NLRI (Type 14), and MP_UNREACH_NLRI (Type 15).',
    },
    {
      title: 'RFC 6793 — BGP Support for Four-Octet Autonomous System (AS) Number Space',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc6793',
      note: 'Specifies 32-bit ASNs, AS_TRANS (23456), and Capability Code 65.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Enterprise Edge / ASBR Router (IOS XE)',
      roleInDomain: 'Maintains eBGP sessions to dual ISPs and injects iBGP prefixes with next-hop-self.',
      protocolExchange:
        'Exchanges TCP Port 179 BGP messages; rewrites NEXT_HOP to Loopback0 on eBGP->iBGP advertisements and applies outbound AS_PATH prepend / MED.',
      failureImpact:
        'Omitting next-hop-self leaves external ISP /30 IPs as NEXT_HOP inside iBGP, leaving internal routes marked inaccessible (* without >).',
    },
    {
      equipmentType: 'iBGP Route Reflector (RR)',
      roleInDomain: 'Eliminates O(N^2) iBGP mesh by reflecting client routes across the AS.',
      protocolExchange:
        'Stamps ORIGINATOR_ID and prepends CLUSTER_ID to CLUSTER_LIST while preserving standard/extended communities via send-community both.',
      failureImpact:
        'Forgetting send-community strips traffic-engineering communities; peering two non-clients via the RR drops routes due to non-client-to-non-client prohibition.',
    },
    {
      equipmentType: 'Transit Edge Firewall / NAT Gateway',
      roleInDomain: 'Transports or peers on TCP Port 179 across DMZ / ISP handoffs.',
      protocolExchange:
        'Must permit bidirectional TCP Port 179 (including ephemeral high-port source to 179 destination) and BGP MD5/AO TCP option 19 if enabled.',
      failureImpact:
        'TCP sequence randomization or stateful inspection stripping TCP Option 19 breaks MD5-authenticated eBGP sessions in Active/Connect state.',
    },
    {
      equipmentType: 'Core L3 Switch / iBGP Client',
      roleInDomain: 'Consumes reflected iBGP routes and resolves BGP NEXT_HOP recursively via IGP.',
      protocolExchange:
        'Runs OSPF/EIGRP underlay to reach Loopback0 next-hops and evaluates Step 8 (lowest IGP metric to NEXT_HOP) for hot-potato routing.',
      failureImpact:
        'Equal-cost IGP paths to two different eBGP exit ASBRs with different BGP RIDs pick a single exit unless maximum-paths ibgp is enabled.',
    },
  ],
  prerequisites: ['ad-route-selection', 'loop-prevention'],
  relatedTopicIds: [
    'ad-route-selection',
    'loop-prevention',
    'route-redistribution',
    'route-summarization',
    'mpls-l3vpn',
  ],
  sections: [
    {
      id: 'bgp-advanced-s1',
      heading: 'BGP Fundamentals & TCP 179 Framing',
      summary: 'Explore BGP path-vector loop prevention, eBGP versus iBGP session rules, the 19-byte Common Header, and all five control message types.',
      content: [
        'Border Gateway Protocol version 4 (BGP-4, RFC 4271) is the inter-domain path-vector routing protocol connecting autonomous networks over TCP Port `179`. This part establishes the architectural foundations—how BGP prevents loops without sharing link-state graphs, distinguishes external and internal peerings, and frames every message on the wire.',
      ],
      lessons: [
        {
          id: 'bgp-advanced-s1-l1',
          heading: 'Path-Vector Architecture & Autonomous System Loop Control',
          summary: 'Understand how BGP exchanges policy-tagged prefix reachability across Autonomous Systems and transports multiple Address Families.',
          content: [
            'Unlike distance-vector IGPs (which advertise only scalar metrics) or link-state IGPs (which flood full area topology graphs), BGP advertises network prefixes tagged with an ordered `AS_PATH` list of traversed Autonomous System numbers (ASNs). This path-vector model lets independent administrative domains exchange policy-filtered reachability without exposing internal router topology.',
            'Whenever an external BGP (`eBGP`) router receives an `UPDATE` whose `AS_PATH` already contains its own local ASN, it immediately discards the advertisement to prevent inter-domain routing loops (Part 3). On Cisco IOS-XE, `eBGP` routes carry administrative distance `20`, `iBGP` routes carry `200`, and locally originated aggregate discard routes carry `200`.',
            'Through Multiprotocol BGP (`MP-BGP`, RFC 4760), a single `router bgp <asn>` peering session can negotiate multiple Address Families—such as `ipv4 unicast`, `ipv6 unicast`, and `vpnv4 unicast`—keeping per-protocol tables isolated over one TCP socket (Part 4). Modern BGP supports both 2-byte ASNs (`1`–`65535`, private `64512`–`65534`) and 4-byte ASNs (`65536`–`4294967295`, private `4200000000`–`4294967294`, RFC 6793).',
          ],
          callout: {
            type: 'rfc-note',
            title: '2-Byte AS_TRANS (23456) Compatibility',
            body: 'When a 4-byte ASN speaker peers with a legacy 2-byte router that omits Capability Code `65` (Part 2), it advertises `23456` (`AS_TRANS`) in its `OPEN` message and preserves full 32-bit hops via optional `AS4_PATH` attributes.',
          },
          keyTakeaways: [
            'BGP uses path-vector `AS_PATH` loop detection rather than link-state topology flooding.',
            'Cisco IOS-XE assigns administrative distance `20` to `eBGP` routes and `200` to `iBGP` routes.',
            '`MP-BGP` Address Families isolate IPv4, IPv6, VPNv4, and EVPN tables across a single TCP peering session.',
          ],
        },
        {
          id: 'bgp-advanced-s1-l2',
          heading: 'eBGP vs. iBGP Session Mechanics (TTL, Multihop & Update-Source)',
          summary: 'Contrast external and internal peering defaults, IP TTL enforcement, ebgp-multihop, GTSM, and update-source Loopback0.',
          content: [
            'BGP establishes either external (`eBGP`) sessions between different ASNs or internal (`iBGP`) sessions within the same ASN, both riding over TCP Port `179` (one peer connects from an ephemeral port above `1023` to destination `179`). Session classification controls IP `TTL` handling, `AS_PATH` and `NEXT_HOP` updates, and re-advertisement rules.',
            'Outbound `eBGP` packets default to IP `TTL = 1`, enforcing direct subnet adjacency so unintended multi-hop peerings cannot form. To peer `eBGP` across loopbacks or intermediate routers, configure `neighbor <ip> ebgp-multihop [ttl]` (defaulting to `255` when the hop count is omitted) or Generalized TTL Security (`ttl-security hops <n>`, RFC 5082), which sends `TTL 255` and drops inbound packets with `TTL < 255 - n`.',
            'Conversely, `iBGP` sessions default to `TTL = 255` because internal peers frequently sit multiple IGP hops apart. Because Cisco IOS-XE defaults the TCP source address to the egress interface toward the peer, loopback-to-loopback `iBGP` requires `neighbor <ip> update-source Loopback0` on both peers so TCP endpoints match each router’s `neighbor` configuration. For directly connected `eBGP` routers peering via loopbacks, either configure `ebgp-multihop 2` or add `neighbor <ip> disable-connected-check` to bypass the direct-subnet check while keeping `TTL = 1`.',
          ],
          comparisonTable: {
            headers: ['Property', 'eBGP (Different ASNs)', 'iBGP (Same ASN)'],
            rows: [
              ['Default IP `TTL`', '`1` (requires direct subnet unless overridden)', '`255` (multi-hop via IGP underlay)'],
              ['Multi-Hop Override', '`neighbor <ip> ebgp-multihop [ttl]` or `ttl-security hops <n>`', 'Native multi-hop without extra command'],
              ['Default Cisco AD', '`20`', '`200`'],
              ['Typical Peering Address', 'Directly connected subnet (or Loopback with multihop)', 'Loopback interface with `update-source Loopback0`'],
              ['`AS_PATH` Modification', 'Prepends local ASN outbound; rejects own ASN inbound (Part 3)', 'Preserves `AS_PATH` unchanged (Part 3)'],
              ['`NEXT_HOP` Behavior', 'Rewritten to local peering IP by default (Part 3)', 'Preserved unchanged unless `next-hop-self` configured (Parts 3 & 6)'],
              ['Re-Advertisement Rule', 'Advertises learned routes to all peers', 'Split-horizon forbids iBGP-to-iBGP forwarding (Part 6)'],
            ],
          },
          keyTakeaways: [
            'BGP peers communicate exclusively over TCP Port `179`; `eBGP` defaults to IP `TTL 1` while `iBGP` defaults to `TTL 255`.',
            'Loopback peering requires `neighbor <ip> update-source Loopback0` (plus `ebgp-multihop` or `disable-connected-check` for `eBGP`).',
            '`ttl-security hops <n>` mitigates TCP spoofing by enforcing inbound `TTL >= 255 - n`.',
          ],
        },
        {
          id: 'bgp-advanced-s1-l3',
          heading: 'BGP-4 Common Header (19 Bytes) & Control Message Types',
          summary: 'Inspect the 19-byte Common Header shared by every BGP message and compare the five BGP control packet types.',
          content: [
            'Because TCP Port `179` delivers an unstructured byte stream rather than message-delimited datagrams, BGP prepends a fixed 19-byte Common Header (RFC 4271 Section 4.1) to every message. Receivers read the 16-byte `Marker` and 2-byte `Length` to frame individual BGP PDUs inside TCP segments before inspecting `Type`.',
            'In BGP-4, `Marker` always holds sixteen `0xFF` octets (all `1` bits) because legacy in-band marker authentication was replaced by TCP MD5 Signature Option `19` (`neighbor <ip> password`) or TCP-AO Option `29`. If `Marker` is not all ones or `Length` lies outside `19`–`4096` bytes (`8192` with RFC 8654 Extended Message), the speaker transmits a `NOTIFICATION` (`Message Header Error`, Part 2) and resets the TCP connection.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-common-header',
              title: 'BGP-4 Common Message Header (19 Bytes)',
              subtitle: 'Shared outer header prepended to all five BGP message types over TCP Port 179 (RFC 4271 Section 4.1)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B)',
              ],
              totalOverheadBytes: '19 bytes (KEEPALIVE = 19 B total with no body)',
              fields: [
                {
                  name: 'Marker',
                  bits: '128 bits',
                  offset: 'Bytes 0–15',
                  valueExample: '0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
                  description: '16-byte synchronization and compatibility field set to all 1 bits (0xFF) in BGP-4. Receivers send NOTIFICATION 1/1 (Connection Not Synchronized) if any bit is 0.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '19 (KEEPALIVE) or 84 (UPDATE)',
                  description: 'Unsigned integer giving total BGP message size in bytes including this 19-byte header. Standard range is 19 to 4096 bytes; invalid values trigger NOTIFICATION 1/2.',
                  colorTone: 'blue',
                },
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 18',
                  valueExample: '1 (OPEN)',
                  description: 'Message type code: 1=OPEN, 2=UPDATE, 3=NOTIFICATION, 4=KEEPALIVE, 5=ROUTE-REFRESH (RFC 2918). Unknown values trigger NOTIFICATION 1/3.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Type', 'Message Name', 'Wire Length', 'Role in BGP Session'],
            rows: [
              ['`1`', '`OPEN`', '`29+` bytes (`19` + `10` fixed + Opt Params)', 'Exchanged once after TCP setup to negotiate version, ASN, Hold Time, RID, and capabilities'],
              ['`2`', '`UPDATE`', '`23+` bytes (`19` + `4` length fields + data)', 'Advertises reachable NLRIs with shared Path Attributes and/or withdraws unreachable prefixes'],
              ['`3`', '`NOTIFICATION`', '`21+` bytes (`19` + `2` code/subcode + data)', 'Reports protocol or policy errors immediately before tearing down the TCP connection'],
              ['`4`', '`KEEPALIVE`', '`19` bytes (header only)', 'Confirms `OPEN` acceptance (`OpenConfirm`) and refreshes Hold Timer (`60s` Cisco default)'],
              ['`5`', '`ROUTE-REFRESH`', '`23` bytes (`19` + `4` AFI/Res/SAFI)', 'Requests peer to re-send its Adj-RIB-Out for an AFI/SAFI without dropping TCP (RFC 2918)'],
            ],
          },
          keyTakeaways: [
            'Every BGP message starts with the 19-byte Common Header (`Marker`, `Length`, `Type`) to delimit messages inside TCP.',
            'Standard BGP-4 messages range from `19` bytes (`KEEPALIVE`) up to `4096` bytes (`8192` if Extended Message is negotiated).',
            'TCP MD5 (`Option 19`) or TCP-AO (`Option 29`) secures BGP sessions rather than the all-ones `Marker`.',
          ],
        },
      ],
      keyTakeaways: [
        'BGP enforces loop-free inter-AS routing using `AS_PATH` and assigns Cisco AD `20` (`eBGP`) and `200` (`iBGP`).',
        '`eBGP` defaults to `TTL 1` while `iBGP` defaults to `TTL 255`; loopback sessions require `update-source Loopback0`.',
        'All five BGP control messages (`OPEN`, `UPDATE`, `NOTIFICATION`, `KEEPALIVE`, `ROUTE-REFRESH`) share the 19-byte Common Header over TCP `179`.',
      ],
    },
    {
      id: 'bgp-advanced-s2',
      heading: 'BGP Session Lifecycle & Control Messages',
      summary: 'Trace the six-state BGP Finite State Machine and examine the wire formats for OPEN capabilities, KEEPALIVE, ROUTE-REFRESH, and NOTIFICATION messages.',
      content: [
        'Before BGP speakers can exchange routing updates, they must complete a TCP Port `179` handshake, negotiate protocol parameters and capabilities, and maintain session liveness. This part follows the BGP Finite State Machine from `Idle` to `Established` and dissects the session-control messages (`OPEN`, `KEEPALIVE`, `ROUTE-REFRESH`, and `NOTIFICATION`).',
      ],
      lessons: [
        {
          id: 'bgp-advanced-s2-l1',
          heading: 'BGP Finite State Machine (Idle to Established)',
          summary: 'Follow every BGP session state transition from TCP initiation through OPEN validation and Keepalive confirmation.',
          content: [
            'RFC 4271 Section 8 models each BGP peering session as a six-state Finite State Machine (FSM). Separating TCP transport setup (`Idle`, `Connect`, `Active`) from BGP parameter negotiation (`OpenSent`, `OpenConfirm`) ensures that peers validate AS numbers, timers, and capabilities before exchanging prefixes.',
            'Once a session reaches `Established`, any protocol error, malformed packet, or Hold Timer expiration causes the speaker to emit a `NOTIFICATION` message (Lesson 4), tear down the TCP socket, and return to `Idle`. Cisco IOS-XE `show bgp summary` also displays parenthetical qualifiers such as `Idle (Admin)` when `neighbor <ip> shutdown` is active or `Idle (PfxCt)` when `maximum-prefix` trips (Part 6).',
          ],
          sequence: [
            {
              label: 'Idle',
              detail: 'Initial state where BGP refuses inbound TCP `179` connections until started. Upon startup, it verifies a RIB route exists to the peer IP, initializes resources, starts `ConnectRetry`, and transitions to `Connect`.',
            },
            {
              label: 'Connect',
              detail: 'Router initiates an active TCP three-way handshake to Port `179` and waits for completion. Success clears `ConnectRetry`, transmits `OPEN`, and enters `OpenSent`; TCP failure resets `ConnectRetry` and transitions to `Active`.',
            },
            {
              label: 'Active',
              detail: 'Router actively retries opening a TCP socket on Port `179` while listening for the peer’s inbound SYN. If `ConnectRetry` expires, it returns to `Connect`; if TCP fails continuously due to an ACL or routing issue, the peer stalls here (Part 7).',
            },
            {
              label: 'OpenSent',
              detail: 'TCP is established and local `OPEN` has been transmitted; router awaits the peer’s `OPEN` and checks `Version`, `My AS`, `Hold Time`, `BGP Identifier`, and capabilities. Valid `OPEN` triggers an immediate `KEEPALIVE` and moves to `OpenConfirm`.',
            },
            {
              label: 'OpenConfirm',
              detail: 'Router waits to receive the peer’s initial `KEEPALIVE` confirming acceptance of local `OPEN` parameters. Receipt of a valid `KEEPALIVE` transitions the session to `Established`; receiving `NOTIFICATION` or Hold Timer timeout resets to `Idle`.',
            },
            {
              label: 'Established',
              detail: 'Final operational state where peers exchange `UPDATE`, `KEEPALIVE`, and `ROUTE-REFRESH` messages. Every valid `UPDATE` or `KEEPALIVE` resets the Hold Timer.',
            },
          ],
          keyTakeaways: [
            'Peers negotiate TCP Port `179` during `Connect` and `Active`; repeated failures to complete the TCP handshake trap sessions in `Active` (Part 7).',
            'In `OpenSent`, peers exchange and validate `OPEN` headers and Optional Parameters.',
            'In `OpenConfirm`, a router waits specifically for a `KEEPALIVE` from the peer before entering `Established`.',
          ],
        },
        {
          id: 'bgp-advanced-s2-l2',
          heading: 'OPEN Message & Capability Negotiation',
          summary: 'Decode every field of the BGP Type 1 OPEN message and its Optional Parameter Type 2 Capabilities.',
          content: [
            'Immediately after the TCP three-way handshake completes, each BGP speaker transmits a `Type 1` `OPEN` message (`19`-byte Common Header plus at least `10` bytes of `OPEN` body). Both speakers inspect `Version`, `My Autonomous System`, `Hold Time`, and `BGP Identifier` before parsing Optional Parameters.',
            'Optional Parameter `Type 2` carries Capabilities (`RFC 5492`), allowing peers to advertise support for Multiprotocol extensions, Route Refresh, Graceful Restart, and 4-byte ASNs without breaking legacy interoperability. If a required capability is rejected, the receiver returns `NOTIFICATION` `2/7` (Unsupported Capability) or dynamically falls back to common features.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-open-message',
              title: 'BGP-4 OPEN Message Body (Type 1)',
              subtitle: 'Session negotiation payload following the 19-byte BGP Common Header (RFC 4271 Section 4.2 & RFC 5492)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 1)',
                'BGP OPEN Body',
              ],
              totalOverheadBytes: '10 bytes fixed + variable Optional Parameters (29+ bytes total)',
              fields: [
                {
                  name: 'Version',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '4',
                  description: 'BGP protocol version (must be 4 for BGP-4). Mismatch causes receiver to reject the session with NOTIFICATION 2/1 (Unsupported Version Number).',
                  colorTone: 'zinc',
                },
                {
                  name: 'My Autonomous System',
                  bits: '16 bits',
                  offset: 'Bytes 1–2',
                  valueExample: '65001 (or 23456 AS_TRANS)',
                  description: 'Sender’s 2-byte ASN. Speakers using 4-byte ASNs (> 65535) place AS_TRANS (23456) here and advertise their true 32-bit ASN in Capability Code 65 (RFC 6793). Must match the peer’s remote-as config (NOTIFICATION 2/2).',
                  colorTone: 'blue',
                },
                {
                  name: 'Hold Time',
                  bits: '16 bits',
                  offset: 'Bytes 3–4',
                  valueExample: '180',
                  description: 'Proposed maximum seconds between successive KEEPALIVE or UPDATE messages (Cisco IOS-XE default 180s). Peers select the lower value; 0 disables keepalives, while 1 and 2 are illegal (NOTIFICATION 2/6).',
                  colorTone: 'emerald',
                },
                {
                  name: 'BGP Identifier',
                  bits: '32 bits',
                  offset: 'Bytes 5–8',
                  valueExample: '10.255.0.1',
                  description: 'Sender’s 32-bit Router ID (manual bgp router-id, else highest up loopback IPv4, else highest up interface IPv4). Must be non-zero and distinct from the peer’s RID (NOTIFICATION 2/3).',
                  colorTone: 'amber',
                },
                {
                  name: 'Opt Parm Len',
                  bits: '8 bits',
                  offset: 'Byte 9',
                  valueExample: '32',
                  description: 'Byte length of the Optional Parameters block following this octet (0 if no Optional Parameters are present).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Optional Parameters (TLVs)',
                  bits: 'Variable',
                  offset: 'Bytes 10+',
                  valueExample: 'Param Type 2 (Capabilities)',
                  description: 'Encoded as 1B Param Type + 1B Length + Value. Param Type 2 contains one or more Capabilities (1B Cap Code + 1B Cap Len + Cap Value) such as MP-BGP (1), Route Refresh (2), Graceful Restart (64), and 4-Byte AS (65).',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Capability Code', 'Name & RFC', 'Value Payload', 'Operational Effect'],
            rows: [
              ['`1`', 'Multiprotocol Extensions (`RFC 4760`)', '4 bytes (`AFI` 2 B + `Res` 1 B + `SAFI` 1 B)', 'Negotiates non-IPv4-unicast Address Families (`ipv6 unicast`, `vpnv4`, `evpn`)'],
              ['`2`', 'Route Refresh (`RFC 2918`)', '0 bytes', 'Authorizes `Type 5` `ROUTE-REFRESH` requests for memory-free soft inbound resets'],
              ['`64`', 'Graceful Restart (`RFC 4724`)', '2 B flags/timer + per-AFI/SAFI flags', 'Preserves data-plane forwarding across control-plane restart up to Restart Time'],
              ['`65`', 'Support for 4-Octet AS (`RFC 6793`)', '4 bytes (sender’s 32-bit ASN)', 'Expands `AS_PATH` and `AGGREGATOR` ASN fields from 2 bytes to 4 bytes on the wire'],
              ['`70`', 'Enhanced Route Refresh (`RFC 7313`)', '0 bytes', 'Adds Begin-of-RR (`BoRR`) and End-of-RR (`EoRR`) markers to clear stale routes cleanly'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'Graceful Restart Capability & Stale Route Timer',
            body: 'When both speakers negotiate Capability Code `64`, a restarting peer sets the Restart (`R`) bit and Forwarding State (`F`) bit during session re-establishment so its neighbor retains stale forwarding routes during `restart-time` (default `120`s on Cisco IOS-XE) instead of immediately withdrawing them.',
          },
          keyTakeaways: [
            '`OPEN` (`Type 1`) carries `Version = 4`, 2-byte `My AS` (or `23456` `AS_TRANS`), `Hold Time`, `BGP Identifier`, and Optional Parameters.',
            'Peers negotiate the minimum of both proposed `Hold Time` values (`0` disables keepalives; `1` and `2` are rejected).',
            'Capabilities (`Param Type 2`) negotiate `MP-BGP` (`1`), `Route Refresh` (`2`), `Graceful Restart` (`64`), and `4-Byte AS` (`65`).',
          ],
        },
        {
          id: 'bgp-advanced-s2-l3',
          heading: 'KEEPALIVE & ROUTE-REFRESH Messages',
          summary: 'Understand Keepalive timer scaling and decode the 4-byte Route Refresh body defined in RFC 2918.',
          content: [
            'The `KEEPALIVE` message (`Type 4`) has no body beyond the 19-byte Common Header (`Length = 19`). Cisco IOS-XE defaults to `Hold Time = 180` seconds and `Keepalive = 60` seconds (one-third of the negotiated Hold Time, configurable via `timers bgp <keepalive> <holdtime>`). If the peers negotiate a lower Hold Time, the keepalive interval scales down automatically to one-third of that negotiated Hold Time.',
            'Any valid `UPDATE` resets the Hold Timer just like a `KEEPALIVE`, avoiding unnecessary `KEEPALIVE` traffic during heavy convergence. If `Hold Time` expires with zero `KEEPALIVE` or `UPDATE` messages received, the router sends `NOTIFICATION` `4/0` (Hold Timer Expired) and drops the peering.',
            'The `ROUTE-REFRESH` message (`Type 5`, RFC 2918) appends a 4-byte body to the 19-byte Common Header (`23` bytes total). When an engineer triggers `clear bgp ipv4 unicast <peer> soft in` after editing an inbound policy, the router sends `ROUTE-REFRESH` for that `AFI`/`SAFI` (provided Capability Code `2` was negotiated in `OPEN`), prompting the peer to resend its entire Adj-RIB-Out without resetting TCP Port `179` (Part 6).',
          ],
          headerDiagrams: [
            {
              id: 'bgp-route-refresh',
              title: 'BGP ROUTE-REFRESH Message Body (Type 5)',
              subtitle: '4-byte payload requesting dynamic re-advertisement of a negotiated Address Family (RFC 2918 & RFC 7313)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 5)',
                'ROUTE-REFRESH Body (4 B)',
              ],
              totalOverheadBytes: '4 bytes body (23 bytes total with BGP common header)',
              fields: [
                {
                  name: 'AFI',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '1 (IPv4)',
                  description: 'Address Family Identifier (1=IPv4, 2=IPv6, 25=L2VPN) identifying which routing table the peer should re-advertise.',
                  colorTone: 'blue',
                },
                {
                  name: 'Reserved / Subtype',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '0 (Normal RR)',
                  description: 'Set to 0 in standard RFC 2918 Route Refresh. RFC 7313 Enhanced Route Refresh uses 1=BoRR (Begin-of-RR) and 2=EoRR (End-of-RR).',
                  colorTone: 'zinc',
                },
                {
                  name: 'SAFI',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '1 (Unicast)',
                  description: 'Subsequent Address Family Identifier (1=Unicast, 4=Labeled Unicast, 128=VPNv4/VPNv6, 70=EVPN) specifying the sub-table to refresh.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`KEEPALIVE` (`Type 4`) is strictly `19` bytes (Common Header only), sent every `Hold Time / 3` (`60`s / `180`s default).',
            'Any received `UPDATE` resets the Hold Timer alongside `KEEPALIVE` messages.',
            '`ROUTE-REFRESH` (`Type 5`, `23` bytes total) requests a live Adj-RIB-Out resend per `AFI`/`SAFI` only when Capability Code `2` was negotiated.',
          ],
        },
        {
          id: 'bgp-advanced-s2-l4',
          heading: 'NOTIFICATION Message & Error Signaling',
          summary: 'Inspect the NOTIFICATION message layout and decode RFC 4271 Error Codes and Subcodes used to terminate failing BGP sessions.',
          content: [
            'Whenever a BGP speaker detects an invalid header, incompatible `OPEN` parameter, malformed `UPDATE` attribute, expired Hold Timer, FSM violation, or administrative teardown, it transmits a `Type 3` `NOTIFICATION` message. Immediately after sending or receiving a `NOTIFICATION`, the speaker closes the TCP Port `179` connection and resets the session FSM to `Idle`.',
            'Each `NOTIFICATION` carries a 1-byte `Error Code` naming the protocol category, a 1-byte `Error Subcode` identifying the specific fault, and optional diagnostic `Data`. Together these fields distinguish framing errors, `OPEN` parameter mismatches, malformed `UPDATE` attributes, Hold Timer expirations, FSM violations, and administrative `Cease` teardowns.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-notification-message',
              title: 'BGP NOTIFICATION Message Body (Type 3)',
              subtitle: 'Error reporting payload sent immediately prior to closing TCP Port 179 (RFC 4271 Section 4.5)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 3)',
                'NOTIFICATION Body',
              ],
              totalOverheadBytes: '2 bytes fixed + variable diagnostic Data (21+ bytes total)',
              fields: [
                {
                  name: 'Error Code',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '2 (OPEN Message Error)',
                  description: 'Broad error class: 1=Message Header, 2=OPEN Message, 3=UPDATE Message, 4=Hold Timer Expired, 5=FSM Error, 6=Cease.',
                  colorTone: 'rose',
                },
                {
                  name: 'Error Subcode',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '2 (Bad Peer AS)',
                  description: 'Specific fault identifier within the Error Code (0 if no specific subcode applies, e.g., Hold Timer Expired).',
                  colorTone: 'amber',
                },
                {
                  name: 'Data',
                  bits: 'Variable',
                  offset: 'Bytes 2+',
                  valueExample: '0xFDE9 (AS 65001)',
                  description: 'Diagnostic bytes identifying the offending value (such as mismatched ASN, invalid attribute TLV, or RFC 8203/9003 administrative shutdown communication string).',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Error Code', 'Category', 'Key Subcodes', 'Common Real-World Trigger'],
            rows: [
              ['`1`', 'Message Header Error', '`1` Unsynchronized, `2` Bad Length, `3` Bad Type', 'Corrupted stream or non-`0xFF` `Marker` bytes on TCP `179`'],
              ['`2`', '`OPEN` Message Error', '`1` Version, `2` Bad Peer AS, `3` Bad RID, `6` Hold Time, `7` Capability', 'Wrong `remote-as`, duplicate `bgp router-id`, or rejected capability'],
              ['`3`', '`UPDATE` Message Error', '`1` Malformed Attr, `3` Missing Well-Known, `4`/`5` Flags/Len, `6` Origin, `8` Next-Hop, `11` `AS_PATH`', 'Corrupt attribute flags, missing `ORIGIN`/`AS_PATH`/`NEXT_HOP`, or invalid `NEXT_HOP`'],
              ['`4`', 'Hold Timer Expired', '`0` (Unspecific)', 'TCP link loss, unidirectional ACL/CoPP block, or overloaded CPU dropping `KEEPALIVE`s'],
              ['`5`', 'Finite State Machine Error', '`0` (RFC 4271); `1` OpenSent, `2` OpenConfirm, `3` Established (RFC 6608)', 'Unexpected message type received for the current session state'],
              ['`6`', 'Cease (`RFC 4486`)', '`1` Max-Prefix, `2` Admin Shutdown, `3` Peer De-configured, `4` Admin Reset, `7` Collision', '`neighbor shutdown`, `clear bgp *`, or `maximum-prefix` limit exceeded (Part 6)'],
            ],
          },
          keyTakeaways: [
            'Sending or receiving a `NOTIFICATION` (`Type 3`) immediately closes the TCP session and returns the FSM to `Idle`.',
            '`Error Code 2` pinpoints `OPEN` mismatches (`Bad Peer AS`, `Bad BGP Identifier`, `Unsupported Capability`).',
            '`Error Code 6` (`Cease`) covers intentional resets (`Admin Shutdown`, `Admin Reset`) and `maximum-prefix` teardowns (`6/1`).',
          ],
        },
      ],
      keyTakeaways: [
        'The BGP FSM progresses through `Idle`, `Connect`, `Active`, `OpenSent`, `OpenConfirm`, and `Established`.',
        '`OPEN` (`Type 1`) negotiates ASN (`AS_TRANS` for 4-byte), `Hold Time` (minimum of both), RID, and `Param Type 2` capabilities.',
        '`KEEPALIVE` (`19` B) and `ROUTE-REFRESH` (`23` B) maintain liveness and policy refresh, while `NOTIFICATION` tears down errored sessions.',
      ],
    },
    {
      id: 'bgp-advanced-s3',
      heading: 'UPDATE Message & RFC 4271 Core Path Attributes',
      summary: 'Examine BGP UPDATE packing, decode the Path Attribute TLV header and four attribute categories, and inspect Attributes 1 through 7 alongside Cisco-local Weight.',
      content: [
        'Once a session reaches `Established`, routers exchange reachability exclusively inside `Type 2` `UPDATE` messages containing variable-length Path Attribute TLVs. This part dissects the `UPDATE` message body, explains the four RFC 4271 attribute categories, and inspects base attributes `1` through `7` (`ORIGIN`, `AS_PATH`, `NEXT_HOP`, `MED`, `LOCAL_PREF`, `ATOMIC_AGGREGATE`, and `AGGREGATOR`) in wire order.',
      ],
      lessons: [
        {
          id: 'bgp-advanced-s3-l1',
          heading: 'UPDATE Message Format & NLRI Batching',
          summary: 'Trace how BGP UPDATE packets pack multiple withdrawn prefixes, shared Path Attributes, and reachable IPv4 NLRIs.',
          content: [
            'A BGP `Type 2` `UPDATE` message advertises new or modified routes and revokes unreachable routes over an `Established` session. Rather than repeating attributes for every subnet, BGP packs one set of Path Attributes and attaches a trailing list of all IPv4 Network Layer Reachability Information (`NLRI`) prefixes that share those exact attributes.',
            'Within a single `UPDATE`, the sender first lists any IPv4 `Withdrawn Routes`, followed by `Total Path Attribute Length`, the `Path Attributes` block, and finally reachable `NLRI` prefixes. An `UPDATE` carrying only withdrawals sets `Total Path Attribute Length` to `0` and omits both attributes and `NLRI`, whereas a pure advertisement sets `Withdrawn Routes Length` to `0`.',
            'Each prefix in `Withdrawn Routes` or `NLRI` is encoded as a compact `(Length, Prefix)` tuple rather than a fixed 4-byte address plus 4-byte mask. The 1-byte `Length` specifies the prefix length in bits (`0`–`32`), and `Prefix` carries only the minimum octets required (`0`–`4` bytes, padded with zero bits at the end of the final octet).',
          ],
          headerDiagrams: [
            {
              id: 'bgp-update-message',
              title: 'BGP-4 UPDATE Message Body (Type 2)',
              subtitle: 'Prefix withdrawal and shared-attribute NLRI advertisement layout (RFC 4271 Section 4.3)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
              ],
              totalOverheadBytes: '4 bytes fixed (length fields) + variable routes and Path Attributes (23+ bytes total)',
              fields: [
                {
                  name: 'Withdrawn Routes Length',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0 (or 4)',
                  description: 'Total byte length of the Withdrawn Routes field. Set to 0 when no IPv4 prefixes are revoked in this UPDATE.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Withdrawn Routes',
                  bits: 'Variable',
                  offset: 'Bytes 2 .. 1+W (when W > 0)',
                  valueExample: '24 | 192.0.2',
                  description: 'Zero or more (1B bit-length + 0–4B prefix) tuples listing IPv4 prefixes removed from service.',
                  colorTone: 'rose',
                },
                {
                  name: 'Total Path Attribute Length',
                  bits: '16 bits',
                  offset: 'Bytes 2+W .. 3+W',
                  valueExample: '48',
                  description: 'Total byte length of all Path Attribute TLVs below. Set to 0 when this UPDATE contains only withdrawals.',
                  colorTone: 'blue',
                },
                {
                  name: 'Path Attributes',
                  bits: 'Variable',
                  offset: 'Bytes 4+W .. 3+W+P (when P > 0)',
                  valueExample: 'ORIGIN, AS_PATH, NEXT_HOP, MED',
                  description: 'Sequence of variable-length Path Attribute TLVs describing the path properties shared by every NLRI in this UPDATE.',
                  colorTone: 'emerald',
                },
                {
                  name: 'NLRI',
                  bits: 'Variable',
                  offset: 'Bytes 4+W+P+',
                  valueExample: '24 | 203.0.113 (203.0.113.0/24)',
                  description: 'Zero or more variable-length (1B prefix bit-length + 0–4B masked prefix) tuples sharing the Path Attributes above.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            'One `UPDATE` message can pack multiple `NLRI` prefixes that share identical Path Attributes, reducing overhead.',
            'Each `NLRI` or withdrawn prefix uses compact `(1B bit-length, 0–4B prefix)` encoding instead of full 32-bit subnet masks.',
            'Withdrawal-only `UPDATE` messages set `Total Path Attribute Length` to `0` and carry no attributes.',
          ],
        },
        {
          id: 'bgp-advanced-s3-l2',
          heading: 'Path Attribute TLV Encoding & Four Attribute Categories',
          summary: 'Inspect the O/T/P/E flags inside every Path Attribute TLV and classify all four RFC 4271 attribute categories.',
          content: [
            'Every Path Attribute inside an `UPDATE` is encoded as a Type-Length-Value (TLV) triple consisting of a 1-byte `Attr. Flags` bitmask, a 1-byte `Attr. Type Code`, a 1-byte (or 2-byte) `Attr. Length`, and the `Attr. Value`. The flags tell every receiver how to handle attributes it expects or does not recognize.',
            'RFC 4271 uses the `O` (Optional) and `T` (Transitive) flag bits to classify every attribute into four categories. Well-Known attributes (`O=0, T=1`) are either Mandatory (required in every IPv4 NLRI `UPDATE`) or Discretionary (included only when applicable). Optional attributes (`O=1`) are either Transitive (`T=1`, forwarded with `P=1` if unrecognized) or Non-Transitive (`T=0`, silently dropped if unrecognized).',
            'Cisco `Weight` (`0`–`65535`, default `32768` locally originated / `0` learned) is strictly router-local policy metadata. Because it applies only within a single router’s best-path table, `Weight` has no Path Attribute Type Code and is never transmitted inside any BGP `UPDATE` on the wire.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-path-attribute-tlv',
              title: 'BGP Path Attribute TLV Header',
              subtitle: '3-byte (or 4-byte extended-length) prefix framing every Path Attribute in an UPDATE (RFC 4271 Section 4.3)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'Path Attribute TLV',
              ],
              totalOverheadBytes: '3 bytes header (4 bytes if Extended Length E=1) + Attribute Value',
              fields: [
                {
                  name: 'Flags: O (Optional)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 0 (0x80)',
                  valueExample: '0 (Well-Known)',
                  description: '0 indicates a Well-Known attribute recognized by all BGP-4 speakers; 1 indicates an Optional attribute.',
                  colorTone: 'blue',
                },
                {
                  name: 'Flags: T (Transitive)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 1 (0x40)',
                  valueExample: '1 (Transitive)',
                  description: '1 indicates a Transitive attribute (always 1 for Well-Known attributes); 0 indicates an Optional Non-Transitive attribute dropped if unrecognized.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Flags: P (Partial)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 2 (0x20)',
                  valueExample: '0 (Complete)',
                  description: 'Set to 1 by a speaker that forwarded an unrecognized Optional Transitive attribute; must be 0 for Well-Known and Non-Transitive attributes.',
                  colorTone: 'amber',
                },
                {
                  name: 'Flags: E (Extended Length)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 3 (0x10)',
                  valueExample: '0 (1-byte Len)',
                  description: '0 selects a 1-octet Attr. Length field (0–255 B); 1 selects a 2-octet Attr. Length field (0–65535 B) for large AS_PATH or MP_REACH_NLRI values.',
                  colorTone: 'violet',
                },
                {
                  name: 'Flags: Unused',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 4–7',
                  valueExample: '0000',
                  description: 'Low-order flag nibble; must be transmitted as 0 and ignored by receivers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '2 (AS_PATH)',
                  description: 'Identifies the attribute semantics (1=ORIGIN, 2=AS_PATH, 3=NEXT_HOP, 4=MED, 5=LOCAL_PREF, 6=ATOMIC_AGGREGATE, 7=AGGREGATOR, 8=COMMUNITY, 9=ORIGINATOR_ID, 10=CLUSTER_LIST, 14/15=MP-BGP, 16=EXT_COMM).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '6',
                  description: 'Byte length of the Attr. Value immediately following.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Value',
                  bits: 'Variable',
                  offset: 'Bytes 3+ (4+ if E=1)',
                  valueExample: 'Attribute payload',
                  description: 'Attribute-specific payload parsed according to Attr. Type Code.',
                  colorTone: 'blue',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Category', 'O / T Bits', 'Unrecognized / Missing Handling', 'BGP Attributes'],
            rows: [
              ['Well-Known Mandatory', '`O=0, T=1`', 'Must be supported and present in every IPv4 NLRI `UPDATE` (`NOTIFICATION` `3/3` if missing)', '`ORIGIN` (`1`), `AS_PATH` (`2`), `NEXT_HOP` (`3`)'],
              ['Well-Known Discretionary', '`O=0, T=1`', 'Must be understood by all BGP speakers; included only when applicable', '`LOCAL_PREF` (`5`), `ATOMIC_AGGREGATE` (`6`)'],
              ['Optional Transitive', '`O=1, T=1`', 'Optional to support; if unrecognized, propagated onward with `P=1` set', '`AGGREGATOR` (`7`), `COMMUNITY` (`8`), Extended Communities (`16`)'],
              ['Optional Non-Transitive', '`O=1, T=0`', 'Silently ignored and discarded if unrecognized; scoped locally or one hop', '`MED` (`4`), `ORIGINATOR_ID` (`9`), `CLUSTER_LIST` (`10`), `MP_REACH_NLRI` (`14`), `MP_UNREACH_NLRI` (`15`)'],
            ],
          },
          keyTakeaways: [
            'Well-Known Mandatory attributes (`ORIGIN`, `AS_PATH`, `NEXT_HOP`) must appear in every IPv4 NLRI `UPDATE` message.',
            'Unrecognized Optional Transitive attributes (`O=1, T=1`) are forwarded with the `P` (Partial) bit set to `1`.',
            'Cisco `Weight` is strictly router-local and never encoded inside any BGP `UPDATE` TLV.',
          ],
        },
        {
          id: 'bgp-advanced-s3-l3',
          heading: 'ORIGIN Attribute (Type 1)',
          summary: 'Understand how ORIGIN records prefix injection method (IGP, EGP, or Incomplete) and affects Step 5 best-path tie-breaking.',
          content: [
            '`ORIGIN` (`Type Code 1`) is a Well-Known Mandatory 1-byte attribute recording how a prefix originally entered BGP. Because it is mandatory, omitting it from an IPv4 NLRI `UPDATE` triggers `NOTIFICATION` `3/3` (Missing Well-Known Attribute).',
            'On Cisco IOS-XE, prefixes injected via `network` or `aggregate-address` (without `as-set` from incomplete routes) carry `ORIGIN = 0` (`IGP`, displayed as `i`). Prefixes injected via `redistribute` (from OSPF, EIGRP, static, or connected) carry `ORIGIN = 2` (`Incomplete`, displayed as `?`). `ORIGIN = 1` (`EGP`, `e`) reflects the obsolete Exterior Gateway Protocol. Best-path Step 5 strictly prefers `i < e < ?` (Part 5).',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-origin',
              title: 'ORIGIN Path Attribute (Type 1)',
              subtitle: 'Well-Known Mandatory 4-byte TLV encoding route injection origin (RFC 4271 Section 5.1.1)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'ORIGIN TLV (Type 1)',
              ],
              totalOverheadBytes: '4 bytes total (3 B TLV header + 1 B value)',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x40 (O=0, T=1, P=0, E=0)',
                  description: 'Well-Known Mandatory attribute flags (0x40).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '1 (ORIGIN)',
                  description: 'Attribute Type Code 1 identifies ORIGIN.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '1',
                  description: 'Fixed payload length of 1 byte.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Origin',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '0 (IGP)',
                  description: '0=IGP (i, network/aggregate), 1=EGP (e, historical), 2=Incomplete (?, redistribute). Any value above 2 triggers NOTIFICATION 3/6.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`ORIGIN` (`Type 1`) is Well-Known Mandatory with values `0` (`i`), `1` (`e`), and `2` (`?`).',
            '`network` statements produce `IGP` (`i`), whereas `redistribute` produces `Incomplete` (`?`).',
            'BGP Best-Path Step 5 prefers `i` over `e` over `?` (Part 5).',
          ],
        },
        {
          id: 'bgp-advanced-s3-l4',
          heading: 'AS_PATH Attribute (Type 2) & Path Segments',
          summary: 'Decode AS_PATH TLV segments (AS_SEQUENCE, AS_SET, and Confederation types), loop detection, and 4-byte ASN encoding.',
          content: [
            '`AS_PATH` (`Type Code 2`) is a Well-Known Mandatory attribute listing the Autonomous Systems traversed to reach a destination. On `iBGP` sessions, `AS_PATH` stays unchanged (and starts with length `0` for locally originated routes). On `eBGP` outbound updates, the router prepends its own ASN to the leftmost `AS_SEQUENCE` (or creates one).',
            'Each segment inside `AS_PATH` begins with a 1-byte `Segment Type` and 1-byte `Segment Length` (counting ASNs, not bytes). `AS_SEQUENCE` (`2`) holds an ordered list where each hop counts as `1`, whereas `AS_SET` (`1`, generated by `aggregate-address ... as-set`) holds an unordered loop-detection set whose entire length counts as just `1` hop at Best-Path Step 4. Confederations use `AS_CONFED_SEQUENCE` (`3`) and `AS_CONFED_SET` (`4`, Part 6), which count as `0` hops in `AS_PATH` length.',
            'When both speakers negotiate 4-Octet AS Capability Code `65` (RFC 6793), each ASN expands from `2` bytes to `4` bytes directly inside `AS_PATH`. When traversing a legacy 2-byte speaker, `23456` (`AS_TRANS`) is inserted as a placeholder while `AS4_PATH` (`Type 17`) carries the true 32-bit path.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-as-path',
              title: 'AS_PATH Path Attribute (Type 2)',
              subtitle: 'Well-Known Mandatory sequence/set of traversed ASNs (RFC 4271 Section 5.1.2 & RFC 6793)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'AS_PATH TLV (Type 2)',
              ],
              totalOverheadBytes: '3 B header (4 if E=1) + 2 B per segment + 2 B or 4 B per ASN',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x40 (or 0x50 if E=1)',
                  description: 'Well-Known Mandatory flags (O=0, T=1, P=0; E=1 only when byte length exceeds 255).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '2 (AS_PATH)',
                  description: 'Attribute Type Code 2 identifies AS_PATH.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '6 (classic) or 10 (4-byte AS)',
                  description: 'Total byte length of all AS path segments (0 for locally originated routes sent to iBGP peers).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Segment Type',
                  bits: '8 bits',
                  offset: 'Byte 3 (segment +0, E=0)',
                  valueExample: '2 (AS_SEQUENCE)',
                  description: '1=AS_SET (unordered, counts as 1 hop), 2=AS_SEQUENCE (ordered), 3=AS_CONFED_SEQUENCE, 4=AS_CONFED_SET (confederation segments ignored in path length).',
                  colorTone: 'amber',
                },
                {
                  name: 'Segment Length',
                  bits: '8 bits',
                  offset: 'Byte 4 (segment +1, E=0)',
                  valueExample: '2',
                  description: 'Number of ASNs inside this segment (1–255; a new segment starts if prepending exceeds 255 ASNs).',
                  colorTone: 'violet',
                },
                {
                  name: 'AS Values',
                  bits: 'Variable (16 or 32 bits each)',
                  offset: 'Bytes 5+ (segment +2+, E=0)',
                  valueExample: '65002, 65009',
                  description: '16-bit (classic) or 32-bit (RFC 6793) AS numbers. Inbound eBGP drops updates containing the local ASN unless allowas-in is enabled (Part 6).',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`AS_PATH` (`Type 2`) enforces inter-AS loop detection and feeds Step 4 (`Shortest AS_PATH`).',
            '`AS_SET` (`1`) counts as `1` hop regardless of ASN count; confederation segments (`3` and `4`) count as `0` hops.',
            'Capability Code `65` upgrades ASN fields inside `AS_PATH` from `2` bytes to `4` bytes seamlessly.',
          ],
        },
        {
          id: 'bgp-advanced-s3-l5',
          heading: 'NEXT_HOP Attribute (Type 3)',
          summary: 'Track IPv4 NEXT_HOP rewriting rules across eBGP, third-party multi-access subnets, iBGP preservation, and recursive RIB lookup.',
          content: [
            '`NEXT_HOP` (`Type Code 3`) is a Well-Known Mandatory 4-byte IPv4 attribute naming the gateway IP used to reach the advertised `NLRI` prefixes (for IPv6 or VPNv4, `MP_REACH_NLRI` replaces this attribute, Part 4). Locally originated routes hold `0.0.0.0` in the local BGP table and rewrite `NEXT_HOP` to the local peering source IP when advertised.',
            'Across `eBGP` sessions, the advertising router normally rewrites `NEXT_HOP` to its own peering interface IP. One optimization occurs on shared multi-access subnets: if the advertising `eBGP` router received the route from another peer on that same IP subnet, it preserves that peer’s IP as a third-party `NEXT_HOP` to avoid extra forwarding hops.',
            'Across `iBGP` sessions, BGP preserves the `eBGP` `NEXT_HOP` address unchanged by default so internal routers pick the shortest exit without routing unnecessarily through a Route Reflector. Because `iBGP` peers often lack an IGP route to external ISP transit `/30` links, edge ASBRs typically apply `neighbor <ip> next-hop-self` (Part 6).',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-next-hop',
              title: 'NEXT_HOP Path Attribute (Type 3)',
              subtitle: 'Well-Known Mandatory 7-byte TLV carrying the IPv4 forwarding next hop (RFC 4271 Section 5.1.3)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'NEXT_HOP TLV (Type 3)',
              ],
              totalOverheadBytes: '7 bytes total (3 B TLV header + 4 B IPv4 address)',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x40 (O=0, T=1, P=0, E=0)',
                  description: 'Well-Known Mandatory flags (0x40).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '3 (NEXT_HOP)',
                  description: 'Attribute Type Code 3 identifies NEXT_HOP.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '4',
                  description: 'Fixed payload length of 4 octets for an IPv4 address.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Next Hop',
                  bits: '32 bits',
                  offset: 'Bytes 3–6',
                  valueExample: '198.51.100.2',
                  description: 'IPv4 next-hop address resolved recursively in the RIB. Unreachable or self-matching next hops disqualify the path before best-path selection (Part 5).',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`eBGP` rewrites `NEXT_HOP` to its local peering IP (except third-party next-hop on shared multi-access subnets).',
            '`iBGP` preserves `eBGP` `NEXT_HOP` addresses unchanged unless `next-hop-self` is configured (Part 6).',
            'A `NEXT_HOP` unreachable in the RIB disqualifies the BGP route before best-path selection begins (Part 5).',
          ],
        },
        {
          id: 'bgp-advanced-s3-l6',
          heading: 'MULTI_EXIT_DISC (MED, Type 4)',
          summary: 'Understand how Optional Non-Transitive MED signals preferred entry points to a neighboring AS and seeds from IGP metrics.',
          content: [
            '`MULTI_EXIT_DISC` (`MED`, `Type Code 4`) is an Optional Non-Transitive 32-bit unsigned metric (`0`–`4,294,967,295`, lower wins at Best-Path Step 6, Part 5). Multi-homed ASes advertise `MED` outbound over `eBGP` links to tell a single neighboring AS which ingress link should receive return traffic.',
            'Because `MED` is Optional Non-Transitive (`O=1, T=0`), the receiving AS retains `MED` across its internal `iBGP` peers so all internal routers evaluate the same exit preference, but strips `MED` before advertising the route onward to any third AS. On Cisco IOS-XE, injecting routes via `network` or `redistribute` automatically copies the underlying IGP metric into `MED` (displayed as `metric` in `show bgp`) unless overridden by a `route-map` or `default-metric`.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-med',
              title: 'MULTI_EXIT_DISC (MED) Path Attribute (Type 4)',
              subtitle: 'Optional Non-Transitive 7-byte TLV carrying a 32-bit ingress preference metric (RFC 4271 Section 5.1.4)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'MED TLV (Type 4)',
              ],
              totalOverheadBytes: '7 bytes total (3 B TLV header + 4 B metric)',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (O=1, T=0, P=0, E=0)',
                  description: 'Optional Non-Transitive flags (0x80). Propagated within the receiving AS over iBGP, never passed to another external AS.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '4 (MULTI_EXIT_DISC)',
                  description: 'Attribute Type Code 4 identifies MED.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '4',
                  description: 'Fixed 4-byte unsigned integer payload.',
                  colorTone: 'zinc',
                },
                {
                  name: 'MED Value',
                  bits: '32 bits',
                  offset: 'Bytes 3–6',
                  valueExample: '100',
                  description: '32-bit unsigned metric (0 to 4,294,967,295; lower preferred). Missing MED defaults to 0 unless bgp bestpath med missing-as-worst is set (Part 5).',
                  colorTone: 'cyan',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`MED` (`Type 4`) is Optional Non-Transitive: shared between adjacent ASes and across local `iBGP`, never propagated to a third AS.',
            'Lower `MED` wins at Step 6, defaulting to comparing only paths from the same neighbor AS (Part 5).',
            'Cisco IOS-XE seeds `MED` from the IGP metric when routes enter BGP via `network` or `redistribute`.',
          ],
        },
        {
          id: 'bgp-advanced-s3-l7',
          heading: 'LOCAL_PREF (Type 5) & Cisco-Local Weight',
          summary: 'Contrast AS-wide LOCAL_PREF (carried inside iBGP UPDATEs) with Cisco-proprietary Weight (router-local only).',
          content: [
            '`LOCAL_PREF` (`Type Code 5`) is a Well-Known Discretionary 32-bit unsigned preference (`0`–`4,294,967,295`, Cisco IOS-XE default `100`; higher wins at Step 2, Part 5). Speakers advertise `LOCAL_PREF` strictly to `iBGP` and confederation peers (Part 6) to enforce consistent AS-wide outbound exit selection, and omit it completely on `eBGP` sessions.',
            'Engineers often confuse `LOCAL_PREF` with Cisco `Weight` (`0`–`65535`, higher wins at Step 1, Part 5). `Weight` defaults to `32768` for locally originated prefixes and `0` for peer-learned routes, and exists strictly inside the local router’s BGP memory—never in any `UPDATE` packet. To steer every router inside an AS toward a preferred border exit, you must set `LOCAL_PREF` rather than `Weight`.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-local-pref',
              title: 'LOCAL_PREF Path Attribute (Type 5)',
              subtitle: 'Well-Known Discretionary 7-byte TLV propagating outbound exit preference across iBGP (RFC 4271 Section 5.1.5)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'LOCAL_PREF TLV (Type 5)',
              ],
              totalOverheadBytes: '7 bytes total (3 B TLV header + 4 B value)',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x40 (O=0, T=1, P=0, E=0)',
                  description: 'Well-Known Discretionary flags (0x40). Included on iBGP and confederation-eBGP updates; omitted on eBGP updates.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '5 (LOCAL_PREF)',
                  description: 'Attribute Type Code 5 identifies LOCAL_PREF.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '4',
                  description: 'Fixed 4-byte unsigned integer payload.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Local Preference',
                  bits: '32 bits',
                  offset: 'Bytes 3–6',
                  valueExample: '200',
                  description: '32-bit preference value (Cisco IOS-XE default 100; higher wins at Best-Path Step 2 across the entire AS).',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`LOCAL_PREF` (`Type 5`, default `100`) propagates across all `iBGP` peers in the AS and is omitted on `eBGP` links.',
            'Cisco `Weight` (`32768` local / `0` learned) stays strictly inside one router and has no wire attribute.',
            'Use `LOCAL_PREF` (`route-map ... set local-preference`) when all routers in an AS must share the same egress choice.',
          ],
        },
        {
          id: 'bgp-advanced-s3-l8',
          heading: 'ATOMIC_AGGREGATE (Type 6) & AGGREGATOR (Type 7)',
          summary: 'Inspect the zero-length ATOMIC_AGGREGATE warning flag and AGGREGATOR origin-tracking TLV generated during BGP summarization.',
          content: [
            'When a router summarizes specific BGP prefixes via `aggregate-address <prefix> <mask> [summary-only]` without `as-set`, contributing `AS_PATH` hops are stripped from the summary. To prevent downstream routers from de-aggregating or losing loop visibility, the summarizing router attaches `ATOMIC_AGGREGATE` (`Type Code 6`, Well-Known Discretionary, `Length = 0`), warning peers that path attributes were truncated.',
            'Alongside `ATOMIC_AGGREGATE`, the router optionally attaches `AGGREGATOR` (`Type Code 7`, Optional Transitive), recording its own ASN and 32-bit BGP Identifier (`Aggregator IP`). When `as-set` is configured on `aggregate-address`, `ATOMIC_AGGREGATE` is omitted because contributing ASNs remain preserved inside an `AS_SET` segment, while `AGGREGATOR` still identifies the router that built the summary.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-atomic-aggregate',
              title: 'ATOMIC_AGGREGATE Path Attribute (Type 6)',
              subtitle: 'Well-Known Discretionary 3-byte empty-value TLV signaling loss of AS_PATH specificity (RFC 4271 Section 5.1.6)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'ATOMIC_AGGREGATE TLV (Type 6)',
              ],
              totalOverheadBytes: '3 bytes total (0-byte payload)',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x40 (O=0, T=1, P=0, E=0)',
                  description: 'Well-Known Discretionary flags (0x40).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '6 (ATOMIC_AGGREGATE)',
                  description: 'Attribute Type Code 6 identifies ATOMIC_AGGREGATE.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '0',
                  description: 'Always 0 because the presence of this TLV itself acts as the boolean indicator.',
                  colorTone: 'amber',
                },
              ],
            },
            {
              id: 'bgp-attr-aggregator',
              title: 'AGGREGATOR Path Attribute (Type 7)',
              subtitle: 'Optional Transitive TLV recording the ASN and Router ID of the aggregating speaker (RFC 4271 & RFC 6793)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'AGGREGATOR TLV (Type 7)',
              ],
              totalOverheadBytes: '9 bytes total (2-byte AS) or 11 bytes total (4-byte AS)',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0xC0 (O=1, T=1, P=0, E=0)',
                  description: 'Optional Transitive flags (0xC0). Propagated across AS boundaries with P=1 if an intermediate speaker does not understand it.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '7 (AGGREGATOR)',
                  description: 'Attribute Type Code 7 identifies AGGREGATOR.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '6 (or 8 for 4-byte AS)',
                  description: 'Length is 6 bytes for 2-byte ASNs or 8 bytes when 4-Octet AS capability (RFC 6793) is negotiated.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Aggregator AS',
                  bits: '16 bits (or 32 bits)',
                  offset: 'Bytes 3–4 (or 3–6)',
                  valueExample: '65001',
                  description: 'Autonomous System number of the router that performed aggregation (23456 AS_TRANS if sent to legacy 2-byte peer alongside AS4_AGGREGATOR Type 18).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Aggregator IP',
                  bits: '32 bits',
                  offset: 'Bytes 5–8 (or 7–10)',
                  valueExample: '10.255.0.1',
                  description: '32-bit BGP Identifier (Router ID) of the speaker that originated the aggregate prefix.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`ATOMIC_AGGREGATE` (`Type 6`, `Length 0`) warns downstream speakers that component `AS_PATH` data was dropped during aggregation.',
            'Adding `as-set` to `aggregate-address` retains component ASNs in an `AS_SET` and suppresses `ATOMIC_AGGREGATE`.',
            '`AGGREGATOR` (`Type 7`) identifies the ASN and BGP RID of the router that created the summary (`6` or `8` bytes of value).',
          ],
        },
      ],
      keyTakeaways: [
        '`UPDATE` (`Type 2`) batches withdrawn prefixes, shared Path Attribute TLVs, and variable-length `(bit-len, prefix)` `NLRI` entries.',
        'Well-Known Mandatory attributes (`ORIGIN`, `AS_PATH`, `NEXT_HOP`) are required on every IPv4 `NLRI` advertisement; Cisco `Weight` never rides on the wire.',
        '`MED` (`Type 4`) is Optional Non-Transitive for inbound AS hints, `LOCAL_PREF` (`Type 5`) drives AS-wide egress via `iBGP`, and `ATOMIC_AGGREGATE`/`AGGREGATOR` document route summarization.',
      ],
    },
    {
      id: 'bgp-advanced-s4',
      heading: 'Community, Reflection & Multiprotocol Attributes',
      summary: 'Inspect standard COMMUNITY tags, ORIGINATOR_ID and CLUSTER_LIST loop prevention, MP_REACH_NLRI/MP_UNREACH_NLRI multiprotocol extensions, and 8-byte Extended Communities.',
      content: [
        'Beyond base RFC 4271 path attributes, modern BGP networks rely on optional attributes for scalable policy tagging, Route Reflector loop prevention, and multi-protocol transport. This part dissects `COMMUNITY` (`Type 8`), `ORIGINATOR_ID` (`Type 9`), `CLUSTER_LIST` (`Type 10`), `MP_REACH_NLRI` (`Type 14`), `MP_UNREACH_NLRI` (`Type 15`), and `EXTENDED COMMUNITIES` (`Type 16`).',
      ],
      lessons: [
        {
          id: 'bgp-advanced-s4-l1',
          heading: 'COMMUNITY Attribute (Type 8) & Well-Known Communities',
          summary: 'Decode 32-bit standard communities, well-known export-scope tags, and Cisco IOS-XE outbound send-community defaults.',
          content: [
            '`COMMUNITY` (`Type Code 8`, RFC 1997) is an Optional Transitive (`O=1, T=1`) attribute containing one or more 32-bit policy tags attached to prefixes. Rather than maintaining fragile per-prefix lists across an entire AS, engineers match and act on communities—for example, setting `LOCAL_PREF` or triggering upstream AS-path prepending.',
            'On Cisco IOS-XE, enabling global `ip bgp-community new-format` displays each 32-bit tag in `AA:NN` (`16-bit ASN : 16-bit tag`) notation instead of a single raw decimal integer. Well-known communities (`0xFFFFFF01`–`0xFFFFFF03` plus `internet`) enforce automatic advertisement boundaries without extra route-maps on downstream peers.',
            'On Cisco IOS-XE, IPv4 unicast strips all standard and extended communities outbound by default. Even when an inbound policy tags a prefix with `no-export`, `iBGP` and `eBGP` neighbors will not receive the tag unless `neighbor <ip> send-community [standard | extended | both]` is configured.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-community',
              title: 'COMMUNITY Path Attribute (Type 8)',
              subtitle: 'Optional Transitive TLV carrying one or more 32-bit AA:NN policy tags (RFC 1997)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'COMMUNITY TLV (Type 8)',
              ],
              totalOverheadBytes: '3 B header (4 if E=1) + 4 bytes per community value',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0xC0 (O=1, T=1, P=0, E=0)',
                  description: 'Optional Transitive flags (0xC0). Preserved across AS boundaries only when speakers permit community transmission.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '8 (COMMUNITY)',
                  description: 'Attribute Type Code 8 identifies standard BGP communities.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '4 (1 community)',
                  description: 'Byte length equal to 4 times the number of attached 32-bit communities.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Community: High 16 Bits (ASN)',
                  bits: '16 bits',
                  offset: 'Bytes 3–4 (per entry, E=0)',
                  valueExample: '65001 (0xFDE9)',
                  description: 'Upper 16 bits typically encoding the originating 2-byte ASN (or 0xFFFF for RFC 1997 well-known communities).',
                  colorTone: 'violet',
                },
                {
                  name: 'Community: Low 16 Bits (Tag)',
                  bits: '16 bits',
                  offset: 'Bytes 5–6 (per entry, E=0)',
                  valueExample: '80 (0x0050)',
                  description: 'Lower 16 bits encoding the local policy value (displayed as 65001:80 with ip bgp-community new-format).',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Well-Known Name', '32-Bit Hex / AA:NN', 'Advertisement Scope'],
            rows: [
              ['`internet`', '`0x00000000` (`0:0`)', 'Default scope; advertise freely to all `iBGP` and `eBGP` peers'],
              ['`no-export`', '`0xFFFFFF01` (`65535:65281`)', 'Do not advertise outside the local AS (may cross confederation sub-AS `eBGP` links)'],
              ['`no-advertise`', '`0xFFFFFF02` (`65535:65282`)', 'Do not advertise to any BGP peer (`iBGP` or `eBGP`)'],
              ['`local-as` (`no-export-subconfed`)', '`0xFFFFFF03` (`65535:65283`)', 'Do not advertise outside the local confederation sub-AS or any external peer'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'IOS-XE Default Community Stripping on IPv4 Unicast',
            body: 'If an engineer attaches `no-export` inbound on an edge router yet fails to configure `neighbor <peer> send-community` (`standard` or `both`), the downstream `iBGP` peer never sees `no-export` and leaks the prefix out another `eBGP` ISP link.',
          },
          keyTakeaways: [
            '`COMMUNITY` (`Type 8`) carries 32-bit policy tags (`AA:NN` under `ip bgp-community new-format`).',
            '`no-export` stops propagation at true `eBGP` AS borders; `no-advertise` halts re-advertisement to all BGP peers.',
            'Cisco IOS-XE IPv4 unicast strips communities outbound unless `neighbor <ip> send-community [standard | extended | both]` is configured.',
          ],
        },
        {
          id: 'bgp-advanced-s4-l2',
          heading: 'ORIGINATOR_ID (Type 9) & CLUSTER_LIST (Type 10)',
          summary: 'Inspect the two Optional Non-Transitive RFC 4456 attributes that replace AS_PATH checks for intra-AS Route Reflector loop prevention.',
          content: [
            'Because Route Reflectors (RRs, RFC 4456; Part 6) reflect `iBGP` routes inside a single Autonomous System without altering `AS_PATH`, BGP adds two Optional Non-Transitive (`O=1, T=0`) attributes to prevent intra-AS reflection loops: `ORIGINATOR_ID` (`Type 9`) and `CLUSTER_LIST` (`Type 10`). Both are stripped before advertising to `eBGP` peers.',
            'When the first RR reflects a local-AS route, it creates `ORIGINATOR_ID` containing the BGP Identifier (RID) of the originating `iBGP` speaker and preserves it unchanged across subsequent reflections. Any BGP speaker receiving an `UPDATE` whose `ORIGINATOR_ID` matches its own local Router ID silently discards the route.',
            'Each RR also prepends its own 32-bit `CLUSTER_ID` (its Router ID by default, or an explicit value from `bgp cluster-id`) to `CLUSTER_LIST` when reflecting a route. Any RR receiving an `UPDATE` whose `CLUSTER_LIST` already contains its local `CLUSTER_ID` drops the route immediately.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-originator-id',
              title: 'ORIGINATOR_ID Path Attribute (Type 9)',
              subtitle: 'Optional Non-Transitive 7-byte TLV identifying the originating iBGP Router ID (RFC 4456)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'ORIGINATOR_ID TLV (Type 9)',
              ],
              totalOverheadBytes: '7 bytes total (3 B TLV header + 4 B Router ID)',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (O=1, T=0, P=0, E=0)',
                  description: 'Optional Non-Transitive flags (0x80). Stripped before eBGP advertisement.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '9 (ORIGINATOR_ID)',
                  description: 'Attribute Type Code 9 identifies ORIGINATOR_ID.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '4',
                  description: 'Fixed 4-byte Router ID length.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Originator ID',
                  bits: '32 bits',
                  offset: 'Bytes 3–6',
                  valueExample: '10.255.0.3',
                  description: '32-bit BGP Identifier of the AS speaker that injected the route into iBGP. Any router seeing its own RID here discards the UPDATE; also used at Best-Path Step 11.',
                  colorTone: 'rose',
                },
              ],
            },
            {
              id: 'bgp-attr-cluster-list',
              title: 'CLUSTER_LIST Path Attribute (Type 10)',
              subtitle: 'Optional Non-Transitive sequence of 32-bit Route Reflector Cluster IDs (RFC 4456)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'CLUSTER_LIST TLV (Type 10)',
              ],
              totalOverheadBytes: '3 B header (4 if E=1) + 4 bytes per traversed cluster',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (O=1, T=0, P=0, E=0)',
                  description: 'Optional Non-Transitive flags (0x80). Stripped before eBGP advertisement.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '10 (CLUSTER_LIST)',
                  description: 'Attribute Type Code 10 identifies CLUSTER_LIST.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '8 (2 clusters)',
                  description: 'Byte length equal to 4 times the number of Cluster IDs accumulated along the reflection path.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Cluster IDs',
                  bits: 'Variable (32 bits each)',
                  offset: 'Bytes 3+ (if E=0)',
                  valueExample: '10.255.0.1, 10.255.0.2',
                  description: 'Ordered list of 32-bit RR Cluster IDs prepended on each reflection hop. Any RR detecting its own Cluster ID drops the UPDATE; length feeds Best-Path Step 12.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`ORIGINATOR_ID` (`Type 9`) holds the originating speaker’s RID; any BGP router seeing its own RID drops the route.',
            '`CLUSTER_LIST` (`Type 10`) accumulates each RR’s 32-bit `CLUSTER_ID`; any RR seeing its own `CLUSTER_ID` drops the route.',
            'Both attributes are Optional Non-Transitive (`O=1, T=0`), never leave the AS over `eBGP`, and break ties at Steps 11 and 12 (Part 5).',
          ],
        },
        {
          id: 'bgp-advanced-s4-l3',
          heading: 'MP_REACH_NLRI (Type 14) & MP_UNREACH_NLRI (Type 15)',
          summary: 'Decode RFC 4760 Multiprotocol attributes enabling IPv6, VPNv4, and EVPN transport inside standard BGP UPDATE packets.',
          content: [
            'Classic BGP-4 `UPDATE` headers encode only 32-bit IPv4 `NEXT_HOP`, `Withdrawn Routes`, and `NLRI` prefixes. To transport IPv6, VPNv4, VPNv6, or EVPN over the same TCP `179` session once Capability Code `1` (Part 2) is negotiated, Multiprotocol BGP (`MP-BGP`, RFC 4760) defines two Optional Non-Transitive (`O=1, T=0`) attributes: `MP_REACH_NLRI` (`Type 14`) and `MP_UNREACH_NLRI` (`Type 15`).',
            '`MP_REACH_NLRI` binds a 16-bit `AFI` and 8-bit `SAFI` directly to a variable-length `Network Address of Next Hop` (such as `16` or `32` bytes for IPv6, or `12` bytes with an `8`-byte zero Route Distinguisher + `4`-byte IPv4 PE address for VPNv4 `SAFI 128`) and the family-specific `NLRI`. When advertising only non-IPv4 routes, BGP omits IPv4 `NEXT_HOP` (`Type 3`) and top-level IPv4 `NLRI`.',
            '`MP_UNREACH_NLRI` (`Type 15`) carries only `AFI`, `SAFI`, and the `Withdrawn Routes` list for that address family. Separating withdrawals into this attribute lets a single BGP `UPDATE` revoke prefixes from non-IPv4 families without affecting active IPv4 or other family NLRIs.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-mp-reach-nlri',
              title: 'MP_REACH_NLRI Path Attribute (Type 14)',
              subtitle: 'Optional Non-Transitive multiprotocol advertisement TLV carrying AFI/SAFI, Next Hop, and NLRI (RFC 4760)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'MP_REACH_NLRI TLV (Type 14)',
              ],
              totalOverheadBytes: '8 bytes fixed (9 if E=1) + Next Hop + variable NLRI',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (or 0x90 if E=1)',
                  description: 'Optional Non-Transitive flags (O=1, T=0, P=0; E=1 when payload exceeds 255 bytes).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '14 (MP_REACH_NLRI)',
                  description: 'Attribute Type Code 14 identifies MP_REACH_NLRI.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '28',
                  description: 'Total byte length of AFI, SAFI, Next Hop, Reserved octet, and NLRI fields.',
                  colorTone: 'zinc',
                },
                {
                  name: 'AFI',
                  bits: '16 bits',
                  offset: 'Bytes 3–4 (if E=0)',
                  valueExample: '2 (IPv6) or 1 (IPv4)',
                  description: 'Address Family Identifier (1=IPv4, 2=IPv6, 25=L2VPN).',
                  colorTone: 'emerald',
                },
                {
                  name: 'SAFI',
                  bits: '8 bits',
                  offset: 'Byte 5 (if E=0)',
                  valueExample: '1 (Unicast) or 128 (VPN)',
                  description: 'Subsequent Address Family Identifier (1=Unicast, 4=Labeled Unicast, 128=MPLS VPN, 70=EVPN).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Length of Next Hop',
                  bits: '8 bits',
                  offset: 'Byte 6 (if E=0)',
                  valueExample: '16 (IPv6) or 12 (VPNv4)',
                  description: 'Byte length of Network Address of Next Hop (16 or 32 for IPv6 global + link-local; 12 for 8B zero RD + 4B IPv4 PE).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Network Address of Next Hop',
                  bits: 'Variable',
                  offset: 'Bytes 7 .. 6+N (if E=0)',
                  valueExample: '2001:db8::1',
                  description: 'Protocol-specific next-hop address(es) for every NLRI carried in this attribute.',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved (Legacy SNPA Count)',
                  bits: '8 bits',
                  offset: 'Byte 7+N (if E=0)',
                  valueExample: '0',
                  description: 'Reserved octet set to 0 on transmit and ignored on receipt per RFC 4760 (deprecated legacy SNPA list).',
                  colorTone: 'zinc',
                },
                {
                  name: 'NLRI',
                  bits: 'Variable',
                  offset: 'Bytes 8+N+ (if E=0)',
                  valueExample: '2001:db8:10::/48 or VPNv4 (Label+RD+Prefix)',
                  description: 'Address-family-formatted prefixes (e.g., bit-length + IPv6 prefix, or bit-length + 24-bit MPLS label + 64-bit RD + IPv4 prefix).',
                  colorTone: 'violet',
                },
              ],
            },
            {
              id: 'bgp-attr-mp-unreach-nlri',
              title: 'MP_UNREACH_NLRI Path Attribute (Type 15)',
              subtitle: 'Optional Non-Transitive multiprotocol withdrawal TLV revoking AFI/SAFI prefixes (RFC 4760)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'MP_UNREACH_NLRI TLV (Type 15)',
              ],
              totalOverheadBytes: '6 bytes fixed (7 if E=1) + variable Withdrawn Routes',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (or 0x90 if E=1)',
                  description: 'Optional Non-Transitive flags (O=1, T=0, P=0).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '15 (MP_UNREACH_NLRI)',
                  description: 'Attribute Type Code 15 identifies MP_UNREACH_NLRI.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '10',
                  description: 'Total byte length of AFI, SAFI, and Withdrawn Routes.',
                  colorTone: 'zinc',
                },
                {
                  name: 'AFI',
                  bits: '16 bits',
                  offset: 'Bytes 3–4 (if E=0)',
                  valueExample: '2 (IPv6)',
                  description: 'Address Family Identifier of the withdrawn prefixes.',
                  colorTone: 'emerald',
                },
                {
                  name: 'SAFI',
                  bits: '8 bits',
                  offset: 'Byte 5 (if E=0)',
                  valueExample: '1 (Unicast)',
                  description: 'Subsequent Address Family Identifier of the withdrawn prefixes.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Withdrawn Routes',
                  bits: 'Variable',
                  offset: 'Bytes 6+ (if E=0)',
                  valueExample: '2001:db8:10::/48',
                  description: 'One or more AFI/SAFI-specific prefix tuples explicitly removed from service.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`MP_REACH_NLRI` (`Type 14`) carries `AFI`, `SAFI`, variable `Next Hop`, `Reserved` (`0`), and non-IPv4 `NLRI`.',
            '`MP_UNREACH_NLRI` (`Type 15`) withdraws non-IPv4 prefixes per `AFI`/`SAFI` without touching IPv4 withdrawal headers.',
            'Both attributes require Capability Code `1` negotiation in `OPEN` (`Part 2`) and are Optional Non-Transitive (`O=1, T=0`).',
          ],
        },
        {
          id: 'bgp-advanced-s4-l4',
          heading: 'EXTENDED COMMUNITIES Attribute (Type 16)',
          summary: 'Inspect the 8-byte RFC 4360 Extended Community format, I/T header bits, and Route Target / Site of Origin applications.',
          content: [
            '`EXTENDED COMMUNITIES` (`Type Code 16`, RFC 4360) is an Optional Transitive (`O=1, T=1`) attribute carrying one or more 8-byte (64-bit) community descriptors. Its 64-bit structure removes the 16-bit tag ceiling of standard communities, adds explicit type semantics, and supports 4-byte ASNs (`RFC 5668`).',
            'Each 8-byte Extended Community begins with a 1-byte `Type High` octet (`I` bit for IANA policy and `T` bit where `0` = transitive across ASes and `1` = non-transitive across ASes), an optional 1-byte `Type Low` sub-type, and a 6-byte (or 7-byte) `Value` carrying Global and Local Administrator fields. Key ENARSI sub-types include Route Target (`RT`, `0x02`) for MPLS L3VPN VRF import/export, Site of Origin (`SoO`, `0x03`) for multi-homed loop prevention, and EIGRP/OSPF cost or domain tags.',
            'Under `address-family vpnv4`, Cisco IOS-XE enables `send-community extended` automatically so Route Targets propagate across PE routers without extra configuration. By contrast, `address-family ipv4 unicast` strips extended communities outbound by default unless `neighbor <ip> send-community extended` (or `both`) is configured explicitly.',
          ],
          headerDiagrams: [
            {
              id: 'bgp-attr-extended-community',
              title: 'EXTENDED COMMUNITIES Path Attribute (Type 16)',
              subtitle: 'Optional Transitive TLV carrying 8-byte structured community entries (RFC 4360 & RFC 5668)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) or IPv6 (Next Header 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'EXTENDED COMMUNITIES TLV (Type 16)',
              ],
              totalOverheadBytes: '3 B header (4 if E=1) + 8 bytes per Extended Community',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0xC0 (O=1, T=1, P=0, E=0)',
                  description: 'Optional Transitive TLV flags (0xC0) on the outer BGP Path Attribute.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '16 (EXTENDED COMMUNITIES)',
                  description: 'Attribute Type Code 16 identifies Extended Communities.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '8 (1 entry)',
                  description: 'Byte length equal to 8 times the number of 64-bit Extended Communities.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Type High: I (IANA Authority)',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 0 (0x80, per entry, E=0)',
                  valueExample: '0 (IANA FCFS)',
                  description: '0 indicates IANA-assignable First Come First Served space; 1 indicates Standard Action / Experimental space.',
                  colorTone: 'amber',
                },
                {
                  name: 'Type High: T (Transitive)',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 1 (0x40, per entry, E=0)',
                  valueExample: '0 (AS-Transitive)',
                  description: 'Inside RFC 4360 Type High, 0 means transitive across AS boundaries while 1 means non-transitive across ASes (opposite polarity to Path Attribute T flag).',
                  colorTone: 'rose',
                },
                {
                  name: 'Type High: Structure',
                  bits: '6 bits',
                  offset: 'Byte 3, bits 2–7 (per entry, E=0)',
                  valueExample: '0x00 (2-Byte AS) / 0x01 (IPv4) / 0x02 (4-Byte AS)',
                  description: 'Selects Global Administrator encoding: 0x00=2-byte AS, 0x01=IPv4 address, 0x02=4-byte AS (RFC 5668), 0x03=Opaque.',
                  colorTone: 'violet',
                },
                {
                  name: 'Type Low (Sub-Type)',
                  bits: '8 bits',
                  offset: 'Byte 4 (per entry, E=0)',
                  valueExample: '0x02 (Route Target) or 0x03 (SoO)',
                  description: 'Identifies community role for Extended types (0x02=Route Target, 0x03=Site of Origin, 0x05=OSPF Domain ID).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Value (Global + Local Admin)',
                  bits: '48 bits',
                  offset: 'Bytes 5–10 (per entry, E=0)',
                  valueExample: '65001:100',
                  description: '6-byte payload pairing Global Administrator (2B AS + 4B Local, or 4B IPv4/4B AS + 2B Local) to form values like RT:65001:100 or SoO:65001:10.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'Each Extended Community (`Type 16`) is `8` bytes (`Type High`, optional `Type Low`, and `48`-bit Global/Local Administrator value).',
            'In `Type High`, `T=0` marks an AS-transitive Extended Community (`RT` `0x02`, `SoO` `0x03`), while `T=1` is non-transitive.',
            'IOS-XE enables `send-community extended` automatically for `vpnv4`, whereas `ipv4 unicast` requires `send-community extended` or `both`.',
          ],
        },
      ],
      keyTakeaways: [
        '`COMMUNITY` (`Type 8`) tags routes for scalable policy and enforces `no-export`/`no-advertise` scopes, requiring `send-community` on IOS-XE `ipv4 unicast`.',
        '`ORIGINATOR_ID` (`Type 9`) and `CLUSTER_LIST` (`Type 10`) prevent intra-AS Route Reflector loops without modifying `AS_PATH`.',
        '`MP_REACH_NLRI` (`Type 14`), `MP_UNREACH_NLRI` (`Type 15`), and 8-byte `EXTENDED COMMUNITIES` (`Type 16`) power IPv6, VPNv4 (`RT`/`SoO`), and EVPN.',
      ],
    },
    {
      id: 'bgp-advanced-s5',
      heading: 'BGP Best-Path Selection & Multipath',
      summary: 'Walk through BGP eligibility prerequisites, every Cisco 13-step best-path criterion mapped to its wire attribute, MED edge cases, and multipath insertion.',
      content: [
        'When a BGP speaker receives multiple candidate paths for the same prefix, it evaluates them sequentially through the Cisco Best-Path algorithm to pick one winning route (`*>` in `show bgp`). This part maps eligibility prerequisites and all 13 sequential tie-breakers directly to the wire attributes decoded in Parts 3 and 4.',
      ],
      lessons: [
        {
          id: 'bgp-advanced-s5-l1',
          heading: 'Pre-Selection Eligibility & Cisco 13-Step Best-Path Order',
          summary: 'Verify why inaccessible next hops, AS_PATH loops, and legacy synchronization block routes before Step 1, and review the full 13-step table.',
          content: [
            'Before evaluating Step 1 of the Best-Path algorithm, Cisco IOS-XE checks whether each candidate path is valid (`*`). A path whose `NEXT_HOP` (`Type 3` or `MP_REACH_NLRI`) has no matching route in the RIB is flagged inaccessible and disqualified immediately. Likewise, a path containing the local ASN in `AS_PATH` is dropped unless `allowas-in` is configured (Part 6), and any route suppressed by BGP dampening stays out of best-path selection.',
            'IOS-XE also checks BGP Synchronization—a legacy rule requiring `iBGP`-learned routes to also exist in the IGP RIB before advertising to `eBGP` peers so non-BGP core routers do not blackhole transit traffic. Modern IOS-XE defaults to `no synchronization` because cores run full `iBGP` via Route Reflectors or MPLS label switching; enabling `synchronization` stops `eBGP` advertisement whenever the IGP lacks the prefix.',
          ],
          sequence: [
            {
              label: 'Verify Path Eligibility',
              detail: 'Confirm `NEXT_HOP` resolves in the RIB, `AS_PATH` contains no local-AS loop, route is not dampened, and `no synchronization` (or matching IGP route) is satisfied.',
            },
            {
              label: 'Compare Administrative Policy (Steps 1–3)',
              detail: 'Evaluate local `Weight`, AS-wide `LOCAL_PREF`, and local origination (`network` / `redistribute` / `aggregate-address`).',
            },
            {
              label: 'Compare Path Vector & Ingress Metrics (Steps 4–6)',
              detail: 'Compare `AS_PATH` hop count, `ORIGIN` code (`i < e < ?`), and `MED` (within same neighbor AS by default).',
            },
            {
              label: 'Evaluate Exit Proximity & Multipath (Steps 7–9)',
              detail: 'Prefer `eBGP` over `iBGP`, compare IGP cost to `NEXT_HOP` (hot-potato), and install equal-cost paths into the RIB if `maximum-paths` is enabled.',
            },
            {
              label: 'Break Remaining Ties Deterministically (Steps 10–13)',
              detail: 'Select oldest `eBGP` path (unless `compare-routerid`), then lowest BGP RID / `ORIGINATOR_ID`, shortest `CLUSTER_LIST`, and lowest neighbor IP.',
            },
          ],
          comparisonTable: {
            headers: ['Step', 'Criterion', 'Attribute / Wire Source', 'Default Rule & Cisco Override'],
            rows: [
              ['`1`', 'Highest `Weight`', 'Cisco router-local only (not on wire)', '`32768` local / `0` learned; set via `neighbor ... weight` or `route-map`'],
              ['`2`', 'Highest `LOCAL_PREF`', '`LOCAL_PREF` (`Type 5`, `iBGP` only)', 'Default `100`; higher wins AS-wide'],
              ['`3`', 'Locally Originated', 'Local `NEXT_HOP` `0.0.0.0`', '`network` / `redistribute` preferred over `aggregate-address`, which beats learned paths'],
              ['`4`', 'Shortest `AS_PATH`', '`AS_PATH` (`Type 2`)', '`AS_SET = 1`, confed segments `= 0`; skipped only via `bgp bestpath as-path ignore`'],
              ['`5`', 'Lowest `ORIGIN`', '`ORIGIN` (`Type 1`)', '`IGP` (`i`) `<` `EGP` (`e`) `<` `Incomplete` (`?`)'],
              ['`6`', 'Lowest `MED`', '`MULTI_EXIT_DISC` (`Type 4`)', 'Default `0`; same neighbor AS only unless `bgp always-compare-med`'],
              ['`7`', '`eBGP` over `iBGP`', 'Session type', 'True `eBGP` beats both `iBGP` and confederation `eBGP` (treated as internal)'],
              ['`8`', 'Lowest IGP Metric', 'RIB cost to `NEXT_HOP`', 'Hot-potato routing exits the local AS as soon as possible'],
              ['`9`', 'Multipath Insertion', 'Multiple equal paths', 'Installs up to `n` paths into RIB via `maximum-paths [ibgp] <n>`'],
              ['`10`', 'Oldest `eBGP` Path', 'Path age (flapping avoidance)', 'Skipped if `bgp bestpath compare-routerid` is configured'],
              ['`11`', 'Lowest Router ID', '`OPEN` RID or `ORIGINATOR_ID` (`Type 9`)', 'Compares `ORIGINATOR_ID` if reflected by a Route Reflector'],
              ['`12`', 'Shortest `CLUSTER_LIST`', '`CLUSTER_LIST` (`Type 10`)', 'Count of traversed RR clusters (`0` if unreflected)'],
              ['`13`', 'Lowest Neighbor IP', 'TCP peering address', 'Lowest neighbor IP configured under `router bgp`'],
            ],
          },
          keyTakeaways: [
            'Inaccessible `NEXT_HOP` or `AS_PATH` loop disqualifies a path before `Weight` (Step 1) is evaluated.',
            '`no synchronization` is the default on modern IOS-XE so `iBGP` routes need not duplicate inside an IGP.',
            'Modern IOS-XE exposes the deciding tie-breaker directly via `show bgp ipv4 unicast <prefix> best-path-reason` (Part 7).',
          ],
        },
        {
          id: 'bgp-advanced-s5-l2',
          heading: 'Policy & Path Steps: Weight, LOCAL_PREF, AS_PATH & ORIGIN',
          summary: 'Master Steps 1 through 5, including AS_SET hop counting, as-path ignore, and why ORIGIN beats MED.',
          content: [
            'Steps 1 and 2 enforce administrative outbound policy: `Weight` (`Step 1`) overrides every path attribute yet applies strictly to a single router, whereas `LOCAL_PREF` (`Step 2`, `Type 5`) propagates across all `iBGP` peers to steer outbound traffic for the entire Autonomous System. Step 3 then prefers locally originated routes (`network` or `redistribute` before `aggregate-address`) over peer-learned routes.',
            'Step 4 selects the shortest `AS_PATH` (`Type 2`). Each ASN inside `AS_SEQUENCE` counts as one hop, an entire `AS_SET` counts as just one hop regardless of member count, and confederation segments (`AS_CONFED_SEQUENCE` / `AS_CONFED_SET`) count as zero. Notice that Step 4 beats Step 7 (`eBGP > iBGP`), so an `iBGP` path with a shorter `AS_PATH` defeats an `eBGP` path when Steps 1–3 tie unless `bgp bestpath as-path ignore` is configured.',
            'Step 5 evaluates `ORIGIN` (`Type 1`) strictly in order `IGP` (`i`) `<` `EGP` (`e`) `<` `Incomplete` (`?`). Because `ORIGIN` executes before `MED` (Step 6), a route injected via `network` (`i`) always beats a redistributed route (`?`) of equal `AS_PATH` length, even when the redistributed route carries a much lower `MED`.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'Step 4 (AS_PATH) and Step 5 (ORIGIN) Beat eBGP Preference and MED',
            body: 'Do not jump straight to `MED` (Step 6) or `eBGP > iBGP` (Step 7) when reading `show bgp` output. Whenever `Weight`, `LOCAL_PREF`, and local origination match, a shorter `AS_PATH` at Step 4 lets an `iBGP` path defeat `eBGP`, and `ORIGIN` `i` at Step 5 overrides a lower `MED` on an `ORIGIN` `?` path.',
          },
          keyTakeaways: [
            'Set `LOCAL_PREF` (Step 2) for AS-wide exit control; use `Weight` (Step 1) only for single-router override.',
            'Step 4 (`Shortest AS_PATH`) lets a shorter `iBGP` route beat a longer `eBGP` route (`Step 7`), and counts `AS_SET` as `1` hop.',
            'Step 5 (`ORIGIN`: `i < e < ?`) breaks ties before `MED` (Step 6) is ever inspected.',
          ],
        },
        {
          id: 'bgp-advanced-s5-l3',
          heading: 'MED Tie-Breaker Rules & Cross-AS Options',
          summary: 'Diagnose Step 6 MED pitfalls involving missing MED values, arrival-order variance, and multi-AS comparisons.',
          content: [
            'At Step 6, BGP prefers the lowest `MULTI_EXIT_DISC` (`MED`, `Type 4`), which defaults to `0` when omitted. By default, IOS-XE treats a path missing `MED` as `0` (the best possible value), allowing an un-metered peer to beat a peer advertising `MED = 100`. Configuring `bgp bestpath med missing-as-worst` assigns missing `MED` the worst value (`4,294,967,294`) instead.',
            'By default, Cisco IOS-XE compares `MED` only between paths received from the exact same neighboring ASN, preventing incompatible metrics from different ISPs from skewing exit selection. Without `bgp deterministic-med`, IOS-XE compares candidate paths sequentially in arrival order, which can allow a route from AS `65003` to disrupt comparisons between two paths from AS `65002`.',
            'Enabling `bgp deterministic-med` forces IOS-XE to group paths by neighbor ASN first, select the best path per AS, and then compare across ASes. Pair it with `bgp always-compare-med` only when you intentionally want to compare `MED` across distinct upstream ASes, and add `bgp bestpath med confed` when comparing `MED` across confederation sub-ASes.',
          ],
          comparisonTable: {
            headers: ['Cisco IOS-XE Command', 'Default Behavior', 'Modified Behavior'],
            rows: [
              ['`bgp deterministic-med`', 'Disabled (arrival-order comparison)', 'Groups paths by neighbor AS before `MED` comparison for consistent tie-breaking'],
              ['`bgp always-compare-med`', 'Disabled (`MED` compared only within same neighbor AS)', 'Compares `MED` across paths received from different neighboring ASes'],
              ['`bgp bestpath med missing-as-worst`', 'Disabled (missing `MED` treated as `0`, best)', 'Assigns missing `MED` `4,294,967,294` (worst) so explicit `MED` values win'],
              ['`bgp bestpath med confed`', 'Disabled (ignores `MED` across confed sub-AS)', 'Compares `MED` among paths learned strictly inside the confederation'],
            ],
          },
          keyTakeaways: [
            'Missing `MED` defaults to `0` (best) unless `bgp bestpath med missing-as-worst` sets it to `4,294,967,294`.',
            'Always enable `bgp deterministic-med` in multi-homed designs so arrival order cannot alter `MED` outcomes.',
            'Use `bgp always-compare-med` only when comparing `MED` across distinct neighboring ISPs is desired.',
          ],
        },
        {
          id: 'bgp-advanced-s5-l4',
          heading: 'Path Type, IGP Cost, Multipath & Final Tie-Breakers',
          summary: 'Follow Steps 7 through 13: eBGP preference, hot-potato IGP cost, multipath-relax load sharing, and route age versus compare-routerid.',
          content: [
            'When paths still tie after `MED`, Step 7 prefers true `eBGP` over `iBGP`, while treating confederation `eBGP` paths as internal per RFC 5065 and Cisco IOS-XE defaults. Step 8 then compares the IGP metric to each path’s resolved `NEXT_HOP` IP, implementing hot-potato routing so packets exit the local AS via the nearest border router.',
            'Step 9 inserts multiple paths into the RIB (`maximum-paths <n>` for `eBGP`, `maximum-paths ibgp <n>` for `iBGP`) when paths tie all the way through Step 8. By default, IOS-XE requires candidate paths to share identical `AS_PATH` contents for multipath; enabling `bgp bestpath as-path multipath-relax` permits load-balancing across distinct upstream ISPs with equal `AS_PATH` lengths. Even with multipath active, BGP still runs Steps 10–13 to select one single best path (`>`) to advertise to peers.',
            'Step 10 prefers the oldest `eBGP` route to minimize routing churn when a flapping primary session recovers. Configuring `bgp bestpath compare-routerid` disables Step 10 so deterministic lowest BGP Router ID (`Step 11`, substituting `ORIGINATOR_ID` on RR-reflected routes) always wins, followed by shortest `CLUSTER_LIST` (`Step 12`) and lowest neighbor IP (`Step 13`).',
          ],
          keyTakeaways: [
            'Step 8 chooses the lowest IGP metric to `NEXT_HOP` (hot-potato routing).',
            '`maximum-paths` requires `bgp bestpath as-path multipath-relax` to load-share across different upstream ASNs of equal length.',
            'Step 10 favors the oldest `eBGP` path for stability unless `bgp bestpath compare-routerid` forces deterministic RID selection.',
          ],
        },
      ],
      keyTakeaways: [
        'BGP validates `NEXT_HOP` reachability, `AS_PATH` loops, and `no synchronization` before Step 1 (`Weight`).',
        'Steps 1–6 evaluate `Weight`, `LOCAL_PREF`, local origination, `AS_PATH`, `ORIGIN` (`i < e < ?`), and `MED` (`deterministic-med`).',
        'Steps 7–13 evaluate `eBGP > iBGP`, IGP metric to `NEXT_HOP`, multipath (`multipath-relax`), oldest `eBGP` vs `compare-routerid`, RID/`ORIGINATOR_ID`, `CLUSTER_LIST`, and neighbor IP.',
      ],
    },
    {
      id: 'bgp-advanced-s6',
      heading: 'iBGP Scaling, Traffic Policy & Soft Reset',
      summary: 'Scale iBGP beyond full meshes using Route Reflectors and Confederations, control next-hop-self and update-groups, apply Route Refresh vs soft-reconfiguration, and enforce edge filters.',
      content: [
        'Because `iBGP` does not prepend to `AS_PATH`, internal BGP enforces a strict split-horizon rule that prevents scaling beyond small meshes without dedicated hierarchy. This part covers Route Reflectors, Confederations, `next-hop-self` caveats, Peer Groups and Templates, non-disruptive policy resets, and edge filtering/protections.',
      ],
      lessons: [
        {
          id: 'bgp-advanced-s6-l1',
          heading: 'iBGP Split-Horizon & Full-Mesh Scaling Limits',
          summary: 'Understand why iBGP prohibits re-advertising iBGP routes to other iBGP peers and how full-mesh session counts grow quadratically.',
          content: [
            'Unlike `eBGP`, `iBGP` speakers do not prepend their local ASN to `AS_PATH` when advertising within the same Autonomous System, meaning `AS_PATH` cannot detect intra-AS loops. To prevent internal routing loops, RFC 4271 enforces the `iBGP` split-horizon rule: a router will not advertise a route learned from one `iBGP` peer to any other `iBGP` peer.',
            'Consequently, standard `iBGP` requires a full logical mesh of `N * (N - 1) / 2` peering sessions across `N` BGP speakers in an AS—for example, `50` routers demand `1,225` `iBGP` TCP sessions. Beyond `10`–`15` routers, maintaining full meshes creates severe configuration churn and duplicate `UPDATE` replication overhead, motivating Route Reflectors (Lesson 2) and Confederations (Lesson 3).',
          ],
          keyTakeaways: [
            '`iBGP` split-horizon prohibits re-advertising an `iBGP`-learned route to another `iBGP` neighbor.',
            'Without Route Reflectors or Confederations, `N` internal BGP routers require `N * (N - 1) / 2` sessions.',
            'Loopback peering (`update-source Loopback0`, Part 1) decouples full-mesh reachability from single link failures.',
          ],
        },
        {
          id: 'bgp-advanced-s6-l2',
          heading: 'Route Reflectors (RFC 4456) & Reflection Rules',
          summary: 'Master client vs non-client reflection rules, redundant RR cluster-id design, and send-community preservation.',
          content: [
            'A Route Reflector (RR, RFC 4456) selectively relaxes `iBGP` split-horizon by dividing `iBGP` peers into clients (`neighbor <ip> route-reflector-client`) and non-clients. The RR reflects routes received from clients to all peers (clients and non-clients), reflects `eBGP` routes to all peers, and reflects non-client routes to clients only—never from one non-client to another non-client.',
            'Non-clients (including multiple RRs serving the same cluster) must remain fully meshed with one another. Whenever an RR reflects an `iBGP` route, it attaches `ORIGINATOR_ID` (`Type 9`) and prepends its Cluster ID to `CLUSTER_LIST` (`Type 10`, Part 4) without modifying `AS_PATH`, `LOCAL_PREF`, `MED`, or `NEXT_HOP`.',
            'In redundant dual-RR topologies, configure the same `bgp cluster-id` on both RRs so clients connect to both and each RR immediately discards cross-reflections from its partner carrying the shared Cluster ID. Configure `neighbor <peer> send-community both` on RRs and clients so standard and extended communities survive reflection.',
          ],
          comparisonTable: {
            headers: ['Route Learned From', 'Reflected To `eBGP` Peers?', 'Reflected To RR Clients?', 'Reflected To Non-Clients?'],
            rows: [
              ['`eBGP` Peer', 'Yes (normal `eBGP`)', 'Yes (`NEXT_HOP` preserved unless `next-hop-self`)', 'Yes'],
              ['RR Client (`iBGP`)', 'Yes', 'Yes (stamps `ORIGINATOR_ID` & `CLUSTER_LIST`)', 'Yes (stamps `ORIGINATOR_ID` & `CLUSTER_LIST`)'],
              ['Non-Client (`iBGP`)', 'Yes', 'Yes (stamps `ORIGINATOR_ID` & `CLUSTER_LIST`)', 'No (split-horizon forbids non-client to non-client)'],
            ],
          },
          keyTakeaways: [
            'Route Reflectors forward client routes to everyone, non-client routes to clients only, and never non-client to non-client.',
            'Redundant RRs serving the same clients share one `bgp cluster-id`, whereas clients must peer with every RR in the cluster (Part 7).',
            'Hierarchical RRs deploy distinct Cluster IDs so upper-tier RRs accept reflections from lower-tier clusters.',
          ],
        },
        {
          id: 'bgp-advanced-s6-l3',
          heading: 'BGP Confederations (RFC 5065) & Sub-AS Mechanics',
          summary: 'Contrast BGP Confederations against Route Reflectors, including sub-AS numbering, AS_CONFED segments, and attribute preservation.',
          content: [
            'BGP Confederations (RFC 5065) solve `iBGP` scaling by partitioning a single public Autonomous System into multiple private sub-ASes (typically `64512`–`65534`), configured via `router bgp <sub-asn>`, `bgp confederation identifier <public-asn>`, and `bgp confederation peers <other-sub-asns>`. Within each sub-AS, routers run standard `iBGP` (full mesh or RR), while connections between sub-ASes behave as confederation `eBGP`.',
            'Unlike true `eBGP`, confederation `eBGP` sessions preserve `LOCAL_PREF`, `MED`, and `NEXT_HOP` automatically across sub-AS borders so internal policy remains uniform. Each sub-AS hop is recorded inside `AS_CONFED_SEQUENCE` (`Segment Type 3`) or `AS_CONFED_SET` (`4`) within `AS_PATH` for loop prevention, counted as zero hops at Best-Path Step 4, and stripped before advertising to true external `eBGP` peers.',
          ],
          comparisonTable: {
            headers: ['Design Aspect', 'Route Reflectors (`RFC 4456`)', 'BGP Confederations (`RFC 5065`)'],
            rows: [
              ['Core Mechanism', 'Centralized RRs relax `iBGP` split-horizon for clients', 'Splits AS into private sub-ASes running `iBGP` inside, confed-`eBGP` between'],
              ['Loop Prevention', '`ORIGINATOR_ID` (`Type 9`) + `CLUSTER_LIST` (`Type 10`)', '`AS_CONFED_SEQUENCE` / `AS_CONFED_SET` inside `AS_PATH`'],
              ['Sub-AS / Cluster Count in Best-Path', '`CLUSTER_LIST` length breaks ties at Step 12', 'Step 7 treats confed-`eBGP` as internal (`iBGP`); true `eBGP` beats both'],
              ['Migration Complexity', 'Non-disruptive incremental rollout per cluster', 'Requires reconfiguring `router bgp <asn>` across sub-AS borders'],
            ],
          },
          keyTakeaways: [
            'Confederations hide private sub-ASes behind `bgp confederation identifier <public-asn>` and strip `AS_CONFED_*` segments at true `eBGP` borders.',
            'Confederation `eBGP` preserves `LOCAL_PREF`, `MED`, and `NEXT_HOP` across sub-AS hops unlike normal `eBGP`.',
            'At Step 7 of best-path selection, true `eBGP` beats both confederation `eBGP` and `iBGP`, which are treated equally as internal paths.',
          ],
        },
        {
          id: 'bgp-advanced-s6-l4',
          heading: 'next-hop-self & Reflected Next-Hop Semantics',
          summary: 'Apply next-hop-self on ASBRs without forcing out-of-path Route Reflectors into the forwarding plane.',
          content: [
            'Because `iBGP` preserves external `eBGP` `NEXT_HOP` addresses across the AS, edge ASBRs usually configure `neighbor <peer> next-hop-self` so internal speakers resolve `NEXT_HOP` via their IGP loopback routes. Standard `next-hop-self` rewrites `NEXT_HOP` only for `eBGP`-learned routes sent to `iBGP` peers and leaves reflected `iBGP` next hops untouched.',
            'Preserving reflected `NEXT_HOP` values keeps out-of-path Route Reflectors out of the data plane so traffic flows directly toward the optimal ASBR. Only when an RR sits directly in the required hub-and-spoke data path (such as DMVPN overlays) should you configure `neighbor <peer> next-hop-self all` so reflected `iBGP` routes also rewrite `NEXT_HOP` to the RR.',
          ],
          keyTakeaways: [
            '`next-hop-self` rewrites `eBGP`-to-`iBGP` next hops only, keeping out-of-path Route Reflectors out of the data plane.',
            '`neighbor <peer> next-hop-self all` additionally rewrites `NEXT_HOP` on reflected `iBGP` routes when hub transit is desired.',
            'Omitting `next-hop-self` on ASBRs leaves external `/30` next hops unresolved inside `iBGP` unless advertised passively in the IGP.',
          ],
        },
        {
          id: 'bgp-advanced-s6-l5',
          heading: 'Peer Groups, Peer Templates & Update-Groups',
          summary: 'Reduce BGP control-plane CPU and memory overhead by batching outbound UPDATE generation across identical peers.',
          content: [
            'Maintaining identical outbound policies separately for dozens of `iBGP` clients forces a router to build and encode duplicate `UPDATE` messages for each neighbor. Grouping neighbors with matching outbound policies into a `peer-group` lets Cisco IOS-XE place all members into a shared update-group, constructing outbound `UPDATE` messages once per group rather than once per peer.',
            'Modern Cisco IOS-XE also provides modular `template peer-session` and `template peer-policy` constructs to separate TCP/authentication settings from address-family policies with inheritance. Unlike legacy `peer-group` blocks, peer templates allow independent session and policy reuse while still preserving automatic update-group packing.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Prefer Peer Templates on Large Route Reflectors',
            body: 'While legacy `peer-group` commands bundle both session parameters and outbound update policies together, IOS-XE `template peer-session` and `template peer-policy` separate TCP/auth settings from address-family policies with inheritance while still keeping automatic update-group packing.',
          },
          keyTakeaways: [
            '`peer-group` and `peer-policy` templates pack matching peers into one update-group, building outbound `UPDATE` messages once.',
            'Shared outbound update generation lowers control-plane CPU utilization and memory consumption on large Route Reflectors.',
            'Modular `template peer-session` and `template peer-policy` decouple session authentication from address-family policy inheritance.',
          ],
        },
        {
          id: 'bgp-advanced-s6-l6',
          heading: 'Route Refresh (RFC 2918) vs. Soft Reconfiguration Inbound',
          summary: 'Compare memory-free Route Refresh capability against soft-reconfiguration inbound Adj-RIB-In duplication.',
          content: [
            'BGP maintains three logical tables per peer: `Adj-RIB-In` (received routes after inbound filtering), `Loc-RIB` (best paths selected in `show bgp`), and `Adj-RIB-Out` (advertised routes after outbound filtering). When you edit an inbound `route-map` or `prefix-list`, hard-resetting the session drops TCP `179` and interrupts forwarding.',
            'Instead, `clear bgp ipv4 unicast <peer> soft in` triggers a non-disruptive re-evaluation. On modern speakers that negotiated Route Refresh Capability Code `2` in `OPEN` (Part 2), IOS-XE transmits a 23-byte `ROUTE-REFRESH` message (`Type 5`), prompting the peer to resend its `Adj-RIB-Out` dynamically using zero extra local RAM.',
            'Only when peering with a legacy router lacking Route Refresh support must you configure `neighbor <ip> soft-reconfiguration inbound`, which forces IOS-XE to keep an unfiltered shadow copy of every received route in RAM (doubling inbound RIB memory). Outbound resets (`clear bgp ipv4 unicast <peer> soft out`) always work on all peers without extra memory because IOS-XE simply re-filters its existing `Loc-RIB`.',
          ],
          comparisonTable: {
            headers: ['Method', 'Command', 'Extra Memory Cost', 'Requirement'],
            rows: [
              ['Dynamic Route Refresh (`RFC 2918`)', '`clear bgp ipv4 unicast <ip> soft in`', 'None (zero extra RAM)', 'Both peers must advertise Capability Code `2` in `OPEN`'],
              ['Soft Reconfiguration Inbound', '`neighbor <ip> soft-reconfiguration inbound`', 'High (stores full unfiltered `Adj-RIB-In` copy)', 'Required only when peer lacks Route Refresh (`RFC 2918`)'],
              ['Outbound Soft Reset', '`clear bgp ipv4 unicast <ip> soft out`', 'None (uses existing local `Loc-RIB`)', 'Works unconditionally on every BGP speaker'],
            ],
          },
          keyTakeaways: [
            '`clear ip bgp <ip> soft in` works without extra RAM whenever peers negotiate Route Refresh (`RFC 2918`).',
            'Avoid `neighbor <ip> soft-reconfiguration inbound` unless a peer lacks Route Refresh, as it doubles inbound RIB memory.',
            'Outbound policy refreshes (`soft out`) never consume extra memory or require special peer capabilities.',
          ],
        },
        {
          id: 'bgp-advanced-s6-l7',
          heading: 'Prefix-Lists, AS-Path Regex & Community Filtering',
          summary: 'Enforce inbound and outbound BGP route policy using prefix-lists, AS_PATH regular expressions, community-lists, and route-maps.',
          content: [
            'Production BGP edges combine `ip prefix-list` (radix-tree prefix and length matching), `ip as-path access-list` (regular expressions evaluated against `AS_PATH`), `ip community-list` (`standard` or `expanded`), and `route-map` policies. Prefix-lists filter exact subnet ranges cleanly, whereas community-lists match policy tags attached upstream without hardcoding prefix boundaries.',
            'Common `AS_PATH` regex patterns include `^$` (locally originated routes with an empty `AS_PATH`), `^65100_` (routes learned directly from neighbor AS `65100`), `_65100_` (any path traversing `65100`), and `_65100$` (routes originated by `65100`). The underscore `_` matches the start of a string, end of a string, space, or delimiter boundary inside an `AS_PATH`.',
          ],
          keyTakeaways: [
            '`ip prefix-list` filters exact prefixes and mask ranges, while `ip community-list` matches attached `COMMUNITY` policy tags.',
            '`ip as-path access-list` uses `^$` for local-AS routes, `^ASN_` for directly attached ASNs, and `_ASN$` for originating ASNs.',
            'Combining `match` clauses inside a `route-map` lets edge routers filter routes and adjust `LOCAL_PREF`, `MED`, or prepending in one policy.',
          ],
        },
        {
          id: 'bgp-advanced-s6-l8',
          heading: 'Shared-ASN Loops (as-override/allowas-in), Maximum-Prefix & BFD',
          summary: 'Permit same-ASN MPLS customer transit and protect BGP sessions with maximum-prefix limits and BFD fall-over.',
          content: [
            'When dual customer sites share the same private ASN (`65100`) across an MPLS provider (`AS 65000`), Site-2 CE drops Site-1 updates due to `AS_PATH` loop detection (Part 1). To permit transit, either configure `neighbor <ce> as-override` on the provider PE VRF (replacing `65100` with `65000` before advertising to Site-2) or configure `neighbor <pe> allowas-in [count]` on the customer CE (paired with Site of Origin `SoO`, Part 4, on dual-homed sites).',
            'Protect control planes from route leaks with `neighbor <ip> maximum-prefix <limit> [<threshold-%>] [restart <min>]`. For example, `maximum-prefix 5000 80 restart 5` logs a warning at `4,000` prefixes (`80%`), tears down the session with `NOTIFICATION` `6/1` above `5,000`, and automatically waits `5` minutes in `Idle (PfxCt)` before retrying (omitting `restart` locks the peer `Idle` until manual reset). Pair sessions with `neighbor <ip> fall-over bfd` for sub-second link failure detection.',
          ],
          keyTakeaways: [
            'Shared-ASN MPLS sites resolve `AS_PATH` drops via PE `as-override` or CE `allowas-in` (guarded by `SoO`).',
            '`maximum-prefix <max> <pct> restart <min>` warns at `pct%`, drops the session above `max`, and recovers after `min` minutes.',
            '`neighbor <ip> fall-over bfd` decouples link-failure detection from the slow BGP `180`s Hold Timer.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'bgp-equipment-diagram',
        title: 'Multi-Homed Enterprise BGP Architecture & Attribute Boundaries',
        caption: 'Edge ASBRs apply Weight/LP/AS-Path/next-hop-self; Route Reflector stamps ORIGINATOR_ID/CLUSTER_LIST; Firewall permits TCP 179.',
        nodes: [
          { id: 'isp1', label: 'ISP-A (AS 65002)', role: 'Primary eBGP Transit', x: 15, y: 22, tone: 'amber' },
          { id: 'isp2', label: 'ISP-B (AS 65003)', role: 'Secondary eBGP Transit', x: 15, y: 78, tone: 'amber' },
          { id: 'asbr1', label: 'Edge-R1 (ASBR)', role: 'eBGP + next-hop-self', x: 42, y: 22, tone: 'blue' },
          { id: 'fw', label: 'Edge-FW', role: 'TCP 179 / Option 19 Pass-Thru', x: 42, y: 78, tone: 'rose' },
          { id: 'rr', label: 'Core-RR', role: 'Route Reflector (Cluster 1)', x: 70, y: 50, tone: 'violet' },
          { id: 'client', label: 'Dist-C9500', role: 'iBGP RR Client', x: 90, y: 50, tone: 'emerald' },
        ],
        links: [
          { fromId: 'isp1', toId: 'asbr1', label: 'eBGP (LP 200 in / Prepend)', protocol: 'TCP 179', bidirectional: true },
          { fromId: 'isp2', toId: 'fw', label: 'eBGP over DMZ', protocol: 'TCP 179', bidirectional: true },
          { fromId: 'fw', toId: 'rr', label: 'iBGP Client + next-hop-self', protocol: 'iBGP', bidirectional: true },
          { fromId: 'asbr1', toId: 'rr', label: 'iBGP Client (send-community both)', protocol: 'iBGP', bidirectional: true },
          { fromId: 'rr', toId: 'client', label: 'Reflected (ORIGINATOR_ID + CLUSTER_LIST)', protocol: 'RR Client', bidirectional: true },
        ],
      },
      keyTakeaways: [
        'Route Reflectors (`client -> all`, `non-client -> clients`) and Confederations replace `N * (N - 1) / 2` `iBGP` full meshes.',
        'Standard `next-hop-self` modifies only `eBGP->iBGP` next hops (`next-hop-self all` for reflected routes), while `peer-group`/templates batch outbound `UPDATE` generation.',
        'Use RFC 2918 `Route Refresh` (`soft in`) without extra RAM whenever supported, and enforce `maximum-prefix` plus `fall-over bfd` on external edges.',
      ],
    },
    {
      id: 'bgp-advanced-s7',
      heading: 'Troubleshooting & Failure Modes',
      summary: 'Diagnose BGP peering stalls in Idle/Connect/Active, RIB installation failures despite Established sessions, and best-path, community, or soft-reset faults.',
      content: [
        'Effective BGP troubleshooting separates TCP transport failures (`Idle`/`Connect`/`Active`), session negotiation errors (`NOTIFICATION` in `OpenSent`/`OpenConfirm`), `NEXT_HOP` or loop-check rejections, and subtle best-path or policy overrides. This final part maps every symptom back to the wire mechanisms and design rules covered in Parts 1–6.',
      ],
      lessons: [
        {
          id: 'bgp-advanced-s7-l1',
          heading: 'Peering Stuck in Idle, Connect, or Active',
          summary: 'Pinpoint why TCP Port 179 sessions fail to reach Established using show bgp summary states and Last reset NOTIFICATION codes.',
          content: [
            'When `show bgp ipv4 unicast summary` fails to report a prefix count (a numeric `State/PfxRcd`), the session state reveals where setup failed. Peers stuck in `Idle` either have no route in the RIB to reach the neighbor IP, are administratively disabled (`Idle (Admin)`), or tripped `maximum-prefix` (`Idle (PfxCt)`, Part 6).',
            'Peers cycling between `Connect` and `Active` (often showing `MsgRcvd 0` and `MsgSent 0` or `1`) indicate that the TCP Port `179` three-way handshake is failing (Part 2). Common causes include an intervening firewall, ACL, or CoPP policy dropping TCP `179`, asymmetric loopback sourcing missing `update-source Loopback0`, `eBGP` default `TTL 1` dropping multi-hop packets without `ebgp-multihop` (Part 1), or mismatched TCP MD5 Option `19` (`neighbor ... password`).',
            'When TCP succeeds yet the session drops immediately in `OpenSent` or `OpenConfirm`, inspect `Last reset` in `show bgp neighbors <ip>` for `NOTIFICATION` codes (Part 2). Code `2/2` (`Bad Peer AS`) signals a `remote-as` mismatch, while `2/3` (`Bad BGP Identifier`) reveals a duplicate `bgp router-id`.',
          ],
          comparisonTable: {
            headers: ['Observed State / Output', 'Primary Root Causes', 'Verification Command', 'Remediation'],
            rows: [
              ['`Idle` (no qualifier)', 'No RIB route to neighbor IP (`Loopback0` missing from IGP) or wrong peer IP', '`show ip route <peer-ip>`', 'Advertise peer `/32` loopback into IGP or verify `neighbor` address'],
              ['`Idle (Admin)` / `Idle (PfxCt)`', '`neighbor shutdown` active or `maximum-prefix` exceeded (`NOTIFICATION 6/1`)', '`show bgp neighbors <ip>`', 'Remove `shutdown` or fix upstream leak and run `clear bgp ...`'],
              ['Stuck in `Active` / `Connect`', 'ACL/firewall/CoPP blocking TCP `179`, missing `update-source`, `TTL 1` on multi-hop `eBGP`, or TCP MD5 mismatch', '`show tcp brief` / `show bgp neighbors <ip>`', 'Permit TCP `179` (+ Option `19`), add `update-source` and `ebgp-multihop`'],
              ['Flapping after `OpenSent`', '`NOTIFICATION` `2/2` (wrong `remote-as`), `2/3` (duplicate RID), or `4/0` (Hold Timer expired)', '`show bgp neighbors <ip> \\| i Last reset`', 'Align `remote-as`, assign unique `bgp router-id`, and verify bidirectional keepalives'],
            ],
          },
          keyTakeaways: [
            'A peer stuck in `Active` with `MsgRcvd 0` means the TCP Port `179` three-way handshake failed (firewall, `TTL 1`, `update-source`, or MD5).',
            '`Idle` points to missing RIB reachability to the peer IP, `shutdown` (`Admin`), or `maximum-prefix` (`PfxCt`).',
            '`show bgp neighbors <ip>` exposes exact `NOTIFICATION` codes (`2/2` `Bad Peer AS`, `2/3` duplicate RID) explaining `OpenSent` resets.',
          ],
        },
        {
          id: 'bgp-advanced-s7-l2',
          heading: 'Routes Present in BGP Table Yet Missing from RIB or Dropped',
          summary: 'Resolve inaccessible next-hops (* without >), RIB-failure AD losses, AS_PATH/RR loop drops, and legacy synchronization stalls.',
          content: [
            'An `Established` peering does not guarantee routes enter the forwarding table. When `show bgp ipv4 unicast <prefix>` shows `*` (valid) without `>` (best) and labels the next hop `inaccessible`, the `NEXT_HOP` IP has no route in the local RIB—typically because an ASBR omitted `neighbor <ip> next-hop-self` toward its `iBGP` peers or RR (Parts 3, 5, and 6).',
            'If `show bgp` displays `r>` (`RIB-failure`), BGP selected a best path yet lost to a lower Administrative Distance source in the RIB—for instance, OSPF (`AD 110`) or EIGRP (`AD 90`) defeating `iBGP` (`AD 200`). Run `show bgp ipv4 unicast rib-failure` to view the competing protocol.',
            'Silent inbound drops also occur when loop checks reject valid traffic patterns: shared-ASN MPLS customer sites drop peer updates on `AS_PATH` unless PE `as-override` or CE `allowas-in` is configured (Part 6), while redundant RRs sharing a `bgp cluster-id` drop cross-reflections carrying their own Cluster ID when a client loses its direct RR link (Parts 4 and 6). Finally, verify `no synchronization` is active if `iBGP` routes fail to advertise to `eBGP` peers (Part 5).',
          ],
          keyTakeaways: [
            '`*` without `>` (`inaccessible`) indicates missing RIB reachability to `NEXT_HOP` (usually solved by `next-hop-self` on edge ASBRs).',
            '`r>` (`RIB-failure`) means a lower-AD route (such as OSPF `110` vs `iBGP` `200`) already owns that prefix in the RIB.',
            'Missing routes on shared-ASN sites or redundant RRs stem from `AS_PATH` (`as-override`/`allowas-in`) or `CLUSTER_LIST` loop checks.',
          ],
        },
        {
          id: 'bgp-advanced-s7-l3',
          heading: 'Best-Path Surprises, Stripped Communities & Soft-Reset Errors',
          summary: 'Correct unexpected MED/Origin/Age tie-breakers, missing send-community propagation, and soft-in failures on legacy peers.',
          content: [
            'When BGP selects an unexpected path despite manual tuning, inspect `show bgp ipv4 unicast <prefix> best-path-reason` to locate the exact tie-breaker (Part 5). Common surprises include `ORIGIN` `i` beating `ORIGIN` `?` at Step 5 before `MED` is checked, `AS_PATH` length at Step 4 letting `iBGP` beat `eBGP`, arrival-order `MED` variance without `bgp deterministic-med`, missing `MED` defaulting to `0` without `missing-as-worst`, and Step 10 oldest `eBGP` path overriding a lower Router ID without `bgp bestpath compare-routerid`.',
            'For multi-homed load balancing, `maximum-paths 2` ignores equal-length paths from two different ISPs until `bgp bestpath as-path multipath-relax` is added (Part 5). Similarly, if traffic-engineering or `no-export` communities disappear across `iBGP` peers, verify `neighbor <ip> send-community both` is configured under `address-family ipv4 unicast` (Part 4).',
            'Editing an inbound `route-map` followed by `clear bgp ipv4 unicast <ip> soft in` can return `% BGP: Inbound soft reconfiguration not enabled`. This message appears when the peer did not negotiate RFC 2918 Route Refresh Capability Code `2` in `OPEN` (Parts 2 and 6), requiring `neighbor <ip> soft-reconfiguration inbound` before soft-in works.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Four-Command BGP Triage Workflow',
            body: 'Start with `show bgp ipv4 unicast summary` to check TCP/FSM health, run `show bgp neighbors <ip>` for `Last reset` and capabilities, inspect `show bgp ipv4 unicast <prefix> best-path-reason` for tie-breakers, and verify `show ip route <next-hop>` for recursive `NEXT_HOP` resolution.',
          },
          keyTakeaways: [
            'Use `show bgp ipv4 unicast <prefix> best-path-reason` to separate Steps 1–5 policy/origin wins from `MED`, `multipath-relax`, or Step 10 age ties.',
            'Missing communities (`no-export`) across `iBGP` peers almost always mean `send-community` was omitted under `ipv4 unicast`.',
            '`% BGP: Inbound soft reconfiguration not enabled` indicates a peer lacking Route Refresh (`RFC 2918`) without `soft-reconfiguration inbound`.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'Peer Stuck in Active with MsgRcvd 0 (TCP 179 Handshake Failure)',
          triggerCondition: '`show bgp summary` shows a neighbor in `Active` or cycling `Connect`/`Active` with `MsgRcvd 0` and `MsgSent` `0` or `1`.',
          behavior:
            'BGP attempts TCP Port `179` three-way handshakes (see Parts 1 and 2), yet packets are blocked by an ACL/firewall, dropped due to `eBGP` `TTL 1` over loopbacks, sourced from the wrong interface without `update-source`, or dropped by TCP MD5 Option `19` mismatches.',
          remediation:
            'Permit TCP Port `179` (and Option `19` if using MD5) bidirectionally, align `update-source Loopback0`, and configure `ebgp-multihop` or `ttl-security` for non-direct `eBGP`.',
          relatedProtocol: 'BGP FSM & TCP 179 (Parts 1 & 2)',
        },
        {
          title: 'RR Clients Mark External Routes Inaccessible (* Without >)',
          triggerCondition: 'Edge ASBR R4 peers with an ISP via `198.51.100.0/30` (excluded from OSPF/EIGRP) and advertises prefixes to RR R1 without `next-hop-self`.',
          behavior:
            'RR R1 reflects the prefix to Client R3 preserving `NEXT_HOP` `198.51.100.2` (see Parts 3, 5, and 6). Because R3 has no RIB route to `198.51.100.2`, R3 disqualifies the path before Step 1 and never installs it into the RIB.',
          remediation:
            'Configure `neighbor <RR-IP> next-hop-self` on every ASBR (or advertise external transit subnets passively in the IGP).',
          relatedProtocol: 'BGP NEXT_HOP & Route Reflection (Parts 3, 5 & 6)',
        },
        {
          title: 'Redundant Route Reflectors Drop Cross-Reflected Prefixes',
          triggerCondition: 'RR1 and RR2 share `bgp cluster-id 10.255.0.100`, and Client-A loses its direct `iBGP` session to RR2.',
          behavior:
            'RR1 reflects Client-A routes to RR2 stamped with `CLUSTER_LIST` `[10.255.0.100]` (see Parts 4 and 6); RR2 detects its own Cluster ID and drops the `UPDATE` per RFC 4456 loop prevention.',
          remediation:
            'Keep an `iBGP` mesh between RR1 and RR2 and ensure every client peers redundantly with both RRs (or use distinct Cluster IDs when RR redundancy depends on inter-RR reflection).',
          relatedProtocol: 'BGP Route Reflection (Parts 4 & 6)',
        },
        {
          title: 'Default send-community Stripping Leaks no-export Prefixes',
          triggerCondition: 'An edge router attaches `no-export` (`0xFFFFFF01`) inbound via a `route-map`, yet omits `send-community` toward `iBGP` peers under `ipv4 unicast`.',
          behavior:
            'Cisco IOS-XE strips standard and extended communities outbound by default under `ipv4 unicast` (see Part 4), so downstream `iBGP` routers never receive `no-export` and advertise the route out secondary `eBGP` links.',
          remediation:
            'Configure `neighbor <peer|group> send-community both` on all `iBGP` neighbors and Route Reflectors.',
          relatedProtocol: 'BGP Communities (Part 4)',
        },
        {
          title: 'Order-Dependent or Missing MED Tie-Breaker Surprises',
          triggerCondition: 'Router receives paths from multiple ISPs with inconsistent `MED` values or from a peer omitting `MED` alongside a peer sending `MED 100`.',
          behavior:
            'Without `bgp deterministic-med`, sequential arrival-order comparisons let a third AS break ties inconsistently, while an omitted `MED` defaults to `0` (best) and beats `MED 100` (see Part 5).',
          remediation:
            'Enable `bgp deterministic-med` globally, add `bgp bestpath med missing-as-worst` so omitted `MED` equals `4,294,967,294`, and enable `bgp always-compare-med` only when cross-AS `MED` comparison is required.',
          relatedProtocol: 'BGP MED Best-Path (Part 5)',
        },
        {
          title: 'Oldest eBGP Route Overrides Lower Router ID',
          triggerCondition: 'ISP-B (RID `198.51.100.2`) establishes its `eBGP` session first; ISP-A (RID `192.0.2.1`) connects later with identical attributes through Step 8.',
          behavior:
            'Best-Path Step 10 retains ISP-B active solely because its `eBGP` route is older to prevent flapping (see Part 5), ignoring ISP-A’s lower Router ID at Step 11.',
          remediation:
            'Configure `bgp bestpath compare-routerid` if deterministic lowest-RID tie-breaking is preferred over flap avoidance.',
          relatedProtocol: 'BGP Best-Path Step 10 (Part 5)',
        },
        {
          title: 'BGP Multipath Ignores Equal-Length Multi-ISP Routes',
          triggerCondition: '`maximum-paths 2` is configured, and the router learns `203.0.113.0/24` from AS `65002` and AS `65003` with identical `AS_PATH` length `2` and equal attributes through Step 8.',
          behavior:
            'IOS-XE installs only one path in the RIB because default `maximum-paths` requires identical `AS_PATH` contents unless relaxed (see Part 5).',
          remediation:
            'Enable `bgp bestpath as-path multipath-relax` under `address-family ipv4 unicast` to load-share across distinct upstream ISPs.',
          relatedProtocol: 'BGP Multipath (Part 5)',
        },
        {
          title: 'clear bgp * soft in Fails on Legacy Peer Without Route Refresh',
          triggerCondition: 'Engineer runs `clear bgp ipv4 unicast 198.51.100.2 soft in` after updating an inbound `route-map` toward an appliance without RFC 2918 capability.',
          behavior:
            'Because Capability Code `2` was not negotiated in `OPEN` (see Parts 2 and 6), IOS-XE outputs `% BGP: Inbound soft reconfiguration not enabled` and leaves old routes active.',
          remediation:
            'Check `show bgp neighbors <ip> | include Refresh`; if absent, configure `neighbor <ip> soft-reconfiguration inbound` (accepting the doubled `Adj-RIB-In` memory cost).',
          relatedProtocol: 'BGP Route Refresh (Parts 2 & 6)',
        },
      ],
      keyTakeaways: [
        'Isolate BGP faults sequentially: `Idle`/`Active` (`TCP 179`), `Last reset` `NOTIFICATION` codes (`OPEN`), `inaccessible`/`r>` (`NEXT_HOP`/AD), and `best-path-reason`.',
        'Verify `next-hop-self`, `send-community both`, `bgp deterministic-med`, and `Route Refresh` (`RFC 2918`) first on unexpected route propagation issues.',
        'Use `as-override`/`allowas-in` for shared customer ASNs and `bgp bestpath as-path multipath-relax` for multi-ISP load sharing.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-bgp-rr-community',
      title: 'Route Reflector, Deterministic MED, Communities & Next-Hop-Self',
      mode: 'Router Config',
      syntax: 'neighbor <ip> route-reflector-client / neighbor <ip> send-community both',
      purpose:
        'Build a scalable iBGP Route Reflector cluster with deterministic MED, community-driven Local Preference, and next-hop-self.',
      exampleConfig: `ip bgp-community new-format
ip community-list standard CL_BACKUP_LP permit 65001:80
!
route-map RM_SET_LP_FROM_COMM permit 10
 match community CL_BACKUP_LP
 set local-preference 80
route-map RM_SET_LP_FROM_COMM permit 20
!
router bgp 65001
 bgp router-id 10.255.0.1
 bgp cluster-id 10.255.0.1
 bgp deterministic-med
 bgp log-neighbor-changes
 neighbor IBGP_CLIENTS peer-group
 neighbor IBGP_CLIENTS remote-as 65001
 neighbor IBGP_CLIENTS update-source Loopback0
 neighbor 10.255.0.2 peer-group IBGP_CLIENTS
 neighbor 10.255.0.3 peer-group IBGP_CLIENTS
 !
 address-family ipv4 unicast
neighbor IBGP_CLIENTS route-reflector-client
neighbor IBGP_CLIENTS send-community both
neighbor IBGP_CLIENTS next-hop-self
neighbor 198.51.100.2 route-map RM_SET_LP_FROM_COMM in`,
      sampleOutput: `R1# show bgp ipv4 unicast 203.0.113.0/24
BGP routing table entry for 203.0.113.0/24, version 8
Paths: (1 available, best #1, table default)
Advertised to update-groups:
   2
Refresh Epoch 1
65002
  198.51.100.2 from 198.51.100.2 (198.51.100.2)
    Origin IGP, metric 0, localpref 80, valid, external, best
    Community: 65001:80`,
      annotations: [
        {
          token: 'bgp deterministic-med',
          explanation: 'Groups paths by neighbor AS before MED comparison to avoid arrival-order variance.',
        },
        {
          token: 'next-hop-self',
          explanation: 'Rewrites eBGP NEXT_HOP to R1 Loopback0; does NOT alter reflected iBGP routes unless next-hop-self all is specified.',
        },
        {
          token: 'send-community both',
          explanation: 'Preserves standard and extended communities outbound to RR clients.',
        },
      ],
    },
    {
      id: 'cmd-bgp-bestpath-reason',
      title: 'Inspect BGP Best-Path Decision & Soft Route Refresh',
      mode: 'Privileged EXEC',
      syntax: 'show bgp ipv4 unicast [<prefix>] [best-path-reason] / clear bgp ipv4 unicast <peer> soft in',
      purpose:
        'Verify neighbor capabilities, inspect exact best-path tie-breakers, and trigger non-disruptive Route Refresh.',
      exampleConfig: `R1# show bgp ipv4 unicast 203.0.113.0/24 best-path-reason
R1# clear bgp ipv4 unicast 198.51.100.2 soft in`,
      sampleOutput: `BGP routing table entry for 203.0.113.0/24, version 12
Paths: (2 available, best #1, table default)
65002
  198.51.100.2 from 198.51.100.2 (198.51.100.2)
    Origin IGP, metric 0, localpref 200, valid, external, best
    Bestpath Reason: higher localpref
65003
  192.0.2.2 from 192.0.2.2 (192.0.2.2)
    Origin IGP, metric 0, localpref 100, valid, external`,
      annotations: [
        {
          token: 'Bestpath Reason: higher localpref',
          explanation: 'IOS XE 17.6+ directly prints which step broke the tie.',
        },
        {
          token: 'soft in',
          explanation: 'Sends an RFC 2918 Route Refresh request without resetting TCP 179.',
        },
      ],
    },
    {
      id: 'cmd-bgp-multipath-relax',
      title: 'Cross-AS BGP Multipath & Always-Compare-MED',
      mode: 'Router Config',
      syntax: 'bgp bestpath as-path multipath-relax / maximum-paths <n>',
      purpose:
        'Load-balance across equal-length AS_PATHs from different upstream ISPs.',
      exampleConfig: `router bgp 65001
 bgp always-compare-med
 address-family ipv4 unicast
bgp bestpath as-path multipath-relax
maximum-paths 2`,
      sampleOutput: `R1# show ip route 203.0.113.0
Routing entry for 203.0.113.0/24
Known via "bgp 65001", distance 20, metric 0
Tag 65002, type external
Routing Descriptor Blocks:
* 198.51.100.2, from 198.51.100.2, 00:02:14 ago
* 192.0.2.2, from 192.0.2.2, 00:02:14 ago`,
      annotations: [
        {
          token: 'bgp bestpath as-path multipath-relax',
          explanation: 'Allows multipath even when equal-length AS_PATHs traverse different AS numbers.',
        },
        {
          token: 'maximum-paths 2',
          explanation: 'Installs up to 2 eBGP paths into the RIB when tied through Step 8.',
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
        'MP-BGP VPNv4/VPNv6 relies on Route Reflectors, extended communities (Route Targets), and next-hop-self across MPLS LSPs.',
      examScenario:
        'PE routers fail to exchange VPNv4 routes because send-community extended was omitted on the VPNv4 Route Reflector.',
    },
    {
      targetTopicId: 'ad-route-selection',
      targetTitle: 'Administrative Distance & Route Selection',
      relationship: 'interacts-with',
      explanation:
        'eBGP AD 20 vs. iBGP AD 200 shapes how BGP competes with OSPF/EIGRP in the RIB.',
      examScenario:
        'An iBGP route loses in the RIB to an OSPF route for the same prefix because OSPF AD 110 < iBGP AD 200.',
    },
    {
      targetTopicId: 'route-summarization',
      targetTitle: 'Route Summarization',
      relationship: 'interacts-with',
      explanation:
        'BGP aggregate-address and AS_PATH/community preservation govern ISP edge summarization.',
      examScenario:
        'Use suppress-map or unsuppress-map with Local Preference to advertise a /22 summary out both ISPs while leaking /23s asymmetrically.',
    },
  ],
  labGuide: {
    title: 'BGP Best-Path Tie-Breakers, Route Reflector & Next-Hop-Self Lab',
    estimatedMinutes: 45,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-l3-core',
    objectives: [
      'Build Loopback0 iBGP peering using a Route Reflector and verify ORIGINATOR_ID/CLUSTER_LIST.',
      'Resolve inaccessible iBGP next-hops using next-hop-self.',
      'Verify Route Refresh soft-in policy updates and AS_PATH/Local-Pref traffic engineering.',
    ],
    devices: [
      { name: 'R1', role: 'iBGP Route Reflector & eBGP Edge 1', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.12.1/30)', 'Gi2 (10.0.13.1/30)', 'Lo0 (10.255.0.1/32)'] },
      { name: 'R2', role: 'External ISP Peer (AS 65002)', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.12.2/30)', 'Gi2 (10.0.24.1/30)', 'Lo2 (203.0.113.1/24)'] },
      { name: 'R3', role: 'iBGP Client (AS 65001)', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.13.2/30)', 'Gi2 (10.0.34.1/30)', 'Lo0 (10.255.0.3/32)'] },
      { name: 'R4', role: 'iBGP Client & eBGP Edge 2 (AS 65001)', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.24.2/30)', 'Gi2 (10.0.34.2/30)', 'Lo0 (10.255.0.4/32)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Build IGP Underlay & iBGP Route Reflector',
        instruction:
          'Advertise Loopback0 /32s in OSPF Area 0, then peer R3 and R4 with R1 using update-source Loopback0 and route-reflector-client.',
        cliHint: 'neighbor 10.255.0.3 route-reflector-client',
        verificationCommand: 'show bgp ipv4 unicast summary',
        expectedResult: 'R1 shows Established sessions with R3, R4, and eBGP peer R2.',
      },
      {
        stepNumber: 2,
        title: 'Fix Inaccessible Next-Hop on R3',
        instruction:
          'Inspect 203.0.113.0/24 on R3 before and after enabling next-hop-self on R1 and R4.',
        verificationCommand: 'show bgp ipv4 unicast 203.0.113.0/24',
        expectedResult: 'Path transitions from inaccessible to valid & best (*>) and shows Originator/Cluster IDs.',
      },
      {
        stepNumber: 3,
        title: 'Test Soft Route Refresh & Best-Path Reason',
        instruction:
          'Apply Local Preference 200 inbound from R2 on R1, run clear bgp ipv4 unicast 10.0.12.2 soft in, and inspect best-path-reason on R3.',
        verificationCommand: 'show bgp ipv4 unicast 203.0.113.0/24 best-path-reason',
        expectedResult: 'R3 selects R1 due to higher localpref without dropping any TCP session.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'R3 receives 203.0.113.0/24 from RR R1, yet entry shows * without > and is absent from the RIB.',
        rootCause: 'R1 did not apply next-hop-self toward R3, and external transit 10.0.12.0/30 is absent from R3’s OSPF table.',
        fix: 'Configure neighbor next-hop-self on R1 and R4 toward iBGP peers.',
      },
      {
        symptom: 'Community 65001:80 attached by R1 disappears when received on R3.',
        rootCause: 'send-community both was omitted on the RR client peer-group.',
        fix: 'Add neighbor IBGP_CLIENTS send-community both under R1 BGP address-family ipv4 unicast.',
      },
    ],
  },
};
