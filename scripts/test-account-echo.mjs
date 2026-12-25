// Synthetic credentials, fixture responses and no network or real account access.
import assert from 'node:assert/strict';
import { queryAccount, createAccountService, resolveAccountSpec, validateAccountConfig } from '../lib/accounts.js';
import { jsonExport } from '../lib/export.js';

const key = 'synthetic-echo secret/+?=42';
const credentials = { resolve: async ref => ref === 'TEST_KEY' ? { value: key } : undefined };
const response = body => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
const variants = [key, encodeURIComponent(key), new URLSearchParams({ key }).toString().slice(4), encodeURIComponent(key).replace(/%[A-F0-9]{2}/g, x => x.toLowerCase())];
for (const adapter of ['new-api', 'general', 'sub2api-auth']) {
 const config = validateAccountConfig({ monitors: { relay: { adapter } } });
 const provider = { id: 'relay', baseURL: 'https://relay.example.invalid', apiKeyEnv: 'TEST_KEY' };
 const spec = resolveAccountSpec(provider, config);
 for (const echo of [...variants, 'normal plan']) {
  const calls = [];
  const fetch = async (url, init) => {
   calls.push({ url: String(url), authorization: new Headers(init?.headers).get('authorization') });
   if (String(url).endsWith('/api/status')) return response({ data: { quota_per_unit: 500000, quota_display_type: 'USD' } });
   if (adapter === 'new-api') return response({ code: true, data: { total_available: 500000, name: echo } });
   return response({ balance: 12.5, currency: echo, planName: echo });
  };
  const snapshot = await queryAccount(spec, credentials, { fetch });
  if (echo === 'normal plan') assert.equal(snapshot.status, 'ok');
  else {
   assert.equal(snapshot.status, 'invalid-response', adapter);
   assert.ok(!JSON.stringify(snapshot).includes(echo));
   assert.ok(!JSON.stringify(snapshot).includes(key));
  }
  assert.ok(calls.some(call => call.authorization === `Bearer ${key}`));
 }
 // Repeated rejected snapshots must not poison the cache or export projection.
 const service = createAccountService({ credentials, getProviders: () => [provider], config, deps: {
  fetch: async url => String(url).endsWith('/api/status')
   ? response({ data: { quota_per_unit: 500000, quota_display_type: 'USD' } })
   : response(adapter === 'new-api' ? { code: true, data: { total_available: 500000, name: key } } : { balance: 12.5, currency: key, planName: key })
 } });
 for (let n = 0; n < 2; n++) {
  const snapshot = await service.get('relay', { refresh: n > 0 });
  assert.equal(snapshot.status, 'invalid-response');
  assert.ok(!JSON.stringify(snapshot).includes(key));
  const exported = JSON.stringify(jsonExport({ days: [], sessions: [] }, [snapshot]));
  assert.ok(!exported.includes(key));
 }
}
// The direct Sub2API path can carry provider-controlled window names as well
// as plan names. Neither may expose a sent credential.
{
 const spec = resolveAccountSpec({ id: 'relay', baseURL: 'https://relay.example.invalid', apiKeyEnv: 'TEST_KEY' }, validateAccountConfig({ monitors: { relay: { adapter: 'sub2api' } } }));
 for (const echoedField of ['plan', 'window', null]) {
  const snapshot = await queryAccount(spec, credentials, { fetch: async () => response({
   mode: 'quota_limited', planName: echoedField === 'plan' ? key : 'normal plan',
   quota: { used: 1, limit: 10 }, rate_limits: [{ window: echoedField === 'window' ? key : '5h', used: 1, limit: 10 }]
  }) });
  assert.equal(snapshot.status, echoedField ? 'invalid-response' : 'ok', `Sub2API ${echoedField}`);
  assert.ok(!JSON.stringify(snapshot).includes(key));
 }
}
// Z.ai normalizes upstream plan names before queryAccount sees them. A relay
// echo must not evade the boundary merely because '-' became a space.
{
 const secret = 'zai-cn-secret';
 const spec = resolveAccountSpec({ id: 'zai-coding-cn' }, validateAccountConfig());
 const credentialStore = { resolve: async ref => ref === 'ZAI_API_KEY' ? { value: secret } : undefined };
 for (const value of [secret, 'GLM Coding Pro']) {
  const snapshot = await queryAccount(spec, credentialStore, { fetch: async url =>
   String(url).endsWith('/quota/limit')
    ? response({ data: { limits: [{ type: 'TOKENS_LIMIT', unit: 3, number: 5, percentage: 25 }] } })
    : response({ data: [{ product_name: value }] })
  });
  assert.equal(snapshot.status, value === secret ? 'invalid-response' : 'ok', 'Z.ai normalized plan credential echo');
  assert.ok(!JSON.stringify(snapshot).includes('Zai Cn Secret'));
 }
}
// A management fallback uses a different token; protect both attempts without
// resolving unrelated credentials or falling back after authentication errors.
{
 const fallback = 'synthetic-management-token';
 const config = validateAccountConfig({ monitors: { relay: { adapter: 'new-api', fallbackCredentialRef: 'MANAGEMENT' } } });
 const spec = resolveAccountSpec({ id: 'relay', baseURL: 'https://relay.example.invalid', apiKeyEnv: 'TEST_KEY' }, config);
 for (const echo of [key, fallback]) {
  const snapshot = await queryAccount(spec, { resolve: async ref => ({ value: ref === 'MANAGEMENT' ? fallback : key }) }, {
   fetch: async (url, init) => {
    if (String(url).endsWith('/api/status')) return response({ data: { quota_per_unit: 500000, quota_display_type: 'USD' } });
    if (String(url).endsWith('/api/usage/token/')) return new Response('{}', { status: 404 });
    assert.equal(new Headers(init.headers).get('authorization'), `Bearer ${fallback}`);
    return response({ data: { quota: 500000, group: echo } });
   }
  });
  assert.equal(snapshot.status, 'invalid-response');
  assert.ok(!JSON.stringify(snapshot).includes(echo));
 }
}
console.log('Account echo rejection: raw/encoded plan and currency, clean data, cache/export and fallback tokens passed');
