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
  assert.equal(manifest.scope, "both");
  assert.equal(manifest.main, "index.js");
});

test("implements requested feature entry points", () => {
  assert.match(source, /openSplitOverlay/);
  assert.match(source, /popOutTerminal/);
  assert.match(source, /setActiveTabTitle/);
  assert.match(source, /applyAutoscrollLock/);
});

test("uses terminal tab context menu instead of dedicated toolbar buttons", () => {
  assert.match(source, /contextmenu/);
  assert.match(source, /findTerminalTabFromEvent/);
  assert.doesNotMatch(source, /TOOLBAR_ATTR/);
  assert.doesNotMatch(source, /ensureToolbar/);
});

test("pop-out is handled through main-process ipc", () => {
  assert.match(source, /BrowserWindow/);
  assert.match(source, /state\.api\.ipc\.invoke\(IPC_REQUEST/);
  assert.doesNotMatch(source, /window\\.open/);
});

test("cleans up DOM marks on renderer stop", () => {
  assert.match(source, /function stopRenderer\(state\)/);
  assert.match(source, /closeContextMenu\(state\)/);
  assert.match(source, /closeSplitOverlay\(state\)/);
  assert.match(source, /restoreTabTitles\(\)/);
});
