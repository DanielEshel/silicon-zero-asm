/**
 * SILICON ZERO — Calm 2-Panel Pastel Application Controller
 */

import { assemble } from './cpu/assembler.js';
import { CPU } from './cpu/vm.js';
import { toI16, toU16, formatHex } from './cpu/isa.js';
import { CHAPTERS, LEVELS } from './curriculum/levels.js';
import { EXAMPLES } from './curriculum/examples.js';
import { CodeEditor } from './ui/editor.js';
import { CpuVisualizer } from './ui/cpuView.js';
import { HardwareLabs } from './ui/labs.js';
import { ReferenceDrawer } from './ui/reference.js';
import { sound } from './ui/audio.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const STORAGE_KEY = 'silicon_zero_progress_v1';

const RANKS = [
  { minXp: 0, title: 'Transistor' },
  { minXp: 150, title: 'Logic Gate' },
  { minXp: 400, title: 'Register Jockey' },
  { minXp: 800, title: 'ALU Operator' },
  { minXp: 1350, title: 'Pointer Wrangler' },
  { minXp: 2000, title: 'Stack Architect' },
  { minXp: 2700, title: 'Silicon Master' },
  { minXp: 3200, title: 'Assembly Unit' },
];

function getRank(xp) {
  let rank = RANKS[0].title;
  for (const r of RANKS) {
    if (xp >= r.minXp) rank = r.title;
  }
  return rank;
}

