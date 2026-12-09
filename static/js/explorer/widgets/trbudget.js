/* TR budget explorer.
 *
 *   min TR = n_groups x (SPIR + spoil + TE + half the echo train)
 *   n_groups = slices / MB factor
 *
 * The centrepiece calculator: the "MVPA @ whole brain" preset reproduces the
 * exact arithmetic that forced the MVPA card down from 144 mm of coverage to
 * 128 mm, so the constraint can be felt rather than taken on trust.
 */
import { el } from '../util.js';
import { SPIR_SPOIL, F_WATER_FAT, WHOLE_BRAIN_FH } from '../constants.js';
import { widget, slider, readout, setCell, presets, verdict } from './base.js';

const PRESETS = [
  { label: 'Base', p: { slices: 46, mb: 2, TE: 36, epi: 91, es: 0.611, thk: 2.5, tgt: 2000 } },
  { label: 'GLM', p: { slices: 58, mb: 2, TE: 36, epi: 61, es: 0.612, thk: 2.5, tgt: 2000 } },
  { label: 'MVPA', p: { slices: 64, mb: 4, TE: 32, epi: 55, es: 0.600, thk: 2.0, tgt: 1000 } },
  { label: 'MVPA @ whole brain', hot: true,
    p: { slices: 72, mb: 4, TE: 32, epi: 55, es: 0.600, thk: 2.0, tgt: 1000 } },
  { label: 'V3', p: { slices: 60, mb: 6, TE: 30, epi: 63, es: 0.640, thk: 2.4, tgt: 800 } },
  { label: 'V3 fallback', p: { slices: 60, mb: 4, TE: 30, epi: 63, es: 0.640, thk: 2.4, tgt: 1000 } }
];

export function mount(host) {
  const body = widget(host, 'TR budget explorer', 'live',
    'Per-group cost is <strong>SPIR + spoil (12.27 ms) + TE + half the echo train</strong>, and the groups run one after '
    + 'another inside one TR. The 12.27 ms constant was solved from the base card, the only real console export in this set. '
    + 'Try <strong>MVPA @ whole brain</strong>: it is the exact calculation that forced the MVPA card down to 128 mm of coverage.');

  presets(body, PRESETS, it => {
    S.slices.set(it.p.slices); S.mb.set(it.p.mb); S.thk.set(it.p.thk);
    S.TE.set(it.p.TE); S.epi.set(it.p.epi); S.es.set(it.p.es); S.tgt.set(it.p.tgt);
    calc();
  });

  const g = el('div', 'ctrls');
  body.appendChild(g);
  const S = {
    slices: slider(g, 'Slices', 20, 84, 1, 60, ''),
    mb: slider(g, 'Multiband factor', 1, 8, 1, 6, '×'),
    thk: slider(g, 'Slice thickness', 1.6, 3.0, 0.1, 2.4, ' mm', v => v.toFixed(1)),
    TE: slider(g, 'TE', 18, 50, 1, 30, ' ms'),
    epi: slider(g, 'EPI factor (echoes)', 35, 100, 1, 63, ''),
    es: slider(g, 'Echo spacing', 0.50, 0.80, 0.005, 0.640, ' ms', v => v.toFixed(3)),
    tgt: slider(g, 'Target TR', 500, 3000, 25, 800, ' ms')
  };
  Object.keys(S).forEach(k => S[k].input.addEventListener('input', calc));

  const note = el('p');
  note.style.cssText = 'font-size:.8rem;color:var(--ink-2);margin:1rem 0 0';
  note.innerHTML = 'EPI factor is <strong>phase matrix &divide; in-plane SENSE</strong> — V3 acquires 100 phase lines at '
    + 'SENSE 1.6, so 63 echoes. More in-plane SENSE means fewer echoes, a shorter train, and less distortion.';
  body.appendChild(note);

  const row = readout(body, [
    { k: 'Slice groups' }, { k: 'Echo train' }, { k: 'Water-fat shift' },
    { k: 'Per group' }, { k: 'Min TR', cls: 'hilite' }, { k: 'Headroom' }, { k: 'Coverage' }
  ]);
  const v = verdict(body);

  function calc() {
    const sl = S.slices.get(), mb = S.mb.get(), TE = S.TE.get();
    const es = S.es.get(), thk = S.thk.get(), tgt = S.tgt.get();
    const groups = sl / mb;
    const train = S.epi.get() * es;
    const wfs = F_WATER_FAT * train / 1000;
    const per = SPIR_SPOIL + TE + train / 2;
    const minTR = groups * per;
    const head = tgt - minTR;
    const cov = sl * thk;
    const whole = Math.abs(groups - Math.round(groups)) < 1e-9;

    setCell(row, 'Slice groups', whole ? Math.round(groups) : groups.toFixed(2), whole ? '' : 'crit');
    setCell(row, 'Echo train', train.toFixed(1) + ' <small>ms</small>');
    setCell(row, 'Water-fat shift', wfs.toFixed(1) + ' <small>px</small>');
    setCell(row, 'Per group', per.toFixed(1) + ' <small>ms</small>');
    setCell(row, 'Min TR', Math.round(minTR) + ' <small>ms</small>', 'hilite');
    setCell(row, 'Headroom', (head >= 0 ? '+' : '') + Math.round(head) + ' <small>ms</small>',
      head < 0 ? 'crit' : head < 60 ? 'warn' : 'ok');
    setCell(row, 'Coverage', cov.toFixed(0) + ' <small>mm FH</small>', cov < WHOLE_BRAIN_FH ? 'warn' : 'ok');

    if (!whole) {
      v.set('crit', '<b>Impossible.</b> ' + sl + ' slices is not a whole multiple of MB ' + mb
        + '. Multiband excites a fixed number of slices at once, so the slice count has to divide evenly — the nearest '
        + 'workable values are ' + (Math.floor(groups) * mb) + ' or ' + (Math.ceil(groups) * mb) + ' slices.');
    } else if (head < 0) {
      v.set('crit', '<b>Over budget by ' + Math.round(-head) + ' ms.</b> ' + Math.round(groups) + ' groups &times; '
        + per.toFixed(1) + ' ms needs ' + Math.round(minTR) + ' ms, and you asked for ' + tgt + ' ms. The scanner will '
        + 'refuse this. Cut slices, raise the multiband factor, or accept a longer TR.');
    } else if (cov < WHOLE_BRAIN_FH) {
      v.set('warn', '<b>Fits the TR, but clips the brain.</b> ' + cov.toFixed(0) + ' mm of coverage leaves out inferior '
        + 'cerebellum — and cerebellar lobules VI and VIIb are on the V3 region list. Whole brain wants about 144 mm.');
    } else {
      v.set('ok', '<b>Buildable.</b> ' + Math.round(minTR) + ' ms minimum against a ' + tgt + ' ms TR, with '
        + cov.toFixed(0) + ' mm of whole-brain coverage and ' + Math.round(head) + ' ms of slack.');
    }
  }

  calc();
}
