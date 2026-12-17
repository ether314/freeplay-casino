// Pack Rip's cards: 81 original creatures of the Glowfen. Each has a picture (a Blender render finished in GIMP, assets/packrip/glowfen/), and
// `creatureSvg` is the small drawing used while a picture loads or if it cannot. The card layout follows the trading-card genre closely (the
// owner's decision of 2026-12-09, see CLAUDE.md); the names, creatures, pictures and card text are this project's own.
// Each entry: [name, hue, body, feature]. body 0 round, 1 tall, 2 wide, 3 teardrop, 4 spiky. feature 0 ears, 1 horns, 2 wings, 3 antlers, 4 tail, 5 crest, 6 fins, 7 halo.
const LIST_GLOWFEN = {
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

// The second set, Starfall: 54 creatures of the night sky, same fields as above. Rarity counts 18, 14, 10, 6, 4, 2.
const LIST_STARFALL = {
  common: [
    ['Twinklet', 52, 0, 5], ['Dimmoth', 262, 1, 2], ['Pillowisp', 285, 0, 0], ['Moonpip', 215, 3, 6], ['Comet Cub', 14, 3, 4], ['Starling Pup', 232, 0, 0],
    ['Napowl', 245, 1, 2], ['Glimmerkit', 190, 0, 0], ['Dusklet', 300, 4, 5], ['Lullabug', 270, 2, 1], ['Silverfin', 205, 3, 6], ['Nightcap', 275, 0, 5],
    ['Sparkmole', 48, 2, 0], ['Hushfawn', 255, 3, 3], ['Dewlark', 178, 1, 2], ['Cloudlamb', 222, 2, 0], ['Gleamtoad', 60, 2, 4], ['Quietmoth', 290, 0, 2],
  ],
  uncommon: [
    ['Moonhare', 240, 3, 0], ['Sparkfox', 38, 4, 0], ['Aurorail', 150, 3, 4], ['Nebulynx', 300, 2, 0], ['Cometrooster', 10, 1, 5], ['Lunarmole', 225, 2, 5],
    ['Glowbadger', 195, 2, 0], ['Galaxy Pup', 265, 0, 0], ['Skysnail', 205, 0, 5], ['Duskcat', 280, 3, 0], ['Zodiac Ram', 48, 2, 1], ['Twilight Fawn', 310, 3, 3],
    ['Meteorhog', 20, 2, 1], ['Starlit Eel', 210, 3, 6],
  ],
  rare: [
    ['Crescent Stag', 235, 1, 3], ['Nova Fox', 25, 4, 0], ['Auroraven', 160, 1, 2], ['Moonwhale', 220, 2, 6], ['Starweaver', 55, 4, 5],
    ['Orbit Owl', 255, 1, 2], ['Nebula Drake', 295, 3, 1], ['Halo Hare', 50, 3, 7], ['Lunar Lynx', 245, 2, 0], ['Pulsar Pup', 188, 0, 4],
  ],
  epic: [['Eclipse Bull', 270, 2, 1], ['Comet Wyrm', 12, 3, 4], ['Astral Stag', 215, 1, 3], ['Zenith Hawk', 195, 1, 2], ['Aurora Elk', 140, 1, 3], ['Void Lantern', 285, 4, 7]],
  legend: [['Supernova Lion', 40, 2, 5], ['Lunar Leviathan', 225, 2, 6], ['Midnight Phoenix', 305, 1, 2], ['Starforged Ram', 52, 2, 1]],
  mythic: [['The Moonlit Monarch', 250, 1, 7], ['The Star Regent', 48, 3, 7]],
};

// The third set, Frostveil: 45 creatures of the snow and the northern lights, same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_FROSTVEIL = {
  common: [
    ['Snowpip', 205, 0, 0], ['Flurrykit', 190, 0, 0], ['Icicub', 195, 4, 0], ['Mittenmole', 330, 2, 0], ['Frostmoth', 215, 1, 2], ['Sleetfin', 200, 3, 6],
    ['Cocoapup', 25, 2, 0], ['Puffoot', 185, 0, 5], ['Hailtoad', 160, 2, 4], ['Snuggowl', 255, 1, 2], ['Rimewisp', 280, 3, 5], ['Slushling', 175, 0, 6],
    ['Pinecap', 120, 4, 5], ['Chillbug', 235, 3, 4], ['Mistlamb', 300, 2, 0],
  ],
  uncommon: [
    ['Glacierpup', 195, 2, 0], ['Snowshoe Hare', 210, 1, 0], ['Icetail Fox', 20, 3, 4], ['Winterwren', 225, 0, 2], ['Blizzard Bat', 270, 1, 2], ['Frostfawn', 180, 3, 3],
    ['Tundra Ram', 200, 2, 1], ['Pinegrove Elk', 135, 1, 3], ['Crystalfin', 190, 3, 6], ['Aurorafox', 150, 4, 0], ['Cocoa Bear', 28, 2, 0], ['Sleighbell Hog', 350, 2, 1],
  ],
  rare: [
    ['Frostmane Lynx', 200, 2, 0], ['Icicle Stag', 185, 1, 3], ['Snowowl Sage', 240, 1, 2], ['Hoarfrost Wolf', 215, 4, 0], ['Auroramoth', 165, 1, 2],
    ['Glacier Whale', 205, 2, 6], ['Candlewick Fox', 40, 3, 4], ['Shiverdrake', 195, 3, 1],
  ],
  epic: [['Permafrost Bull', 210, 2, 1], ['Snowstorm Roc', 225, 1, 2], ['Crystal Stag', 180, 1, 3], ['Yulefire Phoenix', 15, 1, 2], ['Hailstorm Wyrm', 250, 3, 1]],
  legend: [['Iceheart Lion', 195, 2, 5], ['Aurora Leviathan', 160, 2, 6], ['Winter Phoenix', 200, 1, 2]],
  mythic: [['The Frostveil Queen', 205, 1, 7], ['The Evergleam Hart', 170, 3, 7]],
};

// The fourth set, Tidepool: 45 creatures of the reef and the deep, same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_TIDEPOOL = {
  common: [
    ['Bubblet', 190, 0, 6], ['Pearlpup', 200, 0, 0], ['Shellkit', 30, 2, 0], ['Tidepip', 195, 3, 6], ['Coralet', 10, 4, 5], ['Kelpling', 125, 3, 4],
    ['Minnowee', 205, 3, 6], ['Sandpip', 45, 0, 5], ['Crabbit', 15, 2, 0], ['Limpetoad', 150, 2, 4], ['Foamling', 185, 0, 6], ['Driftmoth', 260, 1, 2],
    ['Whelkin', 320, 2, 5], ['Urchipup', 280, 4, 0], ['Nudibit', 300, 3, 5],
  ],
  uncommon: [
    ['Reef Otter', 25, 2, 0], ['Lagoon Frog', 160, 0, 6], ['Starfish Cub', 12, 4, 5], ['Anemonole', 330, 4, 5], ['Pufferpup', 50, 0, 6], ['Brinebat', 270, 1, 2],
    ['Eelet', 135, 3, 4], ['Clamshell Pup', 205, 2, 0], ['Jellyfawn', 290, 3, 3], ['Tidehare', 195, 1, 0], ['Seahorse Colt', 40, 3, 5], ['Wavecat', 215, 2, 0],
  ],
  rare: [
    ['Coralstag', 8, 1, 3], ['Moonjelly', 250, 3, 2], ['Pearl Lynx', 200, 2, 0], ['Kelpwolf', 140, 4, 0], ['Lanternfin', 55, 3, 6], ['Reef Ray', 185, 2, 2],
    ['Abyss Fox', 275, 3, 4], ['Barnacle Ram', 20, 2, 1],
  ],
  epic: [['Tideforge Bull', 215, 2, 1], ['Storm Manta', 235, 2, 2], ['Coral Drake', 5, 3, 1], ['Kraken Cub', 300, 0, 4], ['Sunken Phoenix', 30, 1, 2]],
  legend: [['Leviathan Lion', 195, 2, 5], ['Abyssal Whale', 225, 2, 6], ['Pearl Phoenix', 170, 1, 2]],
  mythic: [['The Tideglass Queen', 190, 1, 7], ['The Deepcrown Hart', 245, 3, 7]],
};

// The fifth set, Cindervale: 45 creatures of a volcanic valley (embers, lava glass, basalt and steam), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_CINDERVALE = {
  common: [
    ['Sparkit', 12, 0, 0], ['Cinderpup', 22, 0, 4], ['Magmite', 5, 2, 0], ['Ashling', 280, 3, 5], ['Cooltoad', 30, 2, 4], ['Slagpip', 40, 0, 5],
    ['Pumice Pup', 50, 4, 0], ['Lavakit', 15, 2, 4], ['Cragmouse', 260, 3, 0], ['Smokepuff', 270, 0, 2], ['Flarelet', 48, 0, 5], ['Obsidipup', 285, 4, 0],
    ['Geyserling', 185, 2, 6], ['Basaltkit', 20, 4, 1], ['Tinderfox', 35, 1, 0],
  ],
  uncommon: [
    ['Ember Fox', 18, 1, 0], ['Magma Newt', 8, 2, 4], ['Ash Owl', 275, 0, 2], ['Cinder Hare', 28, 1, 0], ['Lava Lizard', 12, 3, 4], ['Soot Sparrow', 265, 0, 5],
    ['Kiln Beetle', 38, 4, 1], ['Pyre Pup', 5, 0, 0], ['Obsidian Mole', 280, 2, 1], ['Steam Seal', 190, 3, 6], ['Sunbaked Cat', 52, 1, 0], ['Fumarole Frog', 165, 0, 6],
  ],
  rare: [
    ['Magma Stag', 10, 1, 3], ['Blazewing Bat', 350, 1, 2], ['Obsidian Lynx', 275, 2, 0], ['Pyroclast Ram', 18, 2, 1], ['Geyser Drake', 188, 3, 6], ['Ashmane Wolf', 45, 2, 0],
    ['Emberfin Ray', 25, 2, 6], ['Ironvein Boar', 32, 4, 1],
  ],
  epic: [['Caldera Bull', 12, 2, 1], ['Cinder Phoenix', 25, 1, 2], ['Obsidian Hart', 280, 3, 3], ['Vent Wyrm', 8, 0, 4], ['Solar Salamander', 48, 3, 4]],
  legend: [['Pyre Lion', 18, 2, 5], ['Magmaheart Drake', 8, 3, 1], ['Ashen Phoenix', 275, 1, 2]],
  mythic: [['The Cindervale Queen', 12, 1, 7], ['The Obsidian Crown Hart', 270, 3, 7]],
};

// The sixth set, Cloudreach: 45 creatures of a sunlit sky (clouds, wind, rainbows and floating islands), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_CLOUDREACH = {
  common: [
    ['Puffkin', 210, 0, 0], ['Cloudlet', 200, 2, 4], ['Breezepup', 185, 0, 0], ['Wispit', 195, 3, 2], ['Driftkit', 215, 0, 4], ['Nimbuff', 270, 2, 0],
    ['Zephling', 182, 3, 5], ['Mistmouse', 225, 0, 0], ['Skybun', 205, 1, 0], ['Cumulop', 340, 2, 4], ['Fluffwing', 50, 3, 2], ['Gustling', 190, 0, 5],
    ['Haloit', 46, 2, 5], ['Pillowpip', 330, 2, 0], ['Rainlet', 215, 3, 6],
  ],
  uncommon: [
    ['Gale Fox', 185, 1, 0], ['Cirrus Cat', 272, 1, 4], ['Breeze Hare', 335, 1, 0], ['Updraft Wren', 212, 0, 2], ['Sunbeam Finch', 48, 0, 5], ['Nimbus Seal', 205, 3, 6],
    ['Skyskip Frog', 125, 0, 6], ['Thermal Owl', 40, 0, 2], ['Rainbow Newt', 330, 3, 4], ['Mist Moth', 280, 0, 2], ['Zephyr Pup', 195, 0, 0], ['Cloudhop Lamb', 210, 2, 1],
  ],
  rare: [
    ['Thunder Stag', 220, 1, 3], ['Aerie Lynx', 190, 2, 0], ['Storm Ram', 235, 2, 1], ['Gustwing Bat', 270, 1, 2], ['Cumulus Drake', 205, 3, 1], ['Halo Wolf', 48, 2, 0],
    ['Skyfin Ray', 190, 2, 6], ['Lightning Boar', 55, 4, 1],
  ],
  epic: [['Tempest Bull', 222, 2, 1], ['Zenith Roc', 46, 1, 2], ['Cirrus Hart', 275, 3, 3], ['Gale Wyrm', 188, 0, 4], ['Sunrise Salamander', 20, 3, 4]],
  legend: [['Zephyr Lion', 190, 2, 5], ['Stormheart Drake', 225, 3, 1], ['Dawnwing Phoenix', 40, 1, 2]],
  mythic: [['The Cloudreach Queen', 205, 1, 7], ['The Skyglass Crown Hart', 275, 3, 7]],
};

const LIST_GEARWICK = {
  common: [['Tickit', 118, 0, 0], ['Cogling', 118, 2, 4], ['Sprocket', 214, 0, 0], ['Windup', 214, 3, 2], ['Gearpup', 14, 0, 4], ['Rivetkit', 46, 2, 0], ['Springlet', 46, 3, 5], ['Boltmouse', 20, 0, 0], ['Pendulet', 182, 1, 0], ['Tinwhisk', 182, 2, 4], ['Cogkit', 20, 3, 2], ['Brasspip', 46, 0, 5], ['Clickit', 46, 2, 5], ['Whirligig', 280, 2, 0], ['Bobbin', 14, 3, 6]],
  uncommon: [['Gear Fox', 46, 1, 0], ['Tick Tock Cat', 46, 1, 4], ['Spring Hare', 280, 1, 0], ['Copper Wren', 14, 0, 2], ['Brass Finch', 118, 0, 5], ['Piston Seal', 118, 3, 6], ['Piston Frog', 214, 0, 6], ['Clockwork Owl', 214, 0, 2], ['Valve Newt', 14, 3, 4], ['Rivet Moth', 46, 0, 2], ['Winder Pup', 46, 0, 0], ['Cuckoo Lamb', 20, 2, 1]],
  rare: [['Boiler Stag', 14, 1, 3], ['Chrono Lynx', 46, 2, 0], ['Cog Ram', 46, 2, 1], ['Pendulum Bat', 20, 1, 2], ['Steam Drake', 182, 3, 1], ['Dial Wolf', 182, 2, 0], ['Flywheel Ray', 20, 2, 6], ['Anvil Boar', 46, 4, 1]],
  epic: [['Tempo Bull', 14, 2, 1], ['Escapement Roc', 46, 1, 2], ['Mainspring Hart', 46, 3, 3], ['Gearwork Wyrm', 20, 0, 4], ['Brasswing Salamander', 182, 3, 4]],
  legend: [['Chrono Lion', 46, 2, 5], ['Boilerheart Drake', 14, 3, 1], ['Tickwing Phoenix', 182, 1, 2]],
  mythic: [['The Gearwick Queen', 46, 1, 7], ['The Grand Clockwork Hart', 182, 3, 7]],
};

