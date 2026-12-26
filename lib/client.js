/**
 * dsh-usage-stats — browser half.
 *
 * Hand-written `__ModuleLoader__` bundle (no build step): a sidebar footer
 * action that opens a floating panel with provider balances, subscription
 * quota windows, a Codex-style blue daily token-usage heatmap, per-day
 * provider/model breakdowns, and cache hit rates. Data comes from the server
 * half's loopback-only endpoints via same-origin fetch.
 */
window.__ModuleLoader__.load({
	id: "@ychris12138/dsh-usage-stats",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		let react_dom = require("react-dom");
		let primitives = require("@deepseek-ai/dsh-client-ui-primitives");

		//#region icon resolution
		/**
		 * The harness icon set moved the rendered size out of the export name
		 * (`IconCloseOutline16` → `IconCloseOutlineRegular`, size as a prop) and
		 * dropped several glyphs, so a hard reference to one spelling turns a host
		 * upgrade into a render-time throw and the panel disappears. Each glyph is
		 * resolved by every known spelling, with an inline path as the last resort.
		 */
		const fallbackIcon = (path) => function FallbackIcon(props) {
			const size = props !== null && props !== void 0 && typeof props.size === "number" ? props.size : 16;
			return react.createElement("svg", {
				viewBox: "0 0 16 16",
				width: size,
				height: size,
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 1.3,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": "true"
			}, react.createElement("path", { d: path }));
		};

		// Standalone DS Bot installs bridge tokens before loading the client.
		// It exports DSH icon components but does not mount their SVG sprite.
		const standaloneBridge = typeof document !== "undefined" && !!document.querySelector?.("style[data-dsb-dsh-tokens]");
		/** First exported spelling of one glyph, or the inline fallback. */
		const resolveIcon = (names, path) => {
			if (standaloneBridge) return fallbackIcon(path);
			for (const name of names) {
				if (typeof primitives[name] === "function") return primitives[name];
			}
			return fallbackIcon(path);
		};

		const IconData = resolveIcon(["IconDataOutline16", "IconDataOutlineRegular"], "M2.5 13.5h11M4.5 13.5V8.5m4 5V4.5m4 9v-3");
		const IconRefresh = resolveIcon(["IconRefreshOutline14", "IconRefreshOutlineRegular"], "M13 8a5 5 0 1 1-1.6-3.7M13 2.5V5h-2.6");
		const IconClose = resolveIcon(["IconCloseOutline16", "IconCloseOutlineRegular"], "M4 4l8 8M12 4l-8 8");
		const IconChevronLeft = resolveIcon(["IconChevronLeftOutline14", "IconChevronLeftOutlineRegular"], "M9.5 3.5 5.5 8l4 4.5");
		const IconChevronRight = resolveIcon(["IconChevronRightOutline14", "IconChevronRightOutlineRegular"], "M6.5 3.5 10.5 8l-4 4.5");
		const Tooltip = typeof primitives.Tooltip === "function"
			? primitives.Tooltip
			: function FallbackTooltip(props) {
				return react.createElement(react.Fragment, null, props !== null && props !== void 0 ? props.children ?? null : null);
			};
		//#endregion

		//#region css
		const css = [
			".usg_layer{flex:none;align-items:center;width:calc(100% + 4px);height:42px;margin:4px -2px;display:flex;position:relative}",
			".usg_layer.usg_shared{flex:0 0 112px;width:112px;min-width:0;margin:4px 2px}",
			".usg_shared .usg_badgeCount{display:none}",
			".usg_layer.usg_floating{position:fixed;left:min(104px,calc(100vw - 52px));bottom:16px;z-index:2147483000;margin:0}",
			".usg_footerButtons{align-items:center;width:100%;display:flex}",
			".usg_badge{box-sizing:border-box;width:100%;height:42px;color:var(--dsw-alias-label-primary);cursor:pointer;background:0 0;border:none;border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-md,12px);align-items:center;gap:var(--dsh-sidebar-label-gap,6px);padding:0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));font-family:inherit;font-size:14px;display:inline-flex;overflow:hidden}",
			".usg_badge:hover{background:var(--dsw-alias-interactive-bg-hover);background-clip:padding-box}",
			".usg_badge[data-active]{background:var(--dsw-alias-interactive-bg-hover);background-clip:padding-box}",
			".usg_badgeLabel{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}",
			".usg_badgeAmount{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;flex:0 1 auto;min-width:0;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;font-size:12px;font-weight:600;line-height:16px}",
			".usg_badgeOk{color:var(--dsw-alias-state-success-primary)}",
			".usg_badgeBad{color:var(--dsw-alias-state-error-primary)}",
			".usg_badgeCount{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;flex:none;margin-left:auto;font-size:12px;line-height:16px}",
			".usg_layer.usg_rail{width:36px;height:36px;margin:0}",
			".usg_layer.usg_rail.usg_shared{flex:0 0 36px;width:36px;margin:4px 2px}",
			".usg_layer.usg_rail.usg_railStack{flex:0 0 36px;width:36px;height:80px;margin:0;margin-inline-end:-36px;align-items:flex-end;pointer-events:none}",
			".usg_railStack .usg_badge{pointer-events:auto}",
			".usg_layer.usg_rail .usg_badge{border-inline:0;border-radius:var(--dsw-radius-md,12px);justify-content:center;gap:0;width:36px;height:36px;padding:0}",
			".usg_layer.usg_rail .usg_footerButtons{flex-direction:column;gap:2px}",
			".usg_floating .usg_badge{background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-base));box-shadow:var(--dsw-elevation-prominent,var(--dsw-shadow-lv2))}",
			".usg_mainHost{height:100%;min-height:0;overflow:auto}",
			".usg_panel.usg_mainPanel{position:relative;inset:auto;width:min(100%,900px);max-height:none;margin:auto;box-shadow:none;border-radius:0}",
			".usg_mainPanel .usg_heat{max-width:480px}",
			".usg_badge:focus-visible,.usg_iconButton:focus-visible,.usg_retry:focus-visible,.usg_qianwenButton:focus-visible,.usg_exportLink:focus-visible,.usg_navButton:focus-visible,.usg_todayButton:focus-visible,.usg_back:focus-visible,.usg_providerSelect:focus-visible,.usg_cell:focus-visible,.usg_day:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}",
			// Panel surface: the official elevated-menu skin (menu colour, r12,
			// prominent elevation) that the built-in stat dialogs and menus use.
			// 0.1.7 made --dsw-specific-menu translucent (dark 0.5 / light 0.58) and
			// pairs it with `backdrop-filter: var(--dsw-menu-backdrop-filter)`
			// (blur(40px) saturate(150%)). Earlier builds define no blur token — the
			// declaration then fails at computed-value time and backdrop-filter stays
			// `none` — and keep an opaque menu colour, so the official colour shows
			// through with no version check.
			// 100 clears DSH's own chrome but loses to mobile adaptation shells, which
			// stack at 2147482000-2147482999 above the official overlay layer. Stay one
			// step under the 2147483647 ceiling.
			".usg_panel{z-index:2147483000;box-sizing:border-box;border:0;background:var(--dsw-specific-menu,var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-base)));backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent,var(--dsw-shadow-lv2));width:440px;max-width:calc(100vw - 24px);max-height:74vh;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);--usg-blue:#1f6feb;--usg-cellEmpty:rgba(128,128,128,0.16);border-radius:12px;flex-direction:column;display:flex;position:fixed;bottom:128px;left:12px;overflow:hidden}",
			// The header paints no surface of its own: an opaque band would cover the
			// glass the panel surface just established.
			".usg_header{box-sizing:border-box;border-bottom:1px solid var(--dsw-alias-border-l2);flex:none;justify-content:space-between;align-items:center;min-height:44px;padding:10px 12px;display:flex}",
			".usg_headerLeft{align-items:center;gap:8px;display:flex}",
			".usg_title{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;line-height:20px}",
			".usg_headerActions{align-items:center;gap:2px;display:flex}",
			".usg_iconButton{cursor:pointer;width:26px;height:26px;color:var(--dsw-alias-label-tertiary);background:0 0;border:none;border-radius:6px;justify-content:center;align-items:center;padding:0;display:inline-flex}",
			".usg_iconButton:hover{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-interactive-bg-hover)}",
			".usg_body{flex:1;min-height:0;padding:4px 14px 14px;overflow-y:auto}",
			".usg_section{margin-top:12px}",
			".usg_sectionTitle{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;margin:0 0 6px}",
			".usg_note{color:var(--dsw-alias-label-tertiary);margin:4px 0;font-size:12px;line-height:18px}",
			".usg_error{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);border-radius:8px;justify-content:space-between;align-items:flex-start;gap:8px;margin:4px 0;padding:7px 8px;font-size:12px;line-height:18px;display:flex}",
			".usg_retry{color:inherit;font:inherit;cursor:pointer;background:0 0;border:none;flex:none;padding:0}",
			".usg_qianwenActions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px}",
			".usg_qianwenButton{color:var(--dsw-alias-label-secondary);background:transparent;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:3px 8px;font-size:11px;line-height:16px;cursor:pointer}",
			".usg_qianwenButton:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}",
			".usg_qianwenButton:disabled{opacity:.5;cursor:default}",
			".usg_qianwenLink{color:var(--dsw-alias-brand-primary);font-size:11px;line-height:16px}",
			".usg_qianwenError{color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:16px;margin:0;flex-basis:100%;text-align:right}",
			".usg_balanceCard{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-fill-l1, transparent);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}",
			".usg_balanceMain{align-items:baseline;gap:8px;display:flex}",
			".usg_balanceAmount{color:var(--dsw-alias-label-primary);font-size:24px;font-weight:600;line-height:32px;font-variant-numeric:tabular-nums}",
			".usg_balanceStatus{align-items:center;gap:5px;font-size:12px;line-height:18px;display:inline-flex}",
			".usg_balanceOk{color:var(--dsw-alias-state-success-primary)}",
			".usg_balanceBad{color:var(--dsw-alias-state-error-primary)}",
			".usg_balanceRows{color:var(--dsw-alias-label-secondary);flex-direction:column;gap:2px;font-size:12px;line-height:18px;display:flex}",
			".usg_balanceRow{justify-content:space-between;display:flex}",
			".usg_providerPicker{align-items:center;gap:8px;margin:6px 0 8px;font-size:12px;line-height:18px;display:flex}",
			".usg_providerPickerLabel{color:var(--dsw-alias-label-tertiary);flex:none}",
			// The panel surface is translucent, so an opaque control fill would sit on
			// it as a foreign block. Controls follow the shell's glass-menu pattern
			// instead (see ModelSelect's chip): transparent fill, a hairline ring, and
			// the shared hover fill. The native option list stays opaque, because a
			// popup drawn over the page cannot inherit the panel's surface.
			".usg_providerSelect{box-sizing:border-box;min-width:0;flex:1;color:var(--dsw-alias-label-primary);background:transparent;border:0.5px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:8px;padding:4px 8px;font:inherit;font-size:12px;line-height:18px}",
			".usg_providerSelect:hover{background:var(--dsw-alias-interactive-bg-hover)}",
			".usg_providerSelect option{background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-base)));color:var(--dsw-alias-label-primary)}",
			".usg_pricingWindow{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-fill-l1,transparent);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;margin:-2px 0 8px;padding:5px 8px;font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}",
			".usg_pricingWindow[data-tariff=peak]{color:var(--dsw-alias-state-warning-primary,var(--dsw-alias-label-secondary))}",
			".usg_pricingWindow[data-tariff=offPeak]{color:var(--dsw-alias-state-success-primary,var(--dsw-alias-label-secondary))}",
			".usg_accountGrid{flex-direction:column;gap:8px;display:flex}",
			".usg_exportLinks{display:flex;flex-wrap:wrap;gap:6px}",
			".usg_exportLink{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-fill-l1,transparent);border:1px solid var(--dsw-alias-border-l2);border-radius:7px;padding:4px 7px;font-size:11px;line-height:16px;text-decoration:none}",
			".usg_exportLink:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}",
			".usg_accountCard{--usg-providerAccent:#1f6feb;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);background:linear-gradient(135deg,color-mix(in srgb,var(--usg-providerAccent) 8%,transparent),transparent 42%);border-radius:12px;padding:10px 11px;display:flex;flex-direction:column;gap:9px}",
			".usg_accountCard[data-provider=deepseek],.usg_accountCard[data-provider=deepseek-official]{--usg-providerAccent:#1f6feb}",
			".usg_accountCard[data-provider=opencode-go]{--usg-providerAccent:#00a67d}",
			".usg_accountCard[data-provider=ollama],.usg_accountCard[data-adapter=ollama]{--usg-providerAccent:#d97706}",
			".usg_accountCard[data-provider=zai],.usg_accountCard[data-provider=zai-coding-cn]{--usg-providerAccent:#7656e8}",
			".usg_accountCard[data-provider=openrouter]{--usg-providerAccent:#6366f1}",
			".usg_accountCard[data-provider=orcarouter]{--usg-providerAccent:#0891b2}",
			".usg_accountCard[data-provider=commandcode],.usg_accountCard[data-adapter=commandcode-goat]{--usg-providerAccent:#65a30d}",
			".usg_accountCard[data-provider=moonshotai],.usg_accountCard[data-provider=moonshotai-cn],.usg_accountCard[data-provider=kimi],.usg_accountCard[data-provider=kimi-coding]{--usg-providerAccent:#e07a1f}",
			".usg_accountHead{align-items:center;gap:8px;display:flex}",
			".usg_accountMark{width:24px;height:24px;color:#fff;background:var(--usg-providerAccent);border-radius:7px;justify-content:center;align-items:center;font-size:10px;font-weight:700;display:flex;box-shadow:0 4px 12px color-mix(in srgb,var(--usg-providerAccent) 25%,transparent)}",
			".usg_accountIdentity{min-width:0;flex:1;display:flex;flex-direction:column}",
			".usg_accountName{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:600;line-height:18px}",
			".usg_accountPlan{color:var(--dsw-alias-label-tertiary);text-overflow:ellipsis;white-space:nowrap;font-size:10px;line-height:14px;overflow:hidden}",
			".usg_accountStatus{color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-fill-l2);border-radius:999px;padding:2px 7px;font-size:10px;line-height:16px;white-space:nowrap}",
			".usg_accountStatus[data-status=ok]{color:var(--usg-providerAccent);background:color-mix(in srgb,var(--usg-providerAccent) 12%,transparent)}",
			".usg_accountHealth{border-top:1px solid var(--dsw-alias-border-l1);grid-template-columns:auto minmax(0,1fr);gap:3px 10px;margin:2px 0 0;padding-top:7px;display:grid}",
			".usg_accountHealth dt{color:var(--dsw-alias-label-caption);font-size:10px;line-height:15px}",
			".usg_accountHealth dd{color:var(--dsw-alias-label-secondary);min-width:0;margin:0;font-size:10px;line-height:15px;text-align:right;overflow-wrap:anywhere}",
			".usg_quotaList{flex-direction:column;gap:8px;display:flex}",
			".usg_quotaRow{display:flex;flex-direction:column;gap:4px}",
			".usg_quotaMeta{align-items:baseline;gap:8px;display:flex}",
			".usg_quotaLabel{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}",
			".usg_quotaValue{color:var(--dsw-alias-label-primary);margin-left:auto;font-size:12px;font-weight:600;line-height:16px;font-variant-numeric:tabular-nums}",
			".usg_quotaReset{color:var(--dsw-alias-label-caption);font-size:9px;line-height:14px;white-space:nowrap}",
			".usg_quotaTrack{height:6px;background:var(--dsw-alias-fill-l2);border-radius:999px;overflow:hidden}",
			".usg_quotaFill{height:100%;background:var(--usg-providerAccent);border-radius:inherit;min-width:2px;transition:width .2s ease}",
			".usg_quotaEmpty{color:var(--dsw-alias-label-tertiary);margin:0;font-size:11px;line-height:17px}",
			".usg_statsRow{display:flex;gap:8px}",
			".usg_stat{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;flex:1;flex-direction:column;gap:1px;padding:8px 10px;display:flex}",
			".usg_statValue{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:600;line-height:22px;font-variant-numeric:tabular-nums;white-space:nowrap}",
			".usg_statLabel{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}",
			".usg_hitCaption{color:var(--dsw-alias-label-tertiary);margin-top:6px;font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}",
			".usg_hitCaption b{color:var(--dsw-alias-label-secondary);font-weight:600}",
			".usg_heat{overflow-x:auto}",
			".usg_heatHeader{justify-content:space-between;align-items:center;margin-bottom:6px;display:flex}",
			".usg_heatHeader .usg_sectionTitle{flex:none;margin:0}",
			".usg_monthNav{align-items:center;gap:2px;display:flex}",
			".usg_navButton{cursor:pointer;width:24px;height:24px;color:var(--dsw-alias-label-secondary);background:0 0;border:none;border-radius:6px;justify-content:center;align-items:center;padding:0;display:inline-flex}",
			".usg_navButton:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}",
			".usg_navButton:disabled{color:var(--dsw-alias-label-caption);cursor:default}",
			".usg_monthTitle{color:var(--dsw-alias-label-primary);min-width:88px;font-size:12px;font-weight:500;line-height:24px;text-align:center;font-variant-numeric:tabular-nums}",
			".usg_todayButton{cursor:pointer;color:var(--dsw-alias-label-secondary);background:0 0;border:none;border-radius:6px;padding:0 6px;font-size:11px;line-height:24px}",
			".usg_todayButton:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}",
			".usg_monthGrid{flex-direction:column;gap:4px;width:100%;display:flex}",
			".usg_weekHeader{color:var(--dsw-alias-label-tertiary);grid-template-columns:repeat(7,1fr);gap:4px;display:grid}",
			".usg_weekLabel{font-size:10px;line-height:16px;text-align:center}",
			".usg_heatRow{grid-template-columns:repeat(7,1fr);gap:4px;display:grid}",
			".usg_cell{aspect-ratio:1/1;min-width:0;width:100%;border-radius:8px;background:var(--usg-cellEmpty);border:0;padding:0;cursor:pointer;justify-content:center;align-items:center;font-family:inherit;display:flex}",
			".usg_cell:hover{box-shadow:0 0 0 1px var(--dsw-alias-label-secondary)}",
			".usg_cellToday{box-shadow:0 0 0 1px var(--usg-blue)}",
			".usg_cellToday:hover{box-shadow:0 0 0 1px var(--usg-blue)}",
			".usg_cellSelected{box-shadow:0 0 0 2px var(--dsw-alias-label-primary)}",
			".usg_cellSelected:hover{box-shadow:0 0 0 2px var(--dsw-alias-label-primary)}",
			".usg_cellDay{font-size:12px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;pointer-events:none}",
			".usg_emptyCell{aspect-ratio:1/1;min-width:0;width:100%}",
			".usg_legend{align-items:center;gap:4px;margin-top:6px;font-size:10px;line-height:14px;color:var(--dsw-alias-label-tertiary);display:flex}",
			".usg_legendSwatch{width:10px;height:10px;border-radius:2px;background:var(--dsw-alias-fill-l2)}",
			".usg_days{flex-direction:column;display:flex}",
			".usg_day{width:100%;min-height:30px;align-items:center;gap:8px;border:0;background:0 0;border-bottom:1px solid var(--dsw-alias-border-l1);padding:5px 0;font:inherit;text-align:left;cursor:pointer;display:flex}",
			".usg_day:last-child{border-bottom:0}",
			".usg_day:hover{background:var(--dsw-alias-interactive-bg-hover)}",
			".usg_dayDate{color:var(--dsw-alias-label-secondary);flex:0 1 104px;min-width:0;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:18px;font-variant-numeric:tabular-nums;overflow:hidden}",
			".usg_dayTokens{color:var(--dsw-alias-label-primary);flex:none;min-width:84px;text-align:right;font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}",
			".usg_dayHit{color:var(--dsw-alias-label-tertiary);flex:none;width:52px;font-size:11px;line-height:18px;font-variant-numeric:tabular-nums;text-align:right}",
			".usg_dayBar{background:var(--usg-blue);border-radius:2px;height:6px;flex:1;min-width:4px;opacity:.65}",
			".usg_sessionCosts{flex-direction:column;display:flex}",
			".usg_sessionCostRow{align-items:center;gap:10px;border-bottom:1px solid var(--dsw-alias-border-l1);padding:6px 0;display:flex}",
			".usg_sessionCostRow:last-child{border-bottom:0}",
			".usg_sessionCostMain{min-width:0;flex:1;display:flex;flex-direction:column}",
			".usg_sessionCostTitle{color:var(--dsw-alias-label-secondary);text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:18px;overflow:hidden}",
			".usg_sessionCostMeta{color:var(--dsw-alias-label-caption);text-overflow:ellipsis;white-space:nowrap;font-size:10px;line-height:15px;overflow:hidden}",
			".usg_sessionCostAmount{color:var(--dsw-alias-label-primary);font-size:12px;font-weight:600;line-height:18px;font-variant-numeric:tabular-nums;white-space:nowrap}",
			".usg_detailHeader{align-items:center;gap:8px;display:flex}",
			".usg_back{cursor:pointer;width:26px;height:26px;color:var(--dsw-alias-label-secondary);background:0 0;border:none;border-radius:6px;justify-content:center;align-items:center;padding:0;display:inline-flex;flex:none}",
			".usg_back:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}",
			".usg_detailDate{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;line-height:20px}",
			".usg_detailHit{color:var(--dsw-alias-label-tertiary);margin-left:auto;font-size:11px;line-height:20px;font-variant-numeric:tabular-nums}",
			".usg_detailSummary{color:var(--dsw-alias-label-secondary);margin:6px 0 8px;font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}",
			".usg_usageScope{max-width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:4px;color:inherit;background:transparent}",
			".usg_providerUsage{margin-top:8px;min-width:0}",
			".usg_providerSummary{cursor:pointer;padding:6px 0;overflow-wrap:anywhere;font-size:12px}",
			".usg_modelRow{border:1px solid var(--dsw-alias-border-l2);border-radius:10px;margin-bottom:8px;padding:8px 10px;display:flex;flex-direction:column;gap:4px}",
			".usg_modelRow:last-child{margin-bottom:0}",
			".usg_modelHead{align-items:center;gap:8px;display:flex}",
			".usg_modelName{color:var(--dsw-alias-label-primary);min-width:0;text-overflow:ellipsis;white-space:nowrap;flex:1;font-size:12px;font-weight:500;line-height:18px;overflow:hidden}",
			".usg_modelTokens{color:var(--dsw-alias-label-primary);flex:none;font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}",
			".usg_modelHit{color:var(--dsw-alias-label-tertiary);flex:none;width:56px;font-size:11px;line-height:18px;font-variant-numeric:tabular-nums;text-align:right}",
			".usg_modelBarTrack{background:var(--dsw-alias-fill-l2);border-radius:2px;height:5px;overflow:hidden}",
			".usg_modelBar{background:var(--usg-blue);border-radius:2px;height:5px}",
			".usg_modelMeta{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}",
			".usg_footerNote{color:var(--dsw-alias-label-caption);margin-top:10px;font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}",
			// DS Bot documents the --bt-* appearance tokens. Scope the mapping to
			// our own surfaces so neither DSH nor other plugins are restyled.
			".usg_dsbot{--dsw-alias-label-primary:var(--bt-ink);--dsw-alias-label-secondary:var(--bt-ink-2);--dsw-alias-label-tertiary:var(--bt-ink-2);--dsw-alias-label-caption:var(--bt-ink-2);--dsw-alias-bg-base:var(--bt-main);--dsw-alias-bg-overlay:var(--bt-main);--dsw-alias-bg-layer-3:var(--bt-card);--dsw-alias-border-l1:var(--bt-line);--dsw-alias-border-l2:var(--bt-line);--dsw-alias-border-l3:var(--bt-line-2);--dsw-alias-interactive-bg-hover:var(--bt-hover);--dsw-alias-interactive-bg-hover-danger:var(--bt-danger-soft);--dsw-alias-fill-l1:var(--bt-card);--dsw-alias-fill-l2:var(--bt-hover);--dsw-alias-brand-primary:var(--bt-accent);--dsw-alias-state-success-primary:var(--bt-green);--dsw-alias-state-warning-primary:var(--bt-warn);--dsw-alias-state-error-primary:var(--bt-danger);--usg-blue:var(--bt-accent);--usg-cellEmpty:var(--bt-hover);color:var(--bt-ink);font-family:var(--bt-font,inherit)}",
			".usg_panel.usg_dsbot{--usg-bot-surface:color-mix(in srgb,var(--bt-main) 95%,var(--bt-ink) 5%);--usg-bot-card:color-mix(in srgb,var(--bt-card) 98%,var(--bt-ink) 2%);background:var(--usg-bot-surface);backdrop-filter:none;border:.5px solid var(--bt-line-2);box-shadow:var(--bt-dialog-shadow);border-radius:12px}",
			".usg_dsbot .usg_header{min-height:52px;padding:0 16px;border-color:var(--bt-line)}",
			".usg_dsbot .usg_title{font-size:14px;font-weight:600;line-height:20px}",
			".usg_dsbot .usg_body{padding:2px 16px 18px}",
			".usg_dsbot .usg_section{margin-top:18px}",
			".usg_dsbot .usg_sectionTitle{color:var(--bt-ink-2);font-size:12px;font-weight:600;line-height:18px;margin-bottom:8px}",
			".usg_dsbot .usg_providerPicker{margin:10px 0;gap:10px;font-size:13px}",
			".usg_dsbot .usg_providerSelect,.usg_dsbot .usg_usageScope{min-height:32px;border:1px solid var(--bt-line);border-radius:8px;background:var(--usg-bot-card);font-size:13px}",
			".usg_dsbot .usg_accountCard{background:var(--usg-bot-card);border:1px solid var(--bt-line);border-radius:12px;padding:14px;gap:10px}",
			".usg_dsbot .usg_accountMark{border-radius:8px;box-shadow:none}",
			".usg_dsbot .usg_accountName{font-size:13px;line-height:18px}",
			".usg_dsbot .usg_stat{background:var(--usg-bot-card);border:1px solid var(--bt-line);border-radius:12px;padding:10px 12px}",
			".usg_dsbot .usg_note,.usg_dsbot .usg_footerNote{font-size:12px;line-height:18px}",
			".usg_dsbot .usg_cell{border-radius:8px}",
			".usg_dsbot .usg_accountStatus[data-status=ok]{color:var(--bt-ink);background:var(--bt-hover)}",
			".usg_dsbot .usg_iconButton,.usg_dsbot .usg_back{width:28px;height:28px;border-radius:50%;corner-shape:round}",
			".usg_layer.usg_dsbot.usg_floating .usg_badge{width:36px;height:36px;border:1px solid var(--bt-line);border-radius:50%;corner-shape:round;background:var(--bt-main);box-shadow:none;color:var(--bt-ink)}",
			".usg_layer.usg_dsbot.usg_floating .usg_badge:hover{background:var(--bt-hover)}",
			".usg_layer.usg_dsbot.usg_rail:not(.usg_floating) .usg_badge{border-radius:50%;border:1px solid var(--bt-line);background:var(--bt-hover);color:var(--bt-ink-2)}",
			".usg_layer.usg_dsbot.usg_rail:not(.usg_floating) .usg_badge:is(:hover,[aria-expanded=true]){color:var(--bt-ink);background:var(--bt-active)}",
			// The DSH footer slot is a horizontal lane. In DS Bot's classic Agent
			// view only, let our wide entry take a separate row above its return
			// action. The public slot anchor scopes the host layout adjustment.
			":where(div:has(> [data-slot=\"sidebar.footer.action\"] .usg_classicStack)){flex-wrap:wrap}",
			// Three 36px actions cannot share the collapsed DSH rail. Match the
			// actual slot children, not a measurement that changes after wrapping.
			// The rule disappears when the third action or our entry unmounts.
			":where(div:has(> [data-slot=\"sidebar.footer.action\"] > .usg_collapsedRail):has(> [data-slot=\"sidebar.footer.action\"] > :nth-child(3))){max-width:48px;flex-wrap:wrap;row-gap:4px}",
			":where(div:has(> [data-slot=\"sidebar.footer.action\"] .usg_classicStack)) [data-slot=\"sidebar.footer.action\"] .usg_layer.usg_classicStack{flex:0 0 100%;width:100%;min-width:0;margin:4px 0}"
		].join("");
		const tagId = "dsh-usage-stats/UsageStats.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "@ychris12138/dsh-usage-stats";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		const S = {
			layer: "usg_layer",
			shared: "usg_shared",
			railStack: "usg_railStack",
			floating: "usg_floating",
			rail: "usg_rail",
			footerButtons: "usg_footerButtons",
			badge: "usg_badge",
			badgeLabel: "usg_badgeLabel",
			badgeAmount: "usg_badgeAmount",
			badgeOk: "usg_badgeOk",
			badgeBad: "usg_badgeBad",
			badgeCount: "usg_badgeCount",
			panel: "usg_panel",
			header: "usg_header",
			headerLeft: "usg_headerLeft",
			title: "usg_title",
			headerActions: "usg_headerActions",
			iconButton: "usg_iconButton",
			body: "usg_body",
			section: "usg_section",
			sectionTitle: "usg_sectionTitle",
			note: "usg_note",
			error: "usg_error",
			retry: "usg_retry",
			qianwenActions: "usg_qianwenActions",
			qianwenButton: "usg_qianwenButton",
			qianwenLink: "usg_qianwenLink",
			qianwenError: "usg_qianwenError",
			providerPicker: "usg_providerPicker",
			providerPickerLabel: "usg_providerPickerLabel",
			providerSelect: "usg_providerSelect",
			pricingWindow: "usg_pricingWindow",
			accountGrid: "usg_accountGrid",
			exportLinks: "usg_exportLinks",
			exportLink: "usg_exportLink",
			accountCard: "usg_accountCard",
			accountHead: "usg_accountHead",
			accountMark: "usg_accountMark",
			accountIdentity: "usg_accountIdentity",
			accountName: "usg_accountName",
			accountPlan: "usg_accountPlan",
			accountStatus: "usg_accountStatus",
			accountHealth: "usg_accountHealth",
			quotaList: "usg_quotaList",
			quotaRow: "usg_quotaRow",
			quotaMeta: "usg_quotaMeta",
			quotaLabel: "usg_quotaLabel",
			quotaValue: "usg_quotaValue",
			quotaReset: "usg_quotaReset",
			quotaTrack: "usg_quotaTrack",
			quotaFill: "usg_quotaFill",
			quotaEmpty: "usg_quotaEmpty",
			balanceCard: "usg_balanceCard",
			balanceMain: "usg_balanceMain",
			balanceAmount: "usg_balanceAmount",
			balanceStatus: "usg_balanceStatus",
			balanceOk: "usg_balanceOk",
			balanceBad: "usg_balanceBad",
			balanceRows: "usg_balanceRows",
			balanceRow: "usg_balanceRow",
			statsRow: "usg_statsRow",
			stat: "usg_stat",
			statValue: "usg_statValue",
			statLabel: "usg_statLabel",
			hitCaption: "usg_hitCaption",
			heat: "usg_heat",
			heatHeader: "usg_heatHeader",
			monthNav: "usg_monthNav",
			navButton: "usg_navButton",
			monthTitle: "usg_monthTitle",
			todayButton: "usg_todayButton",
			monthGrid: "usg_monthGrid",
			weekHeader: "usg_weekHeader",
			weekLabel: "usg_weekLabel",
			heatRow: "usg_heatRow",
			cell: "usg_cell",
			cellSelected: "usg_cellSelected",
			cellToday: "usg_cellToday",
			cellDay: "usg_cellDay",
			emptyCell: "usg_emptyCell",
			legend: "usg_legend",
			legendSwatch: "usg_legendSwatch",
			days: "usg_days",
			day: "usg_day",
			dayDate: "usg_dayDate",
			dayTokens: "usg_dayTokens",
			dayHit: "usg_dayHit",
			dayBar: "usg_dayBar",
			sessionCosts: "usg_sessionCosts",
			sessionCostRow: "usg_sessionCostRow",
			sessionCostMain: "usg_sessionCostMain",
			sessionCostTitle: "usg_sessionCostTitle",
			sessionCostMeta: "usg_sessionCostMeta",
			sessionCostAmount: "usg_sessionCostAmount",
			detailHeader: "usg_detailHeader",
			back: "usg_back",
			detailDate: "usg_detailDate",
			detailHit: "usg_detailHit",
			detailSummary: "usg_detailSummary",
			usageScope: "usg_usageScope",
			providerUsage: "usg_providerUsage",
			providerSummary: "usg_providerSummary",
			modelRow: "usg_modelRow",
			modelHead: "usg_modelHead",
			modelName: "usg_modelName",
			modelTokens: "usg_modelTokens",
			modelHit: "usg_modelHit",
			modelBarTrack: "usg_modelBarTrack",
			modelBar: "usg_modelBar",
			modelMeta: "usg_modelMeta",
			footerNote: "usg_footerNote"
		};
		//#endregion

		//#region helpers
		/** Local `YYYY-MM-DD` for a Date. */
		function dayKeyOf(date) {
			const month = String(date.getMonth() + 1).padStart(2, "0");
			const day = String(date.getDate()).padStart(2, "0");
			return `${date.getFullYear()}-${month}-${day}`;
		}

		/** Today's local `YYYY-MM-DD`. */
		function todayKey() {
			return dayKeyOf(new Date());
		}

		/** Current month key `YYYY-MM`. */
		function currentMonthKey() {
			const now = new Date();
			return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
		}

		/** Shift a `YYYY-MM` key by a signed month delta. */
		function shiftMonth(key, delta) {
			const [year, month] = key.split("-").map(Number);
			const date = new Date(year, month - 1 + delta, 1);
			return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
		}

		/** Localized `YYYY-MM` → e.g. "2026年8月" / "Aug 2026". */
		function monthLabelOf(key, translate) {
			const [year, month] = key.split("-").map(Number);
			return translate("month.year", { year, month: monthName(month - 1, translate) });
		}

		/** Group thousands. */
		function fmt(n) {
			return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
		}

		/** Display only: keep the wire count intact and expose it in the tooltip. */
		function fullTokenCount(n) {
			return typeof n === "number" && Number.isFinite(n) && n >= 0
				? n.toLocaleString("en-US", { maximumFractionDigits: 20 }) : "—";
		}

		function fmtTokens(n, unit = "international") {
			const full = fullTokenCount(n);
			const zh = unit === "chinese";
			if (full === "—" || n < (zh ? 10000 : 1000)) return full;
			const units = zh ? [[1e4, "万"], [1e6, "百万"], [1e7, "千万"], [1e8, "亿"], [1e12, "万亿"]]
				: [[1e3, "K"], [1e6, "M"], [1e9, "B"], [1e12, "T"]];
			let index = 0;
			while (index + 1 < units.length && n >= units[index + 1][0]) index += 1;
			// Promote rounded thresholds (999,999 -> 1M), rather than show 1000K.
			while (index + 1 < units.length && Number((n / units[index][0]).toFixed(2)) * units[index][0] >= units[index + 1][0]) index += 1;
			return `${Number((n / units[index][0]).toFixed(2))}${units[index][1]}`;
		}

		function TokenCount({ value, unit, className, focusable = true }) {
			const full = fullTokenCount(value);
			const compact = fmtTokens(value, unit);
			const label = full === "—" ? full : `${full} Token`;
			return react_jsx_runtime.jsx(Tooltip, { label, side: "top", children: react_jsx_runtime.jsx("span", {
				className, title: label, "aria-label": label,
				tabIndex: focusable && compact !== full ? 0 : void 0,
				children: compact
			}) });
		}

		/** Hit-rate display: null/undefined → "—". */
		function fmtHit(hitRate) {
			return hitRate === null || hitRate === void 0 ? "—" : `${hitRate}%`;
		}

		/** Currency-aware amount: `¥ 36.44` / `$ 12.00` (Intl, fallback keeps the raw value). */
		function fmtCurrency(amount, currency) {
			if (amount === void 0 || amount === null) return "—";
			const numeric = Number(amount);
			if (!Number.isFinite(numeric)) return "—";
			try {
				return new Intl.NumberFormat(undefined, { style: "currency", currency: currency ?? "CNY" }).format(numeric);
			} catch {
				return `${currency ?? "CNY"} ${amount}`;
			}
		}

		function budgetWindowText(period, window, translate) {
			if (window === null || typeof window !== "object" || window.limit === null || window.limit === void 0) return null;
			const spent = window.costComplete === true ? fmtCurrency(window.estimatedSpend, window.currency) : "—";
			const limit = fmtCurrency(window.limit, window.currency);
			const level = ["normal", "warning", "critical"].includes(window.level)
				? translate(`budget.level.${window.level}`)
				: translate("budget.level.unknown");
			return translate("budget.summary", {
				period: translate(`budget.period.${period}`),
				spent,
				limit,
				level
			});
		}

		function buildSessionCostRows(sessions, limit = 20) {
			if (!Array.isArray(sessions) || !Number.isInteger(limit) || limit <= 0) return [];
			return sessions
				.filter((session) => session !== null && typeof session === "object"
					&& session.costComplete === true
					&& typeof session.estimatedCost === "number" && Number.isFinite(session.estimatedCost)
					&& typeof session.currency === "string" && session.currency !== "")
				.sort((a, b) => {
					const aTime = typeof a.lastAt === "string" ? Date.parse(a.lastAt) : Number.NaN;
					const bTime = typeof b.lastAt === "string" ? Date.parse(b.lastAt) : Number.NaN;
					const aRank = Number.isFinite(aTime) ? aTime : -Infinity;
					const bRank = Number.isFinite(bTime) ? bTime : -Infinity;
					return bRank - aRank;
				})
				.slice(0, limit);
		}

		function sessionCostMeta(session, translate, unit) {
			const tokens = typeof session?.tokens === "number" && Number.isFinite(session.tokens) ? fmtTokens(session.tokens, unit) : null;
			const models = Array.isArray(session?.models) ? session.models.filter((model) => typeof model === "string" && model !== "").slice(0, 2) : [];
			if (tokens !== null && models.length > 0) return translate("sessionCost.meta", { tokens, models: models.join(", ") });
			if (tokens !== null) return translate("sessionCost.tokensOnly", { tokens });
			return models.join(", ");
		}

		/**
		 * Collapsed-badge account value, derived from the unified v0.2.0 account
		 * snapshot. Balance providers show a real-currency amount; subscription /
		 * token-plan providers list their metered windows side by side (a short
		 * window and a longer one, for instance) while `value` stays the
		 * lowest remaining quota; `detail` carries every window for the hover
		 * tooltip. OpenCode Go shows its monthly window explicitly; short windows
		 * still warn below.
		 * Returns null for loading / not-configured / unsupported /
		 * unavailable / stale states so the badge omits the numeric value rather
		 * than rendering a false warning — a stale snapshot that still carries
		 * previous balance or windows data must NOT render a colored value.
		 * @param account - the unified account snapshot.
		 * @param translate - optional locale translator for the window labels.
		 * @returns `{ kind: "balance", value, display }`, `{ kind: "percent", value, display, detail }`, or null.
		 */
		function badgeAccountValue(account, translate = null) {
			if (account === null || account === void 0) return null;
			if (account.status !== "ok" || account.stale === true) return null;
			if (account.mode === "subscription") {
				const windows = badgeQuotaWindows(account);
				if (account.adapter === "opencode-go" || account.adapter == null && account.id === "opencode-go") {
					const monthly = (Array.isArray(account.windows) ? account.windows : []).filter((window) => window?.kind === "monthly");
					if (monthly.length !== 1 || !windows.includes(monthly[0])) return null;
					const value = monthly[0].remainingPercent;
					return { kind: "percent", period: "monthly", value, display: `${value}%` };
				}
				const percents = windows.map((window) => window.remainingPercent);
				if (percents.length === 0) return null;
				const value = Math.min(...percents);
				const parts = badgeWindowParts(account, translate);
				const risky = parts.filter((part) => part.limited || part.remainingPercent !== null && part.remainingPercent <= 5);
				// Put the window that needs attention first so truncation cannot hide it.
				const preferred = risky.length > 0 ? risky : ["session", "weekly"]
					.map((kind) => parts.find((part) => part.kind === kind))
					.filter((part) => part !== undefined);
				const shown = [...preferred, ...parts.filter((part) => !preferred.includes(part))].slice(0, 2);
				const display = shown.length > 1 && (shown.some((part) => part.known) || risky.some((part) => part.limited))
					? shown.map((part) => part.text).join(" / ") : shown[0]?.limited ? shown[0].text : `${value}%`;
				const detail = parts.map((part) => part.text).join(" / ");
				return { kind: "percent", value, display, detail };
			}
			if (account.balance !== null && account.balance !== void 0 && typeof account.balance.remaining === "number") {
				return { kind: "balance", value: account.balance.remaining, display: fmtCurrency(account.balance.remaining, account.balance.currency) };
			}
			return null;
		}

		function badgeQuotaWindows(account) {
			return Array.isArray(account?.windows) ? account.windows.filter((window) => window?.kind !== "expired"
				&& typeof window?.remainingPercent === "number" && Number.isFinite(window.remainingPercent)
				&& window.remainingPercent >= 0 && window.remainingPercent <= 100) : [];
		}

		function badgeWindowParts(account, translate) {
			const windows = Array.isArray(account?.windows) ? account.windows : [];
			return windows.flatMap((window) => {
				if (window === null || typeof window !== "object" || window.kind === "expired") return [];
				const remainingPercent = typeof window.remainingPercent === "number" && Number.isFinite(window.remainingPercent)
					&& window.remainingPercent >= 0 && window.remainingPercent <= 100 ? window.remainingPercent : null;
				if (remainingPercent === null && window.limited !== true) return [];
				const knownLabel = badgeWindowLabel(window.kind, translate);
				const label = knownLabel ?? (typeof translate === "function" ? translate("panel.window.other") : "其他额度");
				const limited = window.limited === true;
				const state = limited ? (typeof translate === "function" ? translate("subscription.windowLimited") : "额度受限") : null;
				const amount = remainingPercent === null ? null : `${fmtBadgePercent(remainingPercent)}%`;
				return [{ kind: window.kind, known: knownLabel !== null, remainingPercent, limited,
					text: `${label} ${limited ? state : amount}${limited && amount !== null ? ` · ${amount}` : ""}` }];
			});
		}

		/** Short badge labels for the quota window kinds, keyed by locale key. */
		const BADGE_WINDOW_LABEL_KEYS = {
			session: "panel.window.session",
			daily: "panel.window.daily",
			weekly: "panel.window.weekly",
			monthly: "panel.window.monthly",
			billing: "panel.window.billing",
			quota: "panel.window.quota"
		};

		/** Labels used when no locale translator is available (pure callers). */
		const BADGE_WINDOW_FALLBACK_LABELS = {
			session: "短窗",
			daily: "日",
			weekly: "长窗",
			monthly: "月",
			billing: "周期",
			quota: "总"
		};

		/**
		 * Short label for a quota window kind, or null when the kind is unknown
		 * and must not reach the badge.
		 * @param kind - the quota window kind reported by the provider.
		 * @param translate - optional locale translator.
		 * @returns the window label, or null.
		 */
		function badgeWindowLabel(kind, translate) {
			if (!Object.hasOwn(BADGE_WINDOW_LABEL_KEYS, kind)) return null;
			if (typeof translate !== "function") return BADGE_WINDOW_FALLBACK_LABELS[kind];
			return translate(BADGE_WINDOW_LABEL_KEYS[kind]);
		}

		/** Percent with one decimal only when the provider reports a fraction. */
		function fmtBadgePercent(value) {
			return value.toFixed(value % 1 === 0 ? 0 : 1);
		}

		function badgeQuotaWarningKey(account) {
			if (account?.mode !== "subscription" || account.status !== "ok" || account.stale === true) return null;
			const windows = badgeQuotaWindows(account);
			if (Array.isArray(account.windows) && account.windows.some((window) => window && window.kind !== "expired" && window.limited === true)) return "panel.quotaWindowLimited";
			return windows.some((window) => window.remainingPercent <= 5) ? "panel.quotaWindowWarning" : null;
		}

		/**
		 * Low-balance warning policy for the collapsed badge, isolated by
		 * `account.mode`: balance uses an absolute amount (remaining <= 5 currency
		 * units), subscription uses an explicit limit or a remaining percent
		 * of 5% or less.
		 */
		function badgeWarnOf(account) {
			if (account?.mode === "subscription") return badgeQuotaWarningKey(account) !== null;
			const value = badgeAccountValue(account);
			if (value === null) return false;
			return value.value <= 5;
		}

		/**
		 * Per-request staleness guard: each `start()` bumps a private counter and
		 * only the most recent start may `isCurrent()`. Usage and balance each
		 * hold their OWN loader, so the two never invalidate each other (the
		 * shared-counter race that dropped the first usage response).
		 */
		function createLoader() {
			let current = 0;
			return {
				start: () => ++current,
				isCurrent: (id) => id === current
			};
		}


		/** True when a pointer event happened outside both the portaled panel and its sidebar badge. */
		function shouldDismissPanel(path, target, layer, panel) {
			const eventPath = Array.isArray(path) ? path : [];
			const inside = (root) => root !== null && root !== void 0 && (
				eventPath.includes(root)
				|| (target !== null && target !== void 0 && typeof root.contains === "function" && root.contains(target))
			);
			return !inside(layer) && !inside(panel);
		}

		const SAFE_DIAGNOSTIC_REASONS = new Set([
			"host-client-metadata-missing",
			"opencode-go-access-denied",
			"qianwen-plan-data-missing",
			"monitor-base-url-missing",
			"monitor-base-url-invalid",
			"dns-resolution-failed",
			"timeout",
			"rate-limited",
			"unauthorized",
			"upstream-invalid-json",
			"upstream-not-json",
			"upstream-too-large",
			"upstream-invalid-response",
			"blocked-network",
			"all-addresses-unreachable",
			"no-validated-address",
			"sub2api-balance-shape-unrecognized",
			"unknown"
		]);

		/** Defense-in-depth filter for server-provided, secret-free diagnostic reasons. */
		function safeDiagnosticReason(reason) {
			return typeof reason === "string" && SAFE_DIAGNOSTIC_REASONS.has(reason) ? reason : null;
		}

		function diagnosticReasonText(reason, translate) {
			const value = safeDiagnosticReason(reason);
			if (value === null) return null;
			if (value === "host-client-metadata-missing") return translate("account.reason.hostClientMetadataMissing");
			if (value === "opencode-go-access-denied") return translate("account.reason.openCodeGoAccessDenied");
			if (value === "qianwen-plan-data-missing") return translate("account.reason.qianwenPlanDataMissing");
			if (value === "monitor-base-url-missing") return translate("account.reason.monitorBaseUrlMissing");
			if (value === "monitor-base-url-invalid") return translate("account.reason.monitorBaseUrlInvalid");
			if (value === "dns-resolution-failed") return translate("account.reason.dnsResolutionFailed");
			if (value === "all-addresses-unreachable") return translate("account.reason.allAddressesUnreachable");
			if (value === "upstream-not-json") return translate("account.reason.upstreamNotJson");
			if (value === "upstream-invalid-json") return translate("account.reason.upstreamInvalidJson");
			if (value === "upstream-too-large") return translate("account.reason.upstreamTooLarge");
			if (value === "upstream-invalid-response") return translate("account.reason.upstreamInvalidResponse");
			if (value === "timeout") return translate("account.reason.timeout");
			if (value === "rate-limited") return translate("account.reason.rateLimited");
			if (value === "unauthorized") return translate("account.reason.unauthorized");
			if (value === "blocked-network") return translate("account.reason.blockedNetwork");
			if (value === "no-validated-address") return translate("account.reason.noValidatedAddress");
			if (value === "sub2api-balance-shape-unrecognized") return translate("account.reason.sub2apiBalanceShapeUnrecognized");
			return translate("account.reason.unknown");
		}

		/**
		 * Normalize server-provided account metadata for the single selector.
		 * Adapter/mode selection belongs to the server registry, never UI guesses.
		 */
		function buildProviderChoices(providers, showOtherAccounts = false) {
			return Array.isArray(providers) ? providers.filter((provider) => showOtherAccounts || provider.accountPickerDefault !== false).map((provider) => ({
				...provider,
				accountMode: provider.accountMode ?? "balance"
			})) : [];
		}

		const ORCAROUTER_ADD_SENTINEL = "__add_orcarouter__";
		const ORCAROUTER_INTEGRATION_PATH = "/api/usage-stats/integrations/orcarouter";

		/** Append the explicit setup action without changing the real provider list. */
		function buildProviderPickerChoices(providers, integration) {
			if (!Array.isArray(providers)) return [];
			if (providers.some((provider) => provider?.id === "orcarouter")) return providers;
			if (integration?.available !== true || integration?.installed !== false) return providers;
			return [...providers, {
				id: ORCAROUTER_ADD_SENTINEL,
				displayName: "OrcaRouter",
				accountMode: "balance",
				synthetic: true
			}];
		}

		/** Localized selector label; sponsorship is a small disclosure, not a card. */
		function providerChoiceLabel(provider, translate) {
			const label = typeof provider?.displayName === "string" && provider.displayName.trim() !== ""
				? provider.displayName
				: String(provider?.id ?? "");
			if (provider?.id !== "orcarouter" && provider?.id !== ORCAROUTER_ADD_SENTINEL) return label;
			const suffix = typeof translate === "function" ? translate("orcarouter.choiceSuffix") : "";
			return typeof suffix === "string" && suffix !== "" ? `${label}${suffix}` : label;
		}

		/** Locale-safe template interpolation: `t("key", {a})` replaces `{a}`. */
		function interpolate(template, params) {
			if (params === void 0) return template;
			return template.replace(/\{(\w+)\}/g, (match, key) => (Object.hasOwn(params, key) ? String(params[key]) : match));
		}

		async function fetchJson(path, options = {}) {
			const response = await fetch(path, {
				...options,
				headers: { accept: "application/json", ...options.headers }
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const payload = await response.json();
			if (payload === null || typeof payload !== "object") throw new Error("unexpected response");
			return payload;
		}

		function accountRequestHeaders() {
			const locale = typeof document === "object" && typeof document.documentElement?.lang === "string" && document.documentElement.lang.trim() !== ""
				? document.documentElement.lang.trim()
				: typeof navigator === "object" && typeof navigator.language === "string" && navigator.language.trim() !== ""
					? navigator.language.trim()
					: "en";
			return {
				"x-dsh-usage-stats-client-locale": locale.slice(0, 64),
				"x-dsh-usage-stats-timezone-offset": String(-new Date().getTimezoneOffset() * 60)
			};
		}

		async function loadOrcaRouterIntegration(request = fetchJson) {
			const payload = await request(ORCAROUTER_INTEGRATION_PATH);
			if (payload?.ok !== true || payload.integration === null || typeof payload.integration !== "object") throw new Error("integration status unavailable");
			return payload.integration;
		}

		async function addOrcaRouterIntegration(request = fetchJson) {
			const payload = await request(ORCAROUTER_INTEGRATION_PATH, {
				method: "POST",
				headers: {
					"content-type": "application/json",
					"x-dsh-usage-stats-action": "add-orcarouter"
				},
				body: "{}"
			});
			if (payload?.ok !== true || payload.integration?.installed !== true) throw new Error("provider preset was not added");
			return payload.integration;
		}

		// Community convention, not a DSH API: measure the actual flex lane,
		// flatten display:contents slots, and never change the shared host.
		// https://github.com/abworks-dev/dsh-plugin-ui-conventions
		function measureFooterLane(layer) {
			let row = layer?.parentElement ?? null;
			let found = false;
			for (let depth = 0; row !== null && depth < 8; depth += 1) {
				const display = window.getComputedStyle(row).display;
				if (display === "flex" || display === "inline-flex") { found = true; break; }
				if (display !== "contents" && row.children.length > 1) break;
				row = row.parentElement;
			}
			if (!found) return { row: null, form: "label", shared: false, count: 1, canStack: false };
			const style = window.getComputedStyle(row);
			if (style.flexDirection.startsWith("column") || style.flexWrap !== "nowrap") return { row, form: "label", shared: false, count: 1, canStack: false };
			let count = 0;
			function visit(node) {
				const css = window.getComputedStyle(node);
				if (css.display === "none" || css.visibility === "hidden" || css.position === "absolute" || css.position === "fixed") return;
				if (css.display === "contents") { for (const child of node.children) visit(child); return; }
				if (node === layer || node.contains?.(layer) || node.getClientRects().length > 0) count += 1;
			}
			for (const child of row.children) visit(child);
			count = Math.max(1, count);
			const label = count <= 2 && row.clientWidth >= count * 112 + (count - 1) * 4 + 16;
			const canStack = style.flexDirection === "row" && style.direction === "ltr" && ["normal", "start", "flex-start"].includes(style.alignItems);
			return { row, form: label ? "label" : "icon", shared: count > 1, count, canStack };
		}

		/**
		 * Build one month's calendar heatmap: weeks as rows (Mon-first), only
		 * the month's own days, padded with null placeholders. Cell tokens come
		 * from the day map; `max` is the month's largest daily total, used for
		 * the absolute log-scale color mapping.
		 * @param dayMap - date key → day entry map.
		 * @param year - calendar year.
		 * @param month - zero-based month.
		 * @returns `{ weeks, max }`.
		 */
		function buildMonthHeatmap(dayMap, year, month) {
			const first = new Date(year, month, 1);
			const daysInMonth = new Date(year, month + 1, 0).getDate();
			const lead = (first.getDay() + 6) % 7; // Monday = 0
			const weeks = [];
			let max = 0;
			for (let w = 0; w * 7 < lead + daysInMonth; w += 1) {
				const week = [];
				for (let d = 0; d < 7; d += 1) {
					const dayNum = w * 7 + d - lead + 1;
					if (dayNum < 1 || dayNum > daysInMonth) {
						week.push(null);
						continue;
					}
					const date = new Date(year, month, dayNum);
					const key = dayKeyOf(date);
					const entry = dayMap.get(key);
					const tokens = entry?.tokens ?? 0;
					week.push({ key, day: dayNum, tokens, hitRate: entry?.cacheHitRate ?? null });
					if (tokens > max) max = tokens;
				}
				weeks.push(week);
			}
			return { weeks, max };
		}

		/**
		 * Codex-style blue cell color: continuous square-root mapping against
		 * the month's max (more tokens → strictly deeper blue, no banding),
		 * rendered as a plain rgba overlay of #1f6feb so it works in every
		 * browser/theme without color-mix support. Zero is the neutral gray
		 * "empty" cell. Returns the cell's background and text color.
		 */
		const BLUE_RGB = [31, 111, 235];
		function cellColor(tokens, max) {
			if (tokens <= 0) {
				return {
					background: "var(--usg-cellEmpty)",
					color: "var(--dsw-alias-label-secondary)"
				};
			}
			const ratio = max > 0 ? Math.sqrt(tokens / max) : 1;
			const alpha = Math.min(1, 0.22 + 0.78 * ratio);
			return {
				background: `rgba(${BLUE_RGB[0]}, ${BLUE_RGB[1]}, ${BLUE_RGB[2]}, ${alpha.toFixed(3)})`,
				color: alpha >= 0.6 ? "rgba(255,255,255,0.95)" : "var(--dsw-alias-label-primary)"
			};
		}
		//#endregion

		//#region UsageStatsPanel
		const SELECTED_PROVIDER_STORAGE_KEY = "@ychris12138/dsh-usage-stats:selected-provider:v1";
		const TOKEN_UNIT_STORAGE_KEY = "@ychris12138/dsh-usage-stats:token-unit:v1";
		const OTHER_ACCOUNTS_STORAGE_KEY = "@ychris12138/dsh-usage-stats:other-accounts:v1";

		function browserStorage() {
			try {
				return typeof window === "object" ? window.localStorage ?? null : null;
			} catch {
				return null;
			}
		}

		const ENTRY_STORAGE_KEY = "@ychris12138/dsh-usage-stats:floating-entry:v1";
		const NAV_STORAGE_KEY = "@ychris12138/dsh-usage-stats:navigation-entry:v1";
		const MAIN_PANEL_ID = "usage-stats";
		let navigationEntry = (() => { try { return browserStorage()?.getItem(NAV_STORAGE_KEY) === "1"; } catch { return false; } })();
		let mainSlotReady = false;
		let navSlotReady = false;
		let mainTarget = null;
		let floatingEntry = (() => { try { return browserStorage()?.getItem(ENTRY_STORAGE_KEY) === "1"; } catch { return false; } })();
		let overlayCount = 0;
		let entryRevision = 0;
		const entryListeners = new Set();
		function publishEntry() { entryRevision += 1; for (const listener of entryListeners) listener(); }
		function subscribeEntry(listener) { entryListeners.add(listener); return () => entryListeners.delete(listener); }
		function entrySnapshot() { return entryRevision; }
		// DS Bot's documented theme registry is an optional capability, not a
		// DSH private DOM selector. Refresh while mounted to handle either plugin
		// loading first, and remove the styling if DS Bot is disabled.
		function readDSBotSurface() {
			try {
				// Standalone keeps --bt-* in both views and has no theme registry.
				if (standaloneBridge) {
					const mode = document.querySelector(".dsb-frame[data-surface]")?.getAttribute("data-surface");
					if (mode === "bot" || mode === "agent") return mode;
				}
				if (typeof window !== "object" || typeof window.dshBot?.registerTheme !== "function") return "none";
				if (typeof window.getComputedStyle !== "function" || !document?.body) return "unknown";
				const style = window.getComputedStyle(document.body);
				return style.getPropertyValue("--bt-ink").trim() && style.getPropertyValue("--bt-main").trim() ? "bot" : "agent";
			}
			catch { return "unknown"; }
		}
		let dsBotSurface = readDSBotSurface();
		let dsBotTimer = null;
		const dsBotListeners = new Set();
		function refreshDSBotSurface() {
			const next = readDSBotSurface();
			if (next === dsBotSurface) return;
			dsBotSurface = next;
			for (const listener of dsBotListeners) listener();
		}
		function subscribeDSBotSurface(listener) {
			dsBotListeners.add(listener);
			if (dsBotListeners.size === 1 && typeof window === "object" && typeof window.setInterval === "function") dsBotTimer = window.setInterval(refreshDSBotSurface, 1000);
			refreshDSBotSurface();
			return () => {
				dsBotListeners.delete(listener);
				if (dsBotListeners.size === 0 && dsBotTimer !== null) { window.clearInterval?.(dsBotTimer); dsBotTimer = null; }
			};
		}
		function useDSBotSurface() { return react.useSyncExternalStore(subscribeDSBotSurface, () => dsBotSurface, readDSBotSurface); }
		function setFloatingEntry(enabled) {
			floatingEntry = enabled;
			try { browserStorage()?.setItem(ENTRY_STORAGE_KEY, enabled ? "1" : "0"); } catch { /* In-memory preference remains usable. */ }
			publishEntry();
		}
		function setNavigationEntry(enabled) {
			navigationEntry = enabled;
			try { browserStorage()?.setItem(NAV_STORAGE_KEY, enabled ? "1" : "0"); } catch { /* Keep in-memory preference. */ }
			publishEntry();
		}
		function NavigationPage() {
			const [node, setNode] = react.useState(null);
			react.useEffect(() => {
				if (!node) return void 0;
				mainTarget = node; publishEntry();
				return () => { if (mainTarget === node) { mainTarget = null; publishEntry(); } };
			}, [node]);
			return react_jsx_runtime.jsx("div", { ref: setNode, className: "usg_mainHost", "data-usage-stats-main": true });
		}
		function NavigationIcon({ size }) { return react_jsx_runtime.jsx(IconData, { size: size ?? 16 }); }
		function SidebarEntry(props) {
			react.useSyncExternalStore(subscribeEntry, entrySnapshot, () => 0);
			const surface = useDSBotSurface();
			return floatingEntry && overlayCount > 0 && surface !== "agent" ? null : react_jsx_runtime.jsx(UsageStatsPanel, { ...props, overlayAvailable: overlayCount > 0 });
		}
		function OverlayEntry(props) {
			react.useSyncExternalStore(subscribeEntry, entrySnapshot, () => 0);
			const surface = useDSBotSurface();
			react.useEffect(() => { overlayCount += 1; publishEntry(); return () => { overlayCount -= 1; publishEntry(); }; }, []);
			// Host overlay slots may themselves sit below a custom sidebar. Portal
			// the opt-in control to body so its z-index is not trapped there (#174).
			return floatingEntry && overlayCount > 0 && surface !== "agent" ? react_dom.createPortal(react_jsx_runtime.jsx(UsageStatsPanel, { ...props, wide: false, floating: true, overlayAvailable: true }), document.body) : null;
		}

		function readTokenUnit(storage) {
			try { return storage?.getItem(TOKEN_UNIT_STORAGE_KEY) === "chinese" ? "chinese" : "international"; }
			catch { return "international"; }
		}
		function writeTokenUnit(value, storage) {
			try { storage?.setItem(TOKEN_UNIT_STORAGE_KEY, value === "chinese" ? "chinese" : "international"); }
			catch { /* The selection remains usable for this mount. */ }
		}
		function readOtherAccounts(storage) {
			try { return storage?.getItem(OTHER_ACCOUNTS_STORAGE_KEY) === "1"; } catch { return false; }
		}
		function writeOtherAccounts(value, storage) {
			try { storage?.setItem(OTHER_ACCOUNTS_STORAGE_KEY, value ? "1" : "0"); } catch { /* Retain the current mount's preference. */ }
		}

		function validStoredProvider(value) {
			return typeof value === "string"
				&& value !== ORCAROUTER_ADD_SENTINEL
				&& value.length > 0
				&& value.length <= 256
				&& !value.includes("\0") ? value : null;
		}

		function readSelectedProvider(storage = browserStorage()) {
			try {
				const stored = storage?.getItem?.(SELECTED_PROVIDER_STORAGE_KEY) ?? null;
				const normalized = validStoredProvider(stored);
				if (stored !== null && normalized === null) storage?.removeItem?.(SELECTED_PROVIDER_STORAGE_KEY);
				return normalized;
			} catch {
				return null;
			}
		}

		function writeSelectedProvider(providerId, storage = browserStorage()) {
			try {
				// The synthetic dropdown entry is an action, never provider state. A
				// defensive no-op also preserves the previous real selection if this
				// helper is called directly by a future UI refactor.
				if (providerId === ORCAROUTER_ADD_SENTINEL) return;
				const normalized = validStoredProvider(providerId);
				if (normalized === null) storage?.removeItem?.(SELECTED_PROVIDER_STORAGE_KEY);
				else storage?.setItem?.(SELECTED_PROVIDER_STORAGE_KEY, normalized);
			} catch {
				// Storage may be disabled or quota-limited. Selection remains usable
				// for the current mount and silently falls back on the next one.
			}
		}

		function reconcileSelectedProvider(current, providers, storage = browserStorage()) {
			// An empty response can be a transient provider-service refresh. Keep the
			// current choice until a non-empty authoritative list can prove removal.
			if (!Array.isArray(providers) || providers.length === 0) return current;
			if (Array.isArray(providers) && providers.some((provider) => provider?.id === current)) return current;
			if (current !== null) writeSelectedProvider(null, storage);
			if (!Array.isArray(providers) || providers.length === 0) return null;
			return providers.find((provider) => provider.id === "deepseek-account" && provider.configured)?.id
				?? providers.find((provider) => provider.id === "deepseek-official" && provider.configured)?.id
				?? providers.find((provider) => provider.id === "deepseek")?.id
				?? providers.find((provider) => provider.configured)?.id
				?? providers[0].id;
		}

		function authoritativeProviderList(payload) {
			if (payload?.ok !== true) return null;
			return Array.isArray(payload.providers) ? payload.providers : [];
		}

		const FOLLOW_STORAGE_KEY = "@ychris12138/dsh-usage-stats:follow-session:v1";
		let followServices = null;
		const followServiceListeners = new Set();
		const subscribeFollowServices = (listener) => { followServiceListeners.add(listener); return () => followServiceListeners.delete(listener); };
		const getFollowServices = () => followServices;
		function setFollowServices(value) {
			followServices = value;
			for (const listener of followServiceListeners) listener();
		}
		function readFollowPreference(storage) {
			try { return storage?.getItem(FOLLOW_STORAGE_KEY) === "1"; } catch { return false; }
		}
		function writeFollowPreference(value, storage) {
			try { storage?.setItem(FOLLOW_STORAGE_KEY, value ? "1" : "0"); } catch { /* Keep this mount usable without storage. */ }
		}

		/** Subscribe only to the confirmed model directory of the single main view. */
		function watchSessionProvider(services, onChange) {
			const list = services?.sessions?.list;
			if (typeof list?.getSnapshot !== "function" || typeof list?.subscribe !== "function"
				|| typeof services?.modelDirectories?.directoryFor !== "function") {
				onChange({ status: "unavailable" });
				return () => {};
			}
			let active = true, sessionId = null, generation = 0, stopDirectory = null, last = "";
			const publish = (state) => {
				const signature = JSON.stringify(state);
				if (active && signature !== last) { last = signature; onChange(state); }
			};
			const clear = () => { generation += 1; stopDirectory?.(); stopDirectory = null; sessionId = null; };
			const sync = () => {
				let snapshot;
				try { snapshot = list.getSnapshot(); } catch { clear(); publish({ status: "unavailable" }); return; }
				if (snapshot?.phase !== "ready") { clear(); publish({ status: "unavailable" }); return; }
				const main = Object.values(snapshot.byId ?? {}).filter((row) => typeof row?.id === "string" && row.id !== ""
					&& Number.isFinite(row.retainedBy?.mainView) && row.retainedBy.mainView > 0);
				if (main.length !== 1) { clear(); publish({ status: "noSession" }); return; }
				if (main[0].id === sessionId) return;
				clear(); sessionId = main[0].id;
				const id = sessionId, token = generation;
				publish({ status: "loading", sessionId: id });
				let directory, loaded = false;
				const current = () => active && token === generation;
				const emit = () => {
					if (!current() || !loaded) return;
					try {
						const state = directory.store.getSnapshot();
						const selection = state?.current;
						if (state?.status !== "ready" || state.pending != null || state.routable !== true || state.error != null) {
							publish({ status: state?.status === "loading" || state?.status === "selecting" ? "loading" : "unavailable", sessionId: id });
						} else if (typeof selection?.provider === "string" && selection.provider !== ""
							&& selection.provider !== ORCAROUTER_ADD_SENTINEL && typeof selection.model === "string" && selection.model !== "") {
							publish({ status: "ready", sessionId: id, providerId: selection.provider, model: selection.model });
						} else publish({ status: "unavailable", sessionId: id });
					} catch { publish({ status: "unavailable", sessionId: id }); }
				};
				try {
					directory = services.modelDirectories.directoryFor(id);
					if (typeof directory?.store?.getSnapshot !== "function" || typeof directory?.store?.subscribe !== "function"
						|| typeof directory?.load !== "function") throw new Error("unsupported directory");
					stopDirectory = directory.store.subscribe(emit);
					Promise.resolve(directory.load()).then(() => { loaded = true; emit(); }).catch(() => {
						if (current()) { loaded = true; publish({ status: "unavailable", sessionId: id }); }
					});
				} catch { publish({ status: "unavailable", sessionId: id }); }
			};
			let stopList;
			try { stopList = list.subscribe(sync); sync(); } catch { clear(); publish({ status: "unavailable" }); }
			return () => { active = false; clear(); stopList?.(); };
		}

		/**
		 * Sidebar footer action: badge + floating panel with balance and usage.
		 * @param props - `wide` from the sidebar shell, `t` bound by the slot runtime.
		 */
		function UsageStatsPanel({ wide, t, floating = false, overlayAvailable = false }) {
			const translate = (key, params) => interpolate(t !== void 0 ? t(key) : key, params);
			const dsBotSurface = useDSBotSurface();
			const dsBotTheme = dsBotSurface === "bot";
			react.useSyncExternalStore(subscribeEntry, entrySnapshot, () => 0);
			const [open, setOpen] = react.useState(false);
			const mainActive = mainTarget !== null;
			const detailOpen = open || mainActive;
			const [lane, setLane] = react.useState({ form: "label", shared: false, count: 1, canStack: false });
			const [usage, setUsage] = react.useState(null);
			const [usageError, setUsageError] = react.useState(null);
			const [selectedDay, setSelectedDay] = react.useState(null);
			const [viewMonth, setViewMonth] = react.useState(() => currentMonthKey());
			const [providers, setProviders] = react.useState([]);
			const [providersAuthoritative, setProvidersAuthoritative] = react.useState(false);
			const storageRef = react.useRef(browserStorage());
			const [tokenUnit, setTokenUnit] = react.useState(() => readTokenUnit(storageRef.current));
			const [showOtherAccounts, setShowOtherAccounts] = react.useState(() => readOtherAccounts(storageRef.current));
			const [selectedProvider, setSelectedProvider] = react.useState(() => readSelectedProvider(storageRef.current));
			const [followEnabled, setFollowEnabled] = react.useState(() => readFollowPreference(storageRef.current));
			const [followTarget, setFollowTarget] = react.useState({ status: "unavailable" });
			const [accountEpoch, setAccountEpoch] = react.useState(0);
			const stopFollowRef = react.useRef(null);
			const services = react.useSyncExternalStore(subscribeFollowServices, getFollowServices, getFollowServices);
			const [account, setAccount] = react.useState(null);
			const [accountLoading, setAccountLoading] = react.useState(false);
			const [accountError, setAccountError] = react.useState(null);
			const [orcaRouterIntegration, setOrcaRouterIntegration] = react.useState(null);
			const [orcaRouterPending, setOrcaRouterPending] = react.useState(false);
			const [orcaRouterError, setOrcaRouterError] = react.useState(false);
			const [refreshedAt, setRefreshedAt] = react.useState(null);
			const mountedRef = react.useRef(true);
			const orcaRouterMutationRef = react.useRef(false);
			const usageLoaderRef = react.useRef(null);
			const accountLoaderRef = react.useRef(null);
			const layerRef = react.useRef(null);
			const panelRef = react.useRef(null);
			if (usageLoaderRef.current === null) usageLoaderRef.current = createLoader();
			if (accountLoaderRef.current === null) accountLoaderRef.current = createLoader();
			const allProviderChoices = react.useMemo(() => buildProviderChoices(providers, true), [providers]);
			const providerChoices = react.useMemo(() => buildProviderChoices(providers, showOtherAccounts), [providers, showOtherAccounts]);
			const providerPickerChoices = react.useMemo(
				() => buildProviderPickerChoices(providerChoices, orcaRouterIntegration),
				[providerChoices, orcaRouterIntegration]
			);
			const followedProvider = followEnabled && followTarget.service === services && followTarget.status === "ready"
				&& providerChoices.some((provider) => provider.id === followTarget.providerId) ? followTarget.providerId : null;
			// Do not overwrite a previously selected hidden account: turning the
			// compatibility option back on restores that selection.
			const visibleManualProvider = providerChoices.some((provider) => provider.id === selectedProvider)
				? selectedProvider : reconcileSelectedProvider(null, providerChoices, null);
			const accountProvider = followedProvider ?? visibleManualProvider;
			const accountProviderRef = react.useRef(accountProvider);
			accountProviderRef.current = accountProvider;
			const followStatus = followTarget.service !== services ? "unavailable"
				: followTarget.status === "ready" && followedProvider === null ? "unmatched" : followTarget.status;
			const selectedProviderInfo = providerChoices.find((provider) => provider.id === accountProvider) ?? null;
			const toggleFollow = react.useCallback((enabled) => {
				stopFollowRef.current?.(); stopFollowRef.current = null;
				accountLoaderRef.current.start();
				setAccountLoading(false); setAccountEpoch((value) => value + 1);
				setFollowTarget({ status: "unavailable" });
				setFollowEnabled(enabled); writeFollowPreference(enabled, storageRef.current);
			}, []);
			react.useEffect(() => {
				if (!followEnabled) return;
				const stop = watchSessionProvider(services, (value) => setFollowTarget({ ...value, service: services }));
				stopFollowRef.current = stop;
				return () => { stop(); if (stopFollowRef.current === stop) stopFollowRef.current = null; };
			}, [followEnabled, services]);
			const selectProvider = react.useCallback((providerId) => {
				if (providerId === ORCAROUTER_ADD_SENTINEL) return;
				toggleFollow(false);
				const normalized = validStoredProvider(providerId);
				setSelectedProvider(normalized);
				writeSelectedProvider(normalized, storageRef.current);
			}, [toggleFollow]);
			const closePanel = react.useCallback(() => {
				// Re-assert the last visible choice at the explicit close boundary. This
				// keeps the X action stable even when storage was temporarily unavailable
				// during an earlier provider-selection event.
				if (selectedProvider !== null) writeSelectedProvider(selectedProvider, storageRef.current);
				setOpen(false);
			}, [selectedProvider]);
			const loadUsage = react.useCallback(() => {
				const seq = usageLoaderRef.current.start();
				setUsageError(null);
				fetchJson("/api/usage-stats/usage").then((payload) => {
					if (!mountedRef.current || !usageLoaderRef.current.isCurrent(seq)) return;
					if (payload.ok !== true) {
						setUsageError(payload.message ?? "usage aggregation failed");
						return;
					}
					setUsage(payload);
					setRefreshedAt(Date.now());
				}).catch((error) => {
					if (!mountedRef.current || !usageLoaderRef.current.isCurrent(seq)) return;
					setUsageError(error instanceof Error ? error.message : String(error));
				});
			}, []);

			const loadProviders = react.useCallback(async () => {
				try {
					const payload = await fetchJson("/api/usage-stats/providers");
					if (!mountedRef.current) return null;
					const list = authoritativeProviderList(payload);
					if (list === null) return null;
					setProviders(list);
					setProvidersAuthoritative(true);
					return list;
				} catch {
					return null;
				}
			}, []);

			const loadOrcaRouterStatus = react.useCallback(async () => {
				if (mountedRef.current) setOrcaRouterError(false);
				try {
					const integration = await loadOrcaRouterIntegration();
					if (mountedRef.current) setOrcaRouterIntegration(integration);
					return integration;
				} catch {
					if (mountedRef.current) setOrcaRouterIntegration(null);
					return null;
				}
			}, []);

			const selectProviderChoice = react.useCallback(async (providerId) => {
				if (providerId === ORCAROUTER_ADD_SENTINEL) toggleFollow(false);
				if (providerId !== ORCAROUTER_ADD_SENTINEL) {
					setOrcaRouterError(false);
					selectProvider(providerId);
					return;
				}
				if (orcaRouterMutationRef.current) return;
				orcaRouterMutationRef.current = true;
				setOrcaRouterPending(true);
				setOrcaRouterError(false);
				try {
					const integration = await addOrcaRouterIntegration();
					const refreshedProviders = await loadProviders();
					if (!mountedRef.current) return;
					if (!Array.isArray(refreshedProviders) || !refreshedProviders.some((provider) => provider?.id === "orcarouter")) {
						throw new Error("installed provider was not returned");
					}
					setOrcaRouterIntegration(integration);
					selectProvider("orcarouter");
				} catch {
					if (mountedRef.current) setOrcaRouterError(true);
				} finally {
					orcaRouterMutationRef.current = false;
					if (mountedRef.current) setOrcaRouterPending(false);
				}
			}, [loadProviders, selectProvider, toggleFollow]);

			const loadAccount = react.useCallback((providerId, force = false, activity = null) => {
				const seq = accountLoaderRef.current.start();
				setAccountLoading(true);
				setAccountError(null);
				const target = providerId;
				if (target === null) {
					setAccountLoading(false);
					setAccountError("no providers");
					return;
				}
				const activityQuery = activity === "detail" ? "&activity=detail" : "";
				const query = `?provider=${encodeURIComponent(target)}${force ? "&refresh=1" : ""}${activityQuery}`;
				fetchJson(`/api/usage-stats/account${query}`, { headers: accountRequestHeaders() }).then((payload) => {
					if (!mountedRef.current || !accountLoaderRef.current.isCurrent(seq) || target !== accountProviderRef.current) return;
					if (payload.ok !== true) {
						setAccountError(payload.message ?? "account fetch failed");
						return;
					}
					setAccount(payload.account);
					setRefreshedAt(payload.account?.fetchedAt ?? Date.now());
				}).catch((error) => {
					if (!mountedRef.current || !accountLoaderRef.current.isCurrent(seq) || target !== accountProviderRef.current) return;
					setAccountError(error instanceof Error ? error.message : String(error));
				}).finally(() => {
					if (mountedRef.current && accountLoaderRef.current.isCurrent(seq) && target === accountProviderRef.current) setAccountLoading(false);
				});
			}, []);

			react.useEffect(() => {
				mountedRef.current = true;
				return () => {
					mountedRef.current = false;
				};
			}, []);

			react.useEffect(() => {
				if (floating || !layerRef.current) return void 0;
				let observedRow = null;
				const resize = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
				const mutation = typeof MutationObserver === "function" ? new MutationObserver(update) : null;
				function update() {
					const next = measureFooterLane(layerRef.current);
					if (next.row !== observedRow) {
						resize?.disconnect(); mutation?.disconnect(); observedRow = next.row;
						if (observedRow) { resize?.observe(observedRow); mutation?.observe(observedRow.parentElement ?? observedRow, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] }); }
					}
					setLane((current) => current.form === next.form && current.shared === next.shared && current.count === next.count && current.canStack === next.canStack ? current : { form: next.form, shared: next.shared, count: next.count, canStack: next.canStack });
				}
				update();
				window.addEventListener?.("resize", update);
				return () => { resize?.disconnect(); mutation?.disconnect(); window.removeEventListener?.("resize", update); };
			}, [wide, floating]);


			// Utility-popover dismissal: the panel is portaled to document.body, so
			// use capture-phase pointerdown + composedPath rather than DOM ancestry.
			react.useEffect(() => {
				if (!open || mainActive) return void 0;
				const onPointerDown = (event) => {
					const path = typeof event.composedPath === "function" ? event.composedPath() : [];
					if (shouldDismissPanel(path, event.target, layerRef.current, panelRef.current)) setOpen(false);
				};
				const onKeyDown = (event) => {
					if (event.key === "Escape") setOpen(false);
				};
				document.addEventListener("pointerdown", onPointerDown, true);
				document.addEventListener("keydown", onKeyDown, true);
				return () => {
					document.removeEventListener("pointerdown", onPointerDown, true);
					document.removeEventListener("keydown", onKeyDown, true);
				};
			}, [open, mainActive]);

			// Keep exactly one valid provider selected across independent provider
			// and subscription responses. DeepSeek remains the initial preference.
			react.useEffect(() => {
				if (!providersAuthoritative) return;
				setSelectedProvider((current) => reconcileSelectedProvider(current, allProviderChoices, storageRef.current));
			}, [allProviderChoices, providersAuthoritative]);

			// Classify the saved account before querying it for the collapsed badge.
			react.useEffect(() => { loadProviders(); }, [loadProviders]);

			react.useEffect(() => {
				if (!detailOpen) return;
				loadUsage();
				loadProviders();
				loadOrcaRouterStatus();
				const usageTimer = window.setInterval(loadUsage, 60000);
				const providerTimer = window.setInterval(loadProviders, 300000);
				return () => {
					window.clearInterval(usageTimer);
					window.clearInterval(providerTimer);
				};
			}, [detailOpen, loadUsage, loadProviders, loadOrcaRouterStatus]);

			react.useEffect(() => {
				if (!detailOpen) return void 0;
				const next = Date.parse(selectedProviderInfo?.pricingWindow?.nextTransitionAt ?? "");
				if (!Number.isFinite(next)) return void 0;
				const delay = Math.max(0, next - Date.now()) + 1000;
				const timer = window.setTimeout(loadProviders, Math.min(delay, 2_147_000_000));
				return () => window.clearTimeout(timer);
			}, [detailOpen, loadProviders, selectedProviderInfo?.pricingWindow?.nextTransitionAt]);

			// Fetch the selected account for BOTH the panel and the collapsed
			// sidebar badge. The server owns the adaptive upstream schedule; this
			// pre-existing shared panel path only re-reads that cache every five
			// minutes (no refresh=1), and marks an open detail view as active.
			react.useEffect(() => {
				if (accountProvider === null) return;
				const activity = detailOpen ? "detail" : null;
				loadAccount(accountProvider, false, activity);
				const cacheTimer = window.setInterval(() => loadAccount(accountProvider, false, activity), 300000);
				return () => {
					window.clearInterval(cacheTimer);
				};
			}, [accountProvider, loadAccount, detailOpen, accountEpoch]);

			const dayMap = react.useMemo(() => {
				const map = new Map();
				if (usage !== null && Array.isArray(usage.days)) {
					for (const day of usage.days) map.set(day.date, day);
				}
				return map;
			}, [usage]);

			// Drop a stale selection when refreshed data no longer has that day.
			react.useEffect(() => {
				if (selectedDay !== null && !dayMap.has(selectedDay)) setSelectedDay(null);
			}, [dayMap, selectedDay]);

			// Never browse past the current month.
			react.useEffect(() => {
				const current = currentMonthKey();
				if (viewMonth > current) setViewMonth(current);
			}, [viewMonth]);

			const heat = react.useMemo(() => {
				// viewMonth is `YYYY-MM` with a 1-based month; the builder wants 0-based.
				const [year, monthOneBased] = viewMonth.split("-").map(Number);
				return buildMonthHeatmap(dayMap, year, monthOneBased - 1);
			}, [dayMap, viewMonth]);

			const stats = react.useMemo(() => {
				if (usage === null || !Array.isArray(usage.days)) return null;
				const today = todayKey();
				const month = today.slice(0, 7);
				let todayEntry = null;
				let dayTokens = 0;
				let monthTokens = 0;
				let total = usage.total?.tokens ?? 0;
				for (const day of usage.days) {
					if (day.date === today) {
						dayTokens = day.tokens ?? 0;
						todayEntry = day;
					}
					if (day.date.startsWith(month)) monthTokens += day.tokens ?? 0;
				}
				return { dayTokens, monthTokens, total, todayHit: todayEntry?.cacheHitRate ?? null };
			}, [usage]);

			const recent = react.useMemo(() => {
				// Last 14 CALENDAR days (not "last 14 recorded days"): days without
				// usage inside the window are omitted from the list.
				if (usage === null || !Array.isArray(usage.days)) return [];
				const cutoff = new Date();
				cutoff.setDate(cutoff.getDate() - 13);
				const cutoffKey = dayKeyOf(cutoff);
				return usage.days.filter((day) => day.date >= cutoffKey && day.date <= todayKey()).reverse();
			}, [usage]);
			const sessionCostRows = react.useMemo(() => buildSessionCostRows(usage?.sessions), [usage]);

			const selectedEntry = selectedDay !== null ? dayMap.get(selectedDay) ?? null : null;
			const badgeCount = stats !== null ? stats.dayTokens : null;
			const budgetRows = usage?.budgets === null || usage?.budgets === void 0 ? [] : [
				["daily", usage.budgets.daily],
				["monthly", usage.budgets.monthly]
			].map(([period, window]) => ({ period, window, text: budgetWindowText(period, window, translate) })).filter((entry) => entry.text !== null);

			// Collapsed-badge account value, derived from the unified v0.2.0
			// account snapshot. Balance providers show a real-currency amount;
			// OpenCode Go displays monthly remaining; other subscriptions display
			// their lowest window. Warning policy stays isolated by account.mode:
			//   balance:      remaining <= 5 (currency units) => warning
			//   subscription: explicit limit or remaining <= 5% => warning
			// Loading / not-configured / unsupported / unavailable states omit the
			// numeric value rather than rendering a false warning.
			const badgeAmount = badgeAccountValue(account, translate);
			const quotaWarningKey = badgeQuotaWarningKey(account);
			const badgeWarn = account?.mode === "subscription" ? quotaWarningKey !== null : badgeWarnOf(account);
			// Badge layout: 「用量/余额」label, the account value in the middle
			// (tinted by the warning policy), today's token count on the right.
			// When the account value is unavailable, only label + token remain.
			const badgeLabel = translate("panel.badge");
			const badgeAmountText = badgeAmount?.period === "monthly"
				? translate("panel.monthlyRemaining", { value: badgeAmount.display })
				: badgeAmount !== null ? badgeAmount.display
					: quotaWarningKey === "panel.quotaWindowLimited" ? translate("subscription.windowLimited")
						: quotaWarningKey === "panel.quotaWindowWarning" ? translate("panel.quotaWarningShort") : null;
			const badgeToneClass = badgeAmountText === null ? null : (badgeWarn ? S.badgeBad : S.badgeOk);
			const showLabel = wide && lane.form === "label" && !floating;
			// Hover tooltip: the per-window breakdown for subscription badges, the
			// quota warning when a window is nearly spent, and the plain label in
			// the collapsed rail, where the amount itself is not rendered.
			const badgeDetail = account?.mode === "subscription" && account.status === "ok" && account.stale !== true
				? badgeWindowParts(account, translate).map((part) => part.text).join(" / ") : "";
			const badgeTitle = [
				badgeDetail !== "" ? badgeDetail : null,
				quotaWarningKey !== null ? translate(quotaWarningKey) : null,
				quotaWarningKey === null && !showLabel ? badgeLabel : null
			].filter((part) => part !== null && part !== "").join(" · ");

			const retry = () => {
				loadUsage();
				loadProviders();
				if (accountProvider !== null) loadAccount(accountProvider, true, detailOpen ? "detail" : null);
			};

			const updatedLabel = refreshedAt === null ? "" : translate("panel.updatedAt", {
				time: new Date(refreshedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
			});

			return react_jsx_runtime.jsxs("div", {
				ref: layerRef,
				className: [S.layer, dsBotTheme && "usg_dsbot", dsBotSurface === "agent" && wide && !floating && "usg_classicStack", !showLabel && S.rail, wide === false && !floating && "usg_collapsedRail", wide && lane.shared && S.shared, !wide && !floating && lane.count === 2 && lane.canStack && S.railStack, floating && S.floating].filter(Boolean).join(" "),
				children: [
					// Portal the panel to document.body: sidebar-scoped theme tokens
					// (e.g. glass skins that set light label colors for a dark sidebar)
					// would otherwise leak into the panel and clash with its
					// overlay surface from the global scope (#17).
					detailOpen && react_dom.createPortal(react_jsx_runtime.jsxs("section", {
						ref: panelRef,
						className: [S.panel, mainActive && "usg_mainPanel", dsBotTheme && "usg_dsbot"].filter(Boolean).join(" "),
						"data-usage-stats-panel": true,
						"aria-label": translate("panel.title"),
						children: [
							react_jsx_runtime.jsxs("header", {
								className: S.header,
								children: [
									react_jsx_runtime.jsxs("div", {
										className: S.headerLeft,
										children: [
											react_jsx_runtime.jsx(IconData, { size: 16 }),
											react_jsx_runtime.jsx("span", { className: S.title, children: translate("panel.title") })
										]
									}),
									react_jsx_runtime.jsxs("div", {
										className: S.headerActions,
										children: [
											react_jsx_runtime.jsx(Tooltip, {
												label: translate("action.refresh"),
												side: "bottom",
												delayMs: 500,
												children: react_jsx_runtime.jsx("button", {
													type: "button",
													className: S.iconButton,
													"aria-label": translate("action.refresh"),
													onClick: retry,
													children: react_jsx_runtime.jsx(IconRefresh, { size: 14 })
												})
											}),
											!mainActive && react_jsx_runtime.jsx(Tooltip, {
												label: translate("action.close"),
												side: "bottom",
												delayMs: 500,
												children: react_jsx_runtime.jsx("button", {
													type: "button",
													className: S.iconButton,
													"aria-label": translate("action.close"),
													onClick: closePanel,
													children: react_jsx_runtime.jsx(IconClose, { size: 14 })
												})
											})
										]
									})
								]
							}),
							react_jsx_runtime.jsxs("div", {
								className: S.body,
								children: [
									selectedEntry !== null ? react_jsx_runtime.jsx(DayDetail, {
										day: selectedEntry,
										translate, unit: tokenUnit,
										onBack: () => setSelectedDay(null)
									}) : react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, {
										children: [
											react_jsx_runtime.jsx("section", {
												className: S.section,
												children: react_jsx_runtime.jsx("h3", { className: S.sectionTitle, children: translate("account.title") })
											}),
											react_jsx_runtime.jsxs("div", { className: S.note, children: [
												react_jsx_runtime.jsxs("label", { children: [
													react_jsx_runtime.jsx("input", { type: "checkbox", checked: followEnabled,
														"aria-label": translate("follow.label"), onChange: (event) => toggleFollow(event.target.checked) }),
													translate("follow.label")
												] }),
												followEnabled && react_jsx_runtime.jsx("p", { "data-follow-status": followStatus, children: translate(`follow.${followStatus}`) })
											] }),
											react_jsx_runtime.jsxs("details", { className: S.note, children: [
												react_jsx_runtime.jsx("summary", { children: translate("account.moreOptions") }),
												react_jsx_runtime.jsxs("label", { children: [
													react_jsx_runtime.jsx("input", { type: "checkbox", checked: showOtherAccounts, onChange: (event) => {
														const enabled = event.target.checked; setShowOtherAccounts(enabled); writeOtherAccounts(enabled, storageRef.current);
													} }), translate("account.showOther")
												] })
											] }),
											react_jsx_runtime.jsx(ProviderPicker, {
												providers: providerPickerChoices,
												selectedProvider: accountProvider,
												onSelect: selectProviderChoice,
												disabled: orcaRouterPending,
												translate
											}),
												tariffWindowText(selectedProviderInfo?.pricingWindow, Date.now(), translate) !== "" ? react_jsx_runtime.jsx("p", {
													className: S.pricingWindow,
													"data-tariff": selectedProviderInfo?.pricingWindow?.tariff ?? "",
													children: tariffWindowText(selectedProviderInfo?.pricingWindow, Date.now(), translate)
												}) : null,
											orcaRouterError ? react_jsx_runtime.jsx("p", {
												className: S.note,
												role: "status",
												"data-orcarouter-action-error": true,
												children: translate("orcarouter.addError")
											}) : null,
											selectedProviderInfo === null ? react_jsx_runtime.jsx("p", { className: S.note, children: translate("account.loading") }) : react_jsx_runtime.jsx("div", {
												className: S.accountGrid,
												children: react_jsx_runtime.jsx(ProviderAccountCard, {
													provider: selectedProviderInfo,
													account: account?.id === accountProvider ? account : null,
													accountLoading,
													accountError,
													translate,
													onRetry: () => loadAccount(accountProvider, true, "detail")
												}, selectedProviderInfo.id)
											}),
											react_jsx_runtime.jsx("section", {
												className: S.section,
												children: react_jsx_runtime.jsx("h3", { className: S.sectionTitle, children: translate("usage.title") })
											}),
											react_jsx_runtime.jsxs("label", { className: S.providerPicker, children: [
												react_jsx_runtime.jsx("span", { className: S.providerPickerLabel, children: translate("usage.numberUnit") }),
												react_jsx_runtime.jsxs("select", { className: S.providerSelect, "aria-label": translate("usage.numberUnit"), value: tokenUnit, onChange: (event) => {
												const value = event.target.value === "chinese" ? "chinese" : "international";
												setTokenUnit(value); writeTokenUnit(value, storageRef.current);
											}, children: [
												react_jsx_runtime.jsx("option", { value: "international", children: translate("usage.unit.international") }),
												react_jsx_runtime.jsx("option", { value: "chinese", children: translate("usage.unit.chinese") })
											] })
										] }),
											stats === null && usageError === null ? react_jsx_runtime.jsx("p", { className: S.note, children: translate("usage.loading") }) : null,
											usageError !== null ? react_jsx_runtime.jsxs("div", {
												className: S.error,
												children: [
													react_jsx_runtime.jsx("span", { children: translate("usage.error", { message: usageError }) }),
													react_jsx_runtime.jsx("button", {
														type: "button",
														className: S.retry,
														onClick: loadUsage,
														children: translate("action.retry")
													})
												]
											}) : null,
											stats !== null && react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, {
												children: [
													react_jsx_runtime.jsxs("div", {
														className: S.statsRow,
														children: [
													react_jsx_runtime.jsxs("div", { className: S.stat, children: [react_jsx_runtime.jsx(TokenCount, { className: S.statValue, value: stats.dayTokens, unit: tokenUnit }), react_jsx_runtime.jsx("span", { className: S.statLabel, children: translate("usage.today") })] }),
													react_jsx_runtime.jsxs("div", { className: S.stat, children: [react_jsx_runtime.jsx(TokenCount, { className: S.statValue, value: stats.monthTokens, unit: tokenUnit }), react_jsx_runtime.jsx("span", { className: S.statLabel, children: translate("usage.month") })] }),
													react_jsx_runtime.jsxs("div", { className: S.stat, children: [react_jsx_runtime.jsx(TokenCount, { className: S.statValue, value: stats.total, unit: tokenUnit }), react_jsx_runtime.jsx("span", { className: S.statLabel, children: translate("usage.total") })] })
														]
													}),
													react_jsx_runtime.jsx("p", {
														className: S.hitCaption,
														children: react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, {
															children: [
																translate("usage.hit.today"),
																": ",
																react_jsx_runtime.jsx("b", { children: fmtHit(stats.todayHit) })
														]
													})
												}),
												...budgetRows.map((entry) => react_jsx_runtime.jsx("p", {
													className: S.hitCaption,
													"data-budget-period": entry.period,
													"data-budget-level": entry.window.level,
													children: entry.text
												}, entry.period))
											]
											}),
											usage !== null && usageError === null && react_jsx_runtime.jsxs("section", {
												className: S.section,
												children: [
													react_jsx_runtime.jsxs("div", {
														className: S.heatHeader,
														children: [
															react_jsx_runtime.jsx("h3", { className: S.sectionTitle, children: translate("usage.heatmap") }),
															react_jsx_runtime.jsxs("div", {
																className: S.monthNav,
																children: [
																	react_jsx_runtime.jsx("button", {
																		type: "button",
																		className: S.navButton,
																		"aria-label": translate("action.prevMonth"),
																		onClick: () => setViewMonth((month) => shiftMonth(month, -1)),
																		children: react_jsx_runtime.jsx(IconChevronLeft, { size: 12 })
																	}),
																	react_jsx_runtime.jsx("span", { className: S.monthTitle, children: monthLabelOf(viewMonth, translate) }),
																	react_jsx_runtime.jsx("button", {
																		type: "button",
																		className: S.navButton,
																		"aria-label": translate("action.nextMonth"),
																		disabled: viewMonth >= currentMonthKey(),
																		onClick: () => setViewMonth((month) => shiftMonth(month, 1)),
																		children: react_jsx_runtime.jsx(IconChevronRight, { size: 12 })
																	}),
																	viewMonth !== currentMonthKey() && react_jsx_runtime.jsx("button", {
																		type: "button",
																		className: S.todayButton,
																		onClick: () => setViewMonth(currentMonthKey()),
																		children: translate("action.today")
																	})
																]
															})
														]
													}),
													react_jsx_runtime.jsx(MonthHeatmap, {
														heat,
														translate,
														selectedKey: selectedDay,
														onSelect: setSelectedDay
													})
												]
											}),
											usage !== null && usageError === null && react_jsx_runtime.jsx(ProviderUsageBreakdown, { days: usage.days, month: viewMonth, translate, unit: tokenUnit }),
										recent.length > 0 && react_jsx_runtime.jsxs("section", {
												className: S.section,
												children: [
													react_jsx_runtime.jsx("h3", { className: S.sectionTitle, children: translate("usage.recent") }),
													react_jsx_runtime.jsx("div", {
														className: S.days,
														children: recent.map((day) => {
															const maxRecent = Math.max(...recent.map((d) => d.tokens ?? 0), 1);
															return react_jsx_runtime.jsxs("button", {
																type: "button",
																className: S.day,
																onClick: () => setSelectedDay(day.date),
																children: [
																	react_jsx_runtime.jsx("span", { className: S.dayDate, children: dayLabel(day.date, translate) }),
																	react_jsx_runtime.jsx(TokenCount, { className: S.dayTokens, value: day.tokens ?? 0, unit: tokenUnit, focusable: false }),
																	react_jsx_runtime.jsx("span", { className: S.dayHit, children: fmtHit(day.cacheHitRate) }),
																	react_jsx_runtime.jsx("div", {
																		className: S.dayBar,
																		style: { width: `${Math.max(4, Math.round(100 * (day.tokens ?? 0) / maxRecent))}%` }
																	})
																]
															}, day.date);
														})
													})
												]
										}),
										sessionCostRows.length > 0 && react_jsx_runtime.jsxs("section", {
											className: S.section,
											children: [
												react_jsx_runtime.jsx("h3", { className: S.sectionTitle, children: translate("sessionCost.title") }),
												react_jsx_runtime.jsx("div", {
													className: S.sessionCosts,
													children: sessionCostRows.map((session) => react_jsx_runtime.jsxs("div", {
														className: S.sessionCostRow,
														"data-session-cost": session.sessionId ?? "",
														children: [
															react_jsx_runtime.jsxs("div", { className: S.sessionCostMain, children: [
																react_jsx_runtime.jsx("span", { className: S.sessionCostTitle, title: session.title ?? session.sessionId ?? "", children: session.title ?? session.sessionId ?? translate("sessionCost.untitled") }),
																sessionCostMeta(session, translate, tokenUnit) !== "" ? react_jsx_runtime.jsx("span", { className: S.sessionCostMeta, title: `${fullTokenCount(session.tokens)} Token`, children: sessionCostMeta(session, translate, tokenUnit) }) : null
															] }),
															react_jsx_runtime.jsx("span", { className: S.sessionCostAmount, children: fmtCurrency(session.estimatedCost, session.currency) })
														]
													}, session.sessionId ?? `${session.title ?? "session"}-${session.lastAt ?? ""}`))
												})
											]
										}),
										react_jsx_runtime.jsxs("section", {
											className: S.section,
											children: [
												react_jsx_runtime.jsx("h3", { className: S.sectionTitle, children: translate("export.title") }),
												react_jsx_runtime.jsxs("div", {
													className: S.exportLinks,
													children: [
														react_jsx_runtime.jsx("a", { className: S.exportLink, href: "/api/usage-stats/export/daily.csv", download: "dsh-usage-daily.csv", "data-export-format": "daily-csv", children: translate("export.dailyCsv") }),
														react_jsx_runtime.jsx("a", { className: S.exportLink, href: "/api/usage-stats/export/sessions.csv", download: "dsh-usage-sessions.csv", "data-export-format": "sessions-csv", children: translate("export.sessionsCsv") }),
														react_jsx_runtime.jsx("a", { className: S.exportLink, href: "/api/usage-stats/export.json", download: "dsh-usage-stats.json", "data-export-format": "json", children: translate("export.json") })
													]
												})
											]
										}),
										mainSlotReady && navSlotReady && react_jsx_runtime.jsxs("label", { className: S.footerNote, children: [react_jsx_runtime.jsx("input", { type: "checkbox", "data-navigation-entry": true, checked: navigationEntry, onChange: (event) => { setNavigationEntry(event.target.checked); if (event.target.checked && !mainActive) setOpen(false); } }), " ", translate("panel.navigationEntry")] }),
										overlayAvailable && react_jsx_runtime.jsxs("label", { className: S.footerNote, children: [react_jsx_runtime.jsx("input", { type: "checkbox", "data-floating-entry": true, checked: floating, onChange: (event) => setFloatingEntry(event.target.checked) }), " ", translate("panel.floatingEntry")] }),
										updatedLabel !== "" && react_jsx_runtime.jsx("p", { className: S.footerNote, children: updatedLabel })
										]
									})
								]
							})
						]
					}), mainTarget ?? document.body),
					react_jsx_runtime.jsx("div", {
						className: S.footerButtons,
						children: react_jsx_runtime.jsxs("button", {
							type: "button",
							className: S.badge,
							"data-usage-stats-badge": true,
							"aria-label": [badgeLabel, badgeAmountText, badgeDetail || null, quotaWarningKey === null ? null : translate(quotaWarningKey)].filter(Boolean).join(" · "),
							title: badgeTitle !== "" ? badgeTitle : void 0,
							"aria-expanded": open,
							onClick: () => { if (!mainActive) setOpen((value) => !value); },
							children: [
								react_jsx_runtime.jsx(IconData, { size: showLabel ? 16 : 18 }),
								showLabel && react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, {
									children: [
										react_jsx_runtime.jsx("span", { className: S.badgeLabel, children: badgeLabel }),
										badgeAmountText !== null && react_jsx_runtime.jsx("span", { className: badgeToneClass !== null ? `${S.badgeAmount} ${badgeToneClass}` : S.badgeAmount, children: badgeAmountText }),
										badgeCount !== null && react_jsx_runtime.jsx(TokenCount, { className: S.badgeCount, value: badgeCount, unit: tokenUnit, focusable: false })
									]
								})
							]
						})
					})
				]
			});
		}

		function providerMark(provider) {
			const known = {
				"deepseek-official": "DS",
				"deepseek-account": "DS",
				deepseek: "DS",
				"opencode-go": "GO",
				ollama: "OL",
				openrouter: "OR",
				orcarouter: "OC",
				commandcode: "CC",
				"commandcode-goat": "CC",
				moonshotai: "K",
				"moonshotai-cn": "K",
				kimi: "K",
				"kimi-coding": "K",
				zai: "Z",
				"zai-coding-cn": "Z",
				// Providers Hub（旧名 dsh-codearts-auth）的反代 route。必须显式列出：
				// 默认回退取展示名前两个字母，而「CodeArts Agent」与「CodeBuddy (腾讯)」
				// 都会落到同一个 "CO"，多张卡片看起来像同一个 provider。
				// 按 Providers Hub 渠道名补充显示简称；这张表不决定账号归属，
				// 也不意味着当前官方包已提供跨插件余额服务。
				codearts: "CA",
				buddy: "CB",
				workbuddy: "WB",
				lobsterai: "LA",
				qoder: "QD",
				qodercn: "QN",
				trae: "TR",
				cline: "CL",
				loomy: "LM",
				raccoon: "RC",
				zcode: "ZC",
				// dsh-providers-hub 0.2.x 新增渠道。同样必须显式列出：这些渠道的
				// 展示名两两撞车（AutoClaw / AutoClaw 国际版 都是 "AU"，Accio /
				// AStudio 都是 "AS"），不登记就会退化成同一个简称。
				// `opencode` 故意不在此表：宿主不通过 creditBalance 暴露它。
				minimaxintl: "MX",
				gemini: "GM",
				officeace: "OA",
				accio: "AC",
				astudio: "AU",
				autoclaw: "AW",
				autoclawintl: "AX",
				modelscope: "MS"
			};
			return known[provider.id] ?? known[provider.adapter] ?? String(provider.displayName ?? provider.id).replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
		}

		/** Balance-mode body rendered inside the shared provider account frame. */
		function BalanceContent({ balance, state, message, translate, onRetry }) {
			if (state === "loading" || balance === null && state === "ok") return react_jsx_runtime.jsx("p", { className: S.quotaEmpty, children: translate("balance.loading") });
			if (state === "blocked") return react_jsx_runtime.jsx("p", { className: S.quotaEmpty, children: translate("account.blocked") });
			if (state === "unsupported") return react_jsx_runtime.jsx("p", { className: S.quotaEmpty, children: translate("balance.unsupported") });
			if (state === "signed-out") return react_jsx_runtime.jsx("p", { className: S.quotaEmpty, children: translate("balance.signedOut") });
			if (state === "no-credential") return react_jsx_runtime.jsx("p", { className: S.quotaEmpty, children: translate("balance.noCredential", { ref: message ?? "" }) });
			if (state === "error") return react_jsx_runtime.jsxs("div", {
				className: S.error,
				children: [
					react_jsx_runtime.jsx("span", { children: translate("balance.error", { message: message ?? "" }) }),
					react_jsx_runtime.jsx("button", { type: "button", className: S.retry, onClick: onRetry, children: translate("action.retry") })
				]
			});
			const wallets = Array.isArray(balance?.wallets) ? balance.wallets.filter((wallet) => (
				wallet !== null && typeof wallet === "object"
				&& (wallet.currency === "CNY" || wallet.currency === "USD")
				&& typeof wallet.remaining === "number" && Number.isFinite(wallet.remaining)
			)) : null;
			if (wallets !== null) {
				if (wallets.length === 0) return react_jsx_runtime.jsx("p", { className: S.quotaEmpty, children: translate("balance.empty") });
				return react_jsx_runtime.jsx("div", {
					className: S.balanceRows,
					children: wallets.map((wallet) => react_jsx_runtime.jsxs("div", {
						className: S.balanceRow,
						children: [
							react_jsx_runtime.jsxs("span", { children: [translate("balance.remaining"), " · ", wallet.currency] }),
							react_jsx_runtime.jsxs("span", { children: [
								fmtCurrency(wallet.remaining, wallet.currency),
								wallet.breakdown?.toppedUp !== void 0 || wallet.breakdown?.granted !== void 0
									? react_jsx_runtime.jsx("small", { className: S.accountPlan, children: translate("balance.walletBreakdown", {
										toppedUp: fmtCurrency(wallet.breakdown?.toppedUp ?? 0, wallet.currency),
										granted: fmtCurrency(wallet.breakdown?.granted ?? 0, wallet.currency)
									}) }) : null
							] })
						]
					}, wallet.currency))
				});
			}
			return react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, {
				children: [
					react_jsx_runtime.jsxs("div", {
						className: S.balanceMain,
						children: [
							react_jsx_runtime.jsx("span", { className: S.balanceAmount, children: balance.unlimited ? "∞" : fmtCurrency(balance.remaining, balance.currency) }),
							react_jsx_runtime.jsx("span", { className: S.accountPlan, children: translate("balance.remaining") })
						]
					}),
					react_jsx_runtime.jsx("div", {
						className: S.balanceRows,
						children: [
							{ value: balance.used, label: translate("balance.used") },
							{ value: balance.total, label: translate("balance.total") },
							{ value: balance.breakdown?.toppedUp, label: translate("balance.toppedUp") },
							{ value: balance.breakdown?.granted, label: translate("balance.granted") }
						].filter((row) => row.value !== null && row.value !== void 0).map((row, index) => react_jsx_runtime.jsxs("div", {
							className: S.balanceRow,
							children: [
								react_jsx_runtime.jsx("span", { children: row.label }),
								react_jsx_runtime.jsx("span", { children: fmtCurrency(row.value, balance.currency) })
							]
						}, `${row.label}-${index}`))
					})
				]
			});
		}

		/** Provider selector shared by monetary and subscription account modes. */
		function ProviderPicker({ providers, selectedProvider, onSelect, disabled = false, translate }) {
			if (providers.length === 0) return null;
			return react_jsx_runtime.jsxs("label", {
				className: S.providerPicker,
				children: [
					react_jsx_runtime.jsx("span", { className: S.providerPickerLabel, children: translate("account.provider") }),
					react_jsx_runtime.jsx("select", {
						className: S.providerSelect,
						value: selectedProvider ?? "",
						disabled,
						"aria-label": translate("account.provider"),
						onChange: (event) => onSelect(event.target.value),
						children: providers.map((provider) => react_jsx_runtime.jsx("option", {
							value: provider.id,
							children: providerChoiceLabel(provider, translate)
						}, provider.id))
					})
				]
			});
		}

		function subscriptionStatusLabel(status, translate) {
			if (status === "ok") return translate("subscription.status.ok");
			if (status === "signed-out") return translate("account.status.signedOut");
			if (status === "not-configured") return translate("subscription.status.notConfigured");
			if (status === "unauthorized") return translate("subscription.status.unauthorized");
			if (status === "rate-limited") return translate("subscription.status.rateLimited");
			if (status === "invalid-response") return translate("account.status.invalidResponse");
			if (status === "blocked") return translate("account.status.blocked");
			if (status === "unsupported") return translate("account.status.unsupported");
			if (status === "unknown") return translate("account.status.unknown");
			return translate("subscription.status.unavailable");
		}

		function quotaLabel(kind, translate, label, adapter) {
			// codearts 积分包自带真实名称（「总积分包」「按需积分包」…），比通用的
			// 「总额度」有用得多；有 label 就用它，缺了再回退到 kind 的通用文案。
			if (typeof label === "string" && label.trim() !== "") return label.trim();
			if (kind === "monthly" && adapter === "kimi-token-plan") return translate("subscription.window.kimiMonthly");
			if (kind === "session") return translate("subscription.window.session");
			if (kind === "daily") return translate("subscription.window.daily");
			if (kind === "weekly") return translate("subscription.window.weekly");
			if (kind === "monthly") return translate("subscription.window.monthly");
			if (kind === "quota") return translate("subscription.window.quota");
			if (kind === "billing") return translate("subscription.window.mcp");
			return kind;
		}

		function durationLabel(totalMinutes, translate) {
			if (totalMinutes >= 1440) {
				const days = Math.floor(totalMinutes / 1440);
				const hours = Math.floor(totalMinutes % 1440 / 60);
				return translate("duration.daysHours", { days, hours });
			}
			if (totalMinutes >= 60) {
				const hours = Math.floor(totalMinutes / 60);
				const minutes = totalMinutes % 60;
				return translate("duration.hoursMinutes", { hours, minutes });
			}
			return translate("duration.minutes", { minutes: totalMinutes });
		}

		function formatResetCountdown(resetsAt, now, translate) {
			if (typeof resetsAt !== "string") return "";
			const date = new Date(resetsAt);
			if (Number.isNaN(date.getTime())) return "";
			const diffMs = date.getTime() - now;
			if (diffMs <= 0) return translate("subscription.resetDue");
			const totalMinutes = Math.max(1, Math.ceil(diffMs / 60000));
			return translate("subscription.resets", { time: durationLabel(totalMinutes, translate) });
		}

		function resetLabel(resetsAt, translate, now = Date.now()) {
			return formatResetCountdown(resetsAt, now, translate);
		}

		function tariffWindowText(window, now, translate) {
			if (window === null || window === void 0 || typeof window !== "object") return "";
			if (window.tariff !== "peak" && window.tariff !== "offPeak") return "";
			const baseKey = window.tariff === "peak" ? "pricing.peak" : "pricing.offPeak";
			if (typeof window.nextTransitionAt !== "string") return translate(baseKey);
			const next = Date.parse(window.nextTransitionAt);
			if (!Number.isFinite(next) || next <= now) return "";
			const totalMinutes = Math.max(1, Math.ceil((next - now) / 60000));
			const time = durationLabel(totalMinutes, translate);
			return translate(window.tariff === "peak" ? "pricing.peakCountdown" : "pricing.offPeakCountdown", { time });
		}

		function provenanceLabel(provenance, translate) {
			if (provenance === "official") return translate("account.provenance.official");
			if (provenance === "provider") return translate("account.provenance.provider");
			if (provenance === "configured") return translate("account.provenance.configured");
			if (provenance === "experimental") return translate("account.provenance.experimental");
			return translate("account.provenance.unknown");
		}

		function healthTimeLabel(value) {
			if (typeof value !== "number" || !Number.isFinite(value)) return "";
			const date = new Date(value);
			return Number.isNaN(date.getTime()) ? "" : date.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
		}

		function healthAgeLabel(value, translate) {
			if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return "";
			return durationLabel(Math.floor(value / 60000), translate);
		}

		function AccountHealth({ account, translate }) {
			if (account === null || account === void 0 || typeof account !== "object") return null;
			const rows = [];
			const attempted = healthTimeLabel(account.lastAttemptAt);
			const succeeded = healthTimeLabel(account.lastSuccessAt);
			const age = healthAgeLabel(account.ageMs, translate);
			if (attempted !== "") rows.push(["account.health.lastAttempt", attempted]);
			if (succeeded !== "") rows.push(["account.health.lastSuccess", succeeded]);
			if (age !== "") rows.push(["account.health.age", age]);
			rows.push(["account.health.provenance", provenanceLabel(account.provenance, translate)]);
			return react_jsx_runtime.jsx("dl", {
				className: S.accountHealth,
				children: rows.flatMap(([label, value]) => [
					react_jsx_runtime.jsx("dt", { children: translate(label) }, `${label}-term`),
					react_jsx_runtime.jsx("dd", { children: value }, `${label}-value`)
				])
			});
		}

		/** Percentage-window body rendered inside the shared provider account frame. */
		function SubscriptionContent({ provider, translate, adapter }) {
			const windows = Array.isArray(provider.windows) ? provider.windows : [];
			const status = typeof provider.status === "string" ? provider.status : "unavailable";
			const emptyMessage = provider.reason === "qianwen-plan-data-missing" && adapter === "qianwen-token-plan"
				? translate("account.reason.qianwenPlanDataMissing")
				: status === "not-configured"
				? translate("subscription.notConfigured", { refs: Array.isArray(provider.missingCredentials) ? provider.missingCredentials.join(" + ") : "" })
				: status === "unauthorized" ? translate("subscription.unauthorized")
					: status === "rate-limited" ? translate("subscription.rateLimited")
						: status === "invalid-response" ? translate("account.invalidResponse")
							: status === "blocked" ? translate("account.blocked")
								: status === "unsupported" ? translate("balance.unsupported")
									: translate("subscription.unavailable");
			return (status === "ok" || provider.stale === true) && windows.length > 0 ? react_jsx_runtime.jsx("div", {
						className: S.quotaList,
						children: windows.map((window, index) => {
							// 没有百分比分母的窗口（上游只给汇总额，如 MiniMax 的
							// credit/details）显示绝对剩余值，**不画进度条** —— 画一条
							// 凭空推算的进度比不画更误导。
							const hasPercent = window.usedPercent !== null && window.usedPercent !== void 0
								&& Number.isFinite(Number(window.usedPercent));
							const used = Math.max(0, Math.min(100, Number(window.usedPercent) || 0));
							const hasAmount = typeof window.amount === "number" && Number.isFinite(window.amount) && window.amount >= 0;
							const valueText = hasPercent
								? translate("subscription.used", { value: used.toFixed(used % 1 === 0 ? 0 : 1) })
								: hasAmount ? translate("subscription.remaining", { value: String(window.amount) }) : "—";
							return react_jsx_runtime.jsxs("div", {
								className: S.quotaRow,
								children: [
									react_jsx_runtime.jsxs("div", {
										className: S.quotaMeta,
										children: [
											react_jsx_runtime.jsx("span", { className: S.quotaLabel, children: window.limited === true ? `${quotaLabel(window.kind, translate, window.label, adapter)} · ${translate("subscription.windowLimited")}` : quotaLabel(window.kind, translate, window.label, adapter) }),
											react_jsx_runtime.jsx("span", { className: S.quotaReset, children: resetLabel(window.resetsAt, translate) }),
											react_jsx_runtime.jsx("span", { className: S.quotaValue, children: valueText })
										]
									}),
									// ⚠️ role="progressbar" 需要 aria-valuenow；无分母的窗口没有
									// 可声明的进度，故整条轨道都不渲染。
									hasPercent ? react_jsx_runtime.jsx("div", {
										className: S.quotaTrack,
										role: "progressbar",
										"aria-label": quotaLabel(window.kind, translate, window.label, adapter),
										"aria-valuemin": 0,
										"aria-valuemax": 100,
										"aria-valuenow": used,
										children: react_jsx_runtime.jsx("div", { className: S.quotaFill, style: { width: `${used}%` } })
									}) : null
								]
								// ⚠️ key 不能只用 kind：codearts 一个 provider 往往有多个
								// 同 kind 的包（总积分包 / 按需积分包），会互相顶掉。
							}, `${String(window.account ?? "")}/${window.kind}/${window.label ?? ""}/${index}`);
						})
					}) : react_jsx_runtime.jsx("p", { className: S.quotaEmpty, children: emptyMessage });
		}

		/**
		 * The single account-card interface. Provider identity/colour/status live
		 * in the shared frame; only the inner balance/quota data varies by mode.
		 */
		function QianwenConnect({ account, translate, onRetry }) {
			const [verificationUrl, setVerificationUrl] = react.useState(null);
			const [state, setState] = react.useState("idle");
			const [busy, setBusy] = react.useState(false);
			const inFlight = react.useRef(false);
			async function run(action) {
				if (inFlight.current) return;
				inFlight.current = true; setBusy(true);
				try {
					const payload = await fetchJson(`/api/usage-stats/integrations/qianwen?action=${action}`, {
						method: "POST", headers: { "content-type": "application/json", "x-dsh-usage-stats-action": `qianwen-${action}` }, body: "{}"
					});
					if (payload.ok !== true) throw new Error("unavailable");
					if (action === "start" && payload.status === "pending") {
						const target = new URL(payload.verificationUrl);
						if (target.origin !== "https://account.qianwenai.com" || target.username || target.password) throw new Error("unavailable");
						setVerificationUrl(target.href);
					}
					setState(payload.status);
					if (["connected", "disconnected"].includes(payload.status)) { setVerificationUrl(null); onRetry(); }
					if (["expired", "denied"].includes(payload.status)) setVerificationUrl(null);
				} catch { setState("unavailable"); }
				finally { inFlight.current = false; setBusy(false); }
			}
			const connected = account != null && !["not-configured", "signed-out", "unauthorized"].includes(account.status);
			const privacy = translate("qianwen.privacy");
			const showError = !["idle", "pending", "connected", "disconnected"].includes(state);
			return react_jsx_runtime.jsxs("div", { className: S.qianwenActions, "data-qianwen-connect": true, children: [
				react_jsx_runtime.jsx("button", { type: "button", className: S.qianwenButton, disabled: busy || account == null, title: privacy, "aria-description": privacy, onClick: () => run(connected ? "disconnect" : "start"), children: translate(connected ? "qianwen.disconnect" : "qianwen.connect") }),
				account?.status === "unauthorized" ? react_jsx_runtime.jsx("button", { type: "button", className: S.qianwenButton, disabled: busy, onClick: () => run("disconnect"), children: translate("qianwen.disconnect") }) : null,
				verificationUrl ? react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, { children: [
					react_jsx_runtime.jsx("a", { href: verificationUrl, target: "_blank", rel: "noopener noreferrer", className: S.qianwenLink, children: translate("qianwen.open") }),
					react_jsx_runtime.jsx("button", { type: "button", className: S.qianwenButton, disabled: busy, onClick: () => run("poll"), children: translate("qianwen.check") })
				] }) : null,
				showError ? react_jsx_runtime.jsx("p", { role: "status", className: S.qianwenError, children: translate(`qianwen.status.${state}`) }) : null
			] });
		}

		function ProviderAccountCard({ provider, account, accountLoading, accountError, translate, onRetry }) {
			const mode = account?.mode ?? provider.accountMode ?? "balance";
			const subscriptionMode = mode === "subscription";
			const status = accountLoading && account === null ? "loading" : account?.status ?? "unavailable";
			const statusText = account?.stale === true ? translate("account.status.stale")
				: status === "loading" ? translate("account.status.loading")
				: status === "blocked" ? translate("account.status.blocked")
					: status === "unsupported" ? translate("account.status.unsupported")
						: subscriptionStatusLabel(status, translate);
			const subtitle = account?.plan ?? (subscriptionMode ? translate("subscription.planUnknown") : translate("account.balanceMode"));
			const balanceState = accountLoading && account === null ? "loading"
				: accountError !== null ? "error"
					: status === "signed-out" ? "signed-out"
						: status === "not-configured" ? "no-credential"
							: status === "blocked" ? "blocked"
							: status === "unsupported" ? "unsupported"
								: account?.balance !== null && account?.balance !== void 0 ? "ok" : "error";
			const balanceMessage = accountError ?? account?.missingCredentials?.[0] ?? status;
			const reasonText = diagnosticReasonText(account?.reason, translate);
			// A subscription may also know the monetary pool behind its windows:
			// Command Code reports plan credits next to the 5-hour/weekly caps, so
			// the account view keeps the balance card and the quota bars together
			// instead of forcing a choice between them.
			const credits = subscriptionMode ? account?.balance ?? null : null;
			const quotaWindows = Array.isArray(account?.windows) ? account.windows : [];
			return react_jsx_runtime.jsxs("article", {
				className: S.accountCard,
				"data-provider": provider.id,
				"data-adapter": provider.adapter ?? provider.accountMode ?? "",
				"data-account-mode": mode,
				"data-account-stale": account?.stale === true,
				children: [
					react_jsx_runtime.jsxs("div", {
						className: S.accountHead,
						children: [
							react_jsx_runtime.jsx("span", { className: S.accountMark, "aria-hidden": true, children: providerMark(provider) }),
							react_jsx_runtime.jsxs("span", {
								className: S.accountIdentity,
								children: [
									react_jsx_runtime.jsx("span", { className: S.accountName, children: provider.displayName }),
									react_jsx_runtime.jsx("span", { className: S.accountPlan, children: subtitle })
								]
							}),
							react_jsx_runtime.jsx("span", { className: S.accountStatus, "data-status": status, children: statusText })
						]
					}),
					subscriptionMode
						? accountError !== null ? react_jsx_runtime.jsxs("div", {
							className: S.error,
							children: [
								react_jsx_runtime.jsx("span", { children: translate("subscription.error", { message: accountError }) }),
								react_jsx_runtime.jsx("button", { type: "button", className: S.retry, onClick: onRetry, children: translate("action.retry") })
							]
						}) : accountLoading && account === null
							? react_jsx_runtime.jsx("p", { className: S.quotaEmpty, children: translate("subscription.loading") })
							: react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, {
								children: [
									credits !== null ? react_jsx_runtime.jsx(BalanceContent, { balance: credits, state: "ok", message: null, translate, onRetry }) : null,
									// An account with a balance but no readable window must not
									// also claim that the provider returned no quota windows.
									quotaWindows.length > 0 || credits === null ? react_jsx_runtime.jsx(SubscriptionContent, { provider: account ?? { status: "unavailable", windows: [] }, adapter: account?.adapter ?? provider.adapter, translate }) : null
								]
							})
						: react_jsx_runtime.jsx(BalanceContent, { balance: account?.balance ?? null, state: balanceState, message: balanceMessage, translate, onRetry }),
				provider.adapter === "qianwen-token-plan" && account?.status === "ok" && account?.quota?.unit === "credits" && typeof account?.quota?.total === "number" && Number.isFinite(account.quota.total)
					? react_jsx_runtime.jsx("p", { className: S.note, "data-qianwen-quota": true, children: translate("qianwen.quotaTotal", { value: fmt(account.quota.total) }) }) : null,
				provider.qianwenAuthManaged === true && provider.adapter === "qianwen-token-plan" ? react_jsx_runtime.jsx(QianwenConnect, { account, translate, onRetry }) : null,
				react_jsx_runtime.jsx(AccountHealth, { account, translate }),
				reasonText !== null && status !== "ok" && account?.reason !== "qianwen-plan-data-missing" ? react_jsx_runtime.jsx("p", { className: S.note, children: reasonText }) : null
				]
			});
		}

		/** Group normalized usage rows by the exact route and full model key. */
		function buildProviderUsage(days, month = null) {
			const providers = new Map();
			const compare = (a, b) => b.tokens - a.tokens || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
			for (const day of Array.isArray(days) ? days : []) {
				if (month !== null && (typeof day?.date !== "string" || day.date.slice(0, 7) !== month)) continue;
				for (const row of Array.isArray(day?.models) ? day.models : []) {
					if (typeof row?.model !== "string" || !Number.isFinite(row.tokens) || row.tokens < 0) continue;
					const slash = row.model.indexOf("/");
					const providerId = slash > 0 ? row.model.slice(0, slash) : "unknown";
					let provider = providers.get(providerId);
					if (provider === void 0) {
						provider = { key: providerId, tokens: 0, models: new Map() };
						providers.set(providerId, provider);
					}
					let model = provider.models.get(row.model);
					if (model === void 0) {
						model = { key: row.model, tokens: 0 };
						provider.models.set(row.model, model);
					}
					model.tokens += row.tokens;
					provider.tokens += row.tokens;
				}
			}
			return [...providers.values()].map((provider) => ({
				...provider, models: [...provider.models.values()].sort(compare)
			})).sort(compare);
		}

		function ProviderUsageBreakdown({ days, month, translate, unit }) {
			const [scope, setScope] = react.useState("month");
			const providers = react.useMemo(() => buildProviderUsage(days, scope === "month" ? month : null), [days, month, scope]);
			return react_jsx_runtime.jsxs("section", { className: S.section, "data-provider-usage": true, children: [
				react_jsx_runtime.jsx("h3", { className: S.sectionTitle, children: translate("usage.byProvider") }),
				react_jsx_runtime.jsxs("select", {
					className: S.usageScope, value: scope, "aria-label": translate("usage.scope"),
					onChange: (event) => setScope(event.target.value === "all" ? "all" : "month"), children: [
						react_jsx_runtime.jsx("option", { value: "month", children: `${translate("usage.selectedMonth")} ${month}` }),
						react_jsx_runtime.jsx("option", { value: "all", children: translate("usage.allRecords") })
					]
				}),
				react_jsx_runtime.jsx("p", { className: S.note, children: translate("usage.providerHint") }),
				providers.length === 0 ? react_jsx_runtime.jsx("p", { className: S.note, children: translate("usage.noProviderUsage") }) : providers.map((provider) =>
					react_jsx_runtime.jsxs("details", { className: S.providerUsage, "data-usage-provider": provider.key, children: [
						react_jsx_runtime.jsxs("summary", { className: S.providerSummary, children: [
							react_jsx_runtime.jsx("span", { title: provider.key, children: provider.key === "unknown" ? translate("usage.unknownProvider") : provider.key }),
								react_jsx_runtime.jsxs("span", { className: S.modelTokens, children: [" · ", react_jsx_runtime.jsx(TokenCount, { value: provider.tokens, unit, focusable: false }), react_jsx_runtime.jsx("span", { "aria-hidden": true, children: " Token" })] })
						] }),
						...provider.models.map((model) => react_jsx_runtime.jsxs("div", {
							className: S.modelRow, "data-usage-model": model.key, children: [
								react_jsx_runtime.jsxs("div", { className: S.modelHead, children: [
									react_jsx_runtime.jsx("span", { className: S.modelName, title: model.key, children: modelLabelOf(model.key, translate) }),
									react_jsx_runtime.jsx(TokenCount, { className: S.modelTokens, value: model.tokens, unit })
								] }),
								react_jsx_runtime.jsx("div", { className: S.modelBarTrack, children: react_jsx_runtime.jsx("div", {
									className: S.modelBar, style: { width: `${provider.tokens > 0 ? 100 * model.tokens / provider.tokens : 0}%` }
								}) })
							] }, model.key))
					] }, provider.key))
			] });
		}

		/**
		 * One day's per-model breakdown. `day` is the wire day entry carrying
		 * `tokens`, `cacheHitRate`, and `models` (descending by tokens).
		 */
		function DayDetail({ day, translate, onBack, unit }) {
			const models = Array.isArray(day.models) ? day.models : [];
			const totalTokens = day.tokens ?? 0;
			return react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, {
				children: [
					react_jsx_runtime.jsxs("div", {
						className: S.detailHeader,
						children: [
							react_jsx_runtime.jsx("button", {
								type: "button",
								className: S.back,
								"aria-label": translate("usage.back"),
								onClick: onBack,
								children: react_jsx_runtime.jsx(IconChevronLeft, { size: 14 })
							}),
							react_jsx_runtime.jsx("span", { className: S.detailDate, children: dayLabel(day.date, translate) }),
							react_jsx_runtime.jsx("span", { className: S.detailHit, children: `${translate("usage.hitRate")} ${fmtHit(day.cacheHitRate)}` })
						]
					}),
					react_jsx_runtime.jsx("p", {
						className: S.detailSummary,
						title: `${translate("usage.total")} ${fmt(totalTokens)} · ${translate("usage.input")} ${fmt(day.inputTokens ?? 0)} · ${translate("usage.output")} ${fmt(day.outputTokens ?? 0)} · ${translate("usage.cacheRead")} ${fmt(day.cacheReadTokens ?? 0)}`,
						children: `${translate("usage.total")} ${fmtTokens(totalTokens, unit)} · ${translate("usage.input")} ${fmtTokens(day.inputTokens ?? 0, unit)} · ${translate("usage.output")} ${fmtTokens(day.outputTokens ?? 0, unit)} · ${translate("usage.cacheRead")} ${fmtTokens(day.cacheReadTokens ?? 0, unit)}`
					}),
					react_jsx_runtime.jsx("div", {
						className: S.days,
						children: models.length === 0 ? react_jsx_runtime.jsx("p", { className: S.note, children: translate("usage.noModels") }) : models.map((model) => {
							const share = totalTokens > 0 ? Math.max(3, Math.round(100 * (model.tokens ?? 0) / totalTokens)) : 0;
							return react_jsx_runtime.jsxs("div", {
								className: S.modelRow,
								children: [
									react_jsx_runtime.jsxs("div", {
										className: S.modelHead,
										children: [
											react_jsx_runtime.jsx("span", { className: S.modelName, title: model.model, children: modelLabelOf(model.model, translate) }),
											react_jsx_runtime.jsx(TokenCount, { className: S.modelTokens, value: model.tokens ?? 0, unit }),
											react_jsx_runtime.jsx("span", { className: S.modelHit, children: fmtHit(model.cacheHitRate) })
										]
									}),
									react_jsx_runtime.jsx("div", {
										className: S.modelBarTrack,
										children: react_jsx_runtime.jsx("div", { className: S.modelBar, style: { width: `${share}%` } })
									}),
									react_jsx_runtime.jsx("div", {
										className: S.modelMeta,
										title: `${translate("usage.input")} ${fmt(model.inputTokens ?? 0)} · ${translate("usage.output")} ${fmt(model.outputTokens ?? 0)} · ${translate("usage.cacheRead")} ${fmt(model.cacheReadTokens ?? 0)}`,
										children: `${translate("usage.input")} ${fmtTokens(model.inputTokens ?? 0, unit)} · ${translate("usage.output")} ${fmtTokens(model.outputTokens ?? 0, unit)} · ${translate("usage.cacheRead")} ${fmtTokens(model.cacheReadTokens ?? 0, unit)}`
									})
								]
							}, model.model);
						})
					})
				]
			});
		}

		/**
		 * Codex-style blue calendar heatmap for one month: weekday header row,
		 * weeks as rows (Mon-first), padded with placeholders. Cells are buttons
		 * that select a day.
		 */
		function MonthHeatmap({ heat, translate, selectedKey, onSelect }) {
			const select = typeof onSelect === "function" ? onSelect : () => {};
			const weekdayLabels = [
				translate("weekday.mon"),
				translate("weekday.tue"),
				translate("weekday.wed"),
				translate("weekday.thu"),
				translate("weekday.fri"),
				translate("weekday.sat"),
				translate("weekday.sun")
			];
			return react_jsx_runtime.jsxs("div", {
				className: S.heat,
				children: [
					react_jsx_runtime.jsxs("div", {
						className: S.monthGrid,
						children: [
							react_jsx_runtime.jsx("div", {
								className: S.weekHeader,
								children: weekdayLabels.map((label) => react_jsx_runtime.jsx("span", { className: S.weekLabel, children: label }, label))
							}),
							heat.weeks.map((week, weekIndex) => react_jsx_runtime.jsx("div", {
								className: S.heatRow,
								children: week.map((cell, dayIndex) => {
									if (cell === null) return react_jsx_runtime.jsx("span", { className: S.emptyCell, "aria-hidden": true }, `${weekIndex}-${dayIndex}`);
									const style = cellColor(cell.tokens, heat.max);
									const hit = cell.hitRate === null || cell.hitRate === void 0 ? "" : ` · ${translate("usage.hitRate")} ${cell.hitRate}%`;
									const isToday = cell.key === todayKey();
									return react_jsx_runtime.jsx("button", {
										type: "button",
										className: `${S.cell}${isToday ? ` ${S.cellToday}` : ""}${selectedKey === cell.key ? ` ${S.cellSelected}` : ""}`,
										style: { background: style.background, color: style.color },
										title: `${cell.key} · ${fmt(cell.tokens)} tokens${hit}`,
										"aria-label": `${cell.key} · ${fmt(cell.tokens)} tokens`,
										onClick: () => select(cell.key),
										children: react_jsx_runtime.jsx("span", { className: S.cellDay, children: cell.day })
									}, cell.key);
								})
							}, weekIndex))
						]
					}),
					react_jsx_runtime.jsxs("div", {
						className: S.legend,
						children: [
							react_jsx_runtime.jsx("span", { children: translate("usage.legendLess") }),
							[0.22, 0.42, 0.6, 0.8, 1].map((alpha, index) => react_jsx_runtime.jsx("span", {
								className: S.legendSwatch,
								style: { background: `rgba(${BLUE_RGB[0]}, ${BLUE_RGB[1]}, ${BLUE_RGB[2]}, ${alpha})` }
							}, index)),
							react_jsx_runtime.jsx("span", { children: translate("usage.legendMore") })
						]
					})
				]
			});
		}

		/** `YYYY-MM-DD` → `MM-DD 周X` display label. */
		function dayLabel(key, translate) {
			const [, month, day] = key.split("-");
			const date = new Date(Number(key.slice(0, 4)), Number(month) - 1, Number(day));
			const weekdays = [translate("weekday.sun"), translate("weekday.mon"), translate("weekday.tue"), translate("weekday.wed"), translate("weekday.thu"), translate("weekday.fri"), translate("weekday.sat")];
			return `${month}-${day} ${weekdays[date.getDay()]}`;
		}

		function monthName(month, translate) {
			const names = translate("month.names").split(",");
			return names[month] ?? String(month + 1);
		}

		/**
		 * Display label for a `provider/model` attribution key (the same model
		 * served by different providers must stay distinguishable).
		 */
		function modelLabelOf(key, translate) {
			if (typeof key !== "string") return "";
			const slash = key.indexOf("/");
			if (slash === -1) return key;
			const provider = key.slice(0, slash);
			const model = key.slice(slash + 1);
			const providerLabel = provider === "unknown" ? translate("usage.unknownModel") : provider;
			const modelLabel = model === "unknown" || model === "" ? translate("usage.unknownModel") : model;
			return `${providerLabel} · ${modelLabel}`;
		}
		//#endregion

		//#region locales
		/** `usageStats` namespace dictionaries (the zh key set is the source of truth). */
		const NS = "usageStats";
		const zh = {
			"follow.label": "跟随当前会话",
			"follow.ready": "已跟随当前主会话的模型供应商。",
			"follow.loading": "正在确认当前会话的模型选择，暂保留手动卡片。",
			"follow.unavailable": "跟随暂不可用，当前使用手动选择。",
			"follow.unmatched": "当前会话的供应商未匹配，当前使用手动选择。",
			"follow.noSession": "没有唯一的主会话，当前使用手动选择。",
			"panel.title": "用量与余额",
			"panel.badge": "用量/余额",
			"account.reason.hostClientMetadataMissing": "缺少客户端版本、语言或时区，暂未请求账户余额。",
			"account.reason.openCodeGoAccessDenied": "该密钥无权访问 OpenCode Go 用量；请检查订阅及账户权限。",
			"account.reason.qianwenPlanDataMissing": "千问未返回个人套餐或用量信息，请在官方控制台确认账号和订阅状态。",
			"panel.floatingEntry": "使用备用悬浮入口（Alt+Shift+U）",
			"panel.navigationEntry": "在侧栏显示用量导航页",
			"panel.monthlyRemaining": "月剩余 {value}",
			"panel.window.session": "短窗",
			"panel.window.daily": "日",
			"panel.window.weekly": "长窗",
			"panel.window.monthly": "月",
			"panel.window.billing": "周期",
			"panel.window.quota": "总",
			"panel.window.other": "其他额度",
			"panel.quotaWindowWarning": "部分订阅窗口剩余不超过 5%，请展开查看",
			"panel.quotaWindowLimited": "部分订阅窗口已受限，请展开查看",
			"panel.quotaWarningShort": "额度不足",
			"orcarouter.choiceSuffix": "（赞助集成）",
			"orcarouter.addError": "未能添加 OrcaRouter，请稍后重试。",
			"qianwen.privacy": "连接将请求千问账户管理授权；凭据交由 DSH 本机凭据服务保存，可能以文件形式存储。请在千问页面查看权限。",
			"qianwen.connect": "连接千问账户",
			"qianwen.open": "打开千问官方授权页面",
			"qianwen.check": "已授权，检查连接",
			"qianwen.disconnect": "移除本机授权",
			"qianwen.quotaTotal": "套餐基础额度：{value} Credits（不含加油包）",
			"qianwen.status.expired": "授权已过期，请重新连接。",
			"qianwen.status.denied": "授权被拒绝。",
			"qianwen.status.busy": "操作正在进行，请稍后重试。",
			"qianwen.status.storage-unavailable": "DSH 凭据服务不可写。",
			"qianwen.status.storage-shadowed": "本机其他凭据来源覆盖了此授权，请检查 DSH 凭据设置。",
			"qianwen.status.unavailable": "连接暂不可用，请重试。",
			"qianwen.status.unsupported": "不支持此操作。",
			"account.title": "供应商账户",
			"account.provider": "当前供应商",
			"account.moreOptions": "更多账户选项",
			"account.showOther": "显示其他账户和未识别的路由",
			"pricing.peak": "峰时",
			"pricing.offPeak": "闲时",
			"pricing.peakCountdown": "峰时 · {time} 后进入闲时",
			"pricing.offPeakCountdown": "闲时 · {time} 后进入峰时",
			"account.balanceMode": "API 余额",
			"account.loading": "正在加载供应商…",
			"account.status.loading": "查询中",
			"account.status.signedOut": "未登录",
			"account.status.stale": "数据已过期",
			"account.status.blocked": "已阻止",
			"account.status.unsupported": "不支持余额",
			"account.status.invalidResponse": "响应异常",
			"account.status.unknown": "未知",
			"account.invalidResponse": "供应商返回了无法识别的额度数据。",
			"account.reason.dnsResolutionFailed": "无法解析供应商域名。",
			"account.reason.allAddressesUnreachable": "已验证的网络地址均无法连接。",
			"account.reason.upstreamNotJson": "上游返回的不是 JSON",
			"account.reason.upstreamInvalidJson": "上游返回了无法解析的 JSON",
			"account.reason.sub2apiBalanceShapeUnrecognized": "Sub2API 余额接口返回了未识别的数据结构。",
			"account.reason.timeout": "账户请求超时。",
			"account.reason.rateLimited": "供应商限制了账户查询频率。",
			"account.reason.unauthorized": "账户凭据未通过验证。",
			"account.reason.upstreamTooLarge": "上游响应超过安全大小限制。",
			"account.reason.upstreamInvalidResponse": "上游返回了无法识别的响应。",
			"account.reason.blockedNetwork": "账户请求被本地网络安全策略阻止。",
			"account.reason.noValidatedAddress": "没有可安全连接的供应商地址。",
			"account.reason.monitorBaseUrlMissing": "未取得查询地址；请在 monitors.<id>.usageBaseURL 显式配置额度接口地址。",
			"account.reason.monitorBaseUrlInvalid": "查询地址或 provider baseURL 无效；请检查 monitors.<id>.usageBaseURL 与 provider 地址配置。",
			"account.reason.unknown": "账户查询失败，未提供可安全展示的诊断信息。",
			"account.health.lastAttempt": "上次尝试",
			"account.health.lastSuccess": "上次成功",
			"account.health.age": "数据年龄",
			"account.health.provenance": "数据来源",
			"account.provenance.official": "官方接口",
			"account.provenance.provider": "供应商接口",
			"account.provenance.configured": "自定义配置",
			"account.provenance.experimental": "实验性探测",
			"account.provenance.unknown": "未知",
			"account.blocked": "账户查询被本地安全策略阻止，请检查 HTTPS、同源和私网访问设置。",
			"balance.title": "账户余额",
			"balance.provider": "供应商",
			"balance.noSchemeTag": "无余额接口",
			"balance.unsupported": "该供应商没有公开的余额查询接口。",
			"balance.total": "总余额",
			"balance.remaining": "可用余额",
			"balance.used": "已使用",
			"balance.toppedUp": "充值余额",
			"balance.granted": "赠送余额",
			"balance.available": "可用",
			"balance.unavailable": "不可用",
			"balance.loading": "正在查询余额…",
			"balance.noCredential": "未配置 {ref}（请编辑 ~/.dsh/.credentials.yaml）",
			"balance.signedOut": "尚未登录 DeepSeek Account。请先在 DSH Desktop 的账号设置中登录。",
			"balance.empty": "当前账号没有可展示的余额钱包。",
			"balance.walletBreakdown": "充值 {toppedUp} · 赠送 {granted}",
			"balance.error": "余额获取失败：{message}",
			"subscription.title": "订阅额度",
			"subscription.loading": "正在查询订阅额度…",
			"subscription.error": "订阅额度获取失败：{message}",
			"subscription.status.ok": "实时",
			"subscription.status.notConfigured": "未配置",
			"subscription.status.unauthorized": "需重新登录",
			"subscription.status.rateLimited": "请求受限",
			"subscription.status.unavailable": "暂不可用",
			"subscription.window.session": "5 小时窗口",
			"subscription.window.daily": "每日窗口",
			"subscription.window.weekly": "每周窗口",
			"subscription.window.monthly": "每月窗口",
			"subscription.window.kimiMonthly": "会员共享月额度",
			"subscription.window.quota": "总额度",
			"subscription.window.mcp": "MCP 月度额度",
			"subscription.used": "已用 {value}%",
			"subscription.remaining": "剩余 {value}",
			"subscription.resets": "{time}后重置",
			"subscription.resetDue": "已到重置时间",
			"duration.minutes": "{minutes} 分钟",
			"duration.hoursMinutes": "{hours} 小时 {minutes} 分钟",
			"duration.daysHours": "{days} 天 {hours} 小时",
			"subscription.notConfigured": "配置 {refs} 后显示真实订阅比例。",
			"subscription.unauthorized": "凭据已失效，请更新后重试。",
			"subscription.rateLimited": "供应商暂时限制查询，请稍后重试。",
			"subscription.windowLimited": "额度受限",
			"subscription.unavailable": "供应商没有返回可识别的额度窗口。",
			"subscription.planUnknown": "订阅计划",
			"usage.numberUnit": "数字单位",
			"usage.unit.international": "K / M / B",
			"usage.unit.chinese": "中文（万 / 亿）",
			"usage.title": "Token 用量",
			"usage.byProvider": "供应商与模型用量",
			"usage.scope": "统计范围",
			"usage.selectedMonth": "所选月份",
			"usage.allRecords": "全部记录",
			"usage.providerHint": "按实际路由分组，按 Token 用量降序排列；展开查看模型。",
			"usage.noProviderUsage": "当前范围没有分模型数据。",
			"usage.unknownProvider": "未知供应商",
			"usage.today": "今日",
			"usage.month": "本月",
			"usage.total": "累计",
			"usage.loading": "正在统计用量…",
			"usage.error": "用量统计失败：{message}",
			"usage.heatmap": "当月每日用量",
			"usage.recent": "最近 14 天",
			"usage.legendLess": "少",
			"usage.legendMore": "多",
			"usage.back": "返回",
			"usage.hitRate": "缓存命中",
			"usage.hit.today": "今日缓存命中率",
			"usage.input": "输入",
			"usage.output": "输出",
			"usage.cacheRead": "缓存读",
			"usage.unknownModel": "未知模型",
			"usage.noModels": "这一天没有分模型数据。",
			"sessionCost.title": "最近会话费用",
			"sessionCost.untitled": "未命名会话",
			"sessionCost.meta": "{tokens} Token · {models}",
			"sessionCost.tokensOnly": "{tokens} Token",
			"export.title": "安全导出",
			"export.dailyCsv": "每日 CSV",
			"export.sessionsCsv": "会话 CSV",
			"export.json": "完整 JSON",
			"budget.period.daily": "今日估算",
			"budget.period.monthly": "本月估算",
			"budget.level.normal": "正常",
			"budget.level.warning": "接近预算",
			"budget.level.critical": "已超预算",
			"budget.level.unknown": "费用不完整",
			"budget.summary": "{period}：{spent} / {limit} · {level}",
			"month.year": "{year}年{month}",
			"action.refresh": "刷新",
			"action.retry": "重试",
			"action.close": "关闭",
			"action.prevMonth": "上个月",
			"action.nextMonth": "下个月",
			"action.today": "回到今天",
			"panel.updatedAt": "更新于 {time}",
			"weekday.mon": "一",
			"weekday.tue": "二",
			"weekday.wed": "三",
			"weekday.thu": "四",
			"weekday.fri": "五",
			"weekday.sat": "六",
			"weekday.sun": "日",
			"month.names": "1月,2月,3月,4月,5月,6月,7月,8月,9月,10月,11月,12月"
		};
		const en = {
			"follow.label": "Follow current session",
			"follow.ready": "Following the main session's confirmed model provider.",
			"follow.loading": "Checking the current selection; showing the manual account for now.",
			"follow.unavailable": "Follow is unavailable; using the manual selection.",
			"follow.unmatched": "No exact provider match; using the manual selection.",
			"follow.noSession": "No single main session; using the manual selection.",
			"panel.title": "Usage & Balance",
			"panel.badge": "Usage/Balance",
			"account.reason.hostClientMetadataMissing": "Client version, language, or time zone is missing; the account balance was not requested.",
			"account.reason.openCodeGoAccessDenied": "This key cannot access OpenCode Go usage. Check the subscription and account permissions.",
			"account.reason.qianwenPlanDataMissing": "Qianwen returned no personal plan or usage data. Check the account and subscription in the official console.",
			"panel.floatingEntry": "Use floating entry (Alt+Shift+U)",
			"panel.navigationEntry": "Show usage page in sidebar",
			"panel.monthlyRemaining": "Month left {value}",
			"panel.window.session": "short",
			"panel.window.daily": "day",
			"panel.window.weekly": "long",
			"panel.window.monthly": "mo",
			"panel.window.billing": "cycle",
			"panel.window.quota": "total",
			"panel.window.other": "other quota",
			"panel.quotaWindowWarning": "A subscription window has 5% or less remaining; open the panel for details",
			"panel.quotaWindowLimited": "A subscription window is limited; open the panel for details",
			"panel.quotaWarningShort": "Low quota",
			"orcarouter.choiceSuffix": " (Sponsored integration)",
			"orcarouter.addError": "Could not add OrcaRouter. Please try again.",
			"qianwen.privacy": "Connecting requests Qianwen account management access. DSH stores the credential locally, possibly in a file. Review permissions on Qianwen's page.",
			"qianwen.connect": "Connect Qianwen account",
			"qianwen.open": "Open official Qianwen authorization",
			"qianwen.check": "Authorized; check connection",
			"qianwen.disconnect": "Remove local authorization",
			"qianwen.quotaTotal": "Base plan quota: {value} Credits (excluding add-ons)",
			"qianwen.status.expired": "Authorization expired; reconnect.",
			"qianwen.status.denied": "Authorization was denied.",
			"qianwen.status.busy": "An operation is running; try again shortly.",
			"qianwen.status.storage-unavailable": "DSH credential storage is unavailable.",
			"qianwen.status.storage-shadowed": "Another local credential source overrides this authorization; check DSH credentials.",
			"qianwen.status.unavailable": "Connection unavailable; try again.",
			"qianwen.status.unsupported": "Unsupported action.",
			"account.title": "Provider account",
			"account.provider": "Current provider",
			"account.moreOptions": "More account options",
			"account.showOther": "Show other accounts and unrecognized routes",
			"pricing.peak": "Peak",
			"pricing.offPeak": "Off-peak",
			"pricing.peakCountdown": "Peak · off-peak in {time}",
			"pricing.offPeakCountdown": "Off-peak · peak in {time}",
			"account.balanceMode": "API balance",
			"account.loading": "Loading providers…",
			"account.status.loading": "Loading",
			"account.status.signedOut": "Signed out",
			"account.status.stale": "Stale data",
			"account.status.blocked": "Blocked",
			"account.status.unsupported": "Balance unsupported",
			"account.status.invalidResponse": "Invalid response",
			"account.status.unknown": "Unknown",
			"account.invalidResponse": "The provider returned unrecognized quota data.",
			"account.reason.dnsResolutionFailed": "The provider hostname could not be resolved.",
			"account.reason.allAddressesUnreachable": "None of the validated network addresses could be reached.",
			"account.reason.upstreamNotJson": "The upstream response was not JSON",
			"account.reason.upstreamInvalidJson": "The upstream returned unparsable JSON",
			"account.reason.sub2apiBalanceShapeUnrecognized": "The Sub2API balance endpoint returned an unrecognized data shape.",
			"account.reason.timeout": "The account request timed out.",
			"account.reason.rateLimited": "The provider rate limited account checks.",
			"account.reason.unauthorized": "The account credential was rejected.",
			"account.reason.upstreamTooLarge": "The upstream response exceeded the safety size limit.",
			"account.reason.upstreamInvalidResponse": "The upstream returned an unrecognized response.",
			"account.reason.blockedNetwork": "The account request was blocked by the local network policy.",
			"account.reason.noValidatedAddress": "No validated provider address was available.",
			"account.reason.monitorBaseUrlMissing": "No endpoint is available. Set the quota endpoint in monitors.<id>.usageBaseURL.",
			"account.reason.monitorBaseUrlInvalid": "The endpoint or provider baseURL is invalid. Check monitors.<id>.usageBaseURL and the provider URL.",
			"account.reason.unknown": "The account check failed without a safe diagnostic detail.",
			"account.health.lastAttempt": "Last attempt",
			"account.health.lastSuccess": "Last success",
			"account.health.age": "Data age",
			"account.health.provenance": "Source",
			"account.provenance.official": "Official API",
			"account.provenance.provider": "Provider API",
			"account.provenance.configured": "Configured",
			"account.provenance.experimental": "Experimental",
			"account.provenance.unknown": "Unknown",
			"account.blocked": "The account query was blocked by the local security policy. Check HTTPS, same-origin, and private-network settings.",
			"balance.title": "Account balance",
			"balance.provider": "Provider",
			"balance.noSchemeTag": "no balance API",
			"balance.unsupported": "This provider has no public balance interface.",
			"balance.total": "Total balance",
			"balance.remaining": "Available balance",
			"balance.used": "Used",
			"balance.toppedUp": "Topped up",
			"balance.granted": "Granted",
			"balance.available": "available",
			"balance.unavailable": "unavailable",
			"balance.loading": "Fetching balance…",
			"balance.noCredential": "{ref} is not configured (edit ~/.dsh/.credentials.yaml)",
			"balance.signedOut": "Not signed in to DeepSeek Account. Sign in from DSH Desktop account settings first.",
			"balance.empty": "This account has no displayable balance wallets.",
			"balance.walletBreakdown": "Topped up {toppedUp} · granted {granted}",
			"balance.error": "Balance fetch failed: {message}",
			"subscription.title": "Subscription usage",
			"subscription.loading": "Fetching subscription usage…",
			"subscription.error": "Subscription usage failed: {message}",
			"subscription.status.ok": "Live",
			"subscription.status.notConfigured": "Not configured",
			"subscription.status.unauthorized": "Sign in again",
			"subscription.status.rateLimited": "Rate limited",
			"subscription.status.unavailable": "Unavailable",
			"subscription.window.session": "5-hour window",
			"subscription.window.daily": "Daily window",
			"subscription.window.weekly": "Weekly window",
			"subscription.window.monthly": "Monthly window",
			"subscription.window.kimiMonthly": "Shared membership monthly quota",
			"subscription.window.quota": "Total quota",
			"subscription.window.mcp": "Monthly MCP quota",
			"subscription.used": "{value}% used",
			"subscription.remaining": "{value} remaining",
			"subscription.resets": "Resets in {time}",
			"subscription.resetDue": "Reset due",
			"duration.minutes": "{minutes}m",
			"duration.hoursMinutes": "{hours}h {minutes}m",
			"duration.daysHours": "{days}d {hours}h",
			"subscription.notConfigured": "Configure {refs} to show live subscription usage.",
			"subscription.unauthorized": "The credential has expired; update it and retry.",
			"subscription.rateLimited": "The provider is rate limiting checks; retry later.",
			"subscription.windowLimited": "Allowance limited",
			"subscription.unavailable": "The provider returned no recognizable quota windows.",
			"subscription.planUnknown": "Subscription plan",
			"usage.numberUnit": "Number units",
			"usage.unit.international": "K / M / B",
			"usage.unit.chinese": "Chinese (万 / 亿)",
			"usage.title": "Token usage",
			"usage.byProvider": "Usage by provider and model",
			"usage.scope": "Usage range",
			"usage.selectedMonth": "Selected month",
			"usage.allRecords": "All records",
			"usage.providerHint": "Exact routes, ordered by token usage. Expand to see models.",
			"usage.noProviderUsage": "No model usage in this range.",
			"usage.unknownProvider": "Unknown provider",
			"usage.today": "Today",
			"usage.month": "This month",
			"usage.total": "All time",
			"usage.loading": "Aggregating usage…",
			"usage.error": "Usage aggregation failed: {message}",
			"usage.heatmap": "Daily usage this month",
			"usage.recent": "Last 14 days",
			"usage.legendLess": "Less",
			"usage.legendMore": "More",
			"usage.back": "Back",
			"usage.hitRate": "Cache hit",
			"usage.hit.today": "Today's cache hit rate",
			"usage.input": "Input",
			"usage.output": "Output",
			"usage.cacheRead": "Cache read",
			"usage.unknownModel": "Unknown model",
			"usage.noModels": "No per-model data for this day.",
			"sessionCost.title": "Recent session costs",
			"sessionCost.untitled": "Untitled session",
			"sessionCost.meta": "{tokens} tokens · {models}",
			"sessionCost.tokensOnly": "{tokens} tokens",
			"export.title": "Secret-free export",
			"export.dailyCsv": "Daily CSV",
			"export.sessionsCsv": "Sessions CSV",
			"export.json": "Full JSON",
			"budget.period.daily": "Today estimated",
			"budget.period.monthly": "This month estimated",
			"budget.level.normal": "Normal",
			"budget.level.warning": "Near budget",
			"budget.level.critical": "Over budget",
			"budget.level.unknown": "Incomplete cost",
			"budget.summary": "{period}: {spent} / {limit} · {level}",
			"month.year": "{month} {year}",
			"action.refresh": "Refresh",
			"action.retry": "Retry",
			"action.close": "Close",
			"action.prevMonth": "Previous month",
			"action.nextMonth": "Next month",
			"action.today": "Today",
			"panel.updatedAt": "Updated at {time}",
			"weekday.mon": "M",
			"weekday.tue": "T",
			"weekday.wed": "W",
			"weekday.thu": "T",
			"weekday.fri": "F",
			"weekday.sat": "S",
			"weekday.sun": "S",
			"month.names": "Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec"
		};
		//#endregion

		//#region plugin body
		/** Services required by the client plugin body. */
		const inject = ["slots", "locale"];

		/**
		 * Client plugin body: register dictionaries and the sidebar account panel.
		 * @param ctx - client root context.
		 */
		function apply(ctx) {
			if (typeof ctx.inject === "function") try { ctx.inject(["sessions", "modelDirectories"], (linked) => {
				const value = { sessions: linked.sessions, modelDirectories: linked.modelDirectories };
				setFollowServices(value);
				linked.effect(() => () => { if (followServices === value) setFollowServices(null); });
			}); } catch { /* Older Hosts keep the manual panel. */ }
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "usage-stats: dictionaries");
			ctx.effect(() => {
				const onKey = (event) => {
					if (!overlayCount || event.defaultPrevented || event.repeat || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || (event.code !== "KeyU" && event.key?.toLowerCase() !== "u")) return;
					const target = event.target;
					if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "")) return;
					event.preventDefault(); setFloatingEntry(!floatingEntry);
				};
				window.addEventListener?.("keydown", onKey);
				return () => window.removeEventListener?.("keydown", onKey);
			}, "usage-stats: floating entry shortcut");
			ctx.slots.inject("sidebar.footer.action", () => {
				let dispose = null, currentOrder = null;
				const sync = () => {
					// Keep DOM/keyboard order aligned with the visually stacked rows.
					// DS Bot's return entry is registered at -300 in the classic view.
					const order = dsBotSurface === "agent" ? -301 : 10;
					if (currentOrder === order) return;
					dispose?.();
					dispose = ctx.slots.register({ name: "sidebar.footer.action", id: "usage-stats", locale: NS, order }, SidebarEntry);
					currentOrder = order;
				};
				const unsubscribe = subscribeDSBotSurface(sync);
				sync();
				return () => { unsubscribe(); dispose?.(); };
			});
			ctx.slots.inject("shell.overlay", () => ctx.slots.register({
				name: "shell.overlay", id: "usage-stats-floating", locale: NS, order: 10
			}, OverlayEntry));
			// Older hosts may not expose either slot. A navigation row is offered
			// only after both contracts exist; the footer remains the sole data owner.
			ctx.slots.inject("main", () => {
				const dispose = ctx.slots.register({ name: "main", key: MAIN_PANEL_ID, locale: NS }, NavigationPage);
				mainSlotReady = true; publishEntry();
				return () => { mainSlotReady = false; dispose(); publishEntry(); };
			});
			ctx.slots.inject("sidebar.panellist", () => {
				let dispose = null;
				const sync = () => {
					if (navigationEntry && mainSlotReady && dispose === null) {
						dispose = ctx.slots.register({ name: "sidebar.panellist", id: MAIN_PANEL_ID, order: 10, locale: NS,
							label: () => ctx.locale.bind(NS)("panel.badge") }, NavigationIcon);
					} else if ((!navigationEntry || !mainSlotReady) && dispose !== null) {
						const remove = dispose; dispose = null; remove();
					}
				};
				navSlotReady = true;
				const unsubscribe = subscribeEntry(sync);
				sync(); publishEntry();
				return () => { unsubscribe(); navSlotReady = false; dispose?.(); publishEntry(); };
			});
		}
		//#endregion

		exports.watchSessionProvider = watchSessionProvider;
		exports.setFollowServices = setFollowServices;
		exports.FOLLOW_STORAGE_KEY = FOLLOW_STORAGE_KEY;
		exports.TOKEN_UNIT_STORAGE_KEY = TOKEN_UNIT_STORAGE_KEY;
		exports.readTokenUnit = readTokenUnit;
		exports.writeTokenUnit = writeTokenUnit;
		exports.readFollowPreference = readFollowPreference;
		exports.apply = apply;
		exports.inject = inject;
		exports.UsageStatsPanel = UsageStatsPanel;
		exports.DayDetail = DayDetail;
		exports.buildProviderUsage = buildProviderUsage;
		exports.ProviderUsageBreakdown = ProviderUsageBreakdown;
		exports.ProviderAccountCard = ProviderAccountCard;
		exports.MonthHeatmap = MonthHeatmap;
		exports.buildMonthHeatmap = buildMonthHeatmap;
		exports.cellColor = cellColor;
		exports.createLoader = createLoader;
		exports.buildProviderChoices = buildProviderChoices;
		exports.buildProviderPickerChoices = buildProviderPickerChoices;
		exports.loadOrcaRouterIntegration = loadOrcaRouterIntegration;
		exports.accountRequestHeaders = accountRequestHeaders;
		exports.addOrcaRouterIntegration = addOrcaRouterIntegration;
		exports.modelLabelOf = modelLabelOf;
		exports.fmt = fmt;
		exports.fmtTokens = fmtTokens;
		exports.fullTokenCount = fullTokenCount;
		exports.TokenCount = TokenCount;
		exports.fmtCurrency = fmtCurrency;
		exports.budgetWindowText = budgetWindowText;
		exports.buildSessionCostRows = buildSessionCostRows;
		exports.sessionCostMeta = sessionCostMeta;
		exports.badgeAccountValue = badgeAccountValue;
		exports.badgeWarnOf = badgeWarnOf;
		exports.shouldDismissPanel = shouldDismissPanel;
		exports.safeDiagnosticReason = safeDiagnosticReason;
		exports.formatResetCountdown = formatResetCountdown;
		exports.tariffWindowText = tariffWindowText;
		exports.measureFooterLane = measureFooterLane;
		exports.setNavigationEntry = setNavigationEntry;
		exports.providerChoiceLabel = providerChoiceLabel;
		exports.ORCAROUTER_ADD_SENTINEL = ORCAROUTER_ADD_SENTINEL;
		exports.SELECTED_PROVIDER_STORAGE_KEY = SELECTED_PROVIDER_STORAGE_KEY;
		exports.authoritativeProviderList = authoritativeProviderList;
		exports.readSelectedProvider = readSelectedProvider;
		exports.reconcileSelectedProvider = reconcileSelectedProvider;
		exports.writeSelectedProvider = writeSelectedProvider;
		return module.exports;
	}
});
