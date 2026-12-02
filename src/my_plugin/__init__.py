"""AUTO-MAS 合规插件标准模板入口。"""

from auto_mas_core import PLUGIN_API_VERSION as PLUGIN_API_VERSION

from .plugin import MyPlugin

PLUGIN = MyPlugin

__all__ = ["PLUGIN", "PLUGIN_API_VERSION", "MyPlugin"]
