# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 的结构，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Documentation

- 添加真实 DSH Desktop 功能截图（详情面板与底部读数），新增 `screenshots.json` 供插件市场读取，并在中英文 README 中展示。

## [1.0.3] - 2026-12-22

### Changed

- 移除 `engines.dsh` 版本范围，不再在插件清单层限制 DSH 版本。项目没有声明 DSH 的 `peerDependencies`，因此清单层对 DSH 版本不设门槛；`engines.node` 仍保留 `>=20`。
- `0.3.0-rc.3` 与 `0.3.0-rc.4` 仍是当前已在本地验证的版本，其他版本尚未实测，欢迎反馈兼容结果。
- README 的安装链接与兼容性说明同步到 `v1.0.3`。

> `1.0.2` 曾短暂收窄为仅支持 `0.3.0-rc.3 || 0.3.0-rc.4`，已被本版本取代。

## [1.0.2] - 2026-12-22

### Changed

- 将 `engines.dsh` 从 `^0.3.0-rc.3` 收窄为 `0.3.0-rc.3 || 0.3.0-rc.4`，只声明这两个已在本地验证的 DSH 版本；`0.3.0-rc.5`、正式版及其他版本不再落入支持范围。
- README 的安装链接与兼容性说明同步到 `v1.0.2`。

## [1.0.1] - 2026-12-21

### Fixed

- 修复详情弹层未挂载的问题：`useDocumentPortal` 是返回 Portal 组件的 Hook，现在先调用 Hook 再渲染返回的组件。最右侧箭头及读数主体的展开/收起、手动刷新和 `Escape` 关闭已重新可用。

## [1.0.0] - 2026-12-21

### Added

- 在 DeepSeek Harness 输入框下方显示 MiniMax 套餐的 5 小时与周剩余百分比、余量条和状态色。
- 仅在当前会话经 MiniMax 提供方路由（如 `minimax-cn`）调用模型时显示。
- 点击查看归属提供方、剩余/已用比例、重置时间、倒计时及手动刷新。
- 复用 DSH 已保存的订阅 API Key；Host 端凭据解析、超时、成功缓存与错误脱敏。
- M Plan `used_percent` / `total_percent` 与旧 Token Plan `remaining_percent` 响应归一化。
- 中英文界面、原始 SVG 图标、17 项解析与 Host 测试。
