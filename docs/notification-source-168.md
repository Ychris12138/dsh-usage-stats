# #168：系统余额通知来源排查准备

> 2026-12-12 结案更新：报告者 Ryotosen 已确认“确实不是这个插件的”，Issue #168 已关闭。无需为本插件新增通知开关，也无需再发送下文待发回复或索取来源信息。下文保留为历史排查记录。证据：https://github.com/Ychris12138/dsh-usage-stats/issues/168#issuecomment-7616028651


2026-12-03，依据 [用户最新补充](https://github.com/Ychris12138/dsh-usage-stats/issues/168#issuecomment-7346526019)：希望关闭每天弹出的系统余额通知。这已明确通知主题和关闭意图，不再把需求写成完全未知；还需辨认实际发送方。

## 已检查的证据

- 发布源码 `561a006636619b5b424b2e84a2012b1c6ad43ff7` 的 lib 中没有系统 Notification API 或桌面通知发送路径。`notifyPolicyChange` 仅通知本插件的账户刷新调度器，不是给用户发通知。余额徽标、窗口受限文字和刷新不会发送系统通知。
- 上游 DSH `841f76d3c51966375ebed9b25512ebce4ac02079` 有独立的 [ui-account-notifications](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-account-notifications/README.zh.md)。它从 remote.account.getNotifications 读取服务端通知，向 settings.launcher.notifications 注册账号菜单上方的卡片；这证明宿主存在独立通知来源，但不能证明用户说的系统通知就是该卡片。
- 该包 [Host schema](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-account-notifications/src/index.ts) 仅公开 notificationPollIntervalMs。该字段不是关闭开关；服务端 next_poll_after 还会覆盖初始轮询间隔，不能把调大间隔当成关闭每天通知。
- Providers Hub 2.43.261203 发布代码（排除 sourcemap）未检索到 Notification / notification / 余额通知 / 余额提醒发送路径。这是对该版本的代码检查，不证明用户所有已装插件都没有通知，也不构成宿主来源归属的最终判定。

没有读取用户账号、通知列表、凭据、profile 或系统设置。没有修改宿主通知、轮询或关闭其它通知。

## 最少还需要的脱敏信息

1. 通知显示的应用名称和标题（余额数值、账号、手机号、邮箱均可遮掉）；它出现在操作系统通知中心，还是 DSH 窗口内的账号菜单上方。
2. 宿主名称、系统、DSH 和插件版本；不需要完整插件列表或配置。若标题明确指向某个第三方插件，再只核对该插件名称/版本。

这些信息可先区分操作系统 Toast、宿主账号卡片和第三方插件通知；无需 API Key、Cookie、Authorization、原始通知响应、HAR 或完整凭据文件。

## 下一步工作包

| 确认的发送方 | 执行范围 | 验收条件 |
| --- | --- | --- |
| 本插件的可复现发送路径 | 先补发送点复现，再增加本插件持久化偏好，只拦截自己的非必要余额通知。 | 开关恢复、关闭后不发送、余额查询和卡片继续正常、重新启用及重启生效。 |
| DSH ui-account-notifications | 在对应版本确认类别/显示偏好契约，再准备宿主侧补丁或上游提案；未经明确授权不跨仓库写入。 | 关闭目标类别，其他账号消息、认证和请求失败提示保持原行为；卸载清理及重新启用可验证。 |
| 第三方插件或系统通知中心 | 核对该发送方已有设置，准备准确操作说明；本插件不添加无效“总开关”。 | 只影响确认的发送方/类别，用户可恢复。 |

现阶段只完成来源检查和可执行分流，尚未实现通知开关，也未确认宿主已提供过滤接口。不要仅凭通知里出现“余额”就拦截本插件的 account 查询。

## 待发回复草稿（未发送）

> 已记录你希望关闭每天弹出的系统余额通知。当前用量插件本身没有系统通知发送路径；为找到正确开关，只需补充通知所属应用及标题，并说明它在系统通知中心还是 DSH 窗口内，以及宿主/系统、DSH 和插件版本。标题或示意图中的余额和账号信息可以遮掉，不用提供凭据、完整配置或网络日志。来源确认后再针对对应发送方准备设置或补丁。
