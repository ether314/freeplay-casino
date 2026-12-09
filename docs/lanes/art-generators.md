# Copies without a generator (art lane, queue 1185)

A copy is matched when its exact file name or its base name appears in a script under `tools/assets`. 556 copies were checked; 52 have no match.

- `assets/machine/gemrush-frame-band-240-lossless.webp`
- `assets/machine/gemrush-frame-band-304-lossless.webp`
- `assets/machine/gemrush-frame-band-320.webp`
- `assets/machine/gemrush-frame-band-368-lossless.webp`
- `assets/machine/gemrush-frame-band-400.webp`
- `assets/machine/gemrush-frame-band-480.webp`
- `assets/machine/gemrush-frame-band-496.webp`
- `assets/machine/gemrush-frame-band-560.webp`
- `assets/machine/gemrush-frame-band-624.webp`
- `assets/machine/gemrush-frame-band-752.webp`
- `assets/machine/gemrush-frame-band-816.webp`
- `assets/machine/gemrush-frame-boost-band-208-lossless.webp`
- `assets/machine/gemrush-frame-boost-band-304-lossless.webp`
- `assets/machine/gemrush-frame-boost-band-304.webp`
- `assets/machine/gemrush-frame-boost-band-320.webp`
- `assets/machine/gemrush-frame-boost-band-384-q100.webp`
- `assets/machine/gemrush-frame-boost-band-448.webp`
- `assets/machine/gemrush-frame-boost-band-496.webp`
- `assets/machine/gemrush-frame-boost-band-624.webp`
- `assets/machine/gemrush-frame-boost-band-640.webp`
- `assets/machine/gemrush-frame-boost-band-704.webp`
- `assets/machine/gemrush-frame-boost-band-736.webp`
- `assets/machine/gemrush-frame-boost-band-816.webp`
- `assets/machine/gemrush-plaque-band-136-lossless.webp`
- `assets/machine/gemrush-plaque-band-144-lossless.webp`
- `assets/machine/gemrush-plaque-band-176-lossless.webp`
- `assets/machine/gemrush-plaque-band-200-lossless.webp`
- `assets/machine/gemrush-plaque-band-208-lossless.webp`
- `assets/machine/gemrush-plaque-band-232-lossless.webp`
- `assets/machine/gemrush-plaque-band-256-lossless.webp`
- `assets/machine/gemrush-plaque-band-264-lossless.webp`
- `assets/machine/gemrush-plaque-band-304-lossless.webp`
- `assets/machine/gemrush-plaque-band-312-lossless.webp`
- `assets/machine/gemrush-plaque-band-360-lossless.webp`
- `assets/machine/gemrush-plaque-band-368-lossless.webp`
- `assets/machine/gemrush-plaque-band-416-lossless.webp`
- `assets/machine/gemrush-plaque-band-424-lossless.webp`
- `assets/machine/gemrush-plaque-band-480-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-136-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-152-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-168-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-208-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-216-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-240-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-256-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-264-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-296-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-312-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-360-lossless.webp`
- `assets/machine/gemrush-plaque-boost-band-480.webp`
- `assets/machine/reel-glass-320.webp`
- `assets/machine/reel-glass.webp`

Correction (queue 1185): the exact-name match misses copies built by a pattern. The `gemrush-frame-band-<W>`, `gemrush-frame-boost-band-<W>`, `gemrush-plaque-band-<W>` and `gemrush-plaque-boost-band-<W>` copies are written by `tools/assets/gemrush-frame.py`, `gemrush-frame-1024.py`, `gemrush-frame-polish.py`, `gemrush-plaque.py` and `gemrush-boost-pieces.py` (their output names are built from a width), and the playtest reads them in `tools/playtest/gem-rush-machine.cjs` and `frame-boxes.py`. Those 52 are therefore covered by a pattern, not unmatched. Whether each generator reproduces its shipped band bytes is the next check (queue 1186).
