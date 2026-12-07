import type { LabIntegrationModule } from '@/types/lab';

export const ENARSI_LAB_INTEGRATIONS_D1: LabIntegrationModule[] = [
  // =========================================================================
  // 1.1 ad-route-selection (r1 R1-Core, r2 R2-WAN-EIGRP, r3 R3-WAN-OSPF, r4 R4-Edge-BGP, r5 R5-DC-Server)
  // =========================================================================
  {
    id: 'int-1-1x1-2-pbr-vs-ad',
    requiredMasteredTopicId: 'route-maps-pbr',
    requiredTopicTitle: 'Route Maps & Policy-Based Routing',
    requiredBlueprintCode: '1.2',
    applicableToTopicIds: ['ad-route-selection'],
    title: 'Ingress & Local PBR Overriding EIGRP AD 90 and /25 LPM',
    summary:
      'Forces R1-Core to steer corporate web traffic and router-generated probes across the higher-AD OSPF path (R3-WAN-OSPF, AD 110) before the RIB even evaluates EIGRP AD 90 or /25 Longest Prefix Match.',
    topologyImpact:
      'Applies ingress `ip policy route-map` and `ip local policy route-map` on R1-Core toward R3-WAN-OSPF (`10.13.0.2`), bypassing the AD 90 EIGRP RIB winner.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r1',
        target: 'r3',
        protocolBadge: 'PBR Override (AD 110)',
        color: 'violet',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r1', label: 'Ingress + Local PBR', color: 'violet' },
    ],
    configSnippets: [
      {
        device: 'r1',
        commands: [
          'ip access-list extended ACL_WEB_PBR',
          ' permit tcp any 10.45.0.0 0.0.0.255 eq www',
          'route-map RM_FORCE_OSPF_PATH permit 10',
          ' match ip address ACL_WEB_PBR',
          ' set ip next-hop verify-availability 10.13.0.2 10 track 1',
          '!',
          'ip local policy route-map RM_FORCE_OSPF_PATH',
        ],
      },
    ],
    verificationCommands: [
      'show ip policy',
      'show route-map RM_FORCE_OSPF_PATH',
      'debug ip policy',
    ],
    troubleshootingTwist:
      'Engineers expect the `/25` static route or EIGRP AD 90 path via R2-WAN-EIGRP to win, forgetting that ingress PBR is evaluated BEFORE RIB lookup—while test pings from R1-Core itself still follow the RIB unless `ip local policy route-map` is applied.',
  },
  {
    id: 'int-1-1x3-2-urpf-asymmetric-ad',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['ad-route-selection'],
    title: 'Strict uRPF Asymmetric Drop Across EIGRP (AD 90) vs. OSPF (AD 110)',
    summary:
      'Demonstrates how Strict uRPF (`reachable-via rx`) on R1-Core’s secondary OSPF uplink (`Gi2`) silently drops legitimate return packets whenever R1-Core’s RIB prefers the EIGRP AD 90 path via `Gi1`.',
    topologyImpact:
      'Turns R1-Core `Gi2` (to R3-WAN-OSPF) into an asymmetric Strict-uRPF drop point until switched to Loose uRPF (`reachable-via any`).',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r1',
        target: 'r3',
        protocolBadge: 'uRPF Loose vs Strict',
        color: 'rose',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r3', label: 'Asymmetric Return', color: 'rose' },
    ],
    configSnippets: [
      {
        device: 'r1',
        commands: [
          'interface GigabitEthernet2',
          ' ! Strict `reachable-via rx` drops packets from R3 while RIB points via Gi1 (AD 90)',
          ' ip verify unicast source reachable-via any',
        ],
      },
    ],
    verificationCommands: [
      'show ip interface GigabitEthernet2 | include verify|drops',
      'show ip cef 10.255.1.5',
    ],
    troubleshootingTwist:
      'Enabling Strict uRPF on R1-Core `Gi2` breaks asymmetric return flows from R4-Edge-BGP via R3-WAN-OSPF because R1-Core’s FIB best path to the source IP points out `Gi1` (EIGRP AD 90), not `Gi2` (OSPF AD 110).',
  },
  {
    id: 'int-1-1x1-9-vrf-rib-leaking',
    requiredMasteredTopicId: 'vrf-lite',
    requiredTopicTitle: 'VRF-Lite & Route Leaking',
    requiredBlueprintCode: '1.9',
    applicableToTopicIds: ['ad-route-selection'],
    title: 'Per-VRF AD Isolation & Static Global-to-VRF Route Leaking',
    summary:
      'Attaches a partner router (`PARTNER-VRF`) inside an isolated `vrf PARTNER` on R1-Core, proving that AD/LPM tie-breaks are strictly per-VRF and require explicit `global` static leaking (`AD 250` fallback) to reach the core.',
    topologyImpact:
      'Adds `PARTNER-VRF` (`10.111.1.0/30` in `vrf PARTNER`) linked to R1-Core with bidirectional VRF-to-Global static leaking.',
    addedDevices: [
      {
        id: 'PARTNER-VRF',
        hostname: 'PARTNER-VRF',
        role: 'Isolated Partner VRF Peer',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.11.1/32',
        placementSide: 'left',
        extraInterfaces: [
          {
            name: 'Loopback50',
            ipAddress: '172.20.50.1/24',
            description: 'Partner Service Subnet',
          },
        ],
        baseConfig: [
          'hostname PARTNER-VRF',
          'interface Loopback0',
          ' ip address 10.254.11.1 255.255.255.255',
          ' no shutdown',
          'interface Loopback50',
          ' ip address 172.20.50.1 255.255.255.0',
          ' no shutdown',
        ],
        protocols: ['VRF', 'Static'],
        badge: { label: 'VRF PARTNER', color: 'amber' },
        stepCommands: [
          'ip route 10.255.1.5 255.255.255.255 10.111.1.1',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-1-partnervrf-r1',
        source: 'r1',
        target: 'PARTNER-VRF',
        targetIntf: 'Gi1',
        subnet: '10.111.1.0/30',
        sourceIp: '10.111.1.1',
        targetIp: '10.111.1.2',
        linkType: 'ethernet',
        anchorVrf: 'PARTNER',
        overlay: { protocolBadge: 'VRF PARTNER Leak', color: 'amber', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'r1',
        commands: [
          'vrf definition PARTNER',
          ' address-family ipv4',
          '!',
          'ip route 172.20.50.0 255.255.255.0 GigabitEthernet3 10.111.1.2',
          'ip route vrf PARTNER 10.255.1.5 255.255.255.255 10.12.0.2 global',
          'ip route vrf PARTNER 10.255.1.5 255.255.255.255 10.13.0.2 250 global',
        ],
      },
    ],
    verificationCommands: [
      'show ip route vrf PARTNER',
      'show ip route 172.20.50.0',
    ],
    troubleshootingTwist:
      'Adding `ip route vrf PARTNER 10.255.1.5 255.255.255.255 10.12.0.2` without the trailing `global` keyword fails silently because IOS looks up `10.12.0.2` inside `vrf PARTNER` instead of the global RIB.',
  },

  // =========================================================================
  // 1.2 route-maps-pbr (r1 R1-Campus-SW, r2 R2-PBR-Edge, r3 R3-Fiber-ISP, r4 R4-Backup-ISP, r5 R5-Cloud-DC)
  // =========================================================================
  {
    id: 'int-1-2x1-1-pbr-default-nexthop',
    requiredMasteredTopicId: 'ad-route-selection',
    requiredTopicTitle: 'Administrative Distance & Route Selection',
    requiredBlueprintCode: '1.1',
    applicableToTopicIds: ['route-maps-pbr'],
    title: '`set ip next-hop` vs. `set ip default next-hop` & Floating Static AD 250',
    summary:
      'Demonstrates the critical evaluation order between `set ip next-hop` (overrides RIB), explicit `/25` RIB longest-prefix routes, `set ip default next-hop` (only used when RIB has NO specific match), and an `AD 250` floating static fallback.',
    topologyImpact:
      'Reconfigures R2-PBR-Edge route-map evaluation order against R3-Fiber-ISP vs. R4-Backup-ISP using an overlapping `/25` static route and `AD 250` fallback.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r4',
        protocolBadge: 'default next-hop + AD 250',
        color: 'amber',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r2', label: 'PBR vs RIB LPM', color: 'amber' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          '! Specific /25 RIB route exists via R3; `default next-hop` will NOT override it',
          'ip route 10.255.2.0 255.255.255.128 172.16.23.2',
          'ip route 0.0.0.0 0.0.0.0 172.16.24.2 250',
          '!',
          'route-map RM_PBR_ORDER permit 10',
          ' match ip address ACL_BULK_BACKUP',
          ' set ip default next-hop 172.16.24.2',
        ],
      },
    ],
    verificationCommands: [
      'show route-map RM_PBR_ORDER',
      'show ip route 10.255.2.5',
    ],
    troubleshootingTwist:
      'Bulk traffic expected to use R4-Backup-ISP via `set ip default next-hop 172.16.24.2` continues exiting R3-Fiber-ISP because a specific `/25` route exists in the RIB—`default next-hop` only triggers when no non-default RIB route matches.',
  },
  {
    id: 'int-1-2x3-2-urpf-pbr-asymmetry',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['route-maps-pbr'],
    title: 'Strict uRPF Dropping PBR-Steered Asymmetric Return Flows',
    summary:
      'Proves why Strict uRPF (`reachable-via rx`) on R2-PBR-Edge’s secondary ISP interface (`Gi3` to R4-Backup-ISP) drops return packets whenever outbound PBR overrides the RIB path.',
    topologyImpact:
      'Hardens R2-PBR-Edge WAN interfaces (`Gi2`/`Gi3`) with Loose uRPF (`reachable-via any`) so PBR-steered flows pass uRPF checks cleanly.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r3',
        protocolBadge: 'uRPF Loose Check',
        color: 'rose',
      },
    ],
    addedNodeBadges: [
      { device: 'r4', label: 'Asymmetric Path', color: 'rose' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'interface GigabitEthernet2',
          ' ip verify unicast source reachable-via any',
          'interface GigabitEthernet3',
          ' ip verify unicast source reachable-via any',
        ],
      },
    ],
    verificationCommands: [
      'show ip interface GigabitEthernet3 | include verify',
      'show ip policy',
    ],
    troubleshootingTwist:
      'Traffic steered out R3-Fiber-ISP by PBR returns via R4-Backup-ISP and is silently dropped on `Gi3` before hitting ACLs or PBR debugs when Strict uRPF (`reachable-via rx`) is enabled.',
  },
  {
    id: 'int-1-2x4-3-netflow-pbr-audit',
    requiredMasteredTopicId: 'network-assurance-troubleshooting',
    requiredTopicTitle: 'Network Assurance: IP SLA, NetFlow & ERSPAN',
    requiredBlueprintCode: '4.3',
    applicableToTopicIds: ['route-maps-pbr'],
    title: 'Flexible NetFlow IPFIX Audit of PBR Steering & Track 10 Failover',
    summary:
      'Attaches a dedicated IPFIX collector (`NF-AUDIT`) off R1-Campus-SW so engineers verify DSCP-marked PBR flows switching between R3-Fiber-ISP and R4-Backup-ISP in real time.',
    topologyImpact:
      'Adds `NF-AUDIT` (`10.124.10.10/24`) linked to R1-Campus-SW receiving Flexible NetFlow v9/IPFIX exports from R2-PBR-Edge.',
    addedDevices: [
      {
        id: 'NF-AUDIT',
        hostname: 'NF-AUDIT',
        role: 'IPFIX PBR Telemetry Collector',
        deviceType: 'server',
        platform: 'Linux IPFIX / Scrutinizer',
        placementSide: 'left',
        baseConfig: [
          '! IP: 10.124.10.10/24 (UDP 4739 IPFIX Listener)',
        ],
        protocols: ['NetFlow'],
        badge: { label: 'IPFIX UDP 4739', color: 'cyan' },
        stepCommands: [
          '! Correlates output-interface (Gi2 vs Gi3) and DSCP markings for PBR policies',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-2-nfaudit-r1',
        source: 'r1',
        target: 'NF-AUDIT',
        targetIntf: 'eth0',
        subnet: '10.124.10.0/24',
        sourceIp: '10.124.10.1',
        targetIp: '10.124.10.10',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'IPFIX PBR Audit', color: 'cyan', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'flow record REC_PBR_AUDIT',
          ' match ipv4 source address',
          ' match ipv4 destination address',
          ' match ipv4 tos',
          ' collect interface output',
          ' collect counter bytes long',
          'flow exporter EXP_NF_AUDIT',
          ' destination 10.124.10.10',
          ' transport udp 4739',
          ' export-protocol ipfix',
        ],
      },
    ],
    verificationCommands: [
      'show flow monitor MON_PBR cache',
      'show flow exporter EXP_NF_AUDIT statistics',
    ],
    troubleshootingTwist:
      'NF-AUDIT receives zero flow records after PBR failover because `flow exporter` lacked a stable `source Loopback0` and packets exited an unrouted transit interface.',
  },

  // =========================================================================
  // 1.3 loop-prevention (r1 R1-EIGRP-Core, r2 R2-ASBR-Top, r3 R3-ASBR-Bot, r4 R4-OSPF-Core, r5 R5-Branch-Ext)
  // =========================================================================
  {
    id: 'int-1-3x1-1-ad-external-shield',
    requiredMasteredTopicId: 'ad-route-selection',
    requiredTopicTitle: 'Administrative Distance & Route Selection',
    requiredBlueprintCode: '1.1',
    applicableToTopicIds: ['loop-prevention'],
    title: 'Neutralizing AD 110 vs. AD 170 External Feedback Across Dual ASBRs',
    summary:
      'Demonstrates the classic EIGRP-to-OSPF mutual redistribution loop: EIGRP External routes (`AD 170`) lose to OSPF External routes (`AD 110`) on R2-ASBR-Top and R3-ASBR-Bot unless `distance ospf external 175` protects the boundary.',
    topologyImpact:
      'Raises OSPF external AD above EIGRP external AD (`175 > 170`) on R2-ASBR-Top and R3-ASBR-Bot to break AD-driven feedback.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r4',
        protocolBadge: 'OSPF Ext AD 175',
        color: 'amber',
        highlight: true,
      },
      {
        source: 'r3',
        target: 'r4',
        protocolBadge: 'OSPF Ext AD 175',
        color: 'amber',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r2', label: 'AD 175 > 170 Guard', color: 'amber' },
      { device: 'r3', label: 'AD 175 > 170 Guard', color: 'amber' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'router ospf 1',
          ' distance ospf external 175 inter-area 110 intra-area 110',
        ],
      },
      {
        device: 'r3',
        commands: [
          'router ospf 1',
          ' distance ospf external 175 inter-area 110 intra-area 110',
        ],
      },
    ],
    verificationCommands: [
      'show ip protocols | include Distance',
      'show ip route 10.10.10.0',
    ],
    troubleshootingTwist:
      'Raising `distance ospf external 175` on R2-ASBR-Top alone leaves R3-ASBR-Bot preferring the OSPF AD 110 copy of an EIGRP-originated prefix, creating suboptimal hairpinning and feedback.',
  },
  {
    id: 'int-1-3x1-5-summary-null0-loop',
    requiredMasteredTopicId: 'route-summarization',
    requiredTopicTitle: 'Route Summarization',
    requiredBlueprintCode: '1.5',
    applicableToTopicIds: ['loop-prevention'],
    title: 'Summary + Upstream Default Route Feedback Loop & Null0 Discard Guard',
    summary:
      'Injects a default route (`0.0.0.0/0`) from R5-Branch-Ext while summarizing branch blocks on R2-ASBR-Top and R4-OSPF-Core, proving how overriding or removing the automatic `Null0` discard route creates a forwarding loop.',
    topologyImpact:
      'Verifies `Null0` AD 5/110 discard anchors on R2-ASBR-Top and R4-OSPF-Core against R5-Branch-Ext’s upstream default route.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r4',
        target: 'r5',
        protocolBadge: '0.0.0.0/0 vs Null0',
        color: 'rose',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r4', label: 'Null0 Discard Guard', color: 'rose' },
    ],
    configSnippets: [
      {
        device: 'r4',
        commands: [
          'router ospf 1',
          ' summary-address 172.16.0.0 255.255.248.0',
          ' ! Never configure `no discard-route external` when receiving 0.0.0.0/0 from R5!',
        ],
      },
    ],
    verificationCommands: [
      'show ip route Null0',
      'traceroute 172.16.7.99',
    ],
    troubleshootingTwist:
      'Packets to unallocated subnet `172.16.7.99` loop endlessly between R4-OSPF-Core (following `0.0.0.0/0` toward R5-Branch-Ext) and R5-Branch-Ext (following the `/21` summary back to R4) because `no discard-route` removed the `Null0` sink.',
  },
  {
    id: 'int-1-3x1-8-bgp-igp-aspath-loss',
    requiredMasteredTopicId: 'bgp-advanced',
    requiredTopicTitle: 'BGP Path Selection & Scaling',
    requiredBlueprintCode: '1.8',
    applicableToTopicIds: ['loop-prevention'],
    title: 'BGP-to-OSPF AS_PATH Stripping & Dual-Border Loop Tagging',
    summary:
      'Attaches an external eBGP peer (`EXT-BGP-GW`) dual-homed to R4-OSPF-Core and R5-Branch-Ext, showing how redistributing eBGP into OSPF strips `AS_PATH` loop protection and requires explicit route tags (`tag 65501`) on both borders.',
    topologyImpact:
      'Adds `EXT-BGP-GW` (`10.113.1.0/30` to R4-OSPF-Core, `10.113.2.0/30` to R5-Branch-Ext) injecting AS 65501 prefixes into OSPF.',
    addedDevices: [
      {
        id: 'EXT-BGP-GW',
        hostname: 'EXT-BGP-GW',
        role: 'External eBGP AS 65501 Peer',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.13.1/32',
        placementSide: 'right',
        extraInterfaces: [
          {
            name: 'Loopback150',
            ipAddress: '198.51.150.1/24',
            description: 'External AS 65501 Prefix',
          },
        ],
        baseConfig: [
          'hostname EXT-BGP-GW',
          'interface Loopback0',
          ' ip address 10.254.13.1 255.255.255.255',
          ' no shutdown',
          'interface Loopback150',
          ' ip address 198.51.150.1 255.255.255.0',
          ' no shutdown',
        ],
        protocols: ['BGP'],
        badge: { label: 'AS 65501 · No AS_PATH in OSPF', color: 'violet' },
        stepCommands: [
          'router bgp 65501',
          ' bgp router-id 10.254.13.1',
          ' network 198.51.150.0 mask 255.255.255.0',
          ' neighbor 10.113.1.1 remote-as 65100',
          ' neighbor 10.113.2.1 remote-as 65100',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-3-extbgp-r4',
        source: 'r4',
        target: 'EXT-BGP-GW',
        targetIntf: 'Gi1',
        subnet: '10.113.1.0/30',
        sourceIp: '10.113.1.1',
        targetIp: '10.113.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'eBGP → OSPF Tag', color: 'violet', highlight: true },
      },
      {
        id: 'l-int-1-3-extbgp-r5',
        source: 'r5',
        target: 'EXT-BGP-GW',
        targetIntf: 'Gi2',
        subnet: '10.113.2.0/30',
        sourceIp: '10.113.2.1',
        targetIp: '10.113.2.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'eBGP Dual Border', color: 'violet' },
      },
    ],
    configSnippets: [
      {
        device: 'r4',
        commands: [
          'route-map BGP_TO_OSPF deny 10',
          ' match tag 110',
          'route-map BGP_TO_OSPF permit 20',
          ' set tag 65501',
          'route-map OSPF_TO_BGP deny 10',
          ' match tag 65501',
        ],
      },
    ],
    verificationCommands: [
      'show ip ospf database external 198.51.150.0',
      'show ip bgp 198.51.150.0/24',
    ],
    troubleshootingTwist:
      'Redistributing `198.51.150.0/24` into OSPF on R4-OSPF-Core strips BGP’s `AS_PATH`, allowing R5-Branch-Ext to re-advertise it back to EXT-BGP-GW as a brand-new AS 65100 origin unless `tag 65501` is denied outbound.',
  },

  // =========================================================================
  // 1.4 route-redistribution (r1 R1-EIGRP-HQ, r2 R2-ASBR-Primary, r3 R3-ASBR-Backup, r4 R4-OSPF-Core, r5 R5-BGP-DC)
  // =========================================================================
  {
    id: 'int-1-4x1-1-ad-bgp-backdoor',
    requiredMasteredTopicId: 'ad-route-selection',
    requiredTopicTitle: 'Administrative Distance & Route Selection',
    requiredBlueprintCode: '1.1',
    applicableToTopicIds: ['route-redistribution'],
    title: 'AD Alignment (`distance ospf external 175`) & BGP Backdoor Precedence',
    summary:
      'Stabilizes R2-ASBR-Primary and R3-ASBR-Backup against AD 110 vs AD 170 loops while configuring `network ... backdoor` on R4-OSPF-Core so internal redistributed routes beat R5-BGP-DC’s AD 20 eBGP copy.',
    topologyImpact:
      'Tunes OSPF external AD (`175`) on both ASBRs and flips R4-OSPF-Core’s eBGP copy of `172.16.50.0/24` to AD 200 via `backdoor`.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r4',
        target: 'r5',
        protocolBadge: 'BGP Backdoor (AD 200)',
        color: 'amber',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r4', label: 'BGP Backdoor AD 200', color: 'amber' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'router ospf 1',
          ' distance ospf external 175 inter-area 110 intra-area 110',
        ],
      },
      {
        device: 'r4',
        commands: [
          'router bgp 65100',
          ' network 172.16.50.0 mask 255.255.255.0 backdoor',
        ],
      },
    ],
    verificationCommands: [
      'show ip route 172.16.50.0',
      'show ip protocols | include Distance',
    ],
    troubleshootingTwist:
      'R4-OSPF-Core routes `172.16.50.0/24` across the slow WAN toward R5-BGP-DC (eBGP AD 20) instead of internal OSPF (AD 110) until `network 172.16.50.0 mask 255.255.255.0 backdoor` demotes the eBGP copy to AD 200.',
  },
  {
    id: 'int-1-4x1-2-e1-e2-policy-steering',
    requiredMasteredTopicId: 'route-maps-pbr',
    requiredTopicTitle: 'Route Maps & Policy-Based Routing',
    requiredBlueprintCode: '1.2',
    applicableToTopicIds: ['route-redistribution'],
    title: 'Multi-Clause Route-Map Filtering, O E1 vs. O E2 Metric Steering',
    summary:
      'Replaces uniform `O E2` (metric 20) redistribution across R2-ASBR-Primary and R3-ASBR-Backup with multi-clause route-maps that strip `/30` transit links and convert primary exit routes to `metric-type 1` (`O E1`).',
    topologyImpact:
      'Differentiates R2-ASBR-Primary (`O E1` cumulative cost) from R3-ASBR-Backup (`O E2` fallback) while filtering `/30` transit prefixes.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r4',
        protocolBadge: 'O E1 (Preferred)',
        color: 'emerald',
        highlight: true,
      },
      {
        source: 'r3',
        target: 'r4',
        protocolBadge: 'O E2 (Backup)',
        color: 'cyan',
      },
    ],
    addedNodeBadges: [
      { device: 'r2', label: 'O E1 Route-Map', color: 'emerald' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'ip prefix-list PL_TRANSIT_30 seq 5 permit 10.4.0.0/16 ge 30',
          'route-map RM_EIGRP_TO_OSPF deny 10',
          ' match ip address prefix-list PL_TRANSIT_30',
          'route-map RM_EIGRP_TO_OSPF permit 20',
          ' set metric-type type-1',
          ' set tag 90',
        ],
      },
    ],
    verificationCommands: [
      'show ip route ospf | include E1|E2',
      'show route-map RM_EIGRP_TO_OSPF',
    ],
    troubleshootingTwist:
      'An ACL `deny` inside `route-map RM_EIGRP_TO_OSPF permit 10` does NOT drop the `/30` transit subnets—it falls through to `permit 20` and leaks them into OSPF.',
  },
  {
    id: 'int-1-4x1-5-asbr-bgp-aggregation',
    requiredMasteredTopicId: 'route-summarization',
    requiredTopicTitle: 'Route Summarization',
    requiredBlueprintCode: '1.5',
    applicableToTopicIds: ['route-redistribution'],
    title: 'ASBR `summary-address` & BGP `aggregate-address` Boundary Compression',
    summary:
      'Compresses redistributed EIGRP prefixes at R2-ASBR-Primary (`summary-address`) and aggregates OSPF routes before exporting to R5-BGP-DC (`aggregate-address ... summary-only as-set`) on R4-OSPF-Core.',
    topologyImpact:
      'Adds ASBR Type-5 `/21` summarization on R2-ASBR-Primary and CIDR `/22` BGP aggregation with `Null0` guards on R4-OSPF-Core.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r4',
        target: 'r5',
        protocolBadge: 'BGP /22 as-set',
        color: 'violet',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r4', label: 'Aggregate + AS-Set', color: 'violet' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'router ospf 1',
          ' summary-address 10.10.0.0 255.255.248.0',
        ],
      },
      {
        device: 'r4',
        commands: [
          'router bgp 65000',
          ' aggregate-address 192.168.0.0 255.255.252.0 summary-only as-set',
        ],
      },
    ],
    verificationCommands: [
      'show ip route Null0',
      'show ip bgp 192.168.0.0/22',
    ],
    troubleshootingTwist:
      'Configuring `aggregate-address ... summary-only` without `as-set` strips origin AS numbers from R5-BGP-DC’s view, breaking BGP loop detection.',
  },
  {
    id: 'int-1-4x1-7-nssa-type7-redistribution',
    requiredMasteredTopicId: 'ospf-advanced',
    requiredTopicTitle: 'OSPF v2 & v3 Advanced Operations',
    requiredBlueprintCode: '1.7',
    applicableToTopicIds: ['route-redistribution'],
    title: 'OSPF Totally NSSA Type-7-to-Type-5 Translation & BGP Export Trap',
    summary:
      'Attaches an OSPF Area 20 NSSA ASBR (`NSSA-ASBR`) off R4-OSPF-Core injecting Type-7 external prefixes (`192.168.170.0/24`), forcing Type-7→5 translation on R4 and explicit `nssa-external` matching into eBGP.',
    topologyImpact:
      'Adds `NSSA-ASBR` (`10.114.1.0/30`) in Area 20 Totally NSSA off R4-OSPF-Core.',
    addedDevices: [
      {
        id: 'NSSA-ASBR',
        hostname: 'NSSA-ASBR',
        role: 'Area 20 Totally NSSA ASBR',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.14.1/32',
        placementSide: 'top',
        extraInterfaces: [
          {
            name: 'Loopback170',
            ipAddress: '192.168.170.1/24',
            description: 'NSSA Type-7 External Network',
          },
        ],
        baseConfig: [
          'hostname NSSA-ASBR',
          'interface Loopback0',
          ' ip address 10.254.14.1 255.255.255.255',
          ' no shutdown',
          'interface Loopback170',
          ' ip address 192.168.170.1 255.255.255.0',
          ' no shutdown',
        ],
        protocols: ['OSPF'],
        badge: { label: 'Type-7 LSA Origin', color: 'emerald' },
        stepCommands: [
          'router ospf 1',
          ' area 20 nssa',
          ' redistribute connected subnets',
          ' network 10.114.1.0 0.0.0.3 area 20',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-4-nssa-r4',
        source: 'r4',
        target: 'NSSA-ASBR',
        targetIntf: 'Gi1',
        subnet: '10.114.1.0/30',
        sourceIp: '10.114.1.1',
        targetIp: '10.114.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'Area 20 NSSA (Type 7)', color: 'emerald', highlight: true },
        anchorIntfCommands: ['ip ospf 1 area 20'],
      },
    ],
    configSnippets: [
      {
        device: 'r4',
        commands: [
          'router ospf 1',
          ' area 20 nssa no-summary',
          ' area 20 range 192.168.170.0 255.255.255.0',
          '!',
          'router bgp 65000',
          ' redistribute ospf 1 match internal external 1 external 2 nssa-external',
        ],
      },
    ],
    verificationCommands: [
      'show ip ospf database nssa-external',
      'show ip bgp 192.168.170.0/24',
    ],
    troubleshootingTwist:
      '`192.168.170.0/24` is visible in R4-OSPF-Core’s RIB as `O N2` (`nssa-external`) yet completely missing from R5-BGP-DC because `redistribute ospf 1 match internal external 1 external 2` omitted `nssa-external`.',
  },

  // =========================================================================
  // 1.5 route-summarization (r1 R1-EIGRP-Leaf, r2 R2-EIGRP-Agg, r3 R3-OSPF-ABR, r4 R4-OSPF-ASBR, r5 R5-BGP-Border)
  // =========================================================================
  {
    id: 'int-1-5x1-2-leak-unsuppress-maps',
    requiredMasteredTopicId: 'route-maps-pbr',
    requiredTopicTitle: 'Route Maps & Policy-Based Routing',
    requiredBlueprintCode: '1.2',
    applicableToTopicIds: ['route-summarization'],
    title: 'EIGRP `leak-map` & BGP `unsuppress-map` Surgical Prefix Exceptions',
    summary:
      'Punches selective `/24` VIP exceptions through R2-EIGRP-Agg’s `/21` interface summary (`leak-map`) and R5-BGP-Border’s `summary-only` `/22` aggregate (`unsuppress-map`) using ordered route-maps.',
    topologyImpact:
      'Applies `leak-map` on R2-EIGRP-Agg and `unsuppress-map` on R5-BGP-Border while keeping remaining member `/24` blocks suppressed.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r1',
        target: 'r2',
        protocolBadge: 'EIGRP leak-map',
        color: 'amber',
        highlight: true,
      },
      {
        source: 'r4',
        target: 'r5',
        protocolBadge: 'BGP unsuppress-map',
        color: 'violet',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r2', label: 'Summary + Leak-Map', color: 'amber' },
      { device: 'r5', label: 'Unsuppress-Map', color: 'violet' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'ip prefix-list PL_VIP_24 permit 10.10.3.0/24',
          'route-map RM_EIGRP_LEAK permit 10',
          ' match ip address prefix-list PL_VIP_24',
          'router eigrp 100',
          ' ! Apply `ip summary-address eigrp 100 10.10.0.0 255.255.248.0 leak-map RM_EIGRP_LEAK` on Gi2',
        ],
      },
      {
        device: 'r5',
        commands: [
          'route-map RM_BGP_UNSUPPRESS permit 10',
          ' match ip address prefix-list PL_VIP_24',
          'router bgp 65200',
          ' neighbor 10.5.45.1 unsuppress-map RM_BGP_UNSUPPRESS',
        ],
      },
    ],
    verificationCommands: [
      'show ip eigrp topology 10.10.3.0/24',
      'show ip bgp neighbors 10.5.45.1 advertised-routes',
    ],
    troubleshootingTwist:
      'An empty `route-map RM_EIGRP_LEAK permit 10` with no `match` clause leaks EVERY `/24` component route, silently defeating the `/21` summarization boundary.',
  },
  {
    id: 'int-1-5x1-3-null0-default-loop',
    requiredMasteredTopicId: 'loop-prevention',
    requiredTopicTitle: 'Loop Prevention Mechanisms',
    requiredBlueprintCode: '1.3',
    applicableToTopicIds: ['route-summarization'],
    title: 'Default-Route + Missing `Null0` Discard Loop at ABR/EIGRP Summarizers',
    summary:
      'Pairs an upstream `0.0.0.0/0` default route from R5-BGP-Border with `/21` summaries on R2-EIGRP-Agg and R3-OSPF-ABR to prove why `Null0` discard routes are mandatory loop-prevention anchors.',
    topologyImpact:
      'Exposes the ping-pong loop between R3-OSPF-ABR and R4-OSPF-ASBR when `discard-route` is disabled on OSPF/EIGRP summaries.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r3',
        target: 'r4',
        protocolBadge: 'Null0 Loop Trap',
        color: 'rose',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r3', label: 'Null0 Required', color: 'rose' },
    ],
    configSnippets: [
      {
        device: 'r3',
        commands: [
          'router ospf 1',
          ' area 10 range 10.10.0.0 255.255.248.0',
          ' ! Verify `O 10.10.0.0/21 is a summary, Null0` stays installed!',
        ],
      },
    ],
    verificationCommands: [
      'show ip route Null0',
      'show ip cef 10.10.7.50',
    ],
    troubleshootingTwist:
      'Disabling the automatic `Null0` discard route (`no discard-route internal`) on R3-OSPF-ABR causes packets for unused subnets inside `10.10.0.0/21` to bounce infinitely between R3-OSPF-ABR and R4-OSPF-ASBR.',
  },
  {
    id: 'int-1-5x2-1-mpls-ldp-fec-breakage',
    requiredMasteredTopicId: 'mpls-operations',
    requiredTopicTitle: 'MPLS Operations & LDP',
    requiredBlueprintCode: '2.1',
    applicableToTopicIds: ['route-summarization'],
    title: 'Why OSPF ABR Summarization Shatters MPLS LDP `/32` FECs',
    summary:
      'Activates MPLS LDP across R2-EIGRP-Agg, R3-OSPF-ABR, and R4-OSPF-ASBR to prove why summarizing `/32` PE Loopbacks across an OSPF ABR breaks end-to-end LSPs (`untagged`) while BGP edge aggregation remains safe.',
    topologyImpact:
      'Builds an MPLS LDP domain across `r2–r3–r4` and demonstrates the fatal `/24` loopback summarization vs `/32` LDP FEC mismatch.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r3',
        protocolBadge: 'MPLS LDP (/32 FEC)',
        color: 'cyan',
        highlight: true,
      },
      {
        source: 'r3',
        target: 'r4',
        protocolBadge: 'LDP Breaks if /24',
        color: 'cyan',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r3', label: 'Never Summarize Lo0', color: 'cyan' },
    ],
    configSnippets: [
      {
        device: 'r3',
        commands: [
          'mpls label protocol ldp',
          'interface GigabitEthernet1',
          ' mpls ip',
          'interface GigabitEthernet2',
          ' mpls ip',
          'router ospf 1',
          ' ! FATAL IF ADDED: `area 10 range 10.255.5.0 255.255.255.0` breaks /32 LDP LSP!',
        ],
      },
    ],
    verificationCommands: [
      'show mpls ldp bindings 10.255.5.2 32',
      'show mpls forwarding-table 10.255.5.2',
    ],
    troubleshootingTwist:
      'Summarizing `10.255.5.0/24` on R3-OSPF-ABR replaces R4-OSPF-ASBR’s exact `/32` RIB entry for R2’s Loopback0 with a `/24` Type-3 LSA, causing LDP to show `No Label / untagged` and breaking the MPLS LSP.',
  },

  // =========================================================================
  // 1.6 eigrp-advanced (r1 R1-HQ-Core, r2 R2-MPLS-WAN, r3 R3-BB-WAN, r4 R4-Dist-Hub, r5 R5-Branch-Stub)
  // =========================================================================
  {
    id: 'int-1-6x1-5-summary-variance-leak',
    requiredMasteredTopicId: 'route-summarization',
    requiredTopicTitle: 'Route Summarization',
    requiredBlueprintCode: '1.5',
    applicableToTopicIds: ['eigrp-advanced'],
    title: 'Named Mode `summary-address` & `leak-map` Impact on `Variance 2`',
    summary:
      'Deploys `summary-address` inside `af-interface` on R4-Dist-Hub and shows how summarizing branch subnets can accidentally collapse Feasible Successor path metrics or hide VIP `/24` paths from R1-HQ-Core’s `variance 2` load sharing unless a `leak-map` is paired.',
    topologyImpact:
      'Applies Named Mode `summary-address` + `leak-map` on R4-Dist-Hub and verifies `Null0` (AD 5) loop suppression.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r4',
        target: 'r5',
        protocolBadge: 'Summary + Leak-Map',
        color: 'cyan',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r4', label: 'af-intf summary + leak', color: 'cyan' },
    ],
    configSnippets: [
      {
        device: 'r4',
        commands: [
          'router eigrp HQ_NAMED',
          ' address-family ipv4 unicast autonomous-system 100',
          '  af-interface GigabitEthernet1',
          '   summary-address 10.60.0.0 255.255.248.0 leak-map RM_VIP_LEAK',
        ],
      },
    ],
    verificationCommands: [
      'show ip route 10.60.0.0',
      'show eigrp address-family ipv4 topology 10.60.1.0/24',
    ],
    troubleshootingTwist:
      'After adding `summary-address` on R4-Dist-Hub, R1-HQ-Core loses unequal-cost `variance 2` load sharing for VIP subnet `10.60.1.0/24` because the summary masks per-subnet delay differences unless `leak-map` exposes it.',
  },
  {
    id: 'int-1-6x1-4-dual-asbr-ospf-merger',
    requiredMasteredTopicId: 'route-redistribution',
    requiredTopicTitle: 'Route Redistribution',
    requiredBlueprintCode: '1.4',
    applicableToTopicIds: ['eigrp-advanced'],
    title: 'Dual-ASBR OSPF Acquisition Merger & 5-Tuple Wide Metric Scaling',
    summary:
      'Connects an acquired OSPF site (`OSPF-MERGER`) redundantly to both R2-MPLS-WAN and R3-BB-WAN, requiring explicit 5-tuple Wide Metric `default-metric` seeding (`rib-scale 128`) and symmetric route tags to prevent two-point redistribution loops.',
    topologyImpact:
      'Adds `OSPF-MERGER` dual-linked to R2-MPLS-WAN (`10.116.1.0/30`) and R3-BB-WAN (`10.116.2.0/30`), forming a dual-ASBR EIGRP Named Mode ↔ OSPF boundary.',
    addedDevices: [
      {
        id: 'OSPF-MERGER',
        hostname: 'OSPF-MERGER',
        role: 'Acquired OSPF Area 0 Site',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.16.1/32',
        placementSide: 'top',
        extraInterfaces: [
          {
            name: 'Loopback172',
            ipAddress: '172.26.10.1/24',
            description: 'Acquired OSPF Campus LAN',
          },
        ],
        baseConfig: [
          'hostname OSPF-MERGER',
          'interface Loopback0',
          ' ip address 10.254.16.1 255.255.255.255',
          ' no shutdown',
          'interface Loopback172',
          ' ip address 172.26.10.1 255.255.255.0',
          ' no shutdown',
        ],
        protocols: ['OSPF'],
        badge: { label: 'Dual-ASBR OSPF Site', color: 'emerald' },
        stepCommands: [
          'router ospf 1',
          ' network 10.116.1.0 0.0.0.3 area 0',
          ' network 10.116.2.0 0.0.0.3 area 0',
          ' network 172.26.10.0 0.0.0.255 area 0',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-6-merger-r2',
        source: 'r2',
        target: 'OSPF-MERGER',
        targetIntf: 'Gi1',
        subnet: '10.116.1.0/30',
        sourceIp: '10.116.1.1',
        targetIp: '10.116.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'OSPF ↔ EIGRP ASBR1', color: 'emerald', highlight: true },
      },
      {
        id: 'l-int-1-6-merger-r3',
        source: 'r3',
        target: 'OSPF-MERGER',
        targetIntf: 'Gi2',
        subnet: '10.116.2.0/30',
        sourceIp: '10.116.2.1',
        targetIp: '10.116.2.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'OSPF ↔ EIGRP ASBR2', color: 'amber', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'router eigrp HQ_NAMED',
          ' address-family ipv4 unicast autonomous-system 100',
          '  topology base',
          '   redistribute ospf 1 metric 10000 100 255 1 1500 route-map OSPF_TO_EIGRP',
        ],
      },
      {
        device: 'r3',
        commands: [
          'router eigrp HQ_NAMED',
          ' address-family ipv4 unicast autonomous-system 100',
          '  topology base',
          '   redistribute ospf 1 metric 10000 100 255 1 1500 route-map OSPF_TO_EIGRP',
        ],
      },
    ],
    verificationCommands: [
      'show eigrp address-family ipv4 topology 172.26.10.0/24',
      'show ip route 172.26.10.0',
    ],
    troubleshootingTwist:
      'Redistributed routes from OSPF-MERGER never enter EIGRP Named Mode because the 5-component seed metric (`bandwidth delay reliability load mtu`) was omitted, or cause a feedback loop when `route-map` tag filtering is skipped on R3-BB-WAN.',
  },
  {
    id: 'int-1-6x2-3-dmvpn-eigrp-split-horizon',
    requiredMasteredTopicId: 'dmvpn-architecture',
    requiredTopicTitle: 'DMVPN Phases 1–3, NHRP & IPsec',
    requiredBlueprintCode: '2.3',
    applicableToTopicIds: ['eigrp-advanced'],
    title: 'DMVPN Phase 3 Multi-Spoke Overlay: Split-Horizon, `no next-hop-self` & Stubs',
    summary:
      'Extends R4-Dist-Hub as a DMVPN Phase 3 Hub with two remote EIGRP spokes (`DMVPN-SPK1` & `DMVPN-SPK2`) protected by concentric `IPsec IKEv2 ⊃ mGRE` tunnels, requiring `no split-horizon`, `no next-hop-self`, and `eigrp stub` on spokes.',
    topologyImpact:
      'Adds `DMVPN-SPK1` (`10.116.3.0/30`) and `DMVPN-SPK2` (`10.116.4.0/30`) off R4-Dist-Hub with two concentric `IPsec IKEv2 ⊃ mGRE` overlay arcs.',
    addedDevices: [
      {
        id: 'DMVPN-SPK1',
        hostname: 'DMVPN-SPK1',
        role: 'DMVPN EIGRP Stub Spoke 1',
        deviceType: 'router',
        platform: 'Cisco IOS-XE ISR4331',
        loopbackIp: '10.254.16.2/32',
        placementSide: 'right',
        baseConfig: [
          'hostname DMVPN-SPK1',
          'interface Loopback0',
          ' ip address 10.254.16.2 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['EIGRP', 'DMVPN'],
        badge: { label: 'Stub Spoke 1', color: 'cyan' },
        stepCommands: [
          'interface Tunnel0',
          ' ip address 172.16.100.11 255.255.255.0',
          ' tunnel protection ipsec profile DMVPN_PROF',
          'router eigrp HQ_NAMED',
          ' address-family ipv4 unicast autonomous-system 100',
          '  eigrp stub connected summary',
        ],
      },
      {
        id: 'DMVPN-SPK2',
        hostname: 'DMVPN-SPK2',
        role: 'DMVPN EIGRP Stub Spoke 2',
        deviceType: 'router',
        platform: 'Cisco IOS-XE ISR4331',
        loopbackIp: '10.254.16.3/32',
        placementSide: 'bottom',
        baseConfig: [
          'hostname DMVPN-SPK2',
          'interface Loopback0',
          ' ip address 10.254.16.3 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['EIGRP', 'DMVPN'],
        badge: { label: 'Stub Spoke 2', color: 'cyan' },
        stepCommands: [
          'interface Tunnel0',
          ' ip address 172.16.100.12 255.255.255.0',
          ' tunnel protection ipsec profile DMVPN_PROF',
          'router eigrp HQ_NAMED',
          ' address-family ipv4 unicast autonomous-system 100',
          '  eigrp stub connected summary',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-6-spk1-r4',
        source: 'r4',
        target: 'DMVPN-SPK1',
        targetIntf: 'Gi1',
        subnet: '10.116.3.0/30',
        sourceIp: '10.116.3.1',
        targetIp: '10.116.3.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'DMVPN NBMA 1', color: 'amber' },
      },
      {
        id: 'l-int-1-6-spk2-r4',
        source: 'r4',
        target: 'DMVPN-SPK2',
        targetIntf: 'Gi1',
        subnet: '10.116.4.0/30',
        sourceIp: '10.116.4.1',
        targetIp: '10.116.4.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'DMVPN NBMA 2', color: 'amber' },
      },
    ],
    addedTunnels: [
      {
        id: 'tun-int-1-6-dmvpn1',
        source: 'r4',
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
        id: 'tun-int-1-6-dmvpn2',
        source: 'r4',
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
        device: 'r4',
        commands: [
          'router eigrp HQ_NAMED',
          ' address-family ipv4 unicast autonomous-system 100',
          '  af-interface Tunnel0',
          '   no split-horizon',
          '   no next-hop-self',
        ],
      },
    ],
    verificationCommands: [
      'show eigrp address-family ipv4 interfaces detail Tunnel0',
      'show dmvpn',
    ],
    troubleshootingTwist:
      'DMVPN-SPK1 and DMVPN-SPK2 learn R4-Dist-Hub’s LANs but cannot learn each other’s prefixes because EIGRP split-horizon is enabled by default on `Tunnel0`, and Phase 3 shortcuts break if `no next-hop-self` is omitted.',
  },

  // =========================================================================
  // 1.7 ospf-advanced (r1 R1-Remote A30, r2 R2-ABR1, r3 R3-ABR2, r6 R6-Stub A40, r4 R4-ABR3, r5 R5-ASBR A20)
  // =========================================================================
  {
    id: 'int-1-7x1-5-abr-nssa-summarization',
    requiredMasteredTopicId: 'route-summarization',
    requiredTopicTitle: 'Route Summarization',
    requiredBlueprintCode: '1.5',
    applicableToTopicIds: ['ospf-advanced'],
    title: 'ABR `area range` vs. NSSA ASBR `summary-address` & `not-advertise` Filter',
    summary:
      'Deploys Type-3 summarization (`area 30 range`) on R2-ABR1, demonstrates why internal NSSA ASBR `summary-address` on R5-ASBR fails to summarize into Area 0 (requiring `area 20 range` on translator R4-ABR3), and uses `not-advertise` for stealth filtering.',
    topologyImpact:
      'Places Type-3 (`r2`), Type-7→5 (`r4`), and `not-advertise` summary boundaries directly onto the existing multi-area OSPF ABRs.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r3',
        protocolBadge: 'A30 Range /21',
        color: 'cyan',
        highlight: true,
      },
      {
        source: 'r3',
        target: 'r4',
        protocolBadge: 'A20 7→5 Range',
        color: 'emerald',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r2', label: 'area 30 range', color: 'cyan' },
      { device: 'r5', label: 'Type-7 ≠ Summary', color: 'amber' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'router ospf 1',
          ' area 30 range 10.30.0.0 255.255.248.0',
        ],
      },
      {
        device: 'r4',
        commands: [
          'router ospf 1',
          ' area 20 range 192.168.200.0 255.255.252.0',
          ' area 20 range 192.168.250.0 255.255.255.0 not-advertise',
        ],
      },
    ],
    verificationCommands: [
      'show ip ospf database summary',
      'show ip ospf database external',
    ],
    troubleshootingTwist:
      'Configuring `summary-address` on R5-ASBR inside Area 20 NSSA has no effect on Area 0 Type-5 LSAs; NSSA external summaries must be placed on the translating ABR (R4-ABR3) using `area 20 range`.',
  },
  {
    id: 'int-1-7x3-2-vl-hmac-auth-trap',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['ospf-advanced'],
    title: 'Area 0 HMAC-SHA-256 Auth Breaking Virtual-Link & CoPP IP-89 Allowance',
    summary:
      'Enables Area 0 cryptographic authentication (`area 0 authentication key-chain`) on R3-ABR2 and R4-ABR3—immediately tearing down the Area 10 Virtual-Link because a Virtual-Link belongs to Area 0! Fix by authenticating the `virtual-link` and permitting IP 89 in CoPP.',
    topologyImpact:
      'Hardens Area 0 and the `R2-ABR1 ↔ R3-ABR2` Virtual-Link with HMAC-SHA-256 key-chains and CoPP protocol 89 protection.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r3',
        target: 'r4',
        protocolBadge: 'OSPF HMAC-SHA256',
        color: 'rose',
        highlight: true,
      },
      {
        source: 'r2',
        target: 'r3',
        protocolBadge: 'VL Auth Required',
        color: 'rose',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r2', label: 'VL Key-Chain Auth', color: 'rose' },
      { device: 'r3', label: 'Area 0 + CoPP 89', color: 'rose' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'key chain OSPF_A0',
          ' key 1',
          '  key-string Area0Secr3t!',
          '  cryptographic-algorithm hmac-sha-256',
          'router ospf 1',
          ' area 10 virtual-link 10.255.7.3 authentication key-chain OSPF_A0',
        ],
      },
      {
        device: 'r3',
        commands: [
          'router ospf 1',
          ' area 0 authentication key-chain OSPF_A0',
          ' area 10 virtual-link 10.255.7.2 authentication key-chain OSPF_A0',
        ],
      },
    ],
    verificationCommands: [
      'show ip ospf virtual-links',
      'show ip ospf interface GigabitEthernet2 | include Cryptographic',
    ],
    troubleshootingTwist:
      'Enabling `area 0 authentication key-chain` on R3-ABR2 silently kills the Virtual-Link to R2-ABR1 and strands Area 30 again—because Virtual-Links are logical Area 0 interfaces and inherit Area 0’s auth requirement.',
  },
  {
    id: 'int-1-7x1-3-dual-nssa-translator',
    requiredMasteredTopicId: 'loop-prevention',
    requiredTopicTitle: 'Loop Prevention Mechanisms',
    requiredBlueprintCode: '1.3',
    applicableToTopicIds: ['ospf-advanced'],
    title: 'Dual-ABR NSSA Type-7→5 Translator Election (RFC 3101) & FA Loops',
    summary:
      'Adds a redundant Area 0/20 ABR (`R4B-ABR4`) with a higher Router-ID (`10.255.7.44`) to trigger RFC 3101 Type-7→5 translator election, deterministic `translate type7 always` control, and Type-7 Forwarding Address (FA) reachability checks.',
    topologyImpact:
      'Adds `R4B-ABR4` linked to `r3` Area 0 (`10.117.1.0/30`) and `r5` Area 20 (`10.117.2.0/30`), creating a real dual-ABR NSSA translator diamond.',
    addedDevices: [
      {
        id: 'R4B-ABR4',
        hostname: 'R4B-ABR4',
        role: 'Backup Area 0/20 ABR (Higher RID)',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.255.7.44/32',
        placementSide: 'bottom',
        baseConfig: [
          'hostname R4B-ABR4',
          'interface Loopback0',
          ' ip address 10.255.7.44 255.255.255.255',
          ' no shutdown',
        ],
        protocols: ['OSPF'],
        badge: { label: 'RFC 3101 Winner', color: 'emerald' },
        stepCommands: [
          'router ospf 1',
          ' router-id 10.255.7.44',
          ' area 20 nssa no-summary translate type7 always',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-7-r4b-r3',
        source: 'r3',
        target: 'R4B-ABR4',
        targetIntf: 'Gi1',
        subnet: '10.117.1.0/30',
        sourceIp: '10.117.1.1',
        targetIp: '10.117.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'OSPF A0 Backup', color: 'blue' },
        anchorIntfCommands: ['ip ospf 1 area 0', 'ip ospf network point-to-point'],
        newDeviceIntfCommands: ['ip ospf 1 area 0', 'ip ospf network point-to-point'],
      },
      {
        id: 'l-int-1-7-r4b-r5',
        source: 'r5',
        target: 'R4B-ABR4',
        targetIntf: 'Gi2',
        subnet: '10.117.2.0/30',
        sourceIp: '10.117.2.1',
        targetIp: '10.117.2.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'NSSA Translator', color: 'emerald', highlight: true },
        anchorIntfCommands: ['ip ospf 1 area 20', 'ip ospf network point-to-point'],
        newDeviceIntfCommands: ['ip ospf 1 area 20', 'ip ospf network point-to-point'],
      },
    ],
    configSnippets: [
      {
        device: 'r4',
        commands: [
          'router ospf 1',
          ' ! Lower RID (10.255.7.4 < 10.255.7.44) yields translation to R4B-ABR4 unless `translate type7 always` is set',
          ' area 20 nssa no-summary',
        ],
      },
    ],
    verificationCommands: [
      'show ip ospf | include translator',
      'show ip ospf database external 192.168.200.0',
    ],
    troubleshootingTwist:
      'External route `192.168.200.0/24` vanishes from Area 0 when R4B-ABR4 becomes the sole translator because R3-ABR2 cannot reach the Type-7 Forwarding Address (`10.20.45.2`) if Area 20’s `/30` is suppressed by `area 20 nssa translate type7 suppress-fa`.',
  },

  // =========================================================================
  // 1.8 bgp-advanced (r1 R1-iBGP-RR, r2 R2-Edge-A, r3 R3-Edge-B, r4 R4-ISP-Alpha, r5 R5-ISP-Beta)
  // =========================================================================
  {
    id: 'int-1-8x1-2-anti-transit-communities',
    requiredMasteredTopicId: 'route-maps-pbr',
    requiredTopicTitle: 'Route Maps & Policy-Based Routing',
    requiredBlueprintCode: '1.2',
    applicableToTopicIds: ['bgp-advanced'],
    title: 'Anti-Transit AS Filtering (`^$`) & `no-export` Community Propagation',
    summary:
      'Prevents dual-homed AS 65100 from accidentally becoming a transit path between R4-ISP-Alpha and R5-ISP-Beta using `ip as-path access-list 1 permit ^$`, `no-export` communities on edges, and `send-community` on R1-iBGP-RR.',
    topologyImpact:
      'Enforces outbound AS-path filtering on R2-Edge-A/R3-Edge-B and community preservation across R1-iBGP-RR.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r4',
        protocolBadge: 'Anti-Transit ^$',
        color: 'violet',
        highlight: true,
      },
      {
        source: 'r3',
        target: 'r5',
        protocolBadge: 'Anti-Transit ^$',
        color: 'violet',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r1', label: 'send-community', color: 'violet' },
    ],
    configSnippets: [
      {
        device: 'r1',
        commands: [
          'router bgp 65100',
          ' neighbor 10.255.8.2 send-community both',
          ' neighbor 10.255.8.3 send-community both',
        ],
      },
      {
        device: 'r2',
        commands: [
          'ip as-path access-list 1 permit ^$',
          'route-map RM_LOCAL_ONLY permit 10',
          ' match as-path 1',
          'router bgp 65100',
          ' neighbor 192.0.2.2 route-map RM_LOCAL_ONLY out',
        ],
      },
    ],
    verificationCommands: [
      'show ip bgp neighbors 192.0.2.2 advertised-routes',
      'show ip bgp community no-export',
    ],
    troubleshootingTwist:
      'Customer prefixes tagged `no-export` by R2-Edge-A still leak out R3-Edge-B to R5-ISP-Beta because `send-community` was omitted on R1-iBGP-RR, stripping the well-known community in transit.',
  },
  {
    id: 'int-1-8x1-5-bgp-aggregate-unsuppress',
    requiredMasteredTopicId: 'route-summarization',
    requiredTopicTitle: 'Route Summarization',
    requiredBlueprintCode: '1.5',
    applicableToTopicIds: ['bgp-advanced'],
    title: 'BGP `aggregate-address ... summary-only` & Selective `unsuppress-map`',
    summary:
      'Aggregates internal `/24` blocks into `192.168.0.0/22` on R2-Edge-A and R3-Edge-B, then selectively leaks a specific `/24` out R2-Edge-A using `unsuppress-map` for longest-prefix inbound traffic engineering.',
    topologyImpact:
      'Configures `aggregate-address` + `unsuppress-map` on R2-Edge-A (preferring ISP-Alpha inbound for the VIP `/24`).',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r4',
        protocolBadge: '/22 + unsuppress /24',
        color: 'cyan',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r2', label: 'Aggregate + Unsuppress', color: 'cyan' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'ip prefix-list PL_VIP_24 permit 192.168.2.0/24',
          'route-map RM_UNSUPPRESS_VIP permit 10',
          ' match ip address prefix-list PL_VIP_24',
          'router bgp 65100',
          ' aggregate-address 192.168.0.0 255.255.252.0 summary-only as-set',
          ' neighbor 192.0.2.2 unsuppress-map RM_UNSUPPRESS_VIP',
        ],
      },
    ],
    verificationCommands: [
      'show ip bgp 192.168.0.0/22',
      'show ip bgp neighbors 192.0.2.2 advertised-routes',
    ],
    troubleshootingTwist:
      'Inbound traffic for `192.168.2.0/24` stops returning if R2-Edge-A’s link to R4-ISP-Alpha fails and `192.168.0.0/22` is missing from R3-Edge-B—or if `aggregate-address` creates a `Null0` route without at least one active component route in the BGP table.',
  },
  {
    id: 'int-1-8x3-2-bgp-gtsm-maxprefix',
    requiredMasteredTopicId: 'router-security-copp-urpf',
    requiredTopicTitle: 'Router Security: uRPF, CoPP & ACLs',
    requiredBlueprintCode: '3.2',
    applicableToTopicIds: ['bgp-advanced'],
    title: 'eBGP GTSM (`ttl-security`), TCP MD5, `maximum-prefix` & CoPP TCP-179',
    summary:
      'Hardens R2-Edge-A ↔ R4-ISP-Alpha and R3-Edge-B ↔ R5-ISP-Beta against BGP session hijacking and route-table exhaustion using GTSM (`ttl-security hops 1`), MD5 passwords, `maximum-prefix`, and CoPP TCP-179 protection.',
    topologyImpact:
      'Locks down both upstream eBGP sessions with TTL=255 validation, MD5 auth, prefix caps, and CoPP TCP 179 allowance.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r4',
        protocolBadge: 'GTSM + MD5 + MaxPfx',
        color: 'rose',
        highlight: true,
      },
      {
        source: 'r3',
        target: 'r5',
        protocolBadge: 'GTSM + MD5 + MaxPfx',
        color: 'rose',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r3', label: 'GTSM + CoPP 179', color: 'rose' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'router bgp 65100',
          ' neighbor 192.0.2.2 password BgpEdgeS3cret!',
          ' neighbor 192.0.2.2 ttl-security hops 1',
          ' neighbor 192.0.2.2 maximum-prefix 500 80 restart 5',
        ],
      },
    ],
    verificationCommands: [
      'show ip bgp neighbors 192.0.2.2 | include TTL|Prefix|MD5',
      'show policy-map control-plane',
    ],
    troubleshootingTwist:
      'Configuring `ttl-security hops 1` on R2-Edge-A without updating R4-ISP-Alpha drops the eBGP session immediately because R4 still sends packets with TTL=1 instead of TTL=255.',
  },
  {
    id: 'int-1-8x1-1-bgp-backdoor-partner',
    requiredMasteredTopicId: 'ad-route-selection',
    requiredTopicTitle: 'Administrative Distance & Route Selection',
    requiredBlueprintCode: '1.1',
    applicableToTopicIds: ['bgp-advanced'],
    title: 'Private OSPF Link vs. ISP eBGP (`network ... backdoor` AD 200)',
    summary:
      'Attaches a partner router (`PARTNER-BKP`) reached via both a private OSPF link to R2-Edge-A (AD 110) and ISP-Alpha eBGP (AD 20), demonstrating why `network ... backdoor` is required to stop hairpinning private traffic over the Internet.',
    topologyImpact:
      'Adds `PARTNER-BKP` dual-linked to R2-Edge-A (`10.118.1.0/30` OSPF) and R4-ISP-Alpha (`10.118.2.0/30` eBGP AS 65510).',
    addedDevices: [
      {
        id: 'PARTNER-BKP',
        hostname: 'PARTNER-BKP',
        role: 'Dual-Homed Partner (OSPF + eBGP)',
        deviceType: 'router',
        platform: 'Cisco IOS-XE CSR1000v',
        loopbackIp: '10.254.18.1/32',
        placementSide: 'top',
        extraInterfaces: [
          {
            name: 'Loopback50',
            ipAddress: '172.16.50.1/24',
            description: 'Partner Prefix (Private + ISP)',
          },
        ],
        baseConfig: [
          'hostname PARTNER-BKP',
          'interface Loopback0',
          ' ip address 10.254.18.1 255.255.255.255',
          ' no shutdown',
          'interface Loopback50',
          ' ip address 172.16.50.1 255.255.255.0',
          ' no shutdown',
        ],
        protocols: ['BGP', 'OSPF'],
        badge: { label: 'AS 65510 · Backdoor', color: 'amber' },
        stepCommands: [
          'router ospf 1',
          ' network 10.118.1.0 0.0.0.3 area 0',
          ' network 172.16.50.0 0.0.0.255 area 0',
          'router bgp 65510',
          ' network 172.16.50.0 mask 255.255.255.0',
          ' neighbor 10.118.2.1 remote-as 65001',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-8-partner-r2',
        source: 'r2',
        target: 'PARTNER-BKP',
        targetIntf: 'Gi1',
        subnet: '10.118.1.0/30',
        sourceIp: '10.118.1.1',
        targetIp: '10.118.1.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'Private OSPF (AD 110)', color: 'emerald', highlight: true },
        anchorIntfCommands: ['ip ospf 1 area 0'],
      },
      {
        id: 'l-int-1-8-partner-r4',
        source: 'r4',
        target: 'PARTNER-BKP',
        targetIntf: 'Gi2',
        subnet: '10.118.2.0/30',
        sourceIp: '10.118.2.1',
        targetIp: '10.118.2.2',
        linkType: 'ethernet',
        overlay: { protocolBadge: 'eBGP Hairpin (AD 20)', color: 'amber' },
      },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'router bgp 65100',
          ' network 172.16.50.0 mask 255.255.255.0 backdoor',
        ],
      },
    ],
    verificationCommands: [
      'show ip route 172.16.50.0',
      'show ip bgp 172.16.50.0/24',
    ],
    troubleshootingTwist:
      'R2-Edge-A sends traffic for `172.16.50.0/24` through R4-ISP-Alpha (eBGP AD 20) instead of the direct private OSPF link (AD 110) until `network 172.16.50.0 mask 255.255.255.0 backdoor` is added.',
  },

  // =========================================================================
  // 1.9 vrf-lite (r1 R1-Access-PE, r2 R2-Dist-VRF, r3 R3-Core-PE, r4 R4-Shared-Svc, r5 R5-Guest-Edge FW)
  // =========================================================================
  {
    id: 'int-1-9x1-2-vrf-aware-pbr',
    requiredMasteredTopicId: 'route-maps-pbr',
    requiredTopicTitle: 'Route Maps & Policy-Based Routing',
    requiredBlueprintCode: '1.2',
    applicableToTopicIds: ['vrf-lite'],
    title: 'VRF-Aware PBR (`set ip vrf ... next-hop`) Without Full Route Leaking',
    summary:
      'Applies VRF-aware Policy-Based Routing on R2-Dist-VRF so specific `VRF CORP` web traffic is steered through `VRF GUEST` toward R5-Guest-Edge firewall without leaking the entire `VRF GUEST` RIB into `VRF CORP`.',
    topologyImpact:
      'Enforces `set ip vrf GUEST next-hop` on R2-Dist-VRF’s `VRF CORP` ingress subinterface toward R5-Guest-Edge.',
    addedDevices: [],
    addedLinks: [],
    addedLinkOverlays: [
      {
        source: 'r2',
        target: 'r3',
        protocolBadge: 'VRF-Aware PBR',
        color: 'violet',
        highlight: true,
      },
    ],
    addedNodeBadges: [
      { device: 'r2', label: 'set ip vrf GUEST', color: 'violet' },
    ],
    configSnippets: [
      {
        device: 'r2',
        commands: [
          'route-map RM_CORP_TO_FW permit 10',
          ' match ip address ACL_CORP_WEB',
          ' set ip vrf GUEST next-hop 10.9.35.2',
          'interface GigabitEthernet1.10',
          ' vrf forwarding CORP',
          ' ip policy route-map RM_CORP_TO_FW',
        ],
      },
    ],
    verificationCommands: [
      'show ip policy',
      'show route-map RM_CORP_TO_FW',
    ],
    troubleshootingTwist:
      'Using plain `set ip next-hop` inside a `VRF CORP` interface looks up the next-hop inside `VRF CORP` and fails silently; cross-VRF PBR steering requires `set ip vrf <VRF_NAME> next-hop`.',
  },
  {
    id: 'int-1-9x1-4-vrf-eigrp-ospf-redist',
    requiredMasteredTopicId: 'route-redistribution',
    requiredTopicTitle: 'Route Redistribution',
    requiredBlueprintCode: '1.4',
    applicableToTopicIds: ['vrf-lite'],
    title: 'Per-VRF EIGRP-to-OSPF Redistribution & `capability vrf-lite` DN-Bit Guard',
    summary:
      'Attaches a legacy EIGRP Named Mode branch (`BRANCH-EIGRP`) inside `VRF CORP` off R1-Access-PE, requiring VRF-aware seed metrics and `capability vrf-lite` so OSPF VRF routes do not get dropped by DN-bit checks.',
    topologyImpact:
      'Adds `BRANCH-EIGRP` (`10.119.1.0/30` in `VRF CORP`) attached to R1-Access-PE with per-VRF EIGRP ↔ OSPF mutual redistribution.',
    addedDevices: [
      {
        id: 'BRANCH-EIGRP',
        hostname: 'BRANCH-EIGRP',
        role: 'VRF CORP EIGRP Branch',
        deviceType: 'router',
        platform: 'Cisco IOS-XE ISR4331',
        loopbackIp: '10.254.19.1/32',
        placementSide: 'left',
        extraInterfaces: [
          {
            name: 'Loopback10',
            ipAddress: '172.19.10.1/24',
            description: 'VRF CORP EIGRP Branch LAN',
          },
        ],
        baseConfig: [
          'hostname BRANCH-EIGRP',
          'interface Loopback0',
          ' ip address 10.254.19.1 255.255.255.255',
          ' no shutdown',
          'interface Loopback10',
          ' ip address 172.19.10.1 255.255.255.0',
          ' no shutdown',
        ],
        protocols: ['EIGRP', 'VRF'],
        badge: { label: 'VRF CORP EIGRP', color: 'amber' },
        stepCommands: [
          'router eigrp VRF_NAMED',
          ' address-family ipv4 unicast autonomous-system 100',
          '  network 10.119.1.0 0.0.0.3',
          '  network 172.19.10.0 0.0.0.255',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-9-brancheigrp-r1',
        source: 'r1',
        target: 'BRANCH-EIGRP',
        targetIntf: 'Gi1',
        subnet: '10.119.1.0/30',
        sourceIp: '10.119.1.1',
        targetIp: '10.119.1.2',
        linkType: 'ethernet',
        anchorVrf: 'CORP',
        overlay: { protocolBadge: 'VRF CORP EIGRP', color: 'amber', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'r1',
        commands: [
          'router eigrp VRF_NAMED',
          ' address-family ipv4 unicast vrf CORP autonomous-system 100',
          '  topology base',
          '   redistribute ospf 10 metric 10000 100 255 1 1500',
          'router ospf 10 vrf CORP',
          ' capability vrf-lite',
          ' redistribute eigrp 100 subnets',
        ],
      },
    ],
    verificationCommands: [
      'show ip route vrf CORP',
      'show ip eigrp vrf CORP topology',
    ],
    troubleshootingTwist:
      'OSPF VRF routes on R1-Access-PE remain in the LSDB yet never enter the `VRF CORP` RIB—preventing redistribution toward BRANCH-EIGRP—until `capability vrf-lite` disables the MPLS PE DN-bit loop check.',
  },
  {
    id: 'int-1-9x4-2-vrf-dhcp-option-vpn',
    requiredMasteredTopicId: 'dhcp-ipv4-ipv6',
    requiredTopicTitle: 'DHCPv4, DHCPv6 & SLAAC',
    requiredBlueprintCode: '4.2',
    applicableToTopicIds: ['vrf-lite'],
    title: 'Multi-Tenant Overlapping-IP DHCP Relay via Option 82 VPN Sub-Option',
    summary:
      'Attaches a central shared-services DHCP server (`VRF-DHCP`) off R4-Shared-Svc so both `VRF CORP` and `VRF GUEST` can request overlapping `10.10.10.0/24` leases using `ip dhcp relay information option vpn`.',
    topologyImpact:
      'Adds `VRF-DHCP` (`10.119.20.10/24` in `VRF SHARED`) off R4-Shared-Svc serving overlapping customer VRFs.',
    addedDevices: [
      {
        id: 'VRF-DHCP',
        hostname: 'VRF-DHCP',
        role: 'Central VRF-Aware DHCP Server',
        deviceType: 'server',
        platform: 'ISC Kea / IOS-XE DHCP',
        placementSide: 'top',
        baseConfig: [
          '! IP: 10.119.20.10/24 (VRF SHARED)',
          '! Option 82 Sub-Option 151 (VPN ID / VRF Name) enabled',
        ],
        protocols: ['DHCP', 'VRF'],
        badge: { label: 'Opt82 VPN Server', color: 'blue' },
        stepCommands: [
          '! Distinguish VRF CORP vs VRF GUEST overlapping scopes via Option 82 sub-option 151',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-9-vrfdhcp-r4',
        source: 'r4',
        target: 'VRF-DHCP',
        targetIntf: 'eth0',
        subnet: '10.119.20.0/24',
        sourceIp: '10.119.20.1',
        targetIp: '10.119.20.10',
        linkType: 'ethernet',
        anchorVrf: 'SHARED',
        overlay: { protocolBadge: 'Opt82 VPN Relay', color: 'blue', highlight: true },
      },
    ],
    configSnippets: [
      {
        device: 'r1',
        commands: [
          'ip dhcp relay information option',
          'ip dhcp relay information option vpn',
          'interface GigabitEthernet1/0/1.10',
          ' ip helper-address vrf SHARED 10.119.20.10',
        ],
      },
    ],
    verificationCommands: [
      'show ip dhcp relay information trusted-sources',
      'show ip route vrf SHARED',
    ],
    troubleshootingTwist:
      'VRF-DHCP fails to distinguish `VRF CORP` and `VRF GUEST` requests—or drops replies—when `ip dhcp relay information option vpn` is omitted on R1-Access-PE.',
  },
  {
    id: 'int-1-9x4-1-oob-mgmt-vrf',
    requiredMasteredTopicId: 'device-management',
    requiredTopicTitle: 'Device Management: SSH, SNMPv3 & Syslog',
    requiredBlueprintCode: '4.1',
    applicableToTopicIds: ['vrf-lite'],
    title: 'Dedicated `VRF MGMT` Out-of-Band Isolation for SSH, NTP, Syslog & SNMPv3',
    summary:
      'Attaches an out-of-band telemetry/management host (`OOB-MGMT`) inside `vrf MGMT` off R3-Core-PE, enforcing `vrf MGMT` bindings on Syslog, NTP, SNMPv3, and `access-class ... vrf-also`.',
    topologyImpact:
      'Adds `OOB-MGMT` (`10.119.30.20/24` in `vrf MGMT`) off R3-Core-PE with an isolated `OOB VRF MGMT` domain.',
    addedDevices: [
      {
        id: 'OOB-MGMT',
        hostname: 'OOB-MGMT',
        role: 'OOB Telemetry & SSH Bastion',
        deviceType: 'server',
        platform: 'Linux OOB Bastion',
        placementSide: 'bottom',
        baseConfig: [
          '! IP: 10.119.30.20/24 (VRF MGMT)',
          '! Services: SSH Bastion, NTPv4, Syslog (514), SNMPv3 Trap Receiver',
        ],
        protocols: ['VRF', 'Management'],
        badge: { label: 'VRF MGMT · .30.20', color: 'rose' },
        stepCommands: [
          '! Receive isolated out-of-band Syslog/NTP/SNMPv3 traffic inside VRF MGMT',
        ],
      },
    ],
    addedLinks: [
      {
        id: 'l-int-1-9-oob-r3',
        source: 'r3',
        target: 'OOB-MGMT',
        targetIntf: 'eth0',
        subnet: '10.119.30.0/24',
        sourceIp: '10.119.30.1',
        targetIp: '10.119.30.20',
        linkType: 'ethernet',
        anchorVrf: 'MGMT',
        overlay: { protocolBadge: 'VRF MGMT OOB', color: 'rose', highlight: true },
      },
    ],
    addedZones: [
      {
        id: 'zone-int-1-9-oob-mgmt',
        label: 'OOB VRF MGMT',
        sublabel: '10.119.30.0/24 Isolated',
        color: 'rose',
        members: ['OOB-MGMT'],
        dashed: true,
      },
    ],
    configSnippets: [
      {
        device: 'r3',
        commands: [
          'vrf definition MGMT',
          ' address-family ipv4',
          'logging host 10.119.30.20 vrf MGMT',
          'ntp server vrf MGMT 10.119.30.20',
          'line vty 0 15',
          ' access-class ACL_OOB_SSH in vrf-also',
        ],
      },
    ],
    verificationCommands: [
      'show ip route vrf MGMT',
      'show ntp associations',
      'show logging | include 10.119.30.20',
    ],
    troubleshootingTwist:
      'Administrators on OOB-MGMT get connection refused over SSH until `vrf-also` is added to VTY `access-class`, and Syslog/NTP packets silently fail if `vrf MGMT` is omitted.',
  },
];
