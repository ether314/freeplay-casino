// Writes a Pack Rip set's creature table as JSON for the Blender and GIMP scripts: node tools/assets/packrip/export-creatures.mjs OUT.json [set id, default glowfen]
// The JS table (js/games/packrip-cards.js) stays the one source of truth; the renderers only read this copy.
import { writeFileSync } from 'node:fs';
import { SETS, setById, RARITY_IDS, elementOf } from '../../../js/games/packrip-cards.js';
const set = setById(process.argv[3] || SETS[0].id);
const out = set.creatures.map((c) => ({ id: c.id, set: set.id, name: c.name, rarity: c.rarity, rarityId: RARITY_IDS[c.rarity], hue: c.hue, body: c.body, feature: c.feature, element: elementOf(c.hue) }));
writeFileSync(process.argv[2] || 'creatures.json', JSON.stringify(out));
console.log(out.length + ' ' + set.id + ' creatures written');
