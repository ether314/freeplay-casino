// Writes the Pack Rip creature table as JSON for the Blender and GIMP scripts: node tools/assets/packrip/export-creatures.mjs OUT.json
// The JS table (js/games/packrip-cards.js) stays the one source of truth; the renderers only read this copy.
import { writeFileSync } from 'node:fs';
import { CREATURES, RARITY_IDS, elementOf } from '../../../js/games/packrip-cards.js';
const out = CREATURES.map((c) => ({ id: c.id, name: c.name, rarity: c.rarity, rarityId: RARITY_IDS[c.rarity], hue: c.hue, body: c.body, feature: c.feature, element: elementOf(c.hue) }));
writeFileSync(process.argv[2] || 'creatures.json', JSON.stringify(out));
console.log(out.length + ' creatures written');
