window.__ModuleLoader__.load({
  id: '@jiangyuyi/dsh-minimax-quota',
  factory(require) {
    const React = require('react');
    const { useCallback, useEffect, useId, useRef, useState } = React;
    const h = React.createElement;

    const NS = 'minimaxQuota';
    const AUTO_REFRESH_MS = 60_000;
    const QUOTA_PATH = 'minimax-quota/api/summary';

    const zh = {
      title: 'MiniMax 套餐余量',
      triggerTitle: '点击查看 MiniMax 套餐余量详情',
      triggerAria: 'MiniMax 套餐余量：{five}；{weekly}。点击查看详情',
      ariaRemaining: '{label}剩余 {value}',
      ariaUnlimited: '{label}不限',
      ariaMissing: '{label}未返回',
      providerNote: '当前模型经 {provider} 提供方计费',
      shortFive: '5 小时',
      shortWeekly: '周',
      compactRemaining: '剩 {value}',
      windowFive: '5 小时窗口',
      windowWeekly: '周窗口',
      remaining: '剩余',
      used: '已用 {value}%',
      resetAt: '{time} 重置',
      resetUnknown: '重置时间未知',
      countdownDays: '{days} 天 {hours} 小时后重置',
      countdownHours: '{hours} 小时 {minutes} 分后重置',
      countdownMinutes: '{minutes} 分钟后重置',
      countdownSoon: '即将重置',
      statusNormal: '可用',
      statusLow: '偏低',
      statusCritical: '告急',
      statusExhausted: '已用尽',
      statusUnlimited: '不限',
      statusMissing: '未返回',
      triggerLoading: '余量读取中…',
      triggerError: '余量暂不可用',
      actionRefresh: '刷新',
      actionRefreshing: '刷新中…',
      actionRetry: '重试',
      actionClose: '关闭详情',
      loadingTitle: '正在读取套餐余量…',
      loadingDetail: '正在向 MiniMax 查询当前套餐用量。',
      errorTitle: '暂时无法读取余量',
      errorNoProvider: '没有找到 MiniMax 模型提供方配置。请确认已在 DeepSeek Harness 中配置 minimax 类型的模型提供方。',
      errorNoCredential: '没有找到订阅 API Key。请在 DeepSeek Harness 的模型设置中为 MiniMax 提供方填写 Key。',
      errorInvalidCredential: 'API Key 格式无效，请重新填写 MiniMax 订阅 Key。',
      errorAuth: 'API Key 无效或已过期，请检查 MiniMax 订阅 Key。',
      errorPermission: '这个 Key 无权查询当前套餐余量。',
      errorNoPlan: '这个 Key 没有可用的 MiniMax 套餐。',
      errorRate: '查询过于频繁，请稍后重试。',
      errorTimeout: '查询超时，请检查网络后重试。',
      errorNetwork: '网络请求失败，请检查网络后重试。',
      errorUpstream: 'MiniMax 服务暂时不可用，请稍后重试。',
      errorBadResponse: 'MiniMax 返回了无法识别的余量数据，请稍后重试。',
      errorGeneric: '读取余量失败，请稍后重试。',
      errorForbidden: '当前页面无权读取余量，请刷新 DeepSeek Harness 页面后重试。',
      stale: '刷新失败，当前显示上次成功获取的结果。',
      staleShort: '上次值',
      updated: '更新于 {time}',
      autoRefresh: '每 60 秒自动刷新',
      unlimitedDetail: '当前套餐不限制这个窗口。',
      windowMissing: '当前套餐没有返回这个窗口。',
    };

    const en = {
      title: 'MiniMax plan quota',
      triggerTitle: 'Click to view MiniMax plan quota details',
      triggerAria: 'MiniMax plan quota. {five}. {weekly}. Click for details.',
      ariaRemaining: '{label}: {value} remaining',
      ariaUnlimited: '{label}: unlimited',
      ariaMissing: '{label}: not reported',
      providerNote: 'Current model is billed through the {provider} provider',
      shortFive: '5h',
      shortWeekly: 'Week',
      compactRemaining: '{value} left',
      windowFive: '5-hour window',
      windowWeekly: 'Weekly window',
      remaining: 'left',
      used: '{value}% used',
      resetAt: 'Resets {time}',
      resetUnknown: 'Reset time unavailable',
      countdownDays: 'Resets in {days}d {hours}h',
      countdownHours: 'Resets in {hours}h {minutes}m',
      countdownMinutes: 'Resets in {minutes}m',
      countdownSoon: 'Resets shortly',
      statusNormal: 'Available',
      statusLow: 'Low',
      statusCritical: 'Critical',
      statusExhausted: 'Exhausted',
      statusUnlimited: 'Unlimited',
      statusMissing: 'Not reported',
      triggerLoading: 'Loading quota…',
      triggerError: 'Quota unavailable',
      actionRefresh: 'Refresh',
      actionRefreshing: 'Refreshing…',
      actionRetry: 'Retry',
      actionClose: 'Close details',
      loadingTitle: 'Reading plan quota…',
      loadingDetail: 'Checking your current MiniMax plan usage.',
      errorTitle: 'Quota is temporarily unavailable',
      errorNoProvider: 'No MiniMax model provider is configured. Add a MiniMax-type provider in DeepSeek Harness first.',
      errorNoCredential: 'No subscription API key was found. Enter the MiniMax subscription key in DeepSeek Harness model settings.',
      errorInvalidCredential: 'The API key format is invalid. Re-enter the MiniMax subscription key.',
      errorAuth: 'The API key is invalid or expired. Check the MiniMax subscription key.',
      errorPermission: 'This key is not allowed to read the current plan quota.',
      errorNoPlan: 'This key has no active MiniMax subscription plan.',
      errorRate: 'Too many quota checks. Try again shortly.',
      errorTimeout: 'The quota check timed out. Check your connection and try again.',
      errorNetwork: 'The request failed. Check your connection and try again.',
      errorUpstream: 'MiniMax is temporarily unavailable. Try again shortly.',
      errorBadResponse: 'MiniMax returned quota data in an unrecognized format. Try again shortly.',
      errorGeneric: 'Could not read plan quota. Try again shortly.',
      errorForbidden: 'This page is not allowed to read plan quota. Refresh DeepSeek Harness and try again.',
      stale: 'Refresh failed. Showing the last successful reading.',
      staleShort: 'Last reading',
      updated: 'Updated {time}',
      autoRefresh: 'Auto-refreshes every 60 seconds',
      unlimitedDetail: 'This plan does not limit this window.',
      windowMissing: 'This window is not reported for the current plan.',
    };

    const STATUS_KEYS = {
      normal: 'statusNormal',
      low: 'statusLow',
      critical: 'statusCritical',
      exhausted: 'statusExhausted',
      unlimited: 'statusUnlimited',
      missing: 'statusMissing',
    };

    const ERROR_KEYS = {
      NO_PROVIDER: 'errorNoProvider',
      NO_CREDENTIAL: 'errorNoCredential',
      INVALID_CREDENTIAL: 'errorInvalidCredential',
      AUTH_FAILED: 'errorAuth',
      PERMISSION_DENIED: 'errorPermission',
      NO_ACTIVE_PLAN: 'errorNoPlan',
      RATE_LIMITED: 'errorRate',
      TIMEOUT: 'errorTimeout',
      NETWORK: 'errorNetwork',
      UPSTREAM_UNAVAILABLE: 'errorUpstream',
      UPSTREAM_ERROR: 'errorGeneric',
      UPSTREAM_REJECTED: 'errorGeneric',
      ENDPOINT_UNAVAILABLE: 'errorGeneric',
      BAD_RESPONSE: 'errorBadResponse',
      INTERNAL: 'errorGeneric',
      FORBIDDEN: 'errorForbidden',
    };

    const CSS = `
.mmq-root {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  flex: none;
  font-variant-numeric: tabular-nums;
}
.mmq-trigger {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  max-width: 100%;
  min-height: 24px;
  padding: 2px 7px;
  border: none;
  border-radius: 6px;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
}
.mmq-trigger:hover,
.mmq-trigger[aria-expanded="true"] {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.mmq-trigger:focus-visible,
.mmq-text-button:focus-visible,
.mmq-icon-button:focus-visible,
.mmq-retry:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.mmq-glyph {
  display: block;
  flex: none;
  color: var(--dsw-alias-brand-primary);
}
.mmq-brand {
  flex: none;
  font-weight: 500;
}
.mmq-divider {
  flex: none;
  width: 1px;
  height: 10px;
  background: var(--dsw-alias-border-l2);
}
.mmq-inline-state {
  color: var(--dsw-alias-label-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
}
.mmq-metric {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.mmq-normal {
  --mmq-tone: var(--dsw-alias-brand-primary);
  --mmq-text: var(--dsw-alias-label-primary);
}
.mmq-low {
  --mmq-tone: var(--dsw-alias-state-warn-primary);
  --mmq-text: var(--dsw-alias-state-warn-primary);
}
.mmq-critical {
  --mmq-tone: var(--dsw-alias-state-error-primary);
  --mmq-text: var(--dsw-alias-state-error-primary);
}
.mmq-exhausted {
  --mmq-tone: var(--dsw-alias-state-error-primary);
  --mmq-text: var(--dsw-alias-state-error-primary);
}
.mmq-unlimited {
  --mmq-tone: var(--dsw-alias-state-success-primary);
  --mmq-text: var(--dsw-alias-state-success-primary);
}
.mmq-missing {
  --mmq-tone: var(--dsw-alias-label-secondary);
  --mmq-text: var(--dsw-alias-label-secondary);
}
.mmq-metric-label {
  color: var(--dsw-alias-label-secondary);
}
.mmq-mini-track {
  display: inline-block;
  flex: none;
  width: 26px;
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-border-l1);
}
.mmq-mini-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--mmq-tone);
}
.mmq-metric-value {
  color: var(--mmq-text);
  font-weight: 500;
}
.mmq-stale-mark {
  flex: none;
  color: var(--dsw-alias-state-warn-primary);
  font-size: 0.9em;
  font-weight: 500;
}
.mmq-chevron {
  display: block;
  flex: none;
  color: var(--dsw-alias-label-secondary);
  opacity: 0.9;
  transition: transform 120ms ease;
}
.mmq-chevron[data-open="true"] {
  transform: rotate(180deg);
}
.mmq-panel {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  left: anchor(center);
  bottom: calc(anchor(top) + 8px);
  width: min(344px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  overflow-x: hidden;
  overflow-y: auto;
  margin: 0 0 0 calc(0px - min(172px, calc(50vw - 12px)));
  padding: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px;
  outline: none;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent);
  font-family: inherit;
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  text-align: left;
  position-try-fallbacks: --mmq-align-left, --mmq-align-right, --mmq-below, --mmq-viewport;
}
@position-try --mmq-align-left {
  left: anchor(left);
  right: auto;
  margin-left: 0;
}
@position-try --mmq-align-right {
  left: auto;
  right: 12px;
  margin-left: 0;
}
@position-try --mmq-below {
  top: calc(anchor(bottom) + 8px);
  bottom: auto;
  left: 50%;
  right: auto;
  width: min(344px, calc(100vw - 24px));
  margin-left: calc(0px - min(172px, calc(50vw - 12px)));
}
@position-try --mmq-viewport {
  top: 12px;
  bottom: 12px;
  left: 50%;
  right: auto;
  width: min(344px, calc(100vw - 24px));
  height: fit-content;
  max-height: calc(100dvh - 24px);
  margin: auto 0 auto calc(0px - min(172px, calc(50vw - 12px)));
}
.mmq-panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
.mmq-panel-heading {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.mmq-heading-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.mmq-provider-note {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}
.mmq-panel-title {
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mmq-panel-actions {
  display: flex;
  align-items: center;
  flex: none;
  gap: 2px;
}
.mmq-text-button,
.mmq-icon-button {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 7px;
  border: none;
  border-radius: 6px;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  line-height: 20px;
  cursor: pointer;
}
.mmq-icon-button {
  width: 24px;
  height: 24px;
  padding: 0;
}
.mmq-text-button:disabled {
  opacity: 0.55;
  cursor: default;
}
.mmq-windows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mmq-window {
  box-sizing: border-box;
  padding: 10px 11px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
}
.mmq-window-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 26px;
  margin-bottom: 7px;
}
.mmq-title-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.mmq-window-title {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
}
.mmq-badge {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  height: 18px;
  padding: 0 6px;
  border: 1px solid var(--mmq-tone);
  border-radius: 999px;
  color: var(--mmq-tone);
  font-size: 10px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
}
.mmq-badge.mmq-normal {
  border-color: var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
}
.mmq-reading {
  display: flex;
  align-items: baseline;
  flex: none;
  gap: 4px;
  color: var(--mmq-tone);
}
.mmq-reading-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.mmq-reading-value {
  color: var(--mmq-tone);
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -0.3px;
  line-height: 26px;
}
.mmq-reading.mmq-normal .mmq-reading-value {
  color: var(--dsw-alias-label-primary);
}
.mmq-reading.mmq-unlimited .mmq-reading-value {
  font-size: 18px;
  letter-spacing: 0;
}
.mmq-meter {
  height: 6px;
  margin-bottom: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-border-l1);
}
.mmq-meter-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--mmq-tone);
  transition: width 180ms ease;
}
.mmq-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 3px 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}
.mmq-countdown {
  margin-top: 2px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}
.mmq-window-note {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 17px;
}
.mmq-stale {
  margin-top: 8px;
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-state-warn-primary);
  font-size: 11px;
  line-height: 16px;
}
.mmq-panel-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 3px 8px;
  margin-top: 10px;
  padding: 0 2px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}
.mmq-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 18px 10px 14px;
  text-align: center;
}
.mmq-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--dsw-alias-border-l2);
  border-top-color: var(--dsw-alias-brand-primary);
  border-radius: 50%;
  animation: mmq-spin 800ms linear infinite;
}
@keyframes mmq-spin {
  to { transform: rotate(360deg); }
}
.mmq-message-title {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}
.mmq-message-detail {
  max-width: 276px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 19px;
}
.mmq-retry {
  appearance: none;
  margin-top: 4px;
  padding: 3px 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 7px;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
}
@media (hover: hover) {
  .mmq-text-button:hover:not(:disabled),
  .mmq-icon-button:hover,
  .mmq-retry:hover {
    background: var(--dsw-alias-bg-layer-2);
    color: var(--dsw-alias-label-primary);
  }
}
@media (max-width: 600px) {
  .mmq-trigger {
    gap: 5px;
    padding-left: 4px;
    padding-right: 4px;
  }
  .mmq-divider,
  .mmq-mini-track {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .mmq-chevron,
  .mmq-meter-fill {
    transition: none;
  }
  .mmq-spinner {
    animation: none;
  }
}
`;

    function isMiniMaxProvider(provider) {
      return typeof provider === 'string' && /^minimax(?:$|[-_.])/i.test(provider.trim());
    }

    function toneOf(value) {
      if (!value) return 'missing';
      if (value.unlimited) return 'unlimited';
      if (value.status === 2 || value.remainingPercent <= 0) return 'exhausted';
      if (value.remainingPercent <= 5) return 'critical';
      if (value.remainingPercent <= 20) return 'low';
      return 'normal';
    }

    function percentText(value) {
      if (!value || value.remainingPercent === null || value.remainingPercent === undefined) return '—';
      return String(value.remainingPercent) + '%';
    }

    function spokenWindow(label, value, t) {
      if (!value) return t('ariaMissing', { label });
      if (value.unlimited) return t('ariaUnlimited', { label });
      return t('ariaRemaining', { label, value: percentText(value) });
    }

    function clampPercent(value) {
      return Math.max(0, Math.min(100, Number(value) || 0));
    }

    function pad2(value) {
      return String(value).padStart(2, '0');
    }

    function formatDateTime(ms) {
      if (!Number.isFinite(ms)) return '';
      const date = new Date(ms);
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate())
        + ' ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes());
    }

    function formatClock(ms) {
      if (!Number.isFinite(ms)) return '—';
      const date = new Date(ms);
      return pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
    }

    function formatUpdatedStamp(ms, now) {
      if (!Number.isFinite(ms)) return '—';
      const updated = new Date(ms);
      const current = new Date(now);
      const sameDay = updated.getFullYear() === current.getFullYear()
        && updated.getMonth() === current.getMonth()
        && updated.getDate() === current.getDate();
      return sameDay ? formatClock(ms) : formatDateTime(ms) + ':' + pad2(updated.getSeconds());
    }

    function countdownText(resetAt, now, t) {
      if (!Number.isFinite(resetAt)) return '';
      const remaining = resetAt - now;
      if (remaining <= 60_000) return t('countdownSoon');
      const totalMinutes = Math.floor(remaining / 60_000);
      const days = Math.floor(totalMinutes / 1440);
      const hours = Math.floor((totalMinutes - days * 1440) / 60);
      const minutes = totalMinutes % 60;
      if (days > 0) return t('countdownDays', { days, hours });
      if (hours > 0) return t('countdownHours', { hours, minutes });
      return t('countdownMinutes', { minutes });
    }

    function friendlyError(code, t) {
      return t(ERROR_KEYS[code] || 'errorGeneric');
    }

    function summaryUrl(force) {
      const base = typeof document !== 'undefined' && document.baseURI ? document.baseURI : 'http://dsh.internal/';
      const url = new URL(QUOTA_PATH, base);
      if (force) url.searchParams.set('refresh', '1');
      return url.href;
    }

    async function requestSummary(force, signal) {
      let response;
      try {
        response = await fetch(summaryUrl(force), {
          method: 'GET',
          headers: { accept: 'application/json' },
          cache: 'no-store',
          signal,
        });
      } catch (error) {
        if (error && error.name === 'AbortError') throw error;
        return { ok: false, error: { code: error && error.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK' } };
      }
      let envelope = null;
      try {
        envelope = await response.json();
      } catch {
        envelope = null;
      }
      if (!response.ok) {
        const code = response.status === 401 || response.status === 403
          ? 'FORBIDDEN'
          : (envelope && envelope.error && envelope.error.code) || 'INTERNAL';
        return { ok: false, error: { code } };
      }
      if (!envelope || typeof envelope !== 'object') {
        return { ok: false, error: { code: 'BAD_RESPONSE' } };
      }
      return envelope;
    }

    function QuotaGlyph(props) {
      const size = props.size || 15;
      return h('svg', {
        viewBox: '0 0 36 36', width: size, height: size, fill: 'none', 'aria-hidden': true,
        className: props.className || 'mmq-glyph',
      },
        h('path', {
          d: 'M28.5 23.5A12 12 0 1 0 7.5 23.5',
          stroke: 'currentColor', strokeWidth: 3.3, strokeLinecap: 'round',
        }),
        h('rect', { x: 11, y: 12.4, width: 14, height: 3.7, rx: 1.85, fill: 'currentColor' }),
        h('rect', { x: 11, y: 18.7, width: 9.3, height: 3.7, rx: 1.85, fill: 'currentColor', opacity: 0.68 }),
        h('circle', { cx: 27.8, cy: 23.2, r: 2.15, fill: 'currentColor' }),
      );
    }

    function ChevronGlyph(props) {
      return h('svg', {
        viewBox: '0 0 12 12', width: 11, height: 11, fill: 'none', 'aria-hidden': true,
        className: 'mmq-chevron', 'data-open': props.open ? 'true' : 'false',
      }, h('path', {
        d: 'M3 4.5 6 7.5 9 4.5', stroke: 'currentColor', strokeWidth: 1.35,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }));
    }

    function CloseGlyph() {
      return h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3 3 9 9M9 3 3 9', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
      );
    }

    function CompactMetric(props) {
      const value = props.value;
      const tone = toneOf(value);
      const numeric = value && !value.unlimited && value.remainingPercent !== null && value.remainingPercent !== undefined;
      const reading = value && value.unlimited
        ? props.t('statusUnlimited')
        : numeric ? props.t('compactRemaining', { value: percentText(value) }) : '—';
      return h('span', { className: 'mmq-metric mmq-' + tone },
        h('span', { className: 'mmq-metric-label' }, props.label),
        numeric ? h('span', { className: 'mmq-mini-track', 'aria-hidden': true },
          h('span', { className: 'mmq-mini-fill', style: { width: clampPercent(value.remainingPercent) + '%' } }),
        ) : null,
        h('strong', { className: 'mmq-metric-value' }, reading),
      );
    }

    function QuotaWindow(props) {
      const value = props.value;
      const t = props.t;
      const tone = toneOf(value);
      const statusKey = STATUS_KEYS[tone];
      const heading = h('div', { className: 'mmq-window-head' },
        h('div', { className: 'mmq-title-wrap' },
          h('span', { className: 'mmq-window-title' }, props.label),
          h('span', { className: 'mmq-badge mmq-' + tone }, t(statusKey)),
        ),
        h('div', { className: 'mmq-reading mmq-' + tone },
          value && !value.unlimited
            ? h('span', { className: 'mmq-reading-label' }, t('remaining'))
            : null,
          h('strong', { className: 'mmq-reading-value' },
            value && value.unlimited ? t('statusUnlimited') : percentText(value)),
        ),
      );

      if (!value || value.unlimited) {
        return h('section', { className: 'mmq-window', 'aria-label': props.label },
          heading,
          h('div', { className: 'mmq-window-note' }, t(value ? 'unlimitedDetail' : 'windowMissing')),
        );
      }

      const pct = clampPercent(value.remainingPercent);
      return h('section', { className: 'mmq-window', 'aria-label': props.label },
        heading,
        h('div', {
          className: 'mmq-meter mmq-' + tone,
          role: 'progressbar',
          'aria-label': props.label + ' · ' + t('remaining'),
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': pct,
          'aria-valuetext': t('remaining') + ' ' + percentText(value),
        }, h('span', { className: 'mmq-meter-fill', style: { width: pct + '%' } })),
        h('div', { className: 'mmq-meta' },
          h('span', null, t('used', { value: value.usedPercent })),
          h('span', null, Number.isFinite(value.resetAt)
            ? t('resetAt', { time: formatDateTime(value.resetAt) })
            : t('resetUnknown')),
        ),
        Number.isFinite(value.resetAt)
          ? h('div', { className: 'mmq-countdown' }, countdownText(value.resetAt, props.now, t))
          : null,
      );
    }

    function QuotaDock(props) {
      const t = props.t;
      const Portal = props.useDocumentPortal();
      const projection = props.useProjection('modelSelection');
      const selection = projection && (projection.next || projection.lastUsed);
      const provider = selection && selection.provider ? selection.provider : null;
      const active = isMiniMaxProvider(provider);

      const [state, setState] = useState({ status: 'idle', data: null, error: null });
      const [open, setOpen] = useState(false);
      const [now, setNow] = useState(function () { return Date.now(); });
      const rootRef = useRef(null);
      const triggerRef = useRef(null);
      const panelRef = useRef(null);
      const retryRef = useRef(null);
      const requestRef = useRef({ seq: 0, controller: null });
      const reactId = useId();
      const safeId = reactId.replace(/[^\w-]/g, '');
      const anchorName = '--mmq-' + safeId;
      const panelId = 'mmq-panel-' + safeId;

      const load = useCallback(function (force, quiet) {
        if (!active) return;
        if (requestRef.current.controller) requestRef.current.controller.abort();
        const controller = new AbortController();
        const seq = ++requestRef.current.seq;
        requestRef.current.controller = controller;
        setState(function (previous) {
          if (quiet && previous.data) return previous;
          return { status: previous.data ? 'refreshing' : 'loading', data: previous.data, error: null };
        });
        requestSummary(force, controller.signal).then(function (envelope) {
          if (seq !== requestRef.current.seq || controller.signal.aborted) return;
          if (envelope && envelope.ok === true && envelope.value && envelope.value.windows) {
            setState({ status: 'ready', data: envelope.value, error: null });
            return;
          }
          const code = envelope && envelope.error && envelope.error.code ? envelope.error.code : 'BAD_RESPONSE';
          setState(function (previous) {
            return { status: previous.data ? 'stale' : 'error', data: previous.data, error: code };
          });
        }).catch(function (error) {
          if (controller.signal.aborted || seq !== requestRef.current.seq) return;
          const code = error && error.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK';
          setState(function (previous) {
            return { status: previous.data ? 'stale' : 'error', data: previous.data, error: code };
          });
        });
      }, [active, provider]);

      useEffect(function () {
        if (!active) {
          if (requestRef.current.controller) requestRef.current.controller.abort();
          requestRef.current.seq += 1;
          setState(function (previous) {
            if (!previous.data && previous.status === 'idle' && previous.error === null) return previous;
            return { status: 'idle', data: null, error: null };
          });
          return undefined;
        }
        // A new provider route (or a fresh activation) starts a new query
        // cycle; never flash another route's previous snapshot as current.
        setState(function (previous) {
          if (!previous.data && previous.error === null && (previous.status === 'idle' || previous.status === 'loading')) return previous;
          return { status: 'loading', data: null, error: null };
        });
        load(false, false);
        const autoRefresh = function () {
          if (document.visibilityState !== 'hidden') load(false, true);
        };
        const interval = setInterval(autoRefresh, AUTO_REFRESH_MS);
        const onVisibilityChange = function () {
          if (document.visibilityState !== 'hidden') load(false, true);
        };
        document.addEventListener('visibilitychange', onVisibilityChange);
        return function () {
          clearInterval(interval);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          if (requestRef.current.controller) requestRef.current.controller.abort();
          requestRef.current.seq += 1;
        };
      }, [active, load]);

      useEffect(function () {
        if (!active) setOpen(false);
      }, [active]);

      useEffect(function () {
        if (!open) return undefined;
        const openedAt = Date.now();
        setNow(openedAt);
        const refreshedAt = state.data && Number.isFinite(state.data.fetchedAt) ? state.data.fetchedAt : 0;
        if (state.status === 'error' || state.status === 'stale' || openedAt - refreshedAt > 30_000) {
          load(false, true);
        }
        const ticker = setInterval(function () { setNow(Date.now()); }, 30_000);
        const onKeyDown = function (event) {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          setOpen(false);
          if (triggerRef.current) triggerRef.current.focus();
        };
        document.addEventListener('keydown', onKeyDown);
        if (panelRef.current) panelRef.current.focus({ preventScroll: true });
        return function () {
          clearInterval(ticker);
          document.removeEventListener('keydown', onKeyDown);
        };
        // This effect only arms the open popover; later data refreshes must not re-arm it.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [open]);

      useEffect(function () {
        if (!open) return undefined;
        const onPointerDown = function (event) {
          const target = event.target;
          if (rootRef.current && rootRef.current.contains(target)) return;
          if (panelRef.current && panelRef.current.contains(target)) return;
          setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown, true);
        return function () { document.removeEventListener('pointerdown', onPointerDown, true); };
      }, [open]);

      // Retry replaces the focused button with a loading message. Keep focus in
      // the popover while loading, then move it to Retry if the retry fails.
      useEffect(function () {
        if (!open || state.data) return;
        if (state.status === 'error') {
          if (retryRef.current) retryRef.current.focus({ preventScroll: true });
        } else if (state.status === 'loading' || state.status === 'idle') {
          if (panelRef.current) panelRef.current.focus({ preventScroll: true });
        }
      }, [open, state.status, state.data]);

      if (!active) return null;

      const data = state.data && state.data.windows ? state.data : null;
      const five = data ? data.windows.fiveHour || null : null;
      const weekly = data ? data.windows.weekly || null : null;
      const initialLoading = !data && (state.status === 'loading' || state.status === 'idle');
      const stale = Boolean(data && state.status === 'stale');
      const ariaLabel = data
        ? t('triggerAria', {
          five: spokenWindow(t('windowFive'), five, t),
          weekly: spokenWindow(t('windowWeekly'), weekly, t),
        }) + (stale ? ' ' + t('stale') : '')
        : 'MiniMax · ' + t(initialLoading ? 'triggerLoading' : 'triggerError');

      const triggerChildren = [
        h(QuotaGlyph, { key: 'glyph', size: 15 }),
        h('span', { key: 'brand', className: 'mmq-brand' }, 'MiniMax'),
      ];
      if (data) {
        triggerChildren.push(h('span', { key: 'divider', className: 'mmq-divider', 'aria-hidden': true }));
        triggerChildren.push(h(CompactMetric, { key: 'five', label: t('shortFive'), value: five, t }));
        triggerChildren.push(h(CompactMetric, { key: 'weekly', label: t('shortWeekly'), value: weekly, t }));
      } else {
        triggerChildren.push(h('span', { key: 'state', className: 'mmq-inline-state' },
          t(initialLoading ? 'triggerLoading' : 'triggerError')));
      }
      if (stale) {
        triggerChildren.push(h('span', {
          key: 'stale', className: 'mmq-stale-mark', title: t('stale'), 'aria-hidden': true,
        }, t('staleShort')));
      }
      triggerChildren.push(h(ChevronGlyph, { key: 'chevron', open }));

      const panelChildren = [
        h('div', { key: 'header', className: 'mmq-panel-header' },
          h('div', { className: 'mmq-panel-heading' },
            h(QuotaGlyph, { size: 18, className: 'mmq-glyph' }),
            h('div', { className: 'mmq-heading-copy' },
              h('span', { className: 'mmq-panel-title' }, t('title')),
              h('span', { className: 'mmq-provider-note' }, t('providerNote', { provider })),
            ),
          ),
          h('div', { className: 'mmq-panel-actions' },
            data ? h('button', {
              type: 'button', className: 'mmq-text-button',
              disabled: state.status === 'refreshing' || state.status === 'loading',
              'aria-busy': state.status === 'refreshing' || state.status === 'loading',
              onClick: function () { load(true, false); },
            }, state.status === 'refreshing' || state.status === 'loading' ? t('actionRefreshing') : t('actionRefresh')) : null,
            h('button', {
              type: 'button', className: 'mmq-icon-button', 'aria-label': t('actionClose'), title: t('actionClose'),
              onClick: function () {
                setOpen(false);
                if (triggerRef.current) triggerRef.current.focus();
              },
            }, h(CloseGlyph)),
          ),
        ),
      ];

      if (data) {
        panelChildren.push(h('div', { key: 'windows', className: 'mmq-windows' },
          h(QuotaWindow, { label: t('windowFive'), value: five, now, t }),
          h(QuotaWindow, { label: t('windowWeekly'), value: weekly, now, t }),
        ));
        if (stale) {
          panelChildren.push(h('div', { key: 'stale', className: 'mmq-stale', role: 'status' }, t('stale')));
        }
        panelChildren.push(h('div', { key: 'footer', className: 'mmq-panel-footer' },
          h('span', null, t('updated', { time: formatUpdatedStamp(data.fetchedAt, now) })),
          h('span', null, t('autoRefresh')),
        ));
      } else if (initialLoading) {
        panelChildren.push(h('div', { key: 'loading', className: 'mmq-message', role: 'status' },
          h('span', { className: 'mmq-spinner', 'aria-hidden': true }),
          h('span', { className: 'mmq-message-title' }, t('loadingTitle')),
          h('span', { className: 'mmq-message-detail' }, t('loadingDetail')),
        ));
      } else {
        panelChildren.push(h('div', { key: 'error', className: 'mmq-message', role: 'alert' },
          h('span', { className: 'mmq-message-title' }, t('errorTitle')),
          h('span', { className: 'mmq-message-detail' }, friendlyError(state.error, t)),
          h('button', {
            ref: retryRef, type: 'button', className: 'mmq-retry',
            disabled: state.status === 'loading' || state.status === 'refreshing',
            onClick: function () { load(true, false); },
          }, state.status === 'loading' || state.status === 'refreshing' ? t('actionRefreshing') : t('actionRetry')),
        ));
      }

      const panel = open ? h(Portal, { key: 'portal' },
        h('div', {
          ref: panelRef, id: panelId, role: 'dialog', tabIndex: -1, 'aria-label': t('title'),
          className: 'mmq-panel', style: { positionAnchor: anchorName },
        }, panelChildren),
      ) : null;

      return h(React.Fragment, null,
        h('style', { key: 'style' }, CSS),
        h('span', { key: 'root', ref: rootRef, className: 'mmq-root', style: { anchorName } },
          h('button', {
            ref: triggerRef, type: 'button', className: 'mmq-trigger',
            'aria-label': ariaLabel, 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-controls': panelId,
            title: stale ? t('stale') : t('triggerTitle'),
            onClick: function () { setOpen(function (value) { return !value; }); },
          }, triggerChildren),
        ),
        panel,
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(function () { return ctx.locale.register(NS, { zh, en }); }, 'minimax-quota: dictionaries');
        ctx.slots.inject('conversation.composer.dock', function () {
          return ctx.slots.register({
            name: 'conversation.composer.dock', id: 'minimax-quota', order: 2, locale: NS,
          }, QuotaDock);
        });
      },
    };
  },
});
