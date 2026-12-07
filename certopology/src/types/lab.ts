export type LabZoneColor =
  | 'emerald'
  | 'blue'
  | 'amber'
  | 'violet'
  | 'cyan'
  | 'rose'
  | 'zinc';

export interface LabBaseInterface {
  name: string;
  ipAddress: string;
  connectedTo?: string;
  vrf?: string;
  description?: string;
  addedInStep?: number;
}

export interface LabBaseDevice {
  id: string;
  hostname: string;
  role: string;
  deviceType: 'router' | 'l3-switch' | 'firewall' | 'server' | 'host' | 'cloud';
  platform: string;
  x: number;
  y: number;
  loopbackIp?: string;
  interfaces: LabBaseInterface[];
  baseConfig: string[];
  addedInStep?: number;
  addedByIntegrationId?: string;
  addedByBlueprintCode?: string;
  placementSide?: 'top' | 'bottom' | 'left' | 'right';
}

export interface LabBaseLink {
  id: string;
  source: string;
  target: string;
  sourceIntf: string;
  targetIntf: string;
  subnet: string;
  sourceIp?: string;
  targetIp?: string;
  linkType?: 'ethernet' | 'serial' | 'trunk';
  addedInStep?: number;
  addedByIntegrationId?: string;
  addedByBlueprintCode?: string;
}

export interface LabTopologyZone {
  id: string;
  label: string;
  sublabel?: string;
  color: LabZoneColor;
  nodeIds: string[];
  bounds?: { x: number; y: number; width: number; height: number };
  dashed?: boolean;
}

export interface LabEncapsulationLayer {
  /** Short protocol/layer name, e.g. 'IPsec IKEv2', 'mGRE', 'LDP Transport', 'Service Traffic' */
  name: string;
  /** Optional concise technical detail, e.g. 'ESP AES-GCM-256', 'Proto 47', 'VPNv4 Label' */
  detail?: string;
  /** Color token for concentric sleeve and nested badge */
  color: LabZoneColor;
}

export interface LabOverlayTunnel {
  id: string;
  source: string;
  target: string;
  label: string;
  sublabel?: string;
  color: LabZoneColor;
  style?: 'dashed' | 'solid' | 'double';
  curveOffset?: number;
  bidirectional?: boolean;
  /**
   * Optional multi-layer encapsulation stack ordered outermost -> innermost
   * (e.g., [IPsec (outer), mGRE (middle), Service Traffic (inner)]).
   * Rendered as concentric nested sleeves on the topology canvas and as a nested
   * encapsulation diagram in the UI.
   */
  encapsulationStack?: LabEncapsulationLayer[];
}

export interface LabNodeOverlayBadge {
  nodeId: string;
  label: string;
  color: LabZoneColor;
}

export interface LabLinkOverlay {
  linkId: string;
  protocolBadge: string;
  color: LabZoneColor;
  highlight?: boolean;
}

export interface LabDevicePosition {
  x: number;
  y: number;
}

export interface LabTopologyStepOverlay {
  stepNumber: number;
  title: string;
  goalSummary: string;
  zones?: LabTopologyZone[];
  replaceZoneIds?: string[];
  tunnels?: LabOverlayTunnel[];
  replaceTunnelIds?: string[];
  nodeBadges?: LabNodeOverlayBadge[];
  linkOverlays?: LabLinkOverlay[];
  /**
   * Optional per-step device coordinate overrides (unscaled plan coordinates,
   * same coordinate space as `LabBaseDevice.x` / `y`). Applied cumulatively
   * from this step onward unless overridden again in a later step.
   */
  devicePositions?: Record<string, LabDevicePosition>;
  addedProtocolsByNode?: Record<string, string[]>;
  addedDevices?: LabBaseDevice[];
  addedLinks?: LabBaseLink[];
  addedInterfacesByNode?: Record<string, LabBaseInterface[]>;
  configDeltaByNode: Record<string, string[]>;
  verificationChecklist: { device: string; command: string; expected: string }[];
}

export interface LabTopologyPlan {
  topicId: string;
  title: string;
  baseSummary: string;
  goalSummary: string;
  devices: LabBaseDevice[];
  links: LabBaseLink[];
  steps: LabTopologyStepOverlay[];
}

export type IntegrationAnchorHint =
  | 'core'
  | 'edge'
  | 'branch'
  | 'access'
  | 'first'
  | 'last';

