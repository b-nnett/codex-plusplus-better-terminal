/**
 * Better Terminal
 *
 * Terminal actions belong on terminal tabs. This tweak adds a context menu to
 * terminal tabs and keeps the settings page limited to persistent preferences.
 */

const STYLE_ID = "codexpp-better-terminal-style";
const MENU_ATTR = "data-codexpp-better-terminal-menu";
const TITLE_ATTR = "data-codexpp-better-terminal-title";
const ORIGINAL_TEXT_ATTR = "data-codexpp-better-terminal-original-text";
const TAB_KEY_ATTR = "data-codexpp-better-terminal-tab-key";
const SPLIT_OVERLAY_ATTR = "data-codexpp-better-terminal-split-overlay";
const AUTOSCROLL_LOCK_ATTR = "data-codexpp-better-terminal-autoscroll-lock";
const MAIN_STATE_KEY = "__codexppBetterTerminalMainState";
const IPC_REQUEST = "request";
const SCROLL_STICKINESS_PX = 8;

/** @type {import("@codex-plusplus/sdk").Tweak} */
module.exports = {
  start(api) {
    if (api.process === "main") {
      startMain(api);
      return;
    }
    startRenderer(this, api);
  },

  stop() {
    const state = this._state;
    if (!state) return;
    if (state.process === "renderer") stopRenderer(state);
    else if (typeof state.dispose === "function") state.dispose();
  },
};

