import test from 'node:test';
import assert from 'node:assert/strict';

import { assemble, AssemblyError } from '../src/cpu/assembler.js';
import { CPU, RuntimeError } from '../src/cpu/vm.js';
import {
  VALID_OPCODES,
  REGISTERS,
  MEMORY_SIZE,
  STACK_START,
  DISPLAY_START,
  DISPLAY_END,
  toU16,
  toI16,
} from '../src/cpu/isa.js';

// Tracks every opcode from VALID_OPCODES executed successfully during this suite
const exercisedOpcodes = new Set();

/**
 * Assemble and run a program using step() so every executed instruction's opcode
 * is recorded in exercisedOpcodes.
 */
function runAsm(source, { maxCycles = 50000, initialState = {}, maxHistory = 1500, breakpoints = null } = {}) {
  const assembled = assemble(source);
  const cpu = new CPU(maxHistory);
  cpu.load(assembled, initialState);

  let executed = 0;
  while (!cpu.halted && !cpu.error && executed < maxCycles) {
    const instr = cpu.program.instructions[cpu.pc];
    if (executed > 0 && breakpoints && instr && breakpoints.has(instr.line)) {
      return { cpu, assembled, res: { reason: 'breakpoint', line: instr.line, cycles: executed } };
    }
    const ok = cpu.step();
    if (!ok) break;
    if (cpu.lastEvent && VALID_OPCODES.has(cpu.lastEvent.op)) {
      exercisedOpcodes.add(cpu.lastEvent.op);
    }
    executed++;
  }

  let res;
  if (cpu.error) res = { reason: 'error', error: cpu.error, cycles: executed };
  else if (cpu.halted) res = { reason: 'halted', cycles: executed };
  else res = { reason: 'timeout', cycles: executed };

  return { cpu, assembled, res };
}

function assertFlags(cpu, expected, msg = '') {
  for (const k of ['Z', 'N', 'C', 'V']) {
    if (expected[k] !== undefined) {
      assert.equal(cpu.flags[k], expected[k], `${msg} flag ${k}`);
    }
  }
}

// ============================================================================
// 1. DATA MOVEMENT: MOV
// ============================================================================

test('MOV: decimal, negative, hex, binary, char literals, registers, and labels', () => {
  const { cpu, assembled, res } = runAsm(`
    .ORG 0x20
    arr: .DATA 123
    start:
      MOV R0, 42
      MOV R1, -15
      MOV R2, 0x1A3F
      MOV R3, 0b1010_0101
      MOV R4, 'A'
      MOV R5, arr
      MOV SP, R0
      MOV R0, start
      MOV R4, R2
      HLT
  `);
  assert.equal(res.reason, 'halted');
  assert.equal(cpu.regs.R0, assembled.labels.get('start').value);
  assert.equal(toI16(cpu.regs.R1), -15);
  assert.equal(cpu.regs.R1, 0xFFF1);
  assert.equal(cpu.regs.R2, 0x1A3F);
  assert.equal(cpu.regs.R3, 0b10100101);
  assert.equal(cpu.regs.R4, 0x1A3F);
  assert.equal(cpu.regs.R5, 0x20);
  assert.equal(cpu.regs.SP, 42);
});

test('MOV: signed/unsigned boundaries, negative hex/bin, and flag preservation', () => {
  const { cpu, res } = runAsm(`
    ; Set all 4 flags (Z=0, N=1, C=1, V=1) via 32767 - (-1) = -32768
    MOV R0, 32767
    SUB R0, -1
    ; MOV must not alter Z, N, C, V
    MOV R1, -32768
    MOV R2, 65535
    MOV R3, -0x10
    MOV R4, -0b110
    MOV R5, +0x0F
    HLT
  `);
  assert.equal(res.reason, 'halted');
  assert.equal(cpu.regs.R1, 0x8000);
  assert.equal(toI16(cpu.regs.R1), -32768);
  assert.equal(cpu.regs.R2, 0xFFFF);
  assert.equal(toI16(cpu.regs.R3), -16);
  assert.equal(toI16(cpu.regs.R4), -6);
  assert.equal(cpu.regs.R5, 15);
  assertFlags(cpu, { Z: 0, N: 1, C: 1, V: 1 }, 'MOV must preserve flags');
});

// ============================================================================
// 2. ARITHMETIC (ALU): ADD, SUB, INC, DEC, MUL, DIV, MOD, NEG
// ============================================================================

test('ADD: normal, zero, negative, unsigned carry, and signed overflow cases', () => {
  // Normal positive
  let r = runAsm('MOV R0, 10\nMOV R1, 25\nADD R0, R1\nHLT');
  assert.equal(r.cpu.regs.R0, 35);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 0, V: 0 }, 'ADD 10+25');

  // Zero + zero -> Z=1, N=0, C=0, V=0
  r = runAsm('MOV R0, 0\nADD R0, 0\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0, V: 0 }, 'ADD 0+0');

  // Negative result -> Z=0, N=1, C=0, V=0
  r = runAsm('MOV R0, 5\nADD R0, -10\nHLT');
  assert.equal(toI16(r.cpu.regs.R0), -5);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 0, V: 0 }, 'ADD 5+(-10)');

  // Unsigned carry to zero -> 0xFFFF + 1 = 0, Z=1, N=0, C=1, V=0
  r = runAsm('MOV R0, 0xFFFF\nADD R0, 1\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 1, V: 0 }, 'ADD 0xFFFF+1');

  // Signed positive overflow -> 32767 + 1 = -32768 (0x8000), Z=0, N=1, C=0, V=1
  r = runAsm('MOV R0, 32767\nADD R0, 1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x8000);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 0, V: 1 }, 'ADD 32767+1');

  // Signed negative overflow with carry -> -32768 + -1 = 32767 (0x7FFF), Z=0, N=0, C=1, V=1
  r = runAsm('MOV R0, -32768\nADD R0, -1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x7FFF);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 1, V: 1 }, 'ADD -32768+-1');
});

test('SUB: normal, zero, borrow, and signed overflow cases', () => {
  // Normal positive
  let r = runAsm('MOV R0, 20\nMOV R1, 7\nSUB R0, R1\nHLT');
  assert.equal(r.cpu.regs.R0, 13);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 0, V: 0 }, 'SUB 20-7');

  // Zero
  r = runAsm('MOV R0, 42\nSUB R0, 42\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0, V: 0 }, 'SUB 42-42');

  // Negative with unsigned borrow (5 < 12)
  r = runAsm('MOV R0, 5\nSUB R0, 12\nHLT');
  assert.equal(toI16(r.cpu.regs.R0), -7);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1, V: 0 }, 'SUB 5-12');

  // Signed overflow: -32768 - 1 = 32767 (no unsigned borrow: 0x8000 >= 1)
  r = runAsm('MOV R0, -32768\nSUB R0, 1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x7FFF);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 0, V: 1 }, 'SUB -32768-1');

  // Signed overflow: 32767 - (-1) = -32768 (unsigned borrow: 0x7FFF < 0xFFFF)
  r = runAsm('MOV R0, 32767\nSUB R0, -1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x8000);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1, V: 1 }, 'SUB 32767-(-1)');

  // Signed overflow: 0 - (-32768) = -32768
  r = runAsm('MOV R0, 0\nSUB R0, -32768\nHLT');
  assert.equal(r.cpu.regs.R0, 0x8000);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1, V: 1 }, 'SUB 0-(-32768)');
});

