# 已验证地址连接超时回退（#191，2026-12-07）

Issue #191 报告 Windows 11 / DSH Desktop 0.2.2-rc.5 / 插件 0.3.9 在 IPv6 到目标站点黑洞、IPv4 可达时持续 unavailable。源码中每次 pinned 连接只有整次请求的 AbortSignal：首地址会耗尽整个 deadline；其 AbortError 不属于连接回退错误。该机制可用确定性传输替身复现，不需要凭据或真实供应商请求。

修订为 TCP/TLS 建立连接阶段设置独立时限：每候选最多 3000ms，且不超过总 timeoutMs 除以已验证候选数；超时销毁该请求，用 ETIMEDOUT 沿已有分支继续下一地址。HTTPS 在 secureConnect 后撤销计时器，HTTP 在 connect 后撤销，复用 socket 和响应也撤销；慢响应继续只受原整体 AbortSignal 约束。整体信号过期后不启动下一地址。

DNS 顺序不变，仍逐个固定到经过策略检查的地址；不重解析、不强制 IPv4、不切 host/区域/凭据、不放宽 TLS 或私网策略。401/429/TLS 证书错误不因此切地址重试。3 秒连接上限是本修订的行为取舍，可能使极慢的单地址网络更早失败，待审阅。

## 验证

- 新的 `npm run test:pinned-connect` 通过公开 queryAccount 路径及实际 pinnedRequest 的超时/清理逻辑，将 Node HTTPS request 边界替换为确定性 socket/response。未使用 requestPinned 绕过新增计时器，也不连接外网。
- 对照未修订源码，第一个 IPv6 黑洞、第二 IPv4 可用场景实际得到 unavailable，断言预期 ok 而失败；修订后成功。另覆盖 IPv4→IPv6、全部挂起受整体期限约束、连接成功后慢响应不回退、401、429、证书错误、私网 DNS 拒绝与秘密不回显。
- 新测试接入 npm test 和 check。check 通过；完整本地 npm test 中新增回归和其之前套件通过，仍在既有 accounts synchronous-pinned-failure 的 spawnSync 子进程 ETIMEDOUT 停止，未称本地全套通过。
- 后续 codearts credits、installer、Ark、Qianwen Token Plan、Qianwen integration、follow-session 与 catalog guard 分别通过。远端 CI 以本 PR 精确 head 为准。

这些是离线复现/回归，不能代表 Windows 中国移动真实 IPv6 线路验收。待发而未发的最少复测说明：安装本修订的精确 SHA 后，记录 DSH/插件版本、opencode-go 脱敏 status/reason、是否出现额度窗口、刷新能否结束；若仍失败，仅说明地址族是否可达与大致等待时长。不需要 Key、Cookie、Authorization、账户/金额、完整配置、凭据文件或 HAR。

## 发布边界

当前 #190 head `29d683e96b8eda931d3fd6a7ec9ed905a7831f40` 不包含本修订，其昨日冻结包仍可复现本问题。请先审阅是否纳入 0.3.10；若纳入，必须整合本修订后重新打包、冻结 SHA-512、安装 smoke 并核对新 head CI，旧 hash 不可沿用。npm 和线上目录本次仍为 0.3.9。这里只准备 Draft，不合并、不关闭 #191、不发布或更新目录。
