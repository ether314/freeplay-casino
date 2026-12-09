; Pack Rip glitter (art lane): a tileable 512 px field of fine specks and a few four-point sparkles on black, in white, pale gold, pale blue and pale pink.
; css/packrip.css screens it over the picture of epic and legend cards (mix-blend-mode: screen, so black adds nothing) and slides it with the tilt.
; Seamless by construction: every shape is drawn wholly inside the canvas (a shape that crosses the edge could select nothing, and filling no selection
; fills the whole layer), then the layer is wrapped half a tile across and a second batch is drawn, so each batch fills the other's empty seam.
; Needs compose.scm's helpers (the driver loads it first). Run through tools/assets/packrip/glitter.py.
(define (glitter-run out seed)
  (let* ((W 512) (H 512) (r (rng-make seed))
         (image (car (gimp-image-new W H RGB)))
         (bg (car (gimp-layer-new image W H RGBA-IMAGE "bg" 100 LAYER-MODE-NORMAL)))
         (cols (list '(255 255 255) '(255 238 180) '(190 232 255) '(255 204 238))))
    (gimp-image-insert-layer image bg 0 -1)
    (gimp-context-set-foreground '(0 0 0))
    (gimp-drawable-fill bg FILL-FOREGROUND)
    (let ((gl (new-layer image "glitter" W H LAYER-MODE-NORMAL 100)))
      (define (batch seed-k)
        ; fine specks
        (let loop ((k 0))
          (if (< k 95)
              (let* ((rad (between r 0.9 2.6)) (x (between r (+ rad 4) (- W rad 4))) (y (between r (+ rad 4) (- H rad 4)))
                     (c (list-ref cols (modulo (+ k seed-k) 4))) (v (between r 0.5 1.0)))
                (fill-ellipse image gl x y rad rad (scale-color c v) 0)
                (loop (+ k 1)))))
        ; sparkles: a four-point star with a bright core
        (let loop ((k 0))
          (if (< k 13)
              (let* ((a (between r 5 12)) (x (between r (+ a 4) (- W a 4))) (y (between r (+ a 4) (- H a 4))) (c (list-ref cols (modulo (+ k seed-k 1) 4))))
                (fill-poly image gl (list x (- y a) (+ x (* a 0.15)) (- y (* a 0.15)) (+ x a) y (+ x (* a 0.15)) (+ y (* a 0.15)) x (+ y a) (- x (* a 0.15)) (+ y (* a 0.15)) (- x a) y (- x (* a 0.15)) (- y (* a 0.15))) c)
                (fill-ellipse image gl x y 1.6 1.6 '(255 255 255) 0)
                (loop (+ k 1))))))
      (batch 0)
      (gimp-drawable-offset gl TRUE OFFSET-BACKGROUND (/ W 2) (/ H 2))
      (batch 2)
      (plug-in-gauss RUN-NONINTERACTIVE image gl 0.55 0.55 0))
    (let ((flat (car (gimp-image-flatten image))))
      (file-png-save-defaults RUN-NONINTERACTIVE image flat out out))
    (gimp-image-delete image)))
