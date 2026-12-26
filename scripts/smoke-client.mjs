// Smoke-test the hand-written client bundle outside the browser:
// 1. feed it to a fake __ModuleLoader__ (captures the factory)
// 2. run the factory with a fake require (real react, stubbed primitives)
// 3. render <UsageStatsPanel wide t> with react-dom/server
// 4. run apply(ctx) against a stub client context
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// Clean clones resolve declared devDependencies locally. An explicit override
// remains useful for checking against the exact modules bundled with dsh.
const require = process.env.SMOKE_NODE_MODULES === void 0
	? createRequire(import.meta.url)
	: createRequire(join(process.env.SMOKE_NODE_MODULES, "_anchor.js"));
const react = require("react");
const jsxRuntime = require("react/jsx-runtime");
const { renderToStaticMarkup } = require("react-dom/server");
const TestRenderer = require("react-test-renderer");
const { act } = TestRenderer;

// Fake primitives: every named export is a no-op component (returns its props as children is not needed).
const Stub = () => null;
const PassThrough = ({ children }) => children;
/** Distinguishable icon stub, so a render can prove the harness glyph was used. */
const IconStub = () => react.createElement("span", { "data-icon-stub": "" });
// The real package exports a fixed surface, so an unknown name is `undefined`
// rather than a stub. Mirroring that is what catches a primitive the host
// renamed or dropped: 0.1.7 moved the icon size out of the export name
// (`IconCloseOutline16` → `IconCloseOutlineRegular`) and removed several glyphs.
const legacyIcons = {
	IconChevronLeftOutline14: IconStub,
	IconChevronRightOutline14: IconStub,
	IconCloseOutline16: IconStub,
	IconDataOutline16: IconStub,
	IconRefreshOutline14: IconStub
};
const currentIcons = {
	IconChevronLeftOutlineRegular: IconStub,
	IconChevronRightOutlineRegular: IconStub,
	IconCloseOutlineRegular: IconStub,
	IconDataOutlineRegular: IconStub,
	IconRefreshOutlineRegular: IconStub
};
const primitivesSurface = (icons) => new Proxy({ ...icons, Tooltip: PassThrough }, {
	get: (target, key) => (typeof key === "string" && key in target ? target[key] : undefined)
});
const primitives = primitivesSurface(legacyIcons);

let captured = null;
const storedValues = new Map();
const storedWrites = [];
const localStorage = {
	getItem: (key) => storedValues.get(key) ?? null,
	setItem: (key, value) => {
		storedValues.set(key, String(value));
		storedWrites.push([key, String(value)]);
	},
	removeItem: (key) => { storedValues.delete(key); }
};
globalThis.window = { __ModuleLoader__: { load: (entry) => { captured = entry; } }, localStorage };
globalThis.document = { body: {}, querySelector: () => null, createElement: () => ({ dataset: {}, appendChild: () => {} }), head: { appendChild: () => {} } };

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "client.js"), "utf8");
if (!source.includes("/api/usage-stats/account")) throw new Error("client must use the unified account endpoint");
if (source.includes('fetchJson("/api/usage-stats/subscriptions")')) throw new Error("client must not bulk-fetch every subscription provider");
if (/host\.style\.flexDirection\s*=\s*["']column["']/.test(source)) throw new Error("client must not change the shared footer host flex direction (#82)");
if (/host\.style\.flexWrap\s*=/.test(source)) throw new Error("client must not change shared footer host wrapping (#176)");
if (!source.includes('document.addEventListener("pointerdown"')) throw new Error("open panel must listen for outside pointerdown");
if (!source.includes('event.key === "Escape"')) throw new Error("open panel must dismiss on Escape");
if (!source.includes("ref: panelRef")) throw new Error("portaled panel must expose a ref for outside-click detection");
// Badge layout regression: the collapsed badge must keep the 「用量/余额」label,
// render the account value as a separate middle element, and keep today's token
// count on the right — the label must never be replaced by the amount.
if (!source.includes('translate("panel.badge")')) throw new Error("badge must keep the label text");
if (!source.includes("badgeAmountText !== null &&")) throw new Error("badge amount must be a separate middle element");
if (!source.includes("S.badgeAmount")) throw new Error("badge amount element is missing its class");
if (!source.includes("badgeCount !== null && react_jsx_runtime.jsx(TokenCount, { className: S.badgeCount")) throw new Error("badge must keep the today token count on the right");
if (source.includes("data-orcarouter-integration") || source.includes("OrcaRouterIntegrationCard")) throw new Error("OrcaRouter must stay a compact provider choice, not a standalone panel card");
for (const forbidden of [
	"conversation.input",
	"CurrentSessionInline",
	"CurrentSessionPill",
	"data-current-session-inline",
	"data-current-session-pill",
	"usg_sessionInline",
	"usg_sessionPill",
	"usageStatsPanelOpeners",
	"subscribeUsageStatsPanel",
	"requestUsageStatsPanel",
	"loadSessionPillSnapshot",
	"sessionPillViewOf"
]) {
	if (source.includes(forbidden)) throw new Error(`composer UI/runtime must be absent from the client bundle: ${forbidden}`);
}
const dayTokensRule = /\.usg_dayTokens\{([^}]*)\}/.exec(source)?.[1] ?? "";
if (!dayTokensRule.includes("min-width:84px")) throw new Error("Last 14 days token column must retain an 84px minimum width (#75)");
if (!dayTokensRule.includes("text-align:right")) throw new Error("Last 14 days token column must be right aligned (#75)");
if (!dayTokensRule.includes("flex:none") || !dayTokensRule.includes("font-variant-numeric:tabular-nums")) throw new Error("Last 14 days token alignment must preserve the existing flex and numeric typography");
if (/(?:^|;)width:84px(?:;|$)/.test(dayTokensRule)) throw new Error("Last 14 days token column must use min-width rather than a fixed width in narrow layouts");
const dayDateRule = /\.usg_dayDate\{([^}]*)\}/.exec(source)?.[1] ?? "";
if (!dayDateRule.includes("flex:0 1 104px") || !dayDateRule.includes("min-width:0") || !dayDateRule.includes("overflow:hidden")) throw new Error("the date column must shrink before the aligned token column can overflow a narrow panel");
// The expanded action preserves the existing Settings row box (#108) while
// using the community guidance for its inner gap and inset. The collapsed
// action stays 36px with a rounded-square shape. Layout is verified separately.
const badgeRule = /\.usg_badge\{([^}]*)\}/.exec(source)?.[1] ?? "";
const layerRule = /\.usg_layer\{([^}]*)\}/.exec(source)?.[1] ?? "";
const railBadgeRule = /\.usg_layer\.usg_rail \.usg_badge\{([^}]*)\}/.exec(source)?.[1] ?? "";
if (!badgeRule.includes("height:42px") || !badgeRule.includes("padding:0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px))") || !badgeRule.includes("border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent") || !badgeRule.includes("background-clip:padding-box") || !badgeRule.includes("gap:var(--dsh-sidebar-label-gap,6px)")) throw new Error("the expanded action must keep its 42px height and use the community inset and gap");
if (!layerRule.includes("width:calc(100% + 4px)") || !layerRule.includes("margin:4px -2px")) throw new Error("the sidebar action row must mirror the Settings row box (width calc(100% + 4px) with margin 4px -2px), never a one-sided top margin");
if (!badgeRule.includes("box-sizing:border-box")) throw new Error("the sidebar action must size its padding inside the row box, like the Settings key");
if (!railBadgeRule.includes("height:36px") || !railBadgeRule.includes("border-radius:var(--dsw-radius-md,12px)") || !railBadgeRule.includes("border-inline:0")) throw new Error("the collapsed sidebar action must remain 36px with rounded-square geometry");
const railStackRule = /\.usg_layer\.usg_rail\.usg_railStack\{([^}]*)\}/.exec(source)?.[1] ?? "";
const railStackBadgeRule = /\.usg_railStack \.usg_badge\{([^}]*)\}/.exec(source)?.[1] ?? "";
if (!railStackRule.includes("pointer-events:none") || !railStackBadgeRule.includes("pointer-events:auto")) throw new Error("the stacked rail's empty region must not block the neighboring action");
// Keyboard focus must be visible on the action and on the panel's controls.
const focusRule = new RegExp("\\.usg_badge:focus-visible[^{]*\\{([^}]*)\\}").exec(source)?.[1] ?? "";
if (!focusRule.includes("2px solid var(--dsw-alias-brand-primary)")) throw new Error("the sidebar action needs the host brand focus outline");
// Hover uses the same translucent token as the Settings key; the opaque
// `-hover-solid` fill is the shell's surface variant, not a row hover.
const badgeHoverRule = /\.usg_badge:hover\{([^}]*)\}/.exec(source)?.[1] ?? "";
if (!badgeHoverRule.includes("background:var(--dsw-alias-interactive-bg-hover)") || !badgeHoverRule.includes("background-clip:padding-box")) throw new Error("the sidebar action hover must retain the host token and inset");
const badgeActiveRule = /\.usg_badge\[data-active\]\{([^}]*)\}/.exec(source)?.[1] ?? "";
if (!badgeActiveRule.includes("background-clip:padding-box")) throw new Error("the active sidebar action must retain the inset");
// Panel surface: the official elevated-menu recipe. The blur token is absent
// before 0.1.7, where the declaration drops out and the opaque menu colour
// remains — that fallback is why no version check is needed.
const panelRule = /\.usg_panel\{([^}]*)\}/.exec(source)?.[1] ?? "";
const headerRule = /\.usg_header\{([^}]*)\}/.exec(source)?.[1] ?? "";
if (!panelRule.includes("background:var(--dsw-specific-menu,var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-base)))")) throw new Error("the panel must use the official menu surface colour");
if (!panelRule.includes("backdrop-filter:var(--dsw-menu-backdrop-filter)")) throw new Error("the panel must pair the translucent menu surface with the official backdrop blur");
if (!panelRule.includes("box-shadow:var(--dsw-elevation-prominent,var(--dsw-shadow-lv2))")) throw new Error("the panel must take the official prominent elevation with the legacy shadow as fallback");
if (panelRule.includes("border:1px solid")) throw new Error("the official menu surface draws its hairline through the elevation stroke, not a 1px border");
if (headerRule.includes("background:")) throw new Error("the panel header must stay transparent so the glass surface is continuous");
// A control on the translucent panel takes the shell's glass-menu pattern
// (transparent fill + hairline ring + shared hover fill); only the native popup
// list stays opaque, because it draws over the page.
const selectRule = /\.usg_providerSelect\{([^}]*)\}/.exec(source)?.[1] ?? "";
const selectHoverRule = /\.usg_providerSelect:hover\{([^}]*)\}/.exec(source)?.[1] ?? "";
const selectOptionRule = /\.usg_providerSelect option\{([^}]*)\}/.exec(source)?.[1] ?? "";
if (!selectRule.includes("background:transparent")) throw new Error("a control on the translucent panel must not paint an opaque fill");
if (!selectRule.includes("border:0.5px solid var(--dsw-alias-border-l3")) throw new Error("the provider select must take the shell hairline ring");
if (!selectHoverRule.includes("background:var(--dsw-alias-interactive-bg-hover)")) throw new Error("the provider select hover must use the shared interactive fill");
if (!selectOptionRule.includes("background:var(--dsw-alias-bg-layer-3")) throw new Error("the native option list must stay opaque over the page");
for (const selector of [".usg_iconButton:focus-visible", ".usg_navButton:focus-visible", ".usg_cell:focus-visible", ".usg_day:focus-visible"]) {
	if (!source.includes(selector)) throw new Error(`panel control ${selector} must join the focus outline rule`);
}
new Function(source)(); // executes the window.__ModuleLoader__.load call

if (captured === null) throw new Error("loader did not capture the bundle");
const packageName = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8")).name;
if (captured.id !== packageName) throw new Error(`unexpected id ${captured.id}; expected package name ${packageName}`);
if (!source.includes(`tag.dataset.plugin = "${packageName}"`)) throw new Error(`style ownership id must match package name ${packageName}`);

const exports_ = captured.factory((spec) => {
	if (spec === "react") return react;
	if (spec === "react/jsx-runtime") return jsxRuntime;
	// react-dom/server cannot render portals; the panel portals to document.body
	// only for theme-token scoping, so the smoke harness inlines it instead.
	if (spec === "react-dom") return { createPortal: (node) => node };
	if (spec === "@deepseek-ai/dsh-client-ui-primitives") return primitives;
	throw new Error(`unexpected require: ${spec}`);
});

if (typeof exports_.apply !== "function") throw new Error("missing apply export");

const { measureFooterLane } = exports_;
assert.equal(typeof measureFooterLane, "function");
const originalGetComputedStyle = window.getComputedStyle;
window.getComputedStyle = (node) => node.computedStyle;
function node(style, children = [], visible = true) {
  const result = { computedStyle: { display: "block", visibility: "visible", position: "static", ...style }, children,
    getClientRects: () => visible ? [{}] : [], contains(target) { return this === target || this.children.some((child) => child.contains(target)); } };
  for (const child of children) child.parentElement = result;
  return result;
}
const own = node({});
const sibling = node({});
const slotA = node({ display: "contents" }, [own]);
const slotB = node({ display: "contents" }, [sibling]);
const rowHost = node({ display: "flex", flexDirection: "row", flexWrap: "nowrap", direction: "ltr", alignItems: "normal" }, [slotA, slotB]);
rowHost.clientWidth = 244;
assert.deepEqual(measureFooterLane(own), { row: rowHost, form: "label", shared: true, count: 2, canStack: true });
rowHost.computedStyle.alignItems = "center";
assert.equal(measureFooterLane(own).canStack, false, "unknown cross-axis alignment must not use the rail stacking fallback");
rowHost.computedStyle.alignItems = "normal";
rowHost.computedStyle.direction = "rtl";
assert.equal(measureFooterLane(own).canStack, false, "RTL rails need a separately verified stacking layout");
rowHost.computedStyle.direction = "ltr";
rowHost.clientWidth = 243;
assert.equal(measureFooterLane(own).form, "icon", "two labels need 244px");
const third = node({});
third.parentElement = rowHost;
rowHost.children.push(third);
rowHost.clientWidth = 900;
assert.equal(measureFooterLane(own).form, "icon", "three entries use icon form even on a wide lane");
assert.equal(measureFooterLane(own).count, 3, "collapsed rail must distinguish two entries from three");
third.computedStyle.display = "none";
assert.equal(measureFooterLane(own).form, "label", "hidden entries do not consume capacity");
rowHost.computedStyle.flexWrap = "wrap";
assert.equal(measureFooterLane(own).shared, false, "an already wrapped lane keeps full-width entries");
assert.equal(measureFooterLane(own).count, 1, "wrapped or vertical lanes must not use the two-entry rail fallback");
rowHost.computedStyle.flexWrap = "nowrap";
rowHost.computedStyle.flexDirection = "column";
assert.equal(measureFooterLane(own).form, "label", "vertical lanes retain labels");
assert.equal(rowHost.style, undefined, "measurement must never mutate host styles");
window.getComputedStyle = originalGetComputedStyle;
console.log("shared footer lane capacity policy ok");

