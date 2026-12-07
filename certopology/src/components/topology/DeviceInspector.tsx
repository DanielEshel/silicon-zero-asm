'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileCode2,
  Network,
  RefreshCw,
  Send,
  Table2,
  Terminal,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { EmulatorConnectionConfig, TopologyNode } from '@/types/topology';
import {
  buildBridgeWebSocketUrl,
  executeSimulatedCli,
  parseIosRunningConfig,
} from '@/lib/emulator';
import { cn, getProtocolBadgeClasses } from '@/lib/utils';

export interface DeviceInspectorProps {
  node: TopologyNode;
  topologySource: 'simulated' | 'gns3-live';
  emulatorConfig: EmulatorConnectionConfig;
  onClose: () => void;
}

type InspectorTab = 'terminal' | 'config' | 'rib';

interface TerminalLine {
  id: string;
  kind: 'command' | 'output' | 'system' | 'error';
  text: string;
}

const QUICK_COMMANDS = [
  'show ip interface brief',
  'show ip route',
  'show ip ospf neighbor',
  'show ip eigrp neighbors',
  'show ip bgp summary',
  'show mpls ldp neighbor',
  'show dmvpn',
  'show running-config',
  '?',
];

export function DeviceInspector({
  node,
  topologySource,
  emulatorConfig,
  onClose,
}: DeviceInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('terminal');
  const [commandInput, setCommandInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([]);
  const [copiedConfig, setCopiedConfig] = useState(false);

  // Live GNS3 WebSocket bridge state
  const isLiveGns3 = topologySource === 'gns3-live';
  const [wsStatus, setWsStatus] = useState<
    'idle' | 'connecting' | 'connected' | 'fallback'
  >('idle');
  const [wsNotice, setWsNotice] = useState<string | null>(null);
  const [liveRunningConfig, setLiveRunningConfig] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);

  const effectiveRunningConfig = liveRunningConfig ?? node.runningConfig;
  const parsedConfig = useMemo(
    () => parseIosRunningConfig(effectiveRunningConfig),
    [effectiveRunningConfig]
  );

  // Reset terminal & optional live WebSocket connection when selected node changes
  useEffect(() => {
    setLiveRunningConfig(null);
    setCommandHistory([]);
    setHistoryIndex(-1);
    setWsNotice(null);

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    const introLines: TerminalLine[] = [
      {
        id: `sys-${node.id}-1`,
        kind: 'system',
        text: `Connected to ${node.hostname} (${node.platform}) — ${
          isLiveGns3 ? 'Live GNS3 Mode' : 'Simulated IOS-XE Console'
        }`,
      },
      {
        id: `sys-${node.id}-2`,
        kind: 'system',
        text: `Type '?' or click any quick-command pill below to inspect live state.`,
      },
    ];
    setTerminalLines(introLines);

    if (!isLiveGns3) {
      setWsStatus('idle');
      return;
    }

    if (!node.consolePort) {
      setWsStatus('fallback');
      setWsNotice(
        'No GNS3 Telnet console port exposed on this node. Falling back to simulated CLI.'
      );
      return;
    }

    let cancelled = false;
    try {
      setWsStatus('connecting');
      const wsUrl = buildBridgeWebSocketUrl(
        emulatorConfig,
        node.managementIp || '127.0.0.1',
        node.consolePort,
        'console'
      );
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setWsStatus('connected');
        setWsNotice(null);
        setTerminalLines((prev) => [
          ...prev,
          {
            id: `ws-open-${Date.now()}`,
            kind: 'system',
            text: `[WebSocket Bridge] Attached to ${node.managementIp || '127.0.0.1'}:${node.consolePort}`,
          },
        ]);
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        const payload = typeof event.data === 'string' ? event.data : '';
        if (!payload) return;

        if (payload.startsWith('{') && payload.includes('"running-config"')) {
          try {
            const parsed = JSON.parse(payload) as {
              type?: string;
              ok?: boolean;
              runningConfig?: string;
              error?: string;
            };
            if (parsed.type === 'running-config' && parsed.ok && parsed.runningConfig) {
              setLiveRunningConfig(parsed.runningConfig);
              setTerminalLines((prev) => [
                ...prev,
                {
                  id: `ws-cfg-${Date.now()}`,
                  kind: 'system',
                  text: '[WebSocket Bridge] Synced live show running-config into Parsed Config tab.',
                },
              ]);
              return;
            }
          } catch {
            // Treat as normal terminal text
          }
        }

        setTerminalLines((prev) => [
          ...prev,
          {
            id: `ws-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'output',
            text: payload,
          },
        ]);
      };

      ws.onerror = () => {
        if (cancelled) return;
        setWsStatus('fallback');
        setWsNotice(
          `Local console bridge (${emulatorConfig.wsBridgeUrl}) is not running. Using simulated CLI fallback — run "node bridge/gns3-console-bridge.mjs" for live Telnet.`
        );
      };

      ws.onclose = () => {
        if (cancelled) return;
        setWsStatus((prev) => (prev === 'connected' ? 'fallback' : prev));
      };
    } catch {
      setWsStatus('fallback');
      setWsNotice(
        `Could not open WebSocket bridge at ${emulatorConfig.wsBridgeUrl}. Using simulated CLI fallback.`
      );
    }

    return () => {
      cancelled = true;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [
    node.id,
    node.hostname,
    node.platform,
    node.managementIp,
    node.consolePort,
    isLiveGns3,
    emulatorConfig,
  ]);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [terminalLines]);

  const runCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;

    setCommandHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIndex(-1);
    setCommandInput('');

    if (trimmed.toLowerCase() === 'clear') {
      setTerminalLines([]);
      return;
    }

    if (
      isLiveGns3 &&
      wsStatus === 'connected' &&
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN
    ) {
      wsRef.current.send(`${trimmed}\r\n`);
      return;
    }

    const output = executeSimulatedCli(node, trimmed);
    setTerminalLines((prev) => [
      ...prev,
      {
        id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'command',
        text: `${node.hostname}# ${trimmed}`,
      },
      {
        id: `out-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: output.startsWith('%') ? 'error' : 'output',
        text: output,
      },
    ]);
  };

  const handlePullLiveConfig = () => {
    if (
      isLiveGns3 &&
      wsStatus === 'connected' &&
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN
    ) {
      wsRef.current.send(JSON.stringify({ type: 'fetch_running_config' }));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(commandInput);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIdx = Math.min(commandHistory.length - 1, historyIndex + 1);
      setHistoryIndex(nextIdx);
      setCommandInput(commandHistory[nextIdx] ?? '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setCommandInput('');
      } else {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setCommandInput(commandHistory[nextIdx] ?? '');
      }
    }
  };

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(effectiveRunningConfig);
      setCopiedConfig(true);
      window.setTimeout(() => setCopiedConfig(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const interfacesToDisplay =
    node.interfaces.length > 0 ? node.interfaces : parsedConfig.interfaces;

  return (
    <aside className="flex h-[600px] w-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:w-[440px] lg:shrink-0">
      {/* Device Inspector Header */}
      <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  node.status === 'running'
                    ? 'bg-emerald-500'
                    : node.status === 'suspended'
                      ? 'bg-amber-500'
                      : 'bg-zinc-400'
                )}
              />
              <h3 className="truncate font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {node.hostname}
              </h3>
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {node.status}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
              {node.platform}
              {node.managementIp ? ` • ${node.managementIp}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close device inspector"
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Inspector Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-950">
          <button
            type="button"
            onClick={() => setActiveTab('terminal')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
              activeTab === 'terminal'
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            )}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>CLI</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
              activeTab === 'config'
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            )}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            <span>Config</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rib')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
              activeTab === 'rib'
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            )}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>RIB & Peers</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CLI TERMINAL */}
      {activeTab === 'terminal' && (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Live Bridge Status Banner */}
          {isLiveGns3 && (
            <div
              className={cn(
                'flex items-start justify-between gap-2 border-b px-3.5 py-2 text-[11px]',
                wsStatus === 'connected'
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : 'border-amber-200 bg-amber-50/80 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300'
              )}
            >
              <div className="flex items-start gap-2">
                {wsStatus === 'connected' ? (
                  <Wifi className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>
                  {wsStatus === 'connected'
                    ? `Live GNS3 Telnet connected via ${emulatorConfig.wsBridgeUrl}`
                    : wsNotice || 'Connecting to GNS3 WebSocket console bridge...'}
                </span>
              </div>
              {wsStatus === 'connected' && (
                <button
                  type="button"
                  onClick={handlePullLiveConfig}
                  className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-700"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  Sync Config
                </button>
              )}
            </div>
          )}

          {/* Quick Command Pills */}
          <div className="flex flex-wrap gap-1 border-b border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runCommand(cmd)}
                className="rounded border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-700 transition-colors hover:border-blue-400 hover:text-blue-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Terminal Output Scroll Area */}
          <div className="min-h-0 flex-1 overflow-y-auto bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed">
            <div className="space-y-2">
              {terminalLines.map((line) => (
                <pre
                  key={line.id}
                  className={cn(
                    'whitespace-pre-wrap break-words',
                    line.kind === 'command'
                      ? 'font-semibold text-sky-300'
                      : line.kind === 'error'
                        ? 'text-rose-400'
                        : line.kind === 'system'
                          ? 'text-zinc-400'
                          : 'text-emerald-300/90'
                  )}
                >
                  {line.text}
                </pre>
              ))}
              <div ref={terminalEndRef} />
            </div>
          </div>

          {/* Interactive Prompt Input */}
          <div className="flex items-center gap-2 border-t border-zinc-800 bg-zinc-950 px-3 py-2.5">
            <span className="shrink-0 font-mono text-xs font-semibold text-emerald-400">
              {node.hostname}#
            </span>
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="show ip route, show dmvpn, ?"
              className="min-w-0 flex-1 bg-transparent font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setTerminalLines([])}
              title="Clear terminal"
              className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => runCommand(commandInput)}
              title="Execute command"
              className="rounded bg-blue-600 p-1.5 text-white hover:bg-blue-700"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: PARSED CONFIG */}
      {activeTab === 'config' && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4">
          {/* Parsed Metadata Summary */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Parsed Hostname
              </span>
              <span className="mt-0.5 block font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {parsedConfig.hostname}
              </span>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                ASN / Protocols
              </span>
              <span className="mt-0.5 block font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {[
                  parsedConfig.bgpAsn ? `BGP ${parsedConfig.bgpAsn}` : null,
                  parsedConfig.eigrpAsn ? `EIGRP ${parsedConfig.eigrpAsn}` : null,
                  parsedConfig.ospfAreas.length > 0
                    ? `OSPF A[${parsedConfig.ospfAreas.join(',')}]`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' • ') || 'None parsed'}
              </span>
            </div>
          </div>

          {/* Detected VRFs, Route-Maps, ACLs */}
          <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950/40">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-zinc-500">Protocols:</span>
              {parsedConfig.activeProtocols.length > 0 ? (
                parsedConfig.activeProtocols.map((p) => (
                  <span
                    key={p}
                    className={cn(
                      'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                      getProtocolBadgeClasses(p)
                    )}
                  >
                    {p}
                  </span>
                ))
              ) : (
                <span className="text-zinc-400">None</span>
              )}
            </div>

            {parsedConfig.vrfs.length > 0 && (
              <div>
                <span className="font-semibold text-zinc-500">VRFs: </span>
                <span className="font-mono text-zinc-800 dark:text-zinc-200">
                  {parsedConfig.vrfs.join(', ')}
                </span>
              </div>
            )}

            {parsedConfig.routeMaps.length > 0 && (
              <div>
                <span className="font-semibold text-zinc-500">Route-Maps: </span>
                <span className="font-mono text-zinc-800 dark:text-zinc-200">
                  {parsedConfig.routeMaps.join(', ')}
                </span>
              </div>
            )}

            {parsedConfig.acls.length > 0 && (
              <div>
                <span className="font-semibold text-zinc-500">ACLs: </span>
                <span className="font-mono text-zinc-800 dark:text-zinc-200">
                  {parsedConfig.acls.join(', ')}
                </span>
              </div>
            )}
          </div>

          {/* Parser Warnings */}
          {parsedConfig.warnings.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-900/50 dark:bg-amber-950/25">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>IOS Config Audit Warnings</span>
              </div>
              <ul className="space-y-1 text-[11px] text-amber-900/90 dark:text-amber-200/90">
                {parsedConfig.warnings.map((warn, idx) => (
                  <li key={idx}>• {warn}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Raw Running Config */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Running Configuration
              </span>
              <button
                type="button"
                onClick={handleCopyConfig}
                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                {copiedConfig ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-100">
              <code>{effectiveRunningConfig}</code>
            </pre>
          </div>
        </div>
      )}

      {/* TAB 3: RIB & NEIGHBORS */}
      {activeTab === 'rib' && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-5">
          {/* Interfaces */}
          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              <Network className="h-3.5 w-3.5" />
              Interfaces ({interfacesToDisplay.length})
            </h4>
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
                  <tr>
                    <th className="px-2.5 py-2 font-semibold">Interface</th>
                    <th className="px-2.5 py-2 font-semibold">IP / VRF</th>
                    <th className="px-2.5 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {interfacesToDisplay.map((iface) => (
                    <tr key={iface.name}>
                      <td className="px-2.5 py-2 font-mono font-medium text-zinc-900 dark:text-zinc-100">
                        {iface.name}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-zinc-600 dark:text-zinc-300">
                        <div>{iface.ipAddress || iface.ipv6Address || 'unassigned'}</div>
                        {(iface.vrf || iface.area) && (
                          <div className="text-[10px] text-zinc-400">
                            {iface.vrf ? `VRF:${iface.vrf}` : ''}{' '}
                            {iface.area ? `Area:${iface.area}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="px-2.5 py-2">
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 font-mono text-[10px] uppercase',
                            iface.status === 'up'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                          )}
                        >
                          {iface.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {interfacesToDisplay.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-4 text-center text-zinc-400">
                        No interfaces recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Protocol Neighbors */}
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Protocol Neighbors ({node.neighbors.length})
            </h4>
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
                  <tr>
                    <th className="px-2.5 py-2 font-semibold">Proto</th>
                    <th className="px-2.5 py-2 font-semibold">Peer ID / IP</th>
                    <th className="px-2.5 py-2 font-semibold">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {node.neighbors.map((nbr, idx) => (
                    <tr key={`${nbr.protocol}-${nbr.neighborId}-${idx}`}>
                      <td className="px-2.5 py-2">
                        <span
                          className={cn(
                            'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                            getProtocolBadgeClasses(nbr.protocol)
                          )}
                        >
                          {nbr.protocol}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 font-mono text-zinc-700 dark:text-zinc-300">
                        <div className="font-medium text-zinc-900 dark:text-zinc-100">
                          {nbr.neighborId}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          {nbr.neighborIp} • {nbr.localInterface}
                        </div>
                      </td>
                      <td className="px-2.5 py-2 font-mono text-zinc-700 dark:text-zinc-300">
                        <div>{nbr.state}</div>
                        {nbr.extra && (
                          <div className="text-[10px] text-zinc-400">{nbr.extra}</div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {node.neighbors.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-4 text-center text-zinc-400">
                        No protocol neighbors recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Routing Table */}
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Routing Table / LFIB ({node.routingTable.length})
            </h4>
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
                  <tr>
                    <th className="px-2.5 py-2 font-semibold">Prefix</th>
                    <th className="px-2.5 py-2 font-semibold">Next Hop</th>
                    <th className="px-2.5 py-2 font-semibold">AD/Met</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {node.routingTable.map((route, idx) => (
                    <tr key={`${route.prefix}-${idx}`}>
                      <td className="px-2.5 py-2 font-mono">
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                          <span className="mr-1.5 text-blue-600 dark:text-blue-400">
                            {route.protocol}
                          </span>
                          {route.prefix}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          {route.vrf ? `VRF:${route.vrf}` : 'global'}
                          {route.mplsLabel ? ` • ${route.mplsLabel}` : ''}
                        </div>
                      </td>
                      <td className="px-2.5 py-2 font-mono text-zinc-700 dark:text-zinc-300">
                        <div>{route.nextHop}</div>
                        <div className="text-[10px] text-zinc-400">
                          {route.outInterface}
                        </div>
                      </td>
                      <td className="px-2.5 py-2 font-mono text-zinc-600 dark:text-zinc-300">
                        [{route.ad}/{route.metric}]
                      </td>
                    </tr>
                  ))}
                  {node.routingTable.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-4 text-center text-zinc-400">
                        No routes recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
