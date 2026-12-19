'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { CampusPoint, MenuCategory, Order, Product, Storefront } from '@/payload-types'
import { Icon } from './icons'

type Session = {
  user: { name: string; email: string; accountType: 'guest' | 'student' | 'lecturer' | 'security' | 'staff' } | null
  cart: { id: Product['id']; quantity: number }[]
  favorites: Product['id'][]
  orders: Pick<Order, 'reference' | 'status' | 'items' | 'mode' | 'locationName' | 'totalCents' | 'createdAt' | 'timeline'>[]
}
type Panel = 'account' | 'cart' | 'orders' | 'favorites' | 'promotion' | 'location' | 'detail'
const empty: Session = { user: null, cart: [], favorites: [], orders: [] }
const money = (cents: number) => `$${(cents / 100).toFixed(2)}`
const goldButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#e8c264] px-5 py-2.5 text-sm font-bold text-[#211909] transition-colors hover:bg-[#f1d289] disabled:cursor-not-allowed disabled:opacity-60'
const lineButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e5dfd4] px-4 py-2 text-sm font-semibold hover:bg-[#f5eee0] dark:border-white/20 dark:hover:bg-white/10'
const iconButton = 'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[#eae4d9] bg-white/70 text-[#29251f] hover:bg-[#f9edd0] dark:border-white/15 dark:bg-white/10 dark:text-[#fff8ec]'
const inputClass = 'min-h-11 w-full rounded-xl border border-[#dfd7ca] bg-white px-3 py-2 text-sm text-[#231e15] dark:border-white/20 dark:bg-[#292821] dark:text-white'
const sectionTag = 'text-xs font-extrabold uppercase tracking-[.22em] text-[#76530f] dark:text-[#e8c264]'
const panels = ['account', 'cart', 'orders', 'favorites', 'promotion', 'location', 'detail'] as const

function Artwork({ src, alt, hero = false }: { src?: string | null; alt: string; hero?: boolean }) {
  const [bad, setBad] = useState(false)
  const path = bad && hero && src !== '/canteen/hero.webp' ? '/canteen/hero.webp' : src
  return path && (!bad || path !== src)
    ? <Image src={path} alt={alt} fill priority={hero} sizes={hero ? '(max-width: 768px) 100vw, 80vw' : '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'} onError={() => setBad(true)} className={`object-cover ${hero ? 'object-[67%_53%]' : ''}`} />
    : <div className="absolute inset-0 grid place-items-center bg-[#eadfc7] text-[#705021]"><Icon name="bowl" size={42} /><span className="sr-only">{alt}</span></div>
}

function Modal({ title, dark, children, close }: { title: string; dark: boolean; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement as HTMLElement | null
    dialog?.showModal()
    return () => { dialog?.close(); previous?.focus() }
  }, [])
  return <dialog ref={ref} aria-labelledby="panel-title" onCancel={event => { event.preventDefault(); close() }}
    className={`${dark ? 'campus-dark' : ''} fixed inset-0 m-auto max-h-[86dvh] w-[min(92vw,34rem)] overflow-auto rounded-[28px] border border-[#e8ddca] bg-[#fffcf6] p-5 text-[#241e16] shadow-2xl sm:p-7 dark:border-white/15 dark:bg-[#1f201d] dark:text-[#fff8eb]`}>
    <div className="mb-4 flex items-center justify-between gap-2"><h2 id="panel-title" className="font-display text-3xl">{title}</h2><button aria-label="Close dialog" className={iconButton} onClick={close}><Icon name="x" /></button></div>
    {children}
  </dialog>
}

