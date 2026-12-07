import type {
  DeviceRole,
  EmulatorConnectionConfig,
  ProtocolLayer,
  TopologyGraph,
  TopologyInterface,
  TopologyLink,
  TopologyNode,
} from '@/types/topology';
import {
  buildGns3QueryParams,
  DEFAULT_EMULATOR_CONFIG,
  type EmulatorAdapter,
  type EmulatorHealthResult,
  type EmulatorProjectSummary,
} from './adapter';

export interface Gns3ConnectionParams {
  host: string;
  port: number;
  useTls: boolean;
}

export interface Gns3PortRaw {
  adapter_number: number;
  port_number: number;
  name?: string;
  short_name?: string;
  link_type?: string;
}

export interface Gns3NodeRaw {
  node_id: string;
  name: string;
  node_type: string;
  status?: 'started' | 'stopped' | 'suspended' | string;
  console?: number | null;
  console_host?: string | null;
  console_type?: string | null;
  x?: number;
  y?: number;
  ports?: Gns3PortRaw[];
  properties?: Record<string, unknown>;
}

export interface Gns3LinkEndpointRaw {
  node_id: string;
  adapter_number: number;
  port_number: number;
  label?: { text?: string };
}

export interface Gns3LinkRaw {
  link_id: string;
  link_type?: string;
  nodes: Gns3LinkEndpointRaw[];
}

export interface Gns3ProjectRaw {
  project_id: string;
  name: string;
  status?: string;
  path?: string;
}

const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const PROJECT_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

/**
 * Validates target GNS3 host against localhost and RFC1918 private IPv4 ranges
 * to prevent SSRF against external or cloud-metadata hosts.
 */
export function isAllowedGns3Host(rawHost: string): boolean {
  const host = rawHost.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host.includes('@') || host.includes('/') || host.includes('\\')) {
    return false;
  }

  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    return true;
  }

  const ipv4Match = host.match(IPV4_REGEX);
  if (!ipv4Match) {
    return false;
  }

  const octets = ipv4Match.slice(1).map((part) => Number(part));
  if (octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) {
    return false;
  }

  const [a, b] = octets;
  // 10.0.0.0/8
  if (a === 10) return true;
  // 172.16.0.0/12
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.168.0.0/16
  if (a === 192 && b === 168) return true;
  // 127.0.0.0/8 loopback
  if (a === 127) return true;

  return false;
}

export function isValidGns3ProjectId(projectId: string): boolean {
  return PROJECT_ID_REGEX.test(projectId);
}

export function parseGns3ConnectionParams(
  searchParams: URLSearchParams
): { ok: true; params: Gns3ConnectionParams } | { ok: false; error: string; params: Gns3ConnectionParams } {
  const rawHost = (searchParams.get('host') ?? DEFAULT_EMULATOR_CONFIG.host).trim();
  const rawPort = searchParams.get('port') ?? String(DEFAULT_EMULATOR_CONFIG.port);
  const rawTls = (searchParams.get('tls') ?? 'false').trim().toLowerCase();

  const parsedPort = Number(rawPort);
  const port =
    Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535
      ? parsedPort
      : DEFAULT_EMULATOR_CONFIG.port;
  const useTls = rawTls === 'true' || rawTls === '1';

  const params: Gns3ConnectionParams = {
    host: rawHost || DEFAULT_EMULATOR_CONFIG.host,
    port,
    useTls,
  };

  if (!isAllowedGns3Host(params.host)) {
    return {
      ok: false,
      error: `Disallowed GNS3 host "${params.host}". Only localhost, 127.0.0.1, ::1, and RFC1918 private IPv4 addresses are permitted.`,
      params,
    };
  }

  if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
    return {
      ok: false,
      error: `Invalid GNS3 port "${rawPort}". Expected 1-65535.`,
      params,
    };
  }

  return { ok: true, params };
}

export function buildGns3BaseUrl(params: Gns3ConnectionParams): string {
  const scheme = params.useTls ? 'https' : 'http';
  const formattedHost = params.host.includes(':') && !params.host.startsWith('[')
    ? `[${params.host}]`
    : params.host;
  return `${scheme}://${formattedHost}:${params.port}`;
}

