/* Shared scaffolding for the interactive calculators.
 *
 * Every widget replaces a <div data-widget="name"> placeholder that the
 * markdown renderer emitted, so a calculator sits exactly where the prose
 * makes its claim. Anchors live in lib/content.py.
 */
import { $$, el, esc } from '../util.js';

const plots = [];

/** Register an SVG-drawing function so it can be redrawn on theme change. */
export function registerPlot(fn) { plots.push(fn); }
export function redrawPlots() { plots.forEach(f => { try { f(); } catch (e) { /* pane hidden */ } }); }

/** Replace a placeholder with a titled widget frame; returns the body element. */
export function widget(host, title, tag, note) {
  const w = el('div', 'widget');
  const h = el('div', 'widget-head');
  h.appendChild(el('h4', null, esc(title)));
  if (tag) h.appendChild(el('span', 'tag', esc(tag)));
  w.appendChild(h);
  const body = el('div', 'widget-body');
  w.appendChild(body);
  if (note) w.appendChild(el('div', 'widget-note', note));
  host.replaceWith(w);
  return body;
}

/** A labelled range input with a live value readout. */
export function slider(parent, label, min, max, step, value, unit, fmt) {
  const c = el('div', 'ctrl');
  const lab = el('label');
  lab.appendChild(el('span', null, esc(label)));
  const out = el('span', 'val');
  lab.appendChild(out);
  c.appendChild(lab);

  const i = el('input');
  i.type = 'range';
  i.min = min; i.max = max; i.step = step; i.value = value;
  i.setAttribute('aria-label', label);
  c.appendChild(i);
  parent.appendChild(c);

  const show = () => { out.textContent = (fmt ? fmt(+i.value) : i.value) + (unit || ''); };
  i.addEventListener('input', show);
  show();

  return { input: i, get: () => +i.value, set: v => { i.value = v; show(); } };
}

/** A grid of key/value readout cells. */
export function readout(parent, keys) {
  const r = el('div', 'readout');
  keys.forEach(k => {
    const c = el('div', 'cell' + (k.cls ? ' ' + k.cls : ''));
    c.appendChild(el('div', 'k', esc(k.k)));
    c.appendChild(el('div', 'v', k.v || '&mdash;'));
    c.dataset.key = k.k;
    r.appendChild(c);
  });
  parent.appendChild(r);
  return r;
}

export function setCell(row, key, value, cls) {
  const c = $$('.cell', row).find(x => x.dataset.key === key);
  if (!c) return;
  $$('.v', c)[0].innerHTML = value;
  c.className = 'cell' + (cls ? ' ' + cls : '');
}

/** A row of preset buttons. `hot: true` marks a deliberately failing case. */
export function presets(parent, items, onPick) {
  const b = el('div', 'presets');
  items.forEach(it => {
    const btn = el('button', 'preset' + (it.hot ? ' hot' : ''), esc(it.label));
    btn.type = 'button';
    btn.addEventListener('click', () => onPick(it));
    b.appendChild(btn);
  });
  parent.appendChild(b);
  return b;
}

/** A horizontal bar chart with a name / track / amount row per series. */
export function bars(parent, series) {
  const host = el('div', 'bars');
  const rows = {};
  series.forEach(s => {
    const r = el('div', 'bar-row');
    r.appendChild(el('div', 'nm', esc(s.label)));
    const t = el('div', 'bar-track');
    const f = el('div', 'bar-fill');
    t.appendChild(f);
    r.appendChild(t);
    const amt = el('div', 'amt', '&mdash;');
    r.appendChild(amt);
    host.appendChild(r);
    rows[s.key] = { row: r, fill: f, amt: amt };
  });
  parent.appendChild(host);
  return rows;
}

export function setBar(row, fraction, text, cls) {
  row.fill.style.width = (Math.max(0, Math.min(1, fraction)) * 100).toFixed(1) + '%';
  row.fill.className = 'bar-fill' + (cls ? ' ' + cls : '');
  row.amt.textContent = text;
}

export function verdict(parent) {
  const v = el('div', 'verdict');
  parent.appendChild(v);
  return {
    set(kind, html) { v.className = 'verdict' + (kind ? ' ' + kind : ''); v.innerHTML = html; }
  };
}
