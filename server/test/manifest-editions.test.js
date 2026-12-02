import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import router, { defaultManifestSlug } from '../src/routes/connector.js'
import { readFileSync } from 'node:fs'

test('default manifest respects the deployment edition', () => {
  assert.equal(defaultManifestSlug({}), 'digiwp-ai-bridge')
  assert.equal(defaultManifestSlug({PUBLIC_BASE_URL: 'https://wpagentra.nabuxai.com/api'}), 'wpagentra-connector')
  assert.equal(defaultManifestSlug({PLUGIN_DISTRIBUTION: 'digiwp-ai-bridge', PUBLIC_BASE_URL: 'https://wpagentra.nabuxai.com/api'}), 'digiwp-ai-bridge')
})
test('explicit manifest endpoints serve distinct packages and versions', async () => {
  const app = express()
  app.use('/v1', router)
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const base = 'http://127.0.0.1:' + server.address().port + '/v1/plugin/manifest'
    const canonical = readFileSync(new URL('../../wp-agentra.php', import.meta.url), 'utf8')
    const version = /CB_VERSION', '([^']+)'/.exec(canonical)[1]
    for (const slug of ['digiwp-ai-bridge', 'wpagentra-connector']) {
      const response = await fetch(base + '/' + slug)
      assert.equal(response.status, 200)
      const manifest = await response.json()
      assert.equal(manifest.slug, slug)
      assert.equal(manifest.version, version)
      assert.ok(manifest.download_url.endsWith('/' + slug + '.zip'))
    }
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})
