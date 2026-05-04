import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(resolve(root, "index.js"), "utf8");
const manifest = JSON.parse(readFileSync(resolve(root, "manifest.json"), "utf8"));

test("manifest declares Better Terminal tweak", () => {
  assert.equal(manifest.id, "co.bennett.better-terminal");
  assert.equal(manifest.name, "Better Terminal");
  assert.equal(manifest.scope, "renderer");
  assert.equal(manifest.main, "index.js");
});

test("implements requested feature entry points", () => {
  assert.match(source, /openNewTerminalTab/);
  assert.match(source, /openLivePopout/);
  assert.match(source, /setActiveTabTitle/);
  assert.match(source, /applyAutoscrollLock/);
});

test("uses terminal tab context menu instead of dedicated toolbar buttons", () => {
  assert.match(source, /contextmenu/);
  assert.match(source, /findTerminalTabFromEvent/);
  assert.doesNotMatch(source, /TOOLBAR_ATTR/);
  assert.doesNotMatch(source, /ensureToolbar/);
});

test("terminal actions stay live instead of using snapshots", () => {
  assert.match(source, /new KeyboardEvent\("keydown"/);
  assert.match(source, /POPOUT_ATTR/);
  assert.doesNotMatch(source, /BrowserWindow/);
  assert.doesNotMatch(source, /popoutDataUrl/);
  assert.doesNotMatch(source, /window\\.open/);
  assert.doesNotMatch(source, /split snapshot/i);
});

test("cleans up DOM marks on renderer stop", () => {
  assert.match(source, /function stopRenderer\(state\)/);
  assert.match(source, /closeContextMenu\(state\)/);
  assert.match(source, /closeLivePopout\(state\)/);
  assert.match(source, /restoreTabTitles\(\)/);
});
