import type {
  EmulatorConnectionConfig,
  TopologyGraph,
  TopologyNode,
} from '@/types/topology';

export interface EmulatorHealthResult {
  ok: boolean;
  version?: string;
  host: string;
  port: number;
  error?: string;
  latencyMs?: number;
}

export interface EmulatorProjectSummary {
  project_id: string;
  name: string;
  status: string;
  path?: string;
}

export interface EmulatorAdapter {
  readonly provider: EmulatorConnectionConfig['provider'];
  checkHealth(config: EmulatorConnectionConfig): Promise<EmulatorHealthResult>;
  listProjects(config: EmulatorConnectionConfig): Promise<EmulatorProjectSummary[]>;
  getTopology(
    config: EmulatorConnectionConfig,
    projectOrPresetId: string
  ): Promise<TopologyGraph>;
  executeCommand?(
    node: TopologyNode,
    command: string,
    config?: EmulatorConnectionConfig
  ): Promise<string>;
}

export const DEFAULT_EMULATOR_CONFIG: EmulatorConnectionConfig = {
  provider: 'simulated',
  host: 'localhost',
  port: 3080,
  useTls: false,
  wsBridgeUrl: 'ws://localhost:3099',
};

export function createEmulatorConfig(
  overrides?: Partial<EmulatorConnectionConfig>
): EmulatorConnectionConfig {
  return {
    ...DEFAULT_EMULATOR_CONFIG,
    ...overrides,
    host: normalizeHost(overrides?.host ?? DEFAULT_EMULATOR_CONFIG.host),
    port: normalizePort(overrides?.port ?? DEFAULT_EMULATOR_CONFIG.port),
  };
}

export function normalizeHost(host: string): string {
  const trimmed = host.trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_EMULATOR_CONFIG.host;
}

export function normalizePort(port: number): number {
  if (!Number.isFinite(port)) return DEFAULT_EMULATOR_CONFIG.port;
  const intPort = Math.trunc(port);
  if (intPort < 1 || intPort > 65535) return DEFAULT_EMULATOR_CONFIG.port;
  return intPort;
}

export function buildGns3QueryParams(
  config: Pick<EmulatorConnectionConfig, 'host' | 'port' | 'useTls'>
): URLSearchParams {
  const params = new URLSearchParams();
  params.set('host', normalizeHost(config.host));
  params.set('port', String(normalizePort(config.port)));
  params.set('tls', config.useTls ? 'true' : 'false');
  return params;
}

export function buildBridgeWebSocketUrl(
  config: Pick<EmulatorConnectionConfig, 'wsBridgeUrl'>,
  consoleHost: string,
  consolePort: number,
  action: 'console' | 'running-config' = 'console'
): string {
  const base = (config.wsBridgeUrl || DEFAULT_EMULATOR_CONFIG.wsBridgeUrl).trim();
  const url = new URL(base);
  url.searchParams.set('host', normalizeHost(consoleHost));
  url.searchParams.set('port', String(normalizePort(consolePort)));
  if (action !== 'console') {
    url.searchParams.set('action', action);
  }
  return url.toString();
}
