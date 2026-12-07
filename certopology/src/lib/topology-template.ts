import type {
  LabBaseDevice,
  LabBaseLink,
  LabEncapsulationLayer,
  LabOverlayTunnel,
  LabTopologyPlan,
  LabTopologyStepOverlay,
  LabTopologyZone,
  LabZoneColor,
} from '@/types/lab';

/**
 * Reusable Logical Topology Template & Builder
 * --------------------------------------------
 * Use this module when authoring new ENARSI / ENCOR / CCNA lab topologies so
 * every lab starts from spacious, collision-safe coordinates, auto-framed zones
 * (no stale manual bounds), and first-class multi-layer tunnel encapsulation.
 *
 * The canvas renderer (`LabTopologyPlanner.tsx`) and layout engine (`topology-layout.ts`) automatically:
 * 1. Reposition network elements per step — combining optional authored `step.devicePositions`
 *    with deterministic constraint relaxation so cards, badges, tunnel arcs, and tunnel labels
 *    stay collision-free at 100% zoom and never jump when zooming.
 * 2. Route tunnel arcs around bystander cards so arcs and labels never collide with routers.
 * 3. Compute zone boxes dynamically from `nodeIds` (enclosing all cards + badges).
 * 4. Render `encapsulationStack` tunnels as concentric nested sleeves and display
 *    a visual outer -> inner encapsulation breakdown below the canvas.
 */

export type TopologyLayoutPresetId =
  | 'linear-5'
  | 'diamond-5'
  | 'hub-spoke-5'
  | 'dual-isp-edge-5'
  | 'star-5';

export interface LayoutSlot {
  x: number;
  y: number;
}

/**
 * Pre-calibrated unscaled coordinates (multiplied by LOGICAL_SCALE = 1.42 in
 * LabTopologyPlanner). Designed with generous spacing for enterprise cards,
 * two-row node badges, floating link pills, and multi-layer tunnel arcs.
 */
export const TOPOLOGY_LAYOUT_PRESETS: Record<TopologyLayoutPresetId, LayoutSlot[]> = {
  // e.g. CE1 — PE1 — P1 — PE2 — CE2
  'linear-5': [
    { x: 110, y: 215 },
    { x: 275, y: 215 },
    { x: 440, y: 215 },
    { x: 605, y: 215 },
    { x: 770, y: 215 },
  ],
  // e.g. Core — Top/Bottom Transit — Edge — Remote DC
  'diamond-5': [
    { x: 115, y: 215 },
    { x: 340, y: 115 },
    { x: 340, y: 315 },
    { x: 565, y: 215 },
    { x: 765, y: 215 },
  ],
  // e.g. Hub + 3 Spokes around a central WAN transport cloud
  'hub-spoke-5': [
    { x: 135, y: 135 }, // Hub (top-left)
    { x: 440, y: 230 }, // WAN Cloud (center)
    { x: 135, y: 330 }, // Spoke 1 (bottom-left)
    { x: 745, y: 330 }, // Spoke 2 (bottom-right)
    { x: 745, y: 135 }, // Spoke 3 (top-right)
  ],
  // e.g. Campus — Edge — ISP1 (top) / ISP2 (bottom) — Cloud/Responder
  'dual-isp-edge-5': [
    { x: 115, y: 215 },
    { x: 310, y: 215 },
    { x: 525, y: 115 },
    { x: 525, y: 315 },
    { x: 745, y: 215 },
  ],
  // e.g. Top Gateway + Left/Right Peers around a central Switch
  'star-5': [
    { x: 440, y: 82 },
    { x: 145, y: 195 },
    { x: 440, y: 245 },
    { x: 145, y: 335 },
    { x: 735, y: 335 },
  ],
};

export type TemplateDeviceInput = Omit<LabBaseDevice, 'x' | 'y'> & {
  x?: number;
  y?: number;
};

/**
 * Defines a logical zone purely from its member `nodeIds`.
 * Avoids brittle hardcoded `bounds` — `LabTopologyPlanner` always computes
 * exact member-enclosing rectangles including node badges and nesting offsets.
 */
