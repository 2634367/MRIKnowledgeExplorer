/* Physical constants and per-protocol figures.
 *
 * SPIR_SPOIL and F_WATER_FAT were *solved* from fMRI-Base-Parameters.json, the
 * only real console export in the set:
 *
 *   base card: 23 slice groups, TE 36 ms, 55.56 ms echo train, Min TR 1749 ms
 *   1749 / 23 = 76.04 ms per group = X + 36 + 55.56/2  ->  X = 12.27 ms
 *   24.102 px x 18.0 Hz = 433.8 Hz = 3.40 ppm at 127.74 MHz (textbook 3T value)
 *
 * That the second one reproduces a physical constant nobody fed in is the
 * reason the derived cards can be trusted as mutually consistent.
 */
export const SPIR_SPOIL = 12.27;    // ms, fat-suppression pulse + spoiler
export const F_WATER_FAT = 433.836; // Hz, fat-water resonance offset at 3T
export const T1_GRAY = 1300;        // ms, gray matter at 3T

export const PROTOS = {
  base: { nm: 'Base', TR: 2000, TE: 36, flip: 90, vp: 2.506, vox: 2.5, mb: 2, sense: 1.0,
          slices: 46, thk: 2.5, epi: 91, bwp: 18.0, minTR: 1749, snr: 1.00, pns: 93 },
  glm:  { nm: 'GLM',  TR: 2000, TE: 36, flip: 90, vp: 2.506, vox: 2.5, mb: 2, sense: 1.5,
          slices: 58, thk: 2.5, epi: 61, bwp: 26.8, minTR: 1941, snr: 0.743, pns: 95 },
  mvpa: { nm: 'MVPA', TR: 1000, TE: 32, flip: 60, vp: 2.0,   vox: 2.0, mb: 4, sense: 2.0,
          slices: 64, thk: 2.0, epi: 55, bwp: 30.3, minTR: 972, snr: 0.157, pns: 99 },
  v3:   { nm: 'V3',   TR: 800,  TE: 30, flip: 57, vp: 2.4,   vox: 2.4, mb: 6, sense: 1.6,
          slices: 60, thk: 2.4, epi: 63, bwp: 24.8, minTR: 628, snr: 0.246, pns: 96 }
};
export const ORDER = ['base', 'glm', 'mvpa', 'v3'];

/** g-factor implied by each card's published Rel. SNR, given the other terms. */
export const G_IMPLIED = { base: 1.057, glm: 1.161, mvpa: 1.327, v3: 1.207 };

/** Scan durations in seconds, from the eleven exam cards. */
export const SCANS = {
  survey: 27.0, ref: 24.4, flair: 135.9, sbref: 27.9, fmap: 27.9,
  dummy: 51.9, instr: 30, run: 1536.7, brk: 60, t1: 384.9
};

/** Whole-brain coverage including cerebellum, mm feet-head. */
export const WHOLE_BRAIN_FH = 140;
