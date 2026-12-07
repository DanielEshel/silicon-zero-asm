'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  Copy,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  ListChecks,
  Lock,
  Maximize2,
  Monitor,
  Move,
  Network,
  RotateCcw,
  Server,
  Sparkles,
  Terminal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  LabBaseDevice,
  LabBaseLink,
  LabEncapsulationLayer,
  LabIntegrationModule,
  LabLinkOverlay,
  LabNodeOverlayBadge,
  LabOverlayTunnel,
  LabTopologyPlan,
  LabTopologyStepOverlay,
  LabTopologyZone,
  LabZoneColor,
} from '@/types/lab';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  LOGICAL_SCALE,
  MAX_ZOOM,
  MIN_ZOOM,
  VIRTUAL_H,
  VIRTUAL_W,
  buildIntegrationSteps,
  clamp,
  computeCumulativeState,
  computeDynamicStepLayout,
  computeLayoutGeometry,
  estimateTextWidth,
  truncateText,
  type CumulativeState,
  type PlannerStep,
} from '@/lib/topology-layout';

export interface LabTopologyPlannerProps {
  plan: LabTopologyPlan;
  activeIntegrations?: LabIntegrationModule[];
  coreStepInstructions?: string[];
}


const COLOR_STYLES: Record<
  LabZoneColor,
  {
    zoneFill: string;
    zoneStroke: string;
    zonePillBg: string;
    zonePillStroke: string;
    zonePillText: string;
    tunnelStroke: string;
    markerFill: string;
    linkStroke: string;
    svgBadgeBg: string;
    svgBadgeStroke: string;
    svgBadgeText: string;
    htmlPill: string;
  }
