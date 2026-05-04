/**
 * Better Terminal
 *
 * Renderer-only v0 for Codex's terminal panel:
 *   - split view for multiple mounted terminal panes, with read-only mirror fallback
 *   - active terminal pop-out snapshot
 *   - local custom tab titles
 *   - autoscroll lock for terminal scroll containers
 */

const STYLE_ID = "codexpp-better-terminal-style";
const ROOT_ATTR = "data-codexpp-better-terminal-root";
const TOOLBAR_ATTR = "data-codexpp-better-terminal-toolbar";
const SPLIT_ATTR = "data-codexpp-better-terminal-split";
const MIRROR_ATTR = "data-codexpp-better-terminal-mirror";
const TITLE_ATTR = "data-codexpp-better-terminal-title";
const ORIGINAL_TEXT_ATTR = "data-codexpp-better-terminal-original-text";
const TAB_KEY_ATTR = "data-codexpp-better-terminal-tab-key";
const AUTOSCROLL_LOCK_ATTR = "data-codexpp-better-terminal-autoscroll-lock";
const SCROLL_STICKINESS_PX = 8;

/** @type {import("@codex-plusplus/sdk").Tweak} */
module.exports = {
  start(api) {
    if (api.process !== "renderer") return;
    globalThis.__codexppBetterTerminalState?.dispose?.();

    const state = {
      api,
      disposed: false,
      splitEnabled: readBool(api, "split-enabled", false),
      autoscrollLocked: readBool(api, "autoscroll-locked", false),
      titleAliases: readJson(api, "title-aliases", {}),
      toolbar: null,
      observer: null,
      interval: null,
      scrollPositions: new WeakMap(),
      activeRoot: null,
      dispose: null,
    };
    state.dispose = () => dispose(state);
    globalThis.__codexppBetterTerminalState = state;
    this._state = state;

    installStyles();
    registerSettingsPage(state);
    state.observer = new MutationObserver(() => scheduleApply(state));
    state.observer.observe(document.documentElement, { childList: true, subtree: true });
    state.onScroll = onScrollCapture(state);
    document.addEventListener("scroll", state.onScroll, true);
    state.interval = window.setInterval(() => apply(state), 750);
    apply(state);
    api.log.info("[better-terminal] renderer active");
  },

  stop() {
    const state = this._state;
    if (state) dispose(state);
  },
};

function dispose(state) {
  if (state.disposed) return;
  state.disposed = true;
  state.observer?.disconnect();
  state.observer = null;
  if (state.interval) window.clearInterval(state.interval);
  state.interval = null;
  if (state.onScroll) document.removeEventListener("scroll", state.onScroll, true);
  state.pageHandle?.unregister();
  removeToolbar(state);
  clearSplit();
  restoreTabTitles();
  document.documentElement.removeAttribute(AUTOSCROLL_LOCK_ATTR);
  removeStylesIfUnused();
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
    removeToolbar(state);
    clearSplit();
    return;
  }

  root.setAttribute(ROOT_ATTR, "true");
  ensureToolbar(state, root);
  applyTabTitles(state, root);
  applySplit(state, root);
  applyAutoscrollLock(state, root);
}

