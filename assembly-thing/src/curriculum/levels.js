/**
 * SILICON ZERO Curriculum — 8 Chapters, 27 Progressive Levels
 * Designed to take a total beginner (zero CPU/assembly knowledge) to an Assembly Unit.
 */

export const CHAPTERS = [
  {
    id: 0,
    title: 'Inside the Silicon',
    subtitle: 'Registers, numbers & your first instructions',
    color: '#38bdf8',
  },
  {
    id: 1,
    title: 'The ALU',
    subtitle: 'Arithmetic, formulas, division & remainders',
    color: '#34d399',
  },
  {
    id: 2,
    title: 'Flags & Control Flow',
    subtitle: 'Comparisons, branches, loops & factorials',
    color: '#fbbf24',
  },
  {
    id: 3,
    title: 'RAM & Pointers',
    subtitle: 'Memory addresses, arrays & in-place algorithms',
    color: '#a78bfa',
  },
  {
    id: 4,
    title: 'Bitwise & Hardware I/O',
    subtitle: 'Bitmasks, shifts, popcount & 8×8 pixel graphics',
    color: '#f472b6',
  },
  {
    id: 5,
    title: 'The Stack & Functions',
    subtitle: 'PUSH, POP, CALL, RET & recursion',
    color: '#fb923c',
  },
  {
    id: 6,
    title: 'Strings & Terminal',
    subtitle: 'ASCII encoding, console I/O & string manipulation',
    color: '#2dd4bf',
  },
  {
    id: 7,
    title: 'Assembly Unit Trials',
    subtitle: 'Sorting, binary search & prime checking',
    color: '#f87171',
  },
];