// The eighth set, Sandmere: 45 creatures of a desert at golden hour (dunes, oases, mesas and a low sun), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_SANDMERE = {
  common: [['Dunekit', 48, 0, 0], ['Sandlet', 52, 2, 4], ['Grainpup', 30, 4, 0], ['Miragit', 185, 0, 2], ['Cactling', 125, 3, 5], ['Pebblit', 22, 4, 1], ['Scarabit', 175, 1, 2], ['Duskit', 285, 0, 0], ['Wadipip', 210, 2, 6], ['Fennit', 45, 1, 0], ['Sunbun', 56, 1, 4], ['Rosepup', 340, 0, 0], ['Drifit', 38, 3, 2], ['Heatwisp', 12, 0, 5], ['Oasipip', 150, 2, 5]],
  uncommon: [['Sand Fox', 45, 1, 0], ['Dune Cat', 40, 1, 4], ['Mesa Hare', 20, 1, 0], ['Canyon Wren', 14, 0, 2], ['Sunfinch', 54, 0, 5], ['Wadi Seal', 205, 3, 6], ['Oasis Frog', 138, 0, 6], ['Dusk Owl', 285, 0, 2], ['Scarab Newt', 172, 3, 4], ['Cactus Moth', 128, 0, 2], ['Rosewind Pup', 342, 0, 0], ['Hump Lamb', 38, 2, 1]],
  rare: [['Mirage Stag', 186, 1, 3], ['Sandstorm Lynx', 34, 2, 0], ['Mesa Ram', 18, 2, 1], ['Dusk Bat', 275, 1, 2], ['Sun Drake', 50, 3, 1], ['Dune Wolf', 28, 2, 0], ['Wadi Ray', 208, 2, 6], ['Redrock Boar', 14, 4, 1]],
  epic: [['Dune Bull', 32, 2, 1], ['Mirage Roc', 184, 1, 2], ['Saguaro Hart', 130, 3, 3], ['Sandglass Wyrm', 52, 0, 4], ['Sunset Salamander', 352, 3, 4]],
  legend: [['Sunmane Lion', 50, 2, 5], ['Dunewalker Drake', 24, 3, 1], ['Duskwing Phoenix', 288, 1, 2]],
  mythic: [['The Sandmere Queen', 50, 1, 7], ['The Golden Hour Hart', 350, 3, 7]],
};

// The ninth set, Gloomwood: 45 creatures of a twilight forest (lanterns, fireflies, moss and mist), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_GLOOMWOOD = {
  common: [['Glimmit', 55, 0, 0], ['Mothlet', 275, 0, 2], ['Fernkit', 130, 4, 0], ['Dewpip', 190, 2, 6], ['Lichenit', 110, 3, 5], ['Lanternit', 46, 0, 4], ['Gloamkit', 265, 0, 0], ['Burrowit', 28, 4, 1], ['Sporepup', 320, 0, 0], ['Hollowit', 60, 3, 2], ['Barklet', 95, 1, 4], ['Nightpip', 240, 2, 5], ['Wispkit', 180, 1, 0], ['Fallowit', 35, 1, 0], ['Gloamlet', 290, 2, 2]],
  uncommon: [['Lantern Fox', 46, 1, 0], ['Gloom Cat', 270, 1, 4], ['Moss Hare', 120, 1, 0], ['Glow Wren', 55, 0, 2], ['Ember Finch', 20, 0, 5], ['Bog Seal', 205, 3, 6], ['Mire Frog', 140, 0, 6], ['Hollow Owl', 62, 0, 2], ['Fern Newt', 105, 3, 4], ['Spore Moth', 300, 0, 2], ['Dusk Pup', 275, 0, 0], ['Thistle Lamb', 330, 2, 1]],
  rare: [['Lantern Stag', 50, 1, 3], ['Gloam Lynx', 265, 2, 0], ['Thorn Ram', 110, 2, 1], ['Twilight Bat', 280, 1, 2], ['Mire Drake', 150, 3, 1], ['Hollow Wolf', 240, 2, 0], ['Mist Ray', 185, 2, 6], ['Briar Boar', 30, 4, 1]],
  epic: [['Gloam Bull', 255, 2, 1], ['Lantern Roc', 46, 1, 2], ['Elderwood Hart', 125, 3, 3], ['Mist Wyrm', 195, 0, 4], ['Emberglow Salamander', 15, 3, 4]],
  legend: [['Lanternmane Lion', 48, 2, 5], ['Thornheart Drake', 118, 3, 1], ['Twilight Phoenix', 252, 1, 2]],
  mythic: [['The Gloomwood Queen', 48, 1, 7], ['The Elderlight Hart', 280, 3, 7]],
};

// The tenth set, Dawnpetal: 45 creatures of a cherry-blossom grove at dawn (petals, ponds, orchards and morning light), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_DAWNPETAL = {
  common: [['Petalit', 340, 0, 0], ['Blossomoth', 320, 0, 2], ['Budpup', 350, 4, 0], ['Ripplit', 205, 2, 6], ['Peachlet', 25, 3, 5], ['Cherrit', 352, 0, 4], ['Pollenpup', 52, 0, 0], ['Plumkit', 290, 4, 1], ['Dawnit', 58, 0, 0], ['Mossbud', 120, 3, 2], ['Cloudkit', 238, 1, 4], ['Brookit', 228, 2, 5], ['Wisplet', 275, 1, 0], ['Honeycub', 55, 1, 0], ['Clovelet', 135, 2, 2]],
  uncommon: [['Blossom Fox', 345, 1, 0], ['Petal Cat', 330, 1, 4], ['Meadow Hare', 125, 1, 0], ['Bloom Wren', 48, 0, 2], ['Plum Finch', 295, 0, 5], ['Brook Seal', 205, 3, 6], ['Pond Frog', 145, 0, 6], ['Dawn Owl', 58, 0, 2], ['Willow Newt', 110, 3, 4], ['Sky Moth', 185, 0, 2], ['Dew Pup', 222, 0, 0], ['Spring Lamb', 172, 2, 1]],
  rare: [['Blossom Stag', 345, 1, 3], ['Peach Lynx', 22, 2, 0], ['Orchard Ram', 62, 2, 1], ['Dawn Bat', 285, 1, 2], ['Willow Drake', 135, 3, 1], ['Cloud Wolf', 210, 2, 0], ['Koi Ray', 215, 2, 6], ['Bramble Boar', 100, 4, 1]],
  epic: [['Orchard Bull', 25, 2, 1], ['Petal Roc', 340, 1, 2], ['Elderbloom Hart', 140, 3, 3], ['Kite Wyrm', 188, 0, 4], ['Springtide Salamander', 50, 3, 4]],
  legend: [['Peachmane Lion', 30, 2, 5], ['Wisteria Drake', 280, 3, 1], ['Petalwing Phoenix', 345, 1, 2]],
  mythic: [['The Dawnpetal Queen', 342, 1, 7], ['The First Blossom Hart', 195, 3, 7]],
};

// The eleventh set, Sweetmoor: 45 creatures of a candy moor (gumdrops, lollipops, frosting hills and sprinkles), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_SWEETMOOR = {
  common: [['Sprinklit', 332, 0, 0], ['Gumlet', 350, 0, 2], ['Mintkit', 155, 4, 0], ['Jellit', 225, 2, 6], ['Cocolet', 25, 3, 5], ['Lollipup', 285, 0, 4], ['Caramelit', 38, 0, 0], ['Taffykit', 175, 4, 1], ['Wafflet', 48, 0, 0], ['Fudgelet', 15, 3, 2], ['Marshkit', 195, 1, 4], ['Berrykit', 238, 2, 5], ['Cottonkit', 335, 1, 0], ['Honeypip', 55, 1, 0], ['Candykit', 100, 2, 2]],
  uncommon: [['Gumdrop Fox', 346, 1, 0], ['Mint Cat', 160, 1, 4], ['Cocoa Hare', 22, 1, 0], ['Sprinkle Wren', 52, 0, 2], ['Berry Finch', 290, 0, 5], ['Jelly Seal', 215, 3, 6], ['Syrup Frog', 40, 0, 6], ['Wafer Owl', 50, 0, 2], ['Taffy Newt', 180, 3, 4], ['Sugar Moth', 325, 0, 2], ['Fudge Pup', 18, 0, 0], ['Marshmallow Lamb', 205, 2, 1]],
  rare: [['Candycane Stag', 355, 1, 3], ['Toffee Lynx', 35, 2, 0], ['Peppermint Ram', 150, 2, 1], ['Licorice Bat', 270, 1, 2], ['Gummy Drake', 170, 3, 1], ['Meringue Wolf', 205, 2, 0], ['Lollipop Ray', 300, 2, 6], ['Cookie Boar', 28, 4, 1]],
  epic: [['Cocoa Bull', 20, 2, 1], ['Sprinkle Roc', 340, 1, 2], ['Caramel Hart', 42, 3, 3], ['Ribbon Wyrm', 190, 0, 4], ['Sherbet Salamander', 60, 3, 4]],
  legend: [['Frosting Lion', 340, 2, 5], ['Rockcandy Drake', 275, 3, 1], ['Cottoncandy Phoenix', 195, 1, 2]],
  mythic: [['The Sweetmoor Queen', 335, 1, 7], ['The Sugarglass Hart', 160, 3, 7]],
};

// The twelfth set, Gemhollow: 45 creatures of a crystal cave (geodes, glow-worms, still pools and shafts of light), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_GEMHOLLOW = {
  common: [['Pebblet', 24, 0, 0], ['Geodelet', 195, 0, 2], ['Quartzkit', 320, 4, 0], ['Glintlet', 175, 2, 6], ['Amberlet', 32, 3, 5], ['Opalpup', 205, 0, 4], ['Dewlit', 160, 0, 0], ['Shardlet', 272, 4, 1], ['Lumit', 52, 0, 0], ['Cavelet', 248, 3, 2], ['Moonkit', 228, 1, 4], ['Jadelet', 140, 2, 5], ['Agatekit', 340, 1, 0], ['Citrinit', 55, 1, 0], ['Spinelet', 355, 2, 2]],
  uncommon: [['Crystal Fox', 168, 1, 0], ['Amethyst Cat', 275, 1, 4], ['Topaz Hare', 38, 1, 0], ['Lamp Wren', 55, 0, 2], ['Opal Finch', 320, 0, 5], ['Aqua Seal', 190, 3, 6], ['Emerald Frog', 145, 0, 6], ['Moon Owl', 232, 0, 2], ['Garnet Newt', 355, 3, 4], ['Gem Moth', 305, 0, 2], ['Slate Pup', 215, 0, 0], ['Pearl Lamb', 195, 2, 1]],
  rare: [['Geode Stag', 130, 1, 3], ['Citrine Lynx', 52, 2, 0], ['Sapphire Ram', 220, 2, 1], ['Obsidian Bat', 262, 1, 2], ['Malachite Drake', 150, 3, 1], ['Moonstone Wolf', 205, 2, 0], ['Fluorite Ray', 180, 2, 6], ['Ruby Boar', 352, 4, 1]],
  epic: [['Amethyst Bull', 278, 2, 1], ['Prism Roc', 312, 1, 2], ['Emerald Hart', 138, 3, 3], ['Hollow Wyrm', 198, 0, 4], ['Sunstone Salamander', 40, 3, 4]],
  legend: [['Crystalmane Lion', 335, 2, 5], ['Geode Drake', 165, 3, 1], ['Glowstone Phoenix', 48, 1, 2]],
  mythic: [['The Gemhollow Queen', 322, 1, 7], ['The Heartstone Hart', 188, 3, 7]],
};

// The thirteenth set, Stormcrest: 45 creatures of a storm coast (thunderheads, lightning, a lighthouse, cliffs and surf), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_STORMCREST = {
  common: [['Drizzlet', 190, 0, 0], ['Puddlit', 125, 0, 2], ['Gustlet', 178, 4, 0], ['Thunderlet', 52, 2, 6], ['Zaplet', 58, 3, 5], ['Mistkit', 200, 0, 4], ['Gullit', 230, 0, 0], ['Barnaclet', 150, 4, 1], ['Foamlet', 185, 4, 2], ['Squallit', 268, 3, 2], ['Cragkit', 40, 1, 4], ['Buoylet', 8, 2, 5], ['Tidekit', 352, 1, 0], ['Sparklit', 48, 1, 0], ['Rainpip', 255, 2, 2]],
  uncommon: [['Storm Fox', 55, 1, 1], ['Surf Hare', 182, 1, 4], ['Gull Wren', 205, 1, 0], ['Petrel Finch', 240, 0, 2], ['Harbor Seal', 210, 0, 5], ['Reef Frog', 140, 3, 6], ['Squall Newt', 110, 0, 6], ['Spark Moth', 60, 0, 2], ['Rain Pup', 225, 3, 4], ['Mist Lamb', 195, 0, 2], ['Brine Cat', 28, 0, 0], ['Cloud Owl', 262, 2, 1]],
  rare: [['Bolt Stag', 54, 1, 3], ['Lightning Lynx', 50, 2, 0], ['Cliff Ram', 235, 2, 3], ['Raven Bat', 285, 1, 2], ['Kelp Drake', 148, 3, 0], ['Gale Wolf', 188, 2, 0], ['Storm Ray', 215, 2, 6], ['Cairn Boar', 20, 4, 1]],
  epic: [['Thunder Bull', 48, 2, 1], ['Squall Roc', 200, 1, 2], ['Harbor Hart', 230, 3, 3], ['Tempest Wyrm', 272, 0, 4], ['Voltaic Salamander', 58, 3, 4]],
  legend: [['Stormmane Lion', 56, 2, 5], ['Lightning Drake', 185, 3, 1], ['Thunder Phoenix', 50, 1, 2]],
  mythic: [['The Stormcrest Queen', 292, 1, 7], ['The Lighthouse Hart', 205, 3, 7]],
};

