'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  Info,
  Layers,
  Network,
  Router,
  Server,
  Shield,
} from 'lucide-react';
import type {
  DiagramTone,
  EquipmentFlowArrow,
  EquipmentInteractionDiagram,
  EquipmentNodeBox,
  HeaderField,
  PacketHeaderDiagram,
} from '@/types/curriculum';
import { cn } from '@/lib/utils';

interface ToneStyles {
  card: string;
  activeCard: string;
  badge: string;
  svgFill: string;
  svgStroke: string;
  svgAccent: string;
}

const TONE_MAP: Record<DiagramTone, ToneStyles> = {
  blue: {
    card: 'border-blue-300/80 bg-blue-50/70 hover:border-blue-500 dark:border-blue-800/70 dark:bg-blue-950/35 dark:hover:border-blue-500',
    activeCard:
      'border-blue-600 bg-blue-100/80 ring-2 ring-blue-500/25 dark:border-blue-400 dark:bg-blue-950/60',
    badge: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
    svgFill: 'fill-blue-50 dark:fill-blue-950/70',
    svgStroke: 'stroke-blue-400 dark:stroke-blue-600',
    svgAccent: 'fill-blue-600 dark:fill-blue-400',
  },
  emerald: {
    card: 'border-emerald-300/80 bg-emerald-50/70 hover:border-emerald-500 dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:hover:border-emerald-500',
    activeCard:
      'border-emerald-600 bg-emerald-100/80 ring-2 ring-emerald-500/25 dark:border-emerald-400 dark:bg-emerald-950/60',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    svgFill: 'fill-emerald-50 dark:fill-emerald-950/70',
    svgStroke: 'stroke-emerald-400 dark:stroke-emerald-600',
    svgAccent: 'fill-emerald-600 dark:fill-emerald-400',
  },
  amber: {
    card: 'border-amber-300/80 bg-amber-50/70 hover:border-amber-500 dark:border-amber-800/70 dark:bg-amber-950/35 dark:hover:border-amber-500',
    activeCard:
      'border-amber-600 bg-amber-100/80 ring-2 ring-amber-500/25 dark:border-amber-400 dark:bg-amber-950/60',
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    svgFill: 'fill-amber-50 dark:fill-amber-950/70',
    svgStroke: 'stroke-amber-400 dark:stroke-amber-600',
    svgAccent: 'fill-amber-600 dark:fill-amber-400',
  },
  violet: {
    card: 'border-violet-300/80 bg-violet-50/70 hover:border-violet-500 dark:border-violet-800/70 dark:bg-violet-950/35 dark:hover:border-violet-500',
    activeCard:
      'border-violet-600 bg-violet-100/80 ring-2 ring-violet-500/25 dark:border-violet-400 dark:bg-violet-950/60',
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
    svgFill: 'fill-violet-50 dark:fill-violet-950/70',
    svgStroke: 'stroke-violet-400 dark:stroke-violet-600',
    svgAccent: 'fill-violet-600 dark:fill-violet-400',
  },
  cyan: {
    card: 'border-cyan-300/80 bg-cyan-50/70 hover:border-cyan-500 dark:border-cyan-800/70 dark:bg-cyan-950/35 dark:hover:border-cyan-500',
    activeCard:
      'border-cyan-600 bg-cyan-100/80 ring-2 ring-cyan-500/25 dark:border-cyan-400 dark:bg-cyan-950/60',
    badge: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
    svgFill: 'fill-cyan-50 dark:fill-cyan-950/70',
    svgStroke: 'stroke-cyan-400 dark:stroke-cyan-600',
    svgAccent: 'fill-cyan-600 dark:fill-cyan-400',
  },
  rose: {
    card: 'border-rose-300/80 bg-rose-50/70 hover:border-rose-500 dark:border-rose-800/70 dark:bg-rose-950/35 dark:hover:border-rose-500',
    activeCard:
      'border-rose-600 bg-rose-100/80 ring-2 ring-rose-500/25 dark:border-rose-400 dark:bg-rose-950/60',
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    svgFill: 'fill-rose-50 dark:fill-rose-950/70',
    svgStroke: 'stroke-rose-400 dark:stroke-rose-600',
    svgAccent: 'fill-rose-600 dark:fill-rose-400',
  },
  zinc: {
    card: 'border-zinc-300/90 bg-zinc-100/80 hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-800/60 dark:hover:border-zinc-500',
    activeCard:
      'border-zinc-700 bg-zinc-200/80 ring-2 ring-zinc-500/25 dark:border-zinc-400 dark:bg-zinc-800',
    badge: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300',
    svgFill: 'fill-zinc-100 dark:fill-zinc-800',
    svgStroke: 'stroke-zinc-400 dark:stroke-zinc-600',
    svgAccent: 'fill-zinc-600 dark:fill-zinc-400',
  },
};

