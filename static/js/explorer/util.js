/* Small DOM + math helpers shared by every module. */

export function $(sel, root) { return (root || document).querySelector(sel); }
export function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

export function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Seconds -> "M:SS.s", matching the exam cards' duration format. */
export function mmss(s) {
  const m = Math.floor(s / 60);
  return m + ':' + (s % 60).toFixed(1).padStart(4, '0');
}

/** Flip angle maximising steady-state signal: arccos(e^(-TR/T1)), in degrees. */
export function ernstAngle(TR, T1) {
  return Math.acos(Math.exp(-TR / T1)) * 180 / Math.PI;
}

/** Spoiled gradient-echo steady-state signal, ignoring the e^(-TE/T2*) term. */
export function steadySignal(TR, deg, T1) {
  const a = deg * Math.PI / 180, E1 = Math.exp(-TR / T1);
  return Math.sin(a) * (1 - E1) / (1 - Math.cos(a) * E1);
}
