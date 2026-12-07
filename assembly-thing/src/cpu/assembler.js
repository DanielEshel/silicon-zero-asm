/**
 * Two-Pass Assembler for SZ-16 Assembly Language
 * Supports labels, comments, hex/bin/char literals, memory indirect+offset,
 * and .ORG / .DATA / .STRING directives.
 */

import { REGISTERS, VALID_OPCODES, MEMORY_SIZE, toU16 } from './isa.js';

const REG_SET = new Set(REGISTERS);

export class AssemblyError extends Error {
  constructor(line, message, hint = '') {
    super(`Line ${line}: ${message}`);
    this.name = 'AssemblyError';
    this.line = line;
    this.detail = message;
    this.hint = hint;
  }
}

function stripComment(raw) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '\\' && (inSingle || inDouble)) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === ';' && !inSingle && !inDouble) {
      return raw.slice(0, i);
    }
  }
  return raw;
}

function splitOperands(str) {
  const parts = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;
  let inBracket = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\' && (inSingle || inDouble)) {
      current += ch + (str[i + 1] ?? '');
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '[' && !inSingle && !inDouble) inBracket = true;
    else if (ch === ']' && !inSingle && !inDouble) inBracket = false;
    else if (ch === ',' && !inSingle && !inDouble && !inBracket) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim().length > 0) parts.push(current.trim());
  return parts;
}

function parseNumberLiteral(token) {
  if (/^[+-]?0x[0-9a-fA-F]+$/i.test(token)) {
    return parseInt(token, 16);
  }
  if (/^[+-]?0b[01_]+$/i.test(token)) {
    const neg = token.startsWith('-');
    const clean = token.replace(/^[+-]?0b/i, '').replace(/_/g, '');
    if (clean.length === 0) return null;
    const val = parseInt(clean, 2);
    return neg ? -val : val;
  }
  if (/^[+-]?\d+$/.test(token)) {
    return parseInt(token, 10);
  }
  if (/^'(.|\\[nrt0'\\])'$/.test(token)) {
    const inner = token.slice(1, -1);
    if (inner === '\\n') return 10;
    if (inner === '\\r') return 13;
    if (inner === '\\t') return 9;
    if (inner === '\\0') return 0;
    if (inner === "\\'") return 39;
    if (inner === '\\\\') return 92;
    return inner.charCodeAt(0);
  }
  return null;
}

function parseStringLiteral(token, line) {
  if (!token.startsWith('"') || !token.endsWith('"') || token.length < 2) {
    throw new AssemblyError(line, `Expected a quoted string like "HELLO", got ${token}.`);
  }
  const inner = token.slice(1, -1);
  const chars = [];
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '"') {
      throw new AssemblyError(line, `Unexpected unescaped quote inside string ${token}.`, 'Use \\" for a literal quote or pass a single string.');
    } else if (inner[i] === '\\' && i + 1 < inner.length) {
      const next = inner[++i];
      if (next === 'n') chars.push(10);
      else if (next === 'r') chars.push(13);
      else if (next === 't') chars.push(9);
      else if (next === '0') chars.push(0);
      else if (next === '"') chars.push(34);
      else if (next === '\\') chars.push(92);
      else chars.push(next.charCodeAt(0));
    } else {
      chars.push(inner.charCodeAt(i));
    }
  }
  return chars;
}