test('INC & DEC: normal, zero, carry/borrow, and signed overflow', () => {
  // INC normal
  let r = runAsm('MOV R0, 0\nINC R0\nHLT');
  assert.equal(r.cpu.regs.R0, 1);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 0, V: 0 }, 'INC 0');

  // INC wrap 0xFFFF -> 0 (C=1, Z=1)
  r = runAsm('MOV R0, 0xFFFF\nINC R0\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 1, V: 0 }, 'INC 0xFFFF');

  // INC signed overflow 32767 -> -32768 (V=1, N=1, C=0)
  r = runAsm('MOV R0, 32767\nINC R0\nHLT');
  assert.equal(r.cpu.regs.R0, 0x8000);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 0, V: 1 }, 'INC 32767');

  // DEC normal -> zero
  r = runAsm('MOV R0, 1\nDEC R0\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0, V: 0 }, 'DEC 1');

  // DEC borrow 0 -> 0xFFFF (-1)
  r = runAsm('MOV R0, 0\nDEC R0\nHLT');
  assert.equal(r.cpu.regs.R0, 0xFFFF);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1, V: 0 }, 'DEC 0');

  // DEC signed overflow -32768 -> 32767
  r = runAsm('MOV R0, -32768\nDEC R0\nHLT');
  assert.equal(r.cpu.regs.R0, 0x7FFF);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 0, V: 1 }, 'DEC -32768');
});

test('MUL: signed multiply, zero, negative, 16-bit wrap, and C/V preservation', () => {
  const { cpu, res } = runAsm(`
    ; Set C=1, V=1 first (32767 - (-1))
    MOV R5, 32767
    SUB R5, -1
    MOV R0, -6
    MOV R1, 7
    MUL R0, R1
    MOV R2, -6
    MUL R2, -7
    MOV R3, 123
    MUL R3, 0
    MOV R4, 300
    MUL R4, 300
    HLT
  `);
  assert.equal(res.reason, 'halted');
  assert.equal(toI16(cpu.regs.R0), -42);
  assert.equal(toI16(cpu.regs.R2), 42);
  assert.equal(cpu.regs.R3, 0);
  assert.equal(cpu.regs.R4, toU16(90000)); // 24464 (0x5F90)
  // Last MUL was 300*300 = 24464 (>0), so Z=0, N=0, while C=1, V=1 preserved
  assertFlags(cpu, { Z: 0, N: 0, C: 1, V: 1 }, 'MUL flags');

  // Negative result sets N=1, Z=0
  const neg = runAsm('MOV R0, -5\nMUL R0, 3\nHLT');
  assert.equal(toI16(neg.cpu.regs.R0), -15);
  assertFlags(neg.cpu, { Z: 0, N: 1 }, 'MUL negative');

  // Zero result sets Z=1, N=0
  const zero = runAsm('MOV R0, 99\nMUL R0, 0\nHLT');
  assert.equal(zero.cpu.regs.R0, 0);
  assertFlags(zero.cpu, { Z: 1, N: 0 }, 'MUL zero');
});

test('DIV: positive, negative, truncation toward zero, -32768 / -1, and divide by 0 RuntimeError', () => {
  let r = runAsm(`
    MOV R0, 42
    DIV R0, 6
    MOV R1, -7
    DIV R1, 2
    MOV R2, 7
    DIV R2, -2
    MOV R3, -7
    DIV R3, -2
    MOV R4, 1
    DIV R4, 2
    HLT
  `);
  assert.equal(r.res.reason, 'halted');
  assert.equal(toI16(r.cpu.regs.R0), 7);
  assert.equal(toI16(r.cpu.regs.R1), -3);
  assert.equal(toI16(r.cpu.regs.R2), -3);
  assert.equal(toI16(r.cpu.regs.R3), 3);
  assert.equal(r.cpu.regs.R4, 0);
  assertFlags(r.cpu, { Z: 1, N: 0 }, 'DIV 1/2');

  // Edge case: -32768 / -1 -> 0x8000 (-32768 in 16-bit two's complement), N=1, Z=0
  r = runAsm('MOV R0, -32768\nMOV R1, -1\nDIV R0, R1\nHLT');
  assert.equal(r.res.reason, 'halted');
  assert.equal(r.cpu.regs.R0, 0x8000);
  assert.equal(toI16(r.cpu.regs.R0), -32768);
  assertFlags(r.cpu, { Z: 0, N: 1 }, 'DIV -32768/-1');

  // Divide by zero (imm and reg)
  const divZeroImm = runAsm('MOV R0, 10\nDIV R0, 0\nHLT');
  assert.equal(divZeroImm.res.reason, 'error');
  assert.ok(divZeroImm.res.error instanceof RuntimeError);
  assert.equal(divZeroImm.res.error.line, 2);
  assert.match(divZeroImm.res.error.detail, /Division by zero/i);
  assert.equal(divZeroImm.cpu.halted, true);

  const divZeroReg = runAsm('MOV R0, 10\nMOV R1, 0\nDIV R0, R1\nHLT');
  assert.equal(divZeroReg.res.reason, 'error');
  assert.equal(divZeroReg.res.error.line, 3);
});

test('MOD: positive, negative dividend/divisor, -32768 % -1, and mod by 0 RuntimeError', () => {
  let r = runAsm(`
    MOV R0, 17
    MOD R0, 5
    MOV R1, -17
    MOD R1, 5
    MOV R2, 17
    MOD R2, -5
    MOV R3, -17
    MOD R3, -5
    MOV R4, -32768
    MOD R4, -1
    HLT
  `);
  assert.equal(r.res.reason, 'halted');
  assert.equal(toI16(r.cpu.regs.R0), 2);
  assert.equal(toI16(r.cpu.regs.R1), -2);
  assert.equal(toI16(r.cpu.regs.R2), 2);
  assert.equal(toI16(r.cpu.regs.R3), -2);
  assert.equal(r.cpu.regs.R4, 0);
  assertFlags(r.cpu, { Z: 1, N: 0 }, 'MOD -32768%-1');

  // Negative remainder sets N=1
  r = runAsm('MOV R0, -7\nMOV R1, 4\nMOD R0, R1\nHLT');
  assert.equal(toI16(r.cpu.regs.R0), -3);
  assertFlags(r.cpu, { Z: 0, N: 1 }, 'MOD -7%4');

  // Modulo by zero
  const modZero = runAsm('MOV R0, 10\nMOD R0, 0\nHLT');
  assert.equal(modZero.res.reason, 'error');
  assert.ok(modZero.res.error instanceof RuntimeError);
  assert.equal(modZero.res.error.line, 2);
  assert.match(modZero.res.error.detail, /Modulo by zero/i);
});

