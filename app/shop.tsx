'use client'

import { useEffect, useRef, useState } from 'react'
import type { Product } from '@/lib/catalog'
import { money, total, readBag, saveBag } from './bag'
import '../smoke.css'
import './shop.css'

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
type Item = ReturnType<typeof readBag>[number]
type Panel = 'Menu' | 'Buscar produtos' | 'Favoritos' | 'Sacola' | Item

function photo(slot: number | null) {
  if (slot === null) return <svg aria-hidden="true" viewBox="0 0 418 296">
    <rect width="418" height="296" fill="#202028"/>
    <text x="209" y="155" textAnchor="middle" fill="currentColor" fontSize="24">Sem foto</text>
  </svg>
  const y = [511, 890, 1257][Math.floor((slot - 1) / 2)]
  return <svg aria-hidden="true" viewBox={`${slot % 2 ? 34 : 482} ${y} 418 296`}>
    <use href="#colecao"/>
  </svg>
}

export default function Shop({ products, admin }: { products: Product[], admin: boolean }) {
  const [items, setItems] = useState(products.map(p => ({ ...p, qty: 0, favorite: false })))
  const [blocked, setBlocked] = useState(false)
  const [panel, setPanel] = useState<Panel>('Menu')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState(0)
  const [list, setList] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    function load() { setItems(readBag(products)) }
    load()
    window.addEventListener('pageshow', load)
    return () => window.removeEventListener('pageshow', load)
  }, [products])

  function open(mode: Panel) {
    setPanel(mode)
    setQuery('')
    dialog.current!.showModal()
    dialog.current!.scrollTop = 0
  }

  function change(p: Item, update: Partial<Item>) {
    const next = items.map(i => i.id === p.id ? { ...i, ...update } : i)
    setItems(next)
    setBlocked(!saveBag(next))
  }

  const count = items.reduce((n, p) => n + p.qty, 0)
  const favorites = items.filter(p => p.favorite)
  const rows = panel === 'Sacola' ? items.filter(p => p.qty) : panel === 'Favoritos' ? favorites :
    items.filter(p => normalize([p.name, p.description].join(' ')).includes(normalize(query.trim())))

  function save(p: Item) {
    return <button className="heart" aria-label={'Favoritar ' + p.name} aria-pressed={p.favorite}
      onClick={() => change(p, { favorite: !p.favorite })}><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#heart"/></svg></button>
  }

  function item(p: Item) {
    const price = money(p.price)
    return <button className="view" aria-label={`Ver ${p.name} ${price}`} onClick={() => open(p)}>
      {photo(p.demo_slot)}<span>{p.name} <strong>{price}</strong></span>
    </button>
  }

  return <div className="shopfront smoke-intro">
    <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}><defs>
      <filter id="smoke-drift" height="160%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".006 .009" numOctaves="2"/>
        <feOffset result="flow">
          <animate attributeName="dy" begin="1.7s" dur="19s" repeatCount="indefinite" from="0" to="-60"/>
        </feOffset>
        <feDisplacementMap in="SourceGraphic" in2="flow" xChannelSelector="R" yChannelSelector="G" scale="0">
          <animate attributeName="scale" begin="1.7s" dur="19s" repeatCount="indefinite"
            values="0;25;-20;0" keyTimes="0;.27;.77;1" calcMode="spline"
            keySplines=".33 0 .67 1;.42 0 .58 1;.33 0 .67 1"/>
        </feDisplacementMap>
      </filter>
      <image id="colecao" href="/media/colecao.jpg" width="934" height="1685"/>
      <path id="heart" d="M20.6 4.9a5.55 5.55 0 0 0-7.85 0l-.75.8-.75-.8a5.55 5.55 0 0 0-7.85 7.85L12 21l8.6-8.25a5.55 5.55 0 0 0 0-7.85Z"/>
    </defs></svg>
    <video id="smoke" muted autoPlay playsInline disablePictureInPicture aria-hidden="true" poster="/media/nevoa.jpg">
      <source src="/media/nevoa.mp4" type="video/mp4" media="(prefers-reduced-motion: no-preference)" />
    </video>
    <nav>
      <button aria-label="Abrir menu" onClick={() => open('Menu')}><svg viewBox="0 0 24 24"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button>
      <a href="#catalogo" aria-label="Catálogo"><svg width="48" viewBox="119 6 83 88"><use href="#colecao"/></svg></a>
      <span>Entrega grátis em Feira de Santana</span>
      <a href="/conta">Conta</a>
      <button aria-label="Buscar produtos" onClick={() => open('Buscar produtos')}><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="8"/><path d="m16.4 16.4 5.2 5.2"/></svg></button>
      <button aria-label="Favoritos" onClick={() => open('Favoritos')}><svg viewBox="0 0 24 24"><use href="#heart"/></svg>{favorites.length || ''}</button>
      <button aria-label="Sacola" onClick={() => open('Sacola')}><svg viewBox="0 0 24 24"><path d="M4 7h16l1 13a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20zM8 9V6a4 4 0 1 1 8 0v3"/></svg>{count || ''}</button>
    </nav>
    <h1 aria-label="Paredinha Store">
      <span className="banner-smoke" aria-hidden="true">
        {[0, 1].map(layer => <img key={layer} src="/media/fumaca.jpg" alt="" sizes="100vw"
          srcSet="/media/fumaca-mobile.jpg 810w, /media/fumaca.jpg 2172w" fetchPriority="high" />)}
      </span>
      <svg viewBox="131 164 690 143" aria-hidden="true"><use href="#colecao"/></svg>
    </h1>
    <main id="catalogo">
      <header>
        <h2>Catálogo</h2><span>{items.length} produtos</span>
        <select aria-label="Ordenar produtos" value={sort} onChange={e => setSort(Number(e.target.value))}>
          <option value={0}>Ordenar</option><option value={1}>A a Z</option><option value={-1}>Z a A</option>
        </select>
        <button aria-label="Exibir em grade" aria-pressed={!list} onClick={() => setList(false)}>⊞</button>
        <button aria-label="Exibir em lista" aria-pressed={list} onClick={() => setList(true)}>☰</button>
      </header>
      <div className={list ? 'list' : 'tiles'}>
        {items.slice().sort((a,b) => sort * a.name.localeCompare(b.name, 'pt-BR')).map(p =>
          <article key={p.id}>{item(p)}{save(p)}</article>)}
      </div>
      {!items.length && <p>Nenhum produto disponível.</p>}
      <footer>Entrega grátis em Feira de Santana ou retirada no local selecionado.</footer>
    </main>
    <dialog ref={dialog} aria-labelledby="title">
      <header><h2 id="title">{typeof panel === 'string' ? panel : panel.name}</h2>
        <button aria-label="Fechar" onClick={() => dialog.current!.close()}>×</button></header>
      {panel === 'Menu' ? <div className="links">
        <a href="#catalogo" onClick={() => dialog.current!.close()}>Catálogo</a>
        <a href="/conta">Minha conta</a><a href="/pedidos">Meus pedidos</a>
        {admin && <><a href="/admin">Estoque</a><a href="/admin/pedidos">Pedidos e vendas</a></>}
      </div> : typeof panel === 'object' ? <>
        {photo(panel.demo_slot)}<p>{panel.description}</p><p>{money(panel.price)}</p>
        <button className="primary" onClick={() => { change(panel, {qty: panel.qty + 1}); open('Sacola') }}>Adicionar à sacola</button>
      </> : <>
        {panel === 'Buscar produtos' && <input type="search" aria-label="Nome ou cor" placeholder="Nome ou cor" value={query} onChange={e => setQuery(e.target.value)}/>}
        {!rows.length && <p>{panel === 'Sacola' ? 'Sua sacola está vazia.' : 'Nenhum produto encontrado.'}</p>}
        {rows.map(p => <article key={p.id}>{item(p)}{panel === 'Sacola' ? <>
          <button aria-label={'Retirar uma unidade de ' + p.name} onClick={() => change(p, { qty: p.qty - 1 })}>−</button>
          {p.qty}
          <button aria-label={'Adicionar uma unidade de ' + p.name} onClick={() => change(p, { qty: p.qty + 1 })}>+</button>
        </> : save(p)}</article>)}
        {panel === 'Sacola' && count > 0 && <><p>Total {money(total(rows))}</p>
          {blocked ? <p>Permita o armazenamento local para continuar.</p> : <a className="primary" href="/checkout">Revisar pedido</a>}</>}
      </>}
    </dialog>
  </div>
}
