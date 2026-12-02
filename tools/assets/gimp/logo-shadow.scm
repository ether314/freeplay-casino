; A soft drop shadow under the Gem Rush logo's letters (art lane, round four, 2026-12-02): a black copy of the letters' own alpha,
; blurred 8 px, dropped 8 px down, at 80 percent, placed BELOW the letters (so it sits behind the gold, not on it). Run through
; logo-shadow.sh. Deterministic.
(define (logo-shadow in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (base (car (gimp-image-get-active-drawable image)))
         (w (car (gimp-image-width image)))
         (h (car (gimp-image-height image)))
         (shadow (car (gimp-layer-new image w h RGBA-IMAGE "shadow" 100 LAYER-MODE-NORMAL))))
    (gimp-layer-add-alpha shadow)
    (gimp-drawable-fill shadow FILL-TRANSPARENT)
    (gimp-image-insert-layer image shadow 0 1)
    (gimp-image-select-item image CHANNEL-OP-REPLACE base)
    (gimp-selection-layer-alpha base)
    (gimp-context-set-foreground '(0 0 0))
    (gimp-edit-fill shadow FILL-FOREGROUND)
    (gimp-selection-none image)
    (plug-in-gauss RUN-NONINTERACTIVE image shadow 8 8 0)
    (gimp-drawable-offset shadow FALSE 1 0 8)   ; wrap-around FALSE, fill TRANSPARENT (1), offset x 0, offset y 8
    (gimp-layer-set-opacity shadow 80.0)
    (let ((flat (car (gimp-image-merge-visible-layers image CLIP-TO-IMAGE))))
      (file-png-save RUN-NONINTERACTIVE image flat out-path out-path 0 9 0 0 0 0 0)
      (gimp-image-delete image))))
