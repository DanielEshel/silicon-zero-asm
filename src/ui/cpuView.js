/**
 * Calm, Single-Focus Hardware Renderer
 * Renders either the CPU view (Narration + Registers + Flags)
 * OR the Memory/IO view (Display & Console | RAM | Stack), never both at once.
 */

import { REGISTERS, STACK_START, DISPLAY_START, toI16, toU16, formatHex, formatBin } from '../cpu/isa.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripTrailingComment(source) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === '\\' && (inSingle || inDouble)) { i++; continue; }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === ';' && !inSingle && !inDouble) {
      return source.slice(0, i).trim();
    }
  }
  return source.trim();
}

export class CpuVisualizer {
  constructor() {
    this.regFormat = 'dec'; // 'dec' | 'hex' | 'bin'
    this.ramFormat = 'dec'; // 'dec' | 'hex'
    this.ioSubTab = 'io';   // 'io' | 'ram' | 'stack'
    this.highlightRange = null;
    this.selectedRamAddr = null;
  }

  setHighlightRam(range) {
    this.highlightRange = range || null;
  }

  formatRegVal(val) {
    if (this.regFormat === 'hex') return formatHex(val);
    if (this.regFormat === 'bin') return formatBin(val, 16);
    const s = toI16(val);
    const u = toU16(val);
    return s < 0 ? `${s} (${u})` : `${s}`;
  }

