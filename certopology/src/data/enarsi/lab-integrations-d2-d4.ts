import type { LabIntegrationModule } from '@/types/lab';

export const ENARSI_LAB_INTEGRATIONS_D2_D4: LabIntegrationModule[] = [
  // =========================================================================
  // 2.1 mpls-operations (R1-LER, R2-LSR, R3-LSR, R4-LER, R5-Edge)
  // =========================================================================
  {
    id: 'int-2-1x1-5-ldp-summary-trap',
    requiredMasteredTopicId: 'route-summarization',
    requiredTopicTitle: 'Route Summarization',
    requiredBlueprintCode: '1.5',
    applicableToTopicIds: ['mpls-operations'],
    title: 'OSPF Loopback Summarization Breaking LDP `/32` FECs (`untagged`)',
    summary:
      'Demonstrates why OSPF Area 10 summarization (`area 10 range 10.0.0.0/24`) on R2-LSR replaces exact `/32` Loopback0 host routes with a `/24` summary—breaking LDP’s exact `/32` FEC binding in the LFIB.',
    topologyImpact:
      'Places an OSPF Area 10 summarization boundary on R2-LSR to expose `untagged` LFIB drops until exact `/32` FECs are restored.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'R2-LSR',
        target: 'R3-LSR',
        protocolBadge: 'LDP Requires /32 FEC',
        color: 'amber',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'R2-LSR', label: 'No /24 Lo0 Summary', color: 'amber' },
    ],
    configSnippets: [
      {
        device: 'R2-LSR',
        commands: [
          'router ospf 1',
          ' ! TRAP IF ADDED: `area 10 range 10.0.0.0 255.255.255.0` turns 10.0.0.4/32 into /24!',
          ' ! Verify exact /32 host routes exist in RIB for every LDP Transport ID',
        ],
      },
    ],
    verificationCommands: [
      'show mpls ldp bindings 10.0.0.4 32',
      'show mpls forwarding-table 10.0.0.4',
      'show ip route 10.0.0.4',
    ],
    troubleshootingTwist:
      'After an engineer summarizes Loopback0 prefixes into `10.0.0.0/24` on R2-LSR, `show mpls forwarding-table` on R1-LER shows `No Label` (`untagged`) for `10.0.0.4` because LDP binds labels to exact `/32` RIB prefixes only.',
  },
  {
    id: 'int-2-1x4-3-mpls-lsp-ping-mtu',
    requiredMasteredTopicId: 'network-assurance-troubleshooting',
    requiredTopicTitle: 'Network Assurance: IP SLA, NetFlow & ERSPAN',
    requiredBlueprintCode: '4.3',
    applicableToTopicIds: ['mpls-operations'],
    title: 'MPLS LSP Ping (`127.0.0.0/8`), Traceroute & 1508B Label-Stack MTU Blackhole',
    summary:
      'Isolates a silent transit forwarding break on R3-LSR (broken LFIB or 1500B MTU) where normal IP `ping` succeeds over the IGP or fails only on large TCP frames, using `ping mpls ipv4` and `traceroute mpls ipv4`.',
    topologyImpact:
      'Audits the R1-LER → R4-LER LSP with OAM `ping mpls ipv4` / `traceroute mpls ipv4` and enforces `mpls mtu 1508` across core links.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'R3-LSR',
        target: 'R4-LER',
        protocolBadge: 'MPLS MTU 1508 + OAM',
        color: 'cyan',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'R3-LSR', label: 'LSP Ping + MTU 1508', color: 'cyan' },
    ],
    configSnippets: [
      {
        device: 'R3-LSR',
        commands: [
          'interface GigabitEthernet0/0',
          ' mpls mtu 1508',
          'interface GigabitEthernet0/1',
          ' mpls mtu 1508',
        ],
      },
    ],
    verificationCommands: [
      'ping mpls ipv4 10.0.0.4/32 repeat 5',
      'traceroute mpls ipv4 10.0.0.4/32',
    ],
    troubleshootingTwist:
      'Control-plane `show mpls ldp neighbor` is UP and small 100-byte pings pass, yet 1500-byte TCP sessions stall across R3-LSR until `mpls mtu 1508` is raised and `ping mpls ipv4` verifies the LFIB data plane.',
  },
  {
    id: 'int-2-1x1-7-ospf-ldp-igp-sync',
    requiredMasteredTopicId: 'ospf-advanced',
    requiredTopicTitle: 'OSPF v2 & v3 Advanced Operations',
    requiredBlueprintCode: '1.7',
    applicableToTopicIds: ['mpls-operations'],
    title: 'Redundant Core Path & OSPF-LDP Synchronization (`mpls ldp sync`)',
    summary:
      'Inserts a redundant core LSR (`P2-SYNC`) between R2-LSR and R4-LER with `ip ospf network point-to-point` and `mpls ldp sync`, preventing unlabeled transit blackholes whenever a recovered link converges in OSPF before LDP finishes.',
    topologyImpact:
      'Adds `P2-SYNC` dual-linked to R2-LSR (`10.121.1.0/30`) and R4-LER (`10.121.2.0/30`) with `mpls ldp sync` enabled.',
    addedDevices: [
      {
        id: 'P2-SYNC',
        hostname: 'P2-SYNC',
        role: 'Redundant Core LSR (LDP-IGP Sync)',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.21.1/32',
        placementSide: 'top',
        baseConfig: [
          'hostname P2-SYNC',
          'ip cef',
          'interface Loopback0',
          ' ip address 10.254.21.1 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['MPLS', 'OSPF'],
        badge: { label: 'mpls ldp sync', color: 'emerald' },
        stepCommands: [
          'mpls label protocol ldp',
          'mpls ldp router-id Loopback0 force',
          'router ospf 1',
          ' mpls ldp sync',
          ' network 10.254.21.1 0.0.0.0 area 0',
          ' network 10.121.1.0 0.0.0.3 area 0',
          ' network 10.121.2.0 0.0.0.3 area 0',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-2-1-p2sync-r2',
        source: 'R2-LSR',
        target: 'P2-SYNC',
        targetIntf: 'Gi0/0',
        subnet: '10.121.1.0/30',
        sourceIp: '10.121.1.1',
        targetIp: '10.121.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'OSPF P2P + LDP Sync', color: 'emerald', highlight: true },
        anchorIntfCommands: ['ip ospf network point-to-point', 'mpls ip'],
        newDeviceIntfCommands: ['ip ospf network point-to-point', 'mpls ip'],
      },
      {
        id: 'l-int-2-1-p2sync-r4',
        source: 'R4-LER',
        target: 'P2-SYNC',
        targetIntf: 'Gi0/1',
        subnet: '10.121.2.0/30',
        sourceIp: '10.121.2.1',
        targetIp: '10.121.2.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'LDP-IGP Sync', color: 'cyan' },
        anchorIntfCommands: ['ip ospf network point-to-point', 'mpls ip'],
        newDeviceIntfCommands: ['ip ospf network point-to-point', 'mpls ip'],
      },
    ],
    configSnippets: [
      {
        device: 'R2-LSR',
        commands: [
          'router ospf 1',
          ' mpls ldp sync',
        ],
      },
      {
        device: 'R4-LER',
        commands: [
          'router ospf 1',
          ' mpls ldp sync',
        ],
      },
    ],
    verificationCommands: [
      'show ip ospf mpls ldp interface',
      'show mpls ldp neighbor',
    ],
    troubleshootingTwist:
      'When the link between R2-LSR and P2-SYNC bounces, OSPF immediately shifts traffic back before LDP exchanges labels—dropping labeled traffic until `mpls ldp sync` advertises max-metric (`65535`) until LDP syncs.',
  },

  // =========================================================================
  // 2.2 mpls-l3vpn (CE1-SiteA, PE1-NYC, P1-Core, PE2-LON, CE2-SiteB)
  // =========================================================================
  {
    id: 'int-2-2x1-8-vpnv4-route-reflector',
    requiredMasteredTopicId: 'bgp-advanced',
    requiredTopicTitle: 'BGP Path Selection & Scaling',
    requiredBlueprintCode: '1.8',
    applicableToTopicIds: ['mpls-l3vpn'],
    title: 'Dedicated MP-BGP VPNv4 Route Reflector (`send-community extended`)',
    summary:
      'Replaces direct PE-to-PE VPNv4 peering with a dedicated VPNv4 Route Reflector (`RR1-BGP`) off P1-Core, enforcing `send-community extended` and preserving PE Loopback0 next-hops (never `next-hop-self` on the RR!).',
    topologyImpact:
      'Adds `RR1-BGP` (`10.122.1.0/30`) off P1-Core with VPNv4 control-plane RR arcs to PE1-NYC and PE2-LON.',
    addedDevices: [
      {
        id: 'RR1-BGP',
        hostname: 'RR1-BGP',
        role: 'MP-BGP VPNv4 Route Reflector',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.22.1/32',
        placementSide: 'top',
        baseConfig: [
          'hostname RR1-BGP',
          'interface Loopback0',
          ' ip address 10.254.22.1 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['BGP'],
        badge: { label: 'VPNv4 Route Reflector', color: 'violet' },
        stepCommands: [
          'router bgp 65000',
          ' bgp router-id 10.254.22.1',
          ' no bgp default ipv4-unicast',
          ' neighbor 10.255.0.1 remote-as 65000',
          ' neighbor 10.255.0.1 update-source Loopback0',
          ' neighbor 10.255.0.2 remote-as 65000',
          ' neighbor 10.255.0.2 update-source Loopback0',
          ' address-family vpnv4',
          '  neighbor 10.255.0.1 activate',
          '  neighbor 10.255.0.1 send-community extended',
          '  neighbor 10.255.0.1 route-reflector-client',
          '  neighbor 10.255.0.2 activate',
          '  neighbor 10.255.0.2 send-community extended',
          '  neighbor 10.255.0.2 route-reflector-client',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-2-2-rr1-p1',
        source: 'P1-Core',
        target: 'RR1-BGP',
        targetIntf: 'Gi0/0',
        subnet: '10.122.1.0/30',
        sourceIp: '10.122.1.1',
        targetIp: '10.122.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'iBGP RR Reach', color: 'blue' },
        anchorIntfCommands: ['ip ospf 1 area 0'],
        newDeviceIntfCommands: ['ip ospf 1 area 0'],
      },
    ],
    addedTunnels: [
      {
        id: 'tun-int-2-2-rr-pe1',
        source: 'RR1-BGP',
        target: 'PE1-NYC',
        label: 'VPNv4 RR Session',
        sublabel: 'send-community ext',
        color: 'violet',
        style: 'dashed',
        bidirectional: true,
      },
      {
        id: 'tun-int-2-2-rr-pe2',
        source: 'RR1-BGP',
        target: 'PE2-LON',
        label: 'VPNv4 RR Session',
        sublabel: 'Keep PE Next-Hop',
        color: 'violet',
        style: 'dashed',
        bidirectional: true,
      },
    ],
    configSnippets: [
      {
        device: 'PE1-NYC',
        commands: [
          'router bgp 65000',
          ' neighbor 10.254.22.1 remote-as 65000',
          ' neighbor 10.254.22.1 update-source Loopback0',
          ' address-family vpnv4',
          '  neighbor 10.254.22.1 activate',
          '  neighbor 10.254.22.1 send-community extended',
        ],
      },
    ],
    verificationCommands: [
      'show bgp vpnv4 unicast all summary',
      'show bgp vpnv4 unicast all | include next hop|Extended',
    ],
    troubleshootingTwist:
      'Setting `next-hop-self` on RR1-BGP breaks the 2-label LSP because PE1-NYC resolves VPNv4 next-hops to RR1-BGP (which is NOT in the PE-to-PE LDP forwarding path) instead of PE2-LON.',
  },
  {
    id: 'int-2-2x1-3-dual-homed-soo',
    requiredMasteredTopicId: 'loop-prevention',
    requiredTopicTitle: 'Loop Prevention Mechanisms',
    requiredBlueprintCode: '1.3',
    applicableToTopicIds: ['mpls-l3vpn'],
    title: 'Dual-Homed CE Site-of-Origin (`soo 65000:101`) Loop Prevention',
    summary:
      'Adds a redundant Site-A CE (`CE1-BKP`) dual-homed to CE1-SiteA and PE2-LON, creating a cross-PE routing feedback path that must be blocked with matching `soo 65000:101` extended communities on both PE1-NYC and PE2-LON.',
    topologyImpact:
      'Adds `CE1-BKP` linked to CE1-SiteA (`10.122.2.0/30`) and PE2-LON (`10.122.3.0/30` in `vrf ACME`) guarded by `soo 65000:101`.',
    addedDevices: [
      {
        id: 'CE1-BKP',
        hostname: 'CE1-BKP',
        role: 'Dual-Homed Site-A Backup CE',
        deviceType: 'router',
        platform: 'Cisco IOS-XE ISR4331',
        loopbackIp: '10.254.22.2/32',
        placementSide: 'bottom',
        baseConfig: [
          'hostname CE1-BKP',
          'interface Loopback0',
          ' ip address 10.254.22.2 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['BGP', 'EIGRP'],
        badge: { label: 'Site-A SoO 65000:101', color: 'rose' },
        stepCommands: [
          'router eigrp 101',
          ' network 10.122.2.0 0.0.0.3',
          'router bgp 65101',
          ' neighbor 10.122.3.1 remote-as 65000',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-2-2-ce1bkp-ce1',
        source: 'CE1-SiteA',
        target: 'CE1-BKP',
        targetIntf: 'Gi0/0',
        subnet: '10.122.2.0/30',
        sourceIp: '10.122.2.1',
        targetIp: '10.122.2.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'Site-A Backdoor', color: 'amber' },
      },
      {
        id: 'l-int-2-2-ce1bkp-pe2',
        source: 'PE2-LON',
        target: 'CE1-BKP',
        targetIntf: 'Gi0/1',
        subnet: '10.122.3.0/30',
        sourceIp: '10.122.3.1',
        targetIp: '10.122.3.2',
        linkType: 'ethernet',
        anchorVrf: 'ACME',
        overlay: { protocolBadge: 'SoO 65000:101', color: 'rose', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'PE1-NYC',
        commands: [
          'route-map SET_SOO_SITE_A permit 10',
          ' set extcommunity soo 65000:101',
          'router bgp 65000',
          ' address-family ipv4 vrf ACME',
          '  neighbor 192.168.10.1 route-map SET_SOO_SITE_A in',
        ],
      },
      {
        device: 'PE2-LON',
        commands: [
          'router bgp 65000',
          ' address-family ipv4 vrf ACME',
          '  neighbor 10.122.3.2 route-map SET_SOO_SITE_A in',
        ],
      },
    ],
    verificationCommands: [
      'show ip bgp vpnv4 vrf ACME | include SoO',
      'show ip route vrf ACME',
    ],
    troubleshootingTwist:
      'Prefixes from CE1-SiteA loop back into Site-A through PE2-LON and CE1-BKP because PE1-NYC stamped `soo 65000:101` without configuring the identical `soo 65000:101` inbound on PE2-LON.',
  },
  {
    id: 'int-2-2x1-7-ospf-sham-link',
    requiredMasteredTopicId: 'ospf-advanced',
    requiredTopicTitle: 'OSPF v2 & v3 Advanced Operations',
    requiredBlueprintCode: '1.7',
    applicableToTopicIds: ['mpls-l3vpn'],
    title: 'OSPF Backdoor Link Hijack & MPLS Superbackbone `sham-link`',
    summary:
      'Attaches a slow leased-line OSPF backdoor (`BKP-IGP`) between CE1-SiteA and CE2-SiteB: OSPF prefers the slow intra-area (`O`) backdoor over the fast MPLS Superbackbone (`O IA`) until an OSPF `sham-link` is built between PE1-NYC and PE2-LON.',
    topologyImpact:
      'Adds `BKP-IGP` bridging CE1-SiteA (`10.122.4.0/30`) and CE2-SiteB (`10.122.5.0/30`) plus an `OSPF Sham-Link` arc between PE1-NYC and PE2-LON.',
    addedDevices: [
      {
        id: 'BKP-IGP',
        hostname: 'BKP-IGP',
        role: 'Slow Leased-Line OSPF Backdoor',
        deviceType: 'router',
        platform: 'Cisco IOS-XE ISR4331',
        loopbackIp: '10.254.22.3/32',
        placementSide: 'bottom',
        baseConfig: [
          'hostname BKP-IGP',
          'interface Loopback0',
          ' ip address 10.254.22.3 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['OSPF'],
        badge: { label: 'Intra-Area (O) Hijack', color: 'amber' },
        stepCommands: [
          'router ospf 10',
          ' network 10.122.4.0 0.0.0.3 area 0',
          ' network 10.122.5.0 0.0.0.3 area 0',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-2-2-bkpigp-ce1',
        source: 'CE1-SiteA',
        target: 'BKP-IGP',
        targetIntf: 'Gi0/0',
        subnet: '10.122.4.0/30',
        sourceIp: '10.122.4.1',
        targetIp: '10.122.4.2',
        linkType: 'serial',
        overlay: { protocolBadge: 'Slow OSPF Backdoor', color: 'amber', highlight: true },
        anchorIntfCommands: ['ip ospf cost 1000', 'ip ospf 10 area 0'],
        newDeviceIntfCommands: ['ip ospf cost 1000', 'ip ospf 10 area 0'],
      },
      {
        id: 'l-int-2-2-bkpigp-ce2',
        source: 'CE2-SiteB',
        target: 'BKP-IGP',
        targetIntf: 'Gi0/1',
        subnet: '10.122.5.0/30',
        sourceIp: '10.122.5.1',
        targetIp: '10.122.5.2',
        linkType: 'serial',
        overlay: { protocolBadge: 'Slow OSPF Backdoor', color: 'amber' },
        anchorIntfCommands: ['ip ospf cost 1000', 'ip ospf 10 area 0'],
        newDeviceIntfCommands: ['ip ospf cost 1000', 'ip ospf 10 area 0'],
      },
    ],
    addedTunnels: [
      {
        id: 'tun-int-2-2-sham-link',
        source: 'PE1-NYC',
        target: 'PE2-LON',
        label: 'OSPF Sham-Link',
        sublabel: 'Area 0 (Cost 1)',
        color: 'emerald',
        style: 'double',
        bidirectional: true,
      },
    ],
    configSnippets: [
      {
        device: 'PE1-NYC',
        commands: [
          'interface Loopback11',
          ' vrf forwarding ACME',
          ' ip address 10.255.11.1 255.255.255.255',
          'router bgp 65000',
          ' address-family ipv4 vrf ACME',
          '  network 10.255.11.1 mask 255.255.255.255',
          'router ospf 10 vrf ACME',
          ' area 0 sham-link 10.255.11.1 10.255.11.2 cost 1',
        ],
      },
    ],
    verificationCommands: [
      'show ip ospf sham-links',
      'show ip route vrf ACME 172.16.2.2',
    ],
    troubleshootingTwist:
      'CE1-SiteA sends all traffic across the slow cost-1000 leased line (`BKP-IGP`) instead of the high-speed MPLS core because OSPF prefers intra-area (`O`) over MPLS Superbackbone inter-area (`O IA`) regardless of cost—and the `sham-link` stays DOWN if Loopback11 is redistributed into OSPF instead of advertised via MP-BGP.',
  },
  {
    id: 'int-2-2x2-1-mpls-p2-mtu-sync',
    requiredMasteredTopicId: 'mpls-operations',
    requiredTopicTitle: 'MPLS Operations & LDP',
    requiredBlueprintCode: '2.1',
    applicableToTopicIds: ['mpls-l3vpn'],
    title: 'Redundant Core P2 LSR, Two-Label 1508B MTU & LDP-IGP Sync',
    summary:
      'Adds a second provider core router (`P2-LSR`) between PE1-NYC and PE2-LON to validate outer LDP transport LSP failover, PHP `imp-null`, `mpls ldp sync`, and two-label `mpls mtu 1508` sizing.',
    topologyImpact:
      'Adds `P2-LSR` dual-linked to PE1-NYC (`10.122.6.0/30`) and PE2-LON (`10.122.7.0/30`) with a 2-label `LDP Transport ⊃ VPNv4 Service` stack.',
    addedDevices: [
      {
        id: 'P2-LSR',
        hostname: 'P2-LSR',
        role: 'Redundant BGP-Free Core LSR',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.22.4/32',
        placementSide: 'top',
        baseConfig: [
          'hostname P2-LSR',
          'ip cef',
          'interface Loopback0',
          ' ip address 10.254.22.4 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['MPLS', 'OSPF'],
        badge: { label: '2-Label · 1508B MTU', color: 'cyan' },
        stepCommands: [
          'mpls label protocol ldp',
          'mpls ldp router-id Loopback0 force',
          'router ospf 1',
          ' mpls ldp sync',
          ' network 10.254.22.4 0.0.0.0 area 0',
          ' network 10.122.6.0 0.0.0.3 area 0',
          ' network 10.122.7.0 0.0.0.3 area 0',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-2-2-p2lsr-pe1',
        source: 'PE1-NYC',
        target: 'P2-LSR',
        targetIntf: 'Gi0/0',
        subnet: '10.122.6.0/30',
        sourceIp: '10.122.6.1',
        targetIp: '10.122.6.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'LDP MTU 1508B', color: 'cyan', highlight: true },
        anchorIntfCommands: ['mpls ip', 'mpls mtu 1508'],
        newDeviceIntfCommands: ['mpls ip', 'mpls mtu 1508'],
      },
      {
        id: 'l-int-2-2-p2lsr-pe2',
        source: 'PE2-LON',
        target: 'P2-LSR',
        targetIntf: 'Gi0/1',
        subnet: '10.122.7.0/30',
        sourceIp: '10.122.7.1',
        targetIp: '10.122.7.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'LDP PHP Core', color: 'cyan' },
        anchorIntfCommands: ['mpls ip', 'mpls mtu 1508'],
        newDeviceIntfCommands: ['mpls ip', 'mpls mtu 1508'],
      },
    ],
    addedTunnels: [
      {
        id: 'tun-int-2-2-ldp-vpnv4',
        source: 'PE1-NYC',
        target: 'P2-LSR',
        label: 'LDP Transport ⊃ VPNv4 Service',
        color: 'cyan',
        style: 'solid',
        bidirectional: true,
        encapsulationStack: [
          { name: 'LDP Transport', detail: 'Outer Label · 1508B', color: 'cyan' },
          { name: 'VPNv4 Service', detail: 'Inner Label', color: 'violet' },
        ],
      },
    ],
    configSnippets: [
      {
        device: 'P1-Core',
        commands: [
          'interface GigabitEthernet0/0',
          ' mpls mtu 1508',
          'interface GigabitEthernet0/1',
          ' mpls mtu 1508',
        ],
      },
    ],
    verificationCommands: [
      'show mpls forwarding-table',
      'traceroute mpls ipv4 10.255.0.2/32',
    ],
    troubleshootingTwist:
      'Small pings succeed over the MPLS L3VPN via P2-LSR, yet 1500B IP packets hang because an 8-byte two-label stack requires `mpls mtu 1508` on P/PE links.',
  },
  {
    id: 'int-2-2x1-9-extranet-shared-vrf',
    requiredMasteredTopicId: 'vrf-lite',
    requiredTopicTitle: 'VRF-Lite & Route Leaking',
    requiredBlueprintCode: '1.9',
    applicableToTopicIds: ['mpls-l3vpn'],
    title: 'Multi-Tenant Extranet Route-Target Leaking (`VRF ACME` + `VRF BETA` → `SHARED-HUB`)',
    summary:
      'Onboards a second customer (`CE-BETA` in `VRF BETA` on PE1-NYC) and a central extranet hub (`SHARED-HUB` in `VRF SHARED` on PE2-LON), using Hub-and-Spoke MP-BGP Route-Targets (`RT 65000:999`) so ACME and BETA share central services without reaching each other.',
    topologyImpact:
      'Adds `CE-BETA` (`10.122.8.0/30` in `VRF BETA` off PE1-NYC) and `SHARED-HUB` (`10.122.9.0/24` in `VRF SHARED` off PE2-LON) with extranet RT leaking.',
    addedDevices: [
      {
        id: 'CE-BETA',
        hostname: 'CE-BETA',
        role: 'Tenant BETA Customer Edge',
        deviceType: 'router',
        platform: 'Cisco IOS-XE ISR4331',
        loopbackIp: '10.254.22.5/32',
        placementSide: 'left',
        baseConfig: [
          'hostname CE-BETA',
          'interface Loopback0',
          ' ip address 10.254.22.5 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['BGP', 'VRF'],
        badge: { label: 'VRF BETA (RT :999)', color: 'amber' },
        stepCommands: [
          'router bgp 65202',
          ' neighbor 10.122.8.1 remote-as 65000',
        ],
      },
      {
        id: 'SHARED-HUB',
        hostname: 'SHARED-HUB',
        role: 'Extranet Shared Services Hub',
        deviceType: 'server',
        platform: 'Enterprise Shared Services',
        placementSide: 'right',
        baseConfig: [
          '! IP: 10.122.9.10/24 (VRF SHARED · RT 65000:999)',
        ],
        protocols: ['VRF', 'MPLS'],
        badge: { label: 'VRF SHARED Hub', color: 'emerald' },
        stepCommands: [
          '! Accessible by VRF ACME & VRF BETA via Extranet Route-Target 65000:999',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-2-2-cebeta-pe1',
        source: 'PE1-NYC',
        target: 'CE-BETA',
        targetIntf: 'Gi0/0',
        subnet: '10.122.8.0/30',
        sourceIp: '10.122.8.1',
        targetIp: '10.122.8.2',
        linkType: 'ethernet',
        anchorVrf: 'BETA',
        overlay: { protocolBadge: 'VRF BETA', color: 'amber', highlight: true },
      },
      {
        id: 'l-int-2-2-shared-pe2',
        source: 'PE2-LON',
        target: 'SHARED-HUB',
        targetIntf: 'eth0',
        subnet: '10.122.9.0/24',
        sourceIp: '10.122.9.1',
        targetIp: '10.122.9.10',
        linkType: 'ethernet',
        anchorVrf: 'SHARED',
        overlay: { protocolBadge: 'VRF SHARED RT:999', color: 'emerald', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'PE1-NYC',
        commands: [
          'vrf definition BETA',
          ' rd 65000:200',
          ' address-family ipv4',
          '  route-target export 65000:200',
          '  route-target import 65000:999',
          'vrf definition ACME',
          ' address-family ipv4',
          '  route-target import 65000:999',
        ],
      },
      {
        device: 'PE2-LON',
        commands: [
          'vrf definition SHARED',
          ' rd 65000:999',
          ' address-family ipv4',
          '  route-target export 65000:999',
          '  route-target import 65000:100',
          '  route-target import 65000:200',
        ],
      },
    ],
    verificationCommands: [
      'show ip route vrf BETA',
      'show ip route vrf SHARED',
    ],
    troubleshootingTwist:
      'Importing `65000:100` directly into `VRF BETA` leaks ACME’s private routes into BETA; extranet isolation requires `VRF SHARED` to export `65000:999` while importing both spokes.',
  },

  // =========================================================================
  // 2.3 dmvpn-architecture (HUB1, ISP-WAN, SPOKE1, SPOKE2, SPOKE3)
  // =========================================================================
  {
    id: 'int-2-3x1-9-fvrf-underlay-isolation',
    requiredMasteredTopicId: 'vrf-lite',
    requiredTopicTitle: 'VRF-Lite & Route Leaking',
    requiredBlueprintCode: '1.9',
    applicableToTopicIds: ['dmvpn-architecture'],
    title: 'Front-Door VRF (`INET_FVRF`) Transport Isolation Preventing `%TUN-5-RECURDOWN`',
    summary:
      'Separates the ISP-WAN underlay (`Gi0/0`) into `vrf INET_FVRF` while placing overlay `Tunnel0` inside `vrf CORP_IVRF` (`tunnel vrf INET_FVRF`), eliminating recursive routing flaps on HUB1 and SPOKE1.',
    topologyImpact:
      'Isolates `HUB1` and `SPOKE1–3` underlay links into `vrf INET_FVRF` and binds `Tunnel0` overlay routing to `vrf CORP_IVRF`.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'HUB1',
        target: 'ISP-WAN',
        protocolBadge: 'VRF INET_FVRF',
        color: 'amber',
        highlight: true,
      },
      {
        source: 'SPOKE1',
        target: 'ISP-WAN',
        protocolBadge: 'tunnel vrf INET_FVRF',
        color: 'amber',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'HUB1', label: 'FVRF + CORP_IVRF', color: 'amber' },
      { device: 'SPOKE1', label: 'tunnel vrf INET_FVRF', color: 'amber' },
    ],
    configSnippets: [
      {
        device: 'SPOKE1',
        commands: [
          'vrf definition INET_FVRF',
          ' address-family ipv4',
          'vrf definition CORP_IVRF',
          ' address-family ipv4',
          'interface GigabitEthernet0/0',
          ' vrf forwarding INET_FVRF',
          'interface Tunnel0',
          ' vrf forwarding CORP_IVRF',
          ' tunnel vrf INET_FVRF',
        ],
      },
    ],
    verificationCommands: [
      'show vrf detail',
      'show ip route vrf INET_FVRF',
      'show ip route vrf CORP_IVRF',
    ],
    troubleshootingTwist:
      '`Tunnel0` flaps endlessly with `%TUN-5-RECURDOWN` whenever `tunnel vrf INET_FVRF` is omitted because the spoke tries to resolve HUB1’s NBMA IP inside `CORP_IVRF` instead of `INET_FVRF`.',
  },
  {
    id: 'int-2-3x1-6-eigrp-dmvpn-phase3',
    requiredMasteredTopicId: 'eigrp-advanced',
    requiredTopicTitle: 'EIGRP Classic & Named Mode',
    requiredBlueprintCode: '1.6',
    applicableToTopicIds: ['dmvpn-architecture'],
    title: 'EIGRP Over DMVPN Phase 3 (`no split-horizon`, `no next-hop-self` & Stubs)',
    summary:
      'Runs EIGRP Named Mode across `Tunnel0` on HUB1 and SPOKE1–SPOKE3, disabling split-horizon and `next-hop-self` on HUB1 so NHRP Phase 3 redirects fire and configuring `eigrp stub connected summary` on spokes.',
    topologyImpact:
      'Layers EIGRP Named Mode (`af-interface Tunnel0`) across HUB1 and SPOKE1–SPOKE3 for Phase 3 spoke-to-spoke routing.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'SPOKE2',
        target: 'ISP-WAN',
        protocolBadge: 'EIGRP Stub + NHRP',
        color: 'emerald',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'SPOKE2', label: 'eigrp stub', color: 'emerald' },
      { device: 'SPOKE3', label: 'no split-horizon @HUB', color: 'emerald' },
    ],
    configSnippets: [
      {
        device: 'HUB1',
        commands: [
          'router eigrp DMVPN_EIGRP',
          ' address-family ipv4 unicast autonomous-system 200',
          '  af-interface Tunnel0',
          '   no split-horizon',
          '   no next-hop-self',
        ],
      },
      {
        device: 'SPOKE1',
        commands: [
          'router eigrp DMVPN_EIGRP',
          ' address-family ipv4 unicast autonomous-system 200',
          '  eigrp stub connected summary',
        ],
      },
    ],
    verificationCommands: [
      'show eigrp address-family ipv4 interfaces detail Tunnel0',
      'show ip route eigrp',
    ],
    troubleshootingTwist:
      'SPOKE1 learns HUB1’s LAN yet cannot see SPOKE2’s LAN because EIGRP split-horizon is enabled by default on `Tunnel0`; and even with `no split-horizon`, leaving `next-hop-self` enabled forces all spoke-to-spoke traffic to hairpin through HUB1.',
  },
  {
    id: 'int-2-3x1-8-bgp-dynamic-peers',
    requiredMasteredTopicId: 'bgp-advanced',
    requiredTopicTitle: 'BGP Path Selection & Scaling',
    requiredBlueprintCode: '1.8',
    applicableToTopicIds: ['dmvpn-architecture'],
    title: 'Dynamic iBGP `bgp listen range` Peer Groups Preserving Spoke Next-Hops',
    summary:
      'Replaces static per-spoke BGP neighbor statements on HUB1 with `bgp listen range 172.16.0.0/24 peer-group DMVPN_SPOKES` and iBGP Route Reflection preserving spoke next-hops for Phase 3 NHRP shortcuts.',
    topologyImpact:
      'Turns HUB1 into a dynamic iBGP Route Reflector for all Tunnel0 spokes without per-spoke neighbor boilerplate.',
    addedDevices: [],
    addedLinks: [],
    addedNodeBadges: [
      { device: 'HUB1', label: 'bgp listen range', color: 'violet' },
    ],
    configSnippets: [
      {
        device: 'HUB1',
        commands: [
          'router bgp 65100',
          ' bgp listen range 172.16.0.0/24 peer-group DMVPN_SPOKES',
          ' neighbor DMVPN_SPOKES peer-group',
          ' neighbor DMVPN_SPOKES remote-as 65100',
          ' neighbor DMVPN_SPOKES route-reflector-client',
        ],
      },
    ],
    verificationCommands: [
      'show ip bgp summary',
      'show ip bgp peer-group DMVPN_SPOKES',
    ],
    troubleshootingTwist:
      'Enabling `neighbor DMVPN_SPOKES next-hop-self` on HUB1 breaks DMVPN Phase 3 spoke-to-spoke shortcuts because spokes see HUB1 (`172.16.0.1`) as the BGP next-hop instead of the remote spoke.',
  },
  {
    id: 'int-2-3x1-7-ospf-network-type-trap',
    requiredMasteredTopicId: 'ospf-advanced',
    requiredTopicTitle: 'OSPF v2 & v3 Advanced Operations',
    requiredBlueprintCode: '1.7',
    applicableToTopicIds: ['dmvpn-architecture'],
    title: 'OSPF Network-Type Trap on `Tunnel0` (`point-to-multipoint` vs. `broadcast`)',
    summary:
      'Exposes why OSPF’s default `point-to-point` tunnel network type drops 2 of 3 DMVPN spokes, and contrasts `ip ospf network point-to-multipoint` (Phase 2/hub-spoke) against `broadcast` with `ip ospf priority 0` on spokes (Phase 3 shortcuts).',
    topologyImpact:
      'Reconfigures OSPF network types and DR priority across `Tunnel0` on HUB1 and SPOKE1–SPOKE3.',
    addedDevices: [],
    addedLinks: [],
    addedNodeBadges: [
      { device: 'SPOKE3', label: 'ospf priority 0', color: 'cyan' },
    ],
    configSnippets: [
      {
        device: 'HUB1',
        commands: [
          'interface Tunnel0',
          ' ip ospf network broadcast',
          ' ip ospf priority 255',
        ],
      },
      {
        device: 'SPOKE1',
        commands: [
          'interface Tunnel0',
          ' ip ospf network broadcast',
          ' ip ospf priority 0',
        ],
      },
    ],
    verificationCommands: [
      'show ip ospf neighbor',
      'show ip ospf interface Tunnel0 | include Network Type|DR',
    ],
    troubleshootingTwist:
      'With `ip ospf network broadcast` and default priority 1 on spokes, SPOKE1 wins DR before HUB1 boots, breaking OSPF adjacencies to SPOKE2 and SPOKE3 because spokes lack a full NHRP mesh.',
  },
  {
    id: 'int-2-3x3-2-dual-hub-copp',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['dmvpn-architecture'],
    title: 'Dual-Hub NHS Failover (`HUB2-BKP`) & CoPP IKEv2/ESP/GRE Protection',
    summary:
      'Attaches a secondary DMVPN Hub (`HUB2-BKP`) onto ISP-WAN for dual-NHS resilience while locking down both hubs with CoPP policies that permit UDP 500/4500, ESP (IP 50), and GRE (IP 47) without rate-limiting NHRP.',
    topologyImpact:
      'Adds `HUB2-BKP` (`10.123.1.0/30` off `ISP-WAN`) with a backup concentric `IPsec IKEv2 ⊃ mGRE` tunnel to `SPOKE2`.',
    addedDevices: [
      {
        id: 'HUB2-BKP',
        hostname: 'HUB2-BKP',
        role: 'Backup DMVPN Hub & NHS',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.23.1/32',
        placementSide: 'right',
        baseConfig: [
          'hostname HUB2-BKP',
          'interface Loopback0',
          ' ip address 10.254.23.1 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['DMVPN', 'Security'],
        badge: { label: '2nd NHS + CoPP', color: 'rose' },
        stepCommands: [
          'ip access-list extended ACL_COPP_DMVPN',
          ' permit udp any any eq isakmp non500-isakmp',
          ' permit esp any any',
          ' permit gre any any',
          'control-plane',
          ' service-policy input PM_COPP_DMVPN',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-2-3-hub2-isp',
        source: 'ISP-WAN',
        target: 'HUB2-BKP',
        targetIntf: 'Gi0/0',
        subnet: '10.123.1.0/30',
        sourceIp: '10.123.1.1',
        targetIp: '10.123.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'Backup Hub NBMA', color: 'rose', highlight: true },
      },
    ],
    addedTunnels: [
      {
        id: 'tun-int-2-3-hub2-sp2',
        source: 'HUB2-BKP',
        target: 'SPOKE2',
        label: 'IPsec IKEv2 ⊃ mGRE',
        color: 'rose',
        style: 'solid',
        bidirectional: true,
        encapsulationStack: [
          { name: 'IPsec IKEv2', detail: 'ESP AES-GCM', color: 'amber' },
          { name: 'mGRE Tunnel0', detail: 'Backup NHS', color: 'cyan' },
        ],
      },
    ],
    configSnippets: [
      {
        device: 'HUB1',
        commands: [
          'ip access-list extended ACL_COPP_DMVPN',
          ' permit udp any any eq isakmp non500-isakmp',
          ' permit esp any any',
          ' permit gre any any',
        ],
      },
    ],
    verificationCommands: [
      'show policy-map control-plane',
      'show dmvpn',
      'show crypto ikev2 sa',
    ],
    troubleshootingTwist:
      'Failover to HUB2-BKP collapses under load because UDP 4500 (NAT-T) or GRE packets hit the default CoPP drop policer.',
  },

  // =========================================================================
  // 3.1 device-access-aaa (ADMIN-PC, CORE-SW1, EDGE-R1, ISE-TACACS, BACKUP-LOG)
  // =========================================================================
  {
    id: 'int-3-1x1-9-vrf-mgmt-vrf-also',
    requiredMasteredTopicId: 'vrf-lite',
    requiredTopicTitle: 'VRF-Lite & Route Leaking',
    requiredBlueprintCode: '1.9',
    applicableToTopicIds: ['device-access-aaa'],
    title: 'VRF-Aware TACACS+ (`ip vrf forwarding MGMT`) & `vrf-also` SSH Lockout Trap',
    summary:
      'Isolates EDGE-R1 management interfaces into `vrf MGMT`, requiring `ip vrf forwarding MGMT` inside `aaa group server tacacs+` and `access-class ... in vrf-also` on VTY lines so SSH sessions from ADMIN-PC are not silently rejected.',
    topologyImpact:
      'Binds EDGE-R1’s existing `ISE-TACACS` group and VTY ACLs explicitly to `vrf MGMT`.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'CORE-SW1',
        target: 'EDGE-R1',
        protocolBadge: 'VRF MGMT + vrf-also',
        color: 'rose',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'EDGE-R1', label: 'VRF MGMT TACACS+', color: 'rose' },
    ],
    configSnippets: [
      {
        device: 'EDGE-R1',
        commands: [
          'aaa group server tacacs+ TAC_MGMT',
          ' server name ISE_1',
          ' ip vrf forwarding MGMT',
          ' ip tacacs source-interface Loopback0',
          'line vty 0 15',
          ' access-class ACL_ADMIN_SSH in vrf-also',
        ],
      },
    ],
    verificationCommands: [
      'show tacacs',
      'show running-config | section aaa group|line vty',
    ],
    troubleshootingTwist:
      'ADMIN-PC’s SSH login hangs and falls back to local auth even though `ISE-TACACS` is pingable inside `vrf MGMT`, because `aaa group server tacacs+` omitted `ip vrf forwarding MGMT` and VTY ACLs omitted `vrf-also`.',
  },
  {
    id: 'int-3-1x3-2-copp-ssh-brute-shield',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['device-access-aaa'],
    title: 'CoPP Control-Plane SSH Flood Shield & TACACS+ TCP/49 Priority',
    summary:
      'Attaches an external brute-force host (`BRUTE-HOST`) to EDGE-R1, requiring tiered CoPP policing on TCP/22 (`login block-for`) while guaranteeing TCP/49 (TACACS+ to ISE-TACACS) never drops under flood conditions.',
    topologyImpact:
      'Adds `BRUTE-HOST` (`10.131.1.0/24`) hitting EDGE-R1’s WAN edge with SSH/Telnet floods mitigated by CoPP.',
    addedDevices: [
      {
        id: 'BRUTE-HOST',
        hostname: 'BRUTE-HOST',
        role: 'External SSH Brute-Force Attacker',
        deviceType: 'host',
        platform: 'Untrusted WAN Host',
        placementSide: 'top',
        baseConfig: [
          '! IP: 10.131.1.50/24 (Launching TCP/22 SYN & auth flood toward EDGE-R1)',
        ],
        protocols: ['Security'],
        badge: { label: 'TCP/22 Flood Source', color: 'rose' },
        stepCommands: [
          '! Blocked by EDGE-R1 CoPP & VTY access-class ACL',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-3-1-brute-edge',
        source: 'EDGE-R1',
        target: 'BRUTE-HOST',
        targetIntf: 'eth0',
        subnet: '10.131.1.0/24',
        sourceIp: '10.131.1.1',
        targetIp: '10.131.1.50',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'CoPP + login block', color: 'rose', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'EDGE-R1',
        commands: [
          'login block-for 120 attempts 3 within 60',
          'login quiet-mode access-class ACL_ADMIN_SSH',
          'ip access-list extended ACL_COPP_AAA',
          ' permit tcp any any eq tacacs',
          ' permit tcp 10.10.99.0 0.0.0.255 any eq 22',
        ],
      },
    ],
    verificationCommands: [
      'show login',
      'show policy-map control-plane',
    ],
    troubleshootingTwist:
      'During an SSH attack from BRUTE-HOST, `login quiet-mode` blocks ADMIN-PC too unless `login quiet-mode access-class ACL_ADMIN_SSH` explicitly whitelists the trusted subnet.',
  },
  {
    id: 'int-3-1x4-1-ntp-syslog-aaa-audit',
    requiredMasteredTopicId: 'device-management',
    requiredTopicTitle: 'Device Management: SSH, SNMPv3 & Syslog',
    requiredBlueprintCode: '4.1',
    applicableToTopicIds: ['device-access-aaa'],
    title: 'NTPv4 Timestamp Correlation for TACACS+ Accounting & Syslog Audits',
    summary:
      'Attaches an authenticated Stratum-1 NTPv4 & SNMPv3 collector (`NTP-NMS`) off CORE-SW1 so TACACS+ Priv-15 command accounting on ISE-TACACS aligns to the millisecond with `%SEC_LOGIN` Syslog records on BACKUP-LOG.',
    topologyImpact:
      'Adds `NTP-NMS` (`10.131.20.10/24`) off CORE-SW1 synchronizing authenticated NTPv4 clocks across EDGE-R1 and CORE-SW1.',
    addedDevices: [
      {
        id: 'NTP-NMS',
        hostname: 'NTP-NMS',
        role: 'Authenticated NTPv4 & SNMPv3 Server',
        deviceType: 'server',
        platform: 'Linux NTP/SNMPv3 Appliance',
        placementSide: 'left',
        baseConfig: [
          '! IP: 10.131.20.10/24 (NTPv4 Stratum-1 SHA Key 10)',
        ],
        protocols: ['Management'],
        badge: { label: 'NTPv4 + SNMPv3', color: 'blue' },
        stepCommands: [
          '! Synchronize clocks for ISE-TACACS & BACKUP-LOG forensic correlation',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-3-1-ntpnms-sw1',
        source: 'CORE-SW1',
        target: 'NTP-NMS',
        targetIntf: 'eth0',
        subnet: '10.131.20.0/24',
        sourceIp: '10.131.20.1',
        targetIp: '10.131.20.10',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'NTPv4 Auth + SNMPv3', color: 'blue', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'EDGE-R1',
        commands: [
          'ntp authenticate',
          'ntp authentication-key 10 hmac-sha2-256 NtpS3cret!',
          'ntp trusted-key 10',
          'ntp server 10.131.20.10 key 10',
          'service timestamps log datetime msec localtime show-timezone',
          'login on-success log',
          'login on-failure log',
        ],
      },
    ],
    verificationCommands: [
      'show ntp status',
      'show logging | include SEC_LOGIN',
    ],
    troubleshootingTwist:
      'ISE-TACACS accounting logs and BACKUP-LOG Syslogs disagree by hours because `ntp trusted-key 10` was omitted, leaving EDGE-R1 unsynchronized at Stratum 16.',
  },

  // =========================================================================
  // 3.2 router-security-copp-urpf (SPOOF-SRC, INET-ISP, EDGE-R1, FIREWALL, CORE-R2)
  // =========================================================================
  {
    id: 'int-3-2x3-1-aaa-copp-allowance',
    requiredMasteredTopicId: 'device-access-aaa',
    requiredTopicTitle: 'Device Access Security & AAA',
    requiredBlueprintCode: '3.1',
    applicableToTopicIds: ['router-security-copp-urpf'],
    title: 'TACACS+ AAA Method Lists Protected Inside CoPP Control-Plane Policy',
    summary:
      'Attaches a TACACS+ server (`ISE-AAA`) behind CORE-R2 so EDGE-R1 must authenticate/authorize VTY logins via TCP/49 while explicitly carving out TACACS+ inside `PM_COPP` so SPOOF-SRC floods never lock out admins.',
    topologyImpact:
      'Adds `ISE-AAA` (`10.132.10.10/24`) behind CORE-R2 with `CM_COPP_AAA` protection on EDGE-R1.',
    addedDevices: [
      {
        id: 'ISE-AAA',
        hostname: 'ISE-AAA',
        role: 'Cisco ISE TACACS+ Server',
        deviceType: 'server',
        platform: 'Cisco ISE 3.x',
        placementSide: 'right',
        baseConfig: [
          '! IP: 10.132.10.10/24 (TACACS+ TCP 49)',
        ],
        protocols: ['AAA', 'Security'],
        badge: { label: 'TACACS+ TCP 49', color: 'rose' },
        stepCommands: [
          '! Authenticate EDGE-R1 VTY logins & Priv-15 command accounting',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-3-2-iseaaa-r2',
        source: 'CORE-R2',
        target: 'ISE-AAA',
        targetIntf: 'eth0',
        subnet: '10.132.10.0/24',
        sourceIp: '10.132.10.1',
        targetIp: '10.132.10.10',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'TACACS+ TCP 49', color: 'rose', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'EDGE-R1',
        commands: [
          'aaa new-model',
          'aaa authentication login VTY_AUTH group TAC_MGMT local',
          'ip access-list extended ACL_COPP_AAA',
          ' permit tcp host 10.132.10.10 eq tacacs any',
          'class-map match-all CM_COPP_AAA',
          ' match access-group name ACL_COPP_AAA',
        ],
      },
    ],
    verificationCommands: [
      'show aaa sessions',
      'show policy-map control-plane',
    ],
    troubleshootingTwist:
      'When SPOOF-SRC floods EDGE-R1’s control plane, TACACS+ replies from ISE-AAA get dropped in `class-default`, forcing admins to wait for timeout unless `CM_COPP_AAA` sits above `class-default`.',
  },
  {
    id: 'int-3-2x1-8-asymmetric-bgp-urpf',
    requiredMasteredTopicId: 'bgp-advanced',
    requiredTopicTitle: 'BGP Path Selection & Scaling',
    requiredBlueprintCode: '1.8',
    applicableToTopicIds: ['router-security-copp-urpf'],
    title: 'Multi-Homed BGP Asymmetric Return Traffic Breaking Strict uRPF',
    summary:
      'Connects a second upstream BGP carrier (`ISP2-BGP`) dual-linked to EDGE-R1 and CORE-R2: outbound `local-preference 200` via ISP2-BGP causes inbound return packets arriving via INET-ISP to fail Strict uRPF (`reachable-via rx`), requiring Loose uRPF (`reachable-via any`).',
    topologyImpact:
      'Adds `ISP2-BGP` (`10.132.1.0/30` to EDGE-R1, `10.132.2.0/30` to CORE-R2) creating real multi-homed BGP asymmetry.',
    addedDevices: [
      {
        id: 'ISP2-BGP',
        hostname: 'ISP2-BGP',
        role: 'Secondary BGP Carrier (AS 65502)',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.32.1/32',
        placementSide: 'top',
        baseConfig: [
          'hostname ISP2-BGP',
          'interface Loopback0',
          ' ip address 10.254.32.1 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['BGP'],
        badge: { label: 'AS 65502 · Asymmetry', color: 'violet' },
        stepCommands: [
          'router bgp 65502',
          ' neighbor 10.132.1.1 remote-as 65100',
          ' neighbor 10.132.2.1 remote-as 65100',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-3-2-isp2-r1',
        source: 'EDGE-R1',
        target: 'ISP2-BGP',
        targetIntf: 'Gi0/0',
        subnet: '10.132.1.0/30',
        sourceIp: '10.132.1.1',
        targetIp: '10.132.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'eBGP LP 200', color: 'violet', highlight: true },
        anchorIntfCommands: ['ip verify unicast source reachable-via any'],
      },
      {
        id: 'l-int-3-2-isp2-r2',
        source: 'CORE-R2',
        target: 'ISP2-BGP',
        targetIntf: 'Gi0/1',
        subnet: '10.132.2.0/30',
        sourceIp: '10.132.2.1',
        targetIp: '10.132.2.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'Asymmetric Exit', color: 'violet' },
      },
    ],
    configSnippets: [
      {
        device: 'EDGE-R1',
        commands: [
          'interface GigabitEthernet0/0',
          ' ! Switch from Strict (rx) to Loose (any) for multi-homed BGP asymmetry',
          ' ip verify unicast source reachable-via any',
        ],
      },
    ],
    verificationCommands: [
      'show ip interface GigabitEthernet0/0 | include verify',
      'show ip bgp summary',
    ],
    troubleshootingTwist:
      'Return packets from AS 65502 arriving on EDGE-R1’s INET-ISP interface are silently discarded by Strict uRPF whenever CORE-R2 prefers the direct ISP2-BGP exit.',
  },
  {
    id: 'int-3-2x2-3-dmvpn-copp-ipsec',
    requiredMasteredTopicId: 'dmvpn-architecture',
    requiredTopicTitle: 'DMVPN Phases 1–3, NHRP & IPsec',
    requiredBlueprintCode: '2.3',
    applicableToTopicIds: ['router-security-copp-urpf'],
    title: 'Multi-Spoke DMVPN Phase 3 Over Untrusted WAN Protected by CoPP',
    summary:
      'Attaches two DMVPN branch spokes (`DMVPN-SPK1` & `DMVPN-SPK2`) across INET-ISP terminating concentric `IPsec IKEv2 ⊃ mGRE` tunnels on EDGE-R1, requiring CoPP rules for UDP 500/4500, ESP, and GRE while blocking spoofed floods.',
    topologyImpact:
      'Adds `DMVPN-SPK1` (`10.132.3.0/30`) and `DMVPN-SPK2` (`10.132.4.0/30`) off INET-ISP with concentric `IPsec IKEv2 ⊃ mGRE` tunnels to EDGE-R1.',
    addedDevices: [
      {
        id: 'DMVPN-SPK1',
        hostname: 'DMVPN-SPK1',
        role: 'DMVPN Phase 3 Spoke 1',
        deviceType: 'router',
        platform: 'Cisco IOS-XE ISR4331',
        loopbackIp: '10.254.32.2/32',
        placementSide: 'left',
        baseConfig: [
          'hostname DMVPN-SPK1',
          'interface Loopback0',
          ' ip address 10.254.32.2 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['DMVPN', 'Security'],
        badge: { label: 'IKEv2 + mGRE Spoke 1', color: 'cyan' },
        stepCommands: [
          'interface Tunnel0',
          ' ip address 172.16.132.11 255.255.255.0',
          ' tunnel protection ipsec profile DMVPN_PROF',
        ],
      },
      {
        id: 'DMVPN-SPK2',
        hostname: 'DMVPN-SPK2',
        role: 'DMVPN Phase 3 Spoke 2',
        deviceType: 'router',
        platform: 'Cisco IOS-XE ISR4331',
        loopbackIp: '10.254.32.3/32',
        placementSide: 'bottom',
        baseConfig: [
          'hostname DMVPN-SPK2',
          'interface Loopback0',
          ' ip address 10.254.32.3 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['DMVPN', 'Security'],
        badge: { label: 'IKEv2 + mGRE Spoke 2', color: 'cyan' },
        stepCommands: [
          'interface Tunnel0',
          ' ip address 172.16.132.12 255.255.255.0',
          ' tunnel protection ipsec profile DMVPN_PROF',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-3-2-spk1-isp',
        source: 'INET-ISP',
        target: 'DMVPN-SPK1',
        targetIntf: 'Gi0/0',
        subnet: '10.132.3.0/30',
        sourceIp: '10.132.3.1',
        targetIp: '10.132.3.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'DMVPN Underlay 1', color: 'amber' },
      },
      {
        id: 'l-int-3-2-spk2-isp',
        source: 'INET-ISP',
        target: 'DMVPN-SPK2',
        targetIntf: 'Gi0/0',
        subnet: '10.132.4.0/30',
        sourceIp: '10.132.4.1',
        targetIp: '10.132.4.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'DMVPN Underlay 2', color: 'amber' },
      },
    ],
    addedTunnels: [
      {
        id: 'tun-int-3-2-dmvpn1',
        source: 'EDGE-R1',
        target: 'DMVPN-SPK1',
        label: 'IPsec IKEv2 ⊃ mGRE',
        color: 'amber',
        style: 'solid',
        bidirectional: true,
        encapsulationStack: [
          { name: 'IPsec IKEv2', detail: 'ESP AES-GCM', color: 'amber' },
          { name: 'mGRE Tunnel0', detail: 'NHRP Phase 3', color: 'cyan' },
        ],
      },
      {
        id: 'tun-int-3-2-dmvpn2',
        source: 'EDGE-R1',
        target: 'DMVPN-SPK2',
        label: 'IPsec IKEv2 ⊃ mGRE',
        color: 'amber',
        style: 'solid',
        bidirectional: true,
        encapsulationStack: [
          { name: 'IPsec IKEv2', detail: 'ESP AES-GCM', color: 'amber' },
          { name: 'mGRE Tunnel0', detail: 'NHRP Phase 3', color: 'cyan' },
        ],
      },
    ],
    configSnippets: [
      {
        device: 'EDGE-R1',
        commands: [
          'ip access-list extended ACL_COPP_DMVPN',
          ' permit udp any any eq isakmp non500-isakmp',
          ' permit esp any any',
          ' permit gre any any',
        ],
      },
    ],
    verificationCommands: [
      'show dmvpn',
      'show crypto ikev2 sa',
      'show policy-map control-plane',
    ],
    troubleshootingTwist:
      'DMVPN Phase 3 spoke-to-spoke NHRP registrations fail after CoPP hardening because UDP 500/4500 or GRE packets hit the low-rate `class-default` policer.',
  },
  {
    id: 'int-3-2x4-3-epc-drop-forensics',
    requiredMasteredTopicId: 'network-assurance-troubleshooting',
    requiredTopicTitle: 'Network Assurance: IP SLA, NetFlow & ERSPAN',
    requiredBlueprintCode: '4.3',
    applicableToTopicIds: ['router-security-copp-urpf'],
    title: 'EPC & IPFIX Drop Forensics: Isolating uRPF vs. ACL vs. CoPP Drops',
    summary:
      'Attaches a NetFlow/SIEM collector (`SIEM-FLOW`) behind CORE-R2 and uses IOS-XE Embedded Packet Capture (`monitor capture`) on EDGE-R1 to determine whether dropped traffic was killed by uRPF, an ingress ACL, or CoPP.',
    topologyImpact:
      'Adds `SIEM-FLOW` (`10.132.20.10/24`) behind CORE-R2 receiving IPFIX drop telemetry and EPC exports.',
    addedDevices: [
      {
        id: 'SIEM-FLOW',
        hostname: 'SIEM-FLOW',
        role: 'IPFIX & Security Telemetry Collector',
        deviceType: 'server',
        platform: 'Linux SIEM / IPFIX',
        placementSide: 'bottom',
        baseConfig: [
          '! IP: 10.132.20.10/24 (UDP 4739 IPFIX Drop Collector)',
        ],
        protocols: ['NetFlow', 'Security'],
        badge: { label: 'uRPF/CoPP Forensics', color: 'blue' },
        stepCommands: [
          '! Correlate EPC pcap & IPFIX drop counters from EDGE-R1',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-3-2-siem-r2',
        source: 'CORE-R2',
        target: 'SIEM-FLOW',
        targetIntf: 'eth0',
        subnet: '10.132.20.0/24',
        sourceIp: '10.132.20.1',
        targetIp: '10.132.20.10',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'IPFIX Security', color: 'blue', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'EDGE-R1',
        commands: [
          'monitor capture CAP_URPF interface GigabitEthernet0/2 in',
          'monitor capture CAP_URPF match ipv4 any any',
          'monitor capture CAP_URPF start',
        ],
      },
    ],
    verificationCommands: [
      'show monitor capture CAP_URPF buffer brief',
      'show ip interface GigabitEthernet0/2 | include verify',
    ],
    troubleshootingTwist:
      'EPC shows spoofed packets arriving on `Gi0/2` yet ACL hit counters remain zero—proving Strict uRPF drops packets in CEF/RP BEFORE ingress ACL or CoPP evaluation.',
  },

  // =========================================================================
  // 3.3 ipv6-first-hop-security (GW-R1, DHCPV6-SRV, ACCESS-SW1, VALID-HOST, ROGUE-RA)
  // =========================================================================
  {
    id: 'int-3-3x4-2-stateful-dhcpv6-raguard',
    requiredMasteredTopicId: 'dhcp-ipv4-ipv6',
    requiredTopicTitle: 'DHCPv4, DHCPv6 & SLAAC',
    requiredBlueprintCode: '4.2',
    applicableToTopicIds: ['ipv6-first-hop-security'],
    title: 'Stateful DHCPv6 (`M=1`) Breaking Under Strict RA Guard Policy',
    summary:
      'Transitions GW-R1 to Stateful DHCPv6 (`ipv6 nd managed-config-flag`) toward DHCPV6-SRV, exposing why ACCESS-SW1’s RA Guard policy drops legitimate RAs until `managed-config-flag on` and `device-role router` match.',
    topologyImpact:
      'Aligns GW-R1 Stateful `M=1` RA flags and DHCPV6-SRV trust with ACCESS-SW1’s FHS guard policies.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'GW-R1',
        target: 'ACCESS-SW1',
        protocolBadge: 'M=1 + RA Guard Match',
        color: 'cyan',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'GW-R1', label: 'RA M=1 Flag', color: 'cyan' },
    ],
    configSnippets: [
      {
        device: 'GW-R1',
        commands: [
          'interface GigabitEthernet0/0',
          ' ipv6 nd managed-config-flag',
          ' ipv6 nd prefix 2001:DB8:10::/64 no-autoconfig',
        ],
      },
      {
        device: 'ACCESS-SW1',
        commands: [
          'ipv6 nd raguard policy RA_ROUTER_PORT',
          ' device-role router',
          ' managed-config-flag on',
        ],
      },
    ],
    verificationCommands: [
      'show ipv6 nd raguard policy RA_ROUTER_PORT',
      'show ipv6 interface GigabitEthernet0/0 | include ND',
    ],
    troubleshootingTwist:
      'VALID-HOST loses IPv6 default gateway reachability after enabling Stateful DHCPv6 (`M=1`) because ACCESS-SW1’s `RA_ROUTER_PORT` policy enforced `managed-config-flag off` and silently dropped GW-R1’s RAs.',
  },
  {
    id: 'int-3-3x3-2-ipv6-copp-urpf',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['ipv6-first-hop-security'],
    title: 'IPv6 Control-Plane Policing (ND Flood Shield) & IPv6 Strict uRPF',
    summary:
      'Protects GW-R1 from Neighbor Discovery (`NS`/`NA`) CPU exhaustion floods launched by ROGUE-RA using IPv6 CoPP policing and `ipv6 verify unicast source reachable-via rx`.',
    topologyImpact:
      'Adds IPv6 CoPP ICMPv6 ND rate-limiting and Strict IPv6 uRPF on GW-R1 `Gi0/0`.',
    addedDevices: [],
    addedLinks: [],
    addedNodeBadges: [
      { device: 'GW-R1', label: 'IPv6 CoPP + uRPF', color: 'rose' },
    ],
    configSnippets: [
      {
        device: 'GW-R1',
        commands: [
          'interface GigabitEthernet0/0',
          ' ipv6 verify unicast source reachable-via rx',
          'ipv6 access-list ACL_COPP_ND',
          ' permit icmp any any nd-ns',
          ' permit icmp any any nd-na',
          ' permit icmp any any router-advertisement',
        ],
      },
    ],
    verificationCommands: [
      'show ipv6 interface GigabitEthernet0/0 | include verify',
      'show policy-map control-plane',
    ],
    troubleshootingTwist:
      'Over-aggressive IPv6 CoPP drops legitimate DAD (`NS`) or DHCPv6 Relay packets (`FF02::1:2`), stalling VALID-HOST’s IPv6 address assignment.',
  },
  {
    id: 'int-3-3x1-1-dual-gw-fhs-priority',
    requiredMasteredTopicId: 'ad-route-selection',
    requiredTopicTitle: 'Administrative Distance & Route Selection',
    requiredBlueprintCode: '1.1',
    applicableToTopicIds: ['ipv6-first-hop-security'],
    title: 'Dual IPv6 Gateways (`GW-R2`), RA Router-Preference & RA Guard Trust',
    summary:
      'Attaches a redundant IPv6 gateway (`GW-R2`) to ACCESS-SW1 with `ipv6 nd router-preference medium` (backing up GW-R1’s `high` preference), requiring explicit `RA_ROUTER_PORT` trust and SISF binding verification.',
    topologyImpact:
      'Adds `GW-R2` (`2001:db8:10::2/64`) off ACCESS-SW1 with RFC 4191 RA preference failover.',
    addedDevices: [
      {
        id: 'GW-R2',
        hostname: 'GW-R2',
        role: 'Secondary IPv6 Gateway (Pref Medium)',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '2001:db8:0:1::2/128',
        placementSide: 'right',
        baseConfig: [
          'hostname GW-R2',
          'ipv6 unicast-routing',
          'interface Loopback0',
          ' ipv6 address 2001:DB8:0:1::2/128',
          ' no shutdown',
        ],
        protocols: ['IPv6', 'Security'],
        badge: { label: 'RA Pref Medium', color: 'emerald' },
        stepCommands: [
          'interface GigabitEthernet0/0',
          ' ipv6 nd router-preference medium',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-3-3-gwr2-sw1',
        source: 'ACCESS-SW1',
        target: 'GW-R2',
        targetIntf: 'Gi0/0',
        subnet: '2001:db8:10::/64',
        sourceIp: '2001:db8:10::254',
        targetIp: '2001:db8:10::2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'RA Guard Router Port', color: 'emerald', highlight: true },
        anchorIntfCommands: ['ipv6 nd raguard attach-policy RA_ROUTER_PORT'],
      },
    ],
    configSnippets: [
      {
        device: 'GW-R1',
        commands: [
          'interface GigabitEthernet0/0',
          ' ipv6 nd router-preference high',
        ],
      },
    ],
    verificationCommands: [
      'show ipv6 nd raguard policy',
      'show ipv6 routers',
    ],
    troubleshootingTwist:
      'GW-R2’s backup RAs are silently dropped by ACCESS-SW1 because the new uplink port defaulted to `device-role host` instead of `RA_ROUTER_PORT`.',
  },

  // =========================================================================
  // 4.1 device-management (R1-EDGE, NTP-STRATUM1, SW1-DIST, SNMP-NMS, SYSLOG-SRV)
  // =========================================================================
  {
    id: 'int-4-1x1-9-vrf-mgmt-source-trap',
    requiredMasteredTopicId: 'vrf-lite',
    requiredTopicTitle: 'VRF-Lite & Route Leaking',
    requiredBlueprintCode: '1.9',
    applicableToTopicIds: ['device-management'],
    title: 'Global-RIB vs. `VRF MGMT` Source-Interface & `vrf-also` Traps',
    summary:
      'Adds a production global-RIB loopback (`192.0.2.1/32`) on R1-EDGE to expose every silent management failure that happens when NTP, Syslog, SNMPv3 traps, or SSH VTY `access-class` omit `vrf MGMT` / `vrf-also`.',
    topologyImpact:
      'Enforces explicit `vrf MGMT` and `source-interface` pinning across R1-EDGE’s NTP, SNMPv3, Syslog, and VTY configs.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'R1-EDGE',
        target: 'SW1-DIST',
        protocolBadge: 'VRF MGMT + vrf-also',
        color: 'amber',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'R1-EDGE', label: 'VRF MGMT Pinning', color: 'amber' },
    ],
    configSnippets: [
      {
        device: 'R1-EDGE',
        commands: [
          'ntp server vrf MGMT 10.250.0.10 key 10',
          'logging host 10.250.0.20 vrf MGMT',
          'snmp-server host 10.250.0.15 vrf MGMT version 3 priv SNMP_ADM',
          'line vty 0 15',
          ' access-class ACL_MGMT_SSH in vrf-also',
        ],
      },
    ],
    verificationCommands: [
      'show ntp associations',
      'show logging | include 10.250.0.20',
      'show running-config | include vrf-also|vrf MGMT',
    ],
    troubleshootingTwist:
      'SNMP-NMS can ping R1-EDGE inside `vrf MGMT`, yet SSH fails with connection refused because VTY `access-class` lacked `vrf-also`—while NTP/Syslog fail silently because packets exited the global RIB.',
  },
  {
    id: 'int-4-1x3-1-tacacs-mgmt-vrf',
    requiredMasteredTopicId: 'device-access-aaa',
    requiredTopicTitle: 'Device Access Security & AAA',
    requiredBlueprintCode: '3.1',
    applicableToTopicIds: ['device-management'],
    title: 'VRF-Bound TACACS+ AAA & Priv-15 Command Audit Correlation',
    summary:
      'Attaches a TACACS+ policy node (`ISE-AAA`) off SW1-DIST inside `vrf MGMT`, pairing Priv-15 command accounting with `NTP-STRATUM1` timestamps and `SYSLOG-SRV` traps.',
    topologyImpact:
      'Adds `ISE-AAA` (`10.141.10.10/24` in `vrf MGMT`) off SW1-DIST for centralized SSHv2 authentication and command accounting.',
    addedDevices: [
      {
        id: 'ISE-AAA',
        hostname: 'ISE-AAA',
        role: 'VRF MGMT TACACS+ Server',
        deviceType: 'server',
        platform: 'Cisco ISE 3.x',
        placementSide: 'bottom',
        baseConfig: [
          '! IP: 10.141.10.10/24 (VRF MGMT · TACACS+ TCP 49)',
        ],
        protocols: ['AAA', 'Management'],
        badge: { label: 'TACACS+ in VRF MGMT', color: 'rose' },
        stepCommands: [
          '! Log Priv-15 CLI commands correlated with NTP-STRATUM1',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-4-1-iseaaa-sw1',
        source: 'SW1-DIST',
        target: 'ISE-AAA',
        targetIntf: 'eth0',
        subnet: '10.141.10.0/24',
        sourceIp: '10.141.10.1',
        targetIp: '10.141.10.10',
        linkType: 'ethernet',
        anchorVrf: 'MGMT',
        overlay: { protocolBadge: 'VRF MGMT TACACS+', color: 'rose', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'R1-EDGE',
        commands: [
          'aaa new-model',
          'tacacs server ISE_MGMT',
          ' address ipv4 10.141.10.10',
          ' key TacacsS3cret!',
          'aaa group server tacacs+ TAC_OOB',
          ' server name ISE_MGMT',
          ' ip vrf forwarding MGMT',
          'aaa accounting commands 15 default start-stop group TAC_OOB',
        ],
      },
    ],
    verificationCommands: [
      'show aaa sessions',
      'test aaa group TAC_OOB admin Cisco123! legacy',
    ],
    troubleshootingTwist:
      'R1-EDGE falls back to local authentication despite full `vrf MGMT` IP connectivity to ISE-AAA because `ip vrf forwarding MGMT` was omitted inside `aaa group server tacacs+`.',
  },
  {
    id: 'int-4-1x3-2-copp-mgmt-shield',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['device-management'],
    title: 'Untrusted WAN CoPP Shield Preserving OOB SSH, NTPv4 & SNMPv3',
    summary:
      'Attaches an untrusted WAN uplink (`WAN-EXT`) to R1-EDGE, enforcing Strict uRPF and CoPP policies that drop spoofed/transit control-plane floods while guaranteeing management-plane bandwidth for SNMPv3, NTPv4, and SSH.',
    topologyImpact:
      'Adds `WAN-EXT` (`10.141.20.0/30`) on R1-EDGE protected by CoPP (`PM_COPP_MGMT`) and Strict uRPF.',
    addedDevices: [
      {
        id: 'WAN-EXT',
        hostname: 'WAN-EXT',
        role: 'Untrusted External WAN Edge',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.41.1/32',
        placementSide: 'left',
        baseConfig: [
          'hostname WAN-EXT',
          'interface Loopback0',
          ' ip address 10.254.41.1 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['Security'],
        badge: { label: 'Untrusted WAN Flood', color: 'rose' },
        stepCommands: [
          '! Simulates transit ICMP/SYN flood toward R1-EDGE data/control plane',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-4-1-wanext-r1',
        source: 'R1-EDGE',
        target: 'WAN-EXT',
        targetIntf: 'Gi0/0',
        subnet: '10.141.20.0/30',
        sourceIp: '10.141.20.1',
        targetIp: '10.141.20.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'Strict uRPF + CoPP', color: 'rose', highlight: true },
        anchorIntfCommands: ['ip verify unicast source reachable-via rx'],
      },
    ],
    configSnippets: [
      {
        device: 'R1-EDGE',
        commands: [
          'ip access-list extended ACL_COPP_MGMT',
          ' permit udp any any eq snmp ntp',
          ' permit tcp any any eq 22',
          'class-map match-all CM_COPP_MGMT',
          ' match access-group name ACL_COPP_MGMT',
          'policy-map PM_COPP_MGMT',
          ' class CM_COPP_MGMT',
          '  police 2000000 conform-action transmit exceed-action transmit',
        ],
      },
    ],
    verificationCommands: [
      'show policy-map control-plane',
      'show ip interface | include verify',
    ],
    troubleshootingTwist:
      'SNMPv3 polls and NTPv4 sync intermittently time out during WAN bursts because SNMP (UDP 161) and NTP (UDP 123) fell into `class-default` in `PM_COPP_MGMT`.',
  },

  // =========================================================================
  // 4.2 dhcp-ipv4-ipv6 (CLIENT-V4, CLIENT-V6, ACCESS-SW1, RELAY-R1, DHCP-SRV)
  // =========================================================================
  {
    id: 'int-4-2x4-3-opt82-epc-trust-all',
    requiredMasteredTopicId: 'network-assurance-troubleshooting',
    requiredTopicTitle: 'Network Assurance: IP SLA, NetFlow & ERSPAN',
    requiredBlueprintCode: '4.3',
    applicableToTopicIds: ['dhcp-ipv4-ipv6'],
    title: 'EPC Packet Proof of Option 82 `giaddr=0.0.0.0` Relay Drop',
    summary:
      'Enables DHCP Snooping on ACCESS-SW1 (which inserts Option 82 with `giaddr = 0.0.0.0`), breaking CLIENT-V4 leases—then uses IOS-XE Embedded Packet Capture (`monitor capture CAP_DHCP`) on RELAY-R1 to prove the drop until `ip dhcp relay information trust-all` is configured.',
    topologyImpact:
      'Audits the `ACCESS-SW1 ↔ RELAY-R1` trunk with Embedded Packet Capture (`CAP_DHCP`) for UDP 67/68 Option 82 drops.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'ACCESS-SW1',
        target: 'RELAY-R1',
        protocolBadge: 'EPC UDP 67 · Opt82 Drop',
        color: 'cyan',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'ACCESS-SW1', label: 'DHCP Snooping Opt82', color: 'cyan' },
    ],
    configSnippets: [
      {
        device: 'RELAY-R1',
        commands: [
          'ip dhcp relay information trust-all',
          'monitor capture CAP_DHCP interface GigabitEthernet0/0 both',
          'monitor capture CAP_DHCP match ipv4 udp any any eq 67',
          'monitor capture CAP_DHCP start',
        ],
      },
    ],
    verificationCommands: [
      'show monitor capture CAP_DHCP buffer brief',
      'show ip dhcp relay information trusted-sources',
    ],
    troubleshootingTwist:
      'EPC (`CAP_DHCP`) proves DHCPDISCOVER frames from CLIENT-V4 arrive at RELAY-R1 with Option 82 populated and `giaddr = 0.0.0.0`, yet zero packets exit toward DHCP-SRV until `ip dhcp relay information trust-all` is enabled.',
  },
  {
    id: 'int-4-2x3-3-rogue-ra-fhs-guard',
    requiredMasteredTopicId: 'ipv6-first-hop-security',
    requiredTopicTitle: 'IPv6 First-Hop Security',
    requiredBlueprintCode: '3.3',
    applicableToTopicIds: ['dhcp-ipv4-ipv6'],
    title: 'Rogue IPv6 RA Attacker (`ROGUE-V6`) & Stateful `M=1` RA Guard Alignment',
    summary:
      'Attaches a rogue IPv6 host (`ROGUE-V6`) directly to existing ACCESS-SW1 so engineers must block spoofed RAs and rogue DHCPv6 replies with `ipv6 nd raguard` and `ipv6 dhcp guard` without breaking RELAY-R1’s Stateful (`M=1`) RAs to CLIENT-V6.',
    topologyImpact:
      'Adds `ROGUE-V6` (`FE80::42/64`) directly onto ACCESS-SW1 `Gi1/0/24` with RA Guard + DHCPv6 Guard enforcement.',
    addedDevices: [
      {
        id: 'ROGUE-V6',
        hostname: 'ROGUE-V6',
        role: 'Rogue RA & Spoofed DHCPv6 Host',
        deviceType: 'host',
        platform: 'Linux Attack Endpoint',
        placementSide: 'bottom',
        baseConfig: [
          '! Link-Local: FE80::42/64 (Injecting spoofed RAs & DHCPv6 Advertise)',
        ],
        protocols: ['IPv6', 'Security'],
        badge: { label: 'Blocked by FHS', color: 'rose' },
        stepCommands: [
          '! Spoofed RA & DHCPv6 Server replies dropped by ACCESS-SW1 Gi1/0/24',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-4-2-rogue-sw1',
        source: 'ACCESS-SW1',
        target: 'ROGUE-V6',
        sourceIntf: 'Gi1/0/24',
        targetIntf: 'eth0',
        subnet: 'FE80::42/64',
        sourceIp: 'FE80::1',
        targetIp: 'FE80::42',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'RA + DHCPv6 Guard', color: 'rose', highlight: true },
        anchorIntfCommands: [
          'ipv6 nd raguard attach-policy RA_HOST_DROP',
          'ipv6 dhcp guard attach-policy DHCPV6_CLIENT',
        ],
      },
    ],
    configSnippets: [
      {
        device: 'ACCESS-SW1',
        commands: [
          'ipv6 nd raguard policy RA_ROUTER_UPLINK',
          ' device-role router',
          ' managed-config-flag on',
          'interface GigabitEthernet1/0/1',
          ' ipv6 nd raguard attach-policy RA_ROUTER_UPLINK',
        ],
      },
    ],
    verificationCommands: [
      'show ipv6 nd raguard policy',
      'show ipv6 dhcp guard policy',
      'show ipv6 neighbors binding',
    ],
    troubleshootingTwist:
      'After hardening ACCESS-SW1 against ROGUE-V6, CLIENT-V6 stops receiving Stateful DHCPv6 (`M=1`) RAs from RELAY-R1 because `RA_ROUTER_UPLINK` omitted `managed-config-flag on`.',
  },
  {
    id: 'int-4-2x2-2-vrf-overlapping-dhcp',
    requiredMasteredTopicId: 'mpls-l3vpn',
    requiredTopicTitle: 'MPLS Layer 3 VPN & MP-BGP',
    requiredBlueprintCode: '2.2',
    applicableToTopicIds: ['dhcp-ipv4-ipv6'],
    title: 'Overlapping Tenant Subnet (`TENANT-B-PC`) DHCP Relay Using Option 82 VPN',
    summary:
      'Attaches a second tenant host (`TENANT-B-PC`) in `vrf BETA` sharing the exact same `10.10.10.0/24` subnet as CLIENT-V4 (`vrf ALPHA`), requiring `ip dhcp relay information option vpn` on RELAY-R1 so existing DHCP-SRV separates both tenants cleanly.',
    topologyImpact:
      'Adds `TENANT-B-PC` (`10.10.10.0/24` in `vrf BETA`) off ACCESS-SW1 served by existing DHCP-SRV via Option 82 VPN sub-option 151.',
    addedDevices: [
      {
        id: 'TENANT-B-PC',
        hostname: 'TENANT-B-PC',
        role: 'VRF BETA Client (Overlapping 10.10.10.0/24)',
        deviceType: 'host',
        platform: 'Enterprise Client (VLAN 30)',
        placementSide: 'top',
        baseConfig: [
          '! Overlapping Subnet: 10.10.10.0/24 (VRF BETA · VLAN 30)',
        ],
        protocols: ['DHCP', 'VRF'],
        badge: { label: 'VRF BETA · 10.10.10.0/24', color: 'amber' },
        stepCommands: [
          '! Receives distinct VRF BETA lease from central DHCP-SRV via Option 82 VPN',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-4-2-tenantb-sw1',
        source: 'ACCESS-SW1',
        target: 'TENANT-B-PC',
        sourceIntf: 'Gi1/0/30',
        targetIntf: 'eth0',
        subnet: '10.10.10.0/24',
        sourceIp: '10.10.10.1',
        targetIp: '10.10.10.50',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'VRF BETA Overlap', color: 'amber', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'RELAY-R1',
        commands: [
          'ip dhcp relay information option',
          'ip dhcp relay information option vpn',
          'interface GigabitEthernet0/0.30',
          ' encapsulation dot1Q 30',
          ' vrf forwarding BETA',
          ' ip address 10.10.10.1 255.255.255.0',
          ' ip helper-address global 10.200.50.10',
        ],
      },
    ],
    verificationCommands: [
      'show ip dhcp binding',
      'show ip route vrf BETA',
    ],
    troubleshootingTwist:
      'DHCP-SRV fails to assign leases to TENANT-B-PC—or collides with CLIENT-V4’s `10.10.10.0/24` pool—until `ip dhcp relay information option vpn` stamps the VRF identity into Option 82.',
  },

  // =========================================================================
  // 4.3 network-assurance-troubleshooting (BRANCH-R1, ISP1-GW, ISP2-GW, SLA-RESP, NF-COLLECTOR)
  // =========================================================================
  {
    id: 'int-4-3x1-2-pbr-ipsla-steering',
    requiredMasteredTopicId: 'route-maps-pbr',
    requiredTopicTitle: 'Route Maps & Policy-Based Routing',
    requiredBlueprintCode: '1.2',
    applicableToTopicIds: ['network-assurance-troubleshooting'],
    title: 'Application-Aware PBR (`verify-availability track 10`) & Local PBR',
    summary:
      'Upgrades BRANCH-R1’s Step 1 failover into application-aware Policy-Based Routing that steers critical flows to ISP1-GW via `set ip next-hop verify-availability ... track 10`, fails over cleanly to ISP2-GW, and enforces `ip local policy` on router probes.',
    topologyImpact:
      'Layers ingress & Local PBR (`track 10`) onto BRANCH-R1’s existing `ISP1-GW` / `ISP2-GW` dual-ISP links.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'BRANCH-R1',
        target: 'ISP1-GW',
        protocolBadge: 'PBR Track 10 Primary',
        color: 'violet',
        highlight: true,
      },
      {
        source: 'BRANCH-R1',
        target: 'ISP2-GW',
        protocolBadge: 'PBR Failover',
        color: 'amber',
      },
    ],
    configSnippets: [
      {
        device: 'BRANCH-R1',
        commands: [
          'route-map RM_APP_PBR permit 10',
          ' match ip address ACL_CRITICAL_APP',
          ' set ip next-hop verify-availability 198.51.100.2 10 track 10',
          ' set ip next-hop 203.0.113.2',
          'ip local policy route-map RM_LOCAL_SLA',
        ],
      },
    ],
    verificationCommands: [
      'show ip policy',
      'show route-map RM_APP_PBR',
      'show track 10',
    ],
    troubleshootingTwist:
      'Router-sourced IP SLA probes from BRANCH-R1 ignore interface PBR and exit the wrong ISP during testing unless `ip local policy route-map` is configured.',
  },
  {
    id: 'int-4-3x1-8-bgp-nht-netflow-as',
    requiredMasteredTopicId: 'bgp-advanced',
    requiredTopicTitle: 'BGP Path Selection & Scaling',
    requiredBlueprintCode: '1.8',
    applicableToTopicIds: ['network-assurance-troubleshooting'],
    title: 'Dual-ISP eBGP `local-preference`, Fast NHT & NetFlow AS Telemetry',
    summary:
      'Runs eBGP across existing ISP1-GW (AS 65501) and ISP2-GW (AS 65502), tunes `local-preference 200` + `bgp nexthop trigger delay 2`, and enriches Step 2’s Flexible NetFlow record with `collect routing source as` / `destination as`.',
    topologyImpact:
      'Activates eBGP path selection and BGP Next-Hop Tracking across existing `BRANCH-R1 ↔ ISP1-GW / ISP2-GW` links with NetFlow AS export to `NF-COLLECTOR`.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'BRANCH-R1',
        target: 'ISP1-GW',
        protocolBadge: 'eBGP LP 200 + NHT',
        color: 'emerald',
        highlight: true,
      },
    ],
    configSnippets: [
      {
        device: 'BRANCH-R1',
        commands: [
          'router bgp 65100',
          ' bgp nexthop trigger enable',
          ' bgp nexthop trigger delay 2',
          ' neighbor 198.51.100.2 remote-as 65501',
          ' neighbor 198.51.100.2 route-map RM_PREF_ISP1 in',
          'flow record REC_IPFIX_V4',
          ' collect routing source as',
          ' collect routing destination as',
        ],
      },
    ],
    verificationCommands: [
      'show ip bgp summary',
      'show ip bgp attr nexthop',
      'show flow monitor MON_WAN cache',
    ],
    troubleshootingTwist:
      'BGP keeps forwarding toward a dead next-hop for up to 180s when `bgp nexthop trigger` is disabled or matched by a coarse summary route, while `NF-COLLECTOR` shows `AS 0` if BGP is not populating CEF AS fields.',
  },
  {
    id: 'int-4-3x3-2-copp-urpf-drop-hunt',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['network-assurance-troubleshooting'],
    title: 'Hunting Asymmetric Strict uRPF & CoPP IP SLA Drops via ERSPAN',
    summary:
      'Exposes why Strict uRPF on BRANCH-R1 (`Gi0/1` to ISP2-GW) drops asymmetric return traffic and why aggressive CoPP drops IP SLA Responder probes—diagnosing both with Step 3’s ERSPAN capture to `NF-COLLECTOR` and `show policy-map control-plane`.',
    topologyImpact:
      'Hardens BRANCH-R1 with Loose uRPF (`reachable-via any`) and CoPP IP SLA/ERSPAN allowances.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'BRANCH-R1',
        target: 'ISP2-GW',
        protocolBadge: 'Loose uRPF + CoPP',
        color: 'rose',
        highlight: true,
      },
    ],
    configSnippets: [
      {
        device: 'BRANCH-R1',
        commands: [
          'interface GigabitEthernet0/1',
          ' ip verify unicast source reachable-via any',
          'ip access-list extended ACL_COPP_SLA',
          ' permit udp any any eq 1967',
          ' permit icmp any any echo-reply',
        ],
      },
    ],
    verificationCommands: [
      'show ip interface GigabitEthernet0/1 | include verify',
      'show policy-map control-plane',
    ],
    troubleshootingTwist:
      'IP SLA 10 reports intermittent timeouts and asymmetric ISP2-GW returns fail silently—yet ERSPAN on `NF-COLLECTOR` proves frames arrive on the wire before Strict uRPF or CoPP drops them.',
  },
  {
    id: 'int-4-3x3-1-aaa-ntp-correlation',
    requiredMasteredTopicId: 'device-access-aaa',
    requiredTopicTitle: 'Device Access Security & AAA',
    requiredBlueprintCode: '3.1',
    applicableToTopicIds: ['network-assurance-troubleshooting'],
    title: 'TACACS+ Priv-15 Audit & Authenticated NTPv4 Timestamp Correlation',
    summary:
      'Attaches an ISE TACACS+ & NTPv4 Stratum-1 server (`ISE-NTP-SRV`) off ISP1-GW so `%TRACK-6-STATE` Syslogs, IPFIX records on NF-COLLECTOR, and TACACS+ Priv-15 CLI change logs share sub-second synchronized timestamps.',
    topologyImpact:
      'Adds `ISE-NTP-SRV` (`10.143.10.10/24`) off ISP1-GW providing TACACS+ TCP/49 and authenticated NTPv4.',
    addedDevices: [
      {
        id: 'ISE-NTP-SRV',
        hostname: 'ISE-NTP-SRV',
        role: 'TACACS+ AAA & Stratum-1 NTPv4',
        deviceType: 'server',
        platform: 'Cisco ISE + NTPv4',
        placementSide: 'top',
        baseConfig: [
          '! IP: 10.143.10.10/24 (TACACS+ TCP 49 + NTPv4 UDP 123)',
        ],
        protocols: ['AAA', 'Management'],
        badge: { label: 'AAA + NTPv4 Sync', color: 'blue' },
        stepCommands: [
          '! Correlate Priv-15 CLI changes with IPFIX & ERSPAN timestamps',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-4-3-isentp-isp1',
        source: 'ISP1-GW',
        target: 'ISE-NTP-SRV',
        targetIntf: 'eth0',
        subnet: '10.143.10.0/24',
        sourceIp: '10.143.10.1',
        targetIp: '10.143.10.10',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'TACACS+ & NTPv4', color: 'blue', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'BRANCH-R1',
        commands: [
          'service timestamps log datetime msec localtime show-timezone',
          'ntp server 10.143.10.10',
          'aaa new-model',
          'aaa accounting commands 15 default start-stop group TAC_MGMT',
        ],
      },
    ],
    verificationCommands: [
      'show ntp status',
      'show aaa sessions',
      'show logging | include TRACK',
    ],
    troubleshootingTwist:
      'NF-COLLECTOR IPFIX timelines and TACACS+ command logs disagree by hours because NTP remained at Stratum 16, obscuring which engineer triggered a `%TRACK-6-STATE` failover.',
  },
  {
    id: 'int-4-3x3-3-branch-fhs-epc',
    requiredMasteredTopicId: 'ipv6-first-hop-security',
    requiredTopicTitle: 'IPv6 First-Hop Security',
    requiredBlueprintCode: '3.3',
    applicableToTopicIds: ['network-assurance-troubleshooting'],
    title: 'Branch LAN IPv6 FHS & EPC Capture (`FHS-SW1` → `ROGUE-V6`)',
    summary:
      'Extends BRANCH-R1 with a branch access switch (`FHS-SW1`) and rogue IPv6 host (`ROGUE-V6`), combining IOS-XE EPC (`monitor capture`) and ERSPAN to prove rogue RA and DHCP Option 82 drops end-to-end.',
    topologyImpact:
      'Adds a 2-hop branch access segment (`FHS-SW1` → `ROGUE-V6`) off BRANCH-R1 with IPv6 RA Guard and EPC capture.',
    addedDevices: [
      {
        id: 'FHS-SW1',
        hostname: 'FHS-SW1',
        role: 'Branch IPv6 FHS Access Switch',
        deviceType: 'l3-switch',
        platform: 'Cisco Catalyst 9300 IOS-XE',
        placementSide: 'left',
        baseConfig: [
          'hostname FHS-SW1',
          'vlan 33',
          ' name BRANCH_IPV6_LAN',
        ],
        protocols: ['IPv6', 'Security'],
        badge: { label: 'RA + DHCPv6 Guard', color: 'rose' },
        stepCommands: [
          'ipv6 nd raguard policy RA_ROUTER_PORT',
          ' device-role router',
          ' managed-config-flag on',
          'interface GigabitEthernet1/0/24',
          ' ipv6 nd raguard attach-policy RA_HOST_DROP',
        ],
      },
      {
        id: 'ROGUE-V6',
        hostname: 'ROGUE-V6',
        role: 'Rogue RA Endpoint',
        deviceType: 'host',
        platform: 'Untrusted LAN Host',
        placementSide: 'left',
        baseConfig: [
          '! Link-Local: FE80::33/64 (Rogue ICMPv6 Type 134 Source)',
        ],
        protocols: ['IPv6'],
        badge: { label: 'Rogue RA Blocked', color: 'amber' },
        stepCommands: [
          '! Spoofed RAs dropped at FHS-SW1 Gi1/0/24 & audited via BRANCH-R1 EPC',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-4-3-fhssw-br1',
        source: 'BRANCH-R1',
        target: 'FHS-SW1',
        targetIntf: 'Gi1/0/1',
        subnet: '2001:db8:33::/64',
        sourceIp: '2001:db8:33::1',
        targetIp: '2001:db8:33::2',
        linkType: 'trunk',
        overlay: { protocolBadge: 'IPv6 FHS + EPC', color: 'rose', highlight: true },
        anchorIntfCommands: ['ipv6 nd managed-config-flag'],
      },
      {
        id: 'l-int-4-3-rogue-fhssw',
        source: 'FHS-SW1',
        target: 'ROGUE-V6',
        sourceIntf: 'Gi1/0/24',
        targetIntf: 'eth0',
        subnet: 'FE80::33/64',
        sourceIp: 'FE80::1',
        targetIp: 'FE80::33',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'Untrusted RA Port', color: 'amber' },
      },
    ],
    configSnippets: [
      {
        device: 'BRANCH-R1',
        commands: [
          'monitor capture CAP_FHS interface GigabitEthernet0/2 both',
          'monitor capture CAP_FHS match ipv6 any any',
          'ip dhcp relay information trust-all',
        ],
      },
    ],
    verificationCommands: [
      'show ipv6 nd raguard policy',
      'show monitor capture CAP_FHS buffer brief',
    ],
    troubleshootingTwist:
      'BRANCH-R1 EPC shows zero rogue RAs reaching the router, yet valid Stateful DHCPv6 (`M=1`) clients still fail until FHS-SW1’s uplink `RA_ROUTER_PORT` policy enables `managed-config-flag on`.',
  },
];
