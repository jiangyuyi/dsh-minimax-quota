import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { LEGACY_TOKEN_PLAN_URL, M_PLAN_URL } from '../lib/quota.js'

const SECRET = 'test-secret-key-must-not-leak'
const REF = 'MINIMAX_TEST_QUOTA_KEY'

function quotaBody() {
  return {
    model_remains: [{
      model_name: 'general',
      current_interval_used_percent: '0%',
      current_interval_total_percent: '100%',
      current_interval_status: 1,
      end_time: Date.now() + 15_000_000,
      remains_time: 15_000_000,
      current_weekly_used_percent: '60%',
      current_weekly_total_percent: '100%',
      current_weekly_status: 1,
      weekly_end_time: Date.now() + 500_000_000,
      weekly_remains_time: 500_000_000,
    }],
    base_resp: { status_code: 0, status_msg: 'success' },
  }
}

function mount(options = {}) {
  let route
  const providers = options.providers ?? {
    'minimax-cn': { apiKeyEnv: options.ref ?? REF, models: [] },
    'openai-codex': { models: [] },
  }
  const calls = { resolve: [], fetch: [] }
  const credentials = options.noCredentials ? undefined : {
    async resolve(ref) {
      calls.resolve.push(ref)
      return ref === REF && !options.missingKey ? { value: SECRET } : undefined
    },
  }
  const loader = options.noLoader ? undefined : {
    entries() {
      return [{ options: { name: '@deepseek-ai/dsh-llm-pi-ai' }, fiber: { config: { providers } } }]
    },
  }
  const webServer = { register(value) { route = value; return () => {} } }
  const ctx = {
    webServer,
    get(name) {
      if (name === 'credentials') return credentials
      if (name === 'loader') return loader
      if (name === 'webServer') return webServer
      return undefined
    },
    effect(callback) { callback() },
  }
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    calls.fetch.push({ url, init })
    if (options.fetchImpl) return options.fetchImpl(url, init)
    return new Response(JSON.stringify(quotaBody()), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    apply(ctx, options.config ?? {})
  } catch (error) {
    globalThis.fetch = originalFetch
    throw error
  }
  async function call(path = '/minimax-quota/api/summary', method = 'GET') {
    let status
    let headers
    let body = ''
    const req = { method, url: path }
    const res = {
      writableEnded: false,
      writeHead(value, responseHeaders) { status = value; headers = responseHeaders },
      end(value) { body = String(value ?? ''); this.writableEnded = true },
    }
    await route.handler(req, res)
    return { status, headers, json: body ? JSON.parse(body) : undefined }
  }
  return { route, calls, call, cleanup() { globalThis.fetch = originalFetch } }
}

test('Loader fallback discovers minimax-cn, resolves its credential reference, and normalizes quota', async () => {
  const harness = mount()
  try {
    const response = await harness.call()
    assert.equal(response.status, 200)
    assert.equal(response.json.ok, true)
    assert.equal(response.json.value.windows.fiveHour.remainingPercent, 100)
    assert.equal(response.json.value.windows.weekly.remainingPercent, 40)
    assert.deepEqual(harness.calls.resolve, [REF])
    assert.equal(harness.calls.fetch.length, 1)
    assert.equal(harness.calls.fetch[0].url, M_PLAN_URL)
    assert.equal(harness.calls.fetch[0].init.headers.authorization, `Bearer ${SECRET}`)
    assert.equal(JSON.stringify(response.json).includes(SECRET), false)
    assert.equal(response.headers['cache-control'], 'no-store')
  } finally { harness.cleanup() }
})

test('successful snapshots are cached and refresh=1 bypasses the cache', async () => {
  const harness = mount({ config: { cacheSeconds: 60 } })
  try {
    const first = await harness.call()
    const second = await harness.call()
    assert.equal(first.json.value.windows.fiveHour.remainingPercent, 100)
    assert.equal(second.json.value.windows.fiveHour.remainingPercent, 100)
    assert.equal(harness.calls.fetch.length, 1)
    const forced = await harness.call('/minimax-quota/api/summary?refresh=1')
    assert.equal(forced.json.ok, true)
    assert.equal(harness.calls.fetch.length, 2)
  } finally { harness.cleanup() }
})

test('a configured MiniMax route with a missing credential reports NO_CREDENTIAL without calling upstream', async () => {
  const harness = mount({ missingKey: true })
  try {
    const response = await harness.call()
    assert.deepEqual(response.json, { ok: false, error: { code: 'NO_CREDENTIAL', message: 'NO_CREDENTIAL' } })
    assert.equal(harness.calls.fetch.length, 0)
  } finally { harness.cleanup() }
})

test('an empty provider set reports NO_PROVIDER without calling upstream', async () => {
  const harness = mount({ providers: { 'openai-codex': {} } })
  try {
    const response = await harness.call()
    assert.equal(response.json.error.code, 'NO_PROVIDER')
    assert.equal(harness.calls.fetch.length, 0)
  } finally { harness.cleanup() }
})

test('a rejected M Plan key falls back to the legacy Token Plan endpoint', async () => {
  const urls = []
  const harness = mount({
    fetchImpl: async (url) => {
      urls.push(url)
      if (url === M_PLAN_URL) {
        return new Response(JSON.stringify({ base_resp: { status_code: 1016, status_msg: 'invalid api key' } }), { status: 200 })
      }
      return new Response(JSON.stringify({
        model_remains: {
          model_name: 'general', current_interval_status: 1, current_interval_remaining_percent: 75,
          current_weekly_status: 1, current_weekly_remaining_percent: 20,
        },
        base_resp: { status_code: 0, status_msg: 'success' },
      }), { status: 200 })
    },
  })
  try {
    const response = await harness.call()
    assert.equal(response.json.ok, true)
    assert.equal(response.json.value.windows.fiveHour.remainingPercent, 75)
    assert.equal(response.json.value.windows.weekly.remainingPercent, 20)
    assert.deepEqual(urls, [M_PLAN_URL, LEGACY_TOKEN_PLAN_URL])
  } finally { harness.cleanup() }
})

test('non-GET requests are rejected and an upstream failure is sanitized', async () => {
  const harness = mount({
    fetchImpl: async () => new Response('secret upstream diagnostics', { status: 500 }),
  })
  try {
    const wrongMethod = await harness.call('/minimax-quota/api/summary', 'POST')
    assert.equal(wrongMethod.status, 405)
    assert.equal(wrongMethod.headers.allow, 'GET')
    assert.equal(harness.calls.fetch.length, 0)
    const failed = await harness.call()
    assert.deepEqual(failed.json, { ok: false, error: { code: 'UPSTREAM_UNAVAILABLE', message: 'UPSTREAM_UNAVAILABLE' } })
    assert.equal(JSON.stringify(failed.json).includes('secret'), false)
    assert.equal(harness.calls.fetch.length, 1)
  } finally { harness.cleanup() }
})
