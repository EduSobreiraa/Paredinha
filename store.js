const smoke = document.querySelector('#smoke')
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  smoke.play().catch(() => smoke.hidden = true)
  smoke.onended = () => smoke.hidden = true
}

const catalog = document.querySelector('.products')
const products = [...catalog.children].map(card => ({
  card,
  name: card.querySelector('.name').textContent,
  ...card.dataset,
  save: card.querySelector('.save'),
  item: card.querySelector('.item')
}))
const sort = document.querySelector('.order select')
sort.onchange = () => {
  const direction = Number(sort.value)
  const ordered = products.toSorted((a, b) => direction * a.name.localeCompare(b.name, 'pt-BR'))
  catalog.replaceChildren(...ordered.map(p => p.card))
}

const views = document.querySelectorAll('.views button')
for (const view of views) {
  view.onclick = () => {
    catalog.classList.toggle('list', view.id === 'list')
    for (const button of views) button.setAttribute('aria-pressed', button === view)
  }
}

const dialog = document.querySelector('dialog')
const panel = document.querySelector('#panel')
const closeButton = document.querySelector('#close')
closeButton.onclick = () => dialog.close()
const menu = document.querySelector('[data-panel="menu"]')
dialog.onclose = () => menu.setAttribute('aria-expanded', false)

function openPanel(title, content) {
  document.querySelector('#title').textContent = title
  panel.innerHTML = content
  if (!dialog.open) dialog.showModal()
  closeButton.focus()
  dialog.scrollTop = 0
}

function refresh() {
  const favorites = products.filter(p => p.favorite).length
  const total = products.reduce((sum, p) => sum + p.qty, 0)
  for (const [key, count] of Object.entries({ favoritos: favorites, sacola: total })) {
    const badge = document.querySelector(`[data-panel="${key}"] .badge`)
    badge.hidden = !count
    badge.textContent = count
  }
  for (const p of products) p.save.setAttribute('aria-pressed', p.favorite)
}

function persist() {
  refresh()
  try {
    const items = products.map(({ name, favorite, qty }) => ({ name, favorite, qty }))
    localStorage.setItem('paredinha', JSON.stringify(items))
  } catch { /* A seleção continua disponível nesta aba quando o navegador bloqueia o armazenamento. */ }
}

function detail(p) {
  openPanel(p.name, `
    <p>Cor ${p.color.toLowerCase()}. ${p.description}</p>
    <button class="btn btn--primary">Adicionar à sacola</button>`)
  panel.prepend(p.item.querySelector('.tile__media').cloneNode(true))
  panel.querySelector('button').onclick = () => changeQuantity(p, 1)
}

function changeQuantity(p, delta) {
  p.qty += delta
  persist()
  show('sacola')
  panel.querySelectorAll('.row')[products.filter(item => item.qty).indexOf(p)]?.querySelector(delta > 0 ? '.more' : '.less').focus()
}

function showRows(rows, mode) {
  const results = panel.querySelector('.results')
  results.replaceChildren()
  for (const p of rows) {
    const row = document.createElement('div')
    row.className = 'row'
    if (mode === 'sacola') {
      row.innerHTML = `
        <button class="icon less" aria-label="Retirar uma unidade de ${p.name}">−</button>
        <span>${p.qty}</span>
        <button class="icon more" aria-label="Adicionar uma unidade de ${p.name}">+</button>`
      row.querySelector('.less').onclick = () => changeQuantity(p, -1)
      row.querySelector('.more').onclick = () => changeQuantity(p, 1)
    } else {
      const heart = p.save.cloneNode(true)
      heart.onclick = () => {
        p.save.click()
        heart.setAttribute('aria-pressed', p.favorite)
        if (mode === 'favoritos') show(mode)
      }
      row.append(heart)
    }
    const item = p.item.cloneNode(true)
    item.onclick = () => detail(p)
    row.prepend(item)
    results.append(row)
  }
  if (!rows.length) {
    results.textContent = {
      busca: 'Nenhum modelo encontrado. Tente outro nome ou cor.',
      favoritos: 'Toque no coração de um produto para salvá-lo aqui.',
      sacola: 'Sua sacola está vazia. Abra um produto para adicioná-lo.'
    }[mode]
  }
}

function show(mode) {
  if (mode === 'menu') {
    menu.setAttribute('aria-expanded', true)
    openPanel('Menu', `<nav class="menu">
      <a href="#catalogo">Catálogo</a>
      <button data-panel="favoritos">Favoritos</button>
      <button data-panel="sacola">Sacola</button>
      <a href="#entregas">Entregas</a>
    </nav>`)
    panel.querySelectorAll('a').forEach(a => a.onclick = () => dialog.close())
    panel.querySelectorAll('button').forEach(b => b.onclick = () => show(b.dataset.panel))
    return
  }
  const title = { busca: 'Buscar produtos', favoritos: 'Favoritos', sacola: 'Sacola' }[mode]
  openPanel(title, '<div class="results" aria-live="polite"></div>')
  if (mode === 'busca') {
    panel.insertAdjacentHTML('afterbegin', '<label for="query">Nome ou cor</label><input type="search" id="query" autocomplete="off">')
    const input = panel.querySelector('input')
    const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    input.oninput = () => showRows(products.filter(p => normalize(p.name + ' ' + p.color).includes(normalize(input.value.trim()))), mode)
    input.focus()
    input.oninput()
  } else {
    showRows(products.filter(p => mode === 'favoritos' ? p.favorite : p.qty), mode)
    if (mode === 'sacola') panel.insertAdjacentHTML('beforeend', '<p class="muted">Esta prévia não envia pedidos nem processa pagamentos.</p>')
    panel.insertAdjacentHTML('beforeend', '<a href="#catalogo" class="btn btn--secondary">Ver catálogo</a>')
    panel.querySelector('a').onclick = () => dialog.close()
  }
}

let saved
try { saved = JSON.parse(localStorage.getItem('paredinha')) } catch { saved = [] }
for (const p of products) {
  const entry = Array.isArray(saved) && saved.find(item => item?.name === p.name)
  p.favorite = entry?.favorite === true
  p.qty = Number.isSafeInteger(entry?.qty) && entry.qty > 0 ? entry.qty : 0
  p.item.onclick = () => detail(p)
  p.save.onclick = () => {
    p.favorite = !p.favorite
    persist()
  }
}
refresh()
for (const button of document.querySelectorAll('.bar [data-panel]')) {
  button.onclick = () => show(button.dataset.panel)
}
