import type { Topic } from '@/types/curriculum';
import type { BuiltLabSpec, LabBaseDevice, LabIntegrationModule, LabTopologyPlan } from '@/types/lab';
import { ENARSI_LAB_INTEGRATIONS } from '@/data/enarsi/lab-integrations';
import { getLabTopologyPlan } from '@/data/enarsi/lab-topologies';
import { buildIntegrationSteps, type PlannerStep } from '@/lib/topology-layout';

function formatResolvedStepCliHint(
  plan: LabTopologyPlan,
  step: PlannerStep
): string {
  const allDevices: LabBaseDevice[] = [
    ...plan.devices,
    ...(step.addedDevices ?? []),
  ];
  const devById = new Map(allDevices.map((d) => [d.id, d]));
  const addedIdSet = new Set((step.addedDevices ?? []).map((d) => d.id));

  const sections: string[] = [];

  for (const [nodeId, commands] of Object.entries(step.configDeltaByNode)) {
    const dev = devById.get(nodeId);
    const label = dev ? `${dev.hostname} (${dev.role})` : nodeId;
    if (addedIdSet.has(nodeId) && dev && dev.baseConfig.length > 0) {
      sections.push(
        [`! --- NEW ELEMENT: ${label} ---`, ...dev.baseConfig, '!', ...commands].join('\n')
      );
    } else {
      sections.push([`! --- ${label} ---`, ...commands].join('\n'));
    }
  }

  for (const dev of step.addedDevices ?? []) {
    if (!step.configDeltaByNode[dev.id] && dev.baseConfig.length > 0) {
      sections.push(
        [`! --- NEW ELEMENT: ${dev.hostname} (${dev.role}) ---`, ...dev.baseConfig].join('\n')
      );
    }
  }

  return sections.join('\n!\n');
}

function buildMarkdownExport(
  primaryTopic: Topic,
  plan: LabTopologyPlan,
  activeIntegrations: LabIntegrationModule[],
  integrationSteps: PlannerStep[],
  addedElements: BuiltLabSpec['addedElements'],
  combinedObjectives: string[],
  combinedSteps: BuiltLabSpec['combinedSteps'],
  combinedTroubleshooting: BuiltLabSpec['combinedTroubleshooting']
): string {
  const { labGuide } = primaryTopic;
  const totalEstimatedMinutes = labGuide.estimatedMinutes + activeIntegrations.length * 10;

  const lines: string[] = [
    `# Cumulative Lab: ${primaryTopic.blueprintCode} ${primaryTopic.title}`,
    '',
    `> **Lab Guide:** ${labGuide.title}  `,
    `> **Difficulty:** ${labGuide.difficulty} | **Estimated Time:** ~${totalEstimatedMinutes} min | **Topology Preset:** \`${labGuide.topologyPresetId}\``,
    '',
    '## Active Cross-Topic Integrations',
    '',
  ];

  if (activeIntegrations.length === 0) {
    lines.push(
      '_No cross-topic integrations are currently active for this lab. Toggle any available integration module in the lab builder to add new network elements and cumulative constraints._'
    );
  } else {
    for (const mod of activeIntegrations) {
      lines.push(
        `- **${mod.requiredBlueprintCode} ${mod.requiredTopicTitle}** — *${mod.title}*`
      );
    }
  }

  lines.push('', '## Lab Objectives', '');
  for (const objective of combinedObjectives) {
    lines.push(`- ${objective}`);
  }

  lines.push('', '## Base Device Inventory', '');
  for (const device of labGuide.devices) {
    lines.push(
      `- **${device.name}** (${device.role} — ${device.platform}): \`${device.interfaces.join('`, `')}\``
    );
  }

  const nonEmptyAddedElements = addedElements.filter(
    (group) => group.devices.length > 0 || group.links.length > 0
  );

  if (nonEmptyAddedElements.length > 0) {
    const allDevicesMap = new Map<string, LabBaseDevice>(
      plan.devices.map((d) => [d.id, d])
    );
    for (const group of nonEmptyAddedElements) {
      for (const dev of group.devices) {
        allDevicesMap.set(dev.id, dev);
      }
    }

    lines.push('', '## Added Network Elements (Joined Subjects)', '');
    for (const group of nonEmptyAddedElements) {
      lines.push(`### +${group.blueprintCode} ${group.topicTitle}`, '');
      for (const dev of group.devices) {
        const loText = dev.loopbackIp ? ` | Lo0: \`${dev.loopbackIp}\`` : '';
        const intfNames = dev.interfaces.map((i) => `${i.name} (${i.ipAddress})`).join('`, `');
        lines.push(
          `- **${dev.hostname}** (${dev.role} — ${dev.platform}${loText}): \`${intfNames || 'N/A'}\``
        );
      }
      for (const link of group.links) {
        const srcName = allDevicesMap.get(link.source)?.hostname ?? link.source;
        const dstName = allDevicesMap.get(link.target)?.hostname ?? link.target;
        lines.push(
          `  - Link \`${link.id}\`: **${srcName}** \`${link.sourceIntf}\` (${link.sourceIp ?? '—'}) ↔ **${dstName}** \`${link.targetIntf}\` (${link.targetIp ?? '—'}) — \`${link.subnet}\``
        );
      }
      lines.push('');
    }
  }

  lines.push('', '## Step-by-Step Procedure', '');
  combinedSteps.forEach((step, index) => {
    lines.push(
      `### Step ${index + 1}: ${step.title}`,
      `**Phase:** ${step.phase}`,
      '',
      step.instruction,
      ''
    );

    if (step.cliHint) {
      lines.push('```ios', step.cliHint, '```', '');
    }

    lines.push(
      `- **Verify:** \`${step.verificationCommand}\``,
      `- **Expected Result:** ${step.expectedResult}`,
      ''
    );
  });

  if (activeIntegrations.length > 0) {
    lines.push('## Cumulative Integration Config Snippets', '');
    integrationSteps.forEach((step, idx) => {
      const mod = activeIntegrations[idx];
      const stepDevMap = new Map<string, LabBaseDevice>(
        [...plan.devices, ...(step.addedDevices ?? [])].map((d) => [d.id, d])
      );
      lines.push(
        `### ${mod.requiredBlueprintCode} ${mod.requiredTopicTitle}: ${mod.title}`,
        `_${mod.topologyImpact}_`,
        ''
      );
      for (const [nodeId, cmds] of Object.entries(step.configDeltaByNode)) {
        const dev = stepDevMap.get(nodeId);
        const heading = dev ? `${dev.hostname} (${dev.role})` : nodeId;
        lines.push(`**${heading}**`, '```ios', ...cmds, '```', '');
      }
    });
  }

  lines.push('## Troubleshooting Challenges', '');
  combinedTroubleshooting.forEach((item, index) => {
    lines.push(
      `${index + 1}. **[${item.source}]**`,
      `   - **Symptom:** ${item.symptom}`,
      `   - **Root Cause:** ${item.rootCause}`,
      `   - **Fix:** ${item.fix}`,
      ''
    );
  });

  return lines.join('\n').trimEnd();
}

