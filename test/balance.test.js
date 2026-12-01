import assert from "node:assert";
import { queryBalance } from "../lib/balance.js";

describe("Moonshot balance currency default", () => {
	it("defaults to CNY for Chinese Moonshot endpoint", async () => {
		const mockFetch = async (url, options) => ({
			ok: true,
			status: 200,
			json: async () => ({
				code: 0,
				data: {
					available_balance: 65,
					cash_balance: 50,
					voucher_balance: 15
				},
				scode: "0x0",
				status: true
			})
		});

		const result = await queryBalance(
			"moonshot",
			"https://api.moonshot.cn",
			"dummy-key",
			15000,
			mockFetch
		);

		assert.strictEqual(result.currency, "CNY");
		assert.strictEqual(result.total, 65);
		assert.strictEqual(result.granted, 15);
		assert.strictEqual(result.toppedUp, 50);
	});
});