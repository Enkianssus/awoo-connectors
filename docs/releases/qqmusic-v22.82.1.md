## QQ 音乐 22.82 兼容支持

- 新增 QQ `QQMusic2282.23.32.21` 的精确兼容画像，并内置到连接器；保留 QQ 22.71、22.76、22.80 的画像支持。
- 沿用既有 schema 2 格式和原生调用模板，校验 QQMusic、Common、API 三份 DLL 指纹及对应地址；未知文件或调用约定仍拒绝执行。
- 配套签名画像包 **1.6.0** 也可供连接器 22.76.1 及以上版本加载。更新画像后重新连接连接器，无需因此重启 QQ。
- 连接器分支更新到 22.82，需要在点歌机中通过“检查更新 → 手动更新”确认安装。

最低点歌机版本仍为 **1.2.5**，本次不要求为兼容 QQ 22.82 再升级主程序。验证范围见 [QQ 22.82 验证记录](https://github.com/Enkianssus/awoo-connectors/blob/qqmusic-v22.82.1/docs/QQMUSIC_22_82_VALIDATION.md)。

发布资产为 Awoo framework-dependent ZIP、签名和哈希三项。历史 Release、冻结 v1 清单及旧画像入口保持不变。
