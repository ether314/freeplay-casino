// Cast registry check (casino-cast-core): the original dealers, hosts and mascots in js/cast.js.
// For each character it checks the registry against the generator and the pictures on disk:
//   - ids and names are unique; the poses are exactly idle, win and lose, each with alt text that names the character (people)
//   - eight or more adult dealers and hosts (age 21 or over), two or three mascots
//   - the people differ: at least five skin tones, two presentations, three body types, and an age span of twenty years or more
//   - every id appears in tools/assets/cast.py, and every picture under assets/cast/ (320 and 160 px, each pose) is a real WebP
//   - castImage() returns the picture path and refuses an unknown pose or size
//   - only js/seats.js (the seats beside the tables) imports it, and index.html does not name it or a picture (cast-seats.cjs checks
//     the seats themselves)
// Usage: node tools/playtest/cast-check.cjs
// Exits 1 on any problem.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..');
const problems = [];
const fail = (msg) => problems.push(msg);

(async () => {
  const registryPath = path.join(ROOT, 'js', 'cast.js');
  const mod = await import(pathToFileURL(registryPath).href);
  const { CAST, POSES, SIZES, castById, castImage } = mod;
  const generator = fs.readFileSync(path.join(ROOT, 'tools', 'assets', 'cast.py'), 'utf8');

  if (JSON.stringify(POSES) !== JSON.stringify(['idle', 'win', 'lose'])) fail(`POSES is ${JSON.stringify(POSES)}`);
  if (JSON.stringify(SIZES) !== JSON.stringify([160, 320])) fail(`SIZES is ${JSON.stringify(SIZES)}`);

  const ids = CAST.map((c) => c.id);
  const names = CAST.map((c) => c.name);
  for (const [label, list] of [['id', ids], ['name', names]]) {
    const seen = new Set();
    for (const v of list) {
      if (seen.has(v)) fail(`${label} '${v}' appears more than once`);
      seen.add(v);
    }
  }

  const people = CAST.filter((c) => c.kind === 'person');
  const mascots = CAST.filter((c) => c.kind === 'mascot');
  const staff = people.filter((c) => c.role === 'dealer' || c.role === 'host');
  if (staff.length < 8) fail(`only ${staff.length} dealers and hosts (need 8)`);
  for (const c of staff) if (!(c.age >= 21)) fail(`${c.id} is not an adult (age ${c.age})`);
  if (mascots.length < 2 || mascots.length > 3) fail(`${mascots.length} mascots (need 2 or 3)`);
  if (people.length + mascots.length !== CAST.length) fail('a character has an unknown kind');

  const tones = new Set(people.map((c) => c.tone));
  const presents = new Set(people.map((c) => c.presents));
  const bodies = new Set(people.map((c) => c.body));
  const ages = people.map((c) => c.age);
  if (tones.size < 5) fail(`only ${tones.size} skin tones (need 5)`);
  if (presents.size < 2) fail(`only ${presents.size} presentations (need 2)`);
  if (bodies.size < 3) fail(`only ${bodies.size} body types (need 3)`);
  if (Math.max(...ages) - Math.min(...ages) < 20) fail('the ages span less than twenty years');

  for (const c of CAST) {
    for (const pose of POSES) {
      const alt = c.alt && c.alt[pose];
      if (typeof alt !== 'string' || alt.trim().length < 20) fail(`${c.id}: no alt text for ${pose}`);
      else if (alt.length > 200) fail(`${c.id}: alt text for ${pose} is over 200 characters`);
      else if (c.kind === 'person' && !alt.includes(c.name)) fail(`${c.id}: alt text for ${pose} does not name ${c.name}`);
    }
    if (!generator.includes(`id="${c.id}"`)) fail(`${c.id} is not in tools/assets/cast.py`);
    for (const size of SIZES) {
      for (const pose of POSES) {
        const file = path.join(ROOT, 'assets', 'cast', `${c.id}-${pose}-${size}.webp`);
        let head;
        try {
          head = fs.readFileSync(file).subarray(0, 12);
        } catch (err) {
          fail(`missing picture ${path.relative(ROOT, file)}`);
          continue;
        }
        if (head.toString('ascii', 0, 4) !== 'RIFF' || head.toString('ascii', 8, 12) !== 'WEBP') fail(`not a WebP: ${path.relative(ROOT, file)}`);
        if (castImage(c.id, pose, size) !== `assets/cast/${c.id}-${pose}-${size}.webp`) fail(`castImage path wrong for ${c.id} ${pose} ${size}`);
      }
    }
  }
  if (!castById('rollo')) fail('castById does not find rollo');
  for (const [pose, size] of [['dance', 320], ['idle', 64]]) {
    let threw = false;
    try {
      castImage('rollo', pose, size);
    } catch (err) {
      threw = err instanceof RangeError;
    }
    if (!threw) fail(`castImage accepted pose ${pose} size ${size}`);
  }

  // The seats beside the tables are the one place the cast is used.
  const jsDir = path.join(ROOT, 'js');
  const importers = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.name.endsWith('.js')) {
        if (/from\s+['"][^'"]*\bcast\.js['"]/.test(fs.readFileSync(p, 'utf8'))) importers.push(path.relative(ROOT, p));
      }
    }
  };
  walk(jsDir);
  if (importers.join() !== path.join('js', 'seats.js')) fail(`js/cast.js is imported by ${importers.join(', ') || 'nothing'} (expected js/seats.js alone)`);
  if (/\bcast\.js\b|assets\/cast\//.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'))) fail('index.html refers to the cast');

  if (problems.length) {
    for (const p of problems) console.log(`FAIL ${p}`);
    console.log(`cast: ${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log(`cast: OK, ${people.length} people (${staff.length} dealers and hosts) and ${mascots.length} mascots, ${CAST.length * POSES.length * SIZES.length} pictures`);
})().catch((err) => {
  console.log(`FAIL ${err && err.stack ? err.stack.split('\n')[0] : err}`);
  process.exit(1);
});