const {
	ORCAROUTER_ADD_SENTINEL,
	SELECTED_PROVIDER_STORAGE_KEY,
	authoritativeProviderList,
	readSelectedProvider,
	reconcileSelectedProvider,
	writeSelectedProvider
} = exports_;
assert.equal(ORCAROUTER_ADD_SENTINEL, "__add_orcarouter__");
assert.equal(SELECTED_PROVIDER_STORAGE_KEY, "@ychris12138/dsh-usage-stats:selected-provider:v1");
assert.equal(authoritativeProviderList({ ok: false, providers: [] }), null, "a transient provider error must not become an authoritative empty list");
assert.equal(authoritativeProviderList(null), null);
writeSelectedProvider("opencode-go", localStorage);
assert.equal(readSelectedProvider(localStorage), "opencode-go");
const providerChoicesForStorage = [
	{ id: "deepseek-account", configured: true },
	{ id: "deepseek-official", configured: true },
	{ id: "opencode-go", configured: true }
];
assert.deepEqual(authoritativeProviderList({ ok: true, providers: providerChoicesForStorage }), providerChoicesForStorage);
assert.equal(reconcileSelectedProvider("opencode-go", providerChoicesForStorage, localStorage), "opencode-go", "a valid persisted provider must be restored");
assert.equal(reconcileSelectedProvider("opencode-go", [], localStorage), "opencode-go", "an empty/transient provider list must not erase the current selection");
assert.equal(readSelectedProvider(localStorage), "opencode-go", "a transient empty provider list must not clear persisted selection");
writeSelectedProvider("removed-provider", localStorage);
assert.equal(reconcileSelectedProvider("removed-provider", providerChoicesForStorage, localStorage), "deepseek-account", "a removed provider must prefer the signed-in DeepSeek Account route");
assert.equal(readSelectedProvider(localStorage), null, "a removed provider must be cleared from storage");
writeSelectedProvider("deepseek-official", localStorage);
const sentinelWriteStart = storedWrites.length;
writeSelectedProvider(ORCAROUTER_ADD_SENTINEL, localStorage);
assert.equal(readSelectedProvider(localStorage), "deepseek-official", "the synthetic action must not replace or clear the persisted provider");
assert.equal(storedWrites.slice(sentinelWriteStart).some(([, value]) => value === ORCAROUTER_ADD_SENTINEL), false, "the synthetic action sentinel must never reach localStorage");
storedValues.set(SELECTED_PROVIDER_STORAGE_KEY, ORCAROUTER_ADD_SENTINEL);
assert.equal(readSelectedProvider(localStorage), null, "a legacy/corrupt synthetic sentinel must be removed when read");
writeSelectedProvider("bad\0provider", localStorage);
assert.equal(readSelectedProvider(localStorage), null, "malformed provider ids must not be persisted");
const deniedStorage = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); }, removeItem: () => { throw new Error("denied"); } };
assert.equal(readSelectedProvider(deniedStorage), null);
writeSelectedProvider("deepseek-official", deniedStorage);
console.log("provider persistence policy ok");

const { shouldDismissPanel, safeDiagnosticReason } = exports_;
const panelNode = { contains: (target) => target === "panel-child" };
const layerNode = { contains: (target) => target === "badge-child" };
if (shouldDismissPanel([panelNode], "panel-child", layerNode, panelNode)) throw new Error("panel click must stay open");
if (shouldDismissPanel([layerNode], "badge-child", layerNode, panelNode)) throw new Error("badge click must stay inside");
if (!shouldDismissPanel([], "page-content", layerNode, panelNode)) throw new Error("outside click must dismiss");
if (!shouldDismissPanel([], "page-content", null, null)) throw new Error("missing refs must fail safe as outside");
if (safeDiagnosticReason("all-addresses-unreachable") !== "all-addresses-unreachable") throw new Error("safe reason should pass");
if (safeDiagnosticReason("Authorization: Bearer secret") !== null) throw new Error("secret-like reason must be rejected");
if (safeDiagnosticReason("x".repeat(161)) !== null) throw new Error("oversized reason must be rejected");
console.log("panel dismissal and diagnostic guards ok");

// Render the panel (closed state) to static markup.
const { UsageStatsPanel } = exports_;
const markup = renderToStaticMarkup(react.createElement(UsageStatsPanel, { wide: true, t: (key) => key }));
if (!markup.includes("用量/余额") && !markup.includes("panel.badge")) throw new Error("badge label missing from markup");
const railMarkup = renderToStaticMarkup(react.createElement(UsageStatsPanel, { wide: false, t: (key) => key }));
if (!railMarkup.includes("usg_rail") || !railMarkup.includes("data-usage-stats-badge")) throw new Error("collapsed rail must retain the sidebar Usage Stats action");
assert.ok(railMarkup.includes("usg_collapsedRail"));
assert.ok(!markup.includes("usg_collapsedRail"), "a wide sidebar must not activate the collapsed rail layout");
assert.ok(!renderToStaticMarkup(react.createElement(UsageStatsPanel, { wide: false, floating: true, t: key => key })).includes("usg_collapsedRail"));
assert.ok(!markup.includes("usg_dsbot"), "ordinary DSH must retain its own appearance");
window.dshBot = { registerTheme() {} };
window.getComputedStyle = () => ({ getPropertyValue: () => "#123456" });
const dsBotMarkup = renderToStaticMarkup(react.createElement(UsageStatsPanel, { wide: false, floating: true, t: (key) => key }));
assert.ok(dsBotMarkup.includes("usg_dsbot"), "the documented DS Bot theme registry enables the scoped appearance");
window.getComputedStyle = () => ({ getPropertyValue: () => "" });
assert.ok(!renderToStaticMarkup(react.createElement(UsageStatsPanel, { wide: false, t: (key) => key })).includes("usg_dsbot"), "missing theme tokens must leave the DSH appearance intact");
delete window.getComputedStyle;
delete window.dshBot;
// Standalone DS Bot exposes primitive components without their SVG sprites.
// Its mode is independent of the theme registry used by the DSH plugin.
{
	const previousQuery = document.querySelector;
	let surface = "bot";
	try {
		document.querySelector = (selector) => selector === "style[data-dsb-dsh-tokens]" ? {}
			: selector === ".dsb-frame[data-surface]" ? { getAttribute: () => surface } : null;
		const standalone = captured.factory((name) => ({
			react, "react/jsx-runtime": jsxRuntime, "react-dom": { createPortal: node => node },
			"@deepseek-ai/dsh-client-ui-primitives": primitivesSurface(currentIcons)
		})[name]);
		const render = () => renderToStaticMarkup(react.createElement(standalone.UsageStatsPanel, { wide: false, t: key => key }));
		assert.match(render(), /usg_dsbot/);
		assert.match(render(), /<svg[^>]*>\s*<path/);
		assert.doesNotMatch(render(), /data-icon-stub/);
		surface = "agent";
		assert.doesNotMatch(render(), /usg_dsbot|usg_floating/);
		assert.match(render(), /<svg[^>]*>\s*<path/);
	} finally {
		document.querySelector = previousQuery;
	}
}
console.log("sidebar render ok, wide/rail markup:", markup.length, railMarkup.length);

// The same panel against the other supported primitive surfaces: the 0.1.7 icon
// spelling must resolve, and a host that exports no icon at all must still render
// through the inline fallback instead of throwing the sidebar action away.
const renderBadgeWith = (surface) => {
	const surfaceExports = captured.factory((spec) => {
		if (spec === "react") return react;
		if (spec === "react/jsx-runtime") return jsxRuntime;
		if (spec === "react-dom") return { createPortal: (node) => node };
		if (spec === "@deepseek-ai/dsh-client-ui-primitives") return surface;
		throw new Error(`unexpected require: ${spec}`);
	});
	return renderToStaticMarkup(react.createElement(surfaceExports.UsageStatsPanel, { wide: false, t: (key) => key }));
};
if (!markup.includes("data-icon-stub")) throw new Error("the legacy icon exports must be used when the host provides them");
const currentMarkup = renderBadgeWith(primitivesSurface(currentIcons));
if (!currentMarkup.includes("data-usage-stats-badge")) throw new Error("the panel must render against the 0.1.7 icon set");
if (!currentMarkup.includes("data-icon-stub")) throw new Error("the 0.1.7 icon exports must be used when the host provides them");
const bareMarkup = renderBadgeWith(primitivesSurface({}));
if (!bareMarkup.includes("data-usage-stats-badge")) throw new Error("the panel must render when the host exports no icon");
if (bareMarkup.includes("data-icon-stub") || !bareMarkup.includes("<svg")) throw new Error("a missing icon must fall back to the inline glyph");
console.log("icon surface compatibility ok (legacy, 0.1.7, none)");

// Apply against a stub client context.
const registrations = [];
const registeredEntries = [];
const optionalFollowDependencies = [];
const ctx = {
	effect: () => {},
	locale: { register: (ns, dict) => { if (ns !== "usageStats") throw new Error(`unexpected ns ${ns}`); if (!dict.zh || !dict.en) throw new Error("missing dictionaries"); } },
	inject: (services) => { optionalFollowDependencies.push(services); },
	slots: {
		inject: (slot, fn) => { registrations.push([slot, fn]); return () => {}; },
		register: (options, component) => { const entry = { options, component }; registeredEntries.push(entry); return () => { entry.disposed = true; }; }
	}
};
exports_.apply(ctx);
assert.deepEqual(optionalFollowDependencies, [["sessions", "modelDirectories"]], "only optional follow dependencies may be requested");
if (registrations.length !== 4) throw new Error(`expected sidebar, overlay and optional navigation slots, got ${registrations.length}`);
const registrationBySlot = new Map(registrations);
for (const name of ["sidebar.footer.action", "shell.overlay", "main", "sidebar.panellist"]) if (!registrationBySlot.has(name)) throw new Error(`${name} slot injection missing`);
const registrationDisposers = [];
for (const registerFn of registrationBySlot.values()) {
	const disposer = registerFn();
	if (typeof disposer !== "function") throw new Error("slot registration must return a disposer");
	registrationDisposers.push(disposer);
}
const sidebarEntry = registeredEntries.find((entry) => entry.options.name === "sidebar.footer.action");
if (sidebarEntry?.options.id !== "usage-stats" || typeof sidebarEntry.component !== "function") throw new Error("sidebar action registration missing");
assert.ok(registeredEntries.some((entry) => entry.options.name === "main" && entry.options.key === "usage-stats"));
assert.equal(registeredEntries.some((entry) => entry.options.name === "sidebar.panellist"), false, "navigation starts opt-in");
exports_.setNavigationEntry(true);
const navEntry = registeredEntries.find((entry) => entry.options.name === "sidebar.panellist");
assert.equal(navEntry?.options.id, "usage-stats", "navigation id must address the main key");
exports_.setNavigationEntry(false);
assert.equal(navEntry.disposed, true, "disabling navigation removes its row");
storedValues.delete("@ychris12138/dsh-usage-stats:navigation-entry:v1");
for (const dispose of registrationDisposers.reverse()) dispose();
console.log("apply ok, sidebar, overlay and optional navigation slots:", [...registrationBySlot.keys()].join(", "));

// Render the month heatmap with synthetic per-day data (calendar grid + colors).
const { MonthHeatmap, DayDetail, buildMonthHeatmap } = exports_;
const dayMap = new Map();
const now = new Date();
for (let i = 0; i < 40; i += 1) {
	const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
	const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
	dayMap.set(key, { tokens: 1000 + i * 137, cacheHitRate: i % 3 === 0 ? null : 90.5 });
}
const heat = buildMonthHeatmap(dayMap, now.getFullYear(), now.getMonth());
if (heat.weeks.length < 4 || heat.weeks.length > 6) throw new Error(`unexpected week count ${heat.weeks.length}`);
for (const week of heat.weeks) if (week.length !== 7) throw new Error("week must have 7 slots");
const heatMarkup = renderToStaticMarkup(react.createElement(MonthHeatmap, {
	heat,
	translate: (key) => key,
	selectedKey: null,
	onSelect: () => {}
}));
if (heatMarkup.length < 500) throw new Error("heatmap markup too small");
if (!heatMarkup.includes("tokens")) throw new Error("heatmap cells missing tooltips");
console.log("month heatmap render ok, markup length:", heatMarkup.length, "| weeks:", heat.weeks.length);

