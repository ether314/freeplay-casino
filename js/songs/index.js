// The song packs: one file each, so adding songs means editing only that file. js/audio.js installs them.
// A pack is a function of the synth kit ({ tone, noise, INST, DRUM, parseMelody, midi, mtof, build, bus }):
//   (kit) => ({ songs: { name: definition }, screens: { routeId: name }, modes: { mode: [name] } })
// A definition is a loop as in js/audio.js's TRACKS (or what kit.build() returns, js/audio-extra.js). screens gives a route that
// song in place of the one it would have had ('' is the lobby); a list of names is taken in turn, one each time the screen opens.
// modes adds songs to a sound mode (js/sound-modes.js). A song name that is taken is refused.
import lounge from './lounge.js';
import families from './families.js';
import arcade from './arcade.js';
import orchestra from './orchestra.js';

export const SONG_PACKS = [lounge, families, arcade, orchestra];
