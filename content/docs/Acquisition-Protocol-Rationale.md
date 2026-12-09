# Acquisition Protocol Rationale

**Inner-speech decoding · Philips Ingenia Cx 3.0T · WSU NEC**

> **New to any of this?** Every term, parameter, and equation below is built from first principles in the companion document
> `MRI-Concepts-Explainer.md`, which assumes no MRI background. Abbreviations used here: **TR** repetition time · **TE** echo time ·
> **TI** inversion time · **MB** multiband · **SENSE** sensitivity encoding · **EPI** echo planar imaging · **FFE/TSE/TFE** Philips
> gradient-echo / spin-echo / prepared-gradient-echo families · **SPIR** spectral presaturation with inversion recovery (fat
> suppression) · **WFS** water-fat shift · **FH** feet–head axis · **SNR / tSNR** image / temporal signal-to-noise ratio ·
> **SAR** specific absorption rate (RF heating) · **PNS** peripheral nerve stimulation · **SBRef** single-band reference ·
> **BBR** boundary-based registration · **GLM** general linear model · **MVPA** multi-voxel pattern analysis · **FWHM** full width
> at half maximum · **MNI** Montreal Neurological Institute template space · **MRIQC** MRI quality-control software.


A tradeoff analysis of the eleven exam-card JSON files in this directory: what each scan buys, what it costs, and why every value that differs between them differs.

---

## Provenance key

Not every number in these cards has the same standing. Each is tagged throughout:

| Tag | Meaning |
|---|---|
| **[V]** | **Verbatim** from a strategy document. Not my choice — change the document, not the card. |
| **[D]** | **Derived.** Forced by physics or internal consistency given the [V] values. No discretion. |
| **[E]** | **Estimated.** Analytic model calibrated against the base card. Replace with console readout. |
| **[S]** | **Site default.** Plausible and standard, but not from your documents. Verify against your ExamCard. |

`fMRI-Base-Parameters.json` is the only file here that is a real console export. Everything else is constructed. The whole INFO PAGE block and every `Min. TR/TE` row in the constructed cards is **[E]**.

---

## The model everything rests on

Three relationships govern every functional card. All three were calibrated against the base card, which is why the constructed cards are mutually consistent rather than independently plausible.

**1. The TR budget.**

```
min TR  =  n_groups × ( SPIR + spoil  +  TE  +  ½ · echo_train )
n_groups = n_slices / MB_factor
echo_train = EPI_factor × echo_spacing
```

Solving against the base card (23 groups, TE 36 ms, 55.56 ms echo train, Min TR 1749 ms) gives **SPIR + spoil = 12.27 ms** on this system. That one constant sets the achievable TR for every protocol below.

**2. Water–fat shift as the distortion proxy.**

```
echo_train (ms) = 1000 / BW_phase       WFS (pix) = f_wf / BW_phase
```

The base card's `24.102 / 18.0` implies **f_wf = 433.8 Hz**, which is 3.40 ppm at 127.74 MHz — the textbook 3T chemical shift. The card reproduces the physical constant, so the model is reading the hardware correctly.

**3. Relative SNR.**

```
SNR  ∝  voxel_volume × √(readout_sampling_time) × f(TR, flip) / (g · √R_total)
R_total = MB_factor × in-plane SENSE
```

---

## Functional protocols side by side