test('NEG: positive, negative, zero, and -32768 overflow V flag', () => {
  let r = runAsm('MOV R0, 42\nNEG R0\nHLT');
  assert.equal(toI16(r.cpu.regs.R0), -42);
  assertFlags(r.cpu, { Z: 0, N: 1, V: 0 }, 'NEG 42');

  r = runAsm('MOV R0, -42\nNEG R0\nHLT');
  assert.equal(toI16(r.cpu.regs.R0), 42);
  assertFlags(r.cpu, { Z: 0, N: 0, V: 0 }, 'NEG -42');

  r = runAsm('MOV R0, 0\nNEG R0\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, V: 0 }, 'NEG 0');

  // -32768 two's complement negation overflows back to -32768 (0x8000) with V=1
  r = runAsm('MOV R0, 0\nDEC R0\nMOV R1, -32768\nNEG R1\nHLT');
  assert.equal(r.cpu.regs.R1, 0x8000);
  assert.equal(toI16(r.cpu.regs.R1), -32768);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1, V: 1 }, 'NEG -32768 (C preserved)');
});

// ============================================================================
// 3. BITWISE & SHIFTS: AND, OR, XOR, NOT, SHL, SHR
// ============================================================================

test('AND, OR, XOR, NOT: bit operations, Z/N flags, and C/V preservation', () => {
  // Preserve C=1, V=1 across bitwise ops
  let r = runAsm(`
    MOV R5, 32767
    SUB R5, -1
    MOV R0, 0xF0F0
    AND R0, 0x0FF0
    MOV R1, 0x000F
    OR R1, 0x8000
    MOV R2, 0x1234
    XOR R2, R2
    MOV R3, 0x00FF
    NOT R3
    HLT
  `);
  assert.equal(r.res.reason, 'halted');
  assert.equal(r.cpu.regs.R0, 0x00F0);
  assert.equal(r.cpu.regs.R1, 0x800F);
  assert.equal(r.cpu.regs.R2, 0x0000);
  assert.equal(r.cpu.regs.R3, 0xFF00);
  // Last op was NOT 0x00FF -> 0xFF00 (Z=0, N=1), C/V still 1
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1, V: 1 }, 'Bitwise C/V preserved');

  // Check Z=1 on AND, OR, XOR, NOT individually
  r = runAsm('MOV R0, 0xAA\nAND R0, 0x55\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0 }, 'AND -> 0');

  r = runAsm('MOV R0, 0\nOR R0, 0\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0 }, 'OR -> 0');

  r = runAsm('MOV R0, 0xABCD\nXOR R0, 0xABCD\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0 }, 'XOR -> 0');

  r = runAsm('MOV R0, 0xFFFF\nNOT R0\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0 }, 'NOT 0xFFFF -> 0');
});

test('SHL: shift counts 0, 1, 4, 15, 16, 17, 32 and Z/N/C flags', () => {
  // Count 0 clears C even if C was 1
  let r = runAsm('MOV R0, 0\nDEC R0\nSHL R0, 0\nHLT');
  assert.equal(r.cpu.regs.R0, 0xFFFF);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 0 }, 'SHL count 0');

  // Count 1: bit 15 shifted out into C
  r = runAsm('MOV R0, 0x8001\nSHL R0, 1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x0002);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 1 }, 'SHL 0x8001 << 1');

  // Count 1: bit 14 shifts into bit 15 -> N=1, C=0
  r = runAsm('MOV R0, 0x4000\nSHL R0, 1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x8000);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 0 }, 'SHL 0x4000 << 1');

  // Count 4
  r = runAsm('MOV R0, 0x1234\nMOV R1, 4\nSHL R0, R1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x2340);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 1 }, 'SHL 0x1234 << 4');

  // Count 15: 0x0003 << 15 = 0x8000, bit 1 -> C=1, N=1
  r = runAsm('MOV R0, 0x0003\nSHL R0, 15\nHLT');
  assert.equal(r.cpu.regs.R0, 0x8000);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1 }, 'SHL 0x0003 << 15');

  // Count 16: 0x0001 << 16 = 0, bit 0 -> C=1, Z=1, N=0
  r = runAsm('MOV R0, 0x0001\nSHL R0, 16\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 1 }, 'SHL 0x0001 << 16');

  // Count 16 with bit 0 = 0 -> C=0
  r = runAsm('MOV R0, 0x8000\nSHL R0, 16\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0 }, 'SHL 0x8000 << 16');

  // Count 17 -> 0, C=0
  r = runAsm('MOV R0, 0xFFFF\nSHL R0, 17\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0 }, 'SHL 0xFFFF << 17');

  // Count 32 -> 0, C=0
  r = runAsm('MOV R0, 0xFFFF\nSHL R0, 32\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0 }, 'SHL 0xFFFF << 32');
});

test('SHR: logical shift counts 0, 1, 4, 15, 16, 17, 32 and Z/N/C flags', () => {
  // Count 0 clears C
  let r = runAsm('MOV R0, 0\nDEC R0\nSHR R0, 0\nHLT');
  assert.equal(r.cpu.regs.R0, 0xFFFF);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 0 }, 'SHR count 0');

  // Count 1: logical zero-fill MSB, bit 0 -> C=1
  r = runAsm('MOV R0, 0x8001\nSHR R0, 1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x4000);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 1 }, 'SHR 0x8001 >> 1');

  // Count 1 to zero
  r = runAsm('MOV R0, 1\nSHR R0, 1\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 1 }, 'SHR 1 >> 1');

  // Count 4 via register
  r = runAsm('MOV R0, 0x1238\nMOV R1, 4\nSHR R0, R1\nHLT');
  assert.equal(r.cpu.regs.R0, 0x0123);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 1 }, 'SHR 0x1238 >> 4');

  // Count 15: 0xC000 >> 15 = 1, bit 14 -> C=1
  r = runAsm('MOV R0, 0xC000\nSHR R0, 15\nHLT');
  assert.equal(r.cpu.regs.R0, 1);
  assertFlags(r.cpu, { Z: 0, N: 0, C: 1 }, 'SHR 0xC000 >> 15');

  // Count 16: 0x8000 >> 16 = 0, bit 15 -> C=1, Z=1, N=0
  r = runAsm('MOV R0, 0x8000\nSHR R0, 16\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 1 }, 'SHR 0x8000 >> 16');

  // Count 16 with MSB 0 -> C=0
  r = runAsm('MOV R0, 0x7FFF\nSHR R0, 16\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0 }, 'SHR 0x7FFF >> 16');

  // Count 17 -> 0, C=0
  r = runAsm('MOV R0, 0xFFFF\nSHR R0, 17\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0 }, 'SHR 0xFFFF >> 17');

  // Count 32 -> 0, C=0
  r = runAsm('MOV R0, 0xFFFF\nSHR R0, 32\nHLT');
  assert.equal(r.cpu.regs.R0, 0);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0 }, 'SHR 0xFFFF >> 32');
});

// ============================================================================
// 4. MEMORY (RAM): LOAD, STORE, ALL ADDRESSING MODES, MMIO DISPLAY
// ============================================================================

test('LOAD & STORE: all 14 addressing modes + reg/imm stores + flag preservation', () => {
  const { cpu, res } = runAsm(`
    .ORG 0x20
    lbl: .DATA 100, 101, 102, 103, 104, 105
    ; [0x20]=100, [0x21]=101, [0x22]=102, [0x23]=103, [0x24]=104, [0x25]=105
    ; Also pre-seed 0x10..0x15 and 0x1F via STORE
    main:
      STORE [0x10], 11
      STORE [0x11], 22
      STORE [0x12], 33
      STORE [0x1F], 99

      ; 1) [0x10]
      LOAD R0, [0x10]

      ; 2) [R1]
      MOV R1, 0x11
      LOAD R2, [R1]

      ; 3) [R1 + 2]  (0x11 + 2 = 0x13)
      STORE [R1 + 2], 44
      LOAD R3, [R1 + 2]

      ; 4) [R1 - 1]  (0x11 - 1 = 0x10)
      LOAD R4, [R1 - 1]

      ; 5) [R1 + R5] (0x11 + 1 = 0x12)
      MOV R5, 1
      LOAD R5, [R1 + R5]

      ; Set flags to test preservation during LOAD/STORE
      MOV R1, 1
      SUB R1, 2 ; Z=0, N=1, C=1, V=0
      STORE [0x40], R0
      LOAD R0, [0x40]
      HLT
  `);
  assert.equal(res.reason, 'halted');
  assert.equal(cpu.regs.R0, 11);
  assert.equal(cpu.regs.R2, 22);
  assert.equal(cpu.regs.R3, 44);
  assert.equal(cpu.regs.R4, 11);
  assert.equal(cpu.regs.R5, 33);
  assertFlags(cpu, { Z: 0, N: 1, C: 1, V: 0 }, 'LOAD/STORE preserve flags');

  // Remaining addressing modes:
  // [R0 - R1], [label], [label + 2], [label - 1], [label + R0], [label - R0],
  // [0x10 + R0], [0x10 + 2], [R0 + label]
  const r2 = runAsm(`
    .ORG 0x20
    lbl: .DATA 200, 201, 202, 203
    ; Write 199 at 0x1F (lbl - 1)
    STORE [lbl - 1], 199
    ; Write 55 at [0x10 + 2] = 0x12
    STORE [0x10 + 2], 55
    ; Write 77 at [0x10 + R0] where R0 = 3 -> 0x13
    MOV R0, 3
    STORE [0x10 + R0], 77

    ; [R0 - R1]: R0=0x23, R1=1 -> 0x22 (202)
    MOV R0, 0x23
    MOV R1, 1
    LOAD R2, [R0 - R1]

    ; [label] -> 0x20 (200)
    LOAD R3, [lbl]

    ; [label + 2] -> 0x22 (202)
    LOAD R4, [lbl + 2]

    ; [label - 1] -> 0x1F (199)
    LOAD R5, [lbl - 1]

    ; [label + R0]: R0=3 -> 0x23 (203)
    MOV R0, 3
    LOAD R1, [lbl + R0]

    ; [label - R0]: R0=1 -> 0x1F (199)
    MOV R0, 1
    STORE [0x50], R1
    LOAD R1, [lbl - R0]
    STORE [0x51], R1

    ; [0x10 + R0]: R0=3 -> 0x13 (77)
    MOV R0, 3
    LOAD R1, [0x10 + R0]
    STORE [0x52], R1

    ; [0x10 + 2]: 0x12 (55)
    LOAD R1, [0x10 + 2]
    STORE [0x53], R1

    ; [R0 + label]: R0=1 -> 0x21 (201)
    MOV R0, 1
    LOAD R1, [R0 + lbl]
    STORE [0x54], R1
    HLT
  `);
  assert.equal(r2.res.reason, 'halted');
  assert.equal(r2.cpu.regs.R2, 202);
  assert.equal(r2.cpu.regs.R3, 200);
  assert.equal(r2.cpu.regs.R4, 202);
  assert.equal(r2.cpu.regs.R5, 199);
  assert.equal(r2.cpu.ram[0x50], 203); // [lbl + R0]
  assert.equal(r2.cpu.ram[0x51], 199); // [lbl - R0]
  assert.equal(r2.cpu.ram[0x52], 77);  // [0x10 + R0]
  assert.equal(r2.cpu.ram[0x53], 55);  // [0x10 + 2]
  assert.equal(r2.cpu.ram[0x54], 201); // [R0 + lbl]
});

test('MMIO Display writes (0xD0..0xD7)', () => {
  const assembled = assemble(`
    MOV R0, 0xD0
    STORE [0xD0], 0b11111111
    STORE [R0 + 7], 0b10101010
    HLT
  `);
  const cpu = new CPU();
  cpu.load(assembled);

  cpu.step(); // MOV R0, 0xD0
  cpu.step(); // STORE [0xD0], 0xFF
  exercisedOpcodes.add('MOV');
  exercisedOpcodes.add('STORE');
  assert.equal(cpu.ram[DISPLAY_START], 0xFF);
  assert.equal(cpu.lastEvent.memWrite, DISPLAY_START);
  assert.match(cpu.lastEvent.summary, /\[DISPLAY\]/);

  cpu.step(); // STORE [R0 + 7], 0xAA
  assert.equal(cpu.ram[DISPLAY_END], 0xAA);
  assert.equal(cpu.lastEvent.memWrite, DISPLAY_END);
  assert.match(cpu.lastEvent.summary, /\[DISPLAY\]/);
});

// ============================================================================
// 5. CONTROL FLOW: CMP & ALL 13 JUMP OPCODES (TAKEN & NOT TAKEN)
// ============================================================================

test('CMP: reg/reg, reg/imm, imm/imm, and signed overflow comparison', () => {
  // reg/reg equal -> Z=1, N=0, C=0, V=0; regs unmodified
  let r = runAsm('MOV R0, 15\nMOV R1, 15\nCMP R0, R1\nHLT');
  assert.equal(r.cpu.regs.R0, 15);
  assert.equal(r.cpu.regs.R1, 15);
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0, V: 0 }, 'CMP 15 vs 15');

  // reg/imm less than unsigned & signed
  r = runAsm('MOV R0, 3\nCMP R0, 10\nHLT');
  assert.equal(r.cpu.regs.R0, 3);
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1, V: 0 }, 'CMP 3 vs 10');

  // imm/imm
  r = runAsm('CMP 20, 5\nHLT');
  assertFlags(r.cpu, { Z: 0, N: 0, C: 0, V: 0 }, 'CMP 20 vs 5');

  // Signed overflow: CMP -30000, 30000 -> -30000 - 30000 = -60000 -> +5536 (N=0, V=1 -> N != V)
  r = runAsm('CMP -30000, 30000\nHLT');
  assertFlags(r.cpu, { Z: 0, N: 0, C: 0, V: 1 }, 'CMP -30000 vs 30000');

  // Signed overflow: CMP 30000, -30000 -> +60000 -> -5536 (N=1, V=1 -> N == V)
  r = runAsm('CMP 30000, -30000\nHLT');
  assertFlags(r.cpu, { Z: 0, N: 1, C: 1, V: 1 }, 'CMP 30000 vs -30000');
});