// The fourteenth set, Hollowmoon: 45 creatures of a moonlit pumpkin patch (a harvest moon, bats, lanterns, wisps and crooked trees), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_HOLLOWMOON = {
  common: [['Boolet', 275, 2, 0], ['Pumpkit', 24, 0, 4], ['Batlet', 285, 1, 2], ['Wispkin', 185, 2, 6], ['Moonmote', 55, 0, 2], ['Hootlet', 30, 1, 5], ['Cobwebit', 255, 3, 0], ['Murklet', 300, 0, 0], ['Candlit', 48, 1, 4], ['Spindlet', 322, 3, 6], ['Mistlet', 195, 4, 1], ['Impkin', 6, 3, 1], ['Thistlit', 118, 3, 5], ['Toadlet', 108, 0, 6], ['Cindlet', 14, 4, 4]],
  uncommon: [['Moon Cat', 190, 0, 0], ['Pumpkin Pup', 28, 2, 4], ['Bat Fox', 292, 4, 2], ['Witch Wren', 268, 2, 5], ['Lantern Moth', 50, 2, 2], ['Cider Hare', 20, 4, 0], ['Bog Frog', 125, 2, 6], ['Crow Lamb', 175, 0, 1], ['Hex Newt', 150, 4, 6], ['Mist Owl', 205, 3, 5], ['Candle Cat', 52, 3, 0], ['Boo Seal', 235, 0, 6]],
  rare: [['Moon Stag', 215, 1, 3], ['Jack Lynx', 25, 2, 0], ['Hex Ram', 232, 2, 1], ['Gloom Bat', 295, 3, 2], ['Bramble Drake', 140, 4, 4], ['Wisp Wolf', 182, 4, 0], ['Phantom Ray', 250, 1, 6], ['Gourd Boar', 18, 1, 1]],
  epic: [['Jack Roc', 48, 3, 5], ['Cauldron Wyrm', 135, 0, 4], ['Midnight Hart', 262, 2, 3], ['Specter Salamander', 8, 4, 6], ['Hollow Hound', 280, 1, 0]],
  legend: [['Gourdmane Lion', 28, 2, 5], ['Moonwing Drake', 205, 2, 2], ['Ghostfire Phoenix', 14, 0, 2]],
  mythic: [['The Hollowmoon Queen', 300, 0, 7], ['The Moonlit Hart', 52, 3, 7]],
};

// The fifteenth set, Neonvale: 45 creatures of a neon city at night (glass towers, glowing signs, rain-slick streets), same fields as above. Rarity counts 15, 12, 8, 5, 3, 2.
const LIST_NEONVALE = {
  common: [['Pixlet', 190, 0, 0], ['Blinkit', 305, 1, 5], ['Neonkit', 325, 2, 0], ['Chiplet', 55, 3, 6], ['Bytelet', 120, 0, 4], ['Gleamit', 200, 4, 1], ['Lumilet', 48, 1, 2], ['Fluxlet', 175, 2, 6], ['Buzzlet', 52, 0, 2], ['Wirelet', 14, 4, 4], ['Diodelet', 8, 3, 1], ['Hexlet', 160, 3, 0], ['Glitchit', 60, 2, 4], ['Tubelet', 215, 1, 1], ['Flickit', 180, 4, 5]],
  uncommon: [['Neon Cat', 315, 3, 0], ['Pixel Pup', 195, 1, 0], ['Chrome Fox', 228, 4, 0], ['Wire Wren', 285, 2, 5], ['Laser Moth', 15, 3, 2], ['Circuit Hare', 130, 2, 0], ['Signal Frog', 50, 4, 6], ['Cyber Lamb', 245, 0, 1], ['Static Newt', 172, 1, 6], ['Holo Owl', 300, 4, 5], ['Arcade Seal', 215, 2, 6], ['Synth Finch', 335, 0, 5]],
  rare: [['Chrome Stag', 205, 1, 3], ['Laser Lynx', 20, 2, 0], ['Glitch Ram', 290, 2, 1], ['Cyber Bat', 310, 3, 2], ['Plasma Drake', 140, 4, 4], ['Hologram Wolf', 185, 4, 0], ['Data Ray', 235, 1, 6], ['Turbo Boar', 10, 1, 1]],
  epic: [['Neon Roc', 320, 3, 5], ['Circuit Wyrm', 150, 4, 1], ['Gridline Hart', 262, 2, 3], ['Plasma Salamander', 28, 0, 6], ['Chrome Hound', 205, 3, 1]],
  legend: [['Neonmane Lion', 330, 2, 5], ['Laserwing Drake', 190, 2, 2], ['Synth Phoenix', 40, 4, 2]],
  mythic: [['The Neonvale Queen', 320, 0, 7], ['The Skyline Hart', 200, 3, 7]],
};
const LIST_PAPERMERE = {
  common: [['Foldlet', 12, 0, 0], ['Creaselet', 192, 1, 5], ['Pleatkit', 105, 2, 0], ['Scraplet', 55, 3, 6], ['Origlet', 225, 0, 4], ['Pagelet', 300, 4, 1], ['Inklet', 262, 1, 2], ['Washilet', 335, 2, 6], ['Tuftlet', 130, 3, 4], ['Quillet', 40, 4, 5], ['Snipkit', 355, 0, 2], ['Sheetlet', 175, 4, 6], ['Gluelet', 85, 1, 1], ['Tapelet', 205, 2, 2], ['Stamplet', 20, 3, 5]],
  uncommon: [['Paper Cat', 32, 3, 0], ['Fold Fox', 18, 4, 0], ['Kite Pup', 212, 1, 0], ['Crane Wren', 190, 2, 5], ['Scroll Owl', 300, 4, 5], ['Pleat Moth', 58, 3, 2], ['Ink Frog', 150, 3, 6], ['Wash Lamb', 255, 0, 1], ['Quill Hare', 125, 3, 0], ['Pulp Newt', 172, 1, 6], ['Stamp Seal', 228, 2, 6], ['Paper Finch', 342, 0, 5]],
  rare: [['Origami Stag', 8, 1, 3], ['Pleated Lynx', 236, 2, 0], ['Folio Ram', 285, 2, 1], ['Ink Bat', 315, 3, 2], ['Kirigami Drake', 140, 4, 4], ['Scroll Wolf', 195, 4, 0], ['Washi Ray', 48, 1, 6], ['Paper Boar', 352, 1, 1]],
  epic: [['Crane Roc', 205, 3, 5], ['Kirigami Wyrm', 165, 4, 1], ['Folio Hart', 30, 2, 3], ['Pulp Salamander', 330, 0, 6], ['Origami Hound', 262, 3, 1]],
  legend: [['Foldmane Lion', 48, 2, 5], ['Paperwing Drake', 8, 2, 2], ['Kirigami Phoenix', 222, 4, 2]],
  mythic: [['The Papermere Queen', 20, 0, 7], ['The Origami Hart', 225, 3, 7]],
};
const LIST_FAIRGLEAM = {
  common: [['Balloonet', 350, 0, 0], ['Tumblet', 188, 1, 5], ['Poplet', 52, 2, 0], ['Gigglet', 300, 3, 6], ['Jugglet', 132, 0, 4], ['Pennantkit', 215, 4, 1], ['Bumperkit', 10, 1, 2], ['Stiltlet', 172, 2, 5], ['Ticketlet', 262, 3, 4], ['Hooplet', 78, 4, 6], ['Trapezit', 335, 0, 1], ['Jestlet', 205, 3, 2], ['Cymbalet', 35, 4, 5], ['Skittlet', 150, 1, 6], ['Barkit', 285, 2, 4]],
  uncommon: [['Ring Cat', 25, 3, 0], ['Midway Pup', 208, 1, 0], ['Tent Fox', 8, 4, 0], ['Popcorn Owl', 50, 2, 5], ['Juggler Frog', 140, 4, 6], ['Bumper Seal', 232, 0, 6], ['Stilt Heron', 185, 3, 5], ['Trapeze Wren', 320, 1, 2], ['Hoop Hare', 110, 2, 0], ['Barker Parrot', 358, 4, 2], ['Tumble Newt', 168, 2, 4], ['Jester Finch', 270, 3, 2]],
  rare: [['Carousel Stag', 40, 1, 3], ['Midway Lynx', 242, 2, 0], ['Circus Ram', 292, 2, 1], ['Cannon Boar', 15, 1, 1], ['Highwire Drake', 145, 4, 4], ['Big Top Wolf', 198, 4, 0], ['Calliope Ray', 58, 3, 6], ['Funhouse Bat', 318, 0, 2]],
  epic: [['Ferris Roc', 212, 0, 5], ['Midway Wyrm', 160, 4, 1], ['Calliope Hart', 352, 2, 3], ['Fire Salamander', 30, 0, 6], ['Ringmaster Bull', 268, 3, 1]],
  legend: [['Grandstand Peacock', 48, 1, 5], ['Big Top Drake', 190, 2, 2], ['Trapeze Phoenix', 330, 3, 2]],
  mythic: [['The Fairgleam Queen', 12, 0, 7], ['The Carousel Hart', 228, 3, 7]],
};
const LIST_GLASSHOUSE = {
  common: [['Seedlet', 98, 0, 0], ['Dewlet', 184, 3, 6], ['Bulbkit', 52, 1, 5], ['Tendrilkit', 128, 4, 1], ['Orchlet', 328, 0, 2], ['Lichenlet', 108, 2, 4], ['Pollenkit', 46, 1, 0], ['Showerlet', 218, 0, 6], ['Potkit', 18, 2, 5], ['Vinelet', 120, 3, 4], ['Nectarkit', 352, 1, 2], ['Glazelet', 172, 3, 0], ['Snaillet', 30, 2, 4], ['Spritzlet', 232, 4, 4], ['Trowelkit', 268, 4, 5]],
  uncommon: [['Fern Gecko', 132, 4, 4], ['Ivy Cat', 112, 3, 0], ['Orchid Moth', 322, 2, 2], ['Lily Frog', 150, 0, 6], ['Palm Parrot', 82, 0, 5], ['Pond Koi', 24, 2, 6], ['Trellis Wren', 210, 3, 2], ['Pane Newt', 170, 1, 4], ['Stag Beetle', 28, 1, 3], ['Sunbird', 58, 4, 2], ['Leaf Mantis', 96, 2, 1], ['Gourd Hare', 38, 0, 0]],
  rare: [['Orchid Mantis', 318, 4, 2], ['Canopy Chameleon', 104, 1, 4], ['Palmhouse Tortoise', 276, 0, 4], ['Hothouse Panther', 292, 3, 0], ['Ivy Stag', 124, 1, 3], ['Monstera Moth', 106, 2, 2], ['Lotus Heron', 226, 1, 5], ['Brass Koi', 44, 3, 6]],
  epic: [['Cycad Wyrm', 160, 0, 1], ['Lotus Crane', 334, 3, 5], ['Monsoon Ray', 220, 2, 6], ['Gilded Stag', 56, 0, 3], ['Conservatory Owl', 262, 2, 5]],
  legend: [['Fernmane Lion', 118, 2, 0], ['Rainforest Drake', 192, 4, 2], ['Sunhouse Phoenix', 26, 3, 2]],
  mythic: [['The Glasshouse Queen', 350, 0, 7], ['The Orchid Hart', 304, 3, 7]],
};

const LIST_RAINSHRINE = {
  common: [['Dropkit', 205, 0, 0], ['Puddlet', 188, 2, 6], ['Sluicelet', 228, 3, 6], ['Fogkit', 172, 1, 5], ['Bambulet', 128, 4, 4], ['Culmkit', 142, 0, 1], ['Lanternlet', 8, 2, 5], ['Umbrellet', 350, 1, 2], ['Eavelet', 300, 3, 0], ['Roofkit', 262, 4, 5], ['Gongkit', 48, 0, 4], ['Cedarlet', 108, 2, 0], ['Beadlet', 195, 1, 6], ['Ripplet', 215, 3, 4], ['Tasselkit', 332, 4, 2]],
  uncommon: [['Gutter Frog', 150, 3, 6], ['Rain Fox', 215, 4, 0], ['Bamboo Pup', 135, 1, 0], ['Lantern Owl', 52, 4, 5], ['Umbrella Bat', 300, 3, 2], ['Pond Newt', 170, 1, 4], ['Shrine Crane', 232, 1, 5], ['Bell Wren', 55, 1, 2], ['Cedar Hare', 118, 4, 0], ['Moss Toad', 100, 0, 6], ['Gong Boar', 355, 1, 1], ['Haze Lamb', 245, 0, 1]],
  rare: [['Shrine Stag', 345, 1, 3], ['Mist Lynx', 220, 3, 0], ['Temple Ram', 275, 2, 1], ['Rain Heron', 190, 4, 5], ['Bamboo Drake', 150, 2, 4], ['Lantern Wolf', 10, 4, 0], ['Downpour Ray', 235, 2, 6], ['Bell Bat', 310, 0, 2]],
  epic: [['Cloudburst Roc', 215, 3, 5], ['Jade Wyrm', 155, 3, 1], ['Gate Hart', 350, 2, 3], ['Lacquer Salamander', 358, 0, 6], ['Storm Hound', 262, 3, 1]],
  legend: [['Mistmane Lion', 205, 2, 0], ['Rainshrine Drake', 150, 4, 1], ['Lacquer Phoenix', 5, 3, 2]],
  mythic: [['The Shrine Queen', 50, 0, 7], ['The Bamboo Hart', 140, 3, 7]],
};

