; Pack Rip card art, the GIMP stage (art lane). For each job it paints the backdrop of the creature's element (a lit gradient, soft clouds,
; light rays, bokeh and a few motifs that belong to the element), puts the Blender render on it with a glow behind it and a contact shadow
; under it, then a vignette, a soft bloom and a little film grain, and writes a PNG. tools/assets/packrip/compose.py writes the job list and runs it.
;
; A job is (id in-path out-path size rarity seed dark mid light glow element); the colors are (r g b) lists in 0-255.
; Run: gimp -i -n -b '(begin (load "compose.scm") (compose-all "jobs.scm") (gimp-quit 0))'

(define (rng-make seed)
  (let ((s seed))
    (lambda ()
      (set! s (modulo (+ (* s 1103515245) 12345) 2147483648))
      (/ s 2147483648.0))))

(define (between r lo hi) (+ lo (* (r) (- hi lo))))
(define (ri x) (inexact->exact (round x)))

(define (new-layer image name w h mode opacity)
  (let ((l (car (gimp-layer-new image w h RGBA-IMAGE name opacity mode))))
    (gimp-image-insert-layer image l 0 -1)
    (gimp-drawable-fill l FILL-TRANSPARENT)
    l))

(define (fill-ellipse image layer cx cy rx ry color feather)
  (gimp-context-set-foreground color)
  (gimp-image-select-ellipse image CHANNEL-OP-REPLACE (- cx rx) (- cy ry) (* 2 rx) (* 2 ry))
  (if (> feather 0) (gimp-selection-feather image feather))
  (gimp-edit-fill layer FILL-FOREGROUND)
  (gimp-selection-none image))

(define (fill-poly image layer pts color)
  (gimp-context-set-foreground color)
  (gimp-image-select-polygon image CHANNEL-OP-REPLACE (length pts) (list->vector pts))
  (gimp-edit-fill layer FILL-FOREGROUND)
  (gimp-selection-none image))

(define (scale-color c k) (list (min 255 (ri (* (car c) k))) (min 255 (ri (* (cadr c) k))) (min 255 (ri (* (caddr c) k)))))

