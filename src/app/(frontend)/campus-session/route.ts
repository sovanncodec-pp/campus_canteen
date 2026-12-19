import { createHash } from 'node:crypto'
import { appAuth, campusPayload } from '@/lib/app-auth'
import type { Product, User } from '@/payload-types'

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
const err = (error: string, status = 400) => json({ error }, status)
const text = (value: unknown) => typeof value === 'string' ? value.trim() : ''
const id = (value: unknown) => typeof value === 'string' || typeof value === 'number' ? value : null
const related = (value: Product | User['id']) => typeof value === 'object' ? value.id : value

async function session() {
  const sessionUser = await appAuth.currentUser()
  if (!sessionUser) return json({ user: null, cart: [], favorites: [], orders: [] })
  const payload = await campusPayload()
  const access = { user: sessionUser, overrideAccess: false as const }
  const [user, orders] = await Promise.all([
    payload.findByID({ collection: 'users', id: sessionUser.id, ...access, depth: 0 }),
    payload.find({ collection: 'orders', ...access, depth: 0, limit: 50, sort: '-createdAt' }),
  ])
  return json({
    user: { name: user.name, accountType: user.accountType, email: user.email },
    cart: (user.cart ?? []).map(row => ({ id: related(row.product), quantity: row.quantity })),
    favorites: (user.favorites ?? []).map(related),
    orders: orders.docs.map(({ reference, status, items, mode, locationName, totalCents, createdAt, timeline }) =>
      ({ reference, status, items, mode, locationName, totalCents, createdAt, timeline })),
  })
}
export async function GET() {
  try { return await session() } catch { return err('Could not load your account.', 503) }
}

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || !request.headers.get('content-type')?.startsWith('application/json')) return err('Unsupported request.', 403)
  if (Number(request.headers.get('content-length')) > 12000) return err('Request too large.', 413)
  try {
    const body = await request.json()
    const action = body?.action
    if (action === 'logout') { await appAuth.logout(); return await session() }
    const payload = await campusPayload()
    if (action === 'signup' || action === 'login') {
      const email = text(body.email).toLowerCase()
      const password = typeof body.password === 'string' ? body.password : ''
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !password || password.length > 128) return err('Enter a valid email and password.')
      if (action === 'signup') {
        const name = text(body.name), campusId = text(body.campusId)
        if (!name || name.length > 80 || !campusId || campusId.length > 40 || password.length < 12) return err('Add your name, campus ID, and a password of at least 12 characters.')
        try { await payload.create({ collection: 'users', overrideAccess: false, context: { campusSignup: true }, data: { name, email, password, campusId, accountType: 'guest' } }) }
        catch { return err('Unable to create an account. If you already registered, sign in instead.') }
      }
      try { if (!(await appAuth.login(email, password))) return err('Unable to sign in with those credentials.', 401) }
      catch { return err('Unable to sign in with those credentials.', 401) }
      return await session()
    }
    const user = await appAuth.currentUser()
    if (!user) return err('Sign in to continue.', 401)
    const access = { user, overrideAccess: false as const }
    const account = await payload.findByID({ collection: 'users', id: user.id, ...access, depth: 0 })
    if (action === 'cart' || action === 'favorite') {
      const productID = id(body.id)
      if (productID == null) return err('Select a menu item.')
      const cart = (account.cart ?? []).map(row => ({ product: related(row.product), quantity: row.quantity }))
      const favorites = (account.favorites ?? []).map(related)
      if (action === 'cart') {
        const q = body.quantity
        if (!Number.isInteger(q) || q < 0 || q > 20) return err('Choose a quantity from 0 to 20.')
        if (q > 0) await payload.findByID({ collection: 'products', id: productID, ...access, depth: 0 })
        const next = cart.filter(row => String(row.product) !== String(productID))
        if (q > 0) next.push({ product: productID as Product['id'], quantity: q })
        await payload.update({ collection: 'users', id: user.id, ...access, data: { cart: next } })
      } else {
        const next = favorites.filter(item => String(item) !== String(productID))
        if (next.length === favorites.length) {
          await payload.findByID({ collection: 'products', id: productID, ...access, depth: 0 })
          next.push(productID as Product['id'])
        }
        await payload.update({ collection: 'users', id: user.id, ...access, data: { favorites: next } })
      }
      return await session()
    }
    if (action === 'checkout') {
      const mode = body.mode
      const location = id(body.location)
      const key = text(body.key)
      const notes = text(body.notes)
      if (body.payment !== 'cash') return err('KHQR is not connected. No payment request was created.')
      if ((mode !== 'pickup' && mode !== 'delivery') || location == null || !/^[a-f0-9-]{36}$/i.test(key) || notes.length > 300) return err('Select an eligible campus location.')
      const reference = `CC-${createHash('sha256').update(`${user.id}:${key}`).digest('hex').slice(0, 16).toUpperCase()}`
      const previous = await payload.find({ collection: 'orders', ...access, where: { reference: { equals: reference } }, limit: 1 })
      if (previous.docs.length) return await session()
      const [{ docs: [settings] }, point] = await Promise.all([
        payload.find({ collection: 'storefront', ...access, where: { slug: { equals: 'home' } }, draft: false, limit: 1 }),
        payload.findByID({ collection: 'campus-points', id: location, ...access, depth: 0 }),
      ])
      if (!settings?.cashEnabled || point.mode !== mode || !point.active) return err('That fulfillment or payment option is not available.')
      const cart = account.cart ?? []
      if (!cart.length) return err('Your cart is empty.')
      const items = await Promise.all(cart.map(async row => {
        const product = await payload.findByID({ collection: 'products', id: related(row.product), ...access, depth: 0 })
        const role = account.accountType
        const unitCents = role === 'guest' ? product.priceCents : product[`${role}Cents`] ?? product.priceCents
        return { product: product.id, name: product.name, quantity: row.quantity, unitCents }
      }))
      const feeCents = point.feeCents ?? 0
      const totalCents = items.reduce((sum, row) => sum + row.quantity * row.unitCents, feeCents)
      await payload.create({
        collection: 'orders', ...access, context: { campusCheckout: true },
        data: { reference, customer: user.id, items, mode, location: point.id, locationName: point.name, feeCents, totalCents, notes, status: 'placed', timeline: [{ status: 'placed', at: new Date().toISOString() }] },
      })
      await payload.update({ collection: 'users', id: user.id, ...access, data: { cart: [] } })
      return await session()
    }
    return err('Unknown action.')
  } catch { return err('Unable to finish that request. Check availability and try again.') }
}
