; Paints the reel-glass overlay for Gem Rush in GIMP's batch mode: a few soft diagonal glare bands and two faint scratches,
; drawn white on black, softened, then turned into alpha (black becomes transparent), so the overlay is transparent except
; where the light falls on the glass. Run through tools/assets/gimp/glass.sh.
(define (paint-glass out-path)
  (let* ((image (car (gimp-image-new 480 480 RGB)))
         (layer (car (gimp-layer-new image 480 480 RGB-IMAGE "glass" 100 LAYER-MODE-NORMAL))))
    (gimp-image-insert-layer image layer 0 -1)
    (gimp-context-set-background '(0 0 0))
    (gimp-drawable-fill layer FILL-BACKGROUND)
    ; the glare is a 30% grey, so after colour-to-alpha it is 30% opaque; the scratches are brighter
    (gimp-context-set-foreground '(76 76 76))
    ; two wide glare bands, running down and to the right
    (gimp-image-select-polygon image CHANNEL-OP-REPLACE 8 (vector 60 0 150 0 40 480 -50 480))
    (gimp-edit-fill layer FILL-FOREGROUND)
    (gimp-image-select-polygon image CHANNEL-OP-REPLACE 8 (vector 250 0 300 0 170 480 120 480))
    (gimp-edit-fill layer FILL-FOREGROUND)
    ; two faint scratches
    (gimp-context-set-foreground '(170 170 170))
    (gimp-image-select-polygon image CHANNEL-OP-REPLACE 8 (vector 330 40 333 40 262 470 259 470))
    (gimp-edit-fill layer FILL-FOREGROUND)
    (gimp-image-select-polygon image CHANNEL-OP-REPLACE 8 (vector 390 120 391 120 360 300 359 300))
    (gimp-edit-fill layer FILL-FOREGROUND)
    (gimp-selection-none image)
    (plug-in-gauss RUN-NONINTERACTIVE image layer 5 5 0)
    (gimp-layer-add-alpha layer)
    (plug-in-colortoalpha RUN-NONINTERACTIVE image layer '(0 0 0))
    (file-png-save RUN-NONINTERACTIVE image layer out-path out-path 0 9 0 0 0 0 0)
    (gimp-image-delete image)))
