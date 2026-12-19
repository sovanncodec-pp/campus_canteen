import type { CollectionConfig } from 'payload'

import { createFolderField, createTagField } from 'payload'
import { invalidateStore } from './Catalog'

export const Media: CollectionConfig = {
  slug: 'media',
  hooks: { afterChange: [invalidateStore], afterDelete: [invalidateStore] },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    createFolderField({ relationTo: 'folders' }),
    createTagField({ relationTo: 'tags' }),
  ],
  upload: true,
}
