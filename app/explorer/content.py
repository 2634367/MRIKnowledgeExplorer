"""Loads the explorer's documents and exam cards from disk on every request.

Nothing is cached, so editing a .json in content/parameters (or a .md in
content/docs) and refreshing shows the change -- no build step, no restart.
These are read-only data shipped with the code, like static/, not app state.

    content/parameters/*.json   exam cards           (required)
    content/docs/*.md           long-form documents  (optional: a missing one drops its screen)
"""
import hashlib
import json
import re

from app.core.assets import CODE_ROOT

from . import markdown

CONTENT_DIR = CODE_ROOT / "content"
PARAMS_DIR = CONTENT_DIR / "parameters"
DOCS_DIR = CONTENT_DIR / "docs"

# ----------------------------------------------------------------- documents

DOCS = {
    "concepts": {
        "name": "MRI Concepts",
        "file": "MRI-Concepts-Explainer.md",
        "eyebrow": "Ground-up explainer",
        "blurb": "Every term and concept in the rationale, built from protons upward. "
                 "Thirteen parts plus a full glossary. Assumes no MRI background.",
    },
    "rationale": {
        "name": "Protocol Rationale",
        "file": "Acquisition-Protocol-Rationale.md",
        "eyebrow": "Tradeoff analysis",
        "blurb": "What each scan buys, what it costs, and why every value changes — "
                 "with five live calculators built into the argument.",
    },
}

# Interactive widgets are spliced into the rationale at the exact point in the
# prose that makes the claim. Anchors are substring matches on a source line;
# a miss raises, so a reworded document fails loudly instead of silently
# dropping a calculator.
WIDGETS = [
    ("That one constant sets the achievable TR", "trbudget", "after"),
    ("so the model is reading the hardware correctly", "distortion", "after"),
    ("## Functional protocols side by side", "snr", "before"),
    ("which is a good sign the documents were written", "ernst", "after"),
    ("Dropping the standalone dummy as well gives", "session", "after"),
]


def _inject_widgets(src):
    lines = src.split("\n")
    missing = []
    for needle, name, pos in WIDGETS:
        hit = next((k for k, l in enumerate(lines) if needle in l), None)
        if hit is None:
            missing.append((name, needle))
            continue
        at = hit + 1 if pos == "after" else hit
        lines[at:at] = ["", "[[WIDGET:%s]]" % name, ""]
    if missing:
        raise LookupError(
            "widget anchors not found in the document — reword the anchor in "
            "app/explorer/content.py: " + "; ".join("%s <- %r" % m for m in missing)
        )
    return "\n".join(lines)


def doc_path(key):
    return DOCS_DIR / DOCS[key]["file"]


def available_docs():
    """Doc keys whose .md is actually on disk. Documents are optional."""
    return [k for k in DOCS if doc_path(k).is_file()]


def doc(key):
    meta = DOCS[key]
    src = doc_path(key).read_text()
    if key == "rationale":
        src = _inject_widgets(src)
    body = markdown.render(src)
    body = re.sub(r"^<h1[^>]*>.*?</h1>\s*", "", body, count=1, flags=re.S)
    return dict(meta, key=key, html=body)


# --------------------------------------------------------------------- cards