// Sqrt rgba scale: monotonic in tokens — more usage → deeper blue (higher alpha).
const { cellColor } = exports_;
const levelOf = (tokens, max) => {
	const style = cellColor(tokens, max);
	if (style.background === "var(--usg-cellEmpty)") return 0;
	return Number(style.background.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/)[4]);
};
const levelMap = new Map();
const lkeys = [];
for (let i = 1; i <= 4; i += 1) {
	const d = new Date(now.getFullYear(), now.getMonth(), i);
	const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
	levelMap.set(key, { tokens: [1000, 100000, 10000000, 40000000][i - 1], cacheHitRate: 90 });
	lkeys.push(key);
}
const levelHeat = buildMonthHeatmap(levelMap, now.getFullYear(), now.getMonth());
const levels = lkeys.map((key) => levelOf(levelHeat.weeks.flat().find((c) => c !== null && c.key === key).tokens, levelHeat.max));
if (levels[3] !== 1) throw new Error(`max day must be alpha 1 (deep blue), got ${levels[3]}`);
for (let i = 1; i < 4; i += 1) if (levels[i] < levels[i - 1]) throw new Error(`levels not monotonic: ${JSON.stringify(levels)}`);
if (levelOf(0, levelHeat.max) !== 0) throw new Error("zero tokens must be level 0");
if (!cellColor(1000, levelHeat.max).background.startsWith("rgba(")) throw new Error("background must be plain rgba (no color-mix)");
console.log("rgba sqrt scale monotonic ok:", JSON.stringify(levels.map((a) => a.toFixed(3))));

// Regression: the panel parses `YYYY-MM` (1-based) from viewMonth; emulate it
// and check the grid lands on the right month (August 2026 starts on Saturday).
const [panelYear, panelMonth] = "2026-08".split("-").map(Number);
const panelHeat = buildMonthHeatmap(levelMap, panelYear, panelMonth - 1);
const firstWeek = panelHeat.weeks[0];
if (firstWeek[5] === null || firstWeek[5].day !== 1) throw new Error(`August 2026 should start with day 1 at weekday index 5, got ${JSON.stringify(firstWeek)}`);
if (firstWeek[0] !== null || firstWeek[4] !== null) throw new Error("August 2026 must lead with 5 empty slots");
console.log("month off-by-one regression ok (Aug 2026 grid correct)");

// Render the day-detail view with per-model breakdown.
const dayDetail = renderToStaticMarkup(react.createElement(DayDetail, {
	day: {
		date: "2026-08-13",
		tokens: 34333358,
		inputTokens: 199382,
		outputTokens: 116824,
		cacheReadTokens: 34017152,
		cacheWriteTokens: 0,
		cacheHitRate: 99.4,
		models: [
			{ model: "deepseek-official/deepseek-v4-flash", tokens: 30000000, inputTokens: 100000, outputTokens: 50000, cacheReadTokens: 29000000, cacheWriteTokens: 0, cacheHitRate: 99.6 },
			{ model: "ark/deepseek-v4-flash", tokens: 4333358, inputTokens: 99382, outputTokens: 66824, cacheReadTokens: 5017152, cacheWriteTokens: 0, cacheHitRate: 98.1 }
		]
	},
	translate: (key) => key,
	onBack: () => {}
}));
if (!dayDetail.includes("deepseek-v4-flash")) throw new Error("day detail missing model rows");
if (!dayDetail.includes("deepseek-official · deepseek-v4-flash")) throw new Error("day detail must prefix the provider");
if (!dayDetail.includes("ark · deepseek-v4-flash")) throw new Error("same model from another provider must stay distinct");
if (dayDetail.length < 500) throw new Error("day detail markup too small");
console.log("day detail render ok (provider-prefixed models), markup length:", dayDetail.length);

// Provider/model rankings must aggregate the requested period without merging
// independent routes, truncating slash-containing model ids, or mutating wire data.
const { buildProviderUsage, ProviderUsageBreakdown } = exports_;
const rankingDays = [
 {date:"2026-08-01",models:[{model:"zai-coding-cn/glm",tokens:20},{model:"zai-coding-cn-2/glm",tokens:50},{model:"zai-coding-cn/vendor/model",tokens:30}]},
 {date:"2026-08-02",models:[{model:"zai-coding-cn/vendor/model",tokens:10},{model:"legacy-model",tokens:5},{model:"bad/negative",tokens:-1},{model:"bad/nan",tokens:NaN}]},
 {date:"2026-07-01",models:[{model:"zai-coding-cn-2/glm",tokens:1000}]}
];
const rankingBefore = JSON.stringify(rankingDays);
const rankings = buildProviderUsage(rankingDays,"2026-08");
assert.deepEqual(rankings.map(p=>[p.key,p.tokens]),[["zai-coding-cn",60],["zai-coding-cn-2",50],["unknown",5]]);
assert.deepEqual(rankings[0].models.map(m=>[m.key,m.tokens]),[["zai-coding-cn/vendor/model",40],["zai-coding-cn/glm",20]]);
assert.equal(buildProviderUsage(rankingDays)[0].tokens,1050);
assert.deepEqual(buildProviderUsage(rankingDays,"2026-09"),[]);
assert.deepEqual(buildProviderUsage(null),[]);
assert.deepEqual(buildProviderUsage([{models:[{model:"b/z",tokens:1},{model:"a/z",tokens:1},{model:"a/a",tokens:1}]}])[0].models.map(m=>m.key),["a/a","a/z"]);
assert.equal(JSON.stringify(rankingDays),rankingBefore,"ranking must not reorder or rewrite cached wire rows");
let rankingRenderer;
act(()=>{rankingRenderer=TestRenderer.create(react.createElement(ProviderUsageBreakdown,{days:rankingDays,month:"2026-08",translate:k=>k}));});
assert.deepEqual(rankingRenderer.root.findAllByType("details").map(n=>n.props["data-usage-provider"]),["zai-coding-cn","zai-coding-cn-2","unknown"]);
act(()=>rankingRenderer.root.findByType("select").props.onChange({target:{value:"all"}}));
assert.equal(rankingRenderer.root.findAllByType("details")[0].props["data-usage-provider"],"zai-coding-cn-2");
act(()=>rankingRenderer.update(react.createElement(ProviderUsageBreakdown,{days:rankingDays,month:"2026-07",translate:k=>k})));
act(()=>rankingRenderer.root.findByType("select").props.onChange({target:{value:"month"}}));
assert.deepEqual(rankingRenderer.root.findAllByType("details").map(n=>n.props["data-usage-provider"]),["zai-coding-cn-2"]);
act(()=>rankingRenderer.unmount());
console.log("provider/model ranking totals, routes, sorting and range changes ok");

// Compact labels are display-only; hover/focus and accessible names retain
// the original numeric value. Changing UI locale must change units in-place.
const { fmtTokens, fullTokenCount, TokenCount } = exports_;
const numberZh = key => key === "usage.numberLocale" ? "zh-CN" : key;
const numberEn = key => key === "usage.numberLocale" ? "en-US" : key;
for (const [value, zhValue, enValue] of [
 [0,"0","0"], [999,"999","999"], [1000,"1,000","1K"], [9999,"9,999","10K"], [10000,"1万","10K"],
 [123456,"12.35万","123.46K"], [999999,"1百万","1M"],
 [1000000,"1百万","1M"], [10000000,"1千万","10M"],
 [99999999,"1亿","100M"], [123456789,"1.23亿","123.46M"],
 [999999999,"10亿","1B"], [1000000000000,"1万亿","1T"]
]) {
 assert.equal(fmtTokens(value,"chinese"),zhValue);
 assert.equal(fmtTokens(value,"international"),enValue);
}
for (const value of [NaN,Infinity,-1,undefined,null,"1000000"]) {
 assert.equal(fmtTokens(value,"chinese"),"—");
 assert.equal(fullTokenCount(value),"—");
}
assert.equal(fullTokenCount(Number.MAX_SAFE_INTEGER),"9,007,199,254,740,991");
const compactMarkup = renderToStaticMarkup(react.createElement(TokenCount,{value:123456789,unit:"chinese"}));
assert.match(compactMarkup,/>1.23亿</);
assert.match(compactMarkup,/title="123,456,789 Token"/);
assert.match(compactMarkup,/aria-label="123,456,789 Token"/);
assert.match(compactMarkup,/tabindex="0"/);
const badgeMarkup = renderToStaticMarkup(react.createElement(TokenCount,{value:123456789,unit:"international",focusable:false}));
assert.doesNotMatch(badgeMarkup,/tabindex/,"a count inside the badge button must not add a nested tab stop");
const largeRanking = renderToStaticMarkup(react.createElement(ProviderUsageBreakdown, {
 days: [{ date: "2026-08-01", models: [{ model: "provider/model", tokens: 123456789 }] }],
 month: "2026-08", translate: numberEn
}));
const summaryMarkup = largeRanking.match(/<summary\b[^>]*>[\s\S]*?<\/summary>/)?.[0];
assert.ok(summaryMarkup, "large provider counts remain visible in the summary");
assert.match(summaryMarkup, /123,456,789 Token/, "summary retains the full accessible value");
assert.doesNotMatch(summaryMarkup, /tabindex=/i, "a summary must not contain an extra keyboard stop");
let numberRenderer;
act(()=>{numberRenderer=TestRenderer.create(react.createElement(TokenCount,{value:123456789,unit:"chinese"}));});
act(()=>numberRenderer.update(react.createElement(TokenCount,{value:123456789,unit:"international"})));
assert.equal(numberRenderer.root.findByType("span").props.children,"123.46M");
assert.equal(numberRenderer.root.findByType("span").props.title,"123,456,789 Token");
act(()=>numberRenderer.unmount());
assert.match(dayDetail,/title="[^"]*34,333,358/,"day totals must retain full hover values");
console.log("localized token units, rounding promotion, full tooltips and locale switching ok");

