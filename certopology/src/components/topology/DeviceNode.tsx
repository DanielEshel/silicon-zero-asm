'use client';

import React, { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  Cloud,
  Cpu,
  Network,
  Router,
  Server,
  Shield,
} from 'lucide-react';
import type { DeviceRole, TopologyNode } from '@/types/topology';
import { cn, getProtocolBadgeClasses } from '@/lib/utils';

export interface DeviceNodeData extends Record<string, unknown> {
  device: TopologyNode;
  isSelected?: boolean;
  flowRole?: 'source' | 'target' | null;
  dimmed?: boolean;
}

export type DeviceFlowNode = Node<DeviceNodeData, 'device'>;

function getRoleIcon(role: DeviceRole) {
  switch (role) {
    case 'firewall':
      return Shield;
    case 'cloud':
      return Cloud;
    case 'server':
      return Server;
    case 'l3-switch':
      return Network;
    case 'pe-router':
    case 'p-router':
    case 'ce-router':
      return Cpu;
    case 'hub':
    case 'spoke':
    case 'router':
    default:
      return Router;
  }
}

function getRoleLabel(role: DeviceRole): string {
  switch (role) {
    case 'pe-router':
      return 'PE Router';
    case 'p-router':
      return 'P Core';
    case 'ce-router':
      return 'CE Router';
    case 'l3-switch':
      return 'L3 Switch';
    case 'firewall':
      return 'Firewall';
    case 'hub':
      return 'DMVPN Hub';
    case 'spoke':
      return 'DMVPN Spoke';
    case 'server':
      return 'Server / Host';
    case 'cloud':
      return 'ISP / WAN';
    case 'router':
    default:
      return 'IOS-XE Router';
  }
}

function DeviceNodeComponent({ data, selected }: NodeProps<DeviceFlowNode>) {
  const { device, isSelected, flowRole, dimmed } = data;
  const activeSelection = Boolean(selected || isSelected);
  const RoleIcon = getRoleIcon(device.role);
  const topProtocols = device.activeProtocols.slice(0, 3);

  const statusLedClass =
    device.status === 'running'
      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]'
      : device.status === 'suspended'
        ? 'bg-amber-500'
        : 'bg-zinc-400 dark:bg-zinc-600';

  return (
    <div
      className={cn(
        'group relative w-[220px] rounded-xl border bg-white/95 p-3 shadow-sm backdrop-blur-sm transition-all dark:bg-zinc-900/95',
        activeSelection
          ? 'border-blue-600 ring-2 ring-blue-500/30 dark:border-blue-500'
          : flowRole === 'source'
            ? 'border-blue-500 ring-2 ring-blue-500/35 dark:border-blue-400'
            : flowRole === 'target'
              ? 'border-emerald-500 ring-2 ring-emerald-500/35 dark:border-emerald-400'
              : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-700/80 dark:hover:border-zinc-600',
        dimmed && 'opacity-35'
      )}
    >
      {/* Connection handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-zinc-400 dark:!border-zinc-900 dark:!bg-zinc-500"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-zinc-400 dark:!border-zinc-900 dark:!bg-zinc-500"
      />

      {/* Flow Step Badge */}
      {flowRole && (
        <span
          className={cn(
            'absolute -top-2.5 right-3 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white shadow-sm',
            flowRole === 'source' ? 'bg-blue-600' : 'bg-emerald-600'
          )}
        >
          {flowRole === 'source' ? 'TX Hop' : 'RX Hop'}
        </span>
      )}

      {/* Top Row: Icon + Hostname + Status LED */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
              activeSelection
                ? 'border-blue-500/30 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
            )}
          >
            <RoleIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {device.hostname}
            </p>
            <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
              {getRoleLabel(device.role)}
            </p>
          </div>
        </div>
        <span
          title={`Status: ${device.status}`}
          className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', statusLedClass)}
        />
      </div>

      {/* Platform & Management IP */}
      <div className="mt-2.5 space-y-1 border-t border-zinc-100 pt-2 dark:border-zinc-800">
        <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
          {device.platform}
        </p>
        {device.managementIp && (
          <p className="font-mono text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
            Mgmt: {device.managementIp}
          </p>
        )}
      </div>

      {/* Top 3 Protocol Pills */}
      {topProtocols.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {topProtocols.map((proto) => (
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
      )}
    </div>
  );
}

export const DeviceNode = memo(DeviceNodeComponent);
