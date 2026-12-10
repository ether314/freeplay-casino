; Pack Rip glitter (art lane): a tileable 512 px field of fine specks and a few four-point sparkles on black, in white, pale gold, pale blue and pale pink.
; css/packrip.css screens it over the picture of epic and legend cards (mix-blend-mode: screen, so black adds nothing) and slides it with the tilt.
; Seamless by construction: every shape is drawn wholly inside the canvas (a shape that crosses the edge could select nothing, and filling no selection
; fills the whole layer), then the layer is wrapped half a tile across and a second batch is drawn, so each batch fills the other's empty seam.
; Needs compose.scm's helpers (the driver loads it first). Run through tools/assets/packrip/glitter.py.
; KIND (round 30, set-flavored glitter): "spark" is the shared tile; any other kind adds fourteen larger shapes of the set's own (petals, leaves, gears, snowflakes, bubbles, embers, clouds, grains, stars)
; to the specks and the four-point sparkles, so an Epic or Legend card's holo carries a hint of its set. Every shape is drawn wholly inside the canvas, as above.
; a shape drawn from local points (x . y), unit size, rotated by t and scaled by a
(define (glitter-poly image layer x y a t pts color)
  (let ((c (cos t)) (sn (sin t)))
    (fill-poly image layer
               (let loop ((p pts) (acc '()))
                 (if (null? p)
                     (reverse acc)
                     (let ((lx (* a (car (car p)))) (ly (* a (cdr (car p)))))
                       (loop (cdr p) (cons (+ y (* lx sn) (* ly c)) (cons (+ x (* lx c) (- (* ly sn))) acc))))))
               color)))

(define (glitter-flavor image layer kind x y a t color)
  (cond
   ((equal? kind "petal") (glitter-poly image layer x y a t '((-0.6 . 0) (-0.1 . 0.5) (0.5 . 0.4) (0.9 . 0) (0.5 . -0.4) (-0.1 . -0.5)) color))
   ((equal? kind "leaf") (glitter-poly image layer x y a t '((-0.9 . 0) (-0.2 . 0.45) (0.6 . 0.3) (1.0 . 0) (0.6 . -0.3) (-0.2 . -0.45)) color))
   ((equal? kind "ember") (glitter-poly image layer x y a (* t 0.25) '((0 . -1.0) (0.5 . -0.1) (0.45 . 0.5) (0 . 0.8) (-0.45 . 0.5) (-0.5 . -0.1)) color))
   ((equal? kind "sprinkle")
    (begin
      (glitter-poly image layer x y a t '((-0.8 . -0.2) (0.8 . -0.2) (0.8 . 0.2) (-0.8 . 0.2)) color)
      (fill-ellipse image layer (+ x (* a 0.8 (cos t))) (+ y (* a 0.8 (sin t))) (* a 0.2) (* a 0.2) color 0)
      (fill-ellipse image layer (- x (* a 0.8 (cos t))) (- y (* a 0.8 (sin t))) (* a 0.2) (* a 0.2) color 0)))
   ((equal? kind "grain") (glitter-poly image layer x y a t '((0 . -1) (0.55 . 0) (0 . 1) (-0.55 . 0)) color))
   ((equal? kind "star") (glitter-poly image layer x y a t '((0 . -1) (0.24 . -0.33) (0.95 . -0.31) (0.38 . 0.12) (0.59 . 0.81) (0 . 0.4) (-0.59 . 0.81) (-0.38 . 0.12) (-0.95 . -0.31) (-0.24 . -0.33)) color))
   ((equal? kind "flake")
    (begin
      (glitter-poly image layer x y a t '((-1 . -0.12) (1 . -0.12) (1 . 0.12) (-1 . 0.12)) color)
      (glitter-poly image layer x y a (+ t 1.0472) '((-1 . -0.12) (1 . -0.12) (1 . 0.12) (-1 . 0.12)) color)
      (glitter-poly image layer x y a (+ t 2.0944) '((-1 . -0.12) (1 . -0.12) (1 . 0.12) (-1 . 0.12)) color)
      (fill-ellipse image layer x y (* a 0.22) (* a 0.22) color 0)))
   ((equal? kind "gear") (fill-cog image layer 512 512 x y a (* a 0.72) 8 t 0 color))
   ((equal? kind "bubble")
    (begin
      (fill-ellipse image layer x y (* a 0.8) (* a 0.8) color 0)
      (gimp-image-select-ellipse image CHANNEL-OP-REPLACE (+ (- x (* a 0.8)) 2.2) (+ (- y (* a 0.8)) 2.2) (max 1.0 (- (* a 1.6) 4.4)) (max 1.0 (- (* a 1.6) 4.4)))
      (gimp-edit-clear layer)
      (gimp-selection-none image)))
   ((equal? kind "cloud")
    (begin
      (fill-ellipse image layer (- x (* a 0.5)) (+ y (* a 0.1)) (* a 0.5) (* a 0.42) color 0)
      (fill-ellipse image layer (+ x (* a 0.05)) (- y (* a 0.2)) (* a 0.6) (* a 0.5) color 0)
      (fill-ellipse image layer (+ x (* a 0.6)) (+ y (* a 0.1)) (* a 0.45) (* a 0.4) color 0)))
   (else 0)))

(define (glitter-colors kind)
  (cond ((equal? kind "petal") (list '(255 190 214) '(255 232 242)))
        ((equal? kind "leaf") (list '(170 240 150) '(240 255 170)))
        ((equal? kind "gear") (list '(255 214 130) '(255 188 90)))
        ((equal? kind "flake") (list '(224 242 255) '(255 255 255)))
        ((equal? kind "bubble") (list '(190 240 255) '(230 255 255)))
        ((equal? kind "ember") (list '(255 170 70) '(255 120 50)))
        ((equal? kind "cloud") (list '(255 255 255) '(235 246 255)))
        ((equal? kind "sprinkle") (list (quote (255 130 160)) (quote (140 240 200)) (quote (255 232 140))))
        ((equal? kind "grain") (list '(255 214 120) '(255 176 140)))
        ((equal? kind "star") (list '(255 244 190) '(200 214 255)))
        (else (list '(255 255 255)))))

(define (glitter-run out seed . opt)
  (let* ((W 512) (H 512) (r (rng-make seed)) (kind (if (pair? opt) (car opt) "spark")) (fcols (glitter-colors kind))
         (image (car (gimp-image-new W H RGB)))
         (bg (car (gimp-layer-new image W H RGBA-IMAGE "bg" 100 LAYER-MODE-NORMAL)))
         (cols (list '(255 255 255) '(255 238 180) '(190 232 255) '(255 204 238))))
    (gimp-image-insert-layer image bg 0 -1)
    (gimp-context-set-foreground '(0 0 0))
    (gimp-drawable-fill bg FILL-FOREGROUND)
    (let ((gl (new-layer image "glitter" W H LAYER-MODE-NORMAL 100)))
      (define (batch seed-k cells)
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
                (loop (+ k 1)))))
        ; the set's own shapes, larger and few (the "spark" kind draws none)
        (if (not (equal? kind "spark"))
            ; seven shapes, one in each of seven cells of a four-by-four grid (the consecutive draws of the generator clustered them in one corner when they were placed freely);
            ; the cells of the second batch avoid the cells the first batch's shapes land in once the layer is wrapped half a tile
            (let loop ((k 0) (cs cells))
              (if (pair? cs)
                  (let* ((a (between r 13 21)) (x (+ (* 128 (modulo (car cs) 4)) 64 (between r -26 26))) (y (+ (* 128 (quotient (car cs) 4)) 64 (between r -26 26)))
                         (c (scale-color (list-ref fcols (modulo k (length fcols))) (between r 0.7 1.0))))
                    (glitter-flavor image gl kind x y a (between r 0 6.2832) c)
                    (loop (+ k 1) (cdr cs)))))))
      (batch 0 '(0 7 14 5 12 3 10))
      (gimp-drawable-offset gl TRUE OFFSET-BACKGROUND (/ W 2) (/ H 2))
      (batch 2 '(1 3 7 8 11 12 14))
      (plug-in-gauss RUN-NONINTERACTIVE image gl 0.55 0.55 0))
    (let ((flat (car (gimp-image-flatten image))))
      (file-png-save-defaults RUN-NONINTERACTIVE image flat out out))
    (gimp-image-delete image)))
