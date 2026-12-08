// Pack Rip's cards: 81 original creatures of the Glowfen, each drawn as a small SVG from a few numbers (color, body, a feature).
// Nothing here is taken from any other card game: the names and the drawings are this project's own. The art lane can replace
// `creatureSvg` with better pictures later; the rest of the game only calls it.
// Each entry: [name, hue, body, feature]. body 0 round, 1 tall, 2 wide, 3 teardrop, 4 spiky. feature 0 ears, 1 horns, 2 wings, 3 antlers, 4 tail, 5 crest, 6 fins, 7 halo.
const LIST = {
  common: [
    ['Mossling', 105, 0, 0], ['Puddlewick', 195, 3, 6], ['Thistlepup', 285, 4, 0], ['Burrowby', 28, 2, 0],
    ['Dewmoth', 170, 1, 2], ['Cinderwren', 12, 0, 2], ['Fernlet', 135, 3, 5], ['Gloamtoad', 250, 2, 4],
    ['Pebblekin', 40, 0, 5], ['Sootsprite', 270, 4, 4], ['Marshpip', 160, 1, 6], ['Tumblebug', 55, 2, 5],
    ['Cloverhog', 120, 2, 0], ['Drizzlefin', 210, 3, 6], ['Bramblet', 18, 4, 1], ['Wispcap', 300, 0, 5],
    ['Nettlemouse', 75, 0, 0], ['Gigglegrub', 90, 3, 5], ['Plumeowl', 240, 1, 2], ['Rustbeetle', 20, 2, 1],
    ['Cloudkit', 205, 0, 2], ['Pipwhistle', 60, 3, 6], ['Dandelgrub', 52, 1, 5], ['Soggytoad', 130, 2, 4],
    ['Windsnail', 185, 0, 5], ['Crumblepaw', 30, 2, 0], ['Twiglet', 100, 4, 3], ['Hushmoth', 280, 1, 2],
  ],
  uncommon: [
    ['Lanternewt', 50, 3, 4], ['Quillfox', 22, 4, 0], ['Brinehound', 200, 1, 0], ['Mirthmole', 330, 2, 5],
    ['Glimmerfrog', 145, 0, 6], ['Hollowbat', 265, 1, 2], ['Dunefawn', 35, 3, 3], ['Frostpaw', 190, 2, 0],
    ['Cobblebear', 25, 2, 1], ['Reedheron', 95, 1, 5], ['Thornbuck', 85, 4, 3], ['Ashotter', 0, 3, 6],
    ['Cindertortoise', 8, 2, 5], ['Larkspur Fox', 290, 3, 0], ['Gullwing', 200, 0, 2],
    ['Galeram', 195, 1, 1], ['Prismfinch', 320, 0, 2], ['Mosswhale', 140, 2, 6], ['Embermare', 14, 1, 3], ['Skywren', 215, 3, 2], ['Briarhound', 100, 4, 0],
  ],
  rare: [
    ['Emberstag', 15, 1, 3], ['Tidecaller', 205, 3, 6], ['Stormfinch', 225, 0, 2], ['Moonmoth', 255, 1, 2],
    ['Runehare', 300, 3, 0], ['Gilded Crane', 45, 1, 5], ['Amberlynx', 32, 2, 0], ['Mistwolf', 215, 4, 0],
    ['Jadeserpent', 150, 3, 5], ['Opalmoth', 310, 1, 2],
    ['Zephyrstag', 190, 1, 3], ['Thunderlynx', 55, 2, 0], ['Dewdrake', 175, 3, 1], ['Quillbear', 28, 4, 0],
  ],
  epic: [
    ['Solwyrm', 40, 3, 1], ['Duskphoenix', 350, 1, 2], ['Glacierhart', 185, 1, 3], ['Thornaur', 110, 4, 1], ['Voidpuma', 275, 2, 0], ['Coralstag', 5, 1, 3], ['Cirruswyrm', 200, 3, 2], ['Magmaboar', 10, 2, 1], ['Starlitowl', 250, 1, 7],
  ],
  legend: [['Eclipse Drake', 280, 4, 2], ['Aurora Whale', 170, 2, 6], ['Sunforge Lion', 30, 2, 5], ['Tempest Roc', 220, 1, 2], ['Cloudleviathan', 210, 3, 6], ['Dawnphoenix', 20, 1, 2]],
  mythic: [['The Hollow King', 262, 1, 7], ['Genesis Wyrm', 48, 3, 7], ['The Skyreach Sovereign', 195, 1, 7]],
};

