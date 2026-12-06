/**
 * SZ-16 (Silicon Zero 16-bit) Instruction Set Architecture Reference & Metadata
 */

export const REGISTERS = ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'SP'];
export const GP_REGISTERS = ['R0', 'R1', 'R2', 'R3', 'R4', 'R5'];

export const MEMORY_SIZE = 256;
export const STACK_START = 0xD0; // PUSH decrements SP first, so first item lands at 0xCF
export const DISPLAY_START = 0xD0; // 0xD0..0xD7 (8 rows x 8 bits)
export const DISPLAY_END = 0xD7;
export const LED_ADDR = 0xF0;

export const ISA_CATEGORIES = [
  { id: 'data', label: 'Data Movement' },
  { id: 'arith', label: 'Arithmetic (ALU)' },
  { id: 'bits', label: 'Bitwise & Shifts' },
  { id: 'mem', label: 'Memory (RAM)' },
  { id: 'flow', label: 'Compare & Jumps' },
  { id: 'stack', label: 'Stack & Functions' },
  { id: 'io', label: 'I/O & Control' },
  { id: 'dir', label: 'Directives' },
];

export const ISA_DOCS = [
  // Data movement
  {
    op: 'MOV',
    cat: 'data',
    syntax: 'MOV dst, src',
    summary: 'Copy a value (number, label address, or register) into a register.',
    example: 'MOV R0, 42\nMOV R1, R0',
    flags: 'None',
    realWorld: 'x86: mov rax, 42 | ARM64: mov x0, #42',
  },
  // Arithmetic
  {
    op: 'ADD',
    cat: 'arith',
    syntax: 'ADD dst, src',
    summary: 'Add src to dst and store the result in dst (dst = dst + src).',
    example: 'ADD R0, R1\nADD R0, 10',
    flags: 'Z, N, C, V',
    realWorld: 'x86: add rax, rbx | ARM64: add x0, x0, x1',
  },
  {
    op: 'SUB',
    cat: 'arith',
    syntax: 'SUB dst, src',
    summary: 'Subtract src from dst and store in dst (dst = dst - src).',
    example: 'SUB R0, 1\nSUB R2, R1',
    flags: 'Z, N, C, V',
    realWorld: 'x86: sub rax, rbx | ARM64: sub x0, x0, x1',
  },
  {
    op: 'INC',
    cat: 'arith',
    syntax: 'INC dst',
    summary: 'Increment a register by 1 (dst = dst + 1).',
    example: 'INC R0',
    flags: 'Z, N, C, V',
    realWorld: 'x86: inc rax | ARM64: add x0, x0, #1',
  },
  {
    op: 'DEC',
    cat: 'arith',
    syntax: 'DEC dst',
    summary: 'Decrement a register by 1 (dst = dst - 1). Great for loop counters!',
    example: 'DEC R0',
    flags: 'Z, N, C, V',
    realWorld: 'x86: dec rcx | ARM64: subs x0, x0, #1',
  },
  {
    op: 'MUL',
    cat: 'arith',
    syntax: 'MUL dst, src',
    summary: 'Signed multiply dst by src (dst = dst * src, low 16 bits).',
    example: 'MUL R0, 3\nMUL R0, R1',
    flags: 'Z, N',
    realWorld: 'x86: imul rax, rbx | ARM64: mul x0, x0, x1',
  },
  {
    op: 'DIV',
    cat: 'arith',
    syntax: 'DIV dst, src',
    summary: 'Signed integer division (dst = trunc(dst / src)). Errors on divide by 0.',
    example: 'DIV R0, 60',
    flags: 'Z, N',
    realWorld: 'x86: idiv rbx | ARM64: sdiv x0, x0, x1',
  },
  {
    op: 'MOD',
    cat: 'arith',
    syntax: 'MOD dst, src',
    summary: 'Remainder of signed integer division (dst = dst % src).',
    example: 'MOD R0, 60',
    flags: 'Z, N',
    realWorld: 'x86: idiv (remainder in rdx)',
  },
  {
    op: 'NEG',
    cat: 'arith',
    syntax: 'NEG dst',
    summary: 'Two\'s complement negation (dst = -dst). Flips the sign of a number.',
    example: 'NEG R0',
    flags: 'Z, N, V',
    realWorld: 'x86: neg rax | ARM64: neg x0, x0',
  },
  // Bitwise
  {
    op: 'AND',
    cat: 'bits',
    syntax: 'AND dst, src',
    summary: 'Bitwise AND: keeps a 1 bit only where BOTH inputs have a 1. Ideal for bitmasks.',
    example: 'AND R0, 1  ; check odd/even',
    flags: 'Z, N',
    realWorld: 'x86: and rax, 1 | ARM64: and x0, x0, #1',
  },
  {
    op: 'OR',
    cat: 'bits',
    syntax: 'OR dst, src',
    summary: 'Bitwise OR: sets a bit to 1 if EITHER input has a 1. Ideal for turning bits on.',
    example: 'OR R0, 0b1000',
    flags: 'Z, N',
    realWorld: 'x86: or rax, rbx | ARM64: orr x0, x0, x1',
  },
  {
    op: 'XOR',
    cat: 'bits',
    syntax: 'XOR dst, src',
    summary: 'Bitwise XOR: 1 where bits differ. XOR R0, R0 zeroes a register!',
    example: 'XOR R0, 0xFF ; flip low 8 bits',
    flags: 'Z, N',
    realWorld: 'x86: xor eax, eax | ARM64: eor x0, x0, x1',
  },
  {
    op: 'NOT',
    cat: 'bits',
    syntax: 'NOT dst',
    summary: 'Bitwise NOT: flips every 0 bit to 1 and every 1 bit to 0.',
    example: 'NOT R0',
    flags: 'Z, N',
    realWorld: 'x86: not rax | ARM64: mvn x0, x0',
  },
  {
    op: 'SHL',
    cat: 'bits',
    syntax: 'SHL dst, count',
    summary: 'Shift bits left by count (fills right with 0s). Fast multiply by 2^count.',
    example: 'SHL R0, 3  ; R0 * 8',
    flags: 'Z, N, C',
    realWorld: 'x86: shl rax, 3 | ARM64: lsl x0, x0, #3',
  },
  {
    op: 'SHR',
    cat: 'bits',
    syntax: 'SHR dst, count',
    summary: 'Logical shift bits right by count (fills left with 0s). Unsigned divide by 2^count.',
    example: 'SHR R0, 1  ; R0 / 2',
    flags: 'Z, N, C',
    realWorld: 'x86: shr rax, 1 | ARM64: lsr x0, x0, #1',
  },
  // Memory
  {
    op: 'LOAD',
    cat: 'mem',
    syntax: 'LOAD dst, [addr]',
    summary: 'Read a 16-bit word from RAM into dst. Supports [0x10], [R1], [R1+2], [label].',
    example: 'LOAD R0, [0x10]\nLOAD R2, [R1]',
    flags: 'None',
    realWorld: 'x86: mov rax, [rbx] | ARM64: ldr x0, [x1]',
  },
  {
    op: 'STORE',
    cat: 'mem',
    syntax: 'STORE [addr], src',
    summary: 'Write a value (register or immediate) into RAM at [addr].',
    example: 'STORE [0x10], R0\nSTORE [R1 + 1], 0xFF',
    flags: 'None',
    realWorld: 'x86: mov [rbx], rax | ARM64: str x0, [x1]',
  },
  // Control flow
  {
    op: 'CMP',
    cat: 'flow',
    syntax: 'CMP a, b',
    summary: 'Compare a and b by computing (a - b) and updating FLAGS without changing a.',
    example: 'CMP R0, R1\nJG is_bigger',
    flags: 'Z, N, C, V',
    realWorld: 'x86: cmp rax, rbx | ARM64: cmp x0, x1',
  },
  {
    op: 'JMP',
    cat: 'flow',
    syntax: 'JMP label',
    summary: 'Unconditionally jump (set PC) to label.',
    example: 'JMP loop_start',
    flags: 'None',
    realWorld: 'x86: jmp label | ARM64: b label',
  },
  {
    op: 'JZ / JE',
    cat: 'flow',
    syntax: 'JZ label  (or JE label)',
    summary: 'Jump if Zero / Equal (Z == 1).',
    example: 'CMP R0, 0\nJE done',
    flags: 'None',
    realWorld: 'x86: jz / je | ARM64: b.eq',
  },
  {
    op: 'JNZ / JNE',
    cat: 'flow',
    syntax: 'JNZ label  (or JNE label)',
    summary: 'Jump if Not Zero / Not Equal (Z == 0).',
    example: 'DEC R0\nJNZ loop',
    flags: 'None',
    realWorld: 'x86: jnz / jne | ARM64: b.ne',
  },
  {
    op: 'JL / JLT',
    cat: 'flow',
    syntax: 'JL label  (or JLT label)',
    summary: 'Jump if Less Than (signed: N != V).',
    example: 'CMP R0, 0\nJL is_negative',
    flags: 'None',
    realWorld: 'x86: jl | ARM64: b.lt',
  },
  {
    op: 'JLE',
    cat: 'flow',
    syntax: 'JLE label',
    summary: 'Jump if Less Than or Equal (signed: Z == 1 or N != V).',
    example: 'CMP R0, R1\nJLE ok',
    flags: 'None',
    realWorld: 'x86: jle | ARM64: b.le',
  },
  {
    op: 'JG / JGT',
    cat: 'flow',
    syntax: 'JG label  (or JGT label)',
    summary: 'Jump if Greater Than (signed: Z == 0 and N == V).',
    example: 'CMP R0, R1\nJG r0_wins',
    flags: 'None',
    realWorld: 'x86: jg | ARM64: b.gt',
  },
  {
    op: 'JGE',
    cat: 'flow',
    syntax: 'JGE label',
    summary: 'Jump if Greater Than or Equal (signed: N == V).',
    example: 'CMP R0, 10\nJGE enough',
    flags: 'None',
    realWorld: 'x86: jge | ARM64: b.ge',
  },
  {
    op: 'JC / JNC',
    cat: 'flow',
    syntax: 'JC label  /  JNC label',
    summary: 'Jump if Carry flag is set (C == 1) or clear (C == 0).',
    example: 'SHR R0, 1\nJC bit_was_one',
    flags: 'None',
    realWorld: 'x86: jc / jnc | ARM64: b.cs / b.cc',
  },
  // Stack & Functions
  {
    op: 'PUSH',
    cat: 'stack',
    syntax: 'PUSH src',
    summary: 'Decrement SP by 1 and write src onto the top of the stack.',
    example: 'PUSH R0',
    flags: 'None',
    realWorld: 'x86: push rax | ARM64: str x0, [sp, #-16]!',
  },
  {
    op: 'POP',
    cat: 'stack',
    syntax: 'POP dst',
    summary: 'Read the top value from the stack into dst, then increment SP by 1.',
    example: 'POP R0',
    flags: 'None',
    realWorld: 'x86: pop rax | ARM64: ldr x0, [sp], #16',
  },
  {
    op: 'CALL',
    cat: 'stack',
    syntax: 'CALL label',
    summary: 'Push the return address (PC + 1) onto the stack and jump to label.',
    example: 'CALL square',
    flags: 'None',
    realWorld: 'x86: call func | ARM64: bl func',
  },
  {
    op: 'RET',
    cat: 'stack',
    syntax: 'RET',
    summary: 'Pop the return address from the stack and jump back to the caller.',
    example: 'RET',
    flags: 'None',
    realWorld: 'x86: ret | ARM64: ret',
  },
  // I/O & Control
  {
    op: 'OUTN',
    cat: 'io',
    syntax: 'OUTN src',
    summary: 'Print src as a signed decimal number to the Console.',
    example: 'OUTN R0',
    flags: 'None',
    realWorld: 'High-level syscall / printf("%d")',
  },
  {
    op: 'OUTC',
    cat: 'io',
    syntax: 'OUTC src',
    summary: 'Print src as an ASCII character to the Console (e.g., 65 prints "A").',
    example: 'OUTC \'A\'\nOUTC R0',
    flags: 'None',
    realWorld: 'Linux write(1, &ch, 1) syscall',
  },
  {
    op: 'NOP',
    cat: 'io',
    syntax: 'NOP',
    summary: 'No Operation — wastes 1 clock cycle doing nothing.',
    example: 'NOP',
    flags: 'None',
    realWorld: 'x86: nop | ARM64: nop',
  },
  {
    op: 'HLT',
    cat: 'io',
    syntax: 'HLT',
    summary: 'Halt the CPU and finish program execution.',
    example: 'HLT',
    flags: 'None',
    realWorld: 'x86: hlt / exit syscall',
  },
  // Directives
  {
    op: '.ORG',
    cat: 'dir',
    syntax: '.ORG addr',
    summary: 'Set the RAM address pointer where following .DATA or .STRING items are placed (default 0x10).',
    example: '.ORG 0x20',
    flags: 'None',
    realWorld: 'Assembler origin directive (.org)',
  },
  {
    op: '.DATA / .DW',
    cat: 'dir',
    syntax: 'label: .DATA v1, v2, ...',
    summary: 'Store one or more 16-bit numbers into RAM starting at the current .ORG address.',
    example: 'nums: .DATA 10, 20, 30',
    flags: 'None',
    realWorld: 'x86: dw / ARM: .hword',
  },
  {
    op: '.STRING / .STR',
    cat: 'dir',
    syntax: 'label: .STRING "text"',
    summary: 'Store a null-terminated ASCII string in RAM starting at the current .ORG address.',
    example: 'msg: .STRING "HI!\\n"',
    flags: 'None',
    realWorld: 'C / GAS: .asciz "text"',
  },
];

