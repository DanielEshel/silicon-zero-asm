/**
 * Searchable ISA Reference Manual Slide-Over Drawer (Pastel Theme)
 */

import { ISA_CATEGORIES, ISA_DOCS } from '../cpu/isa.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export class ReferenceDrawer {
  constructor(container, { onInsert }) {
    this.container = container;
    this.onInsert = onInsert;
    this.activeCat = 'all';
    this.query = '';

    this.container.innerHTML = `
      <div class="drawer-backdrop" id="ref-backdrop"></div>
      <aside class="drawer-sheet drawer-right" aria-label="ISA Manual">
        <div class="drawer-head">
          <div>
            <h3>SZ-16 Instruction Manual</h3>
            <p class="muted">Click Insert to drop an example into your editor</p>
          </div>
          <button class="btn-icon" id="ref-close" aria-label="Close manual">✕</button>
        </div>
        <div class="ref-controls">
          <input type="text" class="ref-search" id="ref-search" placeholder="Search opcode, concept, or x86/ARM..." />
          <div class="ref-cats" id="ref-cats">
            <button class="cat-pill active" data-cat="all">All</button>
            ${ISA_CATEGORIES.map(c => `<button class="cat-pill" data-cat="${c.id}">${c.label}</button>`).join('')}
          </div>
        </div>
        <div class="drawer-body" id="ref-list"></div>
      </aside>
    `;

    this.elList = this.container.querySelector('#ref-list');
    this.elSearch = this.container.querySelector('#ref-search');

    this.container.querySelector('#ref-close').addEventListener('click', () => this.close());
    this.container.querySelector('#ref-backdrop').addEventListener('click', () => this.close());

    this.elSearch.addEventListener('input', () => {
      this.query = this.elSearch.value.trim().toLowerCase();
      this.renderList();
    });

    this.container.querySelector('#ref-cats').addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-pill');
      if (!btn) return;
      this.activeCat = btn.dataset.cat;
      this.container.querySelectorAll('.cat-pill').forEach(b => b.classList.toggle('active', b === btn));
      this.renderList();
    });

    this.renderList();
  }

  open() {
    this.container.classList.add('open');
    setTimeout(() => this.elSearch.focus(), 50);
  }

  close() {
    this.container.classList.remove('open');
  }

  renderList() {
    const filtered = ISA_DOCS.filter(item => {
      if (this.activeCat !== 'all' && item.cat !== this.activeCat) return false;
      if (!this.query) return true;
      const hay = `${item.op} ${item.syntax} ${item.summary} ${item.realWorld}`.toLowerCase();
      return hay.includes(this.query);
    });

    if (filtered.length === 0) {
      this.elList.innerHTML = `<div class="muted" style="padding:24px;text-align:center;">No matching instructions found.</div>`;
      return;
    }

    this.elList.innerHTML = filtered.map((item, idx) => `
      <div class="ref-item">
        <div class="ref-item-top">
          <span class="ref-op">${escapeHtml(item.op)}</span>
          <code class="ref-syntax">${escapeHtml(item.syntax)}</code>
          <span class="ref-flags">Flags: ${escapeHtml(item.flags)}</span>
        </div>
        <p class="ref-summary">${escapeHtml(item.summary)}</p>
        <div class="ref-example-row">
          <pre class="ref-example">${escapeHtml(item.example)}</pre>
          <button class="btn-tiny" data-insert-idx="${idx}">Insert</button>
        </div>
        <div class="ref-real">Real CPUs: <code>${escapeHtml(item.realWorld)}</code></div>
      </div>
    `).join('');

    this.elList.querySelectorAll('[data-insert-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = filtered[Number(btn.dataset.insertIdx)];
        if (this.onInsert) this.onInsert(item.example + '\n');
        this.close();
      });
    });
  }
}
