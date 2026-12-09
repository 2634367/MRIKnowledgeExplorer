/* Relative SNR explorer.
 *
 *   SNR  ~  voxel_volume x sqrt(sampling) x f(TR, flip) / (g x sqrt(R_total))
 *
 * Every term is shown separately so the dominant one is visible. The g-factor
 * is a slider rather than a formula because it depends on coil geometry and has
 * to be measured — it is the least certain number in the whole estimate. Each
 * preset loads the g value implied by that card's published Rel. SNR, so the
 * readout reproduces the card exactly.
 */
import { el, steadySignal, ernstAngle } from '../util.js';
import { PROTOS, ORDER, G_IMPLIED, T1_GRAY } from '../constants.js';
import { widget, slider, readout, setCell, presets, bars, setBar, verdict } from './base.js';

const VOL_BASE = 2.478 * 2.506 * 2.5;   // base card acquired voxel, mm^3
const R_BASE = 2;                        // base MB 2 x SENSE 1.0
const G_BASE = 1.05;

export function mount(host) {
  const body = widget(host, 'Relative SNR explorer', 'live',
    'Every term is shown separately so you can see which one dominates. The <strong>g-factor is a slider, not a '
    + 'formula</strong>, because it depends on coil geometry and has to be measured — it is the least certain number in '
    + 'the whole estimate. Each preset loads the g value <em>implied</em> by that card&rsquo;s published Rel. SNR, so the '
    + 'readout reproduces the card; move the slider to see how much rests on it. Note that MVPA needs a <em>higher</em> g '
    + 'than V3 despite less total acceleration — in-plane SENSE punishes conditioning harder than multiband. Drag voxel '
    + 'size and watch the volume term move as the <em>cube</em> of the change.');

  let selected = 'v3';

  presets(body, ORDER.map(k => ({ label: PROTOS[k].nm, key: k })), it => {
    const p = PROTOS[it.key];
    S.vox.set(p.vox); S.TR.set(p.TR); S.flip.set(p.flip);
    S.mb.set(p.mb); S.sense.set(p.sense); S.gf.set(G_IMPLIED[it.key]);
    selected = it.key;
    calc();
  });

  const g = el('div', 'ctrls');
  body.appendChild(g);
  const S = {
    vox: slider(g, 'Voxel (isotropic)', 1.5, 3.2, 0.05, 2.4, ' mm', v => v.toFixed(2)),
    TR: slider(g, 'TR', 400, 4000, 25, 800, ' ms'),
    flip: slider(g, 'Flip angle', 5, 90, 1, 57, '°'),
    mb: slider(g, 'Multiband', 1, 8, 1, 6, '×'),
    sense: slider(g, 'In-plane SENSE', 1.0, 2.5, 0.1, 1.6, '×', v => v.toFixed(1)),
    gf: slider(g, 'g-factor (measured)', 1.0, 1.6, 0.01, 1.21, '', v => v.toFixed(2))
  };
  Object.keys(S).forEach(k => S[k].input.addEventListener('input', calc));

  const row = readout(body, [
    { k: 'Voxel volume' }, { k: 'Volume term' }, { k: 'TR / flip term' },
    { k: 'R total' }, { k: 'root-R penalty' }, { k: 'g penalty' }, { k: 'Rel. SNR', cls: 'hilite' }
  ]);

  const cardBars = bars(body, ORDER.map(k => ({ key: k, label: PROTOS[k].nm + ' card' })));
  ORDER.forEach(k => setBar(cardBars[k], PROTOS[k].snr, PROTOS[k].snr.toFixed(3)));

  const v = verdict(body);
  const F_BASE = steadySignal(2000, 90, T1_GRAY);

  function calc() {
    const vx = S.vox.get(), TR = S.TR.get(), fa = S.flip.get();
    const mb = S.mb.get(), se = S.sense.get(), gf = S.gf.get();
    const vol = vx * vx * vx, R = mb * se;
    const tVol = vol / VOL_BASE;
    const tSig = steadySignal(TR, fa, T1_GRAY) / F_BASE;
    const tR = Math.sqrt(R_BASE / R);
    const tG = G_BASE / gf;
    const rel = tVol * tSig * tR * tG;

    setCell(row, 'Voxel volume', vol.toFixed(2) + ' <small>mm&sup3;</small>');
    setCell(row, 'Volume term', '×' + tVol.toFixed(3), tVol < 0.6 ? 'crit' : tVol < 0.9 ? 'warn' : '');
    setCell(row, 'TR / flip term', '×' + tSig.toFixed(3), tSig < 0.6 ? 'warn' : '');
    setCell(row, 'R total', R.toFixed(1) + '×');
    setCell(row, 'root-R penalty', '×' + tR.toFixed(3), tR < 0.55 ? 'crit' : tR < 0.75 ? 'warn' : '');
    setCell(row, 'g penalty', '×' + tG.toFixed(3), tG < 0.8 ? 'warn' : '');
    setCell(row, 'Rel. SNR', rel.toFixed(3), 'hilite');

    ORDER.forEach(k => cardBars[k].row.classList.toggle('is-sel', k === selected));

    const e = ernstAngle(TR, T1_GRAY);
    const notes = [];
    if (Math.abs(fa - e) > 8) {
      notes.push('Your flip angle is ' + Math.round(Math.abs(fa - e)) + '° off the Ernst angle for this TR ('
        + e.toFixed(1) + '°), which is costing signal for nothing.');
    }
    if (tVol < 0.6) {
      notes.push('The volume term is doing most of the damage: ' + vx.toFixed(2) + ' mm voxels hold '
        + Math.round((1 - tVol) * 100) + '% less tissue than the 2.5 mm baseline.');
    }
    if (R > 8) {
      notes.push('At R = ' + R.toFixed(1) + ' you are deep into the regime where the g-factor, not the sample count, '
        + 'is the real cost — and g is the number nobody has measured yet.');
    }
    v.set(rel < 0.2 ? 'warn' : '', '<b>Rel. SNR ' + rel.toFixed(3) + '</b> against the base card&rsquo;s 1.000. '
      + (notes.length ? notes.join(' ') : 'A comparatively gentle configuration.'));
  }

  calc();
}
