; Polishes a rendered sprite in GIMP's batch mode: a crisper unsharp mask so the facets and edges read at reel size,
; a small saturation lift so gold and gems look rich rather than washed out, then a PNG export that keeps the
; transparent background. Run through tools/assets/gimp/polish.sh.
(define (polish-sprite in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (drawable (car (gimp-image-get-active-drawable image))))
    (plug-in-unsharp-mask RUN-NONINTERACTIVE image drawable 1.6 0.6 0)
    ; hue-range 0 (all hues), no hue shift, no lightness change, saturation +8
    (gimp-drawable-hue-saturation drawable 0 0.0 0.0 8.0 0)
    (file-png-save RUN-NONINTERACTIVE image drawable out-path out-path 0 9 0 0 0 0 0)
    (gimp-image-delete image)))