function getToneStyles(tone?: DiagramTone): ToneStyles {
  return TONE_MAP[tone ?? 'zinc'] ?? TONE_MAP.zinc;
}

function getFieldWeight(bitsLabel: string): number {
  const lower = bitsLabel.toLowerCase();
  if (lower.includes('variable') || lower.includes('payload')) {
    return 4;
  }
  const match = bitsLabel.match(/(\d+)/);
  if (!match) return 2;
  const bits = Number(match[1]);
  if (bits <= 4) return 1;
  if (bits <= 8) return 1.3;
  if (bits <= 16) return 1.8;
  if (bits <= 32) return 2.6;
  return 3.4;
}

export function PacketHeaderDiagramCard({
  diagram,
}: {
  diagram: PacketHeaderDiagram;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [showFieldTable, setShowFieldTable] = useState<boolean>(true);

  const activeIndex = selectedIndex;
  const activeField: HeaderField | undefined =
    diagram.fields[activeIndex] ?? diagram.fields[0];
  const activeTone = getToneStyles(activeField?.colorTone);

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <Layers className="h-3.5 w-3.5" />
            <span>Packet Header & Encapsulation Anatomy</span>
          </div>
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 sm:text-base">
            {diagram.title}
          </h4>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {diagram.subtitle}
          </p>
        </div>

        {diagram.totalOverheadBytes && (
          <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300">
            Overhead: {diagram.totalOverheadBytes}
          </span>
        )}
      </div>

      {/* Horizontal Encapsulation Stack */}
      {diagram.encapsulationStack.length > 0 && (
        <div className="mt-4">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Wire Encapsulation Order
          </span>
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
            {diagram.encapsulationStack.map((layer, idx) => (
              <React.Fragment key={`${diagram.id}-layer-${idx}`}>
                <span
                  className={cn(
                    'rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold',
                    idx === diagram.encapsulationStack.length - 1
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : idx === 0
                        ? 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                        : 'border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                  )}
                >
                  {layer}
                </span>
                {idx < diagram.encapsulationStack.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* RFC-Style Bit-Proportional Field Grid */}
      {diagram.fields.length > 0 && (
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <span>RFC Field Layout (Click a field to inspect)</span>
            <span className="font-mono">0 ───────────────────────────▶ 31+ bits</span>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
            {diagram.fields.map((field, idx) => {
              const tone = getToneStyles(field.colorTone);
              const isActive = idx === activeIndex;
              const weight = getFieldWeight(field.bits);

              return (
                <button
                  key={`${diagram.id}-field-${idx}`}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  onFocus={() => setSelectedIndex(idx)}
                  style={{ flexGrow: weight, flexBasis: `${Math.max(105, Math.round(weight * 68))}px` }}
                  className={cn(
                    'group flex min-w-[100px] flex-col justify-between rounded-lg border p-2.5 text-left transition-all',
                    isActive ? tone.activeCard : tone.card
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {field.name}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                        tone.badge
                      )}
                    >
                      {field.bits}
                    </span>
                  </div>
                  {field.offset && (
                    <span className="mt-1 truncate font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                      {field.offset}
                    </span>
                  )}
                  {field.valueExample && (
                    <span className="mt-1 truncate font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                      {field.valueExample}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Field Detail Card */}
      {activeField && (
        <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Info className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                {activeField.name}
              </span>
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                  activeTone.badge
                )}
              >
                {activeField.bits}
              </span>
              {activeField.offset && (
                <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {activeField.offset}
                </span>
              )}
            </div>
            {activeField.valueExample && (
              <code className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                Example: {activeField.valueExample}
              </code>
            )}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {activeField.description}
          </p>
        </div>
      )}

      {/* Collapsible Field Reference Table (open by default) */}
      {diagram.fields.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowFieldTable((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {showFieldTable ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            <span>Field reference ({diagram.fields.length})</span>
          </button>

          {showFieldTable && (
            <div className="mt-2 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/70">
                      <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Field
                      </th>
                      <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Offset
                      </th>
                      <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Size
                      </th>
                      <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Example
                      </th>
                      <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Meaning
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {diagram.fields.map((field, idx) => (
                      <tr
                        key={`${diagram.id}-ref-${idx}`}
                        onClick={() => setSelectedIndex(idx)}
                        className={cn(
                          'cursor-pointer align-top transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40',
                          idx === activeIndex && 'bg-blue-50/40 dark:bg-blue-950/20'
                        )}
                      >
                        <td className="px-3 py-2 font-semibold text-zinc-900 dark:text-zinc-100">
                          {field.name}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                          {field.offset ?? '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                          {field.bits}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                          {field.valueExample ?? '—'}
                        </td>
                        <td className="px-3 py-2 leading-relaxed text-zinc-600 dark:text-zinc-300">
                          {field.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getDeviceGlyph(node: EquipmentNodeBox): 'router' | 'switch' | 'firewall' | 'server' {
  const haystack = `${node.label} ${node.role}`.toLowerCase();
  if (
    haystack.includes('fw') ||
    haystack.includes('firewall') ||
    haystack.includes('asa') ||
    haystack.includes('ftd') ||
    haystack.includes('nat/fw')
  ) {
    return 'firewall';
  }
  if (
    haystack.includes('sw') ||
    haystack.includes('switch') ||
    haystack.includes('c9300') ||
    haystack.includes('c9500') ||
    haystack.includes('vlan')
  ) {
    return 'switch';
  }
  if (
    haystack.includes('srv') ||
    haystack.includes('server') ||
    haystack.includes('ise') ||
    haystack.includes('pc') ||
    haystack.includes('client') ||
    haystack.includes('host') ||
    haystack.includes('collector') ||
    haystack.includes('manager') ||
    haystack.includes('ntp') ||
    haystack.includes('syslog') ||
    haystack.includes('bastion') ||
    haystack.includes('admin')
  ) {
    return 'server';
  }
  return 'router';
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1))}…`;
}

interface PositionedNode extends EquipmentNodeBox {
  cx: number;
  cy: number;
}

const SVG_W = 680;
const SVG_H = 260;
const BOX_W = 132;
const BOX_H = 54;

function clipToRectEdge(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  halfW: number,
  halfH: number
): { x: number; y: number } {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (dx === 0 && dy === 0) return { x: fromX, y: fromY };

  const scaleX = dx !== 0 ? halfW / Math.abs(dx) : Number.POSITIVE_INFINITY;
  const scaleY = dy !== 0 ? halfH / Math.abs(dy) : Number.POSITIVE_INFINITY;
  const t = Math.min(scaleX, scaleY);

  return {
    x: fromX + dx * t,
    y: fromY + dy * t,
  };
}

export function EquipmentInteractionDiagramCard({
  diagram,
}: {
  diagram: EquipmentInteractionDiagram;
}) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedLinkIdx, setSelectedLinkIdx] = useState<number | null>(null);

  const positionedNodes = useMemo<PositionedNode[]>(() => {
    const isPercentSpace = diagram.nodes.every(
      (n) => n.x >= 0 && n.x <= 100 && n.y >= 0 && n.y <= 100
    );

    return diagram.nodes.map((node) => {
      const rawX = isPercentSpace ? (node.x / 100) * SVG_W : node.x;
      const rawY = isPercentSpace ? (node.y / 100) * SVG_H : node.y;
      const cx = Math.max(BOX_W / 2 + 8, Math.min(SVG_W - BOX_W / 2 - 8, rawX));
      const cy = Math.max(BOX_H / 2 + 10, Math.min(SVG_H - BOX_H / 2 - 10, rawY));
      return { ...node, cx, cy };
    });
  }, [diagram.nodes]);

  const nodeById = useMemo(
    () => new Map(positionedNodes.map((n) => [n.id, n])),
    [positionedNodes]
  );

  const activeNodeId = selectedNodeId;
  const activeLinkIdx = selectedLinkIdx;

  // Group parallel links between same node pair so arrows never overlap
  const linkOffsets = useMemo(() => {
    const pairCounts = new Map<string, number>();
    const pairSeen = new Map<string, number>();
    for (const link of diagram.links) {
      const pairKey = [link.fromId, link.toId].sort().join('::');
      pairCounts.set(pairKey, (pairCounts.get(pairKey) ?? 0) + 1);
    }
    return diagram.links.map((link) => {
      const pairKey = [link.fromId, link.toId].sort().join('::');
      const total = pairCounts.get(pairKey) ?? 1;
      const index = pairSeen.get(pairKey) ?? 0;
      pairSeen.set(pairKey, index + 1);
      if (total <= 1) return 0;
      return (index - (total - 1) / 2) * 18;
    });
  }, [diagram.links]);

  const isLinkHighlighted = (link: EquipmentFlowArrow, idx: number): boolean => {
    if (activeLinkIdx !== null) return activeLinkIdx === idx;
    if (activeNodeId !== null) {
      return link.fromId === activeNodeId || link.toId === activeNodeId;
    }
    return false;
  };

  const isNodeHighlighted = (nodeId: string): boolean => {
    if (activeNodeId !== null) {
      if (nodeId === activeNodeId) return true;
      return diagram.links.some(
        (l) =>
          (l.fromId === activeNodeId && l.toId === nodeId) ||
          (l.toId === activeNodeId && l.fromId === nodeId)
      );
    }
    if (activeLinkIdx !== null) {
      const link = diagram.links[activeLinkIdx];
      return Boolean(link && (link.fromId === nodeId || link.toId === nodeId));
    }
    return true;
  };

  const hasSelection = activeNodeId !== null || activeLinkIdx !== null;
  const activeNode = activeNodeId ? nodeById.get(activeNodeId) : undefined;
  const activeLink =
    activeLinkIdx !== null ? diagram.links[activeLinkIdx] : undefined;

  const connectedLinksForNode = activeNode
    ? diagram.links.filter(
        (l) => l.fromId === activeNode.id || l.toId === activeNode.id
      )
    : [];

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <Network className="h-3.5 w-3.5" />
            <span>Inter-Equipment Protocol Topology</span>
          </div>
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 sm:text-base">
            {diagram.title}
          </h4>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {diagram.caption}
          </p>
        </div>
        {hasSelection && (
          <button
            type="button"
            onClick={() => {
              setSelectedNodeId(null);
              setSelectedLinkIdx(null);
            }}
            className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
          >
            Clear highlight
          </button>
        )}
      </div>

      {/* Responsive SVG Architecture Diagram */}
      <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200 bg-white bg-dot-grid p-2 dark:border-zinc-800 dark:bg-zinc-950">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={diagram.title}
        >
          <defs>
            <marker
              id={`${diagram.id}-arrow-end`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path
                d="M 0 1.5 L 8.5 5 L 0 8.5 z"
                className="fill-zinc-400 dark:fill-zinc-500"
              />
            </marker>
            <marker
              id={`${diagram.id}-arrow-start`}
              viewBox="0 0 10 10"
              refX="2"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path
                d="M 10 1.5 L 1.5 5 L 10 8.5 z"
                className="fill-zinc-400 dark:fill-zinc-500"
              />
            </marker>
            <marker
              id={`${diagram.id}-arrow-end-active`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path
                d="M 0 1.5 L 8.5 5 L 0 8.5 z"
                className="fill-blue-600 dark:fill-blue-400"
              />
            </marker>
            <marker
              id={`${diagram.id}-arrow-start-active`}
              viewBox="0 0 10 10"
              refX="2"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path
                d="M 10 1.5 L 1.5 5 L 10 8.5 z"
                className="fill-blue-600 dark:fill-blue-400"
              />
            </marker>
          </defs>

          {/* Protocol Flow Arrows */}
          {diagram.links.map((link, idx) => {
            const from = nodeById.get(link.fromId);
            const to = nodeById.get(link.toId);
            if (!from || !to) return null;

            const dx = to.cx - from.cx;
            const dy = to.cy - from.cy;
            const dist = Math.hypot(dx, dy) || 1;
            const nx = -dy / dist;
            const ny = dx / dist;
            const offset = linkOffsets[idx] ?? 0;

            const startRawX = from.cx + nx * offset;
            const startRawY = from.cy + ny * offset;
            const endRawX = to.cx + nx * offset;
            const endRawY = to.cy + ny * offset;

            const startPt = clipToRectEdge(
              from.cx,
              from.cy,
              endRawX,
              endRawY,
              BOX_W / 2 + 4,
              BOX_H / 2 + 4
            );
            const endPt = clipToRectEdge(
              to.cx,
              to.cy,
              startRawX,
              startRawY,
              BOX_W / 2 + 4,
              BOX_H / 2 + 4
            );

            const midX = (startPt.x + endPt.x) / 2 + nx * (offset * 0.35);
            const midY = (startPt.y + endPt.y) / 2 + ny * (offset * 0.35);

            const highlighted = isLinkHighlighted(link, idx);
            const dimmed = hasSelection && !highlighted;

            const badgeText = truncateText(link.protocol, 18);
            const badgeW = Math.max(52, badgeText.length * 6.2 + 14);

            return (
              <g
                key={`${diagram.id}-link-${idx}`}
                className={cn(
                  'cursor-pointer transition-opacity duration-150',
                  dimmed ? 'opacity-30' : 'opacity-100'
                )}
                onClick={() => {
                  setSelectedNodeId(null);
                  setSelectedLinkIdx((prev) => (prev === idx ? null : idx));
                }}
              >
                {/* Invisible wide hit target */}
                <line
                  x1={startPt.x}
                  y1={startPt.y}
                  x2={endPt.x}
                  y2={endPt.y}
                  stroke="transparent"
                  strokeWidth={16}
                />
                <line
                  x1={startPt.x}
                  y1={startPt.y}
                  x2={endPt.x}
                  y2={endPt.y}
                  strokeWidth={highlighted ? 2.4 : 1.75}
                  className={cn(
                    highlighted
                      ? 'stroke-blue-600 dark:stroke-blue-400'
                      : 'stroke-zinc-400 dark:stroke-zinc-600'
                  )}
                  markerEnd={
                    highlighted
                      ? `url(#${diagram.id}-arrow-end-active)`
                      : `url(#${diagram.id}-arrow-end)`
                  }
                  markerStart={
                    link.bidirectional
                      ? highlighted
                        ? `url(#${diagram.id}-arrow-start-active)`
                        : `url(#${diagram.id}-arrow-start)`
                      : undefined
                  }
                />

                {/* Protocol Pill */}
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x={-badgeW / 2}
                    y={-10}
                    width={badgeW}
                    height={20}
                    rx={6}
                    className={cn(
                      'stroke-[1.2]',
                      highlighted
                        ? 'fill-blue-600 stroke-blue-700 dark:fill-blue-500 dark:stroke-blue-300'
                        : 'fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700'
                    )}
                  />
                  <text
                    x={0}
                    y={3.5}
                    textAnchor="middle"
                    className={cn(
                      'font-mono text-[9.5px] font-semibold',
                      highlighted
                        ? 'fill-white'
                        : 'fill-zinc-700 dark:fill-zinc-200'
                    )}
                  >
                    {badgeText}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Equipment Node Cards */}
          {positionedNodes.map((node) => {
            const tone = getToneStyles(node.tone);
            const highlighted = isNodeHighlighted(node.id);
            const isActiveSelf = activeNodeId === node.id;
            const glyph = getDeviceGlyph(node);

            const x0 = node.cx - BOX_W / 2;
            const y0 = node.cy - BOX_H / 2;

            return (
              <g
                key={node.id}
                transform={`translate(${x0}, ${y0})`}
                className={cn(
                  'cursor-pointer transition-opacity duration-150',
                  hasSelection && !highlighted ? 'opacity-35' : 'opacity-100'
                )}
                onClick={() => {
                  setSelectedLinkIdx(null);
                  setSelectedNodeId((prev) => (prev === node.id ? null : node.id));
                }}
              >
                {/* Node Card Background */}
                <rect
                  width={BOX_W}
                  height={BOX_H}
                  rx={10}
                  strokeWidth={isActiveSelf ? 2.2 : 1.4}
                  className={cn(
                    tone.svgFill,
                    isActiveSelf
                      ? 'stroke-blue-600 dark:stroke-blue-400'
                      : tone.svgStroke
                  )}
                />
                {/* Top Accent Bar */}
                <rect
                  x={1}
                  y={1}
                  width={BOX_W - 2}
                  height={5}
                  rx={4}
                  className={tone.svgAccent}
                />

                {/* Equipment Icon Badge */}
                <g transform="translate(8, 13)">
                  <rect
                    width={16}
                    height={16}
                    rx={4}
                    className="fill-white/80 stroke-zinc-300/70 dark:fill-zinc-900/80 dark:stroke-zinc-700"
                    strokeWidth={0.8}
                  />
                  {glyph === 'router' && (
                    <Router
                      x={2.5}
                      y={2.5}
                      width={11}
                      height={11}
                      className="text-zinc-700 dark:text-zinc-200"
                    />
                  )}
                  {glyph === 'switch' && (
                    <Cpu
                      x={2.5}
                      y={2.5}
                      width={11}
                      height={11}
                      className="text-zinc-700 dark:text-zinc-200"
                    />
                  )}
                  {glyph === 'firewall' && (
                    <Shield
                      x={2.5}
                      y={2.5}
                      width={11}
                      height={11}
                      className="text-zinc-700 dark:text-zinc-200"
                    />
                  )}
                  {glyph === 'server' && (
                    <Server
                      x={2.5}
                      y={2.5}
                      width={11}
                      height={11}
                      className="text-zinc-700 dark:text-zinc-200"
                    />
                  )}
                </g>

                {/* Label & Role */}
                <text
                  x={29}
                  y={24}
                  className="fill-zinc-900 text-[11px] font-bold dark:fill-zinc-100"
                >
                  {truncateText(node.label, 16)}
                </text>
                <text
                  x={10}
                  y={42}
                  className="fill-zinc-600 font-mono text-[8.8px] dark:fill-zinc-300"
                >
                  {truncateText(node.role, 22)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Inspector Strip */}
      <div className="mt-3 rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
        {activeLink ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-blue-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                {activeLink.protocol}
              </span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {nodeById.get(activeLink.fromId)?.label ?? activeLink.fromId}{' '}
                {activeLink.bidirectional ? '⇄' : '→'}{' '}
                {nodeById.get(activeLink.toId)?.label ?? activeLink.toId}
              </span>
            </div>
            <span className="font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
              {activeLink.label}
            </span>
          </div>
        ) : activeNode ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {activeNode.label}
              </span>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                {activeNode.role}
              </span>
            </div>
            {connectedLinksForNode.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {connectedLinksForNode.map((l, i) => {
                  const peerId = l.fromId === activeNode.id ? l.toId : l.fromId;
                  const peerLabel = nodeById.get(peerId)?.label ?? peerId;
                  return (
                    <span
                      key={i}
                      className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {l.protocol} ↔ {peerLabel}: {l.label}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <span className="text-zinc-500 dark:text-zinc-400">
            Click any equipment node or protocol link above to highlight connected exchanges and inspect full details.
          </span>
        )}
      </div>
    </div>
  );
}
