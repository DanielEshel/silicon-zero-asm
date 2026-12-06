/**
 * Single-Focus Centered Hardware Labs (Pastel Theme)
 */

import { sound } from './audio.js';

export class HardwareLabs {
  constructor(container) {
    this.container = container;
    this.activeLab = 'binary';

    this.byteVal = 42;
    this.quizTarget = 173;
    this.quizStreak = 0;
    this.quizSolved = false;

    this.bitA = 0b10101100;
    this.bitB = 0b00001111;
    this.bitOp = 'AND';

    this.fdeStage = 0;
    this.fdeSampleIdx = 0;
    this.fdeSamples = [
      {
        code: 'MOV R0, 42',
        fetch: 'Control Unit reads instruction #0 from Program Memory at PC = 0: "MOV R0, 42".',
        decode: 'Decoder identifies opcode MOV, destination register R0, and immediate constant 42 (0x002A).',
        execute: 'ALU passes the constant 42 directly onto the internal data bus.',
        writeback: 'Register File writes 42 into R0. PC increments to 1.',
      },
      {
        code: 'ADD R0, R1',
        fetch: 'Control Unit fetches instruction #1 ("ADD R0, R1") at PC = 1.',
        decode: 'Decoder identifies opcode ADD with source registers R0 (42) and R1 (8).',
        execute: 'ALU adds 42 + 8 = 50 and updates status flags (Z=0, N=0, C=0, V=0).',
        writeback: 'Result 50 is written back into register R0. PC increments to 2.',
      },
      {
        code: 'LOAD R2, [0x10]',
        fetch: 'Control Unit fetches instruction #2 ("LOAD R2, [0x10]") at PC = 2.',
        decode: 'Decoder sees LOAD: destination R2, memory address 0x10.',
        execute: 'Memory Bus sends address 0x10 to RAM; RAM returns the 16-bit word stored there.',
        writeback: 'Returned RAM value is written into register R2. PC increments to 3.',
      },
      {
        code: 'JNZ loop',
        fetch: 'Control Unit fetches instruction #3 ("JNZ loop") at PC = 3.',
        decode: 'Decoder sees conditional jump JNZ targeting label "loop" (PC = 1).',
        execute: 'Branch unit checks the Zero Flag (Z). Since Z == 0, the branch is TAKEN!',
        writeback: 'Instead of PC + 1, PC is set to 1 — jumping back to "loop"!',
      },
    ];

    this.render();
  }