const LIST_ARCHIVALE = {
  common: [['Tomelet', 40, 0, 0], ['Quillkit', 215, 1, 5], ['Dustlet', 270, 2, 0], ['Hingelet', 350, 3, 6], ['Bindlet', 130, 0, 4], ['Foliolet', 55, 1, 1], ['Scrollet', 185, 2, 5], ['Lampkit', 20, 3, 0], ['Ladderkit', 230, 4, 4], ['Stampkit', 300, 0, 6], ['Marginet', 100, 1, 2], ['Glosskit', 335, 2, 4], ['Vellumkit', 48, 3, 5], ['Cardlet', 200, 4, 1], ['Sealet', 10, 0, 2]],
  uncommon: [['Ink Cat', 225, 3, 0], ['Page Moth', 55, 4, 2], ['Lamp Owl', 28, 2, 5], ['Scribe Fox', 350, 4, 0], ['Dust Mouse', 275, 0, 0], ['Binding Newt', 135, 1, 4], ['Quill Wren', 160, 1, 5], ['Tome Toad', 110, 0, 6], ['Ledger Hare', 45, 2, 0], ['Candle Pup', 15, 1, 0], ['Shelf Bat', 300, 3, 2], ['Ink Seal', 205, 2, 6]],
  rare: [['Archive Stag', 345, 1, 3], ['Folio Lynx', 170, 2, 0], ['Lectern Ram', 280, 2, 1], ['Reading Heron', 185, 4, 5], ['Vellum Drake', 140, 4, 1], ['Ink Wolf', 240, 4, 0], ['Index Ray', 50, 3, 6], ['Wax Bat', 320, 0, 2]],
  epic: [['Codex Roc', 210, 3, 5], ['Grimoire Wyrm', 160, 3, 1], ['Atlas Hart', 20, 2, 3], ['Lamplit Salamander', 50, 0, 6], ['Archivist Hound', 265, 3, 1]],
  legend: [['Quillmane Lion', 225, 2, 0], ['Tomewing Drake', 350, 4, 1], ['Candle Phoenix', 35, 3, 2]],
  mythic: [['The Archive Queen', 50, 0, 7], ['The Folio Hart', 140, 3, 7]],
};

const LIST_ROOTHOLM = {
  common: [['Acornlet', 35, 0, 0], ['Burrowkit', 205, 1, 4], ['Gravelet', 300, 2, 5], ['Crumblet', 50, 3, 5], ['Rootlet', 120, 0, 6], ['Mosskit', 95, 1, 1], ['Thimblet', 340, 2, 4], ['Kernelet', 110, 4, 0], ['Clodlet', 20, 4, 5], ['Grublet', 150, 0, 2], ['Cobblet', 185, 1, 0], ['Pipkit', 300, 2, 6], ['Tussocklet', 225, 3, 4], ['Sprigkit', 172, 1, 6], ['Crocklet', 10, 0, 2]],
  uncommon: [['Burrow Mole', 28, 3, 0], ['Acorn Squirrel', 60, 4, 4], ['Root Rabbit', 140, 1, 0], ['Cap Toad', 332, 1, 6], ['Tunnel Badger', 270, 2, 0], ['Hearth Moth', 48, 4, 2], ['Hearth Wren', 32, 1, 5], ['Clover Hare', 115, 2, 0], ['Pantry Mouse', 190, 0, 0], ['Moss Newt', 160, 1, 4], ['Thistle Hog', 80, 4, 5], ['Cellar Bat', 285, 3, 2]],
  rare: [['Warren Stag', 345, 1, 3], ['Den Fox', 205, 3, 0], ['Truffle Boar', 305, 2, 1], ['Root Ram', 130, 2, 1], ['Cellar Owl', 250, 4, 5], ['Tunnel Drake', 185, 2, 1], ['Bramble Wolf', 210, 4, 0], ['Fungus Bat', 320, 0, 2]],
  epic: [['Briar Roc', 350, 3, 5], ['Loam Wyrm', 120, 3, 1], ['Heartwood Hart', 30, 2, 3], ['Hearth Salamander', 24, 0, 6], ['Digger Hound', 205, 3, 1]],
  legend: [['Hearthmane Lion', 36, 2, 0], ['Rootholm Drake', 130, 4, 1], ['Hearthwing Phoenix', 42, 3, 2]],
  mythic: [['The Root Queen', 85, 0, 7], ['The Hearth Hart', 28, 3, 7]],
};

const LIST_PLAYMOOR = {
  common: [['Plushlet', 345, 0, 0], ['Buttonkit', 215, 1, 4], ['Stitchlet', 20, 2, 5], ['Rattlekit', 52, 3, 5], ['Pomlet', 300, 0, 6], ['Jinglet', 48, 1, 1], ['Bibkit', 190, 2, 4], ['Squeaklet', 130, 4, 0], ['Blocklet', 8, 4, 5], ['Crayonet', 270, 0, 2], ['Marblet', 175, 1, 0], ['Yarnlet', 335, 2, 6], ['Ribbonet', 100, 0, 6], ['Wobblet', 230, 3, 2], ['Patchlet', 38, 0, 4]],
  uncommon: [['Button Bear', 30, 2, 0], ['Rattle Duck', 52, 1, 2], ['Patch Bunny', 335, 1, 0], ['Yarn Cat', 268, 3, 0], ['Pillow Seal', 205, 2, 6], ['Block Frog', 120, 1, 6], ['Jingle Pup', 18, 4, 0], ['Sock Fox', 345, 3, 4], ['Crayon Newt', 155, 0, 4], ['Drum Mouse', 225, 0, 0], ['Bell Goat', 188, 1, 1], ['Tassel Owl', 290, 4, 5]],
  rare: [['Rocker Stag', 30, 1, 3], ['Puppet Fox', 85, 3, 4], ['Marionette Wolf', 262, 4, 0], ['Carousel Ram', 310, 2, 1], ['Kite Roc', 200, 1, 5], ['Quilt Drake', 150, 2, 1], ['Tin Heron', 185, 4, 5], ['Tinsel Bat', 52, 0, 2]],
  epic: [['Windup Roc', 355, 3, 5], ['Toybox Wyrm', 120, 3, 1], ['Carousel Hart', 205, 2, 3], ['Spinning Salamander', 42, 0, 6], ['Rocket Hound', 15, 3, 0]],
  legend: [['Plushmane Lion', 350, 2, 0], ['Playmoor Drake', 200, 4, 1], ['Balloon Phoenix', 55, 3, 2]],
  mythic: [['The Toybox Queen', 305, 0, 7], ['The Music-Box Hart', 160, 3, 7]],
};

const LIST_HONEYGLEN = {
  common: [['Humlet', 50, 0, 0], ['Waxlet', 42, 1, 4], ['Pollinet', 56, 2, 5], ['Dronelet', 24, 4, 3], ['Lavenlet', 270, 0, 6], ['Clovet', 128, 4, 0], ['Nectarlet', 38, 1, 6], ['Stingkit', 14, 3, 6], ['Bumblet', 60, 3, 5], ['Tendrilet', 150, 0, 4], ['Rilllet', 190, 2, 6], ['Thistlet', 296, 0, 3], ['Mallowlet', 330, 1, 0], ['Daisylet', 64, 2, 3], ['Bellet', 226, 3, 4]],
  uncommon: [['Honey Bear', 36, 2, 0], ['Comb Mouse', 52, 0, 4], ['Lavender Lamb', 276, 2, 1], ['Clover Bunny', 118, 1, 0], ['Wax Moth', 62, 0, 2], ['Nectar Finch', 46, 0, 5], ['Teasel Hog', 302, 4, 5], ['Dew Frog', 172, 0, 6], ['Poppy Fox', 12, 3, 4], ['Bluebell Pup', 222, 4, 0], ['Sage Newt', 148, 3, 4], ['Poppy Beetle', 350, 4, 1]],
  rare: [['Drone Stag', 50, 1, 3], ['Hive Ram', 262, 3, 1], ['Foxglove Wolf', 310, 4, 0], ['Honey Roc', 38, 1, 2], ['Hornet Hound', 10, 4, 0], ['Clover Drake', 108, 2, 1], ['Dewdrop Heron', 182, 4, 5], ['Bluebell Stag', 232, 1, 3]],
  epic: [['Royal Jelly Wyrm', 46, 4, 6], ['Lavender Roc', 280, 3, 2], ['Hive Hart', 206, 2, 3], ['Clover Salamander', 132, 0, 6], ['Poppy Hound', 356, 3, 0]],
  legend: [['Lavendermane Lion', 272, 2, 5], ['Honeyglen Drake', 40, 3, 1], ['Sunflower Phoenix', 58, 3, 2]],
  mythic: [['The Honeyglen Queen', 50, 0, 7], ['The Dewglass Hart', 168, 3, 7]],
};

const LIST_SAILHAVEN = {
  common: [['Floatlet', 8, 0, 0], ['Gullet', 205, 1, 5], ['Pierkit', 28, 2, 4], ['Netlet', 120, 4, 0], ['Dockpip', 48, 3, 5], ['Mastlet', 190, 1, 6], ['Wavelet', 195, 2, 6], ['Cleatkit', 262, 2, 4], ['Anchorlet', 235, 4, 1], ['Pinchkit', 350, 2, 1], ['Skiffit', 58, 0, 2], ['Brinelet', 168, 3, 6], ['Ropelet', 36, 1, 4], ['Bollardkit', 300, 4, 5], ['Clamlet', 150, 3, 0]],
  uncommon: [['Wharf Seal', 212, 0, 6], ['Dock Cat', 34, 3, 0], ['Pier Pelican', 52, 4, 5], ['Net Crab', 12, 3, 1], ['Quay Otter', 176, 0, 4], ['Mast Wren', 160, 1, 5], ['Rope Hare', 118, 1, 0], ['Buoy Puffin', 346, 0, 5], ['Sail Moth', 290, 0, 2], ['Tackle Toad', 96, 0, 6], ['Skiff Fox', 22, 4, 0], ['Barnacle Boar', 244, 1, 1]],
  rare: [['Wharf Stag', 28, 1, 3], ['Mooring Ram', 262, 3, 1], ['Fisher Wolf', 232, 4, 0], ['Gull Roc', 52, 1, 2], ['Sloop Drake', 150, 2, 1], ['Reef Heron', 180, 4, 5], ['Regatta Ray', 350, 2, 6], ['Spinnaker Bat', 296, 1, 2]],
  epic: [['Monsoon Roc', 218, 3, 2], ['Galleon Wyrm', 46, 4, 6], ['Mariner Hart', 168, 2, 3], ['Spyglass Owl', 276, 2, 5], ['Anchor Hound', 8, 2, 0]],
  legend: [['Sailmane Lion', 8, 2, 5], ['Corsair Drake', 275, 2, 1], ['Sunrise Albatross', 46, 3, 2]],
  mythic: [['The Sailhaven Queen', 50, 0, 7], ['The Daybreak Hart', 195, 3, 7]],
};

const LIST_MILLSTEAD = {
  common: [['Tulipkit', 352, 0, 0], ['Windlet', 200, 1, 2], ['Vanelet', 215, 3, 5], ['Clogkit', 28, 2, 4], ['Canalet', 190, 4, 6], ['Dikelet', 120, 1, 0], ['Gablet', 8, 3, 1], ['Cheeselet', 52, 0, 4], ['Bulblet', 300, 4, 0], ['Stalklet', 105, 2, 5], ['Brickit', 18, 2, 1], ['Locklet', 235, 0, 6], ['Barnlet', 40, 1, 4], ['Rushlet', 150, 3, 2], ['Spokelet', 268, 4, 5]],
  uncommon: [['Mill Mouse', 44, 0, 0], ['Clog Goat', 350, 1, 1], ['Tulip Hare', 332, 1, 0], ['Canal Otter', 205, 2, 6], ['Windmill Wren', 198, 0, 5], ['Dike Frog', 122, 0, 6], ['Gable Cat', 24, 3, 0], ['Barge Duck', 55, 4, 4], ['Marsh Stork', 178, 2, 2], ['Wheel Fox', 16, 3, 4], ['Lock Toad', 78, 0, 6], ['Brick Boar', 14, 4, 1]],
  rare: [['Tulip Stag', 345, 1, 3], ['Mill Ram', 260, 3, 1], ['Canal Wolf', 230, 4, 0], ['Windmill Roc', 48, 1, 2], ['Dike Drake', 130, 2, 4], ['Gable Heron', 185, 4, 5], ['Barge Ray', 340, 2, 6], ['Clog Bat', 295, 0, 2]],
  epic: [['Vane Roc', 212, 3, 2], ['Millstone Wyrm', 52, 4, 6], ['Tulipfield Hart', 170, 2, 3], ['Kiln Salamander', 14, 0, 6], ['Polder Hound', 268, 3, 0]],
  legend: [['Tulipmane Lion', 355, 2, 0], ['Millstead Drake', 215, 3, 1], ['Vane Phoenix', 48, 3, 2]],
  mythic: [['The Millstead Queen', 50, 0, 7], ['The Tulip Hart', 330, 3, 7]],
};

const LIST_PALMSHORE = {
  common: [['Pearlkit', 335, 0, 0], ['Surflet', 198, 1, 2], ['Cocokit', 22, 2, 4], ['Shellet', 345, 3, 5], ['Palmlet', 118, 1, 5], ['Conchlet', 12, 3, 1], ['Starfin', 52, 2, 6], ['Brinekit', 215, 0, 4], ['Sandkit', 42, 4, 0], ['Mangolet', 36, 0, 2], ['Lagoonet', 178, 2, 5], ['Kelplet', 100, 4, 6], ['Limekit', 80, 1, 0], ['Breezit', 262, 3, 2], ['Reefkit', 300, 4, 4]],
  uncommon: [['Sand Crab', 18, 2, 6], ['Palm Gecko', 112, 1, 4], ['Surf Otter', 202, 2, 6], ['Shell Hermit', 340, 0, 5], ['Coco Monkey', 30, 1, 0], ['Gull Pup', 195, 0, 2], ['Reef Turtle', 150, 2, 6], ['Mangrove Frog', 168, 0, 6], ['Tiki Parrot', 8, 3, 2], ['Dune Hare', 46, 1, 0], ['Mango Bat', 28, 0, 2], ['Coral Seal', 322, 4, 6]],
  rare: [['Palm Stag', 130, 1, 3], ['Reef Ram', 190, 3, 1], ['Surf Wolf', 214, 4, 0], ['Coconut Roc', 34, 1, 2], ['Tiki Drake', 8, 2, 4], ['Pearl Heron', 330, 4, 5], ['Lagoon Ray', 186, 2, 6], ['Sunset Bat', 12, 0, 2]],
  epic: [['Volcano Roc', 14, 3, 2], ['Shellback Wyrm', 176, 4, 6], ['Hibiscus Hart', 340, 2, 3], ['Tidal Salamander', 196, 0, 6], ['Monsoon Hound', 262, 3, 0]],
  legend: [['Palmmane Lion', 48, 2, 0], ['Lagoon Drake', 190, 3, 1], ['Sunset Phoenix', 10, 3, 2]],
  mythic: [['The Palmshore Queen', 50, 0, 7], ['The Coral Hart', 340, 3, 7]],
};

