/* Ernst angle plot.
 *
 * A large flip extracts more signal now but leaves less magnetization for the
 * next excitation. With a short TR there is no time to recover, so the optimum
 * drops. Curve is the spoiled gradient-echo steady-state signal; the dashed
 * line marks the flip angle the selected card actually uses.
 *
 * SVG is built as a string with class attributes only, never inline colours,
 * so it re-themes with the rest of the page.
 */
import { el, steadySignal, ernstAngle } from '../util.js';
import { PROTOS, ORDER, T1_GRAY } from '../constants.js';
import { widget, slider, readout, setCell, presets, verdict, registerPlot } from './base.js';

export function mount(host) {
  const body = widget(host, 'Ernst angle', 'live',
    'A big flip extracts more signal now but leaves less magnetization for the next excitation. With a short TR there is '
    + 'no time to recover, so the optimum drops. The curve is the steady-state signal equation; the dashed line is the '
    + 'angle your card actually uses.');

  let card = 'v3';

  presets(body, ORDER.map(k => ({ label: PROTOS[k].nm, key: k })), it => {
    S.TR.set(PROTOS[it.key].TR);
    card = it.key;
    draw();
  });

  const g = el('div', 'ctrls');
  body.appendChild(g);
  const S = {
    TR: slider(g, 'TR', 300, 4000, 25, 800, ' ms'),
    T1: slider(g, 'Tissue T1', 700, 1800, 25, T1_GRAY, ' ms')
  };
  Object.keys(S).forEach(k => S[k].input.addEventListener('input', draw));

  const row = readout(body, [
    { k: 'Ernst angle', cls: 'hilite' }, { k: 'Card uses' }, { k: 'Signal at card angle' }
  ]);
  const holder = el('div');
  body.appendChild(holder);
  const v = verdict(body);

  function draw() {
    const TR = S.TR.get(), T1 = S.T1.get();
    const e = ernstAngle(TR, T1);
    const W = 640, H = 210, L = 40, R = 12, T = 12, B = 26;
    const pw = W - L - R, ph = H - T - B;
    const peak = steadySignal(TR, e, T1) || 1e-9;

    const pts = [];
    for (let i = 0; i <= 90; i++) {
      const s = steadySignal(TR, i, T1) / peak;
      pts.push([L + (i / 90) * pw, T + ph - s * ph]);
    }
    const path = pts.map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = path + ' L' + (L + pw) + ' ' + (T + ph) + ' L' + L + ' ' + (T + ph) + ' Z';
    const ex = L + (e / 90) * pw;
    const cf = PROTOS[card].flip;
    const cx = L + (cf / 90) * pw;
    const cs = steadySignal(TR, cf, T1) / peak;

    let s = '<svg class="plot" viewBox="0 0 ' + W + ' ' + H
      + '" role="img" aria-label="Steady-state signal versus flip angle. Ernst angle '
      + e.toFixed(1) + ' degrees; card uses ' + cf + ' degrees.">';
    for (let i = 0; i <= 4; i++) {
      const y = (T + ph - (i / 4) * ph).toFixed(1);
      s += '<line class="grid" x1="' + L + '" y1="' + y + '" x2="' + (L + pw) + '" y2="' + y + '"/>';
    }
    s += '<path class="area" d="' + area + '"/><path class="curve" d="' + path + '"/>';
    s += '<line class="axis" x1="' + L + '" y1="' + (T + ph) + '" x2="' + (L + pw) + '" y2="' + (T + ph) + '"/>';
    s += '<line class="axis" x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (T + ph) + '"/>';
    s += '<line class="cmark" x1="' + cx.toFixed(1) + '" y1="' + T + '" x2="' + cx.toFixed(1) + '" y2="' + (T + ph) + '"/>';
    s += '<circle class="dot" cx="' + ex.toFixed(1) + '" cy="' + T + '" r="3.5"/>';
    s += '<text class="lbl" x="' + (ex + 6).toFixed(1) + '" y="' + (T + 10) + '">Ernst ' + e.toFixed(1) + '&#176;</text>';
    s += '<text class="hot" x="' + (cx + 5).toFixed(1) + '" y="' + (T + ph - 6) + '">card ' + cf + '&#176;</text>';
    s += '<text x="' + L + '" y="' + (H - 10) + '">0&#176;</text>';
    s += '<text x="' + (L + pw / 2 - 14) + '" y="' + (H - 10) + '">45&#176;</text>';
    s += '<text x="' + (L + pw - 18) + '" y="' + (H - 10) + '">90&#176;</text>';
    s += '<text x="4" y="' + (T + 8) + '">peak</text><text x="8" y="' + (T + ph) + '">0</text>';
    s += '</svg>';
    holder.innerHTML = s;

    setCell(row, 'Ernst angle', e.toFixed(1) + '&#176;', 'hilite');
    setCell(row, 'Card uses', cf + '&#176; <small>(' + PROTOS[card].nm + ')</small>');
    setCell(row, 'Signal at card angle', (cs * 100).toFixed(1) + '<small>% of peak</small>', cs < 0.9 ? 'warn' : 'ok');

    const d = Math.abs(cf - e);
    if (d < 1.5) {
      v.set('ok', '<b>Dead on.</b> The ' + PROTOS[card].nm + ' card&rsquo;s ' + cf + '&#176; is the Ernst angle for TR '
        + TR + ' ms to within a degree — a good sign the protocol was written by someone doing the arithmetic.');
    } else if (cs > 0.97) {
      v.set('', '<b>' + d.toFixed(0) + '&#176; off optimum, and it barely matters.</b> The curve is nearly flat here — '
        + cf + '&#176; still delivers ' + (cs * 100).toFixed(1) + '% of peak signal. This is why the TR 2000 cards sit at '
        + 'the conventional 90&#176; rather than 78&#176;.');
    } else {
      v.set('warn', '<b>' + d.toFixed(0) + '&#176; off optimum, giving up ' + ((1 - cs) * 100).toFixed(0)
        + '% of available signal.</b> At this TR the curve has real curvature and the flip angle is worth getting right.');
    }
  }

  registerPlot(draw);
  draw();
}
