// Brings what was made in Blender into the game: npm run slimes
// It reads what 3d/slimes exports from its .blend files and writes src/odd-jobs/slimes/blender/*.json. Nothing else is touched.
// Another place for the 3d folder: npm run slimes -- /path/to/3d/slimes
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const from = path.resolve(process.argv[2] ?? path.join(here, '../../../../3d/slimes'))
const to = path.join(here, '../src/odd-jobs/slimes/blender')

for (const [blend, exported, name, out] of [
  ['blend/slimes.blend', 'src/shapes.js', 'B3D', 'slimes.json'],
  ['blend/people/bram.blend', 'src/bram_drawings.js', 'BRAM3D', 'bram.json'],
]) {
  const file = path.join(from, exported)
  if (!fs.existsSync(file)) throw new Error(`Cannot find ${file}. Give the folder: npm run slimes -- /path/to/3d/slimes`)
  if (fs.statSync(path.join(from, blend)).mtimeMs > fs.statSync(file).mtimeMs)
    throw new Error(`${blend} was saved after its last export. In the 3d folder run: zsh update_page.sh slimes`)
  // the export is a line or two of comment, then: const NAME = { plain JSON };
  const text = fs.readFileSync(file, 'utf8'),
    start = text.indexOf(`const ${name} = `)
  if (start < 0) throw new Error(`${file} has no ${name}`)
  const data = JSON.parse(
    text
      .slice(start + `const ${name} = `.length)
      .trim()
      .replace(/;$/, ''),
  )
  fs.mkdirSync(to, { recursive: true })
  // one line for each thing, so a change in Blender is a small change in git
  const lines = (o) =>
    Object.entries(o)
      .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
      .join(',\n')
  const body = Object.entries(data)
    .map(([k, v]) => {
      if (Array.isArray(v) && typeof v[0] === 'object')
        return `  ${JSON.stringify(k)}: [\n${v.map((x) => '    ' + JSON.stringify(x)).join(',\n')}\n  ]`
      return v && typeof v === 'object' && !Array.isArray(v)
        ? `  ${JSON.stringify(k)}: {\n${lines(v)}\n  }`
        : `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`
    })
    .join(',\n')
  fs.writeFileSync(path.join(to, out), `{\n${body}\n}\n`)
  console.log(`${out}: ${(fs.statSync(path.join(to, out)).size / 1024).toFixed(0)} KB from ${blend}`)
}
