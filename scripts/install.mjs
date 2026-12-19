#!/usr/bin/env node

import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const knownFlags = new Set(["--check", "--dry-run", "--no-enable", "--help"]);
const args = new Set();
let profile = "web";
let profileSpecified = false;
const input = process.argv.slice(2);
for (let i = 0; i < input.length; i++) {
	const arg = input[i];
	if (arg === "--profile" || arg.startsWith("--profile=")) {
		if (profileSpecified) { console.error("Specify --profile only once"); process.exit(2); }
		profileSpecified = true;
		profile = arg === "--profile" ? input[++i] : arg.slice("--profile=".length);
		if (typeof profile !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(profile)) {
			console.error("Invalid profile: use 1–64 letters, digits, dots, underscores or hyphens, starting with a letter or digit");
			process.exit(2);
		}
		continue;
	}
	if (!knownFlags.has(arg)) {
		console.error(`Unknown option: ${arg}`);
		process.exit(2);
	}
	args.add(arg);
}

if (args.has("--help")) {
	console.log(`dsh-usage-stats installer

Usage:
  npx --yes github:Ychris12138/dsh-usage-stats [options]

Options:
  --check      Verify the installed package and Cordis patch without changing them
  --dry-run    Print the resolved paths and planned changes
  --no-enable  Install files without editing cordis.patch.yml
  --profile    Profile to enable (default: web; use ds-bot for standalone DS Bot)
  --help       Show this help

Set DSH_HOME to override the default ~/.dsh location.`);
	process.exit(0);
}

const sourceRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const sourcePackage = JSON.parse(await readFile(join(sourceRoot, "package.json"), "utf8"));
const dshHome = process.env.DSH_HOME ?? join(homedir(), ".dsh");
const packagePath = sourcePackage.name.split("/");
if (packagePath.some((part) => part === "" || part === "." || part === "..")) {
	throw new Error(`invalid package name: ${sourcePackage.name}`);
}
const target = join(dshHome, "profiles", "node_modules", ...packagePath);
const patchPath = join(dshHome, "profiles", profile, "cordis.patch.yml");
const legacyPackageName = sourcePackage.name.split("/").at(-1);
const quotedPackageName = JSON.stringify(sourcePackage.name);
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const scopedNamePattern = escapeRegExp(sourcePackage.name);
const legacyNamePattern = escapeRegExp(legacyPackageName);
const pluginLine = new RegExp(`^\\s+name:\\s*(?:"${scopedNamePattern}"|'${scopedNamePattern}')\\s*$`, "gm");
const unquotedScopedPluginLine = new RegExp(`^(\\s+name:\\s*)${scopedNamePattern}\\s*$`, "gm");
const legacyPluginLine = new RegExp(`^(\\s+name:\\s*)(?:"${legacyNamePattern}"|'${legacyNamePattern}'|${legacyNamePattern})\\s*$`, "gm");
const patchBlock = `# dsh-usage-stats: token usage heatmap + DeepSeek balance
- insert:
    - id: usage-stats
      name: ${quotedPackageName}
`;
const emptySequenceRoot = /^\[\](?:[ \t]+#.*)?$/;

function meaningfulPatchLines(text) {
	return String(text).split(/\r?\n/).map((line, index) => ({
		index,
		indent: line.match(/^[ \t]*/)?.[0].length ?? 0,
		content: line.trim()
	})).filter(({ content }) => content !== "" && !content.startsWith("#") && content !== "---" && content !== "...");
}

/** Remove a YAML document whose only value is the empty root sequence `[]`. */
function withoutEmptySequenceRoot(text) {
	const meaningful = meaningfulPatchLines(text);
	if (meaningful.length === 0) return text;
	const rootIndent = Math.min(...meaningful.map(({ indent }) => indent));
	const emptyRoot = meaningful.find(({ indent, content }) => indent === rootIndent && emptySequenceRoot.test(content));
	if (emptyRoot === void 0) return text;
	const lines = String(text).split(/\r?\n/);
	const inlineComment = lines[emptyRoot.index].match(/^([ \t]*)\[\][ \t]+(#.*)$/);
	if (inlineComment === null) lines.splice(emptyRoot.index, 1);
	else lines[emptyRoot.index] = `${inlineComment[1]}${inlineComment[2]}`;
	return lines.filter((line) => line.trim() !== "...").join("\n").trimEnd();
}

/** Detect the exact invalid shape produced by older installers: `[]` plus list entries. */
function assertNoEmptyRootConflict(text) {
	const meaningful = meaningfulPatchLines(text);
	if (meaningful.length < 2) return;
	const rootIndent = Math.min(...meaningful.map(({ indent }) => indent));
	const roots = meaningful.filter(({ indent }) => indent === rootIndent);
	if (roots.some(({ content }) => emptySequenceRoot.test(content)) && roots.length > 1) {
		throw new Error(`invalid YAML in ${patchPath}: empty root sequence [] cannot be combined with patch entries; rerun the installer to repair it`);
	}
}

function countMatches(text, pattern) {
	return [...String(text).matchAll(pattern)].length;
}

/** Migrate the pre-scope entry and repair an invalid unquoted scoped YAML value. */
function normalizePluginIdentity(text) {
	const scopedCount = countMatches(text, pluginLine);
	const legacyCount = countMatches(text, legacyPluginLine) + countMatches(text, unquotedScopedPluginLine);
	if (scopedCount + legacyCount > 1) {
		throw new Error(`multiple dsh-usage-stats entries in ${patchPath}; keep one ${quotedPackageName} entry`);
	}
	return String(text)
		.replace(legacyPluginLine, (_, prefix) => `${prefix}${quotedPackageName}`)
		.replace(unquotedScopedPluginLine, (_, prefix) => `${prefix}${quotedPackageName}`);
}

/** Preserve existing YAML/comments while adding exactly one plugin patch entry. */
function enablePluginInPatch(text) {
	const base = normalizePluginIdentity(withoutEmptySequenceRoot(text));
	if (countMatches(base, pluginLine) > 0) return base;
	return base.trim() === "" ? patchBlock : `${base.trimEnd()}\n\n${patchBlock}`;
}

async function readOptional(path) {
	try {
		return await readFile(path, "utf8");
	} catch (error) {
		if (error?.code === "ENOENT") return null;
		throw error;
	}
}

async function verify(expectEnabled) {
	const installedRaw = await readOptional(join(target, "package.json"));
	if (installedRaw === null) throw new Error(`package is not installed at ${target}`);
	const installed = JSON.parse(installedRaw);
	if (installed.name !== sourcePackage.name || installed.version !== sourcePackage.version) {
		throw new Error(`installed package is ${installed.name ?? "unknown"}@${installed.version ?? "unknown"}; expected ${sourcePackage.name}@${sourcePackage.version}`);
	}
	if (expectEnabled) {
		const patch = await readOptional(patchPath) ?? "";
		assertNoEmptyRootConflict(patch);
		const count = countMatches(patch, pluginLine);
		if (count !== 1) throw new Error(`expected exactly one dsh-usage-stats entry in ${patchPath}; found ${count}`);
		if (countMatches(patch, legacyPluginLine) > 0) throw new Error(`legacy package name ${legacyPackageName} remains in ${patchPath}`);
		if (countMatches(patch, unquotedScopedPluginLine) > 0) throw new Error(`scoped package name must be quoted in ${patchPath}`);
	}
	console.log(`Verified ${sourcePackage.name}@${sourcePackage.version}`);
	console.log(`  package: ${target}`);
	if (expectEnabled) console.log(`  patch:   ${patchPath}`);
}

const enable = !args.has("--no-enable");
if (args.has("--dry-run")) {
	console.log(`Would install ${sourcePackage.name}@${sourcePackage.version}`);
	console.log(`  package: ${target}`);
	console.log(`  patch:   ${enable ? patchPath : "unchanged (--no-enable)"}`);
	process.exit(0);
}

if (args.has("--check")) {
	await verify(enable);
	process.exit(0);
}

await mkdir(target, { recursive: true });
for (const entry of ["lib", "cordis.patch.yml", "package.json", "README.md", "LICENSE", "SECURITY.md"]) {
	await cp(join(sourceRoot, entry), join(target, entry), { recursive: true, force: true });
}
await mkdir(join(target, "scripts"), { recursive: true });
await cp(fileURLToPath(import.meta.url), join(target, "scripts", "install.mjs"), { force: true });

if (enable) {
	await mkdir(dirname(patchPath), { recursive: true });
	const current = await readOptional(patchPath) ?? "";
	const enabledPatch = enablePluginInPatch(current);
	if (enabledPatch !== current) await writeFile(patchPath, enabledPatch, "utf8");
}

await verify(enable);
console.log(`Installation complete. Restart the ${profile} host, then refresh its window.`);
console.log("Balance is optional: configure DEEPSEEK_API_KEY in <DSH_HOME>/.credentials.yaml.");