function installStyles() {
  document.getElementById(STYLE_ID)?.remove();
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    [${ROOT_ATTR}="true"] {
      position: relative !important;
    }

    [${TOOLBAR_ATTR}="true"] {
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
      margin-inline-start: 6px !important;
      z-index: 20 !important;
    }

    [${TOOLBAR_ATTR}="true"] button {
      appearance: none !important;
      border: 1px solid color-mix(in srgb, currentColor 16%, transparent) !important;
      border-radius: 6px !important;
      background: color-mix(in srgb, currentColor 6%, transparent) !important;
      color: var(--color-token-text-primary, currentColor) !important;
      cursor: pointer !important;
      font: 500 11px/1.1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
      min-height: 24px !important;
      padding: 0 8px !important;
      white-space: nowrap !important;
    }

    [${TOOLBAR_ATTR}="true"] button[aria-pressed="true"] {
      background: color-mix(in srgb, currentColor 14%, transparent) !important;
      border-color: color-mix(in srgb, currentColor 34%, transparent) !important;
    }

    [${SPLIT_ATTR}="grid"] {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
      gap: 8px !important;
      align-items: stretch !important;
    }

    [${SPLIT_ATTR}="grid"] > [${SPLIT_ATTR}="pane"] {
      display: block !important;
      min-width: 0 !important;
      min-height: 0 !important;
      border: 1px solid color-mix(in srgb, currentColor 12%, transparent) !important;
      border-radius: 8px !important;
      overflow: hidden !important;
    }

    [${MIRROR_ATTR}="true"] {
      min-height: 160px !important;
      overflow: auto !important;
      padding: 8px !important;
      border: 1px dashed color-mix(in srgb, currentColor 22%, transparent) !important;
      border-radius: 8px !important;
      background: color-mix(in srgb, currentColor 4%, transparent) !important;
      color: var(--color-token-text-primary, currentColor) !important;
      font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
      white-space: pre-wrap !important;
      user-select: text !important;
    }

    [${MIRROR_ATTR}="true"]::before {
      content: "Read-only mirror";
      display: block;
      margin-bottom: 6px;
      color: var(--color-token-text-secondary, #888);
      font: 600 11px/1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      text-transform: uppercase;
    }
  `;
  document.head.appendChild(style);
}

function removeStylesIfUnused() {
  document.getElementById(STYLE_ID)?.remove();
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
    if (hasTerminal && rect.width > 280 && rect.height > 120 && rect.top > viewport * 0.2) {
      best = node;
    }
    node = node.parentElement;
  }
  return best;
}

function ensureToolbar(state, root) {
  if (state.toolbar?.isConnected && root.contains(state.toolbar)) {
    updateToolbarButtons(state);
    return;
  }
  removeToolbar(state);

  const mount = findToolbarMount(root);
  if (!mount) return;

  const toolbar = document.createElement("div");
  toolbar.setAttribute(TOOLBAR_ATTR, "true");
  toolbar.append(
    toolbarButton("Split", "Toggle split terminal view", () => {
      state.splitEnabled = !state.splitEnabled;
      state.api.storage.set("split-enabled", state.splitEnabled);
      apply(state);
    }),
    toolbarButton("Pop out", "Open terminal snapshot in a mini window", () => {
      popOutTerminal(state);
    }),
    toolbarButton("Title", "Set active terminal tab title", () => {
      setActiveTabTitle(state);
    }),
    toolbarButton("Autoscroll", "Lock terminal scroll position", () => {
      state.autoscrollLocked = !state.autoscrollLocked;
      state.api.storage.set("autoscroll-locked", state.autoscrollLocked);
      apply(state);
    }),
  );
  mount.appendChild(toolbar);
  state.toolbar = toolbar;
  updateToolbarButtons(state);
}

function toolbarButton(label, title, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.title = title;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  });
  return button;
}

function updateToolbarButtons(state) {
  const buttons = state.toolbar?.querySelectorAll("button") || [];
  for (const button of buttons) {
    const label = compactText(button.textContent || "").toLowerCase();
    if (label === "split") button.setAttribute("aria-pressed", String(state.splitEnabled));
    if (label === "autoscroll") button.setAttribute("aria-pressed", String(state.autoscrollLocked));
  }
}

function removeToolbar(state) {
  state.toolbar?.remove();
  state.toolbar = null;
}

function findToolbarMount(root) {
  const buttons = Array.from(root.querySelectorAll("button, [role='button']"))
    .filter((node) => node instanceof HTMLElement);
  const terminalButton = buttons.find((button) =>
    /\b(new terminal|close|terminal)\b/i.test(`${button.textContent || ""} ${button.title || ""} ${button.getAttribute("aria-label") || ""}`),
  );
  if (terminalButton?.parentElement) return terminalButton.parentElement;

  const firstRow = Array.from(root.querySelectorAll("div"))
    .filter((node) => node instanceof HTMLElement)
    .find((node) => {
      const rect = node.getBoundingClientRect();
      return rect.width > 200 && rect.height > 20 && rect.height < 80 && node.querySelector("button, [role='button']");
    });
  return firstRow || root;
}

function applySplit(state, root) {
  clearSplit();
  if (!state.splitEnabled) return;

  const terminals = findTerminalPanes(root);
  if (terminals.length >= 2) {
    const parent = commonAncestor(terminals.slice(0, 2));
    if (parent instanceof HTMLElement) {
      parent.setAttribute(SPLIT_ATTR, "grid");
      for (const pane of terminals.slice(0, 2)) {
        pane.setAttribute(SPLIT_ATTR, "pane");
      }
      return;
    }
  }

  const active = terminals[0] || findActiveTerminalPane(root);
  if (!active?.parentElement) return;
  active.setAttribute(SPLIT_ATTR, "pane");
  const wrapper = document.createElement("div");
  wrapper.setAttribute(SPLIT_ATTR, "grid");
  active.parentElement.insertBefore(wrapper, active);
  wrapper.appendChild(active);
  const mirror = document.createElement("pre");
  mirror.setAttribute(MIRROR_ATTR, "true");
  mirror.textContent = terminalText(active) || "No terminal output yet.";
  wrapper.appendChild(mirror);
}

function clearSplit() {
  document.querySelectorAll(`[${SPLIT_ATTR}]`).forEach((node) => {
    node.removeAttribute(SPLIT_ATTR);
  });
  document.querySelectorAll(`[${MIRROR_ATTR}="true"]`).forEach((node) => {
    const parent = node.parentElement;
    node.remove();
    if (parent?.getAttribute(SPLIT_ATTR) === "grid" && parent.children.length === 1) {
      const child = parent.firstElementChild;
      parent.replaceWith(child);
    }
  });
}

function findTerminalPanes(root) {
  const seeds = Array.from(root.querySelectorAll(".xterm, .xterm-screen, .xterm-viewport"));
  const panes = [];
  for (const seed of seeds) {
    const pane = nearestPane(seed, root);
    if (pane && !panes.includes(pane)) panes.push(pane);
  }
  return panes.filter((pane) => pane instanceof HTMLElement);
}

function findActiveTerminalPane(root) {
  return findTerminalPanes(root).find(isVisibleElement) || null;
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

function findTerminalTabs(root) {
  const candidates = Array.from(root.querySelectorAll("button, [role='tab'], [role='button']"))
    .filter((node) => node instanceof HTMLElement)
    .filter((node) => {
      const text = compactText(node.textContent || node.getAttribute("aria-label") || node.getAttribute("title") || "");
      if (!text) return false;
      if (/\b(new terminal|close|split|pop out|autoscroll)\b/i.test(text)) return false;
      const rect = node.getBoundingClientRect();
      return rect.width > 20 && rect.height > 12 && rect.height < 60;
    });
  return candidates.slice(0, 24);
}

function activeTerminalTab(root) {
  const tabs = findTerminalTabs(root);
  return (
    tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ||
    tabs.find((tab) => tab.getAttribute("data-state") === "active") ||
    tabs.find((tab) => tab.className && /\bactive\b|selected/.test(String(tab.className))) ||
    tabs[0] ||
    null
  );
}

function setActiveTabTitle(state) {
  const root = state.activeRoot || findTerminalRoot();
  const tab = root ? activeTerminalTab(root) : null;
  if (!tab) {
    window.alert("Better Terminal could not find an active terminal tab.");
    return;
  }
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

function terminalTabKey(tab, index) {
  const text = compactText(tab.dataset[camel(ORIGINAL_TEXT_ATTR)] || tab.textContent || tab.getAttribute("aria-label") || "");
  return `${index}:${text || "terminal"}`;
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

function popOutTerminal(state) {
  const root = state.activeRoot || findTerminalRoot();
  const pane = root ? findActiveTerminalPane(root) : null;
  if (!pane) {
    window.alert("Better Terminal could not find terminal output to pop out.");
    return;
  }
  const title = compactText(activeTerminalTab(root)?.textContent || "Codex Terminal");
  const text = terminalText(pane) || "No terminal output yet.";
  const win = window.open("", "codexpp-better-terminal-popout", "width=760,height=460,menubar=no,toolbar=no,location=no,status=no");
  if (!win) {
    window.alert("Codex blocked the pop-out window.");
    return;
  }
  win.document.open();
  win.document.write(`<!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          :root { color-scheme: dark light; }
          body {
            margin: 0;
            background: #101010;
            color: #f4f4f4;
            font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          }
          header {
            position: sticky;
            top: 0;
            padding: 8px 10px;
            background: #181818;
            border-bottom: 1px solid #333;
            font: 600 12px/1.2 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          }
          pre {
            box-sizing: border-box;
            margin: 0;
            min-height: calc(100vh - 34px);
            padding: 10px;
            white-space: pre-wrap;
            word-break: break-word;
          }
        </style>
      </head>
      <body>
        <header>${escapeHtml(title)} · snapshot</header>
        <pre>${escapeHtml(text)}</pre>
      </body>
    </html>`);
  win.document.close();
}

function applyAutoscrollLock(state, root) {
  if (!state.autoscrollLocked) return;
  for (const scroller of findTerminalScrollers(root)) {
    const current = state.scrollPositions.get(scroller);
    if (!current) {
      if (!isNearBottom(scroller)) {
        state.scrollPositions.set(scroller, scroller.scrollTop);
      }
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
    description: "Split, pop out, rename, and control terminal scrolling.",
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
  section.appendChild(settingsTitle("Terminal Controls"));
  const card = el("div", "rounded-lg border border-token-border-default bg-token-bg-secondary");
  card.append(
    settingsRow("Split screen", "Show two terminal panes when possible.", toggle(state.splitEnabled, (next) => {
      state.splitEnabled = next;
      state.api.storage.set("split-enabled", next);
      apply(state);
    })),
    settingsRow("Disable autoscroll", "Keep terminal scroll position from snapping to the bottom.", toggle(state.autoscrollLocked, (next) => {
      state.autoscrollLocked = next;
      state.api.storage.set("autoscroll-locked", next);
      apply(state);
    })),
    actionRow("Set active tab title", "Rename the selected terminal tab locally.", () => setActiveTabTitle(state)),
    actionRow("Pop out active terminal", "Open a compact snapshot window.", () => popOutTerminal(state)),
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

function actionRow(title, description, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Open";
  button.className = "rounded-md border border-token-border-default px-3 py-1 text-sm";
  button.addEventListener("click", action);
  return settingsRow(title, description, button);
}

function toggle(initial, onChange) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("role", "switch");
  button.setAttribute("aria-checked", String(Boolean(initial)));
  button.className = "relative h-6 w-10 rounded-full border border-token-border-default";
  const knob = document.createElement("span");
  knob.className = "absolute top-0.5 h-5 w-5 rounded-full bg-token-text-primary transition-transform";
  button.appendChild(knob);
  const render = () => {
    const on = button.getAttribute("aria-checked") === "true";
    button.style.backgroundColor = on ? "color-mix(in srgb, currentColor 18%, transparent)" : "transparent";
    knob.style.transform = on ? "translateX(18px)" : "translateX(2px)";
  };
  button.addEventListener("click", () => {
    const next = button.getAttribute("aria-checked") !== "true";
    button.setAttribute("aria-checked", String(next));
    render();
    onChange(next);
  });
  render();
  return button;
}

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function readBool(api, key, fallback) {
  return Boolean(api.storage.get(key, fallback));
}

function readJson(api, key, fallback) {
  const value = api.storage.get(key, fallback);
  return value && typeof value === "object" ? value : fallback;
}

function terminalText(root) {
  const rows = Array.from(root.querySelectorAll(".xterm-rows div, .xterm-screen div, [class*='terminal'] div"))
    .map((node) => compactLine(node.textContent || ""))
    .filter(Boolean);
  if (rows.length) return rows.slice(-500).join("\n");
  return compactText(root.textContent || "");
}

function commonAncestor(nodes) {
  if (!nodes.length) return null;
  const chain = [];
  for (let node = nodes[0]; node; node = node.parentElement) chain.push(node);
  return chain.find((node) => nodes.every((target) => node.contains(target))) || null;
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