(define (paint-backdrop image W H rarity r dark mid light glow element)
  (let* ((bg (car (gimp-layer-new image W H RGBA-IMAGE "bg" 100 LAYER-MODE-NORMAL))))
    (gimp-image-insert-layer image bg 0 -1)
    ; a lit gradient: light in the middle-upper, dark at the edges
    (gimp-context-set-foreground (scale-color mid (+ 1.0 (* 0.08 rarity))))
    (gimp-context-set-background dark)
    (gimp-context-set-gradient "FG to BG (RGB)")
    (gimp-edit-blend bg BLEND-FG-BG-RGB LAYER-MODE-NORMAL GRADIENT-RADIAL 100 0 REPEAT-NONE FALSE FALSE 1 0 TRUE
                     (* W 0.5) (* H 0.48) (* W 0.5) (* H 1.02))
    ; soft clouds
    (let ((cl (new-layer image "clouds" W H LAYER-MODE-OVERLAY 55)))
      (plug-in-solid-noise RUN-NONINTERACTIVE image cl FALSE TRUE (ri (between r 1 99999)) 4 3 3)
      (gimp-drawable-desaturate cl DESATURATE-LUMA))
    ; light rays from above; more and stronger on higher rarities
    (let ((ray (new-layer image "rays" W H LAYER-MODE-SCREEN (+ 22 (* 7 rarity))))
          (n (+ 4 rarity)))
      (let loop ((k 0))
        (if (< k n)
            (let* ((ax (between r (* W 0.3) (* W 0.7)))
                   (dx (between r (* W -0.6) (* W 0.6)))
                   (w (between r (* W 0.04) (* W 0.12))))
              (fill-poly image ray (list ax (* H -0.1) (+ ax dx (- w)) H (+ ax dx w) H) (scale-color light (between r 0.35 0.7)))
              (loop (+ k 1)))))
      (plug-in-gauss RUN-NONINTERACTIVE image ray 18 18 0))
    ; bokeh
    (let ((bk (new-layer image "bokeh" W H LAYER-MODE-SCREEN 70))
          (n (+ 14 (* 3 rarity))))
      (let loop ((k 0))
        (if (< k n)
            (let ((rad (between r (* W 0.012) (* W 0.05))))
              (fill-ellipse image bk (between r 0 W) (between r 0 H) rad rad (scale-color glow (between r 0.18 0.55)) (+ 2 (* rad 0.25)))
              (loop (+ k 1))))))
    ; motifs of the element
    (let ((mo (new-layer image "motif" W H LAYER-MODE-SCREEN 85)))
      (cond
       ((equal? element "ember")   ; rising embers: small hot dots, bigger low and smaller high
        (let loop ((k 0)) (if (< k 46) (let* ((y (between r 0 H)) (s (+ 1.5 (* 5 (/ y H) (r)))))
          (fill-ellipse image mo (between r 0 W) y s (* s 1.3) (scale-color glow (between r 0.7 1.2)) 1.5) (loop (+ k 1))))))
       ((equal? element "tide")    ; bubble rings
        (let loop ((k 0)) (if (< k 16) (let* ((x (between r 0 W)) (y (between r 0 H)) (s (between r (* W 0.012) (* W 0.04))))
          (fill-ellipse image mo x y s s (scale-color light 0.85) 0)
          (gimp-image-select-ellipse image CHANNEL-OP-REPLACE (+ (- x s) 2.4) (+ (- y s) 2.4) (- (* 2 s) 4.8) (- (* 2 s) 4.8))
          (gimp-edit-clear mo) (gimp-selection-none image)
          (loop (+ k 1))))))
       ((equal? element "grove")   ; drifting leaf shapes
        (let loop ((k 0)) (if (< k 18) (let* ((x (between r 0 W)) (y (between r 0 H)) (s (between r (* W 0.012) (* W 0.032))))
          (fill-poly image mo (list x (- y (* s 2.2)) (+ x (* s 1.1)) y x (+ y (* s 2.2)) (- x (* s 1.1)) y) (scale-color light (between r 0.5 0.9)))
          (loop (+ k 1))))))
       ((equal? element "gale")    ; long thin wind streaks
        (let loop ((k 0)) (if (< k 16) (let* ((x (between r 0 W)) (y (between r 0 H)) (len (between r (* W 0.1) (* W 0.3))))
          (fill-ellipse image mo x y len (between r 1.2 2.6) (scale-color light (between r 0.5 1.0)) 1.5)
          (loop (+ k 1))))))
       ((equal? element "umbra")   ; four-point twinkles
        (let loop ((k 0)) (if (< k 16) (let* ((x (between r 0 W)) (y (between r 0 H)) (s (between r (* W 0.012) (* W 0.04))))
          (fill-poly image mo (list x (- y (* s 2.2)) (+ x (* s 0.35)) (- y (* s 0.35)) (+ x (* s 2.2)) y (+ x (* s 0.35)) (+ y (* s 0.35)) x (+ y (* s 2.2)) (- x (* s 0.35)) (+ y (* s 0.35)) (- x (* s 2.2)) y (- x (* s 0.35)) (- y (* s 0.35))) (scale-color glow (between r 0.6 1.1)))
          (loop (+ k 1))))))
       (else                       ; aurum: diamonds of light
        (let loop ((k 0)) (if (< k 22) (let* ((x (between r 0 W)) (y (between r 0 H)) (s (between r (* W 0.008) (* W 0.026))))
          (fill-poly image mo (list x (- y (* s 1.6)) (+ x s) y x (+ y (* s 1.6)) (- x s) y) (scale-color glow (between r 0.6 1.1)))
          (loop (+ k 1)))))))
      (plug-in-gauss RUN-NONINTERACTIVE image mo 0.8 0.8 0))
    ; the ground: a lit patch where the creature stands
    (let ((fl (new-layer image "floor" W H LAYER-MODE-SCREEN 55)))
      (fill-ellipse image fl (* W 0.5) (* H 0.82) (* W 0.4) (* H 0.07) (scale-color light 0.8) (* W 0.04)))))