class App {
  constructor() {
    this.progress = this.loadProgress();
    this.mode = 'campaign'; // 'campaign' | 'labs' | 'sandbox'
    this.focusTab = 'lesson'; // 'lesson' | 'cpu' | 'io' | 'tests'
    this.currentLevelIdx = this.progress.lastLevelIdx || 0;
    this.currentExampleId = EXAMPLES[0].id;
    this.sandboxCustomCode = null;
    this.activeTestIdx = 0;
    this.confirmAction = null;
    this.lastCheckedInstrCount = null;
    this.revealedHints = 0;
    this.lastTestResults = null;

    this.cpu = new CPU();
    this.running = false;
    this.runTimer = null;
    this.needsAssemble = true;

    // DOM
    this.elWorkbench = document.getElementById('workbench-view');
    this.elLabsView = document.getElementById('labs-view');
    this.elGoalStrip = document.getElementById('goal-strip');
    this.elFocusTabs = document.getElementById('focus-tabs');
    this.elFocusBody = document.getElementById('focus-body');
    this.elBanner = document.getElementById('status-banner');
    this.elBtnStepBack = document.getElementById('btn-step-back');
    this.elBtnStep = document.getElementById('btn-step');
    this.elBtnRun = document.getElementById('btn-run');
    this.elBtnReset = document.getElementById('btn-reset');
    this.elBtnTest = document.getElementById('btn-test');
    this.elSpeed = document.getElementById('speed-select');
    this.elNavProgress = document.getElementById('nav-progress');
    this.elRankName = document.getElementById('rank-name');
    this.elRankXp = document.getElementById('rank-xp');
    this.elSoundBtn = document.getElementById('btn-sound');
    this.elDrawerToggle = document.getElementById('btn-drawer-toggle');
    this.elDrawerToggleLabel = document.getElementById('drawer-toggle-label');
    this.elPickerOverlay = document.getElementById('picker-overlay');
    this.elPickerTitle = document.getElementById('picker-title');
    this.elPickerSub = document.getElementById('picker-sub');
    this.elPickerBody = document.getElementById('picker-body');

    this.editor = new CodeEditor(document.getElementById('editor-mount'), {
      onChange: (code) => {
        this.needsAssemble = true;
        this.confirmAction = null;
        this.hideBanner();
        if (this.mode === 'campaign') {
          this.progress.savedCode[this.currentLevel().id] = code;
          this.saveProgress();
        } else if (this.mode === 'sandbox') {
          this.sandboxCustomCode = code;
        }
      },
      onBreakpointToggle: () => sound.click(),
    });

    this.cpuView = new CpuVisualizer();
    this.labs = new HardwareLabs(this.elLabsView);
    this.refDrawer = new ReferenceDrawer(document.getElementById('ref-drawer-mount'), {
      onInsert: (snippet) => {
        if (this.mode === 'labs') this.setMode('sandbox');
        this.editor.insertText(snippet);
      },
    });

    this.bindEvents();
    this.updateRankUI();
    this.loadLevel(this.currentLevelIdx);
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          completed: p.completed || {},
          savedCode: p.savedCode || {},
          lastLevelIdx: Number(p.lastLevelIdx || 0),
        };
      }
    } catch { /* ignore */ }
    return { completed: {}, savedCode: {}, lastLevelIdx: 0 };
  }

  saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch { /* ignore */ }
  }

  currentLevel() {
    return LEVELS[this.currentLevelIdx] || LEVELS[0];
  }

  bindEvents() {
    document.getElementById('mode-nav').addEventListener('click', (e) => {
      const btn = e.target.closest('.mode-btn');
      if (!btn) return;
      sound.click();
      this.setMode(btn.dataset.mode);
    });

    this.elDrawerToggle.addEventListener('click', () => {
      sound.click();
      this.openPicker();
    });
    document.getElementById('picker-close').addEventListener('click', () => this.closePicker());
    document.getElementById('picker-backdrop').addEventListener('click', () => this.closePicker());

    document.getElementById('btn-manual').addEventListener('click', () => {
      sound.click();
      this.refDrawer.open();
    });

    this.elSoundBtn.addEventListener('click', () => {
      sound.enabled = !sound.enabled;
      this.elSoundBtn.textContent = sound.enabled ? '🔊' : '🔇';
    });

    this.elBtnStep.addEventListener('click', () => this.stepOnce());
    this.elBtnStepBack.addEventListener('click', () => this.stepBack());
    this.elBtnRun.addEventListener('click', () => this.toggleRun());
    this.elBtnReset.addEventListener('click', () => this.resetCpu());
    this.elBtnTest.addEventListener('click', () => this.verifyCurrentLevel());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'F10' && this.mode !== 'labs') {
        e.preventDefault();
        this.stepOnce();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && this.mode !== 'labs') {
        e.preventDefault();
        if (this.mode === 'campaign') this.verifyCurrentLevel();
        else this.toggleRun();
      } else if (e.key === 'Escape') {
        this.confirmAction = null;
        this.closePicker();
        this.refDrawer.close();
      }
    });
  }

  setMode(newMode) {
    this.stopRun();
    this.closePicker();
    this.mode = newMode;
    document.querySelectorAll('#mode-nav .mode-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === newMode);
    });

    if (newMode === 'labs') {
      this.elWorkbench.classList.add('hidden');
      this.elLabsView.classList.remove('hidden');
      this.elDrawerToggle.classList.add('hidden');
      return;
    }

    this.elLabsView.classList.add('hidden');
    this.elWorkbench.classList.remove('hidden');
    this.elDrawerToggle.classList.remove('hidden');
    this.elBtnTest.classList.toggle('hidden', newMode !== 'campaign');
    this.elDrawerToggleLabel.textContent = newMode === 'campaign' ? '☰ Levels' : `☰ Examples (${EXAMPLES.length})`;

    if (newMode === 'campaign') {
      this.loadLevel(this.currentLevelIdx);
    } else {
      if (this.sandboxCustomCode !== null) {
        this.restoreSandbox();
      } else {
        const ex = EXAMPLES.find(x => x.id === this.currentExampleId) || EXAMPLES[0];
        this.loadExample(ex.id);
      }
    }
  }

  loadLevel(idx) {
    this.stopRun();
    this.currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    this.progress.lastLevelIdx = this.currentLevelIdx;
    this.saveProgress();

    const lvl = this.currentLevel();
    this.activeTestIdx = 0;
    this.confirmAction = null;
    this.lastCheckedInstrCount = null;
    this.revealedHints = 0;
    this.lastTestResults = null;
    this.focusTab = 'lesson';
    this.hideBanner();

    const code = this.progress.savedCode[lvl.id] ?? lvl.starterCode;
    this.editor.setValue(code);
    this.cpuView.setHighlightRam(lvl.highlightRam || null);
    this.needsAssemble = true;
    this.resetCpu(false);
    this.renderGoalStrip();
    this.renderFocusPanel();
  }

  restoreSandbox() {
    this.stopRun();
    const ex = EXAMPLES.find(x => x.id === this.currentExampleId);
    this.focusTab = ex && (ex.category === 'Hardware & MMIO' || ex.category === 'Strings & I/O') ? 'io' : 'cpu';
    this.cpuView.ioSubTab = 'io';
    this.hideBanner();
    this.editor.setValue(this.sandboxCustomCode ?? '');
    this.cpuView.setHighlightRam(null);
    this.needsAssemble = true;
    this.resetCpu(false);
    this.renderGoalStrip();
    this.renderFocusPanel();
  }

  loadExample(id) {
    this.stopRun();
    const ex = EXAMPLES.find(x => x.id === id) || EXAMPLES[0];
    this.currentExampleId = ex.id;
    this.sandboxCustomCode = ex.code;
    this.focusTab = ex.category === 'Hardware & MMIO' || ex.category === 'Strings & I/O' ? 'io' : 'cpu';
    this.cpuView.ioSubTab = 'io';
    this.hideBanner();
    this.editor.setValue(ex.code);
    this.cpuView.setHighlightRam(null);
    this.needsAssemble = true;
    this.resetCpu(false);
    this.renderGoalStrip();
    this.renderFocusPanel();
  }

  ensureAssembled() {
    if (!this.needsAssemble) return true;
    try {
      const assembled = assemble(this.editor.getValue());
      const lvl = this.currentLevel();
      const setup = this.mode === 'campaign'
        ? (lvl.tests[this.activeTestIdx]?.setup || lvl.tests[0]?.setup || {})
        : {};
      this.cpu.load(assembled, setup);
      this.needsAssemble = false;
      this.editor.setErrorLine(null);
      this.hideBanner();
      this.syncUI();
      return true;
    } catch (err) {
      sound.error();
      this.editor.setErrorLine(err.line || null);
      const detail = escapeHtml(err.detail || err.message);
      const hint = err.hint ? ` — <em>${escapeHtml(err.hint)}</em>` : '';
      this.showBanner('error', `<b>Line ${err.line || '?'}:</b> ${detail}${hint}`);
      return false;
    }
  }

  resetCpu(rerenderFocus = true) {
    this.stopRun();
    this.needsAssemble = true;
    this.ensureAssembled();
    if (rerenderFocus) this.renderFocusPanel();
  }

  switchToRunTab() {
    if (this.focusTab === 'lesson' || this.focusTab === 'tests') {
      if (this.mode === 'campaign' && this.currentLevel().defaultRunTab === 'io') {
        this.focusTab = 'io';
        this.cpuView.ioSubTab = 'io';
      } else {
        this.focusTab = 'cpu';
      }
    }
  }

  stepOnce() {
    this.stopRun();
    if (!this.ensureAssembled()) return;
    if (this.cpu.halted) {
      this.resetCpu();
      return;
    }
    this.switchToRunTab();
    this.cpu.step();
    sound.tick();
    this.syncUI();
    if (this.cpu.error) {
      sound.error();
      this.showBanner('error', `<b>Runtime Error (Line ${this.cpu.error.line}):</b> ${escapeHtml(this.cpu.error.detail)}`);
    }
  }

  stepBack() {
    this.stopRun();
    if (this.cpu.stepBack()) {
      sound.click();
      this.hideBanner();
      this.syncUI();
    }
  }

  toggleRun() {
    if (this.running) {
      this.stopRun();
      return;
    }
    if (this.cpu.halted) this.needsAssemble = true;
    if (!this.ensureAssembled()) return;

    this.switchToRunTab();

    this.running = true;
    this.elBtnRun.textContent = '⏸ Pause';
    this.elBtnRun.classList.add('running');

    const delay = Number(this.elSpeed.value);
    if (delay === 0) {
      const res = this.cpu.run(50000, this.editor.breakpoints);
      this.stopRun();
      this.syncUI();
      if (res.reason === 'error') {
        sound.error();
        this.showBanner('error', `<b>Runtime Error (Line ${res.error.line}):</b> ${escapeHtml(res.error.detail)}`);
      } else if (res.reason === 'timeout') {
        sound.error();
        this.showBanner('error', '<b>Infinite Loop Detected!</b> Stopped after 50,000 cycles.');
      } else if (res.reason === 'breakpoint') {
        this.showBanner('success', `Paused at breakpoint on line ${res.line}.`);
      }
      return;
    }

    let stepsThisRun = 0;
    const tick = () => {
      if (!this.running) return;
      const nextInstr = this.cpu.program?.instructions[this.cpu.pc];
      if (stepsThisRun > 0 && nextInstr && this.editor.breakpoints.has(nextInstr.line)) {
        this.stopRun();
        this.showBanner('success', `Paused at breakpoint on line ${nextInstr.line}.`);
        return;
      }
      this.cpu.step();
      stepsThisRun++;
      this.syncUI();
      if (this.cpu.error) {
        sound.error();
        this.showBanner('error', `<b>Runtime Error (Line ${this.cpu.error.line}):</b> ${escapeHtml(this.cpu.error.detail)}`);
        this.stopRun();
        return;
      }
      if (this.cpu.halted) {
        this.stopRun();
        return;
      }
      this.runTimer = setTimeout(tick, Number(this.elSpeed.value));
    };
    tick();
  }

  stopRun() {
    this.running = false;
    if (this.runTimer) {
      clearTimeout(this.runTimer);
      this.runTimer = null;
    }
    this.elBtnRun.textContent = '▶ Run';
    this.elBtnRun.classList.remove('running');
  }

  syncUI() {
    const instr = !this.cpu.halted ? this.cpu.program?.instructions[this.cpu.pc] : null;
    this.editor.setActiveLine(instr ? instr.line : null);
    this.elBtnStepBack.disabled = !this.cpu.canStepBack();
    this.renderFocusPanel();
  }

  verifyCurrentLevel() {
    this.stopRun();
    const lvl = this.currentLevel();
    let assembled;
    try {
      assembled = assemble(this.editor.getValue());
      this.editor.setErrorLine(null);
    } catch (err) {
      sound.error();
      this.editor.setErrorLine(err.line || null);
      const detail = escapeHtml(err.detail || err.message);
      const hint = err.hint ? ` — <em>${escapeHtml(err.hint)}</em>` : '';
      this.showBanner('error', `<b>Line ${err.line || '?'}:</b> ${detail}${hint}`);
      return;
    }

    const results = [];
    let allPassed = true;

    for (const tc of lvl.tests) {
      const sim = new CPU(0);
      sim.load(assembled, tc.setup || {});
      const outcome = sim.run(50000);

      const diffs = [];
      if (outcome.reason === 'error') {
        diffs.push(`Runtime Error (Line ${outcome.error.line}): ${outcome.error.detail}`);
      } else if (outcome.reason === 'timeout') {
        diffs.push('Timed out (possible infinite loop)');
      } else {
        const exp = tc.expect || {};
        if (exp.regs) {
          for (const [r, want] of Object.entries(exp.regs)) {
            if (toU16(sim.regs[r]) !== toU16(want)) {
              diffs.push(`${r}: expected ${toI16(want)}, got ${toI16(sim.regs[r])}`);
            }
          }
        }
        if (exp.ram) {
          for (const [addrStr, want] of Object.entries(exp.ram)) {
            const addr = Number(addrStr);
            if (toU16(sim.ram[addr]) !== toU16(want)) {
              diffs.push(`RAM[${formatHex(addr, 2)}]: expected ${toI16(want)}, got ${toI16(sim.ram[addr])}`);
            }
          }
        }
        if (exp.strings) {
          for (const { addr, text } of exp.strings) {
            let actual = '';
            for (let i = 0; i < text.length + 16; i++) {
              const ch = sim.ram[(addr + i) & 0xFF];
              if (ch === 0) break;
              actual += String.fromCharCode(ch & 0xFF);
            }
            if (actual !== text) {
              diffs.push(`String@${formatHex(addr, 2)}: expected "${text}", got "${actual}"`);
            }
          }
        }
        if (typeof exp.output === 'string' && sim.output !== exp.output) {
          diffs.push(`Console: expected "${exp.output}", got "${sim.output}"`);
        }
      }

      const pass = diffs.length === 0;
      if (!pass) allPassed = false;
      results.push({ name: tc.name, pass, diffs, cycles: sim.cycles });
    }

    this.lastTestResults = results;
    this.lastCheckedInstrCount = assembled.instructions.length;
    const firstFailedIdx = results.findIndex(r => !r.pass);
    this.activeTestIdx = firstFailedIdx >= 0 ? firstFailedIdx : 0;
    this.cpu.load(assembled, lvl.tests[this.activeTestIdx]?.setup || {});
    this.cpu.run(50000);
    this.needsAssemble = false;

    this.focusTab = 'tests';
    this.syncUI();

    if (allPassed) {
      sound.success();
      const instrCount = assembled.instructions.length;
      const stars = instrCount <= (lvl.parInstructions || 999) ? 3 : 2;
      const prev = this.progress.completed[lvl.id];
      this.progress.completed[lvl.id] = {
        stars: Math.max(prev?.stars || 0, stars),
        xp: lvl.xp,
      };
      this.saveProgress();
      this.updateRankUI();
      this.renderGoalStrip();

      const hasNext = this.currentLevelIdx < LEVELS.length - 1;
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      this.showBanner(
        'success',
        `<span><b>Level Complete!</b> ${starStr} · +${lvl.xp} XP</span>` +
        (hasNext ? `<button class="btn-primary" id="btn-next-lvl">Next Level →</button>` : `<span>🏆 You conquered Silicon Zero!</span>`)
      );
      const nextBtn = document.getElementById('btn-next-lvl');
      if (nextBtn) nextBtn.addEventListener('click', () => this.loadLevel(this.currentLevelIdx + 1));
    } else {
      sound.error();
      const failedCount = results.filter(r => !r.pass).length;
      this.showBanner('error', `<b>${failedCount} of ${results.length} test${results.length === 1 ? '' : 's'} failed.</b> Check the Tests tab on the right.`);
    }
  }

  updateRankUI() {
    const doneIds = Object.keys(this.progress.completed);
    let xp = 0;
    for (const id of doneIds) xp += this.progress.completed[id].xp || 0;
    this.elNavProgress.textContent = `${doneIds.length}/${LEVELS.length}`;
    this.elRankName.textContent = getRank(xp);
    this.elRankXp.textContent = `${xp} XP`;
  }

  showBanner(type, html) {
    this.elBanner.className = `status-banner ${type}`;
    this.elBanner.innerHTML = html;
  }

  hideBanner() {
    this.elBanner.className = 'status-banner hidden';
    this.elBanner.innerHTML = '';
  }

  renderGoalStrip() {
    if (this.mode === 'campaign') {
      const lvl = this.currentLevel();
      const comp = this.progress.completed[lvl.id];
      const starsHtml = comp ? `<span class="goal-stars" title="Completed">${'★'.repeat(comp.stars)}</span>` : '';
      this.elGoalStrip.innerHTML = `
        <div class="goal-strip-left">
          <span class="goal-pill">${lvl.id}</span>
          <span class="goal-text">${lvl.goal}</span>
        </div>
        <div class="goal-nav">
          ${starsHtml}
          <button class="btn-tiny-nav" id="btn-prev-lvl" ${this.currentLevelIdx === 0 ? 'disabled' : ''} title="Previous Level">‹ Prev</button>
          <button class="btn-tiny-nav" id="btn-next-lvl-top" ${this.currentLevelIdx >= LEVELS.length - 1 ? 'disabled' : ''} title="Next Level">Next ›</button>
        </div>
      `;
      this.elGoalStrip.querySelector('#btn-prev-lvl').addEventListener('click', () => {
        sound.click();
        this.loadLevel(this.currentLevelIdx - 1);
      });
      this.elGoalStrip.querySelector('#btn-next-lvl-top').addEventListener('click', () => {
        sound.click();
        this.loadLevel(this.currentLevelIdx + 1);
      });
    } else {
      const ex = EXAMPLES.find(x => x.id === this.currentExampleId);
      this.elGoalStrip.innerHTML = `
        <div class="goal-strip-left">
          <span class="goal-pill">SANDBOX</span>
          <span class="goal-text">${ex ? `<b>${escapeHtml(ex.title)}</b> — ${escapeHtml(ex.description)}` : 'Free-Play Assembly Sandbox'}</span>
        </div>
      `;
    }
  }

  renderFocusPanel() {
    const tabs = this.mode === 'campaign'
      ? [
          { id: 'lesson', label: 'Lesson' },
          { id: 'cpu', label: 'CPU' },
          { id: 'io', label: 'Screen & RAM' },
          { id: 'tests', label: 'Tests' },
        ]
      : [
          { id: 'cpu', label: 'CPU' },
          { id: 'io', label: 'Screen & RAM' },
        ];

    if (!tabs.some(t => t.id === this.focusTab)) {
      this.focusTab = tabs[0].id;
    }

    const hasIoActivity = this.cpu.output.length > 0 || (this.cpu.lastEvent?.memWrite !== null && this.cpu.lastEvent?.memWrite !== undefined);

    this.elFocusTabs.innerHTML = tabs.map(t => {
      const dot = t.id === 'io' && hasIoActivity && this.focusTab !== 'io' ? '<span class="tab-dot" title="New Console/RAM activity"></span>' : '';
      return `<button class="focus-tab${this.focusTab === t.id ? ' active' : ''}" data-ftab="${t.id}">${t.label}${dot}</button>`;
    }).join('');

    this.elFocusTabs.querySelectorAll('.focus-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        this.confirmAction = null;
        this.focusTab = btn.dataset.ftab;
        this.renderFocusPanel();
      });
    });

    if (this.focusTab === 'lesson') {
      this.renderLessonTab();
    } else if (this.focusTab === 'cpu') {
      this.cpuView.renderCpuTab(this.elFocusBody, this.cpu, {
        onOpenStack: () => {
          this.focusTab = 'io';
          this.cpuView.ioSubTab = 'stack';
          this.renderFocusPanel();
        },
      });
    } else if (this.focusTab === 'io') {
      this.cpuView.renderMemoryTab(this.elFocusBody, this.cpu);
    } else if (this.focusTab === 'tests') {
      this.renderTestsTab();
    }
  }

  renderLessonTab() {
    const lvl = this.currentLevel();
    const chap = CHAPTERS.find(c => c.id === lvl.chapter) || CHAPTERS[0];
    const hintsHtml = lvl.hints.slice(0, this.revealedHints).map((h, i) =>
      `<div class="hint-item"><b>Hint ${i + 1}:</b> ${h}</div>`
    ).join('');

    const resetLabel = this.confirmAction === 'reset' ? 'Confirm Reset?' : 'Reset Starter Code';
    const solLabel = this.confirmAction === 'solution' ? 'Confirm Show Solution?' : 'Show Solution';

    this.elFocusBody.innerHTML = `
      <div class="lesson-wrap">
        <div class="lesson-head">
          <div>
            <div class="lesson-kicker">Chapter ${chap.id} · ${chap.title}</div>
            <div class="lesson-title">${lvl.id} — ${lvl.title}</div>
          </div>
          <div class="lesson-meta-pill" title="Finish within ${lvl.parInstructions} instructions for 3 stars">
            Par ≤ ${lvl.parInstructions} · +${lvl.xp} XP
          </div>
        </div>

        <div class="concept-box">${lvl.concept}</div>

        <div class="hints-card">
          <div class="hints-head">
            <span>HINTS (${this.revealedHints}/${lvl.hints.length})</span>
            ${this.revealedHints < lvl.hints.length ? `<button class="btn-tiny" id="btn-reveal-hint">Reveal Hint</button>` : ''}
          </div>
          ${hintsHtml || '<div class="muted" style="font-size:12.5px;">Stuck? Click Reveal Hint for a gentle nudge.</div>'}
        </div>

        <div class="lesson-actions">
          <button class="btn-primary" id="btn-watch-cpu">Watch CPU →</button>
          <button class="btn-secondary${this.confirmAction === 'reset' ? ' confirming' : ''}" id="btn-reset-starter">${resetLabel}</button>
          <button class="btn-secondary${this.confirmAction === 'solution' ? ' confirming' : ''}" id="btn-load-solution">${solLabel}</button>
        </div>
      </div>
    `;

    this.elFocusBody.querySelector('#btn-watch-cpu').addEventListener('click', () => {
      this.confirmAction = null;
      this.focusTab = 'cpu';
      this.renderFocusPanel();
    });

    const hintBtn = this.elFocusBody.querySelector('#btn-reveal-hint');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        this.revealedHints = Math.min(lvl.hints.length, this.revealedHints + 1);
        sound.click();
        this.renderLessonTab();
      });
    }

    this.elFocusBody.querySelector('#btn-reset-starter').addEventListener('click', () => {
      if (this.confirmAction !== 'reset') {
        this.confirmAction = 'reset';
        sound.click();
        this.renderLessonTab();
        return;
      }
      this.confirmAction = null;
      this.editor.setValue(lvl.starterCode);
      this.progress.savedCode[lvl.id] = lvl.starterCode;
      this.saveProgress();
      this.resetCpu(false);
      this.renderLessonTab();
    });

    this.elFocusBody.querySelector('#btn-load-solution').addEventListener('click', () => {
      if (this.confirmAction !== 'solution') {
        this.confirmAction = 'solution';
        sound.click();
        this.renderLessonTab();
        return;
      }
      this.confirmAction = null;
      this.editor.setValue(lvl.solution);
      this.progress.savedCode[lvl.id] = lvl.solution;
      this.saveProgress();
      this.resetCpu(false);
      this.renderLessonTab();
    });
  }

  renderTestsTab() {
    const lvl = this.currentLevel();
    const rows = lvl.tests.map((tc, i) => {
      const res = this.lastTestResults?.[i];
      const cls = res ? (res.pass ? 'pass' : 'fail') : '';
      const badge = res ? (res.pass ? '✓ PASS' : '✕ FAIL') : 'NOT RUN';
      const cyclesNote = res ? `<span class="test-cycles">${res.cycles} cyc</span>` : '';
      const detail = res && !res.pass ? `<div class="test-detail">${res.diffs.map(escapeHtml).join(' · ')}</div>` : '';
      const isActive = this.activeTestIdx === i;
      return `
        <div class="test-row ${cls}${isActive ? ' active-tc' : ''}">
          <div class="test-top">
            <span>${escapeHtml(tc.name)}</span>
            <span class="test-right">${cyclesNote}<span>${badge}</span></span>
          </div>
          ${detail}
          <div class="test-foot">
            <button class="btn-tiny" data-load-test="${i}">${isActive ? 'Loaded in CPU' : 'Load in CPU'}</button>
          </div>
        </div>
      `;
    }).join('');

    const parBadge = this.lastCheckedInstrCount !== null
      ? `<span class="par-badge${this.lastCheckedInstrCount <= lvl.parInstructions ? ' under-par' : ''}">Code: ${this.lastCheckedInstrCount} instr · Par ≤ ${lvl.parInstructions} for ★★★</span>`
      : `<span class="par-badge">Par ≤ ${lvl.parInstructions} instructions for ★★★</span>`;

    this.elFocusBody.innerHTML = `
      <div class="tests-list">
        <div class="section-bar">
          <div>
            <div class="section-title">Level ${lvl.id} Verification</div>
            ${parBadge}
          </div>
          <button class="btn-verify" id="btn-recheck">✓ Run Tests</button>
        </div>
        ${rows}
      </div>
    `;

    this.elFocusBody.querySelector('#btn-recheck').addEventListener('click', () => this.verifyCurrentLevel());
    this.elFocusBody.querySelectorAll('[data-load-test]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTestIdx = Number(btn.dataset.loadTest);
        sound.click();
        this.focusTab = 'cpu';
        this.resetCpu();
      });
    });
  }

  openPicker() {
    if (this.mode === 'campaign') {
      this.elPickerTitle.textContent = `All ${LEVELS.length} Levels`;
      this.elPickerSub.textContent = `${CHAPTERS.length} chapters from Zero to Assembly Unit`;
      this.elPickerBody.innerHTML = CHAPTERS.map(ch => {
        const chLevels = LEVELS.map((l, i) => ({ ...l, idx: i })).filter(l => l.chapter === ch.id);
        const chDone = chLevels.filter(l => this.progress.completed[l.id]).length;
        return `
          <div class="chapter-group">
            <div class="chapter-head">
              <span class="chapter-dot" style="background:${ch.color}"></span>
              <div style="flex:1;min-width:0;">
                <div class="chapter-name">Ch.${ch.id}: ${ch.title}</div>
                <div class="chapter-sub">${ch.subtitle}</div>
              </div>
              <span class="chapter-count">${chDone}/${chLevels.length}</span>
            </div>
            ${chLevels.map(l => {
              const comp = this.progress.completed[l.id];
              const stars = comp ? '★'.repeat(comp.stars) : '';
              return `
                <button class="level-btn${l.idx === this.currentLevelIdx ? ' active' : ''}${comp ? ' done' : ''}" data-lvl-idx="${l.idx}">
                  <span><span class="lvl-check">${comp ? '✓' : '○'}</span> ${l.id} ${l.title}</span>
                  <span style="color:var(--peach-ink);font-size:11px;">${stars}</span>
                </button>
              `;
            }).join('')}
          </div>
        `;
      }).join('');

      this.elPickerBody.querySelectorAll('[data-lvl-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          sound.click();
          this.closePicker();
          this.loadLevel(Number(btn.dataset.lvlIdx));
        });
      });
    } else {
      this.elPickerTitle.textContent = `${EXAMPLES.length} Runnable Examples`;
      this.elPickerSub.textContent = 'Load any program into the Sandbox and tinker freely';
      this.elPickerBody.innerHTML = `
        <button class="btn-secondary" id="btn-blank-sandbox" style="align-self:flex-start;">+ Blank Sandbox Program</button>
        ${EXAMPLES.map(ex => `
          <div class="example-card${ex.id === this.currentExampleId ? ' active' : ''}" data-ex-id="${ex.id}">
            <div class="ex-top">
              <span class="ex-title">${ex.title}</span>
              <span class="ex-tag">${ex.difficulty}</span>
            </div>
            <div class="ex-desc">${ex.description}</div>
          </div>
        `).join('')}
      `;

      this.elPickerBody.querySelector('#btn-blank-sandbox').addEventListener('click', () => {
        this.currentExampleId = null;
        const blankCode = `; Free-Play SZ-16 Sandbox\nMOV R0, 10\nMOV R1, 32\nADD R0, R1\nOUTN R0\nHLT\n`;
        this.sandboxCustomCode = blankCode;
        this.editor.setValue(blankCode);
        this.closePicker();
        this.resetCpu();
        this.renderGoalStrip();
      });

      this.elPickerBody.querySelectorAll('[data-ex-id]').forEach(card => {
        card.addEventListener('click', () => {
          sound.click();
          this.closePicker();
          this.loadExample(card.dataset.exId);
        });
      });
    }

    this.elPickerOverlay.classList.add('open');
  }

  closePicker() {
    this.elPickerOverlay.classList.remove('open');
  }
}

new App();
