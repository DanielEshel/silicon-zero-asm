'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  FolderGit2,
  Loader2,
  Plug,
  Server,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import type { EmulatorConnectionConfig, TopologyGraph } from '@/types/topology';
import {
  checkGns3Health,
  createEmulatorConfig,
  fetchGns3Projects,
  fetchGns3ProjectTopology,
  type EmulatorHealthResult,
  type EmulatorProjectSummary,
} from '@/lib/emulator';
import { cn } from '@/lib/utils';

export interface Gns3ConnectModalProps {
  isOpen: boolean;
  initialConfig: EmulatorConnectionConfig;
  onClose: () => void;
  onUseSimulated: (updatedConfig: EmulatorConnectionConfig) => void;
  onImportTopology: (
    topology: TopologyGraph,
    updatedConfig: EmulatorConnectionConfig
  ) => void;
}

export function Gns3ConnectModal({
  isOpen,
  initialConfig,
  onClose,
  onUseSimulated,
  onImportTopology,
}: Gns3ConnectModalProps) {
  const [host, setHost] = useState(initialConfig.host);
  const [port, setPort] = useState(String(initialConfig.port));
  const [useTls, setUseTls] = useState(initialConfig.useTls);
  const [wsBridgeUrl, setWsBridgeUrl] = useState(initialConfig.wsBridgeUrl);

  const [testing, setTesting] = useState(false);
  const [health, setHealth] = useState<EmulatorHealthResult | null>(null);
  const [projects, setProjects] = useState<EmulatorProjectSummary[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState(
    initialConfig.activeProjectId ?? ''
  );
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [showBridgeInstructions, setShowBridgeInstructions] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setHost(initialConfig.host);
    setPort(String(initialConfig.port));
    setUseTls(initialConfig.useTls);
    setWsBridgeUrl(initialConfig.wsBridgeUrl);
    setSelectedProjectId(initialConfig.activeProjectId ?? '');
    setImportError(null);
    setProjectsError(null);
  }, [isOpen, initialConfig]);

  if (!isOpen) return null;

  const buildDraftConfig = (
    provider: EmulatorConnectionConfig['provider'] = 'gns3'
  ): EmulatorConnectionConfig =>
    createEmulatorConfig({
      provider,
      host,
      port: Number(port),
      useTls,
      wsBridgeUrl: wsBridgeUrl.trim() || 'ws://localhost:3099',
      activeProjectId: selectedProjectId || undefined,
    });

  const handleTestConnection = async () => {
    setTesting(true);
    setHealth(null);
    setProjectsError(null);
    setImportError(null);

    const cfg = buildDraftConfig('gns3');
    const result = await checkGns3Health(cfg);
    setHealth(result);

    if (result.ok) {
      const projRes = await fetchGns3Projects(cfg);
      if (projRes.ok) {
        setProjects(projRes.projects);
        if (
          projRes.projects.length > 0 &&
          !projRes.projects.some((p) => p.project_id === selectedProjectId)
        ) {
          setSelectedProjectId(projRes.projects[0].project_id);
        }
      } else {
        setProjects([]);
        setProjectsError(projRes.error ?? 'Failed to list GNS3 projects');
      }
    } else {
      setProjects([]);
    }

    setTesting(false);
  };

  const handleImportLive = async () => {
    if (!selectedProjectId) return;
    setImporting(true);
    setImportError(null);

    const cfg = buildDraftConfig('gns3');
    const result = await fetchGns3ProjectTopology(cfg, selectedProjectId);
    setImporting(false);

    if (!result.ok || !result.topology) {
      setImportError(result.error ?? 'Could not import GNS3 project topology.');
      return;
    }

    onImportTopology(result.topology, cfg);
    onClose();
  };

  const handleSwitchToSimulated = () => {
    const cfg = buildDraftConfig('simulated');
    onUseSimulated(cfg);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gns3-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400">
              <Plug className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="gns3-modal-title"
                className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
              >
                GNS3 Server & Console Bridge
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Connect to a local GNS3 lab or switch back to the simulated IOS-XE lab
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                GNS3 Host (localhost or RFC1918)
              </label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="localhost"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                API Port
              </label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="3080"
                min={1}
                max={65535}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                WebSocket Console Bridge URL
              </label>
              <input
                type="text"
                value={wsBridgeUrl}
                onChange={(e) => setWsBridgeUrl(e.target.value)}
                placeholder="ws://localhost:3099"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={useTls}
                onChange={(e) => setUseTls(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Use HTTPS</span>
            </label>
          </div>

          {/* Test Connection Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/50">
            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
              <Server className="h-4 w-4 text-zinc-400" />
              <span>Probe GNS3 REST API & load projects</span>
            </div>
            <button
              type="button"
              disabled={testing}
              onClick={handleTestConnection}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {testing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Testing...
                </>
              ) : (
                'Test Connection'
              )}
            </button>
          </div>

          {/* Health Result */}
          {health && (
            <div
              className={cn(
                'rounded-lg border p-3 text-xs',
                health.ok
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/25 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/25 dark:text-rose-300'
              )}
            >
              <div className="flex items-start gap-2">
                {health.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <div>
                  <p className="font-semibold">
                    {health.ok
                      ? `Connected to GNS3 Server${health.version ? ` v${health.version}` : ''}`
                      : 'GNS3 Connection Failed'}
                  </p>
                  <p className="mt-0.5 opacity-90">
                    {health.ok
                      ? `Host ${health.host}:${health.port} responded in ${health.latencyMs ?? 0}ms.`
                      : health.error || 'Ensure GNS3 server is running and reachable.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Project Selector */}
          {projects.length > 0 && (
            <div className="space-y-2 rounded-xl border border-zinc-200 p-3.5 dark:border-zinc-800">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                <FolderGit2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Select GNS3 Project ({projects.length} found)
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {projects.map((proj) => (
                  <option key={proj.project_id} value={proj.project_id}>
                    {proj.name} ({proj.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          {(projectsError || importError) && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/25 dark:text-rose-300">
              {importError || projectsError}
            </p>
          )}

          {/* Collapsible 2-Line Bridge Instructions */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setShowBridgeInstructions((prev) => !prev)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/50"
            >
              <span className="flex items-center gap-1.5">
                {showBridgeInstructions ? (
                  <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
                )}
                <Terminal className="h-3.5 w-3.5 text-zinc-400" />
                <span>Live Telnet Console Bridge Setup (2 lines)</span>
              </span>
            </button>
            {showBridgeInstructions && (
              <div className="border-t border-zinc-200 bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-300 dark:border-zinc-800 rounded-b-lg">
                <div># Run locally alongside GNS3 (zero npm dependencies):</div>
                <div>node bridge/gns3-console-bridge.mjs</div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-200 bg-zinc-50 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
          <button
            type="button"
            onClick={handleSwitchToSimulated}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <Cpu className="h-3.5 w-3.5" />
            Built-in Simulated Lab
          </button>

          <button
            type="button"
            disabled={!selectedProjectId || importing}
            onClick={handleImportLive}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {importing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Importing...
              </>
            ) : (
              'Import Live Topology'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
