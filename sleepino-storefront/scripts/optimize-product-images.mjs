import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const source = 'public/products'
const target = path.join(source, 'thumbs')
await fs.mkdir(target, { recursive: true })
const files = (await fs.readdir(source)).filter((name) => /^[a-f0-9]{24}\.webp$/i.test(name))
let next = 0, generated = 0
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < files.length) {
    const name = files[next++]
    const output = path.join(target, name)
    try { await fs.access(output); continue } catch {}
    await sharp(path.join(source, name)).resize({ width: 320, withoutEnlargement: true }).webp({ quality: 76, effort: 4 }).toFile(output)
    generated++
  }
}))
console.log('Generated ' + generated + ' thumbnails from ' + files.length + ' WebP originals.')
