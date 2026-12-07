'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Edge,
  type NodeMouseHandler,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Layers,
  Pause,
  Play,
  Plug,
  RotateCcw,
  Server,
} from 'lucide-react';
import type {
  EmulatorConnectionConfig,
  ProtocolLayer,
  TopologyGraph,
} from '@/types/topology';
import { useStudyStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { DeviceInspector } from './DeviceInspector';
import { DeviceNode, type DeviceFlowNode } from './DeviceNode';
import { Gns3ConnectModal } from './Gns3ConnectModal';

const nodeTypes = {
  device: DeviceNode,
};

const PROTOCOL_FILTERS: Array<'All' | ProtocolLayer> = [
  'All',
  'OSPF',
  'EIGRP',
  'BGP',
  'MPLS',
  'DMVPN',
  'VRF',
  'Security',
];

export interface LiveTopologyCanvasProps {
  topology: TopologyGraph;
  title?: string;
}

export function LiveTopologyCanvas({
  topology: initialTopology,
  title,
}: LiveTopologyCanvasProps) {
  const { emulatorConfig, setEmulatorConfig } = useStudyStore();

  const [activeTopology, setActiveTopology] =
    useState<TopologyGraph>(initialTopology);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialTopology.nodes[0]?.id ?? null
  );
  const [protocolFilter, setProtocolFilter] = useState<'All' | ProtocolLayer>(
    'All'
  );
  const [selectedFlowId, setSelectedFlowId] = useState<string>(
    initialTopology.dataFlows[0]?.id ?? ''
  );
  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [isPlayingFlow, setIsPlayingFlow] = useState(false);
  const [isGns3ModalOpen, setIsGns3ModalOpen] = useState(false);
  const [isZoomActive, setIsZoomActive] = useState(false);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync when caller switches topology preset
  useEffect(() => {
    setActiveTopology(initialTopology);
    setSelectedNodeId(initialTopology.nodes[0]?.id ?? null);
    setSelectedFlowId(initialTopology.dataFlows[0]?.id ?? '');
    setStepIndex(-1);
    setIsPlayingFlow(false);
    setProtocolFilter('All');
    setIsZoomActive(false);
  }, [initialTopology]);

  // Release scroll-zoom when clicking outside the topology or pressing Escape
  useEffect(() => {
    if (!isZoomActive) return;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (
        canvasContainerRef.current &&
        !canvasContainerRef.current.contains(e.target as Node)
      ) {
        setIsZoomActive(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsZoomActive(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isZoomActive]);

  const activeFlow = useMemo(
    () =>
      activeTopology.dataFlows.find((f) => f.id === selectedFlowId) ??
      activeTopology.dataFlows[0] ??
      null,
    [activeTopology.dataFlows, selectedFlowId]
  );

  const activeStep =
    activeFlow && stepIndex >= 0 && stepIndex < activeFlow.steps.length
      ? activeFlow.steps[stepIndex]
      : null;

  // Auto-advance Data-Flow Stepper when playing
  useEffect(() => {
    if (!isPlayingFlow || !activeFlow || activeFlow.steps.length === 0) return;

    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        const next = prev + 1;
        if (next >= activeFlow.steps.length) {
          setIsPlayingFlow(false);
          return activeFlow.steps.length - 1;
        }
        return next;
      });
    }, 2200);

    return () => window.clearInterval(timer);
  }, [isPlayingFlow, activeFlow]);

  const flowNodes = useMemo<DeviceFlowNode[]>(() => {
    return activeTopology.nodes.map((device) => {
      const matchesFilter =
        protocolFilter === 'All' ||
        device.activeProtocols.includes(protocolFilter);

      let flowRole: 'source' | 'target' | null = null;
      if (activeStep) {
        if (device.id === activeStep.fromNodeId) flowRole = 'source';
        else if (device.id === activeStep.toNodeId) flowRole = 'target';
      }

      return {
        id: device.id,
        type: 'device',
        position: device.position,
        data: {
          device,
          isSelected: device.id === selectedNodeId,
          flowRole,
          dimmed: !matchesFilter,
        },
      };
    });
  }, [activeTopology.nodes, protocolFilter, selectedNodeId, activeStep]);

  const flowEdges = useMemo<Edge[]>(() => {
    return activeTopology.links.map((link) => {
      const matchesFilter =
        protocolFilter === 'All' || link.protocols.includes(protocolFilter);

      const isActiveHop = Boolean(
        activeStep &&
          (link.id === activeStep.edgeId ||
            (link.source === activeStep.fromNodeId &&
              link.target === activeStep.toNodeId) ||
            (link.target === activeStep.fromNodeId &&
              link.source === activeStep.toNodeId))
      );

      const isReversed = Boolean(
        activeStep &&
          link.target === activeStep.fromNodeId &&
          link.source === activeStep.toNodeId
      );

      return {
        id: link.id,
        source: isReversed ? link.target : link.source,
        target: isReversed ? link.source : link.target,
        label: link.label || `${link.sourceInterface} ↔ ${link.targetInterface}`,
        animated: isActiveHop || Boolean(link.tunnelOverlay),
        style: isActiveHop
          ? {
              stroke: '#2563EB',
              strokeWidth: 3.5,
            }
          : {
              stroke: link.tunnelOverlay ? '#06B6D4' : '#64748B',
              strokeWidth: link.tunnelOverlay ? 2 : 1.75,
              strokeDasharray: link.tunnelOverlay ? '6 4' : undefined,
              opacity: matchesFilter ? 0.9 : 0.2,
            },
        labelStyle: {
          fontSize: 10,
          fontWeight: isActiveHop ? 700 : 500,
          fill: isActiveHop ? '#2563EB' : '#64748B',
        },
        labelBgStyle: {
          fill: 'rgba(255, 255, 255, 0.88)',
          fillOpacity: matchesFilter ? 0.9 : 0.3,
        },
        markerEnd: isActiveHop
          ? {
              type: MarkerType.ArrowClosed,
              color: '#2563EB',
            }
          : undefined,
      };
    });
  }, [activeTopology.links, protocolFilter, activeStep]);

  const selectedNode = useMemo(
    () => activeTopology.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeTopology.nodes, selectedNodeId]
  );

  const handleNodeClick: NodeMouseHandler<DeviceFlowNode> = (_event, node) => {
    setSelectedNodeId(node.id);
  };

  const handleStepPlayToggle = () => {
    if (!activeFlow || activeFlow.steps.length === 0) return;
    if (isPlayingFlow) {
      setIsPlayingFlow(false);
    } else {
      if (stepIndex < 0 || stepIndex >= activeFlow.steps.length - 1) {
        setStepIndex(0);
      }
      setIsPlayingFlow(true);
    }
  };

  const handleImportGns3 = (
    imported: TopologyGraph,
    updatedConfig: EmulatorConnectionConfig
  ) => {
    setEmulatorConfig(updatedConfig);
    setActiveTopology(imported);
    setSelectedNodeId(imported.nodes[0]?.id ?? null);
    setSelectedFlowId('');
    setStepIndex(-1);
    setIsPlayingFlow(false);
  };

  const handleSwitchSimulated = (updatedConfig: EmulatorConnectionConfig) => {
    setEmulatorConfig(updatedConfig);
    setActiveTopology(initialTopology);
    setSelectedNodeId(initialTopology.nodes[0]?.id ?? null);
    setSelectedFlowId(initialTopology.dataFlows[0]?.id ?? '');
    setStepIndex(-1);
    setIsPlayingFlow(false);
  };

  return (
    <div className="space-y-4">
      {/* Workbench Control Toolbar */}
      <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Source Status & Title */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
                activeTopology.source === 'gns3-live'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
              )}
            >
              {activeTopology.source === 'gns3-live' ? (
                <Server className="h-3.5 w-3.5" />
              ) : (
                <Cpu className="h-3.5 w-3.5" />
              )}
              {activeTopology.source === 'gns3-live'
                ? `Live GNS3: ${activeTopology.name}`
                : 'Simulated IOS-XE Lab'}
            </span>
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
              {title || activeTopology.name}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsGns3ModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-blue-500"
          >
            <Plug className="h-3.5 w-3.5" />
            Connect GNS3
          </button>
        </div>

        {/* Protocol Layer Filters + Data-Flow Stepper Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          {/* Protocol Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Layers className="h-3.5 w-3.5" />
              Layer:
            </span>
            {PROTOCOL_FILTERS.map((layer) => {
              const active = protocolFilter === layer;
              return (
                <button
                  key={layer}
                  type="button"
                  onClick={() => setProtocolFilter(layer)}
                  className={cn(
                    'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                    active
                      ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400'
                  )}
                >
                  {layer}
                </button>
              );
            })}
          </div>

          {/* Data-Flow Stepper Controls */}
          {activeTopology.dataFlows.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <select
                  aria-label="Select packet data flow"
                  value={activeFlow?.id ?? ''}
                  onChange={(e) => {
                    setSelectedFlowId(e.target.value);
                    setStepIndex(-1);
                    setIsPlayingFlow(false);
                  }}
                  className="max-w-[230px] rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                >
                  {activeTopology.dataFlows.map((flow) => (
                    <option key={flow.id} value={flow.id}>
                      {flow.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
                <button
                  type="button"
                  title="Previous hop"
                  disabled={!activeFlow || stepIndex <= 0}
                  onClick={() => {
                    setIsPlayingFlow(false);
                    setStepIndex((prev) => Math.max(0, prev - 1));
                  }}
                  className="rounded p-1 text-zinc-600 hover:bg-white disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleStepPlayToggle}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-blue-600 hover:bg-white dark:text-blue-400 dark:hover:bg-zinc-800"
                >
                  {isPlayingFlow ? (
                    <>
                      <Pause className="h-3 w-3" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      {stepIndex >= 0 ? 'Resume' : 'Trace Flow'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  title="Next hop"
                  disabled={
                    !activeFlow || stepIndex >= activeFlow.steps.length - 1
                  }
                  onClick={() => {
                    setIsPlayingFlow(false);
                    setStepIndex((prev) =>
                      Math.min((activeFlow?.steps.length ?? 1) - 1, prev + 1)
                    );
                  }}
                  className="rounded p-1 text-zinc-600 hover:bg-white disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                {stepIndex >= 0 && (
                  <button
                    type="button"
                    title="Reset flow trace"
                    onClick={() => {
                      setIsPlayingFlow(false);
                      setStepIndex(-1);
                    }}
                    className="rounded p-1 text-zinc-500 hover:bg-white dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Canvas + Side Inspector */}
      <div className="flex flex-col gap-4 lg:flex-row">
        <div
          ref={canvasContainerRef}
          onPointerDown={() => setIsZoomActive(true)}
          className={cn(
            'relative min-w-0 flex-1 overflow-hidden rounded-xl border bg-zinc-50 shadow-sm transition-[border-color,box-shadow] dark:bg-zinc-950',
            isZoomActive
              ? 'border-blue-400/80 ring-2 ring-blue-500/25 dark:border-blue-500/70 dark:ring-blue-400/25'
              : 'border-zinc-200 dark:border-zinc-800'
          )}
        >
          <div className="h-[600px] w-full">
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={nodeTypes}
              onNodeClick={handleNodeClick}
              fitView
              fitViewOptions={{ padding: 0.22 }}
              minZoom={0.4}
              maxZoom={1.7}
              zoomOnScroll={isZoomActive}
              zoomOnPinch={isZoomActive}
              preventScrolling={isZoomActive}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1.2}
                color="#94a3b8"
                className="opacity-35"
              />
              <Controls className="!border-zinc-200 !bg-white/90 !shadow-sm dark:!border-zinc-700 dark:!bg-zinc-900/90" />
              <MiniMap
                pannable
                zoomable={isZoomActive}
                className="!border !border-zinc-200 !bg-white/90 dark:!border-zinc-700 dark:!bg-zinc-900/90"
                nodeColor={(n) =>
                  n.id === selectedNodeId ? '#2563EB' : '#64748B'
                }
              />
            </ReactFlow>
          </div>

          {/* Overlay hint */}
          <div className="pointer-events-none absolute bottom-4 left-14 rounded-lg border border-zinc-200 bg-white/90 px-3 py-1.5 text-xs text-zinc-600 shadow-sm backdrop-blur-sm dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300">
            {isZoomActive
              ? 'Scroll zoom active (click outside or Esc to release)'
              : !selectedNode
                ? 'Click topology to enable scroll zoom · Click any node to open the IOS-XE CLI & RIB Inspector'
                : 'Click topology to enable scroll zoom'}
          </div>
        </div>

        {selectedNode && (
          <DeviceInspector
            node={selectedNode}
            topologySource={activeTopology.source}
            emulatorConfig={emulatorConfig}
            onClose={() => setSelectedNodeId(null)}
          />
        )}
      </div>

      {/* Active Data-Flow Packet Header Card */}
      {activeFlow && activeStep && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 shadow-sm dark:border-blue-900/60 dark:bg-blue-950/25">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-blue-600 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  Hop {activeStep.stepNumber} of {activeFlow.steps.length}
                </span>
                <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {activeStep.fromNodeId} → {activeStep.toNodeId}
                </span>
              </div>
              <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {activeStep.action}
              </h4>
              <p className="font-mono text-xs text-zinc-700 dark:text-zinc-300">
                {activeStep.packetSummary}
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(activeStep.headers).map(([headerKey, headerVal]) => (
              <div
                key={headerKey}
                className="rounded-lg border border-blue-200/80 bg-white/90 px-3 py-2 dark:border-blue-900/50 dark:bg-zinc-900/80"
              >
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  {headerKey}
                </span>
                <span className="mt-0.5 block font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
                  {headerVal}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GNS3 Connection Modal */}
      <Gns3ConnectModal
        isOpen={isGns3ModalOpen}
        initialConfig={emulatorConfig}
        onClose={() => setIsGns3ModalOpen(false)}
        onUseSimulated={handleSwitchSimulated}
        onImportTopology={handleImportGns3}
      />
    </div>
  );
}
