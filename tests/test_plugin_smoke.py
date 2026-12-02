"""最小插件冒烟测试：无宿主环境时校验包元数据与前端清单，装有宿主时校验生命周期与 WS 转接。"""

from __future__ import annotations

import json
import tomllib
from pathlib import Path
from unittest.mock import AsyncMock

import pytest

ROOT = Path(__file__).resolve().parents[1]


def test_pyproject_and_ui_manifest_contract() -> None:
    pyproject = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))
    keywords = set(pyproject["project"]["keywords"])
    assert "auto-mas-plugin" in keywords
    assert any(k.startswith("auto-mas-id:") for k in keywords)

    manifest_path = ROOT / "src" / "my_plugin" / "ui" / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert manifest["manifestVersion"] == 1
    assert manifest["pages"]["settings"]["web"]["panelApi"] == 2
    assert (
        manifest_path.parent / manifest["pages"]["settings"]["web"]["entry"]
    ).is_file()

    locales = [
        set(
            json.loads(
                (ROOT / "src" / "my_plugin" / "i18n" / f"{lang}.json").read_text(
                    encoding="utf-8"
                )
            )
        )
        for lang in ("zh_CN", "en", "ja")
    ]
    assert locales[0] == locales[1] == locales[2]


@pytest.mark.asyncio
async def test_plugin_ws_relay_forwarding_when_host_available() -> None:
    pytest.importorskip("auto_mas_core")
    from my_plugin import PLUGIN, PLUGIN_API_VERSION

    assert isinstance(PLUGIN_API_VERSION, str) and PLUGIN_API_VERSION
    plugin = PLUGIN()
    relay = AsyncMock()
    relay.send_completed.return_value = True
    relay.send_failed.return_value = True
    relay.send_error.return_value = True
    plugin.bind_ws_relay(relay)

    assert await plugin.notify_task_completed("全部任务完成") is True
    assert await plugin.notify_task_failed("第 2 个账号执行失败") is True
    assert await plugin.notify_brief_error("连接超时") is True
    relay.send_completed.assert_awaited_once()
    relay.send_failed.assert_awaited_once()
    relay.send_error.assert_awaited_once()
