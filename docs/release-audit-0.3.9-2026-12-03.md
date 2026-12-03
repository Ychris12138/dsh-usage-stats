# 0.3.9 发布后独立核验（2026-12-03）

## 发布对象

维护者于 2026-12-02 合并 #173，随后由 #187 更正 README 并重新冻结发布包。本次核验的 main / Release 目标是 `561a006636619b5b424b2e84a2012b1c6ad43ff7`，树为 `97b69e0c1b2ceb963ff02ecdd5009898ac9d88d1`；源码快照的 Git 树与 GitHub 相同。

- npm 精确版本：`@ychris12138/dsh-usage-stats@0.3.9`，registry 发布时间为 2026-12-02T12:10:45.879Z。
- [GitHub Release](https://github.com/Ychris12138/dsh-usage-stats/releases/tag/v0.3.9) 发布时间为 2026-12-02T12:16:30Z。
- npm tarball 与 Release 的 tgz 附件逐字节相同，44 个包内文件逐字节匹配上述源码；包大小 189524 字节。
- SHA-256：`f72e727ef6082c254bdfc6abb8b9d6122344b2bde2023cb6db4b43733219bf42`。
- SHA-512 integrity：`sha512-F8IuMVOjWRPgulZL3cjLHpHkhXbgpGAH73SVlkcYw3GrFx/QZn62J1nc2525z4ce9SIoOB/j1aRF6HhemRmZ4g==`，与源码 `.github/release-integrity.json` 相同。
- [线上市场目录](https://ychris12138.github.io/dsh-usage-stats/v1/plugins.json) 返回精确 0.3.9。Pages 在部署前核验 registry 版本和 integrity；本次没有操作市场或发布。

## 测试与安装

发布提交的 [CI](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/46879450302) 和 [Pages](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/46879286176) 成功。本地 check、catalog integrity 回归、客户端、服务端、provider-corrections、balance、subscriptions 等通过；完整本地 npm test 在原有 accounts 的 pinned-fetch 子进程用例超时，不能记为本地全套通过。其后 CodeArts、installer、Ark、千问及 follow-session 已独立运行通过。

直接使用下载并验证的 npm 发布包，在隔离目录完成离线全新安装和 0.3.8→0.3.9 升级。旧包先对照 registry 校验 SHA-512；两条路径均通过模块导入、独立 DSH_HOME 安装器重复执行和 --check；21 个安装文件匹配发布包，Cordis patch 中仅有一条插件记录。没有加载用户 profile、运行真实账户查询或使用凭据。

本记录及配套 #168 排查文档不在 npm files 白名单中，不修改已发布运行时、包 metadata、catalog 或冻结值；添加后须确认 npm pack 仍产生相同哈希。

## 新证据与边界

| 项目 | 最新可支持的结论 | 仍不支持的结论 |
| --- | --- | --- |
| #179 / #180 / #181 | #181 已更新为按官方 CN origin 补币种，并合并；发布源码保留显式币种及 global/custom 隔离。此前针对旧 head 96ec94dc 的问题不再作为当前 PR 阻塞。 | Moonshot 最终发布包的真实账户复核。 |
| #182 / #184 | 已兼容官方 Kimi Code 客户端明确命名的 limit_5h、limit_7d 和 limit_month_total；月总额标注会员共享，不把 limit_month_code 当独立额度。缺字段不造月额度。 | 普通 API Key 一定返回会员月额度、真实套餐/账单对账。 |
| #140 | [维护者脱敏说明](https://github.com/Ychris12138/dsh-usage-stats/issues/140#issuecomment-7345277599) 记录 0.3.9 在 macOS Desktop 0.2.2-rc.3 的真实 Go 个人订阅显示与刷新成功，issue 已关闭。 | 已逐窗与 Console 对账或覆盖其他账户权限。 |
| #74 | 实验 CLI 适配器的实现需求已由维护者关闭。 | 真实 Ark 个人订阅已验收；评论明确仍未完成。 |
| #174 / #185 | 有隔离 DS Bot / Web 的遮挡复现、body portal 修复及点击验证；维护者另记录 macOS Desktop 的 DeepSeek Account 余额验证。 | 报告者 Windows DS Bot Desktop、其账户与所有主题已通过。 |
| #176 / #186 | 有 Web + dsh-chat-import 双入口展开/折叠、点击、动态隐藏恢复证据；不写 host flex-wrap。 | RTL、不同对齐、三个以上入口及所有卸载顺序已覆盖。 |
| #178 / #183 | 可选导航页已实现；有隔离 Web 和维护者 macOS Desktop 的入口/切换说明。 | 所有窄屏、主题和插件组合均通过。 |
| #168 | 用户明确希望关闭每天弹出的系统余额通知，见配套排查记录。 | 本插件已定位该通知来源或存在可用的关闭开关。 |

#129 仍无新的精确版本、移除覆盖和实际 CN quota origin/path 的验收证据；历史关闭不补齐这些条件。#162 报告者原环境仍待验证。#133 已关闭未合并；上游 DSH 仍为 841f76d3，未出现此前缺失的响应 usage 契约。Providers Hub 2.43.261203 发布包完整性通过，1403 个 UTF-8 文件中未找到 creditBalance/supportedProviders/creditsBalances 标识，也没有新的真实双插件验收。

本轮不合并、不关闭 Issue、不发布 npm、不打 tag，也不切换市场稳定版。