/** Every creature as { id (its number within its set), set, name, rarity (index into RARITIES), hue, body, feature }. */
export const RARITY_IDS = ['common', 'uncommon', 'rare', 'epic', 'legend', 'mythic'];
const build = (list, set) => {
  const out = [];
  RARITY_IDS.forEach((rid, rarity) => list[rid].forEach(([name, hue, body, feature]) => out.push({ id: out.length, set, name, rarity, hue, body, feature })));
  return out;
};
/** The sets. Every set has the same six rarities and the same odds; only the creatures, the pictures and the packs' look differ. */
export const SETS = [
  { id: 'glowfen', name: 'Glowfen', code: 'GLF', creatures: build(LIST_GLOWFEN, 'glowfen') },
  { id: 'starfall', name: 'Starfall', code: 'STF', creatures: build(LIST_STARFALL, 'starfall') },
  { id: 'frostveil', name: 'Frostveil', code: 'FRV', creatures: build(LIST_FROSTVEIL, 'frostveil') },
  { id: 'tidepool', name: 'Tidepool', code: 'TDP', creatures: build(LIST_TIDEPOOL, 'tidepool') },
  { id: 'cindervale', name: 'Cindervale', code: 'CDV', creatures: build(LIST_CINDERVALE, 'cindervale') },
  { id: 'cloudreach', name: 'Cloudreach', code: 'CLR', creatures: build(LIST_CLOUDREACH, 'cloudreach') },
  { id: 'gearwick', name: 'Gearwick', code: 'GWK', creatures: build(LIST_GEARWICK, 'gearwick') },
  { id: 'sandmere', name: 'Sandmere', code: 'SMD', creatures: build(LIST_SANDMERE, 'sandmere') },
  { id: 'gloomwood', name: 'Gloomwood', code: 'GLM', creatures: build(LIST_GLOOMWOOD, 'gloomwood') },
  { id: 'dawnpetal', name: 'Dawnpetal', code: 'DWP', creatures: build(LIST_DAWNPETAL, 'dawnpetal') },
  { id: 'sweetmoor', name: 'Sweetmoor', code: 'SWT', creatures: build(LIST_SWEETMOOR, 'sweetmoor') },
  { id: 'gemhollow', name: 'Gemhollow', code: 'GMH', creatures: build(LIST_GEMHOLLOW, 'gemhollow') },
  { id: 'stormcrest', name: 'Stormcrest', code: 'STC', creatures: build(LIST_STORMCREST, 'stormcrest') },
  { id: 'hollowmoon', name: 'Hollowmoon', code: 'HLM', creatures: build(LIST_HOLLOWMOON, 'hollowmoon') },
  { id: 'neonvale', name: 'Neonvale', code: 'NNV', creatures: build(LIST_NEONVALE, 'neonvale') },
  { id: 'papermere', name: 'Papermere', code: 'PPM', creatures: build(LIST_PAPERMERE, 'papermere') },
  { id: 'fairgleam', name: 'Fairgleam', code: 'FGL', creatures: build(LIST_FAIRGLEAM, 'fairgleam') },
  { id: 'glasshouse', name: 'Glasshouse', code: 'GLH', creatures: build(LIST_GLASSHOUSE, 'glasshouse') },
  { id: 'rainshrine', name: 'Rainshrine', code: 'RNS', creatures: build(LIST_RAINSHRINE, 'rainshrine') },
  { id: 'archivale', name: 'Archivale', code: 'ARV', creatures: build(LIST_ARCHIVALE, 'archivale') },
  { id: 'rootholm', name: 'Rootholm', code: 'RTH', creatures: build(LIST_ROOTHOLM, 'rootholm') },
  { id: 'playmoor', name: 'Playmoor', code: 'PLM', creatures: build(LIST_PLAYMOOR, 'playmoor') },
  { id: 'honeyglen', name: 'Honeyglen', code: 'HNG', creatures: build(LIST_HONEYGLEN, 'honeyglen') },
  { id: 'sailhaven', name: 'Sailhaven', code: 'SLH', creatures: build(LIST_SAILHAVEN, 'sailhaven') },
  { id: 'millstead', name: 'Millstead', code: 'MLS', creatures: build(LIST_MILLSTEAD, 'millstead') },
  { id: 'palmshore', name: 'Palmshore', code: 'PLS', creatures: build(LIST_PALMSHORE, 'palmshore') },
];
export const setById = (id) => SETS.find((s) => s.id === id) || SETS[0];
export const CREATURES = SETS[0].creatures; // the first set, kept under its old name

/** The six elements, in the order the art uses. A creature's element comes from its hue (its coat color), so the table above stays small. */
export const ELEMENTS = ['ember', 'aurum', 'grove', 'gale', 'tide', 'umbra'];
export const elementOf = (hue) => {
  const h = ((hue % 360) + 360) % 360;
  return h >= 345 || h < 45 ? 'ember' : h < 70 ? 'aurum' : h < 165 ? 'grove' : h < 200 ? 'gale' : h < 250 ? 'tide' : 'umbra';
};