function parseMemoryOperand(raw, line, labels) {
  const inner = raw.slice(1, -1).trim();
  if (!inner) {
    throw new AssemblyError(line, 'Empty memory brackets [].', 'Put an address or register inside brackets, e.g. [0x10] or [R1].');
  }

  // Match optional base +/- offset: e.g. R1 + 2, R1 - 1, arr + R2, 0x10
  const exprMatch = inner.match(/^([^\s+-]+)\s*([+-])\s*([^\s+-]+)$/);
  if (exprMatch) {
    const left = exprMatch[1];
    const sign = exprMatch[2] === '-' ? -1 : 1;
    const right = exprMatch[3];
    const leftUpper = left.toUpperCase();
    const rightUpper = right.toUpperCase();

    if (REG_SET.has(leftUpper)) {
      const offNum = parseNumberLiteral(right);
      if (offNum !== null) {
        return { kind: 'mem', baseReg: leftUpper, offset: sign * offNum, raw };
      }
      if (REG_SET.has(rightUpper)) {
        return { kind: 'mem', baseReg: leftUpper, indexReg: rightUpper, sign, offset: 0, raw };
      }
      if (labels.has(right)) {
        return { kind: 'mem', baseReg: leftUpper, offset: sign * labels.get(right).value, raw };
      }
      throw new AssemblyError(line, `Unknown memory offset "${right}" in ${raw}.`);
    }

    if (labels.has(left)) {
      const baseAddr = labels.get(left).value;
      if (REG_SET.has(rightUpper)) {
        return { kind: 'mem', baseReg: rightUpper, baseSign: sign, offset: baseAddr, raw };
      }
      const offNum = parseNumberLiteral(right);
      if (offNum !== null) {
        return { kind: 'mem', addr: (baseAddr + sign * offNum) & 0xFF, raw };
      }
    }

    const leftNum = parseNumberLiteral(left);
    if (leftNum !== null) {
      if (REG_SET.has(rightUpper)) {
        return { kind: 'mem', baseReg: rightUpper, baseSign: sign, offset: leftNum, raw };
      }
      const rightNum = parseNumberLiteral(right);
      if (rightNum !== null) {
        const addr = leftNum + sign * rightNum;
        if (addr < 0 || addr >= MEMORY_SIZE) {
          throw new AssemblyError(line, `Memory address ${addr} is out of bounds (0..${MEMORY_SIZE - 1}).`);
        }
        return { kind: 'mem', addr, raw };
      }
    }

    throw new AssemblyError(line, `Invalid memory expression ${raw}.`, 'Use [0x10], [R0], [R0 + 2], or [label + R0].');
  }

  const upper = inner.toUpperCase();
  if (REG_SET.has(upper)) {
    return { kind: 'mem', baseReg: upper, offset: 0, raw };
  }
  const num = parseNumberLiteral(inner);
  if (num !== null) {
    if (num < 0 || num >= MEMORY_SIZE) {
      throw new AssemblyError(line, `Memory address ${inner} is out of bounds (0..${MEMORY_SIZE - 1}).`);
    }
    return { kind: 'mem', addr: num, raw };
  }
  if (labels.has(inner)) {
    return { kind: 'mem', addr: labels.get(inner).value, label: inner, raw };
  }
  throw new AssemblyError(line, `Unknown memory address or label "${inner}" in ${raw}.`);
}

function parseValueOperand(raw, line, labels) {
  const upper = raw.toUpperCase();
  if (REG_SET.has(upper)) {
    return { kind: 'reg', reg: upper, raw };
  }
  const num = parseNumberLiteral(raw);
  if (num !== null) {
    return { kind: 'imm', value: toU16(num), signed: num, raw };
  }
  if (labels.has(raw)) {
    const lbl = labels.get(raw);
    return { kind: 'imm', value: toU16(lbl.value), signed: lbl.value, label: raw, raw };
  }
  throw new AssemblyError(
    line,
    `Unknown operand "${raw}".`,
    'Expected a register (R0–R5, SP), a number (42, 0x2A, 0b1010, \'A\'), or a defined label.'
  );
}

function parseTargetOperand(raw, line, labels) {
  if (labels.has(raw)) {
    const lbl = labels.get(raw);
    if (lbl.type !== 'code') {
      throw new AssemblyError(line, `Cannot jump to data label "${raw}".`, 'Jump targets must be code labels like "loop:".');
    }
    return { kind: 'label', target: lbl.value, label: raw, raw };
  }
  throw new AssemblyError(line, `Undefined label "${raw}".`, `Define "${raw}:" somewhere in your program.`);
}