| | **Base** | **GLM** | **MVPA** | **V3** |
|---|---|---|---|---|
| Source | console export | V1/V2 Table 1 col. 1 | V1/V2 Table 1 col. 2 | V3 §3.6 + Table 1 |
| TR / TE (ms) | 2000 / 36 | 2000 / 36 **[V]** | 1000 / 32 **[V]** | 800 / 30 **[V]** |
| Flip angle | 90° | 90° | 60° **[V]** | 57° **[V]** |
| Voxel (mm) | 2.5 | 2.5 **[V]** | 2.0 **[V]** | 2.4 **[V]** |
| Voxel volume (mm³) | 15.5 | 15.5 | **8.0** | 13.8 |
| FOV / matrix | 228 / 92×91 | 228 / 92×91 | 220 / 110×110 **[D]** | 240 / 100×100 **[D]** |
| MB × SENSE = R | 2 × 1.0 = **2.0** | 2 × 1.5 = **3.0** **[V]** | 4 × 2.0 = **8.0** **[V]** | 6 × 1.6 = **9.6** **[V]** |
| Slices / FH (mm) | 46 / 115 | 58 / 145 **[D]** | **64 / 128** **[D]** | 60 / 144 **[D]** |
| Slice groups | 23 | 29 | 16 | 10 |
| EPI factor | 91 | 61 **[D]** | 55 **[D]** | 63 **[D]** |
| Echo train (ms) | 55.6 | 37.3 | 33.0 | 40.3 |
| WFS (pix) | 24.1 | 16.2 **[E]** | 14.3 **[E]** | 17.5 **[E]** |
| Distortion @ 100 Hz | 13.9 mm | 9.4 mm | **6.6 mm** | 9.7 mm |
| Min TR / headroom | 1749 / **251** | 1941 / **59** **[E]** | 972 / **28** **[E]** | 628 / **172** **[E]** |
| Rel. SNR | 1.00 | 0.74 **[E]** | **0.16** **[E]** | 0.25 **[E]** |
| Samples per 16 s | 8 | 8 | 16 | 20 |
| PNS | 93% | 95% **[E]** | **99%** **[E]** | 96% **[E]** |
| dyn / dummy | 173 / 4 | 712 / 6 **[D]** | 1424 / 12 **[V]** | 1900 / 16 **[V]** |
| Duration | 5:58 | 24:00 | 24:00 | 25:37 |

### The single most useful comparison in this table

**MVPA pays more SNR for spatial resolution than V3 pays for temporal resolution.**

MVPA runs a *slower* TR than V3 (1000 vs 800 ms) and a *lower* acceleration (R = 8.0 vs 9.6), yet lands at Rel. SNR 0.16 against V3's 0.25 — roughly a third less signal. The cause is voxel volume: 2.0 mm isotropic is 8.0 mm³ against 2.4 mm's 13.8 mm³, a 42% reduction, and SNR scales linearly with it. Voxel volume is the most expensive knob on the panel, and it is cubic in the linear dimension, so a 17% resolution gain costs 42% of the signal.

This is worth internalizing before anyone proposes "just go a bit finer."

---

## Why each value changes

### Flip angle tracks TR, and nothing else

| TR | Ernst angle (T1 = 1300 ms) | Card |
|---|---|---|
| 2000 ms | 77.6° | 90° |
| 1000 ms | 62.4° | 60° **[V]** |
| 800 ms | 57.3° | 57° **[V]** |
| 4000 ms (SBRef) | 87.4° | 90° **[D]** |

Faster TR leaves less time for longitudinal recovery, so the optimal excitation drops. V3's 57° is the Ernst angle for TR 800 to within half a degree, which is a good sign the documents were written by someone doing the arithmetic. The base and GLM cards sit at 90° rather than 78° because the SNR curve is nearly flat across that range and 90° is the conventional choice at TR 2 s.

### FOV is chosen to make the voxel land exactly

The specified voxel size and an integer matrix have to be mutually satisfiable:

- **V3** — 240 / 100 = 2.400 mm exactly. FOV 228 would give 2.375, and §3.9 defines the 32³ region boxes as 76.8 mm, which is 32 × 2.4. The reconstruction is left uninterpolated for the same reason.
- **MVPA** — 220 / 110 = 2.000 mm exactly.
- **GLM** — inherits the base card's 228 / 92, giving 2.478 mm. Harmless, because 4–6 mm smoothing follows.

### Slice count is constrained twice

