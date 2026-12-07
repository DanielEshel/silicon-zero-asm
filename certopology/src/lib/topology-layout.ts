/**
 * Pure (framework-free) layout engine for the logical topology planner.
 *
 * Responsible for:
 *  - cumulative step state (zones, tunnels, badges, overlays)
 *  - step-aware device placement (moving network elements per step so that
 *    tunnels, tunnel labels, badges and cards never overlap)
 *  - collision-free placement of zone / link / interface / tunnel pills
 *
 * Kept independent of React so it can be unit-checked from scripts
 * (see scripts/content-qa/check-topology-layout.ts).
 */
import type {
  IntegrationAnchorHint,
  LabBaseDevice,
  LabBaseInterface,
  LabBaseLink,
  LabEncapsulationLayer,
  LabIntegrationModule,
  LabLinkOverlay,
  LabNodeOverlayBadge,
  LabOverlayTunnel,
  LabTopologyPlan,
  LabTopologyStepOverlay,
  LabTopologyZone,
} from '@/types/lab';

export interface PlannerStep extends LabTopologyStepOverlay {
  isIntegration?: boolean;
  integrationModule?: LabIntegrationModule;
}

export interface CumulativeState {
  stepNumber: number;
  zones: LabTopologyZone[];
  newZoneIds: Set<string>;
  tunnels: LabOverlayTunnel[];
  newTunnelIds: Set<string>;
  nodeBadgesByNode: Record<string, LabNodeOverlayBadge[]>;
  newBadgeKeys: Set<string>;
  linkOverlaysByLink: Record<string, LabLinkOverlay>;
  newLinkIds: Set<string>;
  protocolsByNode: Record<string, string[]>;
  configDeltasByNode: Record<
    string,
    { stepNumber: number; stepTitle: string; commands: string[]; isIntegration?: boolean }[]
  >;
  /** Authored device positions accumulated up to this step (unscaled coordinates). */
  devicePositions: Record<string, { x: number; y: number }>;
  /** Network elements dynamically added by joined subjects up to this step. */
  addedDevices: LabBaseDevice[];
  newDeviceIds: Set<string>;
  addedLinks: LabBaseLink[];
  newPhysicalLinkIds: Set<string>;
  addedInterfacesByNode: Record<string, LabBaseInterface[]>;
}

export interface BoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const LOGICAL_SCALE = 1.42;
export const VIRTUAL_W = 1250;
export const VIRTUAL_H = 610;
export const CARD_WIDTH = 148;
export const CARD_HEIGHT = 66;
export const MIN_ZOOM = 0.65;
export const MAX_ZOOM = 2.6;

export function getHudRects(
  canvasW = VIRTUAL_W,
  canvasH = VIRTUAL_H
): { label: string; rect: BoxRect }[] {
  const trW = Math.round(245 * (canvasW / VIRTUAL_W));
  const trH = Math.round(48 * (canvasH / VIRTUAL_H));
  const blW = Math.round(690 * (canvasW / VIRTUAL_W));
  const blH = Math.round(48 * (canvasH / VIRTUAL_H));
  return [
    { label: 'top-right HUD', rect: { x: canvasW - trW, y: 0, w: trW, h: trH } },
    { label: 'bottom-left HUD', rect: { x: 0, y: canvasH - blH, w: blW, h: blH } },
  ];
}