CARDS = [
    ("base", "Base", "fMRI-Base-Parameters.json", "Functional", "5:58",
     "The only real console export in this set, and the calibration source for everything else. "
     "Highest SNR, generous TR headroom — but 115 mm of coverage is not whole brain."),
    ("glm", "GLM localizer", "fMRI-GLM-Parameters.json", "Functional", "24:00",
     "Optimized for tSNR rather than temporal sampling, because a mean-difference contrast is limited "
     "by signal, not sample rate. SENSE 1.5 trades 26% SNR for a third less distortion."),
    ("mvpa", "MVPA", "fMRI-MVPA-Parameters.json", "Functional", "24:00",
     "The finest voxels and the lowest distortion here — and the most constrained card in the set. "
     "Cannot reach whole-brain coverage, and sits at ~99% of the PNS limit."),
    ("v3", "V3 time-series", "fMRI-Time-Series-Parameters-V3.json", "Functional", "25:37",
     "The study protocol. Twenty samples per hemodynamic response, whole brain, exact 2.4 mm voxels. "
     "Highest acceleration, so slice leakage is the principal risk."),
    ("survey", "Survey", "fMRI-Survey-Parameters.json", "Structural & reference", "0:27",
     "Three orthogonal stacks for planning everything that follows. Runs before the sensitivity "
     "reference exists, so no CLEAR."),
    ("ref", "SENSE reference", "fMRI-SENSE-Reference-Parameters.json", "Structural & reference", "0:24",
     "Not named in V3's session order, and it should be — multiband, in-plane SENSE, and CLEAR all "
     "depend on it. Also an unlogged drift source for Aim 3."),
    ("flair", "T2-FLAIR", "fMRI-T2-FLAIR-Parameters.json", "Structural & reference", "2:16",
     "Safety and incidental findings. Highest SAR of the session at 62% local torso, because TSE "
     "refocusing pulses are expensive. 1.9 hours of scanner time across 50 sessions."),
    ("t1", "T1 anatomical", "fMRI-T1-Anatomical-Parameters.json", "Structural & reference", "6:25",
     "The only structural card where every stated value comes verbatim from V3. FreeSurfer "
     "parcellation, the 14 region boxes, and the BBR target all derive from it."),
    ("sbref", "SBRef", "fMRI-SBRef-Parameters.json", "Structural & reference", "0:28",
     "Multiband deliberately off, so the motion-correction target carries no leaked signal. "
     "Rel. SNR 1.138 — the highest of any card here."),
    ("fmap", "FieldMap rev-PE", "fMRI-FieldMap-RevPE-Parameters.json", "Structural & reference", "0:28",
     "One row different from the SBRef: fat shift direction A instead of P. That single flip reverses "
     "the phase-encode polarity and makes distortion correction possible."),
    ("dummy", "Dummy / tSNR QC", "fMRI-Dummy-Parameters.json", "Structural & reference", "0:52",
     "Not in V3 — a construction. Per-session tSNR without burning task trials, feeding the MRIQC "
     "thresholds §3.7 leaves as a FILL."),
]

CARD_INDEX = {c[0]: c for c in CARDS}


def card(key):
    k, name, fn, group, dur, blurb = CARD_INDEX[key]
    return {
        "key": k, "name": name, "file": fn, "group": group,
        "duration": dur, "blurb": blurb,
        "data": json.loads((PARAMS_DIR / fn).read_text()),
    }


def all_cards():
    return {c[0]: card(c[0]) for c in CARDS}


# ------------------------------------------------------------------ manifest

def manifest():
    groups, order = {}, []
    for k, name, fn, group, dur, blurb in CARDS:
        if group not in groups:
            groups[group] = []
            order.append(group)
        groups[group].append({"key": k, "name": name, "duration": dur})
    return {
        "docs": [{"key": k, "name": DOCS[k]["name"], "eyebrow": DOCS[k]["eyebrow"],
                  "blurb": DOCS[k]["blurb"]}
                 for k in available_docs()],
        "cardGroups": [{"label": g, "items": groups[g]} for g in order],
        "cards": [{"key": k, "name": n, "group": g, "duration": d, "blurb": b}
                  for k, n, f, g, d, b in CARDS],
    }


def version():
    """mtime fingerprint of every content file."""
    stamps = []
    for p in sorted(CONTENT_DIR.rglob("*")):
        if p.is_file() and p.suffix in (".json", ".md"):
            stamps.append("%s:%s" % (p.relative_to(CONTENT_DIR), p.stat().st_mtime_ns))
    return hashlib.sha1("|".join(stamps).encode()).hexdigest()[:16]


def missing_files():
    """Cards are required; documents are optional and just drop their tab."""
    return [str(PARAMS_DIR / c[2]) for c in CARDS if not (PARAMS_DIR / c[2]).exists()]