Slices must be an integer multiple of the MB factor *and* fit the TR budget. `58 = 29 × 2`, `64 = 16 × 4`, `60 = 10 × 6`. The base card's 46 slices / 115 mm is partial coverage — it is a clinical protocol, not a whole-brain one, and is the wrong starting point for coverage.

### Dummy scans are a fixed 12 seconds of physics

Equilibration is a T1 approach to steady state and takes about the same wall-clock time regardless of TR, so the *count* scales inversely:

| | Base | GLM | MVPA | V3 |
|---|---|---|---|---|
| dummies | 4 | 6 **[D]** | 12 **[V]** | 16 **[V]** |
| = seconds | 8.0 | 12.0 | 12.0 | 12.8 |

V1 and V3 independently specify 12 s and 12.8 s. The base card's 8 s is short.

### Dynamics follow the task clock, not the sequence

Run length is set by the paradigm, so `dyn scans = task_duration / TR`:

- GLM and MVPA both run V1's 1424 s task portion (lead-in 12 s + 10 blocks × ~140 s + lead-out 12 s) → 712 and 1424 dynamics. Identical wall-clock, double the samples.
- V3 runs 1520 s → 1900 dynamics. Two runs × 1900 = 3800 volumes per session, matching V3's stated ~3750 (187,500 volumes ÷ 50 sessions).

---

## Per-protocol assessment

### `fMRI-Base-Parameters.json` — the existing scanner protocol

The only ground truth in this directory, and the calibration source for everything else.

**Buys** Highest SNR of any card here (the 1.00 reference). Generous 251 ms TR headroom. Lowest acceleration, so minimal g-factor noise and negligible slice leakage at MB 2.

**Costs** 115 mm FH is not whole-brain — it misses inferior cerebellum, which rules it out for a project whose region list includes cerebellar lobules VI and VIIb. Eight samples per 16 s response. 24.1-pixel WFS gives ~14 mm of distortion per 100 Hz of off-resonance, the worst of the four, because SENSE 1 leaves the echo train at full 91-line length.

**Use** Reference and sanity check. Not a study protocol.

---

### `fMRI-GLM-Parameters.json` — univariate localizer

**Buys** 0.74 relative SNR, second only to base, which is the entire point of a localizer: tSNR rather than temporal sampling is the limiting quantity for a mean-difference contrast. Whole-brain 145 mm coverage, matching V3's 144 mm so the localizer maps the same tissue the decoder sees. SENSE 1.5 cuts the echo train from 55.6 to 37.3 ms, dropping distortion by a third against base at modest SNR cost.

**Costs** 59 ms TR headroom is tighter than base's 251 ms — the extra 6 slice groups eat most of the slack. Eight samples per response, but that is irrelevant for a GLM. Recon stays interpolated to 96 (2.375 mm), which is fine here and only here.

**Tradeoff taken** SENSE 1.5 over SENSE 1. Costs ~26% SNR, buys a third less geometric distortion. For a localizer whose output is a coordinate map, distortion is the more damaging error — a mislocalized activation is worse than a noisier one.

**Note** The 4–6 mm FWHM smoothing and MNI-152 normalization from Table 1 are offline steps with no exam-card entry. They are not missing from the file.

---

### `fMRI-MVPA-Parameters.json` — pattern analysis

This is the most constrained card in the set, and the analysis surfaced two problems.

**Buys** The finest voxels here at 2.0 mm, and the lowest distortion at 6.6 mm per 100 Hz. Sixteen samples per response. For a searchlight or beta-map classifier, fine spatial structure is the informative quantity, and this column is honestly optimized for it.

**Costs**

> **It does not reach whole-brain coverage.** At TR 1000 / TE 32 / 2.0 mm / MB 4, each slice group costs ~60.8 ms, so 1000 ms buys 16 groups = 64 slices = **128 mm FH**. Reaching 144 mm needs 18 groups = 1094 ms, which overruns the TR. The card is set to 64 slices because writing 72 would produce an unbuildable protocol.

