import { multiTenantPlugin } from '@payloadcms/plugin-multi-tenant'

import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'

export default buildConfigWithDefaults({
  disableMCP: true,
  config: {
    typescript: { autoGenerate: false },
    branching: true,
    collections: [
      { slug: 'users', auth: true, fields: [] },
      { slug: 'sites', admin: { useAsTitle: 'name' }, fields: [{ name: 'name', type: 'text' }] },
      { slug: 'posts', fields: [{ name: 'title', type: 'text' }] },
    ],
    plugins: [
      multiTenantPlugin({
        collections: { posts: {} },
        tenantField: { name: 'site' },
        tenantsSlug: 'sites',
        userHasAccessToAllTenants: () => true,
      }),
    ],
  },
  seed: async (payload) => {
    await payload.create({ collection: 'users', data: devUser, overrideAccess: true })
    for (const name of ['Alpha', 'Bravo']) {
      await payload.create({ collection: 'sites', data: { name }, overrideAccess: true })
    }
  },
  suite: 'branching-scope',
})
