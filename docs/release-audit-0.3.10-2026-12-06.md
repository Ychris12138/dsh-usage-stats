# 0.3.10 候选独立复核（2026-12-06）

本记录补充 #190 的发布准备，不代表批准发布。#188 原有 0.3.9 审计是对应已发布版本的历史记录；当前 main 和新候选已前进。本文件不在 npm `files` 白名单中，不修改候选源码、冻结包、catalog 或通知行为。

## 精确版本与 CI

- 主线：`7c6d78893ca1df7c2917a702b645959dea004038`，已合并 [#189](https://github.com/Ychris12138/dsh-usage-stats/pull/189)。仅改变客户端 DS Bot 外观、经典 Agent 入口、相关文档和 smoke；`lib/accounts.js`、`lib/subscriptions.js`、`lib/balance.js` 与已审计的 0.3.9 源码逐字节相同。
- [Draft #190](https://github.com/Ychris12138/dsh-usage-stats/pull/190) 候选：`29d683e96b8eda931d3fd6a7ec9ed905a7831f40`。CI [47499205831](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/47499205831) 和 [47499175526](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/47499175526) 均成功。前者 job 明确完成 npm ci、check、catalog guard 和完整 npm test。
- main CI [47498751728](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/47498751728) 同样完成上述步骤。
- npm 官方 registry 的 `latest` 仍为 0.3.9，精确 0.3.10 尚不存在；[Release](https://github.com/Ychris12138/dsh-usage-stats/releases/latest) 和 [线上市场](https://ychris12138.github.io/dsh-usage-stats/v1/plugins.json) 仍为 0.3.9。#190 应继续 Draft，保留其既定 npm 发布后再合并 catalog 的顺序。本文不执行发布、合并、tag 或市场切换。

## 独立重建与安装

从精确候选获取源码，在隔离目录运行 `npm pack --json --pack-destination <temporary-output>`。不运行供应商账户或读取用户配置。

- 文件：`ychris12138-dsh-usage-stats-0.3.10.tgz`，45 个文件，191085 bytes。
- SHA-256：`2d22b31f4dbc1384c6f0c2797457f5af45a261d0941c2919c923b46e89813fe1`。
- SHA-512：`sha512-Jgud5NfAPeiehgoKME8ckTBqZpZN5CLKFEs6x8YsNXxe9R1vzEpHaIyu2SOttYSWa/pL6xFuUqUb3UVc7QhXgg==`，与候选 `.github/release-integrity.json` 完全一致。
- 解包后逐文件比对，45 个文件均与候选源码一致。
- 从官方 registry 重新下载 0.3.9 并核对 SHA-512，作为升级起点；其完整性仍为 `sha512-F8IuMVOjWRPgulZL3cjLHpHkhXbgpGAH73SVlkcYw3GrFx/QZn62J1nc2525z4ce9SIoOB/j1aRF6HhemRmZ4g==`。
- 用本地 tgz 在隔离 npm 项目完成离线全新安装和 0.3.9 → 0.3.10 升级，导入 package、pricing、usage 均成功。
- 两条路径均以独立 `DSH_HOME` 执行安装器两次及 `--check`。每条路径的 21 个安装文件匹配来源，Cordis patch 均只有一条 usage-stats 入口。

这些是包、模块与安装器 smoke，不是实际 DSH GUI、真实账户或供应商取数验收。候选有任何 npm 打包内容变化，必须重新构建、冻结、比对并重做受影响验证。

## 本地回归与真实验收边界

- `npm run check` 通过；完整 `npm test` 中 bundle、client、overlay、server、export、provider identity、OrcaRouter、pricing、billing、balance、provider corrections、subscriptions 通过。client smoke 覆盖 Bot/Agent 双向切换、单入口、偏好、排序、窄栏和清理。
- accounts 测试在既有 synchronous pinned-failure 子进程上出现 `spawnSync ... ETIMEDOUT`，未完成本地全套。未绕过或修改此用例；不能把远端全套成功写成本地全套成功。
- 被中断的后续 codearts credits、install、Ark、Qianwen Token Plan、Qianwen integration、follow-session 和 catalog guard 已分别运行并通过。
- 独立 Providers Hub 联调脚本需要带有所需服务的构建目录；直接调用缺少该参数时在前置检查退出，未形成联调验收。当前公开 Hub 发布包仍无该服务，不能用旧 fork 或合成读数替代真实双插件验收。
- #189 / #190 已有维护者 macOS DSH Desktop + DS Bot 0.4.6 开发客户端实机操作说明，属于入口和模式的真实集成证据；本次未独立操作该电脑。其账户状态读取说明不等于外部账单对账。
- Windows、真实深色主题、多额外 footer 插件、无 DS Bot 的真实 DSH，以及独立 DS Bot Desktop 自动加载，仍未因此获得验收。DS Bot 主题变量/注册入口是当前检测启发式，不是稳定界面模式 API。上游 [#2784](https://github.com/Fei-Craft/DS-Bot/pull/2784) / [#3220](https://github.com/Fei-Craft/DS-Bot/pull/3220) 本次仍 Open / 未合并，不宣称已提供支持。

## 原有待验收项与上游

- #129 没有新回复。#130 已由维护者于 10 月合并，但旧截图仍不能确认 exact head、撤除 credentialRef/provider apiKeyEnv 覆盖、脱敏 status/missingCredentials 和实际 `open.bigmodel.cn/api/monitor/usage/quota/limit` 请求。已有待补清单继续适用，不重复发评论。
- #133 仍为关闭未合并。上游 DSH master 已前进到 `da0d9842537f4ce472691d53ad9467eaa5a0b0a8`；在该提交直接复核 `packages/web/web-search-deepseek/src/index.ts` 与 `provider.ts`，仍只声明/发出 `web/deepseek-search-llm-request`，未发现响应级 `web/deepseek-search-usage` 契约。未把 mock 事件算作真实 DSH 事件。
- 在同一上游提交复核 client/modules 的 README 与配置实现：`__unstable_enable_client_isolation` 仍为显式测试开关，省略/null 不隔离。没有据此认定当前普通安装发生默认 iframe 回归，也未声称本插件已通过该显式实验模式。
- #128 已合并，但 Hub 上游 PR #9 仍关闭未合并。官方 npm `dsh-providers-hub@2.45.261205` 的下载包通过 SHA-512 核验；1407 个 UTF-8 文件中均没有 `creditBalance`、`supportedProviders`、`creditsBalances`。不满足真实服务发布与双插件验收条件。
- #134 的 0.3.6 计划属于历史，当前发布准备以 #190 为准。
- #168 无新增通知来源证据，维持 `docs/notification-source-168.md` 的最少脱敏信息与待发回复，不新增关闭开关、不发送催办。

## 可审阅的下一步

维护者审阅 #190 的实际发布范围和已知限制；若接受范围，由维护者从上述冻结 tgz 私密发布。随后重新读取官方 registry 的精确 0.3.10、latest、SHA-512 并下载逐字节比对，核验成功后才进入合并 catalog、Pages、tag/Release 的后续决策。本任务仅完成核验准备，保留 Draft。