  render() {
    this.container.innerHTML = `
      <div class="labs-centered">
        <div class="labs-switcher">
          <button class="lab-pill${this.activeLab === 'binary' ? ' active' : ''}" data-lab="binary">01 · Binary &amp; Hex</button>
          <button class="lab-pill${this.activeLab === 'bitwise' ? ' active' : ''}" data-lab="bitwise">02 · Bitwise Logic Gates</button>
          <button class="lab-pill${this.activeLab === 'fde' ? ' active' : ''}" data-lab="fde">03 · Fetch → Decode → Execute</button>
        </div>
        <div id="labs-stage"></div>
      </div>
    `;

    this.container.querySelectorAll('.lab-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.click();
        this.activeLab = btn.dataset.lab;
        this.render();
      });
    });

    const stage = this.container.querySelector('#labs-stage');
    if (this.activeLab === 'binary') this.renderBinaryLab(stage);
    else if (this.activeLab === 'bitwise') this.renderBitwiseLab(stage);
    else this.renderFdeLab(stage);
  }

  checkQuizMatch() {
    if ((this.byteVal & 0xFF) === this.quizTarget) {
      if (!this.quizSolved) {
        this.quizSolved = true;
        this.quizStreak++;
      }
      sound.success();
    } else {
      sound.click();
    }
  }

  renderBinaryLab(root) {
    const val = this.byteVal & 0xFF;
    const signed = val >= 128 ? val - 256 : val;
    const hex = '0x' + val.toString(16).toUpperCase().padStart(2, '0');
    const ascii = val >= 32 && val <= 126 ? `'${String.fromCharCode(val)}'` : '—';
    const matched = val === this.quizTarget;

    let switchesHtml = '';
    for (let bit = 7; bit >= 0; bit--) {
      const weight = 1 << bit;
      const on = (val & weight) !== 0;
      const isSignBit = bit === 7;
      switchesHtml += `
        <button class="bit-switch${on ? ' on' : ''}${isSignBit ? ' sign-bit' : ''}" data-bit="${bit}" title="${isSignBit ? 'Bit 7: +128 unsigned / -128 signed' : `Bit ${bit}: weight ${weight}`}">
          <span class="bit-weight">${isSignBit ? '±128' : weight}</span>
          <span class="bit-val">${on ? '1' : '0'}</span>
          <span class="bit-idx">b${bit}</span>
        </button>
      `;
    }

    root.innerHTML = `
      <div class="lab-card">
        <h2>Binary, Hex &amp; Two's Complement</h2>
        <p class="lab-intro">Click the 8 bit switches below to see how the exact same 8 bits represent Unsigned Decimal, Signed Two's Complement, Hexadecimal, and ASCII.</p>

        <div class="bit-row">${switchesHtml}</div>

        <div class="readout-grid">
          <div class="readout-box">
            <div class="ro-label">UNSIGNED</div>
            <div class="ro-val accent-sky">${val}</div>
            <div class="ro-sub">0 to 255</div>
          </div>
          <div class="readout-box">
            <div class="ro-label">SIGNED</div>
            <div class="ro-val accent-amber">${signed}</div>
            <div class="ro-sub">-128 to 127</div>
          </div>
          <div class="readout-box">
            <div class="ro-label">HEX</div>
            <div class="ro-val accent-emerald">${hex}</div>
            <div class="ro-sub">4 bits = 1 digit</div>
          </div>
          <div class="readout-box">
            <div class="ro-label">ASCII</div>
            <div class="ro-val accent-purple">${ascii}</div>
            <div class="ro-sub">'A'=65, 'a'=97</div>
          </div>
        </div>

        <div class="lab-actions">
          <button class="btn-secondary" id="bin-zero">Clear (0)</button>
          <button class="btn-secondary" id="bin-inc">+1</button>
          <button class="btn-secondary" id="bin-invert">Invert (~NOT)</button>
          <button class="btn-secondary" id="bin-neg">Negate (Two's Comp)</button>
        </div>

        <div class="quiz-box${matched ? ' matched' : ''}">
          <div>
            <div class="quiz-title">MINI-CHALLENGE · STREAK: ${this.quizStreak}</div>
            <div class="quiz-prompt">
              ${matched
                ? `Nailed it! <b>${this.quizTarget}</b> = <code>0x${this.quizTarget.toString(16).toUpperCase().padStart(2, '0')}</code>`
                : `Flip switches to build decimal <b>${this.quizTarget}</b> (Hex: <code>0x${this.quizTarget.toString(16).toUpperCase().padStart(2, '0')}</code>)`}
            </div>
          </div>
          <button class="btn-primary" id="bin-next-quiz">${matched ? 'Next Target →' : 'New Target'}</button>
        </div>
      </div>
    `;

    root.querySelectorAll('.bit-switch').forEach(btn => {
      btn.addEventListener('click', () => {
        const bit = Number(btn.dataset.bit);
        this.byteVal = (this.byteVal ^ (1 << bit)) & 0xFF;
        this.checkQuizMatch();
        this.renderBinaryLab(root);
      });
    });

    root.querySelector('#bin-zero').addEventListener('click', () => {
      this.byteVal = 0;
      this.checkQuizMatch();
      this.renderBinaryLab(root);
    });
    root.querySelector('#bin-inc').addEventListener('click', () => {
      this.byteVal = (this.byteVal + 1) & 0xFF;
      this.checkQuizMatch();
      this.renderBinaryLab(root);
    });
    root.querySelector('#bin-invert').addEventListener('click', () => {
      this.byteVal = (~this.byteVal) & 0xFF;
      this.checkQuizMatch();
      this.renderBinaryLab(root);
    });
    root.querySelector('#bin-neg').addEventListener('click', () => {
      this.byteVal = (-this.byteVal) & 0xFF;
      this.checkQuizMatch();
      this.renderBinaryLab(root);
    });
    root.querySelector('#bin-next-quiz').addEventListener('click', () => {
      let nextTarget = this.quizTarget;
      while (nextTarget === this.quizTarget) {
        nextTarget = Math.floor(Math.random() * 254) + 1;
      }
      this.quizTarget = nextTarget;
      this.quizSolved = false;
      this.byteVal = 0;
      sound.click();
      this.renderBinaryLab(root);
    });
  }

  renderBitwiseLab(root) {
    const a = this.bitA & 0xFF;
    const b = this.bitB & 0xFF;
    let res = 0;
    let explain = '';
    if (this.bitOp === 'AND') { res = a & b; explain = 'AND outputs 1 ONLY where BOTH A and B have a 1. Ideal for bitmasks.'; }
    else if (this.bitOp === 'OR') { res = a | b; explain = 'OR outputs 1 if EITHER A or B has a 1. Ideal for turning bits ON.'; }
    else if (this.bitOp === 'XOR') { res = a ^ b; explain = 'XOR outputs 1 where A and B differ. Ideal for toggling bits or encryption.'; }
    else if (this.bitOp === 'NOT') { res = (~a) & 0xFF; explain = 'NOT flips every 0 bit in A to 1, and every 1 bit to 0.'; }
    else if (this.bitOp === 'SHL') { res = (a << 1) & 0xFF; explain = 'SHL 1 shifts every bit left by 1 slot — fast multiply by 2!'; }
    else if (this.bitOp === 'SHR') { res = (a >>> 1) & 0xFF; explain = 'SHR 1 shifts every bit right by 1 slot — fast unsigned divide by 2!'; }

    const usesB = ['AND', 'OR', 'XOR'].includes(this.bitOp);
    const makeRow = (val, rowId, clickable) => {
      let html = '';
      for (let bit = 7; bit >= 0; bit--) {
        const on = ((val >> bit) & 1) === 1;
        html += clickable
          ? `<button class="gate-bit${on ? ' on' : ''}" data-row="${rowId}" data-bit="${bit}">${on ? '1' : '0'}</button>`
          : `<div class="gate-bit result${on ? ' on' : ''}">${on ? '1' : '0'}</div>`;
      }
      return html;
    };

    root.innerHTML = `
      <div class="lab-card">
        <h2>Bitwise Logic Gate Playground</h2>
        <p class="lab-intro">Click any bit in A or B and switch operators to see how the CPU computes bitwise logic in a single clock cycle.</p>

        <div class="op-pills">
          ${['AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR'].map(op =>
            `<button class="op-pill${this.bitOp === op ? ' active' : ''}" data-op="${op}">${op}</button>`
          ).join('')}
        </div>

        <div class="gate-board">
          <div class="gate-row">
            <span class="gate-lbl">A = ${a} (0x${a.toString(16).toUpperCase().padStart(2, '0')})</span>
            <div class="gate-bits">${makeRow(a, 'A', true)}</div>
          </div>
          ${usesB ? `
          <div class="gate-row">
            <span class="gate-lbl">B = ${b} (0x${b.toString(16).toUpperCase().padStart(2, '0')})</span>
            <div class="gate-bits">${makeRow(b, 'B', true)}</div>
          </div>` : ''}
          <div class="gate-divider">${this.bitOp}</div>
          <div class="gate-row">
            <span class="gate-lbl accent-emerald">OUT = ${res} (0x${res.toString(16).toUpperCase().padStart(2, '0')})</span>
            <div class="gate-bits">${makeRow(res, 'OUT', false)}</div>
          </div>
        </div>

        <div class="lab-callout">${explain}</div>
      </div>
    `;

    root.querySelectorAll('.op-pill').forEach(btn => {
      btn.addEventListener('click', () => { this.bitOp = btn.dataset.op; sound.click(); this.renderBitwiseLab(root); });
    });
    root.querySelectorAll('.gate-bit[data-row]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bit = Number(btn.dataset.bit);
        if (btn.dataset.row === 'A') this.bitA ^= (1 << bit);
        else this.bitB ^= (1 << bit);
        sound.click();
        this.renderBitwiseLab(root);
      });
    });
  }

  renderFdeLab(root) {
    const sample = this.fdeSamples[this.fdeSampleIdx];
    const stages = [
      { id: 0, name: '1. FETCH', desc: sample.fetch, unit: 'Program Counter → Instruction Memory' },
      { id: 1, name: '2. DECODE', desc: sample.decode, unit: 'Control Unit Decoder' },
      { id: 2, name: '3. EXECUTE', desc: sample.execute, unit: 'ALU / Memory Bus / Branch Unit' },
      { id: 3, name: '4. WRITEBACK', desc: sample.writeback, unit: 'Register File & Next PC' },
    ];

    root.innerHTML = `
      <div class="lab-card">
        <h2>The Fetch → Decode → Execute Cycle</h2>
        <p class="lab-intro">Every instruction passes through this 4-stage heartbeat loop. Pick an instruction and step through each phase.</p>

        <div class="fde-picker">
          ${this.fdeSamples.map((s, i) =>
            `<button class="op-pill${i === this.fdeSampleIdx ? ' active' : ''}" data-idx="${i}">${s.code}</button>`
          ).join('')}
        </div>

        <div class="fde-stages">
          ${stages.map(st => `
            <div class="fde-card${this.fdeStage === st.id ? ' active' : ''}" data-stage="${st.id}">
              <div class="fde-head">${st.name}</div>
              <div class="fde-unit">${st.unit}</div>
              <div class="fde-desc">${st.desc}</div>
            </div>
          `).join('')}
        </div>

        <div class="lab-actions">
          <button class="btn-primary" id="fde-next">Advance Clock Phase →</button>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-idx]').forEach(btn => {
      btn.addEventListener('click', () => { this.fdeSampleIdx = Number(btn.dataset.idx); this.fdeStage = 0; sound.click(); this.renderFdeLab(root); });
    });
    root.querySelectorAll('.fde-card').forEach(card => {
      card.addEventListener('click', () => { this.fdeStage = Number(card.dataset.stage); sound.click(); this.renderFdeLab(root); });
    });
    root.querySelector('#fde-next').addEventListener('click', () => {
      this.fdeStage = (this.fdeStage + 1) % 4;
      sound.tick();
      this.renderFdeLab(root);
    });
  }
}
