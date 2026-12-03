; A thin highlight along the top of the Gem Rush lobby tile's gold frame (art lane, round three, 2026-12-02): a white band, 12 px
; deep at the top of the 576 px picture, cut to the picture's own alpha (so the transparent corners stay empty), feathered, on a
; Screen layer at 40 percent, merged. Run through tile-frame-glint.sh. Deterministic.
(define (tile-frame-glint in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (drawable (car (gimp-image-get-active-drawable image)))
         (w (car (gimp-image-width image)))
         (layer (car (gimp-layer-new image w w RGBA-IMAGE "frame-glint" 100 LAYER-MODE-NORMAL))))
    (gimp-image-insert-layer image layer 0 -1)
    (gimp-layer-add-alpha layer)
    (gimp-drawable-fill layer FILL-TRANSPARENT)
    ; the picture's own alpha, then the top band
    (gimp-selection-layer-alpha drawable)
    (gimp-image-select-rectangle image CHANNEL-OP-INTERSECT 0 14 w 30)
    (gimp-selection-feather image 4)
    (gimp-context-set-foreground '(255 246 220))
    (gimp-edit-fill layer FILL-FOREGROUND)
    (gimp-selection-none image)
    (gimp-layer-set-mode layer LAYER-MODE-SCREEN)
    (gimp-layer-set-opacity layer 25.0)
    (let ((flat (car (gimp-image-merge-visible-layers image CLIP-TO-IMAGE))))
      (file-png-save RUN-NONINTERACTIVE image flat out-path out-path 0 9 0 0 0 0 0)
      (gimp-image-delete image))))