export function defineZone(
  spec: Omit<LabTopologyZone, 'bounds'>
): LabTopologyZone {
  return { ...spec };
}

/**
 * Defines a standard single-layer overlay tunnel or control-plane arrow.
 */
export function defineTunnel(spec: LabOverlayTunnel): LabOverlayTunnel {
  return { ...spec };
}

export interface EncapsulatedTunnelInput {
  id: string;
  source: string;
  target: string;
  /**
   * Ordered outermost -> innermost **tunnel/encapsulation layers only**.
   * Do NOT put routing protocols (like EIGRP/OSPF) here — place routing
   * overlays on a zone instead.
   *
   * Example (2-layer DMVPN):
   *   [
   *     { name: 'IPsec IKEv2', detail: 'ESP AES-GCM-256', color: 'amber' },
   *     { name: 'mGRE Tunnel0', detail: 'Proto 47', color: 'cyan' },
   *   ]
   *
   * Example (3-layer L2-over-GRE-over-IPsec):
   *   [
   *     { name: 'IPsec IKEv2', detail: 'ESP AES-GCM-256', color: 'amber' },
   *     { name: 'mGRE Tunnel0', detail: 'Proto 47', color: 'cyan' },
   *     { name: 'VXLAN / L2TPv3', detail: 'L2 Service Tunnel', color: 'violet' },
   *   ]
   */
  layers: LabEncapsulationLayer[];
  label?: string;
  sublabel?: string;
  style?: 'dashed' | 'solid' | 'double';
  curveOffset?: number;
  bidirectional?: boolean;
}

/**
 * Defines a multi-layer encapsulated tunnel (e.g., Service -> GRE -> IPsec).
 * Renders concentric nested sleeves on the SVG canvas and a visual outer-to-inner
 * encapsulation stack diagram beneath the topology.
 */
export function defineEncapsulatedTunnel(
  spec: EncapsulatedTunnelInput
): LabOverlayTunnel {
  const outer = spec.layers[0];
  const defaultLabel = spec.layers.map((l) => l.name).join(' ⊃ ');
  const defaultSublabel = spec.layers
    .map((l) => l.detail)
    .filter(Boolean)
    .join(' · ');

  return {
    id: spec.id,
    source: spec.source,
    target: spec.target,
    label: spec.label ?? defaultLabel,
    sublabel: spec.sublabel ?? (defaultSublabel || undefined),
    color: outer?.color ?? 'violet',
    style: spec.style ?? 'solid',
    curveOffset: spec.curveOffset,
    bidirectional: spec.bidirectional ?? true,
    encapsulationStack: spec.layers,
  };
}

export interface CreateTopologyPlanInput {
  topicId: string;
  title: string;
  baseSummary: string;
  goalSummary: string;
  layout?: TopologyLayoutPresetId;
  devices: TemplateDeviceInput[];
  links: LabBaseLink[];
  steps: LabTopologyStepOverlay[];
}

/**
 * Creates a complete `LabTopologyPlan` using a named layout preset (with optional
 * per-device coordinate overrides). Guarantees every device has valid coordinates
 * and keeps authoring concise and consistent across future labs.
 */
export function createTopologyPlan(
  input: CreateTopologyPlanInput
): LabTopologyPlan {
  const slots = input.layout ? TOPOLOGY_LAYOUT_PRESETS[input.layout] : [];

  const devices: LabBaseDevice[] = input.devices.map((dev, idx) => {
    const presetSlot = slots[idx] ?? {
      x: 120 + (idx % 5) * 165,
      y: 215 + Math.floor(idx / 5) * 130,
    };
    return {
      ...dev,
      x: dev.x ?? presetSlot.x,
      y: dev.y ?? presetSlot.y,
    };
  });

  return {
    topicId: input.topicId,
    title: input.title,
    baseSummary: input.baseSummary,
    goalSummary: input.goalSummary,
    devices,
    links: input.links,
    steps: input.steps,
  };
}
