<!-- auto-mas:i18n {"display_name_i18n": {"zh_CN": "示例插件模板", "en": "Example Plugin Template", "ja": "プラグインテンプレート"}, "description_i18n": {"zh_CN": "AUTO-MAS 合规插件标准脚手架（v2 UI + 框架 WS 转接 + CI/CD）", "en": "Standard compliant AUTO-MAS plugin scaffold (v2 UI + WS relay + CI/CD)", "ja": "AUTO-MAS 準拠プラグイン標準テンプレート（v2 UI・WS 中継・CI/CD）"}, "tags_i18n": {"zh_CN": ["模板", "示例"], "en": ["Template", "Example"], "ja": ["テンプレート", "サンプル"]}} -->

# AUTO-MAS 插件开发模板

这个示例插件有一个设置面板和一个只读接口。你可以在面板里关闭「启用示例功能」，再请求 `/api/plugin/my_plugin/status`，观察返回值从 `true` 变成 `false`。第一次开发插件，建议先用原名跑通这个例子，再换成自己的插件名。

[运行示例](#运行示例) · [动手改一个接口](#动手改一个接口) · [创建自己的插件](#创建自己的插件) · [开发与调试](#开发与调试) · [测试与打包](#测试与打包) · [发布与收录](#发布与收录)

## 运行示例

### 准备开发环境

按[主程序环境配置](https://doc.auto-mas.top/developer/getting-start/environment.html)准备好 AUTO-MAS 源码和依赖。宿主负责加载插件、保存配置和显示面板。运行示例无需配置 PyPI 或 GitHub Actions。

下面使用 Windows 上的 PowerShell 7。主程序使用 Python 3.12、uv 和 Vite+（`vp`），示例面板使用 npm，模板 CI 使用 Node.js 22。注意两个 `frontend/` 目录各有自己的依赖。

### 下载并构建面板

在 **AUTO-MAS 主仓根目录** 执行。只想试用可以直接克隆模板。准备独立开发时，先在 GitHub 上用 [Use this template](https://github.com/AUTO-MAS-Project/AUTO-MAS-Plugin-Template/generate) 创建仓库，把命令里的地址换成新仓库地址。

```powershell
git clone https://github.com/AUTO-MAS-Project/AUTO-MAS-Plugin-Template.git plugins/my_plugin
Push-Location plugins/my_plugin
npm --prefix frontend ci
npm --prefix frontend run build
Pop-Location
```

构建后应当看到 `plugins/my_plugin/src/my_plugin/ui/main.js` 和 `main.css`。外层 `plugins/my_plugin/` 是插件仓库根目录，内层 `src/my_plugin/` 是 Python 导入包。

### 启用并读回配置

1. 在 **主仓根目录** 运行下面的命令，同时启动桌面端和后端。已有宿主在运行时，首次放入源码后重启后端。

   ```powershell
   Set-Location frontend
   vp run dev:fullstack
   ```

2. 在「插件中心」找到「示例插件模板」，确认来源为本地源码，启用插件。另开一个 PowerShell 窗口，请求状态接口。开发后端默认使用 `36164` 端口，端口有调整时以启动日志为准。

   ```powershell
   $StatusUrl = 'http://127.0.0.1:36164/api/plugin/my_plugin/status'
   Invoke-RestMethod $StatusUrl
   ```

3. 首次使用默认配置时，`enabled` 应为 `True`。在插件设置中关闭「启用示例功能」，点击「保存设置」，再次运行 `Invoke-RestMethod $StatusUrl`，此时 `enabled` 应为 `False`。重启后端再读一次，可以检查设置是否保存到了磁盘。

「启用示例功能」只控制 `general.enabled`。请保持插件中心的插件开关打开，停用插件会同时卸下接口。

## 动手改一个接口

让状态接口多返回一个「通知项目名」。打开 [src/my_plugin/plugin.py](src/my_plugin/plugin.py)，找到 `MyPlugin` 末尾的 `api_status`，保留装饰器，把方法改为下面这样。

```python
    @plugin_route("/status", methods=["GET"])
    async def api_status(self) -> dict[str, Any]:
        return {**self.get_status(), "project_label": self._project_label()}
```

保存 Python 文件，在插件中心重载插件。把「通知项目名」改为 `每日签到` 并保存，再运行 `Invoke-RestMethod $StatusUrl | ConvertTo-Json`。沿用上一步的开关状态时，应看到以下结果。

```json
{
  "plugin": "my_plugin",
  "enabled": false,
  "project_label": "每日签到"
}
```

这次修改只扩展 HTTP 响应。其他插件通过服务 `my_plugin.status` 调用的是 `get_status()`，仍然只会收到 `plugin` 和 `enabled`。如果两边都需要新字段，可以把字段加到 `get_status()` 中，让 `api_status()` 继续返回 `self.get_status()`。

## 创建自己的插件

以通知工具 `daily_notice` 为例。停止宿主，先在主仓的 `plugins/` 下把项目目录改为 `daily_notice/`，再进入插件仓库完成以下修改。维护已有插件时沿用原有身份，跳过改名。

| 要改的内容 | 模板值 → 示例值 | 需要核对的位置 |
| --- | --- | --- |
| Python 包目录 | `src/my_plugin/` → `src/daily_notice/` | 手动重命名目录，文本替换不会移动文件 |
| 插件 ID 和导入名 | `my_plugin` → `daily_notice` | 全仓替换，覆盖 `auto-mas-id:`、Hatch 打包路径、服务名、翻译键、构建脚本、CSS 作用域和测试 |
| PyPI 发行名 | `auto-mas-my-plugin` → `auto-mas-daily-notice` | [pyproject.toml](pyproject.toml) 的 `project.name`，同步检查前端包名与锁文件 |
| Python 类名前缀 | `MyPlugin` → `DailyNotice` | 插件类、配置类、导入和测试，包入口仍须导出 `PLUGIN` |
| 展示名称与简介 | 示例插件模板 → 每日通知 | 本文首行的 `auto-mas:i18n`、`project.description`、包内 `i18n/*.json` 和示例默认值 `My Plugin` |

保留 `auto-mas-plugin` 关键词和唯一的 `auto-mas-id:daily_notice`。更新 `project.urls` 和许可证；从空的[更新日志](CHANGELOG.md)起步，首次发版按[碎片说明](changelog.d/README.md)收录。发布前将本文正文换成插件自己的用途、安装步骤、配置说明和反馈渠道，保留顶部市场元数据。

重新构建面板并重启宿主。用新地址 `/api/plugin/daily_notice/status` 重做读回检查。下面的路径均相对于 **插件仓库根目录**，使用模板原名。

## 开发与调试

### 从哪里开始改

| 目标 | 从这里开始 |
| --- | --- |
| 找插件入口 | [`__init__.py`](src/my_plugin/__init__.py) 将 `MyPlugin` 类导出为 `PLUGIN`，由宿主创建实例 |
| 初始化和清理资源 | 在 [plugin.py](src/my_plugin/plugin.py) 的 `on_enable()` 获取资源，在 `on_disable()` 释放。后台任务交给 `self.background_tasks` 管理，启用中途失败也要清理已取得的资源 |
| 新增配置 | 在 `MyPluginGeneralGroup` 按照 `project_label` 声明字段、默认值和翻译键。`MyPluginConfig.general` 挂载这个分组，插件通过 `self.config.general` 读取 |
| 修改界面文案 | 同步更新 [i18n](src/my_plugin/i18n) 中的中文、英文和日文文件。三个文件的键要一致 |
| 提供接口或服务 | 前端请求使用 `@plugin_route`。跨插件调用使用 `provides_services`，调用方用 `requires` 声明必需服务、`wants` 声明可选服务，并处理缺失情况 |
| 发送通知 | 在业务逻辑中调用 `await self.notify_task_completed("签到完成")`。失败和报错分别参考 `notify_task_failed`、`notify_brief_error`。这三个方法通过 `self.ws_relay` 转发，模板不会自动触发通知 |

### 选择设置界面

**只需要普通配置项**时，可以移除 `frontend/` 和 `src/my_plugin/ui/`，同时清理 `pyproject.toml` 中对应的 `tool.hatch.build.artifacts`。保留配置类和翻译文件，使用宿主生成的配置页。后续可跳过 npm 步骤。

**希望自己安排布局和交互**时，保留 [面板清单](src/my_plugin/ui/manifest.json) 和 [Vue 入口](frontend/src/entries/main.ts)。以「通知项目名」为例，面板从 `panel.values.value.general.project_label` 读取值，编辑时保存在本地，点击保存后用 `panel.saveConfig(changes, 'commit')` 提交变更。新增字段时，要同时接入读取、编辑、变更判断和提交逻辑。

宿主可能先回显草稿。判断保存是否成功要检查返回的 `ok`，并用 `configRevision` 区分后续刷新。保存失败后的重试和草稿处理可参考[面板测试](frontend/tests/panel.test.mjs)。

[构建脚本](frontend/build.mjs)复用宿主提供的 Vue、Ant Design Vue 和 `@auto-mas/*` 模块。样式写在 [main.css](frontend/src/styles/main.css) 的插件 `@scope` 内。修改前端后运行 `npm --prefix frontend run build`，再重载插件并重新打开面板。直接修改 `ui/` 下生成的 JS 和 CSS 会在下次构建时丢失。

### 常见问题

| 现象 | 先检查什么 |
| --- | --- |
| 插件中心找不到插件 | 确认 `plugins/my_plugin/pyproject.toml` 与 `src/` 同级，包内有 `__init__.py`。重启后端，查看主仓 `debug/app.log` 中的加载错误 |
| 状态接口返回 404 | 检查插件是否启用，路径使用单数 `/api/plugin/<插件 ID>/status`。改名后更新终端中的 `$StatusUrl` |
| 修改 Python 后仍是旧结果 | 在插件中心重载，核对当前插件来源。修改 `dependencies` 后重启后端，让宿主重新解析依赖 |
| 修改面板后没有变化 | 检查构建输出目录是否对应新包名，清单引用的资源是否存在，CSS 的 `data-plugin-id` 是否仍是旧 ID |
| 安装发行包后仍运行源码 | 同 ID 源码优先。停止后端，将同 ID 项目移出 `plugins/` 扫描范围，重启后再核对安装来源 |

## 测试与打包

在插件仓库根目录运行。首次构建或锁文件变更后先执行 `npm --prefix frontend ci`。以下命令用临时目录保存本次构建结果，避免误测上次留下的 wheel。

```powershell
npm --prefix frontend run typecheck
npm --prefix frontend run build
npm --prefix frontend test

uvx ruff@0.16.8 check src tests
uvx ruff@0.16.8 format --check src tests
$Dist = Join-Path $env:TEMP ("mas-dist-" + [guid]::NewGuid())
uv build --out-dir $Dist
uv run --no-project --with packaging==25.0 python .github/scripts/check_licenses.py . $Dist
```

<details>
<summary>在 Windows 本地用宿主 SDK 测试刚构建的 wheel</summary>

继续使用上面的 PowerShell 窗口。下面假设插件放在主仓 `plugins/` 下，主仓已完成 `uv sync --locked --group dev`。若独立存放，把 `$HostRoot` 换成目标主仓的绝对路径。插件新增第三方依赖后，确认测试环境也有这些依赖。这里把 wheel 安装到临时目录，不改动宿主的虚拟环境。

```powershell
$HostRoot = (Resolve-Path ../..).Path
$Python = Join-Path $HostRoot '.venv/Scripts/python.exe'
$Sdk = Join-Path $HostRoot 'plugins/auto_mas_core/src'
$Wheels = @(Get-ChildItem -LiteralPath $Dist -Filter '*.whl' -File)
if ($Wheels.Count -ne 1) { throw '请确认本次只生成了一个 wheel' }
$Site = Join-Path $Dist 'installed'
uv pip install --python $Python --no-deps --target $Site $Wheels[0].FullName
if ($LASTEXITCODE) { throw 'wheel 安装失败' }
$OldPath = $env:PYTHONPATH
try {
    $env:PYTHONPATH = ($Site, $HostRoot, $Sdk) -join [IO.Path]::PathSeparator
    & $Python -m pytest tests -q
} finally {
    $env:PYTHONPATH = $OldPath
}
```

[安装后测试](tests/test_plugin_smoke.py)核对发行元数据、包内资源、翻译键和通知转发。通知接收端使用测试替身。验收已发布版本时，另行移走同 ID 源码，在插件中心安装并启用发行包，重启后再检查来源、配置和主要功能。

</details>

<details>
<summary>用主仓检查器做本地静态检查</summary>

沿用上方安装后测试中的变量，在插件仓库根目录运行以下命令。

```powershell
& $Python (Join-Path $HostRoot 'scripts/plugin_compliance_check.py') $Wheels[0].FullName --shadow --require-non-empty
```

`shadow` 会列出规则诊断，即使退出码为零也要查看报告。这里仅检查本次 wheel 的静态内容。发布演练还会验证安装结果和双平台报告。

</details>

### 选择兼容的 SDK

查看主仓 `plugins/auto_mas_core/pyproject.toml` 中的 `project.version`，按实际验证过的版本填写插件 `dependencies`。主程序版本和 SDK 版本分别维护。

- 精确声明如 `auto-mas-core==5.10.0b2.dev2`，对应主仓标签 `sdk/v5.10.0b2.dev2`。允许依赖开发版 SDK 发布。
- 模板默认声明 `auto-mas-core>=5.10.0b2.dev1,<6`。CI 从 wheel 读取约束，选取 Windows 和 Linux 都满足的最低、最高 SDK 标签。只有一个候选就只跑一次，没有候选则构建失败。通过两端检查无法保证所有中间版本都兼容。
- 复现 CI 时，在 [build-wheel.yml](.github/workflows/build-wheel.yml) 的「按发行包中的 auto-mas-core 声明选择 SDK 标签」步骤日志中查找「验收宿主」，用对应 SHA 单独检出主仓。`ci.yml` 中固定的工作流提交只指定检查器。

## 发布与收录

### 首次配置

1. 在插件仓库的 **Settings → Secrets and variables → Actions → Variables** 中，将 `PUBLISH_OWNER_ID` 和 `PUBLISH_REPOSITORY_ID` 分别设为所有者和仓库的数字 ID。可在插件仓库根目录用已登录的 GitHub CLI 查询。组织已自动初始化的仓库只需核对。

   ```powershell
   $Repo = gh repo view --json nameWithOwner --jq .nameWithOwner
   gh api "repos/$Repo" --jq '{repository: .full_name, PUBLISH_OWNER_ID: .owner.id, PUBLISH_REPOSITORY_ID: .id}'
   ```

2. 在 **Settings → Environments** 创建 `pypi` 环境，建议仅允许受保护的发布标签。到 PyPI 配置[首次发行的待用发布者](https://pypi.org/manage/account/publishing/)或[已有项目](https://pypi.org/manage/projects/)的 **Manage → Publishing**。选择 GitHub，填写仓库所有者、仓库名、`publish.yml` 和环境名 `pypi`，项目名对应 `project.name`。无需保存 PyPI Token。
3. 在 Actions 手动运行 [publish.yml](.github/workflows/publish.yml) 演练。手动运行会检查发行文件和双平台报告，不会上传、创建 Release 或验证 PyPI 授权。

仓库改名后同步更新 PyPI 绑定。转移所有者或重建仓库后重新核对两个 ID。模板仓库本身只允许演练。

<details>
<summary>AUTO-MAS 组织内建仓和存量仓库迁移</summary>

组织内通过 **Use this template** 创建公开仓库，名称为 `auto-mas-plugin-<类别>-<名称>`，类别可选 `game`、`script`、`tool`、`suite`。仓库名与 PyPI 发行名分别管理。

[init.yml](https://github.com/AUTO-MAS-Project/AUTO-MAS-Plugin-Template/blob/main/.github/workflows/init.yml) 向[组织管理工作流](https://github.com/AUTO-MAS-Project/AUTO-MAS-Repository-Manager/actions/workflows/initialize.yml)提交仓库 ID。管理员需先配置[初始化凭据](https://github.com/AUTO-MAS-Project/AUTO-MAS-Repository-Manager#组织维护者配置)。初始化会关闭 Issues、Wiki、Projects 和 Discussions，只允许 Squash 合并并自动删除来源分支。完成后写入 `REPOSITORY_INITIALIZED=true`，自动移除未改动的 `init.yml`。

建仓 24 小时内未见标记，可在默认分支手动运行 `init.yml`。若只有清理失败，在管理仓库重跑对应记录。组织外和存量仓库无需初始化。

迁移已有插件时，一起复制 [ci.yml](.github/workflows/ci.yml)、[build-wheel.yml](.github/workflows/build-wheel.yml)、[publish.yml](.github/workflows/publish.yml) 和 [check_licenses.py](.github/scripts/check_licenses.py)。保留插件自己的测试，在构建工作流接入专属步骤，移除旧的重复发版触发器。

</details>

### 发布一个版本

1. 更新 `project.version`、依赖、市场展示信息和更新日志。确认 CI 通过，检查 `shadow` 模式下仅报告的合规问题。
2. 从默认分支已合入的提交推送与版本完全一致的标签。例如 `project.version` 为 `0.1.0` 时使用 `v0.1.0`。
3. 发布工作流在每个验收宿主上检查 Windows 和 Linux 报告，核对安装结果、文件名与 SHA-256，再把同一批 wheel 和源码包上传 PyPI，随后创建附带 wheel 的 GitHub Release。若只有 Release 失败，重跑失败作业即可。

市场维护方会对 PyPI 实际发布的 wheel 独立复查。发布成功后，可按[打包与发布指南](https://doc.auto-mas.top/developer/plugins/fundamentals/publish.html)核对市场收录和展示信息。

### 发布前检查

- **入口与调用**。只打包一个普通顶层 Python 包，通过 `auto_mas_core` 公开接口调用宿主。避免导入 `app.*`、直接访问其他插件实例或自行建立 WebSocket 推送通道。
- **面板与资源**。自定义面板使用 `panelApi: 2`，复用宿主组件，样式限定在插件作用域内。确认构建出的 JS、CSS、清单和翻译文件都进入发行包。
- **发行内容**。社区插件 wheel 禁止包含自编译原生二进制或加壳、混淆代码。官方插件及市场维护者显式批准的摘要白名单例外。
- **许可证**。模板采用 [GNU AGPL v3.0 或更高版本](LICENSE)。在 `project.license` 填写实际适用的 SPDX 表达式，`license-files` 列出根目录 `LICENSE` 及随包分发的协议和声明。使用第三方素材时记录来源、版本、修改和署名，核对源码包和 wheel 内的原文。

## 延伸阅读

- [源码开发与重载](https://doc.auto-mas.top/developer/plugins/fundamentals/develop.html) · [生命周期](https://doc.auto-mas.top/developer/plugins/fundamentals/runtime.html) · [声明服务和接口](https://doc.auto-mas.top/developer/plugins/fundamentals/service.html) · [调用宿主能力](https://doc.auto-mas.top/developer/plugins/fundamentals/host-capabilities.html)
- [面板与样式](https://github.com/AUTO-MAS-Project/AUTO-MAS/blob/dev/docs/plugin/ui.md) · [宿主组件](https://github.com/AUTO-MAS-Project/AUTO-MAS/blob/dev/docs/plugin/component-contracts.md) · [合规规则](https://github.com/AUTO-MAS-Project/AUTO-MAS/blob/dev/docs/plugin/backend.md) · [测试与验收](https://github.com/AUTO-MAS-Project/AUTO-MAS/blob/dev/docs/plugin/testing-and-release.md)
- [注册适配器](https://doc.auto-mas.top/developer/plugins/fundamentals/register-adapters.html) · [托管适配](https://doc.auto-mas.top/developer/plugins/script-adapters/) · [游戏适配](https://doc.auto-mas.top/developer/plugins/game-adapters.html)

## 维护更新日志

用户可见改动请新增一个 [`changelog.d/` 碎片](changelog.d/README.md)，日常 PR 不改版本号和根日志。
发版 PR 由维护者标记 `release` 后按现有版本约定运行 `python scripts/changelog.py collect`；标签本身不发布版本。

[模板自身的历史与未发布记录](docs/template-history.md)单独保留，不算作新插件的发布历史。