export const LEVELS = [
  // ==================== CHAPTER 0: INSIDE THE SILICON ====================
  {
    id: '0-1',
    chapter: 0,
    title: 'Meet the Registers',
    xp: 50,
    parInstructions: 3,
    concept: `
      <p>A <strong>CPU</strong> (Central Processing Unit) is a tiny electronic calculator that executes one simple instruction at a time, billions of times per second.</p>
      <p>Inside the CPU are ultra-fast storage slots called <strong>Registers</strong>. Our SZ-16 CPU has 6 general-purpose registers named <code>R0</code> through <code>R5</code>. Each register holds a single 16-bit number.</p>
      <p>The most fundamental assembly instruction is <code>MOV</code> (move/copy):</p>
      <pre>MOV R0, 42   ; puts the number 42 into register R0</pre>
      <p>When your program is finished, always end with <code>HLT</code> to halt the CPU. Anything after a semicolon <code>;</code> is a comment for humans — the CPU ignores it.</p>
      <div class="real-world"><strong>Real CPU Bridge:</strong> On x86-64, registers are called <code>RAX, RBX, RCX...</code> and you write <code>mov rax, 42</code>. Same idea!</div>
    `,
    goal: 'Put <code>42</code> into <code>R0</code>, put <code>7</code> into <code>R1</code>, and then <code>HLT</code>.',
    starterCode: `; Welcome to SILICON ZERO!
; Use MOV to load numbers into registers.
; Example: MOV R0, 42

MOV R0, 0
MOV R1, 0
HLT`,
    hints: [
      'Replace the 0 in "MOV R0, 0" with 42.',
      'Replace the 0 in "MOV R1, 0" with 7, then click "✓ Check" or "Step"!',
    ],
    solution: `MOV R0, 42
MOV R1, 7
HLT`,
    tests: [
      { name: 'Load 42 and 7', setup: {}, expect: { regs: { R0: 42, R1: 7 } } },
    ],
  },
  {
    id: '0-2',
    chapter: 0,
    title: 'Copy & Swap',
    xp: 60,
    parInstructions: 4,
    concept: `
      <p><code>MOV</code> can also copy a value from one register into another:</p>
      <pre>MOV R2, R0   ; copies R0's value into R2 (R0 stays unchanged)</pre>
      <p><strong>Watch out!</strong> If you write <code>MOV R0, R1</code> directly, the old value in <code>R0</code> is overwritten and lost forever! To <strong>swap</strong> two registers, use a third register (like <code>R2</code>) as a temporary holding spot — just like swapping two cups of liquid using an empty third cup.</p>
    `,
    goal: 'Swap the values in <code>R0</code> and <code>R1</code>. (You may use <code>R2</code> as a temporary register.)',
    starterCode: `; R0 and R1 already contain secret test values!
; Swap them so R0 gets R1's old value, and R1 gets R0's old value.

; Step 1: Save R0 into R2
; Step 2: Copy R1 into R0
; Step 3: Copy R2 into R1

HLT`,
    hints: [
      'First save R0: MOV R2, R0',
      'Then overwrite R0 with R1: MOV R0, R1',
      'Finally restore the saved value into R1: MOV R1, R2',
    ],
    solution: `MOV R2, R0
MOV R0, R1
MOV R1, R2
HLT`,
    tests: [
      { name: 'Swap 10 and 25', setup: { regs: { R0: 10, R1: 25 } }, expect: { regs: { R0: 25, R1: 10 } } },
      { name: 'Swap -5 and 99', setup: { regs: { R0: -5, R1: 99 } }, expect: { regs: { R0: 99, R1: -5 } } },
      { name: 'Swap 0 and 1000', setup: { regs: { R0: 0, R1: 1000 } }, expect: { regs: { R0: 1000, R1: 0 } } },
    ],
  },
  {
    id: '0-3',
    chapter: 0,
    title: 'Hex & Binary Literals',
    xp: 60,
    parInstructions: 4,
    concept: `
      <p>Computers actually store everything in <strong>binary</strong> (base 2, using only <code>0</code> and <code>1</code>). Because long binary strings are hard to read, assembly programmers also love <strong>hexadecimal</strong> (base 16, digits <code>0-9</code> and <code>A-F</code>) where every hex digit equals exactly 4 bits!</p>
      <p>In SZ-16 assembly, you can write numbers in any base — the CPU sees the exact same bits:</p>
      <pre>MOV R0, 255        ; decimal
MOV R1, 0xFF       ; hexadecimal (255)
MOV R2, 0b11111111 ; binary (255)</pre>
      <p><em>Tip: Try <strong>Labs → Binary &amp; Hex</strong> in the top bar anytime to build intuition!</em></p>
    `,
    goal: 'Load <code>0x1A</code> (26) into <code>R0</code>, <code>0b101010</code> (42) into <code>R1</code>, and <code>0xCAFE</code> into <code>R2</code>.',
    starterCode: `; Load hex and binary literals into R0, R1, R2
MOV R0, 0x00
MOV R1, 0b0
MOV R2, 0x0000
HLT`,
    hints: [
      'Write: MOV R0, 0x1A',
      'Write: MOV R1, 0b101010 and MOV R2, 0xCAFE',
    ],
    solution: `MOV R0, 0x1A
MOV R1, 0b101010
MOV R2, 0xCAFE
HLT`,
    tests: [
      { name: 'Hex & binary values', setup: {}, expect: { regs: { R0: 0x1A, R1: 0b101010, R2: 0xCAFE } } },
    ],
  },

  // ==================== CHAPTER 1: THE ALU ====================
  {
    id: '1-1',
    chapter: 1,
    title: 'First Addition',
    xp: 70,
    parInstructions: 3,
    concept: `
      <p>The <strong>ALU (Arithmetic Logic Unit)</strong> is the math engine inside the CPU. When you execute <code>ADD</code>, the Control Unit routes two values into the ALU and writes the sum back into the destination register.</p>
      <pre>ADD dst, src   ; dst = dst + src</pre>
      <p>Notice that assembly uses <strong>two-address</strong> math: <code>ADD R2, R0</code> adds <code>R0</code> onto whatever is already inside <code>R2</code>. Watch the ALU &amp; Registers light up in the <strong>CPU</strong> tab when you step through!</p>
    `,
    goal: 'Compute <code>R0 + R1</code> and store the result in <code>R2</code> (without destroying <code>R0</code> or <code>R1</code>).',
    starterCode: `; Store R0 + R1 into R2
MOV R2, R0
; Now add R1 to R2!

HLT`,
    hints: [
      'You already copied R0 into R2.',
      'Add R1 into R2 with: ADD R2, R1',
    ],
    solution: `MOV R2, R0
ADD R2, R1
HLT`,
    tests: [
      { name: '12 + 30 = 42', setup: { regs: { R0: 12, R1: 30 } }, expect: { regs: { R0: 12, R1: 30, R2: 42 } } },
      { name: '-10 + 25 = 15', setup: { regs: { R0: -10, R1: 25 } }, expect: { regs: { R0: -10, R1: 25, R2: 15 } } },
      { name: '0 + 0 = 0', setup: { regs: { R0: 0, R1: 0 } }, expect: { regs: { R0: 0, R1: 0, R2: 0 } } },
    ],
  },
  {
    id: '1-2',
    chapter: 1,
    title: 'Formula Builder',
    xp: 80,
    parInstructions: 5,
    concept: `
      <p>In high-level languages like Python or C, you can write <code>y = (a * 3) - b + 5</code> on one line. A CPU can only do <strong>one tiny operation per instruction</strong>, so compilers break formulas down into a sequence of steps:</p>
      <pre>MUL R2, 3    ; R2 = R2 * 3
SUB R2, R1   ; R2 = R2 - R1
ADD R2, 5    ; R2 = R2 + 5</pre>
      <p>Congratulations — by breaking formulas into register steps, you are literally thinking like a C compiler!</p>
    `,
    goal: 'Compute <code>(R0 * 3) - R1 + 5</code> and store the answer in <code>R2</code>.',
    starterCode: `; Compute R2 = (R0 * 3) - R1 + 5
MOV R2, R0
; Multiply by 3, subtract R1, add 5

HLT`,
    hints: [
      'First copy R0 into R2, then MUL R2, 3.',
      'Then SUB R2, R1, and finally ADD R2, 5.',
    ],
    solution: `MOV R2, R0
MUL R2, 3
SUB R2, R1
ADD R2, 5
HLT`,
    tests: [
      { name: '(10*3) - 4 + 5 = 31', setup: { regs: { R0: 10, R1: 4 } }, expect: { regs: { R2: 31 } } },
      { name: '(0*3) - 5 + 5 = 0', setup: { regs: { R0: 0, R1: 5 } }, expect: { regs: { R2: 0 } } },
      { name: '(-2*3) - 10 + 5 = -11', setup: { regs: { R0: -2, R1: 10 } }, expect: { regs: { R2: -11 } } },
    ],
  },
  {
    id: '1-3',
    chapter: 1,
    title: 'Clock Splitter (DIV & MOD)',
    xp: 90,
    parInstructions: 5,
    concept: `
      <p>CPUs perform <strong>integer division</strong>: <code>DIV</code> discards any fractional part (e.g., <code>135 ÷ 60 = 2</code>), while <code>MOD</code> gives you the <strong>remainder</strong> (<code>135 % 60 = 15</code>).</p>
      <p>Together, <code>DIV</code> and <code>MOD</code> are essential for time conversion, base conversion, hashing, and wrap-around indexes.</p>
    `,
    goal: '<code>R0</code> holds a total number of seconds. Store full minutes in <code>R1</code> and leftover seconds in <code>R2</code>.',
    starterCode: `; R0 = total seconds
; R1 = minutes (R0 / 60)
; R2 = remaining seconds (R0 % 60)

HLT`,
    hints: [
      'Copy R0 into R1, then DIV R1, 60.',
      'Copy R0 into R2, then MOD R2, 60.',
    ],
    solution: `MOV R1, R0
DIV R1, 60
MOV R2, R0
MOD R2, 60
HLT`,
    tests: [
      { name: '135s -> 2m 15s', setup: { regs: { R0: 135 } }, expect: { regs: { R1: 2, R2: 15 } } },
      { name: '3600s -> 60m 0s', setup: { regs: { R0: 3600 } }, expect: { regs: { R1: 60, R2: 0 } } },
      { name: '45s -> 0m 45s', setup: { regs: { R0: 45 } }, expect: { regs: { R1: 0, R2: 45 } } },
    ],
  },

  // ==================== CHAPTER 2: FLAGS & CONTROL FLOW ====================
  {
    id: '2-1',
    chapter: 2,
    title: 'Flags & Decisions (Max of Two)',
    xp: 100,
    parInstructions: 6,
    concept: `
      <p>Normally, the CPU's <strong>Program Counter (PC)</strong> marches forward 1 instruction at a time: 0, 1, 2, 3...</p>
      <p>To make decisions (<code>if / else</code>), the CPU uses <strong>FLAGS</strong> (1-bit status lights set by the ALU: <code>Z</code> Zero, <code>N</code> Negative, <code>C</code> Carry, <code>V</code> Overflow) and <strong>Conditional Jumps</strong>:</p>
      <pre>CMP R0, R1     ; secretly computes R0 - R1 and sets FLAGS
JG r0_is_max   ; if R0 > R1, jump to label "r0_is_max:"
MOV R2, R1     ; otherwise R1 is >= R0
JMP done       ; skip the other branch!
r0_is_max:
MOV R2, R0
done:
HLT</pre>
      <div class="real-world"><strong>Real CPU Bridge:</strong> Every <code>if</code> statement in C, Rust, Java, and Python compiles down to <code>CMP</code> + conditional jump!</div>
    `,
    goal: 'Put the <strong>larger</strong> of <code>R0</code> and <code>R1</code> into <code>R2</code>.',
    starterCode: `; Store max(R0, R1) in R2
CMP R0, R1
; Jump if R0 > R1 (JG)

HLT`,
    hints: [
      'Assume R2 = R0 first! Then compare R1 with R0: if R1 <= R0, skip updating R2.',
      'Even simpler: MOV R2, R0 / CMP R1, R0 / JLE done / MOV R2, R1 / done: HLT',
    ],
    solution: `MOV R2, R0
CMP R1, R0
JLE done
MOV R2, R1
done:
HLT`,
    tests: [
      { name: 'max(12, 45) = 45', setup: { regs: { R0: 12, R1: 45 } }, expect: { regs: { R2: 45 } } },
      { name: 'max(99, 3) = 99', setup: { regs: { R0: 99, R1: 3 } }, expect: { regs: { R2: 99 } } },
      { name: 'max(-10, -3) = -3', setup: { regs: { R0: -10, R1: -3 } }, expect: { regs: { R2: -3 } } },
      { name: 'max(7, 7) = 7', setup: { regs: { R0: 7, R1: 7 } }, expect: { regs: { R2: 7 } } },
    ],
  },
  {
    id: '2-2',
    chapter: 2,
    title: 'Absolute Value',
    xp: 100,
    parInstructions: 5,
    concept: `
      <p>Negative numbers in binary use <strong>Two's Complement</strong>. The <code>NEG</code> instruction flips the sign of a register (e.g., <code>-15</code> becomes <code>15</code>, and <code>15</code> becomes <code>-15</code>).</p>
      <p>Combine <code>CMP R1, 0</code> with <code>JGE done</code> (Jump if Greater than or Equal to 0) to negate only negative numbers!</p>
    `,
    goal: 'Compute the absolute value <code>|R0|</code> and store it in <code>R1</code>.',
    starterCode: `; Store |R0| into R1
MOV R1, R0
CMP R1, 0
; If R1 >= 0, skip NEG!

HLT`,
    hints: [
      'Use JGE done right after CMP R1, 0.',
      'If the jump is not taken, execute NEG R1, then define the done: label before HLT.',
    ],
    solution: `MOV R1, R0
CMP R1, 0
JGE done
NEG R1
done:
HLT`,
    tests: [
      { name: '|-42| = 42', setup: { regs: { R0: -42 } }, expect: { regs: { R1: 42 } } },
      { name: '|17| = 17', setup: { regs: { R0: 17 } }, expect: { regs: { R1: 17 } } },
      { name: '|0| = 0', setup: { regs: { R0: 0 } }, expect: { regs: { R1: 0 } } },
    ],
  },
  {
    id: '2-3',
    chapter: 2,
    title: 'Your First Loop (Sum 1..N)',
    xp: 120,
    parInstructions: 7,
    concept: `
      <p>Assembly has no <code>for</code> or <code>while</code> keyword — a loop is simply a <strong>backward jump</strong> to an earlier label!</p>
      <p>The <code>DEC</code> instruction subtracts 1 AND automatically updates the <code>Z</code> (Zero) flag! So <code>DEC R0</code> followed by <code>JNZ loop</code> repeats until <code>R0</code> hits 0.</p>
      <pre>loop:
  ADD R1, R0   ; accumulate
  DEC R0       ; R0 = R0 - 1 (sets Z=1 when R0 reaches 0)
  JNZ loop     ; repeat while not zero!</pre>
      <p><strong>Edge case:</strong> What if <code>R0</code> starts at <code>0</code>? Check <code>CMP R0, 0</code> / <code>JZ done</code> before entering the loop!</p>
    `,
    goal: 'Compute the sum <code>1 + 2 + ... + R0</code> and store it in <code>R1</code>. (If <code>R0 == 0</code>, result is <code>0</code>.)',
    starterCode: `; Sum 1 + 2 + ... + R0 into R1
MOV R1, 0
CMP R0, 0
JZ done

loop:
  ; Add R0 to R1, decrement R0, loop while not zero

done:
HLT`,
    hints: [
      'Inside loop:, write ADD R1, R0',
      'Then write DEC R0 and JNZ loop.',
    ],
    solution: `MOV R1, 0
CMP R0, 0
JZ done
loop:
  ADD R1, R0
  DEC R0
  JNZ loop
done:
HLT`,
    tests: [
      { name: 'Sum 1..5 = 15', setup: { regs: { R0: 5 } }, expect: { regs: { R1: 15 } } },
      { name: 'Sum 1..10 = 55', setup: { regs: { R0: 10 } }, expect: { regs: { R1: 55 } } },
      { name: 'Sum 1..0 = 0', setup: { regs: { R0: 0 } }, expect: { regs: { R1: 0 } } },
      { name: 'Sum 1..1 = 1', setup: { regs: { R0: 1 } }, expect: { regs: { R1: 1 } } },
    ],
  },
  {
    id: '2-4',
    chapter: 2,
    title: 'Factorial Engine',
    xp: 130,
    parInstructions: 7,
    concept: `
      <p>The factorial <code>N!</code> is <code>1 × 2 × 3 × ... × N</code> (with <code>0! = 1</code>). For example, <code>5! = 120</code>.</p>
      <p>Start your accumulator <code>R1</code> at <code>1</code> (not 0 — multiplying by 0 always stays 0!). Then multiply by <code>R0</code> and count down until <code>R0</code> reaches 0.</p>
    `,
    goal: 'Compute <code>R0!</code> (factorial of <code>R0</code>) and store it in <code>R1</code>.',
    starterCode: `; Compute R1 = R0! (Note: 0! = 1)
MOV R1, 1

HLT`,
    hints: [
      'Check if R0 <= 1 (CMP R0, 1 / JLE done) before looping.',
      'In the loop: MUL R1, R0 / DEC R0 / JNZ loop (or CMP R0, 1 / JG loop).',
    ],
    solution: `MOV R1, 1
CMP R0, 1
JLE done
loop:
  MUL R1, R0
  DEC R0
  JNZ loop
done:
HLT`,
    tests: [
      { name: '5! = 120', setup: { regs: { R0: 5 } }, expect: { regs: { R1: 120 } } },
      { name: '7! = 5040', setup: { regs: { R0: 7 } }, expect: { regs: { R1: 5040 } } },
      { name: '0! = 1', setup: { regs: { R0: 0 } }, expect: { regs: { R1: 1 } } },
      { name: '1! = 1', setup: { regs: { R0: 1 } }, expect: { regs: { R1: 1 } } },
    ],
  },

  // ==================== CHAPTER 3: RAM & POINTERS ====================
  {
    id: '3-1',
    chapter: 3,
    title: 'Reading & Writing RAM',
    xp: 120,
    parInstructions: 5,
    highlightRam: [0x10, 0x15],
    concept: `
      <p>Registers are super fast, but there are only 6 of them! To store lists, text, or game worlds, CPUs use <strong>RAM (Random Access Memory)</strong> — a giant row of numbered mailboxes called <strong>addresses</strong> (<code>0x00</code> to <code>0xFF</code>).</p>
      <p>Square brackets <code>[ ]</code> mean <em>"go to RAM at this address"</em>:</p>
      <pre>LOAD R0, [0x10]   ; read the number stored at RAM address 0x10 into R0
STORE [0x12], R0  ; write R0's value into RAM address 0x12</pre>
      <div class="real-world"><strong>Real CPU Bridge:</strong> This is the exact "Load/Store Architecture" used by ARM64 (Apple Silicon / phones) and RISC-V!</div>
    `,
    goal: 'Read the values at RAM <code>[0x10]</code> and <code>[0x11]</code>, add them, and store the sum at RAM <code>[0x12]</code>.',
    starterCode: `; RAM[0x10] and RAM[0x11] hold two numbers.
; Compute their sum and STORE it into RAM[0x12].

LOAD R0, [0x10]

HLT`,
    hints: [
      'Load the second number: LOAD R1, [0x11]',
      'Add them: ADD R0, R1, then store: STORE [0x12], R0',
    ],
    solution: `LOAD R0, [0x10]
LOAD R1, [0x11]
ADD R0, R1
STORE [0x12], R0
HLT`,
    tests: [
      { name: '15 + 27 -> [0x12]=42', setup: { ram: { 0x10: 15, 0x11: 27 } }, expect: { ram: { 0x12: 42 } } },
      { name: '100 + -35 -> [0x12]=65', setup: { ram: { 0x10: 100, 0x11: -35 } }, expect: { ram: { 0x12: 65 } } },
    ],
  },
  {
    id: '3-2',
    chapter: 3,
    title: 'Pointers & Array Sum',
    xp: 150,
    parInstructions: 9,
    highlightRam: [0x20, 0x28],
    concept: `
      <p>What is a <strong>Pointer</strong>? Nothing scary — a pointer is just a <strong>register holding a RAM address</strong>!</p>
      <p>If <code>R0</code> holds <code>0x20</code>, then <code>LOAD R3, [R0]</code> reads whatever is inside mailbox <code>0x20</code>. Then <code>INC R0</code> moves the pointer to mailbox <code>0x21</code> — the next element of the array!</p>
      <pre>LOAD R3, [R0]  ; read current array element
ADD R2, R3     ; add to running sum
INC R0         ; advance pointer to next element!</pre>
      <p>That's literally how arrays and pointers work in C, C++, and Rust under the hood.</p>
    `,
    goal: '<code>R0</code> is a pointer to the start of an array in RAM, and <code>R1</code> is its length. Sum all elements into <code>R2</code>.',
    starterCode: `; R0 = starting address (pointer)
; R1 = number of elements
; R2 = output sum

MOV R2, 0
CMP R1, 0
JZ done

loop:
  ; Load [R0] into R3, add to R2, INC R0, DEC R1, JNZ loop

done:
HLT`,
    hints: [
      'Inside loop: LOAD R3, [R0], then ADD R2, R3.',
      'Advance pointer with INC R0, decrement counter with DEC R1, and loop with JNZ loop.',
    ],
    solution: `MOV R2, 0
CMP R1, 0
JZ done
loop:
  LOAD R3, [R0]
  ADD R2, R3
  INC R0
  DEC R1
  JNZ loop
done:
HLT`,
    tests: [
      {
        name: 'Sum [10, 20, 30, 40] = 100',
        setup: { regs: { R0: 0x20, R1: 4 }, ram: { 0x20: 10, 0x21: 20, 0x22: 30, 0x23: 40 } },
        expect: { regs: { R2: 100 } },
      },
      {
        name: 'Sum [5, -2, 8] = 11',
        setup: { regs: { R0: 0x30, R1: 3 }, ram: { 0x30: 5, 0x31: -2, 0x32: 8 } },
        expect: { regs: { R2: 11 } },
      },
      {
        name: 'Empty array = 0',
        setup: { regs: { R0: 0x20, R1: 0 } },
        expect: { regs: { R2: 0 } },
      },
    ],
  },
  {
    id: '3-3',
    chapter: 3,
    title: 'Array Maximum',
    xp: 160,
    parInstructions: 11,
    highlightRam: [0x20, 0x28],
    concept: `
      <p>Combine <strong>pointers</strong> with <strong>conditional jumps</strong>! Start by loading the first element <code>[R0]</code> as your initial best maximum (<code>R2</code>) — this even works when every number in the array is negative!</p>
      <p>Then walk the remaining elements: whenever <code>current > R2</code>, update <code>R2</code>.</p>
    `,
    goal: '<code>R0</code> points to a non-empty array of length <code>R1</code>. Find the largest value and store it in <code>R2</code>.',
    starterCode: `; R0 = array address, R1 = length (>= 1)
; Output: R2 = maximum element

LOAD R2, [R0]
INC R0
DEC R1
JZ done

loop:
  ; Load [R0] into R3, compare with R2, update if bigger

done:
HLT`,
    hints: [
      'LOAD R3, [R0] then CMP R3, R2.',
      'If R3 <= R2 (JLE skip), skip MOV R2, R3.',
      'At skip:, do INC R0, DEC R1, JNZ loop.',
    ],
    solution: `LOAD R2, [R0]
INC R0
DEC R1
JZ done
loop:
  LOAD R3, [R0]
  CMP R3, R2
  JLE skip
  MOV R2, R3
skip:
  INC R0
  DEC R1
  JNZ loop
done:
HLT`,
    tests: [
      {
        name: 'max([3, 19, 7, 42, 11]) = 42',
        setup: { regs: { R0: 0x20, R1: 5 }, ram: { 0x20: 3, 0x21: 19, 0x22: 7, 0x23: 42, 0x24: 11 } },
        expect: { regs: { R2: 42 } },
      },
      {
        name: 'All negatives [-20, -5, -100] = -5',
        setup: { regs: { R0: 0x20, R1: 3 }, ram: { 0x20: -20, 0x21: -5, 0x22: -100 } },
        expect: { regs: { R2: -5 } },
      },
      {
        name: 'Single element [77] = 77',
        setup: { regs: { R0: 0x20, R1: 1 }, ram: { 0x20: 77 } },
        expect: { regs: { R2: 77 } },
      },
    ],
  },
  {
    id: '3-4',
    chapter: 3,
    title: 'Reverse Array In-Place',
    xp: 180,
    parInstructions: 13,
    highlightRam: [0x20, 0x28],
    concept: `
      <p>Classic two-pointer algorithm in raw assembly! Keep a <strong>left pointer</strong> (<code>R0</code>, starting at the first element) and a <strong>right pointer</strong> (<code>R2 = R0 + R1 - 1</code>, starting at the last element).</p>
      <p>While <code>left < right</code>: load both values, store them in each other's slots, <code>INC left</code>, and <code>DEC right</code>!</p>
    `,
    goal: 'Reverse the array at address <code>R0</code> of length <code>R1</code> <strong>in-place</strong> in RAM.',
    starterCode: `; R0 = left pointer, R1 = length
; Set R2 = right pointer = R0 + R1 - 1
MOV R2, R0
ADD R2, R1
DEC R2

loop:
  CMP R0, R2
  JGE done
  ; Swap [R0] and [R2], then move pointers inward!

done:
HLT`,
    hints: [
      'LOAD R3, [R0] and LOAD R4, [R2].',
      'STORE [R0], R4 and STORE [R2], R3.',
      'INC R0, DEC R2, JMP loop.',
    ],
    solution: `MOV R2, R0
ADD R2, R1
DEC R2
loop:
  CMP R0, R2
  JGE done
  LOAD R3, [R0]
  LOAD R4, [R2]
  STORE [R0], R4
  STORE [R2], R3
  INC R0
  DEC R2
  JMP loop
done:
HLT`,
    tests: [
      {
        name: 'Reverse [1, 2, 3, 4, 5]',
        setup: { regs: { R0: 0x20, R1: 5 }, ram: { 0x20: 1, 0x21: 2, 0x22: 3, 0x23: 4, 0x24: 5 } },
        expect: { ram: { 0x20: 5, 0x21: 4, 0x22: 3, 0x23: 2, 0x24: 1 } },
      },
      {
        name: 'Reverse [10, 20, 30, 40]',
        setup: { regs: { R0: 0x20, R1: 4 }, ram: { 0x20: 10, 0x21: 20, 0x22: 30, 0x23: 40 } },
        expect: { ram: { 0x20: 40, 0x21: 30, 0x22: 20, 0x23: 10 } },
      },
    ],
  },

  // ==================== CHAPTER 4: BITWISE & HARDWARE I/O ====================
  {
    id: '4-1',
    chapter: 4,
    title: 'Even or Odd (Bitmasking)',
    xp: 120,
    parInstructions: 3,
    concept: `
      <p>In binary, every odd number ends in bit <code>1</code> (like <code>5 = 0b0101</code>), and every even number ends in <code>0</code> (like <code>6 = 0b0110</code>).</p>
      <p>Instead of slow division (<code>MOD 2</code>), assembly pros use <strong>bitwise AND</strong> with a mask of <code>1</code>:</p>
      <pre>AND R1, 1   ; wipes all bits except the last bit! Result is 1 (odd) or 0 (even)</pre>
      <p><em>Check out <strong>Labs → Bitwise Logic Gates</strong> in the top bar to play with AND, OR, XOR, and shifts interactively!</em></p>
    `,
    goal: 'Set <code>R1 = 1</code> if <code>R0</code> is odd, or <code>R1 = 0</code> if <code>R0</code> is even — using <code>AND</code>.',
    starterCode: `; Set R1 = 1 if R0 is odd, else 0
MOV R1, R0
; Apply bitwise AND with 1

HLT`,
    hints: [
      'One instruction does it all: AND R1, 1',
    ],
    solution: `MOV R1, R0
AND R1, 1
HLT`,
    tests: [
      { name: '7 is odd -> 1', setup: { regs: { R0: 7 } }, expect: { regs: { R1: 1 } } },
      { name: '42 is even -> 0', setup: { regs: { R0: 42 } }, expect: { regs: { R1: 0 } } },
      { name: '0 is even -> 0', setup: { regs: { R0: 0 } }, expect: { regs: { R1: 0 } } },
      { name: '-3 is odd -> 1', setup: { regs: { R0: -3 } }, expect: { regs: { R1: 1 } } },
    ],
  },
  {
    id: '4-2',
    chapter: 4,
    title: 'Bit Packing & Nibbles',
    xp: 140,
    parInstructions: 6,
    concept: `
      <p>A <strong>Shift Left (<code>SHL</code>)</strong> slides bits toward the left (multiplying by powers of 2). A <strong>Shift Right (<code>SHR</code>)</strong> slides bits to the right.</p>
      <p>Hardware registers often pack multiple small values into one byte! For example, the byte <code>0xA5</code> contains two 4-bit "nibbles":</p>
      <ul>
        <li>High nibble: <code>0xA5 &gt;&gt; 4 = 0xA</code> (10)</li>
        <li>Low nibble: <code>0xA5 &amp; 0x0F = 0x5</code> (5)</li>
      </ul>
    `,
    goal: '<code>R0</code> holds an 8-bit byte (<code>0x00</code>–<code>0xFF</code>). Put its <strong>high nibble</strong> (top 4 bits) in <code>R1</code> and its <strong>low nibble</strong> (bottom 4 bits) in <code>R2</code>.',
    starterCode: `; Example: if R0 = 0xA5, then R1 = 0xA (10) and R2 = 0x5 (5)
MOV R1, R0
; Shift R1 right by 4

MOV R2, R0
; Mask R2 with 0x0F

HLT`,
    hints: [
      'Use SHR R1, 4 for the high nibble.',
      'Use AND R2, 0x0F for the low nibble.',
    ],
    solution: `MOV R1, R0
SHR R1, 4
MOV R2, R0
AND R2, 0x0F
HLT`,
    tests: [
      { name: '0xA5 -> high=0xA, low=0x5', setup: { regs: { R0: 0xA5 } }, expect: { regs: { R1: 0xA, R2: 0x5 } } },
      { name: '0x3F -> high=0x3, low=0xF', setup: { regs: { R0: 0x3F } }, expect: { regs: { R1: 0x3, R2: 0xF } } },
      { name: '0x80 -> high=0x8, low=0x0', setup: { regs: { R0: 0x80 } }, expect: { regs: { R1: 0x8, R2: 0x0 } } },
    ],
  },
  {
    id: '4-3',
    chapter: 4,
    title: 'Popcount (Count 1-Bits)',
    xp: 170,
    parInstructions: 10,
    concept: `
      <p>How many <code>1</code> bits are turned on in a number? This famous operation is called <strong>Popcount</strong> (Population Count) and is used in chess engines, cryptography, and neural networks!</p>
      <p>Algorithm: Loop while <code>R0 != 0</code>. Extract the lowest bit (<code>R2 = R0 & 1</code>), add it to your counter <code>R1</code>, then shift <code>R0</code> right by 1 (<code>SHR R0, 1</code>)!</p>
    `,
    goal: 'Count the number of <code>1</code> bits in <code>R0</code> and store the count in <code>R1</code>.',
    starterCode: `; Count how many 1-bits are in R0 -> store in R1
MOV R1, 0

loop:
  CMP R0, 0
  JZ done
  ; Check lowest bit, add to R1, shift R0 right by 1

done:
HLT`,
    hints: [
      'MOV R2, R0 / AND R2, 1 / ADD R1, R2',
      'Then SHR R0, 1 and JMP loop!',
    ],
    solution: `MOV R1, 0
loop:
  CMP R0, 0
  JZ done
  MOV R2, R0
  AND R2, 1
  ADD R1, R2
  SHR R0, 1
  JMP loop
done:
HLT`,
    tests: [
      { name: '0b10110100 has 4 bits', setup: { regs: { R0: 0b10110100 } }, expect: { regs: { R1: 4 } } },
      { name: '0xFFFF has 16 bits', setup: { regs: { R0: 0xFFFF } }, expect: { regs: { R1: 16 } } },
      { name: '0 has 0 bits', setup: { regs: { R0: 0 } }, expect: { regs: { R1: 0 } } },
      { name: '0x00FF has 8 bits', setup: { regs: { R0: 0x00FF } }, expect: { regs: { R1: 8 } } },
    ],
  },
  {
    id: '4-4',
    chapter: 4,
    title: 'Pixel Art (Memory-Mapped Display)',
    xp: 170,
    parInstructions: 9,
    defaultRunTab: 'io',
    highlightRam: [0xD0, 0xD7],
    concept: `
      <p>How does a CPU draw graphics on a screen? Through <strong>Memory-Mapped I/O (MMIO)</strong>! Certain RAM addresses are physically wired to hardware devices.</p>
      <p>On the SZ-16, RAM addresses <code>0xD0</code> through <code>0xD7</code> are wired directly to the <strong>8×8 Pixel Display</strong>! Each address is one row of 8 pixels: a <code>1</code> bit lights a pixel up, and <code>0</code> turns it off.</p>
      <pre>STORE [0xD0], 0b10101010  ; row 0: alternating pixels!
STORE [0xD1], 0b01010101  ; row 1: shifted alternating!</pre>
      <p>Watch the 8×8 Pixel Display on the right light up as you step through!</p>
    `,
    goal: 'Draw a full 8×8 <strong>checkerboard</strong> on the display (<code>0xD0</code>–<code>0xD7</code>): even rows = <code>0b10101010</code> (<code>0xAA</code>), odd rows = <code>0b01010101</code> (<code>0x55</code>).',
    starterCode: `; Draw an 8x8 checkerboard on RAM 0xD0..0xD7!
; Even rows (0xD0, 0xD2, 0xD4, 0xD6) = 0b10101010 (0xAA)
; Odd  rows (0xD1, 0xD3, 0xD5, 0xD7) = 0b01010101 (0x55)

STORE [0xD0], 0b10101010
STORE [0xD1], 0b01010101
; Complete the remaining 6 rows (or use a loop!)

HLT`,
    hints: [
      'You can either write 8 STORE instructions (0xD0..0xD7) OR loop 4 times writing 0xAA and 0x55!',
      '0xAA = 0b10101010 and 0x55 = 0b01010101.',
    ],
    solution: `STORE [0xD0], 0xAA
STORE [0xD1], 0x55
STORE [0xD2], 0xAA
STORE [0xD3], 0x55
STORE [0xD4], 0xAA
STORE [0xD5], 0x55
STORE [0xD6], 0xAA
STORE [0xD7], 0x55
HLT`,
    tests: [
      {
        name: '8x8 Checkerboard',
        setup: {},
        expect: {
          ram: {
            0xD0: 0xAA, 0xD1: 0x55, 0xD2: 0xAA, 0xD3: 0x55,
            0xD4: 0xAA, 0xD5: 0x55, 0xD6: 0xAA, 0xD7: 0x55,
          },
        },
      },
    ],
  },

  // ==================== CHAPTER 5: THE STACK & FUNCTIONS ====================
  {
    id: '5-1',
    chapter: 5,
    title: 'The Stack (LIFO Reversal)',
    xp: 140,
    parInstructions: 7,
    concept: `
      <p>The <strong>Stack</strong> is a special region of RAM managed by the <strong>Stack Pointer (<code>SP</code>)</strong> register. Think of it like a spring-loaded stack of plates: <strong>Last-In, First-Out (LIFO)</strong>.</p>
      <ul>
        <li><code>PUSH R0</code> decrements <code>SP</code> and places <code>R0</code> on top of the stack.</li>
        <li><code>POP R0</code> removes the top item into <code>R0</code> and increments <code>SP</code>.</li>
      </ul>
      <p>Watch the <strong>Stack Panel</strong> on the right as you step through <code>PUSH</code> and <code>POP</code>!</p>
    `,
    goal: 'Reverse the values of <code>R0</code>, <code>R1</code>, and <code>R2</code> using only <code>PUSH</code> and <code>POP</code> (so <code>R0</code> gets old <code>R2</code>, <code>R2</code> gets old <code>R0</code>, and <code>R1</code> stays in the middle).',
    starterCode: `; Push R0, R1, R2 onto the stack, then pop them back in reverse!
PUSH R0
PUSH R1
PUSH R2
; Now POP into R0, R1, R2!

HLT`,
    hints: [
      'Since R2 was pushed LAST, the first POP gets R2!',
      'Write: POP R0 / POP R1 / POP R2',
    ],
    solution: `PUSH R0
PUSH R1
PUSH R2
POP R0
POP R1
POP R2
HLT`,
    tests: [
      { name: 'Reverse (1, 2, 3) -> (3, 2, 1)', setup: { regs: { R0: 1, R1: 2, R2: 3 } }, expect: { regs: { R0: 3, R1: 2, R2: 1 } } },
      { name: 'Reverse (10, 50, 99) -> (99, 50, 10)', setup: { regs: { R0: 10, R1: 50, R2: 99 } }, expect: { regs: { R0: 99, R1: 50, R2: 10 } } },
    ],
  },
  {
    id: '5-2',
    chapter: 5,
    title: 'Subroutines (CALL & RET)',
    xp: 170,
    parInstructions: 10,
    concept: `
      <p>How do functions actually work inside a CPU? With just two instructions: <code>CALL</code> and <code>RET</code>!</p>
      <ul>
        <li><code>CALL my_func</code> automatically <strong>pushes the return address (PC + 1)</strong> onto the stack, then jumps to <code>my_func:</code>.</li>
        <li><code>RET</code> <strong>pops that return address</strong> from the stack and jumps right back to where you called it!</li>
      </ul>
      <p>Always put <code>HLT</code> at the end of your main code so the CPU doesn't accidentally fall into your function definitions below.</p>
    `,
    goal: 'Write a <code>square</code> function that squares <code>R3</code> (<code>R3 = R3 * R3</code>) and returns. Call it twice to compute <code>R2 = R0² + R1²</code>.',
    starterCode: `; Compute R2 = R0^2 + R1^2 using a subroutine!
MOV R3, R0
CALL square
MOV R2, R3

MOV R3, R1
CALL square
ADD R2, R3
HLT

; Define your square subroutine below:
square:
  ; Multiply R3 by itself, then RET!
`,
    hints: [
      'Inside square:, write MUL R3, R3.',
      'End the subroutine with RET so execution returns to the caller.',
    ],
    solution: `MOV R3, R0
CALL square
MOV R2, R3
MOV R3, R1
CALL square
ADD R2, R3
HLT

square:
  MUL R3, R3
  RET`,
    tests: [
      { name: '3² + 4² = 25', setup: { regs: { R0: 3, R1: 4 } }, expect: { regs: { R2: 25 } } },
      { name: '5² + 12² = 169', setup: { regs: { R0: 5, R1: 12 } }, expect: { regs: { R2: 169 } } },
      { name: '0² + 7² = 49', setup: { regs: { R0: 0, R1: 7 } }, expect: { regs: { R2: 49 } } },
    ],
  },
  {
    id: '5-3',
    chapter: 5,
    title: 'Recursive Fibonacci',
    xp: 220,
    parInstructions: 19,
    concept: `
      <p>Because every <code>CALL</code> pushes its own return address onto the stack, a function can <strong>call itself</strong> — that's <strong>Recursion</strong>!</p>
      <p>The secret to recursion in assembly: if you need a register's value to survive across a <code>CALL</code>, <code>PUSH</code> it before the call and <code>POP</code> it afterwards! For <code>fib(n) = fib(n-1) + fib(n-2)</code>:</p>
      <ol>
        <li>Base case: if <code>n <= 1</code>, return <code>n</code>.</li>
        <li>Save <code>n</code> on the stack, compute <code>fib(n-1)</code>, save that result on the stack!</li>
        <li>Restore <code>n</code>, compute <code>fib(n-2)</code>, pop <code>fib(n-1)</code>, and add them!</li>
      </ol>
      <p><em>Step through this one slowly and watch the Stack Frames grow and shrink — it's an "aha!" moment you'll never forget.</em></p>
    `,
    goal: 'Compute the <code>R0</code>-th Fibonacci number (<code>fib(0)=0, fib(1)=1, fib(6)=8</code>) and store it in <code>R1</code>.',
    starterCode: `; Compute R1 = fib(R0)
; fib(0)=0, fib(1)=1, fib(2)=1, fib(3)=2, fib(4)=3, fib(5)=5, fib(6)=8
CALL fib
HLT

; Input: R0 = n | Output: R1 = fib(n)
fib:
  CMP R0, 1
  JLE base_case

  ; Save R0, compute fib(n-1)
  PUSH R0
  DEC R0
  CALL fib
  POP R0

  ; Save fib(n-1) (in R1), compute fib(n-2)
  PUSH R1
  PUSH R0
  SUB R0, 2
  CALL fib
  POP R0
  POP R2        ; R2 = fib(n-1)
  ADD R1, R2    ; R1 = fib(n-2) + fib(n-1)
  RET

base_case:
  ; Return n in R1!
  RET`,
    hints: [
      'Look at base_case: — it just needs to set R1 to R0 before RET!',
      'Add "MOV R1, R0" under base_case: and watch it pass!',
    ],
    solution: `CALL fib
HLT

fib:
  CMP R0, 1
  JLE base_case
  PUSH R0
  DEC R0
  CALL fib
  POP R0
  PUSH R1
  PUSH R0
  SUB R0, 2
  CALL fib
  POP R0
  POP R2
  ADD R1, R2
  RET
base_case:
  MOV R1, R0
  RET`,
    tests: [
      { name: 'fib(0) = 0', setup: { regs: { R0: 0 } }, expect: { regs: { R1: 0 } } },
      { name: 'fib(1) = 1', setup: { regs: { R0: 1 } }, expect: { regs: { R1: 1 } } },
      { name: 'fib(6) = 8', setup: { regs: { R0: 6 } }, expect: { regs: { R1: 8 } } },
      { name: 'fib(8) = 21', setup: { regs: { R0: 8 } }, expect: { regs: { R1: 21 } } },
    ],
  },

  // ==================== CHAPTER 6: STRINGS & TERMINAL ====================
  {
    id: '6-1',
    chapter: 6,
    title: 'Hello, Silicon! (ASCII & Console)',
    xp: 120,
    parInstructions: 4,
    defaultRunTab: 'io',
    concept: `
      <p>Computers don't know letters — they only know numbers! <strong>ASCII</strong> is a universal table mapping numbers to characters: <code>'A' = 65</code>, <code>'B' = 66</code>, <code>'a' = 97</code>, <code>'!' = 33</code>.</p>
      <p>The <code>OUTC</code> instruction sends a number as an ASCII character to the live Terminal Console! You can pass either the number or a character literal like <code>'H'</code>:</p>
      <pre>OUTC 'H'   ; prints H (ASCII 72)</pre>
    `,
    goal: 'Print the exact text <code>HI!</code> to the Console.',
    starterCode: `; Print "HI!" using OUTC
OUTC 'H'

HLT`,
    hints: [
      'Add OUTC \'I\' and OUTC \'!\' before HLT.',
    ],
    solution: `OUTC 'H'
OUTC 'I'
OUTC '!'
HLT`,
    tests: [
      { name: 'Console outputs "HI!"', setup: {}, expect: { output: 'HI!' } },
    ],
  },
  {
    id: '6-2',
    chapter: 6,
    title: 'String Length (strlen)',
    xp: 160,
    parInstructions: 9,
    highlightRam: [0x20, 0x2F],
    concept: `
      <p>In C and assembly, a string in RAM is simply a row of ASCII character codes ending with a <strong>null terminator (<code>0</code>)</strong>.</p>
      <p>For example, <code>"ASM"</code> at address <code>0x20</code> sits in RAM as: <code>[0x20]='A'(65), [0x21]='S'(83), [0x22]='M'(77), [0x23]=0</code>.</p>
      <p>To measure its length, walk a pointer forward until you load a <code>0</code>!</p>
    `,
    goal: '<code>R0</code> points to a null-terminated string in RAM. Count its characters (excluding the trailing <code>0</code>) and store the length in <code>R1</code>.',
    starterCode: `; R0 = pointer to null-terminated string
; R1 = string length
MOV R1, 0

loop:
  LOAD R2, [R0]
  ; If R2 == 0, we hit the null terminator -> jump to done!
  ; Otherwise INC R1, INC R0, JMP loop

done:
HLT`,
    hints: [
      'Check null terminator: CMP R2, 0 / JZ done',
      'Then INC R1, INC R0, JMP loop.',
    ],
    solution: `MOV R1, 0
loop:
  LOAD R2, [R0]
  CMP R2, 0
  JZ done
  INC R1
  INC R0
  JMP loop
done:
HLT`,
    tests: [
      { name: 'strlen("HELLO") = 5', setup: { regs: { R0: 0x20 }, strings: [{ addr: 0x20, text: 'HELLO' }] }, expect: { regs: { R1: 5 } } },
      { name: 'strlen("CPU") = 3', setup: { regs: { R0: 0x20 }, strings: [{ addr: 0x20, text: 'CPU' }] }, expect: { regs: { R1: 3 } } },
      { name: 'strlen("") = 0', setup: { regs: { R0: 0x20 }, strings: [{ addr: 0x20, text: '' }] }, expect: { regs: { R1: 0 } } },
    ],
  },
  {
    id: '6-3',
    chapter: 6,
    title: 'Uppercase Converter',
    xp: 190,
    parInstructions: 14,
    highlightRam: [0x20, 0x2F],
    concept: `
      <p>Look at ASCII codes: lowercase <code>'a'</code> is <code>97</code> and uppercase <code>'A'</code> is <code>65</code>. Every lowercase letter is <strong>exactly 32 higher</strong> than its uppercase twin!</p>
      <p>So to convert a string to UPPERCASE in-place: walk each character until <code>0</code>. If <code>ch >= 'a'</code> AND <code>ch <= 'z'</code>, subtract <code>32</code> and write it back with <code>STORE [R0], R1</code>!</p>
    `,
    goal: 'Convert the null-terminated string at <code>R0</code> to <strong>UPPERCASE</strong> in-place (leave non-lowercase characters untouched).',
    starterCode: `; Convert string at [R0] to UPPERCASE in-place
loop:
  LOAD R1, [R0]
  CMP R1, 0
  JZ done
  ; If R1 < 'a' or R1 > 'z', skip!
  ; Else SUB R1, 32 and STORE [R0], R1

next:
  INC R0
  JMP loop

done:
HLT`,
    hints: [
      'CMP R1, \'a\' / JL next',
      'CMP R1, \'z\' / JG next',
      'SUB R1, 32 / STORE [R0], R1',
    ],
    solution: `loop:
  LOAD R1, [R0]
  CMP R1, 0
  JZ done
  CMP R1, 'a'
  JL next
  CMP R1, 'z'
  JG next
  SUB R1, 32
  STORE [R0], R1
next:
  INC R0
  JMP loop
done:
HLT`,
    tests: [
      {
        name: '"hello!" -> "HELLO!"',
        setup: { regs: { R0: 0x20 }, strings: [{ addr: 0x20, text: 'hello!' }] },
        expect: { strings: [{ addr: 0x20, text: 'HELLO!' }] },
      },
      {
        name: '"Asm 16" -> "ASM 16"',
        setup: { regs: { R0: 0x20 }, strings: [{ addr: 0x20, text: 'Asm 16' }] },
        expect: { strings: [{ addr: 0x20, text: 'ASM 16' }] },
      },
    ],
  },

  // ==================== CHAPTER 7: ASSEMBLY UNIT TRIALS ====================
  {
    id: '7-1',
    chapter: 7,
    title: 'Trial I: Prime Checker',
    xp: 220,
    parInstructions: 15,
    concept: `
      <p>Welcome to the <strong>Assembly Unit Trials</strong>! No hand-holding — put everything you've learned together.</p>
      <p>A number <code>N</code> is <strong>prime</strong> if <code>N >= 2</code> and no integer <code>d</code> from <code>2</code> up to <code>N - 1</code> (or <code>d * d <= N</code>) divides <code>N</code> evenly (<code>N % d == 0</code>).</p>
    `,
    goal: 'Set <code>R1 = 1</code> if <code>R0</code> is prime, or <code>R1 = 0</code> if not prime.',
    starterCode: `; Trial I: Is R0 prime?
; Output: R1 = 1 (prime) or 0 (not prime)

HLT`,
    hints: [
      'If R0 < 2, jump to not_prime (R1 = 0).',
      'Start divisor R2 = 2. Loop while R2 < R0: check MOD of R0 by R2; if 0, jump to not_prime.',
      'If loop finishes without finding a divisor, set R1 = 1!',
    ],
    solution: `CMP R0, 2
JL not_prime
MOV R2, 2
loop:
  MOV R3, R2
  MUL R3, R2
  CMP R3, R0
  JG is_prime
  MOV R4, R0
  MOD R4, R2
  CMP R4, 0
  JZ not_prime
  INC R2
  JMP loop
is_prime:
  MOV R1, 1
  HLT
not_prime:
  MOV R1, 0
  HLT`,
    tests: [
      { name: '1 is not prime', setup: { regs: { R0: 1 } }, expect: { regs: { R1: 0 } } },
      { name: '2 is prime', setup: { regs: { R0: 2 } }, expect: { regs: { R1: 1 } } },
      { name: '17 is prime', setup: { regs: { R0: 17 } }, expect: { regs: { R1: 1 } } },
      { name: '25 is not prime', setup: { regs: { R0: 25 } }, expect: { regs: { R1: 0 } } },
      { name: '97 is prime', setup: { regs: { R0: 97 } }, expect: { regs: { R1: 1 } } },
    ],
  },
  {
    id: '7-2',
    chapter: 7,
    title: 'Trial II: Binary Search',
    xp: 250,
    parInstructions: 22,
    highlightRam: [0x20, 0x28],
    concept: `
      <p>Given a <strong>sorted</strong> array in RAM at base address <code>R0</code> with length <code>R1</code>, find target value <code>R2</code> in <code>O(log N)</code> steps!</p>
      <p>Keep indices <code>low = 0</code> and <code>high = R1 - 1</code>. Compute <code>mid = (low + high) / 2</code> (use <code>SHR</code> by 1!). Load <code>[R0 + mid]</code>, compare with <code>R2</code>, and narrow the range!</p>
    `,
    goal: 'Search sorted array <code>(base=R0, len=R1)</code> for target <code>R2</code>. Store its 0-based index in <code>R3</code>, or <code>-1</code> if not found.',
    starterCode: `; Trial II: Binary Search
; R0 = base address, R1 = length, R2 = target
; Output: R3 = index of target, or -1 if not found

HLT`,
    hints: [
      'Use R4 = low (0) and R5 = high (R1 - 1). Loop while R4 <= R5.',
      'Compute mid in R3: MOV R3, R4 / ADD R3, R5 / SHR R3, 1.',
      'Load element at [R0 + R3] (using a temp addr or [R0 + R3] addressing!). Compare with R2.',
    ],
    solution: `MOV R4, 0
MOV R5, R1
DEC R5
loop:
  CMP R4, R5
  JG not_found
  MOV R3, R4
  ADD R3, R5
  SHR R3, 1
  LOAD R1, [R0 + R3]
  CMP R1, R2
  JE done
  JL go_right
  MOV R5, R3
  DEC R5
  JMP loop
go_right:
  MOV R4, R3
  INC R4
  JMP loop
not_found:
  MOV R3, -1
done:
HLT`,
    tests: [
      {
        name: 'Find 23 in [4, 8, 15, 16, 23, 42] -> 4',
        setup: { regs: { R0: 0x20, R1: 6, R2: 23 }, ram: { 0x20: 4, 0x21: 8, 0x22: 15, 0x23: 16, 0x24: 23, 0x25: 42 } },
        expect: { regs: { R3: 4 } },
      },
      {
        name: 'Find 4 (first element) -> 0',
        setup: { regs: { R0: 0x20, R1: 6, R2: 4 }, ram: { 0x20: 4, 0x21: 8, 0x22: 15, 0x23: 16, 0x24: 23, 0x25: 42 } },
        expect: { regs: { R3: 0 } },
      },
      {
        name: 'Find 42 (last element) -> 5',
        setup: { regs: { R0: 0x20, R1: 6, R2: 42 }, ram: { 0x20: 4, 0x21: 8, 0x22: 15, 0x23: 16, 0x24: 23, 0x25: 42 } },
        expect: { regs: { R3: 5 } },
      },
      {
        name: 'Missing target 19 -> -1',
        setup: { regs: { R0: 0x20, R1: 6, R2: 19 }, ram: { 0x20: 4, 0x21: 8, 0x22: 15, 0x23: 16, 0x24: 23, 0x25: 42 } },
        expect: { regs: { R3: -1 } },
      },
    ],
  },
  {
    id: '7-3',
    chapter: 7,
    title: 'Final Boss: Bubble Sort',
    xp: 300,
    parInstructions: 22,
    highlightRam: [0x20, 0x28],
    concept: `
      <p>The ultimate rite of passage: <strong>sorting an array in raw assembly</strong>!</p>
      <p>In <strong>Bubble Sort</strong>, make repeated passes over the array comparing adjacent pairs <code>[ptr]</code> and <code>[ptr + 1]</code>. Whenever <code>[ptr] > [ptr + 1]</code>, swap them! After <code>len - 1</code> passes, the entire array is sorted in ascending order.</p>
      <p>Beat this level and you officially earn the rank of <strong>ABSOLUTE ASSEMBLY UNIT</strong>!</p>
    `,
    goal: 'Sort the array at address <code>R0</code> of length <code>R1</code> in <strong>ascending order</strong> in-place.',
    starterCode: `; Final Boss: Bubble Sort!
; R0 = base address, R1 = length
; Sort RAM[R0 .. R0+R1-1] in ascending order

HLT`,
    hints: [
      'If R1 <= 1, HLT immediately.',
      'Outer loop: R2 counts down from R1 - 1 to 1.',
      'Inner loop: pointer R3 starts at R0, runs R2 times comparing [R3] and [R3 + 1]. Swap if [R3] > [R3 + 1]!',
    ],
    solution: `CMP R1, 1
JLE done
MOV R2, R1
DEC R2
outer:
  MOV R3, R0
  MOV R4, R2
inner:
  LOAD R5, [R3]
  LOAD R1, [R3 + 1]
  CMP R5, R1
  JLE no_swap
  STORE [R3], R1
  STORE [R3 + 1], R5
no_swap:
  INC R3
  DEC R4
  JNZ inner
  DEC R2
  JNZ outer
done:
HLT`,
    tests: [
      {
        name: 'Sort [5, 1, 4, 2, 8]',
        setup: { regs: { R0: 0x20, R1: 5 }, ram: { 0x20: 5, 0x21: 1, 0x22: 4, 0x23: 2, 0x24: 8 } },
        expect: { ram: { 0x20: 1, 0x21: 2, 0x22: 4, 0x23: 5, 0x24: 8 } },
      },
      {
        name: 'Sort [-3, 10, -9, 0]',
        setup: { regs: { R0: 0x20, R1: 4 }, ram: { 0x20: -3, 0x21: 10, 0x22: -9, 0x23: 0 } },
        expect: { ram: { 0x20: -9, 0x21: -3, 0x22: 0, 0x23: 10 } },
      },
    ],
  },
];
