import { readFile } from "node:fs/promises";

export function validatePublishedPackage(manifest, frozen, published) {
  if (frozen.version !== manifest.version || !/^sha512-[A-Za-z0-9+/]+={0,2}$/.test(frozen.integrity ?? "")) {
    throw new Error("Frozen package version or SHA-512 integrity is missing or invalid");
  }
  if (published.name !== manifest.name || published.version !== manifest.version || published.dist?.integrity !== frozen.integrity) {
    throw new Error("Published npm package is missing or differs from the frozen artifact");
  }
}

async function main() {
  const manifest = JSON.parse(await readFile("package.json", "utf8"));
  const frozen = JSON.parse(await readFile(".github/release-integrity.json", "utf8"));
  const url = `https://registry.npmjs.org/${encodeURIComponent(manifest.name)}/${encodeURIComponent(manifest.version)}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}; keeping the current catalog`);
  validatePublishedPackage(manifest, frozen, await response.json());
  console.log(`Verified ${manifest.name}@${manifest.version} against the frozen artifact`);
}

if (process.argv[1]?.endsWith("check-catalog-published.mjs")) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
