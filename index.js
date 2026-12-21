/** Host half: reads the existing DSH credential and serves a normalized quota snapshot. */
import {
  LEGACY_TOKEN_PLAN_URL,
  M_PLAN_URL,
  QuotaError,
  isMinimaxProvider,
  parseQuotaResponse,
} from './lib/quota.js'

const PI_AI_PACKAGE = '@deepseek-ai/dsh-llm-pi-ai'
const ROUTE_PATH = '/minimax-quota/api/summary'
const REQUEST_TIMEOUT_MS = 12_000
const DEFAULT_CACHE_SECONDS = 10

export const inject = ['webServer']

function writeJson(res, status, payload, headers = {}) {
  if (res.writableEnded) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...headers,
  })
  res.end(JSON.stringify(payload))
}

function errorPayload(error) {
  const code = error instanceof QuotaError ? error.code : 'INTERNAL'
  return { ok: false, error: { code, message: code } }
}

async function requestJson(url, apiKey) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  let response
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { authorization: `Bearer ${apiKey}`, accept: 'application/json' },
      signal: controller.signal,
    })
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new QuotaError('AUTH_FAILED')
      if (response.status === 429) throw new QuotaError('RATE_LIMITED')
      if (response.status === 404 || response.status === 405) throw new QuotaError('ENDPOINT_UNAVAILABLE')
      if (response.status >= 500) throw new QuotaError('UPSTREAM_UNAVAILABLE')
      throw new QuotaError('UPSTREAM_ERROR')
    }
    try {
      return await response.json()
    } catch {
      throw new QuotaError('BAD_RESPONSE')
    }
  } catch (error) {
    if (error instanceof QuotaError) throw error
    if (controller.signal.aborted || error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new QuotaError('TIMEOUT')
    }
    throw new QuotaError('NETWORK')
  } finally {
    clearTimeout(timer)
  }
}

/**
 * M Plan has the documented percentage endpoint. Older Token Plan keys use the
 * legacy endpoint, so retry there only for an upstream rejection, never after
 * a timeout or transport failure (which would double the wait).
 */
async function fetchQuotaFromMiniMax(apiKey) {
  let firstError
  try {
    return parseQuotaResponse(await requestJson(M_PLAN_URL, apiKey))
  } catch (error) {
    firstError = error instanceof QuotaError ? error : new QuotaError('UPSTREAM_ERROR')
    const canTryLegacy = ['AUTH_FAILED', 'PERMISSION_DENIED', 'NO_ACTIVE_PLAN', 'UPSTREAM_REJECTED', 'ENDPOINT_UNAVAILABLE', 'BAD_RESPONSE', 'UPSTREAM_ERROR']
      .includes(firstError.code)
    if (!canTryLegacy) throw firstError
  }

  try {
    return parseQuotaResponse(await requestJson(LEGACY_TOKEN_PLAN_URL, apiKey))
  } catch (legacyError) {
    // Both endpoints rejected. Prefer a recognized plan/auth classification
    // from the legacy endpoint; otherwise retain the documented M Plan error.
    if (legacyError instanceof QuotaError && legacyError.code !== 'BAD_RESPONSE') throw legacyError
    throw firstError
  }
}

function unwrapConfigRef(value) {
  if (value && typeof value.get === 'function') {
    try {
      return value.get()
    } catch {
      return undefined
    }
  }
  return value
}

function entriesOf(value) {
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).filter(([id]) => isMinimaxProvider(id))
    .map(([id, profile]) => ({ id, profile: profile && typeof profile === 'object' ? profile : {} }))
}

