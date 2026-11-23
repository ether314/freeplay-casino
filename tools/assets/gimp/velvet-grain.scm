; Gives the Gem Rush reel velvet (assets/machine/reel-velvet.png) a fine cloth grain in GIMP's batch mode: a light RGB noise so
; the pile reads as cloth at 2x, then a small saturation lift so the violet keeps its depth. Run through velvet-grain.sh.
(define (velvet-grain in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (drawable (car (gimp-image-get-active-drawable image))))
    ; independent per channel off, mono noise, a fine 0.035 amount in each channel, no alpha noise, a seed fixed for a re-run
    (plug-in-rgb-noise RUN-NONINTERACTIVE image drawable FALSE TRUE 0.035 0.035 0.035 0.0)
    ; hue-range 0 (all hues), no hue shift, no lightness change, saturation +6
    (gimp-drawable-hue-saturation drawable 0 0.0 0.0 6.0 0)
    (file-png-save RUN-NONINTERACTIVE image drawable out-path out-path 0 9 0 0 0 0 0)
    (gimp-image-delete image)))