  renderCpuTab(container, cpu, { onOpenStack } = {}) {
    const ev = cpu.lastEvent;
    const reads = new Set(ev?.regReads || []);
    const writes = new Set(ev?.regWrites || []);
    const nextInstr = !cpu.halted ? cpu.program?.instructions[cpu.pc] : null;

    const narration = cpu.error
      ? `Error on line ${cpu.error.line}: ${cpu.error.detail}`
      : (ev ? ev.summary : 'Press Step or Run to watch the CPU execute your code.');

    const rawNextSource = nextInstr ? nextInstr.source : '';
    const shortNextSource = nextInstr ? (stripTrailingComment(rawNextSource) || rawNextSource) : '';
    const nextText = cpu.halted
      ? (cpu.error ? 'HALTED (ERROR)' : 'HALTED')
      : (nextInstr ? `Next: ${shortNextSource}` : 'End of program');

    let regHtml = '';
    for (const r of REGISTERS) {
      const val = cpu.regs[r];
      const cls = writes.has(r) ? 'reg-write' : (reads.has(r) ? 'reg-read' : '');
      const sub = r === 'SP'
        ? `Stack Pointer · ${formatHex(val, 2)}`
        : `${formatHex(val)}`;
      regHtml += `
        <div class="reg-card ${cls}${r === 'SP' ? ' reg-sp' : ''}">
          <div class="reg-meta">
            <div class="reg-name">${r}</div>
            <div class="reg-sub">${sub}</div>
          </div>
          <div class="reg-val${this.regFormat === 'bin' ? ' bin-val' : ''}">${this.formatRegVal(val)}</div>
        </div>
      `;
    }

    const flagMeta = [
      { k: 'Z', label: 'Zero' },
      { k: 'N', label: 'Neg' },
      { k: 'C', label: 'Carry' },
      { k: 'V', label: 'Ovfl' },
    ];

    const stackCount = Math.max(0, STACK_START - cpu.regs.SP);
    let stackPreviewHtml = '';
    if (stackCount > 0) {
      const previewItems = [];
      const limit = Math.min(stackCount, 4);
      for (let i = 0; i < limit; i++) {
        const addr = cpu.regs.SP + i;
        previewItems.push(`<span class="stack-chip${i === 0 ? ' top' : ''}">${i === 0 ? 'TOP ' : ''}${toI16(cpu.ram[addr])}</span>`);
      }
      if (stackCount > 4) {
        previewItems.push(`<span class="muted" style="font-size:11px;">+${stackCount - 4} more</span>`);
      }
      stackPreviewHtml = `
        <div class="stack-preview">
          <div class="section-bar" style="margin-bottom:6px;">
            <span class="section-title">Stack (${stackCount} item${stackCount === 1 ? '' : 's'})</span>
            <button class="btn-tiny" id="btn-open-stack">Inspect Stack →</button>
          </div>
          <div class="stack-chips">${previewItems.join('')}</div>
        </div>
      `;
    }

    const aluPillHtml = ev?.aluText
      ? `<div class="alu-pill">ALU: ${escapeHtml(ev.aluText)}</div>`
      : '';

    container.innerHTML = `
      <div class="cpu-wrap">
        <div class="narration-card">
          <div class="narration-top">
            <span class="narration-pc">PC: ${String(cpu.pc).padStart(2, '0')} · CYCLES: ${cpu.cycles}</span>
            <span class="narration-next" title="${escapeHtml(rawNextSource || nextText)}">${escapeHtml(nextText)}</span>
          </div>
          <div class="narration-main">
            <div class="narration-text">${escapeHtml(narration)}</div>
            ${aluPillHtml}
          </div>
        </div>

        <div>
          <div class="section-bar">
            <span class="section-title">Registers</span>
            <div class="seg-group" id="reg-fmt-group">
              <button class="seg-btn${this.regFormat === 'dec' ? ' active' : ''}" data-fmt="dec">DEC</button>
              <button class="seg-btn${this.regFormat === 'hex' ? ' active' : ''}" data-fmt="hex">HEX</button>
              <button class="seg-btn${this.regFormat === 'bin' ? ' active' : ''}" data-fmt="bin">BIN</button>
            </div>
          </div>
          <div class="reg-grid">${regHtml}</div>
        </div>

        <div>
          <div class="section-bar"><span class="section-title">Status Flags</span></div>
          <div class="flags-bar">
            ${flagMeta.map(f => {
              const on = cpu.flags[f.k] === 1;
              return `<div class="flag-box${on ? ' on' : ''}">
                <div class="flag-head"><span>${f.k}</span><span class="flag-bit">${on ? '1' : '0'}</span></div>
                <div class="flag-lbl">${f.label}</div>
              </div>`;
            }).join('')}
          </div>
        </div>

        ${stackPreviewHtml}
      </div>
    `;

    container.querySelector('#reg-fmt-group').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      this.regFormat = btn.dataset.fmt;
      this.renderCpuTab(container, cpu, { onOpenStack });
    });

    const stackBtn = container.querySelector('#btn-open-stack');
    if (stackBtn && onOpenStack) {
      stackBtn.addEventListener('click', () => onOpenStack());
    }
  }

  renderMemoryTab(container, cpu) {
    container.innerHTML = `
      <div>
        <div class="sub-pills" id="io-sub-pills">
          <button class="sub-pill${this.ioSubTab === 'io' ? ' active' : ''}" data-sub="io">Display &amp; Console</button>
          <button class="sub-pill${this.ioSubTab === 'ram' ? ' active' : ''}" data-sub="ram">RAM (256)</button>
          <button class="sub-pill${this.ioSubTab === 'stack' ? ' active' : ''}" data-sub="stack">Stack</button>
        </div>
        <div id="io-sub-body"></div>
      </div>
    `;

    container.querySelector('#io-sub-pills').addEventListener('click', (e) => {
      const btn = e.target.closest('.sub-pill');
      if (!btn) return;
      this.ioSubTab = btn.dataset.sub;
      this.renderMemoryTab(container, cpu);
    });

    const body = container.querySelector('#io-sub-body');
    if (this.ioSubTab === 'io') this.renderIO(body, cpu);
    else if (this.ioSubTab === 'ram') this.renderRam(body, cpu);
    else this.renderStack(body, cpu);
  }

  renderIO(body, cpu) {
    let pixelsHtml = '';
    for (let row = 0; row < 8; row++) {
      const byte = cpu.ram[DISPLAY_START + row] & 0xFF;
      for (let col = 0; col < 8; col++) {
        const bit = (byte >> (7 - col)) & 1;
        pixelsHtml += `<div class="px-cell${bit ? ' on' : ''}"></div>`;
      }
    }

    const consoleText = cpu.output
      ? escapeHtml(cpu.output)
      : '<span class="muted">Output from OUTC / OUTN will appear here...</span>';

    body.innerHTML = `
      <div class="io-stack">
        <div class="console-card">
          <div class="section-title">Terminal Console (OUTC / OUTN)</div>
          <pre class="console-screen">${consoleText}</pre>
        </div>
        <div class="display-card">
          <div class="section-title">8×8 Pixel Display (RAM 0xD0–0xD7)</div>
          <div class="pixel-matrix">${pixelsHtml}</div>
        </div>
      </div>
    `;
  }

  renderRam(body, cpu) {
    const ev = cpu.lastEvent;
    const memR = ev?.memRead;
    const memW = ev?.memWrite;

    let cells = '';
    for (let addr = 0; addr < 256; addr++) {
      const val = cpu.ram[addr];
      const cls = [
        'ram-cell',
        val !== 0 ? 'nz' : '',
        memW === addr ? 'mem-write' : '',
        memR === addr ? 'mem-read' : '',
        this.highlightRange && addr >= this.highlightRange[0] && addr <= this.highlightRange[1] ? 'mem-hl' : '',
        this.selectedRamAddr === addr ? 'selected' : '',
      ].filter(Boolean).join(' ');

      const displayVal = this.ramFormat === 'hex'
        ? toU16(val).toString(16).toUpperCase().padStart(2, '0')
        : String(toI16(val));
      const chNote = val >= 32 && val <= 126 ? ` '${String.fromCharCode(val)}'` : '';

      cells += `<div class="${cls}" data-addr="${addr}" title="RAM[${formatHex(addr, 2)}] = ${toI16(val)} (${formatHex(val)})${chNote}">
        <span class="ram-addr">${addr.toString(16).toUpperCase().padStart(2, '0')}</span>
        <span class="ram-val">${displayVal}</span>
      </div>`;
    }

    const sel = this.selectedRamAddr;
    let inspector = 'Click any cell to inspect Hex, Binary, and ASCII.';
    if (sel !== null) {
      const v = cpu.ram[sel];
      const ch = v >= 32 && v <= 126 ? `'${escapeHtml(String.fromCharCode(v))}'` : '—';
      inspector = `<b>RAM[${formatHex(sel, 2)}]</b> = Dec: <b>${toI16(v)}</b> · Hex: <b>${formatHex(v)}</b> · ASCII: <b>${ch}</b> · Bin: <code>${formatBin(v, 16)}</code>`;
    }

    body.innerHTML = `
      <div class="ram-bar">
        <div class="ram-inspector">${inspector}</div>
        <div class="seg-group" id="ram-fmt-group">
          <button class="seg-btn${this.ramFormat === 'dec' ? ' active' : ''}" data-rfmt="dec">DEC</button>
          <button class="seg-btn${this.ramFormat === 'hex' ? ' active' : ''}" data-rfmt="hex">HEX</button>
        </div>
      </div>
      <div class="ram-grid" id="ram-grid">${cells}</div>
    `;

    body.querySelector('#ram-fmt-group').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      this.ramFormat = btn.dataset.rfmt;
      this.renderRam(body, cpu);
    });

    body.querySelector('#ram-grid').addEventListener('click', (e) => {
      const cell = e.target.closest('.ram-cell');
      if (!cell) return;
      this.selectedRamAddr = Number(cell.dataset.addr);
      this.renderRam(body, cpu);
    });
  }

  renderStack(body, cpu) {
    const sp = cpu.regs.SP;
    const count = Math.max(0, STACK_START - sp);

    if (count === 0) {
      body.innerHTML = `<div class="stack-empty">Stack is empty (SP = ${formatHex(sp, 2)}).<br/>Use <code>PUSH</code> or <code>CALL</code> to push items onto the stack.</div>`;
      return;
    }

    let rows = '';
    for (let addr = sp; addr < STACK_START; addr++) {
      const val = cpu.ram[addr];
      const isTop = addr === sp;
      rows += `
        <div class="stack-row${isTop ? ' top' : ''}">
          <span>${isTop ? 'SP →' : ''}</span>
          <span class="muted">${formatHex(addr, 2)}</span>
          <span><b>${toI16(val)}</b></span>
          <span style="text-align:right;color:var(--sky-ink);">${formatHex(val)}</span>
        </div>
      `;
    }
    body.innerHTML = `<div class="stack-list">${rows}</div>`;
  }
}
