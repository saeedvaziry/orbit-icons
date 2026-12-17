import { unzipSync } from 'fflate'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import sharp from 'sharp'
import { readIcons, sizes, webpSize, sprite, catalog, offlinePage } from './library.mjs'

const icons = readIcons()

test('gallery and symbol sprite match the SVG sources', async () => {
  assert.equal(await readFile('orbit.svg', 'utf8'), sprite(icons))
  assert.equal(await readFile('gallery/catalog.js', 'utf8'), catalog(icons))
})

test('all paths fit the canvas and render distinct silhouettes', async () => {
  const seen = new Map()
  for (const { name, svg } of icons) {
    const padded = svg.replace('viewBox="0 0 24 24"', 'viewBox="-2 -2 28 28"')
      .replace('width="24" height="24"', 'width="224" height="224"')
    const alpha = await sharp(Buffer.from(padded)).extractChannel('alpha').raw().toBuffer()
    assert.ok(alpha.includes(255), name + ' is empty')
    const outside = alpha.some((a, i) => {
      if (a < 8) return false
      const x = i % 224
      const y = Math.floor(i / 224)
      return x < 16 || x >= 208 || y < 16 || y >= 208
    })
    assert.ok(!outside, name + ' extends beyond its viewBox')
    const key = alpha.toString('base64')
    assert.ok(!seen.has(key), name + ' duplicates ' + seen.get(key))
    seen.set(key, name)
  }
})

test('every vector has a PDF and transparent raster exports at the published sizes', async () => {
  const formats = sizes.map(size => ['png/' + size, 'png', size])
  formats.push(['webp', 'webp', webpSize], ['pdf', 'pdf', 24])
  for (const [dir, format, size] of formats) {
    const paths = icons.map(icon => icon.name + '.' + format).sort()
    assert.deepEqual((await readdir(dir)).filter(f => f.endsWith('.' + format)).sort(), paths)
    for (const file of paths) {
      const path = dir + '/' + file
      if (format === 'pdf') {
        const pdf = await readFile(path, 'latin1')
        assert.match(pdf, /^%PDF-/, path)
        assert.match(pdf, /\/MediaBox\s*\[0 0 24 24\]/, path)
        assert.doesNotMatch(pdf, /\/Subtype\s*\/Image/, path)
      } else {
        const raster = sharp(path)
        const info = await raster.metadata()
        assert.deepEqual([info.format, info.width, info.height, info.hasAlpha], [format, size, size, true], path)
        const alpha = await raster.extractChannel('alpha').raw().toBuffer()
        assert.ok(alpha.includes(0) && alpha.some(a => a > 180), path)
      }
    }
  }
})

test('the offline download includes every icon, the license and a working gallery', async () => {
  const zip = unzipSync(await readFile('orbit-icons.zip'))
  const page = Buffer.from(zip['orbit-icons/index.html']).toString()
  assert.equal(page, offlinePage(await readFile('index.html', 'utf8')))
  assert.doesNotMatch(page, /orbit-icons\.zip/)
  const assets = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(href => !href.startsWith('https://'))
  const paths = new Set([...assets, 'LICENSE', 'icons.json', 'orbit.svg'])
  for (const { name } of icons) {
    paths.add('svg/' + name + '.svg')
    paths.add('webp/' + name + '.webp')
    paths.add('pdf/' + name + '.pdf')
    for (const size of sizes) paths.add('png/' + size + '/' + name + '.png')
  }
  for (const path of paths) {
    const actual = zip['orbit-icons/' + path]
    assert.ok(actual && (await readFile(path)).equals(actual), 'Missing or stale asset ' + path)
  }
})
