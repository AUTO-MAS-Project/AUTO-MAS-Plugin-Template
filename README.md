<!-- auto-mas:i18n {"display_name_i18n": {"zh_CN": "示例插件模板", "en": "Example Plugin Template", "ja": "プラグインテンプレート"}, "description_i18n": {"zh_CN": "AUTO-MAS 合规插件标准脚手架（v2 UI + 框架 WS 转接 + CI/CD）", "en": "Standard compliant AUTO-MAS plugin scaffold (v2 UI + WS relay + CI/CD)", "ja": "AUTO-MAS 準拠プラグイン標準テンプレート（v2 UI・WS 中継・CI/CD）"}, "tags_i18n": {"zh_CN": ["模板", "示例"], "en": ["Template", "Example"], "ja": ["テンプレート", "サンプル"]}} -->

# AUTO-MAS 插件标准模板（`AUTO-MAS-Plugin-Template`）

本仓库是 AUTO-MAS 独立插件仓库的官方标准脚手架与 CI/CD 迁移真源，提供一期/二期插件合规示例和第三期 wheel 验收流程。

- **打包与入口规范**（`BASE-S01` ~ `BASE-S04`）：单顶层普通包、`auto-mas-plugin` / `auto-mas-id:<id>` 标签、`auto-mas-core` 兼容版本范围和显式导出 `PLUGIN`；旧协议号 `PLUGIN_API_VERSION` 已在第三期退场，模板示例与宿主 Check 均不再要求声明。
- **调用边界与框架 WebSocket 转接**（`BASE-S05` ~ `BASE-S13`）：仅通过公开 SDK `auto_mas_core` 与宿主交互，使用 `self.ws_relay` 统一向界面发送带项目名、日期、正文与可选图片的完成/失败/报错通知，禁止私建 WebSocket 或直连宿主 `Publisher`。
- **制品纯净度红线**（`BASE-S14`）：社区插件 wheel 禁止打包自编译原生二进制（`.exe`、`.dll`、`.pyd`、`.so`、`.dylib` 等）以及 PyArmor / JS Packer 等加壳、混淆代码；仅官方插件或市场维护者显式摘要白名单可豁免。
- **原生 v2 UI 与统一样式契约**（`UI-S01` ~ `UI-S04`）：`panelApi: 2` 原生 Vue 模块，外部化 `globalThis.__AUTO_MAS_HOST__`，样式严格限定在 `@scope (.mas-plugin-root[data-plugin-id="<id>"])` 内，无 `iframe` 残留。
- **开箱即用 CI/CD**：`.github/workflows/ci.yml` 与 `release.yml` 自动构建 `.whl` 并调用主程序可复用合规检查工作流（已固定到合入第三期合规与 `BASE-S14` 的宿主提交 `2ee887e53`），所有第三方 Action 均固定完整 40 位提交 SHA。

## 官方文档与契约参考

开发和迁移插件前，建议先对照 AUTO-MAS 官方文档站与主仓契约文档：

