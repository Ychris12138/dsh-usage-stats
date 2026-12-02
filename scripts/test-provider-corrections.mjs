// Synthetic credentials and local fixtures only; no live account acceptance.
import assert from "node:assert/strict";
import { queryBalance } from "../lib/balance.js";
import { createAccountService, queryAccount, resolveAccountSpec, validateAccountConfig } from "../lib/accounts.js";

const credentials = (values) => ({ resolve: async (ref) => Object.hasOwn(values, ref) ? { value: values[ref] } : undefined });
const response = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const amounts = { available_balance: 65, cash_balance: 50, voucher_balance: 15 };
for (const [baseURL, currency, expected] of [
	["https://api.moonshot.cn/v1", undefined, "CNY"],
	["https://api.moonshot.cn", "", "CNY"],
	["https://API.MOONSHOT.CN:443/v1", "  ", "CNY"],
	["https://api.moonshot.cn", "USD", "USD"],
	["https://api.moonshot.cn", "EUR", "EUR"],
	["https://api.moonshot.ai", undefined, undefined],
	["https://api.moonshot.cn:8443", undefined, undefined],
	["http://api.moonshot.cn", undefined, undefined],
	["https://api.moonshot.cn.example.invalid", undefined, undefined],
	["https://relay.example.invalid/moonshot.cn", undefined, undefined]
]) {
	const calls = [];
	const fetch = async (url) => { calls.push(String(url)); return response({ code: 0, status: true, data: { ...amounts, ...(currency === undefined ? {} : { currency }) } }); };
	const raw = await queryBalance("moonshot", baseURL, "synthetic-balance-key", 500, fetch);
	assert.equal(raw.currency, expected, `Moonshot currency at ${baseURL}`);
	assert.deepEqual([raw.total, raw.toppedUp, raw.granted], [65, 50, 15], "no conversion or rescaling");
	assert.deepEqual(calls, [new URL("/v1/users/me/balance", baseURL).href], "one request, same configured origin");
	const spec = resolveAccountSpec({ id: "moonshotai-cn", baseURL, apiKeyEnv: "EXPLICIT_MOONSHOT" });
	const account = await queryAccount(spec, credentials({ EXPLICIT_MOONSHOT: "synthetic-balance-key" }), { fetch });
	assert.equal(account.status, "ok");
	assert.equal(account.balance.currency, expected ?? "USD", "account normalization preserves the region-specific result");
	assert.equal(account.balance.remaining, 65);
	assert.deepEqual(account.balance.breakdown, { granted: 15, toppedUp: 50 });
}
console.log("Moonshot exact CN host fallback, explicit currency, global/custom isolation and account path ok");

// The parser's current contract uses a nested usage shape; only provide what
// the response fixture actually contains, without inventing a monthly window.
const kimiBody = { limits: [{ limit: 100, remaining: 80 }], usage: { limit: 1000, remaining: 900 } };
for (const test of [
	{ id: "kimi-coding" },
	{ id: "kimi-for-coding", noDefault: true },
	{ id: "kimi-coding", provider: { apiKeyEnv: "PROVIDER_KEY" }, keyRef: "PROVIDER_KEY" },
	{ id: "kimi-coding", provider: { apiKeyEnv: "PROVIDER_KEY" }, monitor: { credentialRef: "MONITOR_KEY" }, keyRef: "MONITOR_KEY" },
	{ id: "kimi-coding", provider: { apiKeyEnv: "ABSENT" }, missing: "ABSENT" },
	{ id: "kimi-coding", monitor: { credentialRef: "ABSENT" }, missing: "ABSENT" },
	{ id: "kimi-coding", keys: {}, missing: "KIMI_CODING_API_KEY" },
	{ id: "custom-kimi", monitor: { adapter: "kimi-token-plan" }, noDefault: true },
	{ id: "kimi-coding", provider: { baseURL: "https://relay.example.invalid" }, noDefault: true },
	{ id: "kimi-coding", monitor: { usageBaseURL: "https://quota.example.invalid/usages" }, noDefault: true },
	{ id: "kimi", noDefault: true },
	{ id: "kimi-coding", status: 401 },
	{ id: "kimi-coding", status: 429 }
]) {
	const provider = { id: test.id, ...test.provider };
	const config = validateAccountConfig(test.monitor ? { monitors: { [test.id]: { adapter: "kimi-token-plan", ...test.monitor } } } : {});
	const keys = test.keys ?? { KIMI_CODING_API_KEY: "synthetic-kimi-key", KIMI_API_KEY: "wrong-legacy-key", PROVIDER_KEY: "synthetic-provider-key", MONITOR_KEY: "synthetic-monitor-key" };
	const expectedRef = test.keyRef ?? test.missing ?? "KIMI_CODING_API_KEY";
	const calls = [];
	const service = createAccountService({ credentials: credentials(keys), getProviders: () => [provider], config,
		deps: { includeLegacyProviders: false, fetch: async (url, init) => {
			calls.push(String(url));
			assert.equal(String(url), "https://api.kimi.com/coding/v1/usages");
			assert.equal(init.headers.authorization, `Bearer ${keys[expectedRef]}`);
			return response(kimiBody, test.status ?? 200);
		} } });
	const view = (await service.providerViews()).find((p) => p.id === test.id);
	assert.equal(view.configured, !test.noDefault && !test.missing, `discovery credential selection: ${JSON.stringify(test)}`);
	const account = await service.get(test.id, { force: true });
	if (test.noDefault || test.missing) {
		assert.equal(account.status, "not-configured");
		assert.equal(calls.length, 0, "missing/explicit/custom keys must never cause a request or key fallback");
		if (test.missing) assert.deepEqual(account.missingCredentials, [test.missing]);
	} else {
		assert.equal(account.status, test.status === 401 ? "unauthorized" : test.status === 429 ? "rate-limited" : "ok");
		assert.equal(calls.length, 1, "authentication and throttling must not rotate keys");
		if (!test.status) assert.equal(account.windows.some((window) => window.kind === "billing"), false, "no fabricated monthly quota");
	}
	assert.ok(!JSON.stringify([view, account]).includes("synthetic-"), "credentials stay out of public snapshots");
}
console.log("Kimi id-only discovery/query, explicit references, custom isolation and HTTP failures ok");

{
	const service = createAccountService({ credentials: credentials({ KIMI_CODING_API_KEY: "synthetic-kimi-key" }),
		getProviders: () => [{ id: "kimi-coding" }], config: validateAccountConfig(),
		deps: { includeLegacyProviders: false, fetch: async () => response({ usages: {
			limit_5h: { used_ratio: 0.2 }, limit_month_total: { used_ratio: 0.65, reset_time: "2027-01-01T00:00:00Z" }
		} }) } });
	const account = await service.get("kimi-coding", { force: true });
	assert.equal(account.status, "ok");
	assert.deepEqual(account.windows.map(({ kind, remainingPercent }) => [kind, remainingPercent]), [["session", 80], ["monthly", 35]]);
	assert.ok(!JSON.stringify(account).includes("synthetic-kimi-key"));
}
console.log("Kimi named monthly total reaches the account snapshot without credential exposure ok");
