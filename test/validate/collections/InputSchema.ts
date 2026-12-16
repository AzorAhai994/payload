import type { CollectionConfig } from 'payload'

import { getInputSchemaFields, inputSchemaCollectionSlug } from '../shared.js'

export const inputSchemaCollection: CollectionConfig = {
  slug: inputSchemaCollectionSlug,
  fields: getInputSchemaFields(),
}
