import { describe, expect, it } from 'vitest'

import type { Config, Field, JSONField, PayloadRequest, RichTextField } from '../../index.js'

import { sanitizeConfig } from '../../config/sanitize.js'
import { ValidationError } from '../../errors/ValidationError.js'
import { getCollectionInputSchema, getGlobalInputSchema } from './getEntityInputSchema.js'
import { validateCollectionData, validateGlobalData } from './validateEntityData.js'

const metadata: JSONField = {
  name: 'metadata',
  type: 'json',
  jsonSchema: {
    fileMatch: ['a://settings'],
    schema: { type: 'object', properties: { count: { type: 'number' } } },
    uri: 'a://settings',
  },
}
const settings: JSONField = { ...metadata, name: 'settings', interfaceName: 'Settings' }
const content: RichTextField = {
  name: 'content',
  type: 'richText',
  editor: {
    CellComponent: '',
    FieldComponent: '',
    jsonSchema: () => ({ type: 'object', properties: { root: { type: 'string' } } }),
    validate: () => true,
  },
}
const fields: Field[] = [
  { name: 'rows', type: 'array', fields: [{ name: 'label', type: 'text', required: true }] },
  metadata,
  settings,
  { ...settings, name: 'requiredSettings', required: true },
  content,
  { ...content, name: 'requiredContent', required: true },
]

const config = sanitizeConfig({
  collections: [{ slug: 'posts', fields }],
  globals: [{ slug: 'homepage', fields }],
} as Config)

const req = {
  payload: {
    collections: { posts: { config: config.collections[0] } },
    config,
    db: { defaultIDType: 'text' },
  },
} as unknown as PayloadRequest

const validData = { requiredContent: { root: 'hello' }, requiredSettings: { count: 1 } }

describe.each(['collection', 'global'])('%s input validation', (entity) => {
  const validate = ({ data }: { data: Record<string, unknown> }) =>
    entity === 'collection'
      ? validateCollectionData({ slug: 'posts', data, req })
      : validateGlobalData({ slug: 'homepage', data, req })

  it('should accept populated optional fields', () => {
    expect(() =>
      validate({
        data: {
          ...validData,
          content: { root: 'text' },
          metadata: { count: 2 },
          rows: [{ label: 'Category' }],
          settings: { count: 3 },
        },
      }),
    ).not.toThrow()
  })

  it.each(['rows', 'metadata', 'settings', 'content'])(
    'should accept null for optional %s',
    (field) => {
      expect(() => validate({ data: { ...validData, [field]: null } })).not.toThrow()
    },
  )

  it.each([
    ['rows', [{ label: 42 }]],
    ['metadata', { count: 'invalid' }],
    ['settings', { count: 'invalid' }],
    ['content', { root: 42 }],
    ['requiredSettings', null],
    ['requiredContent', null],
  ] as const)('should reject invalid %s', (field, value) => {
    expect(() => validate({ data: { ...validData, [field]: value } })).toThrow(ValidationError)
  })

  it('should keep the default tool schema compact', () => {
    const schema =
      entity === 'collection'
        ? getCollectionInputSchema({ collectionSlug: 'posts', req })
        : getGlobalInputSchema({ globalSlug: 'homepage', req })

    expect(schema?.properties).toMatchObject({
      rows: { type: 'array' },
      metadata: { type: 'object' },
      settings: { $ref: expect.any(String) },
      content: { type: 'object' },
    })
  })
})

it('should reject missing required fields on collection creation', () => {
  expect(() => validateCollectionData({ slug: 'posts', data: {}, req })).toThrow(ValidationError)
})
