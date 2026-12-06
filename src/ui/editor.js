/**
 * Syntax-highlighted Assembly Code Editor with line numbers,
 * clickable breakpoints, and active PC execution highlight.
 */

import { VALID_OPCODES, REGISTERS } from '../cpu/isa.js';

const REG_SET = new Set(REGISTERS);

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightLine(rawLine) {
  // Split comment
  let code = rawLine;
  let comment = '';
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < rawLine.length; i++) {
    const ch = rawLine[i];
    if (ch === '\\' && (inSingle || inDouble)) { i++; continue; }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === ';' && !inSingle && !inDouble) {
      code = rawLine.slice(0, i);
      comment = rawLine.slice(i);
      break;
    }
  }

  // Tokenize code part
  const tokenRegex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\.[A-Za-z]+|[A-Za-z_][A-Za-z0-9_]*:|0x[0-9a-fA-F]+|0b[01_]+|-?\d+|[A-Za-z_][A-Za-z0-9_]*|[\[\],+\-])/g;
  let out = '';
  let lastIndex = 0;
  let match;
  while ((match = tokenRegex.exec(code)) !== null) {
    out += escapeHtml(code.slice(lastIndex, match.index));
    const tok = match[0];
    const upper = tok.toUpperCase();
    if (tok.startsWith('"') || tok.startsWith("'")) {
      out += `<span class="tok-str">${escapeHtml(tok)}</span>`;
    } else if (tok.startsWith('.')) {
      out += `<span class="tok-dir">${escapeHtml(tok)}</span>`;
    } else if (tok.endsWith(':')) {
      out += `<span class="tok-label">${escapeHtml(tok)}</span>`;
    } else if (/^(0x|0b|-?\d)/i.test(tok)) {
      out += `<span class="tok-num">${escapeHtml(tok)}</span>`;
    } else if (REG_SET.has(upper)) {
      out += `<span class="tok-reg">${escapeHtml(tok)}</span>`;
    } else if (VALID_OPCODES.has(upper)) {
      out += `<span class="tok-op">${escapeHtml(tok)}</span>`;
    } else if (tok === '[' || tok === ']') {
      out += `<span class="tok-mem">${escapeHtml(tok)}</span>`;
    } else {
      out += `<span class="tok-ident">${escapeHtml(tok)}</span>`;
    }
    lastIndex = tokenRegex.lastIndex;
  }
  out += escapeHtml(code.slice(lastIndex));

  if (comment) {
    out += `<span class="tok-comment">${escapeHtml(comment)}</span>`;
  }
  return out || '&nbsp;';
}

export class CodeEditor {
  constructor(container, { onChange, onBreakpointToggle }) {
    this.container = container;
    this.onChange = onChange;
    this.onBreakpointToggle = onBreakpointToggle;
    this.breakpoints = new Set();
    this.activeLine = null;
    this.errorLine = null;

    this.container.innerHTML = `
      <div class="editor-shell">
        <div class="editor-gutter" aria-label="Line numbers and breakpoints"></div>
        <div class="editor-stage">
          <div class="editor-highlights" aria-hidden="true"></div>
          <textarea class="editor-textarea" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="Assembly code editor"></textarea>
        </div>
      </div>
    `;

    this.gutter = this.container.querySelector('.editor-gutter');
    this.highlights = this.container.querySelector('.editor-highlights');
    this.textarea = this.container.querySelector('.editor-textarea');

    this.textarea.addEventListener('input', () => {
      this.render();
      if (this.onChange) this.onChange(this.getValue());
    });

    this.textarea.addEventListener('scroll', () => {
      this.highlights.scrollTop = this.textarea.scrollTop;
      this.highlights.scrollLeft = this.textarea.scrollLeft;
      this.gutter.scrollTop = this.textarea.scrollTop;
    });

    this.textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = this.textarea.selectionStart;
        const end = this.textarea.selectionEnd;
        const val = this.textarea.value;
        this.textarea.value = val.slice(0, start) + '  ' + val.slice(end);
        this.textarea.selectionStart = this.textarea.selectionEnd = start + 2;
        this.render();
        if (this.onChange) this.onChange(this.getValue());
      }
    });

    this.gutter.addEventListener('click', (e) => {
      const row = e.target.closest('.gutter-line');
      if (!row) return;
      const lineNum = Number(row.dataset.line);
      if (this.breakpoints.has(lineNum)) this.breakpoints.delete(lineNum);
      else this.breakpoints.add(lineNum);
      this.render();
      if (this.onBreakpointToggle) this.onBreakpointToggle(this.breakpoints);
    });
  }

  getValue() {
    return this.textarea.value;
  }

  setValue(code) {
    this.textarea.value = code;
    this.activeLine = null;
    this.errorLine = null;
    this.breakpoints.clear();
    this.render();
  }

  insertText(snippet) {
    const start = this.textarea.selectionStart ?? this.textarea.value.length;
    const end = this.textarea.selectionEnd ?? start;
    const val = this.textarea.value;
    this.textarea.value = val.slice(0, start) + snippet + val.slice(end);
    this.textarea.selectionStart = this.textarea.selectionEnd = start + snippet.length;
    this.textarea.focus();
    this.render();
    if (this.onChange) this.onChange(this.getValue());
  }

  syncScroll() {
    this.highlights.scrollTop = this.textarea.scrollTop;
    this.highlights.scrollLeft = this.textarea.scrollLeft;
    this.gutter.scrollTop = this.textarea.scrollTop;
  }

  setActiveLine(lineNum) {
    this.activeLine = lineNum;
    this.render();
    if (lineNum !== null) {
      const lineTop = 14 + (lineNum - 1) * 24;
      const lineBottom = lineTop + 24;
      const viewTop = this.textarea.scrollTop;
      const viewBottom = viewTop + this.textarea.clientHeight - 24;
      if (lineTop < viewTop + 14) {
        this.textarea.scrollTop = Math.max(0, lineTop - 24);
      } else if (lineBottom > viewBottom) {
        this.textarea.scrollTop = Math.max(0, lineBottom - this.textarea.clientHeight + 48);
      }
      this.syncScroll();
    }
  }

  setErrorLine(lineNum) {
    this.errorLine = lineNum;
    this.render();
  }

  render() {
    const lines = this.textarea.value.split('\n');
    let gutterHtml = '';
    let hlHtml = '';

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const isActive = this.activeLine === lineNum;
      const isErr = this.errorLine === lineNum;
      const hasBp = this.breakpoints.has(lineNum);

      gutterHtml += `<div class="gutter-line${isActive ? ' active' : ''}${isErr ? ' error' : ''}${hasBp ? ' bp' : ''}" data-line="${lineNum}" title="Click to toggle breakpoint">
        <span class="bp-dot"></span>
        <span class="ln">${lineNum}</span>
      </div>`;

      hlHtml += `<div class="hl-line${isActive ? ' active' : ''}${isErr ? ' error' : ''}">${highlightLine(lines[i])}</div>`;
    }

    this.gutter.innerHTML = gutterHtml;
    this.highlights.innerHTML = `<div class="hl-inner">${hlHtml}</div>`;
    this.syncScroll();
  }
}