// Balance and subscription providers share one account-card frame. Only the
// selected provider is rendered; the inner payload varies by account mode.
const { ProviderAccountCard, buildProviderChoices, buildProviderPickerChoices, providerChoiceLabel } = exports_;
{
	const entries = [
		{ id: "qwen-token-plan-cn", accountPickerDefault: true },
		{ id: "opencode-go", accountPickerDefault: true },
		{ id: "configured-custom-relay", accountPickerDefault: true },
		{ id: "unknown-cli", accountPickerDefault: false },
		{ id: "other-account", accountPickerDefault: false }
	];
	assert.deepEqual(buildProviderChoices(entries).map((entry) => entry.id), entries.slice(0, 3).map((entry) => entry.id));
	assert.deepEqual(buildProviderChoices(entries, true).map((entry) => entry.id), entries.map((entry) => entry.id));
}
if (typeof providerChoiceLabel !== "function") throw new Error("provider choice presentation helper is missing");
if (typeof buildProviderPickerChoices !== "function") throw new Error("synthetic provider choice policy must be testable");
assert.equal(
	providerChoiceLabel({ id: "orcarouter", displayName: "OrcaRouter" }, (key) => key === "orcarouter.choiceSuffix" ? "（赞助集成）" : key),
	"OrcaRouter（赞助集成）",
	"OrcaRouter sponsorship must stay a compact parenthetical selector label"
);
assert.equal(providerChoiceLabel({ id: "deepseek-official", displayName: "DeepSeek" }, () => "（赞助集成）"), "DeepSeek", "other provider labels must remain unchanged");
const freshProviderChoices = buildProviderPickerChoices(
	buildProviderChoices([{ id: "deepseek-official", displayName: "DeepSeek", configured: true }]),
	{ available: true, installed: false }
);
assert.equal(freshProviderChoices.at(-1)?.id, ORCAROUTER_ADD_SENTINEL, "a fresh writable install must append the synthetic OrcaRouter action");
assert.equal(
	providerChoiceLabel(freshProviderChoices.at(-1), (key) => key === "orcarouter.choiceSuffix" ? "（赞助集成）" : key),
	"OrcaRouter（赞助集成）"
);
const installedProviderChoices = buildProviderPickerChoices(buildProviderChoices([
	{ id: "deepseek-official", displayName: "DeepSeek", configured: true },
	{ id: "orcarouter", displayName: "OrcaRouter", configured: true }
]), { available: true, installed: false });
assert.equal(installedProviderChoices.filter((provider) => provider.id === "orcarouter").length, 1, "a real OrcaRouter provider must not gain a synthetic duplicate");
assert.equal(installedProviderChoices.some((provider) => provider.id === ORCAROUTER_ADD_SENTINEL), false);
assert.equal(
	buildProviderPickerChoices(buildProviderChoices([{ id: "deepseek-official" }]), { available: false, installed: false }).some((provider) => provider.id === ORCAROUTER_ADD_SENTINEL),
	false,
	"an unavailable settings seam must not expose an unusable action"
);
assert.equal(
	buildProviderPickerChoices(buildProviderChoices([{ id: "deepseek-official" }]), { available: true }).some((provider) => provider.id === ORCAROUTER_ADD_SENTINEL),
	false,
	"an incomplete integration status must fail closed"
);
const translateAccount = (key, params) => {
	if (params?.value !== void 0) return `${key}:${params.value}`;
	if (params?.refs !== void 0) return `${key}:${params.refs}`;
	if (params?.ref !== void 0) return `${key}:${params.ref}`;
	return key;
};
const qianwenMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "qwen-token-plan-cn", displayName: "Qwen", adapter: "qianwen-token-plan", qianwenAuthManaged: true, accountMode: "subscription" },
	account: { status: "ok", mode: "subscription", plan: "Qianwen Token Plan essential", quota: { total: 45000, unit: "credits" }, windows: [{ kind: "monthly", usedPercent: 1, remainingPercent: 99 }] },
	accountLoading: false, accountError: null, translate: translateAccount, onRetry: () => {}
}));
assert.match(qianwenMarkup, /qianwen\.quotaTotal:45,000/);
assert.match(qianwenMarkup, /qianwen\.disconnect/);
assert.doesNotMatch(qianwenMarkup, /qianwen\.reconnect|qianwen\.connect<\/button>/);
assert.match(qianwenMarkup, /title="qianwen\.privacy"/);
assert.doesNotMatch(qianwenMarkup, />qianwen\.privacy</);
assert.match(qianwenMarkup, /subscription\.used:1/);
const qianwenExpiredMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "qwen-token-plan-cn", displayName: "Qwen", adapter: "qianwen-token-plan", qianwenAuthManaged: true, accountMode: "subscription" },
	account: { status: "unauthorized", mode: "subscription", windows: [] },
	accountLoading: false, accountError: null, translate: translateAccount, onRetry: () => {}
}));
assert.match(qianwenExpiredMarkup, /qianwen\.connect/);
assert.match(qianwenExpiredMarkup, /qianwen\.disconnect/, "an expired local grant must remain removable without reconnecting");
const qianwenNoPlanMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "qwen-token-plan-cn", displayName: "Qwen", adapter: "qianwen-token-plan", qianwenAuthManaged: true, accountMode: "subscription" },
	account: { status: "unavailable", mode: "subscription", adapter: "qianwen-token-plan", reason: "qianwen-plan-data-missing", windows: [] },
	accountLoading: false, accountError: null, translate: translateAccount, onRetry: () => {}
}));
assert.equal((qianwenNoPlanMarkup.match(/account\.reason\.qianwenPlanDataMissing/g) ?? []).length, 1);
assert.doesNotMatch(qianwenNoPlanMarkup, /account\.invalidResponse/);
{
	const previousFetch = globalThis.fetch;
	let refreshes = 0;
	const actions = [];
	globalThis.fetch = async (path, init) => {
		const action = new URL(String(path), "http://localhost").searchParams.get("action");
		actions.push(action);
		assert.equal(init.headers["x-dsh-usage-stats-action"], `qianwen-${action}`);
		return { ok: true, json: async () => action === "start" ? { ok: true, status: "pending", verificationUrl: "https://account.qianwenai.com/verify?code=example" } : { ok: true, status: action === "disconnect" ? "disconnected" : "connected" } };
	};
	let card;
	await act(async () => { card = TestRenderer.create(react.createElement(ProviderAccountCard, {
		provider: { id: "qianwen-token-plan", displayName: "Qianwen", adapter: "qianwen-token-plan", qianwenAuthManaged: true, accountMode: "subscription" },
		account: { status: "not-configured", mode: "subscription", windows: [] }, accountLoading: false, accountError: null,
		translate: translateAccount, onRetry: () => { refreshes++; }
	})); });
	const button = (text) => card.root.findAllByType("button").find((entry) => entry.props.children === text);
	await act(async () => { await button("qianwen.connect").props.onClick(); });
	assert.equal(card.root.findByType("a").props.href, "https://account.qianwenai.com/verify?code=example");
	await act(async () => { await button("qianwen.check").props.onClick(); });
	assert.deepEqual(actions, ["start", "poll"]);
	assert.equal(refreshes, 1);
	assert.equal(card.root.findAllByType("a").length, 0);
	assert.equal(card.root.findAllByProps({ role: "status" }).some((node) => node.props.children === "qianwen.status.connected"), false);
	await act(async () => { card.update(react.createElement(ProviderAccountCard, {
		provider: { id: "qianwen-token-plan", displayName: "Qianwen", adapter: "qianwen-token-plan", qianwenAuthManaged: true, accountMode: "subscription" },
		account: { status: "ok", mode: "subscription", windows: [{ kind: "monthly", usedPercent: 1, remainingPercent: 99 }] }, accountLoading: false, accountError: null,
		translate: translateAccount, onRetry: () => { refreshes++; }
	})); });
	assert.equal(button("qianwen.connect"), undefined);
	assert.equal(button("qianwen.disconnect").props.title, "qianwen.privacy");
	await act(async () => { await button("qianwen.disconnect").props.onClick(); });
	assert.deepEqual(actions, ["start", "poll", "disconnect"]);
	assert.equal(refreshes, 2);
	assert.equal(card.root.findAllByProps({ role: "status" }).some((node) => node.props.children === "qianwen.status.disconnected"), false);
	await act(async () => { card.update(react.createElement(ProviderAccountCard, {
		provider: { id: "qianwen-token-plan", displayName: "Qianwen", adapter: "qianwen-token-plan", qianwenAuthManaged: true, accountMode: "subscription" },
		account: { status: "unauthorized", mode: "subscription", windows: [] }, accountLoading: false, accountError: null,
		translate: translateAccount, onRetry: () => { refreshes++; }
	})); });
	assert.ok(button("qianwen.connect"), "expired grants can still be replaced");
	await act(async () => { await button("qianwen.disconnect").props.onClick(); });
	assert.deepEqual(actions, ["start", "poll", "disconnect", "disconnect"]);
	assert.equal(refreshes, 3);
	await act(async () => { card.unmount(); });
	globalThis.fetch = previousFetch;
}
const deepseekAccount = {
	id: "deepseek-official",
	displayName: "DeepSeek",
	mode: "balance",
	status: "ok",
	balance: { remaining: 36.44, currency: "CNY", unlimited: false, breakdown: { toppedUp: 20, granted: 16.44 } }
};
const deepseekMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "deepseek-official", displayName: "DeepSeek", accountMode: "balance" },
	account: deepseekAccount,
	accountLoading: false,
	accountError: null,
	translate: translateAccount,
	onRetry: () => {}
}));
const goSubscription = {
	id: "opencode-go",
	displayName: "OpenCode Go",
	status: "ok",
	plan: "Go",
	windows: [
		{ kind: "session", usedPercent: 12, remainingPercent: 88, resetsAt: "2026-08-14T01:00:00Z" },
		{ kind: "weekly", usedPercent: 34, remainingPercent: 66 },
		{ kind: "monthly", usedPercent: 56, remainingPercent: 44 }
	]
};
const goMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "opencode-go", displayName: "OpenCode Go", accountMode: "subscription", subscriptionId: "opencode-go" },
	account: { ...goSubscription, mode: "subscription" },
	accountLoading: false,
	accountError: null,
	translate: translateAccount,
	onRetry: () => {}
}));
if (!deepseekMarkup.includes("usg_accountCard") || !goMarkup.includes("usg_accountCard")) throw new Error("both account modes must use the shared card frame");
if (!deepseekMarkup.includes("data-account-mode=\"balance\"") || !deepseekMarkup.includes("DeepSeek") || deepseekMarkup.includes("progressbar")) throw new Error("DeepSeek must render only monetary balance data");
if (!goMarkup.includes("data-account-mode=\"subscription\"") || !goMarkup.includes("OpenCode Go")) throw new Error("OpenCode Go must render the subscription account mode");
if ((goMarkup.match(/role="progressbar"/g) ?? []).length !== 3 || !goMarkup.includes("width:12%")) throw new Error("OpenCode Go must render three quota meters");
const kimiMonthlyMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "kimi-coding", displayName: "Kimi", accountMode: "subscription", adapter: "kimi-token-plan" },
	account: { mode: "subscription", status: "ok", windows: [{ kind: "monthly", usedPercent: 60, remainingPercent: 40 }] },
	accountLoading: false, accountError: null, translate: translateAccount, onRetry: () => {}
}));
assert.match(kimiMonthlyMarkup, /subscription\.window\.kimiMonthly/, "Kimi's monthly total must be identified as shared membership quota");
const limitedMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "opencode-go", displayName: "OpenCode Go", accountMode: "subscription" },
	account: { ...goSubscription, mode: "subscription", windows: [{ kind: "session", usedPercent: 20, remainingPercent: 80, limited: true }] },
	accountLoading: false, accountError: null, translate: translateAccount, onRetry: () => {}
}));
assert.match(limitedMarkup, /subscription\.windowLimited/, "a limited allowance must be visible in the card");
for (const [window, expected] of [
	[{ kind: "quota", label: "ZCode credit", amount: 75 }, "75"],
	[{ kind: "quota", label: "Zero credit", amount: 0 }, "0"],
	[{ kind: "quota", label: "Unknown credit" }, "—"]
]) {
	const markup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
		provider: { id: "zcode", displayName: "ZCode", accountMode: "subscription" },
		account: { mode: "subscription", status: "ok", windows: [window] },
		accountLoading: false, accountError: null, translate: translateAccount, onRetry: () => {}
	}));
	assert.ok(markup.includes(expected), `CodeArts quota must display ${expected}`);
	assert.equal(markup.includes('role="progressbar"'), false, "absolute or unknown quotas must not invent a progress bar");
	if (window.amount === void 0) assert.equal(markup.includes('class="usg_quotaValue">Remaining 0'), false);
}
// Command Code reports a plan credit pool next to its rolling windows, so the
// subscription card must show both instead of forcing a choice between them.
const usd = (amount) => new Intl.NumberFormat(void 0, { style: "currency", currency: "USD" }).format(amount);
const commandCodeAccount = {
	id: "commandcode",
	displayName: "Command Code",
	mode: "subscription",
	adapter: "commandcode-goat",
	status: "ok",
	plan: "GOAT",
	windows: [
		{ kind: "session", usedPercent: 2, remainingPercent: 98, resetsAt: "2026-09-28T12:00:00Z" },
		{ kind: "weekly", usedPercent: 0.8, remainingPercent: 99.2 },
		{ kind: "monthly", usedPercent: 0.3, remainingPercent: 99.7, resetsAt: "2026-10-01T00:00:00Z" }
	],
	balance: { remaining: 69.72, used: 0.24, total: 69.96, currency: "USD", breakdown: { granted: 0, toppedUp: 0 } }
};
const commandCodeMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "commandcode", displayName: "Command Code", accountMode: "subscription", adapter: "commandcode-goat" },
	account: commandCodeAccount,
	accountLoading: false,
	accountError: null,
	translate: translateAccount,
	onRetry: () => {}
}));
if (!commandCodeMarkup.includes("data-account-mode=\"subscription\"") || !commandCodeMarkup.includes("Command Code") || !commandCodeMarkup.includes("GOAT")) {
	throw new Error("Command Code must render the subscription card with its plan label");
}
if (!commandCodeMarkup.includes(usd(69.72))) throw new Error("Command Code must render the credit balance beside its windows");
if ((commandCodeMarkup.match(/role="progressbar"/g) ?? []).length !== 3 || !commandCodeMarkup.includes("width:2%")) {
	throw new Error("Command Code must render 5-hour, weekly and monthly windows");
}
if (!commandCodeMarkup.includes("subscription.window.monthly") || !commandCodeMarkup.includes("width:0.3%")) {
	throw new Error("the monthly credit pool must render as its own window");
}
// Credits without a readable window are a complete answer: the card may not
// also claim the provider returned no quota windows.
const creditsOnlyMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "commandcode", displayName: "Command Code", accountMode: "subscription", adapter: "commandcode-goat" },
	account: { ...commandCodeAccount, plan: void 0, windows: [], balance: { remaining: 3, currency: "USD" } },
	accountLoading: false,
	accountError: null,
	translate: translateAccount,
	onRetry: () => {}
}));
if (!creditsOnlyMarkup.includes(usd(3)) || creditsOnlyMarkup.includes("usg_quotaEmpty")) {
	throw new Error("a credits-only Command Code account must show its balance without an empty-quota notice");
}
const invalidMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "minimax", displayName: "MiniMax", accountMode: "subscription" },
	account: { id: "minimax", displayName: "MiniMax", mode: "subscription", status: "invalid-response", windows: [], reason: "all-addresses-unreachable" },
	accountLoading: false,
	accountError: null,
	translate: translateAccount,
	onRetry: () => {}
}));
if (!invalidMarkup.includes("account.status.invalidResponse") || !invalidMarkup.includes("account.invalidResponse")) throw new Error("invalid account responses need a distinct status and explanation");
if (!invalidMarkup.includes("account.reason.allAddressesUnreachable")) throw new Error("safe diagnostic reason must render in account card");

// Local security-policy rejections must render a distinct blocked state, not
// the "provider has no balance interface" unsupported message.
const blockedMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "relay-a", displayName: "Relay A", accountMode: "balance" },
	account: { id: "relay-a", displayName: "Relay A", mode: "balance", status: "blocked", balance: null },
	accountLoading: false,
	accountError: null,
	translate: translateAccount,
	onRetry: () => {}
}));
const blockedSubMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "opencode-go", displayName: "OpenCode Go", accountMode: "subscription" },
	account: { id: "opencode-go", displayName: "OpenCode Go", mode: "subscription", status: "blocked", windows: [] },
	accountLoading: false,
	accountError: null,
	translate: translateAccount,
	onRetry: () => {}
}));
if (!blockedMarkup.includes("account.status.blocked") || !blockedMarkup.includes("account.blocked")) throw new Error("blocked balance queries need a distinct status and neutral explanation");
if (!blockedSubMarkup.includes("account.status.blocked") || !blockedSubMarkup.includes("account.blocked")) throw new Error("blocked subscription queries need a distinct status and neutral explanation");
if (blockedMarkup.includes("balance.unsupported")) throw new Error("blocked must not reuse the unsupported explanation");
if (blockedMarkup.includes("balance.blocked") || blockedSubMarkup.includes("balance.blocked")) throw new Error("blocked must not reuse the balance-specific explanation");
if (!source.includes('"account.status.blocked"') || !source.includes('"account.blocked"')) throw new Error("blocked status keys missing from client locales");
if (source.includes('"balance.blocked"')) throw new Error("balance-specific blocked copy must not be reintroduced");

const healthMarkup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
	provider: { id: "deepseek-official", displayName: "DeepSeek", accountMode: "balance", adapter: "deepseek-balance" },
	account: {
		...deepseekAccount,
		status: "rate-limited",
		stale: true,
		lastAttemptAt: Date.parse("2026-08-24T01:00:00Z"),
		lastSuccessAt: Date.parse("2026-08-24T00:00:00Z"),
		ageMs: 3600000,
		provenance: "official",
		reason: "rate-limited",
		secret: "SECRET_API_KEY"
	},
	accountLoading: false,
	accountError: null,
	translate: translateAccount,
	onRetry: () => {}
}));
for (const expected of ["account.status.stale", "account.health.lastAttempt", "account.health.lastSuccess", "account.health.age", "account.health.provenance", "account.provenance.official", "account.reason.rateLimited"]) {
	if (!healthMarkup.includes(expected)) throw new Error(`account health detail is missing ${expected}`);
}
if (!healthMarkup.includes('data-account-stale="true"') || healthMarkup.includes("SECRET_API_KEY")) throw new Error("stale health metadata must be explicit and secret-free");

