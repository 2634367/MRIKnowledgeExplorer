/* Widget registry.
 *
 * To add a calculator: write widgets/<name>.js exporting mount(hostElement),
 * register it below, then add an anchor to WIDGETS in lib/content.py so the
 * markdown renderer emits a <div data-widget="<name>"> at the right point in
 * the prose. Nothing else needs touching.
 */
import * as trbudget from './trbudget.js';
import * as distortion from './distortion.js';
import * as snr from './snr.js';
import * as ernst from './ernst.js';
import * as session from './session.js';

export const REGISTRY = {
  trbudget: trbudget.mount,
  distortion: distortion.mount,
  snr: snr.mount,
  ernst: ernst.mount,
  session: session.mount
};

export function mountAll(root) {
  const found = [];
  Array.prototype.slice.call(root.querySelectorAll('[data-widget]')).forEach(host => {
    const name = host.dataset.widget;
    const fn = REGISTRY[name];
    if (!fn) {
      console.warn('unknown widget:', name, '- add it to widgets/index.js');
      return;
    }
    fn(host);
    found.push(name);
  });
  return found;
}