> = {
  emerald: {
    zoneFill: 'fill-emerald-500/[0.08] dark:fill-emerald-400/[0.11]',
    zoneStroke: 'stroke-emerald-500/60 dark:stroke-emerald-400/55',
    zonePillBg: 'fill-emerald-100/95 dark:fill-emerald-950/95',
    zonePillStroke: 'stroke-emerald-500/60 dark:stroke-emerald-400/60',
    zonePillText: 'fill-emerald-900 dark:fill-emerald-200',
    tunnelStroke: 'stroke-emerald-600 dark:stroke-emerald-400',
    markerFill: 'fill-emerald-600 dark:fill-emerald-400',
    linkStroke: 'stroke-emerald-500 dark:stroke-emerald-400',
    svgBadgeBg: 'fill-emerald-50 dark:fill-emerald-950',
    svgBadgeStroke: 'stroke-emerald-500/75 dark:stroke-emerald-400/70',
    svgBadgeText: 'fill-emerald-900 dark:fill-emerald-200',
    htmlPill:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  blue: {
    zoneFill: 'fill-blue-500/[0.08] dark:fill-blue-400/[0.11]',
    zoneStroke: 'stroke-blue-500/60 dark:stroke-blue-400/55',
    zonePillBg: 'fill-blue-100/95 dark:fill-blue-950/95',
    zonePillStroke: 'stroke-blue-500/60 dark:stroke-blue-400/60',
    zonePillText: 'fill-blue-900 dark:fill-blue-200',
    tunnelStroke: 'stroke-blue-600 dark:stroke-blue-400',
    markerFill: 'fill-blue-600 dark:fill-blue-400',
    linkStroke: 'stroke-blue-500 dark:stroke-blue-400',
    svgBadgeBg: 'fill-blue-50 dark:fill-blue-950',
    svgBadgeStroke: 'stroke-blue-500/75 dark:stroke-blue-400/70',
    svgBadgeText: 'fill-blue-900 dark:fill-blue-200',
    htmlPill:
      'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
  },
  amber: {
    zoneFill: 'fill-amber-500/[0.09] dark:fill-amber-400/[0.11]',
    zoneStroke: 'stroke-amber-500/65 dark:stroke-amber-400/55',
    zonePillBg: 'fill-amber-100/95 dark:fill-amber-950/95',
    zonePillStroke: 'stroke-amber-500/65 dark:stroke-amber-400/60',
    zonePillText: 'fill-amber-900 dark:fill-amber-200',
    tunnelStroke: 'stroke-amber-600 dark:stroke-amber-400',
    markerFill: 'fill-amber-600 dark:fill-amber-400',
    linkStroke: 'stroke-amber-500 dark:stroke-amber-400',
    svgBadgeBg: 'fill-amber-50 dark:fill-amber-950',
    svgBadgeStroke: 'stroke-amber-500/75 dark:stroke-amber-400/70',
    svgBadgeText: 'fill-amber-900 dark:fill-amber-200',
    htmlPill:
      'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  violet: {
    zoneFill: 'fill-violet-500/[0.08] dark:fill-violet-400/[0.12]',
    zoneStroke: 'stroke-violet-500/60 dark:stroke-violet-400/55',
    zonePillBg: 'fill-violet-100/95 dark:fill-violet-950/95',
    zonePillStroke: 'stroke-violet-500/60 dark:stroke-violet-400/60',
    zonePillText: 'fill-violet-900 dark:fill-violet-200',
    tunnelStroke: 'stroke-violet-600 dark:stroke-violet-400',
    markerFill: 'fill-violet-600 dark:fill-violet-400',
    linkStroke: 'stroke-violet-500 dark:stroke-violet-400',
    svgBadgeBg: 'fill-violet-50 dark:fill-violet-950',
    svgBadgeStroke: 'stroke-violet-500/75 dark:stroke-violet-400/70',
    svgBadgeText: 'fill-violet-900 dark:fill-violet-200',
    htmlPill:
      'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
  },
  cyan: {
    zoneFill: 'fill-cyan-500/[0.08] dark:fill-cyan-400/[0.11]',
    zoneStroke: 'stroke-cyan-500/60 dark:stroke-cyan-400/55',
    zonePillBg: 'fill-cyan-100/95 dark:fill-cyan-950/95',
    zonePillStroke: 'stroke-cyan-500/60 dark:stroke-cyan-400/60',
    zonePillText: 'fill-cyan-900 dark:fill-cyan-200',
    tunnelStroke: 'stroke-cyan-600 dark:stroke-cyan-400',
    markerFill: 'fill-cyan-600 dark:fill-cyan-400',
    linkStroke: 'stroke-cyan-500 dark:stroke-cyan-400',
    svgBadgeBg: 'fill-cyan-50 dark:fill-cyan-950',
    svgBadgeStroke: 'stroke-cyan-500/75 dark:stroke-cyan-400/70',
    svgBadgeText: 'fill-cyan-900 dark:fill-cyan-200',
    htmlPill:
      'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  rose: {
    zoneFill: 'fill-rose-500/[0.08] dark:fill-rose-400/[0.11]',
    zoneStroke: 'stroke-rose-500/60 dark:stroke-rose-400/55',
    zonePillBg: 'fill-rose-100/95 dark:fill-rose-950/95',
    zonePillStroke: 'stroke-rose-500/60 dark:stroke-rose-400/60',
    zonePillText: 'fill-rose-900 dark:fill-rose-200',
    tunnelStroke: 'stroke-rose-600 dark:stroke-rose-400',
    markerFill: 'fill-rose-600 dark:fill-rose-400',
    linkStroke: 'stroke-rose-500 dark:stroke-rose-400',
    svgBadgeBg: 'fill-rose-50 dark:fill-rose-950',
    svgBadgeStroke: 'stroke-rose-500/75 dark:stroke-rose-400/70',
    svgBadgeText: 'fill-rose-900 dark:fill-rose-200',
    htmlPill:
      'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  zinc: {
    zoneFill: 'fill-zinc-500/[0.08] dark:fill-zinc-400/[0.11]',
    zoneStroke: 'stroke-zinc-500/55 dark:stroke-zinc-400/50',
    zonePillBg: 'fill-zinc-200/95 dark:fill-zinc-800/95',
    zonePillStroke: 'stroke-zinc-400/70 dark:stroke-zinc-600/80',
    zonePillText: 'fill-zinc-900 dark:fill-zinc-100',
    tunnelStroke: 'stroke-zinc-600 dark:stroke-zinc-400',
    markerFill: 'fill-zinc-600 dark:fill-zinc-400',
    linkStroke: 'stroke-zinc-500 dark:stroke-zinc-400',
    svgBadgeBg: 'fill-zinc-100 dark:fill-zinc-800',
    svgBadgeStroke: 'stroke-zinc-400/75 dark:stroke-zinc-600/80',
    svgBadgeText: 'fill-zinc-900 dark:fill-zinc-100',
    htmlPill:
      'border-zinc-500/30 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
  },
};

const ALL_ZONE_COLORS: LabZoneColor[] = [
  'emerald',
  'blue',
  'amber',
  'violet',
  'cyan',
  'rose',
  'zinc',
];

function getNodeProtocolSvgTone(proto: string): {
  rectClass: string;
  textClass: string;
} {
  const upper = proto.toUpperCase();
  if (upper.includes('OSPF')) {
    return {
      rectClass:
        'fill-emerald-100 stroke-emerald-400 dark:fill-emerald-950 dark:stroke-emerald-600',
      textClass: 'fill-emerald-900 dark:fill-emerald-200',
    };
  }
  if (upper.includes('EIGRP')) {
    return {
      rectClass:
        'fill-amber-100 stroke-amber-400 dark:fill-amber-950 dark:stroke-amber-600',
      textClass: 'fill-amber-900 dark:fill-amber-200',
    };
  }
  if (upper.includes('BGP')) {
    return {
      rectClass:
        'fill-violet-100 stroke-violet-400 dark:fill-violet-950 dark:stroke-violet-600',
      textClass: 'fill-violet-900 dark:fill-violet-200',
    };
  }
  if (
    upper.includes('MPLS') ||
    upper.includes('LDP') ||
    upper.includes('DMVPN') ||
    upper.includes('NHRP')
  ) {
    return {
      rectClass:
        'fill-cyan-100 stroke-cyan-400 dark:fill-cyan-950 dark:stroke-cyan-600',
      textClass: 'fill-cyan-900 dark:fill-cyan-200',
    };
  }
  if (
    upper.includes('VRF') ||
    upper.includes('SEC') ||
    upper.includes('AAA') ||
    upper.includes('URPF') ||
    upper.includes('COPP') ||
    upper.includes('RA')
  ) {
    return {
      rectClass:
        'fill-rose-100 stroke-rose-400 dark:fill-rose-950 dark:stroke-rose-600',
      textClass: 'fill-rose-900 dark:fill-rose-200',
    };
  }
  return {
    rectClass:
      'fill-blue-100 stroke-blue-400 dark:fill-blue-950 dark:stroke-blue-600',
    textClass: 'fill-blue-900 dark:fill-blue-200',
  };
}


/**
 * Enterprise-grade network device icons (no home Wi-Fi antennas).
 */
function DeviceSvgIcon({
  deviceType,
  x,
  y,
  className,
}: {
  deviceType: LabBaseDevice['deviceType'];
  x: number;
  y: number;
  className?: string;
}) {
  if (deviceType === 'router') {
    return (
      <g transform={`translate(${x}, ${y})`} className={className}>
        <circle
          cx="9"
          cy="9"
          r="8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        {/* Four Cisco-style opposing directional routing arrows */}
        <path
          d="M9 2.5V6.8M9 2.5L7.3 4.2M9 2.5L10.7 4.2M9 15.5V11.2M9 15.5L7.3 13.8M9 15.5L10.7 13.8M2.5 9H6.8M2.5 9L4.2 7.3M2.5 9L4.2 10.7M15.5 9H11.2M15.5 9L13.8 7.3M15.5 9L13.8 10.7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (deviceType === 'l3-switch') {
    return (
      <g transform={`translate(${x}, ${y})`} className={className}>
        <rect
          x="1.5"
          y="2.5"
          width="15"
          height="13"
          rx="2.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M4.5 6.5H13.5M13.5 6.5L11.5 4.8M13.5 6.5L11.5 8.2M13.5 11.5H4.5M4.5 11.5L6.5 9.8M4.5 11.5L6.5 13.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (deviceType === 'firewall') {
    return (
      <g transform={`translate(${x}, ${y})`} className={className}>
        <rect
          x="1.5"
          y="3"
          width="15"
          height="12"
          rx="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M1.5 7H16.5M1.5 11H16.5M6.5 3V7M11.5 7V11M6.5 11V15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </g>
    );
  }

  const props = { x: x + 1, y: y + 1, width: 16, height: 16, className };
  switch (deviceType) {
    case 'server':
      return <Server {...props} />;
    case 'host':
      return <Monitor {...props} />;
    case 'cloud':
    default:
      return <Cloud {...props} />;
  }
}

interface TopologySvgCanvasProps {
  plan: LabTopologyPlan;
  stepDevices: LabBaseDevice[];
  visibleLinks: LabBaseLink[];
  canvasW: number;
  canvasH: number;
  cumulative: CumulativeState;
  selectedDeviceId: string | null;
  onSelectDevice: (deviceId: string) => void;
  onCopyIp: (key: string, text: string) => void;
  copiedKey: string | null;
  copiedValue: string | null;
  instanceKey: string;
}

function TopologySvgCanvas({
  plan,
  stepDevices,
  visibleLinks,
  canvasW,
  canvasH,
  cumulative,
  selectedDeviceId,
  onSelectDevice,
  onCopyIp,
  copiedKey,
  copiedValue,
  instanceKey,
}: TopologySvgCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isZoomActive, setIsZoomActive] = useState(false);

  const panStartRef = useRef<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);

  const clampPan = useCallback(
    (nextX: number, nextY: number, z: number) => {
      const vbW = canvasW / z;
      const vbH = canvasH / z;
      const minX = -vbW * 0.25;
      const maxX = canvasW - vbW * 0.75;
      const minY = -vbH * 0.25;
      const maxY = canvasH - vbH * 0.75;
      return {
        x: clamp(nextX, minX, maxX),
        y: clamp(nextY, minY, maxY),
      };
    },
    [canvasW, canvasH]
  );

  const applyZoom = useCallback(
    (nextZoomRaw: number, focalFractionX = 0.5, focalFractionY = 0.5) => {
      const nextZoom = clamp(Number(nextZoomRaw.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
      setZoom((prevZoom) => {
        const prevW = canvasW / prevZoom;
        const prevH = canvasH / prevZoom;
        const nextW = canvasW / nextZoom;
        const nextH = canvasH / nextZoom;
        setPan((prevPan) => {
          const focalX = prevPan.x + prevW * focalFractionX;
          const focalY = prevPan.y + prevH * focalFractionY;
          return clampPan(
            focalX - nextW * focalFractionX,
            focalY - nextH * focalFractionY,
            nextZoom
          );
        });
        return nextZoom;
      });
    },
    [clampPan, canvasW, canvasH]
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Reset zoom/pan when switching topics
  useEffect(() => {
    resetView();
    setIsZoomActive(false);
  }, [plan.topicId, resetView]);

  // Keep pan centered when canvas dimensions expand/contract dynamically
  useEffect(() => {
    if (zoom === 1) {
      setPan({ x: 0, y: 0 });
    } else {
      setPan((prev) => clampPan(prev.x, prev.y, zoom));
    }
  }, [canvasW, canvasH, zoom, clampPan]);

  // Release scroll-zoom when clicking outside the topology or pressing Escape
  useEffect(() => {
    if (!isZoomActive) return;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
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

  // Non-passive wheel listener so scrolling zooms smoothly only when the topology is pressed/active
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isZoomActive) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const fx = rect.width > 0 ? clamp((e.clientX - rect.left) / rect.width, 0, 1) : 0.5;
      const fy = rect.height > 0 ? clamp((e.clientY - rect.top) / rect.height, 0, 1) : 0.5;
      const deltaFactor = e.deltaY < 0 ? 1.14 : 0.88;
      applyZoom(zoom * deltaFactor, fx, fy);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [applyZoom, zoom, isZoomActive]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsZoomActive(true);
    // Don't start panning from zoom control buttons
    if ((e.target as HTMLElement).closest('button')) return;
    panStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = panStartRef.current;
    if (!state || !containerRef.current) return;
    const dxPx = e.clientX - state.clientX;
    const dyPx = e.clientY - state.clientY;
    if (Math.hypot(dxPx, dyPx) > 4) {
      state.moved = true;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const vbW = canvasW / zoom;
    const vbH = canvasH / zoom;
    const dxSvg = rect.width > 0 ? (dxPx * vbW) / rect.width : 0;
    const dySvg = rect.height > 0 ? (dyPx * vbH) / rect.height : 0;
    setPan(clampPan(state.panX - dxSvg, state.panY - dySvg, zoom));
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    // Keep moved flag slightly for click handlers, then clear
    window.setTimeout(() => {
      if (panStartRef.current) {
        panStartRef.current = null;
      }
    }, 20);
  };

  // Zooming in (>1x) inverse-damps pills for breathing room; zooming out (<1x)
  // shrinks IP & interface pills slightly so addresses don't crowd the topology.
  const labelScale = zoom > 1 ? 1 / Math.pow(zoom, 0.45) : 1;
  const ipLabelScale =
    zoom < 1 ? clamp(Math.pow(zoom, 0.85), 0.68, 1) : labelScale;

  // Layout geometry is solved once at canonical 100% scale so zooming never causes pills to jump
  const layoutGeometry = useMemo(
    () =>
      computeLayoutGeometry({
        devices: stepDevices,
        links: visibleLinks,
        cumulative,
        labelScale: 1,
        ipLabelScale: 1,
        canvasW,
        canvasH,
      }),
    [stepDevices, cumulative, visibleLinks, canvasW, canvasH]
  );

  const vbW = canvasW / zoom;
  const vbH = canvasH / zoom;
  const viewBoxStr = `${pan.x.toFixed(1)} ${pan.y.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className={cn(
        'relative overflow-hidden rounded-xl border bg-zinc-50/95 bg-dot-grid transition-[border-color,box-shadow] dark:bg-zinc-950/95',
        isZoomActive
          ? 'border-blue-400/80 ring-2 ring-blue-500/25 dark:border-blue-500/70 dark:ring-blue-400/25'
          : 'border-zinc-200 dark:border-zinc-800',
        isPanning ? 'cursor-grabbing' : 'cursor-grab'
      )}
      style={{ touchAction: isZoomActive ? 'none' : 'pan-y' }}
    >
      {/* Floating Pan / Zoom Controls */}
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-lg border border-zinc-200/90 bg-white/95 p-1 shadow-sm backdrop-blur-sm dark:border-zinc-700/90 dark:bg-zinc-900/95">
        <button
          type="button"
          onClick={() => applyZoom(zoom / 1.2)}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          title="Zoom out"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => applyZoom(zoom * 1.2)}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          title="Zoom in"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-zinc-200 dark:bg-zinc-700" />
        <button
          type="button"
          onClick={resetView}
          aria-label="Reset topology view"
          title="Reset zoom and center view"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <Maximize2 className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Copied IP Toast */}
      {copiedKey?.startsWith('svg-') && copiedValue && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-50/95 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700 shadow-sm backdrop-blur-sm dark:border-emerald-600/50 dark:bg-emerald-950/95 dark:text-emerald-300"
        >
          <Check className="h-3.5 w-3.5" />
          <span>Copied {copiedValue}</span>
        </div>
      )}

      {/* Pan/Zoom Hint Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-1.5 rounded-md border border-zinc-200/80 bg-white/90 px-2.5 py-1 text-[10px] font-medium text-zinc-500 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-400 sm:inline-flex">
        <Move className="h-3 w-3" />
        <span>
          {isZoomActive
            ? 'Scroll zoom active (click outside or Esc to release) · Drag to pan · Click a router to inspect'
            : 'Click topology to enable scroll zoom · Drag to pan · + / − to zoom · Click a router to inspect'}
        </span>
      </div>

      <svg
        viewBox={viewBoxStr}
        role="img"
        aria-label={`${plan.title} topology diagram`}
        className="h-[460px] w-full select-none sm:h-[520px]"
      >
        <defs>
          {ALL_ZONE_COLORS.map((color) => {
            const style = COLOR_STYLES[color];
            return (
              <React.Fragment key={color}>
                <marker
                  id={`${instanceKey}-arrow-end-${color}`}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" className={style.markerFill} />
                </marker>
                <marker
                  id={`${instanceKey}-arrow-start-${color}`}
                  viewBox="0 0 10 10"
                  refX="2"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto"
                >
                  <path d="M 10 1.5 L 1 5 L 10 8.5 z" className={style.markerFill} />
                </marker>
              </React.Fragment>
            );
          })}
        </defs>

        {/* Layer 1: Colored Shaded Zone Containers (Background Only — Labels Render in Layer 5) */}
        <g>
          {layoutGeometry.renderedZones.map(({ zone, bounds, isNew }) => {
            const style = COLOR_STYLES[zone.color] ?? COLOR_STYLES.blue;
            return (
              <g key={zone.id}>
                <title>
                  {`${zone.label}${zone.sublabel ? ` — ${zone.sublabel}` : ''}`}
                </title>
                <rect
                  x={bounds.x}
                  y={bounds.y}
                  width={bounds.width}
                  height={bounds.height}
                  rx={16}
                  strokeWidth={isNew ? 2.2 : 1.6}
                  strokeDasharray={zone.dashed ? '7 5' : undefined}
                  className={cn(style.zoneFill, style.zoneStroke)}
                />
              </g>
            );
          })}
        </g>

        {/* Layer 2: Physical Wires */}
        <g>
          {layoutGeometry.renderedLinks.map(
            ({ link, source, target, sx, sy, tx, ty, overlay }) => {
              const isNewLink =
                cumulative.newLinkIds.has(link.id) ||
                cumulative.newPhysicalLinkIds.has(link.id);
              const isHovered = hoveredLinkId === link.id;
              const overlayStyle = overlay
                ? COLOR_STYLES[overlay.color] ?? COLOR_STYLES.blue
                : null;

              return (
                <g
                  key={`wire-${link.id}`}
                  onMouseEnter={() => setHoveredLinkId(link.id)}
                  onMouseLeave={() => setHoveredLinkId(null)}
                >
                  <title>
                    {`${source.hostname} (${link.sourceIntf}${link.sourceIp ? ` ${link.sourceIp}` : ''}) ↔ ${target.hostname} (${link.targetIntf}${link.targetIp ? ` ${link.targetIp}` : ''}) • ${link.subnet}`}
                  </title>
                  <line
                    x1={sx}
                    y1={sy}
                    x2={tx}
                    y2={ty}
                    strokeWidth={16}
                    stroke="transparent"
                  />
                  {(isHovered || isNewLink) && (
                    <line
                      x1={sx}
                      y1={sy}
                      x2={tx}
                      y2={ty}
                      strokeWidth={7}
                      opacity={0.22}
                      strokeLinecap="round"
                      className={
                        overlayStyle
                          ? overlayStyle.linkStroke
                          : 'stroke-blue-500 dark:stroke-blue-400'
                      }
                    />
                  )}
                  <line
                    x1={sx}
                    y1={sy}
                    x2={tx}
                    y2={ty}
                    strokeWidth={overlay && overlay.highlight !== false ? 3 : 2.2}
                    strokeDasharray={
                      link.linkType === 'serial' ? '7 5' : undefined
                    }
                    className={cn(
                      'transition-colors',
                      overlayStyle && overlay?.highlight !== false
                        ? overlayStyle.linkStroke
                        : isHovered
                          ? 'stroke-blue-500 dark:stroke-blue-400'
                          : 'stroke-zinc-400 dark:stroke-zinc-600'
                    )}
                  />
                </g>
              );
            }
          )}
        </g>

        {/* Layer 3: Logical Tunnels, Encapsulation Sleeves & Control-Plane Arcs */}
        <g>
          {layoutGeometry.renderedTunnels.map(({ tunnel, pathD, isNew }) => {
            const style = COLOR_STYLES[tunnel.color] ?? COLOR_STYLES.blue;
            const stack =
              tunnel.encapsulationStack && tunnel.encapsulationStack.length >= 2
                ? tunnel.encapsulationStack
                : null;

            return (
              <g key={`arc-${tunnel.id}`}>
                <title>
                  {stack
                    ? `${tunnel.label} — Encapsulation (Outer → Inner): ${stack
                        .map((l) => `${l.name}${l.detail ? ` (${l.detail})` : ''}`)
                        .join(' ⊃ ')}`
                    : `${tunnel.label}${tunnel.sublabel ? ` (${tunnel.sublabel})` : ''}`}
                </title>
                {stack ? (
                  <>
                    {/* Concentric nested sleeves: outermost wrapper -> middle -> innermost service core */}
                    {stack.map((layer, lIdx) => {
                      const layerStyle =
                        COLOR_STYLES[layer.color] ?? COLOR_STYLES.blue;
                      const isInnermost = lIdx === stack.length - 1;
                      if (isInnermost) {
                        return (
                          <path
                            key={`${tunnel.id}-encap-${lIdx}`}
                            d={pathD}
                            fill="none"
                            strokeWidth={2.8}
                            className={layerStyle.tunnelStroke}
                            markerEnd={`url(#${instanceKey}-arrow-end-${layer.color})`}
                            markerStart={
                              tunnel.bidirectional
                                ? `url(#${instanceKey}-arrow-start-${layer.color})`
                                : undefined
                            }
                          />
                        );
                      }
                      const sleeveWidth = 6 + (stack.length - 1 - lIdx) * 7;
                      return (
                        <React.Fragment key={`${tunnel.id}-encap-${lIdx}`}>
                          <path
                            d={pathD}
                            fill="none"
                            strokeWidth={sleeveWidth}
                            opacity={lIdx === 0 ? (isNew ? 0.34 : 0.24) : 0.38}
                            strokeLinecap="round"
                            className={layerStyle.tunnelStroke}
                          />
                          <path
                            d={pathD}
                            fill="none"
                            strokeWidth={Math.max(4, sleeveWidth - 4)}
                            opacity={0.72}
                            strokeLinecap="round"
                            className="stroke-zinc-50 dark:stroke-zinc-950"
                          />
                        </React.Fragment>
                      );
                    })}
                  </>
                ) : (
                  <>
                    {isNew && (
                      <path
                        d={pathD}
                        fill="none"
                        strokeWidth={9}
                        opacity={0.22}
                        strokeLinecap="round"
                        className={style.tunnelStroke}
                      />
                    )}
                    {tunnel.style === 'double' ? (
                      <>
                        <path
                          d={pathD}
                          fill="none"
                          strokeWidth={5.5}
                          className={style.tunnelStroke}
                          markerEnd={`url(#${instanceKey}-arrow-end-${tunnel.color})`}
                          markerStart={
                            tunnel.bidirectional
                              ? `url(#${instanceKey}-arrow-start-${tunnel.color})`
                              : undefined
                          }
                        />
                        <path
                          d={pathD}
                          fill="none"
                          strokeWidth={2}
                          className="stroke-zinc-50 dark:stroke-zinc-950"
                        />
                      </>
                    ) : (
                      <path
                        d={pathD}
                        fill="none"
                        strokeWidth={2.6}
                        strokeDasharray={
                          tunnel.style === 'solid' ? undefined : '8 5'
                        }
                        className={style.tunnelStroke}
                        markerEnd={`url(#${instanceKey}-arrow-end-${tunnel.color})`}
                        markerStart={
                          tunnel.bidirectional
                            ? `url(#${instanceKey}-arrow-start-${tunnel.color})`
                            : undefined
                        }
                      />
                    )}
                  </>
                )}
              </g>
            );
          })}
        </g>

        {/* Layer 4: Interactive Enterprise Devices & Node Badges */}
        <g>
          {stepDevices.map((device) => {
            const isSelected = selectedDeviceId === device.id;
            const isAddedElement = Boolean(device.addedByIntegrationId);
            const isNewDevice = cumulative.newDeviceIds.has(device.id);
            const left = device.x - CARD_WIDTH / 2;
            const top = device.y - CARD_HEIGHT / 2;
            const activeProtocols = cumulative.protocolsByNode[device.id] ?? [];
            const badges = cumulative.nodeBadgesByNode[device.id] ?? [];

            const visibleProtocols = activeProtocols.slice(0, 3);
            const extraProtoCount = Math.max(0, activeProtocols.length - 3);

            return (
              <g
                key={device.id}
                onClick={() => {
                  if (panStartRef.current?.moved) return;
                  onSelectDevice(device.id);
                }}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${device.hostname} (${device.role})`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDevice(device.id);
                  }
                }}
              >
                <title>
                  {`${device.hostname} • ${device.role} (${device.platform})${device.loopbackIp ? ` • Lo0: ${device.loopbackIp}` : ''}${device.addedByBlueprintCode ? ` • Added by +${device.addedByBlueprintCode}` : ''}`}
                </title>

                {(isSelected || isNewDevice) && (
                  <rect
                    x={left - 5}
                    y={top - 5}
                    width={CARD_WIDTH + 10}
                    height={CARD_HEIGHT + 10}
                    rx={14}
                    strokeWidth={2.2}
                    className={
                      isSelected
                        ? 'fill-blue-500/10 stroke-blue-500 dark:fill-blue-400/15 dark:stroke-blue-400'
                        : 'fill-violet-500/10 stroke-violet-500/75 dark:fill-violet-400/15 dark:stroke-violet-400/75'
                    }
                  />
                )}

                <rect
                  x={left}
                  y={top}
                  width={CARD_WIDTH}
                  height={CARD_HEIGHT}
                  rx={11}
                  strokeWidth={isSelected || isNewDevice ? 2 : 1.5}
                  className={cn(
                    'transition-colors',
                    isSelected
                      ? 'fill-white stroke-blue-600 dark:fill-zinc-900 dark:stroke-blue-400'
                      : isAddedElement
                        ? 'fill-white stroke-violet-400 hover:stroke-violet-500 dark:fill-zinc-900 dark:stroke-violet-500/80 dark:hover:stroke-violet-400'
                        : 'fill-white stroke-zinc-300 hover:stroke-blue-500 dark:fill-zinc-900 dark:stroke-zinc-700 dark:hover:stroke-blue-400'
                  )}
                />

                {isAddedElement && (
                  <g pointerEvents="none">
                    <rect
                      x={left + CARD_WIDTH - 34}
                      y={top + 4}
                      width={29}
                      height={12}
                      rx={3.5}
                      className={
                        isNewDevice
                          ? 'fill-violet-600 dark:fill-violet-500'
                          : 'fill-violet-500/15 stroke-violet-400/70 dark:fill-violet-950 dark:stroke-violet-500/60'
                      }
                      strokeWidth={isNewDevice ? 0 : 0.8}
                    />
                    <text
                      x={left + CARD_WIDTH - 19.5}
                      y={top + 12.5}
                      textAnchor="middle"
                      fontSize={7.2}
                      fontFamily="ui-monospace, monospace"
                      fontWeight={700}
                      className={
                        isNewDevice
                          ? 'fill-white'
                          : 'fill-violet-700 dark:fill-violet-300'
                      }
                    >
                      {isNewDevice
                        ? 'NEW'
                        : `+${device.addedByBlueprintCode ?? 'EXT'}`}
                    </text>
                  </g>
                )}

                {/* Enterprise Icon Tile */}
                <rect
                  x={left + 10}
                  y={top + 9}
                  width={26}
                  height={26}
                  rx={7}
                  className={
                    isSelected
                      ? 'fill-blue-50 stroke-blue-400 dark:fill-blue-950 dark:stroke-blue-600'
                      : 'fill-zinc-100 stroke-zinc-300 dark:fill-zinc-800 dark:stroke-zinc-700'
                  }
                  strokeWidth={1}
                />
                <DeviceSvgIcon
                  deviceType={device.deviceType}
                  x={left + 14}
                  y={top + 13}
                  className={
                    isSelected
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-zinc-700 dark:text-zinc-200'
                  }
                />

                {/* Hostname & Loopback */}
                <text
                  x={left + 42}
                  y={top + 21}
                  fontSize={12}
                  fontWeight={700}
                  className="fill-zinc-900 dark:fill-zinc-100"
                >
                  {truncateText(device.hostname, 13)}
                </text>
                {device.loopbackIp ? (
                  <g
                    onClick={(e) => {
                      if (panStartRef.current?.moved) return;
                      e.stopPropagation();
                      onCopyIp(`svg-lo-${device.id}`, device.loopbackIp!);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        onCopyIp(`svg-lo-${device.id}`, device.loopbackIp!);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Copy loopback IP ${device.loopbackIp}`}
                    className="group cursor-pointer"
                  >
                    <title>{`Click to copy ${device.loopbackIp}`}</title>
                    <rect
                      x={left + 40}
                      y={top + 24}
                      width={CARD_WIDTH - 48}
                      height={14}
                      rx={3}
                      className={cn(
                        'transition-colors',
                        copiedKey === `svg-lo-${device.id}`
                          ? 'fill-emerald-500/15'
                          : 'fill-transparent group-hover:fill-blue-500/10'
                      )}
                    />
                    <text
                      x={left + 42}
                      y={top + 34}
                      fontSize={9.5}
                      fontFamily="ui-monospace, monospace"
                      className={cn(
                        'transition-colors',
                        copiedKey === `svg-lo-${device.id}`
                          ? 'fill-emerald-600 font-semibold dark:fill-emerald-400'
                          : 'fill-zinc-600 group-hover:fill-blue-600 dark:fill-zinc-400 dark:group-hover:fill-blue-400'
                      )}
                    >
                      {copiedKey === `svg-lo-${device.id}`
                        ? 'Copied!'
                        : truncateText(device.loopbackIp, 15)}
                    </text>
                  </g>
                ) : (
                  <text
                    x={left + 42}
                    y={top + 34}
                    fontSize={9.5}
                    fontFamily="ui-monospace, monospace"
                    className="fill-zinc-600 dark:fill-zinc-400"
                  >
                    {truncateText(device.role, 15)}
                  </text>
                )}

                {/* High-Contrast Readable Protocol Badges */}
                {visibleProtocols.length > 0 ? (
                  <g>
                    {visibleProtocols.map((proto, pIdx) => {
                      const pLabel = truncateText(proto, 6);
                      const pillW = Math.min(
                        41,
                        estimateTextWidth(pLabel, 5.2, 10)
                      );
                      const px = left + 10 + pIdx * 43;
                      const py = top + 42;
                      const tone = getNodeProtocolSvgTone(proto);
                      return (
                        <g key={`${device.id}-${proto}`}>
                          <rect
                            x={px}
                            y={py}
                            width={pillW}
                            height={17}
                            rx={4.5}
                            className={tone.rectClass}
                            strokeWidth={1}
                          />
                          <text
                            x={px + pillW / 2}
                            y={py + 11.5}
                            textAnchor="middle"
                            fontSize={8.8}
                            fontFamily="ui-monospace, monospace"
                            fontWeight={700}
                            className={tone.textClass}
                          >
                            {pLabel}
                          </text>
                        </g>
                      );
                    })}
                    {extraProtoCount > 0 && (
                      <text
                        x={left + CARD_WIDTH - 8}
                        y={top + 54}
                        textAnchor="end"
                        fontSize={8.5}
                        fontFamily="ui-monospace, monospace"
                        fontWeight={700}
                        className="fill-zinc-600 dark:fill-zinc-300"
                      >
                        +{extraProtoCount}
                      </text>
                    )}
                  </g>
                ) : (
                  <text
                    x={left + 10}
                    y={top + 54}
                    fontSize={9.2}
                    fontWeight={500}
                    className="fill-zinc-500 dark:fill-zinc-400"
                  >
                    {truncateText(device.role, 22)}
                  </text>
                )}

                {/* Node Feature Badges below card */}
                {badges.slice(0, 2).map((badge, bIdx) => {
                  const bStyle = COLOR_STYLES[badge.color] ?? COLOR_STYLES.blue;
                  const bLabel = truncateText(badge.label, 24);
                  const bWidth = estimateTextWidth(bLabel, 5.8, 16);
                  const bx = device.x - bWidth / 2;
                  const by = top + CARD_HEIGHT + 6 + bIdx * 20;
                  const isNewBadge = cumulative.newBadgeKeys.has(
                    `${device.id}::${badge.label}`
                  );

                  return (
                    <g key={`${device.id}-badge-${badge.label}`}>
                      <rect
                        x={bx}
                        y={by}
                        width={bWidth}
                        height={17}
                        rx={8}
                        strokeWidth={isNewBadge ? 1.5 : 1}
                        className={cn(bStyle.svgBadgeBg, bStyle.svgBadgeStroke)}
                      />
                      <text
                        x={device.x}
                        y={by + 11.5}
                        textAnchor="middle"
                        fontSize={9}
                        fontWeight={700}
                        className={bStyle.svgBadgeText}
                      >
                        {bLabel}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* Layer 5: Collision-Free Interface Pills, Subnet Pills, Protocol Badges & Tunnel Labels */}
        <g pointerEvents="none">
          {layoutGeometry.renderedLinks.map(
            ({
              link,
              subnetPos,
              overlayPos,
              overlay,
              srcIntfPos,
              dstIntfPos,
            }) => {
              const isHovered = hoveredLinkId === link.id;
              const overlayStyle = overlay
                ? COLOR_STYLES[overlay.color] ?? COLOR_STYLES.blue
                : null;

              const baseSubW = estimateTextWidth(link.subnet, 5.8, 14);
              const baseSrcW = estimateTextWidth(link.sourceIntf, 5.6, 12);
              const baseDstW = estimateTextWidth(link.targetIntf, 5.6, 12);

              return (
                <g key={`labels-${link.id}`}>
                  {/* Source Interface Pill */}
                  <g
                    transform={`translate(${srcIntfPos.cx.toFixed(1)}, ${srcIntfPos.cy.toFixed(1)}) scale(${ipLabelScale.toFixed(3)}) translate(${(-srcIntfPos.cx).toFixed(1)}, ${(-srcIntfPos.cy).toFixed(1)})`}
                  >
                    <rect
                      x={srcIntfPos.cx - baseSrcW / 2}
                      y={srcIntfPos.cy - 8.5}
                      width={baseSrcW}
                      height={17}
                      rx={4.5}
                      className="fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700"
                      strokeWidth={1}
                    />
                    <text
                      x={srcIntfPos.cx}
                      y={srcIntfPos.cy + 3.5}
                      textAnchor="middle"
                      fontSize={9.2}
                      fontFamily="ui-monospace, monospace"
                      fontWeight={600}
                      className="fill-zinc-800 dark:fill-zinc-200"
                    >
                      {link.sourceIntf}
                    </text>
                  </g>

                  {/* Target Interface Pill */}
                  <g
                    transform={`translate(${dstIntfPos.cx.toFixed(1)}, ${dstIntfPos.cy.toFixed(1)}) scale(${ipLabelScale.toFixed(3)}) translate(${(-dstIntfPos.cx).toFixed(1)}, ${(-dstIntfPos.cy).toFixed(1)})`}
                  >
                    <rect
                      x={dstIntfPos.cx - baseDstW / 2}
                      y={dstIntfPos.cy - 8.5}
                      width={baseDstW}
                      height={17}
                      rx={4.5}
                      className="fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700"
                      strokeWidth={1}
                    />
                    <text
                      x={dstIntfPos.cx}
                      y={dstIntfPos.cy + 3.5}
                      textAnchor="middle"
                      fontSize={9.2}
                      fontFamily="ui-monospace, monospace"
                      fontWeight={600}
                      className="fill-zinc-800 dark:fill-zinc-200"
                    >
                      {link.targetIntf}
                    </text>
                  </g>

                  {/* Midpoint Subnet Pill */}
                  <g
                    transform={`translate(${subnetPos.cx.toFixed(1)}, ${subnetPos.cy.toFixed(1)}) scale(${ipLabelScale.toFixed(3)}) translate(${(-subnetPos.cx).toFixed(1)}, ${(-subnetPos.cy).toFixed(1)})`}
                    pointerEvents="auto"
                    onClick={(e) => {
                      if (panStartRef.current?.moved) return;
                      e.stopPropagation();
                      onCopyIp(`svg-subnet-${link.id}`, link.subnet);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        onCopyIp(`svg-subnet-${link.id}`, link.subnet);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Copy subnet ${link.subnet}`}
                    className="group cursor-pointer"
                  >
                    <title>{`Click to copy ${link.subnet}`}</title>
                    <rect
                      x={subnetPos.cx - baseSubW / 2}
                      y={subnetPos.cy - 9.5}
                      width={baseSubW}
                      height={19}
                      rx={5}
                      strokeWidth={1}
                      className={cn(
                        'transition-colors',
                        copiedKey === `svg-subnet-${link.id}`
                          ? 'fill-emerald-50 stroke-emerald-500 dark:fill-emerald-950 dark:stroke-emerald-400'
                          : isHovered
                            ? 'fill-blue-50 stroke-blue-400 dark:fill-blue-950 dark:stroke-blue-500'
                            : 'fill-white stroke-zinc-300 group-hover:fill-blue-50 group-hover:stroke-blue-400 dark:fill-zinc-900 dark:stroke-zinc-700 dark:group-hover:fill-blue-950 dark:group-hover:stroke-blue-500'
                      )}
                    />
                    <text
                      x={subnetPos.cx}
                      y={subnetPos.cy + 3.5}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontFamily="ui-monospace, monospace"
                      fontWeight={600}
                      className={cn(
                        'transition-colors',
                        copiedKey === `svg-subnet-${link.id}`
                          ? 'fill-emerald-700 dark:fill-emerald-300'
                          : 'fill-zinc-800 group-hover:fill-blue-700 dark:fill-zinc-100 dark:group-hover:fill-blue-300'
                      )}
                    >
                      {copiedKey === `svg-subnet-${link.id}`
                        ? 'Copied!'
                        : link.subnet}
                    </text>
                  </g>

                  {/* Link Protocol Overlay Pill */}
                  {overlay && overlayPos && (
                    <g
                      transform={`translate(${overlayPos.cx.toFixed(1)}, ${overlayPos.cy.toFixed(1)}) scale(${labelScale.toFixed(3)}) translate(${(-overlayPos.cx).toFixed(1)}, ${(-overlayPos.cy).toFixed(1)})`}
                    >
                      <rect
                        x={
                          overlayPos.cx -
                          estimateTextWidth(overlay.protocolBadge, 5.6, 14) / 2
                        }
                        y={overlayPos.cy - 8.5}
                        width={estimateTextWidth(overlay.protocolBadge, 5.6, 14)}
                        height={17}
                        rx={4.5}
                        strokeWidth={1}
                        className={cn(
                          overlayStyle?.svgBadgeBg,
                          overlayStyle?.svgBadgeStroke
                        )}
                      />
                      <text
                        x={overlayPos.cx}
                        y={overlayPos.cy + 3.2}
                        textAnchor="middle"
                        fontSize={9}
                        fontWeight={700}
                        className={overlayStyle?.svgBadgeText}
                      >
                        {overlay.protocolBadge}
                      </text>
                    </g>
                  )}
                </g>
              );
            }
          )}

          {layoutGeometry.renderedTunnels.map(
            ({
              tunnel,
              isNew,
              pillText,
              basePillW,
              basePillH,
              stackChips,
              pillCx,
              pillCy,
            }) => {
              const style = COLOR_STYLES[tunnel.color] ?? COLOR_STYLES.blue;

              if (stackChips && stackChips.length >= 2) {
                const startX = pillCx - basePillW / 2;
                let cursorX = startX + 8;

                return (
                  <g
                    key={`tunnel-lbl-${tunnel.id}`}
                    transform={`translate(${pillCx.toFixed(1)}, ${pillCy.toFixed(1)}) scale(${labelScale.toFixed(3)}) translate(${(-pillCx).toFixed(1)}, ${(-pillCy).toFixed(1)})`}
                  >
                    <rect
                      x={startX}
                      y={pillCy - basePillH / 2}
                      width={basePillW}
                      height={basePillH}
                      rx={11}
                      strokeWidth={1.5}
                      className={cn(style.svgBadgeBg, style.svgBadgeStroke)}
                    />
                    {stackChips.map((chip, cIdx) => {
                      const chipX = cursorX;
                      cursorX += chip.w + 14;
                      const chipStyle =
                        COLOR_STYLES[chip.layer.color] ?? COLOR_STYLES.blue;
                      return (
                        <React.Fragment key={`${tunnel.id}-chip-${cIdx}`}>
                          <rect
                            x={chipX}
                            y={pillCy - 8.5}
                            width={chip.w}
                            height={17}
                            rx={6}
                            strokeWidth={1}
                            className={cn(
                              chipStyle.zonePillBg,
                              chipStyle.zonePillStroke
                            )}
                          />
                          <text
                            x={chipX + chip.w / 2}
                            y={pillCy + 3}
                            textAnchor="middle"
                            fontSize={8.8}
                            fontWeight={700}
                            className={chipStyle.zonePillText}
                          >
                            {chip.label}
                          </text>
                          {cIdx < stackChips.length - 1 && (
                            <text
                              x={chipX + chip.w + 7}
                              y={pillCy + 3.5}
                              textAnchor="middle"
                              fontSize={10}
                              fontWeight={700}
                              className="fill-zinc-500 dark:fill-zinc-400"
                            >
                              ⊃
                            </text>
                          )}
                        </React.Fragment>
                      );
                    })}
                    {isNew && (
                      <g>
                        <rect
                          x={startX + basePillW - 32}
                          y={pillCy - 7}
                          width={26}
                          height={14}
                          rx={4}
                          className="fill-blue-600 dark:fill-blue-500"
                        />
                        <text
                          x={startX + basePillW - 19}
                          y={pillCy + 3}
                          textAnchor="middle"
                          fontSize={7.8}
                          fontWeight={700}
                          className="fill-white"
                        >
                          NEW
                        </text>
                      </g>
                    )}
                  </g>
                );
              }

              return (
                <g
                  key={`tunnel-lbl-${tunnel.id}`}
                  transform={`translate(${pillCx.toFixed(1)}, ${pillCy.toFixed(1)}) scale(${labelScale.toFixed(3)}) translate(${(-pillCx).toFixed(1)}, ${(-pillCy).toFixed(1)})`}
                >
                  <rect
                    x={pillCx - basePillW / 2}
                    y={pillCy - 11}
                    width={basePillW}
                    height={22}
                    rx={10}
                    strokeWidth={1.3}
                    className={cn(style.svgBadgeBg, style.svgBadgeStroke)}
                  />
                  <text
                    x={pillCx - (isNew ? 16 : 0)}
                    y={pillCy + 3.5}
                    textAnchor="middle"
                    fontSize={9.8}
                    fontWeight={700}
                    className={style.svgBadgeText}
                  >
                    {pillText}
                  </text>
                  {isNew && (
                    <g>
                      <rect
                        x={pillCx + basePillW / 2 - 31}
                        y={pillCy - 7}
                        width={26}
                        height={14}
                        rx={4}
                        className="fill-blue-600 dark:fill-blue-500"
                      />
                      <text
                        x={pillCx + basePillW / 2 - 18}
                        y={pillCy + 3}
                        textAnchor="middle"
                        fontSize={7.8}
                        fontWeight={700}
                        className="fill-white"
                      >
                        NEW
                      </text>
                    </g>
                  )}
                </g>
              );
            }
          )}
          {/* Zone Label Pills (Topmost Foreground Layer — Never Hidden Behind Devices or Links) */}
          {layoutGeometry.renderedZones.map(
            ({
              zone,
              isNew,
              twoLines,
              pillTextLine1,
              pillTextLine2,
              pillX,
              pillY,
              pillWidth,
              pillHeight,
            }) => {
              const style = COLOR_STYLES[zone.color] ?? COLOR_STYLES.blue;
              return (
                <g key={`zone-pill-${zone.id}`}>
                  <title>
                    {`${zone.label}${zone.sublabel ? ` — ${zone.sublabel}` : ''}`}
                  </title>
                  <rect
                    x={pillX}
                    y={pillY}
                    width={pillWidth}
                    height={pillHeight}
                    rx={7}
                    strokeWidth={1.2}
                    className={cn(style.zonePillBg, style.zonePillStroke)}
                  />
                  <text
                    x={pillX + 10}
                    y={pillY + (twoLines ? 13 : 15)}
                    fontSize={11}
                    fontWeight={700}
                    className={style.zonePillText}
                  >
                    {pillTextLine1}
                  </text>
                  {pillTextLine2 && (
                    <text
                      x={pillX + 10}
                      y={pillY + 25.5}
                      fontSize={9.6}
                      fontWeight={500}
                      opacity={0.85}
                      className={style.zonePillText}
                    >
                      {pillTextLine2}
                    </text>
                  )}
                  {isNew && (
                    <g>
                      <rect
                        x={pillX + pillWidth - 33}
                        y={pillY + (twoLines ? 4 : 3.5)}
                        width={27}
                        height={15}
                        rx={4}
                        className="fill-blue-600 dark:fill-blue-500"
                      />
                      <text
                        x={pillX + pillWidth - 19.5}
                        y={pillY + (twoLines ? 14 : 13.5)}
                        textAnchor="middle"
                        fontSize={8.2}
                        fontWeight={700}
                        className="fill-white"
                      >
                        NEW
                      </text>
                    </g>
                  )}
                </g>
              );
            }
          )}
        </g>
      </svg>
    </div>
  );
}

function EncapsulationNestBox({
  layers,
  depth = 0,
}: {
  layers: LabEncapsulationLayer[];
  depth?: number;
}) {
  const layer = layers[depth];
  if (!layer) return null;
  const style = COLOR_STYLES[layer.color] ?? COLOR_STYLES.blue;
  const isInnermost = depth === layers.length - 1;
  const roleLabel =
    depth === 0 ? 'OUTER' : isInnermost ? 'INNER TUNNEL' : `LAYER ${depth + 1}`;

  return (
    <div
      className={cn(
        'rounded-lg border px-2.5 py-2 transition-colors',
        style.htmlPill,
        depth > 0 && 'mt-1.5 bg-white/85 dark:bg-zinc-950/75'
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="rounded bg-black/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider dark:bg-white/10">
          {roleLabel}
        </span>
        <span className="font-semibold">{layer.name}</span>
        {layer.detail && (
          <span className="font-mono text-[10px] opacity-80">
            · {layer.detail}
          </span>
        )}
      </div>
      {!isInnermost && (
        <EncapsulationNestBox layers={layers} depth={depth + 1} />
      )}
    </div>
  );
}

export function LabTopologyPlanner({
  plan,
  activeIntegrations = [],
  coreStepInstructions = [],
}: LabTopologyPlannerProps) {
  const stepFormRef = useRef<HTMLDivElement | null>(null);

  const scaledDevices = useMemo(
    () =>
      plan.devices.map((d) => ({
        ...d,
        x: Math.round(d.x * LOGICAL_SCALE),
        y: Math.round(d.y * LOGICAL_SCALE),
      })),
    [plan.devices]
  );

  const integrationSteps = useMemo(
    () => buildIntegrationSteps(plan, activeIntegrations),
    [plan, activeIntegrations]
  );

  const allSteps: PlannerStep[] = useMemo(
    () => [...plan.steps, ...integrationSteps],
    [plan.steps, integrationSteps]
  );

  const totalSteps = allSteps.reduce(
    (max, s) => Math.max(max, s.stepNumber),
    0
  );

  const [currentStep, setCurrentStep] = useState<number>(() =>
    plan.steps.length > 0 ? 1 : 0
  );
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(
    plan.devices[0]?.id ?? null
  );
  const [showAddressingMatrix, setShowAddressingMatrix] = useState(false);
  const [checkedVerifications, setCheckedVerifications] = useState<
    Record<string, boolean>
  >({});
  const [isStepSolutionRevealed, setIsStepSolutionRevealed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedDeviceId(plan.devices[0]?.id ?? null);
    setCurrentStep(plan.steps.length > 0 ? 1 : 0);
    setIsStepSolutionRevealed(false);
  }, [plan.topicId, plan.devices, plan.steps.length]);

  useEffect(() => {
    setCurrentStep((prev) => Math.min(prev, totalSteps));
  }, [totalSteps]);

  // Auto-hide every router's CLI solution window whenever moving to a different step
  useEffect(() => {
    setIsStepSolutionRevealed(false);
  }, [currentStep]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const ladderState = useMemo(
    () => computeCumulativeState(allSteps, currentStep),
    [allSteps, currentStep]
  );

  const dynamicLayout = useMemo(
    () => computeDynamicStepLayout(scaledDevices, plan.links, ladderState),
    [scaledDevices, plan.links, ladderState]
  );

  const visibleDevices = useMemo(() => {
    const baseWithAddedIntfs = plan.devices.map((dev) => {
      const extraIntfs = ladderState.addedInterfacesByNode[dev.id];
      if (!extraIntfs || extraIntfs.length === 0) return dev;
      return {
        ...dev,
        interfaces: [...dev.interfaces, ...extraIntfs],
      };
    });
    return [...baseWithAddedIntfs, ...ladderState.addedDevices];
  }, [plan.devices, ladderState.addedInterfacesByNode, ladderState.addedDevices]);

  const allLabLinks = useMemo(() => {
    const addedFromSteps = integrationSteps.flatMap((s) => s.addedLinks ?? []);
    return [...plan.links, ...addedFromSteps];
  }, [plan.links, integrationSteps]);

  const allLabDeviceMap = useMemo(() => {
    const map = new Map<string, LabBaseDevice>();
    for (const d of plan.devices) map.set(d.id, d);
    for (const step of integrationSteps) {
      for (const d of step.addedDevices ?? []) {
        map.set(d.id, d);
      }
    }
    return map;
  }, [plan.devices, integrationSteps]);

  const selectedDevice = useMemo(
    () =>
      visibleDevices.find((d) => d.id === selectedDeviceId) ??
      visibleDevices[0] ??
      null,
    [visibleDevices, selectedDeviceId]
  );

  const activeStepMeta = useMemo(
    () => allSteps.find((s) => s.stepNumber === currentStep) ?? null,
    [allSteps, currentStep]
  );

  const activeStepInstruction = useMemo(() => {
    if (currentStep === 0) {
      return 'Provision physical interfaces, Loopbacks, and point-to-point IPv4/IPv6 addressing across all devices before configuring dynamic routing or overlays.';
    }
    if (!activeStepMeta) return undefined;
    if (activeStepMeta.isIntegration && activeStepMeta.integrationModule) {
      return `${activeStepMeta.integrationModule.summary} ${activeStepMeta.integrationModule.topologyImpact}`;
    }
    const coreIdx = plan.steps.findIndex((s) => s.stepNumber === currentStep);
    if (coreIdx >= 0 && coreStepInstructions[coreIdx]) {
      return coreStepInstructions[coreIdx];
    }
    return activeStepMeta.goalSummary;
  }, [currentStep, activeStepMeta, plan.steps, coreStepInstructions]);

  const verificationItems = useMemo(() => {
    if (currentStep === 0) {
      return plan.links.map((link, idx) => {
        const src = plan.devices.find((d) => d.id === link.source);
        const dst = plan.devices.find((d) => d.id === link.target);
        return {
          key: `${plan.topicId}-s0-v${idx}`,
          stepNumber: 0,
          stepTitle: 'Base Network',
          device: src?.hostname ?? link.source,
          command: link.targetIp
            ? `ping ${link.targetIp}`
            : `show ip interface brief (${link.sourceIntf})`,
          expected: `${link.sourceIntf} ↔ ${dst?.hostname ?? link.target} ${link.targetIntf} (${link.subnet}) reachable (!!!!!)`,
        };
      });
    }
    const step = allSteps.find((s) => s.stepNumber === currentStep);
    if (!step) return [];
    return step.verificationChecklist.map((item, idx) => ({
      key: `${plan.topicId}-s${step.stepNumber}-v${idx}`,
      stepNumber: step.stepNumber,
      stepTitle: step.title,
      ...item,
    }));
  }, [allSteps, currentStep, plan.topicId, plan.links, plan.devices]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setCopiedValue(text);
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopiedKey(null);
        setCopiedValue(null);
        copyTimeoutRef.current = null;
      }, 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const toggleVerificationCheck = (key: string) => {
    setCheckedVerifications((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const toggleStepSolution = () => {
    setIsStepSolutionRevealed((prev) => !prev);
  };

  const goToStep = (nextStep: number, scrollToForm = false) => {
    const clamped = clamp(nextStep, 0, totalSteps);
    setIsStepSolutionRevealed(false);
    setCurrentStep(clamped);
    if (scrollToForm && stepFormRef.current) {
      stepFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const deviceMap = useMemo(() => {
    const map = new Map<string, LabBaseDevice>();
    for (const d of visibleDevices) map.set(d.id, d);
    return map;
  }, [visibleDevices]);

  const selectedDeviceDeltas = selectedDevice
    ? ladderState.configDeltasByNode[selectedDevice.id] ?? []
    : [];

  const selectedDeviceProtocols = selectedDevice
    ? ladderState.protocolsByNode[selectedDevice.id] ?? []
    : [];

  // Full cumulative CLI configuration for the selected router up through currentStep
  const fullDeviceCliText = useMemo(() => {
    if (!selectedDevice) return '';
    const lines: string[] = [
      `! =========================================================`,
      `! ${selectedDevice.hostname} — Full Device Config (Through Step ${currentStep})`,
      `! =========================================================`,
      ...selectedDevice.baseConfig,
    ];
    for (const delta of selectedDeviceDeltas) {
      lines.push(
        '!',
        `! --- Step ${delta.stepNumber}: ${delta.stepTitle} ---`,
        ...delta.commands
      );
    }
    lines.push('!', 'end');
    return lines.join('\n');
  }, [selectedDevice, selectedDeviceDeltas, currentStep]);

  const updatedInCurrentStepSet = useMemo(() => {
    if (!activeStepMeta) return new Set<string>();
    const ids = new Set<string>(Object.keys(activeStepMeta.configDeltaByNode));
    for (const b of activeStepMeta.nodeBadges ?? []) {
      ids.add(b.nodeId);
    }
    for (const d of activeStepMeta.addedDevices ?? []) {
      ids.add(d.id);
    }
    return ids;
  }, [activeStepMeta]);

  const stepChecksCompleted = verificationItems.filter((item) =>
    Boolean(checkedVerifications[item.key])
  ).length;

  const isSelectedDeviceRevealed = Boolean(selectedDevice && isStepSolutionRevealed);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/75 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-600/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              <Network className="h-3.5 w-3.5" />
              Interactive Step-Ladder Topology
            </span>
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              {visibleDevices.length} Devices
              {ladderState.addedDevices.length > 0
                ? ` (+${ladderState.addedDevices.length} added)`
                : ''}{' '}
              · {dynamicLayout.links.length} Links · {totalSteps} Steps
            </span>
            {activeIntegrations.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                <Sparkles className="h-3 w-3" />+{activeIntegrations.length}{' '}
                Cumulative Overlay{activeIntegrations.length === 1 ? '' : 's'}
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {plan.title}
          </h2>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {currentStep === 0
              ? plan.baseSummary
              : activeStepMeta?.goalSummary ?? plan.goalSummary}
          </p>
        </div>

        {/* Step Ladder Quick Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => goToStep(0)}
            disabled={currentStep === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Base (Step 0)
          </button>
          <button
            type="button"
            onClick={() => goToStep(currentStep - 1)}
            disabled={currentStep <= 0}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => goToStep(currentStep + 1)}
            disabled={currentStep >= totalSteps}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            Next Step
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => goToStep(totalSteps)}
            disabled={currentStep === totalSteps}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40 dark:border-emerald-700 dark:text-emerald-300"
          >
            <GitBranch className="h-3.5 w-3.5" />
            Goal (Step {totalSteps})
          </button>
        </div>
      </div>

      {/* Always-Displayed Step Ladder Rungs */}
      <div className="mt-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-zinc-700 dark:text-zinc-200">
            <span>
              Step {currentStep} of {totalSteps}:
            </span>
            <span className="text-blue-700 dark:text-blue-300">
              {currentStep === 0
                ? 'Base Physical & IP Connectivity'
                : activeStepMeta?.title}
            </span>
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Click any rung to build the network topology step-by-step
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => goToStep(0)}
            className={cn(
              'flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all',
              currentStep === 0
                ? 'border-blue-600 bg-blue-50/80 ring-1 ring-blue-500/30 dark:border-blue-500 dark:bg-blue-950/35'
                : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700'
            )}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
                Step 0 · Base
              </span>
              <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                L1/L2 + IP
              </span>
            </div>
            <span className="mt-1 block line-clamp-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Base Network
            </span>
          </button>

          {allSteps.map((step) => {
            const isActive = currentStep === step.stepNumber;
            const isApplied = currentStep >= step.stepNumber;
            const zoneCount = step.zones?.length ?? 0;
            const tunnelCount = step.tunnels?.length ?? 0;
            const badgeCount = step.nodeBadges?.length ?? 0;
            const linkCount = step.linkOverlays?.length ?? 0;
            const addedDevCount = step.addedDevices?.length ?? 0;
            const addedLinkCount = step.addedLinks?.length ?? 0;

            return (
              <button
                key={step.stepNumber}
                type="button"
                onClick={() => goToStep(step.stepNumber)}
                className={cn(
                  'flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all',
                  isActive
                    ? step.isIntegration
                      ? 'border-violet-600 bg-violet-50/80 ring-1 ring-violet-500/30 dark:border-violet-500 dark:bg-violet-950/35'
                      : 'border-blue-600 bg-blue-50/80 ring-1 ring-blue-500/30 dark:border-blue-500 dark:bg-blue-950/35'
                    : isApplied
                      ? 'border-emerald-300/80 bg-emerald-50/40 hover:border-emerald-400 dark:border-emerald-900/60 dark:bg-emerald-950/15'
                      : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700'
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span
                    className={cn(
                      'font-mono text-[10px] font-bold uppercase',
                      step.isIntegration
                        ? 'text-violet-700 dark:text-violet-300'
                        : isActive
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-zinc-500 dark:text-zinc-400'
                    )}
                  >
                    Step {step.stepNumber}
                    {step.isIntegration ? ' · Layer' : ''}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {addedDevCount > 0 && (
                      <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-violet-700 dark:text-violet-300">
                        +{addedDevCount} Node{addedDevCount === 1 ? '' : 's'}
                      </span>
                    )}
                    {addedLinkCount > 0 && (
                      <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-700 dark:text-cyan-300">
                        +{addedLinkCount} Link{addedLinkCount === 1 ? '' : 's'}
                      </span>
                    )}
                    {zoneCount > 0 && (
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-700 dark:text-emerald-300">
                        +{zoneCount} Zone{zoneCount === 1 ? '' : 's'}
                      </span>
                    )}
                    {tunnelCount > 0 && (
                      <span className="rounded bg-blue-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-blue-700 dark:text-blue-300">
                        +{tunnelCount} Tunnel{tunnelCount === 1 ? '' : 's'}
                      </span>
                    )}
                    {badgeCount > 0 && addedDevCount === 0 && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-700 dark:text-amber-300">
                        +{badgeCount} Badge{badgeCount === 1 ? '' : 's'}
                      </span>
                    )}
                    {addedDevCount === 0 &&
                      addedLinkCount === 0 &&
                      zoneCount === 0 &&
                      tunnelCount === 0 &&
                      badgeCount === 0 &&
                      linkCount > 0 && (
                        <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-700 dark:text-cyan-300">
                          +{linkCount} Link{linkCount === 1 ? '' : 's'}
                        </span>
                      )}
                  </div>
                </div>
                <span className="mt-1 block line-clamp-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {step.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pan & Zoom Interactive Topology Canvas */}
      <div className="mt-4">
        <TopologySvgCanvas
          plan={plan}
          stepDevices={dynamicLayout.devices}
          visibleLinks={dynamicLayout.links}
          canvasW={dynamicLayout.canvasW}
          canvasH={dynamicLayout.canvasH}
          cumulative={ladderState}
          selectedDeviceId={selectedDevice?.id ?? null}
          onSelectDevice={setSelectedDeviceId}
          onCopyIp={handleCopy}
          copiedKey={copiedKey}
          copiedValue={copiedValue}
          instanceKey={`${plan.topicId}-ladder`}
        />
      </div>

      {/* Visual Multi-Layer Tunnel Encapsulation Breakdown (Outer -> Inner) */}
      {(() => {
        const encapTunnels = ladderState.tunnels.filter(
          (t) => t.encapsulationStack && t.encapsulationStack.length >= 2
        );
        if (encapTunnels.length === 0) return null;

        // Deduplicate identical encapsulation stacks across hub-spoke peers while listing endpoints
        const grouped = new Map<
          string,
          {
            stack: LabEncapsulationLayer[];
            endpoints: string[];
            isNew: boolean;
          }
        >();
        for (const t of encapTunnels) {
          const stack = t.encapsulationStack!;
          const sig = stack.map((l) => `${l.name}|${l.detail ?? ''}|${l.color}`).join('>>');
          const srcName = deviceMap.get(t.source)?.hostname ?? t.source;
          const dstName = deviceMap.get(t.target)?.hostname ?? t.target;
          const ep = `${srcName} ${t.bidirectional ? '⇄' : '→'} ${dstName}`;
          const existing = grouped.get(sig);
          if (existing) {
            existing.endpoints.push(ep);
            if (ladderState.newTunnelIds.has(t.id)) existing.isNew = true;
          } else {
            grouped.set(sig, {
              stack,
              endpoints: [ep],
              isNew: ladderState.newTunnelIds.has(t.id),
            });
          }
        }

        return (
          <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-200">
                <Layers className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                <span>Tunnel Encapsulation Stack (Outer → Inner)</span>
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Concentric arcs on the topology show how outer headers wrap inner service tunnels
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {Array.from(grouped.values()).map((entry, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-zinc-200/90 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900/70"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap gap-1">
                      {entry.endpoints.map((ep) => (
                        <span
                          key={ep}
                          className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                        >
                          {ep}
                        </span>
                      ))}
                    </div>
                    {entry.isNew && (
                      <span className="rounded bg-blue-600 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                        New Layer
                      </span>
                    )}
                  </div>
                  <EncapsulationNestBox layers={entry.stack} />
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Single-Step Form Workspace (Shows ONLY the active step) */}
      <div
        ref={stepFormRef}
        id="step-form-workspace"
        className="mt-5 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60 sm:p-5"
      >
        {/* Step Form Header */}
        <div className="flex flex-col gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'rounded-md px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider',
                  currentStep === 0
                    ? 'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200'
                    : activeStepMeta?.isIntegration
                      ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                      : 'bg-blue-600 text-white dark:bg-blue-500'
                )}
              >
                Step {currentStep} of {totalSteps}
              </span>
              <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                {currentStep === 0
                  ? 'Base Network Setup'
                  : activeStepMeta?.isIntegration
                    ? `Cumulative Layer (${activeStepMeta.integrationModule?.requiredBlueprintCode ?? ''})`
                    : 'Core Lab Step'}
              </span>
            </div>
            <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50 sm:text-lg">
              {currentStep === 0
                ? 'Base Physical Interfaces & IP Addressing'
                : activeStepMeta?.title}
            </h3>
            {activeStepInstruction && (
              <p className="max-w-3xl text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-sm">
                {activeStepInstruction}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAddressingMatrix((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Network className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>Addressing Matrix (All Links)</span>
            {showAddressingMatrix ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Collapsible Base Link Addressing Matrix */}
        {showAddressingMatrix && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                All-Link Physical &amp; Subnet Reference ({allLabLinks.length} Links)
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50/60 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/30 dark:text-zinc-400">
                <tr>
                  <th className="px-3.5 py-2">Link</th>
                  <th className="px-3.5 py-2">Source Device &amp; Intf/IP</th>
                  <th className="px-3.5 py-2">Target Device &amp; Intf/IP</th>
                  <th className="px-3.5 py-2">Subnet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {allLabLinks.map((link) => {
                  const src = allLabDeviceMap.get(link.source);
                  const dst = allLabDeviceMap.get(link.target);
                  const overlay = ladderState.linkOverlaysByLink[link.id];
                  const addedStep = link.addedInStep ?? 0;
                  const isActiveLink = currentStep >= addedStep;
                  return (
                    <tr key={link.id} className={cn(!isActiveLink && 'opacity-45')}>
                      <td className="px-3.5 py-2 font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{link.id}</span>
                          {addedStep > 0 && (
                            <span className="rounded border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 text-[9px] font-bold text-violet-700 dark:text-violet-300">
                              Step {addedStep} · +{link.addedByBlueprintCode}
                            </span>
                          )}
                        </div>
                        {overlay && (
                          <span
                            className={cn(
                              'mt-1 inline-block rounded border px-1.5 py-0.5 text-[9px] font-semibold',
                              (COLOR_STYLES[overlay.color] ?? COLOR_STYLES.blue)
                                .htmlPill
                            )}
                          >
                            {overlay.protocolBadge}
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2 font-mono">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {src?.hostname ?? link.source}
                        </span>{' '}
                        <span className="text-zinc-500">{link.sourceIntf}</span>
                        {link.sourceIp && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(`matrix-src-${link.id}`, link.sourceIp!)
                            }
                            title="Click to copy IP address"
                            className="mt-0.5 flex items-center gap-1 rounded px-1 py-0.5 text-left text-[11px] text-blue-700 transition-colors hover:bg-blue-500/10 focus:outline-none focus:ring-1 focus:ring-blue-500/40 dark:text-blue-300"
                          >
                            <span>{link.sourceIp}</span>
                            {copiedKey === `matrix-src-${link.id}` && (
                              <span className="font-sans text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                Copied
                              </span>
                            )}
                          </button>
                        )}
                      </td>
                      <td className="px-3.5 py-2 font-mono">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {dst?.hostname ?? link.target}
                        </span>{' '}
                        <span className="text-zinc-500">{link.targetIntf}</span>
                        {link.targetIp && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(`matrix-dst-${link.id}`, link.targetIp!)
                            }
                            title="Click to copy IP address"
                            className="mt-0.5 flex items-center gap-1 rounded px-1 py-0.5 text-left text-[11px] text-blue-700 transition-colors hover:bg-blue-500/10 focus:outline-none focus:ring-1 focus:ring-blue-500/40 dark:text-blue-300"
                          >
                            <span>{link.targetIp}</span>
                            {copiedKey === `matrix-dst-${link.id}` && (
                              <span className="font-sans text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                Copied
                              </span>
                            )}
                          </button>
                        )}
                      </td>
                      <td className="px-3.5 py-2 font-mono text-emerald-700 dark:text-emerald-300">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(`matrix-subnet-${link.id}`, link.subnet)
                          }
                          title="Click to copy subnet"
                          className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-left transition-colors hover:bg-emerald-500/10 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                        >
                          <span>{link.subnet}</span>
                          {copiedKey === `matrix-subnet-${link.id}` && (
                            <span className="font-sans text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                              Copied
                            </span>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Part A: Router Selector, Interfaces & Covered Full CLI Window */}
        {selectedDevice && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Target Router:
                </span>
                {visibleDevices.map((dev) => {
                  const active = dev.id === selectedDevice.id;
                  const updatedHere = updatedInCurrentStepSet.has(dev.id);
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => setSelectedDeviceId(dev.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors',
                        active
                          ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                          : dev.addedByIntegrationId
                            ? 'border-violet-300 bg-violet-50/60 text-violet-900 hover:bg-violet-100/70 dark:border-violet-700/70 dark:bg-violet-950/30 dark:text-violet-200 dark:hover:bg-violet-950/50'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      )}
                    >
                      <span>{dev.hostname}</span>
                      {dev.addedByBlueprintCode && (
                        <span
                          className={cn(
                            'rounded px-1 py-0.2 text-[9px] font-bold',
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                          )}
                        >
                          +{dev.addedByBlueprintCode}
                        </span>
                      )}
                      {updatedHere && (
                        <span
                          title={`Modified in Step ${currentStep}`}
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            active ? 'bg-emerald-300' : 'bg-blue-500'
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Blue dot = modified in Step {currentStep}
              </span>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
              {/* Left: Device Metadata & Interface Table */}
              <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-mono text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      {selectedDevice.hostname}
                    </h4>
                    <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
                      {selectedDevice.role}
                    </span>
                    {selectedDevice.loopbackIp && (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            `device-lo-${selectedDevice.id}`,
                            selectedDevice.loopbackIp!
                          )
                        }
                        title="Click to copy loopback IP"
                        className="inline-flex items-center gap-1 rounded border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-500/20 focus:outline-none focus:ring-1 focus:ring-blue-500/40 dark:text-blue-300"
                      >
                        <span>Lo0: {selectedDevice.loopbackIp}</span>
                        {copiedKey === `device-lo-${selectedDevice.id}` && (
                          <span className="font-sans text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                            Copied
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {selectedDeviceProtocols.length > 0 ? (
                      selectedDeviceProtocols.map((proto) => (
                        <span
                          key={proto}
                          className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                        >
                          {proto}
                        </span>
                      ))
                    ) : (
                      <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                        Base IP Only
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
                      <tr>
                        <th className="px-2.5 py-1.5">Interface</th>
                        <th className="px-2.5 py-1.5">IP Address</th>
                        <th className="px-2.5 py-1.5">Peer / VRF</th>
                        <th className="px-2.5 py-1.5">Stage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {selectedDevice.interfaces.map((intf) => {
                        const addedStep = intf.addedInStep ?? 0;
                        const isActive = currentStep >= addedStep;
                        return (
                          <tr
                            key={intf.name}
                            className={cn(!isActive && 'opacity-50')}
                          >
                            <td className="px-2.5 py-1.5 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                              {intf.name}
                            </td>
                            <td className="px-2.5 py-1.5 font-mono text-blue-700 dark:text-blue-300">
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    `ip-${selectedDevice.id}-${intf.name}`,
                                    intf.ipAddress
                                  )
                                }
                                title="Click to copy IP address"
                                className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-left transition-colors hover:bg-blue-500/10 focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                              >
                                <span>{intf.ipAddress}</span>
                                {copiedKey ===
                                  `ip-${selectedDevice.id}-${intf.name}` && (
                                  <span className="text-[10px] font-sans font-medium text-emerald-600 dark:text-emerald-400">
                                    Copied
                                  </span>
                                )}
                              </button>
                            </td>
                            <td className="px-2.5 py-1.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                              {intf.vrf ? `VRF ${intf.vrf}` : ''}
                              {intf.vrf && intf.connectedTo ? ' • ' : ''}
                              {intf.connectedTo ?? (!intf.vrf ? '—' : '')}
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span
                                className={cn(
                                  'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                  addedStep === 0
                                    ? 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                                    : isActive
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                                )}
                              >
                                {addedStep === 0 ? 'Base' : `Step ${addedStep}`}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right: Covered Full Black CLI Window (Hidden on every step change) */}
              <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/95 px-3.5 py-2">
                  <div className="flex items-center gap-2">
                    <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="font-mono text-xs font-semibold text-zinc-200">
                      {selectedDevice.hostname} — Full CLI Config (Step {currentStep})
                    </span>
                  </div>

                  {isSelectedDeviceRevealed && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            `full-cli-${selectedDevice.id}-s${currentStep}`,
                            fullDeviceCliText
                          )
                        }
                        className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800"
                      >
                        {copiedKey ===
                        `full-cli-${selectedDevice.id}-s${currentStep}` ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy Full Config</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={toggleStepSolution}
                        title="Hide CLI solutions for all network elements in this step"
                        className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700"
                      >
                        <EyeOff className="h-3 w-3" />
                        <span>Hide Solution</span>
                      </button>
                    </div>
                  )}
                </div>

                {!isSelectedDeviceRevealed ? (
                  <div className="relative flex min-h-[250px] flex-1 flex-col items-center justify-center bg-zinc-950 p-6 text-center">
                    <div className="pointer-events-none absolute inset-0 select-none overflow-hidden p-4 opacity-[0.06]">
                      <div className="space-y-2 font-mono text-xs text-zinc-300">
                        <div className="h-3 w-3/4 rounded bg-zinc-600" />
                        <div className="h-3 w-1/2 rounded bg-zinc-600" />
                        <div className="h-3 w-5/6 rounded bg-zinc-600" />
                        <div className="h-3 w-2/3 rounded bg-zinc-600" />
                        <div className="h-3 w-4/5 rounded bg-zinc-600" />
                        <div className="h-3 w-3/5 rounded bg-zinc-600" />
                      </div>
                    </div>

                    <div className="relative z-10 flex max-w-sm flex-col items-center space-y-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-blue-400 shadow-inner">
                        <Lock className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200">
                          CLI Solution Hidden · Step {currentStep} ({selectedDevice.hostname})
                        </p>
                        <p className="text-xs leading-relaxed text-zinc-400">
                          Configure {selectedDevice.hostname} for Step {currentStep} on your own first, then reveal the complete cumulative IOS-XE configuration to check your work.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={toggleStepSolution}
                        title="Reveal CLI solutions for all network elements in this step"
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-500"
                      >
                        <Eye className="h-4 w-4" />
                        <span>View Solution</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <pre className="min-h-[250px] max-h-80 flex-1 overflow-auto p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                    <code>{fullDeviceCliText}</code>
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Part B: Step-Only Verification Checklist */}
        <div className="mt-5 space-y-2.5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-200">
              <ListChecks className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>
                Step {currentStep} Verification Checklist ({stepChecksCompleted}/
                {verificationItems.length})
              </span>
            </h4>
          </div>

          <div className="grid gap-2.5 md:grid-cols-2">
            {verificationItems.map((item) => {
              const checked = Boolean(checkedVerifications[item.key]);
              return (
                <div
                  key={item.key}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-3 transition-colors',
                    checked
                      ? 'border-emerald-300 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                      : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleVerificationCheck(item.key)}
                    aria-label={`Mark ${item.command} verified`}
                    className={cn(
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors',
                      checked
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-zinc-300 bg-white hover:border-blue-500 dark:border-zinc-700 dark:bg-zinc-950'
                    )}
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:text-blue-300">
                        {item.device}
                      </span>
                      <code className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                        {item.command}
                      </code>
                    </div>
                    <p className="flex items-start gap-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{item.expected}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Footer: Previous / Next Step Navigation */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => goToStep(currentStep - 1, true)}
            disabled={currentStep <= 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous Step</span>
          </button>

          <span className="font-mono text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Step {currentStep} of {totalSteps}
          </span>

          <button
            type="button"
            onClick={() => goToStep(currentStep + 1, true)}
            disabled={currentStep >= totalSteps}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <span>
              {currentStep >= totalSteps
                ? 'Goal Network Reached'
                : `Next Step (Step ${currentStep + 1})`}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
