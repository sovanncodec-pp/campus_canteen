import type { Access, CollectionConfig, Field } from 'payload'

export const isAdmin: Access = ({ req }) => req.user?.collection === 'admins'
const active: Access = ({ req }) => isAdmin({ req }) ? true : { active: { equals: true } }
const published: Access = ({ req }) => isAdmin({ req }) ? true : { _status: { equals: 'published' } }
export const storeTag = 'campus-store'
export async function invalidateStore() {
  // CLI mutations run outside Next's request context.
  try { const { revalidateTag } = await import('next/cache'); revalidateTag(storeTag, { expire: 0 }) } catch {}
}
const hooks = { afterChange: [invalidateStore], afterDelete: [invalidateStore] }
const editable = { create: isAdmin, update: isAdmin, delete: isAdmin }
const name: Field = { name: 'name', type: 'text', required: true, maxLength: 100 }
const khmer: Field = { name: 'khmer', type: 'text', maxLength: 100 }
const enabled: Field = { name: 'active', type: 'checkbox', defaultValue: true, index: true }
export const accountTypes = ['guest', 'student', 'lecturer', 'security', 'staff'] as const
const cents = (name: string, required = false): Field => ({
  name, type: 'number', min: 0, max: 100000, required, validate: (value) =>
    value == null && !required || typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100000 || 'Enter a whole number of cents.',
})
export const Categories: CollectionConfig = {
  slug: 'menu-categories', admin: { group: 'Catalog', useAsTitle: 'name' },
  access: { ...editable, read: active }, hooks, orderable: true,
  fields: [name, khmer, { name: 'icon', type: 'select', options: ['sun', 'bowl', 'moon', 'snack', 'coffee', 'tea', 'juice', 'dessert', 'leaf'] }, enabled],
}
export const Products: CollectionConfig = {
  slug: 'products', admin: { group: 'Catalog', useAsTitle: 'name' },
  access: { ...editable, read: active }, hooks, orderable: true,
  fields: [
    name, khmer, { type: 'slug', useAsSlug: 'name' },
    { name: 'category', type: 'relationship', relationTo: 'menu-categories', required: true, maxDepth: 1 },
    { name: 'image', type: 'upload', relationTo: 'media', maxDepth: 1 },
    { name: 'description', type: 'textarea', required: true },
    { name: 'descriptionKhmer', type: 'textarea' },
    { name: 'ingredients', type: 'textarea' }, { name: 'allergens', type: 'textarea' },
    cents('priceCents', true), ...accountTypes.slice(1).map(role => cents(`${role}Cents`)),
    { name: 'minutes', type: 'number', min: 1, max: 120, required: true },
    { name: 'rating', type: 'number', min: 0, max: 5 },
    { name: 'badge', type: 'text', maxLength: 30 },
    { name: 'featured', type: 'checkbox', defaultValue: false }, enabled,
  ],
}
export const CampusPoints: CollectionConfig = {
  slug: 'campus-points', admin: { group: 'Operations', useAsTitle: 'name' },
  access: { ...editable, read: active }, hooks,
  fields: [name, khmer, { name: 'mode', type: 'select', options: ['pickup', 'delivery'], required: true, index: true }, cents('feeCents'), enabled],
}
export const Storefront: CollectionConfig = {
  slug: 'storefront', admin: { group: 'Content', useAsTitle: 'name' },
  access: { ...editable, read: published }, hooks, versions: { drafts: true },
  fields: [
    name, { type: 'slug', useAsSlug: 'name' },
    { name: 'brand', type: 'text' }, { name: 'eyebrow', type: 'text' },
    { name: 'headline', type: 'text' }, { name: 'headlineKhmer', type: 'text' },
    { name: 'accent', type: 'text' }, { name: 'accentKhmer', type: 'text' },
    { name: 'description', type: 'textarea' }, { name: 'descriptionKhmer', type: 'textarea' },
    { name: 'hero', type: 'upload', relationTo: 'media', maxDepth: 1 },
    { name: 'promotionTitle', type: 'text' }, { name: 'promotionText', type: 'textarea' },
    { name: 'cashEnabled', type: 'checkbox', defaultValue: false },
  ],
}