export const ELEMENT_NAMES = { ember: 'Ember', aurum: 'Aurum', grove: 'Grove', gale: 'Gale', tide: 'Tide', umbra: 'Umbra' };
const RACE = ['Pounce Beast', 'Horned Beast', 'Winged Beast', 'Stag Beast', 'Tail Beast', 'Crest Fowl', 'Fin Beast', 'Spirit'];
const OPENER = {
  ember: ['Warm as a hearth at midnight.', 'It leaves tiny sparks in its wake.', 'Its coat glows when it is pleased.'],
  aurum: ['Light pools wherever it rests.', 'It hums when the sun is high.', 'Its shine can be seen from the next hill.'],
  grove: ['Moss grows on whatever it sits on.', 'It smells of rain and clover.', 'Seeds drift from its coat as it walks.'],
  gale: ['It rides every breeze in the fen.', 'Its steps barely bend the reeds.', 'A soft wind follows it everywhere.'],
  tide: ['It leaves puddles that never dry.', 'It hums like water in a jar.', 'Dew gathers on it before dawn.'],
  umbra: ['It naps in the shade of the tallest reeds.', 'Stars seem closer when it is near.', 'Its shadow arrives a moment late.'],
};
const CLOSER = [
  ['Its ears catch every whisper.', 'It twitches an ear at a good joke.'],
  ['Its horns chime in the cold.', 'It polishes its horns each dusk.'],
  ['Its wings are quicker than they look.', 'It glides further than it flaps.'],
  ['Moths nest in its antlers.', 'Its antlers keep count of the seasons.'],
  ['Its tail writes loops in the mud.', 'It never lets anyone step on its tail.'],
  ['Its crest flushes when it is proud.', 'Its crest sways to unheard songs.'],
  ['Its fins fan out when it is shy.', 'It swims through fog as if it were water.'],
  ['Its halo dims when it sleeps.', 'Few have seen its halo spin.'],
];
const GRAND = ['The fen goes quiet when it passes.', 'Few have ever seen it twice.', 'Its song carries over the whole marsh.'];
// Starfall's own lines
const OPENER_STAR = {
  ember: ['It fell from the sky and kept the warmth.', 'Its tail trails a thin line of sparks.', 'It is the last light of a shooting star.'],
  aurum: ['It collects starlight in its fur.', 'It shines brightest when no one is looking.', 'Its glow can be seen from the next valley.'],
  grove: ['Aurora ribbons follow it through the pines.', 'It smells of rain on a clear night.', 'Green light drifts from its coat.'],
  gale: ['It rides the night wind between the stars.', 'A cold breeze follows it, soft as a yawn.', 'Its steps barely stir the clouds.'],
  tide: ['It hums the tune the tide sings to the moon.', 'Moonlight pools wherever it rests.', 'It drinks from puddles that hold the sky.'],
  umbra: ['It sleeps through the day and glows at dusk.', 'Its shadow is always a little brighter than it is.', 'It counts stars until it dozes off.'],
};
const CLOSER_STAR = [
  ['Its ears turn toward falling stars.', 'It twitches an ear at every wish.'],
  ['Its horns catch moonlight like cups.', 'It polishes its horns on the night wind.'],
  ['Its wings are stitched with starlight.', 'It glides further than any comet.'],
  ['Fireflies roost in its antlers.', 'Its antlers map the constellations.'],
  ['Its tail leaves a trail of glitter.', 'It never lets anyone step on its tail.'],
  ['Its crest glows when it makes a wish.', 'Its crest sways to unheard lullabies.'],
  ['Its fins ripple like the night sky.', 'It swims through clouds as if they were sea.'],
  ['Its halo brightens with every sunset.', 'Few have seen its halo turn.'],
];
const GRAND_STAR = ['The sky holds its breath when it passes.', 'Stars lean closer to watch it.', 'Its song is heard once in a hundred nights.'];
// Frostveil's own lines
const OPENER_FROST = {
  ember: ['It keeps a small fire in its chest all winter.', 'Its breath melts a ring in the snow.', 'It warms the whole burrow on the coldest night.'],
  aurum: ['Its coat glints like frost in the first light.', 'It leaves a trail of golden frost behind.', 'It shines like a lantern through the snowfall.'],
  grove: ['It sleeps under the pines until the thaw.', 'Green light ripples across its coat.', 'Snow never settles on its back.'],
  gale: ['It rides the blizzard from peak to peak.', 'A thin, cold wind follows it everywhere.', 'It glides over the drifts without a sound.'],
  tide: ['It swims beneath the ice and sings to the stars.', 'Ice forms wherever it rests.', 'It drinks only from frozen streams.'],
  umbra: ['It appears in the long polar night.', 'Its shadow is always a little bluer than it is.', 'It counts snowflakes until it falls asleep.'],
};
const CLOSER_FROST = [
  ['Its ears twitch at the sound of falling snow.', 'It hears the thaw coming long before spring.'],
  ['Icicles gather on its horns like a crown.', 'It carves little caves with its horns.'],
  ['Its wings are lace made of frost.', 'It glides through snow clouds as if on silk.'],
  ['Snow rests on its antlers like cotton.', 'Its antlers chime softly in the wind.'],
  ['Its tail leaves a ribbon of frost.', 'Its tail sweeps the snow into swirls.'],
  ['Its crest glitters whenever it laughs.', 'Its crest turns white when winter comes.'],
  ['Its fins cut the ice like skates.', 'Its fins shimmer like the northern lights.'],
  ['Its halo glows like a winter sunrise.', 'Few have seen its halo melt the snow.'],
];
const GRAND_FROST = ['The snow stops falling when it passes.', 'The aurora bends to watch it.', 'Its song is heard once in a long winter.'];
// Tidepool's own lines
const OPENER_TIDEPOOL = {
  ember: ['It glows like a lantern in the deep.', 'Its warm current melts the cold.', 'It keeps a tiny volcano vent as a hearth.'],
  aurum: ['Its scales catch every sunbeam.', 'Gold sand follows it wherever it swims.', 'It shines like treasure under the waves.'],
  grove: ['It tends the kelp forest at dawn.', 'Seaweed grows wherever it sleeps.', 'It smells of salt and sun-warmed moss.'],
  gale: ['It rides the surface chop like a kite.', 'A sea breeze follows it everywhere.', 'It skims the waves without a splash.'],
  tide: ['It hums along to the tide.', 'Ripples fan out wherever it rests.', 'It drinks the moon from still pools.'],
  umbra: ['It drifts in the dark below the reef.', 'Its shadow glows faintly blue.', 'It counts bubbles until it dozes off.'],
};
const CLOSER_TIDEPOOL = [
  ['Its ears flutter like little fins.', 'It hears whales singing from far away.'],
  ['Its horns are polished by the current.', 'Shells cling to its horns like jewels.'],
  ['Its wings are wide as manta fins.', 'It glides through the water as if flying.'],
  ['Coral grows on its antlers.', 'Fish sleep among its antlers.'],
  ['Its tail leaves a trail of bubbles.', 'Its tail fans out like a ribbon of kelp.'],
  ['Its crest ripples with the current.', 'Its crest lights up when it sings.'],
  ['Its fins paint rainbows in the foam.', 'It outswims every storm.'],
  ['Its halo shines like the sun through the surface.', 'Few have seen its halo ripple.'],
];
const GRAND_TIDEPOOL = ['The sea goes still when it surfaces.', 'Every tide bows to it.', 'Its song is heard once in a thousand tides.'];
// Cindervale's own lines
const OPENER_CINDER = {
  ember: ['It naps on warm lava glass.', 'Its breath leaves a trail of sparks.', 'It keeps a tiny forge in its chest.'],
  aurum: ['It shines like sun on a hot rock.', 'Golden cinders drift from its coat.', 'It glows brightest at noon.'],
  grove: ['Moss grows on its back even here.', 'It tends the one green patch on the slope.', 'Ferns curl wherever it rests.'],
  gale: ['It rides the steam from the vents.', 'A hot wind follows it up the slope.', 'It skips from geyser to geyser.'],
  tide: ['It cools the lava where it sleeps.', 'It drinks from the hot springs.', 'Steam rises from its coat after a swim.'],
  umbra: ['It hides in the shade of the black rocks.', 'Its shadow is always a little darker than it is.', 'It counts embers until it dozes off.'],
};
const CLOSER_CINDER = [
  ['Its ears twitch at every rumble.', 'It hears the mountain stir from far away.'],
  ['Its horns glow when the ground shakes.', 'It polishes its horns on cooled lava.'],
  ['Its wings ride the heat above the vents.', 'It glides over the crater without a flap.'],
  ['Embers glow among its antlers.', 'Its antlers are black as obsidian.'],
  ['Its tail trails a thin thread of sparks.', 'Its tail is warm to the touch.'],
  ['Its crest burns brighter when it is proud.', 'Its crest flickers like a candle.'],
  ['Its fins steam when it dives into a spring.', 'It swims through hot springs for fun.'],
  ['Its halo glows like sunrise over the crater.', 'Few have seen its halo flare.'],
];
const GRAND_CINDER = ['The mountain holds its breath when it passes.', 'Every volcano bows to it.', 'Its song is heard once in a thousand eruptions.'];
// Cloudreach's own lines
const OPENER_CLOUD = {
  ember: ['It blushes pink at every sunrise.', 'It warms the clouds it sleeps on.', 'It paints the dusk with its tail.'],
  aurum: ['It naps in a shaft of sunlight.', 'Golden light follows it across the sky.', 'It shines brightest at noon.'],
  grove: ['It grows a tuft of grass on its cloud.', 'It waters the hanging gardens with rain.', 'Seeds ride the breeze in its fur.'],
  gale: ['It rides the wind for the fun of it.', 'It never stays on one cloud for long.', 'Its laugh is a gust through the clouds.'],
  tide: ['It sprinkles rain on the sleepy isles.', 'It collects dew from the morning mist.', 'It leaves a rainbow wherever it lands.'],
  umbra: ['It naps in the shade of a thunderhead.', 'It follows the evening clouds home.', 'It counts the first stars before it dozes.'],
};
const CLOSER_CLOUD = [
  ['Its ears catch every whisper of the wind.', 'Its ears swivel toward the far-off thunder.'],
  ['Its horns crackle on stormy days.', 'It rubs its horns on drifting clouds.'],
  ['Its wings never need a single flap.', 'Its wings are made of morning mist.'],
  ['Little clouds gather in its antlers.', 'Its antlers catch the first light of dawn.'],
  ['Its tail leaves a ribbon of mist.', 'Its tail is soft as a cloud.'],
  ['Its crest ruffles when the wind turns.', 'Its crest glows at the edge of a storm.'],
  ['Its fins ripple through the thin air.', 'It swims through the sky as if it were a sea.'],
  ['Its halo glows like the sun through a cloud.', 'Few have seen its halo flare.'],
];
const GRAND_CLOUD = ['The whole sky goes quiet when it passes.', 'Every cloud parts to let it through.', 'Its song is heard once in a thousand sunrises.'];
const OPENER_GEAR = {
  ember: ['It runs hot on a boiler of glowing coals.', 'Steam hisses from its copper seams.', 'Its little furnace glows through the vents.'],
  aurum: ['It polishes its brass every morning.', 'It ticks in time with the town clock.', 'Its gears are gilded and never rust.'],
  grove: ['It keeps a tiny garden in its gear box.', 'Ivy winds through its springs.', 'It oils its joints with morning dew.'],
  gale: ['It whirs like a windmill in a breeze.', 'Its fans spin up before a storm.', 'It spins its tail like a propeller.'],
  tide: ['It drips and ticks like a water clock.', 'It sloshes with every step.', 'It runs on a trickle of clear water.'],
  umbra: ['It winds itself down at dusk.', 'It ticks softly in the dark.', 'It hums to itself in the quiet workshop.'],
};
const CLOSER_GEAR = [
  ['Its ears are two little brass bells.', 'Its ears pivot on tiny hinges.'],
  ['Its horns are twisted springs.', 'Its horns unwind with a soft ping.'],
  ['Its wings are fans of thin copper.', 'Its wings flap in perfect time.'],
  ['Its antlers are branching pipes.', 'Steam curls from its antler tips.'],
  ['Its tail is a coiled mainspring.', 'Its tail ticks as it wags.'],
  ['Its crest is a row of tiny cogs.', 'Its crest spins when it is happy.'],
  ['Its fins are polished fans.', 'It swims through the air on whirring fins.'],
  ['Its halo is a spinning ring of gears.', 'Few have seen its halo chime.'],
];
const GRAND_GEAR = ['Every clock in the town strikes at once.', 'The whole workshop falls silent when it wakes.', 'Its first tick is heard once in a hundred years.'];
const OPENER_SAND = {
  ember: ['Its coat glows like a coal at sundown.', 'It leaves warm tracks in the sand.', 'It basks on the hottest rock at noon.'],
  aurum: ['Its coat is the color of the dunes at golden hour.', 'It shines brighter the lower the sun sinks.', 'Gold dust falls from it when it shakes.'],
  grove: ['It carries a tiny cactus on its back.', 'Wherever it sleeps, a flower opens.', 'It drinks only what the dawn leaves.'],
  gale: ['It rides the hot wind across the dunes.', 'It vanishes into the heat shimmer.', 'Its steps never mark the sand.'],
  tide: ['It finds water where nobody else can.', 'It keeps a little oasis in its footprints.', 'It is cool as a pool in the shade of a palm.'],
  umbra: ['It wakes when the dunes turn violet.', 'It follows the first star across the sand.', 'It sleeps through the hottest hours.'],
};
const CLOSER_SAND = [
  ['Its big ears catch the cool of the evening.', 'Its ears turn toward every distant sound.'],
  ['Its horns curl like the crest of a dune.', 'Its horns are polished by the wind.'],
  ['Its wings spread like a sail on the dunes.', 'Its wings glide over the heat.'],
  ['Its antlers are branches of pale desert wood.', 'Birds shelter in its antlers at noon.'],
  ['Its tail sweeps away its own tracks.', 'Its tail curls like a wave of sand.'],
  ['Its crest flares like a desert sunrise.', 'Its crest rustles like dry grass.'],
  ['Its fins swim through the sand like water.', 'It surfs the dunes on its fins.'],
  ['Its halo is a ring of low sunlight.', 'Few have seen its halo at midday.'],
];
const GRAND_SAND = ['The dunes go quiet when it passes.', 'Its shadow stretches to the edge of the desert.', 'It is seen once in a thousand sunsets.'];
const OPENER_WOOD = {
  ember: ['It carries a tiny lantern wherever it goes.', 'Its coat glows like a coal in the dark.', 'It warms the whole clearing when it sleeps.'],
  aurum: ['Fireflies follow it home every night.', 'It glows softly where the moonlight is thin.', 'Its coat is the color of lamplight.'],
  grove: ['Moss grows on its back as it naps.', 'It smells of rain and old ferns.', 'Little mushrooms sprout where it rests.'],
  gale: ['It drifts between the trees like mist.', 'It hushes the leaves as it passes.', 'A cool fog follows it everywhere.'],
  tide: ['It sips dew from the hollow stones.', 'It hums like water in a well.', 'It leaves cool puddles that mirror the stars.'],
  umbra: ['It wakes when the last light leaves the trees.', 'Its shadow arrives a moment before it does.', 'It reads the dark like a map.'],
};
const CLOSER_WOOD = [
  ['Its ears hear the roots creak.', 'Its ears twitch at every falling leaf.'],
  ['Its horns hold two small lanterns.', 'Its horns are knotted like old branches.'],
  ['Its wings are soft as a moth.', 'Its wings dust the air with glowing pollen.'],
  ['Its antlers are hung with tiny lights.', 'Fireflies rest in its antlers.'],
  ['Its tail sweeps the moss clean.', 'Its tail glows at the very tip.'],
  ['Its crest unfurls like a fern.', 'Its crest glows when it is brave.'],
  ['Its fins ripple through the mist.', 'It swims through fog as if it were water.'],
  ['Its halo is a ring of fireflies.', 'Few have seen its halo at full glow.'],
];
const GRAND_WOOD = ['Every lantern in the wood leans toward it.', 'The whole forest holds its breath when it wakes.', 'It is seen once in a hundred winters.'];
const OPENER_BLOOM = {
  ember: ['Its coat is the pink of a sky just before sunrise.', 'It warms the branches it sleeps under.', 'Peach blossoms open wherever it curls up.'],
  aurum: ['Pollen glitters on its back like gold dust.', 'Bees follow it from tree to tree.', 'Its coat is the color of first light.'],
  grove: ['Fresh buds sprout where it sleeps.', 'It smells of rain on new leaves.', 'It naps in the long spring grass.'],
  gale: ['It rides the morning breeze between the trees.', 'Petals swirl around it when it runs.', 'It leaves a trail of falling blossoms.'],
  tide: ['It drinks from the cold stream at dawn.', 'It hums along with the morning rain.', 'It leaves little rings in the still pond.'],
  umbra: ['It wakes before the first bird does.', 'It watches the last star fade.', 'Its shadow is the blue of early morning.'],
};
const CLOSER_BLOOM = [
  ['Its ears catch every falling petal.', 'Its ears flutter when a blossom lands.'],
  ['Its horns are crowned with blossoms.', 'Its horns are the shape of budding twigs.'],
  ['Its wings are soft as a petal.', 'Its wings scatter pollen as it flies.'],
  ['Its antlers are in full bloom.', 'Blossoms open along its antlers each dawn.'],
  ['Its tail leaves a trail of petals.', 'Its tail is tipped with a pink bud.'],
  ['Its crest opens like a flower.', 'Its crest blushes when it is shy.'],
  ['Its fins ripple like petals on a pond.', 'It glides over the pond without a sound.'],
  ['Its halo is a ring of falling petals.', 'Few have seen its halo at full bloom.'],
];
const GRAND_BLOOM = ['Every tree in the grove blooms at once when it wakes.', 'The sun waits for it to rise.', 'It is seen once in a hundred springs.'];
const OPENER_SWEET = {
  ember: ['It smells of warm strawberry jam.', 'It smells of warm caramel.', 'Chocolate drips wherever it rests.'],
  aurum: ['Its coat shines like spun honey.', 'Bees and butterflies follow it home.', 'It tastes of lemon drops, or so the bakers say.'],
  grove: ['It smells of fresh mint and clover.', 'It rolls in the lime-sugar grass.', 'It naps on the minty grass.'],
  gale: ['It rides the sugar breeze over the hills.', 'Its steps barely dent the frosting.', 'It floats like a puff of cotton candy.'],
  tide: ['It drinks from the syrup stream.', 'Its coat wobbles like blueberry jelly.', 'It leaves little puddles of syrup.'],
  umbra: ['It naps in the shade of the tall lollipops.', 'Its shadow smells of grape drops.', 'It hums when the licorice rain falls.'],
};
const CLOSER_SWEET = [
  ['Its ears are soft as marshmallow.', 'Its ears twitch at the crinkle of a wrapper.'],
  ['Its horns are twists of peppermint.', 'Its horns are the shape of candy canes.'],
  ['Its wings are made of spun sugar.', 'Its wings are thin as a wafer.'],
  ['Its antlers are rock candy crystals.', 'Its antlers are tipped with sprinkles.'],
  ['Its tail is a curl of licorice.', 'Its tail leaves a trail of sprinkles.'],
  ['Its crest is piled like whipped cream.', 'Its crest is topped with a cherry.'],
  ['Its fins ripple like ribbon candy.', 'It swims through the syrup without a splash.'],
  ['Its halo is a ring of peppermint.', 'Few have seen its halo shine like sugar glass.'],
];
const GRAND_SWEET = ['Every candy on the moor chimes when it wakes.', 'The sugar sparkles brighter when it walks past.', 'It is seen once in a hundred birthdays.'];
const OPENER_CAVE = {
  ember: ['It curls up beside the warm vents.', 'Its breath warms the nearest crystals.', 'It hums to the heat in the stone.'],
  aurum: ['It follows the first beam of light underground.', 'Its coat glints like a vein of gold.', 'It naps in the sunbeam that finds the cave floor.'],
  grove: ['It nibbles the moss on the cave walls.', 'It follows the dripping water home.', 'Little ferns grow wherever it rests.'],
  gale: ['It rides the cool draft through the tunnels.', 'Its steps echo down the long hall.', 'It chases the whistle of the wind in the stone.'],
  tide: ['It drinks from the quiet pools.', 'It leaves rings in the still water.', 'It listens to the drip, drip, drip of the ceiling.'],
  umbra: ['It naps in the deepest, quietest chamber.', 'Its shadow glitters when it walks.', 'It counts the crystals before it sleeps.'],
};
const CLOSER_CAVE = [
  ['Its ears catch every echo in the cave.', 'Its ears twitch at a falling pebble.'],
  ['Its horns are clusters of crystal.', 'Its horns ring like a bell when tapped.'],
  ['Its wings are thin as mica.', 'Its wings throw rainbows on the wall.'],
  ['Its antlers are geode branches.', 'Its antlers are crowned with tiny gems.'],
  ['Its tail is a string of glow-worm lights.', 'Its tail clinks like pebbles.'],
  ['Its crest is a ridge of small crystals.', 'Its crest sparkles in the lamplight.'],
  ['Its fins shimmer like pool water.', 'It glides through the cave pools without a ripple.'],
  ['Its halo is a ring of cut crystal.', 'Few have seen its halo flash in the dark.'],
];
const GRAND_CAVE = ['Every crystal in the hollow hums when it wakes.', 'The whole cave lights up when it walks in.', 'It is seen once in a hundred echoes.'];
const OPENER_STORM = {
  ember: ['It warms its paws on the lighthouse lamp.', 'It sparks wherever it scratches the rock.', 'It crackles after the thunder rolls by.'],
  aurum: ['It chases the flash before the thunder.', 'It shines when the lightning strikes.', 'It follows the lighthouse beam along the shore.'],
  grove: ['It hides from the rain under the sea grass.', 'It sleeps in the dry hollow of a cliff.', 'Kelp tangles around its feet.'],
  gale: ['It rides the squall over the waves.', 'It leans into the wind and does not blink.', 'It whistles along the edge of the cliff.'],
  tide: ['It surfs the swell into the harbor.', 'It listens to the surf pound the rocks.', 'It leaves little puddles on the stones.'],
  umbra: ['It waits in the dark between two flashes.', 'It counts the seconds from the flash to the thunder.', 'Its shadow stretches long across the wet rock.'],
};
const CLOSER_STORM = [
  ['Its ears catch the first far thunder.', 'Its ears flatten in the gale.'],
  ['Its horns draw the lightning gently down.', 'Its horns hum before a storm.'],
  ['Its wings beat against the wind.', 'Its wings throw spray as it banks.'],
  ['Its antlers are branches of driftwood.', 'Its antlers crackle on stormy nights.'],
  ['Its tail zigzags like a bolt.', 'Its tail drips with salt water.'],
  ['Its crest stands up in the wind.', 'Its crest is combed by the gale.'],
  ['Its fins slice through the surf.', 'It races the waves to the shore.'],
  ['Its halo flickers like a far flash.', 'Few have seen its halo light the clouds.'],
];
const GRAND_STORM = ['Every wave on the coast bows when it wakes.', 'The sea goes quiet and the lamp burns brighter.', 'It is seen once in a hundred storms.'];
// each set's lore tables: [openers by element, closers by feature, grand lines for Legend and Mythic]
const OPENER_MOON = {
  ember: ['It glows like a lantern in the corn.', 'It keeps its paws warm on a pumpkin.', 'It flickers whenever the wind blows.'],
  aurum: ['It follows the harvest moon along the hedge.', 'It gleams like a candle in a window.', 'It dozes in the last of the warm light.'],
  grove: ['It hides among the pumpkin vines.', 'It hops from leaf to leaf in the dew.', 'Moss grows on the fence where it sleeps.'],
  gale: ['It drifts over the patch like a bit of mist.', 'It rides the cool wind between the rows.', 'It whistles along the old stone wall.'],
  tide: ['It naps by the pond at the edge of the field.', 'It hums with the crickets after dark.', 'Dew gathers on it by midnight.'],
  umbra: ['It plays hide and seek with the moon.', 'It waits where the lantern light ends.', 'Its shadow always arrives a moment late.'],
};
const CLOSER_MOON = [
  ['Its ears turn toward every rustle.', 'Its ears flatten when the owls call.'],
  ['Its horns hold a little candle each.', 'Its horns are curled like vines.'],
  ['Its wings flutter against the lantern glass.', 'Its wings cast quick shadows on the moon.'],
  ['Its antlers are hung with tiny lanterns.', 'Its antlers look like bare branches in the dusk.'],
  ['Its tail curls like a pumpkin stem.', 'Its tail leaves a trail of faint sparks.'],
  ['Its crest glows a little in the dark.', 'Its crest stands up when the moon rises.'],
  ['Its fins ripple like cloth in the wind.', 'It swims through the fog as if it were water.'],
  ['Its halo is the shape of the harvest moon.', 'Few have seen its halo rise over the patch.'],
];
const GRAND_MOON = ['Every lantern in the patch burns brighter when it wakes.', 'The moon leans down to look at it.', 'It is seen once in a hundred harvests.'];
const OPENER_NEON = {
  ember: ['It hums like a sign about to flicker on.', 'It glows red at the end of a long night.', 'It warms the wet street where it sits.'],
  aurum: ['It buzzes with a bright yellow glow.', 'It lights up the alley like a lamp.', 'It blinks to the beat of a far-off song.'],
  grove: ['It hides in the planter above the noodle stand.', 'It hums to the vines on the rooftop.', 'It grows toward every sign it sees.'],
  gale: ['It rides the warm air between the towers.', 'It slips through the crowd without a sound.', 'It whistles along the wires.'],
  tide: ['It splashes through every puddle on the street.', 'It hums with the rain on the glass.', 'It leaves little ripples of light behind.'],
  umbra: ['It naps in the shadow between two signs.', 'It waits where the lights give out.', 'Its glow arrives a moment after it does.'],
};
const CLOSER_NEON = [
  ['Its ears pick up the city hum.', 'Its ears flicker with each passing sign.'],
  ['Its horns glow like two thin tubes of light.', 'Its horns hum when the power surges.'],
  ['Its wings beat in time with the traffic.', 'Its wings leave a trail of faint light.'],
  ['Its antlers carry a string of tiny lights.', 'Its antlers hum like a wire in the wind.'],
  ['Its tail trails sparks across the pavement.', 'Its tail blinks on and off.'],
  ['Its crest stands up like an antenna.', 'Its crest flashes when it is pleased.'],
  ['Its fins ripple like a banner of light.', 'It swims through the puddles as if they were the sky.'],
  ['Its halo is a ring of pure neon.', 'Few have seen its halo light the whole street.'],
];
const GRAND_NEON = ['Every sign in the city turns toward it when it wakes.', 'The streets go quiet and the lights lean in.', 'It is seen once in a hundred nights.'];
const OPENER_PAPER = {
  ember: ['It was folded from a scrap of bright paper.', 'It warms the page it sits on.', 'It curls at the edges when it is happy.'],
  aurum: ['It was cut from a sheet of gold leaf.', 'It rustles like a page in the sun.', 'It folds itself flat to nap in a book.'],
  grove: ['It sprouted from a pressed leaf.', 'It hides between the pages of an old herbal.', 'It unfolds a little more every spring.'],
  gale: ['It drifts on the draft from an open window.', 'It rides a breath of air across the desk.', 'It flutters down the hall like a dropped note.'],
  tide: ['It was dried by the stream after a wash.', 'It sails the washbasin on a boat of its own.', 'Ripples follow it across the page.'],
  umbra: ['It hides in the fold of a shadowed page.', 'It rests where the ink runs deepest.', 'It slips between the lines of a letter.'],
};
const CLOSER_PAPER = [
  ['Its ears are sharp-creased triangles.', 'Its ears flap like two loose pages.'],
  ['Its horns are rolled tight like little scrolls.', 'Its horns were folded with great care.'],
  ['Its wings crease and uncrease as it flies.', 'Its wings are folded from a single sheet.'],
  ['Its antlers were cut with a very small pair of scissors.', 'Its antlers branch like a paper snowflake.'],
  ['Its tail is a long thin ribbon of paper.', 'Its tail curls like a turning page.'],
  ['Its crest is a row of tiny folded fans.', 'Its crest stands up when it is proud.'],
  ['Its fins are paper fans that ripple in the water.', 'It swims through the page like a fish through a pond.'],
  ['Its halo is a ring cut from the finest paper.', 'Few have seen its halo unfold.'],
];
const GRAND_PAPER = ['Every page in the library turns when it wakes.', 'The pages hold still to watch it.', 'It is seen once in a hundred books.'];
const OPENER_FAIR = {
  ember: ['It glows like a lamp over the midway.', 'It smells faintly of hot cinnamon.', 'It warms its paws on a string of bulbs.'],
  aurum: ['It shines like a brass band in the sun.', 'It follows the sound of the calliope.', 'It sparkles whenever the music starts.'],
  grove: ['It hides in the hay behind the tents.', 'It nibbles clover at the edge of the lot.', 'It grows tall on the grass by the gate.'],
  gale: ['It drifts over the fair like a lost balloon.', 'It rides the breeze above the big top.', 'It whistles along the rows of flags.'],
  tide: ['It splashes in the trough behind the stalls.', 'It hums with the fountain by the carousel.', 'It leaves little puddles on the midway.'],
  umbra: ['It naps in the shadow of the big wheel.', 'It waits behind the curtain after the show.', 'It slips between the tents when the lights go down.'],
};
const CLOSER_FAIR = [
  ['Its ears pick up every cheer from the crowd.', 'Its ears droop when the music stops.'],
  ['Its horns are tipped with little bells.', 'Its horns hold a string of tiny flags.'],
  ['Its wings flutter like flags in the wind.', 'Its wings flash over the tent poles.'],
  ['Its antlers are hung with paper lanterns.', 'Its antlers carry a row of tiny bulbs.'],
  ['Its tail is as striped as a tent.', 'Its tail twirls like a baton.'],
  ['Its crest flaps like a pennant.', 'Its crest stands up at the sound of a drum.'],
  ['Its fins ripple like bunting in a breeze.', 'It swims through the lamplight as if it were a pond.'],
  ['Its halo is a ring of bright bulbs.', 'Few have seen its halo light the whole fair.'],
];
const GRAND_FAIR = ['Every bulb on the midway turns toward it when it wakes.', 'The music stops and the whole fair holds its breath.', 'It is seen once in a hundred summers.'];
const OPENER_GLASS = {
  ember: ['It basks beside the boiler pipes.', 'It keeps the hothouse warm all winter.', 'It glows like a coal under the ferns.'],
  aurum: ['It follows the sunbeams across the floor.', 'It shines wherever the light hits the glass.', 'It dozes in a patch of noon.'],
  grove: ['It climbs the trellis a leaf at a time.', 'It hides among the ferns by the door.', 'It grows a little every time it rains.'],
  gale: ['It rides the draft from the roof vents.', 'It drifts through the mist near the ceiling.', 'It whistles in the gaps between the panes.'],
  tide: ['It splashes in the lily pond.', 'It drinks from the dripping glass.', 'It naps where the sprinklers fall.'],
  umbra: ['It sleeps under the widest leaf.', 'It waits in the shade behind the palms.', 'It comes out when the gardeners leave.'],
};
const CLOSER_GLASS = [
  ['Its ears swivel at every drip.', 'Its ears are as soft as moss.'],
  ['Its horns are curled like young ferns.', 'Its horns hold a few drops of dew.'],
  ['Its wings are as thin as a pane of glass.', 'Its wings flutter like leaves in the vents.'],
  ['Its antlers are wound with ivy.', 'Its antlers are dotted with tiny buds.'],
  ['Its tail curls like a new frond.', 'Its tail sweeps the dew from the leaves.'],
  ['Its crest opens like a fern at dawn.', 'Its crest nods when the mist rolls in.'],
  ['Its fins ripple like leaves in a breeze.', 'It swims through the humid air as if it were a pond.'],
  ['Its halo is a ring of pale glass.', 'Few have seen its halo light the whole house.'],
];
const GRAND_GLASS = ['Every window in the house brightens when it wakes.', 'The rain stops and the whole glasshouse holds its breath.', 'It is seen once in a hundred springs.'];
const OPENER_SHRINE = {
  ember: ['It warms itself by the lantern flame.', 'It curls up beside the incense.', 'It glows like a coal in the rain.'],
  aurum: ['It shines like a coin in the offering box.', 'It follows the lantern light down the steps.', 'It naps in a patch of weak sun.'],
  grove: ['It grows between the bamboo stalks.', 'It hides in the thickest grove.', 'It sways when no wind blows.'],
  gale: ['It rides the wind through the bamboo.', 'It makes the wind chimes ring.', 'It whistles through the hollow stalks.'],
  tide: ['It splashes in the stone basin.', 'It drinks from the dripping eaves.', 'It dances in every puddle on the steps.'],
  umbra: ['It waits behind the gate after dark.', 'It sleeps under the shrine roof.', 'It slips between the lantern shadows.'],
};
const CLOSER_SHRINE = [
  ['Its ears twitch at every raindrop.', 'Its ears catch the sound of far bells.'],
  ['Its horns are worn smooth as river stone.', 'Its horns hold a few drops of rain.'],
  ['Its wings shed the rain in beads.', 'Its wings are as light as a bamboo leaf.'],
  ['Its antlers are wound with red cord.', 'Its antlers hold a little rain.'],
  ['Its tail sweeps the steps clean.', 'Its tail curls like a bamboo shoot.'],
  ['Its crest rises like a young shoot.', 'Its crest bows when the bell rings.'],
  ['Its fins ripple like rain on a pond.', 'It swims through the mist as if it were a pond.'],
  ['Its halo is a ring of lantern light.', 'Few have seen its halo light the whole shrine.'],
];
const GRAND_SHRINE = ['Every lantern on the steps flares when it wakes.', 'The rain stops and the whole shrine holds its breath.', 'It is seen once in a hundred rains.'];
const OPENER_LIBRARY = {
  ember: ['It sleeps beside the reading lamp.', 'It warms the ink in its well.', 'It glows like the last coal in the grate.'],
  aurum: ['It shines like gilt on an old spine.', 'It sits on a gold-edged page.', 'It follows the lamp from shelf to shelf.'],
  grove: ['It nests in the ivy on the top shelf.', 'It smells of old paper and green ink.', 'It curls up in the fern by the window.'],
  gale: ['It rides the draft between the stacks.', 'It turns pages when no one reads.', 'It whistles through the keyhole.'],
  tide: ['It dips its tail in the inkwell.', 'It drinks from a leaking ink pot.', 'It swims through the dust in the moonlight.'],
  umbra: ['It reads by the light of the moon.', 'It hides in the stacks after closing.', 'It slips between the shelf shadows.'],
};
const CLOSER_LIBRARY = [
  ['Its ears twitch at every turned page.', 'Its ears catch a whisper from the stacks.'],
  ['Its horns are worn smooth as a bookend.', 'Its horns hold a spare bookmark.'],
  ['Its wings shed dust like old pages.', 'Its wings are as light as a loose leaf.'],
  ['Its antlers are hung with ribbon markers.', 'Its antlers hold a few stray pages.'],
  ['Its tail ends in a pen nib.', 'Its tail curls like a quill.'],
  ['Its crest is a fan of feather quills.', 'Its crest rises when a book is opened.'],
  ['Its fins ripple like turning pages.', 'It swims through the stacks as if they were water.'],
  ['Its halo is a ring of lamplight.', 'Few have seen its halo light the whole library.'],
];
const GRAND_LIBRARY = ['Every lamp in the library flares when it wakes.', 'Every book on the shelves opens at once.', 'It is seen once in a hundred winters.'];
const OPENER_BURROW = {
  ember: ['It naps beside the warm hearth.', 'It keeps its paws by the stove.', 'It glows like the last coal under the ash.'],
  aurum: ['It hoards gold acorns under the floor.', 'It shines like honey in a clay jar.', 'It polishes a brass doorknob each dawn.'],
  grove: ['It tends moss in the front hall.', 'It sleeps in a bed of clover.', 'It smells of fresh soil and green roots.'],
  gale: ['It rides the draft down the tunnel.', 'It whistles through the chimney pipe.', 'It follows the breeze to the pantry.'],
  tide: ['It drinks from the cellar spring.', 'It splashes in the puddle by the door.', 'It floats a leaf boat down the drain.'],
  umbra: ['It naps in the dark of the cellar.', 'It sneaks through the pantry at night.', 'It sleeps the long winter underground.'],
};
const CLOSER_BURROW = [
  ['Its ears twitch at every footstep above.', 'Its ears catch the rain on the roof.'],
  ['Its horns are worn smooth from digging.', 'Its horns hold a few spare acorn caps.'],
  ['Its wings are dusted with soil.', 'Its wings hum in the tunnel dark.'],
  ['Its antlers are tangled with roots.', 'Its antlers hold little lanterns.'],
  ['Its tail curls round its tea cup.', 'Its tail sweeps the doorstep clean.'],
  ['Its crest is a tuft of dry grass.', 'Its crest rises when it smells supper.'],
  ['Its fins paddle through the puddles.', 'Its fins are webbed for the wet cellar.'],
  ['Its halo is a ring of lantern light.', 'Few have seen its halo light the whole burrow.'],
];
const GRAND_BURROW = ['Every lantern in the burrow flares when it wakes.', 'The roots overhead bloom all at once.', 'It is seen once in a hundred winters.'];
const OPENER_PLAYROOM = {
  ember: ['It warms its paws by the nursery fire.', 'It glows like a red crayon in the sun.', 'It naps in a patch of afternoon light.'],
  aurum: ['It hides gold stars in the toy chest.', 'It shines like a little brass bell.', 'It counts its marbles every morning.'],
  grove: ['It sleeps in a pile of green blocks.', 'It plays hide and seek in the curtains.', 'It naps on the soft play rug.'],
  gale: ['It chases balloons across the ceiling.', 'It spins like a top in the draft.', 'It rides the breeze from the window.'],
  tide: ['It splashes in the bath toy bucket.', 'It floats a paper boat in a puddle.', 'It blows soap bubbles by the window.'],
  umbra: ['It hides in the dark of the toy chest.', 'It plays with shadows after bedtime.', 'It whispers to the dolls at night.'],
};
const CLOSER_PLAYROOM = [
  ['Its ears flop when it giggles.', 'Its ears are stitched with red thread.'],
  ['Its horns are painted in bright stripes.', 'Its horns hang with tiny jingle bells.'],
  ['Its wings are folded from paper.', 'Its wings spin like a pinwheel.'],
  ['Its antlers hold strings of paper stars.', 'Its antlers carry a toy mobile.'],
  ['Its tail ends in a round pompom.', 'Its tail wags a wind-up key.'],
  ['Its crest is a tuft of bright yarn.', 'Its crest bobs like a party hat.'],
  ['Its fins flap like bath toys.', 'Its fins squeak when it swims.'],
  ['Its halo is a ring of balloons.', 'Few have seen its halo light the whole playroom.'],
];
const GRAND_PLAYROOM = ['Every music box in the playroom starts to play.', 'Every balloon in the room floats up at once.', 'It is seen once in a hundred birthdays.'];
const OPENER_APIARY = {
  ember: ['It warms its wings on a sunny hive wall.', 'It glows like a poppy at noon.', 'It naps in the warm hum of the hive.'],
  aurum: ['It gathers gold dust from every flower.', 'It shines like a drop of fresh honey.', 'It counts the cells of the comb by heart.'],
  grove: ['It sleeps in a bed of clover.', 'It hides among the tall green stems.', 'It rolls in the cool grass at dawn.'],
  gale: ['It rides the morning breeze over the field.', 'It chases the dew from leaf to leaf.', 'It glides between the lavender rows.'],
  tide: ['It sips from the bluebells after rain.', 'It floats on a ripple in the brook.', 'It hums by the meadow pond.'],
  umbra: ['It naps in the shade of the lavender.', 'It dreams of fields of violet.', 'It hums a slow tune at dusk.'],
};
const CLOSER_APIARY = [
  ['Its ears twitch at every buzz.', 'Its ears are dusted with pollen.'],
  ['Its horns are sticky with honey.', 'Its horns are shaped like little combs.'],
  ['Its wings hum too fast to see.', 'Its wings are as thin as petals.'],
  ['Its antlers hold a small paper hive.', 'Its antlers are wound with clover.'],
  ['Its tail ends in a soft golden stripe.', 'Its tail sweeps pollen along the path.'],
  ['Its crest is a tuft of lavender.', 'Its crest bobs like a flower in the wind.'],
  ['Its fins ripple like a bluebell.', 'Its fins shine with morning dew.'],
  ['Its halo is a ring of honeycomb.', 'Few have seen its halo light the whole meadow.'],
];
const GRAND_APIARY = ['Every hive in the meadow begins to hum together.', 'Every flower turns to face it at once.', 'It is seen once in a hundred summers.'];
const OPENER_HARBOR = {
  ember: ['It warms its paws on a sunny roof tile.', 'It glows like a coral sail at sunrise.', 'It dozes by the warm bakery wall.'],
  aurum: ['It shines like the first gold of the morning.', 'It counts the fish on the quay by heart.', 'It naps on a sun-baked plank.'],
  grove: ['It sleeps in a heap of drying nets.', 'It hides among the moss on the old pier.', 'It hums in a window box of herbs.'],
  gale: ['It rides the sea breeze past the masts.', 'It chases the gulls along the quay.', 'It glides over the morning harbor.'],
  tide: ['It rocks on the swell beside the boats.', 'It splashes in the shallows by the steps.', 'It drifts in with the early tide.'],
  umbra: ['It naps in the shade of a folded sail.', 'It hides in the shadow under the pier.', 'It hums a slow song to the sleeping boats.'],
};
const CLOSER_HARBOR = [
  ['Its ears turn toward every gull.', 'Its ears flap like little sails.'],
  ['Its horns are tied with bright rope.', 'Its horns shine like brass fittings.'],
  ['Its wings are as white as sailcloth.', 'Its wings catch every breath of wind.'],
  ['Its antlers hold a tangle of ribbons and nets.', 'Its antlers stand as tall as a ship\'s mast.'],
  ['Its tail curls like a coil of rope.', 'Its tail leaves a ripple behind it.'],
  ['Its crest is a little pennant.', 'Its crest bobs like a flag in the wind.'],
  ['Its fins ripple like bunting.', 'Its fins flash like fish in the shallows.'],
  ['Its halo is a ring of little sails.', 'Few have seen its halo light the whole harbor.'],
];
const GRAND_HARBOR = ['Every boat in the harbor turns toward it at once.', 'Every bell on the quay begins to ring.', 'It is seen once in a hundred mornings.'];
const OPENER_MILL = {
  ember: ['It warms itself by the baker\'s brick oven.', 'It glows like a tulip in the evening sun.', 'It naps beside a kiln of fresh red bricks.'],
  aurum: ['It shines like a field of yellow tulips.', 'It counts the cheeses at the market by heart.', 'It sleeps on a sack of sunny flour.'],
  grove: ['It hides in a long row of green stems.', 'It hums in a window box of young shoots.', 'It dozes on a bank of fresh spring grass.'],
  gale: ['It spins with the sails of the old windmill.', 'It chases the wind along the dike.', 'It rides a gust over the tulip rows.'],
  tide: ['It paddles in the quiet canal.', 'It splashes beside the lock gate.', 'It drifts under the little brick bridge.'],
  umbra: ['It naps in the cool shade of the mill.', 'It hides in the dark of the flour loft.', 'It hums to the slow turning of the great wheel.'],
};
const CLOSER_MILL = [
  ['Its ears turn with every breath of wind.', 'Its ears spin like tiny windmill sails.'],
  ['Its horns shine like polished brass.', 'Its horns are wound with ribbon from the fair.'],
  ['Its wings turn slowly like a windmill\'s sails.', 'Its wings are patterned like a tulip petal.'],
  ['Its antlers bloom with a bouquet of tulips.', 'Its antlers are crowned with spring blossoms.'],
  ['Its tail curls like a tulip stem.', 'Its tail sweeps the petals into little heaps.'],
  ['Its crest is a bright bunch of tulips.', 'Its crest opens a little more each morning.'],
  ['Its fins ripple like the canal at dawn.', 'Its fins flash like fish under the bridge.'],
  ['Its halo is a ring of tulips.', 'Few have seen its halo bloom over the whole village.'],
];
const GRAND_MILL = ['Every windmill in the polder turns toward it.', 'Every tulip in the fields opens at once.', 'It is seen once in a hundred springs.'];
const OPENER_SHORE = {
  ember: ['It basks on the sun-warmed rocks.', 'It glows like the last light on the water.', 'It naps beside a tiki torch on the sand.'],
  aurum: ['It shines like the sand at noon.', 'It counts the shells on the beach by heart.', 'It sleeps in a hammock of golden light.'],
  grove: ['It hides in the shade of a leaning palm.', 'It hums in a thicket of green fronds.', 'It dozes on a bed of warm moss by the dunes.'],
  gale: ['It rides the sea breeze along the shore.', 'It chases the gulls over the lagoon.', 'It dances with the wind in the palm tops.'],
  tide: ['It paddles in the bright shallows.', 'It splashes where the foam meets the sand.', 'It drifts on the warm turquoise water.'],
  umbra: ['It naps in the cool shade of the beach hut.', 'It hides in a cave at the edge of the cove.', 'It hums to the slow rolling of the surf.'],
};
const CLOSER_SHORE = [
  ['Its ears catch every note of the surf.', 'Its ears turn like little shells.'],
  ['Its horns are polished by the sea.', 'Its horns shine like pearl.'],
  ['Its wings are spotted like a seabird\'s.', 'Its wings flutter like a flag in the sea breeze.'],
  ['Its antlers are hung with strings of shells.', 'Its antlers are wound with flowers.'],
  ['Its tail sweeps patterns in the wet sand.', 'Its tail is a curl of foam.'],
  ['Its crest is a fan of bright fronds.', 'Its crest opens like a hibiscus.'],
  ['Its fins ripple like the lagoon at noon.', 'Its fins flash like fish in the shallows.'],
  ['Its halo is a ring of shells.', 'Few have seen its halo shine over the whole bay.'],
];
const GRAND_SHORE = ['Every palm on the shore leans toward it.', 'Every wave on the lagoon turns to gold.', 'It is seen once in a hundred summers.'];
const LORE = { glowfen: [OPENER, CLOSER, GRAND], starfall: [OPENER_STAR, CLOSER_STAR, GRAND_STAR], frostveil: [OPENER_FROST, CLOSER_FROST, GRAND_FROST], tidepool: [OPENER_TIDEPOOL, CLOSER_TIDEPOOL, GRAND_TIDEPOOL], cindervale: [OPENER_CINDER, CLOSER_CINDER, GRAND_CINDER], cloudreach: [OPENER_CLOUD, CLOSER_CLOUD, GRAND_CLOUD], gearwick: [OPENER_GEAR, CLOSER_GEAR, GRAND_GEAR], sandmere: [OPENER_SAND, CLOSER_SAND, GRAND_SAND], gloomwood: [OPENER_WOOD, CLOSER_WOOD, GRAND_WOOD], dawnpetal: [OPENER_BLOOM, CLOSER_BLOOM, GRAND_BLOOM], sweetmoor: [OPENER_SWEET, CLOSER_SWEET, GRAND_SWEET], gemhollow: [OPENER_CAVE, CLOSER_CAVE, GRAND_CAVE], stormcrest: [OPENER_STORM, CLOSER_STORM, GRAND_STORM], hollowmoon: [OPENER_MOON, CLOSER_MOON, GRAND_MOON], neonvale: [OPENER_NEON, CLOSER_NEON, GRAND_NEON], papermere: [OPENER_PAPER, CLOSER_PAPER, GRAND_PAPER], fairgleam: [OPENER_FAIR, CLOSER_FAIR, GRAND_FAIR], glasshouse: [OPENER_GLASS, CLOSER_GLASS, GRAND_GLASS], rainshrine: [OPENER_SHRINE, CLOSER_SHRINE, GRAND_SHRINE], archivale: [OPENER_LIBRARY, CLOSER_LIBRARY, GRAND_LIBRARY], rootholm: [OPENER_BURROW, CLOSER_BURROW, GRAND_BURROW], playmoor: [OPENER_PLAYROOM, CLOSER_PLAYROOM, GRAND_PLAYROOM], honeyglen: [OPENER_APIARY, CLOSER_APIARY, GRAND_APIARY], sailhaven: [OPENER_HARBOR, CLOSER_HARBOR, GRAND_HARBOR], millstead: [OPENER_MILL, CLOSER_MILL, GRAND_MILL], palmshore: [OPENER_SHORE, CLOSER_SHORE, GRAND_SHORE]};
const LEVELS = [[2, 3], [4, 2], [5, 2], [6, 3], [8, 3], [10, 3]]; // per rarity: lowest level and how many levels it spreads over (up to 12)
export const SET_CODE = 'GLF'; // the first set's code; cardInfo reads each creature's own set

