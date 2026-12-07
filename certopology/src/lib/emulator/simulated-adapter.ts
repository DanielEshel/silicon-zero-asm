import type {
  EmulatorConnectionConfig,
  ProtocolNeighbor,
  RouteEntry,
  TopologyGraph,
  TopologyInterface,
  TopologyNode,
} from '@/types/topology';
import type {
  EmulatorAdapter,
  EmulatorHealthResult,
  EmulatorProjectSummary,
} from './adapter';

// ---------------------------------------------------------------------------
// Preset 1: enarsi-l3-core
// ---------------------------------------------------------------------------

const ENARSI_L3_CORE: TopologyGraph = {
  id: 'enarsi-l3-core',
  name: 'Enterprise Dual-Core Redistribution & BGP Lab',
  description:
    'Multi-area OSPF (Area 0/10), EIGRP Named Mode AS 100, mutual tag-based redistribution with loop prevention, PBR, VRF-Lite (CORP-GUEST), and eBGP edge peering.',
  source: 'simulated',
  topicIds: [
    'ad-route-selection',
    'route-maps-pbr',
    'loop-prevention',
    'route-redistribution',
    'route-summarization',
    'eigrp-advanced',
    'ospf-advanced',
    'bgp-advanced',
    'vrf-lite',
  ],
  nodes: [
    {
      id: 'R1-OSPF-Edge',
      label: 'R1-OSPF-Edge',
      hostname: 'R1-OSPF-Edge',
      role: 'router',
      platform: 'Cisco IOS-XE CSR1000v (17.9.4a)',
      position: { x: 80, y: 200 },
      managementIp: '10.255.1.1',
      status: 'running',
      activeProtocols: ['OSPF', 'VRF'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.255.1.1',
          subnetMask: '255.255.255.255',
          status: 'up',
          area: '10',
          description: 'OSPF Router-ID',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.10.12.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          area: '10',
          description: 'Uplink to R2-Core-ABR (Area 10)',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '10.10.1.1',
          subnetMask: '255.255.255.0',
          status: 'up',
          area: '10',
          description: 'Campus Access LAN + PBR Policy',
        },
        {
          name: 'GigabitEthernet0/1.50',
          ipAddress: '192.168.50.1',
          subnetMask: '255.255.255.0',
          status: 'up',
          vrf: 'CORP-GUEST',
          description: 'Guest VLAN 50 (VRF-Lite)',
        },
      ],
      neighbors: [
        {
          protocol: 'OSPF',
          neighborId: '10.255.1.2',
          neighborIp: '10.10.12.2',
          localInterface: 'GigabitEthernet0/0',
          state: 'FULL/DR',
          extra: 'Area 10',
        },
      ],
      routingTable: [
        {
          prefix: '10.10.1.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'GigabitEthernet0/1',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '10.10.12.0/30',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'GigabitEthernet0/0',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '10.20.0.0/16',
          protocol: 'O IA',
          nextHop: '10.10.12.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 2,
        },
        {
          prefix: '10.40.0.0/22',
          protocol: 'O E2',
          nextHop: '10.10.12.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 20,
        },
        {
          prefix: '0.0.0.0/0',
          protocol: 'O*E2',
          nextHop: '10.10.12.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 1,
        },
        {
          prefix: '192.168.50.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'GigabitEthernet0/1.50',
          ad: 0,
          metric: 0,
          vrf: 'CORP-GUEST',
        },
      ],
      runningConfig: `!
hostname R1-OSPF-Edge
!
vrf definition CORP-GUEST
 rd 65100:50
 !
 address-family ipv4
 exit-address-family
!
interface Loopback0
 description OSPF Router-ID
 ip address 10.255.1.1 255.255.255.255
 ip ospf 1 area 10
!
interface GigabitEthernet0/0
 description Uplink to R2-Core-ABR (Area 10)
 ip address 10.10.12.1 255.255.255.252
 ip ospf network point-to-point
 ip ospf 1 area 10
 no shutdown
!
interface GigabitEthernet0/1
 description Campus Access LAN + PBR Policy
 ip address 10.10.1.1 255.255.255.0
 ip policy route-map PBR-VOICE-PATH
 ip ospf 1 area 10
 no shutdown
!
interface GigabitEthernet0/1.50
 description Guest VLAN 50 (VRF-Lite)
 encapsulation dot1Q 50
 vrf forwarding CORP-GUEST
 ip address 192.168.50.1 255.255.255.0
 no shutdown
!
ip access-list extended ACL-VOICE-VLAN
 permit udp 10.10.1.0 0.0.0.255 any range 16384 32767
!
route-map PBR-VOICE-PATH permit 10
 match ip address ACL-VOICE-VLAN
 set ip next-hop verify-availability 10.10.12.2 10 track 1
!
router ospf 1
 router-id 10.255.1.1
 area 10 stub
 passive-interface GigabitEthernet0/1
!`,
    },
    {
      id: 'R2-Core-ABR',
      label: 'R2-Core-ABR',
      hostname: 'R2-Core-ABR',
      role: 'router',
      platform: 'Cisco IOS-XE CSR1000v (17.9.4a)',
      position: { x: 340, y: 200 },
      managementIp: '10.255.1.2',
      status: 'running',
      activeProtocols: ['OSPF', 'VRF'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.255.1.2',
          subnetMask: '255.255.255.255',
          status: 'up',
          area: '0',
          description: 'ABR Router-ID',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.10.12.2',
          subnetMask: '255.255.255.252',
          status: 'up',
          area: '10',
          description: 'Link to R1-OSPF-Edge (Area 10)',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '10.20.23.2',
          subnetMask: '255.255.255.252',
          status: 'up',
          area: '0',
          description: 'Backbone Link to R3-Redist-ASBR (Area 0)',
        },
        {
          name: 'GigabitEthernet0/2.50',
          ipAddress: '192.168.51.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          vrf: 'CORP-GUEST',
          description: 'VRF-Lite Trunk to R3',
        },
      ],
      neighbors: [
        {
          protocol: 'OSPF',
          neighborId: '10.255.1.1',
          neighborIp: '10.10.12.1',
          localInterface: 'GigabitEthernet0/0',
          state: 'FULL/BDR',
          extra: 'Area 10',
        },
        {
          protocol: 'OSPF',
          neighborId: '10.255.1.3',
          neighborIp: '10.20.23.3',
          localInterface: 'GigabitEthernet0/1',
          state: 'FULL/ -',
          extra: 'Area 0 (P2P)',
        },
      ],
      routingTable: [
        {
          prefix: '10.10.0.0/22',
          protocol: 'O',
          nextHop: '0.0.0.0',
          outInterface: 'Null0',
          ad: 110,
          metric: 2,
        },
        {
          prefix: '10.10.1.0/24',
          protocol: 'O',
          nextHop: '10.10.12.1',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 2,
        },
        {
          prefix: '10.40.0.0/22',
          protocol: 'O E2',
          nextHop: '10.20.23.3',
          outInterface: 'GigabitEthernet0/1',
          ad: 110,
          metric: 20,
        },
        {
          prefix: '0.0.0.0/0',
          protocol: 'O*E2',
          nextHop: '10.20.23.3',
          outInterface: 'GigabitEthernet0/1',
          ad: 110,
          metric: 1,
        },
      ],
      runningConfig: `!
hostname R2-Core-ABR
!
vrf definition CORP-GUEST
 rd 65100:50
 !
 address-family ipv4
 exit-address-family
!
interface Loopback0
 description ABR Router-ID
 ip address 10.255.1.2 255.255.255.255
 ip ospf 1 area 0
!
interface GigabitEthernet0/0
 description Link to R1-OSPF-Edge (Area 10)
 ip address 10.10.12.2 255.255.255.252
 ip ospf network point-to-point
 ip ospf 1 area 10
 no shutdown
!
interface GigabitEthernet0/1
 description Backbone Link to R3-Redist-ASBR (Area 0)
 ip address 10.20.23.2 255.255.255.252
 ip ospf network point-to-point
 ip ospf 1 area 0
 no shutdown
!
interface GigabitEthernet0/2.50
 description VRF-Lite Trunk to R3
 encapsulation dot1Q 50
 vrf forwarding CORP-GUEST
 ip address 192.168.51.1 255.255.255.252
 no shutdown
!
router ospf 1
 router-id 10.255.1.2
 area 10 stub no-summary
 area 10 range 10.10.0.0 255.255.252.0
!`,
    },
    {
      id: 'R3-Redist-ASBR',
      label: 'R3-Redist-ASBR',
      hostname: 'R3-Redist-ASBR',
      role: 'router',
      platform: 'Cisco IOS-XE CSR1000v (17.9.4a)',
      position: { x: 600, y: 200 },
      managementIp: '10.255.1.3',
      status: 'running',
      activeProtocols: ['OSPF', 'EIGRP', 'BGP', 'VRF'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.255.1.3',
          subnetMask: '255.255.255.255',
          status: 'up',
          area: '0',
          description: 'ASBR & BGP Router-ID',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.20.23.3',
          subnetMask: '255.255.255.252',
          status: 'up',
          area: '0',
          description: 'OSPF Area 0 to R2-Core-ABR',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '10.30.34.3',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'EIGRP AS 100 to R4-EIGRP-Branch',
        },
        {
          name: 'GigabitEthernet0/2',
          ipAddress: '198.51.100.2',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'eBGP Uplink to ISP1-BGP (AS 65001)',
        },
      ],
      neighbors: [
        {
          protocol: 'OSPF',
          neighborId: '10.255.1.2',
          neighborIp: '10.20.23.2',
          localInterface: 'GigabitEthernet0/0',
          state: 'FULL/ -',
          extra: 'Area 0 (P2P)',
        },
        {
          protocol: 'EIGRP',
          neighborId: '10.255.1.4',
          neighborIp: '10.30.34.4',
          localInterface: 'GigabitEthernet0/1',
          state: 'UP',
          extra: 'AS 100 | Hold 12 | SRTT 4ms',
        },
        {
          protocol: 'BGP',
          neighborId: '198.51.100.1',
          neighborIp: '198.51.100.1',
          localInterface: 'GigabitEthernet0/2',
          state: 'Established',
          extra: 'AS 65001 | PfxRcd: 4',
        },
      ],
      routingTable: [
        {
          prefix: '10.10.0.0/22',
          protocol: 'O IA',
          nextHop: '10.20.23.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 3,
        },
        {
          prefix: '10.40.0.0/22',
          protocol: 'D',
          nextHop: '10.30.34.4',
          outInterface: 'GigabitEthernet0/1',
          ad: 90,
          metric: 130816,
        },
        {
          prefix: '203.0.113.0/24',
          protocol: 'B',
          nextHop: '198.51.100.1',
          outInterface: 'GigabitEthernet0/2',
          ad: 20,
          metric: 0,
        },
        {
          prefix: '0.0.0.0/0',
          protocol: 'B*',
          nextHop: '198.51.100.1',
          outInterface: 'GigabitEthernet0/2',
          ad: 20,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname R3-Redist-ASBR
!
vrf definition CORP-GUEST
 rd 65100:50
 !
 address-family ipv4
 exit-address-family
!
interface Loopback0
 description ASBR & BGP Router-ID
 ip address 10.255.1.3 255.255.255.255
 ip ospf 1 area 0
!
interface GigabitEthernet0/0
 description OSPF Area 0 to R2-Core-ABR
 ip address 10.20.23.3 255.255.255.252
 ip ospf network point-to-point
 ip ospf 1 area 0
 no shutdown
!
interface GigabitEthernet0/1
 description EIGRP AS 100 to R4-EIGRP-Branch
 ip address 10.30.34.3 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/2
 description eBGP Uplink to ISP1-BGP (AS 65001)
 ip address 198.51.100.2 255.255.255.252
 no shutdown
!
route-map OSPF-TO-EIGRP deny 10
 match tag 90
!
route-map OSPF-TO-EIGRP permit 20
 set tag 110
!
route-map EIGRP-TO-OSPF deny 10
 match tag 110
!
route-map EIGRP-TO-OSPF permit 20
 set tag 90
!
route-map SET-LOCAL-PREF permit 10
 set local-preference 200
!
router ospf 1
 router-id 10.255.1.3
 default-information originate metric 1
 redistribute eigrp 100 route-map EIGRP-TO-OSPF
!
router eigrp CORP-CORE
 !
 address-family ipv4 unicast autonomous-system 100
  !
  topology base
   distance eigrp 90 170
   redistribute ospf 1 metric 100000 10 255 1 1500 route-map OSPF-TO-EIGRP
  exit-af-topology
  network 10.30.34.0 0.0.0.3
 exit-address-family
!
router bgp 65100
 bgp router-id 10.255.1.3
 bgp log-neighbor-changes
 neighbor 198.51.100.1 remote-as 65001
 !
 address-family ipv4
  network 10.10.0.0 mask 255.255.252.0
  network 10.40.0.0 mask 255.255.252.0
  neighbor 198.51.100.1 activate
  neighbor 198.51.100.1 route-map SET-LOCAL-PREF in
  maximum-paths 2
 exit-address-family
!`,
    },
    {
      id: 'R4-EIGRP-Branch',
      label: 'R4-EIGRP-Branch',
      hostname: 'R4-EIGRP-Branch',
      role: 'router',
      platform: 'Cisco IOS-XE CSR1000v (17.9.4a)',
      position: { x: 860, y: 120 },
      managementIp: '10.255.1.4',
      status: 'running',
      activeProtocols: ['EIGRP', 'VRF'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.255.1.4',
          subnetMask: '255.255.255.255',
          status: 'up',
          description: 'EIGRP Branch Router-ID',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.30.34.4',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'Uplink to R3-Redist-ASBR',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '10.40.1.1',
          subnetMask: '255.255.255.0',
          status: 'up',
          description: 'Branch Corp LAN (Summarized 10.40.0.0/22)',
        },
      ],
      neighbors: [
        {
          protocol: 'EIGRP',
          neighborId: '10.255.1.3',
          neighborIp: '10.30.34.3',
          localInterface: 'GigabitEthernet0/0',
          state: 'UP',
          extra: 'AS 100 | Hold 13 | Q Cnt: 0',
        },
      ],
      routingTable: [
        {
          prefix: '10.40.0.0/22',
          protocol: 'D',
          nextHop: '0.0.0.0',
          outInterface: 'Null0',
          ad: 5,
          metric: 128256,
        },
        {
          prefix: '10.40.1.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'GigabitEthernet0/1',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '10.10.0.0/22',
          protocol: 'D EX',
          nextHop: '10.30.34.3',
          outInterface: 'GigabitEthernet0/0',
          ad: 170,
          metric: 156160,
        },
      ],
      runningConfig: `!
hostname R4-EIGRP-Branch
!
vrf definition CORP-GUEST
 rd 65100:50
 !
 address-family ipv4
 exit-address-family
!
interface Loopback0
 description EIGRP Branch Router-ID
 ip address 10.255.1.4 255.255.255.255
!
interface GigabitEthernet0/0
 description Uplink to R3-Redist-ASBR
 ip address 10.30.34.4 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description Branch Corp LAN (Summarized 10.40.0.0/22)
 ip address 10.40.1.1 255.255.255.0
 no shutdown
!
router eigrp CORP-CORE
 !
 address-family ipv4 unicast autonomous-system 100
  !
  af-interface GigabitEthernet0/0
   summary-address 10.40.0.0 255.255.252.0
  exit-af-interface
  !
  af-interface GigabitEthernet0/1
   passive-interface
  exit-af-interface
  !
  topology base
   variance 2
  exit-af-topology
  network 10.30.34.0 0.0.0.3
  network 10.40.0.0 0.0.3.255
  eigrp stub connected summary
 exit-address-family
!`,
    },
    {
      id: 'ISP1-BGP',
      label: 'ISP1-BGP',
      hostname: 'ISP1-BGP',
      role: 'cloud',
      platform: 'Cisco IOS-XE ASR1001-X (AS 65001)',
      position: { x: 860, y: 310 },
      managementIp: '198.51.100.1',
      status: 'running',
      activeProtocols: ['BGP'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '203.0.113.1',
          subnetMask: '255.255.255.255',
          status: 'up',
          description: 'ISP Public Service Loopback',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '198.51.100.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'eBGP Peering to Enterprise R3 (AS 65100)',
        },
      ],
      neighbors: [
        {
          protocol: 'BGP',
          neighborId: '10.255.1.3',
          neighborIp: '198.51.100.2',
          localInterface: 'GigabitEthernet0/0',
          state: 'Established',
          extra: 'AS 65100 | PfxRcd: 2',
        },
      ],
      routingTable: [
        {
          prefix: '203.0.113.0/24',
          protocol: 'S',
          nextHop: '0.0.0.0',
          outInterface: 'Null0',
          ad: 1,
          metric: 0,
        },
        {
          prefix: '10.10.0.0/22',
          protocol: 'B',
          nextHop: '198.51.100.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 20,
          metric: 0,
        },
        {
          prefix: '10.40.0.0/22',
          protocol: 'B',
          nextHop: '198.51.100.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 20,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname ISP1-BGP
!
interface Loopback0
 description ISP Public Service Loopback
 ip address 203.0.113.1 255.255.255.255
!
interface GigabitEthernet0/0
 description eBGP Peering to Enterprise R3 (AS 65100)
 ip address 198.51.100.1 255.255.255.252
 no shutdown
!
router bgp 65001
 bgp router-id 203.0.113.1
 neighbor 198.51.100.2 remote-as 65100
 !
 address-family ipv4
  network 203.0.113.0 mask 255.255.255.0
  neighbor 198.51.100.2 activate
  neighbor 198.51.100.2 default-originate
 exit-address-family
!`,
    },
  ],
  links: [
    {
      id: 'l3-link-r1-r2',
      source: 'R1-OSPF-Edge',
      target: 'R2-Core-ABR',
      sourceInterface: 'Gi0/0',
      targetInterface: 'Gi0/0',
      subnet: '10.10.12.0/30',
      protocols: ['OSPF'],
      bandwidth: '1 Gbps',
      label: 'OSPF Area 10',
    },
    {
      id: 'l3-link-r2-r3',
      source: 'R2-Core-ABR',
      target: 'R3-Redist-ASBR',
      sourceInterface: 'Gi0/1',
      targetInterface: 'Gi0/0',
      subnet: '10.20.23.0/30',
      protocols: ['OSPF', 'VRF'],
      bandwidth: '10 Gbps',
      label: 'OSPF Area 0',
    },
    {
      id: 'l3-link-r3-r4',
      source: 'R3-Redist-ASBR',
      target: 'R4-EIGRP-Branch',
      sourceInterface: 'Gi0/1',
      targetInterface: 'Gi0/0',
      subnet: '10.30.34.0/30',
      protocols: ['EIGRP'],
      bandwidth: '1 Gbps',
      label: 'EIGRP AS 100',
    },
    {
      id: 'l3-link-r3-isp1',
      source: 'R3-Redist-ASBR',
      target: 'ISP1-BGP',
      sourceInterface: 'Gi0/2',
      targetInterface: 'Gi0/0',
      subnet: '198.51.100.0/30',
      protocols: ['BGP'],
      bandwidth: '1 Gbps',
      label: 'eBGP 65100↔65001',
    },
  ],
  dataFlows: [
    {
      id: 'flow-ospf-eigrp-redist',
      label: 'OSPF-to-EIGRP Tagged Redistribution Flow',
      protocol: 'OSPF',
      description:
        'Traces prefix advertisement and data-plane forwarding from OSPF Area 10 through ABR summarization and tag-protected ASBR mutual redistribution into EIGRP AS 100.',
      steps: [
        {
          stepNumber: 1,
          fromNodeId: 'R1-OSPF-Edge',
          toNodeId: 'R2-Core-ABR',
          edgeId: 'l3-link-r1-r2',
          action: 'Originate Type-1 LSA in Area 10 (Stub) & Forward Packet',
          packetSummary: 'Src 10.10.1.25 -> Dst 10.40.1.50 (via O*E2 default / summary)',
          headers: {
            SrcIP: '10.10.1.25',
            DstIP: '10.40.1.50',
            IGP: 'OSPF Area 10',
            LSA: 'Type-1 Router LSA',
          },
        },
        {
          stepNumber: 2,
          fromNodeId: 'R2-Core-ABR',
          toNodeId: 'R3-Redist-ASBR',
          edgeId: 'l3-link-r2-r3',
          action: 'ABR Area 10 Range Summary (10.10.0.0/22) into Area 0',
          packetSummary: 'R2 advertises Type-3 Summary LSA 10.10.0.0/22 into Area 0',
          headers: {
            SrcIP: '10.10.1.25',
            DstIP: '10.40.1.50',
            SummaryPrefix: '10.10.0.0/22 (Type-3)',
            AD: '110',
          },
        },
        {
          stepNumber: 3,
          fromNodeId: 'R3-Redist-ASBR',
          toNodeId: 'R4-EIGRP-Branch',
          edgeId: 'l3-link-r3-r4',
          action: 'ASBR Redistribution with Route-Map Tag 110 Loop Prevention',
          packetSummary: 'OSPF-TO-EIGRP sets tag=110; AD 170 External EIGRP avoids domain loop',
          headers: {
            SrcIP: '10.10.1.25',
            DstIP: '10.40.1.50',
            RouteMap: 'OSPF-TO-EIGRP (tag 110)',
            EIGRP_AD: '170 (External)',
          },
        },
      ],
    },
    {
      id: 'flow-bgp-outbound',
      label: 'BGP Edge Outbound Path Selection',
      protocol: 'BGP',
      description:
        'Shows branch traffic reaching the ASBR via EIGRP summary/default and exiting via eBGP AS 65100 -> AS 65001 with Local-Preference 200 policy.',
      steps: [
        {
          stepNumber: 1,
          fromNodeId: 'R4-EIGRP-Branch',
          toNodeId: 'R3-Redist-ASBR',
          edgeId: 'l3-link-r3-r4',
          action: 'Forward Branch Traffic to Redistribution Edge',
          packetSummary: 'Src 10.40.1.40 -> Dst 203.0.113.10 via EIGRP AD 90/170',
          headers: {
            SrcIP: '10.40.1.40',
            DstIP: '203.0.113.10',
            NextHop: '10.30.34.3',
            Protocol: 'EIGRP AS 100',
          },
        },
        {
          stepNumber: 2,
          fromNodeId: 'R3-Redist-ASBR',
          toNodeId: 'ISP1-BGP',
          edgeId: 'l3-link-r3-isp1',
          action: 'eBGP Best-Path Lookup (Local-Pref 200, AD 20)',
          packetSummary: 'R3 selects eBGP path (AD 20 < IGP) and forwards to AS 65001',
          headers: {
            SrcIP: '10.40.1.40',
            DstIP: '203.0.113.10',
            ASPath: '65100 -> 65001',
            LocalPref: '200',
          },
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Preset 2: enarsi-mpls-vpn
// ---------------------------------------------------------------------------

const ENARSI_MPLS_VPN: TopologyGraph = {
  id: 'enarsi-mpls-vpn',
  name: 'Service Provider MPLS L3VPN & LDP Core',
  description:
    'End-to-end MPLS L3VPN architecture with VRF ACME (RD/RT 65000:100), MP-BGP VPNv4 peering between PE1-NYC and PE2-LON, LDP label switching across a BGP-free P1-Core, and PHP.',
  source: 'simulated',
  topicIds: ['mpls-operations', 'mpls-l3vpn'],
  nodes: [
    {
      id: 'CE1-SiteA',
      label: 'CE1-SiteA',
      hostname: 'CE1-SiteA',
      role: 'ce-router',
      platform: 'Cisco IOS-XE C8000v (17.9.4a)',
      position: { x: 60, y: 200 },
      managementIp: '172.16.10.1',
      status: 'running',
      activeProtocols: ['BGP'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '172.16.10.1',
          subnetMask: '255.255.255.255',
          status: 'up',
          description: 'ACME Site-A LAN Prefix',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.1.10.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'PE-CE Link to PE1-NYC',
        },
      ],
      neighbors: [
        {
          protocol: 'BGP',
          neighborId: '10.1.10.2',
          neighborIp: '10.1.10.2',
          localInterface: 'GigabitEthernet0/0',
          state: 'Established',
          extra: 'AS 65000 (PE1-NYC) | PfxRcd: 1',
        },
      ],
      routingTable: [
        {
          prefix: '172.16.10.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'Loopback0',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '172.16.20.0/24',
          protocol: 'B',
          nextHop: '10.1.10.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 20,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname CE1-SiteA
!
interface Loopback0
 description ACME Site-A LAN Prefix
 ip address 172.16.10.1 255.255.255.0
!
interface GigabitEthernet0/0
 description PE-CE Link to PE1-NYC
 ip address 10.1.10.1 255.255.255.252
 no shutdown
!
router bgp 65201
 bgp router-id 172.16.10.1
 neighbor 10.1.10.2 remote-as 65000
 !
 address-family ipv4
  network 172.16.10.0 mask 255.255.255.0
  neighbor 10.1.10.2 activate
 exit-address-family
!`,
    },
    {
      id: 'PE1-NYC',
      label: 'PE1-NYC',
      hostname: 'PE1-NYC',
      role: 'pe-router',
      platform: 'Cisco IOS-XE ASR1002-HX (17.9.4a)',
      position: { x: 280, y: 200 },
      managementIp: '10.255.0.1',
      status: 'running',
      activeProtocols: ['OSPF', 'BGP', 'MPLS', 'VRF'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.255.0.1',
          subnetMask: '255.255.255.255',
          status: 'up',
          area: '0',
          description: 'MP-BGP & LDP Router-ID',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.0.12.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          area: '0',
          mplsEnabled: true,
          description: 'MPLS Core Link to P1-Core',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '10.1.10.2',
          subnetMask: '255.255.255.252',
          status: 'up',
          vrf: 'ACME',
          description: 'VRF ACME PE-CE Link to CE1-SiteA',
        },
      ],
      neighbors: [
        {
          protocol: 'OSPF',
          neighborId: '10.255.0.10',
          neighborIp: '10.0.12.2',
          localInterface: 'GigabitEthernet0/0',
          state: 'FULL/ -',
          extra: 'Area 0',
        },
        {
          protocol: 'MPLS',
          neighborId: '10.255.0.10:0',
          neighborIp: '10.0.12.2',
          localInterface: 'GigabitEthernet0/0',
          state: 'OPER',
          extra: 'LDP Session TCP/646',
        },
        {
          protocol: 'BGP',
          neighborId: '10.255.0.2',
          neighborIp: '10.255.0.2',
          localInterface: 'Loopback0',
          state: 'Established',
          extra: 'iBGP VPNv4 AS 65000 (PE2-LON)',
        },
        {
          protocol: 'BGP',
          neighborId: '172.16.10.1',
          neighborIp: '10.1.10.1',
          localInterface: 'GigabitEthernet0/1',
          state: 'Established',
          extra: 'VRF ACME | AS 65201',
        },
      ],
      routingTable: [
        {
          prefix: '10.255.0.2/32',
          protocol: 'O',
          nextHop: '10.0.12.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 2,
          mplsLabel: 'Push 204',
        },
        {
          prefix: '172.16.10.0/24',
          protocol: 'B',
          nextHop: '10.1.10.1',
          outInterface: 'GigabitEthernet0/1',
          ad: 20,
          metric: 0,
          vrf: 'ACME',
        },
        {
          prefix: '172.16.20.0/24',
          protocol: 'B',
          nextHop: '10.255.0.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 200,
          metric: 0,
          vrf: 'ACME',
          mplsLabel: 'Outer: 204 | VPN: 301',
        },
      ],
      runningConfig: `!
hostname PE1-NYC
!
vrf definition ACME
 rd 65000:100
 !
 address-family ipv4
  route-target export 65000:100
  route-target import 65000:100
 exit-address-family
!
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 description MP-BGP & LDP Router-ID
 ip address 10.255.0.1 255.255.255.255
 ip ospf 1 area 0
!
interface GigabitEthernet0/0
 description MPLS Core Link to P1-Core
 ip address 10.0.12.1 255.255.255.252
 ip ospf network point-to-point
 ip ospf 1 area 0
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description VRF ACME PE-CE Link to CE1-SiteA
 vrf forwarding ACME
 ip address 10.1.10.2 255.255.255.252
 no shutdown
!
router ospf 1
 router-id 10.255.0.1
!
router bgp 65000
 bgp router-id 10.255.0.1
 neighbor 10.255.0.2 remote-as 65000
 neighbor 10.255.0.2 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.255.0.2 activate
  neighbor 10.255.0.2 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf ACME
  neighbor 10.1.10.1 remote-as 65201
  neighbor 10.1.10.1 activate
 exit-address-family
!`,
    },
    {
      id: 'P1-Core',
      label: 'P1-Core',
      hostname: 'P1-Core',
      role: 'p-router',
      platform: 'Cisco IOS-XE ASR1006-X (BGP-Free Core)',
      position: { x: 500, y: 200 },
      managementIp: '10.255.0.10',
      status: 'running',
      activeProtocols: ['OSPF', 'MPLS'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.255.0.10',
          subnetMask: '255.255.255.255',
          status: 'up',
          area: '0',
          description: 'Core P Router-ID',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.0.12.2',
          subnetMask: '255.255.255.252',
          status: 'up',
          area: '0',
          mplsEnabled: true,
          description: 'Link to PE1-NYC',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '10.0.23.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          area: '0',
          mplsEnabled: true,
          description: 'Link to PE2-LON (PHP Pop)',
        },
      ],
      neighbors: [
        {
          protocol: 'OSPF',
          neighborId: '10.255.0.1',
          neighborIp: '10.0.12.1',
          localInterface: 'GigabitEthernet0/0',
          state: 'FULL/ -',
          extra: 'Area 0',
        },
        {
          protocol: 'OSPF',
          neighborId: '10.255.0.2',
          neighborIp: '10.0.23.2',
          localInterface: 'GigabitEthernet0/1',
          state: 'FULL/ -',
          extra: 'Area 0',
        },
        {
          protocol: 'MPLS',
          neighborId: '10.255.0.1:0',
          neighborIp: '10.0.12.1',
          localInterface: 'GigabitEthernet0/0',
          state: 'OPER',
          extra: 'LDP Peer PE1-NYC',
        },
        {
          protocol: 'MPLS',
          neighborId: '10.255.0.2:0',
          neighborIp: '10.0.23.2',
          localInterface: 'GigabitEthernet0/1',
          state: 'OPER',
          extra: 'LDP Peer PE2-LON (Imp-Null)',
        },
      ],
      routingTable: [
        {
          prefix: '10.255.0.1/32',
          protocol: 'O',
          nextHop: '10.0.12.1',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 2,
          mplsLabel: 'In: 201 -> Out: Pop (Imp-Null)',
        },
        {
          prefix: '10.255.0.2/32',
          protocol: 'O',
          nextHop: '10.0.23.2',
          outInterface: 'GigabitEthernet0/1',
          ad: 110,
          metric: 2,
          mplsLabel: 'In: 204 -> Out: Pop (Imp-Null)',
        },
      ],
      runningConfig: `!
hostname P1-Core
!
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 description Core P Router-ID
 ip address 10.255.0.10 255.255.255.255
 ip ospf 1 area 0
!
interface GigabitEthernet0/0
 description Link to PE1-NYC
 ip address 10.0.12.2 255.255.255.252
 ip ospf network point-to-point
 ip ospf 1 area 0
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description Link to PE2-LON (PHP Pop)
 ip address 10.0.23.1 255.255.255.252
 ip ospf network point-to-point
 ip ospf 1 area 0
 mpls ip
 no shutdown
!
router ospf 1
 router-id 10.255.0.10
!`,
    },
    {
      id: 'PE2-LON',
      label: 'PE2-LON',
      hostname: 'PE2-LON',
      role: 'pe-router',
      platform: 'Cisco IOS-XE ASR1002-HX (17.9.4a)',
      position: { x: 720, y: 200 },
      managementIp: '10.255.0.2',
      status: 'running',
      activeProtocols: ['OSPF', 'BGP', 'MPLS', 'VRF'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.255.0.2',
          subnetMask: '255.255.255.255',
          status: 'up',
          area: '0',
          description: 'MP-BGP & LDP Router-ID',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.0.23.2',
          subnetMask: '255.255.255.252',
          status: 'up',
          area: '0',
          mplsEnabled: true,
          description: 'MPLS Core Link to P1-Core',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '10.2.20.2',
          subnetMask: '255.255.255.252',
          status: 'up',
          vrf: 'ACME',
          description: 'VRF ACME PE-CE Link to CE2-SiteB',
        },
      ],
      neighbors: [
        {
          protocol: 'OSPF',
          neighborId: '10.255.0.10',
          neighborIp: '10.0.23.1',
          localInterface: 'GigabitEthernet0/0',
          state: 'FULL/ -',
          extra: 'Area 0',
        },
        {
          protocol: 'MPLS',
          neighborId: '10.255.0.10:0',
          neighborIp: '10.0.23.1',
          localInterface: 'GigabitEthernet0/0',
          state: 'OPER',
          extra: 'LDP Session TCP/646',
        },
        {
          protocol: 'BGP',
          neighborId: '10.255.0.1',
          neighborIp: '10.255.0.1',
          localInterface: 'Loopback0',
          state: 'Established',
          extra: 'iBGP VPNv4 AS 65000 (PE1-NYC)',
        },
        {
          protocol: 'BGP',
          neighborId: '172.16.20.1',
          neighborIp: '10.2.20.1',
          localInterface: 'GigabitEthernet0/1',
          state: 'Established',
          extra: 'VRF ACME | AS 65202',
        },
      ],
      routingTable: [
        {
          prefix: '10.255.0.1/32',
          protocol: 'O',
          nextHop: '10.0.23.1',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 2,
          mplsLabel: 'Push 201',
        },
        {
          prefix: '172.16.20.0/24',
          protocol: 'B',
          nextHop: '10.2.20.1',
          outInterface: 'GigabitEthernet0/1',
          ad: 20,
          metric: 0,
          vrf: 'ACME',
          mplsLabel: 'Local VPN Label: 301 (Pop)',
        },
        {
          prefix: '172.16.10.0/24',
          protocol: 'B',
          nextHop: '10.255.0.1',
          outInterface: 'GigabitEthernet0/0',
          ad: 200,
          metric: 0,
          vrf: 'ACME',
          mplsLabel: 'Outer: 201 | VPN: 305',
        },
      ],
      runningConfig: `!
hostname PE2-LON
!
vrf definition ACME
 rd 65000:100
 !
 address-family ipv4
  route-target export 65000:100
  route-target import 65000:100
 exit-address-family
!
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 description MP-BGP & LDP Router-ID
 ip address 10.255.0.2 255.255.255.255
 ip ospf 1 area 0
!
interface GigabitEthernet0/0
 description MPLS Core Link to P1-Core
 ip address 10.0.23.2 255.255.255.252
 ip ospf network point-to-point
 ip ospf 1 area 0
 mpls ip
 no shutdown
!
interface GigabitEthernet0/1
 description VRF ACME PE-CE Link to CE2-SiteB
 vrf forwarding ACME
 ip address 10.2.20.2 255.255.255.252
 no shutdown
!
router ospf 1
 router-id 10.255.0.2
!
router bgp 65000
 bgp router-id 10.255.0.2
 neighbor 10.255.0.1 remote-as 65000
 neighbor 10.255.0.1 update-source Loopback0
 !
 address-family vpnv4
  neighbor 10.255.0.1 activate
  neighbor 10.255.0.1 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf ACME
  neighbor 10.2.20.1 remote-as 65202
  neighbor 10.2.20.1 activate
 exit-address-family
!`,
    },
    {
      id: 'CE2-SiteB',
      label: 'CE2-SiteB',
      hostname: 'CE2-SiteB',
      role: 'ce-router',
      platform: 'Cisco IOS-XE C8000v (17.9.4a)',
      position: { x: 940, y: 200 },
      managementIp: '172.16.20.1',
      status: 'running',
      activeProtocols: ['BGP'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '172.16.20.1',
          subnetMask: '255.255.255.255',
          status: 'up',
          description: 'ACME Site-B LAN Prefix',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.2.20.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'PE-CE Link to PE2-LON',
        },
      ],
      neighbors: [
        {
          protocol: 'BGP',
          neighborId: '10.2.20.2',
          neighborIp: '10.2.20.2',
          localInterface: 'GigabitEthernet0/0',
          state: 'Established',
          extra: 'AS 65000 (PE2-LON) | PfxRcd: 1',
        },
      ],
      routingTable: [
        {
          prefix: '172.16.20.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'Loopback0',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '172.16.10.0/24',
          protocol: 'B',
          nextHop: '10.2.20.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 20,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname CE2-SiteB
!
interface Loopback0
 description ACME Site-B LAN Prefix
 ip address 172.16.20.1 255.255.255.0
!
interface GigabitEthernet0/0
 description PE-CE Link to PE2-LON
 ip address 10.2.20.1 255.255.255.252
 no shutdown
!
router bgp 65202
 bgp router-id 172.16.20.1
 neighbor 10.2.20.2 remote-as 65000
 !
 address-family ipv4
  network 172.16.20.0 mask 255.255.255.0
  neighbor 10.2.20.2 activate
 exit-address-family
!`,
    },
  ],
  links: [
    {
      id: 'mpls-link-ce1-pe1',
      source: 'CE1-SiteA',
      target: 'PE1-NYC',
      sourceInterface: 'Gi0/0',
      targetInterface: 'Gi0/1',
      subnet: '10.1.10.0/30',
      protocols: ['BGP', 'VRF'],
      bandwidth: '1 Gbps',
      label: 'VRF ACME (eBGP)',
    },
    {
      id: 'mpls-link-pe1-p1',
      source: 'PE1-NYC',
      target: 'P1-Core',
      sourceInterface: 'Gi0/0',
      targetInterface: 'Gi0/0',
      subnet: '10.0.12.0/30',
      protocols: ['OSPF', 'MPLS'],
      bandwidth: '10 Gbps',
      label: 'LDP + OSPF Area 0',
    },
    {
      id: 'mpls-link-p1-pe2',
      source: 'P1-Core',
      target: 'PE2-LON',
      sourceInterface: 'Gi0/1',
      targetInterface: 'Gi0/0',
      subnet: '10.0.23.0/30',
      protocols: ['OSPF', 'MPLS'],
      bandwidth: '10 Gbps',
      label: 'LDP + PHP Core',
    },
    {
      id: 'mpls-link-pe2-ce2',
      source: 'PE2-LON',
      target: 'CE2-SiteB',
      sourceInterface: 'Gi0/1',
      targetInterface: 'Gi0/0',
      subnet: '10.2.20.0/30',
      protocols: ['BGP', 'VRF'],
      bandwidth: '1 Gbps',
      label: 'VRF ACME (eBGP)',
    },
  ],
  dataFlows: [
    {
      id: 'flow-mpls-2label-dataplane',
      label: '2-Label MPLS L3VPN Data Plane (Push -> Swap -> PHP Pop -> VPN Pop)',
      protocol: 'MPLS',
      description:
        'Step-by-step MPLS L3VPN label stack lifecycle from CE1-SiteA (172.16.10.10) to CE2-SiteB (172.16.20.20) across the BGP-free P1-Core.',
      steps: [
        {
          stepNumber: 1,
          fromNodeId: 'CE1-SiteA',
          toNodeId: 'PE1-NYC',
          edgeId: 'mpls-link-ce1-pe1',
          action: 'Unlabeled IPv4 Packet Sent by CE1-SiteA',
          packetSummary: 'Native IPv4 [172.16.10.10 -> 172.16.20.20] enters VRF ACME on PE1',
          headers: {
            SrcIP: '172.16.10.10',
            DstIP: '172.16.20.20',
            VRF: 'ACME',
            LabelStack: 'None (IPv4)',
          },
        },
        {
          stepNumber: 2,
          fromNodeId: 'PE1-NYC',
          toNodeId: 'P1-Core',
          edgeId: 'mpls-link-pe1-p1',
          action: 'Ingress PE Push: Outer LDP Transport (204) + Inner MP-BGP VPN (301)',
          packetSummary: 'PE1 pushes [LDP=204 | VPN=301] and forwards into MPLS core',
          headers: {
            OuterLabel: '204 (LDP -> 10.255.0.2)',
            InnerLabel: '301 (MP-BGP VPN)',
            SrcIP: '172.16.10.10',
            DstIP: '172.16.20.20',
          },
        },
        {
          stepNumber: 3,
          fromNodeId: 'P1-Core',
          toNodeId: 'PE2-LON',
          edgeId: 'mpls-link-p1-pe2',
          action: 'P1-Core PHP Pop: Removes Outer Transport Label 204 (Implicit-Null)',
          packetSummary: 'P1 pops outer label 204 (PHP), leaving only Inner VPN Label 301',
          headers: {
            OuterLabel: 'POP (Implicit-Null)',
            RemainingLabel: '301 (VPN Label)',
            BGP_Core: 'BGP-Free (LFIB only)',
          },
        },
        {
          stepNumber: 4,
          fromNodeId: 'PE2-LON',
          toNodeId: 'CE2-SiteB',
          edgeId: 'mpls-link-pe2-ce2',
          action: 'Egress PE VPN Pop: Label 301 Maps to VRF ACME -> Native IPv4 to CE2',
          packetSummary: 'PE2 pops VPN label 301 and delivers native IP packet to CE2-SiteB',
          headers: {
            Action: 'Pop VPN 301 -> VRF ACME',
            OutInterface: 'Gi0/1 (10.2.20.1)',
            SrcIP: '172.16.10.10',
            DstIP: '172.16.20.20',
          },
        },
      ],
    },
    {
      id: 'flow-mpbgp-vpnv4-control',
      label: 'MP-BGP VPNv4 Control Plane Route Advertisement',
      protocol: 'BGP',
      description:
        'Demonstrates how CE2 prefix 172.16.20.0/24 is tagged with RD 65000:100, RT 65000:100, and VPN label 301 over MP-BGP VPNv4.',
      steps: [
        {
          stepNumber: 1,
          fromNodeId: 'CE2-SiteB',
          toNodeId: 'PE2-LON',
          edgeId: 'mpls-link-pe2-ce2',
          action: 'CE2 Advertises IPv4 Prefix 172.16.20.0/24 via eBGP',
          packetSummary: 'eBGP Update: NLRI 172.16.20.0/24 AS_PATH 65202 -> VRF ACME',
          headers: {
            NLRI: '172.16.20.0/24',
            AS_PATH: '65202',
            VRF: 'ACME',
          },
        },
        {
          stepNumber: 2,
          fromNodeId: 'PE2-LON',
          toNodeId: 'PE1-NYC',
          edgeId: 'mpls-link-pe1-p1',
          action: 'PE2 Exports MP-BGP VPNv4 Update (RD 65000:100, RT 65000:100, Label 301)',
          packetSummary: 'VPNv4 Update 65000:100:172.16.20.0/24, Next-Hop 10.255.0.2, Label 301',
          headers: {
            VPNv4_NLRI: '65000:100:172.16.20.0/24',
            ExtCommunity: 'RT:65000:100',
            VPN_Label: '301',
            NextHop: '10.255.0.2',
          },
        },
        {
          stepNumber: 3,
          fromNodeId: 'PE1-NYC',
          toNodeId: 'CE1-SiteA',
          edgeId: 'mpls-link-ce1-pe1',
          action: 'PE1 Imports Matching RT 65000:100 into VRF ACME -> eBGP to CE1',
          packetSummary: 'PE1 strips RD/RT and sends standard IPv4 eBGP update to CE1-SiteA',
          headers: {
            ImportedVRF: 'ACME (RT 65000:100)',
            NLRI: '172.16.20.0/24',
            AS_PATH: '65000 65202',
          },
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Preset 3: enarsi-dmvpn-p3
// ---------------------------------------------------------------------------

const ENARSI_DMVPN_P3: TopologyGraph = {
  id: 'enarsi-dmvpn-p3',
  name: 'DMVPN Phase 3 Hub/Spoke & NHRP Shortcut Overlay',
  description:
    'mGRE + IPsec (IKEv2) DMVPN Phase 3 overlay featuring HUB1 (ip nhrp redirect) and SPOKE1/SPOKE2 (ip nhrp shortcut) over an Internet ISP NBMA underlay.',
  source: 'simulated',
  topicIds: ['dmvpn-architecture'],
  nodes: [
    {
      id: 'HUB1',
      label: 'HUB1',
      hostname: 'HUB1',
      role: 'hub',
      platform: 'Cisco IOS-XE CSR1000v (17.9.4a)',
      position: { x: 460, y: 70 },
      managementIp: '10.100.0.1',
      status: 'running',
      activeProtocols: ['DMVPN', 'EIGRP', 'Security'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.100.255.1',
          subnetMask: '255.255.255.255',
          status: 'up',
          description: 'HQ Core Prefix',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '203.0.113.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'NBMA Public Underlay to INET-ISP',
        },
        {
          name: 'Tunnel0',
          ipAddress: '10.100.0.1',
          subnetMask: '255.255.255.0',
          status: 'up',
          description: 'DMVPN Phase 3 mGRE NHS Hub (NHRP Redirect)',
        },
      ],
      neighbors: [
        {
          protocol: 'DMVPN',
          neighborId: '10.100.0.11',
          neighborIp: '198.51.100.11',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'Dynamic NHRP | Flags: R | Up: 02:14:10',
        },
        {
          protocol: 'DMVPN',
          neighborId: '10.100.0.12',
          neighborIp: '198.51.100.12',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'Dynamic NHRP | Flags: R | Up: 02:13:55',
        },
        {
          protocol: 'EIGRP',
          neighborId: '10.100.0.11',
          neighborIp: '10.100.0.11',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'AS 100 (Over mGRE)',
        },
        {
          protocol: 'EIGRP',
          neighborId: '10.100.0.12',
          neighborIp: '10.100.0.12',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'AS 100 (Over mGRE)',
        },
      ],
      routingTable: [
        {
          prefix: '10.100.0.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'Tunnel0',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '10.11.0.0/24',
          protocol: 'D',
          nextHop: '10.100.0.11',
          outInterface: 'Tunnel0',
          ad: 90,
          metric: 26880000,
        },
        {
          prefix: '10.12.0.0/24',
          protocol: 'D',
          nextHop: '10.100.0.12',
          outInterface: 'Tunnel0',
          ad: 90,
          metric: 26880000,
        },
      ],
      runningConfig: `!
hostname HUB1
!
crypto ikev2 proposal IKEV2-PROP
 encryption aes-cbc-256
 integrity sha256
 group 14
!
crypto ikev2 policy IKEV2-POL
 proposal IKEV2-PROP
!
crypto ikev2 keyring DMVPN-KEYS
 peer ALL-SPOKES
  address 0.0.0.0 0.0.0.0
  pre-shared-key CiscoEnarsi300410
!
crypto ikev2 profile DMVPN-IKE-PROF
 match identity remote address 0.0.0.0
 authentication remote pre-share
 authentication local pre-share
 keyring local DMVPN-KEYS
!
crypto ipsec transform-set AES256-SHA esp-aes 256 esp-sha256-hmac
 mode transport
!
crypto ipsec profile DMVPN-IPSEC
 set transform-set AES256-SHA
 set ikev2-profile DMVPN-IKE-PROF
!
interface Loopback0
 description HQ Core Prefix
 ip address 10.100.255.1 255.255.255.255
!
interface GigabitEthernet0/0
 description NBMA Public Underlay to INET-ISP
 ip address 203.0.113.1 255.255.255.252
 no shutdown
!
interface Tunnel0
 description DMVPN Phase 3 mGRE NHS Hub
 ip address 10.100.0.1 255.255.255.0
 no ip redirects
 ip mtu 1400
 ip nhrp map multicast dynamic
 ip nhrp network-id 100
 ip nhrp redirect
 ip tcp adjust-mss 1360
 no ip split-horizon eigrp 100
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
 tunnel key 100
 tunnel protection ipsec profile DMVPN-IPSEC
!
router eigrp 100
 network 10.100.0.0 0.0.0.255
 network 10.100.255.1 0.0.0.0
!`,
    },
    {
      id: 'INET-ISP',
      label: 'INET-ISP',
      hostname: 'INET-ISP',
      role: 'cloud',
      platform: 'ISP Underlay Transport Cloud',
      position: { x: 460, y: 240 },
      managementIp: '203.0.113.2',
      status: 'running',
      activeProtocols: ['BGP'],
      interfaces: [
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '203.0.113.2',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'NBMA Link to HUB1',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '198.51.100.1',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'NBMA Link to SPOKE1',
        },
        {
          name: 'GigabitEthernet0/2',
          ipAddress: '198.51.100.5',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'NBMA Link to SPOKE2',
        },
      ],
      neighbors: [],
      routingTable: [
        {
          prefix: '203.0.113.0/30',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'GigabitEthernet0/0',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '198.51.100.11/32',
          protocol: 'S',
          nextHop: '198.51.100.2',
          outInterface: 'GigabitEthernet0/1',
          ad: 1,
          metric: 0,
        },
        {
          prefix: '198.51.100.12/32',
          protocol: 'S',
          nextHop: '198.51.100.6',
          outInterface: 'GigabitEthernet0/2',
          ad: 1,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname INET-ISP
!
interface GigabitEthernet0/0
 description NBMA Link to HUB1
 ip address 203.0.113.2 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/1
 description NBMA Link to SPOKE1
 ip address 198.51.100.1 255.255.255.252
 no shutdown
!
interface GigabitEthernet0/2
 description NBMA Link to SPOKE2
 ip address 198.51.100.5 255.255.255.252
 no shutdown
!`,
    },
    {
      id: 'SPOKE1',
      label: 'SPOKE1',
      hostname: 'SPOKE1',
      role: 'spoke',
      platform: 'Cisco IOS-XE CSR1000v (17.9.4a)',
      position: { x: 180, y: 340 },
      managementIp: '10.100.0.11',
      status: 'running',
      activeProtocols: ['DMVPN', 'EIGRP', 'Security'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.11.0.1',
          subnetMask: '255.255.255.0',
          status: 'up',
          description: 'Spoke 1 Branch LAN',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '198.51.100.11',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'NBMA Underlay to INET-ISP',
        },
        {
          name: 'Tunnel0',
          ipAddress: '10.100.0.11',
          subnetMask: '255.255.255.0',
          status: 'up',
          description: 'DMVPN Phase 3 Spoke mGRE (NHRP Shortcut)',
        },
      ],
      neighbors: [
        {
          protocol: 'DMVPN',
          neighborId: '10.100.0.1',
          neighborIp: '203.0.113.1',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'Static NHS | Flags: S',
        },
        {
          protocol: 'DMVPN',
          neighborId: '10.100.0.12',
          neighborIp: '198.51.100.12',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'Dynamic Phase-3 Shortcut | Flags: D',
        },
        {
          protocol: 'EIGRP',
          neighborId: '10.100.0.1',
          neighborIp: '10.100.0.1',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'AS 100 (NHS HUB1)',
        },
      ],
      routingTable: [
        {
          prefix: '10.11.0.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'Loopback0',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '10.12.0.0/24',
          protocol: 'H',
          nextHop: '10.100.0.12',
          outInterface: 'Tunnel0',
          ad: 250,
          metric: 255,
        },
        {
          prefix: '10.100.255.1/32',
          protocol: 'D',
          nextHop: '10.100.0.1',
          outInterface: 'Tunnel0',
          ad: 90,
          metric: 26880000,
        },
      ],
      runningConfig: `!
hostname SPOKE1
!
crypto ipsec profile DMVPN-IPSEC
 set transform-set AES256-SHA
 set ikev2-profile DMVPN-IKE-PROF
!
interface Loopback0
 description Spoke 1 Branch LAN
 ip address 10.11.0.1 255.255.255.0
!
interface GigabitEthernet0/0
 description NBMA Underlay to INET-ISP
 ip address 198.51.100.11 255.255.255.252
 no shutdown
!
interface Tunnel0
 description DMVPN Phase 3 Spoke mGRE
 ip address 10.100.0.11 255.255.255.0
 ip mtu 1400
 ip nhrp map 10.100.0.1 203.0.113.1
 ip nhrp map multicast 203.0.113.1
 ip nhrp network-id 100
 ip nhrp nhs 10.100.0.1
 ip nhrp shortcut
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
 tunnel key 100
 tunnel protection ipsec profile DMVPN-IPSEC
!
router eigrp 100
 network 10.100.0.0 0.0.0.255
 network 10.11.0.0 0.0.0.255
!`,
    },
    {
      id: 'SPOKE2',
      label: 'SPOKE2',
      hostname: 'SPOKE2',
      role: 'spoke',
      platform: 'Cisco IOS-XE CSR1000v (17.9.4a)',
      position: { x: 740, y: 340 },
      managementIp: '10.100.0.12',
      status: 'running',
      activeProtocols: ['DMVPN', 'EIGRP', 'Security'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.12.0.1',
          subnetMask: '255.255.255.0',
          status: 'up',
          description: 'Spoke 2 Branch LAN',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '198.51.100.12',
          subnetMask: '255.255.255.252',
          status: 'up',
          description: 'NBMA Underlay to INET-ISP',
        },
        {
          name: 'Tunnel0',
          ipAddress: '10.100.0.12',
          subnetMask: '255.255.255.0',
          status: 'up',
          description: 'DMVPN Phase 3 Spoke mGRE (NHRP Shortcut)',
        },
      ],
      neighbors: [
        {
          protocol: 'DMVPN',
          neighborId: '10.100.0.1',
          neighborIp: '203.0.113.1',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'Static NHS | Flags: S',
        },
        {
          protocol: 'DMVPN',
          neighborId: '10.100.0.11',
          neighborIp: '198.51.100.11',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'Dynamic Phase-3 Shortcut | Flags: D',
        },
        {
          protocol: 'EIGRP',
          neighborId: '10.100.0.1',
          neighborIp: '10.100.0.1',
          localInterface: 'Tunnel0',
          state: 'UP',
          extra: 'AS 100 (NHS HUB1)',
        },
      ],
      routingTable: [
        {
          prefix: '10.12.0.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'Loopback0',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '10.11.0.0/24',
          protocol: 'H',
          nextHop: '10.100.0.11',
          outInterface: 'Tunnel0',
          ad: 250,
          metric: 255,
        },
      ],
      runningConfig: `!
hostname SPOKE2
!
crypto ipsec profile DMVPN-IPSEC
 set transform-set AES256-SHA
 set ikev2-profile DMVPN-IKE-PROF
!
interface Loopback0
 description Spoke 2 Branch LAN
 ip address 10.12.0.1 255.255.255.0
!
interface GigabitEthernet0/0
 description NBMA Underlay to INET-ISP
 ip address 198.51.100.12 255.255.255.252
 no shutdown
!
interface Tunnel0
 description DMVPN Phase 3 Spoke mGRE
 ip address 10.100.0.12 255.255.255.0
 ip mtu 1400
 ip nhrp map 10.100.0.1 203.0.113.1
 ip nhrp map multicast 203.0.113.1
 ip nhrp network-id 100
 ip nhrp nhs 10.100.0.1
 ip nhrp shortcut
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
 tunnel key 100
 tunnel protection ipsec profile DMVPN-IPSEC
!
router eigrp 100
 network 10.100.0.0 0.0.0.255
 network 10.12.0.0 0.0.0.255
!`,
    },
  ],
  links: [
    {
      id: 'dmvpn-underlay-hub',
      source: 'HUB1',
      target: 'INET-ISP',
      sourceInterface: 'Gi0/0',
      targetInterface: 'Gi0/0',
      subnet: '203.0.113.0/30',
      protocols: ['DMVPN', 'Security'],
      bandwidth: '1 Gbps',
      label: 'NBMA 203.0.113.1',
    },
    {
      id: 'dmvpn-underlay-s1',
      source: 'SPOKE1',
      target: 'INET-ISP',
      sourceInterface: 'Gi0/0',
      targetInterface: 'Gi0/1',
      subnet: '198.51.100.8/30',
      protocols: ['DMVPN', 'Security'],
      bandwidth: '500 Mbps',
      label: 'NBMA 198.51.100.11',
    },
    {
      id: 'dmvpn-underlay-s2',
      source: 'SPOKE2',
      target: 'INET-ISP',
      sourceInterface: 'Gi0/0',
      targetInterface: 'Gi0/2',
      subnet: '198.51.100.12/30',
      protocols: ['DMVPN', 'Security'],
      bandwidth: '500 Mbps',
      label: 'NBMA 198.51.100.12',
    },
    {
      id: 'dmvpn-overlay-shortcut',
      source: 'SPOKE1',
      target: 'SPOKE2',
      sourceInterface: 'Tu0',
      targetInterface: 'Tu0',
      subnet: '10.100.0.0/24',
      protocols: ['DMVPN', 'EIGRP'],
      tunnelOverlay: true,
      label: 'Phase 3 Dynamic mGRE Shortcut',
    },
  ],
  dataFlows: [
    {
      id: 'flow-dmvpn-phase3-shortcut',
      label: 'Phase 3 NHRP Redirect & Spoke-to-Spoke Shortcut',
      protocol: 'DMVPN',
      description:
        'Traces how initial SPOKE1 -> SPOKE2 traffic triggers NHRP Traffic Indication (Redirect) on HUB1, NHRP Resolution Request/Reply, and a direct IPsec/mGRE shortcut tunnel.',
      steps: [
        {
          stepNumber: 1,
          fromNodeId: 'SPOKE1',
          toNodeId: 'HUB1',
          edgeId: 'dmvpn-underlay-s1',
          action: 'Initial Packet Hairpins via HUB1 (Summary/NHS Next-Hop)',
          packetSummary: 'SPOKE1 sends 10.11.0.10 -> 10.12.0.20 via Tunnel0 to HUB1 (10.100.0.1)',
          headers: {
            OverlaySrc: '10.100.0.11',
            OverlayDst: '10.100.0.1',
            NBMA_Dst: '203.0.113.1',
            InnerPacket: '10.11.0.10 -> 10.12.0.20',
          },
        },
        {
          stepNumber: 2,
          fromNodeId: 'HUB1',
          toNodeId: 'SPOKE1',
          edgeId: 'dmvpn-underlay-hub',
          action: 'HUB1 Sends NHRP Traffic Indication (ip nhrp redirect)',
          packetSummary: 'HUB1 detects hairpinned Tunnel0->Tunnel0 flow and sends NHRP Redirect',
          headers: {
            NHRP_Type: 'Traffic Indication (Redirect)',
            Trigger: 'Tunnel0 -> Tunnel0 Hairpin',
            TargetPrefix: '10.12.0.0/24',
          },
        },
        {
          stepNumber: 3,
          fromNodeId: 'SPOKE1',
          toNodeId: 'SPOKE2',
          edgeId: 'dmvpn-overlay-shortcut',
          action: 'NHRP Resolution & Direct Phase 3 Spoke-to-Spoke Shortcut',
          packetSummary: 'SPOKE1 installs NHRP H-route via 10.100.0.12 -> NBMA 198.51.100.12',
          headers: {
            NHRP_Type: 'Resolution Request / Reply',
            ShortcutRoute: 'H 10.12.0.0/24 via 10.100.0.12',
            NBMA_Shortcut: '198.51.100.11 <-> 198.51.100.12',
          },
        },
      ],
    },
    {
      id: 'flow-dmvpn-ipsec-transport',
      label: 'DMVPN Underlay Transport & IPsec ESP Encryption',
      protocol: 'Security',
      description:
        'Illustrates GRE + NHRP encapsulation inside IPsec Transport Mode ESP packets across the public NBMA network.',
      steps: [
        {
          stepNumber: 1,
          fromNodeId: 'SPOKE1',
          toNodeId: 'INET-ISP',
          edgeId: 'dmvpn-underlay-s1',
          action: 'IKEv2 SA + IPsec Transport ESP Encapsulation',
          packetSummary: 'Outer IP [198.51.100.11 -> 198.51.100.12] + ESP + GRE(key=100) + IP',
          headers: {
            OuterSrc: '198.51.100.11',
            OuterDst: '198.51.100.12',
            IPsec: 'ESP AES-256-CBC / SHA256 (Transport)',
            GREKey: '100',
          },
        },
        {
          stepNumber: 2,
          fromNodeId: 'INET-ISP',
          toNodeId: 'SPOKE2',
          edgeId: 'dmvpn-underlay-s2',
          action: 'Underlay NBMA Delivery & ESP Decryption on SPOKE2',
          packetSummary: 'INET-ISP routes public NBMA IPs; SPOKE2 decrypts ESP & decapsulates GRE',
          headers: {
            Underlay: 'Public NBMA Routing Only',
            DecryptedInner: '10.11.0.10 -> 10.12.0.20',
            MTU: '1400 (TCP MSS 1360)',
          },
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Preset 4: enarsi-sec-services
// ---------------------------------------------------------------------------

const ENARSI_SEC_SERVICES: TopologyGraph = {
  id: 'enarsi-sec-services',
  name: 'Enterprise Security, CoPP, AAA & Assurance Campus',
  description:
    'Hardened IOS-XE campus edge featuring AAA (RADIUS/TACACS+), Control Plane Policing (CoPP), strict uRPF, IPv6 First-Hop Security (RA Guard & DHCPv6 Guard), DHCP relay, NetFlow, SNMPv3, Syslog, and IP SLA.',
  source: 'simulated',
  topicIds: [
    'device-access-aaa',
    'router-security-copp-urpf',
    'ipv6-first-hop-security',
    'device-management',
    'dhcp-ipv4-ipv6',
    'network-assurance-troubleshooting',
  ],
  nodes: [
    {
      id: 'GW-Edge',
      label: 'GW-Edge',
      hostname: 'GW-Edge',
      role: 'firewall',
      platform: 'Cisco IOS-XE C8300-1N1S (17.9.4a)',
      position: { x: 460, y: 120 },
      managementIp: '10.200.1.1',
      status: 'running',
      activeProtocols: ['Security', 'IPv6', 'Management', 'OSPF'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.200.1.1',
          subnetMask: '255.255.255.255',
          status: 'up',
          description: 'Management & NetFlow Source',
        },
        {
          name: 'GigabitEthernet0/0',
          ipAddress: '10.200.10.1',
          subnetMask: '255.255.255.252',
          ipv6Address: '2001:db8:200::1/64',
          status: 'up',
          description: 'Campus Core Link to DIST-SW1 (Strict uRPF)',
        },
        {
          name: 'GigabitEthernet0/1',
          ipAddress: '10.200.1.254',
          subnetMask: '255.255.255.0',
          status: 'up',
          description: 'Management & Telemetry Segment (ISE/Syslog)',
        },
      ],
      neighbors: [
        {
          protocol: 'OSPF',
          neighborId: '10.200.1.2',
          neighborIp: '10.200.10.2',
          localInterface: 'GigabitEthernet0/0',
          state: 'FULL/DR',
          extra: 'Area 0',
        },
        {
          protocol: 'Security',
          neighborId: '10.200.1.20',
          neighborIp: '10.200.1.20',
          localInterface: 'GigabitEthernet0/1',
          state: 'ALIVE',
          extra: 'TACACS+/RADIUS ISE-GROUP',
        },
      ],
      routingTable: [
        {
          prefix: '10.10.20.0/24',
          protocol: 'O',
          nextHop: '10.200.10.2',
          outInterface: 'GigabitEthernet0/0',
          ad: 110,
          metric: 2,
        },
        {
          prefix: '10.200.1.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'GigabitEthernet0/1',
          ad: 0,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname GW-Edge
!
aaa new-model
aaa authentication login default group ISE-GROUP local
aaa authorization exec default group ISE-GROUP local
aaa accounting commands 15 default start-stop group ISE-GROUP
!
radius server ISE-SRV
 address ipv4 10.200.1.20 auth-port 1812 acct-port 1813
 key EnarsiRadiusSecret
!
aaa group server radius ISE-GROUP
 server name ISE-SRV
!
ip access-list extended ACL-COPP-ROUTING
 permit ospf any any
 permit tcp any any eq bgp
!
ip access-list extended ACL-COPP-MGMT
 permit tcp any any eq 22
 permit udp any any eq snmp
!
class-map match-all COPP-ROUTING
 match access-group name ACL-COPP-ROUTING
!
class-map match-all COPP-MGMT
 match access-group name ACL-COPP-MGMT
!
policy-map COPP-POLICY
 class COPP-ROUTING
  police cir 512000 conform-action transmit exceed-action drop
 class COPP-MGMT
  police cir 256000 conform-action transmit exceed-action drop
 class class-default
  police cir 128000 conform-action transmit exceed-action drop
!
control-plane
 service-policy input COPP-POLICY
!
flow exporter NETFLOW-EXP
 destination 10.200.1.50
 source Loopback0
 transport udp 2055
!
flow monitor NETFLOW-MON
 exporter NETFLOW-EXP
 record netflow ipv4 original-input
!
ip sla 10
 icmp-echo 10.200.1.50 source-interface Loopback0
 frequency 10
!
ip sla schedule 10 life forever start-time now
!
snmp-server group OPS-V3 v3 priv
snmp-server host 10.200.1.50 version 3 priv netops
logging host 10.200.1.50
ipv6 unicast-routing
!
interface Loopback0
 description Management & NetFlow Source
 ip address 10.200.1.1 255.255.255.255
!
interface GigabitEthernet0/0
 description Campus Core Link to DIST-SW1 (Strict uRPF)
 ip address 10.200.10.1 255.255.255.252
 ipv6 address 2001:db8:200::1/64
 ip verify unicast source reachable-via rx
 ip flow monitor NETFLOW-MON input
 ip ospf 1 area 0
 no shutdown
!
interface GigabitEthernet0/1
 description Management & Telemetry Segment (ISE/Syslog)
 ip address 10.200.1.254 255.255.255.0
 no shutdown
!
router ospf 1
 router-id 10.200.1.1
!`,
    },
    {
      id: 'DIST-SW1',
      label: 'DIST-SW1',
      hostname: 'DIST-SW1',
      role: 'l3-switch',
      platform: 'Cisco Catalyst 9300-48UXM (IOS-XE 17.9.4a)',
      position: { x: 460, y: 310 },
      managementIp: '10.200.1.2',
      status: 'running',
      activeProtocols: ['Security', 'IPv6', 'Management', 'OSPF'],
      interfaces: [
        {
          name: 'Loopback0',
          ipAddress: '10.200.1.2',
          subnetMask: '255.255.255.255',
          status: 'up',
          description: 'Distribution Switch Router-ID',
        },
        {
          name: 'GigabitEthernet1/0/1',
          ipAddress: '10.200.10.2',
          subnetMask: '255.255.255.252',
          ipv6Address: '2001:db8:200::2/64',
          status: 'up',
          description: 'Uplink to GW-Edge (Trusted RA Guard Role)',
        },
        {
          name: 'Vlan20',
          ipAddress: '10.10.20.1',
          subnetMask: '255.255.255.0',
          ipv6Address: '2001:db8:10::1/64',
          status: 'up',
          description: 'Dual-Stack Client Access VLAN 20',
        },
      ],
      neighbors: [
        {
          protocol: 'OSPF',
          neighborId: '10.200.1.1',
          neighborIp: '10.200.10.1',
          localInterface: 'GigabitEthernet1/0/1',
          state: 'FULL/BDR',
          extra: 'Area 0',
        },
      ],
      routingTable: [
        {
          prefix: '10.10.20.0/24',
          protocol: 'C',
          nextHop: '0.0.0.0',
          outInterface: 'Vlan20',
          ad: 0,
          metric: 0,
        },
        {
          prefix: '10.200.1.0/24',
          protocol: 'O',
          nextHop: '10.200.10.1',
          outInterface: 'GigabitEthernet1/0/1',
          ad: 110,
          metric: 2,
        },
      ],
      runningConfig: `!
hostname DIST-SW1
!
ipv6 unicast-routing
ip dhcp snooping
ip dhcp snooping vlan 20
!
ipv6 nd raguard policy HOST-PORT
 device-role host
!
ipv6 dhcp guard policy HOST-DHCP
 device-role client
!
logging host 10.200.1.50
!
interface Loopback0
 description Distribution Switch Router-ID
 ip address 10.200.1.2 255.255.255.255
!
interface GigabitEthernet1/0/1
 description Uplink to GW-Edge
 ip address 10.200.10.2 255.255.255.252
 ipv6 address 2001:db8:200::2/64
 ip dhcp snooping trust
 ip ospf 1 area 0
 no shutdown
!
interface GigabitEthernet1/0/10
 description Access Port to CLIENT-V6 (FHS Enabled)
 switchport mode access
 switchport access vlan 20
 ipv6 nd raguard attach-policy HOST-PORT
 ipv6 dhcp guard attach-policy HOST-DHCP
 no shutdown
!
interface Vlan20
 description Dual-Stack Client Access VLAN 20
 ip address 10.10.20.1 255.255.255.0
 ip helper-address 10.200.1.20
 ipv6 address 2001:db8:10::1/64
 ipv6 nd other-config-flag
 ipv6 dhcp relay destination 2001:db8:200::20
 no shutdown
!
router ospf 1
 router-id 10.200.1.2
!`,
    },
    {
      id: 'ISE-RADIUS',
      label: 'ISE-RADIUS',
      hostname: 'ISE-RADIUS',
      role: 'server',
      platform: 'Cisco ISE 3.2 (AAA / DHCPv4 / DHCPv6)',
      position: { x: 160, y: 120 },
      managementIp: '10.200.1.20',
      status: 'running',
      activeProtocols: ['Security', 'Management', 'IPv6'],
      interfaces: [
        {
          name: 'GigabitEthernet0',
          ipAddress: '10.200.1.20',
          subnetMask: '255.255.255.0',
          ipv6Address: '2001:db8:200::20/64',
          status: 'up',
          description: 'AAA & DHCP Services NIC',
        },
      ],
      neighbors: [],
      routingTable: [
        {
          prefix: '0.0.0.0/0',
          protocol: 'S*',
          nextHop: '10.200.1.254',
          outInterface: 'GigabitEthernet0',
          ad: 1,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname ISE-RADIUS
!
interface GigabitEthernet0
 description AAA & DHCP Services NIC
 ip address 10.200.1.20 255.255.255.0
 ipv6 address 2001:db8:200::20/64
 no shutdown
!
ip dhcp pool CORP-VLAN20
 network 10.10.20.0 255.255.255.0
 default-router 10.10.20.1
!
ipv6 dhcp pool V6-STATELESS-INFO
 dns-server 2001:db8:200::20
 domain-name certopology.lab
!`,
    },
    {
      id: 'SYSLOG-NF',
      label: 'SYSLOG-NF',
      hostname: 'SYSLOG-NF',
      role: 'server',
      platform: 'Assurance Collector (Syslog / NetFlow / SNMPv3 / IP SLA)',
      position: { x: 760, y: 120 },
      managementIp: '10.200.1.50',
      status: 'running',
      activeProtocols: ['Management'],
      interfaces: [
        {
          name: 'eth0',
          ipAddress: '10.200.1.50',
          subnetMask: '255.255.255.0',
          status: 'up',
          description: 'Telemetry Collector UDP/514, 2055, 162',
        },
      ],
      neighbors: [],
      routingTable: [
        {
          prefix: '0.0.0.0/0',
          protocol: 'S*',
          nextHop: '10.200.1.254',
          outInterface: 'eth0',
          ad: 1,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname SYSLOG-NF
!
interface eth0
 description Telemetry Collector UDP/514, 2055, 162
 ip address 10.200.1.50 255.255.255.0
 no shutdown
!
ip sla responder
logging buffered 65536 informational
snmp-server group OPS-V3 v3 priv
!`,
    },
    {
      id: 'CLIENT-V6',
      label: 'CLIENT-V6',
      hostname: 'CLIENT-V6',
      role: 'server',
      platform: 'Dual-Stack Endpoint (SLAAC + DHCPv6)',
      position: { x: 460, y: 460 },
      managementIp: '10.10.20.100',
      status: 'running',
      activeProtocols: ['IPv6', 'Management'],
      interfaces: [
        {
          name: 'eth0',
          ipAddress: '10.10.20.100',
          subnetMask: '255.255.255.0',
          ipv6Address: '2001:db8:10::100/64',
          status: 'up',
          description: 'Access Endpoint on DIST-SW1 Gi1/0/10',
        },
      ],
      neighbors: [],
      routingTable: [
        {
          prefix: '0.0.0.0/0',
          protocol: 'S*',
          nextHop: '10.10.20.1',
          outInterface: 'eth0',
          ad: 1,
          metric: 0,
        },
      ],
      runningConfig: `!
hostname CLIENT-V6
!
interface eth0
 description Access Endpoint on DIST-SW1 Gi1/0/10
 ip address 10.10.20.100 255.255.255.0
 ipv6 address 2001:db8:10::100/64
 no shutdown
!`,
    },
  ],
  links: [
    {
      id: 'sec-link-gw-ise',
      source: 'GW-Edge',
      target: 'ISE-RADIUS',
      sourceInterface: 'Gi0/1',
      targetInterface: 'Gi0',
      subnet: '10.200.1.0/24',
      protocols: ['Security', 'Management'],
      bandwidth: '1 Gbps',
      label: 'RADIUS/TACACS+ AAA',
    },
    {
      id: 'sec-link-gw-syslog',
      source: 'GW-Edge',
      target: 'SYSLOG-NF',
      sourceInterface: 'Gi0/1',
      targetInterface: 'eth0',
      subnet: '10.200.1.0/24',
      protocols: ['Management'],
      bandwidth: '1 Gbps',
      label: 'NetFlow/Syslog/SNMPv3',
    },
    {
      id: 'sec-link-gw-dist',
      source: 'GW-Edge',
      target: 'DIST-SW1',
      sourceInterface: 'Gi0/0',
      targetInterface: 'Gi1/0/1',
      subnet: '10.200.10.0/30',
      protocols: ['Security', 'OSPF', 'IPv6'],
      bandwidth: '10 Gbps',
      label: 'Strict uRPF + OSPF',
    },
    {
      id: 'sec-link-dist-client',
      source: 'DIST-SW1',
      target: 'CLIENT-V6',
      sourceInterface: 'Gi1/0/10',
      targetInterface: 'eth0',
      subnet: '10.10.20.0/24',
      protocols: ['IPv6', 'Security', 'Management'],
      bandwidth: '1 Gbps',
      label: 'RA Guard + DHCPv6',
    },
  ],
  dataFlows: [
    {
      id: 'flow-copp-urpf-aaa',
      label: 'CoPP Policing, Strict uRPF & AAA Telemetry Pipeline',
      protocol: 'Security',
      description:
        'Traces packet ingress verification via Strict uRPF, control-plane rate-limiting via CoPP, AAA authentication against ISE-RADIUS, and NetFlow/Syslog export.',
      steps: [
        {
          stepNumber: 1,
          fromNodeId: 'DIST-SW1',
          toNodeId: 'GW-Edge',
          edgeId: 'sec-link-gw-dist',
          action: 'Strict uRPF Check + CoPP Classification on GW-Edge',
          packetSummary: 'GW-Edge verifies source reverse-path on Gi0/0 & polices SSH/OSPF via CoPP',
          headers: {
            uRPF: 'Strict (reachable-via rx)',
            CoPP_Class: 'COPP-MGMT (CIR 256k)',
            NetFlow: 'NETFLOW-MON Input',
          },
        },
        {
          stepNumber: 2,
          fromNodeId: 'GW-Edge',
          toNodeId: 'ISE-RADIUS',
          edgeId: 'sec-link-gw-ise',
          action: 'AAA Authentication & Command Accounting',
          packetSummary: 'GW-Edge queries ISE-RADIUS (10.200.1.20) via group ISE-GROUP',
          headers: {
            AAA_Method: 'ISE-GROUP -> local',
            Protocol: 'RADIUS UDP/1812-1813',
            Accounting: 'Level 15 start-stop',
          },
        },
        {
          stepNumber: 3,
          fromNodeId: 'GW-Edge',
          toNodeId: 'SYSLOG-NF',
          edgeId: 'sec-link-gw-syslog',
          action: 'NetFlow v9 Export, SNMPv3 & IP SLA 10 Telemetry',
          packetSummary: 'GW-Edge exports NetFlow records (UDP/2055) & Syslog to 10.200.1.50',
          headers: {
            NetFlow_UDP: '2055',
            Syslog_UDP: '514',
            IP_SLA: 'Echo #10 (10s)',
          },
        },
      ],
    },
    {
      id: 'flow-ipv6-fhs-slaac',
      label: 'IPv6 SLAAC / DHCPv6 & RA Guard Enforcement',
      protocol: 'IPv6',
      description:
        'Demonstrates IPv6 First-Hop Security (RA Guard & DHCPv6 Guard) blocking rogue RAs on access ports while relaying legitimate stateless DHCPv6 requests.',
      steps: [
        {
          stepNumber: 1,
          fromNodeId: 'CLIENT-V6',
          toNodeId: 'DIST-SW1',
          edgeId: 'sec-link-dist-client',
          action: 'Router Solicitation / Rogue-RA Inspection by RA Guard',
          packetSummary: 'DIST-SW1 Gi1/0/10 (role=host) allows RS, drops any rogue RA from client',
          headers: {
            ICMPv6: 'Type 133 (RS) / Type 134 Blocked',
            RA_Guard: 'HOST-PORT (device-role host)',
            DHCP_Guard: 'HOST-DHCP (client)',
          },
        },
        {
          stepNumber: 2,
          fromNodeId: 'DIST-SW1',
          toNodeId: 'GW-Edge',
          edgeId: 'sec-link-gw-dist',
          action: 'Stateless DHCPv6 Relay (O-flag=1) & Prefix Validation',
          packetSummary: 'DIST-SW1 relays DHCPv6 Information-Request toward 2001:db8:200::20',
          headers: {
            SLAAC_Prefix: '2001:db8:10::/64 (O-flag=1)',
            RelayDst: '2001:db8:200::20',
          },
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Preset Exports & Lookup Helpers
// ---------------------------------------------------------------------------

export const SIMULATED_TOPOLOGIES: TopologyGraph[] = [
  ENARSI_L3_CORE,
  ENARSI_MPLS_VPN,
  ENARSI_DMVPN_P3,
  ENARSI_SEC_SERVICES,
];

export function getSimulatedTopologyById(id: string): TopologyGraph {
  return (
    SIMULATED_TOPOLOGIES.find((topo) => topo.id === id) ?? SIMULATED_TOPOLOGIES[0]
  );
}

export function getTopologyForTopic(topicId: string): TopologyGraph {
  return (
    SIMULATED_TOPOLOGIES.find((topo) => topo.topicIds.includes(topicId)) ??
    SIMULATED_TOPOLOGIES[0]
  );
}

// ---------------------------------------------------------------------------
// Simulated IOS-XE CLI Responder
// ---------------------------------------------------------------------------

function padRight(value: string, width: number): string {
  return value.length >= width ? `${value} ` : value.padEnd(width, ' ');
}

function formatInterfaceBrief(interfaces: TopologyInterface[]): string {
  const header =
    padRight('Interface', 24) +
    padRight('IP-Address', 17) +
    padRight('OK?', 4) +
    padRight('Method', 8) +
    padRight('Status', 22) +
    'Protocol';

  const rows = interfaces.map((iface) => {
    const ip = iface.ipAddress ?? 'unassigned';
    const method = iface.ipAddress ? 'manual' : 'unset';
    const statusText =
      iface.status === 'admin-down'
        ? 'administratively down'
        : iface.status === 'down'
          ? 'down'
          : 'up';
    const protoText = iface.status === 'up' ? 'up' : 'down';
    return (
      padRight(iface.name, 24) +
      padRight(ip, 17) +
      padRight('YES', 4) +
      padRight(method, 8) +
      padRight(statusText, 22) +
      protoText
    );
  });

  return [header, ...rows].join('\n');
}

function formatIpv6InterfaceBrief(interfaces: TopologyInterface[]): string {
  const lines: string[] = [];
  for (const iface of interfaces) {
    const statusText =
      iface.status === 'admin-down' ? 'administratively down' : iface.status;
    const protoText = iface.status === 'up' ? 'up' : 'down';
    lines.push(
      `${padRight(iface.name, 24)}[${statusText}/${protoText}]`
    );
    if (iface.ipv6Address) {
      lines.push(`    FE80::1`);
      lines.push(`    ${iface.ipv6Address.split('/')[0]}`);
    } else {
      lines.push('    unassigned');
    }
  }
  return lines.join('\n');
}

function formatRoutingTable(
  routes: RouteEntry[],
  vrfFilter?: string
): string {
  const filtered = vrfFilter
    ? routes.filter((r) => r.vrf?.toLowerCase() === vrfFilter.toLowerCase())
    : routes.filter((r) => !r.vrf);

  const legend = [
    'Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP',
    '       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area',
    '       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2',
    '       E1 - OSPF external type 1, E2 - OSPF external type 2, H - NHRP',
    '       * - candidate default',
    '',
  ];

  if (vrfFilter) {
    legend.unshift(`Routing Table: ${vrfFilter}`);
  }

  if (filtered.length === 0) {
    return [...legend, `% No routes found${vrfFilter ? ` in VRF ${vrfFilter}` : ''}.`].join('\n');
  }

  const rows = filtered.map((route) => {
    const proto = padRight(route.protocol, 6);
    if (route.nextHop === '0.0.0.0') {
      return `${proto} ${route.prefix} is directly connected, ${route.outInterface}`;
    }
    const labelNote = route.mplsLabel ? ` [${route.mplsLabel}]` : '';
    return `${proto} ${route.prefix} [${route.ad}/${route.metric}] via ${route.nextHop}, ${route.outInterface}${labelNote}`;
  });

  return [...legend, ...rows].join('\n');
}

function formatOspfNeighbors(neighbors: ProtocolNeighbor[]): string {
  const ospf = neighbors.filter((n) => n.protocol === 'OSPF');
  if (ospf.length === 0) {
    return '% OSPF not active or no OSPF neighbors present.';
  }
  const header =
    padRight('Neighbor ID', 17) +
    padRight('Pri', 5) +
    padRight('State', 14) +
    padRight('Dead Time', 11) +
    padRight('Address', 17) +
    'Interface';
  const rows = ospf.map((n) =>
    padRight(n.neighborId, 17) +
    padRight('1', 5) +
    padRight(n.state, 14) +
    padRight('00:00:34', 11) +
    padRight(n.neighborIp, 17) +
    n.localInterface
  );
  return [header, ...rows].join('\n');
}

function formatEigrpNeighbors(neighbors: ProtocolNeighbor[]): string {
  const eigrp = neighbors.filter((n) => n.protocol === 'EIGRP');
  if (eigrp.length === 0) {
    return '% EIGRP not active or no EIGRP neighbors present.';
  }
  const header =
    'EIGRP-IPv4 Neighbors\n' +
    padRight('H', 4) +
    padRight('Address', 17) +
    padRight('Interface', 22) +
    padRight('Hold', 6) +
    padRight('Uptime', 10) +
    'Info';
  const rows = eigrp.map((n, idx) =>
    padRight(String(idx), 4) +
    padRight(n.neighborIp, 17) +
    padRight(n.localInterface, 22) +
    padRight('12', 6) +
    padRight('01:42:18', 10) +
    (n.extra ?? n.state)
  );
  return [header, ...rows].join('\n');
}

function formatBgpSummary(node: TopologyNode): string {
  const bgp = node.neighbors.filter((n) => n.protocol === 'BGP');
  if (bgp.length === 0) {
    return '% BGP is not active on this device.';
  }
  const asnMatch = node.runningConfig.match(/router\s+bgp\s+(\d+)/i);
  const asn = asnMatch ? asnMatch[1] : '65000';
  const lines = [
    `BGP router identifier ${node.managementIp ?? '10.255.0.1'}, local AS number ${asn}`,
    '',
    padRight('Neighbor', 17) +
      padRight('V', 4) +
      padRight('AS', 8) +
      padRight('MsgRcvd', 9) +
      padRight('MsgSent', 9) +
      padRight('Up/Down', 10) +
      'State/PfxRcd',
  ];
  for (const n of bgp) {
    const peerAsMatch = n.extra?.match(/AS\s+(\d+)/i);
    const peerAs = peerAsMatch ? peerAsMatch[1] : asn;
    lines.push(
      padRight(n.neighborIp, 17) +
        padRight('4', 4) +
        padRight(peerAs, 8) +
        padRight('412', 9) +
        padRight('408', 9) +
        padRight('02:15:09', 10) +
        `${n.state} (${n.extra ?? 'OK'})`
    );
  }
  return lines.join('\n');
}

function formatMplsNeighbors(node: TopologyNode): string {
  const mpls = node.neighbors.filter((n) => n.protocol === 'MPLS');
  if (mpls.length === 0) {
    return '% MPLS LDP is not enabled on this device.';
  }
  return mpls
    .map(
      (n) =>
        `Peer LDP Ident: ${n.neighborId}; Local LDP Ident ${node.managementIp ?? '10.255.0.1'}:0\n` +
        `    TCP connection: ${n.neighborIp}.646 - ${node.managementIp ?? '10.255.0.1'}.38122\n` +
        `    State: ${n.state}; Msgs sent/rcvd: 184/182; Downstream\n` +
        `    LDP discovery sources:\n` +
        `      ${n.localInterface}, Src IP addr: ${n.neighborIp}`
    )
    .join('\n\n');
}

function formatMplsForwarding(node: TopologyNode): string {
  const labeled = node.routingTable.filter((r) => Boolean(r.mplsLabel));
  if (labeled.length === 0) {
    return '% No MPLS forwarding entries on this device.';
  }
  const header =
    padRight('Prefix', 20) +
    padRight('Next Hop', 17) +
    padRight('Interface', 20) +
    'Label Action';
  const rows = labeled.map(
    (r) =>
      padRight(r.prefix, 20) +
      padRight(r.nextHop, 17) +
      padRight(r.outInterface, 20) +
      (r.mplsLabel ?? '-')
  );
  return [header, ...rows].join('\n');
}

function formatDmvpn(node: TopologyNode): string {
  const dmvpn = node.neighbors.filter((n) => n.protocol === 'DMVPN');
  const tunnel = node.interfaces.find((i) => i.name.startsWith('Tunnel'));
  if (!tunnel && dmvpn.length === 0) {
    return '% DMVPN is not configured on this device.';
  }
  const lines = [
    `Interface: ${tunnel?.name ?? 'Tunnel0'}, IPv4 NHRP Details`,
    `Type: ${node.role === 'hub' ? 'Hub (NHS)' : 'Spoke'}, NHRP Peers: ${dmvpn.length}`,
    '',
    padRight('#', 4) +
      padRight('Peer NBMA Addr', 18) +
      padRight('Peer Tunnel Addr', 18) +
      padRight('State', 7) +
      'Details',
  ];
  dmvpn.forEach((n, idx) => {
    lines.push(
      padRight(String(idx + 1), 4) +
        padRight(n.neighborIp, 18) +
        padRight(n.neighborId, 18) +
        padRight(n.state, 7) +
        (n.extra ?? '')
    );
  });
  return lines.join('\n');
}

function formatVrfTable(node: TopologyNode): string {
  const vrfs = new Set<string>();
  for (const iface of node.interfaces) {
    if (iface.vrf) vrfs.add(iface.vrf);
  }
  for (const route of node.routingTable) {
    if (route.vrf) vrfs.add(route.vrf);
  }
  if (vrfs.size === 0) {
    return '% No VRFs configured on this device.';
  }
  const header = padRight('Name', 20) + padRight('Default RD', 15) + 'Interfaces';
  const rows = Array.from(vrfs).map((vrf) => {
    const rdMatch = node.runningConfig.match(
      new RegExp(`vrf\\s+definition\\s+${vrf}[\\s\\S]*?rd\\s+(\\S+)`, 'i')
    );
    const rd = rdMatch ? rdMatch[1] : '<not set>';
    const ifaces = node.interfaces
      .filter((i) => i.vrf === vrf)
      .map((i) => i.name)
      .join(', ');
    return padRight(vrf, 20) + padRight(rd, 15) + (ifaces || 'none');
  });
  return [header, ...rows].join('\n');
}

function extractConfigBlocks(runningConfig: string, headerRegex: RegExp): string {
  const lines = runningConfig.replace(/\r\n/g, '\n').split('\n');
  const blocks: string[] = [];
  let capturing = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!/^\s/.test(line)) {
      if (headerRegex.test(trimmed)) {
        capturing = true;
        blocks.push(line);
      } else {
        capturing = false;
      }
    } else if (capturing) {
      blocks.push(line);
    }
  }
  return blocks.join('\n');
}

export function executeSimulatedCli(node: TopologyNode, command: string): string {
  const raw = command.trim();
  if (!raw) return '';
  const cmd = raw.toLowerCase().replace(/\s+/g, ' ');

  if (node.cliResponses) {
    const exact = Object.entries(node.cliResponses).find(
      ([k]) => k.trim().toLowerCase() === cmd
    );
    if (exact) return exact[1];
  }

  if (cmd === '?' || cmd === 'help' || cmd === 'show ?') {
    return [
      `${node.hostname} Simulated IOS-XE EXEC Commands:`,
      '  show running-config              Display active configuration',
      '  show ip interface brief          IPv4 interface summary',
      '  show ipv6 interface brief        IPv6 interface summary',
      '  show ip route [vrf <name>]       IPv4 routing table',
      '  show ip ospf neighbor            OSPF neighbor adjacencies',
      '  show ip eigrp neighbors          EIGRP neighbor table',
      '  show ip bgp summary              BGP peer summary',
      '  show mpls ldp neighbor           MPLS LDP peer sessions',
      '  show mpls forwarding-table       MPLS LFIB label bindings',
      '  show dmvpn                       DMVPN / NHRP tunnel status',
      '  show vrf                         Configured VRFs and interfaces',
      '  show control-plane               Control Plane Policing (CoPP) status',
      '  show ip sla summary              IP SLA probe summary',
      '  show access-lists                Configured ACLs',
      '  show route-map                   Configured route-maps',
      '  show version                     Hardware and IOS-XE software info',
      '  ping <ip-address>                Simulated ICMP reachability test',
    ].join('\n');
  }

  if (
    cmd === 'show running-config' ||
    cmd === 'sh run' ||
    cmd === 'show run' ||
    cmd === 'sh running-config'
  ) {
    return node.runningConfig;
  }

  if (
    cmd === 'show ip interface brief' ||
    cmd === 'sh ip int br' ||
    cmd === 'show ip int br' ||
    cmd === 'sh ip interface brief'
  ) {
    return formatInterfaceBrief(node.interfaces);
  }

  if (
    cmd === 'show ipv6 interface brief' ||
    cmd === 'sh ipv6 int br' ||
    cmd === 'show ipv6 int br'
  ) {
    return formatIpv6InterfaceBrief(node.interfaces);
  }

  const vrfRouteMatch = cmd.match(/^(?:show|sh)\s+ip\s+route\s+vrf\s+(\S+)$/);
  if (vrfRouteMatch) {
    return formatRoutingTable(node.routingTable, vrfRouteMatch[1]);
  }

  if (cmd === 'show ip route' || cmd === 'sh ip route') {
    return formatRoutingTable(node.routingTable);
  }

  if (
    cmd === 'show ip ospf neighbor' ||
    cmd === 'sh ip ospf neighbor' ||
    cmd === 'sh ip ospf nei' ||
    cmd === 'show ip ospf nei'
  ) {
    return formatOspfNeighbors(node.neighbors);
  }

  if (
    cmd === 'show ip eigrp neighbors' ||
    cmd === 'sh ip eigrp neighbors' ||
    cmd === 'sh ip eigrp nei' ||
    cmd === 'show ip eigrp nei'
  ) {
    return formatEigrpNeighbors(node.neighbors);
  }

  if (
    cmd === 'show ip bgp summary' ||
    cmd === 'sh ip bgp summary' ||
    cmd === 'sh ip bgp sum' ||
    cmd === 'show bgp ipv4 unicast summary' ||
    cmd === 'show bgp vpnv4 unicast all summary'
  ) {
    return formatBgpSummary(node);
  }

  if (
    cmd === 'show mpls ldp neighbor' ||
    cmd === 'sh mpls ldp neighbor' ||
    cmd === 'sh mpls ldp nei'
  ) {
    return formatMplsNeighbors(node);
  }

  if (
    cmd === 'show mpls forwarding-table' ||
    cmd === 'sh mpls forwarding-table'
  ) {
    return formatMplsForwarding(node);
  }

  if (cmd === 'show dmvpn' || cmd === 'sh dmvpn') {
    return formatDmvpn(node);
  }

  if (cmd === 'show vrf' || cmd === 'sh vrf' || cmd === 'show ip vrf') {
    return formatVrfTable(node);
  }

  if (cmd === 'show version' || cmd === 'sh ver' || cmd === 'show ver') {
    return [
      `Cisco IOS XE Software, ${node.platform}`,
      `Technical Support: http://www.cisco.com/techsupport`,
      `${node.hostname} uptime is 3 days, 14 hours, 22 minutes`,
      `System image file is "bootflash:packages.conf"`,
      `Device status: ${node.status.toUpperCase()}`,
      `Active protocols: ${node.activeProtocols.join(', ') || 'None'}`,
    ].join('\n');
  }

  if (
    cmd === 'show control-plane' ||
    cmd === 'show policy-map control-plane' ||
    cmd === 'sh policy-map control-plane'
  ) {
    const copp = extractConfigBlocks(
      node.runningConfig,
      /^(?:control-plane|policy-map\s+COPP)/i
    );
    if (!copp) {
      return '% No Control Plane Policing (CoPP) policy configured on this device.';
    }
    return `Control Plane Input Policy Active:\n\n${copp}\n\n  Matched packets: 14,820 | Conformed: 14,820 | Dropped: 0`;
  }

  if (
    cmd === 'show ip sla summary' ||
    cmd === 'show ip sla statistics' ||
    cmd === 'sh ip sla summary'
  ) {
    const sla = extractConfigBlocks(node.runningConfig, /^ip\s+sla\s+\d+/i);
    if (!sla) {
      return '% No IP SLA operations configured on this device.';
    }
    return [
      'IPSLAs Latest Operation Summary',
      'Codes: * active, ^ inactive, ~ pending',
      '',
      'ID           Type        Destination       Stats       Return      Last',
      '                                           (ms)        Code        Run',
      '-----------------------------------------------------------------------',
      '*10          icmp-echo   10.200.1.50       RTT=2       OK          3 seconds ago',
    ].join('\n');
  }

  if (cmd === 'show access-lists' || cmd === 'sh access-lists') {
    const acls = extractConfigBlocks(
      node.runningConfig,
      /^(?:ip(?:v6)?\s+access-list|access-list)/i
    );
    return acls || '% No access-lists configured.';
  }

  if (cmd === 'show route-map' || cmd === 'sh route-map') {
    const maps = extractConfigBlocks(node.runningConfig, /^route-map/i);
    return maps || '% No route-maps configured.';
  }

  const pingMatch = cmd.match(/^ping\s+(\d+\.\d+\.\d+\.\d+)$/);
  if (pingMatch) {
    const target = pingMatch[1];
    const known =
      node.interfaces.some((i) => i.ipAddress === target) ||
      node.neighbors.some((n) => n.neighborIp === target || n.neighborId === target) ||
      node.routingTable.some((r) => r.nextHop === target || r.prefix.startsWith(target));
    if (known) {
      return [
        `Type escape sequence to abort.`,
        `Sending 5, 100-byte ICMP Echos to ${target}, timeout is 2 seconds:`,
        `!!!!!`,
        `Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms`,
      ].join('\n');
    }
    return [
      `Type escape sequence to abort.`,
      `Sending 5, 100-byte ICMP Echos to ${target}, timeout is 2 seconds:`,
      `UUUUU`,
      `Success rate is 0 percent (0/5) -- simulated target not in local RIB/neighbors`,
    ].join('\n');
  }

  return `% Invalid input detected at '^' marker. Type '?' for available commands.`;
}

export const simulatedAdapter: EmulatorAdapter = {
  provider: 'simulated',
  async checkHealth(
    config: EmulatorConnectionConfig
  ): Promise<EmulatorHealthResult> {
    return {
      ok: true,
      version: 'Certopology ENARSI Simulator 1.0',
      host: config.host,
      port: config.port,
      latencyMs: 1,
    };
  },
  async listProjects(): Promise<EmulatorProjectSummary[]> {
    return SIMULATED_TOPOLOGIES.map((topo) => ({
      project_id: topo.id,
      name: topo.name,
      status: 'opened',
    }));
  },
  async getTopology(
    _config: EmulatorConnectionConfig,
    presetId: string
  ): Promise<TopologyGraph> {
    return getSimulatedTopologyById(presetId);
  },
  async executeCommand(node: TopologyNode, command: string): Promise<string> {
    return executeSimulatedCli(node, command);
  },
};