export const VALID_OPCODES = new Set([
  'MOV', 'ADD', 'SUB', 'INC', 'DEC', 'MUL', 'DIV', 'MOD', 'NEG',
  'AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR',
  'LOAD', 'STORE',
  'CMP', 'JMP', 'JZ', 'JE', 'JNZ', 'JNE', 'JL', 'JLT', 'JLE', 'JG', 'JGT', 'JGE', 'JC', 'JNC',
  'PUSH', 'POP', 'CALL', 'RET',
  'OUTN', 'OUTC', 'NOP', 'HLT',
]);

export function toU16(n) {
  return ((n | 0) & 0xFFFF) >>> 0;
}

export function toI16(n) {
  const u = toU16(n);
  return u >= 0x8000 ? u - 0x10000 : u;
}

export function formatHex(val, digits = 4) {
  return '0x' + toU16(val).toString(16).toUpperCase().padStart(digits, '0');
}

export function formatBin(val, bits = 16) {
  const s = toU16(val).toString(2).padStart(bits, '0');
  if (bits === 16) {
    return `${s.slice(0, 4)}_${s.slice(4, 8)}_${s.slice(8, 12)}_${s.slice(12, 16)}`;
  }
  return `${s.slice(0, 4)}_${s.slice(4, 8)}`;
}
