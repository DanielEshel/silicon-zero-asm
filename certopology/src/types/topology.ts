export type DeviceRole =
  | 'router'
  | 'l3-switch'
  | 'firewall'
  | 'pe-router'
  | 'p-router'
  | 'ce-router'
  | 'hub'
  | 'spoke'
  | 'server'
  | 'cloud';

export type ProtocolLayer =
  | 'OSPF'
  | 'EIGRP'
  | 'BGP'
  | 'MPLS'
  | 'DMVPN'
  | 'VRF'
  | 'IPv6'
  | 'Security'
  | 'Management';

export interface TopologyInterface {
  name: string;
  ipAddress?: string;
  subnetMask?: string;
  ipv6Address?: string;
  status: 'up' | 'down' | 'admin-down';
  vrf?: string;
  area?: string;
  mplsEnabled?: boolean;
  description?: string;
}

export interface ProtocolNeighbor {
  protocol: ProtocolLayer;
  neighborId: string;
  neighborIp: string;
  localInterface: string;
  state: string;
  extra?: string;
}

export interface RouteEntry {
  prefix: string;
  protocol: string;
  nextHop: string;
  outInterface: string;
  ad: number;
  metric: number;
  vrf?: string;
  mplsLabel?: string;
}

export interface TopologyNode {
  id: string;
  label: string;
  hostname: string;
  role: DeviceRole;
  platform: string;
  position: { x: number; y: number };
  managementIp?: string;
  consolePort?: number;
  gns3NodeId?: string;
  status: 'running' | 'stopped' | 'suspended';
  activeProtocols: ProtocolLayer[];
  interfaces: TopologyInterface[];
  neighbors: ProtocolNeighbor[];
  routingTable: RouteEntry[];
  runningConfig: string;
  cliResponses?: Record<string, string>;
}

export interface TopologyLink {
  id: string;
  source: string;
  target: string;
  sourceInterface: string;
  targetInterface: string;
  subnet: string;
  protocols: ProtocolLayer[];
  bandwidth?: string;
  tunnelOverlay?: boolean;
  label?: string;
}

export interface DataFlowStep {
  stepNumber: number;
  fromNodeId: string;
  toNodeId: string;
  edgeId?: string;
  action: string;
  packetSummary: string;
  headers: Record<string, string>;
}

export interface DataFlowPacket {
  id: string;
  label: string;
  protocol: ProtocolLayer;
  description: string;
  steps: DataFlowStep[];
}

export interface TopologyGraph {
  id: string;
  name: string;
  description: string;
  source: 'simulated' | 'gns3-live';
  gns3ProjectId?: string;
  topicIds: string[];
  nodes: TopologyNode[];
  links: TopologyLink[];
  dataFlows: DataFlowPacket[];
  lastSyncedAt?: string;
}

export interface EmulatorConnectionConfig {
  provider: 'simulated' | 'gns3';
  host: string;
  port: number;
  useTls: boolean;
  username?: string;
  wsBridgeUrl: string;
  activeProjectId?: string;
}