function startMain(api) {
  const { BrowserWindow, ipcMain } = require("electron");
  const channel = `codexpp:${api.manifest.id}:${IPC_REQUEST}`;

  const previous = globalThis[MAIN_STATE_KEY];
  if (previous?.dispose) previous.dispose();

  const state = {
    process: "main",
    windows: new Set(),
    dispose() {
      if (globalThis[MAIN_STATE_KEY] === state) delete globalThis[MAIN_STATE_KEY];
      try {
        ipcMain.removeHandler(channel);
      } catch {}
      for (const win of state.windows) {
        try {
          if (!win.isDestroyed()) win.close();
        } catch {}
      }
      state.windows.clear();
    },
  };
  globalThis[MAIN_STATE_KEY] = state;

  ipcMain.handle(channel, (_event, payload) => {
    if (payload?.type !== "popout") return { ok: false, error: "unknown request" };
    const title = String(payload.title || "Codex Terminal");
    const text = String(payload.text || "");
    const win = new BrowserWindow({
      width: 760,
      height: 460,
      minWidth: 420,
      minHeight: 260,
      title,
      show: true,
      alwaysOnTop: false,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    state.windows.add(win);
    win.on("closed", () => state.windows.delete(win));
    win.loadURL(popoutDataUrl(title, text)).catch((error) => {
      api.log.warn("[better-terminal] failed to load popout", String(error?.stack || error));
    });
    return { ok: true };
  });

  api.log.info("[better-terminal] main active");
  return state;
}

function startRenderer(self, api) {
  globalThis.__codexppBetterTerminalState?.dispose?.();

  const state = {
    process: "renderer",
    api,
    disposed: false,
    contextMenuEnabled: readBool(api, "context-menu-enabled", true),
    autoscrollLocked: readBool(api, "autoscroll-locked", false),
    titleAliases: readJson(api, "title-aliases", {}),
    observer: null,
    interval: null,
    menu: null,
    splitOverlay: null,
    activeRoot: null,
    activeTab: null,
    scrollPositions: new WeakMap(),
    pageHandle: null,
    dispose: null,
  };
  state.dispose = () => stopRenderer(state);
  self._state = state;
  globalThis.__codexppBetterTerminalState = state;

  installStyles();
  registerSettingsPage(state);

  state.onContextMenu = (event) => handleContextMenu(state, event);
  state.onPointerDown = (event) => {
    if (!state.menu?.contains(event.target)) closeContextMenu(state);
  };
  state.onKeyDown = (event) => {
    if (event.key === "Escape") {
      closeContextMenu(state);
      closeSplitOverlay(state);
    }
  };
  state.onScroll = onScrollCapture(state);

  document.addEventListener("contextmenu", state.onContextMenu, true);
  document.addEventListener("pointerdown", state.onPointerDown, true);
  document.addEventListener("keydown", state.onKeyDown, true);
  document.addEventListener("scroll", state.onScroll, true);

  state.observer = new MutationObserver(() => scheduleApply(state));
  state.observer.observe(document.documentElement, { childList: true, subtree: true });
  state.interval = window.setInterval(() => apply(state), 750);
  apply(state);
  api.log.info("[better-terminal] renderer active");
}

function stopRenderer(state) {
  if (state.disposed) return;
  state.disposed = true;
  state.observer?.disconnect();
  if (state.interval) window.clearInterval(state.interval);
  document.removeEventListener("contextmenu", state.onContextMenu, true);
  document.removeEventListener("pointerdown", state.onPointerDown, true);
  document.removeEventListener("keydown", state.onKeyDown, true);
  document.removeEventListener("scroll", state.onScroll, true);
  state.pageHandle?.unregister();
  closeContextMenu(state);
  closeSplitOverlay(state);
  restoreTabTitles();
  document.documentElement.removeAttribute(AUTOSCROLL_LOCK_ATTR);
  document.getElementById(STYLE_ID)?.remove();
  if (globalThis.__codexppBetterTerminalState === state) {
    delete globalThis.__codexppBetterTerminalState;
  }
}

let applyScheduled = false;
function scheduleApply(state) {
  if (applyScheduled || state.disposed) return;
  applyScheduled = true;
  requestAnimationFrame(() => {
    applyScheduled = false;
    apply(state);
  });
}

function apply(state) {
  if (state.disposed) return;
  document.documentElement.toggleAttribute(AUTOSCROLL_LOCK_ATTR, state.autoscrollLocked);
  const root = findTerminalRoot();
  state.activeRoot = root;
  if (!root) {
    closeContextMenu(state);
    closeSplitOverlay(state);
    return;
  }
  applyTabTitles(state, root);
  applyAutoscrollLock(state, root);
}

function installStyles() {
  document.getElementById(STYLE_ID)?.remove();
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    [${MENU_ATTR}="root"] {
      position: fixed;
      z-index: 2147483647;
      min-width: 220px;
      padding: 4px;
      border: 1px solid var(--color-token-border-default, rgb(127 127 127 / 0.2));
      border-radius: 10px;
      background: var(--color-token-dropdown-background, var(--color-token-bg-primary, Canvas));
      box-shadow: 0 14px 42px rgb(0 0 0 / 0.22);
      color: var(--color-token-text-primary, CanvasText);
      font: 13px/1.25 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    [${MENU_ATTR}="item"] {
      display: flex;
      width: 100%;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: inherit;
      cursor: pointer;
      font: inherit;
      padding: 7px 9px;
      text-align: left;
    }

    [${MENU_ATTR}="item"]:hover {
      background: var(--color-token-list-hover-background, rgb(127 127 127 / 0.12));
    }

    [${MENU_ATTR}="item"][aria-disabled="true"] {
      cursor: default;
      opacity: 0.5;
    }

    [${MENU_ATTR}="separator"] {
      height: 1px;
      margin: 4px;
      background: var(--color-token-border-default, rgb(127 127 127 / 0.16));
    }

    [${SPLIT_OVERLAY_ATTR}="root"] {
      position: fixed;
      inset: auto 24px 24px auto;
      z-index: 2147483646;
      display: grid;
      width: min(920px, calc(100vw - 48px));
      height: min(520px, calc(100vh - 96px));
      grid-template-rows: auto minmax(0, 1fr);
      overflow: hidden;
      border: 1px solid var(--color-token-border-default, rgb(127 127 127 / 0.2));
      border-radius: 12px;
      background: var(--color-token-bg-primary, Canvas);
      box-shadow: 0 18px 60px rgb(0 0 0 / 0.28);
      color: var(--color-token-text-primary, CanvasText);
    }

    [${SPLIT_OVERLAY_ATTR}="header"] {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 10px;
      border-bottom: 1px solid var(--color-token-border-default, rgb(127 127 127 / 0.16));
      font: 600 12px/1.2 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    [${SPLIT_OVERLAY_ATTR}="body"] {
      display: grid;
      min-height: 0;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 1px;
      background: var(--color-token-border-default, rgb(127 127 127 / 0.16));
    }

    [${SPLIT_OVERLAY_ATTR}="pane"] {
      min-width: 0;
      overflow: auto;
      background: var(--color-token-bg-primary, Canvas);
      padding: 10px;
      white-space: pre-wrap;
      word-break: break-word;
      font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      user-select: text;
    }

    [${SPLIT_OVERLAY_ATTR}="close"] {
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: var(--color-token-text-secondary, currentColor);
      cursor: pointer;
      font: inherit;
      padding: 4px 7px;
    }

    [${SPLIT_OVERLAY_ATTR}="close"]:hover {
      background: var(--color-token-list-hover-background, rgb(127 127 127 / 0.12));
    }
  `;
  document.head.appendChild(style);
}

function handleContextMenu(state, event) {
  if (!state.contextMenuEnabled) return;
  const root = findTerminalRoot();
  if (!root) return;
  const tab = findTerminalTabFromEvent(root, event);
  if (!tab) return;

  event.preventDefault();
  event.stopPropagation();
  state.activeRoot = root;
  state.activeTab = tab;
  openContextMenu(state, event.clientX, event.clientY);
}

function openContextMenu(state, x, y) {
  closeContextMenu(state);
  const menu = document.createElement("div");
  menu.setAttribute(MENU_ATTR, "root");
  menu.append(
    menuItem("Open split snapshot", () => openSplitOverlay(state)),
    menuItem("Pop out to mini window", () => popOutTerminal(state)),
    menuItem("Set tab title", () => setActiveTabTitle(state)),
    separator(),
    menuItem(state.autoscrollLocked ? "Enable autoscroll" : "Disable autoscroll", () => {
      state.autoscrollLocked = !state.autoscrollLocked;
      state.api.storage.set("autoscroll-locked", state.autoscrollLocked);
      apply(state);
    }),
  );
  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - rect.width - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))}px`;
  state.menu = menu;
}

function closeContextMenu(state) {
  state.menu?.remove();
  state.menu = null;
}

function menuItem(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute(MENU_ATTR, "item");
  button.textContent = label;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const state = globalThis.__codexppBetterTerminalState;
    if (state) closeContextMenu(state);
    action();
  });
  return button;
}

function separator() {
  const node = document.createElement("div");
  node.setAttribute(MENU_ATTR, "separator");
  return node;
}

function openSplitOverlay(state) {
  const root = state.activeRoot || findTerminalRoot();
  const pane = root ? findActiveTerminalPane(root) : null;
  if (!pane) {
    state.api.log.warn("[better-terminal] no terminal pane for split snapshot");
    return;
  }
  closeSplitOverlay(state);
  const title = activeTabTitle(state);
  const text = terminalText(pane) || "No terminal output yet.";

  const overlay = document.createElement("div");
  overlay.setAttribute(SPLIT_OVERLAY_ATTR, "root");
  const header = document.createElement("div");
  header.setAttribute(SPLIT_OVERLAY_ATTR, "header");
  const label = document.createElement("div");
  label.textContent = `${title} split snapshot`;
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close";
  close.setAttribute(SPLIT_OVERLAY_ATTR, "close");
  close.addEventListener("click", () => closeSplitOverlay(state));
  header.append(label, close);

  const body = document.createElement("div");
  body.setAttribute(SPLIT_OVERLAY_ATTR, "body");
  const left = document.createElement("pre");
  left.setAttribute(SPLIT_OVERLAY_ATTR, "pane");
  left.textContent = text;
  const right = document.createElement("pre");
  right.setAttribute(SPLIT_OVERLAY_ATTR, "pane");
  right.textContent = text;
  body.append(left, right);
  overlay.append(header, body);
  document.body.appendChild(overlay);
  state.splitOverlay = overlay;
}

function closeSplitOverlay(state) {
  state.splitOverlay?.remove();
  state.splitOverlay = null;
}

async function popOutTerminal(state) {
  const root = state.activeRoot || findTerminalRoot();
  const pane = root ? findActiveTerminalPane(root) : null;
  if (!pane) {
    state.api.log.warn("[better-terminal] no terminal pane to pop out");
    return;
  }
  const payload = {
    type: "popout",
    title: activeTabTitle(state),
    text: terminalText(pane) || "No terminal output yet.",
  };
  try {
    const result = await state.api.ipc.invoke(IPC_REQUEST, payload);
    if (!result?.ok) {
      state.api.log.warn("[better-terminal] popout failed", result?.error || "unknown error");
    }
  } catch (error) {
    state.api.log.warn("[better-terminal] popout failed", String(error?.stack || error));
  }
}

function setActiveTabTitle(state) {
  const root = state.activeRoot || findTerminalRoot();
  const tab = state.activeTab || (root ? activeTerminalTab(root) : null);
  if (!tab) return;
  const key = tab.dataset[camel(TAB_KEY_ATTR)] || terminalTabKey(tab, 0);
  const current = state.titleAliases[key] || compactText(tab.textContent || "");
  const next = window.prompt("Terminal tab title", current);
  if (next == null) return;
  const title = next.trim();
  if (title) state.titleAliases[key] = title;
  else delete state.titleAliases[key];
  state.api.storage.set("title-aliases", state.titleAliases);
  apply(state);
}

function applyTabTitles(state, root) {
  const tabs = findTerminalTabs(root);
  tabs.forEach((tab, index) => {
    const key = tab.dataset[camel(TAB_KEY_ATTR)] || terminalTabKey(tab, index);
    tab.dataset[camel(TAB_KEY_ATTR)] = key;
    const alias = state.titleAliases[key];
    if (!alias) return;
    if (!tab.dataset[camel(ORIGINAL_TEXT_ATTR)]) {
      tab.dataset[camel(ORIGINAL_TEXT_ATTR)] = compactText(tab.textContent || "");
    }
    setElementLabel(tab, alias);
    tab.setAttribute(TITLE_ATTR, alias);
  });
}

function restoreTabTitles() {
  document.querySelectorAll(`[${TITLE_ATTR}]`).forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const original = node.dataset[camel(ORIGINAL_TEXT_ATTR)];
    if (original) setElementLabel(node, original);
    node.removeAttribute(TITLE_ATTR);
    delete node.dataset[camel(ORIGINAL_TEXT_ATTR)];
    delete node.dataset[camel(TAB_KEY_ATTR)];
  });
}

