/**
 * Pure MiniMax quota helpers. No network, credentials, or DSH imports live here,
 * so the response compatibility rules can be unit tested with plain Node.
 */

export const M_PLAN_URL = 'https://api.minimax.cn/backend/account/token_plan/remains_percent'
export const LEGACY_TOKEN_PLAN_URL = 'https://www.minimaxi.com/v1/token_plan/remains'

/** A sanitized failure that is safe to return to the browser. */
export class QuotaError extends Error {
  constructor(code, options) {
    super(code, options)
    this.name = 'QuotaError'
    this.code = code
  }
}

/**
 * MiniMax is a provider family, not one fixed route name: the current profile
 * uses minimax-cn, while other pi-ai configurations use minimax or minimax-io.
 */
export function isMinimaxProvider(provider) {
  return typeof provider === 'string' && /^minimax(?:$|[-_.])/i.test(provider.trim())
}

function finiteNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string' || value.trim() === '') return null
  const parsed = Number(value.trim())
  return Number.isFinite(parsed) ? parsed : null
}

function percentNumber(value) {
  const parsed = finiteNumber(typeof value === 'string' ? value.trim().replace(/%$/, '') : value)
  return parsed === null ? null : parsed
}

function clampPercent(value) {
  return Math.max(0, Math.min(100, value))
}

function normalizeTimestamp(value, relativeMs, now) {
  const raw = finiteNumber(value)
  if (raw !== null && raw >= 0) {
    // The documented unit is milliseconds. Accept seconds defensively, as some
    // older MiniMax quota payloads used Unix seconds.
    return raw < 100_000_000_000 ? raw * 1000 : raw
  }
  const relative = finiteNumber(relativeMs)
  return relative !== null && relative >= 0 ? now + relative : null
}

function readRows(body) {
  const direct = body.model_remains
  const nested = body.data && typeof body.data === 'object' ? body.data.model_remains : undefined
  for (const candidate of [nested, direct]) {
    if (Array.isArray(candidate)) return candidate
    if (candidate && typeof candidate === 'object') return [candidate]
  }
  return []
}

/**
 * The subscription pools share the `general` row. Video/other pools, when
 * present, are separate and must never be shown as the coding-plan balance.
 */
function selectBucket(rows) {
  return rows.find(row => row && typeof row === 'object' && row.model_name === 'general')
    ?? rows.find(row => row && typeof row === 'object' && !/video|image|audio|voice/i.test(String(row.model_name ?? '')))
    ?? null
}

function parseWindow(row, prefix, resetField, remainsField, now) {
  const status = finiteNumber(row[`${prefix}_status`])
  const resetAt = normalizeTimestamp(row[resetField], row[remainsField], now)

  // On the percentage plan endpoint status 3 explicitly means that this tier
  // has no limit for the window (Scale has no 5-hour cap). There is no useful
  // meter to draw in that case.
  if (status === 3) {
    return { unlimited: true, status, remainingPercent: null, usedPercent: null, resetAt: null }
  }

  const usedRaw = percentNumber(row[`${prefix}_used_percent`])
  const totalRaw = percentNumber(row[`${prefix}_total_percent`])
  let usedPercent = null
  let remainingPercent = null

  if (usedRaw !== null && totalRaw !== null && totalRaw > 0) {
    usedPercent = clampPercent(usedRaw / totalRaw * 100)
    remainingPercent = clampPercent(100 - usedPercent)
  } else {
    // Legacy Token Plan reports a remaining percentage instead of used/total.
    const remainingRaw = percentNumber(row[`${prefix}_remaining_percent`])
    if (remainingRaw !== null) {
      remainingPercent = clampPercent(remainingRaw)
      usedPercent = clampPercent(100 - remainingPercent)
    }
  }

  // Exhaustion is authoritative even if a transitional response has not yet
  // filled the numeric percentage fields.
  if (status === 2) {
    usedPercent = 100
    remainingPercent = 0
  }

  if (remainingPercent === null) return null

  return {
    unlimited: false,
    status: status ?? 1,
    remainingPercent: Math.round(remainingPercent),
    usedPercent: Math.round(usedPercent),
    resetAt,
  }
}

function businessErrorCode(code) {
  if ([1004, 1016, 2049].includes(code)) return 'AUTH_FAILED'
  if (code === 1003) return 'PERMISSION_DENIED'
  if (code === 2062) return 'NO_ACTIVE_PLAN'
  return 'UPSTREAM_REJECTED'
}

/**
 * Normalize either percentage-style M Plan response or a legacy remaining-
 * percentage Token Plan response. Unknown fields are ignored and never
 * forwarded to the UI.
 *
 * @param {unknown} body decoded MiniMax JSON
 * @param {{ now?: number, fetchedAt?: number }} [options]
 * @returns {{ windows: { fiveHour: object|null, weekly: object|null }, fetchedAt: number }}
 */
export function parseQuotaResponse(body, options = {}) {
  const now = finiteNumber(options.now) ?? Date.now()
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new QuotaError('BAD_RESPONSE')

  const baseResp = body.base_resp
  if (baseResp && typeof baseResp === 'object') {
    const statusCode = finiteNumber(baseResp.status_code)
    if (statusCode !== null && statusCode !== 0) throw new QuotaError(businessErrorCode(statusCode))
  }

  const row = selectBucket(readRows(body))
  if (!row) throw new QuotaError('BAD_RESPONSE')

  const fiveHour = parseWindow(row, 'current_interval', 'end_time', 'remains_time', now)
  const weekly = parseWindow(row, 'current_weekly', 'weekly_end_time', 'weekly_remains_time', now)
  if (!fiveHour && !weekly) throw new QuotaError('BAD_RESPONSE')

  return {
    windows: { fiveHour, weekly },
    fetchedAt: finiteNumber(options.fetchedAt) ?? now,
  }
}
