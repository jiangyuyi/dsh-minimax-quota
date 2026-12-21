# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 的结构，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [1.0.0] - 2026-12-21

### Added

- 在 DeepSeek Harness 输入框下方显示 MiniMax 套餐的 5 小时与周剩余百分比、余量条和状态色。
- 仅在当前会话经 MiniMax 提供方路由（如 `minimax-cn`）调用模型时显示。
- 点击查看归属提供方、剩余/已用比例、重置时间、倒计时及手动刷新。
- 复用 DSH 已保存的订阅 API Key；Host 端凭据解析、超时、成功缓存与错误脱敏。
- M Plan `used_percent` / `total_percent` 与旧 Token Plan `remaining_percent` 响应归一化。
- 中英文界面、原始 SVG 图标、17 项解析与 Host 测试。
