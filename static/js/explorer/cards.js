/* Renders an exam card as a parameter table, diffed against the base card.
 *
 * The base card is the only real console export, so every other card is shown
 * as a delta from it: changed values in the accent colour with the base value
 * struck through alongside. Rows the base card does not have (the structural
 * cards carry sequence-specific parameters like TFE factor) are left plain
 * rather than reported as changes.
 */
import { $, $$, el, esc } from './util.js';

let baseIdx = null, baseByName = null;

function indexBase(baseData) {
  baseIdx = {}; baseByName = {};
  Object.keys(baseData).forEach(sec => {
    baseData[sec].forEach((r, i) => {
      baseIdx[sec + ' ' + r.parameter + ' ' + i] = r.value;
      const k = sec + ' ' + r.parameter;
      if (!(k in baseByName)) baseByName[k] = r.value;
    });
  });
}

export function renderCard(key, card, baseData, host) {
  if (!baseIdx) indexBase(baseData);
  const data = card.data, isBase = key === 'base';

  const bar = el('div', 'cardbar');
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Filter parameters';
  search.setAttribute('aria-label', 'Filter parameters');
  bar.appendChild(search);

  let diffBox = null;
  if (!isBase) {
    const w = el('label', 'toggle');
    diffBox = el('input');
    diffBox.type = 'checkbox';
    diffBox.checked = true;
    w.appendChild(diffBox);
    w.appendChild(document.createTextNode('highlight diff vs Base'));
    bar.appendChild(w);
  }

  const rawWrap = el('label', 'toggle');
  const rawBox = el('input');
  rawBox.type = 'checkbox';
  rawWrap.appendChild(rawBox);
  rawWrap.appendChild(document.createTextNode('raw JSON'));
  bar.appendChild(rawWrap);

  const count = el('span');
  count.style.cssText = 'font-family:var(--mono);font-size:.74rem;color:var(--ink-3)';
  bar.appendChild(count);
  host.appendChild(bar);

  const wrap = el('div', 'twrap');
  const tbl = el('table', 'pcard');
  const tb = el('tbody');
  let nRows = 0, nDiff = 0;

  Object.keys(data).forEach(sec => {
    const secRow = el('tr', 'sec');
    const th = el('th', null, esc(sec));
    th.colSpan = 3;
    th.scope = 'rowgroup';
    secRow.appendChild(th);
    tb.appendChild(secRow);

    data[sec].forEach((r, i) => {
      nRows++;
      const row = el('tr', 'i' + r.indent);
      row.dataset.q = (r.parameter + ' ' + r.value).toLowerCase();
      let bv;
      if (isBase) {
        bv = r.value;
      } else {
        const ik = sec + ' ' + r.parameter + ' ' + i;
        bv = (ik in baseIdx) ? baseIdx[ik] : baseByName[sec + ' ' + r.parameter];
      }
      const changed = !isBase && bv !== undefined && bv !== r.value;
      if (changed) { row.classList.add('diff'); row.dataset.diff = '1'; nDiff++; }
      row.appendChild(el('td', 'p', esc(r.parameter)));
      row.appendChild(el('td', 'v', esc(r.value)));
      row.appendChild(el('td', 'was', changed ? esc(bv) : ''));
      tb.appendChild(row);
    });
  });

  tbl.appendChild(tb);
  wrap.appendChild(tbl);
  host.appendChild(wrap);

  const raw = el('pre', 'raw');
  raw.hidden = true;
  raw.appendChild(el('code', null, esc(JSON.stringify(data, null, 4))));
  host.appendChild(raw);

  const setCount = () => {
    const vis = $$('tr[data-q]', tb).filter(r => !r.hidden).length;
    count.textContent = nRows + ' rows'
      + (isBase ? '' : ' · ' + nDiff + ' differ from Base')
      + (vis !== nRows ? ' · ' + vis + ' shown' : '');
  };

  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    $$('tr[data-q]', tb).forEach(r => { r.hidden = !!q && r.dataset.q.indexOf(q) < 0; });
    $$('tr.sec', tb).forEach(s => {
      let n = s.nextElementSibling, any = false;
      while (n && !n.classList.contains('sec')) {
        if (!n.hidden) any = true;
        n = n.nextElementSibling;
      }
      s.hidden = !any;
    });
    setCount();
  });

  if (diffBox) {
    diffBox.addEventListener('change', () => {
      $$('tr[data-diff]', tb).forEach(r => {
        r.classList.toggle('diff', diffBox.checked);
        $('td.was', r).style.visibility = diffBox.checked ? '' : 'hidden';
      });
    });
  }

  rawBox.addEventListener('change', () => {
    raw.hidden = !rawBox.checked;
    wrap.hidden = rawBox.checked;
  });

  setCount();
}