function findTerminalRoot() {
  const byXterm = document.querySelector(".xterm, .xterm-screen, .xterm-viewport");
  const seed =
    byXterm ||
    Array.from(document.querySelectorAll("button, [role='button'], [title], [aria-label]"))
      .find((el) => /\bterminal\b/i.test(`${el.textContent || ""} ${el.getAttribute("title") || ""} ${el.getAttribute("aria-label") || ""}`));
  if (!seed) return null;

  let node = seed instanceof HTMLElement ? seed : seed.parentElement;
  let best = null;
  const viewport = window.innerHeight || 800;
  while (node && node !== document.body) {
    const rect = node.getBoundingClientRect();
    const text = compactText(node.textContent || "");
    const hasTerminal =
      Boolean(node.querySelector?.(".xterm, .xterm-screen, .xterm-viewport")) ||
      /\b(new terminal|toggle terminal|terminal)\b/i.test(text);
    if (hasTerminal && rect.width > 280 && rect.height > 100 && rect.top > viewport * 0.15) {
      best = node;
    }
    node = node.parentElement;
  }
  return best;
}

function findTerminalTabFromEvent(root, event) {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  for (const node of path) {
    if (!(node instanceof HTMLElement) || !root.contains(node)) continue;
    if (isTerminalTabCandidate(node)) return node;
  }
  return null;
}

