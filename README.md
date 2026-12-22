# DSH MiniMax 套餐余量

[![CI](https://github.com/jiangyuyi/dsh-minimax-quota/actions/workflows/ci.yml/badge.svg)](https://github.com/jiangyuyi/dsh-minimax-quota/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[简体中文](README.md) | [English](README.en.md)

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）输入框下方显示 MiniMax 套餐的 **5 小时余量**和**周余量**。只有当前会话经 MiniMax 提供方路由（例如 `minimax-cn`）调用模型时才出现，不占其他模型的界面。

> 非官方社区插件，与 MiniMax、DeepSeek 无隶属或背书关系。「MiniMax」「DeepSeek」是其各自权利人的商标。

![MiniMax 套餐余量：输入框下方的剩余读数与展开后的详情面板](https://raw.githubusercontent.com/jiangyuyi/dsh-minimax-quota/main/assets/screenshots/minimax-quota-popover.png)

## 功能

- **一眼看到剩余额度**：紧凑显示 `MiniMax · 5 小时 [余量条] 剩 100% · 周 [余量条] 剩 40%`，明确表示「剩余」，不是已用量。
- **按模型路由显示**：当前模型经 `minimax-cn`、`minimax`、`minimax-io` 等 MiniMax 提供方计费时显示。MiniMax 套餐里的 DeepSeek 模型同样计入该套餐，所以经同一提供方调用时也会显示；切换到其他提供方后隐藏。
- **详情面板**：点击读数查看当前模型归属的提供方、每个窗口的剩余/已用百分比、进度条、重置时间与倒计时。
- **刷新与反馈**：详情内可手动刷新；页面可见且正在使用 MiniMax 路由时每 60 秒自动刷新，恢复可见时立即补查。余量偏低变黄，告急或用尽变红，套餐不限某窗口时显示「不限」。
- **失败可辨**：保留旧值时紧凑入口会标为「上次值」，不再与实时值同形；详情显示失败原因和含日期的更新时间。首次查询失败提供「重试」。
- **本地优先的凭据处理**：复用 DSH 已保存的订阅 Key，不新增一份插件配置密钥，不上传遥测，不把 Key 发送给浏览器。
- **中英文界面、零运行时依赖、无安装期脚本**：直接加载原生 JS，不需要用户机器现场构建。

## 环境要求

- 插件清单**不限制 DeepSeek Harness 版本**（未声明 `engines.dsh`，也没有 DSH 的 `peerDependencies`）。目前已在 **`0.3.0-rc.3`** 与 **`0.3.0-rc.4`** 上本地验证；其他版本尚未实测，欢迎反馈兼容结果。
- 已在 DSH 中配置 MiniMax 提供方（如 `minimax-cn`），并使用该提供方的 `apiKeyEnv` 引用保存套餐订阅 Key。
- 插件侧仅使用 Node.js 内置能力；开发测试要求 Node.js 20 或更新版本。

> 5 小时和周窗口、各档位/模型是否受限制，以 MiniMax 返回结果为准。插件只是展示官方接口返回的套餐余量，不是 DSH 本地 token 统计。

## 安装

### 方式一：GitHub Release 预构建包（推荐）

当前版本发布在 [GitHub Releases](https://github.com/jiangyuyi/dsh-minimax-quota/releases)。在 `dsh web` 或自定义 profile 中可直接安装发布的 tarball：

```sh
dsh plugin --profile web add https://github.com/jiangyuyi/dsh-minimax-quota/releases/download/v1.0.3/jiangyuyi-dsh-minimax-quota-1.0.3.tgz
```

把 `web` 换成你的 profile 名称。**DSH Desktop 的 `desktop` profile 由应用管理**：请在桌面端「插件 → 添加插件」中选择本地插件目录，或按应用提供的安装入口操作。

### 方式二：克隆源码并在 DSH 中添加本地插件

```sh
git clone https://github.com/jiangyuyi/dsh-minimax-quota.git
```

- **DSH Desktop**：打开「插件 → 添加插件」，选择克隆下来的 `dsh-minimax-quota` 目录（目录根部有 `package.json`）。
- **dsh web / 自定义 profile**：在终端执行下面的命令，其中路径必须是本机绝对路径。

  ```sh
  dsh plugin --profile web add /absolute/path/to/dsh-minimax-quota
  ```

安装后在插件页确认 `MiniMax 套餐余量` 已启用。源码版本由 DSH 链接到 profile；更新的客户端模块通常由 DSH 热加载，若页面仍显示旧版本，刷新一次 DSH 页面。

### 更新与卸载

- 更新：`dsh plugin --profile <profile> update`，或在桌面端插件管理器中处理提示的更新；源码安装请先 `git pull` 再让 DSH 重新组合 profile。
- 卸载：在插件页移除 `MiniMax 套餐余量`，或对目标 profile 执行 `dsh plugin --profile <profile> remove @jiangyuyi/dsh-minimax-quota`。
- 停用后，Host 的余量路由与输入框入口随之移除；不会残留后台刷新定时器。

> npm 发布状态：GitHub Release 已提供可直接安装的预构建包。公开 npm 名称 `@jiangyuyi/dsh-minimax-quota` 已写入清单，尚未发布到 npm registry；发布后再补充 `dsh plugin add @jiangyuyi/dsh-minimax-quota` 的一行安装方式。

## 使用

1. 在 DSH 模型选择器中选中经 MiniMax 提供方路由的模型，例如 `minimax-cn` 下的 `DeepSeek-Flash` 或 MiniMax 模型。
2. 输入框底部出现 `MiniMax · 5 小时 … · 周 …`。右侧模型名可以是 `DeepSeek-Flash`：这里显示的是**提供方路由归属的套餐**，不是模型厂牌。
3. 点击读数打开详情；再次点击、点击外部或按 `Escape` 关闭。刷新按钮立即查询，面板展示倒计时并在自动刷新后更新时间。

## 凭据与数据流

1. 浏览器只请求 DSH 同源的受认证路由 `GET /minimax-quota/api/summary`，可选 `?refresh=1` 强制跳过长缓存。
2. Host 从 DSH 的 `llm-pi-ai` 提供方声明中寻找 provider id 以 `minimax` 开头的路由，读取其 `apiKeyEnv` 引用名（它只是变量名，不是 Key）。
3. Host 通过 DSH `credentials` 服务解析该引用，未命中时再读进程环境。Key 只存在 Host 内存中用于向 MiniMax 发请求，不进入返回体或日志。
4. Host 请求 MiniMax 官方接口并归一化成数字与重置时间戳：
   - M Plan：`https://api.minimax.cn/backend/account/token_plan/remains_percent`
   - 旧 Token Plan 兼容回退：`https://www.minimaxi.com/v1/token_plan/remains`
5. 浏览器收到的是 `fiveHour` / `weekly` 的剩余百分比、已用百分比、状态和重置时间，不包含上游原始响应、请求头或 Key。

Host 成功结果默认缓存 10 秒，避免多个窗口同时打开时重复请求。请求超时为 12 秒；超时、鉴权失败、网络错误和异常响应都会映射为固定错误码，不透传上游诊断文本。**本插件目前只支持订阅 API Key 方式**；如果账号只有 MiniMax Code 的交互登录而没有可在 DSH 使用的订阅 Key，会显示缺少凭据的提示。

## 配置

bundle 的 Host 行支持以下可选配置：

```yaml
- id: minimax-quota
  name: '@jiangyuyi/dsh-minimax-quota'
  config:
    # Host 成功查询的缓存秒数，默认 10，最小 0。
    cacheSeconds: 10
    # 可选：非 pi-ai 组合下显式指定 DSH 凭据引用名。
    # 提供方自己的 apiKeyEnv 优先，因此不会用陈旧覆盖值遮蔽当前模型路由。
    # apiKeyEnv: MINIMAX_CN_API_KEY
```

自动发现用到的 Host 事实：

- 已验证的打包版 DSH 0.3.0-rc.3 / 0.3.0-rc.4 没有把同步配置服务作为可选的 `ctx.config` 暴露；Host 会先从已挂载的 Loader 读取 `llm-pi-ai` 行解析后的提供方声明，仅查看路由 id 与 `apiKeyEnv` 引用名。其他 DSH 版本若调整了该内部接口，可能需要适配。
- 提供方路由和凭据引用名由 DSH 自己的模型设置管理，插件不会改写它们。

## 兼容性

响应归一化兼容以下 MiniMax 返回形态：

- `model_remains` 为数组、对象，或嵌套在 `data.model_remains` 中；
- `general` 额度池优先，忽略视频、图片、音频等独立池；
- `*_used_percent` / `*_total_percent` 归一化：`剩余 = 100 − clamp(used / total × 100)`；也支持旧版 `*_remaining_percent`；
- `status: 1` 正常、`2` 已用尽、`3` 不受此窗口限制；
- 重置时间兼容毫秒时间戳、Unix 秒时间戳和相对剩余毫秒；
- `base_resp.status_code` 的 `1004 / 1016 / 2049` 归为鉴权失败，`1003` 归为无权限，`2062` 归为没有可用套餐。

字段兼容思路参考了 [Javis603/token-monitor](https://github.com/Javis603/token-monitor) 的 MiniMax 额度实现；本项目为 DSH 独立实现，不依赖该项目。字段语义参考 MiniMax 官方 [M Plan 用量说明](https://platform.minimaxi.cn/docs/m-plan/usage-rules)。

## 开发与验证

项目没有需要 `npm install` 的运行时或测试依赖，克隆后可直接运行：

```sh
npm run check
npm test
```

测试使用 Node.js 内置 `node:test`：

- **11 项响应归一化测试**：M Plan 文档样例、零用量、非 100% total、嵌套结构、不限/用尽状态、旧 Token Plan、秒时间戳、业务错误与畸形响应。
- **6 项 Host 集成测试**：Loader 提供方发现、凭据引用解析与 Key 脱敏、成功缓存、`refresh=1`、缺少凭据/提供方、旧接口回退、非 GET 拒绝和上游错误脱敏。

CI 在 Ubuntu（Node 20/22）和 Windows（Node 22）上执行检查、测试及 `npm pack --dry-run`。详见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [CHANGELOG.md](CHANGELOG.md)。

### 真机验证边界

- 已在本机 DSH Desktop `0.3.0-rc.3` 与 `0.3.0-rc.4` 中验证：选择 `minimax-cn` 的 `DeepSeek-Flash` 时输入框底部出现真实套餐读数（例如 5 小时剩 100%、周剩 22%），并随使用自动刷新；Host 凭据解析、成功缓存与归一化均在运行中的 DSH 调用过。
- 已在亮色主题的 DSH Desktop 实机点击验证：点击最右侧箭头或读数主体都能展开详情，再次点击箭头收起；面板内「刷新」会更新获取时间与倒计时，按 `Escape` 收起并回到触发按钮。箭头用于展开/收起详情，展开时向上翻转。
- 不同主题、窄屏、软键盘布局以及重试/过期状态主要通过静态复核，欢迎实机反馈。
- 跨平台的行为测试由 CI 覆盖；插件只在 Windows 的 DSH Desktop `0.3.0-rc.3` / `0.3.0-rc.4` 实机运行过，macOS/Linux 和其他 DSH 版本尚未验证。

## 参与贡献

欢迎提交问题与 PR：使用 [问题模板](.github/ISSUE_TEMPLATE/bug_report.yml) 前请先移除 Key、Authorization 请求头、凭据文件和私有会话原文。安全边界见 [SECURITY.md](SECURITY.md)。

如果你维护 DSH 插件目录并希望收录本项目，仓库根目录具备：`package.json` 的 `dsh.bundle.patch`、可执行的 `cordis.patch.yml`、`locale/zh.json` 与 `locale/en.json`、SVG 图标、MIT 许可证、可复制安装命令、GitHub `dsh-plugin` topic。本项目为社区插件，不是 DeepSeek 官方插件。

## 许可证

[MIT](LICENSE) © 2026 jiangyuyi