test('Jumps: JMP, JZ, JE, JNZ, JNE (both taken and not-taken paths)', () => {
  // JMP
  let r = runAsm(`
    MOV R0, 1
    JMP skip
    MOV R0, 999
  skip:
    ADD R0, 2
    HLT
  `);
  assert.equal(r.cpu.regs.R0, 3);

  // JZ & JE: taken when Z=1, not taken when Z=0
  r = runAsm(`
    MOV R0, 0
    CMP 5, 5
    JZ jz_ok
    MOV R0, 100
  jz_ok:
    CMP 5, 6
    JZ jz_bad
    ADD R0, 1
    JMP je_test
  jz_bad:
    ADD R0, 500
  je_test:
    CMP -3, -3
    JE je_ok
    ADD R0, 500
  je_ok:
    CMP -3, 3
    JE je_bad
    ADD R0, 2
    HLT
  je_bad:
    ADD R0, 500
    HLT
  `);
  assert.equal(r.cpu.regs.R0, 3);

  // JNZ & JNE: taken when Z=0, not taken when Z=1
  r = runAsm(`
    MOV R0, 0
    CMP 5, 6
    JNZ jnz_ok
    ADD R0, 500
  jnz_ok:
    CMP 5, 5
    JNZ jnz_bad
    ADD R0, 10
    JMP jne_test
  jnz_bad:
    ADD R0, 500
  jne_test:
    CMP 1, 2
    JNE jne_ok
    ADD R0, 500
  jne_ok:
    CMP 2, 2
    JNE jne_bad
    ADD R0, 20
    HLT
  jne_bad:
    ADD R0, 500
    HLT
  `);
  assert.equal(r.cpu.regs.R0, 30);
});

