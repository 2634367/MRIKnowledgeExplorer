/* Geometric distortion explorer.
 *
 *   displacement (pixels) = off-resonance (Hz) / BW_phase (Hz per pixel)
 *
 * Because the phase-encode bandwidth in EPI is ~100x smaller than the readout
 * bandwidth, off-resonance near air-tissue boundaries displaces tissue by
 * centimetres. Shortening the echo train (more in-plane SENSE) is the only
 * lever available.
 */
import { el } from '../util.js';
import { PROTOS, ORDER } from '../constants.js';
import { widget, slider, presets, bars, setBar, verdict } from './base.js';

export function mount(host) {
  const body = widget(host, 'Geometric distortion explorer', 'live',
    'Off-resonance is indistinguishable from a position change, so tissue is <strong>displaced</strong> along the '
    + 'phase-encode axis by <code>&Delta;f / BW_phase</code> pixels. Near sinuses and ear canals, 100&ndash;300 Hz is '
    + 'routine — drag the slider there and watch the base protocol pass a centimetre.');

  const g = el('div', 'ctrls');
  body.appendChild(g);
  const df = slider(g, 'Off-resonance', 0, 300, 5, 100, ' Hz');

  presets(body, [
    { label: 'shimmed / mid-brain', v: 15 },
    { label: 'typical cortex', v: 60 },
    { label: 'near sinus', v: 180 },
    { label: 'worst case', hot: true, v: 300 }
  ], it => { df.set(it.v); calc(); });

  const rows = bars(body, ORDER.map(k => ({ key: k, label: PROTOS[k].nm })));
  const v = verdict(body);

  function calc() {
    const d = df.get();
    const mm = {};
    let max = 0;
    ORDER.forEach(k => {
      mm[k] = (d / PROTOS[k].bwp) * PROTOS[k].vp;
      if (mm[k] > max) max = mm[k];
    });
    ORDER.forEach(k => {
      setBar(rows[k], max ? mm[k] / max : 0, mm[k].toFixed(1) + ' mm',
        mm[k] > 10 ? 'crit' : mm[k] > 5 ? 'warn' : '');
      rows[k].row.classList.toggle('is-sel', k === 'v3');
    });

    if (d === 0) {
      v.set('', 'At perfect resonance nothing moves. Shimming — flattening B0 with dedicated correction coils (Part 7) — '
        + 'is what buys you the left end of this slider.');
    } else if (mm.base > 10) {
      v.set('crit', '<b>' + mm.base.toFixed(1) + ' mm of displacement</b> in the base protocol, which is '
        + (mm.base / PROTOS.v3.vox).toFixed(1) + ' V3 voxels of error. This is why V3 Table 1 calls the '
        + 'reverse-phase-encode pair &ldquo;required, not optional&rdquo; rather than a nice-to-have.');
    } else {
      v.set('warn', 'Base protocol at <b>' + mm.base.toFixed(1) + ' mm</b>, MVPA at ' + mm.mvpa.toFixed(1)
        + ' mm. MVPA wins here because SENSE 2.0 gives it the shortest echo train — the one place that column is '
        + 'genuinely best in class.');
    }
  }

  df.input.addEventListener('input', calc);
  calc();
}
