import assert from "node:assert/strict";
import { validatePublishedPackage } from "./check-catalog-published.mjs";

const manifest = { name: "@scope/example", version: "1.0.0" };
const frozen = { version: "1.0.0", integrity: "sha512-YWJjZA==" };
const published = { ...manifest, dist: { integrity: frozen.integrity } };
assert.doesNotThrow(() => validatePublishedPackage(manifest, frozen, published));
assert.throws(() => validatePublishedPackage(manifest, frozen, { ...published, version: "0.9.0" }));
assert.throws(() => validatePublishedPackage(manifest, frozen, { ...published, dist: { integrity: "sha512-ZGlmZg==" } }));
assert.throws(() => validatePublishedPackage(manifest, { ...frozen, version: "0.9.0" }, published));
assert.throws(() => validatePublishedPackage(manifest, { ...frozen, integrity: "" }, published));
console.log("Catalog npm integrity checks passed");