/** Every creature as { id, name, rarity (index into RARITIES), hue, body, feature }. */
export const RARITY_IDS = ['common', 'uncommon', 'rare', 'epic', 'legend', 'mythic'];
export const CREATURES = [];
RARITY_IDS.forEach((rid, rarity) => LIST[rid].forEach(([name, hue, body, feature]) => CREATURES.push({ id: CREATURES.length, name, rarity, hue, body, feature })));

/** The creatures of one rarity index. */
export const creaturesOf = (rarity) => CREATURES.filter((c) => c.rarity === rarity);

// body outlines on a 100 by 100 canvas
const BODY = [
  'M50 26c19 0 31 14 31 31s-12 27-31 27-31-10-31-27 12-31 31-31z',
  'M50 14c16 0 24 18 24 40 0 20-9 32-24 32S26 74 26 54c0-22 8-40 24-40z',
  'M50 36c24 0 38 9 38 24 0 14-14 22-38 22S12 74 12 60c0-15 14-24 38-24z',
  'M50 18c8 14 30 22 30 46 0 14-13 22-30 22S20 78 20 64c0-24 22-32 30-46z',
  'M50 22l9 10 13-4 1 14 13 6-9 11 4 14-15 1-8 12-8-12-15-1 4-14-9-11 13-6 1-14 13 4z',
];