/** Everything a card shows besides its picture: level (1 to 12 stars), type line, lore, ATK and DEF (flavor only), set code. */
export function cardInfo(c) {
  const [lo, span] = LEVELS[c.rarity];
  const level = lo + (c.id % span);
  const el = elementOf(c.hue);
  const [opener, closer, grand] = LORE[c.set] || LORE.glowfen;
  const lore = `${opener[el][c.id % 3]} ${c.rarity >= 4 ? grand[c.id % 3] : closer[c.feature][(c.id >> 1) % 2]}`;
  const atk = Math.round((level * 230 + ((c.id * 53) % 6) * 100) / 50) * 50;
  const def = Math.round((level * 190 + ((c.id * 29) % 7) * 100) / 50) * 50;
  return { level, element: el, elementName: ELEMENT_NAMES[el], race: RACE[c.feature], typeLine: `[${ELEMENT_NAMES[el]} / ${RACE[c.feature]}]`, lore, atk, def, code: `${setById(c.set).code}-${String(c.id + 1).padStart(3, '0')}` };
}

/** Where a creature's picture lives: the card art, and a small copy for the Binder and the row of revealed cards. */
export const artUrl = (c) => `assets/packrip/${c.set || 'glowfen'}/art/${String(c.id).padStart(2, '0')}.webp`;
export const thumbUrl = (c) => `assets/packrip/${c.set || 'glowfen'}/thumb/${String(c.id).padStart(2, '0')}.webp`;

/** The creatures of one rarity index. */
export const creaturesOf = (rarity, set = 'glowfen') => setById(set).creatures.filter((c) => c.rarity === rarity);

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
  return creaturesOf(creature.rarity, creature.set).every((c) => c.id === creature.id || binder[c.id]);
}
