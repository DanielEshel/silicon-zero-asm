import type { Topic } from '@/types/curriculum';

export const dhcpIpv4Ipv6Topic: Topic = {
  id: 'dhcp-ipv4-ipv6',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d4',
  blueprintCode: '4.2',
  title: 'DHCPv4, DHCPv6 & SLAAC',
  subtitle: 'DHCPv4 Packet Format, DORA Lifecycle, Relay & Option 82, IPv6 SLAAC vs. DHCPv6, Prefix Delegation, and Troubleshooting',
  summary:
    'Master dynamic IPv4 and IPv6 addressing from the wire up: DHCPv4 headers and DORA lease lifecycles, ip helper-address and Option 82 trust, IPv6 RA M/O/A flags for SLAAC vs. Stateless and Stateful DHCPv6, DHCPv6 Relay-Forw and Prefix Delegation, and structured troubleshooting.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 65,
  protocolTags: ['DHCP', 'IPv6', 'Services'],
  rfcReferences: [
    'RFC 2131 (DHCPv4)',
    'RFC 2132 (DHCPv4 Options & BOOTP Extensions)',
    'RFC 3046 (Option 82 Relay Agent Info)',
    'RFC 4861 (IPv6 Neighbor Discovery)',
    'RFC 4862 (IPv6 SLAAC)',
    'RFC 8415 (DHCPv6)',
  ],
  officialDocs: [
    {
      title: 'IP Addressing: DHCP Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipaddr_dhcp/configuration/xe-17/ipaddr-dhcp-xe-17-book.html',
      note: 'DHCPv4 server pools, ip helper-address, smart-relay, Option 82 trust-all, and VRF-aware relay.',
    },
    {
      title: 'IPv6 Addressing & Basic Services (SLAAC / DHCPv6 / PD), IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipv6_basic/configuration/xe-17/ip6b-xe-17-book.html',
      note: 'RA M/O/A flags, Stateless vs. Stateful DHCPv6, DHCPv6 relay destination, and Prefix Delegation.',
    },
    {
      title: 'RFC 2131: Dynamic Host Configuration Protocol (DHCPv4)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2131',
    },
    {
      title: 'RFC 2132: DHCP Options and BOOTP Vendor Extensions',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2132',
    },
    {
      title: 'RFC 3046: DHCP Relay Agent Information Option (Option 82)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc3046',
    },
    {
      title: 'RFC 4861: Neighbor Discovery for IP version 6 (IPv6)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4861',
    },
    {
      title: 'RFC 4862: IPv6 Stateless Address Autoconfiguration (SLAAC)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4862',
    },
    {
      title: 'RFC 8415: Dynamic Host Configuration Protocol for IPv6 (DHCPv6)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc8415',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'End Host / Client Endpoint',
      roleInDomain: 'DHCPv4 Client, IPv6 SLAAC/DHCPv6 Requester',
      protocolExchange:
        'Sends DHCPv4 broadcast DORA (`255.255.255.255`, UDP 68->67), listens for ICMPv6 RAs (`FF02::1`), and sends DHCPv6 Solicit/Info-Req to `FF02::1:2` (UDP 546->547).',
      failureImpact:
        'Receives dual SLAAC + Stateful addresses if RA `A` bit remains 1, or loses its default gateway if RA is suppressed during Stateful DHCPv6.',
    },
    {
      equipmentType: 'Access Switch (Catalyst Layer 2)',
      roleInDomain: 'DHCP Snooping & Option 82 Insertion Point',
      protocolExchange:
        'Inspects untrusted client DHCPv4 frames, drops rogue DHCPOFFERs, and inserts Option 82 (Circuit-ID / Remote-ID) while leaving `giaddr = 0.0.0.0`.',
      failureImpact:
        'Causes silent upstream DHCPv4 drops on the relay router unless `ip dhcp relay information trust-all` (or `no ip dhcp snooping information option`) is configured.',
    },
    {
      equipmentType: 'First-Hop Gateway / Relay Router',
      roleInDomain: 'DHCPv4/v6 Relay Agent & ICMPv6 RA Originator',
      protocolExchange:
        'Sets `giaddr` and unicasts DHCPv4 to `ip helper-address`, sets `M`/`O`/`A` bits in ICMPv6 RAs, and relays `FF02::1:2` via `ipv6 dhcp relay destination`.',
      failureImpact:
        'Missing `vrf` on helper/relay addresses, untrusted Option 82, or unintended UDP broadcast forwarding (TFTP/DNS/TACACS) breaks lease delivery or triggers security alerts.',
    },
    {
      equipmentType: 'Central DHCP Server / ISP Delegating Router',
      roleInDomain: 'IPv4/IPv6 Pool Allocator & `IA_PD` Delegating Router',
      protocolExchange:
        'Matches `giaddr` / link-address to select the target subnet pool, returns unicast Offer/Ack or Relay-Reply, and delegates aggregate `/48` prefixes via `IA_PD`.',
      failureImpact:
        'Lacking a return route to `giaddr` or the delegated `IA_PD` prefix causes Offers/Replies or branch IPv6 return traffic to blackhole.',
    },
  ],
  prerequisites: ['vrf-lite'],
  relatedTopicIds: ['ipv6-first-hop-security', 'vrf-lite', 'router-security-copp-urpf'],
  sections: [
    {
      id: 'dhcp-ipv4-ipv6-s1',
      heading: 'DHCPv4 Architecture & Packet Format',
      summary:
        'Examine DHCPv4 client, relay, and server roles over UDP ports 67 and 68 alongside every wire field of the 236-byte fixed header, Magic Cookie, and Option TLVs.',
      content: [
        'Dynamic Host Configuration Protocol for IPv4 (DHCPv4, RFC 2131) automates host IP assignment, subnet masks, default gateways, and DNS parameters without manual static configuration. This part establishes the client, relay, and server transport roles over UDP ports `67` and `68`, walks through every byte of the 236-byte fixed header and Magic Cookie, and explains the Type-Length-Value (TLV) option framework used throughout the DORA handshake (Part 2) and relay operations (Part 3).',
      ],
      lessons: [
        {
          id: 'dhcp-ipv4-ipv6-s1-l1',
          heading: 'Dynamic Addressing Roles & UDP Transport (Ports 67/68)',
          summary:
            'Understand how unaddressed DHCPv4 hosts communicate over UDP ports 67 and 68 and how client, relay, and server roles interact.',
          content: [
            'An unconfigured IPv4 host boots with no IP address, subnet mask, or default gateway, so it cannot resolve ARP or route packets off-subnet. DHCPv4 solves this bootstrap problem by exchanging messages inside UDP datagrams using two reserved ports: `67` (`bootps`, server/relay) and `68` (`bootpc`, client).',
            'When obtaining an initial lease on a local LAN, the client sends from source IP `0.0.0.0` (UDP port `68`) to the limited broadcast IP `255.255.255.255` (UDP port `67`), and Ethernet destination MAC `FF:FF:FF:FF:FF:FF`. The server responds from UDP port `67` toward port `68`, either as a local broadcast or a unicast frame directed to the client’s hardware address depending on the Broadcast flag.',
            'Because routers drop limited broadcasts at Layer 3 boundaries, centralized DHCP architectures insert a first-hop relay agent (Part 3) between clients and servers. The relay agent intercepts UDP port `67` broadcasts and forwards them as unicast UDP port `67` packets to the remote server, while the server returns replies to the relay’s UDP port `67`.',
          ],
          sequence: [
            {
              label: 'Client Bootstraps at Layer 2/3',
              detail: 'Host transmits from `0.0.0.0:68` to `255.255.255.255:67` because it has neither an IP address nor a gateway MAC.',
            },
            {
              label: 'Local Server or Relay Receives UDP 67',
              detail: 'Either an on-link DHCP server inspects the message directly, or a first-hop router relay intercepts the UDP `67` broadcast and unicasts it to the remote server (Part 3).',
            },
            {
              label: 'Server Targets Client or Relay',
              detail: 'The server sends responses from UDP `67` to client UDP `68` (when on-link) or to the relay agent’s UDP `67` (when relayed).',
            },
            {
              label: 'Bound Host Uses Unicast Renewals',
              detail: 'Once bound to a lease, the host communicates via standard unicast UDP `68` to `67` directly with the server at renewal time (Part 2).',
            },
          ],
          comparisonTable: {
            headers: ['Exchange Direction', 'Source IP / UDP Port', 'Destination IP / UDP Port', 'When Used'],
            rows: [
              ['Client -> Server (Bootstrap)', '`0.0.0.0` / `68`', '`255.255.255.255` / `67`', 'Initial Discover and Request before lease binding'],
              ['Client -> Server (Bound)', 'Leased Client IP / `68`', 'DHCP Server IP / `67`', 'Unicast `T1` Renew, Release, or Inform (Part 2)'],
              ['Server -> Client (On-Link)', 'DHCP Server IP / `67`', '`255.255.255.255` or `yiaddr` / `68`', 'Offer, Ack, or Nak on the same Layer 2 broadcast domain'],
              ['Relay <-> Server (Off-Link)', 'Relay IP (`67`) / Server IP (`67`)', 'Server IP (`67`) / `giaddr` (`67`)', 'Cross-subnet relay forwarding via `ip helper-address` (Part 3)'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'Why Client-to-Server Uses Separate Fixed Ports 68 and 67',
            body: 'Inherited from BOOTP (RFC 951), fixed client port `68` prevents an unaddressed host from colliding with random ephemeral ports and ensures replies broadcast on the local segment are processed only by DHCP client listeners rather than other hosts’ applications.',
          },
          keyTakeaways: [
            'DHCPv4 clients listen on UDP port `68`, while servers and relay return paths listen on UDP port `67`.',
            'Unaddressed hosts transmit from `0.0.0.0` to `255.255.255.255` during initial discovery.',
            'Off-subnet servers rely on a Layer 3 relay agent forwarding UDP `67` traffic across routed boundaries (Part 3).',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s1-l2',
          heading: 'DHCPv4 Fixed Header & Magic Cookie',
          summary:
            'Inspect every field of the 236-byte BOOTP-derived fixed DHCPv4 header and the 4-byte Magic Cookie in exact wire order.',
          content: [
            'Every DHCPv4 message begins with a fixed 236-byte header derived directly from BOOTP, followed by a 4-byte Magic Cookie (`0x63825363`) that signals the start of DHCP options. Retaining this fixed layout keeps DHCPv4 backward-compatible with legacy BOOTP relays.',
            'Inside the fixed header, `op` indicates direction (`1` for `BOOTREQUEST`, `2` for `BOOTREPLY`), `xid` ties all frames of one transaction together, and the 1-bit `B` (Broadcast) flag tells the server or relay whether the client needs a broadcast reply before its IP stack is active. Four 32-bit IP fields (`ciaddr`, `yiaddr`, `siaddr`, `giaddr`) separate the client’s current IP, newly offered IP, bootstrap server IP, and relay gateway IP.',
            'The client’s Layer 2 MAC address occupies the first `hlen` (`6`) bytes of the 16-byte `chaddr` field, allowing servers to track leases and relays to unicast frames before ARP exists. Large `sname` (`64` bytes) and `file` (`128` bytes) fields remain zero-padded unless used for network booting or option overloading (RFC 2132).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-dhcpv4-fixed-header',
              title: 'DHCPv4 Fixed Header & Magic Cookie (RFC 2131 / RFC 2132)',
              subtitle: '236-byte BOOTP-compatible fixed header plus 4-byte Magic Cookie preceding variable-length Options',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17, 255.255.255.255 or Unicast)',
                'UDP (src 68, dst 67 or 67 <-> 67)',
                'DHCPv4 Fixed Header + Magic Cookie (240 B)',
              ],
              totalOverheadBytes: '240 bytes fixed (236 B header + 4 B Magic Cookie) + variable Options (min 300 B total payload for BOOTP alignment)',
              fields: [
                {
                  name: 'op (Operation Code)',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '1 (BOOTREQUEST)',
                  description: 'Message direction: 1 = BOOTREQUEST (client to server/relay), 2 = BOOTREPLY (server/relay to client).',
                  colorTone: 'blue',
                },
                {
                  name: 'htype (Hardware Type)',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '1 (Ethernet)',
                  description: 'ARP hardware address type code (1 for 10/100/1000Mb Ethernet).',
                  colorTone: 'zinc',
                },
                {
                  name: 'hlen (Hardware Addr Length)',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '6',
                  description: 'Length in octets of the hardware address stored in chaddr (6 for IEEE 802 MAC addresses).',
                  colorTone: 'zinc',
                },
                {
                  name: 'hops (Relay Hop Count)',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '0 (local) / 1 (relayed)',
                  description: 'Initialized to 0 by the client and incremented by 1 at each relay agent; packets exceeding the relay hop threshold (up to 16) are discarded.',
                  colorTone: 'amber',
                },
                {
                  name: 'xid (Transaction ID)',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x3903F326',
                  description: 'Random 32-bit identifier chosen by the client so it can match incoming Offer, Ack, or Nak replies to its active request.',
                  colorTone: 'cyan',
                },
                {
                  name: 'secs (Seconds Elapsed)',
                  bits: '16 bits',
                  offset: 'Bytes 8–9',
                  valueExample: '0',
                  description: 'Seconds elapsed since the client began acquisition or renewal; relays or servers can prioritize retrying clients with higher secs.',
                  colorTone: 'zinc',
                },
                {
                  name: 'B (Broadcast Flag)',
                  bits: '1 bit',
                  offset: 'Byte 10, bit 0 (MSB)',
                  valueExample: '1 (0x8000) or 0',
                  description: 'When set to 1, asks servers/relays to broadcast DHCPOFFER and DHCPACK to 255.255.255.255 because the client cannot receive unicast frames prior to IP binding.',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved Flags',
                  bits: '15 bits',
                  offset: 'Byte 10, bits 1–7 & Byte 11',
                  valueExample: '0',
                  description: 'Must be set to 0 by senders and ignored by receivers per RFC 2131.',
                  colorTone: 'zinc',
                },
                {
                  name: 'ciaddr (Client IP Address)',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0.0.0.0 (DORA) / 10.10.10.50 (Renew)',
                  description: 'Client’s existing IPv4 address; remains 0.0.0.0 during initial DORA and is populated only when the client is in BOUND, RENEWING, or REBINDING state (or DHCPINFORM).',
                  colorTone: 'emerald',
                },
                {
                  name: 'yiaddr (Your IP Address)',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '10.10.10.50',
                  description: 'The IPv4 address the server is offering (DHCPOFFER) or confirming (DHCPACK) to the client.',
                  colorTone: 'emerald',
                },
                {
                  name: 'siaddr (Next Server IP Address)',
                  bits: '32 bits',
                  offset: 'Bytes 20–23',
                  valueExample: '10.255.20.20',
                  description: 'IPv4 address of the next bootstrap server (such as a TFTP server for PXE or Zero Touch Provisioning), populated by the DHCP server when needed.',
                  colorTone: 'blue',
                },
                {
                  name: 'giaddr (Relay Agent IP Address)',
                  bits: '32 bits',
                  offset: 'Bytes 24–27',
                  valueExample: '0.0.0.0 (local) / 10.10.10.1 (relayed)',
                  description: 'Set to 0.0.0.0 by clients; populated by the first-hop Layer 3 relay (ip helper-address) with its ingress interface IP so the server can select the matching subnet pool and return replies (Part 3).',
                  colorTone: 'rose',
                },
                {
                  name: 'chaddr (Client Hardware Address)',
                  bits: '128 bits (16 bytes)',
                  offset: 'Bytes 28–43',
                  valueExample: '00:50:56:AA:BB:CC + 10 zero bytes',
                  description: 'Client Layer 2 MAC address in the first hlen (6) bytes, right-padded with zeros; used for lease binding and Layer 2 unicast delivery.',
                  colorTone: 'violet',
                },
                {
                  name: 'sname (Server Host Name)',
                  bits: '512 bits (64 bytes)',
                  offset: 'Bytes 44–107',
                  valueExample: '0x00... (64 zero bytes)',
                  description: 'Optional null-terminated server host name string, or repurposed for extra options if Option 52 (Overload) is set.',
                  colorTone: 'zinc',
                },
                {
                  name: 'file (Boot File Name)',
                  bits: '1024 bits (128 bytes)',
                  offset: 'Bytes 108–235',
                  valueExample: '0x00... (128 zero bytes)',
                  description: 'Optional null-terminated boot image filename, or repurposed for extra options if Option 52 (Overload) is set.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Magic Cookie',
                  bits: '32 bits',
                  offset: 'Bytes 236–239',
                  valueExample: '0x63825363',
                  description: 'Fixed 4-octet pattern (99.130.83.99) distinguishing DHCPv4 TLV options from generic BOOTP vendor fields.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            'The fixed DHCPv4 header spans `236` bytes (`Bytes 0–235`), followed immediately by the 4-byte Magic Cookie `0x63825363`.',
            '`xid` correlates client requests with replies, `ciaddr` holds an already-bound client IP, `yiaddr` carries the server’s assigned IP, and `giaddr` identifies the client’s gateway relay.',
            'The 1-bit `B` flag (`Byte 10, bit 0`) controls whether servers and relays return `DHCPOFFER` and `DHCPACK` as broadcasts (`B=1`) or unicast (`B=0`).',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s1-l3',
          heading: 'DHCPv4 Options TLV Structure & Core Option Codes',
          summary:
            'Understand how variable-length DHCPv4 Options follow the Magic Cookie using Type-Length-Value encoding and what key option codes carry.',
          content: [
            'Immediately after the Magic Cookie at byte `240`, DHCPv4 carries extensible configuration parameters as Type-Length-Value (TLV) options defined in RFC 2132. This TLV structure allows DHCPv4 to carry message types, lease timers, routing parameters, DNS resolvers, and relay metadata without altering the fixed header.',
            'Each standard option begins with a 1-byte `Code` (`1`–`254`) and a 1-byte `Length` (`0`–`255`) stating the byte count of the `Value` payload that follows. Only two special options omit `Length` and `Value` and occupy a single byte: Option `0` (`Pad`, for alignment) and Option `255` (`End`, marking the end of valid options before trailing BOOTP padding).',
            'Option `53` (`DHCP Message Type`) is mandatory in every DHCPv4 message because `op` alone cannot distinguish Discover, Offer, Request, Ack, Nak, Decline, Release, or Inform. Beyond core network parameters like Subnet Mask (`1`), Router (`3`), and DNS (`6`), enterprise deployments use Option `82` for switch snooping context (Part 3) and vendor options such as Option `150` (`TFTP` server list for Cisco IP phones).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-dhcpv4-option-tlv',
              title: 'DHCPv4 Option TLV Format (RFC 2132)',
              subtitle: 'Variable-length Type-Length-Value option structure starting immediately after the Magic Cookie (Byte 240+)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17)',
                'UDP (68 <-> 67)',
                'DHCPv4 Fixed Header + Magic Cookie (240 B)',
                'DHCPv4 Option TLVs',
              ],
              totalOverheadBytes: '2 bytes header + N-byte value per TLV (1 byte total for Code 0 Pad and Code 255 End)',
              fields: [
                {
                  name: 'Option Code (Type)',
                  bits: '8 bits',
                  offset: 'Byte 0 (of option)',
                  valueExample: '53 (0x35) / 3 / 6 / 82',
                  description: 'Identifies the DHCP option (1–254 variable-length TLVs; 0 = 1-byte Pad, 255 = 1-byte End marker).',
                  colorTone: 'blue',
                },
                {
                  name: 'Option Length',
                  bits: '8 bits',
                  offset: 'Byte 1 (of option)',
                  valueExample: '1 (for Opt 53) / 4 (for Opt 3)',
                  description: 'Number of octets in the Option Value field immediately following (0–255); omitted for Code 0 and Code 255.',
                  colorTone: 'amber',
                },
                {
                  name: 'Option Value',
                  bits: 'Variable (8 × Length bits)',
                  offset: 'Bytes 2..(1 + Length)',
                  valueExample: '0x01 (Discover) / 10.10.10.1 (Opt 3)',
                  description: 'Option payload encoded per option specification (for example, 1-byte message type for Opt 53, 4-byte IPv4 addresses for Opts 1/3/6/50/54, or nested sub-options for Opt 82).',
                  colorTone: 'emerald',
                },
                {
                  name: 'End Option (Code 255)',
                  bits: '8 bits',
                  offset: 'Final option byte',
                  valueExample: '255 (0xFF)',
                  description: 'Single-octet terminator telling parsers to stop reading options; any remaining octets up to the 300-byte minimum payload are zero padding.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Option Code', 'Option Name', 'Length', 'Role in DHCPv4 Exchange'],
            rows: [
              ['`53`', 'DHCP Message Type', '1 byte', 'Mandatory; specifies Discover (`1`), Offer (`2`), Request (`3`), Decline (`4`), Ack (`5`), Nak (`6`), Release (`7`), or Inform (`8`)'],
              ['`50`', 'Requested IP Address', '4 bytes', 'Sent by client in `DHCPREQUEST` (and optionally `DHCPDISCOVER`) to claim an offered or prior IPv4 address'],
              ['`51`', 'IP Address Lease Time', '4 bytes', 'Lease duration in seconds (unsigned 32-bit integer) assigned by the server in Offer/Ack'],
              ['`54`', 'Server Identifier', '4 bytes', 'IPv4 address of the selected DHCP server; identifies which server Offer the client accepts'],
              ['`1`', 'Subnet Mask', '4 bytes', 'Network mask paired with `yiaddr`; must precede Option `3` if both appear per RFC 2132'],
              ['`3`', 'Router (Default Gateway)', '4 × N bytes', 'Ordered list of default gateway IPv4 addresses on the client’s subnet'],
              ['`6`', 'Domain Name Server', '4 × N bytes', 'Ordered list of DNS resolver IPv4 addresses for the client'],
              ['`82`', 'Relay Agent Information', 'Variable', 'Inserted by L2 snooping switches or L3 relays to carry Circuit-ID and Remote-ID sub-options (Part 3)'],
              ['`255`', 'End', '0 (1 byte total)', 'Marks the termination of all DHCPv4 options inside the packet'],
            ],
          },
          keyTakeaways: [
            'DHCPv4 options begin at byte `240` using 1-byte `Code`, 1-byte `Length`, and variable `Value` TLVs (except 1-byte Pad `0` and End `255`).',
            'Option `53` is required in every DHCPv4 message to distinguish the eight message types within `BOOTREQUEST` and `BOOTREPLY`.',
            'Options `50`, `51`, and `54` coordinate lease selection and duration, while Options `1`, `3`, `6`, and `82` carry subnet, routing, DNS, and relay metadata.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'diag-dhcp-relay-chain',
        title: 'Campus DHCPv4 / DHCPv6 Relay & Snooping Path',
        caption: 'End-to-end packet flow from host broadcast/multicast through L2 snooping switch and L3 relay to central server and ISP delegating router.',
        nodes: [
          { id: 'client', label: 'Client Host', role: 'DORA / SLAAC / SARR', x: 10, y: 50, tone: 'emerald' },
          { id: 'sw1', label: 'SW1 (Access)', role: 'DHCP Snooping + Opt 82', x: 35, y: 50, tone: 'amber' },
          { id: 'r1', label: 'R1 (First-Hop)', role: 'ip helper / ipv6 dhcp relay', x: 62, y: 50, tone: 'blue' },
          { id: 'srv', label: 'DHCP-SRV', role: 'Central DHCPv4/v6 Pool', x: 88, y: 26, tone: 'violet' },
          { id: 'isp', label: 'ISP-RTR', role: 'IA_PD Delegating Router', x: 88, y: 74, tone: 'cyan' },
        ],
        links: [
          { fromId: 'client', toId: 'sw1', label: 'UDP 67 Bcast / FF02::1:2', protocol: 'DHCP', bidirectional: true },
          { fromId: 'sw1', toId: 'r1', label: 'Opt 82 (giaddr=0.0.0.0)', protocol: '802.1Q', bidirectional: true },
          { fromId: 'r1', toId: 'srv', label: 'Unicast Relay (giaddr=10.10.10.1)', protocol: 'UDP 67 / 547', bidirectional: true },
          { fromId: 'r1', toId: 'isp', label: 'Solicit IA_PD -> /48 Block', protocol: 'DHCPv6 PD', bidirectional: true },
        ],
      },
      keyTakeaways: [
        'DHCPv4 clients use UDP port `68` and servers/relays use UDP port `67` to support zero-IP bootstrap.',
        'The fixed DHCPv4 header spans `236` bytes (`op` through `file`), followed by the 4-byte Magic Cookie `0x63825363`.',
        'Key header fields include `xid` (transaction tracking), `B` flag (broadcast vs. unicast reply), `ciaddr`/`yiaddr` (client/assigned IP), `giaddr` (relay gateway IP), and `chaddr` (client MAC).',
        'Variable-length TLV options starting at byte `240` carry Option `53` message types, lease timers (`51`), server ID (`54`), gateways (`3`), DNS (`6`), and Option `82` relay info.',
      ],
    },
    {
      id: 'dhcp-ipv4-ipv6-s2',
      heading: 'DHCPv4 DORA Exchange & Lease Lifecycle',
      summary:
        'Trace the four-message DORA acquisition sequence, renewal timers T1 and T2, Nak/Decline/Release/Inform control messages, and Cisco IOS-XE server, client, and conflict-detection configuration.',
      content: [
        'Once the DHCPv4 packet layout and option codes are in place, clients acquire and manage dynamic IPv4 addresses through a defined state machine. This part walks through the initial four-way DORA exchange, explains how `T1` and `T2` timers and control messages govern lease renewals and conflicts, and covers local Cisco IOS-XE DHCPv4 server, client, and ping conflict-detection behavior.',
      ],
      lessons: [
        {
          id: 'dhcp-ipv4-ipv6-s2-l1',
          heading: 'Initial Address Acquisition: The DORA Four-Way Handshake',
          summary:
            'Follow Discover, Offer, Request, and Ack step by step and see why Request broadcasts Option 54 Server Identifier.',
          content: [
            'A freshly booted DHCPv4 host transitions from `INIT` to `BOUND` using the four-step DORA handshake: `DHCPDISCOVER`, `DHCPOFFER`, `DHCPREQUEST`, and `DHCPACK`. Every step carries a matching 32-bit `xid` (Part 1) and identifies its phase inside Option `53`.',
            'Because multiple DHCP servers may answer a single `DHCPDISCOVER` with competing `DHCPOFFER` proposals, the client selects one candidate and broadcasts its `DHCPREQUEST` to `255.255.255.255` with Option `50` (`Requested IP Address`) and Option `54` (`Server Identifier`). Broadcasting `DHCPREQUEST` simultaneously confirms the winning server and notifies unselected servers to release their tentative reservations.',
            'Before finalizing its interface IP after receiving `DHCPACK`, the client typically sends ARP probes for `yiaddr` to verify that no static host already owns that address on the local link. Only after ARP confirms uniqueness does the client enter `BOUND` state and apply its mask (Option `1`), gateway (Option `3`), and DNS servers (Option `6`).',
          ],
          sequence: [
            {
              label: '1. Discover (DHCPDISCOVER, Opt 53 = 1)',
              detail: 'Client broadcasts from `0.0.0.0:68` to `255.255.255.255:67` (`op=1`, random `xid`, `chaddr` = client MAC), optionally including Option `50` to request a previously held address.',
            },
            {
              label: '2. Offer (DHCPOFFER, Opt 53 = 2)',
              detail: 'Each eligible server reserves a candidate IP temporarily, sets `op=2`, writes the candidate address into `yiaddr`, adds Option `54` (`Server Identifier`) and Option `51` (lease time), and responds either broadcast (`B=1`) or unicast to `chaddr` (`B=0`).',
            },
            {
              label: '3. Request (DHCPREQUEST, Opt 53 = 3)',
              detail: 'Client picks one Offer and broadcasts (`255.255.255.255:67`) with Option `50` set to the chosen `yiaddr` and Option `54` set to the winning server’s IP so losing servers withdraw their Offers.',
            },
            {
              label: '4. Acknowledge (DHCPACK, Opt 53 = 5)',
              detail: 'The chosen server commits the lease binding, populates `yiaddr` and all requested options (`1`, `3`, `6`, `51`, `58`, `59`), and transmits `DHCPACK`; the client runs ARP checks and enters `BOUND`.',
            },
          ],
          comparisonTable: {
            headers: ['DORA Phase', 'Option 53', 'Destination IP (Client LAN)', 'Key Header & Option Values'],
            rows: [
              ['`DHCPDISCOVER`', '`1`', '`255.255.255.255`', '`op=1`, `ciaddr=0.0.0.0`, `chaddr`=MAC, optional Opt `50`'],
              ['`DHCPOFFER`', '`2`', '`255.255.255.255` (`B=1`) or `yiaddr` (`B=0`)', '`op=2`, `yiaddr`=candidate IP, Opt `54`=Server IP, Opt `51`=Lease'],
              ['`DHCPREQUEST`', '`3`', '`255.255.255.255`', '`op=1`, `ciaddr=0.0.0.0`, Opt `50`=chosen IP, Opt `54`=chosen server'],
              ['`DHCPACK`', '`5`', '`255.255.255.255` (`B=1`) or `yiaddr` (`B=0`)', '`op=2`, `yiaddr`=leased IP, Opts `1`/`3`/`6`/`51`/`54`'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'Why DHCPREQUEST Uses Broadcast After Receiving a Unicast Offer',
            body: 'Even if the client already knows the winning server’s IP from Option `54` inside `DHCPOFFER`, it broadcasts `DHCPREQUEST` during initial acquisition so any other DHCP servers that sent Offers immediately know they were not chosen and return their candidate IPs to the free pool.',
          },
          keyTakeaways: [
            'DORA carries Option `53` values `1`, `2`, `3`, and `5` under a client-chosen `xid` to transition from `INIT` to `BOUND`.',
            '`DHCPREQUEST` includes Option `50` and Option `54` as a broadcast to accept one server and release competing Offers.',
            'Clients verify `yiaddr` with ARP before binding the address permanently.',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s2-l2',
          heading: 'Lease Timers (T1/T2) & Control Messages (Nak, Decline, Release, Inform)',
          summary:
            'Understand T1 renewal and T2 rebinding timers along with DHCPNAK, DHCPDECLINE, DHCPRELEASE, and DHCPINFORM behavior.',
          content: [
            'A DHCPv4 lease is temporary and governed by Option `51` (`IP Address Lease Time`), Option `58` (`T1` Renewal Time), and Option `59` (`T2` Rebinding Time). By default under RFC 2131, `T1` triggers at `50%` of the lease duration and `T2` triggers at `87.5%` if renewal fails.',
            'At `T1`, the client enters `RENEWING` and sends a unicast `DHCPREQUEST` directly to the original server with `ciaddr` set to its current IP. If the server stays unreachable through `T2`, the client enters `REBINDING` and broadcasts `DHCPREQUEST` (`ciaddr` populated, no Option `54`) so any server serving that subnet can extend the lease; if the full lease expires without `DHCPACK`, the host drops its IP and restarts DORA.',
            'Four additional Option `53` control messages handle rejections, duplicates, graceful shutdowns, and option-only queries: `DHCPNAK` (`6`) rejects an invalid or out-of-subnet lease request, `DHCPDECLINE` (`4`) reports a duplicate IP detected via ARP, `DHCPRELEASE` (`7`) returns an active lease before expiry, and `DHCPINFORM` (`8`) asks for DNS or domain options without requesting an IP lease.',
          ],
          sequence: [
            {
              label: 'T1 Expiration (50% of Lease — RENEWING)',
              detail: 'Client transmits unicast `DHCPREQUEST` (`ciaddr`=leased IP, Opt `53=3`) directly to the original server’s IP; receiving `DHCPACK` resets `T1`, `T2`, and lease timers.',
            },
            {
              label: 'T2 Expiration (87.5% of Lease — REBINDING)',
              detail: 'If no `DHCPACK` arrived during `RENEWING`, client broadcasts `DHCPREQUEST` to `255.255.255.255` (`ciaddr`=leased IP) so any available server can renew or issue `DHCPNAK`.',
            },
            {
              label: 'Server Rejection (DHCPNAK) or Lease Expiry',
              detail: 'Receiving `DHCPNAK` (or reaching `100%` lease expiry without reply) forces the client to immediately unconfigure its IP and restart `DHCPDISCOVER` from `INIT`.',
            },
            {
              label: 'Graceful Exit (DHCPRELEASE) or Conflict (DHCPDECLINE)',
              detail: 'Shutting down cleanly sends unicast `DHCPRELEASE`; failing client-side ARP duplicate detection sends `DHCPDECLINE` so the server flags the address as conflicted.',
            },
          ],
          comparisonTable: {
            headers: ['Option 53 Type', 'Name', 'Sender -> Receiver', 'Trigger & Protocol Action'],
            rows: [
              ['`1`', '`DHCPDISCOVER`', 'Client -> Broadcast', 'Initial search for available DHCP servers on the subnet'],
              ['`2`', '`DHCPOFFER`', 'Server -> Client', 'Server proposes `yiaddr` and configuration parameters'],
              ['`3`', '`DHCPREQUEST`', 'Client -> Bcast / Server', 'Accepts Offer (DORA), renews at `T1` (unicast), or rebinds at `T2` (broadcast)'],
              ['`4`', '`DHCPDECLINE`', 'Client -> Broadcast', 'Client ARP check found `yiaddr` already in use; rejects lease'],
              ['`5`', '`DHCPACK`', 'Server -> Client', 'Confirms lease binding and timers, or answers `DHCPINFORM`'],
              ['`6`', '`DHCPNAK`', 'Server -> Client', 'Denies `DHCPREQUEST` (wrong subnet or expired binding); forces DORA restart'],
              ['`7`', '`DHCPRELEASE`', 'Client -> Server (Unicast)', 'Voluntarily surrenders lease early (e.g., `ipconfig /release`)'],
              ['`8`', '`DHCPINFORM`', 'Client -> Bcast / Server', 'Statically addressed host (`ciaddr` set) fetches Options `3`/`6` without lease state'],
            ],
          },
          keyTakeaways: [
            '`T1` (`50%`) triggers unicast `DHCPREQUEST` renewal to the original server; `T2` (`87.5%`) triggers broadcast rebinding to any server.',
            '`DHCPNAK` or full lease expiration forces the host to drop its IP and restart DORA.',
            '`DHCPDECLINE` protects against duplicate IPs, `DHCPRELEASE` frees unused leases, and `DHCPINFORM` supplies options to static hosts.',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s2-l3',
          heading: 'IOS-XE DHCPv4 Server, Client & Conflict Detection',
          summary:
            'Configure local IOS-XE DHCPv4 pools and address exclusions, enable router interface DHCP clients, and verify ping conflict detection.',
          content: [
            'A Cisco IOS-XE router can operate as a local DHCPv4 server via `ip dhcp pool <name>` with `network <subnet> <mask>`, `default-router <ip>`, `dns-server <ip>`, and `lease <days>`. By default, IOS-XE can lease any host address inside the `network` statement unless statically assigned gateways, printers, and servers are reserved with the global `ip dhcp excluded-address <low-ip> [high-ip]` command.',
            'Before offering an address from a local pool, IOS-XE performs proactive conflict detection by sending ICMP echo requests to the candidate IP (default `2` ping packets with a `500` ms timeout, tuned via `ip dhcp ping packets` and `ip dhcp ping timeout`). If an echo reply arrives—or if a client reports a collision via `DHCPDECLINE`—IOS-XE records the address in its conflict database and skips it for future leases.',
            'IOS-XE stores detected collisions in the conflict table—viewed with `show ip dhcp conflict` (listing conflicted IPs, detection method `Ping` or `Gratuitous ARP`, and timestamp) and cleared with `clear ip dhcp conflict`. Conversely, to make a WAN or branch IOS-XE interface obtain its own IPv4 address dynamically from an upstream server, configure `ip address dhcp` in interface mode.',
          ],
          comparisonTable: {
            headers: ['IOS-XE Role / Task', 'Key Command', 'Operational Effect'],
            rows: [
              ['Protect static IPs on local server', '`ip dhcp excluded-address <low> [high]`', 'Prevents local `ip dhcp pool` from leasing gateway, server, or printer IPs'],
              ['Define local DHCPv4 scope', '`ip dhcp pool <name>` -> `network`, `default-router`, `dns-server`', 'Configures subnet range and Options `3`, `6`, and `51`'],
              ['Configure router interface as DHCP client', '`ip address dhcp` (interface mode)', 'Runs DORA on the interface and installs the leased IP and default route'],
              ['Verify ping / ARP address collisions', '`show ip dhcp conflict`', 'Displays IPs flagged by pre-offer ICMP ping or client `DHCPDECLINE`'],
              ['Inspect active leases and pool usage', '`show ip dhcp binding` / `show ip dhcp pool`', 'Shows MAC/Client-ID bindings, expiration timers, and pool utilization'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Configure Exclusions Before Enabling Local Pools',
            body: 'Always enter `ip dhcp excluded-address` ranges before activating a DHCP pool on a live segment. If you omit exclusions and a static host replies to the server’s pre-offer ping probe, `show ip dhcp conflict` quarantines that address permanently until cleared.',
          },
          keyTakeaways: [
            'Use `ip dhcp excluded-address` globally to stop a local IOS-XE DHCP server from leasing static gateway and server IPs.',
            'IOS-XE sends `2` ICMP pings (`500` ms timeout) before offering an IP and logs collisions or `DHCPDECLINE` events in `show ip dhcp conflict`.',
            'Configure `ip address dhcp` under an interface to make an IOS-XE router act as a DHCPv4 client.',
          ],
        },
      ],
      keyTakeaways: [
        'DORA (`Discover`, `Offer`, `Request`, `Ack`) uses `xid` and Option `53` (`1`, `2`, `3`, `5`), with `DHCPREQUEST` broadcasting Option `50` and Option `54`.',
        'Default lease timers trigger unicast renewal at `T1` (`50%`) and broadcast rebinding at `T2` (`87.5%`).',
        '`DHCPNAK`, `DHCPDECLINE`, `DHCPRELEASE`, and `DHCPINFORM` handle rejections, duplicate-IP detection, early lease return, and option-only queries.',
        'IOS-XE local servers rely on `ip dhcp excluded-address` and ping conflict detection (`show ip dhcp conflict`), while `ip address dhcp` configures a router interface as a client.',
      ],
    },
    {
      id: 'dhcp-ipv4-ipv6-s3',
      heading: 'DHCPv4 Relay Agent, giaddr & Option 82',
      summary:
        'Explain how ip helper-address forwards broadcasts across routed subnets using giaddr and hops, why eight default UDP protocols forward, how Option 82 sub-options and trust rules work, and how VRF-aware and smart-relay modes operate.',
      content: [
        'Routers block limited IPv4 broadcasts (`255.255.255.255`) at Layer 3 boundaries, preventing clients from reaching a centralized DHCPv4 server in another subnet. This part details `ip helper-address` packet rewrites (`giaddr` and `hops`), the eight default UDP broadcast protocols forwarded by IOS-XE, Option `82` sub-options and trust rules, and cross-VRF and secondary-subnet relay behavior.',
      ],
      lessons: [
        {
          id: 'dhcp-ipv4-ipv6-s3-l1',
          heading: 'Cross-Subnet Relay Mechanics (ip helper-address, giaddr & hops)',
          summary:
            'Trace how ip helper-address converts client broadcasts to unicast, sets giaddr and hops, and enables pool matching and return routing.',
          content: [
            'When clients and the DHCPv4 server reside in separate Layer 3 broadcast domains, a DHCP relay agent on the client’s first-hop gateway is mandatory. Configuring `ip helper-address <server-ip>` on the client-facing interface instructs the IOS-XE router to intercept incoming UDP port `67` broadcasts and forward them as unicast packets.',
            'Before transmitting to `<server-ip>`, the relay changes the destination IP from `255.255.255.255` to `<server-ip>`, rewrites the source IP to the router’s relay interface IP, increments `hops` by `1`, and populates `giaddr` (if currently `0.0.0.0`) with the primary IPv4 address of the client-facing ingress interface.',
            'The remote DHCPv4 server relies on `giaddr` for two purposes: matching the client to the correct IP subnet pool and addressing unicast `DHCPOFFER` and `DHCPACK` responses back to `giaddr` on UDP port `67`. When the reply arrives, the relay forwards it onto the client’s Layer 2 segment as a broadcast (`B=1`) or unicast (`B=0`) to `chaddr`.',
          ],
          sequence: [
            {
              label: 'Client Broadcasts on Local Subnet',
              detail: 'Host transmits `DHCPDISCOVER` from `0.0.0.0:68` to `255.255.255.255:67` with `giaddr=0.0.0.0` and `hops=0`.',
            },
            {
              label: 'First-Hop Gateway Rewrites Relay Fields',
              detail: 'Router with `ip helper-address` sets `giaddr` to its ingress interface primary IP, increments `hops` to `1`, sets source IP to the relay interface, and unicasts to `<server-ip>:67`.',
            },
            {
              label: 'Server Selects Pool via giaddr',
              detail: 'Central server matches `giaddr` to the target subnet scope, allocates an IP in `yiaddr`, and sends `DHCPOFFER` unicast back to `giaddr` on UDP port `67`.',
            },
            {
              label: 'Relay Delivers Reply to Client',
              detail: 'Relay router removes relay transport context and delivers `DHCPOFFER` to UDP `68` on the ingress LAN (`255.255.255.255` if `B=1`, or Layer 2 unicast to `chaddr` if `B=0`).',
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'Multi-Hop Relays Never Overwrite Non-Zero giaddr',
            body: 'Per RFC 2131, if a DHCPv4 message arrives at a second relay agent with `giaddr` already non-zero, the downstream relay increments `hops` (discarding if `hops` exceeds its maximum, up to `16`) and forwards the packet without overwriting the original `giaddr`.',
          },
          keyTakeaways: [
            '`ip helper-address` is mandatory whenever DHCPv4 clients and servers reside in different Layer 3 broadcast domains.',
            'The first relay sets `giaddr` to the ingress interface’s primary IPv4 address, increments `hops`, and unicasts to `<server-ip>`.',
            'DHCP servers use `giaddr` both to pick the right subnet pool and to route `DHCPOFFER`/`DHCPACK` back to the relay.',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s3-l2',
          heading: 'Default UDP Broadcast Forwarding (ip forward-protocol)',
          summary:
            'Recognize the eight legacy UDP ports forwarded automatically by ip helper-address and harden interfaces using no ip forward-protocol udp.',
          content: [
            'Configuring `ip helper-address` on Cisco IOS-XE does not forward DHCPv4 alone. Because global `ip forward-protocol udp` is enabled by default, adding `ip helper-address` activates unicast forwarding for eight well-known UDP broadcast services whenever a client sends to `255.255.255.255` on those ports.',
            'Alongside BOOTP/DHCP (`67`/`68`), the router forwards legacy broadcasts for Time (`37`), IEN-116 (`42`), TACACS (`49`), DNS (`53`), TFTP (`69`), NetBIOS Name Service (`137`), and NetBIOS Datagram Service (`138`) straight to the DHCP server IP as unicast traffic.',
            'In enterprise campuses, Windows NetBIOS chatter or broadcast DNS/TFTP probes forwarded to a DHCP server generate unnecessary CPU load and security alerts. Harden IOS-XE routers by disabling unused ports globally with `no ip forward-protocol udp <port-or-name>`.',
          ],
          comparisonTable: {
            headers: ['Service / Protocol', 'UDP Port', 'Default with ip helper-address', 'Hardening Command'],
            rows: [
              ['BOOTP / DHCPv4', '`67` / `68`', 'Forwarded (required)', 'Keep enabled (`ip forward-protocol udp bootps`)'],
              ['TFTP', '`69`', 'Forwarded by default', '`no ip forward-protocol udp tftp`'],
              ['DNS', '`53`', 'Forwarded by default', '`no ip forward-protocol udp domain`'],
              ['TACACS', '`49`', 'Forwarded by default', '`no ip forward-protocol udp tacacs`'],
              ['Time', '`37`', 'Forwarded by default', '`no ip forward-protocol udp time`'],
              ['IEN-116 Name Service', '`42`', 'Forwarded by default', '`no ip forward-protocol udp nameserver`'],
              ['NetBIOS Name Server', '`137`', 'Forwarded by default', '`no ip forward-protocol udp netbios-ns`'],
              ['NetBIOS Datagram', '`138`', 'Forwarded by default', '`no ip forward-protocol udp netbios-dgm`'],
            ],
          },
          keyTakeaways: [
            'Enabling `ip helper-address` forwards eight default UDP broadcast protocols (DHCP `67`/`68` plus seven legacy UDP ports `37`, `42`, `49`, `53`, `69`, `137`, `138`).',
            'Suppress unwanted unicast forwarding to the DHCP server using global `no ip forward-protocol udp <service>` commands.',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s3-l3',
          heading: 'Option 82 Sub-Options & Relay Trust Rules',
          summary:
            'Inspect the RFC 3046 Option 82 TLV sub-options inserted by Layer 2 switches and understand why IOS-XE drops untrusted Option 82 packets with zero giaddr.',
          content: [
            'Layer 2 access switches running DHCP Snooping (`ip dhcp snooping`) insert DHCP Option `82` (Relay Agent Information Option, RFC 3046) into client `BOOTREQUEST` frames to record which switch and access port originated the request. Because the Layer 2 switch does not route, it leaves `giaddr = 0.0.0.0`.',
            'Option `82` uses a nested TLV layout containing Sub-option `1` (`Agent Circuit ID`, identifying the access port and VLAN) and Sub-option `2` (`Agent Remote ID`, identifying the switch MAC address or configured hostname). Advanced relays can also append Sub-option `5` (`Link Selection`) or Sub-option `151` (`VRF Name`) for multi-tenant pools.',
            'By default, RFC 3046 and IOS-XE relay security treat any packet arriving with Option `82` already populated and `giaddr = 0.0.0.0` as potentially spoofed and silently discard it. To allow snooped frames to relay, configure `ip dhcp relay information trust-all` globally (or `ip dhcp relay information trusted` on the ingress interface), or disable Option `82` insertion on the switch (`no ip dhcp snooping information option`).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-dhcpv4-option82',
              title: 'DHCPv4 Option 82: Relay Agent Information Option (RFC 3046)',
              subtitle: 'Nested Sub-option TLV structure inserted into the Options section of client DHCPv4 requests',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17)',
                'UDP (src 68, dst 67)',
                'DHCPv4 Fixed Header + Magic Cookie (240 B)',
                'DHCPv4 Option 82 TLV',
              ],
              totalOverheadBytes: '2-byte Option 82 header + variable sub-options (typically 18–24 bytes for Circuit ID + Remote ID)',
              fields: [
                {
                  name: 'Option Code',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '82 (0x52)',
                  description: 'DHCP Option 82 identifying Relay Agent Information (RFC 3046); always placed before End Option 255.',
                  colorTone: 'blue',
                },
                {
                  name: 'Option Length',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '18 (bytes)',
                  description: 'Total byte length of all encapsulated sub-options inside Option 82 (varies with switch/relay sub-option encoding).',
                  colorTone: 'amber',
                },
                {
                  name: 'Sub-option 1 Code (Circuit ID)',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '1',
                  description: 'Sub-option type 1 (Agent Circuit ID), identifying the local access switch port and VLAN receiving the client frame.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Sub-option 1 Length',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '6 (typical Catalyst)',
                  description: 'Length in octets of the Circuit ID value (L1); common Catalyst default format uses 6 octets (VLAN + module + port).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Circuit ID Value',
                  bits: 'Variable (48 bits shown)',
                  offset: 'Bytes 4–9 (typical)',
                  valueExample: '00 04 00 0A 01 0A (VLAN 10, Port 1/0/10)',
                  description: 'Encoded circuit identifier inserted by the switch or relay; servers can match this value for port-based reservations.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Sub-option 2 Code (Remote ID)',
                  bits: '8 bits',
                  offset: 'Byte 10 (after 6-B Circuit ID)',
                  valueExample: '2',
                  description: 'Sub-option type 2 (Agent Remote ID), identifying the remote switch chassis or relay device.',
                  colorTone: 'violet',
                },
                {
                  name: 'Sub-option 2 Length',
                  bits: '8 bits',
                  offset: 'Byte 11 (typical)',
                  valueExample: '8 (typical Catalyst)',
                  description: 'Length in octets of the Remote ID value (L2); typically 6 or 8 bytes depending on MAC vs. type-length header encoding.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Remote ID Value',
                  bits: 'Variable (64 bits shown)',
                  offset: 'Bytes 12–19 (typical)',
                  valueExample: '00 06 00 11 22 33 44 55 (Switch MAC)',
                  description: 'Switch base MAC address or administrator-configured string identifying the access switch; additional sub-options (for example, 5 Link Selection, 151 VRF Name) may follow.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'The Option 82 + giaddr = 0.0.0.0 Silent Drop',
            body: 'Enabling `ip dhcp snooping` on a Catalyst access switch inserts Option `82` with `giaddr = 0.0.0.0` by default. The upstream IOS-XE router silently discards every `DHCPDISCOVER` as untrusted until you add `ip dhcp relay information trust-all` (verified via `show ip dhcp relay information trusted-sources`) or configure `no ip dhcp snooping information option` on the switch.',
          },
          keyTakeaways: [
            'Option `82` carries nested Sub-option `1` (`Circuit ID`: VLAN/port) and Sub-option `2` (`Remote ID`: switch ID).',
            'IOS-XE silently drops incoming DHCPv4 packets carrying Option `82` and `giaddr = 0.0.0.0` unless trusted.',
            'Trust snooped Option `82` frames with `ip dhcp relay information trust-all` globally or `ip dhcp relay information trusted` per interface, or disable Option `82` insertion via `no ip dhcp snooping information option` on the switch.',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s3-l4',
          heading: 'VRF-Aware DHCPv4 Relay & Smart Relay',
          summary:
            'Forward DHCPv4 requests across VRF boundaries into global or service VRFs and handle secondary interface subnets with ip dhcp smart-relay.',
          content: [
            'Enterprise networks frequently place tenant clients inside an isolated VRF (see the VRF-Lite topic) while centralizing DHCPv4 servers in either the Global Routing Table or a shared services VRF. Standard `ip helper-address <ip>` searches only the ingress interface’s own VRF table and drops packets if the server lives elsewhere.',
            'When clients sit in a VRF such as `vrf CORP` and the DHCP server sits in the Global Routing Table, configure `ip helper-address global <server-ip>` on the client interface. Conversely, when the server resides in another VRF such as `vrf SERVICES`, specify `ip helper-address vrf SERVICES <server-ip>`; IOS-XE attaches VPN sub-options (`Option 82` Sub-options `151` VRF Name and `152` Server ID Override per RFC 6607) when needed so replies route back to the client’s VRF.',
            'On interfaces configured with primary and secondary IPv4 subnets, `giaddr` defaults strictly to the primary interface IP, preventing clients on secondary subnets from matching their pool. Enabling `ip dhcp smart-relay` globally causes the router to switch `giaddr` to secondary IP addresses after three unanswered `DHCPDISCOVER` attempts.',
          ],
          comparisonTable: {
            headers: ['Relay Configuration', 'Ingress Client Scope', 'Target Server Location', 'Relay Behavior'],
            rows: [
              ['`ip helper-address <ip>`', 'Global or same VRF', 'Same routing table as client', 'Sets `giaddr` to ingress primary IP and unicasts inside same RIB'],
              ['`ip helper-address global <ip>`', 'Tenant VRF (e.g., `vrf CORP`)', 'Global Routing Table', 'Bridges request from client VRF into Global RIB'],
              ['`ip helper-address vrf <name> <ip>`', 'Global or another VRF', 'Named target VRF (`<name>`)', 'Forwards request into `<name>` RIB with VRF relay metadata'],
              ['`ip dhcp smart-relay` (global)', 'Secondary IPv4 subnet on interface', 'Central DHCPv4 server', 'Switches `giaddr` from primary IP to secondary IPs after `3` unanswered Discovers'],
            ],
          },
          keyTakeaways: [
            'Use `ip helper-address global <ip>` to reach a server in the Global Routing Table from a VRF interface, and `ip helper-address vrf <name> <ip>` to target a server in another VRF.',
            'By default, `giaddr` uses only the ingress interface’s primary IPv4 address.',
            'Configuring `ip dhcp smart-relay` allows fallback to secondary interface IPs in `giaddr` after `3` unanswered `DHCPDISCOVER` attempts.',
          ],
        },
      ],
      keyTakeaways: [
        '`ip helper-address` converts broadcast Discover/Request traffic to unicast, sets `giaddr` to the ingress primary IP, and increments `hops`.',
        'IOS-XE forwards eight default UDP protocols (`67`/`68`, `69`, `53`, `49`, `37`, `42`, `137`, `138`) unless tuned with `no ip forward-protocol udp`.',
        'Option `82` (`Circuit ID` / `Remote ID`) paired with `giaddr = 0.0.0.0` causes silent relay drops unless `ip dhcp relay information trust-all` or `trusted` is enabled.',
        'Cross-VRF helpers use `global` or `vrf <name>`, while `ip dhcp smart-relay` supports secondary subnets after three retries.',
      ],
    },
    {
      id: 'dhcp-ipv4-ipv6-s4',
      heading: 'IPv6 SLAAC, RA Flags & DHCPv6 Protocol',
      summary:
        'Master how ICMPv6 Router Advertisement M, O, and A flags coordinate SLAAC, Stateless DHCPv6, and Stateful DHCPv6 alongside the DHCPv6 message header, DUID, IA_NA, IA_PD, Rapid Commit, and FF02::1:2 transport.',
      content: [
        'Unlike IPv4 where DHCP supplies addresses, prefixes, gateways, and DNS together, IPv6 splits network discovery between ICMPv6 Neighbor Discovery Router Advertisements (RAs, RFC 4861) and DHCPv6 (RFC 8415). This part examines SLAAC interface IDs, RA `M`/`O`/`A` flag combinations, the DHCPv6 message and option formats over `FF02::1:2`, and message workflows including `SARR` and Rapid Commit.',
      ],
      lessons: [
        {
          id: 'dhcp-ipv4-ipv6-s4-l1',
          heading: 'SLAAC, Router Advertisements & Interface IDs (EUI-64 vs. Privacy)',
          summary:
            'Trace how hosts auto-configure global IPv6 addresses from Router Advertisement prefixes using Modified EUI-64 or Privacy Extensions.',
          content: [
            'Stateless Address Autoconfiguration (SLAAC, RFC 4862) lets an IPv6 host build a routable global unicast address without contacting a central DHCPv6 server. Hosts first synthesize a link-local address (`FE80::/64`), validate uniqueness via Duplicate Address Detection (`DAD`), and solicit local routers using ICMPv6 Router Solicitations (`RS`, Type `133`) sent to `FF02::2`.',
            'First-hop routers answer with periodic or solicited Router Advertisements (`RA`, Type `134`, `Hop Limit 255`) from their link-local source address to `FF02::1`. When an embedded Prefix Information Option (`PIO`, Type `3`) carries a `/64` prefix with the `A` (Autonomous) flag set to `1`, the host combines that `/64` prefix with a 64-bit Interface ID and runs `DAD` before activating the address.',
            'Hosts derive the 64-bit Interface ID either deterministically using Modified `EUI-64` (inserting `FFFE` into the middle of the 48-bit MAC and inverting the seventh Universal/Local bit) or dynamically via Privacy Extensions (RFC 4941 / RFC 8981 temporary randomized addresses) or RFC 7217 stable opaque hashes. Temporary randomized IDs improve client privacy on public Wi-Fi but rotate source addresses over time, complicating static IPv6 ACLs and Syslog/NetFlow correlation.',
          ],
          sequence: [
            {
              label: 'Synthesize Link-Local & Run DAD',
              detail: 'Host forms `FE80::<IID>` and sends a Neighbor Solicitation (`NS`, Type `135`) targeting its own solicited-node multicast address to confirm no duplicate exists.',
            },
            {
              label: 'Solicit Local Routers (RS)',
              detail: 'Host transmits an ICMPv6 Router Solicitation (`Type 133`) to `FF02::2` (`All-Routers`) to trigger an immediate Router Advertisement.',
            },
            {
              label: 'Receive Router Advertisement (RA)',
              detail: 'Router replies with an `RA` (`Type 134`) carrying `Router Lifetime`, `M`/`O` flags, and Prefix Information Options (`Type 3`) with `L` and `A` flags.',
            },
            {
              label: 'Build Global Address & Default Route',
              detail: 'If `A=1` on a `/64` prefix, the host appends its `EUI-64` or randomized Interface ID, verifies uniqueness via `DAD`, and installs the router’s `FE80::` address as its default gateway.',
            },
          ],
          headerDiagrams: [
            {
              id: 'hdr-icmpv6-ra-header',
              title: 'ICMPv6 Router Advertisement Fixed Header (RFC 4861 Type 134)',
              subtitle: '16-byte fixed header sent from router link-local FE80:: to FF02::1 controlling default gateway and DHCPv6 M/O flags',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 58 ICMPv6, Hop Limit 255, dst FF02::1)',
                'ICMPv6 Router Advertisement Header (16 B)',
              ],
              totalOverheadBytes: '16 bytes fixed header + trailing NDP Options (Prefix Info, MTU, Source L2 Addr, RDNSS)',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '134',
                  description: 'ICMPv6 message type 134 identifying a Router Advertisement.',
                  colorTone: 'blue',
                },
                {
                  name: 'Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0',
                  description: 'Always 0 for Router Advertisements.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x7B3A',
                  description: 'ICMPv6 checksum computed over the ICMPv6 payload plus the IPv6 pseudo-header.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Cur Hop Limit',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '64',
                  description: 'Default IPv6 Hop Limit hosts place in outgoing packets (0 = unspecified by this router).',
                  colorTone: 'cyan',
                },
                {
                  name: 'M (Managed Address Config Flag)',
                  bits: '1 bit',
                  offset: 'Byte 5, bit 0 (MSB)',
                  valueExample: '0 (SLAAC) or 1 (Stateful)',
                  description: 'When 1 (ipv6 nd managed-config-flag), instructs hosts to request managed /128 IPv6 addresses and options from a Stateful DHCPv6 server.',
                  colorTone: 'rose',
                },
                {
                  name: 'O (Other Configuration Flag)',
                  bits: '1 bit',
                  offset: 'Byte 5, bit 1',
                  valueExample: '1 (Stateless/Stateful) or 0',
                  description: 'When 1 (ipv6 nd other-config-flag), instructs hosts to contact DHCPv6 for non-address options (DNS, domain list); ignored when M=1 since Stateful DHCPv6 already supplies options.',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved / Extension Flags',
                  bits: '6 bits',
                  offset: 'Byte 5, bits 2–7',
                  valueExample: '0',
                  description: 'Bits reserved (0) in RFC 4861 (includes optional Home Agent H bit and RFC 4191 Default Router Preference Prf bits when supported).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Router Lifetime',
                  bits: '16 bits',
                  offset: 'Bytes 6–7',
                  valueExample: '1800 (IOS-XE default sec)',
                  description: 'Seconds (0–65535) the router stays valid as a default gateway; setting 0 advertises prefixes without offering default-router status.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Reachable Time',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0 (unspecified)',
                  description: 'Milliseconds a neighbor is assumed reachable after Neighbor Unreachability Detection confirmation.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Retrans Timer',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0 (unspecified)',
                  description: 'Milliseconds between retransmitted Neighbor Solicitation probes (0 = unspecified).',
                  colorTone: 'zinc',
                },
              ],
            },
            {
              id: 'hdr-icmpv6-pio-option',
              title: 'NDP Prefix Information Option (RFC 4861 Option Type 3)',
              subtitle: '32-byte option carried inside ICMPv6 RAs advertising on-link prefix length and the SLAAC Autonomous (A) flag',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 58 ICMPv6, Hop Limit 255)',
                'ICMPv6 Router Advertisement Header (16 B)',
                'NDP Prefix Information Option (32 B)',
              ],
              totalOverheadBytes: '32 bytes per advertised IPv6 prefix',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '3 (Prefix Information)',
                  description: 'NDP Option Type 3 identifying a Prefix Information Option.',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '4 (4 × 8 = 32 bytes)',
                  description: 'Option length in 8-octet units; always 4 (32 bytes) for Prefix Information.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Prefix Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '64',
                  description: 'Number of leading valid bits in Prefix (0–128); SLAAC requires 64 to pair with 64-bit Interface IDs.',
                  colorTone: 'cyan',
                },
                {
                  name: 'L (On-Link Flag)',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 0 (MSB)',
                  valueExample: '1 (On-Link)',
                  description: 'When 1, hosts treat all addresses matching Prefix/Prefix Length as directly reachable on-link without sending packets to the default router.',
                  colorTone: 'emerald',
                },
                {
                  name: 'A (Autonomous Flag)',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 1',
                  valueExample: '1 (SLAAC enabled) / 0 (no-autoconfig)',
                  description: 'When 1 (IOS-XE default), hosts generate SLAAC addresses from this prefix; cleared to 0 by ipv6 nd prefix <prefix> infinite infinite no-autoconfig.',
                  colorTone: 'rose',
                },
                {
                  name: 'Reserved1',
                  bits: '6 bits',
                  offset: 'Byte 3, bits 2–7',
                  valueExample: '0',
                  description: 'Must be zeroed on transmission and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Valid Lifetime',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '2592000 (30 days default)',
                  description: 'Seconds the prefix remains valid for on-link determination and address use (0xFFFFFFFF = infinite).',
                  colorTone: 'amber',
                },
                {
                  name: 'Preferred Lifetime',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '604800 (7 days default)',
                  description: 'Seconds a SLAAC address generated from this prefix remains preferred for new outbound connections (<= Valid Lifetime).',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved2',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0',
                  description: 'Must be zeroed on transmission and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Prefix',
                  bits: '128 bits',
                  offset: 'Bytes 16–31',
                  valueExample: '2001:DB8:10:20::',
                  description: 'IPv6 subnet prefix (with trailing host bits beyond Prefix Length zeroed).',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          keyTakeaways: [
            'SLAAC builds global unicast addresses by combining a `/64` RA prefix (`A=1`) with a 64-bit Interface ID and running `DAD`.',
            'Modified `EUI-64` derives deterministic IDs by inserting `FFFE` and flipping the 7th U/L MAC bit, whereas Privacy Extensions randomize temporary IDs.',
            'ICMPv6 RAs (`Type 134`, `Hop Limit 255`) deliver the `M`/`O` flags, `Router Lifetime` default gateway, and `Type 3` Prefix Information Options (`L` and `A` flags).',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s4-l2',
          heading: 'RA M/O/A Flags: SLAAC vs. Stateless vs. Stateful DHCPv6',
          summary:
            'Coordinate Pure SLAAC, Stateless DHCPv6, and Strict Stateful DHCPv6 using RA M, O, and A bits without breaking default gateway discovery.',
          content: [
            'The first-hop router governs how IPv6 clients split work between NDP and DHCPv6 through three RA flags: `M` (Managed Address Configuration), `O` (Other Configuration), and per-prefix `A` (Autonomous). On IOS-XE, default interfaces advertise `M=0`, `O=0`, and `A=1`.',
            'With Pure SLAAC (`M=0, O=0, A=1`), hosts self-configure addresses from the RA prefix and rely on RA `RDNSS` (RFC 8106) if DNS is advertised. Setting `ipv6 nd other-config-flag` (`M=0, O=1, A=1`) activates Stateless DHCPv6: hosts still auto-configure addresses via SLAAC, then send a DHCPv6 `Information-Request` to learn DNS and domain search lists without the DHCPv6 server tracking lease state.',
            'Configuring `ipv6 nd managed-config-flag` (`M=1`) triggers Stateful DHCPv6, where hosts lease managed `/128` addresses and DNS options via DHCPv6. However, `M=1` does not clear the RA prefix `A` bit—unless you explicitly add `ipv6 nd prefix <prefix>/64 infinite infinite no-autoconfig` (`A=0`), clients receive both a SLAAC address and a Stateful `/128` lease. Never disable RAs with `ipv6 nd ra suppress`, because DHCPv6 carries no default-gateway option and clients depend on the RA’s `FE80::` source address to route off-subnet.',
          ],
          comparisonTable: {
            headers: ['Addressing Mode', 'RA M', 'RA O', 'Prefix A', 'IPv6 Address Source', 'DNS / Options Source', 'Default Gateway Source'],
            rows: [
              ['Pure SLAAC', '`0`', '`0`', '`1`', 'Host (`/64` + `EUI-64` / Privacy ID)', 'RA `RDNSS` (RFC 8106) or none', 'ICMPv6 RA (`FE80::`)'],
              ['Stateless DHCPv6', '`0`', '`1`', '`1`', 'Host (`/64` + `EUI-64` / Privacy ID)', 'DHCPv6 `Information-Request`', 'ICMPv6 RA (`FE80::`)'],
              ['Stateful DHCPv6 (Dual)', '`1`', '`1` or `0`', '`1`', 'Both SLAAC + DHCPv6 `/128` lease', 'DHCPv6 `Reply`', 'ICMPv6 RA (`FE80::`)'],
              ['Stateful DHCPv6 (Strict)', '`1`', '`1` or `0`', '`0` (`no-autoconfig`)', 'DHCPv6 Server only (`/128`)', 'DHCPv6 `Reply`', 'ICMPv6 RA (`FE80::`)'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Two Stateful DHCPv6 Traps: Missing no-autoconfig and Suppressing RAs',
            body: 'Entering `ipv6 nd managed-config-flag` alone leaves `A=1`, causing clients to hold both SLAAC and Stateful addresses; add `ipv6 nd prefix <prefix>/64 infinite infinite no-autoconfig` to enforce DHCPv6-only addressing. At the same time, keep RAs active because DHCPv6 has no default-router option—`ipv6 nd ra suppress` leaves hosts without a default gateway.',
          },
          keyTakeaways: [
            'Stateless DHCPv6 (`M=0, O=1`, `ipv6 nd other-config-flag`) pairs SLAAC addressing with stateless DHCPv6 options like DNS.',
            'Strict Stateful DHCPv6 (`M=1, A=0`) requires both `ipv6 nd managed-config-flag` and `ipv6 nd prefix ... no-autoconfig`.',
            'Regardless of mode, IPv6 clients always learn their default gateway and on-link prefix mask from the ICMPv6 RA.',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s4-l3',
          heading: 'DHCPv6 Message Header, FF02::1:2 Transport & Key Options (DUID, IA_NA, IA_PD)',
          summary:
            'Examine the 4-byte DHCPv6 header over UDP 546/547 and FF02::1:2 along with 16-bit TLV options for DUID, IA_NA, IA_PD, and DNS.',
          content: [
            'DHCPv6 (RFC 8415) replaces broadcast `255.255.255.255` with link-local multicast `FF02::1:2` (`All_DHCP_Relay_Agents_and_Servers`, plus site-scoped `FF05::1:3` `All_DHCP_Servers` between relays/servers). Clients transmit from their link-local `FE80::` address on UDP port `546` to server/relay UDP port `547`, while servers and relays respond to UDP port `546`.',
            'Unlike DHCPv4’s 236-byte fixed BOOTP header, a client/server DHCPv6 header is just `4` bytes: an 8-bit `msg-type` and a 24-bit `transaction-id`. All option parameters follow immediately using 16-bit `option-code` and 16-bit `option-len` TLVs (no Magic Cookie or End option is needed).',
            'Instead of matching `chaddr` MACs, DHCPv6 identifies endpoints using persistent DHCP Unique Identifiers (`DUID`, Types `1` `DUID-LLT`, `2` `DUID-EN`, `3` `DUID-LL`, and `4` `DUID-UUID`) carried in Option `1` (`CLIENTID`) and Option `2` (`SERVERID`). Address leases live inside Option `3` (`IA_NA`, wrapping nested Option `5` `IAADDR` `/128` entries with `IAID`, `T1`, and `T2`), prefix delegations live inside Option `25` (`IA_PD`, Part 5), and DNS resolvers travel in Option `23` (`DNS_SERVERS`) and Option `24` (`DOMAIN_LIST`) requested via Option `6` (Option Request Option, `ORO`).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-dhcpv6-message',
              title: 'DHCPv6 Client/Server Message Header (RFC 8415)',
              subtitle: 'Compact 4-byte client/server header over IPv6 FF02::1:2 and UDP ports 546 <-> 547',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 17 UDP, src FE80::, dst FF02::1:2 or Unicast)',
                'UDP (src 546, dst 547 or 547 -> 546)',
                'DHCPv6 Client/Server Header (4 B) + Option TLVs',
              ],
              totalOverheadBytes: '4 bytes fixed header + variable 16-bit Option TLVs',
              fields: [
                {
                  name: 'msg-type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '1 (Solicit) / 2 (Advertise) / 3 (Request) / 7 (Reply)',
                  description: 'Identifies the DHCPv6 message type (1–11 client/server; 12–13 relay formats covered in Part 5).',
                  colorTone: 'blue',
                },
                {
                  name: 'transaction-id',
                  bits: '24 bits',
                  offset: 'Bytes 1–3',
                  valueExample: '0xA49C12',
                  description: 'Client-generated 24-bit opaque identifier echoed in server Advertise and Reply messages to match concurrent exchanges.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Options (16-bit Code / Length TLVs)',
                  bits: 'Variable',
                  offset: 'Bytes 4+',
                  valueExample: 'Opt 1 (CLIENTID), Opt 2 (SERVERID), Opt 3 (IA_NA), Opt 25 (IA_PD), Opt 23 (DNS)',
                  description: 'Zero or more variable-length TLVs carrying DUID identifiers, Identity Associations (IA_NA/IA_TA/IA_PD), and DNS parameters (Option 23/24).',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'hdr-dhcpv6-option-tlv',
              title: 'DHCPv6 Option TLV & IA_NA (Option 3) Layout (RFC 8415)',
              subtitle: '16-bit Option Code/Length TLV format and Identity Association for Non-temporary Addresses',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 17 UDP)',
                'UDP (546 <-> 547)',
                'DHCPv6 Client/Server Header (4 B)',
                'DHCPv6 Option 3 (IA_NA)',
              ],
              totalOverheadBytes: '4 bytes TLV header + 12 bytes IA_NA fixed body + nested Option 5 (IAADDR, 28 B)',
              fields: [
                {
                  name: 'option-code',
                  bits: '16 bits',
                  offset: 'Bytes 0–1 (of option)',
                  valueExample: '3 (IA_NA) / 1 (CLIENTID) / 25 (IA_PD)',
                  description: '16-bit option identifier (1 Client DUID, 2 Server DUID, 3 IA_NA, 6 ORO, 14 RAPID_COMMIT, 23 DNS_SERVERS, 25 IA_PD).',
                  colorTone: 'blue',
                },
                {
                  name: 'option-len',
                  bits: '16 bits',
                  offset: 'Bytes 2–3 (of option)',
                  valueExample: '40 (12 B IA_NA + 28 B IAADDR)',
                  description: 'Unsigned 16-bit byte length of option-data excluding the 4-byte option-code/option-len header.',
                  colorTone: 'amber',
                },
                {
                  name: 'IAID (Identity Association ID)',
                  bits: '32 bits',
                  offset: 'Bytes 4–7 (inside IA_NA)',
                  valueExample: '0x00000001',
                  description: 'Client-chosen unique identifier tying this IA_NA (or IA_PD) to a specific interface on the host.',
                  colorTone: 'violet',
                },
                {
                  name: 'T1 (Renew Time)',
                  bits: '32 bits',
                  offset: 'Bytes 8–11 (inside IA_NA)',
                  valueExample: '43200 (sec)',
                  description: 'Seconds until client unicasts Renew (5) to the original server (0 leaves timing to client policy).',
                  colorTone: 'cyan',
                },
                {
                  name: 'T2 (Rebind Time)',
                  bits: '32 bits',
                  offset: 'Bytes 12–15 (inside IA_NA)',
                  valueExample: '69120 (sec)',
                  description: 'Seconds until client multicasts Rebind (6) to FF02::1:2 if Renew failed (>= T1).',
                  colorTone: 'cyan',
                },
                {
                  name: 'IA_NA-options (Nested Opt 5 IAADDR)',
                  bits: 'Variable (28 B per IAADDR)',
                  offset: 'Bytes 16+',
                  valueExample: 'Opt 5: 2001:DB8:10:20::100, pref=86400, valid=172800',
                  description: 'Nested Option 5 (IAADDR) supplies the 128-bit IPv6 address plus preferred and valid lifetimes—carrying no prefix mask, so RAs remain essential.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'DHCPv6 clients send to `FF02::1:2` on UDP port `547` from port `546`, using a 4-byte header (`msg-type` + `transaction-id`).',
            'Option `1` and Option `2` carry persistent `DUID` identifiers (`DUID-LLT`, `DUID-EN`, `DUID-LL`, `DUID-UUID`) rather than raw MACs.',
            '`IA_NA` (Option `3`) wraps `/128` leases (`Option 5`), `IA_PD` (Option `25`) wraps delegated prefixes, and `Option 23`/`24` deliver DNS configuration.',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s4-l4',
          heading: 'DHCPv6 Message Types, Four-Way SARR & Rapid Commit',
          summary:
            'Compare all RFC 8415 DHCPv6 message types, trace the four-way SARR handshake, and understand two-message Rapid Commit and Stateless exchanges.',
          content: [
            'Stateful DHCPv6 normally uses the four-message `SARR` sequence (`Solicit`, `Advertise`, `Request`, `Reply`) analogous to DHCPv4 DORA. A client sends `Solicit` (`1`) to `FF02::1:2`, eligible servers reply with `Advertise` (`2`), the client selects a server (`SERVERID`) via `Request` (`3`), and the server commits the binding in `Reply` (`7`).',
            'When both client and server are configured for Rapid Commit (`Option 14`, 0-byte flag option), the client embeds `RAPID_COMMIT` inside `Solicit` (`1`). A supporting server immediately allocates the lease and answers with `Reply` (`7`) containing `RAPID_COMMIT`, collapsing four messages into two when fast provisioning outweighs multi-server selection.',
            'Additional message types handle ongoing lifecycle events: `Information-Request` (`11`) fetches DNS/options in Stateless mode without an `IA_NA`, `Renew` (`5`) and `Rebind` (`6`) refresh leases at `T1`/`T2`, `Confirm` (`4`) verifies link validity after interface movement, `Release` (`8`) frees bindings, `Decline` (`9`) reports `DAD` collisions, and `Reconfigure` (`10`) lets a server prompt clients to refresh configuration.',
          ],
          sequence: [
            {
              label: 'Standard SARR Step 1–2 (Solicit -> Advertise)',
              detail: 'Client multicasts `Solicit` (`1`) with `CLIENTID` (`DUID`) and `IA_NA`/`ORO` to `FF02::1:2`; servers answer with `Advertise` (`2`) offering addresses and `SERVERID`.',
            },
            {
              label: 'Standard SARR Step 3–4 (Request -> Reply)',
              detail: 'Client picks one `SERVERID` and sends `Request` (`3`) to `FF02::1:2`; chosen server commits the `/128` lease and sends `Reply` (`7`).',
            },
            {
              label: 'Two-Message Rapid Commit (Option 14)',
              detail: 'If enabled on both ends, client puts `Option 14` (`RAPID_COMMIT`) in `Solicit` (`1`) and accepts the first `Reply` (`7`) carrying `Option 14`, skipping `Advertise` and `Request`.',
            },
            {
              label: 'Stateless Option Exchange (M=0, O=1)',
              detail: 'SLAAC-addressed host omits `IA_NA`, sends `Information-Request` (`11`) with `ORO` (`6`) to `FF02::1:2`, and gets DNS/domain settings in `Reply` (`7`).',
            },
          ],
          comparisonTable: {
            headers: ['msg-type', 'Message Name', 'Direction', 'Purpose'],
            rows: [
              ['`1`', '`Solicit`', 'Client -> `FF02::1:2`', 'Discovers DHCPv6 servers and requests `IA_NA` / `IA_PD` (or triggers Rapid Commit)'],
              ['`2`', '`Advertise`', 'Server -> Client', 'Proposes available addresses/prefixes and server preference in response to `Solicit`'],
              ['`3`', '`Request`', 'Client -> `FF02::1:2`', 'Confirms chosen `SERVERID` and requests final assignment'],
              ['`4`', '`Confirm`', 'Client -> `FF02::1:2`', 'Verifies whether existing `IA_NA` addresses remain valid on the current link'],
              ['`5`', '`Renew`', 'Client -> Server (Unicast / `FF02::1:2`)', 'Extends lease lifetimes at `T1` with the original `SERVERID`'],
              ['`6`', '`Rebind`', 'Client -> `FF02::1:2`', 'Extends lease lifetimes at `T2` with any reachable server after `Renew` fails'],
              ['`7`', '`Reply`', 'Server -> Client', 'Finalizes leases/options for `Request`, `Solicit` (Rapid Commit), `Renew`, `Rebind`, `Info-Req`, `Release`, or `Decline`'],
              ['`8` / `9`', '`Release` / `Decline`', 'Client -> Server', 'Voluntarily returns leased addresses (`8`) or rejects duplicate address detected by `DAD` (`9`)'],
              ['`10`', '`Reconfigure`', 'Server -> Client (Unicast)', 'Prompts client to send `Renew` or `Information-Request` when server config changes'],
              ['`11`', '`Information-Request`', 'Client -> `FF02::1:2`', 'Stateless query (`O=1`) requesting DNS/domain options without `IA_NA`'],
              ['`12` / `13`', '`Relay-Forw` / `Relay-Repl`', 'Relay <-> Server', 'Encapsulates and returns relayed DHCPv6 messages across routed hops (Part 5)'],
            ],
          },
          keyTakeaways: [
            'Stateful DHCPv6 follows `Solicit` (`1`) -> `Advertise` (`2`) -> `Request` (`3`) -> `Reply` (`7`) (`SARR`).',
            'Rapid Commit (`Option 14`) compresses `SARR` into a two-message `Solicit` -> `Reply` exchange when supported by both client and server.',
            '`Information-Request` (`11`) handles Stateless (`O=1`) option retrieval, while `Confirm`, `Renew`, `Rebind`, `Release`, and `Decline` manage lease lifecycles.',
          ],
        },
      ],
      keyTakeaways: [
        'SLAAC (`A=1`) combines a `/64` RA prefix with `EUI-64` or randomized Privacy IDs and runs `DAD`, while `M`/`O` RA flags select Pure SLAAC (`0/0`), Stateless DHCPv6 (`0/1`), or Stateful DHCPv6 (`1/x`).',
        'Strict Stateful DHCPv6 requires both `ipv6 nd managed-config-flag` (`M=1`) and `ipv6 nd prefix ... no-autoconfig` (`A=0`), while keeping RAs active so hosts still learn their default gateway.',
        'DHCPv6 sends from UDP `546` to `547` (`FF02::1:2`) using a 4-byte header and 16-bit TLV options for `DUID` (`1`/`2`), `IA_NA` (`3`/`5`), `IA_PD` (`25`/`26`), and `DNS_SERVERS` (`23`).',
        'Stateful clients use four-way `SARR` or two-way Rapid Commit (`Option 14`), whereas Stateless clients send `Information-Request` (`11`).',
      ],
    },
    {
      id: 'dhcp-ipv4-ipv6-s5',
      heading: 'DHCPv6 Relay & Prefix Delegation',
      summary:
        'Forward link-local multicast FF02::1:2 traffic across routed boundaries using Relay-Forw encapsulation and automate ISP-to-CPE subnet provisioning via DHCPv6 Prefix Delegation (IA_PD).',
      content: [
        'Because IPv6 clients transmit `Solicit` and `Information-Request` messages to the link-local multicast address `FF02::1:2`, centralized DHCPv6 deployments require a relay agent on the client’s first-hop router. This part explains `Relay-Forw` (`12`) and `Relay-Repl` (`13`) message encapsulation alongside DHCPv6 Prefix Delegation (`IA_PD`) for automated enterprise and branch subnet numbering.',
      ],
      lessons: [
        {
          id: 'dhcp-ipv4-ipv6-s5-l1',
          heading: 'DHCPv6 Relay Mechanics & Relay-Forw / Relay-Repl Format',
          summary:
            'Trace how ipv6 dhcp relay destination encapsulates link-local FF02::1:2 messages inside Relay-Forw and restores responses via Relay-Repl.',
          content: [
            'Unlike IPv4 `ip helper-address`, which modifies `giaddr` inside the original packet header, a DHCPv6 relay leaves the client’s original message untouched and encapsulates it inside Option `9` (`RELAY_MSG`) of a 34-byte `Relay-Forw` (`msg-type 12`) header. This design supports up to eight nested relay hops (`hop-count` limit `8` per RFC 8415) without corrupting client options.',
            'To enable relaying on an IOS-XE client-facing interface, configure `ipv6 dhcp relay destination <server-ipv6> [<outgoing-interface>]` (or `ipv6 dhcp relay destination vrf <vrf-name> <server-ipv6>` when the server sits in another VRF). Specifying the `<outgoing-interface>` is optional when `<server-ipv6>` is a global unicast address routed through the RIB, but mandatory when relaying to a link-local (`FE80::`) or multicast (`FF05::1:3`) target.',
            'Upon receiving `Relay-Forw` on UDP port `547`, the DHCPv6 server extracts the client payload from `Option 9`, uses the relay’s `link-address` field (or `Option 18` `INTERFACE_ID`) to select the matching IPv6 pool, and wraps its `Advertise` or `Reply` inside `Relay-Repl` (`msg-type 13`). The relay unwraps `Relay-Repl` and delivers the server response to `peer-address` on UDP port `546`.',
          ],
          sequence: [
            {
              label: 'Client Sends Link-Local Multicast',
              detail: 'Host transmits `Solicit` (`1`) or `Information-Request` (`11`) from its `FE80::` source (UDP `546`) to `FF02::1:2` (UDP `547`).',
            },
            {
              label: 'First-Hop Router Encapsulates in Relay-Forw',
              detail: 'Relay constructs a 34-byte `Relay-Forw` (`12`) header with `hop-count=0`, `link-address`=ingress global IPv6 prefix address, `peer-address`=client `FE80::` IP, and wraps the original packet in `Option 9` (`RELAY_MSG`).',
            },
            {
              label: 'Server Selects Pool & Returns Relay-Repl',
              detail: 'Server matches `link-address` to the client’s subnet pool, wraps `Advertise`/`Reply` in `Option 9` inside `Relay-Repl` (`13`), and sends to the relay’s UDP port `547`.',
            },
            {
              label: 'Relay Delivers Inner Message to Client',
              detail: 'Relay inspects `Relay-Repl`, unwraps `Option 9`, and sends the original `Advertise` or `Reply` to `peer-address` on UDP port `546`.',
            },
          ],
          headerDiagrams: [
            {
              id: 'hdr-dhcpv6-relay-forward',
              title: 'DHCPv6 Relay-Forw / Relay-Repl Header (RFC 8415)',
              subtitle: '34-byte fixed relay header encapsulating client or nested relay messages inside Option 9 (RELAY_MSG)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 17 UDP, Unicast or FF05::1:3)',
                'UDP (src 547, dst 547)',
                'DHCPv6 Relay-Forw / Relay-Repl Header (34 B) + Options',
              ],
              totalOverheadBytes: '34 bytes fixed relay header + variable Relay Options (Option 9 RELAY_MSG, optional Option 18 INTERFACE_ID)',
              fields: [
                {
                  name: 'msg-type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '12 (Relay-Forw) or 13 (Relay-Repl)',
                  description: 'Identifies relay-to-server (12) or server-to-relay (13) wrapper format.',
                  colorTone: 'blue',
                },
                {
                  name: 'hop-count',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0 (first relay)',
                  description: 'Number of relay agents already traversed (0 at first relay; relays discard Relay-Forw if hop-count >= 8 per RFC 8415).',
                  colorTone: 'amber',
                },
                {
                  name: 'link-address',
                  bits: '128 bits (16 bytes)',
                  offset: 'Bytes 2–17',
                  valueExample: '2001:DB8:10:20::1',
                  description: 'Global or site-local unicast address on the client-facing interface used by the server to pick the target pool (:: if unnumbered, requiring Option 18).',
                  colorTone: 'rose',
                },
                {
                  name: 'peer-address',
                  bits: '128 bits (16 bytes)',
                  offset: 'Bytes 18–33',
                  valueExample: 'FE80::10',
                  description: 'Source IPv6 address of the received client (or upstream relay) packet, guiding return delivery on Relay-Repl.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Option 9 (RELAY_MSG)',
                  bits: 'Variable',
                  offset: 'Bytes 34+',
                  valueExample: 'Code=9, Len=N, Payload=Client Solicit or Server Reply',
                  description: 'Mandatory option encapsulating the complete unaltered client DHCPv6 message (or nested Relay-Forw / Relay-Repl).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Option 18 (INTERFACE_ID) / Option 37',
                  bits: 'Variable',
                  offset: 'Trailing options',
                  valueExample: 'Code=18, Interface ID (Gi0/1.20)',
                  description: 'Optional relay metadata identifying the ingress link when link-address is ::, or carrying Remote-ID (Option 37) for auditing.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'DHCPv6 Relays Encapsulate Rather Than Rewrite in Place',
            body: 'Unlike DHCPv4 relays that overwrite `giaddr` inside the client packet, DHCPv6 relays wrap the untouched client payload inside `Option 9` (`RELAY_MSG`) of a `Relay-Forw` message (`msg-type 12`). Because `Relay-Forw` uses `hop-count`, `link-address`, and `peer-address` instead of `transaction-id`, servers extract `transaction-id` from the inner `Option 9` payload.',
          },
          keyTakeaways: [
            '`ipv6 dhcp relay destination <server-ipv6>` relays `FF02::1:2` client messages by wrapping them in `Relay-Forw` (`12`, `Option 9`).',
            'Specify an outgoing interface on `ipv6 dhcp relay destination` whenever the server IP is link-local or multicast (`FF05::1:3`), and `vrf <name>` across VRFs.',
            'The DHCPv6 server selects the address pool from `link-address` and returns replies inside `Relay-Repl` (`13`).',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s5-l2',
          heading: 'DHCPv6 Prefix Delegation (IA_PD) & General Prefix Numbering',
          summary:
            'Automate ISP-to-CPE IPv6 block allocation with IA_PD and IAPREFIX options and carve /64 LAN subnets dynamically using general-prefix.',
          content: [
            'DHCPv6 Prefix Delegation (`IA_PD`, RFC 8415 Option `25`) automates assigning an entire aggregate IPv6 prefix block—typically a `/48` or `/56`—from an upstream ISP Delegating Router to a branch or enterprise CPE Requesting Router. This allows branch routers to renumber internal LANs automatically whenever upstream ISP blocks change.',
            'On an IOS-XE CPE WAN interface, `ipv6 dhcp client pd <GENERAL_PREFIX_NAME>` triggers a `Solicit` carrying `Option 25` (`IA_PD`). The ISP router delegates a prefix from its `ipv6 local pool` inside `Option 26` (`IAPREFIX`) and automatically installs an IPv6 route for that delegated block pointing back to the CPE’s WAN link address.',
            'The CPE stores the received block under its named general prefix (`show ipv6 general-prefix`). Downstream LAN interfaces then carve `/64` subnets with `ipv6 address <GENERAL_PREFIX_NAME> ::<subnet-id>:0:0:0:1/64` (for example, `ISP_DELEGATED ::1:0:0:0:1/64` turns `2001:DB8:ABCD::/48` into `2001:DB8:ABCD:1::1/64`) and advertise those `/64` prefixes to local hosts via RAs.',
          ],
          sequence: [
            {
              label: 'CPE Requests IA_PD on WAN Interface',
              detail: 'Branch router configured with `ipv6 dhcp client pd ISP_DELEGATED` sends `Solicit` (`1`) containing `Option 25` (`IA_PD`) toward the ISP Delegating Router.',
            },
            {
              label: 'ISP Delegates Block & Installs Route',
              detail: 'ISP server allocates `2001:DB8:ABCD::/48` in `Option 26` (`IAPREFIX`) inside `Reply` (`7`) and adds a routing entry for `2001:DB8:ABCD::/48` pointing to the CPE WAN address.',
            },
            {
              label: 'CPE Populates Named General Prefix',
              detail: 'CPE records `2001:DB8:ABCD::/48` under `ISP_DELEGATED`, visible in `show ipv6 general-prefix` alongside valid and preferred lifetimes.',
            },
            {
              label: 'LAN Interfaces Carve /64 Subnets',
              detail: 'LAN interface command `ipv6 address ISP_DELEGATED ::1:0:0:0:1/64` derives `2001:DB8:ABCD:1::1/64` and advertises it to endpoints via SLAAC or Stateful DHCPv6.',
            },
          ],
          headerDiagrams: [
            {
              id: 'hdr-dhcpv6-ia-pd',
              title: 'DHCPv6 IA_PD (Option 25) & IAPREFIX (Option 26) (RFC 8415)',
              subtitle: 'Prefix Delegation option carrying delegated aggregate prefix, prefix length, and renewal lifetimes',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 (Next Header 17 UDP)',
                'UDP (546 <-> 547)',
                'DHCPv6 Client/Server Header (4 B)',
                'Option 25 (IA_PD) + Nested Option 26 (IAPREFIX)',
              ],
              totalOverheadBytes: '16 bytes IA_PD header (4 B TLV + 12 B IAID/T1/T2) + 29 bytes Option 26 IAPREFIX',
              fields: [
                {
                  name: 'option-code (IA_PD)',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '25 (IA_PD)',
                  description: 'Option code 25 identifying an Identity Association for Prefix Delegation.',
                  colorTone: 'blue',
                },
                {
                  name: 'option-len (IA_PD)',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '41 (12 B + 29 B IAPREFIX)',
                  description: 'Byte length of IAID, T1, T2, and nested IA_PD-options.',
                  colorTone: 'zinc',
                },
                {
                  name: 'IAID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x00000002',
                  description: 'Unique 32-bit identifier binding this prefix delegation request to the CPE’s WAN uplink.',
                  colorTone: 'violet',
                },
                {
                  name: 'T1 (Renew Time)',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '302400 (sec)',
                  description: 'Seconds until CPE attempts unicast Renew with the Delegating Router.',
                  colorTone: 'cyan',
                },
                {
                  name: 'T2 (Rebind Time)',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '483840 (sec)',
                  description: 'Seconds until CPE multicasts Rebind if the original Delegating Router is unreachable.',
                  colorTone: 'cyan',
                },
                {
                  name: 'IAPREFIX option-code',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '26 (IAPREFIX)',
                  description: 'Nested Option 26 inside IA_PD carrying a single delegated IPv6 prefix.',
                  colorTone: 'amber',
                },
                {
                  name: 'IAPREFIX option-len',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '25 (bytes)',
                  description: 'Minimum 25 bytes (4 preferred + 4 valid + 1 prefix-length + 16 IPv6 prefix).',
                  colorTone: 'zinc',
                },
                {
                  name: 'preferred-lifetime',
                  bits: '32 bits',
                  offset: 'Bytes 20–23',
                  valueExample: '302350 (sec)',
                  description: 'Preferred lifetime in seconds for the delegated IPv6 prefix block.',
                  colorTone: 'amber',
                },
                {
                  name: 'valid-lifetime',
                  bits: '32 bits',
                  offset: 'Bytes 24–27',
                  valueExample: '604750 (sec)',
                  description: 'Total valid lifetime in seconds before the delegated prefix expires (>= preferred-lifetime).',
                  colorTone: 'amber',
                },
                {
                  name: 'prefix-length',
                  bits: '8 bits',
                  offset: 'Byte 28',
                  valueExample: '48',
                  description: 'Bit length (0–128) of the delegated aggregate prefix (commonly /48 or /56).',
                  colorTone: 'emerald',
                },
                {
                  name: 'IPv6 prefix',
                  bits: '128 bits (16 bytes)',
                  offset: 'Bytes 29–44',
                  valueExample: '2001:DB8:ABCD::',
                  description: '128-bit delegated network prefix value stored in the CPE’s named general-prefix.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Feature', 'IA_NA (Option 3 + Option 5)', 'IA_PD (Option 25 + Option 26)'],
            rows: [
              ['Target Consumer', 'End hosts or router WAN interfaces (`ipv6 address dhcp`)', 'CPE / branch routers (`ipv6 dhcp client pd <name>`)'],
              ['Provisioned Unit', 'Individual `/128` host address (`IAADDR`)', 'Aggregate subnet block such as `/48` or `/56` (`IAPREFIX`)'],
              ['Carries Prefix Length?', 'No (depends on RA Prefix Information Option)', 'Yes (explicit 8-bit `prefix-length` field inside `IAPREFIX`)'],
              ['Routing Impact', 'Local connected host address only', 'ISP Delegating Router injects return route for the delegated block'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Preserve CPE DUIDs and Verify the Delegating Router’s Return Route',
            body: 'If a virtualized CPE lacks persistent NVRAM or regenerates its `DUID-LLT` across reloads, the ISP server assigns a different prefix block or rejects the request upon pool exhaustion. Always verify both `show ipv6 general-prefix` on the CPE and `show ipv6 route` on the ISP Delegating Router.',
          },
          keyTakeaways: [
            '`ipv6 dhcp client pd <name>` requests an `IA_PD` block (`Option 25`/`26`) and stores it as a named general prefix on the CPE.',
            'LAN interfaces reference the general prefix (`ipv6 address <name> ::1:0:0:0:1/64`) to carve `/64` subnets dynamically.',
            'Prefix Delegation requires both a stable CPE `DUID` and an active `/48` or `/56` return route on the ISP Delegating Router.',
          ],
        },
      ],
      keyTakeaways: [
        'DHCPv6 relays wrap client `FF02::1:2` packets inside `Option 9` (`RELAY_MSG`) of a 34-byte `Relay-Forw` header (`12`) and receive responses in `Relay-Repl` (`13`).',
        '`ipv6 dhcp relay destination` requires an egress interface for link-local or multicast server targets and supports `vrf <name>` for cross-VRF relays.',
        'DHCPv6 Prefix Delegation (`IA_PD`, Option `25`/`26`) lets an ISP delegate a `/48` or `/56` block that a CPE subdivides onto LAN interfaces via `general-prefix`.',
        'Stable CPE `DUID` persistence and ISP return routing for the delegated prefix are essential for reliable Prefix Delegation.',
      ],
    },
    {
      id: 'dhcp-ipv4-ipv6-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Isolate DHCPv4 Option 82 relay drops, cross-VRF helper mismatches, IP address conflicts, IPv6 RA flag errors, DHCPv6 relay breaks, and Prefix Delegation routing failures.',
      content: [
        'Dynamic addressing outages typically fail silently at the first-hop boundary—whether from an untrusted Option `82` frame, a mis-scoped VRF helper, a missing RA `no-autoconfig` flag, or a missing Prefix Delegation return route. This part establishes structured IPv4 and IPv6 isolation workflows and maps key failure modes back to Parts 1–5.',
      ],
      lessons: [
        {
          id: 'dhcp-ipv4-ipv6-s6-l1',
          heading: 'Troubleshooting DHCPv4 Leases, Relay Drops & IP Conflicts',
          summary:
            'Diagnose DHCPv4 failures across Layer 2 snooping trust, ip helper-address VRF routing, pool exclusions, and ICMP ping conflict detection.',
          content: [
            'When IPv4 endpoints stall in `169.254.0.0/16` (`APIPA`) or fail to receive offers, start at the first-hop relay rather than the central server. Verify `ip helper-address` (`global` or `vrf <name>`) and `giaddr` eligibility with `show ip interface <intf>`, then immediately check `show ip dhcp relay information trusted-sources` whenever Layer 2 switches run `ip dhcp snooping` (Part 3).',
            'If relayed requests reach the server—or if the router itself acts as the local DHCPv4 server—inspect `show ip dhcp pool` for exhausted scopes and `show ip dhcp binding` for unexpected bindings. When clients complain of duplicate IP warnings or intermittent drops, run `show ip dhcp conflict` to check whether static devices collided with unassigned pool addresses and caused `Ping` or `Gratuitous ARP` conflict quarantines (Part 2).',
            'For live packet verification on a router acting as local server or relay, pair conditional interface/IP debugging with `debug ip dhcp server packet` and `debug ip dhcp server events` to observe incoming `xid`, `giaddr`, Option `82`, and `DHCPNAK` or `DHCPDECLINE` rejections.',
          ],
          sequence: [
            {
              label: 'Verify Relay & Option 82 Trust',
              detail: 'Check `show ip interface <intf>` for `Helper address` and run `show ip dhcp relay information trusted-sources` to confirm snooped Option `82` frames with `giaddr = 0.0.0.0` are not dropped (Part 3).',
            },
            {
              label: 'Confirm VRF & Return Reachability',
              detail: 'Confirm `ip helper-address global` or `vrf <name>` matches the server’s routing table and verify the server has a valid route back to `giaddr` (Part 3).',
            },
            {
              label: 'Audit Pool Exclusions & Conflicts',
              detail: 'Inspect `show ip dhcp pool`, `show ip dhcp binding`, and `show ip dhcp conflict` to spot missing `ip dhcp excluded-address` ranges or exhausted pools (Part 2).',
            },
            {
              label: 'Trace Live DORA Packets',
              detail: 'Run `debug ip dhcp server packet` (scoped safely) to verify `DHCPDISCOVER` arrival, `yiaddr` selection, and `DHCPACK`/`DHCPNAK` transmission (Parts 1–2).',
            },
          ],
          comparisonTable: {
            headers: ['Command', 'Diagnostic Scope', 'Primary Issue Identified'],
            rows: [
              ['`show ip dhcp relay information trusted-sources`', 'Relay security state', 'Missing `trust-all` or per-interface `trusted` causing Option `82` drops'],
              ['`show ip interface <intf>`', 'Interface relay config', 'Missing `ip helper-address`, wrong VRF (`global` vs. `vrf`), or primary/secondary IP'],
              ['`show ip dhcp conflict`', 'Local DHCP server database', 'Static IP collisions detected via ICMP ping or `DHCPDECLINE`'],
              ['`show ip dhcp pool` / `show ip dhcp binding`', 'Pool capacity & leases', 'Subnet exhaustion, missing exclusions, or stale client bindings'],
              ['`debug ip dhcp server packet`', 'Live control-plane trace', 'Incoming `giaddr`, `xid`, Option `82`, and `DHCPOFFER`/`DHCPNAK` flow'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Verify Option 82 Trust Before Debugging the Server',
            body: 'If `debug ip dhcp server packet` on a centralized server shows zero `DHCPDISCOVER` arrivals from a VLAN behind a Catalyst switch, check `show ip dhcp relay information trusted-sources` on the first-hop router first; untrusted Option `82` packets drop silently before ever leaving the relay.',
          },
          keyTakeaways: [
            'Empty `show ip dhcp relay information trusted-sources` alongside switch DHCP snooping indicates silent Option `82` drops (Part 3).',
            'Always confirm `ip helper-address global` vs. `ip helper-address vrf` when clients and DHCP servers sit in different VRFs (Part 3).',
            'Use `show ip dhcp conflict` to locate IP overlaps caused by missing `ip dhcp excluded-address` entries (Part 2).',
          ],
        },
        {
          id: 'dhcp-ipv4-ipv6-s6-l2',
          heading: 'Troubleshooting IPv6 SLAAC, RA Flags, DHCPv6 Relay & Prefix Delegation',
          summary:
            'Verify RA M/O/A flags, default-gateway delivery, DHCPv6 relay egress targets, and Prefix Delegation routing with IOS-XE IPv6 show commands.',
          content: [
            'Most IPv6 addressing tickets stem from misaligned Router Advertisement flags or missing RA visibility (Part 4). Start with `show ipv6 interface <intf>` to confirm the interface reports the exact `M`/`O` status expected (`Hosts use DHCP to obtain routable addresses` for `M=1` or `other configuration` for `O=1`) and verify the advertised prefix’s `Autonomous` (`A`) flag.',
            'If hosts obtain Stateful `/128` DHCPv6 addresses yet cannot reach off-subnet destinations, verify that RAs are not suppressed (`no ipv6 nd ra suppress`) so hosts learn the router’s `FE80::` default gateway. If hosts hold both a SLAAC address and a Stateful DHCPv6 address, add `no-autoconfig` to `ipv6 nd prefix`. Also verify First-Hop Security (`RA Guard` and `DHCPv6 Guard`) policies on access switches when packets vanish on L2 trunks.',
            'For relay and Prefix Delegation issues (Part 5), inspect `show ipv6 interface <intf>` for `DHCPv6 relay destination` (confirming an egress interface for link-local or multicast targets), verify `show ipv6 general-prefix` on the CPE for delegated `IA_PD` blocks, and confirm on the ISP Delegating Router via `show ipv6 route` that a route for the delegated `/48` or `/56` points to the CPE.',
          ],
          sequence: [
            {
              label: 'Inspect RA Flags & Prefix A-Bit',
              detail: 'Run `show ipv6 interface <intf>` to confirm `M`/`O` flags (`managed-config-flag` / `other-config-flag`), active RA advertisement, and `no-autoconfig` (`A=0`) when strict Stateful DHCPv6 is required (Part 4).',
            },
            {
              label: 'Check DHCPv6 Relay Target & VRF',
              detail: 'Confirm `ipv6 dhcp relay destination` includes an explicit egress interface for link-local/multicast server addresses or `vrf <name>` across VRFs (Part 5).',
            },
            {
              label: 'Verify CPE General Prefix & DUID',
              detail: 'Run `show ipv6 general-prefix` and `show ipv6 dhcp interface` on the CPE to confirm `IA_PD` lease acquisition, lifetimes, and persistent `DUID` state (Part 5).',
            },
            {
              label: 'Confirm ISP Return Route & Trace Live Packets',
              detail: 'Check `show ipv6 route` on the ISP Delegating Router for the `/48` block and use `debug ipv6 dhcp` or `debug ipv6 nd` to inspect `Relay-Forw` and `RA` exchanges (Parts 4–5).',
            },
          ],
          comparisonTable: {
            headers: ['Command', 'Diagnostic Scope', 'Primary Issue Identified'],
            rows: [
              ['`show ipv6 interface <intf>`', 'RA flags, prefixes & relay', 'Missing `M`/`O` flag, active `A=1` causing dual SLAAC+Stateful, suppressed RAs, or missing `relay destination`'],
              ['`show ipv6 dhcp interface`', 'DHCPv6 client/server/relay status', 'Missing `IA_PD` request, link-local `DUID` changes, or relay binding errors'],
              ['`show ipv6 dhcp binding` / `pool`', 'Local DHCPv6 server state', 'Active `IA_NA` / `IA_PD` bindings, `DUID`s, and pool exhaustion'],
              ['`show ipv6 general-prefix`', 'CPE Prefix Delegation cache', 'Whether `IA_PD` delegated block (e.g., `/48`) arrived and populated LAN interfaces'],
              ['`debug ipv6 dhcp`', 'Live DHCPv6 message trace', 'Inspects `Solicit`, `Relay-Forw`, `Relay-Repl`, `IA_NA`, and `IA_PD` failures'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Verify Both M/O Flags and Prefix A-Bit in show ipv6 interface',
            body: 'Running `show ipv6 interface <intf>` exposes both interface-level RA flags (`Hosts use DHCP...`) and prefix-level attributes in one view, immediately revealing whether `no-autoconfig` (`A=0`) or `ipv6 dhcp relay destination` is missing.',
          },
          keyTakeaways: [
            '`show ipv6 interface <intf>` verifies RA `M`/`O`/`A` flags, active RA transmission, and `ipv6 dhcp relay destination` in one place (Parts 4–5).',
            'Hosts missing off-subnet connectivity under Stateful DHCPv6 usually suffer from suppressed RAs rather than a DHCPv6 server fault (Part 4).',
            'Pair `show ipv6 general-prefix` on the CPE with `show ipv6 route` on the ISP router to verify end-to-end `IA_PD` reachability (Part 5).',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'Omitted ip dhcp excluded-address Causes Lease Collisions',
          triggerCondition:
            'A local IOS-XE DHCPv4 pool (`ip dhcp pool`) overlaps statically addressed gateways, servers, or printers without matching `ip dhcp excluded-address` statements.',
          behavior:
            'Before offering a lease, the server’s pre-offer ICMP echo probes detect active static devices (or clients send `DHCPDECLINE` after ARP checks), quarantining those IPs and shrinking available pool capacity (see Part 2).',
          remediation:
            'Configure `ip dhcp excluded-address <low-ip> [high-ip]` globally for all static infrastructure IPs, inspect `show ip dhcp conflict`, and clear resolved entries with `clear ip dhcp conflict`.',
          relatedProtocol: 'DHCPv4 Server / Conflict Detection (Part 2)',
        },
        {
          title: 'Option 82 Insertion With giaddr = 0.0.0.0 Silent Drop',
          triggerCondition:
            'A Catalyst Layer 2 switch enables `ip dhcp snooping` and forwards client `DHCPDISCOVER` frames carrying Option `82` and `giaddr = 0.0.0.0` to an IOS-XE relay.',
          behavior:
            'Per RFC 3046 relay security rules, IOS-XE treats non-zero Option `82` paired with `giaddr = 0.0.0.0` as untrusted/spoofed and silently discards packets before forwarding to `ip helper-address` (see Part 3).',
          remediation:
            'Enable `ip dhcp relay information trust-all` globally (or `ip dhcp relay information trusted` per interface) on the relay router, or disable Option `82` insertion on the access switch (`no ip dhcp snooping information option`).',
          relatedProtocol: 'DHCPv4 Relay / Option 82 (Part 3)',
        },
        {
          title: 'Unwanted Legacy UDP Broadcast Forwarding via ip helper-address',
          triggerCondition:
            '`ip helper-address` is configured while global `ip forward-protocol udp` keeps all eight default UDP broadcast services active.',
          behavior:
            'Alongside DHCP (`67`/`68`), the router converts local `TFTP` (`69`), `DNS` (`53`), `TACACS` (`49`), `Time` (`37`), `IEN-116` (`42`), and NetBIOS (`137`/`138`) broadcasts into unicast packets sent to the DHCP server (see Part 3).',
          remediation:
            'Disable unnecessary services globally using `no ip forward-protocol udp <service>` (for example `tftp`, `netbios-ns`, `netbios-dgm`, and `tacacs`).',
          relatedProtocol: 'DHCPv4 Relay / UDP Forwarding (Part 3)',
        },
        {
          title: 'Cross-VRF Helper Mismatch & Secondary-Subnet giaddr Failure',
          triggerCondition:
            'Clients reside in a VRF while the server sits in the Global Routing Table (or another VRF), or clients sit on a secondary IPv4 interface subnet.',
          behavior:
            'Plain `ip helper-address <ip>` searches only the client VRF and drops cross-table traffic; similarly, default `giaddr` sets only the primary interface IP so secondary-subnet pools never match (see Part 3).',
          remediation:
            'Use `ip helper-address global <ip>` toward the Global Routing Table or `ip helper-address vrf <name> <ip>` toward another VRF, and enable `ip dhcp smart-relay` for secondary-subnet `giaddr` failover.',
          relatedProtocol: 'VRF-Aware Relay & Smart Relay (Part 3)',
        },
        {
          title: 'Dual SLAAC + Stateful Addressing When RA A Bit Remains 1',
          triggerCondition:
            'An engineer configures `ipv6 nd managed-config-flag` (`M=1`) on an interface without clearing the default RA Prefix Information Option `A` bit.',
          behavior:
            'Clients obtain a managed `/128` lease via Stateful DHCPv6 and simultaneously self-generate a `/64` SLAAC address, bypassing centralized IP address tracking and DHCPv6 Guard controls (see Part 4).',
          remediation:
            'Configure `ipv6 nd prefix <prefix>/64 infinite infinite no-autoconfig` (preserving the `L` on-link flag) to set `A=0`.',
          relatedProtocol: 'ICMPv6 NDP / Stateful DHCPv6 (Part 4)',
        },
        {
          title: 'RA Suppression Breaks Default Gateway Under Stateful DHCPv6',
          triggerCondition:
            'An administrator enables `ipv6 nd ra suppress` believing Stateful DHCPv6 supplies default gateway routes like DHCPv4 Option `3`.',
          behavior:
            'Because DHCPv6 (RFC 8415) has no default-router option, clients lease `/128` IPv6 addresses and DNS servers cleanly yet lack an IPv6 default route and cannot reach remote subnets (see Part 4).',
          remediation:
            'Disable `ipv6 nd ra suppress` so RAs remain active with `M=1` and `no-autoconfig`, allowing hosts to learn the router’s `FE80::` default gateway.',
          relatedProtocol: 'ICMPv6 RA / Stateful DHCPv6 (Part 4)',
        },
        {
          title: 'Missing Egress Interface or VRF on ipv6 dhcp relay destination',
          triggerCondition:
            'A DHCPv6 relay points to a link-local (`FE80::`) or multicast (`FF05::1:3`) server address without an egress interface, or targets a server inside another VRF without `vrf <name>`.',
          behavior:
            '`Relay-Forw` encapsulation fails to transmit out the correct link or routes into the wrong RIB, leaving `FF02::1:2` `Solicit` messages unanswered (see Part 5).',
          remediation:
            'Include the outgoing interface (`ipv6 dhcp relay destination <server-ipv6> <egress-intf>`) for link-local/multicast targets or specify `vrf <name>` when crossing VRF boundaries.',
          relatedProtocol: 'DHCPv6 Relay (Part 5)',
        },
        {
          title: 'Missing ISP Return Route or DUID Change Breaks Prefix Delegation',
          triggerCondition:
            'The ISP router fails to install the `/48` `IA_PD` route toward the CPE, or a CPE lacks persistent NVRAM and regenerates its `DUID-LLT` after reload.',
          behavior:
            'Without an ISP return route, branch LAN traffic blackholes upstream; when the CPE `DUID` changes, the ISP server assigns a different prefix block or denies renewal on pool exhaustion (see Part 5).',
          remediation:
            'Verify the `/48` route via `show ipv6 route` on the ISP Delegating Router, and inspect `show ipv6 dhcp interface` while preserving NVRAM or configuring a static CPE `DUID`.',
          relatedProtocol: 'DHCPv6 Prefix Delegation (Part 5)',
        },
      ],
      keyTakeaways: [
        'Check `show ip dhcp relay information trusted-sources`, `show ip interface`, and `show ip dhcp conflict` before tracing central DHCPv4 servers.',
        'Verify `M`/`O`/`A` RA flags and active RA transmission via `show ipv6 interface <intf>` whenever IPv6 hosts dual-address or lose their default gateway.',
        'Confirm `ipv6 dhcp relay destination` egress/VRF settings, CPE `DUID` stability, and ISP return routes (`show ipv6 route`) for DHCPv6 relay and `IA_PD` failures.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'dhcpv4-relay-option82-cli',
      title: 'DHCPv4 Server, Relay & Option 82 Trust',
      mode: 'Interface Config',
      syntax:
        'ip dhcp relay information trust-all\ninterface <INTF>\n ip helper-address [vrf <VRF>] <SERVER_IP>',
      purpose:
        'Relays client DHCPv4 broadcasts across Layer 3 boundaries while trusting switch-inserted Option 82 metadata and suppressing legacy UDP forwarding.',
      exampleConfig: `ip dhcp relay information trust-all
ip dhcp smart-relay
no ip forward-protocol udp tftp
no ip forward-protocol udp netbios-ns
no ip forward-protocol udp netbios-dgm
no ip forward-protocol udp tacacs

interface GigabitEthernet1.10
 description Client-VLAN-10-Gateway
 encapsulation dot1Q 10
 ip address 10.10.10.1 255.255.255.0
 ip helper-address 10.255.20.10`,
      sampleOutput: `R1# show ip dhcp relay information trusted-sources
DHCP relay information trust-all is configured globally`,
      annotations: [
        { token: 'ip dhcp relay information trust-all', explanation: 'Prevents IOS-XE from dropping DHCPDISCOVER frames with Option 82 and `giaddr = 0.0.0.0`.' },
        { token: 'ip dhcp smart-relay', explanation: 'Allows relay failover to secondary interface IPs if primary subnet pool does not respond.' },
        { token: 'no ip forward-protocol udp', explanation: 'Stops `ip helper-address` from unnecessarily forwarding legacy UDP broadcasts like TFTP/NetBIOS/TACACS.' },
        { token: 'ip helper-address 10.255.20.10', explanation: 'Sets `giaddr` to `10.10.10.1` and unicasts UDP 67 packets to the DHCP server.' },
      ],
    },
    {
      id: 'dhcpv6-stateful-relay-cli',
      title: 'Strict Stateful DHCPv6 Relay Interface',
      mode: 'Interface Config',
      syntax:
        'ipv6 nd managed-config-flag\nipv6 nd prefix <PREFIX> infinite infinite no-autoconfig\nipv6 dhcp relay destination <SERVER_IPV6>',
      purpose:
        'Enforces DHCPv6-only stateful addressing (suppressing SLAAC) and relays `FF02::1:2` packets to a central DHCPv6 server.',
      exampleConfig: `interface GigabitEthernet1.20
 description Stateful-DHCPv6-VLAN-20
 encapsulation dot1Q 20
 ipv6 address 2001:DB8:10:20::1/64
 ipv6 nd managed-config-flag
 ipv6 nd other-config-flag
 ipv6 nd prefix 2001:DB8:10:20::/64 infinite infinite no-autoconfig
 ipv6 dhcp relay destination 2001:DB8:255:20::10`,
      sampleOutput: `R1# show ipv6 interface GigabitEthernet1.20 | include ND|Hosts|Helper
ND advertised reachable time is 0 (unspecified)
Hosts use DHCP to obtain routable addresses.
Hosts use DHCP to obtain other configuration.
DHCPv6 relay destination: 2001:DB8:255:20::10`,
      annotations: [
        { token: 'ipv6 nd managed-config-flag', explanation: 'Sets the M=1 bit in RAs so clients perform Stateful DHCPv6 SARR.' },
        { token: 'no-autoconfig', explanation: 'Clears the A=1 bit on the RA prefix so clients do NOT also auto-generate SLAAC addresses.' },
        { token: 'ipv6 dhcp relay destination', explanation: 'Forwards link-local multicast `FF02::1:2` DHCPv6 requests as unicast Relay-Forward messages.' },
      ],
    },
    {
      id: 'dhcpv6-pd-cli',
      title: 'DHCPv6 Prefix Delegation (Client CPE & ISP Server)',
      mode: 'Interface Config',
      syntax:
        'ipv6 dhcp client pd <GENERAL_PREFIX_NAME>\nipv6 address <GENERAL_PREFIX_NAME> <SUBNET_HOST_SUFFIX>/64',
      purpose:
        'Requests a dynamic IPv6 prefix block from an upstream ISP and automatically numbers downstream LAN interfaces.',
      exampleConfig: `interface GigabitEthernet2
 description WAN-Uplink-to-ISP
 ipv6 address dhcp
 ipv6 dhcp client pd ISP_DELEGATED

interface GigabitEthernet1
 description Branch-LAN
 ipv6 address ISP_DELEGATED ::1:0:0:0:1/64`,
      sampleOutput: `R1# show ipv6 general-prefix
IPv6 Prefix ISP_DELEGATED, acquired via DHCP PD
2001:DB8:ABCD::/48 Valid lifetime 604750, preferred lifetime 302350
 GigabitEthernet1 (Address command)`,
      annotations: [
        { token: 'ipv6 dhcp client pd ISP_DELEGATED', explanation: 'Requests an `IA_PD` block via DHCPv6 on the WAN port and stores it as `ISP_DELEGATED`.' },
        { token: 'ISP_DELEGATED ::1:0:0:0:1/64', explanation: 'Combines the delegated `/48` prefix with subnet ID `1` and host `::1` to assign `2001:DB8:ABCD:1::1/64`.' },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'ipv6-first-hop-security',
      targetTitle: 'IPv6 First-Hop Security',
      relationship: 'depends-on',
      explanation:
        'IPv6 RA Guard and DHCPv6 Guard validate that client-facing RA `M`/`O` flags and DHCPv6 Advertise/Reply packets originate strictly from authorized routers and DHCPv6 relays/servers.',
      examScenario:
        'Clients fail to complete Stateful DHCPv6 after enabling FHS because RA Guard checks `managed-config-flag off` while the router interface advertises `M=1`.',
    },
    {
      targetTopicId: 'vrf-lite',
      targetTitle: 'VRF-Lite Architecture & Routing Isolation',
      relationship: 'interacts-with',
      explanation:
        'Shared services VRFs frequently host centralized DHCPv4/DHCPv6 servers, requiring `ip helper-address vrf <NAME>` or `ipv6 dhcp relay destination vrf <NAME>` alongside route leaking.',
      examScenario:
        'A branch VRF client sends a DHCPDISCOVER that reaches the relay router, but the relay fails to reach `10.255.20.10` because the server lives in `vrf SERVICES` rather than the global table.',
    },
  ],
  labGuide: {
    title: 'Deploying DHCPv4 Option 82 Relay, Stateful DHCPv6 & Prefix Delegation',
    estimatedMinutes: 40,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-sec-services',
    objectives: [
      'Configure `ip helper-address` and resolve an Option 82 `giaddr = 0.0.0.0` relay drop.',
      'Transition an IPv6 VLAN from Stateless DHCPv6 (`O=1`) to Strict Stateful DHCPv6 (`M=1, A=0`) with relay.',
      'Verify dynamic `/48` Prefix Delegation from ISP-RTR to R1 numbering a downstream LAN interface.',
    ],
    devices: [
      { name: 'R1', role: 'Branch Gateway / Relay / PD Client', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi1.10 (IPv4 LAN)', 'Gi1.20 (IPv6 LAN)', 'Gi2 (ISP WAN)'] },
      { name: 'SW1', role: 'Access Switch (DHCP Snooping)', platform: 'Cisco Catalyst / IOS-XE', interfaces: ['Gi1/0/1 (Trunk)', 'Gi1/0/10 (Client)'] },
      { name: 'DHCP-SRV', role: 'Central DHCPv4 / DHCPv6 Server', platform: 'Linux / Kea / IOS-XE', interfaces: ['eth0 (10.255.20.10 / 2001:DB8:255:20::10)'] },
      { name: 'ISP-RTR', role: 'Delegating ISP Router', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi2 (Link to R1)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Configure DHCPv4 Relay & Option 82 Trust',
        instruction:
          'Configure `ip helper-address 10.255.20.10` on R1 `Gi1.10`, enable DHCP Snooping on SW1 VLAN 10, and configure `ip dhcp relay information trust-all` on R1.',
        cliHint: 'ip dhcp relay information trust-all',
        verificationCommand: 'debug ip dhcp server packet',
        expectedResult: 'Client receives a `10.10.10.x` lease and `DHCP-SRV` logs show `giaddr = 10.10.10.1`.',
      },
      {
        stepNumber: 2,
        title: 'Enforce Strict Stateful DHCPv6 on Gi1.20',
        instruction:
          'Configure `ipv6 nd managed-config-flag`, `ipv6 nd prefix 2001:DB8:10:20::/64 infinite infinite no-autoconfig`, and `ipv6 dhcp relay destination 2001:DB8:255:20::10` on R1 `Gi1.20`.',
        verificationCommand: 'show ipv6 interface Gi1.20',
        expectedResult: 'Interface reports `Hosts use DHCP to obtain routable addresses` and clients lease only `/128` DHCPv6 addresses (no SLAAC).',
      },
      {
        stepNumber: 3,
        title: 'Validate DHCPv6 Prefix Delegation',
        instruction:
          'Configure `ipv6 dhcp client pd ISP_DELEGATED` on R1 Gi2 and assign `ipv6 address ISP_DELEGATED ::1:0:0:0:1/64` on a loopback or LAN subinterface.',
        verificationCommand: 'show ipv6 general-prefix',
        expectedResult: '`ISP_DELEGATED` displays the `/48` prefix delegated by `ISP-RTR` and the populated `/64` LAN address.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'IPv4 clients on VLAN 10 fail to receive DHCP leases immediately after `ip dhcp snooping` is enabled on SW1, even though `ip helper-address` is configured on R1.',
        rootCause: 'SW1 inserts DHCP Option 82 with `giaddr = 0.0.0.0`, causing R1 to drop the untrusted relay packets.',
        fix: 'Configure `ip dhcp relay information trust-all` on R1 (or `no ip dhcp snooping information option` on SW1).',
      },
      {
        symptom: 'Hosts on VLAN 20 receive both a `2001:DB8:10:20::/64` SLAAC address and a Stateful DHCPv6 `/128` address despite `ipv6 nd managed-config-flag`.',
        rootCause: 'The RA Prefix Information option still advertises the `A` (Autonomous) bit as 1 by default.',
        fix: 'Add `ipv6 nd prefix 2001:DB8:10:20::/64 infinite infinite no-autoconfig` under `Gi1.20`.',
      },
    ],
  },
};
