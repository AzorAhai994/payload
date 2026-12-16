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

type InputSchemaOptions = {
  /**
   * Keep optional properties marked `deprecated`, which are hidden from agents by default. Pass
   * `true` when validating input, so existing data that still contains them stays valid.
   */
  shouldKeepDeprecatedProperties?: boolean
  /** Keep nullable containers and custom field schemas intact for data validation. */
  shouldKeepNullableContainers?: boolean
}

export const getCollectionInputSchema = ({
  collectionSlug,
  permissions,
  req,
  ...options
}: {
  collectionSlug: CollectionSlug
  permissions?: SanitizedCollectionPermission
  req: PayloadRequest
} & InputSchemaOptions): EntityInputSchema | null => {
  const collection = req.payload.collections[collectionSlug]?.config

  if (!collection) {
    return null
  }

  if (!permissions) {
    return buildEntityInputSchema({ entity: collection, options, req })
  }

  const fieldsAllowedByAccess = filterFieldsByAccess({
    blocks: req.payload.config.blocks,
    fields: collection.flattenedFields,
    permissions,
    shouldExcludeField: ({ create, update }) => !create && !update,
  })

  return buildEntityInputSchema({
    entity: collection,
    fields: fieldsAllowedByAccess,
    options,
    req,
  })
}

export const getGlobalInputSchema = ({
  globalSlug,
  permissions,
  req,
  ...options
}: {
  globalSlug: GlobalSlug
  permissions?: SanitizedGlobalPermission
  req: PayloadRequest
} & InputSchemaOptions): EntityInputSchema | null => {
  const global = req.payload.config.globals.find((globalConfig) => globalConfig.slug === globalSlug)

  if (!global) {
    return null
  }

  if (!permissions) {
    return buildEntityInputSchema({ entity: global, options, req })
  }

  const fieldsAllowedByAccess = filterFieldsByAccess({
    blocks: req.payload.config.blocks,
    fields: global.flattenedFields,
    permissions,
    shouldExcludeField: ({ create, update }) => !create && !update,
  })

  return buildEntityInputSchema({
    entity: global,
    fields: fieldsAllowedByAccess,
    options,
    req,
  })
}

const buildEntityInputSchema = ({
  entity,
  fields = entity.flattenedFields,
  options,
  req,
}: {
  entity: SanitizedCollectionConfig | SanitizedGlobalConfig
  fields?: FlattenedField[]
  options: InputSchemaOptions
  req: PayloadRequest
}): EntityInputSchema => {
  // The core schema generator reads flattenedFields from the entity and has no fields argument.
  const entityForSchema = { ...entity, flattenedFields: fields }
  const schema = entityToStandaloneJSONSchema({
    config: req.payload.config,
    defaultIDType: req.payload.db.defaultIDType,
    entity: entityForSchema,
    i18n: req.i18n,
    isToolSchema: !options.shouldKeepNullableContainers,
    variant: 'input',
  }) as unknown as EntityInputSchema

  return sanitizeEntitySchema({ ...options, schema })
}
