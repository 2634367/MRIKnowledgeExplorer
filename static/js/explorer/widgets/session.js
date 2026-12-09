/* Session budget planner.
 *
 * Durations come from the eleven exam cards. Research Strategy V3 section 3.14
 * budgets ~55 min per session across 50 sessions; the routine session as
 * written comes in over that, and the every-session FLAIR is the soft target.
 */
import { el, mmss } from '../util.js';
import { SCANS } from '../constants.js';
import { widget, readout, setCell, verdict } from './base.js';

const TARGET = 55 * 60;

const OPTIONS = [
  { key: 'flair', label: 'Sagittal T2-FLAIR every session', on: true, secs: SCANS.flair },
  { key: 'dummy', label: 'Standalone dummy / tSNR QC run', on: true, secs: SCANS.dummy },
  { key: 't1', label: '3D T1 anatomical (every 10th session)', on: false, secs: SCANS.t1 },
  { key: 'two', label: 'Two functional runs (slow + dense)', on: true, secs: SCANS.run + SCANS.brk }
];

export function mount(host) {
  const body = widget(host, 'Session budget planner', 'live',
    'Durations are the ones on the eleven cards. &sect;3.14 budgets <strong>~55 min</strong> per session across 50 '
    + 'sessions — the routine session as written comes in over that, and the FLAIR is the soft target because most safety '
    + 'protocols only require it at intake.');

  const boxes = {};
  const list = el('div');
  list.style.cssText = 'display:grid;gap:.45rem;margin-bottom:1.1rem';
  OPTIONS.forEach(o => {
    const lab = el('label', 'toggle');
    lab.style.cssText = 'justify-content:flex-start;width:100%';
    const b = el('input');
    b.type = 'checkbox';
    b.checked = o.on;
    b.addEventListener('change', calc);
    lab.appendChild(b);
    lab.appendChild(document.createTextNode(o.label));
    const d = el('span', null, mmss(o.secs));
    d.style.cssText = 'margin-left:auto;color:var(--ink-3)';
    lab.appendChild(d);
    list.appendChild(lab);
    boxes[o.key] = b;
  });
  body.appendChild(list);

  const row = readout(body, [
    { k: 'Fixed overhead' }, { k: 'Functional' }, { k: 'Structural' },
    { k: 'Session total', cls: 'hilite' }, { k: 'vs 55 min' }
  ]);
  const v = verdict(body);

  function calc() {
    let fixed = SCANS.survey + SCANS.ref + SCANS.sbref + SCANS.fmap + SCANS.instr;
    if (boxes.dummy.checked) fixed += SCANS.dummy;
    const func = boxes.two.checked ? SCANS.run * 2 + SCANS.brk : SCANS.run;
    const struct = (boxes.flair.checked ? SCANS.flair : 0) + (boxes.t1.checked ? SCANS.t1 : 0);
    const total = fixed + func + struct;
    const over = total - TARGET;

    setCell(row, 'Fixed overhead', mmss(fixed));
    setCell(row, 'Functional', mmss(func));
    setCell(row, 'Structural', struct ? mmss(struct) : '&mdash;');
    setCell(row, 'Session total', mmss(total), 'hilite');
    setCell(row, 'vs 55 min', (over >= 0 ? '+' : '&minus;') + mmss(Math.abs(over)), over > 0 ? 'crit' : 'ok');

    if (over > 300) {
      v.set('crit', '<b>' + mmss(over) + ' over budget.</b> This is a structural session — five of these across the '
        + 'study is fine to schedule, fifty is not.');
    } else if (over > 0) {
      v.set('warn', '<b>' + mmss(over) + ' over budget.</b> Turning off the every-session FLAIR alone recovers '
        + mmss(SCANS.flair) + ', which brings a routine session inside 55 minutes. Over 50 sessions the every-session '
        + 'FLAIR costs 1.9 hours of scanner time.');
    } else {
      v.set('ok', '<b>Inside budget with ' + mmss(-over) + ' to spare.</b> That slack is worth keeping — '
        + 'repositioning, comfort checks, and a re-run when motion spoils a run all come out of it.');
    }
  }

  calc();
}
