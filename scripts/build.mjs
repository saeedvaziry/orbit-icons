import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { finished } from 'node:stream/promises'
import PDFDocument from 'pdfkit'
import svgToPDF from 'svg-to-pdfkit'
import sharp from 'sharp'
import { zipSync } from 'fflate'
import { readIcons, sizes, webpSize, sprite, catalog, offlinePage } from './library.mjs'

const icons = readIcons()
const timestamp = new Date(Number(process.env.SOURCE_DATE_EPOCH || 0) * 1000)

function pdf({ name, svg }) {
  const doc = new PDFDocument({
    size: [24, 24],
    margin: 0,
    info: { Title: name, Creator: 'Orbit Icons', CreationDate: timestamp }
  })
  const stream = doc.pipe(createWriteStream('pdf/' + name + '.pdf'))
  svgToPDF(doc, svg.replaceAll('currentColor', '#000000'), 0, 0, {
    assumePt: true,
    warningCallback(message) { throw new Error(name + ' ' + message) }
  })
  doc.end()
  return finished(stream)
}

function render(svg, size) {
  return sharp(Buffer.from(svg), { density: size * 3 }).resize(size, size)
}

for (const dir of ['pdf', 'webp', ...sizes.map(size => 'png/' + size)]) {
  await mkdir(dir, { recursive: true })
}
for (const icon of icons) {
  const { name, svg } = icon
  await Promise.all([
    pdf(icon),
    ...sizes.map(size => render(svg, size).png().toFile('png/' + size + '/' + name + '.png')),
    render(svg, webpSize).webp({ lossless: true }).toFile('webp/' + name + '.webp')
  ])
}
await writeFile('orbit.svg', sprite(icons))
await writeFile('gallery/catalog.js', catalog(icons))

const bundle = {}
const files = [
  'LICENSE', 'icons.json', 'orbit.svg',
  'gallery/mark.svg', 'gallery/catalog.js', 'gallery/style.css', 'gallery/app.js'
]
for (const { name } of icons) {
  files.push('svg/' + name + '.svg', 'pdf/' + name + '.pdf', 'webp/' + name + '.webp')
  for (const size of sizes) files.push('png/' + size + '/' + name + '.png')
}
for (const path of files) bundle[path] = await readFile(path)
const page = await readFile('index.html', 'utf8')
bundle['index.html'] = Buffer.from(offlinePage(page))
await writeFile('orbit-icons.zip', zipSync({ 'orbit-icons': bundle }, { mtime: new Date(2000, 0, 1) }))
console.log('Exported ' + icons.length + ' icons and refreshed the gallery, sprite and ZIP.')
