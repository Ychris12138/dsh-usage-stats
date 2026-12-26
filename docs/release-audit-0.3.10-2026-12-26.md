# 0.3.10 隐私修复后候选独立复核（2026-12-26）

## 本次变化与精确范围

[#200](https://github.com/Ychris12138/dsh-usage-stats/pull/200) 和 [#201](https://github.com/Ychris12138/dsh-usage-stats/pull/201) 已于 12 月 25 日合入 main，当前 main 为 `3bedff621a0eca89e54964d6b83c8aefef969f7b`。#198 已关闭，#199 仍开放。本记录不代替维护者处理 Issue 或批准发布。

[#190](https://github.com/Ychris12138/dsh-usage-stats/pull/190) 仍为 Draft，已集成上述修复并重新冻结候选 `2cbb3f707e8b2e71da0348f25e078cad828ec73c`。12 月 20 日记录的 `3c77018` 及其包完整性值只作历史记录，不能用于当前发布。本文的验证均针对新候选，而非仅检查旧修复分支。

## 凭据回显与标题隐私

- 独立复核了共享 `queryAccount()` 出口：仅收集本次 HTTP 查询实际发送的 Authorization、API key header、Cookie 及其值，包括管理凭据 fallback；检查 plan、balance、windows、quota 后才返回可缓存快照。命中后得到固定 `invalid-response`，不会将匹配内容写入错误说明。声明式 query auth 的原有检查仍保留。
- #200 最终版本增加 `normalizeZaiPlanLabel()` 的同源检查：Z.ai 的连字符/下划线、空白及词首大小写格式化不能让整段凭据回显绕过检查。使用打包后实际 lib 运行原始 `scripts/test-account-echo.mjs`，raw、URI、form、百分号大小写、Z.ai 标签格式化、Sub2API plan/window、cache/export 和 fallback 凭据用例通过；正常套餐名仍可用。
- 这是合成凭据与 fixture 响应测试，不是真实账户验收。部分凭据、任意转换、以及不暴露认证材料的宿主 CLI 不属于此检查保证；不能从测试推导所有信息均无泄漏。
- #201 的文档澄清已随包进入 README/SECURITY：标题会写入缓存及导出，消息生成的标题可能等于完整的短用户消息。未改变标题保存行为，也没有作“完整提示词绝不落盘”的保证。

## 打包与隔离安装

从精确候选源码归档运行两次 `npm pack --ignore-scripts`，两次完整性一致；45 个文件，197858 bytes，包内每个文件均逐字节匹配候选源码。

- SHA-256：`c4987d391ba5cd9b83ec7ce5af8ee2fe98e45ed80ffc2064b01c0c8f050efd3f`。
- SHA-512：`sha512-bVfJlVM7GkCmZPljqB3XgDJpD3378n/mX+hb6DeflMIcW4jaU15BDR1WFL7LtUxorvjKhVAHI3bYQAGuMTM2Gw==`，匹配候选 `.github/release-integrity.json`。
- 从 registry 下载并核验 0.3.9 的 SHA-512，分别完成 `web` / `ds-bot` × 全新安装 / 0.3.9 升级。四种路径均重复新安装器两次并通过 `--check`，安装后的各 15 个 lib 文件与包一致，目标 profile 只有一个 usage-stats patch 入口。升级先用旧安装器建立默认 web profile，再选择目标 profile；不等同于宿主启动或市场安装验收。

## 测试结果与实际限制

- `npm run check` 通过；完整 `npm test` 在既有 accounts 同步 pinned failure 的子进程用例发生 `spawnSync ETIMEDOUT`（`scripts/test-accounts.mjs:2389`，本机 Node 24.24.0）。未删除或修改该断言，不声称本机全套通过；这是 12 月 20 日也记录过的限制。
- 失败前的 bundle/client/overlay/server/export/provider identity/orcarouter/pricing/billing/balance/provider corrections/subscriptions/pinned-connect/echo 套件通过。后续 codearts、install、Ark、Qianwen protocol/integration、follow-session 已单独运行通过。catalog 完整性校验器的合成正反例通过，不能据此证明 npm 新版本存在。
- 为独立核验 #129，从候选原始 accounts 测试中提取未执行到的完整 Z.ai 区块，保留原始断言及 helper，改用打包后的 lib 单独运行：route-id-only、16 项凭据/区域/refresh 矩阵、401 不换账户重试、monitor region、credentialRef、环境 region 覆盖均通过。此定向 fixture 检查不替代失败的完整 accounts 套件。
- 精确候选的 [PR CI 51738567486](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/51738567486) 和 [push CI 51738562220](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/51738562220) 均完成且成功。远端 CI 与本地超时分别记录。

## DS Bot 源码加载边界

候选 client SHA-256 仍为 `4bc759dbf05413c6ffc2fc8079481715c928f058e98b9ae307fdef6c057c1630`。用实际包内 client 在原始 0.4.11 与 0.4.14 bridge 上重跑可选加载边界脚本，装载、注册、真实 React SSR 徽章、两轮清理及重载通过；错误 client hash 和被修改的 bridge 均在装载前拒绝。[0.4.15](https://github.com/Fei-Craft/DS-Bot/releases/tag/v0.4.15) bridge 与 0.4.14 相同，SHA-256 为 `f451dd5f102704f6513b14479a101b18ffe2bcc8e19c33c1dce28eafa5fe59cd`。

静态导入、DOM、宿主服务及 primitives/slots seed 均为显式 stub；未验证默认 seed/chunk、真实 slots、metadata stylesheet、Electron、交互或真实余额。可选脚本不在默认 CI/npm test 内，远端绿色不代表它自动执行过。

## 仍未解除的外部条件

12 月 26 日重新查询 registry：插件 latest 为 0.3.9，精确 0.3.10 不存在；Release 和在线 catalog 仍为 0.3.9。隐私修复进入源码和候选不意味着 npm 用户已获得修复。下一步需审阅当前候选及上述本地限制，由获授权流程发布后，重新下载精确 npm 版本、核验完整性及安装，再考虑市场目录切换；此记录不批准任何发布动作。

| 工作项 | 本次复核结果 | 最少待补的脱敏证据 |
| --- | --- | --- |
| #129 / 已合入的 #130 | 没有新增真实用户反馈；代码及定向合成回归保留凭据优先级、CN/global 隔离和异常处理 | 安装版本/提交对应实际被测 head；已撤除 monitor credentialRef 与 provider apiKeyEnv 覆盖；account status/missingCredentials；实际 quota 请求 origin/path 为 `https://open.bigmodel.cn/api/monitor/usage/quota/limit` |
| #133 | 仍关闭未合并；head `faf8285545092807f37280d563f9028f12050155`。DSH [e018ed8](https://github.com/deepseek-ai/deepseek-harness/commit/e018ed8b99eca2bef24dcd5299146e4e9ab002c4) 没有新增所需搜索 usage 发出契约 | 上游已接受的 web-search usage 事件契约及真实 DSH 发出事件的脱敏记录；其他 request-finish 事件不替代它 |
| 已合入的 #128 | Providers Hub 新版 2.64.261225 的 registry 包已校验 SHA-512，1571 个 UTF-8 文件未发现 `creditBalance` / `supportedProviders` / `creditsBalances`；上游 #9 仍关闭未合并 | 实际包含服务的上游发布版本、服务契约和双插件真实集成记录，保留区域归属及脱敏边界 |
| 历史 #134 | 0.3.6 计划已被后续正式版及当前 0.3.10 候选取代 | 不重新推进旧版本；按当前实际接受范围执行发布门禁 |

上表可作为待发验证请求的内容边界，尚未向任何人发送。只需版本、状态、字段名及 endpoint origin/path，不需要 API Key、Cookie、Authorization、完整凭据文件或 HAR。Windows/中国移动 IPv6（#191）、Ubuntu 原环境（#162）、独立 DS Bot/Electron、更多真实 footer 组合（#176）及有效千问套餐对账仍待实机证据。

本次只准备独立验收记录，不合并、关闭 Issue、发布 npm、打 tag、切换稳定市场或重复催办。
