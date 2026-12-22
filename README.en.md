# MiniMax quota for DeepSeek Harness

[![CI](https://github.com/jiangyuyi/dsh-minimax-quota/actions/workflows/ci.yml/badge.svg)](https://github.com/jiangyuyi/dsh-minimax-quota/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[简体中文](README.md) | **English**

A community plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) that shows your MiniMax subscription's **remaining 5-hour and weekly quota** below the composer. It appears only while the current session uses a model routed through a MiniMax provider such as `minimax-cn`.

> Unofficial community project, not affiliated with or endorsed by MiniMax or DeepSeek. MiniMax and DeepSeek are trademarks of their respective owners.

![MiniMax quota: the remaining reading below the composer and the expanded details popover](https://raw.githubusercontent.com/jiangyuyi/dsh-minimax-quota/main/assets/screenshots/minimax-quota-popover.png)

## Features

- **Remaining quota at a glance**: a compact composer-dock reading such as `MiniMax · 5h [bar] 100% left · Week [bar] 40% left`. The wording explicitly means remaining, not used.
- **Provider-aware visibility**: shown for models routed through `minimax-cn`, `minimax`, `minimax-io`, and similar MiniMax routes. A DeepSeek model served through the same MiniMax subscription also counts; switching to another provider hides the reading.
- **Details popover**: click the reading for the billing provider, remaining/used percentages, progress bars, reset times, and countdowns.
- **Freshness and feedback**: manual refresh, automatic refresh every 60 seconds while the page is visible and a MiniMax route is active, and an immediate refresh when the page becomes visible again. Low, critical, exhausted, and unlimited states have distinct labels and colours.
- **Visible failure states**: if a refresh fails, the last snapshot stays visible with a “Last reading” marker and a dated update time. First-load failures provide a Retry button.
- **Local-first credentials**: reuses the subscription key already stored by DSH. No telemetry, no plugin-side credential store, and the key is never returned to the browser.
- **English and Chinese UI, zero runtime dependencies, no install scripts**: plain JavaScript that DSH can load directly.

## Requirements

- The manifest **does not restrict DeepSeek Harness versions** (no `engines.dsh` and no DSH `peerDependencies`). It has been verified locally on **`0.3.0-rc.3`** and **`0.3.0-rc.4`**; other versions are untested, and compatibility reports are welcome.
- A MiniMax provider route (for example `minimax-cn`) configured in DSH with the subscription key referenced by its `apiKeyEnv`.
- Node.js 20+ only for development tests; the plugin itself uses only host-provided and built-in capabilities.

Quota windows depend on the MiniMax plan and model. This plugin displays what MiniMax reports; it is not a local token counter.

## Install

### GitHub Release tarball (recommended)

Download the prebuilt package from [GitHub Releases](https://github.com/jiangyuyi/dsh-minimax-quota/releases) through DSH, or add the asset to a `dsh web` / custom profile:

```sh
dsh plugin --profile web add https://github.com/jiangyuyi/dsh-minimax-quota/releases/download/v1.0.3/jiangyuyi-dsh-minimax-quota-1.0.3.tgz
```

Replace `web` with your profile name. **DSH Desktop manages its own `desktop` profile**: use its Plugins → Add plugin UI and select the local package directory.

### From source

```sh
git clone https://github.com/jiangyuyi/dsh-minimax-quota.git
```

- **DSH Desktop**: open Plugins → Add plugin and select the cloned `dsh-minimax-quota` directory containing `package.json`.
- **dsh web / custom profile**:

  ```sh
  dsh plugin --profile web add /absolute/path/to/dsh-minimax-quota
  ```

Enable **MiniMax plan quota** in Plugins if it is not enabled automatically. A linked source checkout may be hot-reloaded by DSH; refresh the DSH page if the previous client module is still shown.

The publish-ready package name `@jiangyuyi/dsh-minimax-quota` is declared in the manifest but has not yet been published to npm. GitHub Releases are the current install channel.

## How it works

1. The browser calls only the authenticated, same-origin DSH route `GET /minimax-quota/api/summary` (optionally `?refresh=1`).
2. The Host reads provider declarations from `@deepseek-ai/dsh-llm-pi-ai`, looking for provider ids that start with `minimax`. It reads only the route id and `apiKeyEnv` reference name.
3. The Host resolves that reference through DSH's credential service (falling back to the process environment). The key stays in Host memory for the upstream request and is never included in responses or logs.
4. The Host calls MiniMax's official endpoints and normalizes the result to remaining/used percentages, status, and reset timestamps:
   - M Plan: `https://api.minimax.cn/backend/account/token_plan/remains_percent`
   - Legacy Token Plan fallback: `https://www.minimaxi.com/v1/token_plan/remains`
5. The browser receives only normalized `fiveHour` / `weekly` readings, not raw upstream responses or request headers.

Successful Host results are cached for 10 seconds by default. Requests time out after 12 seconds. Authentication, permission, transport, timeout, and malformed-response errors become fixed error codes; raw upstream diagnostic text is not passed through.

This version supports subscription API keys only. A MiniMax Code interactive-login session without a usable subscription key will produce a clear missing-credential message.

## Configuration

Optional Host-row configuration:

```yaml
- id: minimax-quota
  name: '@jiangyuyi/dsh-minimax-quota'
  config:
    cacheSeconds: 10
    # Optional explicit credential reference for non-pi-ai compositions.
    # The provider's own apiKeyEnv stays first, so this cannot mask the active route.
    # apiKeyEnv: MINIMAX_CN_API_KEY
```

On the tested packaged DSH 0.3.0-rc.3 / 0.3.0-rc.4 builds, the synced-config service is not exposed as an optional `ctx.config`. The Host therefore reads the resolved provider declarations from the mounted Loader's `llm-pi-ai` entry and inspects only route ids and `apiKeyEnv` reference names. DSH remains the owner of provider routes and credentials; the plugin never rewrites them. Other DSH versions that change this internal interface may need an adapter update.

## Compatibility

- `model_remains` may be an array, an object, or nested under `data.model_remains`.
- The `general` quota pool is preferred; video, image, and audio pools are ignored.
- Both `used_percent / total_percent` and legacy `remaining_percent` forms are normalized.
- Status `1` is active, `2` exhausted, and `3` unlimited/not applicable to that window.
- Reset times accept Unix milliseconds, Unix seconds, and relative milliseconds.
- MiniMax business codes `1004 / 1016 / 2049` map to authentication failure, `1003` to permission denied, and `2062` to no active plan.

Field compatibility was informed by [Javis603/token-monitor](https://github.com/Javis603/token-monitor) and MiniMax's [M Plan usage documentation](https://platform.minimaxi.cn/docs/m-plan/usage-rules). This is an independent implementation with no dependency on token-monitor.

## Development

No dependency installation is required:

```sh
npm run check
npm test
```

The suite uses Node's built-in `node:test`: 11 response-normalization tests and 6 Host integration tests covering Loader discovery, credential resolution and redaction, caching, forced refresh, legacy fallback, and error sanitization. CI runs on Ubuntu with Node 20/22 and Windows with Node 22. See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

### Verification scope

- Live-tested on Windows in DSH Desktop `0.3.0-rc.3` and `0.3.0-rc.4`: selecting `minimax-cn` / `DeepSeek-Flash` shows real subscription readings (for example, 100% remaining in the 5-hour window and 22% remaining weekly), updating automatically as usage is consumed.
- Live-checked in DSH Desktop with the light theme: clicking either the rightmost chevron or the quota reading opens the details popover; clicking the rotated chevron again collapses it. The Refresh button updates the fetch time and countdowns, and Escape closes the popover and returns to the trigger. The chevron is the expand/collapse indicator and flips upward while the panel is open.
- Dark theme, narrow screens, soft-keyboard layout, and error/stale states were mainly reviewed statically. Only Windows DSH Desktop `0.3.0-rc.3` / `0.3.0-rc.4` has been exercised on a real device; macOS/Linux and other DSH versions are untested. Feedback from real-device runs is welcome.

## Contributing and license

Issues and pull requests are welcome. Remove API keys, Authorization headers, credential files, and private conversation content before posting logs or screenshots. See [SECURITY.md](SECURITY.md) and the issue templates.

For DSH directory maintainers: the repository root includes a `dsh.bundle.patch` declaration, executable `cordis.patch.yml`, localized `zh`/`en` metadata, an SVG icon, MIT license, install instructions, tests, and the GitHub `dsh-plugin` topic. This is a community plugin, not an official DeepSeek plugin.

[MIT](LICENSE) © 2026 jiangyuyi