test('Signed Jumps: JL, JLT, JLE, JG, JGT, JGE (taken, not-taken, and signed overflow)', () => {
  // Test normal + signed overflow (-30000 vs 30000 and 30000 vs -30000)
  const { cpu, res } = runAsm(`
    MOV R0, 0

    ; JL taken on overflow: -30000 < 30000 (N=0, V=1 => N!=V)
    CMP -30000, 30000
    JL jl_ok
    ADD R0, 1000
  jl_ok:
    ; JL not taken: 30000 > -30000 (N=1, V=1 => N==V)
    CMP 30000, -30000
    JL jl_bad
    ADD R0, 1
    JMP jlt_test
  jl_bad:
    ADD R0, 1000

  jlt_test:
    CMP -5, 2
    JLT jlt_ok
    ADD R0, 1000
  jlt_ok:
    CMP 5, 5
    JLT jlt_bad
    ADD R0, 2
    JMP jle_test
  jlt_bad:
    ADD R0, 1000

  jle_test:
    ; JLE taken on < (overflow) and on ==, not taken on >
    CMP -30000, 30000
    JLE jle_ok1
    ADD R0, 1000
  jle_ok1:
    CMP 7, 7
    JLE jle_ok2
    ADD R0, 1000
  jle_ok2:
    CMP 30000, -30000
    JLE jle_bad
    ADD R0, 4
    JMP jg_test
  jle_bad:
    ADD R0, 1000

  jg_test:
    ; JG taken on > (overflow: N=1, V=1, Z=0), not taken on == or <
    CMP 30000, -30000
    JG jg_ok
    ADD R0, 1000
  jg_ok:
    CMP 7, 7
    JG jg_bad
    CMP -30000, 30000
    JG jg_bad
    ADD R0, 8
    JMP jgt_test
  jg_bad:
    ADD R0, 1000

  jgt_test:
    CMP 10, -10
    JGT jgt_ok
    ADD R0, 1000
  jgt_ok:
    CMP -10, 10
    JGT jgt_bad
    ADD R0, 16
    JMP jge_test
  jgt_bad:
    ADD R0, 1000

  jge_test:
    ; JGE taken on > (overflow) and on ==, not taken on < (overflow)
    CMP 30000, -30000
    JGE jge_ok1
    ADD R0, 1000
  jge_ok1:
    CMP -4, -4
    JGE jge_ok2
    ADD R0, 1000
  jge_ok2:
    CMP -30000, 30000
    JGE jge_bad
    ADD R0, 32
    HLT
  jge_bad:
    ADD R0, 1000
    HLT
  `);
  assert.equal(res.reason, 'halted');
  assert.equal(cpu.regs.R0, 1 + 2 + 4 + 8 + 16 + 32);
});

test('Carry Jumps: JC, JNC (both taken and not-taken paths)', () => {
  const { cpu, res } = runAsm(`
    MOV R0, 0
    ; Trigger C=1 via 0xFFFF + 1
    MOV R1, 0xFFFF
    ADD R1, 1
    JC jc_ok
    ADD R0, 100
  jc_ok:
    ; Trigger C=0 via 1 + 1
    MOV R1, 1
    ADD R1, 1
    JC jc_bad
    ADD R0, 1
    JNC jnc_ok
    ADD R0, 100
  jnc_ok:
    ; Trigger C=1 via SHR 1, 1
    MOV R1, 1
    SHR R1, 1
    JNC jnc_bad
    ADD R0, 2
    HLT
  jc_bad:
    ADD R0, 100
  jnc_bad:
    ADD R0, 100
    HLT
  `);
  assert.equal(res.reason, 'halted');
  assert.equal(cpu.regs.R0, 3);
});

// ============================================================================
// 6. STACK & FUNCTIONS: PUSH, POP, CALL, RET
// ============================================================================

test('PUSH & POP: reg, imm, LIFO order, SP movement, and flag preservation', () => {
  const { cpu, res } = runAsm(`
    .ORG 0x10
    tag: .DATA 777
    MOV R0, 111
    MOV R5, 32767
    ADD R5, 1 ; Z=0, N=1, C=0, V=1
    PUSH R0
    PUSH 222
    PUSH tag
    POP R1
    POP R2
    POP R3
    HLT
  `);
  assert.equal(res.reason, 'halted');
  assert.equal(cpu.regs.R1, 0x10); // tag address
  assert.equal(cpu.regs.R2, 222);
  assert.equal(cpu.regs.R3, 111);
  assert.equal(cpu.regs.SP, STACK_START);
  // Values written in stack area remain in RAM at 0xCF, 0xCE, 0xCD
  assert.equal(cpu.ram[STACK_START - 1], 111);
  assert.equal(cpu.ram[STACK_START - 2], 222);
  assert.equal(cpu.ram[STACK_START - 3], 0x10);
  assertFlags(cpu, { Z: 0, N: 1, C: 0, V: 1 }, 'PUSH/POP preserve flags');
});

