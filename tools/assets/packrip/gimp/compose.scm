; Pack Rip card art, the GIMP stage (art lane). For each job it paints the backdrop of the creature's element (a lit gradient, soft clouds,
; light rays, bokeh and a few motifs that belong to the element), puts the Blender render on it with a glow behind it and a contact shadow
; under it, then a vignette, a soft bloom and a little film grain, and writes a PNG. tools/assets/packrip/compose.py writes the job list and runs it.
;
; A job is (id in-path out-path size rarity seed dark mid light glow element [theme]); the theme is "night" (Starfall) or "frost" (Frostveil); the colors are (r g b) lists in 0-255.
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

; Starfall's sky: the element's backdrop pulled toward night blue, a field of stars and sparkles, and for the rarer cards a crescent moon.
(define (night-sky image W H rarity r light glow)
  (let ((nt (new-layer image "night" W H LAYER-MODE-NORMAL 64)))
    ; deep indigo overhead, a lighter blue-violet toward the horizon
    (gimp-context-set-foreground '(8 10 76))
    (gimp-context-set-background '(58 52 150))
    (gimp-context-set-gradient "FG to BG (RGB)")
    (gimp-edit-blend nt BLEND-FG-BG-RGB LAYER-MODE-NORMAL GRADIENT-LINEAR 100 0 REPEAT-NONE FALSE FALSE 1 0 TRUE
                     (* W 0.5) 0 (* W 0.5) (* H 0.85)))
  (let ((st (new-layer image "stars" W H LAYER-MODE-SCREEN 100)) (u (/ W 768.0)))
    (let loop ((k 0))
      (if (< k 110)
          (let ((rad (* u (between r 0.8 2.4))))
            (fill-ellipse image st (between r 0 W) (between r 0 (* H 0.8)) rad rad (scale-color '(255 248 226) (between r 0.35 1.0)) 0)
            (loop (+ k 1)))))
    (let loop ((k 0))
      (if (< k (+ 5 rarity))
          (let* ((x (between r (* W 0.06) (* W 0.94))) (y (between r (* H 0.05) (* H 0.7))) (a (* u (between r 7 16))))
            (fill-poly image st (list x (- y a) (+ x (* a 0.16)) (- y (* a 0.16)) (+ x a) y (+ x (* a 0.16)) (+ y (* a 0.16)) x (+ y a) (- x (* a 0.16)) (+ y (* a 0.16)) (- x a) y (- x (* a 0.16)) (- y (* a 0.16))) '(255 244 200))
            (loop (+ k 1)))))
    (plug-in-gauss RUN-NONINTERACTIVE image st 0.5 0.5 0))
  (if (>= rarity 2)
      (let ((mg (new-layer image "moonglow" W H LAYER-MODE-SCREEN 92)) (mn (new-layer image "moon" W H LAYER-MODE-SCREEN 92)) (cx (* W 0.8)) (cy (* H 0.17)) (rr (* W 0.07)))
        ; the glow has a layer of its own: the crescent's cut-out must not erase it
        (fill-ellipse image mg cx cy (* rr 2.6) (* rr 2.6) (scale-color glow 0.35) (* rr 1.6))
        (fill-ellipse image mn cx cy rr rr '(255 244 205) 0)
        (gimp-image-select-ellipse image CHANNEL-OP-REPLACE (+ (- cx rr) (* rr 0.55)) (- (- cy rr) (* rr 0.18)) (* rr 2) (* rr 2))
        (gimp-edit-clear mn)
        (gimp-selection-none image))))


; Frostveil's sky: the element's backdrop pulled toward winter blue, drifting snow and six-armed snowflakes, from Rare up ribbons of aurora, and a snow drift where the creature stands.
; Every shape is kept wholly inside the canvas (see the note in glitter.scm: a shape that selects nothing fills the whole layer).
(define (flake image layer x y a color)
  (let loop ((k 0))
    (if (< k 3)
        (let* ((t (* k 1.0472)) (c (cos t)) (s (sin t)) (w (* a 0.13)))
          (fill-poly image layer (list (+ x (* a c)) (+ y (* a s)) (+ x (* w (- s))) (+ y (* w c)) (- x (* a c)) (- y (* a s)) (- x (* w (- s))) (- y (* w c))) color)
          (loop (+ k 1))))))

(define (ribbon image layer W y0 amp phase thick color)
  (let* ((n 10)
         (top (let loop ((k 0) (acc '())) (if (> k n) (reverse acc) (loop (+ k 1) (cons (+ y0 (* amp (sin (+ (* k 0.8) phase)))) (cons (* k (/ W n 1.0)) acc))))))
         (bot (let loop ((k n) (acc '())) (if (< k 0) (reverse acc) (loop (- k 1) (cons (+ y0 thick (* amp (sin (+ (* k 0.8) phase 0.5)))) (cons (* k (/ W n 1.0)) acc)))))))
    (fill-poly image layer (append top bot) color)))

(define (frost-sky image W H rarity r light glow)
  (let ((fr (new-layer image "frost" W H LAYER-MODE-NORMAL 74)))
    (gimp-context-set-foreground '(212 238 254))
    (gimp-context-set-background '(88 158 220))
    (gimp-context-set-gradient "FG to BG (RGB)")
    (gimp-edit-blend fr BLEND-FG-BG-RGB LAYER-MODE-NORMAL GRADIENT-LINEAR 100 0 REPEAT-NONE FALSE FALSE 1 0 TRUE (* W 0.5) 0 (* W 0.5) (* H 0.85)))
  (if (>= rarity 2)
      (let ((au (new-layer image "aurora" W H LAYER-MODE-SCREEN (min 90 (+ 36 (* 8 rarity))))))
        (ribbon image au W (* H 0.2) (* H 0.045) (between r 0 6) (* H 0.13) '(110 255 190))
        (if (>= rarity 4) (ribbon image au W (* H 0.3) (* H 0.05) (between r 0 6) (* H 0.1) '(190 140 255)))
        (plug-in-gauss RUN-NONINTERACTIVE image au (* W 0.035) (* W 0.035) 0)))
  (let ((sn (new-layer image "snow" W H LAYER-MODE-NORMAL 92)) (u (/ W 768.0)))
    (let loop ((k 0))
      (if (< k 120)
          (let* ((rad (* u (between r 1.0 3.2))) (x (between r (+ rad 3) (- W rad 3))) (y (between r (+ rad 3) (* H 0.82))))
            (fill-ellipse image sn x y rad rad (scale-color '(240 248 255) (between r 0.6 1.0)) 0)
            (loop (+ k 1)))))
    (let loop ((k 0))
      (if (< k (+ 4 rarity))
          (let* ((a (* u (between r 9 20))) (x (between r (+ a 6) (- W a 6))) (y (between r (+ a 6) (* H 0.7))))
            (flake image sn x y a '(248 252 255))
            (loop (+ k 1)))))
    (plug-in-gauss RUN-NONINTERACTIVE image sn 0.6 0.6 0))
  (let ((dr (new-layer image "drift" W H LAYER-MODE-NORMAL 88)))
    (fill-ellipse image dr (* W 0.5) (* H 0.99) (* W 0.78) (* H 0.2) '(244 250 255) (* W 0.03))))

(define (paint-backdrop image W H rarity r dark mid light glow element theme)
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
    (if (equal? theme "night") (night-sky image W H rarity r light glow))
    (if (equal? theme "frost") (frost-sky image W H rarity r light glow))
    ; the ground: a lit patch where the creature stands
    (let ((fl (new-layer image "floor" W H LAYER-MODE-SCREEN 55)))
      (fill-ellipse image fl (* W 0.5) (* H 0.82) (* W 0.4) (* H 0.07) (scale-color light 0.8) (* W 0.04)))))

(define (compose-one job)
  (let* ((id (list-ref job 0)) (in-path (list-ref job 1)) (out-path (list-ref job 2)) (size (list-ref job 3))
         (rarity (list-ref job 4)) (seed (list-ref job 5)) (dark (list-ref job 6)) (mid (list-ref job 7))
         (light (list-ref job 8)) (glow (list-ref job 9)) (element (list-ref job 10)) (theme (if (> (length job) 11) (list-ref job 11) ""))
         (r (rng-make seed))
         (src (car (gimp-file-load RUN-NONINTERACTIVE in-path in-path)))
         (W (car (gimp-image-width src)))
         (H (car (gimp-image-height src)))
         (image (car (gimp-image-new W H RGB))))
    (paint-backdrop image W H rarity r dark mid light glow element theme)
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
        ; Glowfen's halo fills the whole frame (that wash is part of the shipped look, and it would drown a night sky). The night theme masks the fill
        ; with the blurred creature's own alpha, so only the glow around the creature is tinted.
        (if (or (equal? theme "night") (equal? theme "frost"))
            (let ((mk (car (gimp-layer-create-mask halo ADD-MASK-ALPHA))))
              (gimp-layer-add-mask halo mk)
              (gimp-layer-set-edit-mask halo FALSE)
              (gimp-layer-set-opacity halo (min 100 (+ 74 (* 5 rarity))))))
        (gimp-drawable-edit-fill halo FILL-FOREGROUND)
        (gimp-image-lower-item image halo)
        (gimp-image-lower-item image halo))
      ; make sure the order is: backdrop..., shadow, halo, creature
      (gimp-image-raise-item-to-top image crt))
    ; vignette
    (let ((vg (new-layer image "vignette" W H LAYER-MODE-NORMAL (if (equal? theme "frost") 40 78))))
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
