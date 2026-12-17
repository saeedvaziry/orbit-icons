import { readFileSync, readdirSync } from 'node:fs'
import { deepStrictEqual, ok } from 'node:assert/strict'

export const sizes = [24, 48, 96]
export const webpSize = 256

export function readIcons() {
  const groups = JSON.parse(readFileSync('icons.json', 'utf8'))
  const icons = []
  for (const [category, entries] of Object.entries(groups)) {
    for (const [name, keywords] of Object.entries(entries)) {
      ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name), 'Invalid name ' + name)
      const svg = readFileSync('svg/' + name + '.svg', 'utf8').trim()
      ok(svg.startsWith('<svg ') && svg.endsWith('</svg>') && svg.includes('viewBox="0 0 24 24"'), name)
      ok(!/<(?!\/?(?:svg|g|circle|path|rect|ellipse)\b)|\bon\w+\s*=|href=|url\(/i.test(svg), 'Unexpected SVG content in ' + name)
      icons.push({ name, category, keywords, svg })
    }
  }
  deepStrictEqual(icons.map(icon => icon.name + '.svg').sort(), readdirSync('svg').filter(n => n.endsWith('.svg')).sort(),
    'List each SVG exactly once in icons.json')
  return icons
}

export function sprite(icons) {
  const symbols = icons.map(({ name, svg }) => svg
    .replace(/^<svg\s+[^>]*?viewBox=/, '<symbol id="orbit-' + name + '" viewBox=')
    .replace('</svg>', '</symbol>'))
  return '<svg xmlns="http://www.w3.org/2000/svg">\n' + symbols.join('\n') + '\n</svg>\n'
}

export function catalog(icons) {
  return 'const orbitIcons = [\n  ' + icons.map(icon => JSON.stringify(icon)).join(',\n  ') + '\n]\n'
}

export function offlinePage(page) {
  return page.replace(/^.*href="orbit-icons\.zip".*\n/m, '')
}
