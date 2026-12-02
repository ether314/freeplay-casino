; Adds a soft bloom to the Gem Rush desktop stage in GIMP 2.10 batch mode (art lane, 2026-12-02): a blurred copy of the picture
; on a Screen layer at 35 percent, merged down. Screen only lifts a pixel by its own brightness, so the dark centre behind the
; reels barely moves and the lit crystals, the floor reflections, the halo and the horizon strip gain a glow. Run through stage-bloom.sh.
; Deterministic: a fixed blur radius and opacity.
(define (stage-bloom in-path out-path radius)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (drawable (car (gimp-image-get-active-drawable image)))
         (glow (car (gimp-layer-copy drawable FALSE))))
    (gimp-image-insert-layer image glow 0 -1)
    ; the blur radius in pixels: 24 at 1280 px wide, 48 at 2560 (the same soft halo at either size)
    (plug-in-gauss RUN-NONINTERACTIVE image glow radius radius 0)
    (gimp-layer-set-mode glow LAYER-MODE-SCREEN)
    (gimp-layer-set-opacity glow 35.0)
    (let ((flat (car (gimp-image-merge-visible-layers image CLIP-TO-IMAGE))))
      (file-png-save RUN-NONINTERACTIVE image flat out-path out-path 0 9 0 0 0 0 0)
      (gimp-image-delete image))))
