/**
 * SZ-16 16-bit Educational CPU Virtual Machine
 * Features:
 * - Accurate 16-bit registers, flags (Z, N, C, V), RAM (256 words), Stack, Console & 8x8 Pixel Display
 * - Detailed step trace metadata for live Data-Path animation
 * - Time-travel execution history (stepBack)
 */

import { MEMORY_SIZE, STACK_START, DISPLAY_START, DISPLAY_END, toU16, toI16, formatHex } from './isa.js';

export class RuntimeError extends Error {
  constructor(line, message) {
    super(`Runtime Error (Line ${line}): ${message}`);
    this.name = 'RuntimeError';
    this.line = line;
    this.detail = message;
  }
}

export class CPU {
  constructor(maxHistory = 1500) {
    this.maxHistory = maxHistory;
    this.reset();
  }

  reset() {
    this.regs = { R0: 0, R1: 0, R2: 0, R3: 0, R4: 0, R5: 0, SP: STACK_START };
    this.flags = { Z: 0, N: 0, C: 0, V: 0 };
    this.ram = new Uint16Array(MEMORY_SIZE);
    this.pc = 0;
    this.cycles = 0;
    this.halted = false;
    this.error = null;
    this.output = '';
    this.program = null;
    this.history = [];
    this.lastEvent = null;
  }

  load(assembled, initialState = {}) {
    this.reset();
    this.program = assembled;

    // Apply .DATA / .STRING initializations from program
    for (const w of assembled.dataWrites) {
      this.ram[w.addr & 0xFF] = toU16(w.value);
    }

    // Apply level/test initial registers
    if (initialState.regs) {
      for (const [k, v] of Object.entries(initialState.regs)) {
        if (k in this.regs) this.regs[k] = toU16(v);
      }
    }

    // Apply level/test initial RAM
    if (initialState.ram) {
      for (const [addrStr, val] of Object.entries(initialState.ram)) {
        const addr = Number(addrStr) & 0xFF;
        this.ram[addr] = toU16(val);
      }
    }

    // Apply level/test initial strings in RAM
    if (initialState.strings) {
      for (const { addr, text } of initialState.strings) {
        let p = addr & 0xFF;
        for (let i = 0; i < text.length; i++) {
          this.ram[(p++) & 0xFF] = text.charCodeAt(i);
        }
        this.ram[p & 0xFF] = 0;
      }
    }
  }

  snapshot() {
    return {
      regs: { ...this.regs },
      flags: { ...this.flags },
      ram: new Uint16Array(this.ram),
      pc: this.pc,
      cycles: this.cycles,
      halted: this.halted,
      error: this.error,
      output: this.output,
      lastEvent: this.lastEvent,
    };
  }

  restore(snap) {
    this.regs = { ...snap.regs };
    this.flags = { ...snap.flags };
    this.ram = new Uint16Array(snap.ram);
    this.pc = snap.pc;
    this.cycles = snap.cycles;
    this.halted = snap.halted;
    this.error = snap.error;
    this.output = snap.output;
    this.lastEvent = snap.lastEvent;
  }

  canStepBack() {
    return this.history.length > 0;
  }

  stepBack() {
    if (this.history.length === 0) return false;
    const prev = this.history.pop();
    this.restore(prev);
    return true;
  }

  readOperand(arg, reads) {
    if (arg.kind === 'reg') {
      reads.push(arg.reg);
      return this.regs[arg.reg];
    }
    return arg.value;
  }

  resolveAddress(memArg, reads) {
    let addr = 0;
    if (memArg.baseReg) {
      reads.push(memArg.baseReg);
      const baseVal = memArg.baseSign === -1
        ? -toI16(this.regs[memArg.baseReg])
        : this.regs[memArg.baseReg];
      addr = baseVal;
      if (memArg.indexReg) {
        reads.push(memArg.indexReg);
        addr += (memArg.sign || 1) * toI16(this.regs[memArg.indexReg]);
      }
      addr += memArg.offset || 0;
    } else {
      addr = memArg.addr;
    }
    return addr & 0xFF;
  }

