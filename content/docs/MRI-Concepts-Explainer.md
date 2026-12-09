# MRI Concepts: A Ground-Up Explainer

**Companion to `Acquisition-Protocol-Rationale.md`**

This assumes you know nothing about MRI. It builds from the physics up to every term in the rationale document and the exam cards, using your actual numbers as the worked examples.

**Reading paths.** Parts 1–4 are the foundation and everything else depends on them. If you only want to understand the tradeoffs, read Parts 1–4, then 6 (acceleration) and 7 (distortion) — those two are where all the hard choices in your protocol live. Part 12 walks the rationale doc's three equations line by line. Part 13 is an A–Z lookup.

---

### How terms work here

**Every abbreviation is spelled out the first time it appears in the body, and again in the glossary (Part 13).** Where a term has to
show up before the part that properly explains it, the part number is named in parentheses so you can jump ahead. Nothing below assumes
you already know an acronym — if you find one that isn't expanded, that's a defect in this document, not in your background.

The table below is a fast lookup for landing mid-document. It only expands the letters; Part 13 gives the actual definitions.

| | | |
|---|---|---|
| **AC–PC** anterior commissure–posterior commissure | **aCompCor** anatomical component correction | **BBR** boundary-based registration |
| **BOLD** blood oxygenation level dependent | **BW** bandwidth | **CAIPIRINHA** controlled aliasing in parallel imaging |
| **CSF** cerebrospinal fluid | **dB/dt** rate of magnetic field change | **DOF** degrees of freedom |
| **DVARS** derivative of RMS variance over voxels | **EPI** echo planar imaging | **FD** framewise displacement |
| **FFE** fast field echo (Philips) | **FLAIR** fluid attenuated inversion recovery | **fMRI** functional magnetic resonance imaging |
| **FOV** field of view | **FSL** FMRIB Software Library | **FWHM** full width at half maximum |
| **GLM** general linear model | **GM** gray matter | **GRE** gradient recalled echo |
| **HRF** hemodynamic response function | **IEC** International Electrotechnical Commission | **IR** inversion recovery |
| **MB** multiband | **MNI** Montreal Neurological Institute (template space) | **MPRAGE** magnetization-prepared rapid gradient echo |
| **MPS** measurement / phase / slice axes | **MRIQC** MRI quality control (software) | **MS** multi-slice |
| **MVPA** multi-voxel pattern analysis | **NSA** number of signal averages | **PNS** peripheral nerve stimulation |
| **ppm** parts per million | **RF** radiofrequency | **SAR** specific absorption rate |
| **SBRef** single-band reference | **SED** specific energy dose | **SENSE** sensitivity encoding (Philips) |
| **SMS** simultaneous multi-slice | **SNR** signal-to-noise ratio | **SPIR** spectral presaturation with inversion recovery |
| **SVM** support vector machine | **T1 / T2 / T2\*** tissue relaxation time constants | **TE** echo time |
| **TFE** turbo field echo (Philips) | **TI** inversion time | **TR** repetition time |
| **TSE** turbo spin echo (Philips) | **tSNR** temporal signal-to-noise ratio | **TTL** transistor–transistor logic |
| **WFS** water-fat shift | **WM** white matter | |

---

## Contents