> **PNS lands at ~99% of the 1st-level limit.** 2.0 mm readout gradients plus 2× SENSE blips at `Gradient mode: maximum`. If the console refuses it, the fix is a longer echo spacing — raising WFS above 14.3 and giving back the distortion advantage — and there are only 28 ms of TR headroom to pay for it.

Rel. SNR 0.16 is the lowest of the four.

**Why V1 didn't actually use this column** V1's deployed protocol was 2.3 mm / SENSE 1.7, not Table 1's 2.0 / 2.0. Running the same budget at 2.3 mm gives 64 slices × 2.3 = **147 mm** in 963 ms — whole brain, comfortably. Table 1's MVPA column reads as a pattern-analysis-optimal reference point rather than a protocol anyone costed on this scanner, and V1's own text quietly routes around it.

---

### `fMRI-Time-Series-Parameters-V3.json` — the study protocol

**Buys** Twenty samples per 16 s response, which is the premise of Aim 2 and the thing no prior inner-speech study has had. Whole-brain 144 mm including cerebellum. Exact 2.4 mm reconstructed voxels, which the 32³ region tensors require. 172 ms of TR headroom — the most comfortable of the three constructed functional cards, so MB 6 at 60 slices is not marginal. In-plane 1.6 rather than 2.0 keeps distortion at 9.7 mm and limits g-factor amplification.

**Costs** R_total = 9.6 is the highest acceleration here, and slice leakage at MB 6 is the principal risk — a decoder is exactly the model that will exploit leaked signal without reporting it. Rel. SNR 0.25.

**How the risk is handled** Two independent gates, both already in the strategy: Prelim #3's split-slice reconstruction characterization with the TR 1000 / MB 4 fallback pre-specified, and L-05's control regions (early visual, posterior cingulate) monitored continuously — implausible accuracy from tissue that should carry nothing is a leakage signature.

**Open item** `Save raw data` is `no`. Prelim #3's split-slice analysis needs k-space, so the QC sessions need a raw-data-enabled variant of this card. Enabling it for all 50 collection sessions is not storable at 1900 dynamics per run.

---

### `fMRI-Survey-Parameters.json` — 3-plane localizer · 0:27 · **[S]**

**Buys** Geometry for planning every subsequent scan. Three orthogonal stacks in under 30 s.

**Costs** 10 mm slices, `Uniformity: no` — the survey precedes the sensitivity reference, so CLEAR is not available to it. Phase lines are cut to 102 (scan percentage 39.8%) purely to keep it short.

**Verify** Every value here is a site-typical default, not from your documents.

---

### `fMRI-SENSE-Reference-Parameters.json` — coil sensitivity · 0:24 · **[S]**

**Not named in V3's session order, and it should be.** MB SENSE 6, in-plane SENSE 1.6, and `Uniformity: CLEAR` all depend on it. Worth adding to line 250 explicitly — an omission a reviewer who reads MR protocols will catch.

**Buys** The sensitivity maps without which none of the accelerated scans reconstruct.

**Costs, and one that matters for Aim 3** The reference is acquired once per session, and any head motion *after* it degrades SENSE unfolding for every scan that follows. In a 50-session design whose central concern is quantifying session-to-session drift, the reference scan is a drift source that will not appear in the motion parameters — the unfolding error is spatially structured and looks like signal. Worth considering a mid-session re-reference, or at minimum logging reference-to-run elapsed time as a nuisance covariate.

---

### `fMRI-T2-FLAIR-Parameters.json` — sagittal safety scan · 2:16 · **[S]**

**Buys** Incidental-findings coverage. Sagittal orientation reads the midline and corpus callosum well.

**Costs** The highest specific absorption rate (SAR — the measure of how much radiofrequency energy is deposited in tissue as heat) of the session, at 62% of the local torso limit. That comes from the 180° refocusing pulses of the turbo-spin-echo readout, not from the EPI. And 2:16 × 50 sessions is **1.9 hours** of scanner time on a scan most safety protocols require only at intake.

