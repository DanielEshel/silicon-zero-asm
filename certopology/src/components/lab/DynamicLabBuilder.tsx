'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FlaskConical,
  Layers,
  ListChecks,
  Server,
  Sparkles,
  Unlock,
  Wrench,
} from 'lucide-react';
import type { Topic } from '@/types/curriculum';
import { getLabTopologyPlan } from '@/data/enarsi/lab-topologies';
import { buildCumulativeLab } from '@/lib/lab-builder';
import { MASTERY_THRESHOLD_PERCENT, useStudyStore } from '@/lib/store';
import { cn, getDifficultyBadgeClasses } from '@/lib/utils';
import { LabTopologyPlanner } from '@/components/lab/LabTopologyPlanner';

export interface DynamicLabBuilderProps {
  topic: Topic;
  allTopics: Topic[];
  showTopicSwitcher?: boolean;
}

export function DynamicLabBuilder({
  topic,
  allTopics,
  showTopicSwitcher = false,
}: DynamicLabBuilderProps) {
  const { hydrated, masteredTopicIds, getTopicStatus } = useStudyStore();

  const [selectedTopicId, setSelectedTopicId] = useState<string>(topic.id);
  const [integrationOverrides, setIntegrationOverrides] = useState<
    Record<string, boolean>
  >({});
  const [revealedChallenges, setRevealedChallenges] = useState<
    Record<string, boolean>
  >({});
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  useEffect(() => {
    setSelectedTopicId(topic.id);
  }, [topic.id]);

  const activeTopic = useMemo(
    () =>
      showTopicSwitcher
        ? allTopics.find((t) => t.id === selectedTopicId) ?? topic
        : topic,
    [showTopicSwitcher, allTopics, selectedTopicId, topic]
  );

  const effectiveMasteredIds = useMemo(
    () => (hydrated ? masteredTopicIds : []),
    [hydrated, masteredTopicIds]
  );

  const masteredSet = useMemo(
    () => new Set(effectiveMasteredIds),
    [effectiveMasteredIds]
  );

  const baseBuiltLab = useMemo(
    () => buildCumulativeLab(activeTopic, effectiveMasteredIds),
    [activeTopic, effectiveMasteredIds]
  );

  const enabledIntegrationIds = useMemo(() => {
    return baseBuiltLab.availableIntegrations
      .filter((mod) => {
        const key = `${activeTopic.id}::${mod.id}`;
        const defaultEnabled = masteredSet.has(mod.requiredMasteredTopicId);
        return integrationOverrides[key] ?? defaultEnabled;
      })
      .map((mod) => mod.id);
  }, [
    baseBuiltLab.availableIntegrations,
    activeTopic.id,
    masteredSet,
    integrationOverrides,
  ]);

  const builtLab = useMemo(
    () =>
      buildCumulativeLab(
        activeTopic,
        effectiveMasteredIds,
        enabledIntegrationIds
      ),
    [activeTopic, effectiveMasteredIds, enabledIntegrationIds]
  );

  const topologyPlan = useMemo(
    () => getLabTopologyPlan(activeTopic.id),
    [activeTopic.id]
  );

  const toggleIntegration = (modId: string, defaultEnabled: boolean) => {
    const key = `${activeTopic.id}::${modId}`;
    setIntegrationOverrides((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? defaultEnabled),
    }));
  };

  const setAllIntegrationsEnabled = (enabled: boolean) => {
    setIntegrationOverrides((prev) => {
      const next = { ...prev };
      for (const mod of builtLab.availableIntegrations) {
        next[`${activeTopic.id}::${mod.id}`] = enabled;
      }
      return next;
    });
  };

  const resetIntegrationsToMastered = () => {
    setIntegrationOverrides((prev) => {
      const next = { ...prev };
      for (const mod of builtLab.availableIntegrations) {
        delete next[`${activeTopic.id}::${mod.id}`];
      }
      return next;
    });
  };

  const toggleChallengeReveal = (challengeKey: string) => {
    setRevealedChallenges((prev) => ({
      ...prev,
      [challengeKey]: !prev[challengeKey],
    }));
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(builtLab.markdownExport);
      setCopiedMarkdown(true);
      window.setTimeout(() => setCopiedMarkdown(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const totalMinutes =
    activeTopic.labGuide.estimatedMinutes +
    builtLab.activeIntegrations.length * 10;

  return (
    <div className="space-y-8">
      {/* Topic Switcher (Standalone Lab Builder Page) */}
      {showTopicSwitcher && allTopics.length > 0 && (
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Primary Lab Subject
              </h2>
              <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-300">
                All labs and cross-topic integrations are unlocked immediately — choose any anchor ENARSI topic and toggle cumulative layers freely.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select primary lab subject"
                value={activeTopic.id}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 sm:w-80"
              >
                {allTopics.map((t) => {
                  const status = hydrated ? getTopicStatus(t.id) : null;
                  const suffix =
                    status?.status === 'mastered' ? ' ✓ Mastered' : '';
                  return (
                    <option key={t.id} value={t.id}>
                      {t.blueprintCode} — {t.title}
                      {suffix}
                    </option>
                  );
                })}
              </select>
              <Link
                href={`/certs/${activeTopic.certId}/topics/${activeTopic.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <span>Open Subject</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Centerpiece Interactive Topology Planner & Single-Step Form */}
      <LabTopologyPlanner
        plan={topologyPlan}
        activeIntegrations={builtLab.activeIntegrations}
        coreStepInstructions={activeTopic.labGuide.steps.map(
          (s) => s.instruction
        )}
      />

      {/* Unlocked Cumulative Integration Composer */}
      <section className="rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-50/70 via-white to-emerald-50/40 p-5 shadow-sm dark:border-blue-900/50 dark:from-blue-950/30 dark:via-zinc-900/80 dark:to-emerald-950/20 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                <Layers className="h-4 w-4" />
                Unlocked Cumulative Integration Composer
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Unlock className="h-3 w-3" />
                All {builtLab.availableIntegrations.length} Integrations Open
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                <Award className="h-3 w-3" />
                {effectiveMasteredIds.length}/{allTopics.length} Mastered (
                {MASTERY_THRESHOLD_PERCENT}%+ Auto-Included)
              </span>
            </div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {builtLab.activeIntegrations.length > 0
                ? `${builtLab.activeIntegrations.length} Cross-Topic Integration${builtLab.activeIntegrations.length === 1 ? '' : 's'} Active in Topology & Lab Guide`
                : 'Core Subject Lab Ready — Click Any Optional Integration Below to Expand Topology'}
            </h2>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-sm">
              Every lab and cross-protocol layer is unlocked from day one. Depending on the engineering challenge, joining an extra subject either layers advanced protocol, policy, or security constraints directly onto the existing topology or expands it with dedicated network elements and links. Topics verified at {MASTERY_THRESHOLD_PERCENT}%+ auto-enable by default.
            </p>
          </div>

          {builtLab.availableIntegrations.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAllIntegrationsEnabled(true)}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Enable All ({builtLab.availableIntegrations.length})
              </button>
              <button
                type="button"
                onClick={resetIntegrationsToMastered}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Mastered Defaults
              </button>
            </div>
          )}
        </div>

        {/* All Integrations Unlocked & Toggleable */}
        {builtLab.availableIntegrations.length > 0 ? (
          <div className="mt-5 border-t border-zinc-200/70 pt-4 dark:border-zinc-800">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
              <Unlock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                Cross-Topic Integration Layers ({builtLab.activeIntegrations.length}/
                {builtLab.availableIntegrations.length} Active — Click Any Card to Toggle)
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {builtLab.availableIntegrations.map((mod) => {
                const isMastered = masteredSet.has(mod.requiredMasteredTopicId);
                const isEnabled = enabledIntegrationIds.includes(mod.id);

                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => toggleIntegration(mod.id, isMastered)}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                      isEnabled
                        ? isMastered
                          ? 'border-emerald-500/70 bg-emerald-50/70 ring-1 ring-emerald-500/20 dark:border-emerald-600 dark:bg-emerald-950/30'
                          : 'border-violet-500/70 bg-violet-50/70 ring-1 ring-violet-500/20 dark:border-violet-500 dark:bg-violet-950/30'
                        : 'border-zinc-200 bg-white/85 hover:border-blue-400/70 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-blue-600/60'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                        isEnabled
                          ? isMastered
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-violet-600 bg-violet-600 text-white'
                          : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-950'
                      )}
                    >
                      {isEnabled && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-zinc-900/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-800 dark:bg-zinc-100/10 dark:text-zinc-200">
                          {mod.requiredBlueprintCode} {mod.requiredTopicTitle}
                        </span>
                        {isMastered ? (
                          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                            Mastered · Auto-Included
                          </span>
                        ) : (
                          <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                            Optional · Click to Add
                          </span>
                        )}
                      </div>
                      <span className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {mod.title}
                      </span>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {mod.addedDevices.length === 0 && mod.addedLinks.length === 0 ? (
                          <span className="rounded border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                            In-Place Topology Challenge
                          </span>
                        ) : (
                          <>
                            {mod.addedDevices.length > 0 && (
                              <span className="rounded border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                                +{mod.addedDevices.length} Node
                                {mod.addedDevices.length === 1 ? '' : 's'}:{' '}
                                {mod.addedDevices.map((d) => d.hostname).join(', ')}
                              </span>
                            )}
                            {mod.addedLinks.length > 0 && (
                              <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-300">
                                +{mod.addedLinks.length} Link
                                {mod.addedLinks.length === 1 ? '' : 's'}
                              </span>
                            )}
                          </>
                        )}
                        {mod.addedTunnels && mod.addedTunnels.length > 0 && (
                          <span className="rounded border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                            +{mod.addedTunnels.length} Tunnel
                            {mod.addedTunnels.length === 1 ? '' : 's'}
                          </span>
                        )}
                        {mod.addedZones && mod.addedZones.length > 0 && (
                          <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            +{mod.addedZones.length} Zone
                            {mod.addedZones.length === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      <span className="block text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {mod.topologyImpact}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-dashed border-zinc-300 bg-white/70 p-3.5 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900/50 dark:text-zinc-400">
            This topic uses a focused standalone topology plan. Explore the Base Topology, Step Ladder, and Goal Network views above.
          </div>
        )}
      </section>

      {/* Lab Header, Combined Objectives & Device Inventory */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                <FlaskConical className="h-4 w-4" />
                {activeTopic.blueprintCode} Cumulative Lab Blueprint
              </span>
              <span
                className={cn(
                  'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                  getDifficultyBadgeClasses(activeTopic.labGuide.difficulty)
                )}
              >
                {activeTopic.labGuide.difficulty}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                <Clock className="h-3 w-3" />~{totalMinutes}m
              </span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {activeTopic.labGuide.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
              <span className="text-zinc-500 dark:text-zinc-400">
                Active Steps:{' '}
              </span>
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                {builtLab.combinedSteps.length} steps
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyMarkdown}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors',
                copiedMarkdown
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200'
              )}
            >
              {copiedMarkdown ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied Markdown!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Lab Guide (Markdown)</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {/* Combined Objectives */}
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
              <ListChecks className="h-4 w-4 text-emerald-500" />
              Core & Cumulative Objectives
            </h3>
            <ul className="space-y-2">
              {builtLab.combinedObjectives.map((obj, idx) => {
                const isIntegrationObj = idx >= activeTopic.labGuide.objectives.length;
                return (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300"
                  >
                    {isIntegrationObj ? (
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{obj}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Device Inventory */}
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
              <Server className="h-4 w-4 text-blue-500" />
              Lab Device Inventory (
              {activeTopic.labGuide.devices.length +
                builtLab.addedElements.reduce(
                  (sum, g) => sum + g.devices.length,
                  0
                )}{' '}
              Elements)
            </h3>
            <div className="space-y-2">
              {activeTopic.labGuide.devices.map((dev) => (
                <div
                  key={dev.name}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                      {dev.name}
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {dev.role} • {dev.platform}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {dev.interfaces.map((iface) => (
                      <span
                        key={iface}
                        className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      >
                        {iface}
                      </span>
                    ))}
                  </div>
                </div>
              ))}

              {builtLab.addedElements.some((g) => g.devices.length > 0) && (
                <div className="pt-2">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Added Network Elements (Joined Subjects)</span>
                  </div>
                  <div className="space-y-2">
                    {builtLab.addedElements.flatMap((group) =>
                      group.devices.map((dev) => (
                        <div
                          key={`${group.integrationId}-${dev.id}`}
                          className="rounded-lg border border-violet-300/70 bg-violet-50/40 px-3 py-2 text-xs dark:border-violet-800/70 dark:bg-violet-950/20"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-violet-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                                +{group.blueprintCode}
                              </span>
                              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                                {dev.hostname}
                              </span>
                              {dev.loopbackIp && (
                                <span className="rounded bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] text-blue-700 dark:text-blue-300">
                                  Lo0: {dev.loopbackIp}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {dev.role} • {dev.platform}
                            </span>
                          </div>
                          {dev.interfaces.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {dev.interfaces.map((iface) => (
                                <span
                                  key={iface.name}
                                  className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-700 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700"
                                >
                                  {iface.name} ({iface.ipAddress})
                                  {iface.connectedTo ? ` → ${iface.connectedTo}` : ''}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Combined Troubleshooting Twists */}
      {builtLab.combinedTroubleshooting.length > 0 && (
        <section className="space-y-4">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              <Wrench className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              Troubleshooting Twists & Fault Scenarios
            </h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Core faults plus cross-protocol interaction twists from your active integrations
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {builtLab.combinedTroubleshooting.map((challenge, idx) => {
              const challengeKey = `${activeTopic.id}-tr-${idx}`;
              const revealed = Boolean(revealedChallenges[challengeKey]);

              return (
                <div
                  key={challengeKey}
                  className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Fault #{idx + 1}
                      </span>
                      <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {challenge.source}
                      </span>
                    </div>

                    <p className="text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                      {challenge.symptom}
                    </p>

                    {revealed && (
                      <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs leading-relaxed dark:border-zinc-800 dark:bg-zinc-950/60">
                        <div>
                          <span className="font-semibold text-rose-700 dark:text-rose-400">
                            Root Cause:{' '}
                          </span>
                          <span className="text-zinc-700 dark:text-zinc-300">
                            {challenge.rootCause}
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            Fix:{' '}
                          </span>
                          <span className="text-zinc-700 dark:text-zinc-300">
                            {challenge.fix}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleChallengeReveal(challengeKey)}
                    className="mt-3 inline-flex items-center gap-1.5 self-start rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    {revealed ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hide Diagnosis</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Reveal Root Cause & Fix</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
