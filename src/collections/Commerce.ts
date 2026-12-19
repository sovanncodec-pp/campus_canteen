import { APIError, type Access, type CollectionConfig, type Field } from 'payload'
import { accountTypes, isAdmin } from './Catalog'

const adminField = ({ req }: Parameters<Access>[0]) => req.user?.collection === 'admins'
const appUser: Access = ({ req }) => req.user?.collection === 'users' && !req.user.suspended
const ownUser: Access = ({ req }) => isAdmin({ req }) ? true : appUser({ req }) ? { id: { equals: req.user?.id } } : false
const ownOrder: Access = ({ req }) => isAdmin({ req }) ? true : appUser({ req }) ? { customer: { equals: req.user?.id } } : false
export const orderStatuses = ['placed', 'confirmed', 'preparing', 'ready', 'out for delivery', 'completed', 'cancelled'] as const
export const Users: CollectionConfig = {
  slug: 'users', auth: { tokenExpiration: 60 * 60 * 8, maxLoginAttempts: 5, lockTime: 600000 },
  admin: { group: 'Accounts', useAsTitle: 'email' },
  access: {
    admin: () => false, read: ownUser, update: ownUser, delete: isAdmin,
    create: ({ req }) => Boolean(req.context.campusSignup) || isAdmin({ req }),
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 80 },
    { name: 'campusId', type: 'text', required: true, maxLength: 40, access: { update: adminField } },
    { name: 'accountType', type: 'select', options: [...accountTypes], defaultValue: 'guest', required: true, access: { create: adminField, update: adminField } },
    { name: 'suspended', type: 'checkbox', defaultValue: false, access: { create: adminField, update: adminField } },
    { name: 'favorites', type: 'relationship', relationTo: 'products', hasMany: true, maxRows: 100, maxDepth: 0 },
    { name: 'cart', type: 'array', maxRows: 30, fields: [
      { name: 'product', type: 'relationship', relationTo: 'products', required: true, maxDepth: 0 },
      { name: 'quantity', type: 'number', required: true, min: 1, max: 20, validate: value => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 20 || 'Enter 1–20 items.' },
    ] },
  ],
}
const fixed = { update: () => false }
const itemFields: Field[] = [
  { name: 'product', type: 'relationship', relationTo: 'products', required: true, maxDepth: 0 },
  { name: 'name', type: 'text', required: true },
  { name: 'quantity', type: 'number', required: true },
  { name: 'unitCents', type: 'number', required: true },
]
export const Orders: CollectionConfig = {
  slug: 'orders', admin: { group: 'Operations', useAsTitle: 'reference', defaultColumns: ['reference', 'status', 'mode', 'totalCents', 'createdAt'] },
  access: { read: ownOrder, create: ({ req }) => Boolean(req.context.campusCheckout) && appUser({ req }) === true, update: isAdmin, delete: () => false },
  hooks: { beforeChange: [({ data, operation, originalDoc }) => {
    if (operation === 'create') return { ...data, status: 'placed' }
    const prev = originalDoc?.status
    if (!data.status || data.status === prev) return data
    const next: Record<string, string[]> = {
      placed: ['confirmed', 'cancelled'], confirmed: ['preparing', 'cancelled'], preparing: ['ready'],
      ready: originalDoc?.mode === 'delivery' ? ['out for delivery'] : ['completed'],
      'out for delivery': ['completed'],
    }
    if (!next[prev]?.includes(data.status)) throw new APIError('Invalid order status transition.', 400)
    return { ...data, timeline: [...(originalDoc?.timeline ?? []), { status: data.status, at: new Date().toISOString() }] }
  }] },
  fields: [
    { name: 'reference', type: 'text', required: true, index: true, unique: true, access: fixed },
    { name: 'customer', type: 'relationship', relationTo: 'users', required: true, index: true, maxDepth: 0, access: fixed },
    { name: 'items', type: 'array', required: true, minRows: 1, maxRows: 30, fields: itemFields, access: fixed },
    { name: 'mode', type: 'select', options: ['pickup', 'delivery'], required: true, access: fixed },
    { name: 'location', type: 'relationship', relationTo: 'campus-points', required: true, maxDepth: 0, access: fixed },
    { name: 'locationName', type: 'text', required: true, access: fixed },
    { name: 'notes', type: 'textarea', maxLength: 300, access: fixed },
    { name: 'feeCents', type: 'number', required: true, access: fixed },
    { name: 'totalCents', type: 'number', required: true, access: fixed },
    { name: 'status', type: 'select', options: [...orderStatuses], defaultValue: 'placed', required: true, index: true },
    { name: 'timeline', type: 'array', access: fixed, fields: [
      { name: 'status', type: 'text', required: true }, { name: 'at', type: 'date', required: true },
    ] },
  ],
}