**Recommendation** Move it to sessions 1, 11, 21, 31, 41, pairing it with the T1 you are already acquiring. See the session budget below.

---

### `fMRI-T1-Anatomical-Parameters.json` — 3D T1 turbo field echo (TFE) · 6:25

The only structural card where every stated parameter is **[V]** — V3 line 250 specifies TR/TE 6.67/2.99, TI 419.96, shot interval 3000, TFE factor 136, matrix 256→320, FOV 256, flip 8°, 203 slices at 1.0→0.8 mm.

**Buys** Everything downstream. The FreeSurfer parcellation, the 14 region bounding boxes, and the boundary-based registration (BBR) target all derive from this scan. 0.8 mm reconstructed.

**Costs** 6:25, and V3 acquires it only every tenth session, so the anatomy behind the parcellation ages across the six months. Acceptable — adult anatomy is stable at this timescale, and the per-session SBRef→T1 boundary-based registration is what actually absorbs positional drift.

**My assumption** V3 does not specify SENSE for this scan, and the duration follows directly from it. I used P 2 / S 1.5, giving 127 shots × 3.0 s = 6:25. Different factors move the duration substantially — at P 2 / S 1 it is 7:39.

**Worth considering** There is no T2w in the protocol. FreeSurfer's `-T2pial` refinement measurably improves pial surface placement, which matters when cortical parcels are being cropped to fixed bounding boxes. A 3D T2w VISTA adds ~5 min on the same every-tenth-session cadence.

---

### `fMRI-SBRef-Parameters.json` — single-band reference · 0:28

The motion-correction target for every volume and the BBR source for registration to the T1.

**Buys** Rel. SNR **1.138** — the highest of any card here, and higher than the base console export. Three things stack: MB off (R drops from 9.6 to 1.6), TR 4000 giving near-complete T1 recovery, and flip 90°. Distortion is *identical* to the functional data because FOV, matrix, echo train, WFS, and phase-encode direction all match — which is the entire requirement for a registration target.

**Why MB is off, deliberately** If the reference itself contained leaked signal, every volume would be motion-corrected to a contaminated target and the leakage would propagate into the training tensors invisibly. Turning MB off costs 28 seconds and removes that path entirely.

**Costs** TR 4000 / flip 90 gives more T1 weighting than the functional steady state, so this is not a "mean functional" surrogate — it is a registration target and should only be used as one. `MB Factor: 1` is retained as a row for schema comparability; a real console would hide it.

---

### `fMRI-FieldMap-RevPE-Parameters.json` — reverse-phase-encode · 0:28

Identical to the SBRef with `fat shift direction: A` instead of `P`. **The pair is this card plus the SBRef** — the SBRef is the forward-polarity member.

**Buys** Susceptibility distortion correction, which V3 Table 1 calls "required, not optional, at this acceleration." Acquired every session, so it absorbs session-to-session shim and positioning changes.

**Costs** Corrects the *static* field only. Breathing-related B0 fluctuation within a run is not addressed by a once-per-session pair, and at 2.4 mm with a 40 ms echo train that residual is not negligible. The respiratory belt V3 already records is the right covariate for it.

---

### `fMRI-Dummy-Parameters.json` — equilibration + tSNR QC · 0:52

**Not in V3.** V3 puts its 16 dummies *inside* each run. This is a standalone construction: V3 geometry, 60 dynamics, `dummy scans: 0`, TTL sync off.

**Buys** A per-session temporal-SNR estimate without burning task trials, feeding the MRIQC (MRI quality control) exclusion thresholds that §3.7 leaves as a `‹FILL›`. The first ~16 volumes are pre-steady-state by design; the remaining ~44 give the measurement. Also a natural place to verify the TTL scheme before a 25-minute run depends on it.

**Costs** 52 s × 50 sessions ≈ 43 minutes total. Genuinely optional — the alternative is computing tSNR from the in-run dummies, which are pre-steady-state and will read low and unstable.