1. [How an MRI makes a picture](#part-1--how-an-mri-makes-a-picture)
2. [The timing parameters: TR, TE, TI, flip angle](#part-2--the-timing-parameters)
3. [From signal to image: FOV, matrix, voxels](#part-3--from-signal-to-image)
4. [How fast you can read: bandwidth, echo trains, EPI](#part-4--how-fast-you-can-read)
5. [Sequence families: FFE, TSE, TFE, IR, EPI](#part-5--sequence-families)
6. [Acceleration: SENSE, multiband, and what they cost](#part-6--acceleration)
7. [Distortion, dropout, fat, and how they're fought](#part-7--distortion-dropout-and-fat)
8. [fMRI specifically: BOLD, dynamics, tSNR](#part-8--fmri-specifically)
9. [Safety and hardware limits: SAR, PNS, noise](#part-9--safety-and-hardware-limits)
10. [The hardware: coils, shims, transmit](#part-10--the-hardware)
11. [After the scanner: preprocessing and analysis](#part-11--after-the-scanner)
12. [The three equations, line by line](#part-12--the-three-equations-line-by-line)
13. [A–Z glossary](#part-13--az-glossary)

---

## Part 1 — How an MRI makes a picture

### The magnet and the spins

Your body is mostly water, and every water molecule has two hydrogen nuclei. A hydrogen nucleus is a single proton, and a proton behaves like a tiny spinning magnet.

Normally these point in random directions and cancel out. Put the body in a strong magnetic field — **B₀**, the always-on field of the scanner — and a very slight majority line up with it. Your scanner is **3.0 Tesla**, about 60,000 times Earth's field. That slight majority is the entire signal source for every image you will ever acquire. It is a tiny effect, which is why MRI needs big magnets and long scans.

The aligned protons don't sit still. They **precess** — wobble around the field direction like a spinning top — at a frequency set precisely by the field strength:

```
f = γ · B₀        γ/2π = 42.577 MHz per Tesla for hydrogen
```

At 3.0T that's **127.7 MHz**. This is the **Larmor frequency**, and it is the number the whole machine is tuned to. Remember it; it comes back in Part 7.

- **Nucleus: 1H** on your cards means you're imaging hydrogen. Other nuclei (²³Na, ³¹P) are possible and vastly harder.

### Tipping them over

To get a signal you knock the magnetization sideways. You broadcast a radio pulse at exactly 127.7 MHz — the **RF pulse** — and the protons absorb it and tip away from B₀.

How far they tip is the **flip angle**, in degrees. A 90° pulse tips the magnetization fully into the transverse plane. Once sideways, it precesses, and a rotating magnetic field induces a current in a nearby receive coil. **That current is the MR signal.** Everything else is bookkeeping about where it came from.

### Two clocks start running

The moment you stop the RF pulse, two independent processes begin, and essentially all image contrast comes from their difference between tissues.

**T1 — longitudinal recovery.** The magnetization climbs back into alignment with B₀, exponentially, with time constant **T1**. This is the tissue re-arming itself for the next excitation. At 3T, roughly:

| Tissue | T1 |
|---|---|
| White matter | ~850 ms |
| Gray matter | ~1300 ms |
| CSF *(cerebrospinal fluid — the clear liquid in the ventricles and around the brain)* | ~4000 ms |

**T2 and T2\* — transverse decay.** Meanwhile the sideways magnetization is falling apart. Individual protons precess at slightly different rates, drift out of phase with each other, and their contributions cancel. Two flavors:

- **T2** — dephasing from protons interacting with each other. Random, irreversible.
- **T2\*** — T2 *plus* dephasing caused by the magnetic field not being perfectly uniform. Always faster than T2.

```
1/T2*  =  1/T2  +  1/T2'      (T2' = the field-inhomogeneity part)
```

Gray matter T2* at 3T is roughly **40–50 ms**. **T2\* is the one that matters for you.** BOLD — the blood-oxygenation signal that fMRI actually measures, built up properly in Part 8 — is entirely a T2* effect. It is also why your TE is 30 ms rather than 100.

### Locating the signal in space

The coil picks up one summed signal from everything at once. To turn that into an image you need to know where each contribution came from. This is done with **gradients**: three extra electromagnets that add a *linear ramp* to B₀ along X, Y, or Z.

Because precession frequency depends on field strength, a gradient makes position and frequency the same thing. Three tricks follow:

**1. Slice selection.** Turn on a gradient along the slice axis, and now each slice sits at a different frequency. Broadcast an RF pulse containing only a narrow band of frequencies, and only one slice is excited. Narrower band, thinner slice.

**2. Frequency encoding (readout).** During signal collection, turn on a gradient across the slice. Positions along that axis now sing at different frequencies simultaneously, and a Fourier transform separates them. This axis is **M** — measurement, or readout, or frequency-encode. All the same thing.

**3. Phase encoding.** For the remaining axis you pulse a gradient *before* reading out. It leaves behind a position-dependent phase offset. Repeat with a different gradient strength each time, and after many repetitions you can untangle the second dimension. This axis is **P** — phase encode. The third axis is **S** — slice.

**MPS** on your cards is that triple. `ACQ voxel MPS (mm): 2.40 / 2.40 / 2.40` reads measurement / phase / slice.

### k-space

Each phase-encode step fills one line of a grid called **k-space**. k-space is not a picture — it's the spatial-frequency description of the picture, and the image is its Fourier transform.

What matters practically:

- **The center of k-space (k0)** holds low spatial frequencies: overall brightness and contrast. Almost all the signal energy lives here.
- **The edges** hold high spatial frequencies: edges and fine detail.
- **How wide** you sample k-space sets resolution. **How finely** you sample it sets field of view.

Two card entries follow directly:

- **`Time to k0`** — when, within a dynamic, the center of k-space gets sampled. That's the moment the image's contrast is effectively "timestamped." On your V3 card it's 0.396 s.
- **`profile order: linear`** — the order in which k-space lines are filled. Linear walks straight through; other orders put k0 early to capture a specific contrast moment.

---

## Part 2 — The timing parameters

### TR — repetition time

**TR is how often you re-excite the same piece of tissue**, in milliseconds. It is the metronome of the whole sequence.

For fMRI, TR is also **how often you get a complete brain volume**, which makes it your temporal sampling rate. This is the single most consequential number in your project:

| Protocol | TR | Samples in a 16 s response |
|---|---|---|
| Base | 2000 ms | 8 |
| GLM | 2000 ms | 8 |
| MVPA | 1000 ms | 16 |
| V3 | 800 ms | 20 |

*GLM* and *MVPA* here are just the names of two of your exam cards, after the analysis styles they were built to serve — the general linear model and multi-voxel pattern analysis, both explained in Part 11. For now treat them as labels.

TR also controls how much T1 recovery happens between excitations, which is why it drives contrast and signal-to-noise ratio (**SNR** — how much real signal you have relative to random noise) — see the Ernst angle below.

### TE — echo time

**TE is the delay between exciting the tissue and reading the signal**, in milliseconds. During that delay, T2* decay is eating the signal.

Long TE means more decay, so tissues with different T2* diverge more — you get T2*-weighted contrast at the cost of raw signal. Short TE preserves signal but flattens the contrast.

For BOLD, contrast is maximized when **TE ≈ T2\*** of the tissue. Gray matter T2* at 3T is ~40–50 ms, so a naive choice is TE 40. Your V3 protocol uses **30 ms**, and Table 1 gives the reason: near air-tissue boundaries — sinuses, ear canals — the field is distorted, T2* collapses, and the signal is gone before TE arrives. That is **signal dropout**, and it hits inferior frontal and anterior temporal cortex especially hard. Those are exactly your target regions. Shortening TE to 30 sacrifices some contrast in well-behaved tissue to keep any signal at all in the regions you care about.

The trend across your cards — 36 → 32 → 30 ms — is partly this and partly that faster TRs cannot afford a long TE (Part 12).

### TI — inversion time

Some sequences start with a 180° pulse that **inverts** the magnetization. It then recovers through zero on its way back. If you excite at exactly the moment a particular tissue passes through zero, that tissue contributes nothing — it's **nulled**.

**TI** is the wait between the inversion and the excitation, and it selects which tissue gets nulled:

- Your safety scan is a **FLAIR** — **fl**uid **a**ttenuated **i**nversion **r**ecovery — and it uses **TI 2800 ms**, which is the moment cerebrospinal fluid passes through zero on its way back. CSF is normally the brightest thing in a T2-weighted brain image, and that glare hides anything sitting in the tissue immediately around the ventricles. Null the CSF and those lesions become visible. That is why a FLAIR is the standard scan for catching incidental findings, and why yours exists purely as a safety scan.
- Your **3D T1** uses **TI 419.96 ms**, chosen not to null anything but to maximize the contrast between gray matter and white matter. That contrast is what makes it a good input to FreeSurfer, the software that reconstructs cortical surfaces (Part 11).

### Flip angle and the Ernst angle

How far the RF pulse tips the magnetization. There's a real optimum, and it depends on TR.

A big flip angle extracts more signal per excitation but leaves less magnetization behind, so the tissue is more depleted next time. A small flip angle takes less but keeps the reservoir full. With a short TR there isn't time to recover, so small angles win. The optimum is the **Ernst angle**:

```
α_Ernst = arccos( e^(−TR/T1) )
```

At T1 = 1300 ms (gray matter):

| TR | Ernst angle | Your card |
|---|---|---|
| 2000 ms | 77.6° | 90° |
| 1000 ms | 62.4° | 60° |
| 800 ms | 57.3° | **57°** |
| 4000 ms | 87.4° | 90° |

V3's 57° is the Ernst angle to within half a degree. The 90° on the TR 2000 cards is a mild departure — the SNR curve is nearly flat from 78° to 90°, and 90° is conventional at that TR.

The full steady-state signal equation, if you want it:

```
S  ∝  sin α · (1 − E₁) / (1 − cos α · E₁) · e^(−TE/T2*)      where E₁ = e^(−TR/T1)
```

That's the `f(TR, flip)` term in the relative-SNR formula.

### NSA — number of signal averages

How many times each k-space line is measured and averaged. Averaging N times raises SNR by **√N** and multiplies scan time by N. All your functional cards use NSA 1 — time is far too precious. The FLAIR uses NSA 2.

---

## Part 3 — From signal to image

### FOV, matrix, and voxel size

Three numbers, of which any two determine the third:

```
voxel size = FOV / matrix
```

- **FOV** (field of view) — the physical extent imaged, in mm. Must cover the head or the parts outside fold back in (Part 6).
- **Matrix** — how many samples across that extent.
- **Voxel** — volume pixel, the 3D box each number represents.

Your cards:

| | FOV | Matrix | Voxel |
|---|---|---|---|
| Base | 228 | 92 × 91 | 2.478 × 2.506 × 2.5 |
| MVPA | 220 | 110 × 110 | 2.0 exactly |
| V3 | 240 | 100 × 100 | 2.4 exactly |

This is why the rationale doc says **FOV is chosen to make the voxel land exactly**. You want 2.4 mm and an integer matrix, so you pick FOV 240 and matrix 100. FOV 228 would have given 2.375 mm, and V3's analysis defines region boxes as 32 × 2.4 = 76.8 mm.

**Isotropic** means equal in all three dimensions. `2.4 mm isotropic` = a 2.4 mm cube.

**Why voxel size dominates SNR.** Signal comes from the protons inside the voxel, so signal ∝ volume. Volume is the *cube* of the linear dimension:

| Voxel | Volume | Relative |
|---|---|---|
| 2.5 mm | 15.6 mm³ | 1.00 |
| 2.4 mm | 13.8 mm³ | 0.89 |
| 2.0 mm | 8.0 mm³ | **0.51** |

Going from 2.4 to 2.0 mm — a 17% resolution improvement — costs **42% of your signal**. This is the single most important intuition in the whole rationale doc, and it's why the MVPA protocol has a third less SNR than V3 despite running a slower TR.

### Slices, gaps, thickness, coverage

2D imaging acquires a stack of slices. **Slice thickness** is each slice's depth; **slice gap** is dead space between them. Your protocols all use gap 0 — contiguous coverage, since you can't afford to miss tissue.

**Coverage** = slices × (thickness + gap). Your cards:

| | Slices | Thickness | Coverage (FH) |
|---|---|---|---|
| Base | 46 | 2.5 | 115 mm |
| GLM | 58 | 2.5 | 145 mm |
| MVPA | 64 | 2.0 | 128 mm |
| V3 | 60 | 2.4 | 144 mm |

A whole adult brain including cerebellum needs roughly 140–150 mm. The base card's 115 mm is partial coverage — it's a clinical protocol and would clip inferior cerebellum, which your region list needs.

**`Min. slice gap (mm): -0`** is a Philips quirk meaning contiguous or minutely overlapping. Not a real setting.

### Anatomical axes

- **RL** — right–left
- **AP** — anterior–posterior (front–back)
- **FH** — feet–head (up–down)

**Slice orientation** names the plane: **transverse** (= axial, horizontal slices), **sagittal** (side-to-side), **coronal** (front-to-back). Your functional scans are transverse; the FLAIR is sagittal.

**AC–PC** is the line from the anterior commissure to the posterior commissure, two small midline landmarks. Aligning slices to AC–PC is the neuroimaging convention and makes scans comparable across sessions and subjects.

### Scan percentage and reconstruction matrix

**Scan percentage** is the phase matrix as a fraction of the readout matrix. Your base card's 98.913% is 91/92 — acquiring slightly fewer phase lines to save time, at the cost of slightly coarser resolution in that direction. Your MVPA and V3 cards are at 100%.

**Reconstruction matrix** is what the image is *interpolated to* after acquisition. The base card acquires 92 and reconstructs to 96, so the stated recon voxel is 2.375 mm rather than 2.478 mm. **This adds no information** — it's smooth upsampling.

For a GLM followed by 4–6 mm smoothing, harmless. For V3 it's actively unwanted, which is why the recon matrix equals the acquired matrix there: the analysis crops 32³ boxes assuming true 2.4 mm voxels, and interpolated data would silently break that.

### Stacks and packages

- **Stack** — an independently positioned group of slices. Your functional scans use 1. Your 3-plane survey uses 3, one per orientation.
- **Package** — a Philips subdivision of slices within a TR. If all slices can't fit in one TR they're split into packages acquired in successive TRs. `Packages: 1` means everything fits, which is what you want for fMRI — multiple packages would mean your "volume" isn't a single snapshot.
- **REST slabs** — REgional SATuration bands, extra RF-saturated regions placed outside the FOV to kill signal that would otherwise fold in. Yours are all 0.

---

## Part 4 — How fast you can read

This part is where your protocol's hardest constraints come from.

### Bandwidth

**Receiver bandwidth** is how fast you digitize the signal, expressed as Hz per pixel. Higher bandwidth = shorter readout = faster, but each sample collects less signal, so SNR drops as √(sampling time).

Two separate bandwidths matter and they differ by a factor of ~100:

- **`BW in EPI freq. dir.`** — the readout direction. (EPI is echo planar imaging, the readout scheme two headings below.) Your V3 card: **2271 Hz per pixel**.
- **`Act. WFS (pix) / BW (Hz)`** — WFS is *water-fat shift*, the distortion yardstick built up in Part 7. The second number is the *phase* direction bandwidth. V3: **24.8 Hz per pixel**.

That enormous asymmetry is the defining property of EPI and the source of all its distortion (Part 7).

### Echoes, echo spacing, echo trains

After one excitation you can collect more than one line of k-space, if you can refocus the signal fast enough.

- **Echo spacing** — time between successive k-space lines within one excitation. On V3 it's ~0.64 ms.
- **Echo train** — the whole run of them. Duration = echo spacing × number of echoes.
- **Shot** — one excitation and everything read out after it.
- **Single-shot** — the *entire* image from one excitation. All your functional scans are single-shot.
- **Multishot** — several excitations, each filling part of k-space. Your FLAIR and T1 are multishot.

The train-length counters are named per sequence family:

| Card entry | Sequence | Meaning |
|---|---|---|
| **EPI factor** | EPI | gradient-echo lines per shot |
| **TSE factor** | Turbo Spin Echo | spin-echo lines per shot |
| **TFE factor** | Turbo Field Echo | gradient-echo lines per shot in a prepared 3D scan |

These are the same idea with different physics behind each echo.

**The key relationship**, and it appears everywhere in the rationale doc:

```
echo train duration (ms)  =  1000 / BW_phase (Hz)
```

V3: 1000 / 24.8 = **40.3 ms**. Base: 1000 / 18.0 = **55.6 ms**.

### EPI — echo planar imaging

Echo Planar Imaging fills all of k-space after a single excitation. The readout gradient oscillates back and forth as fast as the hardware allows, and small **blip** gradients between reversals step to the next k-space line. The trajectory snakes through the whole grid in one continuous sweep, typically 30–60 ms.

**What it buys.** A whole brain slice in ~40 ms, and therefore a whole brain in under a second. There is no other practical way to do fMRI.

**What it costs.** Three things, and every one of them shows up in your protocol:

1. **Distortion.** The phase-encode direction has ~25 Hz per pixel of bandwidth against the readout's ~2300. Anything that shifts the resonant frequency displaces the image enormously along the phase axis. Part 7.
2. **Dropout.** The train takes tens of ms, during which T2* decay is running. Where T2* is short, the later parts of the train have nothing left.
3. **Extreme gradient demand.** Slamming gradients back and forth at ~1500 times a second is what pushes your peripheral nerve stimulation (PNS) figures to 93–99% of the regulatory limit — the twitching a subject can actually feel, covered in Part 9 — and what makes the scanner loud.

### Halfscan (partial Fourier)

k-space is approximately conjugate-symmetric, so in principle you can acquire ~60% and mathematically synthesize the rest. This shortens the echo train and lets you reach a shorter TE.

Cost: less real data means lower SNR, plus blurring and ringing artifacts. Your functional cards all have `Halfscan: no` — you want honest data. Your 3D T1 uses factor 0.8 in the slice direction, where it saves several minutes for a modest penalty.

### Startup echoes and shot interval

- **Startup echoes** — a few discarded echoes at the beginning of a train while the signal settles into its steady pattern.
- **Shot interval** — for prepared multishot sequences, the time between successive preparation pulses. Your T1 uses 3000 ms: invert, wait TI 419.96 ms, read 136 gradient echoes, wait out the rest of the 3 s for T1 recovery, repeat. Total duration = shots × shot interval.

---

## Part 5 — Sequence families

A **pulse sequence** is the recipe: which RF pulses, which gradients, in what order, with what timing. Philips names them idiosyncratically. Translations:

### FFE — Fast Field Echo (= gradient echo, GRE)

The simplest family. Excite, let gradients refocus the signal into an echo, read it out. No 180° refocusing pulse, which means:

- **Sensitive to T2\***, not T2 — the field-inhomogeneity dephasing is *not* undone. This is a bug for anatomy and **the entire point for BOLD**.
- **Low SAR** — specific absorption rate, the measure of radiofrequency heating deposited in tissue (Part 9) — because refocusing with gradients costs no RF energy at all.
- **Fast**, because no extra pulses.

`Scan mode: MS, technique: FFE, Fast Imaging mode: EPI` on your functional cards = a multi-slice gradient echo read out with an EPI train. That's the standard BOLD sequence worldwide.

### TSE — Turbo Spin Echo (= FSE)

Excite once, then apply a series of 180° **refocusing** pulses. Each one reverses the field-inhomogeneity dephasing, producing a clean **spin echo** whose contrast depends on T2 rather than T2*.

- **Sharp and undistorted** — refocusing removes exactly the effect that wrecks EPI.
- **High SAR** — 180° pulses are energetically expensive. This is why your FLAIR carries the highest SAR of the session (62% local torso) despite being a short scan.

Your **T2-FLAIR** is a TSE with an inversion prepulse: `technique: IR`, `Fast Imaging mode: TSE`, `TSE factor: 35`.

**`refocusing control: yes / angle 120°`** — using 120° instead of a true 180° cuts SAR substantially with modest signal loss. A standard compromise.

### TFE — Turbo Field Echo (Philips; the same idea other vendors call MPRAGE or FSPGR)

A fast gradient-echo train preceded by a magnetization-preparation pulse — usually an inversion. The prep sets up strong T1 contrast; the fast train reads it out before it fades.

Your **3D T1** is this: `Scan mode: 3D, technique: TFE`, TFE factor 136, shot interval 3000 ms, TI 419.96 ms, flip 8°. Elsewhere this sequence is called MPRAGE (magnetization-prepared rapid gradient echo) or FSPGR; it is the standard structural scan for brain morphometry, and it is what FreeSurfer expects to be handed.

### IR — Inversion Recovery

Not a standalone family so much as a prefix. A 180° inversion before the main sequence, with TI chosen to null a tissue (Part 2). Both your FLAIR and your T1 use it, for opposite purposes.

### MS vs 3D

- **MS (multi-slice)** — excite and read one slice at a time. Fast, motion-tolerant, but slices can't be very thin and SNR per voxel is lower. All your functional scans.
- **3D** — excite a whole slab, phase-encode in *two* directions. Better SNR, genuinely thin isotropic slices, but longer and more motion-sensitive. Your T1 and your sensitivity-encoding (SENSE) reference scan, both of which Part 6 explains.

`S reduction (FH): 1.5` on the T1 card exists only because 3D has a second phase-encode axis to accelerate.

### bFFE, mDIXON, and others on your cards

- **`mDIXON: no`** — a fat/water separation method using multiple echoes. An alternative to SPIR, the fat-suppression technique your cards actually use (Part 7); not used here.
- **`Diffusion mode: no`** — diffusion-weighted imaging, for white-matter tractography. Not part of this protocol.
- **`Arterial Spin labeling: no`** — a perfusion method that magnetically labels arterial blood. An alternative to BOLD, not used.
- **`Keyhole: no`** — a dynamic-imaging trick that updates only the center of k-space between frames.

---

## Part 6 — Acceleration

Acquisition time is essentially proportional to the number of phase-encode steps. Acceleration means acquiring fewer and reconstructing the rest. Two independent mechanisms, and your protocols use both at once.

### Fold-over: the problem acceleration creates

If the FOV is smaller than the object, tissue outside it doesn't vanish — it **folds over** and appears on the opposite side of the image. This happens only along the **phase-encode** direction.

- **`fold-over direction: AP`** — the phase-encode axis, and where aliasing appears.
- **`Fold-over suppression: no`** — a Philips option (oversampling) to prevent it. Off, because SENSE handles it.

Now: skipping every other phase-encode line is mathematically identical to halving the FOV. So undersampling *deliberately* creates fold-over — and parallel imaging is the machinery for undoing it.

### SENSE — in-plane parallel imaging

**SEN**sitivity **E**ncoding. Your head coil has 32 separate receive elements, each seeing the head from a different position with a different spatial sensitivity profile.

Skip lines by a factor **R**, and each pixel in the folded image is a sum of R true locations. But you have 32 coils, each weighting those locations differently. With known sensitivity maps you have 32 equations and R unknowns — solve per pixel and unfold.

- **`Acceleration: SENSE`**, **`P reduction (AP): 1.6`** — factor 1.6 along the phase axis.
- **The sensitivity maps come from the reference scan.** This is what `fMRI-SENSE-Reference-Parameters.json` is for, and why nothing accelerated can run without it.

**What it costs.**

*Fewer samples.* SNR drops by **√R**.

*The g-factor.* The unfolding is a linear system, and how well-conditioned it is depends on how *different* the coil sensitivities are at the folded locations. Where they're similar the system is nearly singular and noise is amplified. The **geometry factor g ≥ 1** measures this per pixel:

```
SNR_accelerated  =  SNR_full  /  ( g · √R )
```

g is worst in the **center of the brain**, where all coil elements are far away and similar. It rises steeply with R — which is precisely why your V3 protocol chose in-plane 1.6 rather than the 2.0 that Table 1's MVPA column specifies. Between 1.6 and 2.0 the g-factor penalty starts to bite disproportionately.

**What it also buys, and this matters for EPI.** Fewer phase lines means a *shorter echo train*, which means **less distortion and less dropout**. Your GLM card's SENSE 1.5 cuts the train from 55.6 to 37.3 ms and drops distortion by a third. For EPI, in-plane SENSE is as much a distortion tool as a speed tool.

### Multiband / MB SENSE — simultaneous multi-slice

A completely different trick. Instead of skipping k-space lines, excite **several slices at once** with a composite RF pulse containing multiple frequency bands, then separate them using the same coil-sensitivity mathematics — but along the slice axis.

- **`MB SENSE: yes`**, **`MB Factor: 6`** — six slices simultaneously.
- **Slice groups** = slices ÷ MB factor. V3: 60 ÷ 6 = **10**. This is the number that enters the TR budget, and it's why MB is the *only* way to reach TR 800 ms at whole-brain 2.4 mm.

**Why MB is cheaper than SENSE.** You aren't discarding k-space samples — every slice is fully sampled. So there is **no √R penalty**, only a g-factor penalty. That's why MB 6 is tolerable where in-plane SENSE 6 would be unthinkable.

**`MB Shift`** — the CAIPIRINHA trick (Controlled Aliasing In Parallel Imaging Results IN Higher Acceleration — a deliberately tortured acronym, also written blipped-CAIPI). Extra gradient blips shift the simultaneously-excited slices relative to each other in the image, making them more distinguishable to the unfolding and lowering the g-factor. `default` lets the scanner choose.

### Slice leakage — the risk that shapes your whole protocol

MB separation is never perfect. Residual signal from slice A appears faintly in slice B. This is **slice leakage**, and it worsens with MB factor.

For clinical imaging it's a cosmetic nuisance. **For you it's a validity threat**, and the rationale doc says why: a decoder is precisely the kind of model that will find and exploit leaked signal, achieve high accuracy, and report nothing unusual. You'd conclude a region carries inner-speech information when it's actually reading a copy of another slice.

This is why V3 gates MB 6 behind Prelim #3's split-slice characterization, keeps a TR 1000 / MB 4 fallback pre-specified, and carries two deliberately uninformative control regions whose accuracy acts as a live leakage alarm.

It's also why your single-band reference — the **SBRef**, covered fully in Part 8 — **has multiband off entirely**. Every volume gets motion-corrected to that reference, so leakage in the reference would propagate into every training tensor invisibly. Twenty-eight seconds buys the removal of that path.

### Total acceleration

```
R_total  =  MB factor  ×  in-plane SENSE
```

| Protocol | MB | In-plane | R_total |
|---|---|---|---|
| Base | 2 | 1.0 | 2.0 |
| GLM | 2 | 1.5 | 3.0 |
| MVPA | 4 | 2.0 | 8.0 |
| V3 | 6 | 1.6 | 9.6 |

### CLEAR and uniformity

**`Uniformity: CLEAR`** — Constant LEvel AppeaRance. Surface coils see nearby tissue much more strongly than deep tissue, so raw images are bright at the edges and dim in the middle. CLEAR divides out the sensitivity profile using the same reference scan. Cosmetic for viewing, but it also affects any intensity-based downstream step.

Your survey and SENSE reference have `Uniformity: no` — the survey runs before the reference exists, and the reference *is* the measurement.

---

## Part 7 — Distortion, dropout, and fat

### Susceptibility

Different materials distort a magnetic field placed across them by different amounts — their **magnetic susceptibility**. Air and tissue differ substantially, so wherever they meet — sinuses, ear canals, the skull base — B₀ is locally warped. Off-resonance of **100–300 Hz** is routine near those boundaries.

Two consequences, and they are different problems:

**Dropout** — the warped field accelerates T2* decay locally. By TE the signal is simply gone. No amount of post-processing recovers it; the only defenses are a shorter TE and good shimming.

**Geometric distortion** — off-resonance is indistinguishable from a position change, so tissue gets *displaced* in the image. How far depends on the bandwidth in that direction:

```
displacement (pixels)  =  off-resonance (Hz)  /  BW_phase (Hz per pixel)
```

Because the phase-direction bandwidth in EPI is tiny, this is enormous. At 100 Hz off-resonance:

| Protocol | BW_phase | Shift | In mm |
|---|---|---|---|
| Base | 18.0 Hz | 5.6 px | **13.9 mm** |
| GLM | 26.8 Hz | 3.7 px | 9.4 mm |
| MVPA | 30.3 Hz | 3.3 px | **6.6 mm** |
| V3 | 24.8 Hz | 4.0 px | 9.7 mm |

Over a centimeter of geometric error in your baseline protocol. This is why V3 Table 1 calls distortion correction "required, not optional."

The lever is echo train duration: shorter train → higher phase bandwidth → less distortion. Shortening the train is what in-plane SENSE does.

### Water-fat shift (WFS)

Fat's protons sit in a different chemical environment than water's, so they precess at a slightly different frequency — the **chemical shift**, about **3.4 parts per million (ppm)** of the resonant frequency. At 127.7 MHz that's:

```
3.4 × 10⁻⁶ × 127.7 MHz  =  434 Hz
```

Fat is permanently 434 Hz off-resonance, so it is permanently displaced. **`Water-fat shift (pixels)`** is that displacement.

In EPI it is spectacular. Base card: **24.1 pixels × 2.506 mm = 60 mm** of fat displacement. Six centimetres. Fat from the scalp lands in the middle of the brain.

Two things follow:

**1. WFS is the universal distortion yardstick.** Fat's off-resonance is a fixed known constant, so quoting displacement in fat-pixels is a clean way to express how distortion-prone a protocol is. Lower WFS = shorter echo train = less distortion of everything, not just fat. It's why WFS appears in every comparison table in the rationale doc.

**2. Fat suppression is mandatory.** Which brings us to:

### SPIR — fat suppression

**S**pectral **P**resaturation with **I**nversion **R**ecovery. Before each excitation, broadcast a frequency-selective RF pulse tuned to fat's 434-Hz-offset resonance. Fat absorbs it; water doesn't. Follow with a spoiler to scramble the excited fat magnetization, then run the real excitation. Fat contributes essentially nothing.

Your card entries:

- **`Fat suppression: SPIR`**, **`strength: strong`** — a larger saturation flip angle, more complete suppression, more SAR.
- **`frequency offset: user defined / 175 Hz`** — fine-tuning the pulse's center frequency. The default is 220 Hz; your site uses 175. Worth asking your physicist why, since it was presumably empirically optimized.

**SPIR costs time, and this is load-bearing.** It runs once per slice group, before every excitation. The rationale doc's calibration recovered **SPIR + spoil = 12.27 ms** on your system. With V3's 10 slice groups that's 123 ms of every 800 ms TR — 15% of your scan time is spent suppressing fat. It's the largest single fixed cost in the TR budget after TE itself.

### Spoiling

A **spoiler** (or crusher) gradient is a strong pulse that deliberately dephases whatever transverse magnetization is left, so it can't contribute unwanted signal to the next excitation. Without it, leftover coherences produce banding and contrast artifacts.

"Spoiled gradient echo" is the standard BOLD sequence. Spoiling is why the signal equation in Part 2 has the form it does.

### Shimming

**Shim coils** are extra electromagnets that apply corrective fields to flatten B₀ over a chosen region. Better shim = less off-resonance = less dropout and less distortion.

- **`Shim: PB-volume`** — Pencil Beam volume shimming, optimizing over the planned imaging box rather than the whole head. Right choice when you care about the brain and not the neck.
- **`ShimAlign: no`** — whether to reuse a previous scan's shim.
- **`RF Shims: adaptive`** — a different thing entirely, see Part 10.

### Fieldmaps and the reverse-phase-encode pair

Since distortion displaces tissue by a known function of the field, measuring the field lets you unwarp it. The elegant method:

Acquire the same image **twice with opposite phase-encode polarity**. Distortion reverses sign — where one image stretches, the other compresses. The true undistorted geometry and the underlying field are jointly recoverable. This is what `topup` does — a tool in FSL, the FMRIB Software Library and one of the standard neuroimaging toolkits — and it is also known as the "blip-up/blip-down" method.

On Philips you flip polarity by changing **`fat shift direction`** from `P` to `A`. That single row is the entire difference between `fMRI-SBRef-Parameters.json` and `fMRI-FieldMap-RevPE-Parameters.json`.

**Limitation worth knowing.** A once-per-session pair corrects the *static* field. Breathing shifts B₀ by a few Hz continuously as the chest moves, and that dynamic component is uncorrected. It's why the respiratory belt V3 already records is the right covariate for the residual.

---

## Part 8 — fMRI specifically

### BOLD

**B**lood **O**xygenation **L**evel **D**ependent. The chain:

1. Neurons in a region become more active.
2. Local blood flow increases to supply them — and **overshoots** the actual oxygen consumption.
3. So the local blood becomes *more* oxygenated than at rest.
4. Deoxyhemoglobin is **paramagnetic**; oxyhemoglobin is not. Less deoxyHb means a more uniform local field.
5. A more uniform field means **less T2\* dephasing**, so signal on a T2*-weighted image **increases**.

You are not measuring neural activity. You are measuring a blood-flow overshoot that follows it, filtered through magnetic susceptibility. The effect is **1–5% of baseline signal** at 3T, which is why tSNR and voxel volume matter so much.

### The hemodynamic response function

Because it's a vascular process, BOLD is slow and smeared. A brief neural event produces a response that **peaks 5–6 seconds later** and takes **15–20 seconds** to resolve, often with a post-peak undershoot. That's the **HRF**.

This is the central fact of your project. The HRF is why:

- Your input tensors span **−2 s to +14 s** relative to cue onset — the full response including undershoot.
- Sampling rate matters. At TR 2000 you get 8 samples of that window; at TR 800 you get 20. The standard approach collapses all of them into one number per trial, and V3's thesis is that the other 19 carry information about onset, rise, shape, and relative timing across regions.
- Your closed-loop latency budget is ~8–9 s and is dominated by hemodynamics, not computation. No faster model or faster scanner recovers that.

### Dynamics, dummies, steady state

- **Dynamic** (Philips) = **volume** = one complete brain image. `dyn scans: 1900` = 1900 whole-brain volumes.
- **`Dyn. scan time`** = time per volume = TR for a single-echo whole-brain EPI.

**Dummy scans.** The first few excitations after the sequence starts are not in equilibrium — the tissue is fully relaxed, so the first volume is far brighter than the rest, and the signal decays over several TRs into a **steady state**. Those volumes are unusable and would wreck any temporal model. So you acquire and discard them.

Equilibration takes a roughly fixed **~12 seconds of wall clock** regardless of TR, so the *count* scales inversely:

| | dummies | × TR | = seconds |
|---|---|---|---|
| Base | 4 | 2.0 | 8.0 |
| GLM | 6 | 2.0 | 12.0 |
| MVPA | 12 | 1.0 | 12.0 |
| V3 | 16 | 0.8 | 12.8 |

**`Preparation phases: full`** is a related but distinct thing — RF cycles run before the first recorded volume, internal to the sequence.

**`dyn stabilization: enhanced`** — a Philips correction for slow signal drift across a long dynamic series. Valuable over 25 minutes.

### tSNR

**Temporal SNR** = mean signal over time ÷ standard deviation over time, per voxel. Not the same as image SNR.

Image SNR is about a single picture. tSNR is about *stability across the series*, and it's the quantity that determines whether you can detect a 2% BOLD change. It includes physiological noise — cardiac pulsation, breathing, vascular motion — which does **not** average away with more signal. Past a certain image SNR, tSNR saturates because physiology dominates.

This is why Prelim #3 measures tSNR maps and per-region tSNR rather than image SNR, and why the standalone dummy card exists to produce a per-session estimate.

### Slice timing

In multi-slice 2D, slices within one TR are acquired at different moments — with MB 6 and TR 800, ten groups spread across 800 ms. So "the volume at time t" is a fiction; different slices are up to 800 ms apart.

**Slice-timing correction** interpolates each slice's time series to a common reference time. It matters more at long TR, and it matters more when the analysis cares about response *shape* — which yours does, acutely.

**`Temporal slice spacing: default`** controls the within-TR ordering.

### The TTL trigger and synchronization

**`synch. ext. device: yes`** — the scanner emits a 5 V **TTL** pulse (transistor–transistor logic, the ordinary digital-electronics convention where a voltage step means "now") that the stimulus computer receives, locking task onset to a known volume. V3 triggers immediately after the sixteenth dummy.

Timing fidelity matters more in your design than most, because with overlapping trials in the dense regime, any label-to-volume misalignment propagates directly into training targets. That's why leakage test L-09 hashes the timing manifest against the scanner's TTL log every session.

**`Manual start: yes`** — the operator starts the scan rather than it chaining automatically.

### Single-band reference

With MB on, every acquired slice is a *separated* slice — an estimate produced by unfolding. A **single-band reference** is the same geometry with MB off, so each slice is directly measured. It serves as:

- the motion-correction target for every volume,
- the source image for boundary-based registration to the T1,
- and a leakage-free anchor.

Its SNR is dramatically better (1.138 vs V3's 0.246) because R drops from 9.6 to 1.6 and TR 4000 allows near-complete T1 recovery.

---

## Part 9 — Safety and hardware limits

Four independent limits, each with its own regulator, and any one can block a protocol.

### SAR — RF heating

**Specific Absorption Rate**, watts per kilogram. RF pulses deposit energy in tissue as heat. Regulated by IEC 60601-2-33 — a standard from the International Electrotechnical Commission — with two operating modes: **normal** (routine) and **first level** (requires operator acknowledgment).

- **`Whole body SAR / level: < 0.8 W/kg / normal`** — average over the whole body, in normal mode.
- **`Local torso SAR: < 34 %`** — worst-case local deposition as a percentage of limit. Local always binds before whole-body.
- **`SED: < 1.2 kJ/kg`** — Specific Energy Dose, SAR integrated over the whole scan. Limits cumulative heating.
- **`Coil Power`** — transmit power as a fraction of amplifier capacity.
- **`SAR mode: high`** — permits operating up to first-level limits.

SAR scales with **flip angle squared** and with pulses per second. Two things follow:

- Your **FLAIR** has the session's highest SAR (62%) despite being short, because TSE refocusing pulses are 120–180° and there are 35 per shot.
- Your **T1** has almost none (8%), because flip 8° deposits 1/126 the energy of a 90° pulse.

### PNS — peripheral nerve stimulation

Rapidly changing magnetic fields induce electric currents in conductive tissue. Change them fast enough and you stimulate peripheral nerves — the subject feels twitching or tingling, usually in the shoulders or back. Uncomfortable, not dangerous, but a hard regulatory limit.

- **`dB/dt: 121.6 T/s`** — rate of field change, proportional to gradient slew rate.
- **`PNS / level: 96 % / 1st level`** — percentage of the applicable limit.
- **`PNS mode: high`** — allows first-level operation.
- **`Gradient mode: maximum`** — full gradient performance, maximum PNS.

**PNS is driven by gradients, SAR by RF.** They're independent, and EPI is a PNS-heavy sequence because the readout gradient reverses ~1500 times per second.

This is why your MVPA card's **99%** is the binding constraint the rationale doc flags: 2.0 mm voxels need stronger readout gradients, SENSE 2.0 needs larger blips, and there are only 28 ms of TR headroom to trade if the console refuses it.

### Acoustic noise

Gradient coils sit in a 3T field and carry large switched currents. Lorentz forces make them physically vibrate — that's the noise. Directly tied to gradient amplitude and switching rate, so the loudest sequences are the EPI ones.

- **`Sound Pressure Level (dB)`** — Philips reports this relative to a reference, not as an absolute dBA.
- **`SoftTone mode: no`** — a Philips option that softens gradient waveforms to reduce noise at the cost of speed. Off, because you can't spare the time.

Your protocol's mitigation is hardware: Peltor X1 27 dB headphones with MRI-compatible audio.

### B1+rms

The time-averaged root-mean-square of the transmit RF field, in microtesla. Distinct from SAR — this is the metric **implant manufacturers use** in their MR-conditional labeling ("safe up to 2.0 µT B1+rms"). If a participant has any implant, this is the number to check against its documentation.

---

## Part 10 — The hardware

### Coils

- **`Q-Body`** — the large transmit/receive coil built into the bore. Transmits the RF for most sequences and can receive when nothing better is available.
- **`dS-Head1-32ch, dS-Head2-32ch`** — the dStream digital 32-channel head coil, in two halves. These *receive only*. Thirty-two independent elements is what makes MB 6 × SENSE 1.6 possible at all; parallel imaging capability scales with element count and geometric diversity.
- **`Posterior`** — the table-embedded posterior array.
- **`(8)None`** — eight unpopulated connector positions.

### Multi-transmit and RF shimming

At 3T the RF wavelength in tissue is comparable to head size, so the transmit field is **not uniform** — you get bright and dark patches ("dielectric shading"), worse at higher field.

- **`Multi-transmit: yes`** — the scanner drives two independent transmit channels with separately controlled amplitude and phase, letting it shape a more uniform field.
- **`RF Shims: adaptive`** — the shim settings are optimized per subject rather than fixed.
- **`B1 mode: default`** — the transmit optimization strategy.

Note that **RF shimming (B1, transmit uniformity) and B0 shimming (Part 7, field homogeneity) are entirely different systems** that unfortunately share a word.

### Geometry planning

- **`PlanAlign: no`** — Philips's automatic geometry planning, which detects anatomy from a reference scan and positions slices consistently. Your cards leave it off; the rationale doc notes that for a 50-session drift-sensitive study, `yes` is worth considering, since it removes operator variability from session-to-session positioning.
- **`Slice scan order: default`** — the order slices are acquired within a TR.

### Reconstruction and output

- **`Reconstruction mode: real time`** — images appear as acquired rather than after the scan. Required for your Aim 3 closed-loop pipeline.
- **`Save raw data: no`** — whether k-space is retained. Needed for split-slice leakage analysis (Prelim #3) but unstorable at 1900 dynamics × 50 sessions.
- **`Images: M, (3)no`** — reconstruct **M**agnitude only; the other three types (Real, Imaginary, Phase) are off. Magnitude is standard for fMRI, though phase data is used by some advanced denoising methods.
- **`Recon compression: No`**, **`Image filter: system default`**, **`Uniformity correction: no`** — post-reconstruction processing, all left minimal, which is right when you're going to do your own preprocessing.
- **`Geometry correction: default`** — corrects known gradient nonlinearity (the gradient field isn't perfectly linear at the edges of the bore).
- **`EPI geometry correction: no`** — the scanner's *own* distortion correction. Off deliberately, because you're doing it offline from the reverse-PE pair with full control.
- **`Extended Function. Opt.: 51`** — an internal Philips option code. Not a tunable parameter.

---

## Part 11 — After the scanner

### The preprocessing chain

V3 specifies one pipeline with no variants:

1. **Brain extraction** — strip skull, scalp, and neck.
2. **Motion correction** — register every volume to the session's single-band reference with a **rigid-body six-degrees-of-freedom (6-DOF)** transform: three translations and three rotations. The head is a rigid object, so no scaling or shearing is allowed.
3. **Slice-timing correction** — interpolate slices to a common time (Part 8).
4. **Susceptibility distortion correction** — unwarp using the reverse-PE pair (Part 7).
5. **Boundary-based registration (BBR)** — align the session reference to the participant's T1. BBR works by locating the white-matter surface in the T1 and then finding the EPI alignment that maximizes intensity contrast across that surface. Far more robust for EPI-to-structural than intensity-similarity methods.

Then a set of deliberate omissions, each load-bearing:

- **No spatial smoothing.** Smoothing convolves with a Gaussian, conventionally described by its **FWHM** (full width at half maximum) in mm. It raises SNR and satisfies the statistical assumptions a GLM needs — and it destroys exactly the fine spatial pattern V3's convolutional tokenizer exists to read. Your GLM card gets 4–6 mm; V3 gets none.
- **Native subject space.** No warping to a template. **MNI-152** is the standard template that makes group comparison possible; V3 is single-subject, so template alignment would cost precision for a comparability it doesn't need.
- **Minimal temporal filtering.** Only a per-run linear detrend, computed causally where the analysis is causal.

**Percent signal change** — BOLD is a relative measure with no absolute units, so each voxel is expressed as a percentage deviation from its own baseline. V3 uses the run's lead-in period as that baseline.

### FreeSurfer and parcellation

**FreeSurfer** reconstructs cortical surfaces from a T1 and labels them against standard atlases. This is what your 3D T1 feeds.

- **Desikan–Killiany** and **Destrieux** — cortical parcellation atlases, coarse and fine respectively.
- **`aseg`** — FreeSurfer's subcortical segmentation.
- **Parcellation** — dividing the brain into named anatomical regions.

Your 14 regions are defined this way in the participant's own anatomy, then cropped to fixed 32³ boxes — which is why the reconstructed voxel size has to be exactly 2.4 mm.

### GLM

The **general linear model**, the standard fMRI analysis for thirty years.

```
Y  =  Xβ  +  ε
```

Y is a voxel's time series. **X** is the **design matrix** — one column per condition, each holding the expected BOLD response, built by convolving the event timings with a canonical HRF. **β** is the fitted amplitude per condition. A **contrast** is a weighted combination of βs (e.g. `yes − no`), tested with a t or F statistic and thresholded across the brain.

**What it answers:** does the *mean* response differ between conditions, voxel by voxel.

**Its constraint on design:** the design matrix must be well-conditioned, meaning the regressors must not be too correlated. That requires long jittered inter-trial intervals. **This is the constraint V3 removes**, and removing it is what buys the dense regime and 2.4× the trials from identical scanner hours.

### MVPA

**Multi-Voxel Pattern Analysis.** Instead of testing each voxel separately, treat the *pattern* across many voxels as a feature vector and train a classifier on it.

- Typically: estimate one **beta map** per trial (a GLM per trial), then feed those to a support vector machine (SVM) or a similar classifier.
- **Searchlight** — slide a small sphere across the brain, running the classifier inside it at each position, producing a map of local decodability.

**What it answers:** is information about the condition *present* in the local pattern — a strictly stronger question than "does the mean differ."

**What it still discards:** the time dimension. Collapsing a trial to one beta map integrates away the response shape, which is precisely what V3 argues is the unused signal.

### Why V3 abandons both

The rationale is stated in V3 §3.1: the **estimand** is different. A GLM contrast asks whether the mean differs. A searchlight asks whether a fixed linear reduction of a beta map differs. Neither is the question a communication device needs, which is: *given this single trial's 4D signal, what did the person think, and how confident should I be?*

Both also collapse the time axis before classification — and at TR 800, twenty samples per trial become one.

### Terms from the analysis side

- **tSNR** — Part 8.
- **MRIQC** — an automated quality-control tool producing standardized image-quality metrics per run.
- **Framewise displacement (FD)** — a scalar summary of how much the head moved between consecutive volumes.
- **DVARS** — the rate of signal change across the whole brain between consecutive volumes; spikes flag artifacts.
- **aCompCor** — a denoising method extracting principal components from white matter and CSF, where there should be no task signal, as nuisance regressors.
- **Conformal prediction** — a distribution-free method for producing calibrated confidence sets with a guaranteed error rate. What V3 uses to turn a classifier into a channel with a promise attached.

---

## Part 12 — The three equations, line by line

### 1. The TR budget

```
min TR  =  n_groups × ( SPIR + spoil  +  TE  +  ½ · echo_train )
```

**Reading it.** Each slice group needs a fixed sequence of events, and the groups happen one after another inside one TR.

Per group:
- **SPIR + spoil** — the fat suppression pulse and its spoiler (Part 7). Fixed hardware cost, **12.27 ms** on your system.
- **TE** — excite, then wait TE for the echo to form (Part 2).
- **½ · echo_train** — TE is defined as the moment the *center* of k-space is sampled, and in single-shot EPI without halfscan that's the middle of the train. So half the train has already happened by TE; the other half still has to be read out.

Times the number of groups: `n_slices / MB_factor`.

**Worked for V3:**
```
12.27 + 30 + (40.32 / 2)  =  62.43 ms per group
62.43 × 10 groups         =  624 ms
```
Against TR 800 → 176 ms of headroom. MB 6 at 60 slices is comfortable.

**Worked for MVPA at full whole-brain coverage:**
```
12.27 + 32 + (33.00 / 2)  =  60.77 ms per group
60.77 × 18 groups         =  1094 ms
```
Against TR 1000 → **over budget**. That single line is why the MVPA card is set to 64 slices / 128 mm instead of 72 / 144 mm.

**Where 12.27 came from.** Solved from the base card, the one real console export:
```
Min TR 1749 ms ÷ 23 groups  =  76.04 ms per group
76.04  =  X + 36 + (55.56 / 2)  =  X + 63.78
X      =  12.27 ms
```

### 2. Water-fat shift and the echo train

```
echo train duration (ms)  =  1000 / BW_phase (Hz)
WFS (pixels)              =  f_wf / BW_phase
```

**Reading it.** Bandwidth per pixel in the phase direction is the inverse of the total time spent traversing that axis, which for single-shot EPI is the whole echo train. Longer train → narrower bandwidth → more displacement per Hz of off-resonance.

**The validation.** Solving the base card's `24.102 / 18.0` gives:
```
f_wf  =  24.102 × 18.0  =  433.8 Hz
```
And independently, from chemistry: 3.40 ppm × 127.74 MHz = **434.3 Hz**.

The card reproduces a physical constant that was never put into the model. That agreement is the reason the derived cards can be trusted as mutually consistent rather than merely individually plausible.

### 3. Relative SNR

```
SNR  ∝  voxel_volume × √(readout_sampling_time) × f(TR, flip)  /  ( g · √R_total )
```

Term by term:

- **voxel_volume** — linear. Cubic in the linear dimension, hence the 2.0 vs 2.4 mm result (Part 3).
- **√(readout_sampling_time)** — longer sampling per pixel collects more signal against the same noise. Square-root because noise is random.
- **f(TR, flip)** — the steady-state signal equation from Part 2. Captures how much magnetization is available given how often you're hitting it and how hard.
- **√R_total** — the parallel-imaging sample penalty (Part 6). Note that MB contributes to R_total here in the g-factor but *not* the √R term, since MB doesn't discard k-space samples; that's folded into the g estimate.
- **g** — the geometry factor, the ill-conditioning penalty (Part 6).

Everything is expressed relative to the base card, which is defined as 1.00. That's what "**Rel. SNR**" means — there's no absolute unit, so the console quotes a ratio against a reference protocol.

---

## Part 13 — A–Z glossary

| Term | Meaning |
|---|---|
| **aCompCor** | Denoising using principal components of white matter and CSF signal as nuisance regressors |
| **AC–PC** | Anterior commissure–posterior commissure line; standard axial reference plane |
| **ACQ** | Acquired (as opposed to reconstructed) |
| **AP** | Anterior–posterior axis |
| **B0** | The main static magnetic field. 3.0 T here |
| **B1** | The transmitted RF field |
| **B1+rms** | Time-averaged RMS transmit field in µT; the metric implant labeling uses |
| **BBR** | Boundary-Based Registration; aligns EPI to T1 using the white-matter surface |
| **bFFE** | Balanced FFE; a fast, high-SNR gradient echo variant |
| **BOLD** | Blood Oxygenation Level Dependent; the fMRI contrast mechanism |
| **BW** | Bandwidth, Hz per pixel. Differs ~100× between readout and phase directions in EPI |
| **CAIPIRINHA** | Multiband technique shifting slices relative to each other to lower the g-factor. Philips: `MB Shift` |
| **CLEAR** | Philips coil-sensitivity intensity normalization |
| **Contrast (statistical)** | A weighted combination of GLM betas, e.g. `yes − no` |
| **Coronal** | Front-to-back slice plane |
| **CSF** | Cerebrospinal fluid |
| **Design matrix** | The GLM's predictor matrix; HRF-convolved regressors, one column per condition |
| **dB/dt** | Rate of magnetic field change, T/s. Drives PNS |
| **Dropout** | Complete signal loss from accelerated T2* decay near air-tissue boundaries |
| **dS** | dStream, Philips's digital coil architecture |
| **Dummy scan** | A discarded volume acquired before steady state |
| **DVARS** | Rate of whole-brain signal change between consecutive volumes; artifact detector |
| **Dynamic** | Philips term for one complete volume in a time series |
| **Echo spacing** | Time between successive k-space lines within one shot |
| **Echo train** | The full run of echoes after one excitation |
| **EPI** | Echo Planar Imaging; fills all of k-space after a single excitation |
| **EPI factor** | Number of echoes in the EPI train |
| **Ernst angle** | Flip angle maximizing steady-state signal: arccos(e^(−TR/T1)) |
| **FD** | Framewise displacement; scalar head-motion summary per volume |
| **FFE** | Fast Field Echo; Philips for gradient echo (GRE) |
| **FH** | Feet–head axis |
| **FLAIR** | FLuid Attenuated Inversion Recovery; TI nulls CSF |
| **Flip angle** | How far an RF pulse tips the magnetization, in degrees |
| **Fold-over** | Aliasing along the phase-encode axis when FOV is smaller than the object |
| **FOV** | Field of view, mm |
| **FreeSurfer** | Cortical surface reconstruction and parcellation software |
| **FWHM** | Full width at half maximum; how a smoothing kernel's width is quoted |
| **g-factor** | Geometry factor ≥ 1; noise amplification from parallel-imaging unfolding. Worst mid-brain |
| **GLM** | General linear model; the standard univariate fMRI analysis |
| **Gradient** | Electromagnet adding a linear field ramp; how position is encoded |
| **Gradient mode** | Philips setting trading gradient performance against PNS and noise |
| **Halfscan** | Partial Fourier; acquire ~60% of k-space, synthesize the rest from symmetry |
| **HRF** | Hemodynamic response function; peaks 5–6 s, resolves over 15–20 s |
| **IR** | Inversion Recovery; a 180° prepulse plus a TI delay |
| **Isotropic** | Equal voxel dimensions in all three axes |
| **k-space** | The spatial-frequency domain; the image is its Fourier transform |
| **k0** | Center of k-space; low frequencies, contrast, most of the signal energy |
| **Larmor frequency** | Precession frequency, γ·B0. 127.7 MHz at 3T for hydrogen |
| **MB / Multiband** | Simultaneous multi-slice excitation. Slice groups = slices ÷ MB factor |
| **mDIXON** | Multi-echo fat/water separation; an alternative to SPIR |
| **MNI-152** | Standard brain template space for group comparison |
| **MPS** | Measurement / Phase / Slice — Philips's axis ordering |
| **MRIQC** | Automated fMRI quality-control metrics tool |
| **MS** | Multi-slice; 2D slice-by-slice acquisition |
| **MVPA** | Multi-Voxel Pattern Analysis; classify the spatial pattern rather than test voxel means |
| **NSA** | Number of Signal Averages. SNR ∝ √NSA, time ∝ NSA |
| **Package** | Philips subdivision of slices within a TR. `1` means all slices fit |
| **Parcellation** | Dividing the brain into named anatomical regions |
| **Phase encode** | The axis encoded by stepped pre-readout gradients. Where distortion and fold-over live |
| **PlanAlign** | Philips automatic geometry planning |
| **PNS** | Peripheral Nerve Stimulation; twitching from fast gradient switching |
| **ppm** | Parts per million; how chemical shift is quoted. Fat–water is 3.4 ppm |
| **Precession** | The wobble of magnetization around B0 at the Larmor frequency |
| **Profile order** | The order k-space lines are filled |
| **Q-Body** | The scanner's built-in body coil |
| **R / R_total** | Total acceleration = MB × in-plane SENSE |
| **Readout** | The frequency-encode axis, sampled during signal collection |
| **Rel. SNR** | SNR relative to a reference protocol. No absolute units |
| **REST slab** | Regional saturation band suppressing signal outside the FOV |
| **RF** | Radiofrequency; the pulses that excite the magnetization |
| **RF shim** | Transmit-field uniformity correction. Different system from B0 shim |
| **RL** | Right–left axis |
| **Sagittal** | Side-to-side slice plane |
| **SAR** | Specific Absorption Rate, W/kg; RF heating |
| **Scan percentage** | Phase matrix as a fraction of readout matrix |
| **Searchlight** | MVPA run in a sliding sphere, producing a decodability map |
| **SBRef** | Single-band reference; MB-off volume used as registration and motion target |
| **SED** | Specific Energy Dose, kJ/kg; SAR integrated over the scan |
| **SENSE** | SENSitivity Encoding; in-plane parallel imaging using coil sensitivity maps |
| **Shim** | Correction of B0 inhomogeneity with dedicated coils |
| **Shot** | One excitation and everything read out after it |
| **Shot interval** | Time between preparation pulses in a prepared multishot sequence |
| **Slice gap** | Dead space between slices. Zero in all your functional protocols |
| **Slice leakage** | Imperfect MB separation; signal from one slice appearing in another |
| **Slice timing** | Slices within a TR are acquired at different moments; correction interpolates them |
| **SNR** | Signal-to-noise ratio for a single image |
| **SoftTone** | Philips acoustic noise reduction, at the cost of speed |
| **SPIR** | Spectral Presaturation with Inversion Recovery; frequency-selective fat suppression |
| **Spoiler** | Gradient pulse dephasing leftover transverse magnetization |
| **Stack** | An independently positioned group of slices |
| **Steady state** | The equilibrium signal level reached after ~12 s of repeated excitation |
| **Susceptibility** | How a material distorts an applied magnetic field. Air/tissue mismatch causes dropout and distortion |
| **T1** | Longitudinal recovery time constant. GM ≈ 1300 ms at 3T |
| **T2** | Transverse decay from spin-spin interaction |
| **T2\*** | T2 plus field-inhomogeneity dephasing. Always shorter. The BOLD-relevant one. GM ≈ 40–50 ms |
| **TE** | Echo time; excitation to signal readout |
| **TFE** | Turbo Field Echo; Philips for prepared fast gradient echo (≈ MPRAGE) |
| **TI** | Inversion time; inversion pulse to excitation. Selects which tissue is nulled |
| **Time to k0** | When the center of k-space is sampled within a dynamic |
| **topup** | FSL tool estimating and correcting distortion from a reverse-PE pair |
| **TR** | Repetition time; how often tissue is re-excited. For fMRI, the volume sampling rate |
| **Transverse** | Axial; horizontal slice plane |
| **tSNR** | Temporal SNR; mean ÷ SD over time. Includes physiological noise |
| **TSE** | Turbo Spin Echo; 180°-refocused train. Sharp, undistorted, high SAR |
| **TTL** | 5 V logic pulse synchronizing the scanner to the stimulus computer |
| **Voxel** | Volume pixel. SNR ∝ volume, which is cubic in the linear dimension |
| **WFS** | Water-fat shift, in pixels. The universal distortion yardstick |

---

## The five things to actually remember

1. **Voxel volume is cubic.** A 17% resolution gain costs 42% of the signal. This is why the MVPA protocol has less SNR than V3 despite a slower TR.
2. **In EPI, the phase direction has ~100× less bandwidth than the readout.** Everything about distortion, water-fat shift, and reverse-PE correction follows from that one asymmetry.
3. **TR is spent per slice group, not per slice.** Multiband is what makes TR 800 possible, and the whole budget is `n_groups × (12.27 + TE + ½·train)`.
4. **Acceleration costs SNR twice** — √R for lost samples, then the g-factor for ill-conditioned unfolding. The g-factor is why 1.6 was chosen over 2.0.
5. **Slice leakage is a validity threat, not an artifact.** A decoder will exploit leaked signal and report high accuracy without complaint. Hence the control regions, the split-slice gate, and the MB-off reference.