  setZN(u16) {
    const u = toU16(u16);
    this.flags.Z = u === 0 ? 1 : 0;
    this.flags.N = (u & 0x8000) !== 0 ? 1 : 0;
  }

  step() {
    if (this.halted || this.error) return false;
    if (!this.program) return false;

    if (this.pc < 0 || this.pc >= this.program.instructions.length) {
      this.halted = true;
      this.lastEvent = {
        pc: this.pc,
        op: 'END',
        line: null,
        summary: 'Reached end of program (implicit halt).',
        regReads: [],
        regWrites: [],
        memRead: null,
        memWrite: null,
        aluText: '',
        jumped: false,
      };
      return false;
    }

    // Save snapshot for step-back
    if (this.history.length >= this.maxHistory) {
      this.history.shift();
    }
    this.history.push(this.snapshot());

    const instr = this.program.instructions[this.pc];
    const { op, args, line } = instr;
    const regReads = [];
    const regWrites = [];
    let memRead = null;
    let memWrite = null;
    let aluText = '';
    let jumped = false;
    let nextPc = this.pc + 1;
    let summary = instr.source;

    try {
      switch (op) {
        case 'NOP': {
          summary = 'No operation';
          break;
        }
        case 'HLT': {
          this.halted = true;
          summary = 'CPU Halted';
          break;
        }
        case 'MOV': {
          const val = this.readOperand(args[1], regReads);
          this.regs[args[0].reg] = toU16(val);
          regWrites.push(args[0].reg);
          summary = `${args[0].reg} ← ${toI16(val)} (${formatHex(val)})`;
          break;
        }
        case 'ADD': {
          const a = this.readOperand(args[0], regReads);
          const b = this.readOperand(args[1], regReads);
          const sum = a + b;
          const res = toU16(sum);
          const sa = toI16(a);
          const sb = toI16(b);
          const sr = toI16(res);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          this.flags.C = sum > 0xFFFF ? 1 : 0;
          this.flags.V = ((sa > 0 && sb > 0 && sr < 0) || (sa < 0 && sb < 0 && sr >= 0)) ? 1 : 0;
          aluText = `${sa} + ${sb} = ${sr}`;
          summary = `${args[0].reg} ← ${aluText}`;
          break;
        }
        case 'SUB': {
          const a = this.readOperand(args[0], regReads);
          const b = this.readOperand(args[1], regReads);
          const diff = a - b;
          const res = toU16(diff);
          const sa = toI16(a);
          const sb = toI16(b);
          const sr = toI16(res);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          this.flags.C = a < b ? 1 : 0;
          this.flags.V = ((sa >= 0 && sb < 0 && sr < 0) || (sa < 0 && sb >= 0 && sr >= 0)) ? 1 : 0;
          aluText = `${sa} - ${sb} = ${sr}`;
          summary = `${args[0].reg} ← ${aluText}`;
          break;
        }
        case 'INC': {
          const a = this.readOperand(args[0], regReads);
          const sum = a + 1;
          const res = toU16(sum);
          const sa = toI16(a);
          const sr = toI16(res);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          this.flags.C = sum > 0xFFFF ? 1 : 0;
          this.flags.V = (sa === 0x7FFF) ? 1 : 0;
          aluText = `${sa} + 1 = ${sr}`;
          summary = `${args[0].reg} ← ${sr}`;
          break;
        }
        case 'DEC': {
          const a = this.readOperand(args[0], regReads);
          const res = toU16(a - 1);
          const sa = toI16(a);
          const sr = toI16(res);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          this.flags.C = a === 0 ? 1 : 0;
          this.flags.V = (sa === -0x8000) ? 1 : 0;
          aluText = `${sa} - 1 = ${sr}`;
          summary = `${args[0].reg} ← ${sr}`;
          break;
        }
        case 'MUL': {
          const a = toI16(this.readOperand(args[0], regReads));
          const b = toI16(this.readOperand(args[1], regReads));
          const res = toU16(a * b);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `${a} × ${b} = ${toI16(res)}`;
          summary = `${args[0].reg} ← ${aluText}`;
          break;
        }
        case 'DIV': {
          const a = toI16(this.readOperand(args[0], regReads));
          const b = toI16(this.readOperand(args[1], regReads));
          if (b === 0) throw new RuntimeError(line, 'Division by zero!');
          const q = Math.trunc(a / b);
          const res = toU16(q);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `${a} ÷ ${b} = ${toI16(res)}`;
          summary = `${args[0].reg} ← ${aluText}`;
          break;
        }
        case 'MOD': {
          const a = toI16(this.readOperand(args[0], regReads));
          const b = toI16(this.readOperand(args[1], regReads));
          if (b === 0) throw new RuntimeError(line, 'Modulo by zero!');
          const r = a % b;
          const res = toU16(r);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `${a} % ${b} = ${r}`;
          summary = `${args[0].reg} ← ${aluText}`;
          break;
        }
        case 'NEG': {
          const a = toI16(this.readOperand(args[0], regReads));
          const res = toU16(-a);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          this.flags.V = a === -0x8000 ? 1 : 0;
          aluText = `-(${a}) = ${toI16(res)}`;
          summary = `${args[0].reg} ← ${aluText}`;
          break;
        }
        case 'AND': {
          const a = this.readOperand(args[0], regReads);
          const b = this.readOperand(args[1], regReads);
          const res = toU16(a & b);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `${formatHex(a)} & ${formatHex(b)} = ${formatHex(res)}`;
          summary = `${args[0].reg} ← ${formatHex(res)}`;
          break;
        }
        case 'OR': {
          const a = this.readOperand(args[0], regReads);
          const b = this.readOperand(args[1], regReads);
          const res = toU16(a | b);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `${formatHex(a)} | ${formatHex(b)} = ${formatHex(res)}`;
          summary = `${args[0].reg} ← ${formatHex(res)}`;
          break;
        }
        case 'XOR': {
          const a = this.readOperand(args[0], regReads);
          const b = this.readOperand(args[1], regReads);
          const res = toU16(a ^ b);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `${formatHex(a)} ^ ${formatHex(b)} = ${formatHex(res)}`;
          summary = `${args[0].reg} ← ${formatHex(res)}`;
          break;
        }
        case 'NOT': {
          const a = this.readOperand(args[0], regReads);
          const res = toU16(~a);
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `~${formatHex(a)} = ${formatHex(res)}`;
          summary = `${args[0].reg} ← ${formatHex(res)}`;
          break;
        }
        case 'SHL': {
          const a = this.readOperand(args[0], regReads);
          const cnt = this.readOperand(args[1], regReads);
          let res;
          if (cnt === 0) {
            res = a;
            this.flags.C = 0;
          } else if (cnt <= 16) {
            this.flags.C = (a >> (16 - cnt)) & 1;
            res = cnt === 16 ? 0 : toU16(a << cnt);
          } else {
            this.flags.C = 0;
            res = 0;
          }
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `${a} << ${cnt} = ${res}`;
          summary = `${args[0].reg} ← ${aluText}`;
          break;
        }
        case 'SHR': {
          const a = this.readOperand(args[0], regReads);
          const cnt = this.readOperand(args[1], regReads);
          let res;
          if (cnt === 0) {
            res = a;
            this.flags.C = 0;
          } else if (cnt <= 16) {
            this.flags.C = (a >> (cnt - 1)) & 1;
            res = cnt === 16 ? 0 : toU16(a >>> cnt);
          } else {
            this.flags.C = 0;
            res = 0;
          }
          this.regs[args[0].reg] = res;
          regWrites.push(args[0].reg);
          this.setZN(res);
          aluText = `${a} >> ${cnt} = ${res}`;
          summary = `${args[0].reg} ← ${aluText}`;
          break;
        }
        case 'LOAD': {
          const addr = this.resolveAddress(args[1], regReads);
          const val = this.ram[addr];
          this.regs[args[0].reg] = val;
          regWrites.push(args[0].reg);
          memRead = addr;
          summary = `${args[0].reg} ← RAM[${formatHex(addr, 2)}] (${toI16(val)})`;
          break;
        }
        case 'STORE': {
          const addr = this.resolveAddress(args[0], regReads);
          const val = this.readOperand(args[1], regReads);
          this.ram[addr] = toU16(val);
          memWrite = addr;
          const mmioNote = addr >= DISPLAY_START && addr <= DISPLAY_END ? ' [DISPLAY]' : '';
          summary = `RAM[${formatHex(addr, 2)}]${mmioNote} ← ${toI16(val)}`;
          break;
        }
        case 'CMP': {
          const a = this.readOperand(args[0], regReads);
          const b = this.readOperand(args[1], regReads);
          const res = toU16(a - b);
          const sa = toI16(a);
          const sb = toI16(b);
          const sr = toI16(res);
          this.setZN(res);
          this.flags.C = a < b ? 1 : 0;
          this.flags.V = ((sa >= 0 && sb < 0 && sr < 0) || (sa < 0 && sb >= 0 && sr >= 0)) ? 1 : 0;
          aluText = `CMP ${sa} vs ${sb}`;
          summary = `Flags updated: Z=${this.flags.Z} N=${this.flags.N} C=${this.flags.C} V=${this.flags.V}`;
          break;
        }
        case 'JMP': {
          nextPc = args[0].target;
          jumped = true;
          summary = `PC ← ${args[0].label} (#${nextPc})`;
          break;
        }
        case 'JZ':
        case 'JE': {
          if (this.flags.Z === 1) {
            nextPc = args[0].target;
            jumped = true;
          }
          summary = jumped ? `Taken (Z=1) → ${args[0].label}` : `Not taken (Z=0)`;
          break;
        }
        case 'JNZ':
        case 'JNE': {
          if (this.flags.Z === 0) {
            nextPc = args[0].target;
            jumped = true;
          }
          summary = jumped ? `Taken (Z=0) → ${args[0].label}` : `Not taken (Z=1)`;
          break;
        }
        case 'JL':
        case 'JLT': {
          if (this.flags.N !== this.flags.V) {
            nextPc = args[0].target;
            jumped = true;
          }
          summary = jumped ? `Taken (<) → ${args[0].label}` : `Not taken`;
          break;
        }
        case 'JLE': {
          if (this.flags.Z === 1 || this.flags.N !== this.flags.V) {
            nextPc = args[0].target;
            jumped = true;
          }
          summary = jumped ? `Taken (<=) → ${args[0].label}` : `Not taken`;
          break;
        }
        case 'JG':
        case 'JGT': {
          if (this.flags.Z === 0 && this.flags.N === this.flags.V) {
            nextPc = args[0].target;
            jumped = true;
          }
          summary = jumped ? `Taken (>) → ${args[0].label}` : `Not taken`;
          break;
        }
        case 'JGE': {
          if (this.flags.N === this.flags.V) {
            nextPc = args[0].target;
            jumped = true;
          }
          summary = jumped ? `Taken (>=) → ${args[0].label}` : `Not taken`;
          break;
        }
        case 'JC': {
          if (this.flags.C === 1) {
            nextPc = args[0].target;
            jumped = true;
          }
          summary = jumped ? `Taken (C=1) → ${args[0].label}` : `Not taken (C=0)`;
          break;
        }
        case 'JNC': {
          if (this.flags.C === 0) {
            nextPc = args[0].target;
            jumped = true;
          }
          summary = jumped ? `Taken (C=0) → ${args[0].label}` : `Not taken (C=1)`;
          break;
        }
        case 'PUSH': {
          const val = this.readOperand(args[0], regReads);
          if (this.regs.SP === 0) throw new RuntimeError(line, 'Stack overflow! (SP reached 0x00)');
          this.regs.SP = toU16(this.regs.SP - 1);
          const addr = this.regs.SP & 0xFF;
          this.ram[addr] = toU16(val);
          regWrites.push('SP');
          memWrite = addr;
          summary = `PUSH ${toI16(val)} → Stack[${formatHex(addr, 2)}]`;
          break;
        }
        case 'POP': {
          if (this.regs.SP >= STACK_START) {
            throw new RuntimeError(line, 'Stack underflow! Tried to POP from an empty stack.');
          }
          const addr = this.regs.SP & 0xFF;
          const val = this.ram[addr];
          this.regs[args[0].reg] = val;
          this.regs.SP = toU16(this.regs.SP + 1);
          regWrites.push(args[0].reg, 'SP');
          memRead = addr;
          summary = `POP ${args[0].reg} ← ${toI16(val)} from Stack[${formatHex(addr, 2)}]`;
          break;
        }
        case 'CALL': {
          if (this.regs.SP === 0) throw new RuntimeError(line, 'Stack overflow during CALL! (Infinite recursion?)');
          this.regs.SP = toU16(this.regs.SP - 1);
          const addr = this.regs.SP & 0xFF;
          this.ram[addr] = toU16(this.pc + 1);
          regWrites.push('SP');
          memWrite = addr;
          nextPc = args[0].target;
          jumped = true;
          summary = `CALL ${args[0].label} (saved return PC=${this.pc + 1})`;
          break;
        }
        case 'RET': {
          if (this.regs.SP >= STACK_START) {
            throw new RuntimeError(line, 'Stack underflow on RET! Did you forget to balance PUSH/POP?');
          }
          const addr = this.regs.SP & 0xFF;
          nextPc = this.ram[addr];
          this.regs.SP = toU16(this.regs.SP + 1);
          regWrites.push('SP');
          memRead = addr;
          jumped = true;
          summary = `RET → PC=${nextPc}`;
          break;
        }
        case 'OUTN': {
          const val = toI16(this.readOperand(args[0], regReads));
          this.output += String(val);
          summary = `Console ← "${val}"`;
          break;
        }
        case 'OUTC': {
          const val = this.readOperand(args[0], regReads) & 0xFF;
          const ch = String.fromCharCode(val);
          this.output += ch;
          summary = `Console ← '${ch === '\n' ? '\\n' : ch}' (${val})`;
          break;
        }
        default:
          throw new RuntimeError(line, `Unimplemented opcode ${op}`);
      }
    } catch (err) {
      this.error = err;
      this.halted = true;
      return false;
    }

    const executedPc = this.pc;
    if (!this.halted) {
      this.pc = nextPc;
    }
    this.cycles++;
    this.lastEvent = {
      pc: executedPc,
      op,
      line,
      summary,
      regReads,
      regWrites,
      memRead,
      memWrite,
      aluText,
      jumped,
    };
    return true;
  }

  run(maxCycles = 50000, breakpoints = null) {
    let executed = 0;
    while (!this.halted && !this.error && executed < maxCycles) {
      const instr = this.program?.instructions[this.pc];
      if (executed > 0 && breakpoints && instr && breakpoints.has(instr.line)) {
        return { reason: 'breakpoint', line: instr.line, cycles: executed };
      }
      if (!this.step()) break;
      executed++;
    }
    if (this.error) return { reason: 'error', error: this.error, cycles: executed };
    if (this.halted) return { reason: 'halted', cycles: executed };
    return { reason: 'timeout', cycles: executed };
  }
}