---

## Session budget

Following V3's stated order at line 250:

| Scan | Duration |
|---|---|
| 3-plane survey | 0:27 |
| SENSE reference | 0:24 |
| sagittal T2-FLAIR | 2:16 |
| single-band reference | 0:28 |
| reverse-PE fieldmap | 0:28 |
| dummy / tSNR QC | 0:52 |
| instructions | 0:30 |
| slow run | 25:37 |
| break | 1:00 |
| dense run | 25:37 |
| **Routine session** | **57:38** |
| + 3D T1 (every 10th) | **64:03** |

§3.14 budgets "~50 sessions of ~55 min." The routine session is **2.5 minutes over**, and the T1 sessions are **9 minutes over**.

Moving the FLAIR to the T1 cadence (sessions 1, 11, 21, 31, 41) brings the routine session to **55:22** and the structural sessions to **64:03** — five long sessions rather than fifty slightly-long ones, which is much easier to schedule against a shared scanner. Dropping the standalone dummy as well gives **54:30**.

---

## What to do before scanning

1. **Build all three functional protocols on the console and export the real cards.** Every INFO PAGE value and every `Min. TR/TE` in the constructed files is modeled, not measured. This is Prelim #3's job for V3 regardless.
2. **Check PNS on the MVPA protocol first.** It is the one most likely to be refused, at ~99% of the 1st-level limit with 28 ms of TR headroom to trade.
3. **Confirm the SENSE factors for the T1.** They set the 6:25 duration and V3 does not specify them.
4. **Decide the FLAIR cadence.** Every session or every tenth — this is the difference between being over and under the session budget.
5. **Add the SENSE reference scan to V3 line 250.** It is required and currently unstated.
6. **Create a raw-data-enabled variant of the V3 card** for the Prelim #3 QC sessions only.

## Open questions for the documents

- **V3 §3.6** does not specify SENSE factors for the 3D T1, so its duration is unpinned.
- **V3 line 250** omits the coil sensitivity reference.
- **V1/V2 Table 1's MVPA column** does not reach whole-brain coverage on this scanner. If that column is ever revived, it needs a stated coverage figure or a move to 2.3 mm.
- **No T2w** for FreeSurfer pial refinement, in a design that crops cortical parcels to fixed bounding boxes.

---

## File index

| File | Scan | Duration | Standing |
|---|---|---|---|
| `fMRI-Base-Parameters.json` | existing TR 2 s EPI | 5:58 | console export |
| `fMRI-GLM-Parameters.json` | univariate localizer | 24:00 | constructed from V1/V2 |
| `fMRI-MVPA-Parameters.json` | pattern analysis | 24:00 | constructed from V1/V2 |
| `fMRI-Time-Series-Parameters-V3.json` | study protocol | 25:37 | constructed from V3 |
| `fMRI-Survey-Parameters.json` | 3-plane localizer | 0:27 | site default |
| `fMRI-SENSE-Reference-Parameters.json` | coil sensitivity | 0:24 | site default, unstated in V3 |
| `fMRI-T2-FLAIR-Parameters.json` | safety | 2:16 | site default |
| `fMRI-T1-Anatomical-Parameters.json` | 3D T1 TFE | 6:25 | verbatim from V3 |
| `fMRI-SBRef-Parameters.json` | single-band reference | 0:28 | derived from V3 |
| `fMRI-FieldMap-RevPE-Parameters.json` | reverse-PE pair | 0:28 | derived from V3 |
| `fMRI-Dummy-Parameters.json` | equilibration + QC | 0:52 | constructed, not in V3 |

The three EPI-family cards (SBRef, fieldmap, dummy) carry the V3 card's exact 136 rows, so they diff cleanly against it. The four structural cards share the schema shape but carry sequence-appropriate rows — `TFE factor` and `TI` on the T1, `TSE factor` on the FLAIR, no `EPI factor` on either. Forcing the EPI row set onto a TFE would produce meaningless entries.
