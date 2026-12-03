; Small sparkles on the big-win coin pile (art lane, round two, 2026-12-02): a soft white dot with a thin four-point cross at each of
; the points below, drawn on their own layer and screened on, merged. The points are on the coins' top faces in the 512 x 256
; picture (measured from the picture, not from the game). Run through pile-sparkle.sh. Deterministic.
(define (pile-sparkle in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (w (car (gimp-image-width image)))
         (h (car (gimp-image-height image)))
         (layer (car (gimp-layer-new image w h RGBA-IMAGE "sparkle" 100 LAYER-MODE-NORMAL)))
         (points '((102 70) (154 45) (262 90) (326 96) (384 77) (435 102) (218 147))))
    (gimp-image-insert-layer image layer 0 -1)
    (gimp-layer-add-alpha layer)
    (gimp-drawable-fill layer FILL-TRANSPARENT)
    (gimp-context-set-foreground '(255 250 235))
    (for-each
      (lambda (p)
        (let ((x (car p)) (y (cadr p)))
          ; the glow: a 7 px dot, feathered
          (gimp-image-select-ellipse image CHANNEL-OP-REPLACE (- x 4) (- y 4) 8 8)
          (gimp-selection-feather image 3)
          (gimp-edit-fill layer FILL-FOREGROUND)
          ; the cross: a thin bar each way, 30 px long, 1.5 px thick
          (gimp-image-select-rectangle image CHANNEL-OP-REPLACE (- x 15) (- y 0.75) 30 1.5)
          (gimp-selection-feather image 1)
          (gimp-edit-fill layer FILL-FOREGROUND)
          (gimp-image-select-rectangle image CHANNEL-OP-REPLACE (- x 0.75) (- y 15) 1.5 30)
          (gimp-selection-feather image 1)
          (gimp-edit-fill layer FILL-FOREGROUND)
          (gimp-selection-none image)))
      points)
    (gimp-layer-set-mode layer LAYER-MODE-SCREEN)
    (gimp-layer-set-opacity layer 90.0)
    (let ((flat (car (gimp-image-merge-visible-layers image CLIP-TO-IMAGE))))
      (file-png-save RUN-NONINTERACTIVE image flat out-path out-path 0 9 0 0 0 0 0)
      (gimp-image-delete image))))
