# 声明式余额如何处理预留和月限额

有些网关同时返回钱包余额、未完成任务的预留金额和本月剩余额度。要在面板上显示扣除预留后的钱包金额，先确认服务端有没有专门的可用余额字段。以下示例使用 [Kunavo 的余额响应](https://kunavo.com/docs/usage#balance) 来说明这种区别。沿用已有的 `declarative` 适配器即可。

## 配置

假设现有路由 ID 是 `kunavo`。在插件配置的 `monitors` 下使用实际路由 ID，并将 `credentialRef` 指向 DSH 中已有的凭据。密钥可以发起付费请求，保存前请核对主机。不要把密钥直接写进配置示例、测试或工单。

```yaml
monitors:
  kunavo:
    adapter: declarative
    usageBaseURL: https://api.kunavo.com
    mode: balance
    request:
      path: /v1/balance
      auth:
        type: bearer
        credentialRef: KUNAVO_API_KEY
    extract:
      remaining: /available_usd
      currencyValue: USD
```

这里的查询地址是主机根路径加 `/v1/balance`。余额字段在响应顶层，单位已是美元。示例不改变现有模型请求地址或默认账户。

## 用虚构数字核对

以下只列相关字段。钱包有 5 美元，其中 3.52 美元已预留，面板应显示 **1.48 USD**。

```json
{
  "object": "balance",
  "balance_usd": 5,
  "reserved_usd": 3.52,
  "available_usd": 1.48,
  "api_key": { "monthly_limit": null, "group_monthly_limit": null },
  "account": { "monthly_cap": null }
}
```

- `available_usd` 已扣除预留，不能再减一次。选 `balance_usd` 则会把预留部分也显示为可用。
- 不映射 `total` 或 `used`。预留可能释放，不代表累计消费。缺少可用金额时，应保留“无法读数”的结果。明确返回的 0 才是零余额。
- 同一账户的多个密钥可能共用钱包。密钥、组或账户的月限额仍可能阻止一次请求。例如钱包可用 100 美元，而密钥限额是 0。余额面板不能判断这次请求是否获准。

运行 `npm run test:accounts` 可在本地验证这些场景。测试注入虚构响应，不需要账户、DSH 会话或真实调用。
