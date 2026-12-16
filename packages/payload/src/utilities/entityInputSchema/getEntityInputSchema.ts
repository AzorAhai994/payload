import type {
  CollectionSlug,
  FlattenedField,
  GlobalSlug,
  PayloadRequest,
  SanitizedCollectionConfig,
  SanitizedCollectionPermission,
  SanitizedGlobalConfig,
  SanitizedGlobalPermission,
} from '../../index.js'
import type { EntityInputSchema } from './types.js'

import { entityToStandaloneJSONSchema } from '../configToJSONSchema.js'
import { filterFieldsByAccess } from './filterFieldsByAccess.js'
import { sanitizeEntitySchema } from './sanitizeEntitySchema.js'

export const getCollectionInputSchema = ({
  collectionSlug,
  permissions,
  req,
  shouldKeepDeprecatedProperties,
  shouldKeepNullableContainers,
}: {
  collectionSlug: CollectionSlug
  permissions?: SanitizedCollectionPermission
  req: PayloadRequest
  /**
   * Keep optional properties marked `deprecated`, which are hidden from agents by default. Pass
   * `true` when validating input, so existing data that still contains them stays valid.
   */
  shouldKeepDeprecatedProperties?: boolean
  /** Keep nullable containers and custom field schemas intact for data validation. */
  shouldKeepNullableContainers?: boolean
}): EntityInputSchema | null => {
  const collection = req.payload.collections[collectionSlug]?.config

  if (!collection) {
    return null
  }

  const fields = permissions
    ? filterFieldsByAccess({
        blocks: req.payload.config.blocks,
        fields: collection.flattenedFields,
        permissions,
        shouldExcludeField: ({ create, update }) => !create && !update,
      })
    : collection.flattenedFields

  return buildEntityInputSchema({
    entity: collection,
    fields,
    req,
    shouldKeepDeprecatedProperties,
    shouldKeepNullableContainers,
  })
}

export const getGlobalInputSchema = ({
  globalSlug,
  permissions,
  req,
  shouldKeepDeprecatedProperties,
  shouldKeepNullableContainers,
}: {
  globalSlug: GlobalSlug
  permissions?: SanitizedGlobalPermission
  req: PayloadRequest
  /**
   * Keep optional properties marked `deprecated`, which are hidden from agents by default. Pass
   * `true` when validating input, so existing data that still contains them stays valid.
   */
  shouldKeepDeprecatedProperties?: boolean
  /** Keep nullable containers and custom field schemas intact for data validation. */
  shouldKeepNullableContainers?: boolean
}): EntityInputSchema | null => {
  const global = req.payload.config.globals.find((globalConfig) => globalConfig.slug === globalSlug)

  if (!global) {
    return null
  }

  const fields = permissions
    ? filterFieldsByAccess({
        blocks: req.payload.config.blocks,
        fields: global.flattenedFields,
        permissions,
        shouldExcludeField: ({ create, update }) => !create && !update,
      })
    : global.flattenedFields

  return buildEntityInputSchema({
    entity: global,
    fields,
    req,
    shouldKeepDeprecatedProperties,
    shouldKeepNullableContainers,
  })
}

const buildEntityInputSchema = ({
  entity,
  fields,
  req,
  shouldKeepDeprecatedProperties,
  shouldKeepNullableContainers,
}: {
  entity: SanitizedCollectionConfig | SanitizedGlobalConfig
  fields: FlattenedField[]
  req: PayloadRequest
  shouldKeepDeprecatedProperties?: boolean
  shouldKeepNullableContainers?: boolean
}): EntityInputSchema => {
  // The core schema generator reads flattenedFields from the entity and has no fields argument.
  const entityForSchema = { ...entity, flattenedFields: fields }
  const schema = entityToStandaloneJSONSchema({
    config: req.payload.config,
    defaultIDType: req.payload.db.defaultIDType,
    entity: entityForSchema,
    i18n: req.i18n,
    isToolSchema: !shouldKeepNullableContainers,
    variant: 'input',
  }) as unknown as EntityInputSchema

  return sanitizeEntitySchema({
    schema,
    shouldKeepDeprecatedProperties,
    shouldKeepNullableContainers,
  })
}