function inferDeviceRole(node: Gns3NodeRaw): DeviceRole {
  const name = node.name.toLowerCase();
  const type = node.node_type.toLowerCase();

  if (type === 'cloud' || type === 'nat' || name.includes('isp') || name.includes('cloud')) {
    return 'cloud';
  }
  if (type === 'ethernet_switch' || type === 'atm_switch' || type === 'frame_relay_switch' || name.includes('sw')) {
    return 'l3-switch';
  }
  if (name.includes('fw') || name.includes('asa') || name.includes('ftd')) {
    return 'firewall';
  }
  if (/^pe\d*\b|pe-/.test(name)) {
    return 'pe-router';
  }
  if (/^p\d+\b|p-core/.test(name)) {
    return 'p-router';
  }
  if (/^ce\d*\b|ce-/.test(name)) {
    return 'ce-router';
  }
  if (name.includes('hub')) {
    return 'hub';
  }
  if (name.includes('spoke')) {
    return 'spoke';
  }
  if (type === 'vpcs' || type === 'docker' || name.includes('host') || name.includes('pc') || name.includes('srv')) {
    return 'server';
  }
  return 'router';
}

function mapGns3Status(status?: string): TopologyNode['status'] {
  if (status === 'started' || status === 'running') return 'running';
  if (status === 'suspended') return 'suspended';
  return 'stopped';
}

function resolvePortName(
  node: Gns3NodeRaw | undefined,
  adapterNumber: number,
  portNumber: number,
  fallbackLabel?: string
): string {
  const port = node?.ports?.find(
    (p) => p.adapter_number === adapterNumber && p.port_number === portNumber
  );
  if (port?.short_name) return port.short_name;
  if (port?.name) return port.name;
  if (fallbackLabel) return fallbackLabel;
  return `e${adapterNumber}/${portNumber}`;
}