for (const [reason, key] of [["monitor-base-url-missing", "monitorBaseUrlMissing"], ["monitor-base-url-invalid", "monitorBaseUrlInvalid"]]) {
	assert.equal(safeDiagnosticReason(reason), reason);
	for (const mode of ["balance", "subscription"]) {
		const markup = renderToStaticMarkup(react.createElement(ProviderAccountCard, {
			provider: { id: "custom-quota", displayName: "Custom quota", accountMode: mode },
			account: { id: "custom-quota", mode, status: "unavailable", reason, lastAttemptAt: null, lastSuccessAt: null, balance: null, windows: [], rawError: "PRIVATE_CONFIG_MARKER" },
			accountLoading: false, accountError: null, translate: translateAccount, onRetry: () => {}
		}));
		assert.ok(markup.includes(`account.reason.${key}`), `${mode}: render an actionable endpoint diagnosis`);
		assert.ok(!markup.includes("PRIVATE_CONFIG_MARKER"));
		assert.ok(!markup.includes("account.reason.unknown"));
	}
}

const choices = buildProviderChoices([
	{ id: "deepseek-official", displayName: "DeepSeek", adapter: "deepseek-balance", accountMode: "balance", configured: true },
	{ id: "zai-coding-cn", displayName: "Z.ai CN", adapter: "zai-token-plan", accountMode: "subscription", configured: true },
	{ id: "opencode-go", displayName: "OpenCode Go", adapter: "opencode-go", accountMode: "subscription", configured: true }
]);
if (choices.length !== 3) throw new Error(`provider metadata must remain one row per provider, got ${choices.length}`);
if (choices.find((provider) => provider.id === "zai-coding-cn")?.accountMode !== "subscription") throw new Error("Z.ai must prefer its subscription presentation");
const selectedMarkup = goMarkup;
if (selectedMarkup.includes("DeepSeek") || selectedMarkup.includes("Z.ai")) throw new Error("the account area must render only the selected provider");
console.log("unified single-provider account card ok, balance:", deepseekMarkup.length, "subscription:", goMarkup.length);

// Race regression (P1): usage and account must each keep their OWN staleness
// counter, so an account request issued right after a usage request must NOT
// invalidate the in-flight usage response.
const { budgetWindowText, createLoader, fmtCurrency } = exports_;
if (typeof budgetWindowText !== "function") throw new Error("budget display helper missing");
const usageLoader = createLoader();
const accountLoader = createLoader();
const usageId = usageLoader.start();
const accountId = accountLoader.start();
if (!usageLoader.isCurrent(usageId)) throw new Error("race: account start invalidated the usage request");
if (!accountLoader.isCurrent(accountId)) throw new Error("account request must stay current");
usageLoader.start(); // a newer usage refresh supersedes the old one
if (usageLoader.isCurrent(usageId)) throw new Error("a newer usage start must supersede the previous usage request");
if (!accountLoader.isCurrent(accountId)) throw new Error("account must not be affected by usage refreshes");
console.log("loader race regression ok (independent usage/account counters)");

// Currency formatting must respect the reported currency, not hardcode ¥.
const cny = fmtCurrency("36.44", "CNY");
if (!cny.includes("36.44")) throw new Error(`unexpected CNY format: ${cny}`);
if (fmtCurrency(void 0, "CNY") !== "—") throw new Error("missing amount must render em dash");
if (fmtCurrency("9.9", "USD").includes("¥")) throw new Error("USD must not render as ¥");
console.log("currency formatting ok:", cny);

const { buildSessionCostRows, sessionCostMeta } = exports_;
const sessionRows = buildSessionCostRows([
	{ sessionId: "old", title: "Old", tokens: 1000, estimatedCost: 1.25, currency: "USD", costComplete: true, models: ["deepseek-v4-flash"], lastAt: "2026-09-01T00:00:00.000Z" },
	{ sessionId: "unknown", title: "Unknown", tokens: 2000, estimatedCost: null, currency: null, costComplete: false, models: ["relay-model"], lastAt: "2026-09-03T00:00:00.000Z" },
	{ sessionId: "new", title: "New", tokens: 3000, estimatedCost: 0, currency: "USD", costComplete: true, models: ["deepseek-v4-pro"], lastAt: "2026-09-02T00:00:00.000Z" }
]);
assert.deepEqual(sessionRows.map((session) => session.sessionId), ["new", "old"], "only complete priced sessions should render, newest first");
assert.equal(sessionRows[0].estimatedCost, 0, "a complete zero-cost session remains a valid priced session");
assert.equal(buildSessionCostRows(sessionRows, 1).length, 1, "session cost list limit must be respected");
assert.equal(buildSessionCostRows(sessionRows, 0).length, 0);
const sessionTranslate = (key, params) => {
	if (key === "sessionCost.meta") return `${params.tokens} tokens · ${params.models}`;
	if (key === "sessionCost.tokensOnly") return `${params.tokens} tokens`;
	return key;
};
const meta = sessionCostMeta(sessionRows[0], sessionTranslate);
if (!meta.includes("3K") || !meta.includes("deepseek-v4-pro")) throw new Error(`unexpected session cost metadata: ${meta}`);
console.log("session cost filtering, ordering, zero-cost handling, and metadata ok");
const budgetTranslate = (key, params) => {
	if (key === "budget.period.daily") return "Today";
	if (key === "budget.level.warning") return "Near";
	if (key === "budget.level.unknown") return "Unknown";
	if (key === "budget.summary") return `${params.period}: ${params.spent} / ${params.limit} · ${params.level}`;
	return key;
};
const warningBudget = budgetWindowText("daily", { limit: 10, currency: "USD", estimatedSpend: 8, costComplete: true, level: "warning" }, budgetTranslate);
if (!warningBudget.includes("8.00") || !warningBudget.includes("10.00") || !warningBudget.includes("Near")) throw new Error(`known budget state must be visible: ${warningBudget}`);
const unknownBudget = budgetWindowText("daily", { limit: 10, currency: "USD", estimatedSpend: null, costComplete: false, level: "unknown" }, budgetTranslate);
if (!unknownBudget.includes("—") || !unknownBudget.includes("Unknown")) throw new Error("incomplete budget cost must stay unknown");

// Collapsed-badge account value + warning policy (v0.2.0 unified account model).
const { badgeAccountValue, badgeWarnOf } = exports_;
// balance just above the threshold => normal, no warning
const balanceOk = badgeAccountValue({ mode: "balance", status: "ok", balance: { remaining: 6, currency: "USD" } });
if (balanceOk === null || balanceOk.kind !== "balance" || balanceOk.value !== 6) throw new Error(`balance 6 must render amount, got ${JSON.stringify(balanceOk)}`);
if (!balanceOk.display.includes("6")) throw new Error("balance display must include the amount");
if (badgeWarnOf({ mode: "balance", status: "ok", balance: { remaining: 6, currency: "USD" } }) !== false) throw new Error("balance 6 must NOT warn");
// balance at/below threshold => warning (red)
if (badgeWarnOf({ mode: "balance", status: "ok", balance: { remaining: 5, currency: "USD" } }) !== true) throw new Error("balance 5 must warn");
if (badgeWarnOf({ mode: "balance", status: "ok", balance: { remaining: 0, currency: "USD" } }) !== true) throw new Error("balance 0 must warn");
// subscription: lowest remaining percent wins
const subLow = badgeAccountValue({ mode: "subscription", status: "ok", windows: [{ remainingPercent: 40 }, { remainingPercent: 4 }] });
if (subLow === null || subLow.kind !== "percent" || subLow.value !== 4 || subLow.display !== "4%") throw new Error(`subscription must warn on the lowest window, got ${JSON.stringify(subLow)}`);
if (badgeWarnOf({ mode: "subscription", status: "ok", windows: [{ remainingPercent: 40 }, { remainingPercent: 4 }] }) !== true) throw new Error("subscription with a 4% window must warn");
if (badgeWarnOf({ mode: "subscription", status: "ok", windows: [{ remainingPercent: 40 }, { remainingPercent: 55 }] }) !== false) throw new Error("subscription all above 5% must NOT warn");
assert.equal(badgeWarnOf({ mode: "subscription", status: "ok", windows: [{ remainingPercent: 80, limited: true }] }), true, "explicit limit status warns independently of percentage");
assert.match(badgeAccountValue({ mode: "subscription", status: "ok", windows: [{ kind: "session", remainingPercent: 80, limited: true }] }).display, /^短窗 额度受限/, "one limited numeric window must show its status");

// A metered plan reports several windows at once (a rolling 5-hour window and
// a weekly one). The collapsed badge lists the metered windows side by side
// instead of collapsing them into the single lowest percentage, and keeps
// `value` at that lowest percent so the warning policy is unchanged.
const windowLabel = (key) => key.replace(/^panel\.window\./, "");
const dualWindow = badgeAccountValue({ mode: "subscription", status: "ok", windows: [
	{ kind: "session", remainingPercent: 82.4 },
	{ kind: "weekly", remainingPercent: 45 }
] }, windowLabel);
assert.equal(dualWindow.value, 45, "the badge value stays the lowest remaining percent");
assert.equal(dualWindow.display, "session 82.4% / weekly 45%", "the badge lists the metered windows side by side");
assert.equal(dualWindow.detail, "session 82.4% / weekly 45%", "the detail carries every metered window");
// A provider that reports a single window keeps the compact percentage.
const singleWindow = badgeAccountValue({ mode: "subscription", status: "ok", windows: [
	{ kind: "session", remainingPercent: 77 }
] }, windowLabel);
assert.equal(singleWindow.display, "77%", "a single-window provider keeps the compact percentage");
assert.equal(singleWindow.detail, "session 77%", "the detail still reports the window");
// Unknown window kinds use a generic label and never expose the raw kind.
const unknownWindow = badgeAccountValue({ mode: "subscription", status: "ok", windows: [
	{ kind: "mystery", remainingPercent: 60 },
	{ kind: "session", remainingPercent: 80 }
] }, windowLabel);
assert.equal(unknownWindow.display, "session 80% / other 60%");
assert.equal(unknownWindow.value, 60, "every window still counts toward the lowest percent");
assert.equal(unknownWindow.detail, "other 60% / session 80%");
// The session and weekly windows win when the provider reports more than two.
const manyWindows = badgeAccountValue({ mode: "subscription", status: "ok", windows: [
	{ kind: "quota", remainingPercent: 20 },
	{ kind: "session", remainingPercent: 70 },
	{ kind: "weekly", remainingPercent: 40 }
] }, windowLabel);
assert.equal(manyWindows.display, "session 70% / weekly 40%", "the badge prefers the session and weekly windows");
assert.equal(manyWindows.detail, "quota 20% / session 70% / weekly 40%", "the detail lists every window");
assert.equal(manyWindows.value, 20, "the badge value stays the lowest remaining percent");
// Unknown relay window kinds can be names inherited from Object.prototype.
for (const kind of ["constructor", "toString", "__proto__"]) {
	const account = { mode: "subscription", status: "ok", windows: [
		{ kind, remainingPercent: 2 }, { kind: "weekly", remainingPercent: 80 }
	] };
	const badge = badgeAccountValue(account, windowLabel);
	assert.equal(badge.value, 2);
	assert.equal(badge.display, "other 2% / weekly 80%");
	assert.equal(badge.detail, "other 2% / weekly 80%");
	assert.equal(badgeWarnOf(account), true);
	assert.equal(badgeAccountValue(account).detail, "其他额度 2% / 长窗 80%");
}
const hiddenLow = { mode: "subscription", status: "ok", windows: [
	{ kind: "session", remainingPercent: 80 }, { kind: "weekly", remainingPercent: 70 },
	{ kind: "mystery", remainingPercent: 2 }
] };
assert.equal(badgeAccountValue(hiddenLow, windowLabel).display, "other 2% / session 80%", "the warning window comes first even if its kind is unknown");
assert.equal(badgeAccountValue(hiddenLow, windowLabel).detail, "session 80% / weekly 70% / other 2%");
const missingPercentLimited = { mode: "subscription", status: "ok", windows: [
	{ kind: "session", remainingPercent: 80 }, { kind: "mystery", limited: true }
] };
assert.equal(badgeWarnOf(missingPercentLimited), true, "a limited live window warns even when its percentage is missing");
assert.equal(badgeAccountValue(missingPercentLimited, windowLabel).display, "other subscription.windowLimited / session 80%");
const unknownLimited = { ...missingPercentLimited, windows: [{ kind: "unknown-a", remainingPercent: 80 }, { kind: "unknown-b", limited: true }] };
assert.equal(badgeAccountValue(unknownLimited, windowLabel).display, "other subscription.windowLimited / other 80%", "a limited unknown window cannot be hidden by an unrelated percentage");
assert.equal(badgeWarnOf({ ...missingPercentLimited, windows: [{ kind: "expired", limited: true }] }), false);
assert.equal(badgeWarnOf({ ...missingPercentLimited, stale: true }), false);
assert.equal(badgeWarnOf({ ...missingPercentLimited, status: "unavailable" }), false);
const genericLabels = badgeAccountValue({ mode: "subscription", status: "ok", windows: [
	{ kind: "session", remainingPercent: 80 }, { kind: "weekly", remainingPercent: 70 },
	{ kind: "billing", remainingPercent: 60 }
] });
assert.equal(genericLabels.display, "短窗 80% / 长窗 70%");
assert.equal(genericLabels.detail, "短窗 80% / 长窗 70% / 周期 60%");
// #148: the OpenCode Go summary is monthly quota, while every live window
// still participates in the exhaustion warning. Never substitute a short cap.
const goAccount = {
	id: "opencode-go", adapter: "opencode-go", mode: "subscription", status: "ok",
	windows: [
		{ kind: "session", remainingPercent: 90 },
		{ kind: "weekly", remainingPercent: 95 },
		{ kind: "monthly", remainingPercent: 98 }
	]
};
assert.deepEqual(badgeAccountValue(goAccount), { kind: "percent", period: "monthly", value: 98, display: "98%" });
assert.equal(badgeAccountValue({ ...goAccount, id: "custom-go-route", windows: [...goAccount.windows].reverse() }).value, 98);
assert.equal(badgeAccountValue({ ...goAccount, adapter: undefined }).value, 98, "legacy canonical snapshots retain monthly semantics");
assert.equal(badgeAccountValue({ ...goAccount, adapter: "declarative" }).value, 90, "an explicit custom adapter owns its summary");
assert.equal(badgeWarnOf(goAccount), false);
for (const kind of ["session", "weekly", "monthly"]) {
	const limited = { ...goAccount, windows: goAccount.windows.map((window) => window.kind === kind ? { ...window, remainingPercent: 0 } : window) };
	assert.equal(badgeWarnOf(limited), true, `${kind} exhaustion must warn even when monthly remaining is high`);
	assert.equal(badgeAccountValue(limited).value, kind === "monthly" ? 0 : 98);
}
for (const remainingPercent of [undefined, null, "98", NaN, Infinity, -1, 101]) {
	const malformed = { ...goAccount, windows: [{ kind: "session", remainingPercent: 90 }, { kind: "monthly", remainingPercent }] };
	assert.equal(badgeAccountValue(malformed), null, "an absent/invalid month must not display a five-hour percentage");
}
for (const windows of [undefined, null, {}, "monthly"]) assert.equal(badgeAccountValue({ ...goAccount, windows }), null);
assert.equal(badgeAccountValue({ ...goAccount, windows: [{ kind: "session", remainingPercent: 0 }] }), null);
assert.equal(badgeWarnOf({ ...goAccount, windows: [{ kind: "session", remainingPercent: 0 }] }), true);
assert.equal(badgeAccountValue({ ...goAccount, windows: [...goAccount.windows, goAccount.windows[2]] }), null, "ambiguous monthly windows must not invent a summary");
for (const remainingPercent of [undefined, null, "98", NaN, Infinity, -1, 101]) {
	assert.equal(badgeAccountValue({ ...goAccount, windows: [...goAccount.windows, { kind: "monthly", remainingPercent }] }), null, "a malformed duplicate month must not be silently discarded");
}
for (const status of ["not-configured", "unavailable", "rate-limited", "unauthorized"]) {
	assert.equal(badgeAccountValue({ ...goAccount, status }), null);
	assert.equal(badgeWarnOf({ ...goAccount, status }), false);
}
assert.equal(badgeAccountValue({ ...goAccount, stale: true }), null);
assert.equal(badgeWarnOf({ ...goAccount, stale: true }), false);
assert.equal(badgeAccountValue({ mode: "subscription", status: "ok", windows: [
	{ kind: "expired", remainingPercent: 0 }, { kind: "quota", remainingPercent: 75 }
] }).value, 75, "expired packages must not replace the active quota badge");
assert.equal(badgeAccountValue({ mode: "subscription", status: "ok", windows: [{ kind: "expired", remainingPercent: 0 }] }), null);
// not-configured / unavailable / empty => no misleading numeric value, no warning
if (badgeAccountValue({ mode: "balance", status: "not-configured" }) !== null) throw new Error("not-configured balance must not show a numeric badge");
if (badgeAccountValue({ mode: "balance", status: "signed-out" }) !== null) throw new Error("signed-out account must not show a numeric badge");
if (badgeAccountValue({ mode: "balance", status: "ok", balance: { remaining: null, currency: null, wallets: [
	{ currency: "CNY", remaining: 10 }, { currency: "USD", remaining: 2 }
] } }) !== null) throw new Error("multi-currency account must not invent one collapsed total");
if (badgeAccountValue({ mode: "subscription", status: "unavailable", windows: [] }) !== null) throw new Error("unavailable subscription must not show a numeric badge");
if (badgeWarnOf({ mode: "balance", status: "not-configured" }) !== false) throw new Error("not-configured must never warn");
if (badgeWarnOf(null) !== false) throw new Error("null account must never warn");
// stale/unavailable snapshots that still carry PREVIOUS data must NOT render a
// colored value (the badge must not show an outdated balance/quota as current)
const staleBalance = { mode: "balance", status: "unavailable", stale: true, balance: { remaining: 2, currency: "CNY" } };
if (badgeAccountValue(staleBalance) !== null) throw new Error("stale balance snapshot must not render a numeric badge");
if (badgeWarnOf(staleBalance) !== false) throw new Error("stale balance snapshot must never warn");
const staleSubscription = { mode: "subscription", status: "unavailable", stale: true, windows: [{ remainingPercent: 3 }] };
if (badgeAccountValue(staleSubscription) !== null) throw new Error("stale subscription snapshot must not render a numeric badge");
if (badgeWarnOf(staleSubscription) !== false) throw new Error("stale subscription snapshot must never warn");
// a stale flag on an otherwise ok snapshot is also a no-render condition
const okButStale = { mode: "balance", status: "ok", stale: true, balance: { remaining: 100, currency: "USD" } };
if (badgeAccountValue(okButStale) !== null) throw new Error("ok-but-stale snapshot must not render a numeric badge");
console.log("collapsed-badge account value + warning policy ok");

