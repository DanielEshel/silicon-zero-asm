import type { Topic } from '@/types/curriculum';

export const vrfLiteTopic: Topic = {
  id: 'vrf-lite',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d1',
  blueprintCode: '1.9',
  title: 'VRF-Lite & Route Leaking',
  subtitle: 'Per-VRF RIB/FIB Isolation, 802.1Q Subinterfaces, VRF IGP/BGP Routing, RD/RT Route Leaking & VRF-Aware Services',
  summary:
    'Partition routers and Layer 3 switches into isolated VRF RIBs and CEF FIBs, separate tenant traffic across 802.1Q trunks, configure per-VRF static, OSPF (with capability vrf-lite), EIGRP, and BGP routing, leak shared routes via static global paths or MP-BGP RD/RT policies, and bind services inside VRFs.',
  difficulty: 'Intermediate',
  estimatedMinutes: 55,
  protocolTags: ['VRF', 'Routing', 'OSPF', 'EIGRP', 'BGP', 'Services', 'IPv6'],
  rfcReferences: ['RFC 4364', 'RFC 4360', 'RFC 4576', 'RFC 4577'],
  officialDocs: [
    {
      title: 'MPLS: Layer 3 VPNs Configuration Guide, Cisco IOS XE 17 (VRF & PE-CE OSPF)',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/mp_l3_vpns/configuration/xe-17/mp-l3-vpns-xe-17-book.html',
      note: 'Covers multi-protocol vrf definition, RD/RT route leaking, import/export maps, and OSPF PE-CE DN-bit behavior.',
    },
    {
      title: 'RFC 4364 — BGP/MPLS IP Virtual Private Networks (VRFs, RD & RT)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4364',
      note: 'Defines 64-bit Route Distinguishers, 96-bit VPN-IPv4 NLRIs, and Route Target extended communities.',
    },
    {
      title: 'RFC 4577 — OSPF as the PE/CE Protocol in BGP/MPLS IP VPNs',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4577',
      note: 'Explains OSPF Down-Bit (DN) and Domain-Tag loop-prevention rules bypassed by capability vrf-lite.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Campus L3 Distribution Switch (Catalyst 9300/9500)',
      roleInDomain: 'Terminates per-tenant VLAN SVIs inside separate VRFs and trunks 802.1Q VLANs northbound.',
      protocolExchange:
        'Maps each 802.1Q VLAN ID (VID) to an SVI or routed subinterface bound via vrf forwarding <name> into an isolated CEF FIB.',
      failureImpact:
        'Missing an 802.1Q VLAN subinterface on even a single transit hop collapses VRF isolation or drops tenant traffic completely.',
    },
    {
      equipmentType: 'Enterprise Core / Aggregation Router (IOS XE)',
      roleInDomain: 'Runs per-VRF OSPF/EIGRP instances and performs MP-BGP local VRF route leaking.',
      protocolExchange:
        'Requires capability vrf-lite under VRF OSPF processes and exchanges VPNv4 RD+RT routes internally across local VRFs.',
      failureImpact:
        'Omitting capability vrf-lite causes OSPF to ignore Type 3/5/7 LSAs with DN-bit set; omitting RD prevents MP-BGP VRF leaking.',
    },
    {
      equipmentType: 'WAN Edge CE / PE Router',
      roleInDomain: 'Handoffs VRF-Lite subinterfaces to MPLS PE or isolates DMVPN Front-Door VRF (FVRF).',
      protocolExchange:
        'CE uses capability vrf-lite if dual-homed or running VRF-Lite OSPF; PE keeps DN-bit and Domain-Tag checks enabled.',
      failureImpact:
        'Enabling capability vrf-lite on an actual MPLS PE router disables PE-CE loop prevention and risks routing loops across dual-homed sites.',
    },
    {
      equipmentType: 'Shared-Services Firewall / NAT & AAA Gateway',
      roleInDomain: 'Enforces inter-VRF security inspection and provides VRF-aware NAT, DHCP, syslog, and AAA.',
      protocolExchange:
        'Terminates VRF subinterfaces on distinct security zones or uses vrf-aware services (ip nat inside source ... vrf, ip dhcp pool ... vrf).',
      failureImpact:
        'Un-scoped global syslog/TACACS/NAT commands fail to source packets from inside tenant VRFs.',
    },
  ],
  prerequisites: ['ad-route-selection'],
  relatedTopicIds: [
    'mpls-l3vpn',
    'ospf-advanced',
    'bgp-advanced',
    'dmvpn-architecture',
  ],
  sections: [
    {
      id: 'vrf-lite-s1',
      heading: 'VRF Concept & Instance Fundamentals',
      summary:
        'Virtualize a single Layer 3 device into isolated per-VRF routing and forwarding tables, assign interfaces safely, compare vrf definition with ip vrf, and contrast VRF-Lite against MPLS L3VPN.',
      content: [
        'Virtual Routing and Forwarding (VRF) splits one physical router or Layer 3 switch into multiple independent routing planes without dedicating separate hardware per tenant. This part explains how per-VRF RIBs and CEF FIBs maintain separation, how interfaces bind to VRFs, how modern multi-address-family configuration differs from legacy IPv4-only syntax, and how VRF-Lite scales compared to MPLS L3VPN.',
      ],
      lessons: [
        {
          id: 'vrf-lite-s1-l1',
          heading: 'Per-VRF RIB, CEF FIB & Control-Plane Isolation',
          summary:
            'How a single physical router maintains completely separate routing, forwarding, and neighbor tables for overlapping tenant subnets.',
          content: [
            'Enterprise networks frequently connect independent tenants, guest networks, or acquired business units that use overlapping private RFC 1918 address ranges such as `10.1.0.0/24`. Without virtualization, a router stores only one global Routing Information Base (RIB), forcing overlapping routes to overwrite or conflict with one another.',
            'Creating a VRF instantiates a private control-plane and data-plane partition inside the same IOS-XE chassis. Each VRF receives its own RIB, its own CEF Forwarding Information Base (FIB) table ID, its own ARP and IPv6 Neighbor Discovery cache, and dedicated routing protocol tables (Part 3), while the default Global Routing Table remains independent for un-assigned interfaces.',
            'Routes learned inside one VRF stay confined to that VRF’s RIB and CEF FIB by default and never enter the global table or sibling VRFs automatically unless explicitly leaked (Part 4). Administrators inspect VRF membership with `show vrf detail` and verify per-VRF routes using `show ip route vrf <name>` or `show ipv6 route vrf <name>`.',
          ],
          sequence: [
            {
              label: 'Instantiate Virtual Table',
              detail: 'Defining a named VRF allocates an isolated RIB and assigns a distinct internal CEF FIB table ID inside IOS-XE.',
            },
            {
              label: 'Bind Tenant Interfaces',
              detail: 'Assigning an interface to the VRF moves its connected subnet, ARP entries, and ND neighbor cache out of the global table.',
            },
            {
              label: 'Run Per-VRF Control Plane',
              detail: 'Static routes and VRF-scoped OSPF, EIGRP, or BGP instances populate only that VRF’s RIB without touching sibling tables.',
            },
            {
              label: 'Compile Isolated CEF FIB',
              detail: 'IOS-XE downloads best paths from each VRF RIB into its separate hardware/software CEF FIB for line-rate tenant forwarding.',
            },
          ],
          keyTakeaways: [
            'Each VRF isolates its own RIB, CEF FIB, ARP/ND cache, and routing protocol instances on shared physical hardware.',
            'Overlapping subnets such as `10.1.0.0/24` coexist safely across separate VRFs without NAT or address renumbering.',
            'VRF routes never leak into the Global Routing Table or other VRFs unless explicitly configured (Part 4).',
          ],
        },
        {
          id: 'vrf-lite-s1-l2',
          heading: 'Interface Assignment & Automatic IP Stripping',
          summary:
            'Understand how Layer 3 interfaces join a VRF and why IOS-XE removes existing IPv4 and IPv6 addresses during binding.',
          content: [
            'A physical interface, Switched Virtual Interface (SVI), loopback, tunnel, or Layer 3 subinterface participates in at most one VRF at a time, defaulting to the Global Routing Table until assigned. Engineers bind an interface using `vrf forwarding <name>` under interface configuration mode.',
            'When `vrf forwarding <name>` is applied to an interface that already carries IP addressing, Cisco IOS-XE immediately purges all configured IPv4 and IPv6 addresses and logs a console notice that IP routing on the interface was disabled due to changing VRF membership. The administrator must then re-enter `ip address` and `ipv6 address` so the connected routes install cleanly into the target VRF RIB.',
            'This automatic removal acts as a deliberate safety guardrail against accidental cross-table route leaks. If IOS-XE migrated an active global IP address straight into a tenant VRF, transit traffic or routing adjacencies previously anchored in the global table could unexpectedly bridge into the isolated VRF.',
          ],
          sequence: [
            {
              label: 'Define VRF & Address Families',
              detail: 'Ensure the target VRF and its required IPv4/IPv6 address families exist globally (using `vrf definition`, covered next) before referencing the name on an interface.',
            },
            {
              label: 'Apply vrf forwarding',
              detail: 'Enter `vrf forwarding <name>` on the interface; IOS-XE detaches the interface from the global table and clears any existing IPv4/IPv6 addresses.',
            },
            {
              label: 'Configure IP Addressing',
              detail: 'Apply `ip address` and `ipv6 address` after binding the VRF so connected and local host routes populate the VRF RIB.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'vrf forwarding Removes Existing Interface IP Addresses',
            body: 'Applying `vrf forwarding <name>` to a pre-configured interface immediately deletes its IPv4 and IPv6 addresses. Always bind the VRF before configuring `ip address` and `ipv6 address`, or re-apply addressing immediately afterward.',
          },
          keyTakeaways: [
            'Every Layer 3 interface belongs either to the Global Routing Table or to a single VRF.',
            'Entering `vrf forwarding <name>` automatically strips existing IPv4 and IPv6 addresses to prevent unintended route leaks.',
            'Re-applying `ip address` after `vrf forwarding` installs the connected subnet directly into the VRF RIB.',
          ],
        },
        {
          id: 'vrf-lite-s1-l3',
          heading: 'Modern vrf definition vs. Legacy ip vrf',
          summary:
            'Compare multi-address-family vrf definition against legacy IPv4-only ip vrf syntax on Cisco IOS-XE.',
          content: [
            'Cisco IOS-XE provides two configuration models for creating VRFs: the legacy IPv4-only `ip vrf <name>` syntax and the modern multi-protocol `vrf definition <name>` syntax. New campus and enterprise deployments standardize on `vrf definition` because it manages both IPv4 and IPv6 under a single VRF object.',
            'Under `vrf definition <name>`, an administrator explicitly enables `address-family ipv4` and/or `address-family ipv6` submodes. Interfaces bound to that VRF with `vrf forwarding <name>` then accept both `ip address` and `ipv6 address` commands, isolating dual-stack tenant traffic within one unified VRF name.',
            'By contrast, legacy `ip vrf <name>` paired with interface command `ip vrf forwarding <name>` supports IPv4 exclusively and rejects any attempt to configure IPv6 addressing on attached interfaces. Note that activating an `address-family` inside `vrf definition` is mandatory before an interface can take an IPv4 or IPv6 address for that VRF, even when no Route Distinguisher (`rd`, Part 4) is configured.',
          ],
          comparisonTable: {
            headers: ['Attribute', 'Legacy ip vrf <name>', 'Modern vrf definition <name>'],
            rows: [
              ['Supported Address Families', 'IPv4 unicast only', 'IPv4 and IPv6 unicast under one VRF'],
              ['Interface Binding Command', '`ip vrf forwarding <name>`', '`vrf forwarding <name>`'],
              ['Address-Family Submode', 'Implicit IPv4 (no AF stanza)', 'Explicit `address-family ipv4` / `ipv6` required'],
              ['Route Target & Import-Map Scope (Part 4)', 'Directly under `ip vrf <name>`', 'Independently per `address-family` stanza'],
              ['Pure VRF-Lite RD Requirement (Part 4)', 'Optional (needed only for MP-BGP)', 'Optional (needed only for MP-BGP)'],
            ],
          },
          keyTakeaways: [
            '`vrf definition <name>` with `vrf forwarding <name>` supports dual-stack IPv4 and IPv6 inside one VRF.',
            'Legacy `ip vrf <name>` rejects IPv6 addresses on bound interfaces.',
            'Always activate `address-family ipv4` or `ipv6` under `vrf definition` before assigning interface IPs.',
          ],
        },
        {
          id: 'vrf-lite-s1-l4',
          heading: 'VRF-Lite vs. MPLS Layer 3 VPN Scaling',
          summary:
            'Understand how VRF-Lite isolates tenants without MPLS labels and why per-hop subinterfaces limit backbone scale.',
          content: [
            'VRF-Lite (also called Multi-VRF Customer Edge or Multi-VRF CE) deploys VRFs on routers and Layer 3 switches without an MPLS control plane or label-switched data plane. No Label Distribution Protocol (LDP) runs between devices, and packets traversing links carry ordinary IP headers over dedicated physical or Layer 2 VLAN boundaries.',
            'Because standard IP packets carry no VRF identifier on the wire, VRF-Lite requires every intermediate router or switch along the path to configure the VRF locally and separate traffic per VRF onto distinct physical interfaces, `802.1Q` subinterfaces (Part 2), or GRE tunnels. Each device also maintains separate routing protocol adjacencies inside each VRF (Part 3).',
            'MPLS Layer 3 VPN solves that scaling bottleneck across large WAN backbones by confining VRF tables to Provider Edge (PE) routers and encapsulating tenant packets with two MPLS labels across VRF-unaware Provider (P) core routers. VRF-Lite remains ideal for campus segmentation, branch edge isolation, and separating DMVPN underlays via Front-Door VRFs (FVRF) where MPLS is unnecessary.',
          ],
          comparisonTable: {
            headers: ['Design Dimension', 'VRF-Lite (Multi-VRF CE)', 'MPLS Layer 3 VPN'],
            rows: [
              ['Wire Isolation Across Links', 'Dedicated physical link, `802.1Q` VLAN/SVI, or tunnel per VRF', 'Two-label MPLS shim stack (transport + VPN label)'],
              ['Transit Core Routers', 'Every hop must define every VRF and run per-VRF routing', 'Core `P` routers are VRF-free and BGP-free'],
              ['RD & Route Targets (Part 4)', 'Optional unless running BGP VRF AF or local MP-BGP leaking', 'Mandatory on PE routers for MP-BGP VPNv4/VPNv6 exchange'],
              ['Control-Plane Scaling', 'Proportional to `(VRFs × hops)` subinterfaces and IGP processes', 'VRFs live only on edge PE routers'],
              ['Typical Deployment', 'Campus switches, enterprise core, DMVPN Front-Door VRF', 'Service provider and large enterprise WAN backbones'],
            ],
          },
          keyTakeaways: [
            'VRF-Lite provides multi-tenant Layer 3 isolation without MPLS labels or LDP.',
            'Every transit router in a VRF-Lite path must replicate VRF definitions, subinterfaces, and per-VRF routing adjacencies.',
            'Standalone VRF-Lite requires neither Route Distinguishers nor Route Targets unless BGP per-VRF or local route leaking is added (Part 4).',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'vrf-equipment-diagram',
        title: 'Multi-Tenant VRF-Lite & Shared Services Architecture',
        caption: '802.1Q VLAN trunks isolate CORP and GUEST across Catalyst switches; Core Router runs capability vrf-lite, MP-BGP leaking, and VRF-aware services.',
        nodes: [
          { id: 'cat', label: 'Access-C9300', role: '802.1Q VLAN 10 / 20 SVI VRF', x: 15, y: 50, tone: 'emerald' },
          { id: 'core', label: 'Core-R1', role: 'VRF-Lite + MP-BGP Leaker', x: 48, y: 50, tone: 'blue' },
          { id: 'pe', label: 'WAN-PE / FVRF', role: 'MPLS PE or DMVPN Underlay', x: 82, y: 22, tone: 'violet' },
          { id: 'fw', label: 'Shared-FW / NAT', role: 'VRF-Aware NAT/DHCP/Syslog/AAA', x: 82, y: 78, tone: 'amber' },
        ],
        links: [
          { fromId: 'cat', toId: 'core', label: 'Dot1Q 10 (CORP) & 20 (GUEST)', protocol: '802.1Q + OSPF vrf-lite', bidirectional: true },
          { fromId: 'core', toId: 'pe', label: 'Per-VRF Subint / FVRF', protocol: 'BGP / OSPF', bidirectional: true },
          { fromId: 'core', toId: 'fw', label: 'Leaked RT 65001:99 + Global Exit', protocol: 'MP-BGP Leak / NAT', bidirectional: true },
        ],
      },
      keyTakeaways: [
        'VRF-Lite creates independent per-VRF RIBs, CEF FIBs, and ARP/ND tables inside one physical device without MPLS.',
        'Applying `vrf forwarding <name>` strips existing interface IPv4 and IPv6 addresses to prevent accidental leaks.',
        '`vrf definition <name>` supports both IPv4 and IPv6 address families, unlike legacy IPv4-only `ip vrf`.',
        'VRF-Lite scales per hop via dedicated links or `802.1Q` subinterfaces rather than MPLS core labels.',
      ],
    },
    {
      id: 'vrf-lite-s2',
      heading: 'Data Path & 802.1Q Wire Isolation',
      summary:
        'Inspect the 4-byte IEEE 802.1Q VLAN tag on the wire and trace how Layer 2 trunk tags map frames hop by hop into isolated VRF CEF FIBs.',
      content: [
        'Because standard Ethernet and IP headers carry no VRF identifier, VRF-Lite relies on Layer 2 separation whenever multiple tenants share a physical link. This part examines the exact 4-byte IEEE `802.1Q` header fields and traces how switch SVIs and router subinterfaces keep VRF forwarding isolated at every hop.',
      ],
      lessons: [
        {
          id: 'vrf-lite-s2-l1',
          heading: 'IEEE 802.1Q VLAN Tag Header & Wire Fields',
          summary:
            'Examine each field of the 4-byte 802.1Q tag inserted into Ethernet frames to demultiplex VRF traffic across shared trunks.',
          content: [
            'When a router and switch carry multiple VRFs across a single GigabitEthernet trunk, they need an unambiguous wire-level marker to keep `corp` packets separate from `guest` packets. IEEE `802.1Q` solves this by inserting a 4-byte tag directly between the 12-byte MAC header and the payload’s original 2-byte `EtherType`.',
            'On egress, the transmitting device inserts the `802.1Q` tag with `TPID` `0x8100` and sets the 12-bit VLAN ID (`VID`) assigned to that VRF. On ingress, the receiving switch or router reads `0x8100`, inspects the `VID` to select the matching subinterface or SVI, strips the 4-byte tag internally, and submits the IP packet exclusively to that subinterface’s VRF CEF table.',
            'Adding the 4-byte `802.1Q` tag increases the outer Ethernet frame from `1514` to `1518` bytes (excluding the 4-byte FCS) without reducing the standard `1500`-byte IP `MTU`. Configuring `encapsulation dot1Q <vid> native` sends that VLAN untagged, so native VLAN settings must match on both ends of a trunk to prevent frames from landing in the wrong VRF or global table.',
          ],
          headerDiagrams: [
            {
              id: 'vrf-lite-dot1q-tag',
              title: 'IEEE 802.1Q VLAN Tag Header (4 Bytes)',
              subtitle: 'Wire-level Layer 2 tag inserted after the Source MAC to map trunk frames to per-VRF subinterfaces or SVIs',
              encapsulationStack: [
                'Ethernet II MAC Header (12 B: Dest MAC + Src MAC)',
                'IEEE 802.1Q VLAN Tag (4 B)',
              ],
              totalOverheadBytes: '4 bytes (followed by original 2-byte EtherType 0x0800 or 0x86DD)',
              fields: [
                {
                  name: 'TPID (Tag Protocol Identifier)',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x8100',
                  description: 'Fixed value 0x8100 identifying an IEEE 802.1Q tagged frame (0x88A8 for IEEE 802.1ad service tags). Tells the parser that a 2-byte TCI field follows before the inner EtherType.',
                  colorTone: 'zinc',
                },
                {
                  name: 'PCP (Priority Code Point)',
                  bits: '3 bits',
                  offset: 'Byte 2, bits 0–2',
                  valueExample: '3 (011)',
                  description: 'IEEE 802.1p Class of Service (CoS) priority (0 to 7) inside the Tag Control Information word. Preserves Layer 2 QoS queue markings per tenant across trunk links.',
                  colorTone: 'amber',
                },
                {
                  name: 'DEI (Drop Eligible Indicator)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 3',
                  valueExample: '0',
                  description: 'Drop Eligible Indicator (formerly CFI). Normally 0 for Ethernet; when set to 1, marks frames as eligible to drop first under trunk congestion.',
                  colorTone: 'zinc',
                },
                {
                  name: 'VID (VLAN Identifier)',
                  bits: '12 bits',
                  offset: 'Byte 2, bits 4–7 & Byte 3',
                  valueExample: '10 (0x00A)',
                  description: '12-bit VLAN ID (usable range 1–4094; 0x000 priority-tagged and 0xFFF reserved). Matched by the receiver against encapsulation dot1Q <vid> subinterfaces or SVIs to bind the packet to the target VRF CEF FIB.',
                  colorTone: 'blue',
                },
              ],
            },
          ],
          keyTakeaways: [
            'IPv4 and IPv6 headers carry no VRF field, so shared switch-router trunks use the 4-byte `802.1Q` tag (`TPID` `0x8100`) to identify VRFs on the wire.',
            'The 12-bit `VID` selects the receiving `encapsulation dot1Q <vid>` subinterface or SVI bound to a specific VRF CEF FIB.',
            'Native VLANs omit the `802.1Q` tag and must match on both ends of a trunk to avoid cross-VRF leakage.',
          ],
        },
        {
          id: 'vrf-lite-s2-l2',
          heading: 'Hop-by-Hop Subinterface & SVI Data Path',
          summary:
            'Trace an isolated tenant packet from an access switch SVI across 802.1Q trunks and intermediate routers.',
          content: [
            'To maintain end-to-end separation without MPLS, VRF-Lite maps each tenant VRF onto a dedicated Layer 2 or physical channel on every hop between source and destination. Campus networks commonly pair Layer 3 Switch Virtual Interfaces (`Vlan<vid>`) on distribution switches with `802.1Q` router subinterfaces (`Gi0/0.<vid>`) on aggregation routers.',
            'Every router along the forwarding path strips the incoming `802.1Q` tag, performs a Longest-Prefix Match lookup inside that VRF’s own CEF FIB, decrements IP `TTL`, and applies the next hop’s outbound encapsulation. Dedicated physical interfaces or GRE tunnels (`tunnel vrf`) serve the same wire-separation role when trunks are unavailable or when separating an underlay Front-Door VRF (`FVRF`).',
          ],
          sequence: [
            {
              label: 'Access Switch SVI Ingress',
              detail: 'A host packet in `VLAN 10` enters an access port and reaches distribution SVI `Vlan10`, which is bound via `vrf forwarding corp`.',
            },
            {
              label: 'Switch VRF CEF Lookup',
              detail: 'The switch consults `corp`’s isolated CEF FIB (`show ip cef vrf corp`) and resolves the next hop out uplink trunk `VLAN 110`.',
            },
            {
              label: '802.1Q Trunk Transmission',
              detail: 'The switch transmits the frame on the shared trunk tagged with `TPID` `0x8100` and `VID` `110`, separating it from `guest` frames tagged `VID` `120`.',
            },
            {
              label: 'Router Subinterface Demultiplexing',
              detail: 'The core router receives `VID` `110` on `Gi0/0.110` (`encapsulation dot1Q 110`, `vrf forwarding corp`), strips the `802.1Q` tag, and routes purely inside `corp`’s FIB.',
            },
            {
              label: 'Next-Hop Egress Re-Encapsulation',
              detail: 'The router rewrites Layer 2 MAC addresses and tags the outbound frame with the downstream VRF VLAN ID or forwards it over a dedicated VRF link.',
            },
          ],
          comparisonTable: {
            headers: ['Isolation Method', 'Wire Identifier', 'Shared Physical Link?', 'Primary Trade-Off'],
            rows: [
              ['`802.1Q` Subinterfaces (`Gi0/0.10`)', '4-byte `802.1Q` `VID` (`1–4094`)', 'Yes (multiplexed trunk)', 'Every VRF shares physical link bandwidth and requires per-hop subinterfaces'],
              ['Switch SVIs (`interface Vlan10`)', '4-byte `802.1Q` `VID` across trunks', 'Yes (L2 trunk + L3 SVI)', 'Requires consistent VLAN provisioning across intermediate switches'],
              ['Dedicated Physical Ports', 'Separate cable / interface', 'No (1 port per VRF)', 'High port consumption; zero `802.1Q` overhead or VLAN dependencies'],
              ['GRE / Tunnel VRF (`tunnel vrf`)', 'Outer IP + 4-byte GRE header', 'Yes (routed underlay)', 'Encapsulation overhead; isolates overlay VRF from underlay `FVRF`'],
            ],
          },
          callout: {
            type: 'architecture',
            title: 'Every Transit Hop Must Carry Per-VRF Interfaces',
            body: 'Because VRF context is never carried inside the IP header, dropping an `802.1Q` subinterface or SVI on even one intermediate transit device breaks end-to-end reachability or forces traffic into the wrong routing table.',
          },
          keyTakeaways: [
            'VRF-Lite packets enter a VRF via an ingress subinterface, SVI, or dedicated link and never cross into another VRF’s CEF FIB.',
            'Campus designs commonly pair switch SVIs (`Vlan<vid>`) with router subinterfaces (`Gi0/0.<vid>`) over `802.1Q` trunks.',
            'Every router and Layer 3 switch along a VRF-Lite path must provision matching per-VRF interfaces and VLAN mappings.',
          ],
        },
      ],
      keyTakeaways: [
        'IEEE `802.1Q` inserts a 4-byte tag (`TPID` `0x8100`, `PCP`, `DEI`, 12-bit `VID`) to separate VRF frames on shared trunks.',
        'Receiving routers map each `VID` via `encapsulation dot1Q <vid>` directly into the bound VRF’s CEF FIB.',
        'Every hop along a VRF-Lite path must maintain separate physical links, SVIs, `802.1Q` subinterfaces, or tunnels per tenant.',
      ],
    },
    {
      id: 'vrf-lite-s3',
      heading: 'Routing Protocols Inside VRFs',
      summary:
        'Deploy per-VRF static routes, OSPF processes with capability vrf-lite to bypass DN-bit and domain-tag loop checks, EIGRP Named Mode VRF address families, and BGP per-VRF peers.',
      content: [
        'Each VRF requires its own control-plane routing logic to learn and advertise prefixes across interfaces bound to that tenant. This part examines static routes, OSPF per-VRF processes and the RFC 4576/4577 `DN`-bit trap, EIGRP VRF address families, and per-VRF BGP peering.',
      ],
      lessons: [
        {
          id: 'vrf-lite-s3-l1',
          heading: 'Per-VRF Static Routing & RIB Verification',
          summary:
            'Install static IPv4 and IPv6 routes strictly inside a VRF routing table and inspect per-VRF RIB state.',
          content: [
            'Static routing inside a VRF isolates manually configured paths to a single tenant routing table without affecting the Global Routing Table or sibling VRFs. Engineers use `ip route vrf <name> <prefix> <mask> <next-hop>` for IPv4 and `ipv6 route vrf <name> <prefix/len> <next-hop>` for IPv6.',
            'When IOS-XE processes a VRF-scoped static route, it resolves the next-hop IP address strictly against interfaces and routes inside `<name>`’s own RIB. If the next hop sits on an interface in a different VRF or the global table, the static route stays inactive unless explicit leaking syntax is added (Part 4).',
            'Per-VRF static routes retain the default Cisco IOS-XE administrative distance of `1` (both next-hop IP and exit-interface static routes default to AD `1`, though specifying a next-hop IP is recommended on multi-access segments to avoid Proxy ARP) and support floating backup routes by appending a higher administrative distance. Verify installed routes per tenant using `show ip route vrf <name>` or `show ipv6 route vrf <name>`.',
          ],
          keyTakeaways: [
            '`ip route vrf <name>` and `ipv6 route vrf <name>` install static entries only into the named VRF RIB.',
            'By default, IOS-XE resolves VRF static route next hops exclusively within that VRF’s routing table.',
            'Verify VRF RIB contents with `show ip route vrf <name>` rather than global `show ip route`.',
          ],
        },
        {
          id: 'vrf-lite-s3-l2',
          heading: 'OSPF Per-VRF Routing, DN-Bit & capability vrf-lite',
          summary:
            'Understand why OSPF inside a VRF rejects Type 3, 5, and 7 LSAs with the DN-bit or domain tag set and how capability vrf-lite fixes it.',
          content: [
            'Running `router ospf <pid> vrf <name>` allocates an independent OSPF process ID and Link-State Database (LSDB) per VRF. By default, Cisco IOS-XE assumes any VRF-bound OSPF process runs on an MPLS VPN Provider Edge (PE) router obeying RFC 4576 and RFC 4577 PE-CE loop-prevention rules.',
            'In MPLS L3VPNs, when a PE redistributes MP-BGP VPN routes into OSPF, it sets the Down (`DN`) bit (`0x80`) inside the 8-bit `Options` byte of Type 3, 5, and 7 LSAs, and stamps a VPN Route Tag (`Domain-Tag`) on Type 5 and 7 LSAs. A peer PE router seeing `DN=1` or a matching `Domain-Tag` keeps the LSA in its LSDB but refuses to install the prefix during SPF so routes never loop back into MP-BGP.',
            'In a VRF-Lite topology (for instance, campus routers running OSPF per VRF or multi-hop CE routers downstream of an MPLS PE), that default PE check keeps valid routes out of the VRF RIB: the Type 3, 5, and 7 LSAs remain in the OSPF LSDB, yet SPF skips installing them into `<name>`’s routing table. Adding `capability vrf-lite` under `router ospf <pid> vrf <name>` disables both `DN`-bit/domain-tag checking on received LSAs and `DN`-bit/domain-tag marking on originated LSAs. OSPFv3 VRF instances (`address-family ipv6 unicast vrf <name>`) also set and check the `DN` bit in `PrefixOptions` on Type `0x2003`, `0x4005`, and `0x2007` LSAs and likewise require `capability vrf-lite`.',
          ],
          sequence: [
            {
              label: 'Receive Type 3/5/7 LSA in VRF',
              detail: 'The VRF-bound OSPF process receives a Summary, External, or NSSA External LSA over an interface bound to `<name>` and stores it in the VRF LSDB.',
            },
            {
              label: 'Default PE Loop Check',
              detail: 'Without `capability vrf-lite`, OSPF inspects byte 2 bit 0 (`DN`) of the 20-byte LSA header and the Type 5/7 `External Route Tag`; if `DN=1` or the tag matches the VPN domain tag, SPF skips RIB installation.',
            },
            {
              label: 'Bypass via capability vrf-lite',
              detail: 'With `capability vrf-lite` configured, the VRF OSPF process ignores received `DN` bits and domain tags, installs the prefix into `show ip route vrf <name>`, and omits setting PE loop flags on originated LSAs.',
            },
          ],
          headerDiagrams: [
            {
              id: 'vrf-lite-ospf-lsa-dn-bit',
              title: 'OSPFv2 LSA Header & Options DN-Bit (20 Bytes)',
              subtitle: 'Common 20-byte LSA header carried in DBD, LSU, and LSAck packets showing the RFC 4576 DN-bit inspected by VRF OSPF processes',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU LSA Count (4 B)',
                'OSPFv2 LSA Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes (per LSA header; Type 5/7 bodies also include a 32-bit External Route Tag)',
              fields: [
                {
                  name: 'LS Age',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '42',
                  description: 'Seconds elapsed since LSA origination (0 to 3600). High-order bit 0x8000 is the Demand Circuit DoNotAge flag; 3600 triggers MaxAge flushing.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: DN (Down)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 0 (0x80)',
                  valueExample: '1 (PE originated)',
                  description: 'RFC 4576 Down bit. Set to 1 on Type 3, 5, and 7 LSAs by an MPLS PE redistributing MP-BGP into OSPF. A VRF OSPF process without capability vrf-lite rejects RIB installation when DN=1.',
                  colorTone: 'rose',
                },
                {
                  name: 'Options: Other Flags (O/DC/EA/N-P/MC/E/MT)',
                  bits: '7 bits',
                  offset: 'Byte 2, bits 1–7',
                  valueExample: '0x02 (E=1)',
                  description: 'Remaining OSPF capability flags (O, DC, EA, N/P, MC, E, MT). Bit 6 (E) indicates External capability and bit 4 (N/P) acts as the Type 7 Propagate bit.',
                  colorTone: 'amber',
                },
                {
                  name: 'LS Type',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '3, 5, or 7',
                  description: 'LSA category (1=Router, 2=Network, 3=Summary, 4=ASBR Summary, 5=AS-External, 7=NSSA External). DN-bit checks apply specifically to Types 3, 5, and 7.',
                  colorTone: 'blue',
                },
                {
                  name: 'Link State ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '10.99.0.0',
                  description: 'Prefix or object identifier (destination subnet for Type 3, 5, and 7 LSAs).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Advertising Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '10.255.0.1',
                  description: '32-bit OSPF Router ID of the router originating this LSA.',
                  colorTone: 'emerald',
                },
                {
                  name: 'LS Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0x80000004',
                  description: 'Signed 32-bit sequence number starting at 0x80000001 used to distinguish newer LSA instances.',
                  colorTone: 'violet',
                },
                {
                  name: 'LS Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0x4B21',
                  description: 'Fletcher checksum over the entire LSA excluding LS Age.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '36',
                  description: 'Total length in bytes of the complete LSA including this 20-byte header.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Never Enable capability vrf-lite on an Actual MPLS PE Router',
            body: 'On non-PE VRF-Lite routers, omitting `capability vrf-lite` leaves `DN`-bit Type 3/5/7 LSAs stuck in the LSDB out of the RIB. On an actual MPLS PE router connected to dual-homed OSPF CE sites, enabling `capability vrf-lite` disables PE-CE loop prevention and can cause routing loops.',
          },
          keyTakeaways: [
            'By default, `router ospf <pid> vrf <name>` runs MPLS PE `DN`-bit and `Domain-Tag` loop checks on Type 3, 5, and 7 LSAs.',
            'Configure `capability vrf-lite` on non-PE VRF-Lite routers to disable both `DN`-bit/domain-tag checking and origination marking.',
            'OSPFv3 VRF address families (`address-family ipv6 unicast vrf <name>`) likewise require `capability vrf-lite`.',
          ],
        },
        {
          id: 'vrf-lite-s3-l3',
          heading: 'EIGRP VRF Address-Family Routing',
          summary:
            'Configure per-VRF EIGRP topology tables cleanly using Named Mode address families without OSPF DN-bit constraints.',
          content: [
            'Unlike OSPF, which spawns a separate `router ospf <pid> vrf <name>` process per tenant, EIGRP consolidates multiple VRFs under a single `router eigrp <virtual-name>` Named Mode process using `address-family ipv4 unicast vrf <name> autonomous-system <as>` and `address-family ipv6 unicast vrf <name> autonomous-system <as>` submodes.',
            'Each EIGRP VRF address family keeps an isolated topology table, neighbor table, and DUAL state machine, even when multiple VRFs reuse the same autonomous-system number. In legacy Classic Mode, `router eigrp <as> vrf <name>` is rejected by the IOS-XE parser; administrators must configure `address-family ipv4 vrf <name> autonomous-system <as>` inside `router eigrp <as>`, while IPv6 VRF support requires Named Mode.',
            'Because EIGRP carries no equivalent to OSPF’s `DN` bit, VRF-Lite EIGRP neighbors install routes immediately without extra capability flags. When connected to an MPLS VPN PE, administrators optionally use `Site-of-Origin` (`SoO`) extended communities (`0x0003` / `0x0103`, Part 4) on route maps to prevent dual-homed CE loops.',
          ],
          comparisonTable: {
            headers: ['Feature', 'OSPF Per-VRF', 'EIGRP Named Mode Per-VRF'],
            rows: [
              ['CLI Container', 'Separate `router ospf <pid> vrf <name>` per VRF', 'Single `router eigrp <name>` with per-VRF `address-family` stanzas'],
              ['Dual-Stack IPv4 + IPv6', 'Requires separate OSPFv2 (`ospf`) and OSPFv3 (`ospfv3`) processes', 'Both IPv4 and IPv6 VRF address families inside one Named Mode instance'],
              ['Built-In PE-CE Loop Flag', 'Sets/checks `DN` bit (`0x80`) and `Domain-Tag` by default', 'No `DN` bit; optional `SoO` extended community used with MPLS PE'],
              ['VRF-Lite Required Fix', '`capability vrf-lite` required on non-PE VRF-Lite routers', 'None needed for standard VRF-Lite deployments'],
            ],
          },
          keyTakeaways: [
            'EIGRP Named Mode isolates IPv4 and IPv6 VRF topology tables under `address-family {ipv4 | ipv6} unicast vrf <name> autonomous-system <as>`.',
            'Legacy `router eigrp <as> vrf <name>` syntax is invalid; Classic Mode supports IPv4 VRFs only via an `address-family` submode.',
            'EIGRP has no `DN`-bit loop trap in VRF-Lite topologies.',
          ],
        },
        {
          id: 'vrf-lite-s3-l4',
          heading: 'BGP Per-VRF Address Family (address-family ipv4/ipv6 vrf)',
          summary:
            'Establish isolated eBGP or iBGP neighbor sessions inside tenant VRFs under a single BGP process.',
          content: [
            'Routers running VRF-Lite often peer with external carriers, partner gateways, or stateful firewalls inside specific tenant VRFs using BGP. Under a single `router bgp <asn>` process, IOS-XE isolates per-tenant peers inside `address-family ipv4 vrf <name>` and `address-family ipv6 vrf <name>` submodes.',
            'Every `neighbor <ip> remote-as <asn>`, `network`, and `redistribute` statement entered inside `address-family ipv4 vrf <name>` binds strictly to interfaces in `<name>`, keeping overlapping tenant prefixes separate in distinct BGP VRF tables. BGP selects best paths per VRF and installs winning prefixes only into that VRF’s RIB and CEF FIB.',
            'Unlike static routing, OSPF, or EIGRP in standalone VRF-Lite, configuring `address-family ipv4 vrf <name>` under `router bgp` requires a Route Distinguisher (`rd`, Part 4) under `vrf definition <name>` on IOS-XE. BGP needs the RD internally to store VRF paths in its VPNv4/VPNv6 structure, which also enables local MP-BGP route leaking across VRFs (Part 4).',
          ],
          keyTakeaways: [
            '`router bgp <asn>` isolates per-VRF BGP neighbors and routes inside `address-family ipv4 vrf <name>` and `address-family ipv6 vrf <name>`.',
            'IOS-XE requires an `rd` configured under `vrf definition <name>` before activating a BGP VRF address family.',
            'Verify per-VRF BGP prefixes with `show bgp ipv4 unicast vrf <name>` or `show bgp vpnv4 unicast vrf <name>`.',
          ],
        },
      ],
      keyTakeaways: [
        'VRF static routes (`ip route vrf <name>`) resolve next hops inside the VRF RIB and verify via `show ip route vrf <name>`.',
        'VRF OSPF runs RFC 4576/4577 PE `DN`-bit and `Domain-Tag` loop checks by default; add `capability vrf-lite` on non-PE routers.',
        'EIGRP Named Mode groups per-VRF IPv4/IPv6 instances cleanly under `address-family ... vrf <name> autonomous-system <as>`.',
        'BGP per-VRF peering (`address-family ipv4/ipv6 vrf <name>`) requires an `rd` under `vrf definition <name>`.',
      ],
    },
    {
      id: 'vrf-lite-s4',
      heading: 'Route Leaking & VRF-Aware Services',
      summary:
        'Leak prefixes selectively between VRFs and the global routing table using static global routes or MP-BGP RD/RT policies with import/export maps, and bind management and client services inside VRFs.',
      content: [
        'Strict tenant separation often requires controlled exceptions so isolated VRFs can reach shared DNS servers, an Internet edge in the Global Routing Table, or centralized management appliances. This part covers static VRF-to-global leaking, RFC 4364 Route Distinguishers, RFC 4360 Route Target extended communities with import/export maps, and VRF-aware infrastructure services.',
      ],
      lessons: [
        {
          id: 'vrf-lite-s4-l1',
          heading: 'Static VRF-to-Global Route Leaking',
          summary:
            'Provide bidirectional reachability between a tenant VRF and prefixes in the Global Routing Table without MP-BGP.',
          content: [
            'When an isolated VRF such as `sales` needs to reach a shared server or Internet gateway residing in the Global Routing Table without deploying BGP, administrators can leak routes statically in both directions. Static leaking works exclusively between a VRF and the global table, never directly from one non-global VRF to another on the same router without MP-BGP.',
            'In the forward direction (VRF to global), `ip route vrf <name> <dest> <mask> <next-hop> global` installs a static route inside `<name>`’s RIB whose `global` keyword tells IOS-XE to resolve `<next-hop>` in the Global Routing Table. If the shared server subnet is directly connected to a global interface, the route must still specify a reachable global next-hop IP (or global exit interface plus next hop) resolved via the global table.',
            'In the reverse direction (global to VRF), IOS-XE cannot resolve a VRF-bound next-hop IP from the global table alone. Therefore, the global return static route (`ip route <vrf-subnet> <mask> <egress-vrf-intf> [<next-hop>]`) must include the explicit VRF-bound egress interface so CEF can forward returning packets directly out that port.',
          ],
          sequence: [
            {
              label: 'Configure VRF-to-Global Route',
              detail: 'Add `ip route vrf <name> <global-net> <mask> <next-hop> global` so traffic inside the VRF resolves its next hop via the Global Routing Table.',
            },
            {
              label: 'Configure Global-to-VRF Return Route',
              detail: 'Add `ip route <vrf-net> <mask> <vrf-interface> <vrf-next-hop>` in global config, specifying the VRF-assigned egress interface explicitly.',
            },
            {
              label: 'Verify Symmetric RIB Entries',
              detail: 'Confirm the `global`-resolved static route appears in `show ip route vrf <name>` and the return route appears active in `show ip route`.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Global Return Routes Require an Explicit VRF Interface',
            body: 'Configuring `ip route 10.20.1.0 255.255.255.0 10.20.1.254` in the global table without specifying the VRF egress interface leaves the return route inactive because `10.20.1.254` does not exist in the global RIB.',
          },
          keyTakeaways: [
            'Appending `global` to `ip route vrf <name> ...` resolves the next hop in the Global Routing Table.',
            'Global return routes pointing into a VRF must specify the explicit VRF egress interface.',
            'Static route leaking works between a VRF and the global table, not directly between two VRFs.',
          ],
        },
        {
          id: 'vrf-lite-s4-l2',
          heading: 'Route Distinguishers (RD Types 0, 1 & 2)',
          summary:
            'Disambiguate overlapping tenant prefixes inside MP-BGP using 64-bit RFC 4364 Route Distinguishers.',
          content: [
            'To leak routes directly between two VRFs on the same router without static return-interface tricks or external hairpin cables, IOS-XE uses local MP-BGP. Because BGP’s internal VPNv4/VPNv6 table (`AFI 1/2, SAFI 128`) stores prefixes from all VRFs together, overlapping subnets such as `10.1.0.0/24` from two VRFs would collide unless prefixed with a unique 64-bit Route Distinguisher (`rd`).',
            'Prepended to a 32-bit IPv4 prefix, the 8-byte RD creates a unique 96-bit VPN-IPv4 Network Layer Reachability Information (NLRI) entry (`RD + IPv4`, or 192-bit `RD + IPv6` for IPv6). Pure hop-by-hop VRF-Lite requires no RD, whereas local MP-BGP route leaking and MPLS L3VPNs require an `rd` configured under `vrf definition <name>` before `route-target` or BGP VRF statements are accepted.',
            'RFC 4364 defines three 8-byte RD encodings differentiated by a 2-byte `Type` header: Type `0` (`2-byte ASN : 4-byte number`), Type `1` (`4-byte IPv4 : 2-byte number`), and Type `2` (`4-byte ASN : 2-byte number`). An RD’s sole purpose is prefix disambiguation; it never controls import/export policy.',
          ],
          headerDiagrams: [
            {
              id: 'vrf-lite-rd-format',
              title: 'Route Distinguisher (8 Bytes, RFC 4364 Section 4.2)',
              subtitle: '64-bit prefix prepender carried inside MP_REACH_NLRI (or local BGP VPNv4/VPNv6 table) to keep overlapping tenant prefixes unique',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP UPDATE Header',
                'MP_REACH_NLRI (AFI 1, SAFI 128)',
                'Route Distinguisher (8 B)',
              ],
              totalOverheadBytes: '8 bytes (prepended to a 4-byte IPv4 address = 12-byte VPN-IPv4 address)',
              fields: [
                {
                  name: 'Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x0000 (Type 0)',
                  description: 'Selects the encoding of the 6-byte Value field: 0 = 2-byte ASN + 4-byte number, 1 = 4-byte IPv4 address + 2-byte number, 2 = 4-byte ASN + 2-byte number.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Administrator Subfield',
                  bits: '16 or 32 bits',
                  offset: 'Bytes 2–3 (Type 0) / Bytes 2–5 (Types 1–2)',
                  valueExample: '65001 (Type 0) / 10.255.0.1 (Type 1)',
                  description: 'Assigning authority identifier: a 2-byte ASN in Type 0, an IPv4 address (commonly router loopback RID) in Type 1, or a 4-byte ASN in Type 2.',
                  colorTone: 'blue',
                },
                {
                  name: 'Assigned Number Subfield',
                  bits: '32 or 16 bits',
                  offset: 'Bytes 4–7 (Type 0) / Bytes 6–7 (Types 1–2)',
                  valueExample: '10',
                  description: 'Locally allocated integer distinguishing one VRF from another under the same Administrator. Combined with the IP prefix, ensures BGP tracks overlapping subnets separately.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['RD Type', 'Type Field', 'Administrator Subfield', 'Assigned Number', 'IOS-XE CLI Example'],
            rows: [
              ['Type `0`', '2 bytes (`0x0000`)', '2-byte ASN (`16 bits`)', '4-byte integer (`32 bits`)', '`rd 65001:10`'],
              ['Type `1`', '2 bytes (`0x0001`)', 'IPv4 address (`32 bits`)', '2-byte integer (`16 bits`)', '`rd 10.255.0.1:10`'],
              ['Type `2`', '2 bytes (`0x0002`)', '4-byte ASN (`32 bits`)', '2-byte integer (`16 bits`)', '`rd 4200000001:10`'],
            ],
          },
          keyTakeaways: [
            'An 8-byte RD combines with a 32-bit IPv4 prefix to create a unique 96-bit VPNv4 NLRI inside BGP.',
            'RFC 4364 defines Type `0` (`2B ASN:4B`), Type `1` (`IPv4:2B`), and Type `2` (`4B ASN:2B`).',
            'RDs provide uniqueness only; they never dictate which VRF imports or exports a route.',
          ],
        },
        {
          id: 'vrf-lite-s4-l3',
          heading: 'Route Targets (RT), Local MP-BGP Leaking & Import/Export Maps',
          summary:
            'Control inter-VRF route policy using 8-byte Route Target extended communities and refine leaked prefixes with import and export maps.',
          content: [
            'While the Route Distinguisher keeps overlapping prefixes distinct inside BGP, the Route Target (`RT`) controls reachability policy—dictating which VRFs export a prefix and which VRFs import it. Even on a single standalone VRF-Lite router with zero BGP neighbors, local MP-BGP evaluates RTs internally across local VRFs to perform VRF-to-VRF route leaking.',
            'On the wire (and inside BGP’s internal attribute structure), each Route Target is an 8-byte BGP Extended Community (Path Attribute Type `16`, `EXTENDED_COMMUNITIES`, RFC 4360) carrying sub-type `0x02` (`Route Target`). Under `vrf definition <name>` -> `address-family ipv4` (or `ipv6`), `route-target export <rt>` attaches the RT on export, and `route-target import <rt>` admits routes carrying that RT into the target VRF.',
            'Because a bare `route-target import` pulls in every prefix stamped with that RT, production designs attach `import map <route-map>` or `export map <route-map>` under the VRF address family. An `export map` filters routes or overrides their exported RT on departure, while an `import map` acts as a secondary prefix-list/route-map filter evaluated only after a route matches a configured `route-target import` rule.',
          ],
          sequence: [
            {
              label: 'Assign RDs & Route Targets',
              detail: 'Configure distinct `rd` values on source (`shared`) and destination (`corp`) VRFs, `route-target export 65001:99` on `shared`, and `route-target import 65001:99` on `corp` (plus return RTs for bidirectional traffic).',
            },
            {
              label: 'Inject VRF Prefixes Into BGP',
              detail: 'Under `router bgp <asn>`, enter `address-family ipv4 vrf shared` and `address-family ipv4 vrf corp` and advertise or redistribute connected/IGP routes (`network`, `redistribute connected`, or `redistribute ospf`) so BGP builds local VPNv4 entries.',
            },
            {
              label: 'Filter via Import or Export Map',
              detail: 'Attach `import map <rm>` under `corp`’s VRF address family (matching a prefix list for `10.99.99.1/32` only) so unrelated prefixes carrying `65001:99` are rejected.',
            },
            {
              label: 'Install Cross-VRF CEF Entry',
              detail: 'BGP installs the admitted prefix into `corp`’s RIB and CEF FIB with the next-hop pointing directly out `shared`’s egress adjacency.',
            },
          ],
          headerDiagrams: [
            {
              id: 'vrf-lite-rt-extcomm',
              title: 'Route Target Extended Community (8 Bytes, RFC 4360 / RFC 5668)',
              subtitle: '64-bit extended community carried in BGP Attribute 16 (and evaluated locally across VRFs) to control route export and import policy',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP UPDATE Header',
                'Path Attribute 16 (EXTENDED_COMMUNITIES, Flags 0xC0)',
                'Route Target Extended Community (8 B)',
              ],
              totalOverheadBytes: '8 bytes per Route Target extended community (plus 3–4 byte BGP attribute header)',
              fields: [
                {
                  name: 'Type High: I-bit (Authority)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 0 (0x80)',
                  valueExample: '0 (IANA assigned)',
                  description: 'IANA Authority bit (0 = IANA-assignable standard structure, 1 = experimental/private). Standard Route Targets set I=0.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Type High: T-bit (Transitivity)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 1 (0x40)',
                  valueExample: '0 (Transitive)',
                  description: 'RFC 4360 extended-community transitivity bit (0 = Transitive across AS boundaries, 1 = Non-transitive). Standard Route Targets set T=0.',
                  colorTone: 'amber',
                },
                {
                  name: 'Type High: Format Encoding',
                  bits: '6 bits',
                  offset: 'Byte 0, bits 2–7',
                  valueExample: '0x00 (2-Byte AS)',
                  description: 'Selects Global/Local Administrator split: 0x00 = 2-byte AS, 0x01 = IPv4 address, 0x02 = 4-byte AS (RFC 5668).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Type Low (Sub-Type)',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x02 (Route Target)',
                  description: 'Extended community sub-type: 0x02 identifies a Route Target (RT), whereas 0x03 identifies Route Origin / Site of Origin (SoO).',
                  colorTone: 'violet',
                },
                {
                  name: 'Global Administrator',
                  bits: '16 or 32 bits',
                  offset: 'Bytes 2–3 (0x00) / Bytes 2–5 (0x01, 0x02)',
                  valueExample: '65001',
                  description: '2-byte ASN (0x00), 4-byte IPv4 address (0x01), or 4-byte ASN (0x02) identifying the administrative domain.',
                  colorTone: 'blue',
                },
                {
                  name: 'Local Administrator',
                  bits: '32 or 16 bits',
                  offset: 'Bytes 4–7 (0x00) / Bytes 6–7 (0x01, 0x02)',
                  valueExample: '99',
                  description: 'Arbitrary integer policy identifier matched against route-target import lists on target VRFs.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Mechanism', 'Protocol Location', 'Primary Function', 'Required for Local MP-BGP Leak?'],
            rows: [
              ['Route Distinguisher (`rd`)', 'Prepended inside `MP_REACH_NLRI`', 'Disambiguates identical IPv4/IPv6 prefixes', 'Yes (required by IOS-XE under `vrf definition`)'],
              ['Route Target (`route-target`)', 'BGP Attribute `16` Sub-Type `0x02`', 'Controls export/import policy between VRFs', 'Yes (exported RT must match imported RT)'],
              ['`export map <rm>`', 'Local router export policy', 'Filters exported prefixes or sets custom RTs', 'Optional (defaults to exporting all VRF BGP routes)'],
              ['`import map <rm>`', 'Local router post-RT filter', 'Filters routes after passing `route-target import`', 'Optional (narrows imported prefixes such as `/32` DNS)'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'import map Requires a Matching route-target import',
            body: 'Configuring `import map` alone without `route-target import <rt>` admits zero prefixes. The `route-target import` rule brings candidate routes into VRF evaluation, and `import map` then acts as a secondary prefix filter.',
          },
          keyTakeaways: [
            'Local MP-BGP route leaking needs `rd`, matching `route-target export/import`, and `router bgp` VRF address families—no external BGP neighbor is required.',
            'Route Targets travel as 8-byte BGP Extended Communities (Attribute `16`, Sub-Type `0x02`).',
            'Always pair `route-target import` with `import map` to leak only approved shared-service prefixes.',
          ],
        },
        {
          id: 'vrf-lite-s4-l4',
          heading: 'VRF-Aware Infrastructure & Management Services',
          summary:
            'Scope diagnostics, SSH, VTY access ACLs, NTP, Syslog, DHCP, NAT, and AAA servers to operate inside non-global VRFs.',
          content: [
            'Router-originated control-plane and management packets default to the Global Routing Table. When management servers (Syslog, NTP, TACACS+, RADIUS) or tenant services (DHCP, NAT) sit inside a dedicated VRF such as `mgmt` or `corp`, administrators must bind each service explicitly to that VRF.',
            'Operational diagnostics follow `<command> vrf <name>` syntax: `ping vrf <name> <dest>` and `traceroute vrf <name> <dest>` originate probes inside `<name>`’s FIB, while `ssh -l <user> -vrf <name> <host>` initiates outbound SSH via the VRF. For inbound SSH/Telnet management on VTY lines, standard `access-class <acl> in` drops packets arriving on VRF interfaces unless `vrf-also` is appended (`access-class <acl> in vrf-also`).',
            'Infrastructure services support dedicated VRF scopes: `logging host <ip> vrf <name>` for Syslog, `ntp server vrf <name> <ip>` for NTP, `vrf <name>` inside `ip dhcp pool <pool>` for DHCPv4, `ip nat inside source ... vrf <name> overload` for overlapping-IP VRF-aware NAT, and `ip vrf forwarding <name>` inside AAA server groups.',
          ],
          comparisonTable: {
            headers: ['Service / Tool', 'Global-Only Default', 'VRF-Aware IOS-XE Syntax'],
            rows: [
              ['ICMP Reachability', '`ping <ip>` (global table)', '`ping vrf <name> <ip> [source <intf>]`'],
              ['Path Trace', '`traceroute <ip>` (global table)', '`traceroute vrf <name> <ip>`'],
              ['Outbound / Inbound SSH', '`ssh <host>` / `access-class <acl> in`', '`ssh -l <user> -vrf <name> <host>` / `access-class <acl> in vrf-also`'],
              ['Syslog & NTP', '`logging host <ip>` / `ntp server <ip>`', '`logging host <ip> vrf <name>` / `ntp server vrf <name> <ip>`'],
              ['DHCPv4 & NAT', 'Global DHCP pool / NAT table', '`ip dhcp pool <p>` -> `vrf <name>` / `ip nat inside source ... vrf <name>`'],
              ['TACACS+ / RADIUS', 'Global routing lookup for AAA servers', '`aaa group server ...` -> `ip vrf forwarding <name>`'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Verify Both Service Binding and VTY vrf-also',
            body: 'Even if a management interface belongs to VRF `mgmt` and has a valid route in `show ip route vrf mgmt`, un-scoped `logging host`, `ntp server`, or VTY `access-class` commands still fail or reject sessions until bound to the VRF.',
          },
          keyTakeaways: [
            'Diagnostic commands (`ping vrf`, `traceroute vrf`, `ssh -vrf`) must name the target VRF explicitly.',
            'Inbound VTY ACLs require `access-class <acl> in vrf-also` to permit management connections arriving via non-global VRFs.',
            'Syslog, NTP, DHCP, NAT, and AAA server groups each provide dedicated `vrf` keywords to route through tenant or management VRFs.',
          ],
        },
      ],
      keyTakeaways: [
        'Static VRF-to-global leaking pairs `ip route vrf <name> ... global` with a global return route naming the explicit VRF egress interface.',
        '8-byte Route Distinguishers (Types `0`, `1`, `2`) keep overlapping prefixes unique inside MP-BGP; 8-byte Route Targets (Sub-Type `0x02`) govern export/import.',
        'Local MP-BGP leaking works without external BGP neighbors and uses `import map` after `route-target import` to restrict leaked prefixes.',
        'VRF-aware services (`ping vrf`, `ssh -vrf`, `vrf-also`, `ntp`, `logging`, `nat`, `dhcp`, `aaa`) prevent control-plane traffic from defaulting to the global RIB.',
      ],
    },
    {
      id: 'vrf-lite-s5',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Isolate VRF interface IP removals, 802.1Q trunk mismatches, OSPF DN-bit route suppression, static and MP-BGP leaking breaks, and un-scoped management services.',
      content: [
        'VRF-Lite failures typically arise either from querying the Global Routing Table by mistake or from a breakdown in interface binding, `802.1Q` tagging, OSPF `DN`-bit handling, or route-leaking symmetry. This part outlines a structured VRF verification workflow and catalogs the core failure modes tied back to Parts 1–4.',
      ],
      lessons: [
        {
          id: 'vrf-lite-s5-l1',
          heading: 'Systematic VRF Isolation & Data-Plane Verification',
          summary:
            'Verify VRF interface bindings, 802.1Q trunk alignment, per-VRF RIB/CEF entries, and VRF-scoped data-plane probes in order.',
          content: [
            'When troubleshooting a tenant outage, running global verification commands such as `show ip route` or `ping <dest>` inspects only the Global Routing Table and reports misleading failures even while the VRF path works properly. Effective VRF-Lite troubleshooting works bottom-up inside the specific tenant context.',
            'Start by confirming interface membership and addressing with `show vrf detail` and `show ip interface brief` so you catch missing `vrf forwarding` bindings or stripped IP addresses immediately. Next, verify `802.1Q` trunk VLAN alignment across both switch and router ends (`show interfaces trunk` and `show interfaces <subintf>`).',
            'Once Layer 2 and interface bindings match, verify control-plane installation with `show ip route vrf <name>` (or `show ipv6 route vrf <name>`), confirm data-plane adjacency resolution with `show ip cef vrf <name> <prefix>`, and test forwarding end-to-end using `ping vrf <name> <dest>` and `traceroute vrf <name> <dest>`.',
          ],
          sequence: [
            {
              label: 'Check VRF Membership & IPs',
              detail: 'Run `show vrf detail` and `show ip interface brief` to verify each subinterface or SVI appears under the right VRF and still holds its IPv4/IPv6 address (Part 1).',
            },
            {
              label: 'Audit 802.1Q VLAN Alignment',
              detail: 'Confirm `encapsulation dot1Q <vid>` matches the switch trunk’s allowed VLANs and native VLAN state across every hop (Part 2).',
            },
            {
              label: 'Verify VRF RIB & CEF FIB',
              detail: 'Run `show ip route vrf <name>` and `show ip cef vrf <name> <dest>` to confirm both route installation and valid egress next-hop adjacencies (Part 3).',
            },
            {
              label: 'Test VRF Data Plane',
              detail: 'Execute `ping vrf <name> <dest> source <intf>` and `traceroute vrf <name> <dest>` so probes originate from inside the tenant FIB (Part 4).',
            },
          ],
          comparisonTable: {
            headers: ['Verification Goal', 'Command', 'Target Scope'],
            rows: [
              ['VRF definition, RD, and assigned interfaces', '`show vrf detail`', 'VRF table bindings and active address families'],
              ['Per-VRF routing table lookup', '`show ip route vrf <name>` / `show ipv6 route vrf <name>`', 'Control-plane RIB entries inside `<name>`'],
              ['Per-VRF data-plane forwarding entry', '`show ip cef vrf <name> <prefix>`', 'Hardware/software CEF next hop and egress interface'],
              ['VRF-scoped reachability and hop trace', '`ping vrf <name> <dest>` / `traceroute vrf <name> <dest>`', 'Originates ICMP/UDP probes using `<name>`’s FIB'],
              ['OSPF LSDB vs. RIB check inside VRF', '`show ip ospf <pid> database`', 'Reveals LSAs with `DN` bit set when missing from VRF RIB'],
              ['Local MP-BGP VPNv4 leaking table', '`show bgp vpnv4 unicast vrf <name>`', 'Shows RD, Route Targets, and imported/exported paths'],
            ],
          },
          keyTakeaways: [
            'Always scope `show ip route`, `show ip cef`, `ping`, and `traceroute` with `vrf <name>` when testing non-global paths.',
            'Checking `show vrf detail` first catches missing subinterfaces and `vrf forwarding`-induced IP removals early.',
            'Comparing `show ip route vrf <name>` against `show ip cef vrf <name>` separates control-plane omissions from adjacency failures.',
          ],
        },
        {
          id: 'vrf-lite-s5-l2',
          heading: 'Control-Plane Routing & Route-Leaking Failure Isolation',
          summary:
            'Separate OSPF DN-bit suppression, broken static return paths, and MP-BGP RT/import-map misconfigurations.',
          content: [
            'When `show vrf detail` and `802.1Q` trunking are healthy yet remote prefixes remain unreachable inside a VRF, inspect the control-plane boundary where routes enter the VRF RIB. Two patterns cause most ENARSI routing and leaking tickets: OSPF `DN`-bit route rejection and asymmetric or incomplete route leaking.',
            'If OSPF neighbors inside a VRF show `FULL` adjacency (`show ip ospf neighbor`) and Type 3, 5, or 7 LSAs appear in `show ip ospf <pid> database`, yet `show ip route vrf <name>` omits those prefixes, the process is running default RFC 4576/4577 PE loop checks and requires `capability vrf-lite` (Part 3). Inspecting `show ip ospf database summary` or `external` confirms whether the `DN` bit (`0x80`) or VPN tag is present.',
            'If leaked prefixes fail across VRFs or to the global table, check both directions independently. Static VRF-to-global leaks require `global` on the VRF route and an explicit VRF egress interface on the global return route, while local MP-BGP leaks require `rd`, BGP `address-family ipv4 vrf` redistribution, matching `route-target` values, and permissive `import map` rules (Part 4).',
          ],
          callout: {
            type: 'best-practice',
            title: 'Separate LSDB/BGP Visibility From RIB Installation',
            body: 'Checking `show ip ospf database` or `show bgp vpnv4 unicast all` before `show ip route vrf <name>` shows immediately whether a prefix never arrived from the peer or arrived and was rejected locally by `DN`-bit checks, RT mismatch, or `import map` filtering.',
          },
          keyTakeaways: [
            '`FULL` OSPF adjacency plus LSAs in `show ip ospf database` with an empty VRF RIB points directly to missing `capability vrf-lite`.',
            'One-way VRF-to-global connectivity usually indicates a missing global return route or omitted explicit VRF egress interface.',
            'Inspect `show bgp vpnv4 unicast all` to verify RDs, exported RTs, and `import map` acceptance during local MP-BGP leaking.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'vrf forwarding Silently Erases Interface IP Configuration',
          triggerCondition: 'Engineer adds `vrf forwarding corp` to an already-configured interface `Gi0/1.10`.',
          behavior:
            'Per Part 1, IOS-XE disables IP routing for the old table and deletes both IPv4 and IPv6 addresses from the interface to prevent accidental global-to-VRF leaks (see Part 1).',
          remediation:
            'Configure `vrf forwarding <name>` before `ip address` and `ipv6 address`, or re-apply addressing immediately afterward and confirm in `show ip interface brief`.',
          relatedProtocol: 'IOS-XE Interface VRF Binding (Part 1)',
        },
        {
          title: 'Unmatched 802.1Q Subinterface or Native VLAN Breaks Isolation',
          triggerCondition: 'Switch trunk sends `VLAN 10` tagged (or untagged native) while the router binds `encapsulation dot1Q 20` or mismatches the native VLAN.',
          behavior:
            'Frames either drop silently on the router trunk port or arrive on the wrong subinterface/global interface and enter the wrong CEF FIB (see Part 2).',
          remediation:
            'Align `encapsulation dot1Q <vid>` and native VLAN settings across every switch trunk and router subinterface, then verify with `show vrf detail` and `show interfaces trunk`.',
          relatedProtocol: '802.1Q VRF-Lite Data Path (Part 2)',
        },
        {
          title: 'OSPF Neighbors FULL Yet Type 3/5/7 LSAs Stay Out of VRF RIB',
          triggerCondition: 'A VRF-Lite router running `router ospf 10 vrf corp` receives Type 3, 5, or 7 LSAs with `DN=1` or a matching VPN `Domain-Tag`.',
          behavior:
            'By default, IOS-XE treats VRF OSPF processes as MPLS PE routers per RFC 4576/4577 and skips RIB installation during SPF even though LSAs appear in `show ip ospf database` (see Part 3).',
          remediation:
            'Add `capability vrf-lite` under `router ospf <pid> vrf <name>` (and under OSPFv3 `address-family ipv6 unicast vrf <name>`) on all non-PE VRF-Lite routers.',
          relatedProtocol: 'OSPF VRF-Lite (Part 3)',
        },
        {
          title: 'Static VRF-to-Global Return Route Inactive Without Explicit Interface',
          triggerCondition: 'Engineer configures `ip route 192.168.50.0 255.255.255.0 192.168.50.2` in global mode without naming the VRF egress interface.',
          behavior:
            'Because `192.168.50.2` belongs to the VRF RIB rather than the Global Routing Table, the global static route cannot resolve recursively and never installs (see Part 4).',
          remediation:
            'Include the explicit VRF egress interface in the global return route: `ip route 192.168.50.0 255.255.255.0 GigabitEthernet0/1.50 192.168.50.2`.',
          relatedProtocol: 'Static VRF Leaking (Part 4)',
        },
        {
          title: 'MP-BGP Local Leaking Fails Without RD, BGP AF, RT Match, or Import Map',
          triggerCondition: 'Engineer sets `route-target` commands without an `rd`, omits `router bgp` VRF redistribution, mismatches export/import RTs, or writes `import map` without `route-target import`.',
          behavior:
            'IOS-XE rejects `route-target` without an `rd`, fails to populate VPNv4 routes locally without BGP VRF address families, or rejects candidates when RTs do not match before `import map` runs (see Part 4).',
          remediation:
            'Define `rd` on each participating VRF, configure matching `route-target export/import`, pair `import map` with `route-target import`, and redistribute prefixes in `router bgp <asn>` -> `address-family ipv4 vrf <name>`.',
          relatedProtocol: 'MP-BGP VRF Leaking (Part 4)',
        },
        {
          title: 'Un-Scoped Ping, Syslog, NTP, or VTY ACL Fails Inside Management VRF',
          triggerCondition: 'Management traffic enters or targets VRF `mgmt`, while `ping`, `logging host`, `ntp server`, or VTY `access-class` lack VRF keywords or `vrf-also`.',
          behavior:
            'Router-originated packets look up destinations in the Global Routing Table and drop, and VTY lines reject inbound SSH sessions arriving over non-global VRF interfaces (see Part 4).',
          remediation:
            'Use `ping vrf <name>`, `ssh -vrf <name>`, `logging host <ip> vrf <name>`, `ntp server vrf <name> <ip>`, and `access-class <acl> in vrf-also` on VTY lines.',
          relatedProtocol: 'VRF-Aware Services (Part 4)',
        },
      ],
      keyTakeaways: [
        'Use VRF-scoped commands (`show vrf detail`, `show ip route vrf`, `show ip cef vrf`, `ping vrf`, `traceroute vrf`) to trace tenant paths accurately.',
        'Missing `capability vrf-lite` causes OSPF Type 3/5/7 LSAs to remain in the LSDB while missing from the VRF RIB.',
        'Check explicit VRF return interfaces on static leaks, RD + RT + BGP AF + `import map` on MP-BGP leaks, and `vrf`/`vrf-also` bindings on services.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-vrf-lite-ospf',
      title: 'VRF-Lite Definition, 802.1Q Binding & OSPF capability vrf-lite',
      mode: 'Global Config',
      syntax: 'vrf definition <name> -> address-family ipv4 -> vrf forwarding <name>',
      purpose:
        'Create a dual-stack VRF-Lite instance, bind an 802.1Q subinterface, and disable PE DN-bit loop checks.',
      exampleConfig: `vrf definition CORP
 rd 65001:10
 !
 address-family ipv4
route-target export 65001:10
route-target import 65001:99
import map RM_IMPORT_SHARED_DNS
 exit-address-family
!
interface GigabitEthernet0/1.10
 encapsulation dot1Q 10
 vrf forwarding CORP
 ip address 10.10.12.1 255.255.255.252
!
router ospf 10 vrf CORP
 capability vrf-lite
 network 10.10.12.0 0.0.0.3 area 0`,
      sampleOutput: `R1# show ip route vrf CORP
Routing Table: CORP
Gateway of last resort is not set

    10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks
C        10.10.12.0/30 is directly connected, GigabitEthernet0/1.10
L        10.10.12.1/32 is directly connected, GigabitEthernet0/1.10
O        10.10.99.0/24 [110/2] via 10.10.12.2, 00:03:12, GigabitEthernet0/1.10`,
      annotations: [
        {
          token: 'import map RM_IMPORT_SHARED_DNS',
          explanation: 'Filters imported RT 65001:99 prefixes so only approved shared services enter VRF CORP.',
        },
        {
          token: 'capability vrf-lite',
          explanation: 'Disables MPLS PE-CE DN-bit and Domain-Tag rejection so OSPF VRF-Lite installs routes.',
        },
      ],
    },
    {
      id: 'cmd-vrf-static-leak',
      title: 'Static VRF-to-Global Route Leaking',
      mode: 'Global Config',
      syntax: 'ip route vrf <name> <net> <mask> <next-hop> global',
      purpose:
        'Leak a global Internet gateway into an isolated VRF and install the symmetric return path with explicit egress interface.',
      exampleConfig: `ip route vrf GUEST 0.0.0.0 0.0.0.0 203.0.113.2 global
ip route 192.168.50.0 255.255.255.0 GigabitEthernet0/1.50 192.168.50.2`,
      sampleOutput: `R1# ping vrf GUEST 203.0.113.2 source 192.168.50.1
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 203.0.113.2, timeout is 2 seconds:
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/3 ms`,
      annotations: [
        {
          token: 'global',
          explanation: 'Resolves 203.0.113.2 in the Global Routing Table instead of VRF GUEST.',
        },
        {
          token: 'GigabitEthernet0/1.50 192.168.50.2',
          explanation: 'Mandatory explicit VRF interface in the global return route.',
        },
      ],
    },
    {
      id: 'cmd-vrf-aware-services',
      title: 'VRF-Aware NAT, DHCP, Syslog & AAA',
      mode: 'Global Config',
      syntax: 'ip nat inside source list <acl> interface <intf> vrf <name> overload',
      purpose:
        'Bind infrastructure services (NAT, DHCP, Syslog, AAA) to operate cleanly inside isolated VRFs.',
      exampleConfig: `ip dhcp pool POOL_CORP
 vrf CORP
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
!
ip nat inside source list ACL_CORP_NAT interface GigabitEthernet0/2 vrf CORP overload
logging host 10.99.99.5 vrf MGMT
!
aaa group server tacacs+ TAC_MGMT
 server name ISE_01
 ip vrf forwarding MGMT`,
      sampleOutput: `R1# show ip nat translations vrf CORP
Pro Inside global      Inside local       Outside local      Outside global
icmp 203.0.113.1:12    192.168.10.50:12   8.8.8.8:12         8.8.8.8:12`,
      annotations: [
        {
          token: 'vrf CORP',
          explanation: 'Scopes DHCP pool and NAT translation table exclusively to VRF CORP.',
        },
        {
          token: 'logging host 10.99.99.5 vrf MGMT',
          explanation: 'Routes syslog packets through the MGMT VRF RIB.',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'mpls-l3vpn',
      targetTitle: 'MPLS Layer 3 VPN & MP-BGP',
      relationship: 'depends-on',
      explanation:
        'MPLS L3VPN scales VRF-Lite across a label-switched backbone using MP-BGP VPNv4 rather than per-VRF subinterfaces per hop.',
      examScenario:
        'Compare VRF-Lite scaling overhead against MPLS L3VPN PE-P-PE label forwarding.',
    },
    {
      targetTopicId: 'ospf-advanced',
      targetTitle: 'OSPF v2 & v3 Advanced Operations',
      relationship: 'interacts-with',
      explanation:
        'Running OSPF inside VRF-Lite triggers PE-CE DN-bit/Domain-Tag checks unless capability vrf-lite is enabled.',
      examScenario:
        'OSPF neighbors reach FULL in VRF TENANT_A, yet Type 3/5 routes remain stuck in the LSDB until capability vrf-lite is configured.',
    },
    {
      targetTopicId: 'dmvpn-architecture',
      targetTitle: 'DMVPN Phases 1–3, NHRP & IPsec',
      relationship: 'interacts-with',
      explanation:
        'Front-door VRF (FVRF) isolates the untrusted WAN underlay from the encrypted corporate overlay inside Tunnel0.',
      examScenario:
        'Bind tunnel vrf INET_UNDERLAY on a DMVPN hub/spoke so underlay default routes never conflict with overlay routing.',
    },
  ],
  labGuide: {
    title: 'Multi-Tenant VRF-Lite, capability vrf-lite & MP-BGP Import-Map Leaking',
    estimatedMinutes: 40,
    difficulty: 'Intermediate',
    topologyPresetId: 'enarsi-l3-core',
    objectives: [
      'Isolate VRF CORP and VRF GUEST using 802.1Q subinterfaces across R1–R2.',
      'Enable OSPF inside VRF CORP and resolve DN-bit route suppression with capability vrf-lite.',
      'Leak a single /32 DNS server from VRF SHARED into VRF CORP via MP-BGP RT + import map.',
    ],
    devices: [
      { name: 'R1', role: 'Shared Services & VRF-Lite Core', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1.10 (10.10.12.1/30)', 'Gi1.20 (10.20.12.1/30)', 'Lo99 (10.99.99.1/32)'] },
      { name: 'R2', role: 'Tenant Aggregation Router', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1.10 (10.10.12.2/30)', 'Gi1.20 (10.20.12.2/30)', 'Lo10 (192.168.10.1/24)'] },
      { name: 'R3', role: 'CORP Branch Router', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (192.168.10.2/24)'] },
      { name: 'R4', role: 'GUEST Branch Router', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (192.168.20.2/24)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Create VRFs and Bind 802.1Q Subinterfaces',
        instruction:
          'Define VRF CORP and VRF GUEST on R1 and R2, bind Gi1.10 and Gi1.20, and re-apply IP addresses after vrf forwarding.',
        cliHint: 'vrf definition CORP -> address-family ipv4; interface Gi1.10 -> vrf forwarding CORP -> ip address ...',
        verificationCommand: 'show vrf detail',
        expectedResult: 'Both VRFs list their assigned subinterfaces as up/up.',
      },
      {
        stepNumber: 2,
        title: 'Configure VRF-Lite OSPF with capability vrf-lite',
        instruction:
          'Run router ospf 10 vrf CORP with capability vrf-lite on R1 and R2 and verify 192.168.10.0/24 enters R1 VRF CORP RIB.',
        verificationCommand: 'show ip route vrf CORP',
        expectedResult: '192.168.10.0/24 is installed as an OSPF route inside VRF CORP.',
      },
      {
        stepNumber: 3,
        title: 'Leak VRF SHARED Lo99 via MP-BGP RT + Import Map',
        instruction:
          'Assign RDs and import/export Route Targets (65001:99) plus import map filtering only 10.99.99.1/32 into VRF CORP.',
        verificationCommand: 'ping vrf CORP 10.99.99.1 source 10.10.12.1',
        expectedResult: 'VRF CORP reaches 10.99.99.1 while VRF GUEST remains completely isolated.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'After adding vrf forwarding CORP to Gi1.10, OSPF adjacency disappears.',
        rootCause: 'Applying vrf forwarding automatically stripped the IP address from Gi1.10.',
        fix: 'Re-enter ip address 10.10.12.1 255.255.255.252 after vrf forwarding CORP.',
      },
      {
        symptom: 'R1 and R2 reach FULL OSPF state in VRF CORP, yet Type 3/5 routes stay in the LSDB without entering show ip route vrf CORP.',
        rootCause: 'capability vrf-lite is missing under router ospf 10 vrf CORP, triggering PE DN-bit loop rejection.',
        fix: 'Configure capability vrf-lite inside router ospf 10 vrf CORP on both routers.',
      },
    ],
  },
};
