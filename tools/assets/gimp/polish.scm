; Polishes a rendered sprite in GIMP's batch mode: a light unsharp mask for crisp facets and edges,
; then a PNG export that keeps the transparent background.
(define (polish-sprite in-path out-path)
  (let* ((image (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (drawable (car (gimp-image-get-active-drawable image))))
    (plug-in-unsharp-mask RUN-NONINTERACTIVE image drawable 1.2 0.35 0)
    (file-png-save RUN-NONINTERACTIVE image drawable out-path out-path 0 9 0 0 0 0 0)
    (gimp-image-delete image)))