export interface LabIntegrationAddedDevice {
  id: string;
  hostname: string;
  role: string;
  deviceType: LabBaseDevice['deviceType'];
  platform: string;
  loopbackIp?: string;
  placementSide: 'top' | 'bottom' | 'left' | 'right';
  extraInterfaces?: LabBaseInterface[];
  baseConfig: string[];
  protocols: string[];
  badge?: { label: string; color: LabZoneColor };
  stepCommands: string[];
}

export interface LabIntegrationAddedLink {
  id: string;
  /** Added device id OR anchor selector ('anchor:core' | 'anchor:edge' | 'anchor:branch' | 'anchor:access' | 'anchor:first' | 'anchor:last') */
  source: string;
  /** Added device id OR anchor selector */
  target: string;
  /** Optional interface short name on source (auto-allocated for existing anchors if omitted) */
  sourceIntf?: string;
  /** Optional interface short name on target (auto-allocated for existing anchors if omitted) */
  targetIntf?: string;
  subnet: string;
  sourceIp: string;
  targetIp: string;
  linkType?: 'ethernet' | 'serial' | 'trunk';
  /** Optional VRF applied on the anchor interface of this link */
  anchorVrf?: string;
  overlay?: { protocolBadge: string; color: LabZoneColor; highlight?: boolean };
  /** Extra IOS-XE interface commands on the existing anchor router's new interface */
  anchorIntfCommands?: string[];
  /** Extra IOS-XE interface commands on the new device's interface */
  newDeviceIntfCommands?: string[];
}

export interface LabIntegrationAddedZone {
  id: string;
  label: string;
  sublabel?: string;
  color: LabZoneColor;
  /** Mix of added device IDs and anchor selectors */
  members: string[];
  dashed?: boolean;
}

export interface LabIntegrationAddedTunnel {
  id: string;
  source: string;
  target: string;
  label: string;
  sublabel?: string;
  color: LabZoneColor;
  style?: 'dashed' | 'solid' | 'double';
  bidirectional?: boolean;
  encapsulationStack?: LabEncapsulationLayer[];
}

export interface LabIntegrationAddedLinkOverlay {
  /** Base or added device ID, hostname, or anchor selector ('anchor:edge', etc.) */
  source: string;
  target: string;
  protocolBadge: string;
  color: LabZoneColor;
  highlight?: boolean;
}

export interface LabIntegrationAddedNodeBadge {
  /** Base or added device ID, hostname, or anchor selector */
  device: string;
  label: string;
  color: LabZoneColor;
}

export interface LabIntegrationModule {
  id: string;
  requiredMasteredTopicId: string;
  requiredTopicTitle: string;
  requiredBlueprintCode: string;
  applicableToTopicIds: string[];
  title: string;
  summary: string;
  topologyImpact: string;
  addedDevices: LabIntegrationAddedDevice[];
  addedLinks: LabIntegrationAddedLink[];
  addedZones?: LabIntegrationAddedZone[];
  addedTunnels?: LabIntegrationAddedTunnel[];
  addedLinkOverlays?: LabIntegrationAddedLinkOverlay[];
  addedNodeBadges?: LabIntegrationAddedNodeBadge[];
  anchorOverridesByTopic?: Record<string, Partial<Record<IntegrationAnchorHint, string>>>;
  configSnippets: { device: string; commands: string[] }[];
  verificationCommands: string[];
  troubleshootingTwist: string;
}

export interface BuiltLabSpec {
  primaryTopicId: string;
  primaryTitle: string;
  includedMasteredTopicIds: string[];
  availableIntegrations: LabIntegrationModule[];
  masteredIntegrationIds: string[];
  optionalIntegrations: LabIntegrationModule[];
  activeIntegrations: LabIntegrationModule[];
  lockedIntegrations: LabIntegrationModule[]; // Always empty [] — labs are never locked behind quizzes
  addedElements: {
    integrationId: string;
    blueprintCode: string;
    topicTitle: string;
    devices: LabBaseDevice[];
    links: LabBaseLink[];
  }[];
  combinedObjectives: string[];
  combinedSteps: {
    phase: string;
    title: string;
    instruction: string;
    cliHint?: string;
    verificationCommand: string;
    expectedResult: string;
  }[];
  combinedTroubleshooting: {
    source: string;
    symptom: string;
    rootCause: string;
    fix: string;
  }[];
  markdownExport: string;
}
