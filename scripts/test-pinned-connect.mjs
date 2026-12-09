/** Deterministic transport-boundary tests; no provider network or real credentials. */
import assert from 'node:assert/strict';
import https from 'node:https';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { queryAccount } from '../lib/accounts.js';

const original = https.request;
const ipv6 = { address: '2606:4700:4700::1111', family: 6 };
const ipv4 = { address: '1.1.1.1', family: 4 };
const spec = { id: 'fixture', displayName: 'Fixture', adapter: 'general', mode: 'balance', baseURL: 'https://stats.example.invalid', providerBaseURL: 'https://stats.example.invalid', apiKeyRef: 'fixture', monitor: {} };
const credentials = { resolve: async () => ({ value: 'synthetic-test-key' }) };
async function scenario(modes, expected, addresses = [ipv6, ipv4]) {
 const attempts = [], timers = new Set();
 const keepAlive = setInterval(() => {}, 1000);
 https.request = (url, options, respond) => {
  const req = new EventEmitter(), socket = new EventEmitter();
  let stopped = false;
  const later = (fn, delay = 0) => { const timer = setTimeout(() => { timers.delete(timer); fn(); }, delay); timers.add(timer); };
  req.destroy = (error) => { if (!stopped) { stopped = true; options.signal.removeEventListener('abort', abort); req.emit('error', error); } };
  const abort = () => req.destroy(Object.assign(new Error('aborted'), { name: 'AbortError', code: 'ABORT_ERR' }));
  options.signal.addEventListener('abort', abort, { once: true });
  req.end = () => later(() => {
   req.emit('socket', socket);
   options.lookup(url.hostname, {}, (_error, address, family) => {
    const index = attempts.length; attempts.push({ address, family });
    assert.equal(options.autoSelectFamily, false); assert.equal(options.servername, 'stats.example.invalid');
    const mode = modes[index];
    if (mode === 'hang') return;
    if (mode === 'tls') { req.destroy(Object.assign(new Error('certificate failure'), { code: 'CERT_HAS_EXPIRED' })); return; }
    socket.emit('secureConnect');
    later(() => {
     if (stopped) return;
     const response = new EventEmitter(); response.headers = {}; response.statusCode = mode === '401' ? 401 : mode === '429' ? 429 : 200;
     respond(response); response.emit('data', Buffer.from(JSON.stringify({ balance: 7, currency: 'USD' }))); response.emit('end');
     stopped = true; options.signal.removeEventListener('abort', abort);
    }, mode === 'slow-body' ? 210 : 0);
   });
  });
  return req;
 };
 syncBuiltinESMExports();
 try {
  const result = await queryAccount(spec, credentials, { lookup: async () => addresses, timeoutMs: 360 });
  assert.equal(result.status, expected.status); assert.equal(attempts.length, expected.attempts);
  if (result.status === 'ok') assert.equal(result.balance.remaining, 7);
  if (expected.reason) assert.equal(result.reason, expected.reason);
  assert.deepEqual(attempts, addresses.slice(0, attempts.length));
  assert.ok(!JSON.stringify(result).includes('synthetic-test-key'));
 } finally { clearInterval(keepAlive); for (const timer of timers) clearTimeout(timer); https.request = original; syncBuiltinESMExports(); }
}
await scenario(['hang', 'ok'], { status: 'ok', attempts: 2 });
await scenario(['hang', 'ok'], { status: 'ok', attempts: 2 }, [ipv4, ipv6]);
await scenario(['hang', 'hang'], { status: 'unavailable', attempts: 2 });
await scenario(['slow-body'], { status: 'ok', attempts: 1 });
await scenario(['401'], { status: 'unauthorized', attempts: 1 });
await scenario(['429'], { status: 'rate-limited', attempts: 1 });
await scenario(['tls'], { status: 'unavailable', attempts: 1 });
await scenario([], { status: 'blocked', attempts: 0 }, [{ address: '10.0.0.1', family: 4 }]);
console.log('Pinned connect timeout: IPv6/IPv4 fallback, deadline, slow body, auth/rate limit/TLS and private DNS passed');