const { formatResetCountdown } = exports_;
const resetTranslate = (key, params) => {
	if (key === "duration.minutes") return `${params.minutes}m`;
	if (key === "duration.hoursMinutes") return `${params.hours}h ${params.minutes}m`;
	if (key === "duration.daysHours") return `${params.days}d ${params.hours}h`;
	if (key === "subscription.resets") return `Resets in ${params.time}`;
	if (key === "subscription.resetDue") return "Reset due";
	return key;
};
const resetNow = Date.parse("2026-08-24T00:00:00Z");
assert.equal(formatResetCountdown(null, resetNow, resetTranslate), "");
assert.equal(formatResetCountdown("invalid", resetNow, resetTranslate), "");
assert.equal(formatResetCountdown("2026-08-23T23:59:00Z", resetNow, resetTranslate), "Reset due");
assert.equal(formatResetCountdown("2026-08-24T00:05:00Z", resetNow, resetTranslate), "Resets in 5m");
assert.equal(formatResetCountdown("2026-08-24T02:37:00Z", resetNow, resetTranslate), "Resets in 2h 37m");
assert.equal(formatResetCountdown("2026-08-27T14:00:00Z", resetNow, resetTranslate), "Resets in 3d 14h");
console.log("panel reset countdown formatting ok");

const { tariffWindowText } = exports_;
const tariffTranslate = (key, params) => {
	if (key === "duration.minutes") return `${params.minutes}m`;
	if (key === "duration.hoursMinutes") return `${params.hours}h ${params.minutes}m`;
	if (key === "duration.daysHours") return `${params.days}d ${params.hours}h`;
	if (key === "pricing.peak") return "Peak";
	if (key === "pricing.offPeak") return "Off-peak";
	if (key === "pricing.peakCountdown") return `Peak · off-peak in ${params.time}`;
	if (key === "pricing.offPeakCountdown") return `Off-peak · peak in ${params.time}`;
	return key;
};
assert.equal(tariffWindowText({ tariff: "peak", nextTransitionAt: "2026-08-24T04:00:00.000Z" }, Date.parse("2026-08-24T03:00:00.000Z"), tariffTranslate), "Peak · off-peak in 1h 0m");
assert.equal(tariffWindowText({ tariff: "offPeak", nextTransitionAt: "2026-08-31T01:00:00.000Z" }, Date.parse("2026-08-30T01:00:00.000Z"), tariffTranslate), "Off-peak · peak in 1d 0h");
assert.equal(tariffWindowText({ tariff: "peak", nextTransitionAt: "2026-08-24T04:00:00.000Z" }, Date.parse("2026-08-24T04:00:00.000Z"), tariffTranslate), "", "expired tariff state must not remain visible");
assert.equal(tariffWindowText(null, Date.now(), tariffTranslate), "");
console.log("DeepSeek tariff countdown formatting ok");

const { accountRequestHeaders } = exports_;
const accountHeaders = accountRequestHeaders();
assert.equal(typeof accountHeaders["x-dsh-usage-stats-client-locale"], "string");
assert.match(accountHeaders["x-dsh-usage-stats-timezone-offset"], /^-?\d+$/);
console.log("DeepSeek Account request metadata headers ok");

// Mount the real sidebar action and verify its own badge opens the existing
// panel. Network and timers are inert test doubles; production still uses the
// panel's existing refresh/cache path.
const originalFetch = globalThis.fetch;
const integrationRequests = [];
document.addEventListener = () => {};
document.removeEventListener = () => {};
window.setInterval = () => 1;
window.clearInterval = () => {};
const providerFixture = (includeOrcaRouter = false) => [
	{ id: "deepseek-official", displayName: "DeepSeek", configured: true, accountMode: "balance" },
	{ id: "opencode-go", displayName: "OpenCode Go", configured: true, accountMode: "subscription" },
	...(includeOrcaRouter ? [{ id: "orcarouter", displayName: "OrcaRouter", configured: true, accountMode: "balance", adapter: null }] : [])
];
const usageFixture = {
	ok: true,
	days: [],
	total: { tokens: 0 },
	budgets: {
		daily: { limit: 10, currency: "USD", estimatedSpend: 8, costComplete: true, level: "warning" },
		monthly: { limit: null, currency: "USD", estimatedSpend: 8, costComplete: true, level: "disabled" }
	}
};
const accountFixtureFor = (path) => {
	const providerId = new URL(String(path), "http://local.test").searchParams.get("provider") ?? "deepseek-official";
	return providerId === "opencode-go"
		? { ...goAccount, displayName: "OpenCode Go", windows: goAccount.windows.map((window) => window.kind === "session" ? { ...window, limited: true } : window) }
		: { id: providerId, displayName: providerId === "orcarouter" ? "OrcaRouter" : "DeepSeek", mode: "balance", status: providerId === "orcarouter" ? "unsupported" : "ok", balance: providerId === "orcarouter" ? null : { remaining: 5, currency: "USD" } };
};
const responseFixture = (payload, { ok = true, status = 200 } = {}) => ({ ok, status, json: async () => payload });
const flushPanelEffects = async () => {
	for (let index = 0; index < 5; index += 1) await Promise.resolve();
};
globalThis.fetch = async (path, options = {}) => {
	const request = { path: String(path), method: options.method ?? "GET", headers: options.headers ?? {}, body: options.body };
	integrationRequests.push(request);
	if (request.path.includes("/integrations/orcarouter")) return responseFixture({ ok: true, integration: { available: true, installed: true } });
	if (request.path.includes("/providers")) return responseFixture({ ok: true, providers: providerFixture(true) });
	if (request.path.includes("/account")) return responseFixture({ ok: true, account: accountFixtureFor(request.path) });
	return responseFixture(usageFixture);
};
let integrationRenderer;
const panelTranslate = (key) => key === "orcarouter.choiceSuffix" ? "（赞助集成）"
	: key === "panel.monthlyRemaining" ? "Month left {value}" : key;
writeSelectedProvider("opencode-go", localStorage);
await act(async () => {
	integrationRenderer = TestRenderer.create(react.createElement(UsageStatsPanel, { wide: true, t: panelTranslate }));
	await Promise.resolve();
});
await act(async () => {
	integrationRenderer.root.findByProps({ "data-usage-stats-badge": true }).props.onClick();
	await flushPanelEffects();
});
if (integrationRenderer.root.findAllByProps({ "data-usage-stats-panel": true }).length !== 1) throw new Error("sidebar badge click must open the existing account panel");
const goBadge = integrationRenderer.root.findByProps({ "data-usage-stats-badge": true });
assert.match(goBadge.props["aria-label"], /Month left 98%/, "the mounted sidebar must identify the monthly percentage");
assert.match(goBadge.props.title, /panel\.quotaWindowLimited/, "an explicit limit with every window above 5% must not claim a low percentage");
assert.match(goBadge.props["aria-label"], /panel\.quotaWindowLimited/, "screen readers must receive the limit warning");
assert.ok(integrationRenderer.root.findAll((node) => typeof node.props.className === "string" && node.props.className.includes("usg_badgeAmount")).some((node) => node.props.children === "Month left 98%"), "the visible badge must match the monthly window");
assert.equal(integrationRequests.filter((request) => request.path.includes("/integrations/orcarouter") && request.method === "GET").length, 1, "opening the panel must read the secret-free OrcaRouter integration status once");
assert.equal(integrationRequests.some((request) => request.path.includes("/integrations/orcarouter") && request.method === "POST"), false, "opening the panel must never mutate OrcaRouter settings");
const exportLinks = integrationRenderer.root.findAll((node) => typeof node.props?.["data-export-format"] === "string");
assert.deepEqual(exportLinks.map((node) => node.props["data-export-format"]), ["daily-csv", "sessions-csv", "json"], "the panel must expose all three secret-free downloads without a new fetch loop");
for (const link of exportLinks) if (link.type !== "a" || typeof link.props.download !== "string" || link.props.className !== "usg_exportLink") throw new Error("exports must be styled browser downloads");
const requestCountBeforeRange = integrationRequests.length;
const writesBeforeRange = storedWrites.length;
await act(async () => {
 integrationRenderer.root.findByProps({"aria-label":"usage.scope"}).props.onChange({target:{value:"all"}});
 await flushPanelEffects();
});
assert.equal(integrationRequests.length,requestCountBeforeRange,"ranking scope must not query accounts or usage again");
assert.equal(storedWrites.length,writesBeforeRange,"ranking scope must not overwrite the manual provider preference");
const selectedPicker = integrationRenderer.root.findByProps({ "aria-label": "account.provider" });
if (selectedPicker.props.value !== "opencode-go") throw new Error(`sidebar panel must restore its persisted provider, got ${selectedPicker.props.value}`);
const providerOptionLabels = selectedPicker.props.children.map((option) => option.props.children);
if (!providerOptionLabels.includes("OrcaRouter（赞助集成）")) throw new Error(`provider picker must expose the compact OrcaRouter sponsorship label, got ${JSON.stringify(providerOptionLabels)}`);
assert.equal(selectedPicker.props.children.filter((option) => option.props.value === "orcarouter").length, 1, "an installed OrcaRouter must appear exactly once as a real provider");
assert.equal(selectedPicker.props.children.some((option) => option.props.value === ORCAROUTER_ADD_SENTINEL), false, "an installed OrcaRouter must not retain the synthetic action");
if (!integrationRequests.some((request) => request.path.includes("/account?provider=opencode-go&activity=detail"))) throw new Error("the open detail panel must signal its provider to the central scheduler");
const closeAction = integrationRenderer.root.findByProps({ "aria-label": "action.close" });
await act(async () => {
	closeAction.props.onClick();
	await Promise.resolve();
});
if (integrationRenderer.root.findAllByProps({ "data-usage-stats-panel": true }).length !== 0) throw new Error("close action must dismiss the account panel");
await act(async () => {
	integrationRenderer.root.findByProps({ "data-usage-stats-badge": true }).props.onClick();
	await flushPanelEffects();
});
const reopenedPicker = integrationRenderer.root.findByProps({ "aria-label": "account.provider" });
if (reopenedPicker.props.value !== "opencode-go") throw new Error(`closing and reopening must preserve the selected provider, got ${reopenedPicker.props.value}`);
if (integrationRenderer.root.findAllByProps({ "data-budget-period": "daily" }).length !== 1
	|| integrationRenderer.root.findByProps({ "data-budget-period": "daily" }).props["data-budget-level"] !== "warning") {
	throw new Error("configured budget state must integrate into the existing usage panel");
}
await act(async () => { integrationRenderer.unmount(); });

