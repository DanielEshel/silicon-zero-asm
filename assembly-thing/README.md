<div align="center">

# ⚡ SILICON ZERO

### Interactive 16-bit Assembly Language Game, SZ-16 CPU Simulator & Hardware Labs

![Zero Dependencies](https://img.shields.io/badge/dependencies-0-22c55e?style=flat-square)
![Levels](https://img.shields.io/badge/curriculum-27%20levels%20%2F%208%20chapters-38bdf8?style=flat-square)
![ISA](https://img.shields.io/badge/SZ--16%20ISA-39%20opcodes-a78bfa?style=flat-square)
![Tests](https://img.shields.io/badge/tests-79%20passing-10b981?style=flat-square)
![Stack](https://img.shields.io/badge/built%20with-Vanilla%20JS%20%2B%20Node.js-f59e0b?style=flat-square)

*Learn assembly from scratch—registers, ALU math, flags, pointers, bitwise masks, stack frames, memory-mapped pixel graphics, and classic algorithms—inside a calm, tactile 16-bit virtual machine.*

</div>

---

## ✨ Highlights

- **🎮 Campaign Mode (27 Levels · 8 Chapters):** Guided progression from `MOV R0, 42` to recursive Fibonacci, string manipulation, prime checking, binary search, and in-place Bubble Sort.
  - **Par Targets & Ranks:** Beat levels within par instructions to earn `★★★` mastery and climb from **Transistor** to **Assembly Unit**.
  - **Test-Case Debugging:** Click **Load in CPU** on any passing or failing test case to step through its exact initial registers and RAM.
  - **Guided Hints & Guardrails:** Progressive hint reveals plus 2-click confirmations on destructive editor actions (`Reset Starter Code`, `Show Solution`).
- **🧠 Live SZ-16 Virtual CPU & Time-Travel Debugger:**
  - Watch registers (`R0–R5`, `SP`) in **DEC**, **HEX**, or **BIN**, live ALU operation pills, and `Z / N / C / V` status flags update every cycle.
  - Click line numbers to toggle **breakpoints**, adjust execution speed (`Slow` → `Instant`), or **Step Back** through up to 1,500 execution snapshots.
- **🖥️ Memory-Mapped Hardware (`Screen & RAM`):**
  - **8×8 Pixel Display** wired directly to RAM `0xD0–0xD7`—every `1` bit lights a pixel.
  - **Terminal Console** driven by `OUTN` (signed decimal) and `OUTC` (ASCII character).
  - **256-Word RAM Inspector** with DEC/HEX toggle, read/write highlights, and ASCII/Binary cell inspection, plus a live **Stack** viewer.
- **🔬 Interactive Hardware Labs:**
  - **01 · Binary & Hex:** Interactive 8-bit switches for Unsigned, Signed Two's Complement, Hex, and ASCII with a streak mini-challenge.
  - **02 · Bitwise Logic Gates:** Single-cycle visual playground for `AND`, `OR`, `XOR`, `NOT`, `SHL`, and `SHR`.
  - **03 · Fetch → Decode → Execute:** Step-by-step walkthrough of the 4-stage CPU instruction cycle.
- **🧪 Free-Play Sandbox & Searchable Manual:**
  - **15 Annotated Examples** (Hello World, Pixel Smiley, Sweeping Scanner, Collatz `3n+1`, Euclid's GCD, XOR Cipher, Recursive Factorial, Bubble Sort, Prime Sieve, and more).
  - **Slide-Over ISA Reference Manual** searchable by opcode, concept, or x86/ARM64 equivalent with one-click snippet insertion.

---

## 🚀 Quick Start

**Zero external dependencies**—no `npm install` or build step required. Requires **Node.js 18+**.

```bash
git clone https://github.com/DanielEshel/silicon-zero-asm.git
cd silicon-zero-asm

# Start the web app at http://localhost:4173
npm start

# Optional custom port
PORT=8080 npm start

# Run the full test suite (79 tests)
npm test
```

**Keyboard Shortcuts in the Workbench:**
- `F10` — Step 1 instruction
- `Ctrl+Enter` / `Cmd+Enter` — Check level tests (Learn) or Run/Pause (Sandbox)
- `Tab` — Indent 2 spaces in the code editor
- `Esc` — Close open drawers

---

## 🏗️ Architecture

```mermaid
flowchart LR
  Editor["Code Editor & Breakpoints"] --> Assembler["Two-Pass Assembler (assembler.js)"]
  Assembler -->|"Instructions, Labels & .DATA/.STRING"| VM["SZ-16 CPU VM (vm.js)"]
  VM -->|"1,500-Step Snapshots"| History["Time-Travel History"]
  VM --> Regs["Registers R0-R5, SP & ALU"]
  VM --> Flags["Status Flags (Z, N, C, V)"]
  VM --> Console["Terminal Console (OUTC / OUTN)"]
  VM <-->|"LOAD / STORE / PUSH / POP"| RAM["256-Word 16-bit RAM (0x00-0xFF)"]
  RAM -->|"0xCF downward"| Stack["Call & Data Stack"]
  RAM -->|"0xD0-0xD7 MMIO"| Display["8x8 Pixel Display"]
```

---

## 💻 A Taste of SZ-16 Assembly

```asm
; Print a null-terminated string from RAM to the Console
.ORG 0x20
msg: .STRING "HELLO, SILICON ZERO!\n"

MOV R0, msg        ; R0 = pointer to start of string
print_loop:
  LOAD R1, [R0]    ; load current ASCII character
  CMP R1, 0        ; reached null terminator?
  JZ done
  OUTC R1          ; print character to console
  INC R0           ; advance pointer
  JMP print_loop
done:
HLT
```

---

## 📚 Curriculum (8 Chapters · 27 Levels)

| Chapter | Title | Levels | Core Concepts |
| :--- | :--- | :---: | :--- |
| **Ch. 0** | Inside the Silicon | 3 | Registers (`R0–R5`), `MOV`, swapping, hex (`0x`) & binary (`0b`) literals |
| **Ch. 1** | The ALU | 3 | `ADD`, `SUB`, `MUL`, `DIV`, `MOD`, multi-step formulas |
| **Ch. 2** | Flags & Control Flow | 4 | `Z/N/C/V` flags, `CMP`, conditional jumps, `NEG`, loops, factorials |
| **Ch. 3** | RAM & Pointers | 4 | `LOAD`, `STORE`, `[addr]` & `[reg]` pointers, array traversal & in-place reversal |
| **Ch. 4** | Bitwise & Hardware I/O | 4 | `AND`, `OR`, `SHL`, `SHR`, bitmasks, popcount, MMIO `8×8` pixel graphics |
| **Ch. 5** | The Stack & Functions | 3 | `SP`, `PUSH`, `POP`, `CALL`, `RET`, LIFO reversal, recursive Fibonacci |
| **Ch. 6** | Strings & Terminal | 3 | ASCII literals, `OUTC`, null-terminated strings, `strlen`, case conversion |
| **Ch. 7** | Assembly Unit Trials | 3 | Prime checker, `O(log N)` binary search (`[R0 + R3]`), Bubble Sort |

---

## 📖 SZ-16 ISA & Memory Map Quick Reference

### Registers & Flags
- **General Purpose:** `R0`, `R1`, `R2`, `R3`, `R4`, `R5` (16-bit words, two's complement `-32768..32767` / unsigned `0..65535`)
- **Stack Pointer:** `SP` (starts at `0xD0`; `PUSH` / `CALL` decrement `SP` first, so the first item lands at `0xCF`)
- **Status Flags:** `Z` (Zero), `N` (Negative), `C` (Carry / Borrow), `V` (Signed Overflow)

### Memory Map (`256` 16-bit Words: `0x00–0xFF`)

| Address Range | Purpose |
| :--- | :--- |
| `0x00 – 0xCF` | General RAM, `.DATA` / `.STRING` (default `.ORG 0x10`), and Stack growing downward from `0xCF` |
| `0xD0 – 0xD7` | **8×8 Pixel Display** (memory-mapped I/O; each word controls 1 row of 8 bits) |
| `0xD8 – 0xFF` | Upper RAM (`0xF0` reserved for LED address constant) |

### Instruction Set (39 Opcodes) & Directives

| Category | Instructions / Directives |
| :--- | :--- |
| **Data Movement** | `MOV dst, src` |
| **Arithmetic (ALU)** | `ADD`, `SUB`, `INC`, `DEC`, `MUL`, `DIV`, `MOD`, `NEG` |
| **Bitwise & Shifts** | `AND`, `OR`, `XOR`, `NOT`, `SHL`, `SHR` |
| **Memory (RAM)** | `LOAD dst, [addr]`, `STORE [addr], src` |
| **Compare & Jumps** | `CMP`, `JMP`, `JZ`/`JE`, `JNZ`/`JNE`, `JL`/`JLT`, `JLE`, `JG`/`JGT`, `JGE`, `JC`, `JNC` |
| **Stack & Functions** | `PUSH`, `POP`, `CALL`, `RET` |
| **I/O & Control** | `OUTN`, `OUTC`, `NOP`, `HLT` |
| **Assembler Directives** | `.ORG addr`, `.DATA`/`.DW v1, ...`, `.STRING`/`.STR "text"` |

**Supported RAM Addressing Modes:** `[0x10]`, `[R0]`, `[R0 + 2]`, `[R0 - 1]`, `[R0 + R1]`, `[R0 - R1]`, `[label]`, `[label + 2]`, `[label - 1]`, `[label + R0]`, `[label - R0]`, `[0x10 + R0]`, `[0x10 + 2]`, `[R0 + label]`.

---

## 📁 Project Structure & Tests

```text
.
├── index.html                  # Two-panel workbench + Labs + Slide-over drawers
├── styles.css                  # Warm pastel theme & responsive styles
├── server.js                   # Zero-dependency static HTTP server
├── package.json
├── src/
│   ├── main.js                 # App state, execution loop, tests & progress persistence
│   ├── cpu/
│   │   ├── isa.js              # Registers, memory constants, 39 valid opcodes & ISA docs
│   │   ├── assembler.js        # Two-pass assembler (labels, directives, addressing, hints)
│   │   └── vm.js               # 16-bit CPU emulator with 1,500-step time-travel history
│   ├── curriculum/
│   │   ├── levels.js           # 8 chapters / 27 progressive levels with automated test cases
│   │   └── examples.js         # 15 annotated Sandbox programs
│   └── ui/
│       ├── editor.js           # Syntax-highlighted editor with breakpoints & PC tracking
│       ├── cpuView.js          # CPU narration, registers, flags, RAM, Stack & 8×8 Display
│       ├── labs.js             # Binary/Hex, Bitwise Logic Gates & Fetch-Decode-Execute labs
│       ├── reference.js        # Searchable ISA Reference Manual drawer
│       └── audio.js            # Subtle Web Audio tactile synthesizer
└── tests/
    ├── verify.test.js          # Curriculum solutions, starter code, examples & ISA doc checks
    └── isa-operators.test.js   # Exhaustive tests covering 100% of all 39 opcodes & error paths
```

Running `npm test` executes **79 automated tests** verifying every curriculum level, every Sandbox example, and all **39 opcodes**, **14 addressing modes**, directives, flags, and assembler/runtime error paths.
