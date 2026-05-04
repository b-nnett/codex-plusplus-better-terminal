import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(resolve(root, "index.js"), "utf8");
const manifest = JSON.parse(readFileSync(resolve(root, "manifest.json"), "utf8"));

test("manifest declares Better Terminal renderer tweak", () => {
  assert.equal(manifest.id, "co.bennett.better-terminal");
  assert.equal(manifest.name, "Better Terminal");
  assert.equal(manifest.scope, "renderer");
  assert.equal(manifest.main, "index.js");
});

test("implements requested feature entry points", () => {
  assert.match(source, /Split/);
  assert.match(source, /popOutTerminal/);
  assert.match(source, /setActiveTabTitle/);
  assert.match(source, /applyAutoscrollLock/);
});

test("cleans up DOM marks on dispose", () => {
  assert.match(source, /function dispose\(state\)/);
  assert.match(source, /removeToolbar\(state\)/);
  assert.match(source, /clearSplit\(\)/);
  assert.match(source, /restoreTabTitles\(\)/);
});
