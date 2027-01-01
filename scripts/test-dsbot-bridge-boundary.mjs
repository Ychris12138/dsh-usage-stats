/** Optional offline loader-boundary check. Neither Electron nor account acceptance. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import vm from 'node:vm';
const [bridgePath, bundlePath, expectedBundleSha256] = process.argv.slice(2);
assert.ok(bridgePath && bundlePath && expectedBundleSha256, 'Pass the pinned DS Bot bridge source, candidate lib/client.js and its independently verified SHA-256');
assert.match(expectedBundleSha256, /^[a-f0-9]{64}$/, 'Candidate SHA-256 must be 64 lowercase hexadecimal characters');
const bridge = readFileSync(bridgePath, 'utf8');
const bundle = readFileSync(bundlePath, 'utf8');
const hash = s => createHash('sha256').update(s).digest('hex');
// Pin each reviewed source version, including its static import boundary.
const bridges = new Map([
 ['9defaf9bdd7d9ce8a28c989885633926f17ea1092ffe386510fbae3f7990992a', { version: '0.4.11', imports: 10 }],
 ['f451dd5f102704f6513b14479a101b18ffe2bcc8e19c33c1dce28eafa5fe59cd', { version: '0.4.14', imports: 9 }],
 ['a22bc7fa5dc6b42a5b2c0b560634f0bdca2ed78c4aa5559d523198bd27b1dcd3', { version: '0.5.0', imports: 10 }],
]);
const bridgeInfo = bridges.get(hash(bridge));
assert.ok(bridgeInfo, 'Unreviewed DS Bot bridge SHA-256');
assert.equal(hash(bundle), expectedBundleSha256, 'Candidate bundle SHA-256 mismatch');
const require = createRequire(import.meta.url);
const React = require('react');
const styles = [], keys = new Map(), intervals = new Set(), listeners = new Map();
const element = () => {
 const attributes = new Map();
 return { dataset: {}, appendChild() {}, setAttribute: (k,v) => attributes.set(k,v), getAttribute: k => attributes.get(k), hasAttribute: k => attributes.has(k), remove() { const i=styles.indexOf(this);if(i>=0)styles.splice(i,1); } };
};
const queryAll = selector => styles.filter(e => selector.includes(':not') ? !e.hasAttribute('data-plugin') : e.hasAttribute('data-plugin'));
const doc = { body: element(), createElement: element, querySelectorAll: queryAll,
 querySelector: selector => selector.includes('data-dsb-dsh-tokens') ? styles.find(e=>e.hasAttribute('data-dsb-dsh-tokens')) ?? null : null,
 head: { append(e) { styles.push(e); }, appendChild(e) { styles.push(e); }, querySelector: selector => doc.querySelector(selector) } };
// Explicit static-import stub, not Cordis service discovery. Accept only the
// four array service names declared by this plugin; fail on a wider surface.
let injectResolutions = 0;
const fixtureInject = { resolve(deps) {
 assert.ok(Array.isArray(deps), 'only this plugin array declaration is stubbed');
 assert.ok(deps.every(name => ['slots','locale','sessions','modelDirectories'].includes(name)));
 injectResolutions++;
 return Object.fromEntries(deps.map(name => [name, { required: true }]));
} };
const sandbox = { React, ReactJsxRuntime: require('react/jsx-runtime'), ReactDom: require('react-dom'), ReactDomClient: require('react-dom/client'),
 bustImportUrl: () => { throw new Error('default script URL loading is outside the stubbed boundary check'); },
 Cordis: { Inject: fixtureInject }, DshClientStore: {}, DshClientUiSlots: {}, OwnPrimitives: {}, noteClientError: (...args) => { throw new Error('bridge swallowed failure: '+String(args[0])); },
 console, document: doc, URL, AbortController, AbortSignal, setTimeout, clearTimeout,
 setInterval(fn) { const token={fn};intervals.add(token);return token; }, clearInterval: token => intervals.delete(token),
 localStorage: { getItem: key=>keys.get(key)??null, setItem:(key,value)=>keys.set(key,String(value)), removeItem:key=>keys.delete(key) },
 addEventListener(name, fn) { listeners.set(name,fn); }, removeEventListener(name,fn) { if(listeners.get(name)===fn)listeners.delete(name); },
};
sandbox.window = sandbox; sandbox.globalThis = sandbox;
const registrations = new Map(), cleanups = [], dictionaries = new Set();
const locale = { register(ns) { dictionaries.add(ns);return ()=>dictionaries.delete(ns); }, bind: ()=>key=>key };
sandbox.getAppLocale = ()=>locale;
const context = vm.createContext(sandbox);
// Static import boundaries are stubbed explicitly; all loader function bodies
// remain unchanged. This is not an installation/build of the DS Bot app.
const imports = bridge.match(/^import .* from .*$/gm) ?? [];
assert.equal(imports.length, bridgeInfo.imports);
vm.runInContext(bridge.replace(/^import .* from .*\n/gm,'').replace(/^export /gm,'')+'\nglobalThis.makeLoader=createDshClientLoader;',context);
let loads = 0;
const loader = sandbox.makeLoader({ targetGlobal:sandbox,
 // Both seeds are explicit stubs: this check does not exercise 0.4.14's
 // bundled seed/chunk loading, metadata stylesheets or real slot runtime.
 seedOverrides:{ '@deepseek-ai/dsh-client-ui-primitives':{}, '@deepseek-ai/dsh-client-ui-slots':{} },
 scriptLoader:async()=>{ loads++;vm.runInContext(bundle,context); },
 fetchImpl:async()=>{ throw new Error('network forbidden in loader-boundary check'); } });
const ctx = { id:'fixture', effect(fn) { const cleanup=fn();if(typeof cleanup==='function')cleanups.push(cleanup);return cleanup; },
 slots:{ inject(name,fn) { const cleanup=fn();if(typeof cleanup==='function')cleanups.push(cleanup); },
 register(options,component) { registrations.set(options.name,{options,component});return ()=>registrations.delete(options.name); } } };
for(let cycle=0;cycle<2;cycle++) {
 const apply = await loader.loadDshClientPlugin({ packageName:'@ychris12138/dsh-usage-stats',url:'/fixture/client.js' });
 apply(ctx);
 for(const name of ['sidebar.footer.action','shell.overlay','main'])assert.ok(registrations.has(name),name);
 assert.equal(dictionaries.size,1);
 const entry=registrations.get('sidebar.footer.action');
 const markup=require('react-dom/server').renderToStaticMarkup(React.createElement(entry.component,{wide:true,t:key=>key}));
 assert.ok(markup.includes('data-usage-stats-badge'), 'the registered real component must render');
 while(cleanups.length)cleanups.pop()();
 loader.invalidate('@ychris12138/dsh-usage-stats');
 assert.equal(registrations.size,0);assert.equal(dictionaries.size,0);assert.equal(intervals.size,0);assert.equal(listeners.size,0);
 assert.equal(styles.filter(e=>e.hasAttribute('data-plugin')).length,0);
 if (bridgeInfo.version === '0.5.0') {
  const effectsBefore = cleanups.length;
  apply(ctx); // An invalidated generation must not mount its old apply function.
  assert.equal(cleanups.length, effectsBefore);
  assert.equal(registrations.size,0);assert.equal(intervals.size,0);assert.equal(listeners.size,0);
 }
}
assert.equal(loads,2);
if (bridgeInfo.version === '0.5.0') assert.ok(injectResolutions >= 2);
console.log(`Pinned DS Bot ${bridgeInfo.version} bridge + actual candidate: load, registration, SSR badge, cleanup and reload passed with stubbed host boundaries; no Electron/account acceptance`);
