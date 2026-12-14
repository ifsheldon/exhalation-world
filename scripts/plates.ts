// Rebuild the gallery and workshop cover from the seven Blender views.
import { lstat, mkdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp, { type Sharp } from 'sharp'
import { plates } from '../src/gallery/plates'

const root = join(import.meta.dir, '..')
const renders = join(root, 'renders')
const assets = join(root, 'public')
const output = join(assets, 'plates')
const workshop = join(root, 'src/games/fourth-note')

for (const path of [renders, assets, output, workshop]) {
  if (path === output) await mkdir(path, { recursive: true })
  if (!(await lstat(path)).isDirectory()) throw new Error('Expected a gallery directory at ' + path)
}

async function writeJpeg(source: Sharp, destination: string) {
  // Sharp strips Blender metadata, including the local path to the scene.
  const jpeg = await source.jpeg({ quality: 91, mozjpeg: true }).toBuffer()
  const temporary = destination + '.tmp'
  await writeFile(temporary, jpeg, { flag: 'wx' })
  await rename(temporary, destination)
}

for (const { image } of plates) {
  const source = join(renders, image + '.png')
  if (!(await lstat(source)).isFile()) throw new Error('Expected a Blender render at ' + source)
  await writeJpeg(sharp(source), join(output, image + '.jpg'))
  if (image === 'Inspection') {
    await writeJpeg(
      sharp(source).resize({ width: 2200, withoutEnlargement: true }),
      join(workshop, 'cover.jpg'),
    )
  }
}
