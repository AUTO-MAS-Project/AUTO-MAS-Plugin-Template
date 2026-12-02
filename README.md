<!-- auto-mas:i18n {"display_name_i18n": {"zh_CN": "示例插件模板", "en": "Example Plugin Template", "ja": "プラグインテンプレート"}, "description_i18n": {"zh_CN": "AUTO-MAS 合规插件标准脚手架（v2 UI + 框架 WS 转接 + CI/CD）", "en": "Standard compliant AUTO-MAS plugin scaffold (v2 UI + WS relay + CI/CD)", "ja": "AUTO-MAS 準拠プラグイン標準テンプレート（v2 UI・WS 中継・CI/CD）"}, "tags_i18n": {"zh_CN": ["模板", "示例"], "en": ["Template", "Example"], "ja": ["テンプレート", "サンプル"]}} -->

# AUTO-MAS 插件标准模板（`AUTO-MAS-Plugin-Template`）

本仓库是 AUTO-MAS 独立插件仓库的官方标准脚手架与 CI/CD 迁移真源，提供一期/二期插件合规示例：

- **打包与入口规范**（`BASE-S01` ~ `BASE-S04`）：单顶层普通包、`auto-mas-plugin` / `auto-mas-id:<id>`、`auto-mas-core` 版本范围、显式导出 `PLUGIN` 与 `PLUGIN_API_VERSION`。
- **调用边界与框架 WebSocket 转接**（`BASE-S05` ~ `BASE-S13`）：仅通过公开 SDK `auto_mas_core` 与宿主交互，使用 `self.ws_relay` 统一向界面发送带项目名、日期、正文与可选图片的完成/失败/报错通知，禁止私建 WebSocket 或直连宿主 `Publisher`。
- **原生 v2 UI 与统一样式契约**（`UI-S01` ~ `UI-S04`）：`panelApi: 2` 原生 Vue 模块，外部化 `globalThis.__AUTO_MAS_HOST__`，样式严格限定在 `@scope (.mas-plugin-root[data-plugin-id="<id>"])` 内，无 `iframe` 残留。
- **开箱即用 CI/CD**：`.github/workflows/ci.yml` 与 `release.yml` 自动构建 `.whl` 并调用主程序可复用合规检查工作流，所有第三方 Action 均固定完整 40 位提交 SHA。

## 宿主版本

默认示例同时使用 Panel API 2 与框架 WebSocket 中继，不支持已发布的 5.10.0-beta.1。候选最低版本为 5.10.0-beta.2；发布流水线要求实际 `v5.10.0-beta.2` 宿主标签通过安装后冒烟和合规检查，不能用开发源码代替发行验证。

## 快速启用清单（新建插件或存量迁移）

1. **替换插件标识**：全局替换 `my_plugin`（导入名与 `auto-mas-id`）、`auto-mas-my-plugin`（PyPI 分发名）和 `MyPlugin`（插件类名）。
2. **更新元数据**：修改 `pyproject.toml` 中的 `urls`（`Homepage`、`Repository`、`Changelog`）与 `README.md` 顶部的 `<!-- auto-mas:i18n {...} -->`。
3. **调整 UI 方案**：
   - 如仅需纯声明式配置页，可删除 `frontend/` 与 `src/<pkg>/ui/`；
   - 如需自定义面板，编辑 `frontend/src/`，在 `frontend/` 下执行 `npm ci` 和 `npm run build` 后再构建 wheel（不要直接编辑生成的 JS/CSS），自定义控件按 `@auto-mas/controls` 的 `createCustomControl` 接入。
4. **接入 CI/CD**：
   - PR 流水线（`.github/workflows/ci.yml`）：自动构建 `.whl` 上传 artifact，使用固定宿主源码和其锁定的依赖对同一份 wheel 执行 Windows 冒烟，再调用 `AUTO-MAS-Project/AUTO-MAS/.github/workflows/plugin-compliance-wheel-reusable.yml` 执行零执行静态扫描和隔离 wheel 验收（PR 的 Windows/Linux 合规作业并行，每平台汇总一条报告；保留原发版工作流）（`shadow`，完整执行现有规则、汇总诊断但暂不拦 PR；源码检查通过不等于已发布宿主可用）。
   - 发版流水线（`.github/workflows/release.yml`）：推送与 wheel 版本一致的 `v*` 标签（例如 `v0.1.0`）后先构建 `.whl` 并通过严格合规验收（`enforce-new` + `release_mode: true`），再自动创建 GitHub Release 并附带 `.whl` 产物。

## 本地联调与验收

```powershell
# 有原生面板时先构建，否则 wheel 不会有生成资源
Push-Location frontend
npm ci
npm run typecheck
npm run build
npm test
Pop-Location

uvx ruff@0.16.8 check src tests
uv build --wheel

# 使用与 .github/workflows/ci.yml 相同的宿主提交；不从 PyPI 安装宿主 SDK。
$HostRoot = (Resolve-Path ../AUTO-MAS).Path
uv sync --locked --group dev --project $HostRoot
$Python = Join-Path $HostRoot '.venv/Scripts/python.exe'
uv pip install --no-deps --python $Python (Get-ChildItem dist/*.whl | Select-Object -First 1).FullName
$env:PYTHONPATH = ($HostRoot, (Join-Path $HostRoot 'plugins/auto_mas_core/src')) -join [IO.Path]::PathSeparator
uv run --project $HostRoot --frozen --no-sync python -m pytest tests -q

# 源码口径执行宿主 Check；只在配套发行版宿主上加 --release。
$Wheel = (Get-ChildItem dist/*.whl | Select-Object -First 1).FullName
Push-Location $HostRoot
uv run --no-sync python scripts/plugin_compliance_check.py --mode pr-ci --enforcement enforce-new $Wheel
Pop-Location
```
