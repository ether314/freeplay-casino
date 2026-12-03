; A soft sheen on the top coin of the TOTAL BET coin stack (art lane, 2026-12-02). A white ellipse at the upper left of the top face,
; cut down to the top face's own ellipse (so it cannot spill onto the sides), feathered, on a Screen layer at 25 percent, merged.
; Run through stack-sheen.sh. Deterministic: fixed geometry for the 256 px picture.
(define (stack-sheen in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (drawable (car (gimp-image-get-active-drawable image)))
         (layer (car (gimp-layer-new image 256 256 RGBA-IMAGE "sheen" 100 LAYER-MODE-NORMAL))))
    (gimp-image-insert-layer image layer 0 -1)
    (gimp-layer-add-alpha layer)
    ; the top face: the ellipse the coin's top is drawn in (about x 6..250, y 6..132 of the 256 picture)
    (gimp-image-select-ellipse image CHANNEL-OP-REPLACE 6 6 244 128)
    ; the highlight: an ellipse at the upper left, cut to the top face
    (gimp-image-select-ellipse image CHANNEL-OP-INTERSECT 30 10 150 62)
    (gimp-selection-feather image 22)
    (gimp-context-set-foreground '(255 255 255))
    (gimp-edit-fill layer FILL-FOREGROUND)
    (gimp-selection-none image)
    (gimp-layer-set-mode layer LAYER-MODE-SCREEN)
    (gimp-layer-set-opacity layer 25.0)
    (let ((flat (car (gimp-image-merge-visible-layers image CLIP-TO-IMAGE))))
      (file-png-save RUN-NONINTERACTIVE image flat out-path out-path 0 9 0 0 0 0 0)
      (gimp-image-delete image))))
