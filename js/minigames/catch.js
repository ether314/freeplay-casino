// Gem Catch: move the basket with the mouse, a touch drag, the arrow keys or A and D. Gems fall; catch them.
// Crowns are worth 30. A gem you miss, or a bomb you catch, costs a life. Three lives, then the round ends.
// Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, newBestHeading, preload } from './frame.js';
import * as cue from './cue.js';

const ID = 'catch';
const W = 300;
const H = 380;
const BASKET_W = 74;
const BASKET_Y = H - 26;
const LIVES = 3;
const KEY_SPEED = 380; // px per second while an arrow key is held
const PTS = { gem: 10, crown: 30 };

export const scoreFor = (points) => Math.max(0, points);

export function mount(root, ctx) {
  preload(['assets/pieces/gem-diamond.webp', 'assets/symbols-3d/webp/crown-128.webp', 'assets/pieces/bomb.webp', 'assets/catch/basket.webp']);
  const fr = frame({
    title: 'Gem Catch',
    timeLabel: 'Lives',
    rules: 'Move the basket with the mouse, a touch drag, the arrow keys or A and D. Catch gems (+10) and crowns (+30). A missed gem or a bomb costs a life. Three lives. Switch away and the round waits for you.',
  });
  root.append(fr.el);
  fr.best.textContent = String(store.getState().arcade.best[ID] ?? 0);
  fr.time.textContent = '';

  const field = h('div', { class: 'gc-field', tabindex: '0', role: 'application', 'aria-label': 'Basket: slide with the mouse, a touch drag or the left and right arrow keys' });
  const basket = h('div', { class: 'gc-basket', 'aria-hidden': 'true' });
  field.append(basket);
  fr.board.append(field);

  let items = []; // { el, x, y, kind, speed }
  let basketX = (W - BASKET_W) / 2;
  let keyDir = 0;
  let score = 0;
  let lives = LIVES;
  let running = false;
  let raf = 0;
  let last = 0;
  let spawnTimer = 0;
  let elapsed = 0;

  // Lives are shown in the HUD's Time stat ("2 lives"), so the board has no separate lives box.
  // the last life needs no line of its own: the result follows at once
  const sayLives = () => { if (lives > 0) fr.say(`Lost a life. ${lives} ${lives === 1 ? 'life' : 'lives'} left.`); };
  const drawLives = () => {
    fr.time.textContent = `${Math.max(0, lives)} ${lives === 1 ? 'life' : 'lives'}`;
  };
  const placeBasket = () => {
    basket.style.transform = `translate(${basketX}px, ${BASKET_Y}px)`;
  };

  function spawn() {
    if (!running) return;
    const r = Math.random();
    const kind = r < 0.16 ? 'bomb' : r < 0.26 ? 'crown' : 'gem';
    const el = h('div', { class: 'gc-item ' + kind }, kind === 'bomb' ? h('span', { class: 'wg-bomb', 'aria-hidden': 'true' }) : h('img', { src: kind === 'crown' ? 'assets/symbols-3d/webp/crown-128.webp' : 'assets/pieces/gem-diamond.webp', alt: '', draggable: 'false' }));
    field.append(el);
    const x = Math.random() * (W - 28);
    const speed = Math.min(230, 90 + elapsed * 2.2) * (0.85 + Math.random() * 0.3);
    el.style.setProperty('--trail', `${Math.round(Math.max(0, speed - 90) / 5)}px`); // the faster it falls, the longer its trail
    items.push({ el, x, y: -30, kind, speed });
    el.style.transform = `translate(${x}px, -30px)`;
    const gap = Math.max(380, 900 - elapsed * 9);
    spawnTimer = fr.later(spawn, gap);
  }

  // `linger` keeps a caught bomb on screen for a moment, so the hit is seen; it is out of play at once.
  function removeItem(it, linger = 0) {
    if (linger) setTimeout(() => it.el.remove(), linger);
    else it.el.remove();
    items = items.filter((x) => x !== it);
  }

  // What happened, shown where it happened: "+10" over the basket, "-1 life" where the gem or the bomb struck.
  function note(text, x, y, cls) {
    const el = h('span', { class: 'gc-pop ' + cls, 'aria-hidden': 'true', text });
    el.style.left = `${Math.max(2, Math.min(W - 70, x))}px`;
    el.style.top = `${y}px`;
    field.append(el);
    setTimeout(() => el.remove(), 650);
  }
  let goldTimer = 0;
  function flashGold() {
    basket.classList.add('gold');
    clearTimeout(goldTimer);
    goldTimer = setTimeout(() => basket.classList.remove('gold'), 450);
  }
  let hurtTimer = 0;
  let roundCrowns = 0; // crowns caught this round, named on the result
  let roundBombs = 0; // bombs that landed in the basket this round, named on the result
  function hurt(x, y) {
    note('-1 life', x, y, 'bad');
    field.classList.add('gc-hurt');
    clearTimeout(hurtTimer);
    hurtTimer = setTimeout(() => field.classList.remove('gc-hurt'), 350);
  }

  function hud() {
    fr.score.textContent = String(score);
    drawLives();
  }

  function frameLoop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    if (keyDir) {
      basketX = Math.max(0, Math.min(W - BASKET_W, basketX + keyDir * KEY_SPEED * dt));
      placeBasket();
    }
    for (const it of [...items]) {
      it.y += it.speed * dt;
      it.el.style.transform = `translate(${it.x}px, ${it.y}px)`;
      const caught = it.y + 26 >= BASKET_Y && it.y <= BASKET_Y + 26 && it.x + 28 > basketX && it.x < basketX + BASKET_W;
      if (caught && it.kind === 'crown' && !store.getState().settings.reducedEffects) flashGold();
      if (caught) {
        if (it.kind === 'bomb') {
          lives -= 1; // the buzz is the feel layer's (js/fx.js watches the lives drop)
          roundBombs += 1;
          it.el.classList.add('hit');
          hurt(basketX + 8, BASKET_Y - 34);
          sayLives();
        } else {
          score += PTS[it.kind];
          note(`+${PTS[it.kind]}`, basketX + 18, BASKET_Y - 34, 'good');
          if (it.kind === 'crown') {
            store.addLifetime('crowns', 1); // lifetime crowns caught over all rounds
            roundCrowns += 1;
          }
        }
        removeItem(it, it.kind === 'bomb' ? 150 : 0);
        hud();
        if (lives <= 0) return finish();
      } else if (it.y > H) {
        if (it.kind !== 'bomb') {
          lives -= 1;
          cue.miss();
          hurt(it.x, H - 40);
          sayLives();
          hud();
          removeItem(it);
          if (lives <= 0) return finish();
        } else {
          removeItem(it);
        }
      }
    }
    raf = requestAnimationFrame(frameLoop);
  }

  function setFromPointer(e) {
    const rect = field.getBoundingClientRect();
    // the field is drawn smaller on a phone held sideways, so the pointer is read back into the field's own units
    const x = (e.clientX - rect.left) * (rect.width ? W / rect.width : 1);
    basketX = Math.max(0, Math.min(W - BASKET_W, x - BASKET_W / 2));
    placeBasket();
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    roundCrowns = 0;
    roundBombs = 0;
    items.forEach((it) => it.el.remove());
    items = [];
    field.querySelectorAll('.gc-pop, .gc-item').forEach((el) => el.remove());
    field.classList.remove('gc-hurt');
    fr.clock.clear();
    basketX = (W - BASKET_W) / 2;
    placeBasket();
    score = 0;
    lives = LIVES;
    elapsed = 0;
    keyDir = 0;
    fr.hide();
    hud();
    running = true;
    last = performance.now();
    spawn();
    raf = requestAnimationFrame(frameLoop);
  }

  function finish() {
    running = false;
    cancelAnimationFrame(raf);
    fr.clock.cancel(spawnTimer);
    items.forEach((it) => it.el.remove());
    items = [];
    const s = scoreFor(score);
    const xp = 10 + Math.min(40, Math.floor(s / 10));
    const r = store.recordArcade(ID, s, xp);
    store.addLifetime('catchGames', 1); // lifetime Gem Catch games finished
    cue.finish(s > 0);
    if (r.newBest && s > 0) cue.best();
    fr.best.textContent = String(r.best);
    lives = 0;
    drawLives();
    const heading = r.newBest && s > 0 ? newBestHeading(r, s) : 'Out of lives';
    const crowns = roundCrowns ? ` ${roundCrowns} ${roundCrowns === 1 ? 'crown' : 'crowns'} among them.` : '';
    const bombs = roundBombs ? ` ${roundBombs} ${roundBombs === 1 ? 'bomb' : 'bombs'} hit the basket.` : '';
    fr.show(heading, `You caught ${s} points and earned ${xp} XP.${crowns}${bombs}`, [
      { label: 'Play again', primary: true, onClick: start },
      { label: 'Lobby', onClick: () => (location.hash = '#/') },
    ]);
  }

  // Pointer or touch drag moves the basket; touch-action is none on the field so a drag does not scroll the page.
  const onMove = (e) => {
    if (running && !fr.clock.paused) setFromPointer(e);
  };
  field.addEventListener('pointermove', onMove);
  field.addEventListener('pointerdown', onMove);
  field.addEventListener('pointerleave', onMove); // a fast mouse leaves between two moves: the basket still reaches that edge

  // the arrows, or A and D (by where they sit on the keyboard); a chord such as Ctrl+D is the browser's
  const STEER = { ArrowLeft: -1, ArrowRight: 1, KeyA: -1, KeyD: 1 };
  const onKeyDown = (e) => {
    if (!running || !(e.code in STEER) || e.ctrlKey || e.metaKey || e.altKey) return;
    keyDir = STEER[e.code];
    e.preventDefault();
  };
  const onKeyUp = (e) => {
    if (keyDir === STEER[e.code]) keyDir = 0;
  };
  // a key released while the window is away sends no keyup, so the basket stops at once
  const onBlur = () => {
    keyDir = 0;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  fr.clock.onPause(() => {
    keyDir = 0;
    cancelAnimationFrame(raf);
  });
  fr.clock.onResume(() => {
    if (!running) return;
    last = performance.now();
    raf = requestAnimationFrame(frameLoop);
  });

  placeBasket();
  drawLives();
  const toBeat = store.getState().arcade.best[ID];
  fr.show('Gem Catch', 'Gems fall from the top. Slide the basket under them. Three lives: a missed gem or a bomb costs one.' + (toBeat ? ` Your best: ${toBeat} points.` : ''), [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      fr.dispose();
    },
  };
}

/** Tile art for the lobby: a basket under three falling gems. */
export const art = () =>
  h(
    'div',
    { class: 'art art-catch' },
    h('div', { class: 'art-rays' }),
    h('div', { class: 'gc-tile' }, h('span', { class: 'gc-drop g1' }), h('span', { class: 'gc-drop g2' }), h('span', { class: 'gc-drop g3' }), h('span', { class: 'gc-basket-art' })),
  );