test('CALL & RET: nested calls and recursive factorial', () => {
  // Nested calls: double_plus_one(x) = double(x) + 1
  let r = runAsm(`
    MOV R0, 20
    CALL double_plus_one
    HLT

  double:
    ADD R0, R0
    RET

  double_plus_one:
    CALL double
    INC R0
    RET
  `);
  assert.equal(r.res.reason, 'halted');
  assert.equal(r.cpu.regs.R0, 41);
  assert.equal(r.cpu.regs.SP, STACK_START);

  // Recursive factorial(6) = 720
  r = runAsm(`
    MOV R0, 6
    CALL fact
    HLT

  fact:
    CMP R0, 1
    JLE base
    PUSH R0
    DEC R0
    CALL fact
    POP R1
    MUL R0, R1
    RET
  base:
    MOV R0, 1
    RET
  `);
  assert.equal(r.res.reason, 'halted');
  assert.equal(r.cpu.regs.R0, 720);
  assert.equal(r.cpu.regs.SP, STACK_START);
});

test('Stack runtime errors: POP underflow, RET underflow, PUSH overflow, CALL overflow', () => {
  // POP on empty stack
  let r = runAsm('POP R0\nHLT');
  assert.equal(r.res.reason, 'error');
  assert.ok(r.res.error instanceof RuntimeError);
  assert.equal(r.res.error.line, 1);
  assert.match(r.res.error.detail, /Stack underflow/i);

  // RET on empty stack
  r = runAsm('RET\nHLT');
  assert.equal(r.res.reason, 'error');
  assert.ok(r.res.error instanceof RuntimeError);
  assert.equal(r.res.error.line, 1);
  assert.match(r.res.error.detail, /Stack underflow on RET/i);

  // PUSH overflow (208 pushes from SP=0xD0 reach SP=0, 209th overflows)
  r = runAsm(`
    MOV R0, 208
  push_loop:
    PUSH R0
    DEC R0
    JNZ push_loop
    PUSH 999
    HLT
  `);
  assert.equal(r.res.reason, 'error');
  assert.ok(r.res.error instanceof RuntimeError);
  assert.equal(r.res.error.line, 7);
  assert.match(r.res.error.detail, /Stack overflow/i);

  // CALL overflow (infinite recursion exhausts SP down to 0)
  r = runAsm(`
  inf:
    CALL inf
    HLT
  `);
  assert.equal(r.res.reason, 'error');
  assert.ok(r.res.error instanceof RuntimeError);
  assert.equal(r.res.error.line, 3);
  assert.match(r.res.error.detail, /Stack overflow during CALL/i);
});

// ============================================================================
// 7. I/O & CONTROL: OUTN, OUTC, NOP, HLT, IMPLICIT HALT
// ============================================================================

test('OUTN & OUTC: positive, zero, negative numbers, ASCII chars, and registers', () => {
  const { cpu, res } = runAsm(`
    OUTN 42
    OUTC ' '
    OUTN 0
    OUTC ','
    MOV R0, -32768
    OUTN R0
    OUTC '\\n'
    MOV R1, 65
    OUTC R1
    OUTC 0x142 ; masks to 0x42 = 'B'
    HLT
  `);
  assert.equal(res.reason, 'halted');
  assert.equal(cpu.output, '42 0,-32768\nAB');
});

test('NOP, HLT, and implicit halt at end of program', () => {
  // NOP changes nothing except PC and cycles; HLT stops before trailing instructions
  let r = runAsm(`
    MOV R0, 7
    SUB R0, 7 ; Z=1, N=0, C=0, V=0
    NOP
    HLT
    MOV R0, 999
  `);
  assert.equal(r.res.reason, 'halted');
  assert.equal(r.cpu.regs.R0, 0);
  assert.equal(r.cpu.cycles, 4); // MOV, SUB, NOP, HLT
  assertFlags(r.cpu, { Z: 1, N: 0, C: 0, V: 0 });

  // Implicit halt (no HLT instruction)
  const assembled = assemble('MOV R0, 5\nINC R0');
  const cpu = new CPU();
  cpu.load(assembled);
  assert.equal(cpu.step(), true);
  exercisedOpcodes.add(cpu.lastEvent.op);
  assert.equal(cpu.step(), true);
  exercisedOpcodes.add(cpu.lastEvent.op);
  assert.equal(cpu.halted, false);
  // Next step hits end of program -> implicit halt
  assert.equal(cpu.step(), false);
  assert.equal(cpu.halted, true);
  assert.equal(cpu.lastEvent.op, 'END');
  assert.equal(cpu.regs.R0, 6);
});

// ============================================================================
// 8. DIRECTIVES, ESCAPES, LABELS, CASE-INSENSITIVITY, COMMENTS
// ============================================================================

test('Directives (.ORG, .DATA, .DW, .STRING, .STR), escapes, multiple labels, case-insensitivity, semicolon in strings', () => {
  const { cpu, assembled, res } = runAsm(
    [
      '; Default .ORG is 0x10',
      'def1: def2: .data 10, -5, 0x20, 0b101',
      '.ORG 0x30',
      'words: .dw \'A\', \'\\n\', \'\\r\', \'\\t\', \'\\0\', \'\\\'\', \'\\\\\'',
      'org_lbl: .org 0x40',
      'str1: .STRING "Hi;\\n\\r\\t\\0\\"\\\\\'" ; comment after string with semicolon',
      'str2: .sTr ""',
      'l1: l2: mOv r0, \';\' ; comment after semicolon char literal',
      'lOaD r1, [def1]',
      'LoAd r2, [def2 + 1]',
      'MoV r3, org_lbl',
      'mOv Sp, r3',
      'oUtN r0',
      'hLt',
    ].join('\r\n')
  );
  assert.equal(res.reason, 'halted');

  // Multiple data labels on one line share same address
  assert.equal(assembled.labels.get('def1').value, 0x10);
  assert.equal(assembled.labels.get('def2').value, 0x10);
  assert.equal(cpu.ram[0x10], 10);
  assert.equal(toI16(cpu.ram[0x11]), -5);
  assert.equal(cpu.ram[0x12], 0x20);
  assert.equal(cpu.ram[0x13], 5);

  // .DW with char escape sequences
  const expectedEscChars = [65, 10, 13, 9, 0, 39, 92];
  expectedEscChars.forEach((code, i) => {
    assert.equal(cpu.ram[0x30 + i], code, `char escape index ${i}`);
  });

  // Label on .ORG
  assert.equal(assembled.labels.get('org_lbl').value, 0x40);
  assert.equal(cpu.regs.R3, 0x40);
  assert.equal(cpu.regs.SP, 0x40);

  // .STRING with ; inside quotes, escapes, and null terminator
  const expectedStr1 = ['H', 'i', ';', '\n', '\r', '\t', '\0', '"', '\\', "'"].map((c) => c.charCodeAt(0));
  expectedStr1.push(0); // null terminator
  expectedStr1.forEach((code, i) => {
    assert.equal(cpu.ram[0x40 + i], code, `string escape index ${i}`);
  });

  // Empty .STR writes a single null terminator right after str1
  const str2Addr = assembled.labels.get('str2').value;
  assert.equal(str2Addr, 0x40 + expectedStr1.length);
  assert.equal(cpu.ram[str2Addr], 0);

  // Multiple code labels on same line + case-insensitive opcodes/regs
  assert.equal(assembled.labels.get('l1').value, 0);
  assert.equal(assembled.labels.get('l2').value, 0);
  assert.equal(cpu.regs.R0, ';'.charCodeAt(0));
  assert.equal(cpu.regs.R1, 10);
  assert.equal(toI16(cpu.regs.R2), -5);
  assert.equal(cpu.output, '59');
});