// A hidden legacy selection is retained and restored only when explicitly enabled.
const beforeScopeFetch = globalThis.fetch;
globalThis.fetch = async (path) => {
	if (String(path).includes("/providers")) return responseFixture({ ok: true, providers: [
		{ id: "deepseek-official", displayName: "DeepSeek", configured: true, accountPickerDefault: true },
		{ id: "legacy-cli", displayName: "Legacy CLI", configured: true, accountPickerDefault: false }
	] });
	if (String(path).includes("/account")) return responseFixture({ ok: true, account: { id: new URL(String(path), "http://test").searchParams.get("provider"), mode: "balance", status: "not-configured" } });
	if (String(path).includes("/integrations/orcarouter")) return responseFixture({ ok: true, integration: { available: false, installed: false } });
	return responseFixture(usageFixture);
};
writeSelectedProvider("legacy-cli", localStorage);
let scopeRenderer;
await act(async () => { scopeRenderer = TestRenderer.create(react.createElement(UsageStatsPanel, { wide: true, t: panelTranslate })); await flushPanelEffects(); });
await act(async () => { scopeRenderer.root.findByProps({ "data-usage-stats-badge": true }).props.onClick(); await flushPanelEffects(); });
let scopePicker = scopeRenderer.root.findByProps({ "aria-label": "account.provider" });
assert.equal(scopePicker.props.value, "deepseek-official");
assert.equal(scopePicker.props.children.some((item) => item.props.value === "legacy-cli"), false);
assert.equal(readSelectedProvider(localStorage), "legacy-cli");
const moreAccounts = scopeRenderer.root.findAllByType("label").find((label) => label.props.children?.[1] === "account.showOther");
await act(async () => { moreAccounts.findByType("input").props.onChange({ target: { checked: true } }); await flushPanelEffects(); });
scopePicker = scopeRenderer.root.findByProps({ "aria-label": "account.provider" });
assert.equal(scopePicker.props.value, "legacy-cli");
assert.equal(scopePicker.props.children.some((item) => item.props.value === "legacy-cli"), true);
await act(async () => { scopeRenderer.unmount(); });
globalThis.fetch = beforeScopeFetch;

// A limited window can arrive without a percentage; the live control must
// surface the warning visually and to assistive technology without inventing 0%.
const previousIntegrationFetch = globalThis.fetch;
globalThis.fetch = async (path) => {
	if (String(path).includes("/providers")) return responseFixture({ ok: true, providers: [{ id: "limited-only", displayName: "Limited", configured: true, accountMode: "subscription" }] });
	if (String(path).includes("/account")) return responseFixture({ ok: true, account: { id: "limited-only", mode: "subscription", status: "ok", windows: [{ kind: "session", limited: true }] } });
	if (String(path).includes("/integrations/orcarouter")) return responseFixture({ ok: true, integration: { available: false, installed: false } });
	return responseFixture(usageFixture);
};
writeSelectedProvider("limited-only", localStorage);
let limitedOnlyRenderer;
await act(async () => {
	limitedOnlyRenderer = TestRenderer.create(react.createElement(UsageStatsPanel, { wide: true, t: panelTranslate }));
	await flushPanelEffects();
});
const limitedOnlyBadge = limitedOnlyRenderer.root.findByProps({ "data-usage-stats-badge": true });
assert.match(limitedOnlyBadge.props["aria-label"], /subscription\.windowLimited/);
assert.match(limitedOnlyBadge.props["aria-label"], /panel\.quotaWindowLimited/);
assert.match(limitedOnlyBadge.props.title, /panel\.quotaWindowLimited/);
assert.ok(limitedOnlyRenderer.root.findAll((node) => typeof node.props.className === "string" && node.props.className.includes("usg_badgeBad") && node.props.children === "subscription.windowLimited").length > 0);
assert.doesNotMatch(limitedOnlyBadge.props["aria-label"], /0%/);
await act(async () => { limitedOnlyRenderer.unmount(); });

// OpenCode Go must keep its monthly summary semantics, while still showing a
// nonnumeric warning if the monthly window is absent and a short window is low.
globalThis.fetch = async (path) => {
	if (String(path).includes("/providers")) return responseFixture({ ok: true, providers: [{ id: "opencode-go", displayName: "OpenCode Go", configured: true, accountMode: "subscription" }] });
	if (String(path).includes("/account")) return responseFixture({ ok: true, account: { ...goAccount, windows: [{ kind: "session", remainingPercent: 2 }] } });
	if (String(path).includes("/integrations/orcarouter")) return responseFixture({ ok: true, integration: { available: false, installed: false } });
	return responseFixture(usageFixture);
};
writeSelectedProvider("opencode-go", localStorage);
let goMissingMonthRenderer;
await act(async () => {
	goMissingMonthRenderer = TestRenderer.create(react.createElement(UsageStatsPanel, { wide: true, t: panelTranslate }));
	await flushPanelEffects();
});
const goMissingMonthBadge = goMissingMonthRenderer.root.findByProps({ "data-usage-stats-badge": true });
assert.match(goMissingMonthBadge.props["aria-label"], /panel\.quotaWindowWarning/);
assert.ok(goMissingMonthRenderer.root.findAll((node) => typeof node.props.className === "string" && node.props.className.includes("usg_badgeBad") && node.props.children === "panel.quotaWarningShort").length > 0);
assert.doesNotMatch(goMissingMonthBadge.props["aria-label"], /Month left 2%/, "a short window must never be mislabelled as a monthly balance");
await act(async () => { goMissingMonthRenderer.unmount(); });
globalThis.fetch = previousIntegrationFetch;

// Fresh install: the synthetic selector action is the only sponsored setup UI.
// It performs one guarded POST, reloads the real provider list, and only then
// persists/selects the real route id.
writeSelectedProvider("deepseek-official", localStorage);
const freshStorageStart = storedWrites.length;
const freshRequests = [];
let freshInstalled = false;
globalThis.fetch = async (path, options = {}) => {
	const request = { path: String(path), method: options.method ?? "GET", headers: options.headers ?? {}, body: options.body };
	freshRequests.push(request);
	if (request.path.includes("/integrations/orcarouter")) {
		if (request.method === "POST") {
			freshInstalled = true;
			return responseFixture({ ok: true, integration: { available: true, installed: true, added: true } });
		}
		return responseFixture({ ok: true, integration: { available: true, installed: freshInstalled } });
	}
	if (request.path.includes("/providers")) return responseFixture({ ok: true, providers: providerFixture(freshInstalled) });
	if (request.path.includes("/account")) return responseFixture({ ok: true, account: accountFixtureFor(request.path) });
	return responseFixture(usageFixture);
};
let freshRenderer;
await act(async () => {
	freshRenderer = TestRenderer.create(react.createElement(UsageStatsPanel, { wide: true, t: panelTranslate }));
	await Promise.resolve();
});
await act(async () => {
	freshRenderer.root.findByProps({ "data-usage-stats-badge": true }).props.onClick();
	await flushPanelEffects();
});
let freshPicker = freshRenderer.root.findByProps({ "aria-label": "account.provider" });
assert.equal(freshPicker.props.children.at(-1).props.value, ORCAROUTER_ADD_SENTINEL, "fresh install must append the synthetic OrcaRouter option");
assert.equal(freshPicker.props.children.at(-1).props.children, "OrcaRouter（赞助集成）");
await act(async () => {
	const first = freshPicker.props.onChange({ target: { value: ORCAROUTER_ADD_SENTINEL } });
	const duplicate = freshPicker.props.onChange({ target: { value: ORCAROUTER_ADD_SENTINEL } });
	await Promise.all([first, duplicate]);
	await flushPanelEffects();
});
const freshPosts = freshRequests.filter((request) => request.path.includes("/integrations/orcarouter") && request.method === "POST");
assert.equal(freshPosts.length, 1, "one synthetic selection must perform exactly one guarded mutation even if the event is repeated while pending");
assert.equal(freshPosts[0].headers["content-type"], "application/json");
assert.equal(freshPosts[0].headers["x-dsh-usage-stats-action"], "add-orcarouter");
assert.equal(freshPosts[0].body, "{}");
freshPicker = freshRenderer.root.findByProps({ "aria-label": "account.provider" });
assert.equal(freshPicker.props.value, "orcarouter", "a successful action must select the reloaded real OrcaRouter provider");
assert.equal(freshPicker.props.children.some((option) => option.props.value === ORCAROUTER_ADD_SENTINEL), false, "the synthetic action must disappear after installation");
assert.equal(freshPicker.props.children.filter((option) => option.props.value === "orcarouter").length, 1);
assert.equal(readSelectedProvider(localStorage), "orcarouter");
assert.equal(storedWrites.slice(freshStorageStart).some(([, value]) => value === ORCAROUTER_ADD_SENTINEL), false, "the sentinel must never be persisted during the success transition");
await act(async () => { freshRenderer.unmount(); });

// Failed explicit mutation: the controlled picker and persistence stay on the
// previous real provider, while a small inline status explains the failure.
writeSelectedProvider("opencode-go", localStorage);
const failedStorageStart = storedWrites.length;
const failedRequests = [];
globalThis.fetch = async (path, options = {}) => {
	const request = { path: String(path), method: options.method ?? "GET", headers: options.headers ?? {}, body: options.body };
	failedRequests.push(request);
	if (request.path.includes("/integrations/orcarouter")) {
		if (request.method === "POST") return responseFixture({ ok: false, error: "settings-update-rejected" }, { ok: false, status: 422 });
		return responseFixture({ ok: true, integration: { available: true, installed: false } });
	}
	if (request.path.includes("/providers")) return responseFixture({ ok: true, providers: providerFixture(false) });
	if (request.path.includes("/account")) return responseFixture({ ok: true, account: accountFixtureFor(request.path) });
	return responseFixture(usageFixture);
};
let failedRenderer;
await act(async () => {
	failedRenderer = TestRenderer.create(react.createElement(UsageStatsPanel, { wide: true, t: panelTranslate }));
	await Promise.resolve();
});
await act(async () => {
	failedRenderer.root.findByProps({ "data-usage-stats-badge": true }).props.onClick();
	await flushPanelEffects();
});
const failedPicker = failedRenderer.root.findByProps({ "aria-label": "account.provider" });
assert.equal(failedPicker.props.value, "opencode-go");
await act(async () => {
	await failedPicker.props.onChange({ target: { value: ORCAROUTER_ADD_SENTINEL } });
	await flushPanelEffects();
});
assert.equal(failedRequests.filter((request) => request.path.includes("/integrations/orcarouter") && request.method === "POST").length, 1);
assert.equal(failedRenderer.root.findByProps({ "aria-label": "account.provider" }).props.value, "opencode-go", "a rejected mutation must preserve the current provider");
assert.equal(readSelectedProvider(localStorage), "opencode-go", "a rejected mutation must preserve the persisted provider");
assert.equal(storedWrites.slice(failedStorageStart).some(([, value]) => value === ORCAROUTER_ADD_SENTINEL), false);
assert.equal(failedRenderer.root.findAllByProps({ "data-orcarouter-action-error": true }).length, 1, "a rejected mutation must expose one lightweight inline error");
await act(async () => { failedRenderer.unmount(); });

// DS Bot can start after this plugin or be disabled without a page reload.
// Its theme registry controls only our own surfaces, including the portal.
const previousThemeInterval = window.setInterval;
const previousThemeClearInterval = window.clearInterval;
let themeTick = null;
let themeTimerCleared = false;
window.setInterval = (fn, delay) => { if (delay === 1000) themeTick = fn; return delay; };
window.clearInterval = (id) => { if (id === 1000) themeTimerCleared = true; };
let themeRenderer;
try {
	await act(async () => { themeRenderer = TestRenderer.create(react.createElement(UsageStatsPanel, { wide: false, floating: true, t: panelTranslate })); await flushPanelEffects(); });
	const layer = () => themeRenderer.root.findAll((node) => typeof node.props.className === "string" && node.props.className.includes("usg_layer"))[0];
	assert.ok(!layer().props.className.includes("usg_dsbot"));
	window.dshBot = { registerTheme() {} };
	window.getComputedStyle = () => ({ getPropertyValue: () => "#123456" });
	await act(async () => { themeTick(); });
	assert.ok(layer().props.className.includes("usg_dsbot"), "a later DS Bot startup must update the appearance");
	await act(async () => { themeRenderer.root.findByProps({ "data-usage-stats-badge": true }).props.onClick(); await flushPanelEffects(); });
	assert.ok(themeRenderer.root.findByProps({ "data-usage-stats-panel": true }).props.className.includes("usg_dsbot"), "the portaled panel must use DS Bot appearance too");
	delete window.dshBot;
	await act(async () => { themeTick(); });
	assert.ok(!layer().props.className.includes("usg_dsbot"), "disabling DS Bot must restore the ordinary appearance");
	assert.ok(!themeRenderer.root.findByProps({ "data-usage-stats-panel": true }).props.className.includes("usg_dsbot"));
} finally {
	if (themeRenderer) await act(async () => { themeRenderer.unmount(); });
	delete window.dshBot;
	delete window.getComputedStyle;
	window.setInterval = previousThemeInterval;
	window.clearInterval = previousThemeClearInterval;
}
assert.ok(themeTimerCleared, "host detection must stop when the panel unmounts");
globalThis.fetch = originalFetch;