/** Plugin body. */
export function apply(ctx, config = {}) {
  const configuredTtl = Number(config.cacheSeconds)
  const cacheTtlMs = (Number.isFinite(configuredTtl) && configuredTtl >= 0 ? configuredTtl : DEFAULT_CACHE_SECONDS) * 1000
  let cache
  let inflight

  /**
   * Read provider declarations without importing the pi-ai package or touching
   * its runtime. A host with the synced-config service exposes the same object
   * directly; the Loader fallback is what this packaged Desktop composition
   * uses. Only route ids and apiKeyEnv reference names are inspected here.
   */
  function minimaxProfiles() {
    const found = new Map()

    const service = ctx.get('config')
    if (service !== undefined && typeof service.resolveConfigByPackage === 'function') {
      try {
        const shared = service.resolveConfigByPackage(PI_AI_PACKAGE)
        for (const item of entriesOf(unwrapConfigRef(shared?.providers))) {
          if (!found.has(item.id)) found.set(item.id, item)
        }
      } catch {
        // The Loader below remains the authoritative fallback.
      }
    }

    const loader = ctx.get('loader')
    if (loader !== undefined && typeof loader.entries === 'function') {
      try {
        for (const entry of loader.entries()) {
          if (entry?.options?.name !== PI_AI_PACKAGE) continue
          const providers = unwrapConfigRef(entry.fiber?.config?.providers)
          for (const item of entriesOf(providers)) {
            if (!found.has(item.id)) found.set(item.id, item)
          }
        }
      } catch {
        // An absent or changing Loader yields whichever profiles were readable.
      }
    }

    return [...found.values()]
  }

  async function readKey(ref) {
    if (typeof ref !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(ref)) return undefined
    const credentials = ctx.get('credentials')
    let value
    try {
      value = credentials === undefined ? undefined : (await credentials.resolve(ref))?.value
    } catch {
      value = undefined
    }
    if (typeof value !== 'string' || value.trim() === '') {
      const ambient = process.env[ref]
      value = typeof ambient === 'string' ? ambient : undefined
    }
    if (typeof value !== 'string' || value.trim() === '') return undefined
    const normalized = value.trim()
    // A credential is placed directly into an HTTP authorization header. Refuse
    // whitespace and controls instead of letting fetch echo a malformed value.
    if (!/^[\x21-\x7e]+$/.test(normalized)) throw new QuotaError('INVALID_CREDENTIAL')
    return normalized
  }

  async function resolveMiniMaxKey() {
    const profiles = minimaxProfiles()
    const refs = []
    for (const { profile } of profiles) {
      if (typeof profile.apiKeyEnv === 'string' && profile.apiKeyEnv.trim() !== '') refs.push(profile.apiKeyEnv.trim())
    }
    // An explicit override is useful for non-pi-ai compositions. Provider
    // references stay first so a stale override never shadows the live model.
    if (typeof config.apiKeyEnv === 'string' && config.apiKeyEnv.trim() !== '') refs.push(config.apiKeyEnv.trim())

    if (profiles.length === 0 && refs.length === 0) throw new QuotaError('NO_PROVIDER')
    for (const ref of new Set(refs)) {
      const key = await readKey(ref)
      if (key !== undefined) return key
    }
    throw new QuotaError('NO_CREDENTIAL')
  }

  async function loadSnapshot() {
    const key = await resolveMiniMaxKey()
    try {
      return await fetchQuotaFromMiniMax(key)
    } catch (error) {
      if (error instanceof QuotaError) throw error
      throw new QuotaError('UPSTREAM_ERROR')
    }
  }

  function getSnapshot(force) {
    const now = Date.now()
    if (!force && cache !== undefined && now - cache.at < cacheTtlMs) return Promise.resolve(cache.value)
    if (!force && inflight !== undefined) return inflight

    const task = loadSnapshot().then((value) => {
      cache = { at: Date.now(), value }
      return value
    }).finally(() => {
      if (inflight === task) inflight = undefined
    })
    inflight = task
    return task
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE_PATH,
    auth: 'required',
    handler: async (req, res) => {
      if (req.method !== 'GET') {
        writeJson(res, 405, errorPayload(new QuotaError('METHOD_NOT_ALLOWED')), { allow: 'GET' })
        return
      }
      try {
        const url = new URL(req.url ?? '/', 'http://dsh.internal')
        const force = url.searchParams.get('refresh') === '1'
        const value = await getSnapshot(force)
        writeJson(res, 200, { ok: true, value })
      } catch (error) {
        writeJson(res, 200, errorPayload(error))
      }
    },
  }), 'minimax-quota: authenticated summary route')
}