// ============================================================================
// 9. ASSEMBLER ERROR PATHS
// ============================================================================

test('Assembler errors: unknown opcode, wrong arg count, invalid directives', () => {
  const expectAsmErr = (src, line, pattern) => {
    assert.throws(
      () => assemble(src),
      (err) => {
        assert.ok(err instanceof AssemblyError, `Expected AssemblyError for: ${src}`);
        assert.equal(err.line, line, `Expected line ${line} for: ${src}`);
        if (pattern) assert.match(err.message, pattern);
        return true;
      }
    );
  };

  // Unknown opcode & unparseable mnemonic
  expectAsmErr('MOV R0, 1\nFOOBAR R0', 2, /Unknown instruction "FOOBAR"/);
  expectAsmErr('MOV1 R0, 1', 1, /Could not understand/);

  // Wrong argument counts across 0-arg, 1-arg, 2-arg instructions
  expectAsmErr('HLT 1', 1, /expects 0 operands, got 1/);
  expectAsmErr('NOP R0', 1, /expects 0 operands, got 1/);
  expectAsmErr('RET 0', 1, /expects 0 operands, got 1/);
  expectAsmErr('INC', 1, /expects 1 operand, got 0/);
  expectAsmErr('INC R0, R1', 1, /expects 1 operand, got 2/);
  expectAsmErr('PUSH', 1, /expects 1 operand, got 0/);
  expectAsmErr('JMP', 1, /expects 1 operand, got 0/);
  expectAsmErr('MOV R0', 1, /expects 2 operands, got 1/);
  expectAsmErr('MOV R0, 1, 2', 1, /expects 2 operands, got 3/);
  expectAsmErr('CMP R0', 1, /expects 2 operands, got 1/);
  expectAsmErr('LOAD R0', 1, /expects 2 operands, got 1/);
  expectAsmErr('STORE [0x10]', 1, /expects 2 operands, got 1/);

  // Invalid directives
  expectAsmErr('.', 1, /Invalid directive/);
  expectAsmErr('.123', 1, /Invalid directive/);
  expectAsmErr('.BOGUS 10', 1, /Unknown directive/);
  expectAsmErr('.ORG 256', 1, /Invalid \.ORG address/);
  expectAsmErr('.ORG -1', 1, /Invalid \.ORG address/);
  expectAsmErr('.ORG abc', 1, /Invalid \.ORG address/);
  expectAsmErr('.DATA', 1, /requires at least one value/);
  expectAsmErr('.DATA foo', 1, /Invalid number/);
  expectAsmErr('.ORG 255\n.DATA 1, 2', 2, /exceeds RAM limit/);
  expectAsmErr('.STRING unquoted', 1, /Expected a quoted string/);
  expectAsmErr('.ORG 254\n.STRING "ABC"', 2, /exceeds RAM limit/);
});

test('Assembler errors: labels (duplicate, reserved, jumping to data, undefined)', () => {
  const expectAsmErr = (src, line, pattern) => {
    assert.throws(
      () => assemble(src),
      (err) => {
        assert.ok(err instanceof AssemblyError);
        assert.equal(err.line, line);
        assert.match(err.message, pattern);
        return true;
      }
    );
  };

  // Duplicate label
  expectAsmErr('dup:\nMOV R0, 1\ndup:\nHLT', 3, /Duplicate label "dup"/);
  expectAsmErr('x: .DATA 1\nx: HLT', 2, /Duplicate label "x"/);

  // Reserved label names (registers and opcodes)
  for (const reg of REGISTERS) {
    expectAsmErr(`${reg}: HLT`, 1, /reserved register or instruction/);
  }
  expectAsmErr('mov: HLT', 1, /reserved register or instruction/);
  expectAsmErr('hlt: NOP', 1, /reserved register or instruction/);

  // Jumping / CALLing to data label
  expectAsmErr('arr: .DATA 1, 2\nJMP arr', 2, /Cannot jump to data label "arr"/);
  expectAsmErr('arr: .DATA 1\nJZ arr', 2, /Cannot jump to data label "arr"/);
  expectAsmErr('msg: .STRING "hi"\nCALL msg', 2, /Cannot jump to data label "msg"/);

  // Undefined target label
  expectAsmErr('JMP missing_target', 1, /Undefined label "missing_target"/);
});