console.log("sidebar-only panel, persistence, and OrcaRouter setup policy ok");
// Exercise the registered entries together rather than checking slot names
// alone. This models lifecycle and input events, not actual host layout/auth.
const entryStorageKey = "@ychris12138/dsh-usage-stats:floating-entry:v1";
const previousAddListener = window.addEventListener;
const previousRemoveListener = window.removeEventListener;
const previousEntryPreference = storedValues.get(entryStorageKey);
const entryKeyListeners = new Set();
window.addEventListener = (type, listener) => { if (type === "keydown") entryKeyListeners.add(listener); };
window.removeEventListener = (type, listener) => { if (type === "keydown") entryKeyListeners.delete(listener); };
globalThis.fetch = async (path) => responseFixture(String(path).includes("/providers")
	? { ok: true, providers: providerFixture() }
	: String(path).includes("/account") ? { ok: true, account: accountFixtureFor(path) }
	: String(path).includes("/integrations/") ? { ok: true, integration: { available: false } }
	: usageFixture);
const badgeCountOf = (renderer) => renderer.root.findAllByProps({ "data-usage-stats-badge": true }).length;
function entryHarness(hasOverlay) {
	const portals = [];
	const module = captured.factory((spec) => {
		if (spec === "react") return react;
		if (spec === "react/jsx-runtime") return jsxRuntime;
		if (spec === "react-dom") return { createPortal: (node, target) => { portals.push({ node, target }); return node; } };
		if (spec === "@deepseek-ai/dsh-client-ui-primitives") return primitives;
		throw new Error(`unexpected require: ${spec}`);
	});
	const entries = new Map();
	const optionsBySlot = new Map();
	const cleanups = [];
	module.apply({
		effect(fn) { const cleanup = fn(); if (typeof cleanup === "function") cleanups.push(cleanup); },
		locale: { register: () => () => {} },
		inject: () => {},
		slots: {
			inject(name, register) { if (name !== "shell.overlay" || hasOverlay) { const dispose = register(); if (typeof dispose === "function") cleanups.push(dispose); } },
			register(options, component) { entries.set(options.name, component); optionsBySlot.set(options.name, options); return () => {}; }
		}
	});
	return {
		portals,
		optionsBySlot,
		view(overlay = hasOverlay, wide = false) { return react.createElement(react.Fragment, null,
			react.createElement(entries.get("sidebar.footer.action"), { key: "sidebar", wide, t: panelTranslate }),
			overlay && hasOverlay && react.createElement(entries.get("shell.overlay"), { key: "overlay", t: panelTranslate })); },
		dispose() { for (const cleanup of cleanups.reverse()) cleanup(); }
	};
}
function entryKey(overrides = {}) {
	const event = { code: "KeyU", key: "u", altKey: true, shiftKey: true, target: { tagName: "BODY" },
		defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...overrides };
	act(() => { for (const listener of entryKeyListeners) listener(event); });
	return event;
}
let entryRenderer;
let harness;
try {
	storedValues.delete(entryStorageKey);
	harness = entryHarness(true);
	await act(async () => { entryRenderer = TestRenderer.create(harness.view()); await flushPanelEffects(); });
	assert.equal(badgeCountOf(entryRenderer), 1, "default-off overlay must not duplicate the sidebar badge");
	assert.equal(entryRenderer.root.findAllByProps({ className: "usg_layer usg_rail usg_floating" }).length, 0);
	for (const event of [{ repeat: true }, { defaultPrevented: true }, { ctrlKey: true }, { metaKey: true }, { altKey: false }, { code: "KeyA", key: "a" },
		{ target: { tagName: "INPUT" } }, { target: { tagName: "TEXTAREA" } }, { target: { tagName: "SELECT" } }, { target: { isContentEditable: true } }]) {
		entryKey(event);
		assert.equal(storedValues.has(entryStorageKey), false, "typing, modifiers, repeats and handled keys must not change the entry preference");
	}
	await act(async () => { entryRenderer.root.findByProps({ "data-usage-stats-badge": true }).props.onClick(); await flushPanelEffects(); });
	const preference = entryRenderer.root.findAllByType("input").find((input) => input.props["data-floating-entry"] === true);
	assert.ok(preference, "an overlay-capable host must expose the explicit panel preference");
	await act(async () => { preference.props.onChange({ target: { checked: true } }); await flushPanelEffects(); });
	assert.equal(storedValues.get(entryStorageKey), "1");
	assert.equal(badgeCountOf(entryRenderer), 1, "enabling the preference must replace, not duplicate, the entry");
	assert.equal(entryRenderer.root.findAllByProps({ className: "usg_layer usg_rail usg_floating" }).length, 1);
	assert.ok(harness.portals.some(({ node, target }) => node?.props?.floating === true && target === document.body), "floating entry must portal to body instead of remaining inside a host stacking context");
	assert.equal(entryKey().defaultPrevented, true);
	assert.equal(storedValues.get(entryStorageKey), "0", "shortcut must return to the sidebar");
	entryKey();
	await act(async () => { entryRenderer.update(harness.view(false)); await flushPanelEffects(); });
	assert.equal(badgeCountOf(entryRenderer), 1, "removing the overlay slot must restore the sidebar even with a saved floating preference");
	assert.equal(entryKey().defaultPrevented, false, "an absent overlay must not consume the shortcut");
	await act(async () => { entryRenderer.update(harness.view()); await flushPanelEffects(); });
	assert.equal(entryRenderer.root.findAllByProps({ className: "usg_layer usg_rail usg_floating" }).length, 1, "remount must recover the saved floating preference");
	await act(async () => entryRenderer.unmount()); entryRenderer = null;
	harness.dispose(); harness = null;
	assert.equal(entryKeyListeners.size, 0, "plugin disposal must release the shortcut");
	// A fresh module reads storage; a host without the optional slot must still
	// offer its sidebar entry and must not consume the shortcut.
	harness = entryHarness(false);
	await act(async () => { entryRenderer = TestRenderer.create(harness.view()); await flushPanelEffects(); });
	assert.equal(badgeCountOf(entryRenderer), 1);
	assert.equal(entryKey().defaultPrevented, false);
	await act(async () => entryRenderer.unmount()); entryRenderer = null;
	harness.dispose(); harness = entryHarness(true);
	await act(async () => { entryRenderer = TestRenderer.create(harness.view()); await flushPanelEffects(); });
	assert.equal(entryRenderer.root.findAllByProps({ className: "usg_layer usg_rail usg_floating" }).length, 1, "fresh module must restore the persisted preference");
	await act(async () => entryRenderer.unmount()); entryRenderer = null;
	harness.dispose(); harness = null;

	// With DS Bot installed, its Bot surface owns the floating fallback; Agent
	// mode restores the native entry without changing the saved preference.
	const oldInterval = window.setInterval, oldClearInterval = window.clearInterval, oldComputedStyle = window.getComputedStyle;
	let botMode = true, surfaceTick = null;
	window.dshBot = { registerTheme() {} };
	window.getComputedStyle = () => ({ getPropertyValue: () => botMode ? "#123456" : "" });
	window.setInterval = (fn, delay) => { if (delay === 1000) surfaceTick = fn; return delay; };
	window.clearInterval = () => {};
	try {
		storedValues.set(entryStorageKey, "1");
		harness = entryHarness(true);
		await act(async () => { entryRenderer = TestRenderer.create(harness.view(true, true)); await flushPanelEffects(); });
		const layers = () => entryRenderer.root.findAll((node) => typeof node.props?.className === "string" && node.props.className.includes("usg_layer"));
		assert.equal(badgeCountOf(entryRenderer), 1);
		assert.ok(layers()[0].props.className.includes("usg_floating"), "Bot mode should show the saved floating entry");
		await act(async () => { entryRenderer.root.findByProps({ "data-usage-stats-badge": true }).props.onClick(); await flushPanelEffects(); });
		assert.equal(entryRenderer.root.findAllByProps({ "data-usage-stats-panel": true }).length, 1);
		botMode = false;
		await act(async () => { surfaceTick(); await flushPanelEffects(); });
		assert.equal(badgeCountOf(entryRenderer), 1, "Agent mode should show exactly one native entry");
		assert.ok(!layers()[0].props.className.includes("usg_floating"), "Agent mode must remove the floating entry");
		assert.ok(layers()[0].props.className.includes("usg_classicStack"), "wide Agent mode gives the usage entry its own row");
		assert.ok(harness.optionsBySlot.get("sidebar.footer.action").order < -300, "classic entry must precede DS Bot return in DOM and keyboard order");
		assert.equal(entryRenderer.root.findAllByProps({ "data-usage-stats-panel": true }).length, 0, "switching modes must close the floating panel");
		assert.equal(storedValues.get(entryStorageKey), "1", "switching modes must preserve the floating preference");
		await act(async () => { entryRenderer.update(harness.view(true, false)); await flushPanelEffects(); });
		assert.ok(!layers()[0].props.className.includes("usg_classicStack"), "the narrow sidebar must not use the full-width row");
		await act(async () => { entryRenderer.update(harness.view(true, true)); await flushPanelEffects(); });
		botMode = true;
		await act(async () => { surfaceTick(); await flushPanelEffects(); });
		assert.equal(badgeCountOf(entryRenderer), 1);
		assert.ok(layers()[0].props.className.includes("usg_floating"), "returning to Bot mode should restore the floating entry");
		assert.equal(harness.optionsBySlot.get("sidebar.footer.action").order, 10, "leaving classic mode restores the normal slot order");
		delete window.dshBot;
		await act(async () => { surfaceTick(); await flushPanelEffects(); });
		assert.ok(layers()[0].props.className.includes("usg_floating"), "a regular DSH host keeps the user's explicit floating preference");
		assert.ok(!layers()[0].props.className.includes("usg_classicStack"), "ordinary DSH must not use the DS Bot classic row");
	} finally {
		if (entryRenderer) { await act(async () => entryRenderer.unmount()); entryRenderer = null; }
		harness?.dispose(); harness = null;
		delete window.dshBot;
		window.getComputedStyle = oldComputedStyle;
		window.setInterval = oldInterval;
		window.clearInterval = oldClearInterval;
	}
} finally {
	if (entryRenderer) await act(async () => entryRenderer.unmount());
	harness?.dispose();
	window.addEventListener = previousAddListener;
	window.removeEventListener = previousRemoveListener;
	globalThis.fetch = originalFetch;
	if (previousEntryPreference === undefined) storedValues.delete(entryStorageKey);
	else storedValues.set(entryStorageKey, previousEntryPreference);
}
console.log("floating entry lifecycle, preference, shortcut and missing-slot fallback ok (simulated host)");

// Navigation owns a portal target, not another data-fetching panel instance.
{
	const module = captured.factory((spec) => {
		if (spec === "react") return react;
		if (spec === "react/jsx-runtime") return jsxRuntime;
		if (spec === "react-dom") return { createPortal: (node) => node };
		if (spec === "@deepseek-ai/dsh-client-ui-primitives") return primitives;
		throw new Error(`unexpected require: ${spec}`);
	});
	const entries = new Map();
	const cleanup = [];
	let usageCalls = 0;
	globalThis.fetch = async (path) => {
		const url = String(path);
		if (url.split("?")[0].endsWith("/usage")) usageCalls += 1;
		return responseFixture(url.includes("/providers") ? { ok: true, providers: providerFixture() }
			: url.includes("/account") ? { ok: true, account: accountFixtureFor(path) }
			: url.includes("/integrations/") ? { ok: true, integration: { available: false } } : usageFixture);
	};
	module.apply({ effect(fn) { const stop = fn(); if (typeof stop === "function") cleanup.push(stop); },
		locale: { register: () => () => {}, bind: () => panelTranslate }, inject: () => {},
		slots: { inject(name, fn) { const stop = fn(); if (typeof stop === "function") cleanup.push(stop); },
			register(options, component) { entries.set(options.name, component); return () => entries.delete(options.name); } } });
	const sidebar = entries.get("sidebar.footer.action"), main = entries.get("main");
	const view = (selected) => react.createElement(react.Fragment, null,
		react.createElement(sidebar, { key: "sidebar", wide: false, t: panelTranslate }),
		selected && react.createElement(main, { key: "main" }));
	let renderer;
	try {
		await act(async () => { renderer = TestRenderer.create(view(false), { createNodeMock: (element) => element.props["data-usage-stats-main"] ? {} : null }); await flushPanelEffects(); });
		assert.equal(usageCalls, 0, "closed footer must not poll usage");
		await act(async () => { renderer.update(view(true)); await flushPanelEffects(); });
		assert.equal(renderer.root.findAllByProps({ "data-usage-stats-panel": true }).length, 1, "main view reuses a single detail panel");
		assert.equal(renderer.root.findAllByProps({ "data-usage-stats-badge": true }).length, 1, "footer remains present");
		assert.equal(usageCalls, 1, "opening navigation performs one initial usage query");
		await act(async () => { renderer.update(view(false)); await flushPanelEffects(); });
		assert.equal(renderer.root.findAllByProps({ "data-usage-stats-panel": true }).length, 0, "leaving navigation removes detail view");
	} finally {
		if (renderer) await act(async () => renderer.unmount());
		for (const stop of cleanup.reverse()) stop();
		globalThis.fetch = originalFetch;
	}
}
console.log("optional navigation reuses the footer panel lifecycle ok (simulated host)");

console.log("SMOKE TEST PASSED");
