import { unstable_cache } from 'next/cache'
import { campusPayload } from '@/lib/app-auth'
import { storeTag } from '@/collections/Catalog'
import Canteen from './canteen'

const getStore = unstable_cache(async () => {
  const payload = await campusPayload()
  const publicRead = { overrideAccess: false as const, limit: 100 }
  const [products, categories, points, content] = await Promise.all([
    payload.find({ collection: 'products', ...publicRead, depth: 1, sort: '_order' }),
    payload.find({ collection: 'menu-categories', ...publicRead, depth: 0, sort: '_order' }),
    payload.find({ collection: 'campus-points', ...publicRead, depth: 0 }),
    payload.find({ collection: 'storefront', ...publicRead, where: { slug: { equals: 'home' } }, draft: false, depth: 1, limit: 1 }),
  ])
  return { products: products.docs, categories: categories.docs, points: points.docs, content: content.docs[0] ?? null }
}, ['campus-store-v1'], { tags: [storeTag] })

export default async function HomePage() {
  const store = await getStore().catch(() => null)
  return <Canteen products={store?.products ?? []} categories={store?.categories ?? []} points={store?.points ?? []} content={store?.content ?? null} disconnected={!store} />
}