export function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1)}…`;
}

export function estimateTextWidth(text: string, charPx = 6.2, pad = 16): number {
  return Math.max(34, Math.round(text.length * charPx + pad));
}

export function rectsOverlap(a: BoxRect, b: BoxRect, pad = 5): boolean {
  return (
    a.x - pad < b.x + b.w &&
    a.x + a.w + pad > b.x &&
    a.y - pad < b.y + b.h &&
    a.y + a.h + pad > b.y
  );
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deterministic 2D collision solver for floating pills (interface labels,
 * /30 subnets, link overlays, and tunnel tags) against device cards, badges,
 * and already-placed labels.
 *
 * Searches:
 *  1. Normal offsets from the primary anchor `(baseCx, baseCy)`
 *  2. Optional extra anchors (e.g. points slid along a tunnel arc or wire)
 *  3. Vertical offsets from the primary anchor
 *  4. Compact expanding 2D spiral around the primary anchor
 *  5. Minimum-overlap fallback (strongly penalizing device card overlaps)
 */
export function placeCollisionFreeBox(
  baseCx: number,
  baseCy: number,
  w: number,
  h: number,
  nx: number,
  ny: number,
  occupied: BoxRect[],
  candidateNormalOffsets: number[],
  fallbackVerticalOffsets: number[] = [-18, 18, -34, 34, -50, 50],
  extraAnchors: Array<{ cx: number; cy: number }> = [],
  pad = 4,
  hardOccupiedCount = 0,
  canvasW = VIRTUAL_W,
  canvasH = VIRTUAL_H
): { cx: number; cy: number; rect: BoxRect } {
  const tried: BoxRect[] = [];
  const tryPos = (cx: number, cy: number): BoxRect | null => {
    const clampedCx = clamp(cx, w / 2 + 8, canvasW - w / 2 - 8);
    const clampedCy = clamp(cy, h / 2 + 8, canvasH - h / 2 - 8);
    const rect: BoxRect = {
      x: clampedCx - w / 2,
      y: clampedCy - h / 2,
      w,
      h,
    };
    tried.push(rect);
    const hits = occupied.some((occ) => rectsOverlap(rect, occ, pad));
    return hits ? null : rect;
  };

  // Pass 1: close normal offsets (<= 30px) so pills stay tightly attached to their anchor
  const closeNormalOffsets = candidateNormalOffsets.filter((o) => Math.abs(o) <= 30);
  const farNormalOffsets = candidateNormalOffsets.filter((o) => Math.abs(o) > 30);

  for (const offset of closeNormalOffsets) {
    const rect = tryPos(baseCx + nx * offset, baseCy + ny * offset);
    if (rect) {
      occupied.push(rect);
      return { cx: rect.x + w / 2, cy: rect.y + h / 2, rect };
    }
  }

  // Pass 2: slide slightly along the parent curve/wire before pushing far off the normal
  for (const anchor of extraAnchors) {
    for (const nOff of [0, 14, -14, 26, -26]) {
      const rect = tryPos(anchor.cx + nx * nOff, anchor.cy + ny * nOff);
      if (rect) {
        occupied.push(rect);
        return { cx: rect.x + w / 2, cy: rect.y + h / 2, rect };
      }
    }
  }

  // Pass 3: wider normal offsets
  for (const offset of farNormalOffsets) {
    const rect = tryPos(baseCx + nx * offset, baseCy + ny * offset);
    if (rect) {
      occupied.push(rect);
      return { cx: rect.x + w / 2, cy: rect.y + h / 2, rect };
    }
  }

  for (const dy of fallbackVerticalOffsets) {
    const rect = tryPos(baseCx, baseCy + dy);
    if (rect) {
      occupied.push(rect);
      return { cx: rect.x + w / 2, cy: rect.y + h / 2, rect };
    }
  }

  // Compact expanding 2D ring search around the anchor so pills never collapse onto cards
  const ringRadii = [24, 42, 60, 78, 96, 118, 144];
  const angleSteps = 12;
  for (const r of ringRadii) {
    for (let aIdx = 0; aIdx < angleSteps; aIdx++) {
      const angle = (aIdx * Math.PI * 2) / angleSteps;
      const rect = tryPos(baseCx + Math.cos(angle) * r, baseCy + Math.sin(angle) * r);
      if (rect) {
        occupied.push(rect);
        return { cx: rect.x + w / 2, cy: rect.y + h / 2, rect };
      }
    }
  }

  // Emergency fallback: pick the candidate with the smallest weighted overlap area
  let bestRect: BoxRect = {
    x: clamp(baseCx, w / 2 + 8, canvasW - w / 2 - 8) - w / 2,
    y: clamp(baseCy, h / 2 + 8, canvasH - h / 2 - 8) - h / 2,
    w,
    h,
  };
  let bestScore = Infinity;
  for (const cand of tried) {
    let score = 0;
    for (let idx = 0; idx < occupied.length; idx++) {
      const weight = idx < hardOccupiedCount ? 50 : 1;
      score += overlapArea(cand, occupied[idx], 2) * weight;
    }
    if (score < bestScore) {
      bestScore = score;
      bestRect = cand;
    }
  }
  occupied.push(bestRect);
  return { cx: bestRect.x + w / 2, cy: bestRect.y + h / 2, rect: bestRect };
}

export function matchPlanDevices(
  deviceLabel: string,
  devices: LabBaseDevice[]
): LabBaseDevice[] {
  if (devices.length === 0) return [];
  const q = deviceLabel.trim().toLowerCase();
  if (!q) return [devices[0]];

  const exact = devices.filter(
    (d) => d.id.toLowerCase() === q || d.hostname.toLowerCase() === q
  );
  if (exact.length > 0) return exact;

  const prefix = devices.filter(
    (d) =>
      d.id.toLowerCase().startsWith(q) ||
      d.hostname.toLowerCase().startsWith(q) ||
      q.startsWith(d.id.toLowerCase())
  );
  if (prefix.length > 0) return prefix;

  const partial = devices.filter(
    (d) =>
      d.hostname.toLowerCase().includes(q) || d.role.toLowerCase().includes(q)
  );
  if (partial.length > 0) return partial;

  return [devices[0]];
}

const INFRA_TYPES = new Set<LabBaseDevice['deviceType']>([
  'router',
  'l3-switch',
  'firewall',
]);

export function resolveAnchorDevice(
  plan: LabTopologyPlan,
  selector: string,
  excludeIds?: Set<string>,
  overrides?: Record<string, Partial<Record<IntegrationAnchorHint, string>>>
): LabBaseDevice | undefined {
  if (plan.devices.length === 0) return undefined;

  if (!selector.startsWith('anchor:')) {
    const direct = plan.devices.find(
      (d) =>
        d.id.toLowerCase() === selector.toLowerCase() ||
        d.hostname.toLowerCase() === selector.toLowerCase()
    );
    if (direct && !excludeIds?.has(direct.id)) return direct;
    return matchPlanDevices(selector, plan.devices)[0];
  }

  const hint = selector.slice('anchor:'.length) as IntegrationAnchorHint;
  const infraAll = plan.devices.filter((d) => INFRA_TYPES.has(d.deviceType));
  const routerPool = plan.devices.filter(
    (d) => d.deviceType === 'router' || d.deviceType === 'l3-switch'
  );
  const candidates =
    routerPool.length > 0
      ? routerPool
      : infraAll.length > 0
        ? infraAll
        : plan.devices;

  const avail = excludeIds
    ? candidates.filter((d) => !excludeIds.has(d.id))
    : candidates;
  const pool = avail.length > 0 ? avail : candidates;

  // 1. Check explicit per-topic override
  const overrideId = overrides?.[plan.topicId]?.[hint];
  if (overrideId) {
    const hit = pool.find((d) => d.id === overrideId);
    if (hit) return hit;
  }

  const matchesKeyword = (d: LabBaseDevice, keywords: string[]): boolean => {
    const text = `${d.id} ${d.hostname} ${d.role}`.toLowerCase();
    return keywords.some((kw) => text.includes(kw));
  };

  let picked: LabBaseDevice | undefined;

  switch (hint) {
    case 'access': {
      picked =
        pool.find((d) => d.deviceType === 'l3-switch') ??
        pool.find((d) =>
          matchesKeyword(d, ['access', 'relay', 'gw', 'dist', 'sw1', 'branch'])
        ) ??
        pool[0];
      break;
    }
    case 'core': {
      picked =
        pool.find((d) =>
          matchesKeyword(d, ['core', 'hub', 'p1', 'lsr', 'abr2', 'abr1', 'isp1'])
        ) ??
        pool.find((d) => matchesKeyword(d, ['r3', 'r2'])) ??
        pool[Math.floor(pool.length / 2)];
      break;
    }
    case 'edge': {
      picked =
        pool.find((d) =>
          matchesKeyword(d, [
            'edge',
            'pe1',
            'ler',
            'gw',
            'relay',
            'branch-r1',
            'r1',
          ])
        ) ?? pool[0];
      break;
    }
    case 'branch': {
      picked =
        [...pool]
          .reverse()
          .find((d) =>
            matchesKeyword(d, [
              'spoke',
              'ce',
              'branch',
              'asbr',
              'remote',
              'stub',
              'r5',
              'r4',
              'isp2',
            ])
          ) ?? pool[pool.length - 1];
      break;
    }
    case 'first': {
      picked = pool[0];
      break;
    }
    case 'last': {
      picked = pool[pool.length - 1];
      break;
    }
    default: {
      picked = pool[0];
    }
  }

  return picked ?? pool[0] ?? plan.devices[0];
}

function normalizeIntfToken(name: string): string {
  const n = name.trim().toLowerCase();
  return n
    .replace(/^gigabitethernet/, 'gi')
    .replace(/^fastethernet/, 'fa')
    .replace(/^tengigabitethernet/, 'te');
}

function formatShortIntf(fullName: string): string {
  if (fullName.startsWith('GigabitEthernet')) {
    return `Gi${fullName.slice('GigabitEthernet'.length)}`;
  }
  return fullName;
}

function formatFullIntf(shortOrFull: string): string {
  if (/^Gi(?=\d)/i.test(shortOrFull)) {
    return `GigabitEthernet${shortOrFull.slice(2)}`;
  }
  return shortOrFull;
}

export function allocateNextInterface(
  device: LabBaseDevice,
  usedByNode: Map<string, Set<string>>
): { fullName: string; shortName: string } {
  let used = usedByNode.get(device.id);
  if (!used) {
    used = new Set<string>();
    for (const intf of device.interfaces) {
      used.add(normalizeIntfToken(intf.name));
    }
    usedByNode.set(device.id, used);
  }

  const existingNames = [...device.interfaces.map((i) => i.name), ...used];

  if (device.deviceType === 'server' || device.deviceType === 'host') {
    for (let idx = 0; idx < 32; idx++) {
      const candidate = `eth${idx}`;
      if (!used.has(candidate)) {
        used.add(candidate);
        return { fullName: candidate, shortName: candidate };
      }
    }
  }

  const hasSwitchPort =
    device.deviceType === 'l3-switch' ||
    existingNames.some((n) => /1\/0\/\d+/.test(n));
  if (hasSwitchPort) {
    for (let idx = 2; idx < 48; idx++) {
      const shortName = `Gi1/0/${idx}`;
      const norm = normalizeIntfToken(shortName);
      if (!used.has(norm)) {
        used.add(norm);
        return { fullName: `GigabitEthernet1/0/${idx}`, shortName };
      }
    }
  }

  const hasZeroSlash = existingNames.some((n) => /(?:^|gi|ethernet)0\/\d+/i.test(n));
  if (hasZeroSlash) {
    for (let idx = 0; idx < 32; idx++) {
      const shortName = `Gi0/${idx}`;
      const norm = normalizeIntfToken(shortName);
      if (!used.has(norm)) {
        used.add(norm);
        return { fullName: `GigabitEthernet0/${idx}`, shortName };
      }
    }
  }

  for (let idx = 1; idx < 32; idx++) {
    const shortName = `Gi${idx}`;
    const norm = normalizeIntfToken(shortName);
    if (!used.has(norm)) {
      used.add(norm);
      return { fullName: `GigabitEthernet${idx}`, shortName };
    }
  }

  const fallbackIdx = used.size + 1;
  const fallbackShort = `Gi${fallbackIdx}`;
  used.add(normalizeIntfToken(fallbackShort));
  return { fullName: `GigabitEthernet${fallbackIdx}`, shortName: fallbackShort };
}

function extractPrefixLength(cidrOrSubnet: string): number {
  const match = cidrOrSubnet.match(/\/(\d{1,3})/);
  return match ? Number(match[1]) : 30;
}

function prefixToMask(cidrOrSubnet: string): string {
  if (cidrOrSubnet.includes(':')) return '';
  const prefix = clamp(extractPrefixLength(cidrOrSubnet), 0, 32);
  const maskNum = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return [
    (maskNum >>> 24) & 255,
    (maskNum >>> 16) & 255,
    (maskNum >>> 8) & 255,
    maskNum & 255,
  ].join('.');
}

function buildInterfaceCliBlock(
  fullName: string,
  peerHostname: string,
  peerIntf: string,
  ip: string,
  subnet: string,
  vrf?: string,
  extraCommands?: string[]
): string[] {
  const lines = [
    `interface ${fullName}`,
    ` description To ${peerHostname} ${peerIntf}`,
  ];
  if (vrf) {
    lines.push(` vrf forwarding ${vrf}`);
  }
  const prefix = extractPrefixLength(subnet);
  if (subnet.includes(':') || ip.includes(':')) {
    lines.push(` ipv6 address ${ip}/${prefix}`);
  } else {
    const mask = prefixToMask(subnet);
    lines.push(` ip address ${ip} ${mask}`);
  }
  if (extraCommands) {
    for (const cmd of extraCommands) {
      lines.push(cmd.startsWith(' ') ? cmd : ` ${cmd}`);
    }
  }
  lines.push(' no shutdown');
  return lines;
}

export function buildIntegrationSteps(
  plan: LabTopologyPlan,
  activeIntegrations: LabIntegrationModule[]
): PlannerStep[] {
  const baseMaxStep = plan.steps.reduce(
    (max, step) => Math.max(max, step.stepNumber),
    0
  );

  // Seed interface registry across all base devices & base links so newly allocated
  // interfaces never collide across stacked integration modules.
  const usedIntfsByNode = new Map<string, Set<string>>();
  for (const dev of plan.devices) {
    const set = new Set<string>();
    for (const intf of dev.interfaces) {
      set.add(normalizeIntfToken(intf.name));
    }
    usedIntfsByNode.set(dev.id, set);
  }
  for (const link of plan.links) {
    const srcSet = usedIntfsByNode.get(link.source) ?? new Set<string>();
    srcSet.add(normalizeIntfToken(link.sourceIntf));
    usedIntfsByNode.set(link.source, srcSet);

    const dstSet = usedIntfsByNode.get(link.target) ?? new Set<string>();
    dstSet.add(normalizeIntfToken(link.targetIntf));
    usedIntfsByNode.set(link.target, dstSet);
  }

  return activeIntegrations.map((mod, idx) => {
    const stepNumber = baseMaxStep + idx + 1;
    const nodeBadges: LabNodeOverlayBadge[] = [];
    const addedProtocolsByNode: Record<string, string[]> = {};
    const configDeltaByNode: Record<string, string[]> = {};
    const addedInterfacesByNode: Record<string, LabBaseInterface[]> = {};
    const linkOverlays: LabLinkOverlay[] = [];
    const touchedDeviceNames: string[] = [];
    const touchedAnchorIds = new Set<string>();

    const addedDefById = new Map(mod.addedDevices.map((d) => [d.id, d]));
    const resolvedAnchorCache = new Map<IntegrationAnchorHint, LabBaseDevice>();
    const usedAnchorsInMod = new Set<string>();

    const resolveEndpoint = (
      selector: string,
      avoidDuplicateAnchor = false
    ): LabBaseDevice | undefined => {
      if (selector.startsWith('anchor:')) {
        const hint = selector.slice('anchor:'.length) as IntegrationAnchorHint;
        const cached = resolvedAnchorCache.get(hint);
        if (cached && (!avoidDuplicateAnchor || !usedAnchorsInMod.has(cached.id))) {
          return cached;
        }
        const exclude = avoidDuplicateAnchor ? usedAnchorsInMod : undefined;
        const picked = resolveAnchorDevice(
          plan,
          selector,
          exclude,
          mod.anchorOverridesByTopic
        );
        if (picked && !resolvedAnchorCache.has(hint)) {
          resolvedAnchorCache.set(hint, picked);
        }
        return picked;
      }
      const base = plan.devices.find(
        (d) =>
          d.id.toLowerCase() === selector.toLowerCase() ||
          d.hostname.toLowerCase() === selector.toLowerCase()
      );
      if (base) return base;
      return undefined;
    };

    // Instantiate added devices first (interfaces/baseConfig populated as links are wired)
    const addedDevices: LabBaseDevice[] = mod.addedDevices.map((def) => ({
      id: def.id,
      hostname: def.hostname,
      role: def.role,
      deviceType: def.deviceType,
      platform: def.platform,
      x: 0,
      y: 0,
      loopbackIp: def.loopbackIp,
      interfaces: [...(def.extraInterfaces ?? [])],
      baseConfig: [...def.baseConfig],
      addedInStep: stepNumber,
      addedByIntegrationId: mod.id,
      addedByBlueprintCode: mod.requiredBlueprintCode,
      placementSide: def.placementSide,
    }));
    const addedDevMap = new Map(addedDevices.map((d) => [d.id, d]));

    // Track per-device interfaces allocated for newly added links
    const addedLinks: LabBaseLink[] = [];
    const anchorIntfCliBlocksByNode: Record<string, string[]> = {};

    for (const linkDef of mod.addedLinks) {
      const srcIsAdded = addedDevMap.has(linkDef.source);
      const dstIsAdded = addedDevMap.has(linkDef.target);

      const srcDev = srcIsAdded
        ? addedDevMap.get(linkDef.source)!
        : resolveEndpoint(linkDef.source, true);
      if (srcDev && !srcIsAdded) {
        usedAnchorsInMod.add(srcDev.id);
      }

      const dstDev = dstIsAdded
        ? addedDevMap.get(linkDef.target)!
        : resolveEndpoint(linkDef.target, true);
      if (dstDev && !dstIsAdded) {
        usedAnchorsInMod.add(dstDev.id);
      }

      if (!srcDev || !dstDev || srcDev.id === dstDev.id) continue;

      const srcAlloc = linkDef.sourceIntf
        ? (() => {
            const set = usedIntfsByNode.get(srcDev.id) ?? new Set<string>();
            set.add(normalizeIntfToken(linkDef.sourceIntf));
            usedIntfsByNode.set(srcDev.id, set);
            return {
              shortName: formatShortIntf(linkDef.sourceIntf),
              fullName: formatFullIntf(linkDef.sourceIntf),
            };
          })()
        : allocateNextInterface(srcDev, usedIntfsByNode);

      const dstAlloc = linkDef.targetIntf
        ? (() => {
            const set = usedIntfsByNode.get(dstDev.id) ?? new Set<string>();
            set.add(normalizeIntfToken(linkDef.targetIntf));
            usedIntfsByNode.set(dstDev.id, set);
            return {
              shortName: formatShortIntf(linkDef.targetIntf),
              fullName: formatFullIntf(linkDef.targetIntf),
            };
          })()
        : allocateNextInterface(dstDev, usedIntfsByNode);

      const prefix = extractPrefixLength(linkDef.subnet);
      const srcIpCidr = `${linkDef.sourceIp}/${prefix}`;
      const dstIpCidr = `${linkDef.targetIp}/${prefix}`;

      const builtLink: LabBaseLink = {
        id: linkDef.id,
        source: srcDev.id,
        target: dstDev.id,
        sourceIntf: srcAlloc.shortName,
        targetIntf: dstAlloc.shortName,
        subnet: linkDef.subnet,
        sourceIp: linkDef.sourceIp,
        targetIp: linkDef.targetIp,
        linkType: linkDef.linkType ?? 'ethernet',
        addedInStep: stepNumber,
        addedByIntegrationId: mod.id,
        addedByBlueprintCode: mod.requiredBlueprintCode,
      };
      addedLinks.push(builtLink);

      if (linkDef.overlay) {
        linkOverlays.push({
          linkId: builtLink.id,
          protocolBadge: linkDef.overlay.protocolBadge,
          color: linkDef.overlay.color,
          highlight: linkDef.overlay.highlight,
        });
      }

      // Wire interface metadata & CLI on both endpoints
      const wireEndpoint = (
        dev: LabBaseDevice,
        isAdded: boolean,
        alloc: { fullName: string; shortName: string },
        ip: string,
        peer: LabBaseDevice,
        peerShortIntf: string,
        extraIntfCmds?: string[],
        vrf?: string
      ) => {
        const ifaceEntry: LabBaseInterface = {
          name: alloc.fullName,
          ipAddress: `${ip}/${prefix}`,
          connectedTo: `${peer.hostname} ${peerShortIntf}`,
          vrf,
          description: `+${mod.requiredBlueprintCode} Link to ${peer.hostname}`,
          addedInStep: stepNumber,
        };

        if (isAdded) {
          dev.interfaces.push(ifaceEntry);
          if (dev.deviceType === 'router' || dev.deviceType === 'l3-switch' || dev.deviceType === 'firewall') {
            dev.baseConfig.push(
              ...buildInterfaceCliBlock(
                alloc.fullName,
                peer.hostname,
                peerShortIntf,
                ip,
                linkDef.subnet,
                undefined,
                extraIntfCmds
              )
            );
          }
        } else {
          touchedAnchorIds.add(dev.id);
          if (!touchedDeviceNames.includes(dev.hostname)) {
            touchedDeviceNames.push(dev.hostname);
          }
          addedInterfacesByNode[dev.id] = [
            ...(addedInterfacesByNode[dev.id] ?? []),
            ifaceEntry,
          ];
          if (dev.deviceType === 'router' || dev.deviceType === 'l3-switch' || dev.deviceType === 'firewall') {
            anchorIntfCliBlocksByNode[dev.id] = [
              ...(anchorIntfCliBlocksByNode[dev.id] ?? []),
              ...buildInterfaceCliBlock(
                alloc.fullName,
                peer.hostname,
                peerShortIntf,
                ip,
                linkDef.subnet,
                vrf,
                extraIntfCmds
              ),
            ];
          }
        }
      };

      wireEndpoint(
        srcDev,
        srcIsAdded,
        srcAlloc,
        linkDef.sourceIp,
        dstDev,
        dstAlloc.shortName,
        srcIsAdded ? linkDef.newDeviceIntfCommands : linkDef.anchorIntfCommands,
        !srcIsAdded ? linkDef.anchorVrf : undefined
      );
      wireEndpoint(
        dstDev,
        dstIsAdded,
        dstAlloc,
        linkDef.targetIp,
        srcDev,
        srcAlloc.shortName,
        dstIsAdded ? linkDef.newDeviceIntfCommands : linkDef.anchorIntfCommands,
        !dstIsAdded ? linkDef.anchorVrf : undefined
      );
    }

    // Apply custom node badges and added-device badges first so generic +Code badges only fill gaps
    const resolveMemberId = (idOrAnchor: string): string | null => {
      if (addedDevMap.has(idOrAnchor)) return idOrAnchor;
      const dev = resolveEndpoint(idOrAnchor, false);
      if (dev) return dev.id;
      const matched = matchPlanDevices(idOrAnchor, [...plan.devices, ...addedDevices])[0];
      return matched ? matched.id : null;
    };

    if (mod.addedNodeBadges) {
      for (const b of mod.addedNodeBadges) {
        const nodeId = resolveMemberId(b.device);
        if (!nodeId) continue;
        if (!nodeBadges.some((existing) => existing.nodeId === nodeId && existing.label === b.label)) {
          nodeBadges.push({ nodeId, label: b.label, color: b.color });
        }
      }
    }

    // Apply interface CLI blocks & configSnippets on touched anchors and base devices
    for (const [anchorId, intfLines] of Object.entries(anchorIntfCliBlocksByNode)) {
      if (intfLines.length === 0) continue;
      configDeltaByNode[anchorId] = [
        `! [${mod.requiredBlueprintCode}] New Attachment Interface(s)`,
        ...intfLines,
      ];
    }

    for (const anchorId of touchedAnchorIds) {
      if (!nodeBadges.some((b) => b.nodeId === anchorId)) {
        nodeBadges.push({
          nodeId: anchorId,
          label: `+${mod.requiredBlueprintCode} Layer`,
          color: 'violet',
        });
      }
      const existingProtos = addedProtocolsByNode[anchorId] ?? [];
      if (!existingProtos.includes(mod.requiredBlueprintCode)) {
        addedProtocolsByNode[anchorId] = [
          ...existingProtos,
          mod.requiredBlueprintCode,
        ];
      }
    }

    const allStepDevices = [...plan.devices, ...addedDevices];
    for (const snippet of mod.configSnippets) {
      let matched: LabBaseDevice[] = [];
      if (snippet.device.startsWith('anchor:')) {
        const resolved = resolveEndpoint(snippet.device, false);
        if (resolved) matched = [resolved];
      } else {
        matched = matchPlanDevices(snippet.device, allStepDevices);
      }

      for (const dev of matched) {
        if (!touchedDeviceNames.includes(dev.hostname)) {
          touchedDeviceNames.push(dev.hostname);
        }
        if (!nodeBadges.some((b) => b.nodeId === dev.id)) {
          nodeBadges.push({
            nodeId: dev.id,
            label: `+${mod.requiredBlueprintCode} Layer`,
            color: 'violet',
          });
        }
        const existingProtos = addedProtocolsByNode[dev.id] ?? [];
        if (!existingProtos.includes(mod.requiredBlueprintCode)) {
          addedProtocolsByNode[dev.id] = [
            ...existingProtos,
            mod.requiredBlueprintCode,
          ];
        }
        const existingCfg = configDeltaByNode[dev.id] ?? [];
        configDeltaByNode[dev.id] = [
          ...existingCfg,
          `! [${mod.requiredBlueprintCode}] ${mod.title} (${dev.hostname})`,
          ...snippet.commands,
        ];
      }
    }

    // Apply added device protocols, badges, and stepCommands
    for (const dev of addedDevices) {
      const def = addedDefById.get(dev.id);
      if (!def) continue;
      if (!touchedDeviceNames.includes(dev.hostname)) {
        touchedDeviceNames.push(dev.hostname);
      }
      addedProtocolsByNode[dev.id] = [...def.protocols];
      if (def.badge) {
        const existingIdx = nodeBadges.findIndex((b) => b.nodeId === dev.id);
        const badgeObj: LabNodeOverlayBadge = {
          nodeId: dev.id,
          label: def.badge.label,
          color: def.badge.color,
        };
        if (existingIdx >= 0) {
          nodeBadges[existingIdx] = badgeObj;
        } else {
          nodeBadges.push(badgeObj);
        }
      }
      if (def.stepCommands.length > 0) {
        const existingCfg = configDeltaByNode[dev.id] ?? [];
        configDeltaByNode[dev.id] = [
          ...existingCfg,
          `! [${mod.requiredBlueprintCode}] ${dev.hostname} (${dev.role})`,
          ...def.stepCommands,
        ];
      }
    }

    // Resolve addedLinkOverlays against base + added links
    if (mod.addedLinkOverlays) {
      const allStepLinks = [...plan.links, ...addedLinks];
      for (const lo of mod.addedLinkOverlays) {
        const srcId = resolveMemberId(lo.source);
        const dstId = resolveMemberId(lo.target);
        if (!srcId || !dstId) continue;
        const matchedLink = allStepLinks.find(
          (l) =>
            (l.source === srcId && l.target === dstId) ||
            (l.source === dstId && l.target === srcId)
        );
        if (matchedLink) {
          const existingIdx = linkOverlays.findIndex(
            (o) => o.linkId === matchedLink.id
          );
          const ovObj: LabLinkOverlay = {
            linkId: matchedLink.id,
            protocolBadge: lo.protocolBadge,
            color: lo.color,
            highlight: lo.highlight,
          };
          if (existingIdx >= 0) {
            linkOverlays[existingIdx] = ovObj;
          } else {
            linkOverlays.push(ovObj);
          }
        }
      }
    }

    // Resolve addedZones and addedTunnels

    const zones: LabTopologyZone[] | undefined = mod.addedZones?.map((z) => ({
      id: z.id,
      label: z.label,
      sublabel: z.sublabel,
      color: z.color,
      dashed: z.dashed,
      nodeIds: Array.from(
        new Set(
          z.members
            .map(resolveMemberId)
            .filter((id): id is string => Boolean(id))
        )
      ),
    }));

    const tunnels: LabOverlayTunnel[] | undefined = mod.addedTunnels
      ?.map((t): LabOverlayTunnel | null => {
        const src = resolveMemberId(t.source);
        const dst = resolveMemberId(t.target);
        if (!src || !dst || src === dst) return null;
        return {
          id: t.id,
          source: src,
          target: dst,
          label: t.label,
          sublabel: t.sublabel,
          color: t.color,
          style: t.style,
          bidirectional: t.bidirectional,
          encapsulationStack: t.encapsulationStack,
        };
      })
      .filter((t): t is LabOverlayTunnel => Boolean(t));

    const verificationChecklist = mod.verificationCommands.map((command) => ({
      device:
        touchedDeviceNames.join(', ') ||
        plan.devices[0]?.hostname ||
        'Router',
      command,
      expected: mod.topologyImpact,
    }));

    return {
      stepNumber,
      title: `Integration ${mod.requiredBlueprintCode}: ${mod.title}`,
      goalSummary: mod.topologyImpact,
      zones: zones && zones.length > 0 ? zones : undefined,
      tunnels: tunnels && tunnels.length > 0 ? tunnels : undefined,
      linkOverlays: linkOverlays.length > 0 ? linkOverlays : undefined,
      nodeBadges,
      addedProtocolsByNode,
      addedDevices,
      addedLinks,
      addedInterfacesByNode,
      configDeltaByNode,
      verificationChecklist,
      isIntegration: true,
      integrationModule: mod,
    };
  });
}

export function computeCumulativeState(
  steps: PlannerStep[],
  upToStep: number
): CumulativeState {
  let zones: LabTopologyZone[] = [];
  const newZoneIds = new Set<string>();
  let tunnels: LabOverlayTunnel[] = [];
  const newTunnelIds = new Set<string>();
  const nodeBadgesByNode: Record<string, LabNodeOverlayBadge[]> = {};
  const newBadgeKeys = new Set<string>();
  const linkOverlaysByLink: Record<string, LabLinkOverlay> = {};
  const newLinkIds = new Set<string>();
  const protocolsByNode: Record<string, string[]> = {};
  const configDeltasByNode: CumulativeState['configDeltasByNode'] = {};
  const devicePositions: CumulativeState['devicePositions'] = {};
  const addedDevices: LabBaseDevice[] = [];
  const newDeviceIds = new Set<string>();
  const addedLinks: LabBaseLink[] = [];
  const newPhysicalLinkIds = new Set<string>();
  const addedInterfacesByNode: Record<string, LabBaseInterface[]> = {};

  if (upToStep <= 0) {
    return {
      stepNumber: 0,
      zones,
      newZoneIds,
      tunnels,
      newTunnelIds,
      nodeBadgesByNode,
      newBadgeKeys,
      linkOverlaysByLink,
      newLinkIds,
      protocolsByNode,
      configDeltasByNode,
      devicePositions,
      addedDevices,
      newDeviceIds,
      addedLinks,
      newPhysicalLinkIds,
      addedInterfacesByNode,
    };
  }

  for (const step of steps) {
    if (step.stepNumber > upToStep) continue;
    const isCurrentStep = step.stepNumber === upToStep;

    if (step.addedDevices) {
      for (const dev of step.addedDevices) {
        if (!addedDevices.some((existing) => existing.id === dev.id)) {
          addedDevices.push(dev);
        }
        if (isCurrentStep) {
          newDeviceIds.add(dev.id);
        }
      }
    }

    if (step.addedLinks) {
      for (const link of step.addedLinks) {
        if (!addedLinks.some((existing) => existing.id === link.id)) {
          addedLinks.push(link);
        }
        if (isCurrentStep) {
          newPhysicalLinkIds.add(link.id);
        }
      }
    }

    if (step.addedInterfacesByNode) {
      for (const [nodeId, intfs] of Object.entries(step.addedInterfacesByNode)) {
        const list = addedInterfacesByNode[nodeId] ?? [];
        const merged = [...list];
        for (const intf of intfs) {
          if (!merged.some((i) => i.name === intf.name)) {
            merged.push(intf);
          }
        }
        addedInterfacesByNode[nodeId] = merged;
      }
    }

    if (step.replaceZoneIds && step.replaceZoneIds.length > 0) {
      const removeSet = new Set(step.replaceZoneIds);
      zones = zones.filter((z) => !removeSet.has(z.id));
    }

    if (step.zones) {
      for (const zone of step.zones) {
        const existingIdx = zones.findIndex((z) => z.id === zone.id);
        if (existingIdx >= 0) {
          zones[existingIdx] = zone;
        } else {
          zones.push(zone);
        }
        if (isCurrentStep) {
          newZoneIds.add(zone.id);
        }
      }
    }

    if (step.replaceTunnelIds && step.replaceTunnelIds.length > 0) {
      const removeSet = new Set(step.replaceTunnelIds);
      tunnels = tunnels.filter((t) => !removeSet.has(t.id));
    }

    if (step.tunnels) {
      for (const tunnel of step.tunnels) {
        const existingIdx = tunnels.findIndex((t) => t.id === tunnel.id);
        if (existingIdx >= 0) {
          tunnels[existingIdx] = tunnel;
        } else {
          tunnels.push(tunnel);
        }
        if (isCurrentStep) {
          newTunnelIds.add(tunnel.id);
        }
      }
    }

    if (step.nodeBadges) {
      for (const badge of step.nodeBadges) {
        const list = nodeBadgesByNode[badge.nodeId] ?? [];
        const existingIdx = list.findIndex((b) => b.label === badge.label);
        if (existingIdx >= 0) {
          list[existingIdx] = badge;
        } else {
          nodeBadgesByNode[badge.nodeId] = [...list, badge];
        }
        if (isCurrentStep) {
          newBadgeKeys.add(`${badge.nodeId}::${badge.label}`);
        }
      }
    }

    if (step.linkOverlays) {
      for (const overlay of step.linkOverlays) {
        linkOverlaysByLink[overlay.linkId] = overlay;
        if (isCurrentStep) {
          newLinkIds.add(overlay.linkId);
        }
      }
    }

    if (step.devicePositions) {
      for (const [nodeId, p] of Object.entries(step.devicePositions)) {
        devicePositions[nodeId] = { x: p.x, y: p.y };
      }
    }

    if (step.addedProtocolsByNode) {
      for (const [nodeId, protos] of Object.entries(step.addedProtocolsByNode)) {
        const current = protocolsByNode[nodeId] ?? [];
        const merged = [...current];
        for (const proto of protos) {
          if (!merged.includes(proto)) {
            merged.push(proto);
          }
        }
        protocolsByNode[nodeId] = merged;
      }
    }

    for (const [nodeId, commands] of Object.entries(step.configDeltaByNode)) {
      if (commands.length === 0) continue;
      const list = configDeltasByNode[nodeId] ?? [];
      configDeltasByNode[nodeId] = [
        ...list,
        {
          stepNumber: step.stepNumber,
          stepTitle: step.title,
          commands,
          isIntegration: step.isIntegration,
        },
      ];
    }
  }

  return {
    stepNumber: upToStep,
    zones,
    newZoneIds,
    tunnels,
    newTunnelIds,
    nodeBadgesByNode,
    newBadgeKeys,
    linkOverlaysByLink,
    newLinkIds,
    protocolsByNode,
    configDeltasByNode,
    devicePositions,
    addedDevices,
    newDeviceIds,
    addedLinks,
    newPhysicalLinkIds,
    addedInterfacesByNode,
  };
}

const pairKey = (a: string, b: string) => (a < b ? `${a}::${b}` : `${b}::${a}`);

/** Extra width reserved on tunnel pills for the "NEW" chip. */
export const TUNNEL_PILL_NEW_EXTRA = 34;

/**
 * Assigns non-overlapping canonical curve offsets (in scaled canvas units) per
 * tunnel. Depends only on topology (not on device positions), so the layout
 * engine and the renderer always agree on where each arc bulges.
 */
export function resolveTunnelOffsets(
  tunnels: LabOverlayTunnel[],
  links: LabBaseLink[]
): Map<string, number> {
  const directLinkPairs = new Set(links.map((l) => pairKey(l.source, l.target)));
  const tunnelsByPair = new Map<string, LabOverlayTunnel[]>();
  for (const t of tunnels) {
    const key = pairKey(t.source, t.target);
    const arr = tunnelsByPair.get(key) ?? [];
    arr.push(t);
    tunnelsByPair.set(key, arr);
  }

  const resolved = new Map<string, number>();
  for (const [key, group] of tunnelsByPair.entries()) {
    const hasDirect = directLinkPairs.has(key);
    const minClearance = hasDirect ? 68 : 44;
    const usedCanonical: number[] = [];

    group.forEach((t, idx) => {
      const dirSign = t.source < t.target ? 1 : -1;
      let canonical = (t.curveOffset ?? -48) * LOGICAL_SCALE * dirSign;

      // Keep arcs away from direct physical wires & their midpoint subnet pills
      if (Math.abs(canonical) < minClearance) {
        const sign = canonical === 0 ? (idx % 2 === 0 ? -1 : 1) : Math.sign(canonical);
        canonical = sign * minClearance;
      }

      // Fan out colliding parallel tunnels on the same endpoint pair
      const fanSlots = [
        -minClearance,
        minClearance,
        -(minClearance + 52),
        minClearance + 52,
        -(minClearance + 100),
        minClearance + 100,
      ];
      if (usedCanonical.some((u) => Math.abs(u - canonical) < 42)) {
        const freeSlot = fanSlots.find(
          (slot) => !usedCanonical.some((u) => Math.abs(u - slot) < 42)
        );
        canonical = freeSlot ?? canonical + (idx % 2 === 0 ? -54 : 54);
      }

      usedCanonical.push(canonical);
      resolved.set(t.id, canonical * dirSign);
    });
  }
  return resolved;
}

export interface TunnelArc {
  /** Unit normal of the source -> target chord. */
  nx: number;
  ny: number;
  /** Quadratic Bézier control point. */
  cx: number;
  cy: number;
  /** Point on the curve at t = 0.5 (where the tunnel label is anchored). */
  apexX: number;
  apexY: number;
}

export function computeTunnelArc(
  source: { x: number; y: number },
  target: { x: number; y: number },
  offset: number
): TunnelArc | null {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return null;
  const nx = -dy / dist;
  const ny = dx / dist;
  const mx = (source.x + target.x) / 2;
  const my = (source.y + target.y) / 2;
  return {
    nx,
    ny,
    cx: mx + nx * offset * 2,
    cy: my + ny * offset * 2,
    apexX: mx + nx * offset,
    apexY: my + ny * offset,
  };
}

export function sampleQuadratic(
  a: { x: number; y: number },
  c: { x: number; y: number },
  b: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * a.x + 2 * mt * t * c.x + t * t * b.x,
    y: mt * mt * a.y + 2 * mt * t * c.y + t * t * b.y,
  };
}

/** Unscaled (zoom = 1) footprint of a tunnel's label pill. */
export function measureTunnelPill(
  tunnel: LabOverlayTunnel,
  isNew: boolean
): {
  pillText: string;
  basePillW: number;
  basePillH: number;
  stackChips: { layer: LabEncapsulationLayer; label: string; w: number }[] | null;
} {
  const stack =
    tunnel.encapsulationStack && tunnel.encapsulationStack.length >= 2
      ? tunnel.encapsulationStack
      : null;

  if (stack) {
    const stackChips = stack.map((layer) => {
      const lbl = truncateText(layer.name, 16);
      return { layer, label: lbl, w: estimateTextWidth(lbl, 5.5, 12) };
    });
    const chipsTotalW =
      stackChips.reduce((sum, c) => sum + c.w, 0) +
      (stackChips.length - 1) * 14 +
      16 +
      (isNew ? TUNNEL_PILL_NEW_EXTRA : 0);
    return {
      pillText: '',
      basePillW: Math.max(120, chipsTotalW),
      basePillH: 26,
      stackChips,
    };
  }

  const pillLabel = tunnel.sublabel ? `${tunnel.label} · ${tunnel.sublabel}` : tunnel.label;
  const pillText = truncateText(pillLabel, 38);
  return {
    pillText,
    basePillW: estimateTextWidth(pillText, 5.8, 18) + (isNew ? TUNNEL_PILL_NEW_EXTRA : 0),
    basePillH: 22,
    stackChips: null,
  };
}

/** Height of the stacked node badges rendered under a device card. */
export function badgeStackHeight(count: number): number {
  const n = Math.min(2, count);
  return n > 0 ? 6 + (n - 1) * 20 + 17 : 0;
}

/**
 * Generic, step-aware device placement ("move network elements per step").
 *
 * Starting from the plan's base coordinates (optionally overridden by authored
 * per-step `devicePositions`), runs a deterministic constraint relaxation that:
 *  1. expands cramped link / tunnel endpoint pairs,
 *  2. keeps vertically stacked devices clear of their node badges,
 *  3. separates any device cards (incl. badges) that would overlap,
 *  4. pushes bystander devices off tunnel arcs and away from tunnel labels
 *     (with a small counter-push on the tunnel endpoints so arcs move too),
 *  5. springs devices back toward their base positions so nothing moves
 *     unless the active step actually needs the room.
 *
 * The final passes are spring-free so hard constraints win, which keeps
 * labels readable at 100% zoom instead of only after zooming in.
 */
export function computeStepAwareDevices(
  baseDevices: LabBaseDevice[],
  links: LabBaseLink[],
  cumulative: CumulativeState,
  canvasW = VIRTUAL_W,
  canvasH = VIRTUAL_H,
  authoredOffset: { x: number; y: number } = { x: 0, y: 0 }
): LabBaseDevice[] {
  const authored = cumulative.devicePositions ?? {};
  const seeded = baseDevices.map((d) => {
    const override = authored[d.id];
    return override
      ? {
          ...d,
          x: Math.round(override.x * LOGICAL_SCALE) + authoredOffset.x,
          y: Math.round(override.y * LOGICAL_SCALE) + authoredOffset.y,
        }
      : d;
  });

  if (
    seeded.length <= 1 ||
    (cumulative.tunnels.length === 0 &&
      Object.keys(cumulative.linkOverlaysByLink).length === 0 &&
      Object.keys(cumulative.nodeBadgesByNode).length === 0 &&
      cumulative.addedDevices.length === 0)
  ) {
    return seeded;
  }

  const pos = seeded.map((d) => ({
    id: d.id,
    x: d.x,
    y: d.y,
    bx: d.x,
    by: d.y,
  }));
  const idxById = new Map(pos.map((p, i) => [p.id, i]));
  const directLinkSet = new Set(links.map((l) => pairKey(l.source, l.target)));

  // Aggregate step-specific pairwise minimum distance requirements
  const pairMinDist = new Map<string, { i: number; j: number; minDist: number }>();
  const requireDist = (a: string, b: string, dist: number) => {
    const i = idxById.get(a);
    const j = idxById.get(b);
    if (i === undefined || j === undefined || i === j) return;
    const key = pairKey(a, b);
    const existing = pairMinDist.get(key);
    if (!existing || dist > existing.minDist) {
      pairMinDist.set(key, { i, j, minDist: dist });
    }
  };

  for (const link of links) {
    const hasOverlay = Boolean(cumulative.linkOverlaysByLink[link.id]);
    requireDist(link.source, link.target, hasOverlay ? 268 : 236);
  }

  const tunnelsByPair = new Map<string, LabOverlayTunnel[]>();
  for (const t of cumulative.tunnels) {
    const key = pairKey(t.source, t.target);
    const arr = tunnelsByPair.get(key) ?? [];
    arr.push(t);
    tunnelsByPair.set(key, arr);
  }

  for (const [key, group] of tunnelsByPair.entries()) {
    const sample = group[0];
    const hasDirect = directLinkSet.has(key);
    const maxEncap = group.reduce(
      (m, t) => Math.max(m, t.encapsulationStack?.length ?? 1),
      1
    );
    const maxPillW = group.reduce(
      (m, t) => Math.max(m, measureTunnelPill(t, true).basePillW),
      140
    );
    const pillDrivenDist = Math.round(maxPillW * 0.72 + 78);
    const required = Math.min(
      388,
      Math.max(
        pillDrivenDist,
        268 + (group.length - 1) * 44 + (hasDirect ? 36 : 0) + (maxEncap > 1 ? 28 : 0)
      )
    );
    requireDist(sample.source, sample.target, required);
  }

  // Tunnel clearance specs (offsets are position-independent)
  const tunnelOffsets = resolveTunnelOffsets(cumulative.tunnels, links);
  const tunnelSpecs = cumulative.tunnels
    .map((t) => {
      const i = idxById.get(t.source);
      const j = idxById.get(t.target);
      if (i === undefined || j === undefined || i === j) return null;
      // Reserve the widest variant (with NEW chip) so layouts stay stable across steps
      const { basePillW, basePillH } = measureTunnelPill(t, true);
      return {
        i,
        j,
        offset: tunnelOffsets.get(t.id) ?? (t.curveOffset ?? -48) * LOGICAL_SCALE,
        pillW: basePillW,
        pillH: basePillH,
      };
    })
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const hudRects = getHudRects(canvasW, canvasH);
  const topRightHud = hudRects[0].rect;
  const bottomLeftHud = hudRects[1].rect;

  const minX = CARD_WIDTH / 2 + 34;
  const maxX = canvasW - CARD_WIDTH / 2 - 34;
  const minY = CARD_HEIGHT / 2 + 54;
  const maxY = canvasH - CARD_HEIGHT / 2 - 64;

  const badgeH = pos.map((p) =>
    badgeStackHeight((cumulative.nodeBadgesByNode[p.id] ?? []).length)
  );
  // Footprint (card + badges) as center/half-extents
  const footprint = (k: number) => {
    const p = pos[k];
    const h = CARD_HEIGHT + badgeH[k];
    return { cx: p.x, cy: p.y - CARD_HEIGHT / 2 + h / 2, hw: CARD_WIDTH / 2, hh: h / 2 };
  };

  /**
   * Pushes bystander device k out of an obstacle box (center ox/oy, half-extents
   * ow/oh) along the minimum-translation axis. Tunnel endpoints i/j receive a
   * small opposite push so the obstacle (arc/label) also drifts away.
   */
  const pushOutOf = (
    k: number,
    ox: number,
    oy: number,
    ow: number,
    oh: number,
    gain: number,
    i: number,
    j: number,
    fallbackDirX: number,
    fallbackDirY: number
  ) => {
    const f = footprint(k);
    const penX = ow + f.hw - Math.abs(f.cx - ox);
    const penY = oh + f.hh - Math.abs(f.cy - oy);
    if (penX <= 0 || penY <= 0) return;
    const p = pos[k];
    const counter = gain * 0.2;
    if (penY <= penX) {
      const dir = Math.sign(f.cy - oy) || Math.sign(fallbackDirY) || 1;
      p.y += dir * penY * gain;
      pos[i].y -= dir * penY * counter;
      pos[j].y -= dir * penY * counter;
    } else {
      const dir = Math.sign(f.cx - ox) || Math.sign(fallbackDirX) || 1;
      p.x += dir * penX * gain;
      pos[i].x -= dir * penX * counter;
      pos[j].x -= dir * penX * counter;
    }
  };

  const ITERATIONS = 90;
  const SETTLE_ITERATIONS = 30;
  const ARC_MARGIN = 16;
  const LABEL_MARGIN = 14;

  for (let iter = 0; iter < ITERATIONS; iter++) {
    // 1. Expand cramped link/tunnel pairs
    for (const { i, j, minDist } of pairMinDist.values()) {
      const a = pos[i];
      const b = pos[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < minDist) {
        const push = ((minDist - dist) / dist) * 0.36;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }

    // 2. Keep vertically stacked devices clear of active node badges
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i];
        const b = pos[j];
        if (Math.abs(a.x - b.x) < CARD_WIDTH + 22) {
          const upperIdx = a.y <= b.y ? i : j;
          const upper = pos[upperIdx];
          const lower = a.y <= b.y ? b : a;
          const reqY = CARD_HEIGHT + badgeH[upperIdx] + 58;
          const curY = lower.y - upper.y;
          if (curY < reqY) {
            const delta = (reqY - curY) * 0.35;
            upper.y -= delta;
            lower.y += delta;
          }
        }
      }
    }

    // 3. Generic card/badge footprint separation
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const fa = footprint(i);
        const fb = footprint(j);
        const penX = fa.hw + fb.hw + 28 - Math.abs(fa.cx - fb.cx);
        const penY = fa.hh + fb.hh + 30 - Math.abs(fa.cy - fb.cy);
        if (penX <= 0 || penY <= 0) continue;
        if (penX < penY) {
          const dir = Math.sign(fb.cx - fa.cx) || 1;
          pos[i].x -= dir * penX * 0.25;
          pos[j].x += dir * penX * 0.25;
        } else {
          const dir = Math.sign(fb.cy - fa.cy) || 1;
          pos[i].y -= dir * penY * 0.25;
          pos[j].y += dir * penY * 0.25;
        }
      }
    }

    // 4. Keep bystander devices off tunnel arcs and clear of tunnel labels
    for (const spec of tunnelSpecs) {
      const a = pos[spec.i];
      const b = pos[spec.j];
      const arc = computeTunnelArc(a, b, spec.offset);
      if (!arc) continue;
      const ctrl = { x: arc.cx, y: arc.cy };

      for (let k = 0; k < pos.length; k++) {
        if (k === spec.i || k === spec.j) continue;

        // 4a. Tunnel label pill anchored at the arc apex
        pushOutOf(
          k,
          arc.apexX,
          arc.apexY,
          spec.pillW / 2 + LABEL_MARGIN,
          spec.pillH / 2 + LABEL_MARGIN,
          0.5,
          spec.i,
          spec.j,
          arc.nx * Math.sign(spec.offset || 1),
          arc.ny * Math.sign(spec.offset || 1)
        );

        // 4b. The arc stroke itself
        for (let t = 0.1; t <= 0.9001; t += 0.05) {
          const s = sampleQuadratic(a, ctrl, b, t);
          pushOutOf(
            k,
            s.x,
            s.y,
            ARC_MARGIN,
            ARC_MARGIN,
            0.3,
            spec.i,
            spec.j,
            arc.nx * Math.sign(spec.offset || 1),
            arc.ny * Math.sign(spec.offset || 1)
          );
        }
      }
    }

    // 5. Spring pull toward base coordinates (fades out so constraints win) + clamping
    const spring =
      iter < ITERATIONS - SETTLE_ITERATIONS
        ? 0.06 * (1 - iter / (ITERATIONS - SETTLE_ITERATIONS))
        : 0;
    for (let k = 0; k < pos.length; k++) {
      const p = pos[k];
      p.x += (p.bx - p.x) * spring;
      p.y += (p.by - p.y) * spring;
      p.x = clamp(p.x, minX, maxX);
      const localMinY =
        p.x > topRightHud.x - CARD_WIDTH / 2 - 15
          ? Math.max(minY, CARD_HEIGHT / 2 + topRightHud.h + 16)
          : minY;
      const localMaxY = Math.min(
        maxY,
        canvasH -
          CARD_HEIGHT / 2 -
          badgeH[k] -
          (p.x < bottomLeftHud.w + CARD_WIDTH / 2 ? bottomLeftHud.h + 8 : 28)
      );
      p.y = clamp(p.y, localMinY, localMaxY);
    }
  }

  return seeded.map((d, idx) => ({
    ...d,
    x: Math.round(pos[idx].x),
    y: Math.round(pos[idx].y),
  }));
}

type FlankSide = 'top' | 'bottom' | 'left' | 'right';

/**
 * Expands the topology canvas dynamically when joined subjects add new devices
 * and links, distributing new elements around the four perimeter flanks of the
 * core topology and preserving collision-free margins.
 */
export function computeDynamicStepLayout(
  scaledBaseDevices: LabBaseDevice[],
  baseLinks: LabBaseLink[],
  cumulative: CumulativeState
): {
  devices: LabBaseDevice[];
  links: LabBaseLink[];
  canvasW: number;
  canvasH: number;
} {
  const allVisibleLinks =
    cumulative.addedLinks.length > 0
      ? [...baseLinks, ...cumulative.addedLinks]
      : baseLinks;

  if (cumulative.addedDevices.length === 0) {
    const devices = computeStepAwareDevices(
      scaledBaseDevices,
      allVisibleLinks,
      cumulative,
      VIRTUAL_W,
      VIRTUAL_H
    );
    return {
      devices,
      links: allVisibleLinks,
      canvasW: VIRTUAL_W,
      canvasH: VIRTUAL_H,
    };
  }

  const baseIdSet = new Set(scaledBaseDevices.map((d) => d.id));
  const addedIdSet = new Set(cumulative.addedDevices.map((d) => d.id));

  // Partition added devices into primary (linked to a base node) and 2-hop children (linked only to an added node)
  const primaryAdded: LabBaseDevice[] = [];
  const childAdded: Array<{ dev: LabBaseDevice; parentId: string }> = [];

  for (const dev of cumulative.addedDevices) {
    const connectedIds = cumulative.addedLinks
      .filter((l) => l.source === dev.id || l.target === dev.id)
      .map((l) => (l.source === dev.id ? l.target : l.source));
    const touchesBase = connectedIds.some((id) => baseIdSet.has(id));
    if (touchesBase || connectedIds.length === 0) {
      primaryAdded.push(dev);
    } else {
      const parentId = connectedIds.find((id) => addedIdSet.has(id));
      if (parentId) {
        childAdded.push({ dev, parentId });
      } else {
        primaryAdded.push(dev);
      }
    }
  }

  // Assign primary added devices to flanks with balanced capacity overflow
  const flanks: Record<FlankSide, LabBaseDevice[]> = {
    top: [],
    bottom: [],
    left: [],
    right: [],
  };
  const flankCaps: Record<FlankSide, number> = {
    top: 5,
    bottom: 5,
    left: 3,
    right: 3,
  };
  const flankOrder: FlankSide[] = ['top', 'bottom', 'left', 'right'];

  for (const dev of primaryAdded) {
    const pref = dev.placementSide ?? 'top';
    if (flanks[pref].length < flankCaps[pref]) {
      flanks[pref].push(dev);
    } else {
      // Spill to least-loaded flank
      const targetFlank = [...flankOrder].sort(
        (a, b) => flanks[a].length - flanks[b].length
      )[0];
      flanks[targetFlank].push(dev);
    }
  }

  const parentFlankMap = new Map<string, FlankSide>();
  for (const side of flankOrder) {
    for (const dev of flanks[side]) {
      parentFlankMap.set(dev.id, side);
    }
  }
  const hasChildOnFlank: Record<FlankSide, boolean> = {
    top: false,
    bottom: false,
    left: false,
    right: false,
  };
  for (const { parentId } of childAdded) {
    const side = parentFlankMap.get(parentId);
    if (side) hasChildOnFlank[side] = true;
  }

  const topPad = flanks.top.length > 0 ? (hasChildOnFlank.top ? 420 : 220) : 0;
  const bottomPad =
    flanks.bottom.length > 0 ? (hasChildOnFlank.bottom ? 430 : 230) : 0;
  const leftPad = flanks.left.length > 0 ? (hasChildOnFlank.left ? 440 : 245) : 0;
  const rightPad =
    flanks.right.length > 0 ? (hasChildOnFlank.right ? 440 : 245) : 0;

  const minFlankW =
    Math.max(flanks.top.length, flanks.bottom.length) * 265 + 220;
  const minFlankH =
    Math.max(flanks.left.length, flanks.right.length) * 205 + 200;

  const canvasW = Math.max(VIRTUAL_W + leftPad + rightPad, minFlankW);
  const canvasH = Math.max(VIRTUAL_H + topPad + bottomPad, minFlankH);

  const extraW = canvasW - (VIRTUAL_W + leftPad + rightPad);
  const extraH = canvasH - (VIRTUAL_H + topPad + bottomPad);
  const baseOffsetX = leftPad + Math.round(extraW / 2);
  const baseOffsetY = topPad + Math.round(extraH / 2);

  // Shift base devices into the interior of the expanded canvas
  const authored = cumulative.devicePositions ?? {};
  const shiftedBaseDevices: LabBaseDevice[] = scaledBaseDevices.map((d) => {
    const override = authored[d.id];
    const baseX = override ? Math.round(override.x * LOGICAL_SCALE) : d.x;
    const baseY = override ? Math.round(override.y * LOGICAL_SCALE) : d.y;
    return {
      ...d,
      x: baseX + baseOffsetX,
      y: baseY + baseOffsetY,
    };
  });
  const shiftedBaseMap = new Map(shiftedBaseDevices.map((d) => [d.id, d]));

  const getAnchorCenter = (devId: string): { x: number; y: number } => {
    const peers = cumulative.addedLinks
      .filter((l) => l.source === devId || l.target === devId)
      .map((l) => shiftedBaseMap.get(l.source === devId ? l.target : l.source))
      .filter((d): d is LabBaseDevice => Boolean(d));
    if (peers.length === 0) {
      return {
        x: baseOffsetX + VIRTUAL_W / 2,
        y: baseOffsetY + VIRTUAL_H / 2,
      };
    }
    return {
      x: peers.reduce((s, p) => s + p.x, 0) / peers.length,
      y: peers.reduce((s, p) => s + p.y, 0) / peers.length,
    };
  };

  // Sort each flank by anchor coordinate to prevent crossing perimeter links
  flanks.top.sort((a, b) => getAnchorCenter(a.id).x - getAnchorCenter(b.id).x);
  flanks.bottom.sort((a, b) => getAnchorCenter(a.id).x - getAnchorCenter(b.id).x);
  flanks.left.sort((a, b) => getAnchorCenter(a.id).y - getAnchorCenter(b.id).y);
  flanks.right.sort((a, b) => getAnchorCenter(a.id).y - getAnchorCenter(b.id).y);

  const placedAddedMap = new Map<string, LabBaseDevice>();
  const hudRects = getHudRects(canvasW, canvasH);
  const topRightHud = hudRects[0].rect;
  const bottomLeftHud = hudRects[1].rect;

  const placeHorizontalFlank = (items: LabBaseDevice[], yCoord: number, avoidBottomHud: boolean) => {
    if (items.length === 0) return;
    const minX =
      avoidBottomHud && yCoord > bottomLeftHud.y - CARD_HEIGHT / 2 - 40
        ? bottomLeftHud.w + CARD_WIDTH / 2 + 24
        : CARD_WIDTH / 2 + 95;
    const maxX =
      !avoidBottomHud && yCoord < topRightHud.h + CARD_HEIGHT / 2 + 40
        ? topRightHud.x - CARD_WIDTH / 2 - 24
        : canvasW - CARD_WIDTH / 2 - 95;
    if (items.length === 1) {
      const anchorX = clamp(Math.round(getAnchorCenter(items[0].id).x), minX, maxX);
      placedAddedMap.set(items[0].id, {
        ...items[0],
        x: anchorX,
        y: Math.round(yCoord),
      });
      return;
    }
    const span = Math.max(240, maxX - minX);
    items.forEach((dev, i) => {
      const frac = i / (items.length - 1);
      placedAddedMap.set(dev.id, {
        ...dev,
        x: Math.round(minX + span * frac),
        y: Math.round(yCoord),
      });
    });
  };

  const placeVerticalFlank = (items: LabBaseDevice[], xCoord: number) => {
    if (items.length === 0) return;
    const minY = Math.max(CARD_HEIGHT / 2 + 85, topRightHud.h + CARD_HEIGHT / 2 + 30);
    const maxY = Math.min(
      canvasH - CARD_HEIGHT / 2 - 95,
      bottomLeftHud.y - CARD_HEIGHT / 2 - 40
    );
    if (items.length === 1) {
      const anchorY = clamp(Math.round(getAnchorCenter(items[0].id).y), minY, maxY);
      placedAddedMap.set(items[0].id, {
        ...items[0],
        x: Math.round(xCoord),
        y: anchorY,
      });
      return;
    }
    const span = Math.max(180, maxY - minY);
    items.forEach((dev, i) => {
      const frac = i / (items.length - 1);
      placedAddedMap.set(dev.id, {
        ...dev,
        x: Math.round(xCoord),
        y: Math.round(minY + span * frac),
      });
    });
  };

  const topY = Math.max(CARD_HEIGHT / 2 + topRightHud.h + 32, baseOffsetY - 88);
  const bottomY = baseOffsetY + VIRTUAL_H + 34;
  const leftX = Math.max(CARD_WIDTH / 2 + 64, baseOffsetX - 96);
  const rightX = Math.min(
    canvasW - CARD_WIDTH / 2 - 64,
    baseOffsetX + VIRTUAL_W + 96
  );

  placeHorizontalFlank(flanks.top, topY, false);
  placeHorizontalFlank(flanks.bottom, bottomY, false);
  placeVerticalFlank(flanks.left, leftX);
  placeVerticalFlank(flanks.right, rightX);

  // Place 2-hop child devices directly outboard of their parent on the same flank
  for (const { dev, parentId } of childAdded) {
    const parent = placedAddedMap.get(parentId);
    const side = parentFlankMap.get(parentId) ?? 'bottom';
    if (!parent) {
      placedAddedMap.set(dev.id, {
        ...dev,
        x: Math.round(canvasW / 2),
        y: Math.round(bottomY + 175),
      });
      continue;
    }
    let cx = parent.x;
    let cy = parent.y;
    if (side === 'top') cy = Math.max(CARD_HEIGHT / 2 + 72, parent.y - 185);
    if (side === 'bottom')
      cy = Math.min(
        canvasH - CARD_HEIGHT / 2 - bottomLeftHud.h - 32,
        parent.y + 185
      );
    if (side === 'left') cx = Math.max(CARD_WIDTH / 2 + 48, parent.x - 210);
    if (side === 'right')
      cx = Math.min(canvasW - CARD_WIDTH / 2 - 48, parent.x + 210);
    placedAddedMap.set(dev.id, {
      ...dev,
      x: Math.round(cx),
      y: Math.round(cy),
    });
  }

  const allSeeded = [
    ...shiftedBaseDevices,
    ...cumulative.addedDevices.map((d) => placedAddedMap.get(d.id) ?? d),
  ];

  const relaxed = computeStepAwareDevices(
    allSeeded,
    allVisibleLinks,
    cumulative,
    canvasW,
    canvasH,
    { x: baseOffsetX, y: baseOffsetY }
  );

  return {
    devices: relaxed,
    links: allVisibleLinks,
    canvasW,
    canvasH,
  };
}

export interface ComputedZoneLayout {
  zone: LabTopologyZone;
  bounds: { x: number; y: number; width: number; height: number };
  isNew: boolean;
  twoLines: boolean;
  pillTextLine1: string;
  pillTextLine2: string | null;
  pillX: number;
  pillY: number;
  pillWidth: number;
  pillHeight: number;
}

export function overlapArea(a: BoxRect, b: BoxRect, pad = 0): number {
  const ox = Math.min(a.x + a.w + pad, b.x + b.w) - Math.max(a.x - pad, b.x);
  const oy = Math.min(a.y + a.h + pad, b.y + b.h) - Math.max(a.y - pad, b.y);
  return ox > 0 && oy > 0 ? ox * oy : 0;
}

export function computeAllZoneBounds(
  zones: LabTopologyZone[],
  deviceMap: Map<string, LabBaseDevice>,
  nodeBadgesByNode: Record<string, LabNodeOverlayBadge[]>,
  canvasW = VIRTUAL_W,
  canvasH = VIRTUAL_H
): Map<string, { x: number; y: number; width: number; height: number }> {
  const result = new Map<
    string,
    { x: number; y: number; width: number; height: number }
  >();

  const memberSets = new Map<string, Set<string>>();
  for (const zone of zones) {
    memberSets.set(zone.id, new Set(zone.nodeIds));
  }

  // Detect zones that strictly enclose another active zone so outer containers get extra framing
  const isStrictSuperset = (outerId: string): boolean => {
    const outer = memberSets.get(outerId);
    if (!outer || outer.size === 0) return false;
    for (const [otherId, inner] of memberSets.entries()) {
      if (otherId === outerId || inner.size === 0 || inner.size >= outer.size) {
        continue;
      }
      let allIn = true;
      for (const nid of inner) {
        if (!outer.has(nid)) {
          allIn = false;
          break;
        }
      }
      if (allIn) return true;
    }
    return false;
  };

  const placedBoxes: { x: number; y: number; right: number; bottom: number }[] = [];

  for (const zone of zones) {
    const members = zone.nodeIds
      .map((id) => deviceMap.get(id))
      .filter((d): d is LabBaseDevice => Boolean(d));

    if (members.length === 0) {
      if (zone.bounds) {
        result.set(zone.id, {
          x: Math.round(zone.bounds.x * LOGICAL_SCALE),
          y: Math.round(zone.bounds.y * LOGICAL_SCALE),
          width: Math.round(zone.bounds.width * LOGICAL_SCALE),
          height: Math.round(zone.bounds.height * LOGICAL_SCALE),
        });
      }
      continue;
    }

    let contentMinX = Infinity;
    let contentMaxX = -Infinity;
    let contentMinY = Infinity;
    let contentMaxY = -Infinity;

    for (const d of members) {
      const badges = (nodeBadgesByNode[d.id] ?? []).slice(0, 2);
      const badgeExtra =
        badges.length > 0 ? 6 + (badges.length - 1) * 20 + 17 : 0;
      contentMinX = Math.min(contentMinX, d.x - CARD_WIDTH / 2);
      contentMaxX = Math.max(contentMaxX, d.x + CARD_WIDTH / 2);
      contentMinY = Math.min(contentMinY, d.y - CARD_HEIGHT / 2);
      contentMaxY = Math.max(contentMaxY, d.y + CARD_HEIGHT / 2 + badgeExtra);
    }

    const outerExtra = isStrictSuperset(zone.id) ? 14 : 0;
    const padX = 26 + outerExtra;
    const padTop = 34 + outerExtra;
    const padBottom = 24 + outerExtra;

    let x = Math.round(Math.max(6, contentMinX - padX));
    let right = Math.round(Math.min(canvasW - 6, contentMaxX + padX));
    let y = Math.round(Math.max(24, contentMinY - padTop));
    let bottom = Math.round(Math.min(canvasH - 24, contentMaxY + padBottom));

    // Stagger coincident borders when two overlapping zones share the exact same edge
    for (const prev of placedBoxes) {
      const overlaps =
        x < prev.right && right > prev.x && y < prev.bottom && bottom > prev.y;
      if (!overlaps) continue;
      if (Math.abs(y - prev.y) <= 4) {
        y = Math.max(22, y - 7);
      }
      if (Math.abs(bottom - prev.bottom) <= 4) {
        bottom = Math.min(canvasH - 22, bottom + 7);
      }
      if (Math.abs(x - prev.x) <= 4) {
        x = Math.max(6, x - 7);
      }
      if (Math.abs(right - prev.right) <= 4) {
        right = Math.min(canvasW - 6, right + 7);
      }
    }

    placedBoxes.push({ x, y, right, bottom });
    result.set(zone.id, {
      x,
      y,
      width: Math.max(160, right - x),
      height: Math.max(104, bottom - y),
    });
  }

  return result;
}

export interface LinkSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function rectIntersectsSegment(rect: BoxRect, seg: LinkSegment): boolean {
  const minX = rect.x - 2;
  const maxX = rect.x + rect.w + 2;
  const minY = rect.y - 2;
  const maxY = rect.y + rect.h + 2;
  let t0 = 0;
  let t1 = 1;
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const p = [-dx, dx, -dy, dy];
  const q = [seg.x1 - minX, maxX - seg.x1, seg.y1 - minY, maxY - seg.y1];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-6) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

export function placeZoneLabelPill(
  bounds: { x: number; y: number; width: number; height: number },
  pillW: number,
  pillH: number,
  occupied: BoxRect[],
  linkSegments: LinkSegment[],
  canvasW = VIRTUAL_W,
  canvasH = VIRTUAL_H
): { x: number; y: number; rect: BoxRect } {
  const leftX = bounds.x + 14;
  const rightX = bounds.x + bounds.width - pillW - 14;
  const centerX = bounds.x + (bounds.width - pillW) / 2;

  // Sit cleanly on the outer side of the top/bottom border so pills stay far away from device cards
  const topBorderY = bounds.y - pillH + 6;
  const bottomBorderY = bounds.y + bounds.height - 6;
  const aboveTopY = bounds.y - pillH - 4;
  const belowBottomY = bounds.y + bounds.height + 4;
  const insideTopY = bounds.y + 8;
  const insideBottomY = bounds.y + bounds.height - pillH - 8;

  const isLowerZone = bounds.y + bounds.height / 2 > canvasH / 2 + 20;
  const isRightZone = bounds.x + bounds.width / 2 > canvasW / 2 + 80;

  const xOrder = isRightZone ? [rightX, leftX, centerX] : [leftX, rightX, centerX];
  const yOrder = isLowerZone
    ? [bottomBorderY, belowBottomY, topBorderY, aboveTopY, insideBottomY, insideTopY]
    : [topBorderY, aboveTopY, bottomBorderY, belowBottomY, insideTopY, insideBottomY];

  const candidates: { x: number; y: number }[] = [];
  for (const y of yOrder) {
    for (const x of xOrder) {
      candidates.push({ x, y });
    }
  }

  // Fallback candidates when adjacent zones collide along shared borders:
  // horizontal shifts, stepped vertical offsets, and side-border placements.
  for (const dx of [-65, 65, -130, 130]) {
    for (const y of [topBorderY, aboveTopY, bottomBorderY, belowBottomY]) {
      candidates.push({ x: centerX + dx, y });
    }
  }
  for (const yOff of [
    bounds.y - pillH - 22,
    bounds.y + bounds.height + 22,
    bounds.y - pillH - 42,
    bounds.y + bounds.height + 42,
  ]) {
    for (const x of xOrder) {
      candidates.push({ x, y: yOff });
    }
  }
  const midY = bounds.y + (bounds.height - pillH) / 2;
  for (const y of [bounds.y + 10, midY, bounds.y + bounds.height - pillH - 10]) {
    candidates.push({ x: bounds.x - pillW - 8, y });
    candidates.push({ x: bounds.x + bounds.width + 8, y });
  }

  let bestCleanRect: BoxRect | null = null;
  let bestCleanWireHits = Infinity;
  let bestFallbackRect: BoxRect | null = null;
  let bestFallbackScore = Infinity;

  for (const cand of candidates) {
    const cx = clamp(Math.round(cand.x), 6, canvasW - pillW - 6);
    const cy = clamp(Math.round(cand.y), 4, canvasH - pillH - 4);
    const rect: BoxRect = { x: cx, y: cy, w: pillW, h: pillH };

    const hitsBox = occupied.some((occ) => rectsOverlap(rect, occ, 6));
    if (!hitsBox) {
      const wireHits = linkSegments.reduce(
        (count, seg) => count + (rectIntersectsSegment(rect, seg) ? 1 : 0),
        0
      );
      if (wireHits === 0) {
        occupied.push(rect);
        return { x: rect.x, y: rect.y, rect };
      }
      if (wireHits < bestCleanWireHits) {
        bestCleanWireHits = wireHits;
        bestCleanRect = rect;
      }
      continue;
    }

    const score = occupied.reduce(
      (sum, occ) => sum + overlapArea(rect, occ, 6),
      0
    );
    if (score < bestFallbackScore) {
      bestFallbackScore = score;
      bestFallbackRect = rect;
    }
  }

  const finalRect = bestCleanRect ?? bestFallbackRect ?? {
    x: clamp(Math.round(leftX), 6, canvasW - pillW - 6),
    y: clamp(Math.round(topBorderY), 4, canvasH - pillH - 4),
    w: pillW,
    h: pillH,
  };
  occupied.push(finalRect);
  return { x: finalRect.x, y: finalRect.y, rect: finalRect };
}

export function boxExitDistance(
  vx: number,
  vy: number,
  halfW = CARD_WIDTH / 2 + 4,
  halfH = CARD_HEIGHT / 2 + 4
): number {
  const tx = Math.abs(vx) > 1e-4 ? halfW / Math.abs(vx) : Infinity;
  const ty = Math.abs(vy) > 1e-4 ? halfH / Math.abs(vy) : Infinity;
  return Math.min(tx, ty);
}

/** Stable per-link parallel offsets so multiple links between the same pair fan out. */
export function computeLinkOffsets(links: LabBaseLink[]): Map<string, number> {
  const groups = new Map<string, LabBaseLink[]>();
  for (const link of links) {
    const key =
      link.source < link.target
        ? `${link.source}::${link.target}`
        : `${link.target}::${link.source}`;
    const arr = groups.get(key) ?? [];
    arr.push(link);
    groups.set(key, arr);
  }
  const offsets = new Map<string, number>();
  for (const arr of groups.values()) {
    if (arr.length === 1) {
      offsets.set(arr[0].id, 0);
    } else {
      arr.forEach((l, idx) => {
        const mid = (arr.length - 1) / 2;
        offsets.set(l.id, (idx - mid) * 18);
      });
    }
  }
  return offsets;
}

export interface LayoutGeometryInput {
  devices: LabBaseDevice[];
  links: LabBaseLink[];
  cumulative: CumulativeState;
  labelScale: number;
  ipLabelScale: number;
  canvasW?: number;
  canvasH?: number;
}

/**
 * Checks whether a tunnel's quadratic Bezier arc cuts across any bystander
 * device card (including its node badges).
 */
function arcHitsBystanderCards(
  src: { x: number; y: number },
  dst: { x: number; y: number },
  arc: TunnelArc,
  sourceId: string,
  targetId: string,
  deviceFootprints: Array<{ id: string; rect: BoxRect }>
): boolean {
  const ctrl = { x: arc.cx, y: arc.cy };
  for (const dev of deviceFootprints) {
    if (dev.id === sourceId || dev.id === targetId) continue;
    for (let t = 0.08; t <= 0.92; t += 0.04) {
      const pt = sampleQuadratic(src, ctrl, dst, t);
      const ptRect: BoxRect = { x: pt.x - 5, y: pt.y - 5, w: 10, h: 10 };
      if (rectsOverlap(ptRect, dev.rect, 4)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Deterministic 2D collision-free layout for zones, links, interface pills,
 * subnets, and tunnel arcs/tags given already-positioned devices.
 *
 * All pill positions are solved at canonical 100% scale (`scale = 1.0`) so that
 * zooming in or out (where pills scale down in place around their centers)
 * preserves disjointness and never causes labels to jump or pop.
 */
export function computeLayoutGeometry({
  devices,
  links,
  cumulative,
  labelScale,
  ipLabelScale,
  canvasW = VIRTUAL_W,
  canvasH = VIRTUAL_H,
}: LayoutGeometryInput) {
  const deviceMap = new Map<string, LabBaseDevice>();
  for (const dev of devices) deviceMap.set(dev.id, dev);
  const linkOffsets = computeLinkOffsets(links);

  const occupied: BoxRect[] = [];

  // 1. Reserve floating HUD overlays (top-right zoom controls & bottom-left pan/zoom hint bar)
  for (const hud of getHudRects(canvasW, canvasH)) {
    occupied.push(hud.rect);
  }

  // Reserve all device cards and node badges as hard obstacles
  const deviceFootprints: Array<{ id: string; rect: BoxRect }> = [];
  for (const dev of devices) {
    const cardRect: BoxRect = {
      x: dev.x - CARD_WIDTH / 2 - 4,
      y: dev.y - CARD_HEIGHT / 2 - 4,
      w: CARD_WIDTH + 8,
      h: CARD_HEIGHT + 8,
    };
    occupied.push(cardRect);

    const badges = (cumulative.nodeBadgesByNode[dev.id] ?? []).slice(0, 2);
    const bH = badgeStackHeight(badges.length);
    deviceFootprints.push({
      id: dev.id,
      rect: {
        x: dev.x - CARD_WIDTH / 2,
        y: dev.y - CARD_HEIGHT / 2,
        w: CARD_WIDTH,
        h: CARD_HEIGHT + bH,
      },
    });

    badges.forEach((badge, bIdx) => {
      const bLabel = truncateText(badge.label, 24);
      const bW = estimateTextWidth(bLabel, 5.8, 16);
      occupied.push({
        x: dev.x - bW / 2,
        y: dev.y + CARD_HEIGHT / 2 + 6 + bIdx * 20,
        w: bW,
        h: 17,
      });
    });
  }
  const hardOccupiedCount = occupied.length;

  // Precompute link segments so zone label pills avoid crossing physical wires
  const linkSegments: LinkSegment[] = links
    .map((link) => {
      const source = deviceMap.get(link.source);
      const target = deviceMap.get(link.target);
      if (!source || !target) return null;
      return { x1: source.x, y1: source.y, x2: target.x, y2: target.y };
    })
    .filter((seg): seg is LinkSegment => Boolean(seg));

  // 2. Compute tunnel arcs (with adaptive bystander avoidance) + high-priority tunnel pills
  const resolvedTunnelOffsets = resolveTunnelOffsets(cumulative.tunnels, links);
  const directLinkPairs = new Set(links.map((l) => pairKey(l.source, l.target)));
  const usedOffsetsByPair = new Map<string, number[]>();

  const renderedTunnels = cumulative.tunnels
    .map((tunnel) => {
      const source = deviceMap.get(tunnel.source);
      const target = deviceMap.get(tunnel.target);
      if (!source || !target) return null;

      const baseOffset =
        resolvedTunnelOffsets.get(tunnel.id) ??
        (tunnel.curveOffset ?? -48) * LOGICAL_SCALE;
      const pKey = pairKey(tunnel.source, tunnel.target);
      const dirSign = tunnel.source < tunnel.target ? 1 : -1;
      const usedCanonical = usedOffsetsByPair.get(pKey) ?? [];
      const hasDirect = directLinkPairs.has(pKey);
      const minClearance = hasDirect ? 64 : 42;

      const sign = Math.sign(baseOffset) || 1;
      const candidateOffsets = [
        baseOffset,
        baseOffset + sign * 38,
        baseOffset + sign * 76,
        baseOffset + sign * 114,
        -baseOffset,
        -(baseOffset + sign * 38),
        -(baseOffset + sign * 76),
        -(baseOffset + sign * 114),
        ...(Math.abs(baseOffset) > minClearance + 20 ? [sign * minClearance, -sign * minClearance] : []),
      ];

      let chosenOffset = baseOffset;
      let chosenArc = computeTunnelArc(source, target, baseOffset);
      if (!chosenArc) return null;

      const isOffsetValid = (candOff: number): TunnelArc | null => {
        const canonical = candOff * dirSign;
        if (usedCanonical.some((u) => Math.abs(u - canonical) < 34)) {
          return null;
        }
        const candArc = computeTunnelArc(source, target, candOff);
        if (!candArc) return null;
        if (
          candArc.apexX < 36 ||
          candArc.apexX > canvasW - 36 ||
          candArc.apexY < 34 ||
          candArc.apexY > canvasH - 46
        ) {
          return null;
        }
        if (
          arcHitsBystanderCards(
            source,
            target,
            candArc,
            source.id,
            target.id,
            deviceFootprints
          )
        ) {
          return null;
        }
        return candArc;
      };

      if (
        arcHitsBystanderCards(
          source,
          target,
          chosenArc,
          source.id,
          target.id,
          deviceFootprints
        )
      ) {
        for (const candOff of candidateOffsets) {
          const validArc = isOffsetValid(candOff);
          if (validArc) {
            chosenOffset = candOff;
            chosenArc = validArc;
            break;
          }
        }
      }

      usedCanonical.push(chosenOffset * dirSign);
      usedOffsetsByPair.set(pKey, usedCanonical);

      const arc = chosenArc;
      const { nx, ny, cx, cy, apexX, apexY } = arc;

      const t0x = cx - source.x;
      const t0y = cy - source.y;
      const t0Len = Math.hypot(t0x, t0y) || 1;
      const u0x = t0x / t0Len;
      const u0y = t0y / t0Len;

      const t1x = target.x - cx;
      const t1y = target.y - cy;
      const t1Len = Math.hypot(t1x, t1y) || 1;
      const u1x = t1x / t1Len;
      const u1y = t1y / t1Len;

      const dStart = boxExitDistance(u0x, u0y) + (tunnel.bidirectional ? 6 : 3);
      const dEnd = boxExitDistance(u1x, u1y) + 6;

      const sx = source.x + u0x * dStart;
      const sy = source.y + u0y * dStart;
      const ex = target.x - u1x * dEnd;
      const ey = target.y - u1y * dEnd;
      const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;

      const isNew = cumulative.newTunnelIds.has(tunnel.id);
      const { pillText, basePillW, basePillH, stackChips } = measureTunnelPill(
        tunnel,
        isNew
      );

      // Build extra anchors along the Bezier curve so wide pills can slide slightly along the arc
      const ctrl = { x: cx, y: cy };
      const arcExtraAnchors = [0.42, 0.58, 0.34, 0.66].map((t) => {
        const pt = sampleQuadratic(source, ctrl, target, t);
        return { cx: pt.x, cy: pt.y };
      });

      const bulgeSign = Math.sign(chosenOffset) || 1;
      // Place using canonical 100% size (basePillW × basePillH) so zoom never shifts pill centers
      const pillPlaced = placeCollisionFreeBox(
        apexX,
        apexY,
        basePillW,
        basePillH,
        nx * bulgeSign,
        ny * bulgeSign,
        occupied,
        [0, 18, -18, 36, -36, 56, -56, 76, -76],
        [-22, 22, -44, 44, -66, 66],
        arcExtraAnchors,
        4,
        hardOccupiedCount,
        canvasW,
        canvasH
      );

      const pillW = Math.round(basePillW * labelScale);
      const pillH = Math.round(basePillH * labelScale);

      return {
        tunnel,
        pathD,
        isNew,
        pillText,
        basePillW,
        basePillH,
        stackChips,
        pillCx: pillPlaced.cx,
        pillCy: pillPlaced.cy,
        pillW,
        pillH,
        arc,
        sourceId: source.id,
        targetId: target.id,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  // 3. Compute member-enclosing zone bounds & collision-free zone label pills
  const zoneBoundsMap = computeAllZoneBounds(
    cumulative.zones,
    deviceMap,
    cumulative.nodeBadgesByNode,
    canvasW,
    canvasH
  );

  const sortedZones = [...cumulative.zones]
    .map((zone) => ({ zone, bounds: zoneBoundsMap.get(zone.id) }))
    .filter(
      (
        entry
      ): entry is {
        zone: LabTopologyZone;
        bounds: { x: number; y: number; width: number; height: number };
      } => Boolean(entry.bounds)
    )
    .sort(
      (a, b) =>
        b.bounds.width * b.bounds.height - a.bounds.width * a.bounds.height
    );

  const renderedZones: ComputedZoneLayout[] = sortedZones.map(
    ({ zone, bounds }) => {
      const isNew = cumulative.newZoneIds.has(zone.id);
      const combined = zone.sublabel
        ? `${zone.label} · ${zone.sublabel}`
        : zone.label;
      const twoLines = Boolean(zone.sublabel && combined.length > 42);
      const pillTextLine1 = twoLines
        ? truncateText(zone.label, 42)
        : truncateText(combined, 50);
      const pillTextLine2 = twoLines
        ? truncateText(zone.sublabel ?? '', 46)
        : null;

      const rawPillWidth =
        Math.max(
          estimateTextWidth(pillTextLine1, 6.6, 22),
          pillTextLine2 ? estimateTextWidth(pillTextLine2, 5.8, 22) : 0
        ) + (isNew ? 38 : 0);
      const pillWidth = Math.max(100, Math.min(390, rawPillWidth));
      const pillHeight = twoLines ? 32 : 22;

      const placed = placeZoneLabelPill(
        bounds,
        pillWidth,
        pillHeight,
        occupied,
        linkSegments,
        canvasW,
        canvasH
      );

      return {
        zone,
        bounds,
        isNew,
        twoLines,
        pillTextLine1,
        pillTextLine2,
        pillX: placed.x,
        pillY: placed.y,
        pillWidth,
        pillHeight,
      };
    }
  );

  // 4. Compute link geometry: place subnet & link protocol overlay pills first, then interface pills
  const linkPrecomputed = links
    .map((link) => {
      const source = deviceMap.get(link.source);
      const target = deviceMap.get(link.target);
      if (!source || !target) return null;

      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const nx = -dy / dist;
      const ny = dx / dist;

      const shift = linkOffsets.get(link.id) ?? 0;
      const sx = source.x + nx * shift;
      const sy = source.y + ny * shift;
      const tx = target.x + nx * shift;
      const ty = target.y + ny * shift;
      const mx = (sx + tx) / 2;
      const my = (sy + ty) / 2;

      const overlay = cumulative.linkOverlaysByLink[link.id];
      const baseSubnetW = estimateTextWidth(link.subnet, 5.8, 14);
      const baseSubnetH = 19;

      // Extra anchors slightly along the wire so subnet pills cleanly dodge crossing tunnels
      const wireAnchors = [0.42, 0.58, 0.35, 0.65].map((t) => ({
        cx: sx + (tx - sx) * t,
        cy: sy + (ty - sy) * t,
      }));

      const subnetPlaced = placeCollisionFreeBox(
        mx,
        my,
        baseSubnetW,
        baseSubnetH,
        nx,
        ny,
        occupied,
        [0, -18, 18, -34, 34, -52, 52],
        [-22, 22, -40, 40],
        wireAnchors,
        4,
        hardOccupiedCount,
        canvasW,
        canvasH
      );

      let overlayPos: { cx: number; cy: number; w: number; h: number } | null = null;
      if (overlay) {
        const baseOvW = estimateTextWidth(overlay.protocolBadge, 5.6, 14);
        const baseOvH = 17;
        const ovPlaced = placeCollisionFreeBox(
          subnetPlaced.cx,
          subnetPlaced.cy - 20,
          baseOvW,
          baseOvH,
          nx,
          ny,
          occupied,
          [0, -18, 18, -34, 34],
          [-18, 18, -36, 36],
          [{ cx: subnetPlaced.cx, cy: subnetPlaced.cy + 20 }],
          4,
          hardOccupiedCount,
          canvasW,
          canvasH
        );
        overlayPos = {
          cx: ovPlaced.cx,
          cy: ovPlaced.cy,
          w: Math.round(baseOvW * labelScale),
          h: Math.round(baseOvH * labelScale),
        };
      }

      return {
        link,
        source,
        target,
        dist,
        ux,
        uy,
        nx,
        ny,
        sx,
        sy,
        tx,
        ty,
        overlay,
        overlayPos,
        subnetPos: {
          cx: subnetPlaced.cx,
          cy: subnetPlaced.cy,
          w: Math.round(baseSubnetW * ipLabelScale),
          h: Math.round(baseSubnetH * ipLabelScale),
        },
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  // Place endpoint interface pills strictly outside padded router cards using exact Minkowski exit distance
  const renderedLinks = linkPrecomputed.map((item) => {
    const { link, dist, ux, uy, nx, ny, sx, sy, tx, ty } = item;
    const baseSrcW = estimateTextWidth(link.sourceIntf, 5.6, 12);
    const baseDstW = estimateTextWidth(link.targetIntf, 5.6, 12);
    const baseIntfH = 17;

    const srcMinClear = boxExitDistance(
      ux,
      uy,
      CARD_WIDTH / 2 + baseSrcW / 2 + 9,
      CARD_HEIGHT / 2 + baseIntfH / 2 + 9
    );
    const dstMinClear = boxExitDistance(
      -ux,
      -uy,
      CARD_WIDTH / 2 + baseDstW / 2 + 9,
      CARD_HEIGHT / 2 + baseIntfH / 2 + 9
    );

    // Stay strictly outside the router card; never clamp back inside the card perimeter
    const srcAnchorDist = Math.min(srcMinClear, Math.max(srcMinClear, dist * 0.44));
    const dstAnchorDist = Math.min(dstMinClear, Math.max(dstMinClear, dist * 0.44));

    const srcBaseCx = sx + ux * srcAnchorDist;
    const srcBaseCy = sy + uy * srcAnchorDist;
    const dstBaseCx = tx - ux * dstAnchorDist;
    const dstBaseCy = ty - uy * dstAnchorDist;

    const srcExtraAnchors = [
      { cx: sx + ux * (srcMinClear + 14), cy: sy + uy * (srcMinClear + 14) },
      { cx: sx + ux * (srcMinClear - 6) + nx * 24, cy: sy + uy * (srcMinClear - 6) + ny * 24 },
      { cx: sx + ux * (srcMinClear - 6) - nx * 24, cy: sy + uy * (srcMinClear - 6) - ny * 24 },
    ];
    const dstExtraAnchors = [
      { cx: tx - ux * (dstMinClear + 14), cy: ty - uy * (dstMinClear + 14) },
      { cx: tx - ux * (dstMinClear - 6) - nx * 24, cy: ty - uy * (dstMinClear - 6) - ny * 24 },
      { cx: tx - ux * (dstMinClear - 6) + nx * 24, cy: ty - uy * (dstMinClear - 6) + ny * 24 },
    ];

    const srcIntfPlaced = placeCollisionFreeBox(
      srcBaseCx,
      srcBaseCy,
      baseSrcW,
      baseIntfH,
      nx,
      ny,
      occupied,
      [0, -16, 16, -28, 28, -42, 42],
      [-18, 18, -32, 32],
      srcExtraAnchors,
      3,
      hardOccupiedCount,
      canvasW,
      canvasH
    );

    const dstIntfPlaced = placeCollisionFreeBox(
      dstBaseCx,
      dstBaseCy,
      baseDstW,
      baseIntfH,
      nx,
      ny,
      occupied,
      [0, 16, -16, 28, -28, 42, -42],
      [18, -18, 32, -32],
      dstExtraAnchors,
      3,
      hardOccupiedCount,
      canvasW,
      canvasH
    );

    return {
      link: item.link,
      source: item.source,
      target: item.target,
      sx,
      sy,
      tx,
      ty,
      subnetPos: item.subnetPos,
      overlayPos: item.overlayPos,
      overlay: item.overlay,
      srcIntfPos: {
        cx: srcIntfPlaced.cx,
        cy: srcIntfPlaced.cy,
        w: Math.round(baseSrcW * ipLabelScale),
        h: Math.round(baseIntfH * ipLabelScale),
      },
      dstIntfPos: {
        cx: dstIntfPlaced.cx,
        cy: dstIntfPlaced.cy,
        w: Math.round(baseDstW * ipLabelScale),
        h: Math.round(baseIntfH * ipLabelScale),
      },
    };
  });

  return { renderedZones, renderedLinks, renderedTunnels };
}

export type LayoutGeometry = ReturnType<typeof computeLayoutGeometry>;