// the feature drawn behind the body; `c` is the feature color, `d` a darker one
const FEATURE = [
  (c) => `<path d="M30 34 24 12 42 28zM70 34 76 12 58 28z" fill="${c}"/>`,
  (c) => `<path d="M34 30c-8-4-10-14-6-22 4 8 12 10 14 16zM66 30c8-4 10-14 6-22-4 8-12 10-14 16z" fill="${c}"/>`,
  (c) => `<path d="M26 56C6 44 4 26 6 20c14 4 24 14 28 28zM74 56c20-12 22-30 20-36-14 4-24 14-28 28z" fill="${c}" opacity=".9"/>`,
  (c) => `<path d="M38 28 30 10M30 10l-8 4M34 18l-8-2M62 28l8-18M70 10l8 4M66 18l8-2" stroke="${c}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  (c) => `<path d="M78 70c14-2 18-16 12-26-2 10-8 14-16 16z" fill="${c}"/>`,
  (c) => `<path d="M50 10 44 26h12zM38 16 36 30h10zM62 16 64 30H54z" fill="${c}"/>`,
  (c) => `<path d="M14 60 4 54l2 14zM86 60l10-6-2 14zM50 84l-8 10h16z" fill="${c}"/>`,
  (c) => `<ellipse cx="50" cy="12" rx="22" ry="6" fill="none" stroke="${c}" stroke-width="4"/>`,
];

/** SVG markup (a string of static, project-made shapes) for one creature. */
export function creatureSvg(c) {
  const body = `hsl(${c.hue} 62% 52%)`;
  const dark = `hsl(${c.hue} 55% 30%)`;
  const belly = `hsl(${(c.hue + 20) % 360} 70% 80%)`;
  const feat = `hsl(${(c.hue + 40) % 360} 75% 62%)`;
  const glow = c.rarity >= 4 ? `<circle cx="50" cy="52" r="46" fill="hsl(${c.hue} 90% 70%)" opacity=".22"/>` : '';
  // a marking chosen by the creature's number: spots, stripes, cheeks or a plain coat
  const mk = c.id % 4;
  const mark = mk === 0 ? `<circle cx="38" cy="${c.body === 1 ? 62 : 40}" r="3.2" fill="${dark}" opacity=".35"/><circle cx="64" cy="${c.body === 1 ? 70 : 44}" r="4" fill="${dark}" opacity=".35"/><circle cx="56" cy="30" r="2.4" fill="${dark}" opacity=".35"/>`
    : mk === 1 ? `<path d="M30 40q20-8 40 0M28 50q22-8 44 0" stroke="${dark}" stroke-width="3" fill="none" opacity=".3" stroke-linecap="round"/>`
    : mk === 2 ? `<circle cx="32" cy="${c.body === 1 ? 52 : 62}" r="5" fill="#ff8aa8" opacity=".55"/><circle cx="68" cy="${c.body === 1 ? 52 : 62}" r="5" fill="#ff8aa8" opacity=".55"/>` : '';
  // the eyes sit higher on tall bodies
  const ey = c.body === 1 ? 42 : c.body === 2 ? 56 : 50;
  // a face chosen by the creature's number: round eyes, sleepy lids, a fierce brow or star eyes, and a smile, a grin or a small "o"
  const look = c.id % 4;
  const pupil = (x) => `<circle cx="${x + 1.5}" cy="${ey + 1}" r="3" fill="#1b1230"/><circle cx="${x + 2.5}" cy="${ey - 0.5}" r="1" fill="#fff"/>`;
  const white = `<circle cx="40" cy="${ey}" r="6" fill="#fff"/><circle cx="60" cy="${ey}" r="6" fill="#fff"/>`;
  const eyes = look === 0 ? white + pupil(40) + pupil(60)
    : look === 1 ? white + pupil(40) + pupil(60) + `<path d="M33 ${ey - 1}h14M53 ${ey - 1}h14" stroke="${dark}" stroke-width="3.2" stroke-linecap="round"/>`
    : look === 2 ? white + pupil(40) + pupil(60) + `<path d="M33 ${ey - 8}l13 4M67 ${ey - 8}l-13 4" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M40 ${ey - 6}l1.8 3.8 4.2.6-3 3 .7 4.2-3.7-2-3.7 2 .7-4.2-3-3 4.2-.6zM60 ${ey - 6}l1.8 3.8 4.2.6-3 3 .7 4.2-3.7-2-3.7 2 .7-4.2-3-3 4.2-.6z" fill="#fff" stroke="${dark}" stroke-width="1"/>`;
  const mouth = (c.id >> 2) % 3 === 0 ? `<path d="M45 ${ey + 11}q5 4 10 0" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : (c.id >> 2) % 3 === 1 ? `<path d="M43 ${ey + 10}q7 8 14 0z" fill="#7a1d2e" stroke="${dark}" stroke-width="1.6" stroke-linejoin="round"/>`
    : `<ellipse cx="50" cy="${ey + 12}" rx="2.6" ry="3.2" fill="#7a1d2e"/>`;
  // epic and above wear a gem on the forehead, and a mythic one a small crown
  const gem = c.rarity >= 3 ? `<path d="M50 ${ey - 22}l5 6-5 7-5-7z" fill="hsl(${(c.hue + 180) % 360} 85% 70%)" stroke="#fff" stroke-width="1.2"/>` : '';
  const crown = c.rarity === 5 ? `<path d="M36 12l5 8 9-10 9 10 5-8v12H36z" fill="#ffd34d" stroke="#8c5b14" stroke-width="1.5" stroke-linejoin="round"/>` : '';
  return (
    `<svg viewBox="0 0 100 100" role="img" aria-label="${c.name}" focusable="false">` +
    glow +
    FEATURE[c.feature](feat) +
    `<path d="${BODY[c.body]}" fill="${body}" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/>` +
    mark +
    `<ellipse cx="50" cy="${ey + 14}" rx="13" ry="9" fill="${belly}" opacity=".9"/>` +
    eyes + mouth + gem + crown +
    `</svg>`
  );
}

/** True when pulling `creature` (not yet in `binder`, a map of creature id to count) completes its rarity. */
export function completesRarity(binder, creature) {
  if (binder[creature.id]) return false;
  return creaturesOf(creature.rarity).every((c) => c.id === creature.id || binder[c.id]);
}
