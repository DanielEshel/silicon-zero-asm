'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Cpu,
  Network,
  Server,
} from 'lucide-react';
import { SIMULATED_TOPOLOGIES } from '@/lib/emulator';
import { cn, getProtocolBadgeClasses } from '@/lib/utils';
import { LiveTopologyCanvas } from '@/components/topology/LiveTopologyCanvas';

export default function LabWorkbenchPage() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    SIMULATED_TOPOLOGIES[0]?.id ?? 'enarsi-l3-core'
  );

  const activeTopology = useMemo(
    () =>
      SIMULATED_TOPOLOGIES.find((topo) => topo.id === selectedPresetId) ??
      SIMULATED_TOPOLOGIES[0],
    [selectedPresetId]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <Network className="h-4 w-4" />
            <span>Interactive Lab & GNS3 Topology Workbench</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Live Network Topology & IOS-XE Inspector
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-zinc-500 dark:text-zinc-400">
            Switch between simulated CCNP ENARSI lab topologies or connect directly to your local GNS3 server and WebSocket Telnet console bridge. Trace hop-by-hop packet flows, inspect parsed IOS-XE configs, and query live RIBs.
          </p>
        </div>

        <Link
          href="/certs/ccnp-enarsi"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <span>ENARSI Curriculum</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Preset Switcher Cards */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SIMULATED_TOPOLOGIES.map((preset) => {
          const isSelected = preset.id === activeTopology.id;
          const uniqueProtocols = Array.from(
            new Set(preset.nodes.flatMap((n) => n.activeProtocols))
          ).slice(0, 4);

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSelectedPresetId(preset.id)}
              className={cn(
                'flex flex-col justify-between rounded-xl border p-4 text-left transition-all',
                isSelected
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700'
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    )}
                  >
                    <Cpu className="h-3 w-3" />
                    {preset.id}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {preset.nodes.length} nodes
                  </span>
                </div>
                <h2 className="mt-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {preset.name}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {preset.description}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
                <div className="flex flex-wrap gap-1">
                  {uniqueProtocols.map((proto) => (
                    <span
                      key={proto}
                      className={cn(
                        'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                        getProtocolBadgeClasses(proto)
                      )}
                    >
                      {proto}
                    </span>
                  ))}
                </div>
                {preset.dataFlows.length > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                    <Activity className="h-3 w-3 text-blue-500" />
                    {preset.dataFlows.length} flows
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Topology Description Strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
          <Server className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
          <span>{activeTopology.description}</span>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          Covers {activeTopology.topicIds.length} ENARSI subjects
        </span>
      </div>

      {/* Live Topology Canvas + Inspector + GNS3 Modal */}
      <LiveTopologyCanvas topology={activeTopology} />
    </div>
  );
}
