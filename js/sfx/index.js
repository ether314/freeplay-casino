// The effect packs: one file each, so adding effects means editing only that file. js/audio.js installs them.
// A pack is a function of the synth kit ({ tone, noise, INST, DRUM, parseMelody, midi, mtof, build, bus }):
//   (kit) => ({ sfx: { name(t, arg) {} }, priority: { name: n } })
// An effect schedules all its sound when it is called, from time t, into kit.bus() with the kit's tone, noise, INST and DRUM, and
// is silent two seconds later (tools/playtest/sfx-length.cjs). Priorities are js/audio.js's PRIORITY; a name not given is 1.
import lounge from './lounge.js';
import families from './families.js';
import arcade from './arcade.js';
import orchestra from './orchestra.js';

export const SFX_PACKS = [lounge, families, arcade, orchestra];