- **开发者文档站（`doc.auto-mas.top`）**
  - [插件基础概览](https://doc.auto-mas.top/developer/plugins/fundamentals/)
  - [插件开发与调试](https://doc.auto-mas.top/developer/plugins/fundamentals/develop.html)
  - [运行机制与生命周期](https://doc.auto-mas.top/developer/plugins/fundamentals/runtime.html)
  - [宿主能力与调用边界](https://doc.auto-mas.top/developer/plugins/fundamentals/host-capabilities.html)
  - [服务注册与跨插件调用](https://doc.auto-mas.top/developer/plugins/fundamentals/service.html)
  - [注册适配器（脚本 / 游戏）](https://doc.auto-mas.top/developer/plugins/fundamentals/register-adapters.html)
  - [插件打包、元数据与发布指南](https://doc.auto-mas.top/developer/plugins/fundamentals/publish.html)
  - [独立专项适配指南](https://doc.auto-mas.top/developer/plugins/script-adapters/) · [游戏适配指南](https://doc.auto-mas.top/developer/plugins/game-adapters/)
- **主仓合规与契约规范（`AUTO-MAS/docs/plugin/`）**
  - [后端契约与合规规则（`backend.md`）](https://github.com/AUTO-MAS-Project/AUTO-MAS/blob/dev/docs/plugin/backend.md)
  - [原生 v2 UI 与样式作用域契约（`ui.md`）](https://github.com/AUTO-MAS-Project/AUTO-MAS/blob/dev/docs/plugin/ui.md)
  - [宿主组件契约（`component-contracts.md`）](https://github.com/AUTO-MAS-Project/AUTO-MAS/blob/dev/docs/plugin/component-contracts.md)
  - [测试、校验与发版说明（`testing-and-release.md`）](https://github.com/AUTO-MAS-Project/AUTO-MAS/blob/dev/docs/plugin/testing-and-release.md)

## 合规触发时机与核心拦截规则

### 1. 触发时机与执行口径

| 触发场景 | 触发条件 / 入口 | 执行档位与口径 | 是否阻断发布 / 收录 |
| --- | --- | --- | --- |
| **本地开发自检** | 开发者本地运行 `scripts/plugin_compliance_check.py`（或源码开发态开启 `AUTO_MAS_DEV_COMPLIANCE=1`） | 按需选 `shadow` / `enforce-new` / `enforce-strict`，支持 `--run-runtime` | 仅本地自查，报告标为 `dev_local_untrusted` |
| **PR / 分支 CI** | `.github/workflows/ci.yml`（PR `opened`/`synchronize`/`reopened`、推送 `main`/`dev`、手动触发） | 固定宿主提交 `2ee887e53`，双平台（Windows/Linux）`shadow` + `release_mode: false` | 规则诊断仅上报不拦 PR；工具故障、构建失败或产物缺失仍阻断 |
| **打标签发版** | `.github/workflows/release.yml`（推送 `v*` 标签或手动触发） | 解析真实宿主发行 tag 提交，双平台 `enforce-new` + `release_mode: true`，并核对待发布 `.whl` SHA-256 与两份报告一致 | **阻断 GitHub Release 创建**（作者侧防发错包自检） |
| **市场收录复跑** | `AUTO-MAS-Plugin-Index` 定时刷新 / 发现候选 / 手动重建 | 市场维护方用固定宿主提交对 PyPI 实际 `.whl` 按 SHA-256 独立复跑并产出市场合规证据 | **最终市场准入兜底**（不直接信任作者 CI 报告；社区违反 `BASE-S14` 或不可豁免红线拒收） |
| **发行版客户端** | 桌面端用户正常安装、启动、升级 | **永远不运行合规扫描或校验合规报告**；仅校验版本兼容、环境完整性（`METADATA`/`RECORD`）、撤包状态与更新交接 | 不做合规拦截 |

### 2. 核心规则与不可豁免红线

- **打包、元数据与入口（`BASE-S01` ~ `BASE-S04`）**：单顶层普通包（`BASE-S01` 不可豁免）、`auto-mas-plugin` + `auto-mas-id:<id>` 与必填元数据（`BASE-S02` 不可豁免）、`auto-mas-core` 及宿主锁定依赖版本兼容（`BASE-S03`）、顶层显式导出 `PLUGIN` 入口（`BASE-S04`）。
- **宿主边界、生命周期与通信（`BASE-S05` ~ `BASE-S13`）**：禁止直接导入 `app.*` 或跨插件私调实现（`BASE-S05` 不可豁免）、禁止绕过公开 SDK 边界/私有成员/未导出符号（`BASE-S06`、`BASE-S07`、`BASE-S09`、`BASE-S10`）、禁止私建 WebSocket 或直连宿主内部 WS 推送（`BASE-S08` 不可豁免，必须走 `self.ws_relay`）、规范使用宿主后台任务与生命周期钩子（`BASE-S11`、`BASE-S12`）、禁止破坏性全局补丁或违规进程控制（`BASE-S13` 不可豁免）。
- **制品纯净度（`BASE-S14`，不可豁免）**：社区 wheel 禁止包含自编译原生二进制（`.exe`/`.dll`/`.pyd`/`.so`/`.dylib` 等）及 PyArmor / JS Packer 混淆产物；官方插件或维护者显式 `--allow-artifact SHA256 REASON` 白名单例外。
- **原生 v2 UI 契约（`UI-S01` ~ `UI-S04`）**：禁止 v1/HTML/`iframe` 面板并校验 manifest 结构（`UI-S01` 不可豁免）、校验原生 Vue 模块导出与 `globalThis.__AUTO_MAS_HOST__` 外部化（`UI-S02`）、强制 CSS `@scope (.mas-plugin-root[data-plugin-id="<id>"])` 与样式边界（`UI-S03` 不可豁免）、校验声明式控件与资源引用完整性（`UI-S04`）。
- **隔离运行期校验（`BASE-R01` ~ `BASE-R11`、`UI-R01`）**：开启 `--run-runtime` 时在隔离环境实测导入、`PLUGIN` 实例化、`on_enable`/`on_disable` 钩子、后台任务清理、配置/服务/HTTP/WS 注册与挂载前端资源归属。

## 宿主版本

默认示例使用 Panel API 2 与框架 WebSocket 中继，候选最低版本为 5.10.0-beta.2。PR 在固定的宿主源码上验证，发行验收需要实际的 `refs/tags/v5.10.0-beta.2` 宿主标签。模板在包元数据中声明 SDK 兼容版本范围，CI 另行固定宿主提交并使用该提交中的锁文件安装宿主环境。

## 市场收录与客户端校验

- 模板的 CI 和发版 T04 检查用于作者自检和防止发错包。申请市场收录时，由市场仓库维护方按固定规则版本获取实际发布的 `.whl`，按文件 SHA-256 统一复跑并签发市场合规证据。
- 发行版客户端始终不核验合规报告，只做版本、环境完整性、撤包和交接核验。合规把关在市场收录和开发 / CI 阶段完成。
- 市场拒收含自编译原生二进制（如 `.exe`、`.dll`、`.pyd`、`.so`）或加壳、混淆代码的社区插件。官方插件和维护者显式白名单列出的插件可例外。

## 快速启用清单（新建插件或存量迁移）

1. **替换插件标识**：全局替换 `my_plugin`（导入名与 `auto-mas-id`）、`auto-mas-my-plugin`（PyPI 分发名）和 `MyPlugin`（插件类名）。
2. **更新元数据**：修改 `pyproject.toml` 中的 `urls`（`Homepage`、`Repository`、`Changelog`）与 `README.md` 顶部的 `<!-- auto-mas:i18n {...} -->`。
3. **调整 UI 方案**：
   - 如仅需纯声明式配置页，可删除 `frontend/` 与 `src/<pkg>/ui/`；
   - 如需自定义面板，编辑 `frontend/src/`，在 `frontend/` 下执行 `npm ci` 和 `npm run build` 后再构建 wheel（不要直接编辑生成的 JS/CSS），自定义控件按 `@auto-mas/controls` 的 `createCustomControl` 接入。
4. **接入 CI/CD**：
   - PR 流水线（`.github/workflows/ci.yml`）构建并上传一个 wheel。Windows 安装后冒烟和 T04 预构建 wheel 检查使用同一个固定宿主提交。检查以 `shadow` 和源码口径（`release_mode: false`）在 Windows、Linux 上执行静态扫描和隔离安装。规则诊断随报告输出，工具故障或产物缺失仍会使检查失败。
   - 发版流水线（`.github/workflows/release.yml`）在收到与 wheel 版本一致的 `v*` 标签后，先将实际宿主发行标签解析为完整提交 SHA。标签缺失时流程在构建前终止。Windows 安装后冒烟和 T04 预构建 wheel 检查复用这一宿主提交，合规检查使用 `enforce-new` 和 `release_mode: true`。发布前读取 Windows 和 Linux 各自上传的 `plugin-compliance.json`，核对报告的宿主提交、安装结果及 wheel 文件名和 SHA-256。两份报告都与待发布文件一致后，流程创建 GitHub Release 并附上该 wheel。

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

# 将本地宿主检出到 .github/workflows/ci.yml 中 host_sha 指定的提交。
$HostRoot = (Resolve-Path ../AUTO-MAS).Path
uv sync --locked --group dev --project $HostRoot
$Python = Join-Path $HostRoot '.venv/Scripts/python.exe'
uv pip install --no-deps --python $Python (Get-ChildItem dist/*.whl | Select-Object -First 1).FullName
$env:PYTHONPATH = ($HostRoot, (Join-Path $HostRoot 'plugins/auto_mas_core/src')) -join [IO.Path]::PathSeparator
uv run --project $HostRoot --frozen --no-sync python -m pytest tests -q

# 按 PR 流水线的源码口径执行宿主 Check。
$Wheel = (Get-ChildItem dist/*.whl | Select-Object -First 1).FullName
Push-Location $HostRoot
uv run --no-sync python scripts/plugin_compliance_check.py $Wheel --mode pr-ci --candidate-origin community --enforcement shadow --select-platform-wheels --install-deps --expected-wheels 1 --require-non-empty --json
Pop-Location
```
