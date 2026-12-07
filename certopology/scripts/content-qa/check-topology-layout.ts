/**
 * Automated geometry & structural integrity audit for all logical lab topologies.
 *
 * Runs the pure layout engine (`src/lib/topology-layout.ts`) across every
 * ENARSI lab plan, every step (0..N, plus all applicable cumulative integration
 * layers with dynamically added network elements), and multiple zoom levels to
 * detect any overlapping cards, badges, tunnel arcs, tunnel labels,
 * link/subnet/interface pills, zone pills, or invalid device/link/interface wiring.
 *
 * Usage:
 *   npx jiti scripts/content-qa/check-topology-layout.ts
 *   npx jiti scripts/content-qa/check-topology-layout.ts --verbose
 */
import { ENARSI_LAB_TOPOLOGY_PLANS } from '../../src/data/enarsi/lab-topologies';
import { ENARSI_LAB_INTEGRATIONS } from '../../src/data/enarsi/lab-integrations';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  LOGICAL_SCALE,
  badgeStackHeight,
  buildIntegrationSteps,
  clamp,
  computeCumulativeState,
  computeDynamicStepLayout,
  computeLayoutGeometry,
  estimateTextWidth,
  getHudRects,
  rectsOverlap,
  sampleQuadratic,
  truncateText,
  type BoxRect,
} from '../../src/lib/topology-layout';

interface AuditIssue {
  severity: 'error' | 'warn';
  topicId: string;
  step: number;
  zoom: number;
  category: string;
  detail: string;
}

const verbose = process.argv.includes('--verbose');