export function assemble(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const labels = new Map(); // name -> { type: 'code'|'data', value: number, line: number }
  const rawInstructions = [];
  const dataWrites = []; // { addr, value, line }
  let dataPtr = 0x10; // Default .DATA address if .ORG not specified

  // PASS 1: Collect labels, data directives, and raw instruction tokens
  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1;
    let text = stripComment(lines[idx]).trim();
    if (!text) continue;

    // Handle one or more labels at start of line
    let pendingLabels = [];
    while (true) {
      const lblMatch = text.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/);
      if (!lblMatch) break;
      const name = lblMatch[1];
      if (REG_SET.has(name.toUpperCase()) || VALID_OPCODES.has(name.toUpperCase())) {
        throw new AssemblyError(lineNum, `Label "${name}" conflicts with a reserved register or instruction name.`);
      }
      if (labels.has(name)) {
        throw new AssemblyError(lineNum, `Duplicate label "${name}" (already defined on line ${labels.get(name).line}).`);
      }
      pendingLabels.push(name);
      text = lblMatch[2].trim();
    }

    // Directives: .ORG, .DATA, .STRING
    if (text.startsWith('.')) {
      const dirMatch = text.match(/^(\.[A-Za-z]+)\s*(.*)$/);
      if (!dirMatch) {
        throw new AssemblyError(lineNum, `Invalid directive "${text}".`, 'Supported directives: .ORG, .DATA, .STRING');
      }
      const dir = dirMatch[1].toUpperCase();
      const rest = dirMatch[2].trim();

      if (dir === '.ORG') {
        const addr = parseNumberLiteral(rest);
        if (addr === null || addr < 0 || addr >= MEMORY_SIZE) {
          throw new AssemblyError(lineNum, `Invalid .ORG address "${rest}". Must be 0..${MEMORY_SIZE - 1}.`);
        }
        dataPtr = addr;
        for (const name of pendingLabels) {
          labels.set(name, { type: 'data', value: dataPtr, line: lineNum });
        }
        continue;
      }

      if (dir === '.DATA' || dir === '.DW') {
        for (const name of pendingLabels) {
          labels.set(name, { type: 'data', value: dataPtr, line: lineNum });
        }
        const items = splitOperands(rest);
        if (items.length === 0) {
          throw new AssemblyError(lineNum, `${dir} requires at least one value.`);
        }
        for (const item of items) {
          const val = parseNumberLiteral(item);
          if (val === null) {
            throw new AssemblyError(lineNum, `Invalid number "${item}" in ${dir}.`);
          }
          if (dataPtr >= MEMORY_SIZE) {
            throw new AssemblyError(lineNum, `Data exceeds RAM limit (${MEMORY_SIZE} words).`);
          }
          dataWrites.push({ addr: dataPtr++, value: toU16(val), line: lineNum });
        }
        continue;
      }

      if (dir === '.STRING' || dir === '.STR') {
        for (const name of pendingLabels) {
          labels.set(name, { type: 'data', value: dataPtr, line: lineNum });
        }
        const chars = parseStringLiteral(rest, lineNum);
        chars.push(0); // Null-terminated
        for (const ch of chars) {
          if (dataPtr >= MEMORY_SIZE) {
            throw new AssemblyError(lineNum, `String exceeds RAM limit (${MEMORY_SIZE} words).`);
          }
          dataWrites.push({ addr: dataPtr++, value: toU16(ch), line: lineNum });
        }
        continue;
      }

      throw new AssemblyError(lineNum, `Unknown directive "${dir}".`, 'Supported directives: .ORG, .DATA, .STRING');
    }

    // Code labels point to the next instruction index
    for (const name of pendingLabels) {
      labels.set(name, { type: 'code', value: rawInstructions.length, line: lineNum });
    }

    if (!text) continue;

    // Parse instruction mnemonic + operand string
    const opMatch = text.match(/^([A-Za-z]+)(?:\s+(.*))?$/);
    if (!opMatch) {
      throw new AssemblyError(lineNum, `Could not understand "${text}".`, 'Instructions look like: MOV R0, 5');
    }
    const op = opMatch[1].toUpperCase();
    if (!VALID_OPCODES.has(op)) {
      throw new AssemblyError(
        lineNum,
        `Unknown instruction "${op}".`,
        'Check the ISA Reference button for valid instructions like MOV, ADD, SUB, CMP, JMP, LOAD, STORE.'
      );
    }
    const operands = opMatch[2] ? splitOperands(opMatch[2]) : [];
    rawInstructions.push({ op, operands, line: lineNum, source: lines[idx].trim() });
  }

  // PASS 2: Validate operands and resolve labels
  const instructions = [];
  const lineToPc = new Map();

  for (let pc = 0; pc < rawInstructions.length; pc++) {
    const { op, operands, line, source } = rawInstructions[pc];
    lineToPc.set(line, pc);

    const expectArgs = (count, hint) => {
      if (operands.length !== count) {
        throw new AssemblyError(
          line,
          `${op} expects ${count} operand${count === 1 ? '' : 's'}, got ${operands.length}.`,
          hint
        );
      }
    };

    const requireReg = (raw) => {
      const upper = raw.toUpperCase();
      if (!REG_SET.has(upper)) {
        throw new AssemblyError(line, `Destination "${raw}" must be a register (R0–R5 or SP).`);
      }
      return { kind: 'reg', reg: upper, raw };
    };

    let parsedArgs = [];

    if (op === 'NOP' || op === 'HLT' || op === 'RET') {
      expectArgs(0, `${op} takes no operands.`);
    } else if (op === 'INC' || op === 'DEC' || op === 'NEG' || op === 'NOT' || op === 'POP') {
      expectArgs(1, `Example: ${op} R0`);
      parsedArgs = [requireReg(operands[0])];
    } else if (op === 'PUSH' || op === 'OUTN' || op === 'OUTC') {
      expectArgs(1, `Example: ${op} R0`);
      if (operands[0].startsWith('[')) {
        throw new AssemblyError(
          line,
          `${op} cannot read RAM directly — LOAD into a register first.`,
          `Example: LOAD R0, ${operands[0]} then ${op} R0`
        );
      }
      parsedArgs = [parseValueOperand(operands[0], line, labels)];
    } else if (
      op === 'JMP' || op === 'JZ' || op === 'JE' || op === 'JNZ' || op === 'JNE' ||
      op === 'JL' || op === 'JLT' || op === 'JLE' || op === 'JG' || op === 'JGT' ||
      op === 'JGE' || op === 'JC' || op === 'JNC' || op === 'CALL'
    ) {
      expectArgs(1, `Example: ${op} my_label`);
      parsedArgs = [parseTargetOperand(operands[0], line, labels)];
    } else if (
      op === 'MOV' || op === 'ADD' || op === 'SUB' || op === 'MUL' || op === 'DIV' || op === 'MOD' ||
      op === 'AND' || op === 'OR' || op === 'XOR' || op === 'SHL' || op === 'SHR'
    ) {
      expectArgs(2, `Example: ${op} R0, R1`);
      if (operands[0].startsWith('[') || operands[1].startsWith('[')) {
        throw new AssemblyError(
          line,
          `${op} works on registers/numbers only — use LOAD and STORE for RAM access.`,
          'Example: LOAD R0, [0x10] or STORE [0x10], R0'
        );
      }
      parsedArgs = [requireReg(operands[0]), parseValueOperand(operands[1], line, labels)];
    } else if (op === 'CMP') {
      expectArgs(2, 'Example: CMP R0, R1 or CMP R0, 10');
      if (operands[0].startsWith('[') || operands[1].startsWith('[')) {
        throw new AssemblyError(
          line,
          'CMP cannot read RAM directly — LOAD into a register first.',
          'Example: LOAD R0, [0x10] then CMP R0, 10'
        );
      }
      parsedArgs = [parseValueOperand(operands[0], line, labels), parseValueOperand(operands[1], line, labels)];
    } else if (op === 'LOAD') {
      expectArgs(2, 'Example: LOAD R0, [0x10] or LOAD R0, [R1]');
      if (!operands[1].startsWith('[') || !operands[1].endsWith(']')) {
        throw new AssemblyError(line, `LOAD second operand must be a bracketed RAM address like [0x10] or [R1], got "${operands[1]}".`);
      }
      parsedArgs = [requireReg(operands[0]), parseMemoryOperand(operands[1], line, labels)];
    } else if (op === 'STORE') {
      expectArgs(2, 'Example: STORE [0x10], R0 or STORE [R1], 42');
      if (!operands[0].startsWith('[') || !operands[0].endsWith(']')) {
        throw new AssemblyError(line, `STORE first operand must be a bracketed RAM address like [0x10] or [R1], got "${operands[0]}".`);
      }
      parsedArgs = [parseMemoryOperand(operands[0], line, labels), parseValueOperand(operands[1], line, labels)];
    }

    instructions.push({ pc, op, args: parsedArgs, line, source });
  }

  return {
    instructions,
    labels,
    dataWrites,
    lineToPc,
  };
}
