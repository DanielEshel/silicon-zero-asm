/**
 * 15 Annotated, Runnable Assembly Examples for the Sandbox & Examples Library
 */

export const EXAMPLES = [
  {
    id: 'ex-hello',
    title: 'Hello World (String Loop)',
    category: 'Strings & I/O',
    difficulty: 'Beginner',
    description: 'Stores a null-terminated string in RAM using .STRING and prints it character by character to the Console.',
    code: `; Example: Hello World using .STRING and a pointer loop
.ORG 0x20
msg: .STRING "HELLO, SILICON ZERO!\\n"

MOV R0, msg        ; R0 = pointer to start of string
print_loop:
  LOAD R1, [R0]    ; load current ASCII character
  CMP R1, 0        ; reached null terminator?
  JZ done
  OUTC R1          ; print character to console
  INC R0           ; advance pointer
  JMP print_loop
done:
HLT`,
  },
  {
    id: 'ex-countdown',
    title: 'Rocket Countdown',
    category: 'Control Flow',
    difficulty: 'Beginner',
    description: 'Counts down from 10 to 1 using DEC + JNZ and prints liftoff!',
    code: `; Example: Rocket Countdown
MOV R0, 10
countdown:
  OUTN R0
  OUTC '.'
  OUTC '.'
  OUTC ' '
  DEC R0
  JNZ countdown

OUTC 'L'
OUTC 'I'
OUTC 'F'
OUTC 'T'
OUTC 'O'
OUTC 'F'
OUTC 'F'
OUTC '!'
HLT`,
  },
  {
    id: 'ex-smiley',
    title: '8×8 Pixel Smiley Face',
    category: 'Hardware & MMIO',
    difficulty: 'Beginner',
    description: 'Writes binary bitmaps directly to the Memory-Mapped 8×8 Pixel Display (0xD0–0xD7).',
    code: `; Example: Draw a smiley face on the 8x8 Display (0xD0..0xD7)
; Each 1-bit lights up a pixel!
STORE [0xD0], 0b00111100
STORE [0xD1], 0b01000010
STORE [0xD2], 0b10100101
STORE [0xD3], 0b10000001
STORE [0xD4], 0b10100101
STORE [0xD5], 0b10011001
STORE [0xD6], 0b01000010
STORE [0xD7], 0b00111100
HLT`,
  },
  {
    id: 'ex-heart-anim',
    title: 'Animated Sweeping Scanner',
    category: 'Hardware & MMIO',
    difficulty: 'Intermediate',
    description: 'Uses bit-shifting (SHL / SHR) to sweep a lit pixel bar across all 8 rows of the display!',
    code: `; Example: Bit-shifted sweeping beam on the 8x8 Display
; Set speed to Fast and click Run to watch it animate!
MOV R0, 0b10000000   ; leftmost pixel
MOV R1, 8            ; 8 frames
frame:
  MOV R2, 0xD0       ; row pointer
  MOV R3, 8          ; 8 rows
draw_rows:
  STORE [R2], R0
  INC R2
  DEC R3
  JNZ draw_rows
  SHR R0, 1          ; slide beam 1 pixel right!
  DEC R1
  JNZ frame
HLT`,
  },
  {
    id: 'ex-fib-table',
    title: 'Fibonacci Sequence Printer',
    category: 'Control Flow',
    difficulty: 'Beginner',
    description: 'Iteratively prints the first 12 Fibonacci numbers using just 3 registers.',
    code: `; Example: First 12 Fibonacci numbers
MOV R0, 0       ; a = 0
MOV R1, 1       ; b = 1
MOV R2, 12      ; count

loop:
  OUTN R0
  OUTC ' '
  MOV R3, R0    ; next = a + b
  ADD R3, R1
  MOV R0, R1    ; a = b
  MOV R1, R3    ; b = next
  DEC R2
  JNZ loop
HLT`,
  },
  {
    id: 'ex-collatz',
    title: 'Collatz 3n + 1 Conjecture',
    category: 'Bitwise & Math',
    difficulty: 'Intermediate',
    description: 'Starts at 19 — if even: n/2 via SHR, if odd: 3n+1 — and counts steps to reach 1.',
    code: `; Example: Collatz Conjecture starting at N = 19
MOV R0, 19
MOV R1, 0          ; step counter

loop:
  OUTN R0
  CMP R0, 1
  JE done
  OUTC '-'
  OUTC '>'
  INC R1
  MOV R2, R0
  AND R2, 1        ; odd check!
  JNZ is_odd
  SHR R0, 1        ; even: divide by 2
  JMP loop
is_odd:
  MUL R0, 3
  INC R0           ; odd: 3n + 1
  JMP loop
done:
OUTC '\\n'
OUTC 'S'
OUTC '='
OUTN R1
HLT`,
  },
  {
    id: 'ex-gcd',
    title: 'Euclid\'s GCD Algorithm',
    category: 'Algorithms',
    difficulty: 'Intermediate',
    description: 'Computes the Greatest Common Divisor of 1071 and 462 using Euclid\'s 2,300-year-old modulo algorithm.',
    code: `; Example: Greatest Common Divisor of 1071 and 462
MOV R0, 1071
MOV R1, 462

gcd_loop:
  CMP R1, 0
  JZ done
  MOV R2, R0
  MOD R2, R1       ; R2 = R0 % R1
  MOV R0, R1
  MOV R1, R2
  JMP gcd_loop

done:
; Answer is in R0 (21)
OUTN R0
HLT`,
  },
  {
    id: 'ex-xor-swap',
    title: 'XOR Swap (No Temp Register!)',
    category: 'Bitwise & Math',
    difficulty: 'Intermediate',
    description: 'A classic assembly party trick: swaps R0 and R1 in-place without using any third register!',
    code: `; Example: Swap R0 and R1 with ZERO temp registers using XOR!
MOV R0, 1337
MOV R1, 42

XOR R0, R1    ; R0 = A ^ B
XOR R1, R0    ; R1 = B ^ (A ^ B) = A
XOR R0, R1    ; R0 = (A ^ B) ^ A = B

; Check R0 (now 42) and R1 (now 1337)!
OUTN R0
OUTC ','
OUTN R1
HLT`,
  },
  {
    id: 'ex-xor-cipher',
    title: 'XOR Encryption & Decryption',
    category: 'Bitwise & Math',
    difficulty: 'Intermediate',
    description: 'Encrypts a secret string in RAM with XOR key 0x5A, prints the scrambled cipher, then XORs again to decrypt it!',
    code: `; Example: Symmetric XOR Cipher in RAM
.ORG 0x20
secret: .STRING "ASM!"

MOV R5, 0x5A       ; secret XOR key

; Encrypt in-place
MOV R0, secret
CALL xor_str
; Decrypt in-place (XOR twice restores original!)
MOV R0, secret
CALL xor_str

; Print decrypted string
MOV R0, secret
print:
  LOAD R1, [R0]
  CMP R1, 0
  JZ done
  OUTC R1
  INC R0
  JMP print
done:
HLT

xor_str:
  LOAD R1, [R0]
  CMP R1, 0
  JZ xor_done
  XOR R1, R5
  STORE [R0], R1
  INC R0
  JMP xor_str
xor_done:
  RET`,
  },
  {
    id: 'ex-stack-fact',
    title: 'Recursive Factorial (Stack Frames)',
    category: 'Stack & Recursion',
    difficulty: 'Intermediate',
    description: 'Watch CALL, PUSH, POP, and RET build and unwind real stack frames to compute 6! = 720.',
    code: `; Example: Recursive Factorial (6! = 720)
; Step through and watch the Stack panel!
MOV R0, 6
CALL fact
OUTN R1
HLT

; Input: R0 = n | Output: R1 = n!
fact:
  CMP R0, 1
  JLE fact_base
  PUSH R0          ; save n on stack
  DEC R0
  CALL fact        ; R1 = (n-1)!
  POP R0           ; restore n
  MUL R1, R0       ; R1 = n * (n-1)!
  RET
fact_base:
  MOV R1, 1
  RET`,
  },
  {
    id: 'ex-mult-table',
    title: 'Nested Loops (3×3 Times Table)',
    category: 'Control Flow',
    difficulty: 'Intermediate',
    description: 'Demonstrates nested outer/inner loops printing a formatted multiplication grid.',
    code: `; Example: 3x3 Multiplication Table
MOV R0, 1          ; row = 1..3
row_loop:
  MOV R1, 1        ; col = 1..3
col_loop:
  MOV R2, R0
  MUL R2, R1
  OUTN R2
  OUTC ' '
  INC R1
  CMP R1, 3
  JLE col_loop
  OUTC '\\n'
  INC R0
  CMP R0, 3
  JLE row_loop
HLT`,
  },
  {
    id: 'ex-bubble',
    title: 'Bubble Sort Visualizer',
    category: 'Algorithms',
    difficulty: 'Advanced',
    description: 'Sorts an array defined with .DATA in RAM and prints the sorted result to the Console.',
    code: `; Example: Bubble Sort on .DATA array
.ORG 0x20
nums: .DATA 42, 7, 19, 3, 25, 11

MOV R0, nums
MOV R1, 6          ; length
MOV R2, R1
DEC R2
outer:
  MOV R3, R0
  MOV R4, R2
inner:
  LOAD R5, [R3]
  LOAD R1, [R3 + 1]
  CMP R5, R1
  JLE skip
  STORE [R3], R1
  STORE [R3 + 1], R5
skip:
  INC R3
  DEC R4
  JNZ inner
  DEC R2
  JNZ outer

; Print sorted array
MOV R0, nums
MOV R1, 6
print_arr:
  LOAD R2, [R0]
  OUTN R2
  OUTC ' '
  INC R0
  DEC R1
  JNZ print_arr
HLT`,
  },
  {
    id: 'ex-primes',
    title: 'Prime Numbers up to 30',
    category: 'Algorithms',
    difficulty: 'Advanced',
    description: 'Calls an is_prime subroutine for every number from 2 to 30 and prints all primes.',
    code: `; Example: Print all prime numbers from 2 to 30
MOV R0, 2
next_num:
  CMP R0, 30
  JG done
  CALL is_prime
  CMP R1, 1
  JNE not_p
  OUTN R0
  OUTC ' '
not_p:
  INC R0
  JMP next_num
done:
HLT

; Input: R0 | Output: R1 (1 if prime, 0 if not)
is_prime:
  MOV R2, 2
p_loop:
  MOV R3, R2
  MUL R3, R2
  CMP R3, R0
  JG p_yes
  MOV R4, R0
  MOD R4, R2
  CMP R4, 0
  JZ p_no
  INC R2
  JMP p_loop
p_yes:
  MOV R1, 1
  RET
p_no:
  MOV R1, 0
  RET`,
  },
  {
    id: 'ex-diagonal',
    title: '8×8 X-Pattern Generator',
    category: 'Hardware & MMIO',
    difficulty: 'Intermediate',
    description: 'Computes an X shape procedurally using left/right bitmasks combined with bitwise OR!',
    code: `; Example: Procedural X on the 8x8 Pixel Display!
MOV R0, 0b10000000  ; left diagonal bit
MOV R1, 0b00000001  ; right diagonal bit
MOV R2, 0xD0        ; display row address
MOV R3, 8           ; 8 rows

row_loop:
  MOV R4, R0
  OR R4, R1         ; combine both diagonals!
  STORE [R2], R4    ; draw row
  SHR R0, 1         ; move left bit right
  SHL R1, 1         ; move right bit left
  INC R2
  DEC R3
  JNZ row_loop
HLT`,
  },
  {
    id: 'ex-binary-print',
    title: 'Decimal-to-Binary Printer',
    category: 'Bitwise & Math',
    difficulty: 'Advanced',
    description: 'Prints the exact 8-bit binary representation of 173 (10101101) to the Console using bitmasks.',
    code: `; Example: Print 8-bit binary of R0 = 173
MOV R0, 173
MOV R1, 0b10000000   ; start testing at bit 7
MOV R2, 8            ; 8 bits to print

bit_loop:
  MOV R3, R0
  AND R3, R1         ; isolate current bit
  CMP R3, 0
  JZ print_zero
  OUTC '1'
  JMP next_bit
print_zero:
  OUTC '0'
next_bit:
  SHR R1, 1          ; move mask 1 bit right
  DEC R2
  JNZ bit_loop
HLT`,
  },
];