test('Assembler errors: invalid operands, bracketed operands on ALU/stack/IO, out-of-bounds memory', () => {
  const expectAsmErr = (src, line, pattern) => {
    assert.throws(
      () => assemble(src),
      (err) => {
        assert.ok(err instanceof AssemblyError);
        assert.equal(err.line, line);
        assert.match(err.message, pattern);
        return true;
      }
    );
  };

  // Bracketed operand disallowed on ADD, CMP, PUSH, OUTN, OUTC (and MOV, SUB, etc.)
  expectAsmErr('ADD R0, [0x10]', 1, /ADD works on registers\/numbers only/);
  expectAsmErr('ADD [0x10], R0', 1, /ADD works on registers\/numbers only/);
  expectAsmErr('CMP R0, [0x10]', 1, /CMP cannot read RAM directly/);
  expectAsmErr('CMP [0x10], 5', 1, /CMP cannot read RAM directly/);
  expectAsmErr('PUSH [0x10]', 1, /PUSH cannot read RAM directly/);
  expectAsmErr('OUTN [0x10]', 1, /OUTN cannot read RAM directly/);
  expectAsmErr('OUTC [0x10]', 1, /OUTC cannot read RAM directly/);

  // LOAD / STORE missing brackets
  expectAsmErr('LOAD R0, 0x10', 1, /LOAD second operand must be a bracketed RAM address/);
  expectAsmErr('STORE 0x10, R0', 1, /STORE first operand must be a bracketed RAM address/);

  // Non-register destination
  expectAsmErr('MOV 5, 10', 1, /Destination "5" must be a register/);
  expectAsmErr('INC 5', 1, /Destination "5" must be a register/);
  expectAsmErr('POP 5', 1, /Destination "5" must be a register/);
  expectAsmErr('LOAD 5, [0x10]', 1, /Destination "5" must be a register/);

  // Empty brackets and out-of-bounds memory literals
  expectAsmErr('LOAD R0, []', 1, /Empty memory brackets/);
  expectAsmErr(`LOAD R0, [${MEMORY_SIZE}]`, 1, /out of bounds/);
  expectAsmErr('LOAD R0, [-1]', 1, /out of bounds/);
  expectAsmErr('STORE [0x100], R0', 1, /out of bounds/);
  expectAsmErr('LOAD R0, [0xFF + 1]', 1, /out of bounds/);
  expectAsmErr('LOAD R0, [0x00 - 1]', 1, /out of bounds/);

  // Unknown memory offsets / expressions / operands
  expectAsmErr('LOAD R0, [no_such_lbl]', 1, /Unknown memory address or label/);
  expectAsmErr('LOAD R0, [R0 + no_such_lbl]', 1, /Unknown memory offset/);
  expectAsmErr('LOAD R0, [foo + bar]', 1, /Invalid memory expression/);
  expectAsmErr('MOV R0, nope', 1, /Unknown operand "nope"/);
});

// ============================================================================
// 10. VM FEATURES: BREAKPOINTS, TIMEOUT, STEPBACK TIME TRAVEL
// ============================================================================

test('VM: breakpoint pause & resume (including loop re-entry)', () => {
  const assembled = assemble([
    'MOV R0, 0',     // line 1
    'loop:',         // line 2
    'INC R0',        // line 3  <- breakpoint
    'CMP R0, 3',     // line 4
    'JL loop',       // line 5
    'HLT',           // line 6
  ].join('\n'));

  const cpu = new CPU();
  cpu.load(assembled);
  const bps = new Set([3]);

  // First run: executes line 1 (MOV R0, 0), pauses before line 3
  let r = cpu.run(50000, bps);
  assert.equal(r.reason, 'breakpoint');
  assert.equal(r.line, 3);
  assert.equal(cpu.regs.R0, 0);

  // Resume: executes line 3 (R0=1), line 4, line 5 (jumps to loop), pauses before line 3 again
  r = cpu.run(50000, bps);
  assert.equal(r.reason, 'breakpoint');
  assert.equal(r.line, 3);
  assert.equal(cpu.regs.R0, 1);

  // Clear breakpoint and run to halt
  bps.clear();
  r = cpu.run(50000, bps);
  assert.equal(r.reason, 'halted');
  assert.equal(cpu.regs.R0, 3);
});

test('VM: timeout detection on infinite loop', () => {
  const { cpu, res } = runAsm('spin:\nJMP spin', { maxCycles: 25 });
  assert.equal(res.reason, 'timeout');
  assert.equal(res.cycles, 25);
  assert.equal(cpu.cycles, 25);
  assert.equal(cpu.halted, false);
  assert.equal(cpu.error, null);
});

test('VM: stepBack() time travel restores regs, flags, RAM, SP, output, and recovers from RuntimeError', () => {
  const assembled = assemble([
    'MOV R0, 10',      // line 1
    'SUB R0, 15',      // line 2 -> R0=-5, N=1, C=1
    'PUSH R0',         // line 3 -> SP=0xCF, ram[0xCF]=-5
    'OUTN R0',         // line 4 -> output="-5"
    'DIV R0, 0',       // line 5 -> RuntimeError!
    'HLT',             // line 6
  ].join('\n'));

  const cpu = new CPU();
  cpu.load(assembled);

  assert.equal(cpu.canStepBack(), false);
  assert.equal(cpu.stepBack(), false);

  const r = cpu.run(50000);
  assert.equal(r.reason, 'error');
  assert.ok(cpu.error instanceof RuntimeError);
  assert.equal(cpu.error.line, 5);
  assert.equal(cpu.halted, true);
  assert.equal(cpu.cycles, 4);

  // Step back from RuntimeError: restores pre-DIV state (error cleared, unhalted, pc=4)
  assert.equal(cpu.canStepBack(), true);
  assert.equal(cpu.stepBack(), true);
  assert.equal(cpu.error, null);
  assert.equal(cpu.halted, false);
  assert.equal(cpu.pc, 4);
  assert.equal(cpu.cycles, 4);
  assert.equal(cpu.output, '-5');

  // Step back past OUTN
  assert.equal(cpu.stepBack(), true);
  assert.equal(cpu.pc, 3);
  assert.equal(cpu.output, '');
  assert.equal(cpu.regs.SP, STACK_START - 1);
  assert.equal(toI16(cpu.ram[STACK_START - 1]), -5);

  // Step back past PUSH
  assert.equal(cpu.stepBack(), true);
  assert.equal(cpu.pc, 2);
  assert.equal(cpu.regs.SP, STACK_START);
  assert.equal(cpu.ram[STACK_START - 1], 0);
  assertFlags(cpu, { Z: 0, N: 1, C: 1, V: 0 });

  // Step back past SUB
  assert.equal(cpu.stepBack(), true);
  assert.equal(cpu.pc, 1);
  assert.equal(cpu.regs.R0, 10);
  assertFlags(cpu, { Z: 0, N: 0, C: 0, V: 0 });

  // Step back past MOV
  assert.equal(cpu.stepBack(), true);
  assert.equal(cpu.pc, 0);
  assert.equal(cpu.regs.R0, 0);
  assert.equal(cpu.cycles, 0);
  assert.equal(cpu.canStepBack(), false);
  assert.equal(cpu.stepBack(), false);

  // Also test maxHistory ring-buffer cap
  const bounded = new CPU(2);
  bounded.load(assemble('INC R0\nINC R0\nINC R0\nHLT'));
  bounded.step();
  bounded.step();
  bounded.step();
  assert.equal(bounded.regs.R0, 3);
  assert.equal(bounded.stepBack(), true);
  assert.equal(bounded.regs.R0, 2);
  assert.equal(bounded.stepBack(), true);
  assert.equal(bounded.regs.R0, 1);
  assert.equal(bounded.canStepBack(), false);
});

// ============================================================================
// 11. PROGRAMMATIC OPCODE COVERAGE GATE (ALL 39 OPCODES)
// ============================================================================

test('All 39 opcodes in VALID_OPCODES were exercised in assembled+executed snippets', () => {
  assert.equal(VALID_OPCODES.size, 39);
  const missing = [...VALID_OPCODES].filter((op) => !exercisedOpcodes.has(op));
  assert.deepEqual(missing, [], `Missing opcodes never executed: ${missing.join(', ')}`);
  assert.equal(exercisedOpcodes.size, VALID_OPCODES.size);
});
