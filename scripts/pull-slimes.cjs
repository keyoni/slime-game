// Copies the slime engine out of the 3d folder into this game, as one module.
//   node scripts/pull-slimes.cjs ~/dev/3d/slimes
// Run it again after changing the slimes there. Do not edit src/odd-jobs/slimes.js by hand.
const fs = require('fs'), path = require('path')
const from = process.argv[2]
if (!from) { console.error('Say where the slimes are: node scripts/pull-slimes.cjs <path to 3d/slimes>'); process.exit(1) }
const read = f => fs.readFileSync(path.join(from, 'src', f + '.js'), 'utf8')
const names = ['TAU', 'lerp', 'clamp', 'sm', 'hash', 'curve', 'oval', 'Pen', 'mix', 'rnd', 'bell', 'hold', 'Slime', 'CY', 'COLS', 'SHAPES', 'MATS', 'DRAW', 'TOPS', 'INSIDE', 'FX', 'FEEL', 'leap', 'put', 'slosh', 'crown0', 'CAST', 'THING', 'JOBS', 'POT', 'MID', 'piece', 'pot', 'PROPS', 'drawBram', 'idlePose']
const out = [
  '// Made by scripts/pull-slimes.cjs from 3d/slimes. Do not edit here: change it there and run the script again.',
  read('kit'),
  // Bram and the props keep their own little boxes, so their names do not clash with the slimes'.
  `const { drawBram, idlePose, soft } = (() => {${read('bram')}\nreturn { drawBram, idlePose, soft }; })();`,
  `const PROPS = (() => {${read('things')}\nreturn { sign, cottage, mushroom, tree, tuft, stone }; })();`,
  ...['slime', 'parts', 'feelings', 'cast', 'jobs'].map(read),
  `export { ${names.join(', ')} };`,
].join('\n')
const to = path.join(__dirname, '../src/odd-jobs/slimes.js')
fs.writeFileSync(to, out)
console.log(`${path.relative(process.cwd(), to)}  ${out.length >> 10} KB`)
