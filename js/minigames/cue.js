// Sound cues for the mini-games. The feel lane owns the sounds (js/audio.js); this module only chooses which existing
// effect to play for a hit, a miss, a loss of life, a finish and a new best. Nothing plays unless the player has
// turned sound on, because sfx() in audio.js checks that itself.
import { sfx } from '../audio.js';
import { getState } from '../store.js';
import { reducedMotion } from '../ui.js';

export const hit = () => sfx('chime'); // a good hit: a gem caught, a pair found, a correct step
export const tap = () => sfx('click'); // a neutral press: a stop, a step in a sequence
export const miss = () => sfx('tick'); // a small miss: a missed gem, a stray tap
export const lose = () => {
  sfx('bust'); // a life lost: a bomb, a wrong gem, an early tap
  buzz();
};
// A short shake of the phone with it, where the phone can, and not for someone who asked for less motion or fewer shakes.
function buzz() {
  if (getState().settings.reducedEffects || reducedMotion()) return;
  try { navigator.vibrate?.(60); } catch { /* no vibration here: nothing to do */ }
}
export const finish = (ok) => sfx(ok ? 'win' : 'lose'); // the round is over
export const best = () => sfx('bonus'); // a new personal best
// Gem Echo's four gems each have their own note (C, E, G and the C above: the chime's pentatonic steps), so a sequence
// can be remembered by ear as well as by colour.
const GEM_NOTES = [0, 2, 3, 5];
export const note = (gem) => sfx('chime', GEM_NOTES[gem]);
