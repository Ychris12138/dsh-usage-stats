# Moonshot 与 Kimi 修订准备：2026-12-02

## 新问题与已有 PR

- [#179](https://github.com/Ychris12138/dsh-usage-stats/issues/179) 与 [#180](https://github.com/Ychris12138/dsh-usage-stats/issues/180) 内容相同，报告 Moonshot 中国区的余额响应不带 currency，金额正确但被显示成 USD。两条 Issue 均未由本轮关闭。
- [#181](https://github.com/Ychris12138/dsh-usage-stats/pull/181) head `96ec94dca946e428fef6437e1ac5116335ef4908` 把所有 Moonshot 响应的缺省币种改为 CNY，会影响全球区和自定义 origin。新增 `test/balance.test.js` 未被仓库的 npm test 命令引用；独立用 Node test 执行，因没有导入 describe/it 而失败。本地已复现，不能以该 PR 的“测试已通过”描述代替验证。其 [CI](https://github.com/Ychris12138/dsh-usage-stats/actions/runs/46635959990) 为 action_required，未执行成功；本轮没有批准或改动 fork workflow。
- [#182](https://github.com/Ychris12138/dsh-usage-stats/issues/182) 报告显式指定 KIMI_CODING_API_KEY 后能显示 5 小时额度，但没有月额度。独立模拟复现当前候选在仅有 kimi-coding route id 时既不把该 key 识别为已配置，也不会发请求。该复现与报告相符，尚不能确认报告者环境的唯一根因。

为避免另建重复修复 PR，本轮直接在已有 Draft #173 的隔离快照上准备修订；没有改动 #181、发送评论、合并或关闭问题。

## 修订边界

Moonshot：仅实际配置 origin 为 `https://api.moonshot.cn` 且响应币种缺失/空白时补 CNY。显式非空币种优先；全球区、相似后缀域名、自定义 relay、HTTP 和非默认端口不获得此 CN 默认值。保持现有金额、余额组成、请求 origin 和请求次数；不做汇率换算，不根据 provider id 跨区发送请求。

Kimi：只对 `kimi-coding` 且没有 provider baseURL / monitor usageBaseURL 的 id-only 场景补默认 `KIMI_CODING_API_KEY`。monitor credentialRef 和 provider apiKeyEnv 仍优先；显式引用缺失时不降级读取另一个 key。自定义路由、endpoint、Moonshot API 和其它别名不借用这个默认值。401 / 429 不轮换 key 或 endpoint。Standalone 订阅收集器的 KIMI_API_KEY 约定不变。

未改 Kimi 窗口解析，不把 5 小时或 weekly 数据当作月额度。月额度仍待明确的上游字段/周期证据。

## 测试与证据

新增 `npm run test:provider-corrections` 已接入默认 npm test 和 check。回归覆盖 CN、global、自定义 origin、显式币种、金额不换算和 account 标准化路径；Kimi discovery/query 一致、显式引用优先、缺 key 不请求、自定义 endpoint 隔离、401/429 单次请求及脱敏。

- 新测试在未修代码上分别复现 Moonshot 币种与 Kimi 配置识别失败。
- PR #181 的无条件 CNY 改法在可丢弃副本中被新增测试捕获。
- 最新本地 check、provider-corrections、balance、subscriptions 通过。完整 npm test 执行到原有 accounts 的 pinned-fetch 子进程时出现已知 `spawnSync ETIMEDOUT`，不能记为本地全套通过。
- accounts 之后的 CodeArts、installer、Ark、千问协议/授权和 follow-session 已独立运行并通过；客户端、服务端等前置套件通过。最终精确 head 的完整 CI 见 PR checks，不沿用 57fda0de 的旧 CI 作为新代码证据。

以上仅使用虚构凭据、离线响应和模拟服务。报告中的真实账户反馈没有被认定为此次候选验收。

## 重新打包与安装

旧候选的 tarball 哈希已失效。此次 `npm pack --ignore-scripts --json`：

- 44 个包内文件逐字节匹配源码，包大小 187295 字节。
- SHA-256：`66ea93682878270bc7097f9f04bb069606269bcfb6f443e54c1b1b37ccc1bc14`。
- integrity：`sha512-XhPrF7BqSPqPR050u5DEuEPyiAKjOc3jbgdfJ/GRG0pqmAiGAHrP6ziRtGWBZvWTefO1gIrDus93PHjHjy6YMA==`。

隔离离线 npm 全新安装及公开 0.3.8 包升级到此候选通过；旧包 SHA-512 按 registry 验证。两条路径均通过模块导入、独立 DSH_HOME 中安装器重复执行、--check，安装器复制的 21 个文件匹配源码，Cordis patch 中仅有一个插件条目。本记录不在 npm files 白名单内，加入后应确认重打包哈希不变。没有启动真实宿主或查询真实账户。

## 最小待发验证内容（未发送）

- Moonshot：精确候选 SHA、插件/DSH 版本、实际 balance origin/path、是否仍有币种标签错配即可；不用提供金额、Key、请求 header 或完整配置。
- Kimi 配置：插件/DSH 版本及 profile、route id，是否有 provider baseURL / apiKeyEnv 或 monitor credentialRef / usageBaseURL（只需有无与引用名称），刷新后的 status/missingCredentials。不要贴任何凭据值。
- Kimi 月额度：仅说明套餐/周期及可见窗口的字段名、周期类型和时长；必要时提供只保留这些字段的脱敏片段，不要完整响应、HAR、Cookie、Authorization 或账号标识。没有字段证据时保持月窗口缺席。

原 #129、DS Bot、多插件布局及真实双插件验收门槛继续保留。12 月 2 日 registry 和线上市场仍为 0.3.8，精确 0.3.9 未发布；本修订不批准合并 catalog、发布 npm 或打 tag。
