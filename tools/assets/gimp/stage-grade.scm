; Grades the Gem Rush stage backdrop (assets/machine/stage-gem.png) in GIMP's batch mode: a saturation lift so the crystals keep
; their colour through the cabinet's glow, and a slight darkening of the midtones (gamma 0.96) so the centre stays dark behind
; the reels. Run through stage-grade.sh.
(define (stage-grade in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (drawable (car (gimp-image-get-active-drawable image))))
    ; hue-range 0 (all hues), no hue shift, no lightness change, saturation +10
    (gimp-drawable-hue-saturation drawable 0 0.0 0.0 10.0 0)
    ; levels: input 0..1, gamma 0.96, output 0..1 (all channels)
    (gimp-drawable-levels drawable HISTOGRAM-VALUE 0.0 1.0 TRUE 0.96 0.0 1.0 TRUE)
    (file-png-save RUN-NONINTERACTIVE image drawable out-path out-path 0 9 0 0 0 0 0)
    (gimp-image-delete image)))
