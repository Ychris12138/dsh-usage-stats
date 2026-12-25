# 0.3.10 更新候选独立复核（2026-12-20）

> 本文记录当时的 `3c77018` 候选，不是持续更新的发布清单；任何后续源码或依赖变化都需要新的包、完整性值和相应验证，不能发布本文记录的旧候选。

## 精确候选与范围

本次复核 [#190](https://github.com/Ychris12138/dsh-usage-stats/pull/190) 的 `3c77018be841f0a4bcdf490e41cf6ba7a784d35f`。main 为 `ed303ac0d92db759cc5c0d335019507c2e386cc2`，已经合入 #196。12 月 11 日候选的包、哈希与验证范围不能直接用于本候选。

新增运行时改动包括默认账户列表范围、OpenCode 本地 auth 文件显式 opt-in、千问成功响应缺少套餐和用量时的中性提示，以及安装器 `--profile`。审阅确认未修改 Z.ai 凭据优先级、CN/global 请求归属及网络策略。缺失套餐数据不会被解释为过期或零额度；隐藏账户不删除 DSH 事件统计和已保存选择。

## 独立打包与安装

- 从精确 SHA 的源码归档重新执行 `npm pack --ignore-scripts`：45 个文件、196169 bytes，每个包内文件均逐字节匹配该源码。
- SHA-256：`4875cd01ca6b823453d26669dc6ad8a03805410cf024c7ef6c01275039aa8530`。
- SHA-512：`sha512-G+38Nmv3FKRm450AOHv9FD00tfIV60Diy+ys+xVUqItvvmgBhKd11PjPsAZ/4Sbe18CcRDgvWrpJr+VKCEr8Iw==`，与 `.github/release-integrity.json` 一致。
- 从 npm 重新下载 0.3.9 并核验 registry SHA-512；在隔离空目录分别验证 `web`、`ds-bot` 的全新安装与 0.3.9 升级。四种路径均重复安装两次并通过 `--check`；各 15 个 lib 文件与包内内容一致，目标 profile 的 patch 保持单个 usage-stats 入口。升级用旧安装器先创建默认 web profile，再用新安装器选择目标 profile；这不验证宿主启动或真实插件市场安装。

## 测试与限制

- `npm run check`、client smoke、server、subscriptions、pinned-connect 等前置回归通过；完整 `npm test` 在已有 accounts 的同步 pinned failure 子进程检查处发生 `spawnSync ETIMEDOUT`。没有删除、跳过或修改该断言，不能声称本机全套通过。
- 此后的 codearts、install、Ark、Qianwen protocol/integration、follow-session 套件已单独运行通过；catalog integrity guard 通过。accounts 套件在失败前的用例通过不等于整个套件通过。
- 精确候选 [PR CI 50529848439](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/50529848439) 和 [push CI 50529844403](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/50529844403) 均成功。远端 CI 与本地失败分别记录。

## DS Bot 0.4.14 加载边界准备

[v0.4.14](https://github.com/Fei-Craft/DS-Bot/releases/tag/v0.4.14) 已在 12 月 19 日发布。其 `app/ui/src/dsh-client-bridge.js` 从旧版 28392 bytes 改为 40940 bytes，SHA-256 为 `f451dd5f102704f6513b14479a101b18ffe2bcc8e19c33c1dce28eafa5fe59cd`。不能复用“桥接文件未变”的旧结论。

新桥接引入共享 ModuleLoader、seed/chunk 装载、metadata stylesheet、更多宿主服务等。可选脚本增加此精确源码的允许项，保留 0.4.11 原始 hash；静态导入数分别校验 9/10。新候选 client SHA-256 为 `4bc759dbf05413c6ffc2fc8079481715c928f058e98b9ae307fdef6c057c1630`。

在两个版本原始 loader 函数上均通过装载/apply、footer/overlay/main 注册、真实 React 组件 SSR 徽章、两次清理及重载。错误候选 hash 和被改动的 bridge 均在执行前拒绝。

**边界：** 静态导入、DOM 和宿主服务使用显式 stub；primitives 和 slots 两个 seed 都显式覆盖，不执行 0.4.14 的默认 seed/chunk 装载路径、真实 slot runtime 或 metadata stylesheet 行为。本检查没有启动 DS Bot、构建发行二进制、运行 Electron、验证交互或访问真实账户；不能据此宣布独立 DS Bot 完整兼容。脚本仍为可选离线检查，不接入默认 npm test，不修改 npm 打包文件。

## 剩余发布条件

12 月 20 日 npm 精确版本 0.3.10 仍不存在，Release 和在线 catalog 仍为 0.3.9；#190 继续 Draft。正式发布及 registry 下载校验必须由获授权的发布流程完成，之后才考虑市场目录切换。

#129 未新增安装版本、撤除 credentialRef/provider apiKeyEnv 覆盖及实际 CN quota endpoint 的脱敏证据。#133 仍关闭未合并；DSH `9e7a0955611d0ce6ad198b8b750cbb90ee1d120b` 没有新增搜索 usage 事件。Providers Hub 2.58.261219 包已验证 SHA-512，1503 个 UTF-8 文件中未发现 creditBalance/supportedProviders/creditsBalances 契约，上游 PR #9 仍未合并。这些功能不因模拟测试而获得真实账户验收。

独立 Electron、Windows/中国移动 IPv6（#191）、Ubuntu 原报告环境（#162）、真实暗色及更多 footer 组合（#176）、有效千问套餐对账仍待实机证据。本次没有请求或使用真实凭据，没有评论催办、合并、关闭 Issue、发布 npm、打 tag 或切换稳定市场。
