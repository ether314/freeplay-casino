; Polishes a rendered Gem Rush machine piece (the cabinet frame or the title plaque) in GIMP's batch mode: a crisper unsharp
; mask so the bevels read at display size, a warm saturation lift so the gold keeps its colour, and a PNG export that keeps the
; transparent square. Run through tools/assets/gimp/polish-machine.sh.
(define (polish-machine in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (drawable (car (gimp-image-get-active-drawable image))))
    (plug-in-unsharp-mask RUN-NONINTERACTIVE image drawable 2.0 0.5 0)
    ; hue-range 0 (all hues), no hue shift, no lightness change, saturation +12
    (gimp-drawable-hue-saturation drawable 0 0.0 0.0 12.0 0)
    (file-png-save RUN-NONINTERACTIVE image drawable out-path out-path 0 9 0 0 0 0 0)
    (gimp-image-delete image)))