(define (compose-one job)
  (let* ((id (list-ref job 0)) (in-path (list-ref job 1)) (out-path (list-ref job 2)) (size (list-ref job 3))
         (rarity (list-ref job 4)) (seed (list-ref job 5)) (dark (list-ref job 6)) (mid (list-ref job 7))
         (light (list-ref job 8)) (glow (list-ref job 9)) (element (list-ref job 10))
         (r (rng-make seed))
         (src (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (W (car (gimp-image-width src)))
         (H (car (gimp-image-height src)))
         (image (car (gimp-image-new W H RGB))))
    (paint-backdrop image W H rarity r dark mid light glow element)
    ; the creature: a glow behind it, a contact shadow, then the render itself
    (let* ((crt (car (gimp-layer-new-from-drawable (car (gimp-image-get-active-layer src)) image)))
           (shadow (new-layer image "shadow" W H LAYER-MODE-MULTIPLY 70)))
      (gimp-image-insert-layer image crt 0 -1)
      (fill-ellipse image shadow (* W 0.5) (* H 0.812) (* W (if (>= rarity 3) 0.27 0.2)) (* H 0.034) '(0 0 0) (* W 0.02))
      (plug-in-gauss RUN-NONINTERACTIVE image shadow (* W 0.02) (* W 0.012) 0)
      (let ((halo (car (gimp-layer-copy crt FALSE))))
        (gimp-image-insert-layer image halo 0 -1)
        (gimp-layer-set-mode halo LAYER-MODE-SCREEN)
        (gimp-layer-set-opacity halo (+ 55 (* 8 rarity)))
        (plug-in-gauss RUN-NONINTERACTIVE image halo (* W 0.055) (* W 0.055) 0)
        (gimp-drawable-colorize-hsl halo 0 0 0)
        (gimp-context-set-foreground glow)
        (gimp-drawable-edit-fill halo FILL-FOREGROUND)
        (gimp-image-lower-item image halo)
        (gimp-image-lower-item image halo))
      ; make sure the order is: backdrop..., shadow, halo, creature
      (gimp-image-raise-item-to-top image crt))
    ; vignette
    (let ((vg (new-layer image "vignette" W H LAYER-MODE-NORMAL 78)))
      (gimp-context-set-foreground '(0 0 0))
      (gimp-context-set-gradient "FG to Transparent")
      (gimp-edit-blend vg BLEND-FG-TRANSPARENT LAYER-MODE-NORMAL GRADIENT-RADIAL 100 0 REPEAT-NONE TRUE FALSE 1 0 TRUE
                       (* W 0.5) (* H 0.5) (* W 0.5) (* H -0.18)))
    (let ((flat (car (gimp-image-merge-visible-layers image CLIP-TO-IMAGE))))
      ; bloom: a blurred copy of the brightest parts, screened back on
      (let ((bl (car (gimp-layer-copy flat FALSE))))
        (gimp-image-insert-layer image bl 0 -1)
        (gimp-drawable-levels bl HISTOGRAM-VALUE 0.62 1.0 TRUE 1.0 0.0 1.0 TRUE)
        (plug-in-gauss RUN-NONINTERACTIVE image bl (* W 0.03) (* W 0.03) 0)
        (gimp-layer-set-mode bl LAYER-MODE-SCREEN)
        (gimp-layer-set-opacity bl 38))
      (let ((flat2 (car (gimp-image-flatten image))))
        (plug-in-rgb-noise RUN-NONINTERACTIVE image flat2 TRUE FALSE 0.07 0.07 0.07 0)
        (gimp-image-scale-full image size size INTERPOLATION-CUBIC)
        (file-png-save-defaults RUN-NONINTERACTIVE image flat2 out-path out-path)))
    (gimp-image-delete image)
    (gimp-image-delete src)))

(define (compose-all jobs-path)
  (load jobs-path)
  (for-each compose-one *jobs*))