function findTerminalTabs(root) {
  return Array.from(root.querySelectorAll("button, [role='tab'], [role='button']"))
    .filter((node) => node instanceof HTMLElement)
    .filter(isTerminalTabCandidate)
    .slice(0, 24);
}

function isTerminalTabCandidate(node) {
  const text = compactText(node.textContent || node.getAttribute("aria-label") || node.getAttribute("title") || "");
  if (!text) return false;
  if (/\b(new terminal|close|split|pop out|autoscroll|toggle terminal)\b/i.test(text)) return false;
  const rect = node.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 12 || rect.height > 64) return false;
  const nearTerminal = Boolean(node.closest("[role='tablist']")) || /\bterminal\b/i.test(text) || /\$\s*$|%$|zsh|bash|node|npm|pnpm|echo/i.test(text);
  return nearTerminal;
}

function activeTerminalTab(root) {
  const tabs = findTerminalTabs(root);
  return (
    tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ||
    tabs.find((tab) => tab.getAttribute("data-state") === "active") ||
    tabs.find((tab) => /\bactive\b|selected/.test(String(tab.className))) ||
    tabs[0] ||
    null
  );
}

function activeTabTitle(state) {
  return compactText((state.activeTab || activeTerminalTab(state.activeRoot || document.body))?.textContent || "Codex Terminal");
}