/**
 * Returns all cumulative lab integration modules applicable to a given topic ID.
 */
export function getIntegrationsForTopic(topicId: string): LabIntegrationModule[] {
  return ENARSI_LAB_INTEGRATIONS.filter((mod) =>
    mod.applicableToTopicIds.includes(topicId)
  );
}

/**
 * Composes a cumulative, multi-protocol ENARSI lab specification for a primary
 * topic by merging its core lab guide with any selected cross-topic integrations
 * (including their newly added network elements, links, and resolved configs).
 * All applicable integrations are unlocked immediately with no quiz/mastery gates.
 */
export function buildCumulativeLab(
  primaryTopic: Topic,
  masteredTopicIds: string[],
  enabledIntegrationIds?: string[]
): BuiltLabSpec {
  const masteredSet = new Set(masteredTopicIds);
  const availableIntegrations = getIntegrationsForTopic(primaryTopic.id);

  const masteredIntegrationIds: string[] = [];
  const masteredIntegrations: LabIntegrationModule[] = [];
  const optionalIntegrations: LabIntegrationModule[] = [];

  for (const mod of availableIntegrations) {
    if (masteredSet.has(mod.requiredMasteredTopicId)) {
      masteredIntegrationIds.push(mod.id);
      masteredIntegrations.push(mod);
    } else {
      optionalIntegrations.push(mod);
    }
  }

  const enabledSet = enabledIntegrationIds ? new Set(enabledIntegrationIds) : null;
  const activeIntegrations = enabledSet
    ? availableIntegrations.filter((mod) => enabledSet.has(mod.id))
    : masteredIntegrations;

  const lockedIntegrations: LabIntegrationModule[] = [];

  const includedMasteredTopicIds = Array.from(
    new Set(
      activeIntegrations
        .filter((mod) => masteredSet.has(mod.requiredMasteredTopicId))
        .map((mod) => mod.requiredMasteredTopicId)
    )
  );

  const plan = getLabTopologyPlan(primaryTopic.id);
  const integrationSteps = buildIntegrationSteps(plan, activeIntegrations);

  const addedElements: BuiltLabSpec['addedElements'] = integrationSteps.map(
    (step, idx) => {
      const mod = activeIntegrations[idx];
      return {
        integrationId: mod.id,
        blueprintCode: mod.requiredBlueprintCode,
        topicTitle: mod.requiredTopicTitle,
        devices: step.addedDevices ?? [],
        links: step.addedLinks ?? [],
      };
    }
  );

  const combinedObjectives: string[] = [
    ...primaryTopic.labGuide.objectives,
    ...activeIntegrations.map(
      (mod) =>
        `[${mod.requiredBlueprintCode} ${mod.requiredTopicTitle}] ${mod.title}: ${mod.summary}`
    ),
  ];

  const coreSteps: BuiltLabSpec['combinedSteps'] = primaryTopic.labGuide.steps.map(
    (step) => ({
      phase: `Core Lab (${primaryTopic.blueprintCode})`,
      title: step.title,
      instruction: step.instruction,
      cliHint: step.cliHint,
      verificationCommand: step.verificationCommand,
      expectedResult: step.expectedResult,
    })
  );

  const integrationCombinedSteps: BuiltLabSpec['combinedSteps'] =
    activeIntegrations.map((mod, idx) => {
      const step = integrationSteps[idx];
      const devMap = new Map(
        [...plan.devices, ...(step.addedDevices ?? [])].map((d) => [d.id, d])
      );
      const addedNodesDesc = (step.addedDevices ?? [])
        .map((d) => `${d.hostname} (${d.role})`)
        .join(', ');
      const addedLinksDesc = (step.addedLinks ?? [])
        .map((l) => {
          const src = devMap.get(l.source)?.hostname ?? l.source;
          const dst = devMap.get(l.target)?.hostname ?? l.target;
          return `${src} ${l.sourceIntf} ↔ ${dst} ${l.targetIntf} (${l.subnet})`;
        })
        .join('; ');
      const elementSummary =
        addedNodesDesc || addedLinksDesc
          ? ` Added elements: ${addedNodesDesc || 'None'} via ${addedLinksDesc || '—'}.`
          : '';

      return {
        phase: `Integration: ${mod.requiredBlueprintCode} ${mod.requiredTopicTitle}`,
        title: mod.title,
        instruction: `${mod.summary} Topology impact: ${mod.topologyImpact}${elementSummary}`,
        cliHint: formatResolvedStepCliHint(plan, step),
        verificationCommand: mod.verificationCommands.join(' | '),
        expectedResult: `All ${mod.requiredBlueprintCode} (${mod.requiredTopicTitle}) integration rules and newly attached elements operate cleanly alongside ${primaryTopic.blueprintCode} (${primaryTopic.title}).`,
      };
    });

  const combinedSteps = [...coreSteps, ...integrationCombinedSteps];

  const coreTroubleshooting: BuiltLabSpec['combinedTroubleshooting'] =
    primaryTopic.labGuide.troubleshootingChallenges.map((challenge) => ({
      source: `${primaryTopic.blueprintCode} ${primaryTopic.title}`,
      symptom: challenge.symptom,
      rootCause: challenge.rootCause,
      fix: challenge.fix,
    }));

  const integrationTroubleshooting: BuiltLabSpec['combinedTroubleshooting'] =
    activeIntegrations.map((mod) => ({
      source: `${mod.requiredBlueprintCode} × ${primaryTopic.blueprintCode} (${mod.title})`,
      symptom: mod.troubleshootingTwist,
      rootCause: `Cross-protocol interaction fault between ${mod.requiredTopicTitle} (${mod.requiredBlueprintCode}) and ${primaryTopic.title} (${primaryTopic.blueprintCode}).`,
      fix: `Run ${mod.verificationCommands.join(', ')} and reconcile the ${mod.requiredBlueprintCode} integration policy (${mod.topologyImpact}).`,
    }));

  const combinedTroubleshooting = [
    ...coreTroubleshooting,
    ...integrationTroubleshooting,
  ];

  const markdownExport = buildMarkdownExport(
    primaryTopic,
    plan,
    activeIntegrations,
    integrationSteps,
    addedElements,
    combinedObjectives,
    combinedSteps,
    combinedTroubleshooting
  );

  return {
    primaryTopicId: primaryTopic.id,
    primaryTitle: primaryTopic.title,
    includedMasteredTopicIds,
    availableIntegrations,
    masteredIntegrationIds,
    optionalIntegrations,
    activeIntegrations,
    lockedIntegrations,
    addedElements,
    combinedObjectives,
    combinedSteps,
    combinedTroubleshooting,
    markdownExport,
  };
}
