/* The explorer's screens inside the app shell.
 *
 * index.html declares one <section class="view" data-view="explorer-<key>"
 * data-path="/explorer/<key>"> per document and exam card, and a sidebar link
 * to each. This fills them from /api/explorer: link names and durations, each
 * pane's heading, the document prose with its calculators, and the card
 * tables. A document missing on the server hides its screen and link.
 *
 * Loaded as a module, so it runs before DOMContentLoaded and App.init; App
 * calls Explorer.init(me) with the other screens, before Nav.init.
 */
import { $, el, esc } from './util.js';
import * as api from './api.js';
import { buildToc, initScrollspy } from './toc.js';
import { renderCard } from './cards.js';
import { mountAll, REGISTRY } from './widgets/index.js';
import { redrawPlots } from './widgets/base.js';

const PREFIX = 'explorer-';

function view(key) {
  return document.querySelector('.view[data-view="' + PREFIX + key + '"]');
}

function navLink(key) {
  return document.querySelector('[data-nav="' + PREFIX + key + '"]');
}

function labelLink(key, name, sub) {
  const link = navLink(key);
  if (!link) return;
  Dom.text($('.explorer-nav-name', link), name);
  const subEl = $('.nav-link-sub', link);
  if (subEl) Dom.text(subEl, sub || '');
}

function hideScreen(key) {
  const v = view(key);
  if (v) v.hidden = true;
}

function head(eyebrow, name, blurb) {
  const h = el('div', 'pane-head');
  h.appendChild(el('div', 'eyebrow', esc(eyebrow)));
  const h2 = el('h2', 'view-title', esc(name));
  h2.tabIndex = -1;
  h.appendChild(h2);
  h.appendChild(el('p', null, esc(blurb)));
  return h;
}

function fillDoc(meta, html) {
  const v = view(meta.key);
  if (!v) return;
  const pane = el('div', 'pane');
  pane.appendChild(head(meta.eyebrow, meta.name, meta.blurb));
  const wrap = el('div', 'withtoc');
  // Rendered on the server from the project's own markdown (app/explorer/markdown.py).
  wrap.appendChild(el('div', 'prose', html));
  wrap.appendChild(el('nav', 'toc'));
  pane.appendChild(wrap);
  Dom.swap(v, pane);
}

function fillCard(meta, card, baseData) {
  const v = view(meta.key);
  if (!v) return;
  const pane = el('div', 'pane');
  pane.appendChild(head(meta.group + ' · ' + card.file + ' · ' + meta.duration, meta.name, meta.blurb));
  const host = el('div', 'cardhost');
  pane.appendChild(host);
  renderCard(meta.key, card, baseData, host);
  Dom.swap(v, pane);
}

function onNav(event) {
  const screen = event.detail.screen || '';
  if (screen.indexOf(PREFIX) !== 0) return;
  buildToc(view(screen.slice(PREFIX.length)));
  redrawPlots();
}

window.Explorer = {
  async init() {
    initScrollspy();
    window.addEventListener('nav', onNav);
    Theme.onChange.push(redrawPlots);

    const manifest = await api.manifest();
    const docKeys = manifest.docs.map(d => d.key);
    Dom.all('.view[data-view^="' + PREFIX + '"][data-explorer-doc]').forEach(v => {
      const key = v.getAttribute('data-view').slice(PREFIX.length);
      if (docKeys.indexOf(key) < 0) hideScreen(key);
    });

    manifest.docs.forEach(d => labelLink(d.key, d.name, ''));
    manifest.cards.forEach(c => labelLink(c.key, c.name, c.duration));
    manifest.cardGroups.forEach((g, i) => {
      const heading = document.getElementById('explorer-group-' + i);
      if (heading) Dom.text(heading, g.label);
    });

    const [docs, cards] = await Promise.all([
      Promise.all(manifest.docs.map(async d => [d, (await api.doc(d.key)).html])),
      api.cards(),
    ]);
    docs.forEach(([meta, html]) => fillDoc(meta, html));
    manifest.cards.forEach(meta => fillCard(meta, cards[meta.key], cards.base.data));

    const root = document.getElementById('main');
    const mounted = mountAll(root);
    const missing = Object.keys(REGISTRY).filter(n => mounted.indexOf(n) < 0);
    if (missing.length && docKeys.length) console.warn('widgets never placed (no anchor matched):', missing.join(', '));

    // Signing in lands on the first explorer screen this server has.
    const first = (manifest.docs[0] || manifest.cards[0] || {}).key;
    if (first) Nav.fallback = PREFIX + first;
  },
};