function terminalTabKey(tab, index) {
  const text = compactText(tab.dataset[camel(ORIGINAL_TEXT_ATTR)] || tab.textContent || tab.getAttribute("aria-label") || "");
  return `${index}:${text || "terminal"}`;
}

function findActiveTerminalPane(root) {
  const seeds = Array.from(root.querySelectorAll(".xterm, .xterm-screen, .xterm-viewport"));
  const panes = [];
  for (const seed of seeds) {
    const pane = nearestPane(seed, root);
    if (pane && !panes.includes(pane)) panes.push(pane);
  }
  return panes.find(isVisibleElement) || panes[0] || root;
}

function nearestPane(seed, root) {
  let node = seed instanceof HTMLElement ? seed : seed.parentElement;
  let best = null;
  while (node && node !== root.parentElement && node !== document.body) {
    const rect = node.getBoundingClientRect();
    if (rect.width > 220 && rect.height > 90) best = node;
    if (node === root) break;
    node = node.parentElement;
  }
  return best;
}

function applyAutoscrollLock(state, root) {
  if (!state.autoscrollLocked) return;
  for (const scroller of findTerminalScrollers(root)) {
    const current = state.scrollPositions.get(scroller);
    if (!current) {
      if (!isNearBottom(scroller)) state.scrollPositions.set(scroller, scroller.scrollTop);
      continue;
    }
    if (Math.abs(scroller.scrollTop - current) > SCROLL_STICKINESS_PX) {
      scroller.scrollTop = current;
    }
  }
}

function findTerminalScrollers(root) {
  return Array.from(root.querySelectorAll(".xterm-viewport, [class*='viewport'], [class*='scroll'], div"))
    .filter((node) => node instanceof HTMLElement)
    .filter((node) => {
      const rect = node.getBoundingClientRect();
      return rect.width > 180 && rect.height > 80 && node.scrollHeight > node.clientHeight + 20;
    });
}

function onScrollCapture(state) {
  return (event) => {
    if (!state.autoscrollLocked) return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const root = state.activeRoot || findTerminalRoot();
    if (!root?.contains(target)) return;
    if (!isNearBottom(target)) state.scrollPositions.set(target, target.scrollTop);
  };
}

function isNearBottom(el) {
  return el.scrollHeight - el.scrollTop - el.clientHeight <= SCROLL_STICKINESS_PX;
}

function registerSettingsPage(state) {
  if (typeof state.api.settings?.registerPage !== "function") return;
  state.pageHandle = state.api.settings.registerPage({
    id: "main",
    title: "Better Terminal",
    description: "Adds a terminal-tab context menu for split snapshots, pop-outs, titles, and autoscroll.",
    iconSvg:
      '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="icon-sm inline-block align-middle" aria-hidden="true">' +
      '<rect x="3" y="4" width="14" height="12" rx="2" stroke="currentColor" stroke-width="1.5"/>' +
      '<path d="m6 8 2 2-2 2M10 12h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      "</svg>",
    render(root) {
      root.appendChild(settingsSection(state));
    },
  });
}

function settingsSection(state) {
  const section = el("section", "flex flex-col gap-2");
  section.appendChild(settingsTitle("Behavior"));
  const card = el("div", "rounded-lg border border-token-border-default bg-token-bg-secondary");
  card.append(
    settingsRow(
      "Terminal tab context menu",
      "Right-click a terminal tab to open Better Terminal actions.",
      nativeSwitch("Enable Better Terminal context menu", state.contextMenuEnabled, (next) => {
        state.contextMenuEnabled = next;
        state.api.storage.set("context-menu-enabled", next);
        if (!next) closeContextMenu(state);
      }),
    ),
    settingsRow(
      "Disable autoscroll by default",
      "Keep terminal scroll containers from snapping to the bottom.",
      nativeSwitch("Disable terminal autoscroll by default", state.autoscrollLocked, (next) => {
        state.autoscrollLocked = next;
        state.api.storage.set("autoscroll-locked", next);
        apply(state);
      }),
    ),
  );
  section.appendChild(card);
  return section;
}

