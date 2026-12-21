import test from 'node:test'
import assert from 'node:assert/strict'
import { parseQuotaResponse, isMinimaxProvider, QuotaError } from '../lib/quota.js'

const T0 = 1_796_000_000_000

function mPlan(overrides = {}) {
  return {
    model_remains: [{
      model_name: 'general',
      current_interval_used_percent: '8%',
      current_interval_total_percent: '100%',
      current_interval_status: 1,
      end_time: T0 + 15_535_060,
      remains_time: 15_535_060,
      current_weekly_used_percent: '19%',
      current_weekly_total_percent: '100%',
      current_weekly_status: 1,
      weekly_end_time: T0 + 544_690_664,
      weekly_remains_time: 544_690_664,
      ...overrides,
    }],
    base_resp: { status_code: 0, status_msg: 'success' },
  }
}

test('documented M Plan response becomes remaining percentages and reset instants', () => {
  const result = parseQuotaResponse(mPlan(), { now: T0, fetchedAt: T0 + 12 })
  assert.equal(result.fetchedAt, T0 + 12)
  assert.deepEqual(result.windows.fiveHour, {
    unlimited: false, status: 1, remainingPercent: 92, usedPercent: 8, resetAt: T0 + 15_535_060,
  })
  assert.deepEqual(result.windows.weekly, {
    unlimited: false, status: 1, remainingPercent: 81, usedPercent: 19, resetAt: T0 + 544_690_664,
  })
})

test('live M Plan fields with zero five-hour usage and sixty percent weekly usage', () => {
  const result = parseQuotaResponse(mPlan({
    current_interval_used_percent: '0%',
    current_weekly_used_percent: '60%',
  }), { now: T0 })
  assert.equal(result.windows.fiveHour.remainingPercent, 100)
  assert.equal(result.windows.fiveHour.usedPercent, 0)
  assert.equal(result.windows.weekly.remainingPercent, 40)
  assert.equal(result.windows.weekly.usedPercent, 60)
})

test('used and total percentages are normalized rather than blindly subtracted', () => {
  const result = parseQuotaResponse(mPlan({
    current_interval_used_percent: '25%',
    current_interval_total_percent: '50%',
    current_weekly_used_percent: 120,
    current_weekly_total_percent: 100,
  }), { now: T0 })
  assert.equal(result.windows.fiveHour.remainingPercent, 50)
  assert.equal(result.windows.fiveHour.usedPercent, 50)
  assert.equal(result.windows.weekly.remainingPercent, 0)
  assert.equal(result.windows.weekly.usedPercent, 100)
})

test('nested data.model_remains and a non-general first row are supported', () => {
  const payload = {
    data: {
      model_remains: [
        { model_name: 'video', current_interval_used_percent: '99%', current_weekly_used_percent: '99%' },
        mPlan().model_remains[0],
      ],
    },
  }
  const result = parseQuotaResponse(payload, { now: T0 })
  assert.equal(result.windows.fiveHour.remainingPercent, 92)
  assert.equal(result.windows.weekly.remainingPercent, 81)
})

test('status 3 is an unlimited window, even when its usage fields are absent', () => {
  const payload = mPlan({
    current_interval_used_percent: undefined,
    current_interval_total_percent: undefined,
    current_interval_status: 3,
  })
  const result = parseQuotaResponse(payload, { now: T0 })
  assert.deepEqual(result.windows.fiveHour, {
    unlimited: true, status: 3, remainingPercent: null, usedPercent: null, resetAt: null,
  })
  assert.equal(result.windows.weekly.remainingPercent, 81)
})

test('status 2 exhausted wins over missing or stale percentage fields', () => {
  const payload = mPlan({
    current_weekly_used_percent: undefined,
    current_weekly_total_percent: undefined,
    current_weekly_status: 2,
  })
  const result = parseQuotaResponse(payload, { now: T0 })
  assert.equal(result.windows.weekly.remainingPercent, 0)
  assert.equal(result.windows.weekly.usedPercent, 100)
})

test('legacy Token Plan remaining percentages and object-shaped model_remains are supported', () => {
  const payload = {
    start_time: T0 - 100,
    end_time: T0 + 10_000,
    remains_time: 10_000,
    model_name: 'general',
    current_interval_status: 1,
    current_interval_remaining_percent: 100,
    weekly_end_time: T0 + 500_000,
    weekly_remains_time: 500_000,
    current_weekly_status: 1,
    current_weekly_remaining_percent: 39,
    model_remains: null,
    base_resp: { status_code: 0, status_msg: 'success' },
  }
  payload.model_remains = { ...payload }
  delete payload.model_remains.model_remains
  const result = parseQuotaResponse(payload, { now: T0 })
  assert.equal(result.windows.fiveHour.remainingPercent, 100)
  assert.equal(result.windows.fiveHour.usedPercent, 0)
  assert.equal(result.windows.weekly.remainingPercent, 39)
  assert.equal(result.windows.weekly.usedPercent, 61)
  assert.equal(result.windows.weekly.resetAt, T0 + 500_000)
})

test('seconds timestamps and relative reset durations are normalized', () => {
  const payload = mPlan({
    end_time: (T0 + 10_000) / 1000,
    weekly_end_time: undefined,
    weekly_remains_time: 250_000,
  })
  const result = parseQuotaResponse(payload, { now: T0 })
  assert.equal(result.windows.fiveHour.resetAt, T0 + 10_000)
  assert.equal(result.windows.weekly.resetAt, T0 + 250_000)
})

test('business authentication and subscription codes become safe error codes', () => {
  for (const [status, code] of [[1016, 'AUTH_FAILED'], [1003, 'PERMISSION_DENIED'], [2062, 'NO_ACTIVE_PLAN'], [9999, 'UPSTREAM_REJECTED']]) {
    const payload = { base_resp: { status_code: status, status_msg: 'private upstream text' }, secret: 'must not escape' }
    assert.throws(() => parseQuotaResponse(payload), error => error instanceof QuotaError && error.code === code)
  }
})

test('missing or malformed quota shapes are rejected instead of inventing zero usage', () => {
  for (const payload of [null, {}, [], { model_remains: [] }, mPlan({ current_interval_status: 1, current_interval_used_percent: undefined, current_weekly_status: 1, current_weekly_used_percent: undefined })]) {
    assert.throws(() => parseQuotaResponse(payload), error => error instanceof QuotaError && error.code === 'BAD_RESPONSE')
  }
})

test('provider detection covers MiniMax route variants only', () => {
  assert.equal(isMinimaxProvider('minimax-cn'), true)
  assert.equal(isMinimaxProvider('minimax'), true)
  assert.equal(isMinimaxProvider('MiniMax-io'), true)
  assert.equal(isMinimaxProvider('deepseek-account'), false)
  assert.equal(isMinimaxProvider('my-minimax'), false)
  assert.equal(isMinimaxProvider(null), false)
})
