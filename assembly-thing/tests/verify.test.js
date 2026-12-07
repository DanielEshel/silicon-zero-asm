import test from 'node:test';
import assert from 'node:assert/strict';

import { assemble, AssemblyError } from '../src/cpu/assembler.js';
import { CPU } from '../src/cpu/vm.js';
import { toU16, VALID_OPCODES, ISA_DOCS } from '../src/cpu/isa.js';
import { LEVELS } from '../src/curriculum/levels.js';
import { EXAMPLES } from '../src/curriculum/examples.js';

test('Curriculum has 27 levels across 8 chapters', () => {
  assert.equal(LEVELS.length, 27);
});

test('Every level starterCode assembles cleanly', () => {
  for (const lvl of LEVELS) {
    assert.doesNotThrow(() => assemble(lvl.starterCode), `Level ${lvl.id} starterCode failed to assemble`);
  }
});

test('Every opcode in VALID_OPCODES is documented in ISA_DOCS', () => {
  const documentedOps = new Set();
  for (const doc of ISA_DOCS) {
    for (const part of doc.op.split('/')) {
      documentedOps.add(part.trim().toUpperCase());
    }
  }
  for (const op of VALID_OPCODES) {
    assert.ok(documentedOps.has(op), `Opcode ${op} is missing from ISA_DOCS`);
  }
});

test('Assembler rejects unknown opcodes and undefined labels with line numbers', () => {
  assert.throws(() => assemble('MOV R0, 1\nFOOBAR R0\nHLT'), (err) => {
    assert.ok(err instanceof AssemblyError);
    assert.equal(err.line, 2);
    return true;
  });

  assert.throws(() => assemble('JMP nowhere\nHLT'), (err) => {
    assert.ok(err instanceof AssemblyError);
    assert.equal(err.line, 1);
    return true;
  });
});

test('VM supports time-travel stepBack()', () => {
  const prog = assemble('MOV R0, 10\nADD R0, 5\nHLT');
  const cpu = new CPU();
  cpu.load(prog);
  cpu.step();
  assert.equal(cpu.regs.R0, 10);
  cpu.step();
  assert.equal(cpu.regs.R0, 15);
  assert.equal(cpu.canStepBack(), true);
  cpu.stepBack();
  assert.equal(cpu.regs.R0, 10);
  assert.equal(cpu.pc, 1);
  cpu.stepBack();
  assert.equal(cpu.regs.R0, 0);
  assert.equal(cpu.pc, 0);
});

for (const lvl of LEVELS) {
  test(`Level ${lvl.id} (${lvl.title}) reference solution passes all tests`, () => {
    const assembled = assemble(lvl.solution);
    assert.ok(assembled.instructions.length > 0);

    for (const tc of lvl.tests) {
      const cpu = new CPU(0);
      cpu.load(assembled, tc.setup || {});
      const res = cpu.run(50000);
      assert.equal(res.reason, 'halted', `Level ${lvl.id} test "${tc.name}" failed to halt: ${res.reason} ${res.error?.message || ''}`);

      const exp = tc.expect || {};
      if (exp.regs) {
        for (const [reg, want] of Object.entries(exp.regs)) {
          assert.equal(toU16(cpu.regs[reg]), toU16(want), `Level ${lvl.id} "${tc.name}" ${reg}`);
        }
      }
      if (exp.ram) {
        for (const [addrStr, want] of Object.entries(exp.ram)) {
          const addr = Number(addrStr);
          assert.equal(toU16(cpu.ram[addr]), toU16(want), `Level ${lvl.id} "${tc.name}" RAM[${addr}]`);
        }
      }
      if (exp.strings) {
        for (const { addr, text } of exp.strings) {
          let actual = '';
          for (let i = 0; i < text.length + 16; i++) {
            const ch = cpu.ram[(addr + i) & 0xFF];
            if (ch === 0) break;
            actual += String.fromCharCode(ch & 0xFF);
          }
          assert.equal(actual, text, `Level ${lvl.id} "${tc.name}" string@${addr}`);
        }
      }
      if (typeof exp.output === 'string') {
        assert.equal(cpu.output, exp.output, `Level ${lvl.id} "${tc.name}" console output`);
      }
    }
  });
}

for (const ex of EXAMPLES) {
  test(`Example ${ex.id} (${ex.title}) assembles and halts cleanly`, () => {
    const assembled = assemble(ex.code);
    const cpu = new CPU(0);
    cpu.load(assembled);
    const res = cpu.run(50000);
    assert.equal(res.reason, 'halted', `Example ${ex.id} did not halt cleanly: ${res.reason} ${res.error?.message || ''}`);
  });
}

test('Key example outputs match expectations', () => {
  const runEx = (id) => {
    const ex = EXAMPLES.find(e => e.id === id);
    const cpu = new CPU(0);
    cpu.load(assemble(ex.code));
    cpu.run(50000);
    return cpu;
  };

  assert.equal(runEx('ex-hello').output, 'HELLO, SILICON ZERO!\n');
  assert.equal(runEx('ex-gcd').output, '21');
  assert.equal(runEx('ex-xor-swap').output, '42,1337');
  assert.equal(runEx('ex-xor-cipher').output, 'ASM!');
  assert.equal(runEx('ex-stack-fact').output, '720');
  assert.equal(runEx('ex-bubble').output, '3 7 11 19 25 42 ');
  assert.equal(runEx('ex-primes').output, '2 3 5 7 11 13 17 19 23 29 ');
  assert.equal(runEx('ex-binary-print').output, '10101101');
});