function settingsTitle(text) {
  const node = el("div", "text-token-text-secondary px-1 text-xs font-semibold uppercase tracking-wide");
  node.textContent = text;
  return node;
}

function settingsRow(title, description, control) {
  const row = el("div", "flex items-center justify-between gap-4 p-3");
  const left = el("div", "flex min-w-0 flex-col gap-1");
  const label = el("div", "min-w-0 text-sm text-token-text-primary");
  label.textContent = title;
  const desc = el("div", "text-token-text-secondary min-w-0 text-sm");
  desc.textContent = description;
  left.append(label, desc);
  row.append(left, control);
  return row;
}

function nativeSwitch(label, initial, onChange) {
  const button = document.createElement("button");
  button.type = "button";
  button.role = "switch";
  button.setAttribute("aria-label", label);
  button.className = "inline-flex items-center text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-token-focus-border focus-visible:rounded-full cursor-interaction";
  const track = document.createElement("span");
  track.className = "relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ease-out h-5 w-8";
  const knob = document.createElement("span");
  knob.className = "rounded-full border border-[color:var(--gray-0)] bg-[color:var(--gray-0)] shadow-sm h-4 w-4 translate-x-0.5 transition-transform duration-200 ease-out";
  track.appendChild(knob);
  button.appendChild(track);
  const set = (value) => {
    button.setAttribute("aria-checked", String(value));
    button.dataset.state = value ? "checked" : "unchecked";
    track.dataset.state = button.dataset.state;
    track.className =
      "relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ease-out h-5 w-8 " +
      (value ? "bg-token-charts-blue" : "bg-token-foreground/10");
    knob.className =
      "rounded-full border border-[color:var(--gray-0)] bg-[color:var(--gray-0)] shadow-sm h-4 w-4 transition-transform duration-200 ease-out " +
      (value ? "translate-x-3.5" : "translate-x-0.5");
  };
  set(Boolean(initial));
  button.addEventListener("click", () => {
    const next = button.getAttribute("aria-checked") !== "true";
    set(next);
    onChange(next);
  });
  return button;
}

function popoutDataUrl(title, text) {
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    :root { color-scheme: dark light; }
    body { margin: 0; background: #101010; color: #f4f4f4; font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    header { position: sticky; top: 0; padding: 8px 10px; background: #181818; border-bottom: 1px solid #333; font: 600 12px/1.2 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    pre { box-sizing: border-box; margin: 0; min-height: calc(100vh - 34px); padding: 10px; white-space: pre-wrap; word-break: break-word; }
  </style>
</head>
<body>
  <header>${escapeHtml(title)} · snapshot</header>
  <pre>${escapeHtml(text)}</pre>
</body>
</html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

function terminalText(root) {
  const rows = Array.from(root.querySelectorAll(".xterm-rows div, .xterm-screen div, [class*='terminal'] div"))
    .map((node) => compactLine(node.textContent || ""))
    .filter(Boolean);
  if (rows.length) return rows.slice(-500).join("\n");
  return compactText(root.textContent || "");
}

function setElementLabel(el, label) {
  const textNode = Array.from(el.childNodes).find((node) => node.nodeType === Node.TEXT_NODE);
  if (textNode) {
    textNode.textContent = label;
    return;
  }
  const labelNode = Array.from(el.querySelectorAll("span, div"))
    .find((node) => node instanceof HTMLElement && compactText(node.textContent || ""));
  if (labelNode) labelNode.textContent = label;
  else el.textContent = label;
}

function readBool(api, key, fallback) {
  return Boolean(api.storage.get(key, fallback));
}

function readJson(api, key, fallback) {
  const value = api.storage.get(key, fallback);
  return value && typeof value === "object" ? value : fallback;
}

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function isVisibleElement(node) {
  const rect = node.getBoundingClientRect();
  const style = window.getComputedStyle(node);
  return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
}

function compactText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function compactLine(text) {
  return String(text || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trimEnd();
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function camel(attr) {
  return attr.replace(/^data-/, "").replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}
