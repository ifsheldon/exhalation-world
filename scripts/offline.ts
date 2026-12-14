// Package the rendered Astro pages for browsers that block ES modules on file:.
// Both exports use the same HTML, CSS and compiled client entry points.
import { lstat, readFile, rename, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { routes } from '../src/lib/site'

const root = join(import.meta.dir, '..')
const dist = join(root, 'dist')
const types = new Map([
  ['.webp', 'image/webp'],
  ['.woff2', 'font/woff2'],
  ['.jpg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.glb', 'model/gltf-binary'],
])

// Only package regular assets in the directories produced by this build.
const files = new Map<string, string>()
for (const dir of ['_astro', 'plates']) {
  const folder = join(dist, dir)
  if (!(await lstat(folder)).isDirectory()) throw new Error('Expected an asset directory at ' + folder)
  for await (const name of new Bun.Glob('*').scan({ cwd: folder, onlyFiles: true })) {
    const path = join(folder, name)
    if ((await lstat(path)).isFile()) files.set(dir + '/' + name, path)
  }
}
function asset(url: string) {
  const path = files.get(url.replace(/^\//, ''))
  if (!path) throw new Error('Missing built asset ' + url)
  return path
}

async function embed(url: string) {
  const path = asset(url)
  const type = types.get(extname(path))
  if (!type) throw new Error('Unknown file format for ' + url)
  return 'data:' + type + ';base64,' + (await readFile(path)).toString('base64')
}

// Keep the distribution notices with each offline copy, including the licenses
// for the decoder bundled by Three.js and the fonts embedded in the CSS.
let credits = await readFile(join(root, 'NOTICE'), 'utf8')
for (const path of ['LICENSE', 'LICENSES/CC-BY-4.0.txt', 'LICENSES/meshoptimizer-MIT.txt']) {
  credits += '\n' + path + '\n' + (await readFile(join(root, path), 'utf8'))
}
for (const name of ['three', '@fontsource/cormorant-garamond', '@fontsource/dm-sans']) {
  credits += '\n' + name + '\n' + (await readFile(join(root, 'node_modules', name, 'LICENSE'), 'utf8'))
}
await writeFile(join(dist, 'licenses.txt'), credits)

async function standalone(page: string) {
  let html = await readFile(join(dist, page), 'utf8')
  // Resolve the local fonts and cover in Astro's inlined stylesheets.
  for (const [token, url] of html.matchAll(/url\(["']?(\/_astro\/[\w.-]+)["']?\)/g)) {
    html = html.replaceAll(token, 'url(' + (await embed(url)) + ')')
  }
  const scripts: string[] = []
  const response = new HTMLRewriter()
    .on('script[type=module][src]', {
      element(el) {
        scripts.push(asset(el.getAttribute('src')!))
        el.remove()
      },
    })
    .on('link[rel=modulepreload]', {
      element(el) {
        el.remove()
      },
    })
    .on('a[href^="plates/"]', {
      element(el) {
        // The standalone gallery creates Blob links from its embedded images.
        // The web-only plates directory does not travel with this file.
        el.removeAttribute('href')
      },
    })
    .on('img[src]', {
      async element(el) {
        el.setAttribute('src', await embed(el.getAttribute('src')!))
      },
    })
    .on('[data-model]', {
      async element(el) {
        el.setAttribute('data-model', await embed(el.getAttribute('data-model')!))
      },
    })
    .transform(new Response(html))
  const markup = await response.text()
  if (scripts.length !== 1) throw new Error('Expected a single Astro client entry for ' + page)
  const bundle = await Bun.build({ entrypoints: scripts, format: 'iife', target: 'browser', minify: true })
  if (!bundle.success) throw new AggregateError(bundle.logs, 'Unable to bundle ' + page)
  const code = (await bundle.outputs[0].text()).replaceAll(/<\/script/gi, '<\\/script')
  return markup.replace('</body>', () => '<script>' + code + '</script><!--\n' + credits + '\n--></body>')
}

// Generate each page in dist first. Leave existing offline copies intact on
// compilation failure, including the title screen a player may have bookmarked.
for (const page of Object.values(routes)) {
  const output = await standalone(page)
  await writeFile(join(dist, page + '.offline'), output, { flag: 'wx' })
  console.log('Offline', page, (Buffer.byteLength(output) / 1e6).toFixed(2) + ' MB')
}
for (const page of Object.values(routes)) {
  await rename(join(dist, page + '.offline'), join(root, page))
}