function boxFromCenter(cx: number, cy: number, w: number, h: number): BoxRect {
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

function isOutOfBounds(r: BoxRect, canvasW: number, canvasH: number): boolean {
  return r.x < 0 || r.y < 0 || r.x + r.w > canvasW || r.y + r.h > canvasH;
}

const issues: AuditIssue[] = [];
let totalChecks = 0;

// Structural validation across all integration definitions
let zeroDevCount = 0;
let oneDevCount = 0;
let multiDevCount = 0;

for (const mod of ENARSI_LAB_INTEGRATIONS) {
  if (mod.addedDevices.length === 0) zeroDevCount++;
  else if (mod.addedDevices.length === 1) oneDevCount++;
  else multiDevCount++;

  if (mod.configSnippets.length === 0 && mod.addedDevices.length === 0) {
    issues.push({
      severity: 'error',
      topicId: mod.id,
      step: 0,
      zoom: 1,
      category: 'integration-structure',
      detail: `Integration ${mod.id} has neither configSnippets nor addedDevices`,
    });
  }
  if (mod.verificationCommands.length < 1) {
    issues.push({
      severity: 'error',
      topicId: mod.id,
      step: 0,
      zoom: 1,
      category: 'integration-structure',
      detail: `Integration ${mod.id} must define at least 1 verificationCommand`,
    });
  }
  if (mod.troubleshootingTwist.trim().length < 20) {
    issues.push({
      severity: 'error',
      topicId: mod.id,
      step: 0,
      zoom: 1,
      category: 'integration-structure',
      detail: `Integration ${mod.id} must define a detailed troubleshootingTwist`,
    });
  }
  for (const dev of mod.addedDevices) {
    const linked = mod.addedLinks.some(
      (l) => l.source === dev.id || l.target === dev.id
    );
    if (!linked) {
      issues.push({
        severity: 'error',
        topicId: mod.id,
        step: 0,
        zoom: 1,
        category: 'orphan-added-device',
        detail: `Added device ${dev.id} in ${mod.id} is not connected by any addedLink`,
      });
    }
  }
}

if (zeroDevCount === 0 || oneDevCount === 0 || multiDevCount === 0) {
  issues.push({
    severity: 'error',
    topicId: 'global',
    step: 0,
    zoom: 1,
    category: 'integration-distribution',
    detail: `Expected non-empty 0-dev, 1-dev, and 2+-dev extensions (got ${zeroDevCount}/${oneDevCount}/${multiDevCount})`,
  });
}

const plans = Object.values(ENARSI_LAB_TOPOLOGY_PLANS);

for (const plan of plans) {
  const applicableIntegrations = ENARSI_LAB_INTEGRATIONS.filter((m) =>
    m.applicableToTopicIds.includes(plan.topicId)
  );
  if (applicableIntegrations.length < 2) {
    issues.push({
      severity: 'error',
      topicId: plan.topicId,
      step: 0,
      zoom: 1,
      category: 'integration-coverage',
      detail: `Topic ${plan.topicId} has only ${applicableIntegrations.length} applicable integration(s); expected >= 2`,
    });
  }

  const integrationSteps = buildIntegrationSteps(plan, applicableIntegrations);
  const allSteps = [...plan.steps, ...integrationSteps];
  const maxStep = allSteps.reduce((m, s) => Math.max(m, s.stepNumber), 0);

  // Check for unresolved anchor:* tokens in generated step configs/checklists
  for (const step of integrationSteps) {
    for (const [nodeId, cmds] of Object.entries(step.configDeltaByNode)) {
      if (nodeId.startsWith('anchor:')) {
        issues.push({
          severity: 'error',
          topicId: plan.topicId,
          step: step.stepNumber,
          zoom: 1,
          category: 'unresolved-anchor',
          detail: `Unresolved anchor key ${nodeId} in configDeltaByNode`,
        });
      }
      for (const cmd of cmds) {
        if (cmd.includes('anchor:')) {
          issues.push({
            severity: 'error',
            topicId: plan.topicId,
            step: step.stepNumber,
            zoom: 1,
            category: 'unresolved-anchor',
            detail: `Unresolved anchor token in CLI line: "${cmd}"`,
          });
        }
      }
    }
    for (const chk of step.verificationChecklist) {
      if (chk.device.includes('anchor:')) {
        issues.push({
          severity: 'error',
          topicId: plan.topicId,
          step: step.stepNumber,
          zoom: 1,
          category: 'unresolved-anchor',
          detail: `Unresolved anchor token in verificationChecklist device: "${chk.device}"`,
        });
      }
    }
  }

  const scaledBaseDevices = plan.devices.map((d) => ({
    ...d,
    x: Math.round(d.x * LOGICAL_SCALE),
    y: Math.round(d.y * LOGICAL_SCALE),
  }));

  for (let step = 0; step <= maxStep; step++) {
    const cumulative = computeCumulativeState(allSteps, step);
    const {
      devices: stepDevices,
      links: visibleLinks,
      canvasW,
      canvasH,
    } = computeDynamicStepLayout(scaledBaseDevices, plan.links, cumulative);

    // Structural checks on every step
    const seenDeviceIds = new Set<string>();
    for (const dev of stepDevices) {
      if (seenDeviceIds.has(dev.id)) {
        issues.push({
          severity: 'error',
          topicId: plan.topicId,
          step,
          zoom: 1,
          category: 'duplicate-device',
          detail: `Duplicate device ID "${dev.id}"`,
        });
      }
      seenDeviceIds.add(dev.id);

      const allIntfs = [
        ...dev.interfaces,
        ...(cumulative.addedInterfacesByNode[dev.id] ?? []),
      ];
      const seenIntfs = new Set<string>();
      for (const intf of allIntfs) {
        const key = intf.name.toLowerCase();
        if (seenIntfs.has(key)) {
          issues.push({
            severity: 'error',
            topicId: plan.topicId,
            step,
            zoom: 1,
            category: 'duplicate-interface',
            detail: `Duplicate interface "${intf.name}" on device ${dev.hostname}`,
          });
        }
        seenIntfs.add(key);
      }
    }

    const seenLinkIds = new Set<string>();
    for (const link of visibleLinks) {
      if (seenLinkIds.has(link.id)) {
        issues.push({
          severity: 'error',
          topicId: plan.topicId,
          step,
          zoom: 1,
          category: 'duplicate-link',
          detail: `Duplicate link ID "${link.id}"`,
        });
      }
      seenLinkIds.add(link.id);

      if (link.source === link.target) {
        issues.push({
          severity: 'error',
          topicId: plan.topicId,
          step,
          zoom: 1,
          category: 'self-loop-link',
          detail: `Link "${link.id}" has identical source and target "${link.source}"`,
        });
      }
      if (!seenDeviceIds.has(link.source) || !seenDeviceIds.has(link.target)) {
        issues.push({
          severity: 'error',
          topicId: plan.topicId,
          step,
          zoom: 1,
          category: 'dangling-link',
          detail: `Link "${link.id}" references missing endpoint (${link.source} -> ${link.target})`,
        });
      }
    }

    const cardRects = stepDevices.map((d) => {
      const bH = badgeStackHeight((cumulative.nodeBadgesByNode[d.id] ?? []).length);
      return {
        id: d.id,
        hostname: d.hostname,
        cardRect: {
          x: d.x - CARD_WIDTH / 2,
          y: d.y - CARD_HEIGHT / 2,
          w: CARD_WIDTH,
          h: CARD_HEIGHT,
        } as BoxRect,
        fullRect: {
          x: d.x - CARD_WIDTH / 2,
          y: d.y - CARD_HEIGHT / 2,
          w: CARD_WIDTH,
          h: CARD_HEIGHT + bH,
        } as BoxRect,
        badgeRects: (cumulative.nodeBadgesByNode[d.id] ?? []).slice(0, 2).map((b, bIdx) => {
          const bLabel = truncateText(b.label, 24);
          const bW = estimateTextWidth(bLabel, 5.8, 16);
          return {
            label: b.label,
            rect: {
              x: d.x - bW / 2,
              y: d.y + CARD_HEIGHT / 2 + 6 + bIdx * 20,
              w: bW,
              h: 17,
            } as BoxRect,
          };
        }),
      };
    });

    // Check card-to-card (incl. badge) overlaps
    for (let i = 0; i < cardRects.length; i++) {
      for (let j = i + 1; j < cardRects.length; j++) {
        if (rectsOverlap(cardRects[i].fullRect, cardRects[j].fullRect, 0)) {
          issues.push({
            severity: 'error',
            topicId: plan.topicId,
            step,
            zoom: 1,
            category: 'card-card',
            detail: `${cardRects[i].hostname} overlaps ${cardRects[j].hostname}`,
          });
        }
      }
      if (isOutOfBounds(cardRects[i].fullRect, canvasW, canvasH)) {
        issues.push({
          severity: 'error',
          topicId: plan.topicId,
          step,
          zoom: 1,
          category: 'card-oob',
          detail: `${cardRects[i].hostname} out of bounds (${JSON.stringify(cardRects[i].fullRect)} in ${canvasW}x${canvasH})`,
        });
      }
    }

    const tunnelPillCentersAtZoom1 = new Map<string, { x: number; y: number }>();

    for (const zoom of [1, 1.5]) {
      totalChecks++;
      const labelScale = zoom > 1 ? 1 / Math.pow(zoom, 0.45) : 1;
      const ipLabelScale =
        zoom < 1 ? clamp(Math.pow(zoom, 0.85), 0.68, 1) : labelScale;

      const geom = computeLayoutGeometry({
        devices: stepDevices,
        links: visibleLinks,
        cumulative,
        labelScale,
        ipLabelScale,
        canvasW,
        canvasH,
      });

      const deviceMap = new Map(stepDevices.map((d) => [d.id, d]));

      // Check tunnel arcs vs bystander device cards/badges
      if (zoom === 1) {
        for (const rt of geom.renderedTunnels) {
          const src = deviceMap.get(rt.sourceId);
          const dst = deviceMap.get(rt.targetId);
          if (!src || !dst) continue;
          const ctrl = { x: rt.arc.cx, y: rt.arc.cy };
          for (const card of cardRects) {
            if (card.id === rt.sourceId || card.id === rt.targetId) continue;
            let hit = false;
            for (let t = 0.08; t <= 0.92; t += 0.04) {
              const p = sampleQuadratic(src, ctrl, dst, t);
              const ptRect: BoxRect = { x: p.x - 4, y: p.y - 4, w: 8, h: 8 };
              if (rectsOverlap(ptRect, card.fullRect, 0)) {
                hit = true;
                break;
              }
            }
            if (hit) {
              issues.push({
                severity: 'error',
                topicId: plan.topicId,
                step,
                zoom,
                category: 'tunnel-arc-card',
                detail: `Tunnel "${rt.tunnel.label}" (${rt.sourceId}->${rt.targetId}) arc crosses bystander ${card.hostname}`,
              });
            }
          }
        }
      }

      // Collect all pills for overlap checking
      const allPills: { kind: string; id: string; rect: BoxRect }[] = [];

      for (const rz of geom.renderedZones) {
        const rect: BoxRect = {
          x: rz.pillX,
          y: rz.pillY,
          w: rz.pillWidth,
          h: rz.pillHeight,
        };
        allPills.push({ kind: 'zone', id: rz.zone.label, rect });
      }

      for (const rl of geom.renderedLinks) {
        allPills.push({
          kind: 'subnet',
          id: `${rl.link.id}:${rl.link.subnet}`,
          rect: boxFromCenter(rl.subnetPos.cx, rl.subnetPos.cy, rl.subnetPos.w, rl.subnetPos.h),
        });
        if (rl.overlay && rl.overlayPos) {
          allPills.push({
            kind: 'link-overlay',
            id: `${rl.link.id}:${rl.overlay.protocolBadge}`,
            rect: boxFromCenter(rl.overlayPos.cx, rl.overlayPos.cy, rl.overlayPos.w, rl.overlayPos.h),
          });
        }
        allPills.push({
          kind: 'intf',
          id: `${rl.link.id}:src:${rl.link.sourceIntf}`,
          rect: boxFromCenter(rl.srcIntfPos.cx, rl.srcIntfPos.cy, rl.srcIntfPos.w, rl.srcIntfPos.h),
        });
        allPills.push({
          kind: 'intf',
          id: `${rl.link.id}:dst:${rl.link.targetIntf}`,
          rect: boxFromCenter(rl.dstIntfPos.cx, rl.dstIntfPos.cy, rl.dstIntfPos.w, rl.dstIntfPos.h),
        });
      }

      for (const rt of geom.renderedTunnels) {
        const rect = boxFromCenter(rt.pillCx, rt.pillCy, rt.pillW, rt.pillH);
        allPills.push({
          kind: 'tunnel',
          id: `${rt.tunnel.id}("${rt.tunnel.label}")`,
          rect,
        });
        if (zoom === 1) {
          tunnelPillCentersAtZoom1.set(rt.tunnel.id, { x: rt.pillCx, y: rt.pillCy });
        } else {
          const z1 = tunnelPillCentersAtZoom1.get(rt.tunnel.id);
          if (z1) {
            const jump = Math.hypot(rt.pillCx - z1.x, rt.pillCy - z1.y);
            if (jump > 26) {
              issues.push({
                severity: 'warn',
                topicId: plan.topicId,
                step,
                zoom,
                category: 'zoom-jump',
                detail: `Tunnel "${rt.tunnel.label}" pill jumped ${jump.toFixed(1)}px between 100% and 150% zoom`,
              });
            }
          }
        }
      }

      // Check pills vs HUD overlays and canvas bounds
      const hudRects = getHudRects(canvasW, canvasH);
      for (const pill of allPills) {
        if (isOutOfBounds(pill.rect, canvasW, canvasH)) {
          issues.push({
            severity: 'error',
            topicId: plan.topicId,
            step,
            zoom,
            category: `${pill.kind}-oob`,
            detail: `${pill.kind} "${pill.id}" out of canvas bounds (${canvasW}x${canvasH})`,
          });
        }
        for (const hud of hudRects) {
          if (rectsOverlap(pill.rect, hud.rect, 0)) {
            issues.push({
              severity: pill.kind === 'tunnel' ? 'error' : 'warn',
              topicId: plan.topicId,
              step,
              zoom,
              category: `${pill.kind}-vs-hud`,
              detail: `${pill.kind} "${pill.id}" overlaps ${hud.label}`,
            });
          }
        }
      }

      // Check pills vs device cards/badges
      for (const pill of allPills) {
        for (const card of cardRects) {
          if (rectsOverlap(pill.rect, card.cardRect, 0)) {
            issues.push({
              severity: pill.kind === 'tunnel' || pill.kind === 'zone' ? 'error' : 'warn',
              topicId: plan.topicId,
              step,
              zoom,
              category: `${pill.kind}-vs-card`,
              detail: `${pill.kind} "${pill.id}" overlaps device card ${card.hostname}`,
            });
          }
          for (const badge of card.badgeRects) {
            if (rectsOverlap(pill.rect, badge.rect, 0)) {
              issues.push({
                severity: pill.kind === 'tunnel' ? 'error' : 'warn',
                topicId: plan.topicId,
                step,
                zoom,
                category: `${pill.kind}-vs-badge`,
                detail: `${pill.kind} "${pill.id}" overlaps ${card.hostname} badge "${badge.label}"`,
              });
            }
          }
        }
      }

      // Check pill vs pill
      for (let i = 0; i < allPills.length; i++) {
        for (let j = i + 1; j < allPills.length; j++) {
          const a = allPills[i];
          const b = allPills[j];
          if (rectsOverlap(a.rect, b.rect, 0)) {
            const isCritical =
              a.kind === 'tunnel' ||
              b.kind === 'tunnel' ||
              (a.kind === 'zone' && b.kind === 'zone');
            issues.push({
              severity: isCritical ? 'error' : 'warn',
              topicId: plan.topicId,
              step,
              zoom,
              category: `${a.kind}-vs-${b.kind}`,
              detail: `${a.kind} "${a.id}" overlaps ${b.kind} "${b.id}"`,
            });
          }
        }
      }
    }
  }
}

const errors = issues.filter((i) => i.severity === 'error');
const warns = issues.filter((i) => i.severity === 'warn');

console.log(
  `Audited ${plans.length} labs (${totalChecks} step×zoom layouts, ${ENARSI_LAB_INTEGRATIONS.length} integrations: ${zeroDevCount} 0-dev / ${oneDevCount} 1-dev / ${multiDevCount} 2+-dev): ${errors.length} errors, ${warns.length} warnings.`
);

const byCategory = new Map<string, number>();
for (const issue of issues) {
  byCategory.set(issue.category, (byCategory.get(issue.category) ?? 0) + 1);
}
for (const [cat, count] of [...byCategory.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${cat}: ${count}`);
}

if (verbose || errors.length > 0) {
  console.log('\n--- ERRORS ---');
  for (const e of errors.slice(0, 80)) {
    console.log(
      `[ERR] ${e.topicId} step=${e.step} zoom=${e.zoom} (${e.category}): ${e.detail}`
    );
  }
  if (errors.length > 80) {
    console.log(`... and ${errors.length - 80} more errors`);
  }
}

if (verbose && warns.length > 0) {
  console.log('\n--- WARNINGS ---');
  for (const w of warns.slice(0, 80)) {
    console.log(
      `[WARN] ${w.topicId} step=${w.step} zoom=${w.zoom} (${w.category}): ${w.detail}`
    );
  }
  if (warns.length > 80) {
    console.log(`... and ${warns.length - 80} more warnings`);
  }
}

if (errors.length > 0) {
  process.exitCode = 1;
}