function ProductCard({ item, price, kh, saved, add, favorite, detail, busy }: { item: Product; price: number; kh: boolean; saved: boolean; add: () => void; favorite: () => void; detail: () => void; busy: boolean }) {
  const media = typeof item.image === 'object' ? item.image : null
  return <article className="group min-w-0 overflow-hidden rounded-[22px] border border-[#eae3d6] bg-[#fffefa] shadow-[0_5px_18px_#56381408] dark:border-white/10 dark:bg-[#20211e]">
    <div className="relative aspect-[1.62] bg-[#e5d6b7]">
      <button onClick={detail} aria-label={`View ${item.name}`} className="absolute inset-0 w-full overflow-hidden"><Artwork key={media?.url} src={media?.url} alt={media?.alt ?? item.name} /></button>
      {item.badge && <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[#f7e7bb] px-2.5 py-1 text-xs font-bold text-[#503714]">{item.badge}</span>}
      <button onClick={favorite} disabled={busy} aria-pressed={saved} aria-label={`${saved ? 'Remove from' : 'Save to'} favorites: ${item.name}`} className="absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-[#fffcf4]/95 text-[#3c2c1e] shadow-sm hover:bg-[#f9e7b9]"><Icon name="heart" size={17} className={saved ? 'fill-[#a44736] text-[#a44736]' : ''} /></button>
    </div>
    <div className="p-4">
      <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-[#625b50] dark:text-[#ddd1bc]">
        {item.rating ? <span className="inline-flex items-center gap-1"><Icon name="star" size={14} className="fill-[#daab44] text-[#8b5c14]" />{item.rating.toFixed(1)}</span> : null}
        <span className="inline-flex items-center gap-1"><Icon name="clock" size={14} />{item.minutes} {kh ? 'នាទី' : 'min'}</span>
      </div>
      <button onClick={detail} className="min-h-11 text-left text-base leading-tight font-bold hover:underline">{kh ? item.khmer || item.name : item.name}</button>
      {item.khmer && !kh && <p lang="km" className="text-sm text-[#74644e] dark:text-[#d6cbb9]">{item.khmer}</p>}
      <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-[#625b50] dark:text-[#ddd1bc]">{kh ? item.descriptionKhmer || item.description : item.description}</p>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#eee8de] pt-3 dark:border-white/10">
        <div><span className="text-lg font-extrabold">{money(price)}</span>{price < item.priceCents && <s className="ml-2 text-sm text-[#6e6250] dark:text-[#ddd1bc]">{money(item.priceCents)}</s>}</div>
        <button className={`${goldButton} !px-3`} onClick={add} disabled={busy} aria-label={`Add ${item.name} to cart`}><Icon name="plus" size={16} /><span className="hidden sm:inline">{kh ? 'បន្ថែម' : 'Add'}</span></button>
      </div>
    </div>
  </article>
}

export default function Canteen({ products, categories, points, content, disconnected }: { products: Product[]; categories: MenuCategory[]; points: CampusPoint[]; content: Storefront | null; disconnected: boolean }) {
  const [state, setState] = useState<Session>(empty)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [dark, setDark] = useState(false)
  const [kh, setKh] = useState(false)
  const [mode, setMode] = useState<'pickup' | 'delivery'>('pickup')
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [all, setAll] = useState(false)
  const [sort, setSort] = useState('')
  const [chosen, setChosen] = useState<Product | null>(null)
  const [signup, setSignup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [notes, setNotes] = useState('')
  const pending = useRef<{ action: string; id: Product['id']; quantity?: number } | null>(null)
  const checkoutKey = useRef('')
  const searchRef = useRef<HTMLInputElement>(null)
  const T = (en: string, km: string) => kh ? km : en
  const load = async () => {
    const result = await fetch('/campus-session', { cache: 'no-store' })
    if (!result.ok) throw Error('Could not refresh your account.')
    setState(await result.json())
  }
  useEffect(() => { void load().catch(() => {}) }, [])
  useEffect(() => {
    if (panel !== 'orders') return
    const timer = window.setInterval(() => { void load().catch(() => {}) }, 12000)
    return () => window.clearInterval(timer)
  }, [panel])
  useEffect(() => { if (showSearch) searchRef.current?.focus() }, [showSearch])
  const pickPanel = (next: Panel | null) => { setError(''); setPanel(next) }
  const api = async (data: Record<string, unknown>) => {
    const response = await fetch('/campus-session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    const result = await response.json()
    if (!response.ok) throw Error(result.error || 'Please try again.')
    setState(result)
    return result as Session
  }
  async function perform(data: Record<string, unknown>, done?: () => void) {
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    try { await api(data); done?.() } catch (failure) { setError(failure instanceof Error ? failure.message : 'Please try again.') }
    finally { setBusy(false) }
  }
  function customerAction(action: 'cart' | 'favorite', id: Product['id'], quantity?: number) {
    const data = { action, id, quantity }
    if (!state.user) { pending.current = data; pickPanel('account'); return }
    void perform(data, () => { if (action === 'cart' && panel !== 'cart') setNotice(T('Cart updated.', 'កន្ត្រកត្រូវបានធ្វើបច្ចុប្បន្នភាព។')) })
  }
  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    const queued = pending.current
    setBusy(true); setError('')
    try {
      await api({ ...data, action: signup ? 'signup' : 'login' })
      pending.current = null
      if (queued) await api(queued)
      pickPanel(queued?.action === 'cart' ? 'cart' : null)
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Please try again.') }
    finally { setBusy(false) }
  }
  const priceFor = (product: Product) => {
    const role = state.user?.accountType ?? 'guest'
    return role === 'guest' ? product.priceCents : product[`${role}Cents`] ?? product.priceCents
  }
  const explore = (full = true, nextCategory = '') => {
    setAll(full); setCategory(nextCategory); setQuery(''); document.getElementById('menu')?.scrollIntoView({ block: 'start' })
  }
  const hero = typeof content?.hero === 'object' ? content.hero : null
  const label = (item: { name: string; khmer?: string | null }) => kh ? item.khmer || item.name : item.name
  const filtered = products.filter(product => {
    const cat = typeof product.category === 'object' ? product.category : categories.find(row => row.id === product.category)
    return (all || category || query || product.featured) &&
      (!category || String(cat?.id) === category) &&
      `${product.name} ${product.khmer ?? ''} ${product.description} ${product.ingredients ?? ''} ${cat?.name ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())
  })
  if (sort === 'price') filtered.sort((a, b) => priceFor(a) - priceFor(b))
  if (sort === 'rating') filtered.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  const count = state.cart.reduce((sum, row) => sum + row.quantity, 0)
  const modePoints = points.filter(point => point.mode === mode)
  const point = modePoints.find(row => String(row.id) === location)
  const cart = state.cart.map(row => ({ ...row, product: products.find(item => item.id === row.id) }))
  const subtotal = cart.reduce((sum, row) => sum + row.quantity * (row.product ? priceFor(row.product) : 0), 0)
  const title = panel && {
    account: T('My account', 'គណនីរបស់ខ្ញុំ'), cart: T('Your cart', 'កន្ត្រករបស់អ្នក'), orders: T('My orders', 'ការបញ្ជាទិញ'),
    favorites: T('Favorites', 'ចំណូលចិត្ត'), promotion: T('Campus offers', 'ការផ្តល់ជូន'), location: T('Choose fulfillment', 'ជ្រើសរើសទីតាំង'), detail: chosen ? label(chosen) : T('Menu item', 'មុខម្ហូប'),
  }[panel]
  const renderCard = (item: Product) => <ProductCard key={item.id} item={item} price={priceFor(item)} kh={kh} saved={state.favorites.includes(item.id)} busy={busy}
    detail={() => { setChosen(item); pickPanel('detail') }} favorite={() => customerAction('favorite', item.id)}
    add={() => customerAction('cart', item.id, (state.cart.find(row => row.id === item.id)?.quantity ?? 0) + 1)} />
  const fulfillment = <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      {(['pickup', 'delivery'] as const).map(option => <button key={option} onClick={() => { setMode(option); setLocation('') }} aria-pressed={mode === option} className={`${lineButton} ${mode === option ? 'border-[#b78532] bg-[#f8edce] text-[#33240b] dark:bg-[#e8c264]' : ''}`}><Icon name={option === 'pickup' ? 'bag' : 'truck'} size={18} />{option === 'pickup' ? T('Self pickup', 'ទៅយកផ្ទាល់') : T('Front desk', 'ដឹកដល់តុទទួលភ្ញៀវ')}</button>)}
    </div>
    <label className="block text-sm font-semibold">{T('Campus location', 'ទីតាំងក្នុងសាកលវិទ្យាល័យ')}
      <select className={`${inputClass} mt-1`} value={location} onChange={event => setLocation(event.target.value)}>
        <option value="">{T('Choose a location', 'ជ្រើសរើសទីតាំង')}</option>
        {modePoints.map(p => <option key={p.id} value={String(p.id)}>{label(p)}{p.feeCents ? ` · ${money(p.feeCents)}` : ''}</option>)}
      </select>
    </label>
    {!modePoints.length && <p className="text-sm">{T('No locations are currently available for this method.', 'មិនមានទីតាំងទេ។')}</p>}
  </div>
  return <div lang={kh ? 'km' : 'en'} className={`${dark ? 'campus-dark' : ''} min-h-screen bg-[#f8f6ef] text-[#22201b] dark:bg-[#141512] dark:text-[#fff9ef]`}>
    <header className="sticky top-0 z-20 border-b border-[#eae3d6] bg-[#fdfbf6]/95 backdrop-blur-lg dark:border-white/10 dark:bg-[#181915]/95">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3.5 sm:px-8 xl:px-14">
        <a href="#" className="flex min-h-11 shrink-0 items-center gap-2.5" aria-label="Campus Canteen home" onClick={() => { setAll(false); setCategory(''); setQuery('') }}>
          <span className="grid size-11 place-items-center rounded-[13px] border border-[#ebca74] bg-gradient-to-br from-[#f1d885] to-[#d8aa4d] text-[#342610] shadow-sm"><Icon name="brand" size={21} /></span>
          <span className="hidden leading-tight min-[370px]:block"><span className="block text-sm font-extrabold tracking-[.09em] uppercase">{content?.brand || 'Campus Canteen'}</span><span className="block text-xs font-semibold text-[#755824] dark:text-[#ead097]">{T('Your campus. Your food.', 'សាកលវិទ្យាល័យរបស់អ្នក។ អាហាររបស់អ្នក។')}</span></span>
        </a>
        <nav aria-label={T('Main navigation', 'ម៉ឺនុយមេ')} className="hidden items-center gap-1 lg:flex">
          <a href="#" onClick={() => { setAll(false); setCategory(''); setQuery('') }} className="inline-flex min-h-11 items-center rounded-full bg-[#f4ebd4] px-4 text-sm font-bold text-[#5b3d13]">{T('Home', 'ទំព័រដើម')}</a>
          <button onClick={() => explore()} className="min-h-11 px-3 text-sm font-semibold hover:underline">{T('Explore Menu', 'មើលម៉ឺនុយ')}</button>
          <a href="#categories" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold hover:underline">{T('Categories', 'ប្រភេទ')}</a>
          <button onClick={() => pickPanel('promotion')} className="min-h-11 px-3 text-sm font-semibold hover:underline">{T('Promotions', 'ការផ្តល់ជូន')}</button>
          <button onClick={() => pickPanel('orders')} className="min-h-11 px-3 text-sm font-semibold hover:underline">{T('My Orders', 'ការបញ្ជាទិញ')}</button>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <button className={iconButton} aria-label="Search menu" aria-expanded={showSearch} onClick={() => setShowSearch(value => !value)}><Icon name="search" size={18} /></button>
          <button className={`${iconButton} hidden sm:inline-flex`} aria-label={kh ? 'Switch to English' : 'Switch to Khmer'} onClick={() => setKh(!kh)}><span className="text-xs font-bold">{kh ? 'EN' : 'ខ្មែរ'}</span></button>
          <button className={`${iconButton} relative`} aria-label={`Cart, ${count} items`} onClick={() => pickPanel('cart')}><Icon name="bag" size={18} />{count > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-[#e8c264] px-1.5 text-xs font-bold text-black">{count}</span>}</button>
          <button className={`${iconButton} !bg-[#f1e3be] !text-[#4a3616]`} aria-label="My account" onClick={() => pickPanel('account')}>{state.user ? <span className="text-sm font-bold">{state.user.name.slice(0, 2).toUpperCase()}</span> : <Icon name="user" size={18} />}</button>
        </div>
      </div>
      {showSearch && <form className="mx-auto flex max-w-[1440px] gap-2 px-4 pb-3 sm:px-8 xl:px-14" onSubmit={event => { event.preventDefault(); setAll(true); document.getElementById('menu')?.scrollIntoView() }}>
        <input ref={searchRef} className={inputClass} type="search" placeholder={T('Search dishes, drinks, or ingredients…', 'ស្វែងរកម្ហូប ភេសជ្ជៈ ឬគ្រឿងផ្សំ…')} aria-label="Search dishes, drinks or ingredients" value={query} onChange={event => { setQuery(event.target.value); setCategory('') }} />
        <button className={goldButton}>{T('Search', 'ស្វែងរក')}</button>
      </form>}
    </header>
    <main className="mx-auto max-w-[1440px] px-4 pt-5 pb-12 sm:px-8 sm:pt-7 xl:px-14">
      <section className="relative isolate min-h-[390px] overflow-hidden rounded-[27px] bg-[#252019] text-[#fff8eb] shadow-[0_17px_40px_#54391824] sm:rounded-[32px]">
        <div className="absolute inset-0 -z-20 md:left-[34%]"><Artwork key={hero?.url} src={hero?.url || '/canteen/hero.webp'} alt={hero?.alt ?? 'Grilled chicken rice bowl with fresh herbs'} hero /></div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1d1914] via-[#211a11]/88 to-[#201810]/28 md:via-[#211a11]/50 md:to-transparent" />
        <div className="relative flex min-h-[390px] max-w-[670px] flex-col justify-center px-6 py-9 sm:px-11 lg:px-14 lg:py-11">
          <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-[#eec767]/40 bg-[#43341c]/70 px-3 py-1.5 text-xs font-bold tracking-[.15em] text-[#ffe1a0] uppercase"><Icon name="spark" size={13} />{content?.eyebrow || T('Freshly made on campus', 'ចម្អិនថ្មីៗក្នុងសាកលវិទ្យាល័យ')}</div>
          <h1 className="font-display text-[clamp(2.55rem,5.05vw,5rem)] leading-[.99] tracking-[-.025em]">{kh ? content?.headlineKhmer || 'ពេលវេលាដ៏ឆ្ងាញ់' : content?.headline || 'Delicious Moments,'}<br/><em className="font-normal text-[#efc670]">{kh ? content?.accentKhmer || 'នៅក្នុងសាកលវិទ្យាល័យ។' : content?.accent || 'Right on Campus.'}</em></h1>
          <p className="mt-5 max-w-[450px] text-sm leading-6 text-[#f3e9da] sm:text-[15px]">{kh ? content?.descriptionKhmer || 'រកមុខម្ហូប និងភេសជ្ជៈដែលអ្នកចូលចិត្ត ហើយជ្រើសរើសទៅយក ឬដឹកជញ្ជូនក្នុងសាកលវិទ្យាល័យ។' : content?.description || 'Discover your favorite meals and drinks, order in seconds, and enjoy convenient campus pickup or front desk delivery.'}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className={goldButton} onClick={() => explore()}>{T('Explore Menu', 'មើលម៉ឺនុយ')}<Icon name="arrow" size={17} /></button>
            <button className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur-md hover:bg-white/20" onClick={() => pickPanel('orders')}><Icon name="clock" size={17} />{T('View My Orders', 'មើលការបញ្ជាទិញ')}</button>
          </div>
        </div>
        <div className="absolute right-6 bottom-6 hidden items-center gap-3 rounded-2xl border border-[#fff8e3]/30 bg-[#221a10]/75 px-4 py-3 shadow-lg backdrop-blur-lg md:flex"><span className="grid size-10 place-items-center rounded-xl bg-[#efcc79] text-[#3b290c]"><Icon name="bowl" /></span><div><p className="text-xs font-bold tracking-[.12em] text-[#ffda8d] uppercase">{T('From the canteen', 'ពីអាហារដ្ឋាន')}</p><p className="text-sm font-semibold">{T('Freshly prepared for you', 'រៀបចំថ្មីសម្រាប់អ្នក')}</p></div></div>
      </section>

      <section aria-label="Campus ordering options" className="mt-5 grid overflow-hidden rounded-[22px] border border-[#ebe3d3] bg-[#fffdf7] shadow-[0_4px_18px_#694b1810] sm:grid-cols-3 dark:border-white/10 dark:bg-[#20211d]">
        {[
          { icon: 'pin', title: T('Self Pickup', 'ទៅយកផ្ទាល់'), sub: T('Collect at a campus canteen', 'ទៅយកនៅអាហារដ្ឋាន'), click: () => { setMode('pickup'); setLocation(''); pickPanel('location') } },
          { icon: 'truck', title: T('Front Desk Delivery', 'ដឹកដល់តុទទួលភ្ញៀវ'), sub: T('Delivered to designated campus desks', 'ដឹកជញ្ជូនដល់ទីតាំងដែលបានកំណត់'), click: () => { setMode('delivery'); setLocation(''); pickPanel('location') } },
          { icon: 'ticket', title: T('Campus Perks', 'អត្ថប្រយោជន៍'), sub: T('Special pricing for campus members', 'តម្លៃពិសេសសម្រាប់សមាជិក'), click: () => pickPanel('promotion') },
        ].map(option => <button key={option.icon} onClick={option.click} className="flex min-w-0 items-center gap-3 border-b border-[#efe7d8] px-4 py-3.5 text-left hover:bg-[#fbf3df] sm:border-r sm:border-b-0 sm:last:border-r-0 lg:px-5 dark:border-white/10 dark:hover:bg-white/5">
          <span className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-[#f6ecd2] text-[#805a1d]"><Icon name={option.icon} size={19} /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{option.title}</span><span className="mt-0.5 block text-sm text-[#60584b] dark:text-[#d8ccb7]">{option.sub}</span></span>
          <Icon className="shrink-0 text-[#866a35]" name="chevron" size={15} />
        </button>)}
      </section>

      <section id="categories" className="mt-9 scroll-mt-24">
        <p className={sectionTag}>{T('Find your flavor', 'ស្វែងរករសជាតិ')}</p>
        <h2 className="mt-1 font-display text-[clamp(1.9rem,3.2vw,2.65rem)] leading-tight">{T('Explore by Category', 'មើលតាមប្រភេទ')}</h2>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button aria-pressed={!category} onClick={() => explore()} className={`${lineButton} ${!category ? '!border-[#d6b364] !bg-[#f3e3b9] !text-[#4e3413]' : 'bg-[#fffdf7] dark:bg-white/5'}`}><Icon name="grid" size={18} />{T('All Items', 'ទាំងអស់')}</button>
          {categories.map(c => <button aria-pressed={category === String(c.id)} key={c.id} onClick={() => explore(true, String(c.id))} className={`${lineButton} ${category === String(c.id) ? '!border-[#d6b364] !bg-[#f3e3b9] !text-[#4e3413]' : 'bg-[#fffdf7] dark:bg-white/5'}`}><Icon name={c.icon ?? 'bowl'} size={18} className="text-[#896022] dark:text-[#e8c264]" />{label(c)}</button>)}
        </div>
      </section>

      <section id="menu" className="mt-9 scroll-mt-32">
        <p className={sectionTag}>{T('The campus menu', 'ម៉ឺនុយសាកលវិទ្យាល័យ')}</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <div><h2 className="font-display text-[clamp(1.9rem,3.2vw,2.65rem)] leading-tight">{query ? T('Search results', 'លទ្ធផលស្វែងរក') : all ? category ? label(categories.find(c => String(c.id) === category) ?? { name: 'Menu' }) : T('Explore the Menu', 'មើលម៉ឺនុយ') : T('Campus Favorites', 'ម្ហូបពេញនិយម')}</h2><p className="mt-1 text-sm text-[#625b50] dark:text-[#ddd1bc]">{all || query ? `${filtered.length} ${T('menu items', 'មុខម្ហូប')}` : T('The dishes and drinks our campus keeps coming back for.', 'ម្ហូប និងភេសជ្ជៈពេញនិយមនៅក្នុងសាកលវិទ្យាល័យ។')}</p></div>
          {all || query ? <select aria-label="Sort menu" value={sort} onChange={event => setSort(event.target.value)} className={`${inputClass} !w-auto`}><option value="">{T('Featured order', 'តាមលំដាប់')}</option><option value="price">{T('Lowest price', 'តម្លៃទាបបំផុត')}</option><option value="rating">{T('Highest rating', 'ពិន្ទុខ្ពស់បំផុត')}</option></select>
            : <button className={`${lineButton} bg-[#fffcf6] dark:bg-white/5`} onClick={() => explore()}>{T('View Full Menu', 'មើលម៉ឺនុយទាំងមូល')} <Icon name="arrow" size={16} /></button>}
        </div>
        {filtered.length ? <div className="mt-5 grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-4 lg:gap-5">{filtered.map(renderCard)}</div>
          : <div className="mt-5 rounded-2xl border border-dashed border-[#dfd1b7] p-8 text-center text-sm dark:border-white/20">{disconnected ? 'The menu could not be loaded. Please try again shortly.' : T('No menu items to display here.', 'មិនមានមុខម្ហូបសម្រាប់បង្ហាញទេ។')}</div>}
      </section>

      {content?.promotionTitle && <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#e5d0a2] bg-[#f3e8cc] p-6 text-[#352611] sm:px-8">
        <div><p className={sectionTag}>{T('Campus perks', 'អត្ថប្រយោជន៍')}</p><h2 className="mt-1 font-display text-3xl">{content.promotionTitle}</h2><p className="mt-1 text-sm">{content.promotionText}</p></div><button onClick={() => pickPanel('promotion')} className={goldButton}>{T('See campus offers', 'មើលការផ្តល់ជូន')}<Icon name="arrow" size={17} /></button>
      </section>}
      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#e8dfd0] pt-4 text-sm dark:border-white/10">
        <p className="font-semibold">{content?.brand || 'Campus Canteen'} <span className="font-normal">· {T('Your Campus. Your Food. Your Convenience.', 'សាកលវិទ្យាល័យរបស់អ្នក។ អាហាររបស់អ្នក។')}</span></p>
        <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="/admin">{T('Staff administration', 'រដ្ឋបាល')}</a>
      </footer>
    </main>

    <nav aria-label="Mobile navigation" className="sticky bottom-0 z-20 flex justify-around gap-1 border-t border-[#e9dfcb] bg-[#fffdf5]/95 px-2 py-1 backdrop-blur lg:hidden dark:border-white/15 dark:bg-[#1e201b]/95">
      {[{ icon: 'grid', text: T('Home', 'ទំព័រដើម'), click: () => { setAll(false); setQuery(''); setCategory(''); window.scrollTo(0, 0) } }, { icon: 'search', text: T('Explore', 'មើលម៉ឺនុយ'), click: () => explore() }, { icon: 'clock', text: T('Orders', 'ការបញ្ជាទិញ'), click: () => pickPanel('orders') }, { icon: 'bag', text: T('Cart', 'កន្ត្រក'), click: () => pickPanel('cart') }, { icon: 'user', text: T('Profile', 'ប្រវត្តិរូប'), click: () => pickPanel('account') }].map(item => <button key={item.icon} className="flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold" onClick={item.click}><Icon name={item.icon} size={17} />{item.text}</button>)}
    </nav>
    {(notice || error && !panel) && <p role="status" className="fixed right-4 bottom-16 z-25 rounded-xl bg-[#211b12] px-4 py-3 text-sm text-white">{error || notice}<button className="ml-2 min-h-11 min-w-11" onClick={() => { setNotice(''); setError('') }} aria-label="Dismiss message">×</button></p>}

    {panel && panels.includes(panel) && title && <Modal title={title} dark={dark} close={() => { pending.current = null; pickPanel(null) }}>
      {error && <p role="alert" className="mb-4 rounded-xl bg-[#f9e3de] p-3 text-sm text-[#752919]">{error}</p>}
      {panel === 'location' && <>{fulfillment}<button onClick={() => pickPanel(null)} className={`${goldButton} mt-4`}>{T('Continue browsing', 'បន្តមើលម៉ឺនុយ')}</button></>}
      {panel === 'promotion' && <div className="space-y-3"><p className="text-lg font-bold">{content?.promotionTitle || T('Member pricing', 'តម្លៃសមាជិក')}</p><p className="text-sm leading-6">{content?.promotionText || T('Sign in with a verified campus account to see prices available to your account category.', 'ចូលប្រើគណនីដែលបានផ្ទៀងផ្ទាត់ដើម្បីមើលតម្លៃសមាជិក។')}</p><button className={goldButton} onClick={() => { pickPanel(null); explore() }}>{T('Explore Menu', 'មើលម៉ឺនុយ')}</button></div>}
      {panel === 'account' && <div className="space-y-4">
        {state.user ? <><div><p className="text-lg font-bold">{state.user.name}</p><p className="text-sm">{state.user.email} · <span className="capitalize">{state.user.accountType}</span></p>{state.user.accountType === 'guest' && <p className="mt-2 text-sm">Campus pricing becomes available after an administrator verifies your campus ID.</p>}</div><div className="flex flex-wrap gap-2"><button className={lineButton} onClick={() => pickPanel('favorites')}><Icon name="heart" size={17} />{T('Favorites', 'ចំណូលចិត្ត')}</button><button className={lineButton} onClick={() => pickPanel('orders')}>{T('My orders', 'ការបញ្ជាទិញ')}</button><button disabled={busy} className={lineButton} onClick={() => void perform({ action: 'logout' })}>{T('Sign out', 'ចាកចេញ')}</button></div></>
          : <form onSubmit={authenticate} className="space-y-3">
            <p className="text-sm">{pending.current ? T('Sign in to save your selection.', 'ចូលដើម្បីរក្សាទុកជម្រើស។') : T('Use your campus email to get started.', 'ប្រើអ៊ីមែលសាកលវិទ្យាល័យដើម្បីចាប់ផ្តើម។')}</p>
            {signup && <><label className="block text-sm font-semibold">{T('Full name', 'ឈ្មោះពេញ')}<input name="name" autoComplete="name" className={`${inputClass} mt-1`} required maxLength={80} /></label><label className="block text-sm font-semibold">{T('Campus ID', 'អត្តលេខ')}<input name="campusId" className={`${inputClass} mt-1`} required maxLength={40} /></label></>}
            <label className="block text-sm font-semibold">{T('Email', 'អ៊ីមែល')}<input name="email" type="email" autoComplete="email" className={`${inputClass} mt-1`} required /></label>
            <label className="block text-sm font-semibold">{T('Password', 'ពាក្យសម្ងាត់')}<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} className={`${inputClass} mt-1`} minLength={signup ? 12 : undefined} required /></label>
            <div className="flex flex-wrap gap-2"><button disabled={busy} className={goldButton}>{signup ? T('Create account', 'បង្កើតគណនី') : T('Sign in', 'ចូលប្រើ')}</button><button type="button" className={lineButton} onClick={() => { setSignup(!signup); setError('') }}>{signup ? T('Back to sign in', 'ត្រឡប់ទៅការចូលប្រើ') : T('Create an account', 'បង្កើតគណនី')}</button></div>
          </form>}
        <div className="flex flex-wrap gap-2 border-t border-[#e4dac8] pt-3 dark:border-white/15">
          <button className={lineButton} onClick={() => setDark(!dark)} aria-pressed={dark}><Icon name={dark ? 'sun' : 'moon'} size={17} />{dark ? T('Light mode', 'របៀបភ្លឺ') : T('Dark mode', 'របៀបងងឹត')}</button>
          <button className={lineButton} onClick={() => setKh(!kh)}><Icon name="globe" size={17} />{kh ? 'English' : 'ភាសាខ្មែរ'}</button>
        </div>
      </div>}
      {panel === 'detail' && chosen && <div className="space-y-3">
        <div className="relative aspect-video overflow-hidden rounded-2xl"><Artwork key={chosen.id} src={typeof chosen.image === 'object' ? chosen.image?.url : null} alt={chosen.name} /></div>
        <p className="text-sm">{kh ? chosen.descriptionKhmer || chosen.description : chosen.description}</p>
        {chosen.ingredients && <p className="text-sm"><strong>{T('Ingredients:', 'គ្រឿងផ្សំ៖')}</strong> {chosen.ingredients}</p>}
        {chosen.allergens && <p className="text-sm"><strong>{T('Allergens:', 'អាលែហ្សី៖')}</strong> {chosen.allergens}</p>}
        <p className="text-sm">{chosen.minutes} {T('min preparation', 'នាទីសម្រាប់រៀបចំ')}</p>
        <button disabled={busy} className={goldButton} onClick={() => customerAction('cart', chosen.id, (state.cart.find(row => row.id === chosen.id)?.quantity ?? 0) + 1)}><Icon name="plus" size={17} />{T('Add to cart', 'ដាក់ក្នុងកន្ត្រក')} · {money(priceFor(chosen))}</button>
      </div>}
      {panel === 'favorites' && <div className="grid gap-3 min-[480px]:grid-cols-2">{products.filter(item => state.favorites.includes(item.id)).map(renderCard)}{!state.favorites.length && <p className="text-sm">{T('Save a dish using the heart button.', 'ចុចប៊ូតុងបេះដូងដើម្បីរក្សាទុកម្ហូប។')}</p>}</div>}
      {panel === 'cart' && <div className="space-y-4">
        {cart.map(row => <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7dfd0] pb-2 dark:border-white/15">
          <div className="min-w-0"><p className="text-sm font-bold">{row.product ? label(row.product) : 'Unavailable item'}</p><p className="text-sm">{row.product ? money(priceFor(row.product)) : 'Remove to continue'}</p></div>
          <div className="flex items-center gap-2"><button aria-label="Decrease quantity" className={iconButton} disabled={busy} onClick={() => customerAction('cart', row.id, row.quantity - 1)}><Icon name="minus" size={15} /></button><span>{row.quantity}</span><button aria-label="Increase quantity" className={iconButton} disabled={busy || row.quantity >= 20 || !row.product} onClick={() => customerAction('cart', row.id, row.quantity + 1)}><Icon name="plus" size={15} /></button></div>
        </div>)}
        {!cart.length ? <><p className="text-sm">{T('Your cart is empty.', 'កន្ត្រករបស់អ្នកទទេ។')}</p><button className={goldButton} onClick={() => { pickPanel(null); explore() }}>{T('Browse menu', 'មើលម៉ឺនុយ')}</button></> : <>
          {fulfillment}
          <label className="block text-sm font-semibold">{T('Order instructions', 'សេចក្តីណែនាំ')}<textarea maxLength={300} value={notes} onChange={event => setNotes(event.target.value)} className={`${inputClass} mt-1`} /></label>
          <div className="rounded-xl border border-[#e7dfcf] p-3 text-sm dark:border-white/15"><strong>{content?.cashEnabled ? T('Cash at handover', 'បង់សាច់ប្រាក់ពេលទទួល') : T('Cash ordering is currently closed.', 'ការបញ្ជាទិញជាសាច់ប្រាក់ត្រូវបានបិទ។')}</strong><p className="mt-1">{T('KHQR is not connected. No online payment will be requested.', 'KHQR មិនទាន់បានភ្ជាប់ទេ។')}</p></div>
          <dl className="space-y-1 text-sm"><div className="flex justify-between"><dt>{T('Subtotal', 'តម្លៃសរុបរង')}</dt><dd>{money(subtotal)}</dd></div><div className="flex justify-between"><dt>{T('Fulfillment fee', 'ថ្លៃសេវា')}</dt><dd>{money(point?.feeCents ?? 0)}</dd></div><div className="flex justify-between pt-1 text-base font-bold"><dt>{T('Total', 'សរុប')}</dt><dd>{money(subtotal + (point?.feeCents ?? 0))}</dd></div></dl>
          <button className={`${goldButton} w-full`} disabled={busy || !point || !content?.cashEnabled || cart.some(row => !row.product)} onClick={() => {
            checkoutKey.current ||= crypto.randomUUID()
            void perform({ action: 'checkout', mode, location: point?.id, payment: 'cash', key: checkoutKey.current, notes }, () => {
              checkoutKey.current = ''; setNotes(''); pickPanel('orders')
            })
          }}>{busy ? T('Submitting…', 'កំពុងផ្ញើ…') : T('Place cash order', 'បញ្ជាទិញ')}</button>
        </>}
      </div>}
      {panel === 'orders' && <div className="space-y-3">
        {state.user ? <><button className={lineButton} onClick={() => void load().catch(failure => setError(failure.message))}>{T('Refresh orders', 'ផ្ទុកការបញ្ជាទិញឡើងវិញ')}</button>
          {!state.orders.length && <p className="text-sm">{T('No orders yet.', 'មិនទាន់មានការបញ្ជាទិញទេ។')}</p>}
          {state.orders.map(order => <details key={order.reference} className="rounded-xl border border-[#e7dfcf] px-3 dark:border-white/15">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">{order.reference} · <span className="capitalize">{order.status}</span> · {money(order.totalCents)}</summary>
            <div className="space-y-2 pb-3 text-sm"><p>{order.locationName} · {order.mode} · Cash at handover</p><ul>{order.items.map((item, i) => <li key={i}>{item.quantity} × {item.name}</li>)}</ul><ol className="border-l-2 border-[#d5af61] pl-3">{(order.timeline ?? []).map((event, i) => <li key={i} className="py-1 capitalize">{event.status} · {new Intl.DateTimeFormat(kh ? 'km-KH' : 'en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Phnom_Penh' }).format(new Date(event.at))}</li>)}</ol></div>
          </details>)}</> : <><p className="text-sm">{T('Sign in to view your order history and track active orders.', 'ចូលប្រើដើម្បីមើល និងតាមដានការបញ្ជាទិញ។')}</p><button className={goldButton} onClick={() => pickPanel('account')}>{T('Sign in', 'ចូលប្រើ')}</button></>}
      </div>}
    </Modal>}
  </div>
}