export function mapGns3DataToTopologyGraph(
  projectId: string,
  projectName: string,
  rawNodes: Gns3NodeRaw[],
  rawLinks: Gns3LinkRaw[]
): TopologyGraph {
  const xs = rawNodes.map((n) => (typeof n.x === 'number' ? n.x : 0));
  const ys = rawNodes.map((n) => (typeof n.y === 'number' ? n.y : 0));
  const minX = xs.length > 0 ? Math.min(...xs) : 0;
  const minY = ys.length > 0 ? Math.min(...ys) : 0;

  const nodeMap = new Map<string, Gns3NodeRaw>();
  for (const n of rawNodes) {
    nodeMap.set(n.node_id, n);
  }

  const nodes: TopologyNode[] = rawNodes.map((raw) => {
    const status = mapGns3Status(raw.status);
    const interfaces: TopologyInterface[] = (raw.ports ?? []).map((p) => ({
      name: p.short_name || p.name || `e${p.adapter_number}/${p.port_number}`,
      status: status === 'running' ? 'up' : 'down',
    }));

    const platform =
      typeof raw.properties?.platform === 'string'
        ? `GNS3 ${raw.node_type} (${raw.properties.platform})`
        : `GNS3 ${raw.node_type}`;

    const consoleHost = raw.console_host ?? undefined;
    const consolePort = typeof raw.console === 'number' ? raw.console : undefined;

    return {
      id: raw.node_id,
      label: raw.name,
      hostname: raw.name,
      role: inferDeviceRole(raw),
      platform,
      position: {
        x: Math.round((raw.x ?? 0) - minX + 80),
        y: Math.round((raw.y ?? 0) - minY + 80),
      },
      managementIp: consoleHost,
      consolePort,
      gns3NodeId: raw.node_id,
      status,
      activeProtocols: [] as ProtocolLayer[],
      interfaces,
      neighbors: [],
      routingTable: [],
      runningConfig: [
        `! GNS3 Live Node: ${raw.name} (${raw.node_type})`,
        `! Status: ${status}${consolePort ? ` | Console: ${consoleHost ?? '127.0.0.1'}:${consolePort}` : ''}`,
        `! Use the WebSocket Console Bridge to execute live CLI or pull running-config.`,
      ].join('\n'),
    };
  });

  const links: TopologyLink[] = [];
  for (const rawLink of rawLinks) {
    if (!Array.isArray(rawLink.nodes) || rawLink.nodes.length < 2) continue;
    const [epA, epB] = rawLink.nodes;
    const nodeA = nodeMap.get(epA.node_id);
    const nodeB = nodeMap.get(epB.node_id);
    const srcIface = resolvePortName(
      nodeA,
      epA.adapter_number,
      epA.port_number,
      epA.label?.text
    );
    const dstIface = resolvePortName(
      nodeB,
      epB.adapter_number,
      epB.port_number,
      epB.label?.text
    );

    links.push({
      id: rawLink.link_id,
      source: epA.node_id,
      target: epB.node_id,
      sourceInterface: srcIface,
      targetInterface: dstIface,
      subnet: 'Live GNS3 Link',
      protocols: [],
      label: `${srcIface} ↔ ${dstIface}`,
    });
  }

  return {
    id: `gns3-${projectId}`,
    name: projectName || `GNS3 Project ${projectId}`,
    description: `Live topology synced from GNS3 server (${nodes.length} nodes, ${links.length} links).`,
    source: 'gns3-live',
    gns3ProjectId: projectId,
    topicIds: [],
    nodes,
    links,
    dataFlows: [],
    lastSyncedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Client-side GNS3 API Helpers
// ---------------------------------------------------------------------------

export async function checkGns3Health(
  config: EmulatorConnectionConfig
): Promise<EmulatorHealthResult> {
  const qs = buildGns3QueryParams(config).toString();
  const startedAt = Date.now();
  try {
    const res = await fetch(`/api/gns3/health?${qs}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const data = (await res.json()) as EmulatorHealthResult;
    return {
      ...data,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      ok: false,
      host: config.host,
      port: config.port,
      error: err instanceof Error ? err.message : 'Failed to reach /api/gns3/health',
      latencyMs: Date.now() - startedAt,
    };
  }
}

export async function fetchGns3Projects(
  config: EmulatorConnectionConfig
): Promise<{ ok: boolean; projects: EmulatorProjectSummary[]; error?: string }> {
  const qs = buildGns3QueryParams(config).toString();
  try {
    const res = await fetch(`/api/gns3/projects?${qs}`, {
      method: 'GET',
      cache: 'no-store',
    });
    return (await res.json()) as {
      ok: boolean;
      projects: EmulatorProjectSummary[];
      error?: string;
    };
  } catch (err) {
    return {
      ok: false,
      projects: [],
      error: err instanceof Error ? err.message : 'Failed to reach /api/gns3/projects',
    };
  }
}

export async function fetchGns3ProjectTopology(
  config: EmulatorConnectionConfig,
  projectId: string
): Promise<{ ok: boolean; topology?: TopologyGraph; error?: string }> {
  const qs = buildGns3QueryParams(config).toString();
  try {
    const res = await fetch(
      `/api/gns3/projects/${encodeURIComponent(projectId)}/topology?${qs}`,
      {
        method: 'GET',
        cache: 'no-store',
      }
    );
    return (await res.json()) as {
      ok: boolean;
      topology?: TopologyGraph;
      error?: string;
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to reach /api/gns3/projects/[projectId]/topology',
    };
  }
}

export const gns3Adapter: EmulatorAdapter = {
  provider: 'gns3',
  checkHealth(config) {
    return checkGns3Health(config);
  },
  async listProjects(config) {
    const result = await fetchGns3Projects(config);
    return result.projects;
  },
  async getTopology(config, projectId) {
    const result = await fetchGns3ProjectTopology(config, projectId);
    if (!result.ok || !result.topology) {
      throw new Error(result.error ?? 'Failed to fetch live GNS3 topology');
    }
    return result.topology;
  },
};
