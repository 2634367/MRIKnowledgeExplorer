/* In-page table of contents built from the active pane's h2s, plus scrollspy. */
import { $, $$, el, esc } from './util.js';

let links = [], targets = [], tick = null;

export function buildToc(pane) {
  const host = pane ? $('.toc', pane) : null;
  links = []; targets = [];
  if (!host) return;
  const heads = $$('.prose h2[id]', pane);
  host.innerHTML = '';
  if (!heads.length) return;
  host.appendChild(el('div', 'toc-label', esc(I18n.get('explorer.on_this_page'))));
  heads.forEach(h => {
    const a = el('a', null, esc(h.textContent.replace(/^Part \d+ — /, '')));
    a.href = '#' + h.id;
    // Scroll in place: a fragment in the URL would be a step in Back.
    a.addEventListener('click', e => { e.preventDefault(); Dom.reveal(h, 'start'); });
    host.appendChild(a);
    links.push(a); targets.push(h);
  });
}

export function initScrollspy() {
  window.addEventListener('scroll', () => {
    if (tick || !targets.length) return;
    tick = setTimeout(() => {
      tick = null;
      let best = 0;
      for (let i = 0; i < targets.length; i++) {
        if (targets[i].getBoundingClientRect().top < 120) best = i;
      }
      links.forEach((a, i) => a.classList.toggle('on', i === best));
    }, 110);
  }, { passive: true });
}
