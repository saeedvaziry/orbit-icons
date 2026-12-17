const get = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const byName = new Map(orbitIcons.map(i => [i.name, i]))
const glyph = name => byName.get(name).svg.replace('<svg ', '<svg aria-hidden="true" ')
const picks = 'orbit chat inbox sparkles bot coffee leaf headphones camera rocket heart command paw wind folder moon settings gamepad sun flower umbrella globe music terminal butterfly gift cloud-rain compass branch phone palette flame cake layers star pin bike shield aperture wifi lightbulb paperclip'.split(' ')
const ranks = new Map(picks.map((name, i) => [name, i]))
const sorted = [...orbitIcons].sort((a, b) => (ranks.get(a.name) ?? Infinity) - (ranks.get(b.name) ?? Infinity) || a.name.localeCompare(b.name))
const all = 'All icons'
const groups = [all, ...new Set(orbitIcons.map(i => i.category))]
let group = all
let results = []
let current
let timer

for (const el of document.querySelectorAll('[data-icon]')) el.outerHTML = glyph(el.dataset.icon)
const repo = get('repo').href
if (location.protocol !== 'file:') get('license').href = repo + '/blob/main/LICENSE'
get('summary').textContent = orbitIcons.length + ' icons ·'
get('query').placeholder = 'Search ' + orbitIcons.length + ' icons'

for (const label of groups) {
  const count = label === all ? orbitIcons.length : orbitIcons.filter(icon => icon.category === label).length
  const button = document.createElement('button')
  button.textContent = label
  button.dataset.group = label
  const number = document.createElement('span')
  number.textContent = count
  button.append(number)
  button.onclick = () => selectGroup(label)
  get('groups').append(button)
  get('group').add(new Option(label, label))
}

function selectGroup(label) {
  group = label
  get('group').value = label
  for (const button of get('groups').children) {
    button.setAttribute('aria-pressed', button.dataset.group === label)
  }
  render()
}

function render() {
  const query = get('query').value.trim().toLowerCase()
  const words = query.split(/[\s-]+/).filter(Boolean)
  const list = group === all ? sorted : orbitIcons.filter(icon => icon.category === group)
  results = list.filter(icon => {
    const terms = [icon.name, icon.category, icon.keywords].join(' ').toLowerCase()
    return words.every(word => terms.includes(word))
  })
  if (query) {
    const score = i => i.name === query ? 0 : i.name.startsWith(query) ? 1 : i.name.includes(query) ? 2 : 3
    results.sort((a, b) => score(a) - score(b))
  }
  get('results').textContent = query ? results.length + (results.length === 1 ? ' result' : ' results') + (group === all ? '' : ' in ' + group) : ''
  get('grid').innerHTML = results.map(({name}) =>
    '<button data-name="' + name + '" title="' + name + '" aria-label="' + name + '" aria-haspopup="dialog">' +
      glyph(name) + '<span>' + name + '</span></button>').join('')
  get('empty').hidden = results.length !== 0
  if (get('grid').getBoundingClientRect().top < document.querySelector('.toolbar').getBoundingClientRect().bottom) get('grid').scrollIntoView()
}

get('group').onchange = e => selectGroup(e.target.value)
get('query').oninput = render
get('clear').onclick = () => {
  get('query').value = ''
  selectGroup(all)
  get('query').focus()
}
get('theme').onclick = () => {
  const light = document.documentElement.dataset.theme !== 'light'
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
  const title = light ? 'Use dark theme' : 'Use light theme'
  get('theme').title = title
  get('theme').setAttribute('aria-label', title)
  get('theme').innerHTML = glyph(light ? 'moon' : 'sun')
}
get('size').oninput = e => {
  get('readout').value = e.target.value + ' px'
  get('grid').style.setProperty('--size', e.target.value + 'px')
}
get('names').onclick = () => {
  const hidden = get('grid').classList.toggle('no-names')
  get('names').setAttribute('aria-pressed', !hidden)
  get('names').title = hidden ? 'Show names' : 'Hide names'
}

function resetCopy() {
  clearTimeout(timer)
  get('copy').innerHTML = glyph('copy') + 'Copy SVG'
  get('source').hidden = true
}

function show(icon) {
  current = icon
  resetCopy()
  get('name').textContent = icon.name
  get('category').textContent = icon.category
  get('view-source').href = repo + '/blob/main/svg/' + icon.name + '.svg'
  get('large').innerHTML = glyph(icon.name)
  get('download').href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(icon.svg + '\n')
  get('download').download = icon.name + '.svg'
  for (const el of document.querySelectorAll('[data-dir]')) {
    const dir = el.dataset.dir
    const path = dir + '/' + icon.name + '.' + dir.split('/')[0]
    el.href = path
    if (location.protocol === 'file:') {
      el.removeAttribute('download')
      el.target = '_blank'
      el.rel = 'noopener'
      el.title = 'Open ' + path + ' in a new tab'
    }
  }
  for (const id of ['previous', 'next']) get(id).hidden = results.length === 1
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}

function move(step) {
  const idx = results.indexOf(current)
  show(results[(idx + step + results.length) % results.length])
}

get('grid').onclick = e => {
  const button = e.target.closest('button')
  if (button) show(byName.get(button.dataset.name))
}
get('previous').onclick = () => move(-1)
get('next').onclick = () => move(1)
get('close').onclick = () => dialog.close()
dialog.onclick = e => {
  if (e.target === dialog) dialog.close()
}
get('copy').onclick = async () => {
  const icon = current
  resetCopy()
  try {
    await navigator.clipboard.writeText(icon.svg)
    if (icon !== current) return
    get('copy').innerHTML = glyph('check') + 'Copied'
    timer = setTimeout(resetCopy, 1600)
  } catch {
    const source = get('source')
    source.value = icon.svg
    source.hidden = false
    source.select()
    get('copy').innerHTML = glyph('copy') + 'Copy selection'
  }
}

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (dialog.open) {
    if (e.target === get('source')) return
    if (e.key === 'ArrowLeft' && results.length > 1) move(-1)
    if (e.key === 'ArrowRight' && results.length > 1) move(1)
  } else if (e.key === '/' && e.target !== get('query')) {
    e.preventDefault()
    get('query').focus()
  } else if (e.key === 'Enter' && e.target === get('query') && results.length) {
    e.preventDefault()
    show(results[0])
  }
})

selectGroup(all)
