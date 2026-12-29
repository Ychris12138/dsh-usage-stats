# TokenRiver workspace 钱包配置准备（#203）

依据 [提供方 2026-12-28 的接口说明与虚构样例](https://github.com/Ychris12138/dsh-usage-stats/issues/203#issuecomment-8141125767) 准备，供审阅。这里没有接入真实账户、访问受保护接口或验证余额权限；合成回归不能替代真实 DSH 验收。v0.3.10 已有声明式查询能力，无需新增专用适配器或自动发现。

## 口径与配置

提供方说明：GET `https://api.tokenriver.cn/user/balance` 单次返回 CNY 元，范围是 Key 所属 workspace 的整个钱包，不是单 Key 用量。`balance` 含可用余额和预授权冻结，透支时可为负数，不能称为“立即可用额度”。`total`/`used` 是累计入账/扣费，不能当成 DSH 当日消费、当前 Key 消费或订阅额度。

仅给 DSH 中已配置且信任的同源 `tokenriver` 路由添加：

```yaml
monitors:
  tokenriver:
    adapter: declarative
    mode: balance
    usageBaseURL: https://api.tokenriver.cn
    request:
      path: /user/balance
      auth:
        type: bearer
        credentialRef: TOKENRIVER_API_KEY
    extract:
      root: ""
      valid: /is_active
      remaining: /balance
      currency: /currency
      currencyValue: CNY
```

`TOKENRIVER_API_KEY` 只是引用名称，需由用户在宿主中自行管理；若现有路由使用不同引用，按实际引用名称修改。不要把值写入配置、Issue 或测试。钱包卡片仍使用 DSH provider 的展示名称；请在 provider 名称或自己的说明中标明“workspace 钱包（含冻结）”，不要把金额理解为立即可消费余额。

刻意不映射 `total` 和 `used`：若映射这两个字段，现有声明式余额逻辑可能在 `balance` 缺失时退回 `max(0, total-used)`，会把缺失数据或透支误解释为零。直接读取 `balance` 可以保留负数，缺失/null/非数值则返回 `invalid-response`。零余额仍是有效数值，不存在无限额度占位。

保持 HTTPS、同源与 DNS/IP 策略，不添加 `allowCrossOrigin`、`allowPrivateNetwork` 或查询参数密钥。若 DSH provider 地址并非该 origin，应先确认路由归属，不能为跑通查询而放宽隔离。

## 合成回归

`scripts/test-accounts.mjs` 新增独立区块，默认 CI 的完整 accounts 套件会执行。覆盖：12.34 元、零、负数、数值字符串、缺字段/null/无效字段、inactive、401/403/429、凭据回显及无凭据不请求；断言单次请求路径和 Bearer 认证，不导入累计消费，也不推算缺失余额。全部 fetch 均为 fixture，不会请求 TokenRiver。

本次没有本地计算环境，未声称本地测试通过；测试结果以此 PR 精确 head 的 CI 为准。

## 费用估算与账单 API 暂不纳入

`/v1/billing/subjects` 和 `/summary` 是不同资源，summary 需额外 `billing_usage:read` 权限，含 UTC 周期、分页和聚合状态，不能用作钱包余额，也不应被自动导入并重复计入 DSH 事件。

不把申请制 3.2 折设为默认价，不把第三方路由套用 DeepSeek 官方价格。提供方给了公开零售、生效日期和峰谷说明，但尚缺历史价目快照及完整调休/跨边界请求归价约定。本次公开 JSON 入口未能由检索工具访问，不能把 Issue 中的价格陈述当作独立核实结果；不改价格表和峰谷实现。

## 最少后续脱敏验证信息（待发，未评论）

1. 实际插件/DSH 版本或提交、route id 与凭据引用名称，不需要值。
2. 普通模型 Key 对余额接口是否有只读权限；仅反馈 HTTP 状态和 account status/reason，不需要金额或账单。
3. 本机可见的请求 origin/path 是否为上述余额接口；不要提供 Cookie、Authorization、完整配置、响应或 HAR。
4. 若要继续价格预设，需可保存的公开价格版本、生效时区、节假日/调休规则、请求跨价格边界时的归价依据，以及历史缺价时的处理。钱包配置通过不代表费用估算已经验收。

本准备不增加默认请求，不修改版本或发布完整性，不合并、关闭 Issue、发布或切换市场。
