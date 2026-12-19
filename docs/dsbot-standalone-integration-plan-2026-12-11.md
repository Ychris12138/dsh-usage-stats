# 独立 DS Bot 客户端集成验收准备（2026-12-11）

> 12 月 12 日更新：正式版 0.4.11 的源码 tag 已包含桥接；下文 0.4.9 是历史快照。已补做离线装载边界检查，结果与限制见文末。
>
> 验收输入和候选哈希均为历史快照，不代表现有 #190。脚本现在要求调用者提供独立核验的目标客户端 SHA-256，升级候选时须重新运行，不能复用旧结果。

## 阻塞变化与证据

上游 [Fei-Craft/DS-Bot#2784](https://github.com/Fei-Craft/DS-Bot/pull/2784) 于 2026-12-10 19:19 UTC 合并，提交 `dbcd83bd346ce9ea5f4df93ae85bc54badc66803`。这解除了“通用 DSH Web 插件加载桥接尚未合入源码”的条件；未解除本插件真实集成、Windows 和账户验收。

上游最新 [正式版 0.4.9](https://github.com/Fei-Craft/DS-Bot/releases/tag/v0.4.9) 发布于 12 月 9 日。通过 GitHub compare `dbcd83bd...v0.4.9` 核验 tag 在合并提交之前（behind，ahead=0），所以不能让用户仅升级到 0.4.9 就期待该桥接。后续正式版是否包含此提交，要再次验证 tag 祖先关系，不能只比较版本字符串。

审阅该 PR 的源码变更可见：app/engine/ui-plugins.js 提供启用插件发现和受限 bundle/asset serving；app/ui/src/dsh-client-bridge.js 适配 __ModuleLoader__、React/Cordis/store/primitives 和 ctx；sidebar.panellist、sidebar.footer.action、main 等槽位有通用上游测试。上游 PR 明确仍缺真实第三方包在运行中 Electron/Web 的交互验收，且其通用测试没有专门加载 usage-stats。没有把这些源码检查/通用测试当作本插件已经运行成功。

这与“在 DSH Desktop 中运行 DS Bot 插件”是不同路径。维护者已报告的 macOS DSH Desktop + DS Bot 0.4.6 结果只用于后一种路径，不扩展为独立 DS Bot 应用验收。

## 已选定的隔离验证输入

- 插件：#190 exact head `739efdbd56b348dcb9bf8fb3b8318aa8f0197708` 构建的本地 0.3.10 tgz，SHA-256 `7c646e7114ac8cf91123fa7c59843c81888dd876d310bd3b4217770195107c47`，完整性见 release-audit-0.3.10-2026-12-11.md。
- 宿主：包含上述上游合并提交的确切源码构建或今后正式安装包；记录 DS Bot tag/SHA、其内置 DSH 版本、平台、profile、插件 SHA/hash。
- 使用全新临时 home/profile 和合成账户快照；不读取已有配置、登录态或凭据，不打开真实账户授权。任何网络取数由隔离 fixture 提供，额外外网取数应拒绝。不得使用真实 Key/Cookie/Authorization、完整凭据文件或 HAR。
- 包安装与模块导入 smoke 已完成；下表交互步骤为待执行清单，没有伪造执行结果。

## 下一步检查矩阵

| 边界 | 具体检查 | 成功证据与失败处理 |
| --- | --- | --- |
| 发现与装载 | 启用本地 tgz；观察 dsh-client manifest、bundle 注册、所需模块解析；禁用后不再装载 | 仅记录插件 id、版本、模块名与错误码；若失败先定位发现/兼容桥，不用私有 DOM 强插入口 |
| 原生与备用入口 | sidebar.footer.action、折叠/展开；若宿主提供 shell.overlay，再测试显式开启的悬浮入口、快捷键与点击 | 每种状态一个可用入口，无重复；没有 overlay 时验证原生退化，不能承诺悬浮入口必定可用 |
| 导航与主面板 | 可选 sidebar.panellist/main 配对，启用/关闭、切换页面、返回与卸载 | 主内容切换正常，偏好可恢复；缺槽位时原底栏可用 |
| 连接与数据边界 | 用 fixture 提供 usage/providers/account、设置和失败状态；检查请求路径能经桥接到插件服务 | fixture 的请求计数、状态与窗口对应；不将桥接成功等同于真实账户取数 |
| 徽章正确性 | 正常双窗、未知/原型名、低窗口、limited-only、过期/stale、Go 缺月窗、余额模式 | 无原始未知 kind 泄露、无虚构 0%、告警可见且可访问名称包含原因，Go 不误标月余额 |
| 样式与组合 | 浅/深色、窄栏、至少一个其他 footer 插件；不同挂载顺序、禁用和重新启用 | 不裁切/遮挡关键入口，其他插件可交互；卸载无残留样式/监听器；记录宿主特例 |
| 错误隔离 | fixture 失败、坏响应及插件卸载 | 本插件错误有边界，DS Bot 对话与其他插件继续工作；无 secret 字段进入诊断 |

## 不依赖本轮的真实验收

Windows #191 线路问题仍需用户报告的环境独立验证，真实供应商对账只能采用既有脱敏证据。#174 的余额与 standalone 客户端装载也要分别记账，不能以其一代替另一项。本计划不修改上游、不开真实授权、不发评论；有隔离构建或包含桥接的发布包后，先按表执行本插件集成，再决定是否需要适配修补和额外 Draft PR。


## 12 月 12 日：正式源码 tag 和离线装载检查

[DS Bot 0.4.11](https://github.com/Fei-Craft/DS-Bot/releases/tag/v0.4.11) 于北京时间 2026-12-12 02:19 发布。GitHub compare `dbcd83bd...v0.4.11` 为 ahead、behind=0，证实其源码 tag 包含 #2784，末提交为 `e91c9f1643ae0c48e9bf531034e23c7e5bdf3f20`。未下载、解包或运行 Electron 安装包，不能将源码祖先关系当作发行二进制内部验证。

新增可选脚本 `scripts/test-dsbot-bridge-boundary.mjs`。输入为该 tag 的原始 app/ui/src/dsh-client-bridge.js 和 #190 候选 lib/client.js；先校验二者 SHA-256。上游原文件已重新下载并核对字节，哈希 `9defaf9bdd7d9ce8a28c989885633926f17ea1092ffe386510fbae3f7990992a`；候选客户端哈希 `99c672fdc1594e891decffabe5a92a899a01f4266929464dbdd9503c80cde69c`。运行前在隔离检出安装本项目声明的 React 开发依赖，然后执行：

```sh
node scripts/test-dsbot-bridge-boundary.mjs /absolute/path/to/dsh-client-bridge.js /absolute/path/to/candidate/lib/client.js <independently-verified-client-sha256>
```

脚本使用 Node VM，显式替换上游 10 个静态导入边界并移除 export 关键字，其余 loader 函数体保持原样。React/JSX/ReactDOM 使用本项目 React 18 开发依赖；Cordis、store、槽位、locale、primitives、DOM、定时器与外部服务为 stub，任何 fetch 均拒绝。不是完整 DS Bot app 构建或生产 API 兼容保证。

离线通过：实际候选 bundle 由上游 loader 注册并执行 apply；sidebar.footer.action、shell.overlay、main 注册；实际 SidebarEntry 服务端 React 渲染含徽章；两轮装载、清理和失效重载完成，词典、槽位、owned style、键盘监听与模拟 interval 无残留。没有发送账户或供应商请求。

仍未执行：manifest 发现/资源路由、真实槽位实现与主区域、可选导航行交互、fixture HTTP 数据往返、浏览器布局、Electron、Windows 或账户。因此不能把 SSR 徽章当作真实 UI 交互，也不能把边界 stubs 当作真实 DSH 发出事件。上表余下矩阵继续适用。

脚本不在 npm files 内、不接入默认 npm test，也不在 CI 中获取上游网络资源。其语法检查及传入两份精确文件后的离线执行通过。#190 冻结内容和昨日安装 smoke 不变。

## 后续隔离宿主验证

针对 #190 当时的 `e86766f5ee4db9b50abaeb3e4ff8449b63923fc1` 候选包，使用 DS Bot 0.4.11 官方源码和全新临时资料目录验证：真实宿主进程能发现启用的 usage-stats、通过 owner 授权读取其客户端 bundle，并响应用量与供应商路由；没有配置真实账户。另用 DS Bot 自身的前端插件运行时和槽位组件载入该 bundle，验证展开与收起状态的服务端渲染、与一个合成底栏入口并存，以及卸载后另一入口保留。

这些结果覆盖了真实宿主代码，但运行时组件检查使用模拟 DOM 和服务端渲染；没有在 Electron 图形窗口操作、核对真实账单或复现 Windows 报告环境。候选源码或安装方式改变时须重新验证受影响部分；不得把本次快照当作未来任意候选的验收。
