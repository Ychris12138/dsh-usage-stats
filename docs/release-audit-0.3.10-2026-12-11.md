# 0.3.10 集成候选独立核验（2026-12-11）

> 历史审计快照：下文的提交、包哈希、CI 和发布指令仅适用于当时的 `739efdb` 候选，不能用于更新后的 #190。发布前应重新核对现有草稿 PR、当前提交与其安装包；不得发布本记录中的旧候选。

## 审阅对象与已接受范围

当前主线 `942115d039088e267adb29af8875f503555a3b4b` 已由维护者合入 #192、#193 与 #195。#193 已在合并前采用 own-property 标签白名单和短窗/长窗/周期通用标签，#194 的旧补丁材料已关闭，不再重复应用。#195 包含未知窗口通用标签、低/受限窗口优先、limited-only 非数字提示、可访问名称以及 OpenCode Go 缺月窗时非数字告警，保留月度摘要语义。

当前 [Draft #190](https://github.com/Ychris12138/dsh-usage-stats/pull/190) 的精确 head 是 `739efdbd56b348dcb9bf8fb3b8318aa8f0197708`。它相对当前 main 只改版本、README、catalog、发布说明/检查清单及冻结值，共 7 个发布文件；运行时代码已包含上述主线改动。12 月 6 日针对 29d683e9 的旧审计和 hash 不再代表此候选。

## 独立重建与安装结果

从精确 head 获取源码，用 npm pack 重建本地 tgz，核对以下结果：

- `ychris12138-dsh-usage-stats-0.3.10.tgz`，45 个文件，193628 bytes。
- SHA-256：`7c646e7114ac8cf91123fa7c59843c81888dd876d310bd3b4217770195107c47`。
- SHA-512：`sha512-F6QFD0aUADT29sOoenqs/VunMW676sQWoT4oDDCZjvvleYButJyQRMlnFLYJEYhQlIg6L3BIzDpXZo8FOUvphQ==`，与候选 `.github/release-integrity.json` 一致。
- 包内每个文件与候选源码逐字节一致。没有将旧候选或含额外修订的工作树冒充冻结来源。
- 重新从官方 npm registry 下载并核验 0.3.9 的 SHA-512，作为升级起点。
- 隔离 npm 项目中离线全新安装及 0.3.9 → 0.3.10 升级成功；主包、pricing、usage 导入成功。两条路径均用独立 DSH_HOME 执行安装器两次及 --check，每条路径 21 个安装文件匹配来源、patch 只有一个入口。

上述是包与安装器 smoke，不是实际 DSH、Electron、网络线路或账户验收。候选任意打包内容变化均须重新构建、冻结、逐文件核验并重做受影响验证。

## 回归与 CI

- 新候选本地 check 通过；完整 npm test 中 client（含原型名和 #195 新场景）、overlay、server、导出、provider identity、OrcaRouter、pricing、billing、balance、provider corrections、subscriptions、pinned-connect 等前序套件通过。
- 本地完整测试仍在既有 accounts synchronous-pinned-failure 的 spawnSync 子进程报 ETIMEDOUT，未记为本地全套成功。未修改、跳过该用例。
- 被中断的 codearts credits、installer、Ark、Qianwen Token Plan、Qianwen integration、follow-session 和 catalog guard 已分别通过。
- 新候选 [PR CI 48582869100](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/48582869100) 与 [push CI 48582851723](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/48582851723) 精确 head 均成功。PR job 明确完成 npm ci、check、catalog guard 和完整 npm test；[main CI 48582445727](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/48582445727) 同样成功。远端全套成功不改写本地失败记录。
- accounts.js 与已审计 #192 修订逐字节相同，balance.js/subscriptions.js 与已审计 0.3.9 相同；凭据优先级和区域策略不因本次徽章改动改变。

## 当前发布与真实验收边界

本次读取官方 registry，latest 仍为 0.3.9，精确 0.3.10 不存在；[Release](https://github.com/Ychris12138/dsh-usage-stats/releases/latest) 和 [市场目录](https://ychris12138.github.io/dsh-usage-stats/v1/plugins.json) 仍为 0.3.9。因此 #190 保持 Draft。下一步由维护者审阅实际范围和限制；如决定发布，使用此精确冻结 tgz，发布后重新获取精确 registry version/latest/integrity 并下载逐字节比对，成功后才进入合并、Pages 与 tag/Release 的后续决策。本任务不执行这些动作。

#191 只有维护者说明，仍无用户 Windows/中国移动线路复测；#174/#176 新评论是维护者澄清两种宿主与共享布局边界，不是新用户验收。#178 由维护者按已实现范围关闭，旧“好滴，感谢”仍不是精确版本测试。#168 的新评论已请求最少来源信息，暂无用户补充，不重复催办。

#129 仍无 exact-head、撤除显式覆盖、status/missingCredentials 和 CN endpoint 的新脱敏证据。上游 DSH master 仍为 da0d9842，#133 所需响应级 usage 事件契约没有变化。Hub `2.50.261210` 公开包 SHA-512 已核验，1439 个 UTF-8 文件无 creditBalance/supportedProviders/creditsBalances；上游 PR #9 仍关闭未合并，不满足真实双插件服务验收。

DS Bot #2784 已于 12 月 10 日合并到源码，但当前正式 0.4.9 不含该提交；新的独立客户端集成验收准备见同目录 `dsbot-standalone-integration-plan-2026-12-11.md`。本文件和该计划均不在 npm files 白名单中，不改变冻结包或 catalog。


## 12 月 12 日补充

主线仍为 942115d0，#190 仍为 739efdbd，冻结内容与 CI 无变化，未重复包和安装测试；npm 精确 0.3.10 不存在，市场仍为 0.3.9。

#168 报告者确认通知不是本插件产生并关闭 Issue；该事项无需继续索取信息或新增开关，旧待发回复作废，详见 notification-source-168.md 更新。不能归因为已实现通知开关。

DS Bot 正式 0.4.11 的源码 tag 已包含通用客户端桥接；本次以实际候选和该 tag 桥接完成离线装载边界检查，完整 app、发行二进制、真实槽位/网络和实机仍未验证，细节见更新的独立集成计划。

上游 DSH master 前进至 741a7ae1a55f760398cf93ae3fd9dbd97cb07e90；直接读取该提交 web-search-deepseek 的 index.ts 和 provider.ts，仍仅见 web/deepseek-search-llm-request，没有响应级 usage 事件。Hub 2.51.261211 下载包 SHA-512 核验通过，1439 个 UTF-8 文件仍无所需余额服务契约。#129、#191 没有新用户脱敏验收证据。
