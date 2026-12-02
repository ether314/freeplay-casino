# Gem Rush desktop stage: a thin warm rim on each crystal shard (art lane, 2026-12-02, Vision item 2).
# The shards are lit from the room, so their edges sink into the violet; a warm 2 to 3 px rim along the inside of each silhouette
# makes the cut edge read as polished glass. The silhouette is the binary mask tools/assets/gemrush-shards-mask-<width>.png (rendered
# by tools/assets/gemrush-stage.py with the word `mask`, from the same camera, so it lines up with the stage picture).
# The rim is the mask minus its own erosion (the inner edge), softened by a fraction of a pixel, then screened on in warm gold.
#
# Run from the repo root (Pillow and numpy):
#   python3 tools/assets/gemrush-rim.py <stage.png> <mask.png> <out.png> <kernel>
# The kernel is the erosion size in pixels (5 at 1280 px wide, 9 at 2560) so the rim is the same width at either size.
# Deterministic. Changes nothing outside the rim: outside it the output equals the input to within rounding (checked).
import sys

import numpy as np
from PIL import Image, ImageFilter

STRENGTH = 0.55  # how much of the gold lands on the rim (0 to 1)
GOLD = np.array([1.0, 0.86, 0.6])


def main():
    stage_path, mask_path, out_path, kernel = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
    stage = Image.open(stage_path).convert("RGB")
    mask = Image.open(mask_path).convert("L")
    if mask.size != stage.size:
        raise SystemExit(f"the mask is {mask.size} and the stage is {stage.size}: they must match")
    m = (np.asarray(mask) >= 128).astype(np.float32)
    eroded = np.asarray(mask.point(lambda v: 255 if v >= 128 else 0).filter(ImageFilter.MinFilter(kernel))).astype(np.float32) / 255.0
    rim = np.clip(m - eroded, 0.0, 1.0)
    rim = np.asarray(Image.fromarray((rim * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255.0
    base = np.asarray(stage).astype(np.float32) / 255.0
    lit = GOLD[None, None, :] * (STRENGTH * rim[..., None])
    out = 1.0 - (1.0 - base) * (1.0 - lit)  # screen
    outside = rim < 1e-3
    diff = np.abs(out - base)[outside].mean() * 255.0
    assert diff < 0.5, f"the picture outside the rim changed by {diff:.2f} levels"
    Image.fromarray(np.clip(out * 255.0 + 0.5, 0, 255).astype(np.uint8)).save(out_path)
    print(f"wrote {out_path}: rim pixels {int((rim > 0.05).sum())}, outside the rim changed by {diff:.3f} levels")


if __name__ == "__main__":
    main()
