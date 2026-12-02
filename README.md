<!-- auto-mas:i18n {"display_name_i18n": {"zh_CN": "示例插件模板", "en": "Example Plugin Template", "ja": "プラグインテンプレート"}, "description_i18n": {"zh_CN": "AUTO-MAS 合规插件标准脚手架（v2 UI + 框架 WS 转接 + CI/CD）", "en": "Standard compliant AUTO-MAS plugin scaffold (v2 UI + WS relay + CI/CD)", "ja": "AUTO-MAS 準拠プラグイン標準テンプレート（v2 UI・WS 中継・CI/CD）"}, "tags_i18n": {"zh_CN": ["模板", "示例"], "en": ["Template", "Example"], "ja": ["テンプレート", "サンプル"]}} -->

# AUTO-MAS 插件标准模板（`AUTO-MAS-Plugin-Template`）

本仓库是 AUTO-MAS 独立插件仓库的官方标准脚手架与 CI/CD 迁移真源，开箱满足主程序一期/二期全部插件合规规范：

- **打包与入口规范**（`BASE-S01` ~ `BASE-S04`）：单顶层普通包、`auto-mas-plugin` / `auto-mas-id:<id>`、`auto-mas-core` 版本范围、显式导出 `PLUGIN` 与 `PLUGIN_API_VERSION`。
- **调用边界与框架 WebSocket 转接**（`BASE-S05` ~ `BASE-S13`）：仅通过公开 SDK `auto_mas_core` 与宿主交互，使用 `self.ws_relay` 统一向界面发送带项目名、日期、正文与可选图片的完成/失败/报错通知，禁止私建 WebSocket 或直连宿主 `Publisher`。
- **原生 v2 UI 与统一样式契约**（`UI-S01` ~ `UI-S04`）：`panelApi: 2` 原生 Vue 模块，外部化 `globalThis.__AUTO_MAS_HOST__`，样式严格限定在 `@scope (.mas-plugin-root[data-plugin-id="<id>"])` 内，无 `iframe` 残留。
- **开箱即用 CI/CD**：`.github/workflows/ci.yml` 与 `release.yml` 自动构建 `.whl` 并调用主程序可复用合规检查工作流，所有第三方 Action 均固定完整 40 位提交 SHA。

## 快速启用清单（新建插件或存量迁移）

1. **替换插件标识**：全局替换 `my_plugin`（导入名与 `auto-mas-id`）、`auto-mas-my-plugin`（PyPI 分发名）和 `MyPlugin`（插件类名）。
2. **更新元数据**：修改 `pyproject.toml` 中的 `urls`（`Homepage`、`Repository`、`Changelog`）与 `README.md` 顶部的 `<!-- auto-mas:i18n {...} -->`。
3. **调整 UI 方案**：
   - 如仅需纯声明式配置页，可删除 `frontend/` 与 `src/<pkg>/ui/`；
   - 如需自定义面板，可直接使用零构建 `src/<pkg>/ui/main.js` 或在 `frontend/` 运行 `node build.mjs` 重新打包，自定义控件按 `@auto-mas/controls` 的 `createCustomControl` 接入。
4. **接入 CI/CD**：
   - PR 流水线（`.github/workflows/ci.yml`）：自动构建 `.whl` 上传 artifact，再调用 `AUTO-MAS-Project/AUTO-MAS/.github/workflows/plugin-compliance-reusable.yml@dev` 执行零执行静态扫描 + 隔离 wheel 验收（默认 `shadow`，确认 0 误报后可切为 `enforce-new` 或 `enforce-strict`）。
   - 发版流水线（`.github/workflows/release.yml`）：推送 `v*` 标签后先构建 `.whl` 并通过严格合规验收（`enforce-new` + `release_mode: true`），再自动创建 GitHub Release 并附带 `.whl` 产物。

## 本地联调与验收

```powershell
# 1. 本地单元测试
uv run pytest -v

# 2. 构建 wheel
uv build --wheel

# 3. 使用主程序仓库的合规检查脚本本地验收（将 <AUTO-MAS> 替换为本地主仓路径）
uv --directory <AUTO-MAS> run --no-sync python scripts/plugin_compliance_check.py `
  --mode pr-ci --enforcement enforce-strict --release `
  (Resolve-Path dist\*.whl).Path
```
