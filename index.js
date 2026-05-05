/**
 * Better Terminal
 *
 * Terminal actions belong on terminal tabs. This tweak adds a tab context menu
 * and only uses live Codex terminal surfaces, never copied terminal snapshots.
 */

const STYLE_ID = "codexpp-better-terminal-style";
const MENU_ATTR = "data-codexpp-better-terminal-menu";
const RENAME_DIALOG_ATTR = "data-codexpp-better-terminal-rename-dialog";
const TITLE_ATTR = "data-codexpp-better-terminal-title";
const ORIGINAL_TEXT_ATTR = "data-codexpp-better-terminal-original-text";
const TAB_KEY_ATTR = "data-codexpp-better-terminal-tab-key";
const AUTOSCROLL_LOCK_ATTR = "data-codexpp-better-terminal-autoscroll-lock";
const SPLIT_ACTIVE_ATTR = "data-codexpp-better-terminal-split-active";
const SPLIT_DRAGGING_ATTR = "data-codexpp-better-terminal-split-dragging";
const SPLIT_DROP_ATTR = "data-codexpp-better-terminal-split-drop";
const TAB_DRAG_SOURCE_ATTR = "data-codexpp-better-terminal-tab-drag-source";
const SPLIT_TAB_ATTR = "data-codexpp-better-terminal-split-tab";
const SPLIT_ORIGINAL_TEXT_ATTR = "data-codexpp-better-terminal-split-original-text";
const RUNNING_TERMINAL_ATTR = "data-codexpp-better-terminal-running";
const FINISHED_TERMINAL_ATTR = "data-codexpp-better-terminal-finished";
const FROZEN_TERMINAL_ATTR = "data-codexpp-better-terminal-frozen";
const TERMINAL_WINDOW_ATTR = "data-codexpp-better-terminal-window";
const TERMINAL_MANAGER_SNAPSHOT_ATTR = "data-codexpp-better-terminal-manager-snapshot";
const SPLIT_MODE_KEY = "codexpp:better-terminal:split-mode";
const SPLIT_PAIR_KEY = "codexpp:better-terminal:split-pair";
const TERMINAL_SNAPSHOT_KEY_PREFIX = "codexpp:better-terminal:snapshot:";
const MAIN_STATE_KEY = "__codexppBetterTerminalMainState";
const RAW_OPEN_CHANNEL = "codexpp:co.bennett.better-terminal:open-terminal-window-from-sender";
const TERMINAL_FOCUS_CHANNEL = "terminal-focus-state";
const TERMINAL_CLEAR_SHORTCUT_CHANNEL = "terminal-clear-shortcut";
const TERMINAL_MEMORY_WATCHDOG_CHANNEL = "terminal-memory-watchdog";
const SCROLL_STICKINESS_PX = 8;
const MAX_SPLIT_SESSIONS = 6;
const DEFAULT_MEMORY_WATCHDOG_ENABLED = true;
const DEFAULT_MEMORY_WATCHDOG_THRESHOLD_PERCENT = 75;
const MEMORY_WATCHDOG_INTERVAL_MS = 5000;
const FILLED_TERMINAL_ICON_MARK = "data-codexpp-better-terminal-filled-icon";
const TERMINAL_ICON_ORIGINAL_ATTR = "data-codexpp-better-terminal-icon-original";
const RUNNING_TERMINAL_BADGE_ATTR = "data-codexpp-better-terminal-running-badge";
const FILLED_TERMINAL_ICON_INNER = [
  '<path fill="currentColor" d="M7.33008 2.66504H12.6602C13.3492 2.66504 13.9062 2.66439 14.3564 2.70117C14.8142 2.73859 15.2201 2.81796 15.5967 3.00977C16.1922 3.31321 16.677 3.79805 16.9805 4.39356C17.1722 4.77014 17.2517 5.17604 17.2891 5.63379C17.3258 6.08402 17.3252 6.64102 17.3252 7.33008V12.6602C17.3252 13.3492 17.3258 13.9062 17.2891 14.3564C17.2516 14.8142 17.1723 15.2201 16.9805 15.5967C16.677 16.1922 16.1922 16.677 15.5967 16.9805C15.2201 17.1723 14.8142 17.2516 14.3564 17.2891C13.9062 17.3258 13.3492 17.3252 12.6602 17.3252H7.33008C6.64102 17.3252 6.08402 17.3258 5.63379 17.2891C5.17604 17.2517 4.77014 17.1722 4.39356 16.9805C3.79805 16.677 3.31321 16.1922 3.00977 15.5967C2.81796 15.2201 2.73859 14.8142 2.70117 14.3564C2.66439 13.9062 2.66504 13.3492 2.66504 12.6602V7.33008C2.66504 6.64101 2.66439 6.08402 2.70117 5.63379C2.73858 5.17601 2.81797 4.77016 3.00977 4.39356C3.31321 3.79802 3.79802 3.31321 4.39356 3.00977C4.77016 2.81797 5.17601 2.73858 5.63379 2.70117C6.08402 2.66439 6.64101 2.66504 7.33008 2.66504Z"/>',
  '<path fill="var(--color-token-main-surface-primary, Canvas)" d="M6.19629 7.86231C6.42357 7.63534 6.7752 7.60692 7.0332 7.77734L7.1377 7.86231L8.80371 9.5293C9.06329 9.78889 9.06307 10.21 8.80371 10.4697L7.1377 12.1367C6.878 12.3964 6.45599 12.3964 6.19629 12.1367C5.93686 11.8771 5.93697 11.456 6.19629 11.1963L7.39258 9.99902L6.19629 8.80371L6.11133 8.69922C5.94087 8.4411 5.96904 8.08955 6.19629 7.86231Z"/>',
  '<path fill="var(--color-token-main-surface-primary, Canvas)" d="M13.4668 11.0156C13.7699 11.0776 13.998 11.3456 13.998 11.667C13.9979 11.9883 13.7698 12.2564 13.4668 12.3184L13.333 12.332H10.833C10.466 12.3319 10.1682 12.034 10.168 11.667C10.168 11.2998 10.4659 11.0021 10.833 11.002H13.333L13.4668 11.0156Z"/>',
].join("");

/** @type {import("@codex-plusplus/sdk").Tweak} */
module.exports = {
  start(api) {
    if (api.process === "main") {
      startMain(this, api);
      return;
    }
    if (api.process === "renderer") startRenderer(this, api);
  },

  stop() {
    const state = this._state;
    state?.dispose?.();
  },
};

function startMain(self, api) {
  const mainState = globalThis[MAIN_STATE_KEY] || {};
  ensureRawOpenHandler(api, mainState);
  ensureFocusedOpenHandler(api, mainState);
  ensureTerminalShortcutHandler(api, mainState);
  ensureTerminalMemoryWatchdog(api, mainState);
  globalThis[MAIN_STATE_KEY] = mainState;

  if (mainState.registered) {
    self._state = { dispose: () => {} };
    api.log.info("[better-terminal] main handler already registered");
    return;
  }

  const disposers = [];
  try {
    api.ipc.handle?.("open-terminal-window", async (payload) => {
      const conversationId = typeof payload?.conversationId === "string" ? payload.conversationId : "";
      if (!conversationId) throw new Error("Missing conversationId for terminal popout");
      if (typeof api.codex?.createWindow !== "function") {
        throw new Error("Codex++ native window API is unavailable");
      }

      const ref = await api.codex.createWindow({
        route: conversationRoute(conversationId),
        hostId: typeof payload?.hostId === "string" ? payload.hostId : "local",
        appearance: "secondary",
        bounds: payload?.bounds,
      });

      notifyTerminalPopoutWindow(api, ref.webContentsId, {
        conversationId,
        title: typeof payload?.title === "string" ? payload.title : "Terminal",
      });
      return ref;
    });
  } catch (error) {
    mainState.registered = true;
    globalThis[MAIN_STATE_KEY] = mainState;
    self._state = { dispose: () => {} };
    api.log.warn("[better-terminal] main handler already exists; keeping existing handler", String(error));
    return;
  }

  mainState.registered = true;
  globalThis[MAIN_STATE_KEY] = mainState;
  self._state = { dispose: () => disposers.splice(0).forEach((dispose) => dispose()) };
}

function ensureTerminalShortcutHandler(api, mainState) {
  if (!mainState.terminalFocusRegistered) {
    try {
      api.ipc.handle?.(TERMINAL_FOCUS_CHANNEL, async (payload) => {
        mainState.terminalPaneFocused = Boolean(payload?.focused);
        return { ok: true };
      });
    } catch (error) {
      api.log.warn("[better-terminal] terminal focus handler already exists", String(error));
    }
    mainState.terminalFocusRegistered = true;
  }

  if (mainState.terminalShortcutRegistered) return;
  let electron;
  try {
    electron = require("electron");
  } catch (error) {
    api.log.warn("[better-terminal] cannot require electron for terminal shortcuts", String(error));
    return;
  }

  const channel = `codexpp:${api.manifest.id}:${TERMINAL_CLEAR_SHORTCUT_CHANNEL}`;
  const attach = (webContents) => {
    if (!webContents || webContents.isDestroyed?.()) return;
    if (mainState.shortcutWebContentsIds?.has?.(webContents.id)) return;
    mainState.shortcutWebContentsIds ||= new Set();
    mainState.shortcutWebContentsIds.add(webContents.id);
    webContents.on("destroyed", () => mainState.shortcutWebContentsIds.delete(webContents.id));
    webContents.on("before-input-event", (event, input) => {
      if (!mainState.terminalPaneFocused || !isTerminalClearInput(input)) return;
      event.preventDefault();
      webContents.send(channel, {});
      clearFocusedTerminalInWebContents(webContents, api);
    });
  };

  electron.BrowserWindow.getAllWindows().forEach((window) => attach(window.webContents));
  electron.app?.on?.("browser-window-created", (_event, window) => attach(window.webContents));
  mainState.terminalShortcutRegistered = true;
}

function isTerminalClearInput(input) {
  if (!input || input.type !== "keyDown") return false;
  const hasPrimary = Boolean(input.meta || input.control);
  if (!hasPrimary || (input.meta && input.control) || input.alt || input.shift) return false;
  return String(input.code || "") === "KeyK" || String(input.key || "").toLowerCase() === "k";
}

function clearFocusedTerminalInWebContents(webContents, api) {
  webContents.executeJavaScript(
    `(() => {
      const panel = document.activeElement?.closest?.("[data-codex-terminal][id^='terminal-panel-'], [id^='terminal-panel-']") ||
        document.querySelector("[data-codex-terminal][id^='terminal-panel-'], [id^='terminal-panel-']");
      const sessionId = panel?.id?.replace(/^terminal-panel-/, "");
      const manager = globalThis.__codexppTerminalManager;
      if (!sessionId || !manager) return false;
      manager.replaceSnapshotBuffer?.(sessionId, "");
      const listener = manager.listeners?.get?.(sessionId);
      if (listener?.onData) {
        listener.onData("\\x1b[3J\\x1b[H\\x1b[2J");
        return true;
      }
      manager.write?.(sessionId, "\\x0c");
      return true;
    })()`,
    true,
  ).catch((error) => {
    api.log.warn("[better-terminal] failed to clear terminal from main", String(error));
  });
}

function ensureTerminalMemoryWatchdog(api, mainState) {
  mainState.memoryWatchdogSettings ||= {
    enabled: mainReadBool(api, "memory-watchdog-enabled", DEFAULT_MEMORY_WATCHDOG_ENABLED),
    thresholdPercent: mainReadNumber(api, "memory-watchdog-threshold-percent", DEFAULT_MEMORY_WATCHDOG_THRESHOLD_PERCENT),
  };
  mainState.memoryWatchdogFrozen ||= new Map();

  if (!mainState.memoryWatchdogHandlerRegistered) {
    try {
      api.ipc.handle?.(TERMINAL_MEMORY_WATCHDOG_CHANNEL, async (payload = {}) => {
        const action = typeof payload.action === "string" ? payload.action : "status";
        if (action === "settings") {
          updateMemoryWatchdogSettings(api, mainState, payload);
        } else if (action === "freeze") {
          const usage = terminalUsageForSession(String(payload.sessionId || ""));
          if (usage) freezeTerminalProcessTree(api, mainState, usage, "manual");
        } else if (action === "resume") {
          resumeFrozenTerminal(api, mainState, String(payload.sessionId || ""));
        } else if (action === "kill") {
          killTerminalProcessTree(api, mainState, String(payload.sessionId || ""));
        }
        return memoryWatchdogStatus(mainState);
      });
    } catch (error) {
      api.log.warn("[better-terminal] memory watchdog handler already exists", String(error));
    }
    mainState.memoryWatchdogHandlerRegistered = true;
  }

  if (mainState.memoryWatchdogTimer) return;
  mainState.memoryWatchdogTimer = setInterval(() => {
    sampleTerminalMemoryWatchdog(api, mainState);
  }, MEMORY_WATCHDOG_INTERVAL_MS);
  mainState.memoryWatchdogTimer.unref?.();
  sampleTerminalMemoryWatchdog(api, mainState);
}

function mainReadBool(api, key, fallback) {
  try {
    const value = api.storage?.get?.(key, fallback);
    return typeof value === "boolean" ? value : Boolean(value ?? fallback);
  } catch {
    return fallback;
  }
}

function mainReadNumber(api, key, fallback) {
  try {
    const value = Number(api.storage?.get?.(key, fallback));
    return Number.isFinite(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function updateMemoryWatchdogSettings(api, mainState, payload) {
  const enabled = typeof payload.enabled === "boolean" ? payload.enabled : mainState.memoryWatchdogSettings.enabled;
  const thresholdPercent = clampMemoryThreshold(payload.thresholdPercent ?? mainState.memoryWatchdogSettings.thresholdPercent);
  mainState.memoryWatchdogSettings = { enabled, thresholdPercent };
  try {
    api.storage?.set?.("memory-watchdog-enabled", enabled);
    api.storage?.set?.("memory-watchdog-threshold-percent", thresholdPercent);
  } catch {}
}

function sampleTerminalMemoryWatchdog(api, mainState) {
  const settings = mainState.memoryWatchdogSettings || {};
  if (!settings.enabled) return;
  const thresholdBytes = Math.floor(totalSystemMemoryBytes() * clampMemoryThreshold(settings.thresholdPercent) / 100);
  if (!thresholdBytes) return;
  for (const usage of terminalProcessUsages()) {
    if (!usage.sessionId || !usage.pid) continue;
    if (usage.rssBytes >= thresholdBytes && !mainState.memoryWatchdogFrozen.has(usage.sessionId)) {
      freezeTerminalProcessTree(api, mainState, { ...usage, thresholdBytes }, "threshold");
    }
  }
}

function memoryWatchdogStatus(mainState) {
  const settings = mainState.memoryWatchdogSettings || {};
  return {
    enabled: Boolean(settings.enabled),
    thresholdPercent: clampMemoryThreshold(settings.thresholdPercent),
    thresholdBytes: Math.floor(totalSystemMemoryBytes() * clampMemoryThreshold(settings.thresholdPercent) / 100),
    frozen: Array.from((mainState.memoryWatchdogFrozen || new Map()).values()),
    sessions: terminalProcessUsages(),
  };
}

function terminalProcessUsages() {
  const table = processTable();
  return terminalProcessSessions().map((session) => {
    const pid = terminalSessionPid(session);
    const tree = pid ? processTreeUsage(table, pid) : { pids: [], rssBytes: 0 };
    return {
      sessionId: String(session?.id || session?.sessionId || ""),
      pid,
      pids: tree.pids,
      rssBytes: tree.rssBytes,
      cwd: typeof session?.cwd === "string" ? session.cwd : "",
      shell: typeof session?.shell === "string" ? session.shell : "",
      title: typeof session?.title === "string" ? session.title : "",
    };
  }).filter((usage) => usage.sessionId);
}

function terminalUsageForSession(sessionId) {
  return terminalProcessUsages().find((usage) => usage.sessionId === sessionId) || null;
}

function terminalProcessSessions() {
  const manager = globalThis.__codexppTerminalProcessManager;
  const sessions = manager?.sessions;
  if (!(sessions instanceof Map)) return [];
  return Array.from(sessions.values());
}

function terminalSessionPid(session) {
  const direct = Number(session?.backend?.pty?.pid);
  if (Number.isInteger(direct) && direct > 0) return direct;
  return findPidInObject(session?.backend, new Set());
}

function findPidInObject(value, seen) {
  if (!value || typeof value !== "object" || seen.has(value)) return null;
  seen.add(value);
  const pid = Number(value.pid);
  if (Number.isInteger(pid) && pid > 0) return pid;
  for (const next of Object.values(value)) {
    const found = findPidInObject(next, seen);
    if (found) return found;
  }
  return null;
}

function processTable() {
  try {
    const { execFileSync } = require("node:child_process");
    const output = execFileSync("ps", ["-axo", "pid=,ppid=,rss="], {
      encoding: "utf8",
      timeout: 1500,
      maxBuffer: 1024 * 1024 * 8,
    });
    return output.split(/\r?\n/).map((line) => {
      const match = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)/);
      if (!match) return null;
      return { pid: Number(match[1]), ppid: Number(match[2]), rssBytes: Number(match[3]) * 1024 };
    }).filter(Boolean);
  } catch {
    return [];
  }
}

function processTreeUsage(table, rootPid) {
  const children = new Map();
  const byPid = new Map();
  for (const row of table) {
    byPid.set(row.pid, row);
    if (!children.has(row.ppid)) children.set(row.ppid, []);
    children.get(row.ppid).push(row.pid);
  }
  const pids = [];
  const queue = [rootPid];
  const seen = new Set();
  let rssBytes = 0;
  while (queue.length > 0) {
    const pid = queue.shift();
    if (!pid || seen.has(pid)) continue;
    seen.add(pid);
    pids.push(pid);
    rssBytes += byPid.get(pid)?.rssBytes || 0;
    queue.push(...(children.get(pid) || []));
  }
  return { pids, rssBytes };
}

function freezeTerminalProcessTree(api, mainState, usage, reason) {
  const pids = Array.isArray(usage.pids) && usage.pids.length ? usage.pids : [usage.pid].filter(Boolean);
  for (const pid of pids.slice().reverse()) sendSignal(pid, "SIGSTOP");
  const record = {
    sessionId: usage.sessionId,
    pid: usage.pid,
    pids,
    rssBytes: usage.rssBytes || 0,
    thresholdBytes: usage.thresholdBytes || memoryWatchdogStatus(mainState).thresholdBytes,
    reason,
    frozenAt: Date.now(),
  };
  mainState.memoryWatchdogFrozen.set(usage.sessionId, record);
  api.log.warn("[better-terminal] froze terminal process tree for excessive memory", JSON.stringify(record));
}

function resumeFrozenTerminal(api, mainState, sessionId) {
  const record = mainState.memoryWatchdogFrozen.get(sessionId);
  if (!record) return;
  for (const pid of record.pids || []) sendSignal(pid, "SIGCONT");
  mainState.memoryWatchdogFrozen.delete(sessionId);
  api.log.info("[better-terminal] resumed frozen terminal process tree", sessionId);
}

function killTerminalProcessTree(api, mainState, sessionId) {
  const record = mainState.memoryWatchdogFrozen.get(sessionId);
  const usage = record || terminalUsageForSession(sessionId);
  if (!usage) return;
  const pids = Array.isArray(usage.pids) && usage.pids.length ? usage.pids : [usage.pid].filter(Boolean);
  for (const pid of pids.slice().reverse()) sendSignal(pid, "SIGTERM");
  mainState.memoryWatchdogFrozen.delete(sessionId);
  api.log.warn("[better-terminal] killed terminal process tree", sessionId);
}

function sendSignal(pid, signal) {
  try {
    process.kill(pid, signal);
  } catch {}
}

function totalSystemMemoryBytes() {
  try {
    return require("node:os").totalmem();
  } catch {
    return 0;
  }
}

function clampMemoryThreshold(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return DEFAULT_MEMORY_WATCHDOG_THRESHOLD_PERCENT;
  return Math.max(1, Math.min(95, Math.round(number)));
}

function ensureFocusedOpenHandler(api, mainState) {
  if (mainState.focusedOpenMessageRegistered) return;
  try {
    api.ipc.handle?.("open-terminal-window-focused-message", async (payload) => {
      let electron;
      try {
        electron = require("electron");
      } catch (error) {
        throw new Error(`Cannot require electron: ${String(error)}`);
      }

      const wc =
        electron.BrowserWindow.getFocusedWindow()?.webContents ||
        electron.webContents
          ?.getAllWebContents?.()
          ?.find((candidate) => {
            try {
              const url = candidate.getURL();
              return url.startsWith("app://-/index.html") && !url.includes("initialRoute=");
            } catch {
              return false;
            }
          });

      if (!wc || wc.isDestroyed()) throw new Error("No focused Codex webContents for terminal popout");
      const metadata = await wc.executeJavaScript(
        pageWorldTerminalMetadataExpression(),
        true,
      );
      const conversationId = typeof metadata?.conversationId === "string" ? metadata.conversationId : "";
      if (!conversationId) throw new Error("Missing conversationId for terminal popout");
      if (typeof api.codex?.createWindow !== "function") {
        throw new Error("Codex++ native window API is unavailable");
      }

      const ref = await api.codex.createWindow({
        route: conversationRoute(conversationId),
        hostId: typeof metadata?.hostId === "string" ? metadata.hostId : "local",
        appearance: "secondary",
        bounds: payload?.bounds,
      });

      notifyTerminalPopoutWindow(api, ref.webContentsId, {
        conversationId,
        title: typeof payload?.title === "string" ? payload.title : "Terminal",
      });
      return { conversationId, webContentsId: ref.webContentsId };
    });
    mainState.focusedOpenMessageRegistered = true;
  } catch (error) {
    mainState.focusedOpenMessageRegistered = true;
    api.log.warn("[better-terminal] focused terminal popout handler already exists", String(error));
  }
}

function ensureRawOpenHandler(api, mainState) {
  if (mainState.rawOpenRegistered) return;
  let electron;
  try {
    electron = require("electron");
  } catch (error) {
    api.log.warn("[better-terminal] cannot require electron for raw terminal popout handler", String(error));
    return;
  }

  try {
    electron.ipcMain.handle(RAW_OPEN_CHANNEL, async (event, payload) => {
      let conversationId = typeof payload?.conversationId === "string" ? payload.conversationId : "";
      if (!conversationId) {
        conversationId = await event.sender.executeJavaScript(pageWorldConversationIdExpression(), true);
      }
      if (!conversationId) throw new Error("Missing conversationId for terminal popout");
      if (typeof api.codex?.createWindow !== "function") {
        throw new Error("Codex++ native window API is unavailable");
      }

      const ref = await api.codex.createWindow({
        route: conversationRoute(conversationId),
        hostId: typeof payload?.hostId === "string" ? payload.hostId : "local",
        appearance: "secondary",
        bounds: payload?.bounds,
      });

      notifyTerminalPopoutWindow(api, ref.webContentsId, {
        conversationId,
        title: typeof payload?.title === "string" ? payload.title : "Terminal",
      });
      return { webContentsId: ref.webContentsId };
    });
    mainState.rawOpenRegistered = true;
  } catch (error) {
    mainState.rawOpenRegistered = true;
    api.log.warn("[better-terminal] raw terminal popout handler already exists", String(error));
  }
}

function notifyTerminalPopoutWindow(api, webContentsId, payload) {
  let electron;
  try {
    electron = require("electron");
  } catch (error) {
    api.log.warn("[better-terminal] cannot require electron for terminal popout notification", String(error));
    return;
  }

  const channel = `codexpp:${api.manifest.id}:terminal-popout-window`;
  let attempts = 0;
  const send = () => {
    attempts += 1;
    const wc = electron.webContents?.fromId?.(webContentsId);
    if (!wc || wc.isDestroyed()) return;
    try {
      wc.send(channel, payload);
    } catch (error) {
      api.log.warn("[better-terminal] failed to notify terminal popout window", String(error));
    }
    if (attempts < 24) setTimeout(send, 250);
  };
  setTimeout(send, 250);
}

function startRenderer(self, api) {
  globalThis.__codexppBetterTerminalState?.dispose?.();

  const state = {
    api,
    disposed: false,
    contextMenuEnabled: readBool(api, "context-menu-enabled", true),
    autoscrollLocked: readBool(api, "autoscroll-locked", false),
    memoryWatchdogEnabled: readBool(api, "memory-watchdog-enabled", DEFAULT_MEMORY_WATCHDOG_ENABLED),
    memoryWatchdogThresholdPercent: readNumber(api, "memory-watchdog-threshold-percent", DEFAULT_MEMORY_WATCHDOG_THRESHOLD_PERCENT),
    memoryWatchdogStatus: null,
    memoryWatchdogTimer: null,
    titleAliases: readJson(api, "title-aliases", {}),
    defaultTitles: readJson(api, "default-titles", {}),
    observer: null,
    interval: null,
    menu: null,
    renameDialog: null,
    activeRoot: null,
    activeTab: null,
    activeSessionId: null,
    activeConversationId: null,
    scrollPositions: new WeakMap(),
    pageHandle: null,
    terminalWindowMode: false,
    terminalWindowTimer: null,
    terminalWindowAttempts: 0,
    offTerminalWindow: null,
    splitDrag: null,
    tabSplitDrag: null,
    runningSessionIds: new Set(),
    finishedSessionIds: new Set(),
    onTerminalManagerSnapshots: null,
    terminalPaneFocused: false,
    terminalFocusTimer: null,
    offTerminalClearShortcut: null,
    dispose: null,
  };
  state.dispose = () => stopRenderer(state);
  self._state = state;
  globalThis.__codexppBetterTerminalState = state;

  installStyles();
  registerSettingsPage(state);
  clearLegacySplitMode();

  state.onContextMenu = (event) => handleContextMenu(state, event);
  state.onPointerDown = (event) => {
    const divider = splitDividerFromEventTarget(event.target);
    if (divider) {
      beginSplitResize(state, event);
      return;
    }
    if (state.renameDialog?.contains(event.target)) return;
    beginTabSplitDrag(state, event);
    if (!state.menu?.contains(event.target)) closeContextMenu(state);
    scheduleTerminalFocusStateUpdate(state);
  };
  state.onKeyDown = (event) => {
    markRunningTerminalOnSubmit(state, event);
    const terminalOrdinal = terminalTabShortcutOrdinal(event);
    if (terminalOrdinal != null && terminalPaneHasFocus(state, event)) {
      if (activateTerminalTabByOrdinal(state, terminalOrdinal)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        return;
      }
    }
    if (terminalRenameShortcut(event) && terminalPaneHasFocus(state, event)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      setActiveTabTitle(state);
      return;
    }
    if (terminalClearShortcut(event) && terminalPaneHasFocus(state, event)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      clearFocusedTerminal(state, event);
      return;
    }
    if (terminalClosePaneShortcut(event) && closeFocusedSplitPane(state, event)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      return;
    }
    if (
      event.metaKey &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      (event.key?.toLowerCase() === "d" || event.code === "KeyD") &&
      terminalPaneHasFocus(state, event)
    ) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      clearActiveSessionOverride(state);
      splitTerminalRight(state);
      return;
    }
    if (event.key === "Escape") {
      if (state.renameDialog) {
        event.preventDefault();
        event.stopPropagation();
        closeRenameDialog(state);
        return;
      }
      closeContextMenu(state);
    }
  };
  state.onPointerMove = (event) => {
    updateTabSplitDrag(state, event);
    updateSplitResize(state, event);
  };
  state.onPointerUp = (event) => {
    endTabSplitDrag(state, event);
    endSplitResize(state);
  };
  state.onScroll = onScrollCapture(state);
  state.onTerminalManagerSnapshots = () => scheduleApply(state);
  state.offTerminalWindow = api.ipc.on("terminal-popout-window", (payload) => {
    activateTerminalWindowMode(state, payload);
  });
  state.offTerminalClearShortcut = api.ipc.on(TERMINAL_CLEAR_SHORTCUT_CHANNEL, () => {
    clearFocusedTerminal(state);
  });
  state.onFocusIn = () => scheduleTerminalFocusStateUpdate(state);
  state.onFocusOut = () => scheduleTerminalFocusStateUpdate(state);

  document.addEventListener("contextmenu", state.onContextMenu, true);
  document.addEventListener("pointerdown", state.onPointerDown, true);
  document.addEventListener("pointermove", state.onPointerMove, true);
  document.addEventListener("pointerup", state.onPointerUp, true);
  document.addEventListener("pointercancel", state.onPointerUp, true);
  window.addEventListener("keydown", state.onKeyDown, true);
  document.addEventListener("keydown", state.onKeyDown, true);
  document.addEventListener("focusin", state.onFocusIn, true);
  document.addEventListener("focusout", state.onFocusOut, true);
  document.addEventListener("scroll", state.onScroll, true);
  window.addEventListener("codexpp:terminal-manager-snapshots", state.onTerminalManagerSnapshots);

  state.observer = new MutationObserver(() => scheduleApply(state));
  state.observer.observe(document.documentElement, { childList: true, subtree: true });
  state.interval = window.setInterval(() => apply(state), 750);
  syncMemoryWatchdogSettingsToMain(state);
  refreshMemoryWatchdogStatus(state);
  state.memoryWatchdogTimer = window.setInterval(() => refreshMemoryWatchdogStatus(state), MEMORY_WATCHDOG_INTERVAL_MS);
  apply(state);
  api.log.info("[better-terminal] renderer active");
}

function stopRenderer(state) {
  if (state.disposed) return;
  state.disposed = true;
  state.observer?.disconnect();
  if (state.interval) window.clearInterval(state.interval);
  if (state.memoryWatchdogTimer) window.clearInterval(state.memoryWatchdogTimer);
  if (state.terminalWindowTimer) window.clearInterval(state.terminalWindowTimer);
  if (state.terminalFocusTimer) window.clearTimeout(state.terminalFocusTimer);
  document.removeEventListener("contextmenu", state.onContextMenu, true);
  document.removeEventListener("pointerdown", state.onPointerDown, true);
  document.removeEventListener("pointermove", state.onPointerMove, true);
  document.removeEventListener("pointerup", state.onPointerUp, true);
  document.removeEventListener("pointercancel", state.onPointerUp, true);
  window.removeEventListener("keydown", state.onKeyDown, true);
  document.removeEventListener("keydown", state.onKeyDown, true);
  document.removeEventListener("focusin", state.onFocusIn, true);
  document.removeEventListener("focusout", state.onFocusOut, true);
  document.removeEventListener("scroll", state.onScroll, true);
  window.removeEventListener("codexpp:terminal-manager-snapshots", state.onTerminalManagerSnapshots);
  state.pageHandle?.unregister();
  state.offTerminalWindow?.();
  state.offTerminalClearShortcut?.();
  closeContextMenu(state);
  closeRenameDialog(state);
  cancelTabSplitDrag(state);
  restoreTabTitles();
  document.documentElement.removeAttribute(AUTOSCROLL_LOCK_ATTR);
  document.querySelectorAll(`[${SPLIT_ACTIVE_ATTR}]`).forEach((node) => {
    node.removeAttribute(SPLIT_ACTIVE_ATTR);
  });
  document.querySelectorAll(`[${SPLIT_TAB_ATTR}]`).forEach((node) => {
    node.removeAttribute(SPLIT_TAB_ATTR);
  });
  restoreTerminalIcons(document);
  document.documentElement.removeAttribute(SPLIT_DRAGGING_ATTR);
  document.documentElement.removeAttribute(SPLIT_DROP_ATTR);
  document.documentElement.removeAttribute(TERMINAL_WINDOW_ATTR);
  state.runningSessionIds?.clear?.();
  state.finishedSessionIds?.clear?.();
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
    applyRunningTerminalIcons(state, document);
    closeContextMenu(state);
    document.querySelectorAll(`[${SPLIT_ACTIVE_ATTR}]`).forEach((node) => {
      node.removeAttribute(SPLIT_ACTIVE_ATTR);
    });
    document.querySelectorAll(`[${SPLIT_TAB_ATTR}]`).forEach((node) => {
      node.removeAttribute(SPLIT_TAB_ATTR);
    });
    if (state.terminalWindowMode) ensureTerminalWindowOpen(state);
    return;
  }
  applyTabTitles(state, root);
  applySplitState(state, root);
  applyRunningTerminalIcons(state, document);
  applyAutoscrollLock(state, root);
  updateTerminalFocusState(state, root);
  if (state.terminalWindowMode) applyTerminalWindowMode(state);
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

    [${MENU_ATTR}="separator"] {
      height: 1px;
      margin: 4px;
      background: var(--color-token-border-default, rgb(127 127 127 / 0.16));
    }

    [${RENAME_DIALOG_ATTR}="backdrop"] {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      pointer-events: auto;
    }

    [${RENAME_DIALOG_ATTR}="close"] svg {
      width: 16px;
      height: 16px;
      display: block;
    }

    [${SPLIT_DROP_ATTR}] {
      cursor: copy !important;
      user-select: none !important;
    }

    [${TAB_DRAG_SOURCE_ATTR}="true"] {
      opacity: 0 !important;
    }

    [${SPLIT_DROP_ATTR}] [data-codex-terminal],
    [${SPLIT_DROP_ATTR}] [id^="terminal-panel-"] {
      position: relative;
    }

    .codexpp-terminal-split-drop-indicator {
      position: fixed;
      z-index: 2147483646;
      pointer-events: none;
      border: 2px solid var(--color-token-focus-border, var(--color-token-foreground, Highlight));
      border-radius: 10px;
      background: color-mix(in srgb, var(--color-token-focus-border, Highlight) 18%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-token-focus-border, Highlight) 45%, transparent);
      transition: left 80ms ease, top 80ms ease, width 80ms ease, height 80ms ease;
    }

    .codexpp-terminal-tab-drag-ghost {
      position: fixed;
      z-index: 2147483647;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      overflow: hidden;
      pointer-events: none;
      contain: layout paint style;
      box-shadow: 0 12px 32px rgb(0 0 0 / 0.22);
      border-radius: 8px !important;
      transform: rotate(1deg);
    }

    .codexpp-terminal-split-view {
      width: 100%;
      height: 100%;
      position: relative;
      box-sizing: border-box;
      margin-inline: -16px;
      padding-inline: 16px;
      width: calc(100% + 32px);
      border-top: 1px solid var(--color-token-border-default, rgb(127 127 127 / 0.2));
    }

    .codexpp-terminal-split-pane [data-codex-terminal] {
      width: 100%;
      height: 100%;
    }

    .codexpp-terminal-split-divider {
      position: relative;
      z-index: 7;
      width: 5px;
      min-width: 5px;
      height: 100%;
      cursor: col-resize;
      background: transparent;
      touch-action: none;
    }

    .codexpp-terminal-split-divider::before {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      left: 2px;
      width: 1px;
      background: var(--color-token-border-default, rgb(127 127 127 / 0.36));
    }

    .codexpp-terminal-split-divider:hover::before,
    html[${SPLIT_DRAGGING_ATTR}="true"] .codexpp-terminal-split-divider::before {
      background: var(--color-token-text-secondary, rgb(127 127 127 / 0.7));
    }

    html[${SPLIT_DRAGGING_ATTR}="true"],
    html[${SPLIT_DRAGGING_ATTR}="true"] * {
      cursor: col-resize !important;
      user-select: none !important;
    }

    [data-tab-id^="terminal:"][${RUNNING_TERMINAL_ATTR}="true"]:not([${SPLIT_TAB_ATTR}="primary"]) {
      display: inline-flex !important;
      align-items: center !important;
      gap: 6px !important;
    }

    [data-tab-id^="terminal:"] svg[${FILLED_TERMINAL_ICON_MARK}] {
      opacity: 0.92;
    }

    [data-tab-id^="terminal:"][${FROZEN_TERMINAL_ATTR}="true"] {
      box-shadow: inset 0 0 0 1px var(--color-token-charts-blue, #1f8fff) !important;
    }

    [${RUNNING_TERMINAL_BADGE_ATTR}="true"] {
      position: relative !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      overflow: visible !important;
    }

    [${RUNNING_TERMINAL_BADGE_ATTR}="true"]::after {
      content: "";
      position: absolute;
      right: 1px;
      bottom: 1px;
      width: 5px;
      height: 5px;
      border-radius: 999px;
      background: var(--color-token-accent-primary, #3b82f6);
      box-shadow: none;
    }

    [data-tab-id^="terminal:"][${SPLIT_TAB_ATTR}="secondary"] {
      display: none !important;
    }

    html[${TERMINAL_WINDOW_ATTR}="true"] [data-codex-terminal] {
      position: fixed !important;
      inset: 38px 0 0 0 !important;
      z-index: 2147483646 !important;
      width: 100vw !important;
      height: calc(100vh - 38px) !important;
      box-sizing: border-box !important;
      background: var(--color-token-bg-primary, Canvas) !important;
      overflow: hidden !important;
    }

    html[${TERMINAL_WINDOW_ATTR}="true"] [data-codex-terminal] .xterm {
      height: 100% !important;
    }

    html[${TERMINAL_WINDOW_ATTR}="true"] [data-codex-terminal-window-hidden="true"] {
      opacity: 0 !important;
      pointer-events: none !important;
    }
  `;
  document.head.appendChild(style);
}

function handleContextMenu(state, event) {
  if (!state.contextMenuEnabled) return;
  const root = findTerminalRoot();
  if (!root) return;
  const tab = findTerminalTabFromEvent(root, event);
  const pane = tab ? null : findTerminalPaneFromEvent(root, event);
  if (!tab && !pane) return;

  event.preventDefault();
  event.stopPropagation();
  state.activeRoot = root;
  state.activeTab = tab;
  const session = tab ? terminalSessionFromNode(state, tab) : terminalSessionFromNode(state, pane);
  state.activeSessionId = session?.sessionId || null;
  state.activeConversationId = session?.conversationId || null;
  openContextMenu(state, event.clientX, event.clientY, { source: tab ? "tab" : "pane" });
}

function openContextMenu(state, x, y, options = {}) {
  closeContextMenu(state);
  const menu = document.createElement("div");
  menu.setAttribute(MENU_ATTR, "root");
  const splitPair = currentSplitPairForRoot(state, state.activeRoot || findTerminalRoot());
  const activeSession = activeTerminalSession(state);
  const isSplitActive = Boolean(
    splitPair &&
      (!activeSession ||
        (
          (!splitPair.conversationId || splitPair.conversationId === activeSession.conversationId) &&
          splitPair.sessions.includes(activeSession.sessionId)
        )),
  );
  const isPaneMenu = options.source === "pane";
  const canAddSplit = !isSplitActive || splitPair.sessions.length < MAX_SPLIT_SESSIONS;
  const canMoveOut = Boolean(isSplitActive && activeSession?.sessionId && splitPair.sessions.includes(activeSession.sessionId));
  const isFrozen = Boolean(activeSession?.sessionId && frozenTerminalSessionIds(state).has(activeSession.sessionId));
  menu.append(
    ...[
    isPaneMenu ? menuItem("Cut", () => runEditCommand("cut")) : null,
    isPaneMenu ? menuItem("Copy", () => runEditCommand("copy")) : null,
    isPaneMenu ? menuItem("Paste", () => runEditCommand("paste")) : null,
    isPaneMenu ? separator() : null,
    menuItem("Open new terminal tab", () => openNewTerminalTab(state)),
    isSplitActive ? menuItem("Exit Split View", () => closeSplitView(state)) : null,
    canAddSplit ? menuItem("Add split view to left", () => splitTerminal(state, "left")) : null,
    canAddSplit ? menuItem("Add split view to right", () => splitTerminal(state, "right")) : null,
    canMoveOut ? menuItem("Move to new tab", () => moveTerminalToNewTab(state)) : null,
    menuItem("Pop out terminal window", () => openTerminalPopoutWindow(state)),
    menuItem("Rename title", () => setActiveTabTitle(state)),
    activeSession?.sessionId && !isFrozen ? menuItem("Freeze terminal process", () => runMemoryWatchdogAction(state, "freeze", activeSession.sessionId)) : null,
    activeSession?.sessionId && isFrozen ? menuItem("Resume terminal process", () => runMemoryWatchdogAction(state, "resume", activeSession.sessionId)) : null,
    activeSession?.sessionId ? menuItem("Kill terminal process", () => runMemoryWatchdogAction(state, "kill", activeSession.sessionId)) : null,
    activeSession?.sessionId ? menuItem("Kill terminal", () => killTerminal(state)) : null,
    separator(),
    menuItem(state.autoscrollLocked ? "Enable autoscroll" : "Disable autoscroll", () => {
      state.autoscrollLocked = !state.autoscrollLocked;
      state.api.storage.set("autoscroll-locked", state.autoscrollLocked);
      apply(state);
    }),
    ].filter(Boolean),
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

function runEditCommand(command) {
  try {
    document.execCommand(command);
  } catch {}
}

function clearFocusedTerminal(state, event) {
  const root = state.activeRoot || findTerminalRoot();
  const session =
    focusedTerminalSession(root || document, state, event) ||
    activeTerminalSession(state) ||
    visibleTerminalSession(root || document, state);
  if (!session?.sessionId) return false;
  clearTerminalSession(session.sessionId);
  state.finishedSessionIds?.delete?.(session.sessionId);
  requestAnimationFrame(() => applyRunningTerminalIcons(state, document));
  return true;
}

function visibleTerminalSession(root, state) {
  const panel = root?.querySelector?.("[data-codex-terminal][id^='terminal-panel-'], [id^='terminal-panel-']");
  const direct = terminalSessionFromNode(state, panel);
  if (direct?.sessionId) return direct;
  const sessionId = terminalSessionIdFromString(panel?.id || "");
  return sessionId ? { sessionId, conversationId: terminalConversationId(root, state) } : null;
}

function clearTerminalSession(sessionId) {
  const script = document.createElement("script");
  script.textContent = `(() => {
    try {
      const sessionId = ${JSON.stringify(sessionId)};
      const manager = globalThis.__codexppTerminalManager;
      manager?.replaceSnapshotBuffer?.(sessionId, "");
      const listener = manager?.listeners?.get?.(sessionId);
      if (listener?.onData) {
        listener.onData("\\x1b[3J\\x1b[H\\x1b[2J");
        return;
      }
      manager?.write?.(sessionId, "\\x0c");
    } catch {}
  })();`;
  try {
    document.documentElement.appendChild(script);
  } finally {
    script.remove();
  }
}

function openNewTerminalTab(state) {
  const root = state.activeRoot || findTerminalRoot();
  const input = root?.querySelector("textarea[aria-label='Terminal input'], .xterm-helper-textarea");
  if (!input) {
    state.api.log.warn("[better-terminal] no terminal input for new terminal tab");
    return;
  }
  const previousSessionIds = new Set(findTerminalTabs(root).map((tab) => terminalSessionFromNode(state, tab)?.sessionId).filter(Boolean));
  input.focus();
  const event = new KeyboardEvent("keydown", {
    key: "t",
    code: "KeyT",
    metaKey: true,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  input.dispatchEvent(event);
  [80, 180, 360, 700].forEach((delay) => {
    window.setTimeout(() => focusNewestTerminalTab(state, previousSessionIds), delay);
  });
  requestAnimationFrame(() => apply(state));
}

function focusNewestTerminalTab(state, previousSessionIds) {
  const root = state.activeRoot || findTerminalRoot();
  if (!root) return;
  const newTab = findTerminalTabs(root)
    .find((tab) => {
      const session = terminalSessionFromNode(state, tab);
      return session?.sessionId && !previousSessionIds.has(session.sessionId);
    });
  if (newTab instanceof HTMLElement) activateTerminalTabElement(terminalTabActivationTarget(newTab));
  const activePanel = root.querySelector("[data-codex-terminal], [id^='terminal-panel-']");
  const input = activePanel?.querySelector("textarea[aria-label='Terminal input'], .xterm-helper-textarea") ||
    root.querySelector("textarea[aria-label='Terminal input'], .xterm-helper-textarea");
  if (input instanceof HTMLElement) input.focus();
}

function terminalTabShortcutOrdinal(event) {
  const hasTabModifier = event.ctrlKey || event.metaKey;
  if (!hasTabModifier || (event.ctrlKey && event.metaKey) || event.altKey || event.shiftKey) return null;
  if (/^Digit[1-9]$/.test(event.code)) return Number(event.code.slice(5));
  if (/^[1-9]$/.test(event.key || "")) return Number(event.key);
  return null;
}

function terminalRenameShortcut(event) {
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;
  const isRenameKey = event.key?.toLowerCase() === "r" || event.code === "KeyR";
  return Boolean(
    hasPrimaryModifier &&
      !(event.ctrlKey && event.metaKey) &&
      event.altKey &&
      !event.shiftKey &&
      isRenameKey,
  );
}

function terminalClearShortcut(event) {
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;
  const isClearKey = event.key?.toLowerCase() === "k" || event.code === "KeyK";
  return Boolean(
    hasPrimaryModifier &&
      !(event.ctrlKey && event.metaKey) &&
      !event.altKey &&
      !event.shiftKey &&
      isClearKey,
  );
}

function terminalClosePaneShortcut(event) {
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;
  const isCloseKey = event.key?.toLowerCase() === "w" || event.code === "KeyW";
  return Boolean(
    hasPrimaryModifier &&
      !(event.ctrlKey && event.metaKey) &&
      !event.altKey &&
      !event.shiftKey &&
      isCloseKey,
  );
}

function markRunningTerminalOnSubmit(state, event) {
  if (
    event.key !== "Enter" ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey ||
    state.renameDialog ||
    state.menu
  ) {
    return;
  }
  const root = state.activeRoot || findTerminalRoot();
  if (!root) return;
  const target = event.target instanceof Element ? event.target : document.activeElement;
  if (
    !(target instanceof Element) ||
    !root.contains(target) ||
    !target.closest("textarea[aria-label='Terminal input'], .xterm-helper-textarea, .xterm")
  ) {
    return;
  }
  const session = focusedTerminalSession(root, state, event);
  if (!session?.sessionId) return;
  if (!(state.runningSessionIds instanceof Set)) state.runningSessionIds = new Set();
  state.runningSessionIds.add(session.sessionId);
  requestAnimationFrame(() => applyRunningTerminalIcons(state, document));
}

function terminalPaneHasFocus(state, event) {
  if (state.renameDialog || state.menu) return false;
  const root = state.activeRoot || findTerminalRoot();
  if (!root) return false;
  const target = event.target instanceof Element ? event.target : document.activeElement;
  const terminalInput = root.querySelector("textarea[aria-label='Terminal input'], .xterm-helper-textarea");
  if (target instanceof Element && root.contains(target)) {
    return target.closest("textarea[aria-label='Terminal input'], .xterm, [data-codex-terminal], [id^='terminal-panel-']") != null ||
      root.querySelector("[data-codex-terminal]:focus-within, [id^='terminal-panel-']:focus-within, .xterm:focus-within") != null;
  }
  if (document.activeElement === document.body && terminalInput instanceof HTMLElement) return true;
  return root.querySelector("[data-codex-terminal]:focus-within, [id^='terminal-panel-']:focus-within, .xterm:focus-within") != null;
}

function scheduleTerminalFocusStateUpdate(state) {
  if (state.terminalFocusTimer) window.clearTimeout(state.terminalFocusTimer);
  state.terminalFocusTimer = window.setTimeout(() => {
    state.terminalFocusTimer = null;
    updateTerminalFocusState(state);
  }, 0);
}

function updateTerminalFocusState(state, root = state.activeRoot || findTerminalRoot()) {
  const active = document.activeElement;
  const activeIsTerminal =
    active instanceof Element &&
    root instanceof Element &&
    root.contains(active) &&
    active.closest("textarea[aria-label='Terminal input'], .xterm-helper-textarea, .xterm, [data-codex-terminal], [id^='terminal-panel-']") != null;
  const focused = Boolean(
    activeIsTerminal ||
      root?.querySelector?.("[data-codex-terminal]:focus-within, [id^='terminal-panel-']:focus-within, .xterm:focus-within"),
  );
  if (state.terminalPaneFocused === focused) return;
  state.terminalPaneFocused = focused;
  state.api.ipc.invoke(TERMINAL_FOCUS_CHANNEL, { focused }).catch(() => {});
}

function focusedTerminalSession(root, state, event) {
  const seeds = [];
  const eventTarget = event?.target instanceof Element ? event.target : null;
  if (eventTarget) seeds.push(eventTarget);
  if (document.activeElement instanceof Element) seeds.push(document.activeElement);
  const focusedPanel = root?.querySelector(
    "[data-codex-terminal]:focus-within, [id^='terminal-panel-']:focus-within, .xterm:focus-within",
  );
  if (focusedPanel instanceof Element) seeds.push(focusedPanel);

  for (const seed of seeds) {
    if (!(seed instanceof Element) || (root && !root.contains(seed))) continue;
    const panel =
      seed.closest("[data-codex-terminal], [id^='terminal-panel-'], .xterm, .codexpp-terminal-split-pane") ||
      seed;
    const direct = terminalSessionFromNode(state, panel);
    if (direct?.sessionId) return {
      sessionId: direct.sessionId,
      conversationId: direct.conversationId || terminalConversationId(root, state),
    };
    const child = panel.querySelector?.("[data-codex-terminal], [id^='terminal-panel-'], .xterm");
    const fromChild = terminalSessionFromNode(state, child);
    if (fromChild?.sessionId) return {
      sessionId: fromChild.sessionId,
      conversationId: fromChild.conversationId || terminalConversationId(root, state),
    };
  }
  return null;
}

function activateTerminalTabByOrdinal(state, ordinal) {
  if (!Number.isInteger(ordinal) || ordinal < 1 || ordinal > 9) return false;
  const root = state.activeRoot || findTerminalRoot();
  if (!root) return false;
  const tab = terminalTabsBySession(root, state)[ordinal - 1];
  if (!(tab instanceof HTMLElement)) return false;
  const session = terminalSessionFromNode(state, tab);
  activateTerminalTabElement(terminalTabActivationTarget(tab));
  [30, 90, 180].forEach((delay) => {
    window.setTimeout(() => focusTerminalInputForSession(root, session?.sessionId), delay);
  });
  return true;
}

function terminalTabsBySession(root, state) {
  const tabs = [];
  const seen = new Set();
  for (const tab of findTerminalTabs(root)) {
    const marker = terminalTabMarker(tab);
    if (marker instanceof HTMLElement && marker.getAttribute(SPLIT_TAB_ATTR) === "secondary") continue;
    const session = terminalSessionFromNode(state, tab) || terminalSessionFromNode(state, marker);
    const key =
      session?.sessionId
        ? `session:${session.sessionId}`
        : marker instanceof HTMLElement
          ? marker.getAttribute("data-tab-id") || terminalTabKey(marker, tabs.length)
          : terminalTabKey(tab, tabs.length);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    tabs.push(marker instanceof HTMLElement ? marker : tab);
  }
  return tabs;
}

function focusTerminalInputForSession(root, sessionId) {
  const panel = sessionId ? document.getElementById(`terminal-panel-${sessionId}`) : null;
  const input =
    panel?.querySelector("textarea[aria-label='Terminal input'], .xterm-helper-textarea") ||
    root?.querySelector("[data-codex-terminal] textarea[aria-label='Terminal input'], [id^='terminal-panel-'] textarea[aria-label='Terminal input'], .xterm-helper-textarea");
  if (input instanceof HTMLElement) input.focus();
}

async function splitTerminalRight(state) {
  return splitTerminal(state, "right");
}

async function splitTerminal(state, side = "right") {
  const root = state.activeRoot || findTerminalRoot();
  const existing = currentSplitPairForRoot(state, root);
  let active = activeTerminalSession(state);
  if (
    existing &&
    (!active?.sessionId || !existing.sessions.includes(active.sessionId))
  ) {
    const fallbackSessionId =
      existing.sessions.includes(existing.anchor) ? existing.anchor : existing.sessions[0];
    active = {
      sessionId: fallbackSessionId,
      conversationId: existing.conversationId || terminalConversationId(root, state),
    };
  }
  if (
    existing &&
    active?.sessionId &&
    existing.sessions.includes(active.sessionId)
  ) {
    if (existing.sessions.length < MAX_SPLIT_SESSIONS) {
      const nextSessionId = makeTerminalSessionId();
      const activeIndex = Math.max(0, existing.sessions.indexOf(active.sessionId));
      const sessions = existing.sessions.filter((sessionId) => sessionId !== nextSessionId);
      sessions.splice(side === "left" ? activeIndex : activeIndex + 1, 0, nextSessionId);
      storeTerminalSnapshot(active.sessionId);
      writeSplitPair({
        ...existing,
        anchor: existing.anchor || active.sessionId,
        left: sessions[0],
        right: sessions[1],
        sessions,
        existingSessions: sessions.filter((sessionId) => sessionId !== nextSessionId),
      });
      triggerTerminalRerender(state, active.sessionId);
      window.dispatchEvent(new Event("resize"));
    }
    apply(state);
    return;
  }
  if (!active?.sessionId) {
    state.api.log.warn("[better-terminal] no active terminal session for split view");
    return;
  }

  const existingSessionId = active.sessionId;
  const newSessionId = makeTerminalSessionId();
  const sessions = side === "left" ? [newSessionId, existingSessionId] : [existingSessionId, newSessionId];
  storeTerminalSnapshot(existingSessionId);
  writeSplitPair({
    conversationId: active.conversationId || null,
    anchor: active.sessionId,
    left: sessions[0],
    right: sessions[1],
    sessions,
    existingSessions: [existingSessionId],
    ratio: 0.5,
    createdAt: Date.now(),
  });
  triggerTerminalRerender(state, active.sessionId);
  window.dispatchEvent(new Event("resize"));
  apply(state);
}

function moveTerminalToNewTab(state) {
  const active = activeTerminalSession(state);
  const splitPair = currentSplitPairForRoot(state, state.activeRoot || findTerminalRoot());
  if (!active?.sessionId || !splitPair?.sessions.includes(active.sessionId)) return;
  const remaining = splitPair.sessions.filter((sessionId) => sessionId !== active.sessionId);
  if (remaining.length < 2) {
    clearSplitPair();
  } else {
    writeSplitPair({
      ...splitPair,
      left: remaining[0],
      right: remaining[1],
      sessions: remaining,
      existingSessions: splitPair.existingSessions.filter((sessionId) => remaining.includes(sessionId)),
      anchor: remaining.includes(splitPair.anchor) ? splitPair.anchor : remaining[0],
    });
  }
  triggerTerminalRerender(state, active.sessionId);
  window.setTimeout(() => {
    const root = state.activeRoot || findTerminalRoot();
    const tab = findTerminalTabBySessionId(root, active.sessionId);
    if (tab instanceof HTMLElement) activateTerminalTabElement(tab);
    focusTerminalInputForSession(root, active.sessionId);
    apply(state);
  }, 80);
}

function killTerminal(state) {
  const active = activeTerminalSession(state);
  if (!active?.sessionId) return;
  const splitPair = currentSplitPairForRoot(state, state.activeRoot || findTerminalRoot());
  if (splitPair?.sessions.includes(active.sessionId)) {
    const remaining = splitPair.sessions.filter((sessionId) => sessionId !== active.sessionId);
    if (remaining.length < 2) {
      clearSplitPair();
    } else {
      writeSplitPair({
        ...splitPair,
        left: remaining[0],
        right: remaining[1],
        sessions: remaining,
        existingSessions: splitPair.existingSessions.filter((sessionId) => remaining.includes(sessionId)),
        anchor: remaining.includes(splitPair.anchor) ? splitPair.anchor : remaining[0],
      });
    }
  }

  const root = state.activeRoot || findTerminalRoot();
  const tab = findTerminalTabBySessionId(root, active.sessionId);
  if (tab instanceof HTMLElement && invokeTerminalTabClose(tab)) {
    triggerTerminalRerender(state);
    apply(state);
    return;
  }
  const closeControl = terminalCloseControlForSession(root, active.sessionId);
  closeControl?.click();
  triggerTerminalRerender(state);
  apply(state);
}

function closeFocusedSplitPane(state, event) {
  const root = state.activeRoot || findTerminalRoot();
  const splitPair = currentSplitPairForRoot(state, root);
  if (!root || !splitPair) return false;
  const session = focusedTerminalSession(root, state, event) || activeTerminalSession(state);
  if (!session?.sessionId || !splitPair.sessions.includes(session.sessionId)) return false;
  state.activeSessionId = session.sessionId;
  state.activeConversationId = session.conversationId || splitPair.conversationId || null;
  killTerminal(state);
  return true;
}

function closeSplitView(state) {
  clearSplitPair();
  triggerTerminalRerender(state);
  window.dispatchEvent(new Event("resize"));
  apply(state);
}

function beginTabSplitDrag(state, event) {
  if (event.button !== 0 || state.splitDrag || state.renameDialog) return;
  if (isTerminalTabCloseControl(event.target)) return;
  const root = findTerminalRoot();
  if (!root) return;
  const tab = findTerminalTabFromEvent(root, event);
  if (!(tab instanceof HTMLElement)) return;
  const session = terminalSessionFromNode(state, tab);
  if (!session?.sessionId) return;
  const targetSessionBeforeActivation = activeTerminalSessionInRoot(state, root);
  const visualTab = terminalTabVisualNode(tab);
  const dragNode = visualTab instanceof HTMLElement ? visualTab : tab;
  const tabRect = dragNode.getBoundingClientRect();
  state.tabSplitDrag = {
    root,
    tab,
    dragNode,
    tabRect,
    session,
    targetSessionBeforeActivation:
      targetSessionBeforeActivation?.sessionId && targetSessionBeforeActivation.sessionId !== session.sessionId
        ? targetSessionBeforeActivation
        : null,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    active: false,
    drop: null,
    indicator: null,
    ghost: null,
  };
  try {
    tab.setPointerCapture?.(event.pointerId);
  } catch {}
}

function updateTabSplitDrag(state, event) {
  const drag = state.tabSplitDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const deltaX = event.clientX - drag.startX;
  const deltaY = event.clientY - drag.startY;
  const verticalExit = Math.abs(deltaY) > 10 && Math.abs(deltaY) > Math.abs(deltaX) * 1.15;
  const leftTabRow = event.clientY > drag.tabRect.bottom + 6 || event.clientY < drag.tabRect.top - 6;
  if (!drag.active && !(verticalExit || leftTabRow)) return;

  drag.active = true;
  showTabSplitDragGhost(state, event);
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation?.();

  const drop = terminalSplitDropTargetAtPoint(
    state,
    drag.root,
    event.clientX,
    event.clientY,
    drag.session.sessionId,
    drag.targetSessionBeforeActivation,
  );
  if (!drop) {
    hideTabSplitDropIndicator(state);
    return;
  }

  drag.drop = drop;
  document.documentElement.setAttribute(SPLIT_DROP_ATTR, drop.side);
  showTabSplitDropIndicator(state, drop);
}

function endTabSplitDrag(state, event) {
  const drag = state.tabSplitDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const drop = drag.drop;
  const wasActive = drag.active;
  cancelTabSplitDrag(state);
  if (!wasActive || !drop) return;
  event.preventDefault();
  event.stopPropagation();
  createSplitFromDraggedTab(state, drag.session, drop);
}

function cancelTabSplitDrag(state) {
  hideTabSplitDropIndicator(state);
  state.tabSplitDrag?.ghost?.remove();
  state.tabSplitDrag?.dragNode?.removeAttribute(TAB_DRAG_SOURCE_ATTR);
  try {
    state.tabSplitDrag?.tab?.releasePointerCapture?.(state.tabSplitDrag.pointerId);
  } catch {}
  state.tabSplitDrag = null;
  document.documentElement.removeAttribute(SPLIT_DROP_ATTR);
}

function hideTabSplitDropIndicator(state) {
  state.tabSplitDrag?.indicator?.remove();
  if (state.tabSplitDrag) {
    state.tabSplitDrag.indicator = null;
    state.tabSplitDrag.drop = null;
  }
  document.documentElement.removeAttribute(SPLIT_DROP_ATTR);
}

function showTabSplitDropIndicator(state, drop) {
  const drag = state.tabSplitDrag;
  if (!drag) return;
  const indicator = drag.indicator || document.createElement("div");
  if (!drag.indicator) {
    indicator.className = "codexpp-terminal-split-drop-indicator";
    document.body.appendChild(indicator);
    drag.indicator = indicator;
  }
  const halfWidth = drop.rect.width / 2;
  const left = drop.side === "left" ? drop.rect.left : drop.rect.left + halfWidth;
  indicator.style.left = `${Math.round(left + 4)}px`;
  indicator.style.top = `${Math.round(drop.rect.top + 4)}px`;
  indicator.style.width = `${Math.max(0, Math.round(halfWidth - 8))}px`;
  indicator.style.height = `${Math.max(0, Math.round(drop.rect.height - 8))}px`;
}

function showTabSplitDragGhost(state, event) {
  const drag = state.tabSplitDrag;
  if (!drag) return;
  const ghost = drag.ghost || drag.dragNode.cloneNode(true);
  if (!drag.ghost) {
    ghost.classList.add("codexpp-terminal-tab-drag-ghost");
    ghost.setAttribute("aria-hidden", "true");
    ghost.removeAttribute("id");
    ghost.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    ghost.style.width = `${Math.round(drag.tabRect.width)}px`;
    ghost.style.height = `${Math.round(drag.tabRect.height)}px`;
    document.body.appendChild(ghost);
    drag.ghost = ghost;
    drag.dragNode.setAttribute(TAB_DRAG_SOURCE_ATTR, "true");
  }
  ghost.style.left = `${Math.round(event.clientX - drag.tabRect.width / 2)}px`;
  ghost.style.top = `${Math.round(event.clientY - drag.tabRect.height / 2)}px`;
}

function terminalSplitDropTargetAtPoint(state, root, x, y, draggedSessionId, fallbackTargetSession) {
  const panels = terminalDropPanels(root);
  const fallback = panels.find((panel) => pointInRect(x, y, panel.rect));
  const panel = fallback || panels[0];
  if (!panel || !pointInRect(x, y, panel.rect)) return null;
  let targetSession = terminalSessionFromNode(state, panel.node) || activeTerminalSessionInRoot(state, root);
  if (targetSession?.sessionId === draggedSessionId && fallbackTargetSession?.sessionId !== draggedSessionId) {
    targetSession = fallbackTargetSession;
  }
  if (!targetSession?.sessionId || targetSession.sessionId === draggedSessionId) return null;
  const side = x < panel.rect.left + panel.rect.width / 2 ? "left" : "right";
  return { side, rect: panel.rect, targetSession };
}

function terminalDropPanels(root) {
  const seen = new Set();
  return Array.from(root.querySelectorAll("[id^='terminal-panel-'], [data-codex-terminal]"))
    .filter((node) => node instanceof HTMLElement)
    .map((node) => ({ node, rect: node.getBoundingClientRect() }))
    .filter(({ node, rect }) => {
      if (seen.has(node.id || node)) return false;
      seen.add(node.id || node);
      return rect.width > 160 && rect.height > 100 && rect.bottom > 0 && rect.right > 0;
    });
}

function pointInRect(x, y, rect) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function createSplitFromDraggedTab(state, draggedSession, drop) {
  const targetSession = drop.targetSession;
  if (!draggedSession?.sessionId || !targetSession?.sessionId || draggedSession.sessionId === targetSession.sessionId) return;
  const left = drop.side === "left" ? draggedSession.sessionId : targetSession.sessionId;
  const right = drop.side === "left" ? targetSession.sessionId : draggedSession.sessionId;
  storeTerminalSnapshot(draggedSession.sessionId);
  storeTerminalSnapshot(targetSession.sessionId);
  const existing = currentSplitPairForRoot(state, state.activeRoot || findTerminalRoot());
  let sessions = [];
  if (existing?.sessions.includes(targetSession.sessionId)) {
    sessions = existing.sessions.filter((sessionId) => sessionId !== draggedSession.sessionId);
    const targetIndex = sessions.indexOf(targetSession.sessionId);
    sessions.splice(drop.side === "left" ? targetIndex : targetIndex + 1, 0, draggedSession.sessionId);
  } else {
    sessions = [left, right];
  }
  sessions = sessions.slice(0, MAX_SPLIT_SESSIONS);
  writeSplitPair({
    conversationId: draggedSession.conversationId || targetSession.conversationId || null,
    anchor: existing?.anchor || targetSession.sessionId,
    left: sessions[0],
    right: sessions[1],
    sessions,
    existingSessions: existing?.sessions || sessions,
    ratio: existing?.ratio || 0.5,
    createdAt: Date.now(),
  });
  state.activeTab = findTerminalTabBySessionId(state.activeRoot || findTerminalRoot(), targetSession.sessionId) || state.activeTab;
  triggerTerminalRerender(state, targetSession.sessionId);
  window.dispatchEvent(new Event("resize"));
  apply(state);
}

function splitDividerFromEventTarget(target) {
  return target instanceof Element ? target.closest(".codexpp-terminal-split-divider") : null;
}

function beginSplitResize(state, event) {
  const root = state.activeRoot || findTerminalRoot();
  const rect = root?.getBoundingClientRect();
  if (!root || !rect || rect.width < 160) return;
  state.splitDrag = { root, rect };
  document.documentElement.setAttribute(SPLIT_DRAGGING_ATTR, "true");
  event.preventDefault();
  event.stopPropagation();
  updateSplitResize(state, event);
}

function updateSplitResize(state, event) {
  if (!state.splitDrag) return;
  const { root, rect } = state.splitDrag;
  const ratio = Math.max(0.2, Math.min(0.8, (event.clientX - rect.left) / rect.width));
  const pair = readSplitPair();
  if (!pair) return;
  pair.ratio = ratio;
  writeSplitPair(pair);
  applySplitRatio(root, ratio);
  window.dispatchEvent(new Event("resize"));
}

function endSplitResize(state) {
  if (!state.splitDrag) return;
  state.splitDrag = null;
  document.documentElement.removeAttribute(SPLIT_DRAGGING_ATTR);
  window.dispatchEvent(new Event("resize"));
}

function storeTerminalSnapshot(sessionId) {
  if (!sessionId) return;
  try {
    localStorage.removeItem(`${TERMINAL_SNAPSHOT_KEY_PREFIX}${sessionId}`);
  } catch {
    // Best effort only; Codex's internal terminal buffer is the primary source.
  }
}

function applySplitRatio(root, ratio) {
  if (!(root instanceof HTMLElement)) return;
  const value = `${(ratio * 100).toFixed(2)}%`;
  root.style.setProperty("--codexpp-terminal-split-left", value);
  root.querySelectorAll(".codexpp-terminal-split-view").forEach((node) => {
    if (node instanceof HTMLElement) node.style.setProperty("--codexpp-terminal-split-left", value);
  });
}

function triggerTerminalRerender(state, preferredSessionId) {
  window.dispatchEvent(new Event("codexpp:better-terminal:split-change"));
  window.dispatchEvent(new Event("resize"));
  if (preferredSessionId) {
    window.setTimeout(() => focusTerminalInputForSession(state.activeRoot || findTerminalRoot(), preferredSessionId), 80);
  }
}

function activateTerminalTabElement(tab) {
  if (invokeTerminalTabActivate(tab)) return;
  tab.dispatchEvent(new MouseEvent("mousedown", {
    bubbles: true,
    cancelable: true,
    composed: true,
    button: 0,
    buttons: 1,
  }));
  tab.dispatchEvent(new MouseEvent("mouseup", {
    bubbles: true,
    cancelable: true,
    composed: true,
    button: 0,
    buttons: 0,
  }));
  tab.dispatchEvent(new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    composed: true,
    button: 0,
    buttons: 0,
  }));
}

function invokeTerminalTabClose(tab) {
  let fiber = reactFiberFromNode(tab);
  const seen = new Set();
  for (let depth = 0; fiber && depth < 24 && !seen.has(fiber); depth += 1) {
    seen.add(fiber);
    const close =
      fiber.memoizedProps?.onClose ||
      fiber.pendingProps?.onClose ||
      fiber.memoizedProps?.tab?.onClose ||
      fiber.pendingProps?.tab?.onClose;
    if (typeof close === "function") {
      close({
        button: 0,
        preventDefault() {},
        stopPropagation() {},
      });
      return true;
    }
    fiber = fiber.return;
  }
  return false;
}

function invokeTerminalTabActivate(tab) {
  let fiber = reactFiberFromNode(tab);
  const seen = new Set();
  for (let depth = 0; fiber && depth < 24 && !seen.has(fiber); depth += 1) {
    seen.add(fiber);
    const activate =
      fiber.memoizedProps?.onActivate ||
      fiber.pendingProps?.onActivate ||
      fiber.memoizedProps?.onMouseDown ||
      fiber.pendingProps?.onMouseDown ||
      fiber.memoizedProps?.tab?.onActivate ||
      fiber.pendingProps?.tab?.onActivate;
    if (typeof activate === "function") {
      activate({
        button: 0,
        buttons: 1,
        preventDefault() {},
        stopPropagation() {},
      });
      return true;
    }
    fiber = fiber.return;
  }
  return false;
}

function findTerminalTabBySessionId(root, sessionId) {
  if (!root || !sessionId) return null;
  const candidates = root.querySelectorAll("[role='tab'], button, [role='button']");
  for (const node of candidates) {
    const session = terminalSessionFromNode(globalThis.__codexppBetterTerminalState, node);
    if (session?.sessionId === sessionId) return terminalTabActivationTarget(node);
  }
  return null;
}

function terminalCloseControlForSession(root, sessionId) {
  const marker = terminalTabElementsForSession(root || document, sessionId)[0];
  if (!(marker instanceof HTMLElement)) return null;
  const controls = marker.querySelectorAll("button, [role='button'], [aria-label], [title]");
  for (const control of controls) {
    if (!(control instanceof HTMLElement)) continue;
    const label = compactText(`${control.textContent || ""} ${control.getAttribute("aria-label") || ""} ${control.getAttribute("title") || ""}`);
    if (/\b(close|dismiss|remove)\b/i.test(label)) return control;
  }
  return null;
}

function terminalTabActivationTarget(node) {
  if (!(node instanceof HTMLElement)) return node;
  return node.querySelector("button[role='tab'], button") || node;
}

async function openTerminalPopoutWindow(state) {
  const title = activeTabTitle(state);
  const bounds = centeredBounds(940, 660);
  try {
    await state.api.ipc.invoke("open-terminal-window-focused-message", { title, bounds });
    return;
  } catch (error) {
    state.api.log.warn("[better-terminal] focused terminal popout failed", String(error));
  }
  if (await openTerminalPopoutViaRawIpc(state, title, bounds)) return;

  const conversationId = findConversationId(state) || (await findConversationIdViaPageWorld(state));
  if (!conversationId) {
    state.api.log.warn("[better-terminal] no conversation id for terminal popout");
    return;
  }

  try {
    await state.api.ipc.invoke("open-terminal-window", {
      conversationId,
      hostId: currentHostId(),
      title,
      bounds,
    });
  } catch (error) {
    state.api.log.warn("[better-terminal] native terminal popout failed", String(error));
  }
}

async function openTerminalPopoutViaRawIpc(state, title, bounds) {
  let electron;
  try {
    electron = require("electron");
  } catch {
    return false;
  }
  try {
    await electron.ipcRenderer.invoke(RAW_OPEN_CHANNEL, { title, bounds, hostId: currentHostId() });
    return true;
  } catch (error) {
    state.api.log.warn("[better-terminal] raw terminal popout failed", String(error));
    return false;
  }
}

function pageWorldConversationIdExpression() {
  return `(() => {
    const metadata = ${pageWorldTerminalMetadataExpression()};
    return metadata?.conversationId ?? null;
  })();`;
}

function pageWorldTerminalMetadataExpression() {
  return `(() => {
    const isConversationId = (value) =>
      typeof value === "string" && value.length > 0 && !value.startsWith("home:");
    const fromProps = (props) => {
      if (!props || typeof props !== "object") return null;
      return isConversationId(props.conversationId) ? props.conversationId : null;
    };
    const fiberForNode = (node) => {
      if (!node) return null;
      for (const key of Object.keys(node)) {
        if (key.startsWith("__reactFiber") || key.startsWith("__reactInternalInstance")) return node[key];
      }
      return null;
    };
    const fromFiber = (fiber) => {
      const seen = new Set();
      let current = fiber;
      for (let depth = 0; current && depth < 120 && !seen.has(current); depth += 1) {
        seen.add(current);
        const id = fromProps(current.memoizedProps) || fromProps(current.pendingProps);
        if (id) return id;
        current = current.return;
      }
      return null;
    };
    const seeds = [
      document.querySelector("[data-codex-terminal]"),
      document.querySelector(".xterm"),
      document.querySelector("[id^='terminal-panel-']"),
      document.querySelector("[data-tab-id^='terminal:']"),
    ].filter(Boolean);
    for (const seed of seeds) {
      let node = seed;
      for (let depth = 0; node && depth < 12; depth += 1, node = node.parentElement) {
        const conversationId = fromFiber(fiberForNode(node));
        if (conversationId) {
          let hostId = null;
          try {
            hostId = new URL(window.location.href).searchParams.get("hostId");
          } catch {}
          return { conversationId, hostId: hostId || "local" };
        }
      }
    }
    return null;
  })();`;
}

function conversationRoute(conversationId) {
  return `/local/${encodeURIComponent(conversationId)}`;
}

function currentHostId() {
  try {
    return new URL(window.location.href).searchParams.get("hostId") || "local";
  } catch {
    return "local";
  }
}

function activateTerminalWindowMode(state, payload) {
  state.terminalWindowMode = true;
  state.terminalWindowConversationId = payload?.conversationId || null;
  document.title = payload?.title || "Terminal";
  document.documentElement.setAttribute(TERMINAL_WINDOW_ATTR, "true");
  state.terminalWindowAttempts = 0;
  if (state.terminalWindowTimer) window.clearInterval(state.terminalWindowTimer);
  state.terminalWindowTimer = window.setInterval(() => ensureTerminalWindowOpen(state), 250);
  ensureTerminalWindowOpen(state);
}

function ensureTerminalWindowOpen(state) {
  state.terminalWindowAttempts += 1;
  const root = findTerminalRoot();
  if (root?.querySelector("[data-codex-terminal], .xterm")) {
    applyTerminalWindowMode(state);
    if (state.terminalWindowAttempts > 3 && state.terminalWindowTimer) {
      window.clearInterval(state.terminalWindowTimer);
      state.terminalWindowTimer = null;
    }
    return;
  }

  const toggle = Array.from(document.querySelectorAll("button, [role='button']"))
    .find((node) => /\btoggle terminal\b/i.test(`${node.textContent || ""} ${node.getAttribute("aria-label") || ""} ${node.getAttribute("title") || ""}`));
  if (toggle instanceof HTMLElement) toggle.click();
  else dispatchMetaKey("j", "KeyJ", document.body);

  if (state.terminalWindowAttempts > 40 && state.terminalWindowTimer) {
    window.clearInterval(state.terminalWindowTimer);
    state.terminalWindowTimer = null;
  }
}

function applyTerminalWindowMode(state) {
  document.documentElement.setAttribute(TERMINAL_WINDOW_ATTR, "true");
  const terminal = document.querySelector("[data-codex-terminal]");
  if (terminal instanceof HTMLElement) {
    terminal.removeAttribute("data-codex-terminal-window-hidden");
    terminal.querySelector("textarea[aria-label='Terminal input'], .xterm-helper-textarea")?.focus();
  }
  requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
}

function setActiveTabTitle(state) {
  const root = state.activeRoot || findTerminalRoot();
  const tab = state.activeTab || (root ? activeTerminalTab(root) : null);
  if (!tab) return;
  const keys = terminalTabKeys(tab, 0);
  const current = keys.map((key) => state.titleAliases[key]).find(Boolean) || compactText(tab.textContent || "");
  for (const [aliasKey, aliasTitle] of Object.entries(state.titleAliases)) {
    if (aliasTitle === current && !keys.includes(aliasKey)) keys.push(aliasKey);
  }
  openRenameDialog(state, { keys, current });
}

function openRenameDialog(state, { keys, current }) {
  closeRenameDialog(state);

  const backdrop = el("div");
  backdrop.setAttribute(RENAME_DIALOG_ATTR, "backdrop");
  backdrop.addEventListener("pointerdown", (event) => {
    if (event.target === backdrop) closeRenameDialog(state);
  });

  const dialog = el("div");
  dialog.setAttribute(RENAME_DIALOG_ATTR, "dialog");
  dialog.className = "codex-dialog left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 outline-none fixed bg-token-dropdown-background text-token-foreground ring-token-border max-w-[92vw] rounded-3xl ring-[0.5px] ring-token-border shadow-2xl";
  dialog.style.width = "min(420px, 92vw)";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "codexpp-terminal-rename-title");

  const form = el("form");
  form.setAttribute(RENAME_DIALOG_ATTR, "form");
  form.className = "flex flex-col gap-0 px-5 py-5 text-base leading-normal tracking-normal";

  const header = el("div", "flex w-full flex-col pt-3 first:pt-0");
  const headerContent = el("div", "flex flex-col items-start gap-3");
  const labelBlock = el("div", "flex min-w-0 flex-1 flex-col gap-1 self-stretch");
  const heading = el("div", "heading-dialog min-w-0 font-semibold");
  heading.id = "codexpp-terminal-rename-title";
  heading.setAttribute(RENAME_DIALOG_ATTR, "heading");
  heading.textContent = "Rename terminal tab";
  labelBlock.append(heading);
  headerContent.append(labelBlock);
  header.append(headerContent);

  const inputSection = el("div", "flex w-full flex-col pt-3 first:pt-0");
  const input = el("input");
  input.setAttribute(RENAME_DIALOG_ATTR, "input");
  input.className = "rounded-xl border border-token-border px-3 py-2 text-base text-token-input-foreground shadow-sm outline-none";
  input.setAttribute("aria-label", "Terminal tab title");
  input.setAttribute("placeholder", "Terminal tab title");
  input.value = current;
  inputSection.append(input);

  const footerSection = el("div", "flex w-full flex-col pt-3 first:pt-0");
  const footer = el("div", "flex w-full items-center justify-end gap-3");
  footer.setAttribute(RENAME_DIALOG_ATTR, "footer");
  const cancel = el("button");
  cancel.type = "button";
  cancel.setAttribute(RENAME_DIALOG_ATTR, "button");
  cancel.className = "border-token-border user-select-none no-drag cursor-interaction flex items-center gap-1 border whitespace-nowrap focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 rounded-lg border-token-border text-token-text-secondary enabled:hover:bg-token-button-secondary-hover-background px-4 py-1.5 text-sm";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => closeRenameDialog(state));
  const save = el("button");
  save.type = "submit";
  save.setAttribute(RENAME_DIALOG_ATTR, "submit");
  save.className = "border-token-border user-select-none no-drag cursor-interaction flex items-center gap-1 border whitespace-nowrap focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 rounded-lg bg-token-foreground enabled:hover:opacity-90 text-token-bg-primary px-4 py-1.5 text-sm";
  save.style.backgroundColor = "var(--color-token-foreground, CanvasText)";
  save.style.color = "var(--color-token-bg-primary, Canvas)";
  save.textContent = "Save";
  footer.append(cancel, save);
  footerSection.append(footer);

  const close = el("button");
  close.type = "button";
  close.setAttribute(RENAME_DIALOG_ATTR, "close");
  close.setAttribute("aria-label", "Close");
  close.className = "no-drag absolute top-4 right-4 cursor-interaction rounded p-1 leading-none text-token-foreground/80 hover:bg-token-toolbar-hover-background focus:ring-1 focus:ring-token-focus-border focus:outline-none";
  close.innerHTML = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.636 5.636a.9.9 0 0 1 1.273 0L10 8.727l3.091-3.091a.9.9 0 1 1 1.273 1.273L11.273 10l3.091 3.091a.9.9 0 0 1-1.273 1.273L10 11.273l-3.091 3.091a.9.9 0 1 1-1.273-1.273L8.727 10 5.636 6.909a.9.9 0 0 1 0-1.273Z" fill="currentColor"/></svg>';
  close.addEventListener("click", () => closeRenameDialog(state));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    saveTerminalTabTitle(state, keys, input.value);
  });

  form.append(header, inputSection, footerSection);
  dialog.append(form, close);
  backdrop.append(dialog);
  document.body.appendChild(backdrop);
  state.renameDialog = backdrop;

  requestAnimationFrame(() => {
    input.focus();
    input.select();
  });
}

function saveTerminalTabTitle(state, keys, next) {
  const [primaryKey] = keys;
  const title = next.trim();
  keys.forEach((key) => {
    delete state.titleAliases[key];
  });
  if (title && primaryKey) state.titleAliases[primaryKey] = title;
  state.api.storage.set("title-aliases", state.titleAliases);
  closeRenameDialog(state);
  apply(state);
}

function closeRenameDialog(state) {
  state.renameDialog?.remove();
  state.renameDialog = null;
}

function applyTabTitles(state, root) {
  const tabs = findTerminalTabs(root);
  tabs.forEach((tab, index) => {
    const key = terminalTabKey(tab, index);
    tab.dataset[camel(TAB_KEY_ATTR)] = key;
    const keys = terminalTabKeys(tab, index);
    const alias = keys.map((key) => state.titleAliases[key]).find(Boolean);
    const visibleTitle = compactText(tab.textContent || "");
    if (!alias && key?.startsWith("session:") && visibleTitle && !tab.hasAttribute(TITLE_ATTR) && !state.defaultTitles[key]) {
      state.defaultTitles[key] = visibleTitle;
      state.api.storage.set("default-titles", state.defaultTitles);
    }
    const stableTitle = alias || keys.map((key) => state.defaultTitles[key]).find(Boolean);
    if (stableTitle && stableTitle !== visibleTitle) {
      if (!tab.dataset[camel(ORIGINAL_TEXT_ATTR)]) {
        tab.dataset[camel(ORIGINAL_TEXT_ATTR)] = visibleTitle;
      }
      setElementLabel(tab, stableTitle);
      tab.setAttribute(TITLE_ATTR, stableTitle);
      return;
    }
    if (!alias) {
      if (tab.hasAttribute(TITLE_ATTR)) {
        const original = tab.dataset[camel(ORIGINAL_TEXT_ATTR)];
        const fallback = keys.map((key) => state.defaultTitles[key]).find(Boolean);
        if (fallback) setElementLabel(tab, fallback);
        else if (original) setElementLabel(tab, original);
        tab.removeAttribute(TITLE_ATTR);
        delete tab.dataset[camel(ORIGINAL_TEXT_ATTR)];
      }
      return;
    }
    if (!tab.dataset[camel(ORIGINAL_TEXT_ATTR)]) {
      tab.dataset[camel(ORIGINAL_TEXT_ATTR)] = compactText(tab.textContent || "");
    }
    setElementLabel(tab, alias);
    tab.setAttribute(TITLE_ATTR, alias);
  });
}

function applySplitState(state, root) {
  const splitPair = currentSplitPairForRoot(state, root);
  document.querySelectorAll(`[${SPLIT_ACTIVE_ATTR}]`).forEach((node) => {
    if (node !== root) node.removeAttribute(SPLIT_ACTIVE_ATTR);
  });
  clearSplitTabPresentation(root);

  const activeSession = activeTerminalSessionInRoot(state, root);
  const isActiveSplit = Boolean(
    splitPair &&
      activeSession?.sessionId &&
      (
        activeSession.sessionId === splitPair.left ||
        activeSession.sessionId === splitPair.right ||
        activeSession.sessionId === splitPair.anchor ||
        splitPair.sessions.includes(activeSession.sessionId)
      ),
  );
  root.toggleAttribute(SPLIT_ACTIVE_ATTR, isActiveSplit);
  if (isActiveSplit) applySplitRatio(root, splitPair.ratio);
  else root.style.removeProperty("--codexpp-terminal-split-left");

  if (!splitPair) return;

  const markersBySession = new Map();
  const tabs = findTerminalTabs(root);
  tabs.forEach((tab) => {
    const marker = terminalTabMarker(tab);
    if (!(marker instanceof HTMLElement) || markersBySession.size > 64) return;
    const session = terminalSessionFromNode(state, marker) || terminalSessionFromNode(state, tab);
    if (session?.sessionId && !markersBySession.has(session.sessionId)) {
      markersBySession.set(session.sessionId, marker);
    }
  });

  const markers = splitPair.sessions
    .map((sessionId) => markersBySession.get(sessionId))
    .filter((marker) => marker instanceof HTMLElement);
  const leftMarker = markersBySession.get(splitPair.left);
  const anchorMarker = splitPair.anchor ? markersBySession.get(splitPair.anchor) : null;
  const primaryMarker =
    anchorMarker instanceof HTMLElement
      ? anchorMarker
      : leftMarker instanceof HTMLElement
        ? leftMarker
        : markers[0] instanceof HTMLElement
          ? markers[0]
        : null;
  if (!(primaryMarker instanceof HTMLElement)) return;
  applyCombinedSplitTab(root, splitPair, primaryMarker, markers);
}

function activeTerminalSessionInRoot(state, root) {
  const tabSession = terminalSessionFromNode(state, activeTerminalTab(root));
  if (tabSession?.sessionId) return tabSession;
  return terminalSessionFromNode(
    state,
    root.querySelector("[data-codex-terminal], [id^='terminal-panel-'], .xterm"),
  );
}

function clearSplitTabPresentation(root = document) {
  root.querySelectorAll(`[${SPLIT_TAB_ATTR}]`).forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const original = node.dataset[camel(SPLIT_ORIGINAL_TEXT_ATTR)];
    if (original && node.getAttribute(SPLIT_TAB_ATTR) === "primary") {
      setElementLabel(terminalTabActivationTarget(node), original);
    }
    node.removeAttribute(SPLIT_TAB_ATTR);
    node.removeAttribute("aria-hidden");
    delete node.dataset[camel(SPLIT_ORIGINAL_TEXT_ATTR)];
  });
}

function applyCombinedSplitTab(root, splitPair, primaryMarker, markers) {
  const markerBySession = new Map();
  for (const marker of markers) {
    const session = terminalSessionFromNode(globalThis.__codexppBetterTerminalState, marker);
    if (session?.sessionId) markerBySession.set(session.sessionId, marker);
  }
  const titles = splitPair.sessions.map((sessionId) => {
    const marker = markerBySession.get(sessionId);
    return marker instanceof HTMLElement ? splitTabOriginalTitle(marker) : "Split";
  });
  const combinedTitle = `${splitPair.sessions.length} tabs`;
  const fullTitle = titles.filter(Boolean).join(" / ") || combinedTitle;
  terminalTabElementsForSession(root, terminalSessionFromNode(globalThis.__codexppBetterTerminalState, primaryMarker)?.sessionId || splitPair.anchor || splitPair.left).forEach((node) => {
    node.dataset[camel(SPLIT_ORIGINAL_TEXT_ATTR)] = splitTabOriginalTitle(primaryMarker);
    node.setAttribute(SPLIT_TAB_ATTR, "primary");
    node.setAttribute("title", fullTitle);
    terminalTabActivationTarget(node)?.setAttribute("title", fullTitle);
    node.removeAttribute("aria-hidden");
  });
  for (const sessionId of splitPair.sessions) {
    if (sessionId === (terminalSessionFromNode(globalThis.__codexppBetterTerminalState, primaryMarker)?.sessionId || splitPair.anchor || splitPair.left)) continue;
    const marker = markerBySession.get(sessionId);
    terminalTabElementsForSession(root, sessionId).forEach((node) => {
      node.dataset[camel(SPLIT_ORIGINAL_TEXT_ATTR)] = marker instanceof HTMLElement ? splitTabOriginalTitle(marker) : "Split";
      node.setAttribute(SPLIT_TAB_ATTR, "secondary");
      node.setAttribute("aria-hidden", "true");
    });
  }
  setElementLabel(terminalTabActivationTarget(primaryMarker), combinedTitle);
  primaryMarker.setAttribute("title", fullTitle);
}

function applyRunningTerminalIcons(state, root) {
  const runningSessions = state.runningSessionIds instanceof Set ? state.runningSessionIds : new Set();
  state.runningSessionIds = runningSessions;
  const finishedSessions = state.finishedSessionIds instanceof Set ? state.finishedSessionIds : new Set();
  state.finishedSessionIds = finishedSessions;
  const frozenSessions = frozenTerminalSessionIds(state);
  const previouslyRunning = new Set(runningSessions);
  const knownSessions = new Set();

  findTerminalTabs(root).forEach((tab) => {
    const session = terminalSessionFromNode(state, tab);
    if (session?.sessionId) knownSessions.add(session.sessionId);
  });

  for (const snapshot of readPageTerminalManagerSnapshots(state)) {
    if (!snapshot.sessionId) continue;
    knownSessions.add(snapshot.sessionId);
    if (terminalSnapshotAppearsBusy(snapshot)) {
      runningSessions.add(snapshot.sessionId);
    } else {
      runningSessions.delete(snapshot.sessionId);
    }
  }

  root.querySelectorAll("[data-codex-terminal], [id^='terminal-panel-']").forEach((node) => {
    const session = terminalSessionFromNode(state, node);
    if (!session?.sessionId) return;
    knownSessions.add(session.sessionId);
    if (terminalPanelAppearsBusy(node)) {
      runningSessions.add(session.sessionId);
    } else {
      runningSessions.delete(session.sessionId);
    }
  });
  runningSessions.forEach((sessionId) => {
    if (!knownSessions.has(sessionId)) runningSessions.delete(sessionId);
  });
  finishedSessions.forEach((sessionId) => {
    if (!knownSessions.has(sessionId)) finishedSessions.delete(sessionId);
  });

  runningSessions.forEach((sessionId) => finishedSessions.delete(sessionId));
  const focusedSession = focusedTerminalSession(root, state)?.sessionId || null;
  if (focusedSession) finishedSessions.delete(focusedSession);
  previouslyRunning.forEach((sessionId) => {
    if (
      knownSessions.has(sessionId) &&
      !runningSessions.has(sessionId) &&
      sessionId !== focusedSession
    ) {
      finishedSessions.add(sessionId);
    }
  });

  root.querySelectorAll(`[${RUNNING_TERMINAL_ATTR}]`).forEach((node) => {
    if (node instanceof HTMLElement) node.removeAttribute(RUNNING_TERMINAL_ATTR);
  });
  root.querySelectorAll(`[${FINISHED_TERMINAL_ATTR}]`).forEach((node) => {
    if (node instanceof HTMLElement) node.removeAttribute(FINISHED_TERMINAL_ATTR);
  });
  root.querySelectorAll(`[${FROZEN_TERMINAL_ATTR}]`).forEach((node) => {
    if (node instanceof HTMLElement) node.removeAttribute(FROZEN_TERMINAL_ATTR);
  });
  root.querySelectorAll(`[${RUNNING_TERMINAL_BADGE_ATTR}="true"]`).forEach((node) => {
    if (node instanceof HTMLElement) node.removeAttribute(RUNNING_TERMINAL_BADGE_ATTR);
  });
  root.querySelectorAll(`svg[${FILLED_TERMINAL_ICON_MARK}="true"]`).forEach((svg) => {
    const tab = svg.closest("[data-tab-id^='terminal:']");
    const session = terminalSessionFromNode(state, tab);
    if (
      !session?.sessionId ||
      (
        !runningSessions.has(session.sessionId) &&
        !finishedSessions.has(session.sessionId) &&
        !frozenSessions.has(session.sessionId)
      )
    ) {
      restoreTerminalIcon(svg);
    }
  });

  const splitPair = currentSplitPairForRoot(state, root);
  const splitIsRunning = splitPair?.sessions?.some((sessionId) => runningSessions.has(sessionId));
  const splitIsFinished = !splitIsRunning && splitPair?.sessions?.some((sessionId) => finishedSessions.has(sessionId));
  const splitIsFrozen = splitPair?.sessions?.some((sessionId) => frozenSessions.has(sessionId));
  if (splitIsRunning) {
    root.querySelectorAll(`[data-tab-id^="terminal:"][${SPLIT_TAB_ATTR}="primary"]`).forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      node.setAttribute(RUNNING_TERMINAL_ATTR, "true");
      applyFilledTerminalIcon(node);
    });
  } else if (splitIsFinished) {
    root.querySelectorAll(`[data-tab-id^="terminal:"][${SPLIT_TAB_ATTR}="primary"]`).forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      node.setAttribute(FINISHED_TERMINAL_ATTR, "true");
      applyFilledTerminalIcon(node);
      applyRunningTerminalBadge(node);
    });
  }
  if (splitIsFrozen) {
    root.querySelectorAll(`[data-tab-id^="terminal:"][${SPLIT_TAB_ATTR}="primary"]`).forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      node.setAttribute(FROZEN_TERMINAL_ATTR, "true");
      applyFilledTerminalIcon(node);
    });
  }
  for (const sessionId of runningSessions) {
    terminalTabElementsForSession(root, sessionId).forEach((node) => {
      node.setAttribute(RUNNING_TERMINAL_ATTR, "true");
      applyFilledTerminalIcon(node);
    });
  }
  for (const sessionId of finishedSessions) {
    terminalTabElementsForSession(root, sessionId).forEach((node) => {
      node.setAttribute(FINISHED_TERMINAL_ATTR, "true");
      applyFilledTerminalIcon(node);
      applyRunningTerminalBadge(node);
    });
  }
  for (const sessionId of frozenSessions) {
    terminalTabElementsForSession(root, sessionId).forEach((node) => {
      node.setAttribute(FROZEN_TERMINAL_ATTR, "true");
      applyFilledTerminalIcon(node);
    });
  }
}

function frozenTerminalSessionIds(state) {
  const frozen = Array.isArray(state.memoryWatchdogStatus?.frozen) ? state.memoryWatchdogStatus.frozen : [];
  return new Set(frozen.map((entry) => String(entry?.sessionId || "")).filter(Boolean));
}

function terminalPanelAppearsBusy(panel) {
  if (!(panel instanceof Element)) return false;
  const rows = panel.querySelector(".xterm-rows") || panel.querySelector(".xterm-screen");
  return terminalTextAppearsBusy(rows?.textContent || "");
}

function terminalSnapshotAppearsBusy(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return false;
  const bufferState = terminalTextBusyState(snapshot.buffer || "");
  if (bufferState != null) return bufferState;
  const title = compactText(snapshot.title || "");
  const cwd = compactText(snapshot.cwd || "");
  if (title && title !== cwd && title !== compactBasename(cwd)) return true;
  return false;
}

function terminalTextAppearsBusy(value) {
  return terminalTextBusyState(value) === true;
}

function terminalTextBusyState(value) {
  const text = normalizeTerminalText(value);
  const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean);
  const last = lines.at(-1) || "";
  if (!last) return null;
  if (/%\s*$/.test(last) || /\$\s*$/.test(last) || />\s*$/.test(last)) return false;
  if (/^(bash|zsh|sh|fish|pwsh|powershell)(-\d+\.\d+)?[$%>]\s*$/.test(last)) return false;
  return true;
}

function normalizeTerminalText(value) {
  return stripTerminalControlSequences(`${value || ""}`)
    .replace(/\u00a0/g, " ")
    .replace(/[^\S\n\r]+$/gm, "")
    .replace(/.\x08/g, "")
    .replace(/\r+/g, "\n");
}

function stripTerminalControlSequences(value) {
  return `${value || ""}`
    .replace(/\x1b\][\s\S]*?(?:\x07|\x1b\\)/g, "")
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, "");
}

function compactBasename(value) {
  const text = compactText(value);
  if (!text) return "";
  return text.split(/[\\/]/).filter(Boolean).at(-1) || text;
}

function readPageTerminalManagerSnapshots(state) {
  const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const attr = camel(TERMINAL_MANAGER_SNAPSHOT_ATTR);
  const bridged = parseTerminalManagerSnapshotPayload(document.documentElement.dataset[attr]);
  if (bridged) return bridged;
  const script = document.createElement("script");
  script.textContent = `(() => {
    const manager = globalThis.__codexppTerminalManager;
    const snapshots = [];
    try {
      if (manager?.sessionSnapshots instanceof Map) {
        for (const [sessionId, snapshot] of manager.sessionSnapshots.entries()) {
          snapshots.push({
            sessionId,
            cwd: snapshot?.cwd || "",
            shell: snapshot?.shell || "",
            title: snapshot?.title || "",
            rawShellTitle: snapshot?.rawShellTitle || "",
            buffer: snapshot?.buffer || "",
            truncated: Boolean(snapshot?.truncated),
            attached: Boolean(manager.attachedSessionIds?.has?.(sessionId)),
            pending: Boolean(manager.pendingSessionActions?.has?.(sessionId)),
          });
        }
      }
      document.documentElement.dataset.${attr} = JSON.stringify({ requestId: ${JSON.stringify(requestId)}, snapshots });
    } catch (error) {
      document.documentElement.dataset.${attr} = JSON.stringify({ requestId: ${JSON.stringify(requestId)}, snapshots: [], error: String(error) });
    }
  })();`;
  try {
    document.documentElement.appendChild(script);
    script.remove();
    const raw = document.documentElement.dataset[attr];
    delete document.documentElement.dataset[attr];
    const payload = JSON.parse(raw || "null");
    if (payload?.requestId !== requestId || !Array.isArray(payload.snapshots)) return [];
    return payload.snapshots;
  } catch (error) {
    state.api.log.debug("[better-terminal] terminal manager snapshot probe failed", String(error));
    return [];
  }
}

function parseTerminalManagerSnapshotPayload(raw) {
  if (!raw) return null;
  try {
    const payload = JSON.parse(raw);
    if (!Array.isArray(payload?.snapshots)) return null;
    return payload.snapshots;
  } catch {
    return null;
  }
}

function applyFilledTerminalIcon(node) {
  if (!(node instanceof HTMLElement)) return;
  const target = terminalTabActivationTarget(node);
  const svg = target?.querySelector("span[aria-hidden='true'] svg[viewBox='0 0 20 20']") ||
    target?.querySelector("svg[viewBox='0 0 20 20']");
  if (!(svg instanceof SVGElement) || svg.getAttribute(FILLED_TERMINAL_ICON_MARK) === "true") return;
  svg.setAttribute(TERMINAL_ICON_ORIGINAL_ATTR, svg.innerHTML);
  svg.setAttribute(FILLED_TERMINAL_ICON_MARK, "true");
  svg.setAttribute("fill", "none");
  svg.innerHTML = FILLED_TERMINAL_ICON_INNER;
}

function applyRunningTerminalBadge(node) {
  if (!(node instanceof HTMLElement)) return;
  const target = terminalTabActivationTarget(node);
  const wrapper = Array.from(target?.querySelectorAll("span[aria-hidden='true']") || [])
    .find((candidate) => candidate.querySelector?.("svg[viewBox='0 0 20 20']"));
  if (wrapper instanceof HTMLElement) {
    wrapper.setAttribute(RUNNING_TERMINAL_BADGE_ATTR, "true");
    return;
  }
  const svg = target?.querySelector("svg[viewBox='0 0 20 20']");
  const parent = svg?.parentElement;
  if (parent instanceof HTMLElement) parent.setAttribute(RUNNING_TERMINAL_BADGE_ATTR, "true");
}

function restoreTerminalIcons(root) {
  root.querySelectorAll(`svg[${FILLED_TERMINAL_ICON_MARK}="true"]`).forEach((svg) => {
    restoreTerminalIcon(svg);
  });
  root.querySelectorAll(`[${RUNNING_TERMINAL_BADGE_ATTR}="true"]`).forEach((node) => {
    if (node instanceof HTMLElement) node.removeAttribute(RUNNING_TERMINAL_BADGE_ATTR);
  });
}

function restoreTerminalIcon(svg) {
  if (!(svg instanceof SVGElement)) return;
  const original = svg.getAttribute(TERMINAL_ICON_ORIGINAL_ATTR);
  if (original) svg.innerHTML = original;
  svg.removeAttribute(FILLED_TERMINAL_ICON_MARK);
  svg.removeAttribute(TERMINAL_ICON_ORIGINAL_ATTR);
  svg.setAttribute("fill", "none");
}

function terminalTabElementsForSession(root, sessionId) {
  return Array.from(root.querySelectorAll(`[data-tab-id="terminal:${sessionId}"]`))
    .filter((node) => node instanceof HTMLElement);
}

function splitTabOriginalTitle(marker) {
  return compactText(
    marker.dataset[camel(SPLIT_ORIGINAL_TEXT_ATTR)] ||
      marker.dataset[camel(ORIGINAL_TEXT_ATTR)] ||
      marker.textContent ||
      marker.getAttribute("aria-label") ||
      marker.getAttribute("title") ||
      "Terminal",
  );
}

function terminalTabMarker(node) {
  if (!(node instanceof HTMLElement)) return node;
  return node.closest("[data-tab-id^='terminal:']") || node;
}

function terminalTabVisualNode(node) {
  if (!(node instanceof HTMLElement)) return node;
  return (
    node.closest("[data-tab-id^='terminal:'][role='button']") ||
    node.closest("[data-tab-id^='terminal:'] button[role='tab']") ||
    node.closest("[data-tab-id^='terminal:'] button") ||
    terminalTabMarker(node)
  );
}

function restoreTabTitles() {
  clearSplitTabPresentation(document);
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

function findConversationId(state) {
  const candidates = [
    state.activeRoot,
    state.activeTab,
    document.querySelector("[data-codex-terminal]"),
    document.querySelector(".xterm"),
  ].filter(Boolean);

  for (const node of candidates) {
    const id = findConversationIdFromNode(state, node);
    if (id) return id;
  }
  return null;
}

function findConversationIdFromNode(state, node) {
  if (!node || node.nodeType !== 1) return null;
  let fiber = state.api.react?.getFiber?.(node) || reactFiberFromNode(node);
  const seen = new Set();
  while (fiber && !seen.has(fiber)) {
    seen.add(fiber);
    const id = conversationIdFromProps(fiber.memoizedProps) || conversationIdFromProps(fiber.pendingProps);
    if (id) return id;
    fiber = fiber.return;
  }
  return null;
}

function reactFiberFromNode(node) {
  for (const key of Object.keys(node)) {
    if (key.startsWith("__reactFiber") || key.startsWith("__reactInternalInstance")) return node[key];
  }
  return null;
}

function conversationIdFromProps(props) {
  if (!props || typeof props !== "object") return null;
  const value = props.conversationId;
  return typeof value === "string" && value.length > 0 && !value.startsWith("home:") ? value : null;
}

function activeTerminalSession(state) {
  const root = state.activeRoot || findTerminalRoot();
  if (state.activeSessionId) {
    const overrideStillExists =
      document.getElementById(`terminal-panel-${state.activeSessionId}`) ||
      terminalTabElementsForSession(root || document, state.activeSessionId)[0];
    if (overrideStillExists) {
      return {
        sessionId: state.activeSessionId,
        conversationId: state.activeConversationId || terminalConversationId(root, state),
      };
    }
    clearActiveSessionOverride(state);
  }
  const tab = state.activeTab || (root ? activeTerminalTab(root) : null);
  const fromTab = terminalSessionFromNode(state, tab);
  if (fromTab?.sessionId) {
    return {
      sessionId: fromTab.sessionId,
      conversationId: fromTab.conversationId || terminalConversationId(root, state),
    };
  }

  const activePanel = root?.querySelector("[data-codex-terminal], [id^='terminal-panel-'], .xterm");
  const fromPanel = terminalSessionFromNode(state, activePanel);
  if (fromPanel?.sessionId) return fromPanel;
  return null;
}

function clearActiveSessionOverride(state) {
  state.activeSessionId = null;
  state.activeConversationId = null;
}

function findTerminalSessions(root) {
  const sessions = [];
  const seen = new Set();
  const candidates = [
    ...(root ? Array.from(root.querySelectorAll("[data-codex-terminal], [id^='terminal-panel-'], [role='tab'], button")) : []),
    ...Array.from(document.querySelectorAll("[data-codex-terminal], [id^='terminal-panel-'], [data-tab-id^='terminal:']")),
  ];
  for (const node of candidates) {
    const session = terminalSessionFromNode(globalThis.__codexppBetterTerminalState, node);
    if (!session?.sessionId || seen.has(session.sessionId)) continue;
    seen.add(session.sessionId);
    sessions.push(session);
  }
  return sessions;
}

function terminalConversationId(root, state) {
  const panel = root?.querySelector("[data-codex-terminal], [id^='terminal-panel-'], .xterm");
  return terminalSessionFromNode(state, panel)?.conversationId || findTerminalSessions(root)[0]?.conversationId || null;
}

function terminalSessionFromNode(state, node) {
  if (!node || node.nodeType !== 1) return null;
  const fromDomId = terminalSessionIdFromString(
    node.id ||
      node.getAttribute?.("id") ||
      node.getAttribute?.("data-tab-id") ||
      node.closest?.("[data-tab-id]")?.getAttribute("data-tab-id") ||
      node.dataset?.tabId ||
      "",
  );
  let fiber = state?.api?.react?.getFiber?.(node) || reactFiberFromNode(node);
  const seen = new Set();
  let sessionId = fromDomId;
  let conversationId = null;
  while (fiber && !seen.has(fiber)) {
    seen.add(fiber);
    const fromMemo = terminalSessionFromProps(fiber.memoizedProps);
    const fromPending = terminalSessionFromProps(fiber.pendingProps);
    sessionId ||= fromMemo.sessionId || fromPending.sessionId;
    conversationId ||= fromMemo.conversationId || fromPending.conversationId;
    if (sessionId && conversationId) break;
    fiber = fiber.return;
  }
  return sessionId ? { sessionId, conversationId } : null;
}

function terminalSessionFromProps(props) {
  if (!props || typeof props !== "object") return {};
  return {
    sessionId:
      typeof props.sessionId === "string"
        ? props.sessionId
        : terminalSessionIdFromString(typeof props.id === "string" ? props.id : ""),
    conversationId:
      typeof props.conversationId === "string" && props.conversationId.length > 0
        ? props.conversationId
        : null,
  };
}

function terminalSessionIdFromString(value) {
  const match = /^terminal(?::|-panel-)(.+)$/.exec(value);
  return match?.[1] || null;
}

function makeTerminalSessionId() {
  if (typeof crypto?.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function waitForNewTerminalSession(state, before, conversationId) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const tick = () => {
      const root = findTerminalRoot();
      const session = findTerminalSessions(root)
        .find((candidate) =>
          !before.has(candidate.sessionId) &&
          (!conversationId || !candidate.conversationId || candidate.conversationId === conversationId),
        );
      if (session) {
        resolve(session);
        return;
      }
      if (Date.now() - startedAt > 2500) {
        resolve(null);
        return;
      }
      window.setTimeout(tick, 50);
    };
    tick();
  });
}

function waitForTerminalSessionReady(sessionId, timeoutMs) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const tick = () => {
      const panel = document.getElementById(`terminal-panel-${sessionId}`);
      const xterm = panel?.querySelector(".xterm");
      const rows = panel?.querySelector(".xterm-rows");
      const hasText = Boolean(compactText(rows?.textContent || ""));
      if (xterm && (hasText || Date.now() - startedAt > Math.min(timeoutMs, 1800))) {
        resolve(Boolean(hasText));
        return;
      }
      if (Date.now() - startedAt > timeoutMs) {
        resolve(false);
        return;
      }
      window.setTimeout(tick, 50);
    };
    tick();
  });
}

function findConversationIdViaPageWorld(state) {
  return new Promise((resolve) => {
    const requestId = `bt-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const dataAttr = "codexppBetterTerminalConversationId";
    const requestAttr = "codexppBetterTerminalConversationRequest";
    let settled = false;
    let timeout = null;
    let poll = null;

    const cleanup = (value) => {
      if (settled) return;
      settled = true;
      if (timeout) window.clearTimeout(timeout);
      if (poll) window.clearInterval(poll);
      if (document.documentElement.dataset[requestAttr] === requestId) {
        delete document.documentElement.dataset[requestAttr];
        delete document.documentElement.dataset[dataAttr];
      }
      resolve(value || null);
    };

    document.documentElement.dataset[requestAttr] = requestId;
    poll = window.setInterval(() => {
      if (document.documentElement.dataset[requestAttr] !== requestId) return;
      const value = document.documentElement.dataset[dataAttr];
      if (value) cleanup(value);
    }, 20);
    timeout = window.setTimeout(() => cleanup(null), 350);

    const script = document.createElement("script");
    script.textContent = `(() => {
      const requestId = ${JSON.stringify(requestId)};
      const dataAttr = ${JSON.stringify(dataAttr)};
      const requestAttr = ${JSON.stringify(requestAttr)};
      const isConversationId = (value) =>
        typeof value === "string" && value.length > 0 && !value.startsWith("home:");
      const fromProps = (props) => {
        if (!props || typeof props !== "object") return null;
        return isConversationId(props.conversationId) ? props.conversationId : null;
      };
      const fiberForNode = (node) => {
        if (!node) return null;
        for (const key of Object.keys(node)) {
          if (key.startsWith("__reactFiber") || key.startsWith("__reactInternalInstance")) return node[key];
        }
        return null;
      };
      const fromFiber = (fiber) => {
        const seen = new Set();
        let current = fiber;
        for (let depth = 0; current && depth < 120 && !seen.has(current); depth += 1) {
          seen.add(current);
          const id = fromProps(current.memoizedProps) || fromProps(current.pendingProps);
          if (id) return id;
          current = current.return;
        }
        return null;
      };
      const seeds = [
        document.querySelector("[data-codex-terminal]"),
        document.querySelector(".xterm"),
        document.querySelector("[id^='terminal-panel-']"),
        document.querySelector("[data-tab-id^='terminal:']"),
      ].filter(Boolean);
      let conversationId = null;
      for (const seed of seeds) {
        let node = seed;
        for (let depth = 0; node && depth < 12 && !conversationId; depth += 1, node = node.parentElement) {
          conversationId = fromFiber(fiberForNode(node));
        }
        if (conversationId) break;
      }
      if (document.documentElement.dataset[requestAttr] === requestId && conversationId) {
        document.documentElement.dataset[dataAttr] = conversationId;
      }
    })();`;

    try {
      document.documentElement.appendChild(script);
      script.remove();
    } catch (error) {
      state.api.log.warn("[better-terminal] page-world conversation id probe failed", String(error));
      cleanup(null);
    }
  });
}

function findTerminalTabFromEvent(root, event) {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  for (const node of path) {
    if (!(node instanceof HTMLElement) || !root.contains(node)) continue;
    if (isTerminalTabCloseControl(node)) return null;
    if (isTerminalTabCandidate(node)) return node;
  }
  return null;
}

function findTerminalPaneFromEvent(root, event) {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  for (const node of path) {
    if (!(node instanceof HTMLElement) || !root.contains(node)) continue;
    const pane = node.closest?.(".codexpp-terminal-split-pane, [data-codex-terminal], [id^='terminal-panel-'], .xterm");
    if (!(pane instanceof HTMLElement) || !root.contains(pane)) continue;
    if (!pane.matches(".codexpp-terminal-split-pane, [data-codex-terminal], [id^='terminal-panel-'], .xterm")) continue;
    return pane.querySelector?.("[data-codex-terminal], [id^='terminal-panel-'], .xterm") || pane;
  }
  return null;
}

function findTerminalTabs(root) {
  return Array.from(root.querySelectorAll("button, [role='tab'], [role='button']"))
    .filter((node) => node instanceof HTMLElement)
    .filter(isTerminalTabCandidate)
    .slice(0, 48);
}

function isTerminalTabCandidate(node) {
  const text = compactText(node.textContent || node.getAttribute("aria-label") || node.getAttribute("title") || "");
  if (!text) return false;
  if (/\b(new terminal|close|split|pop out|autoscroll|toggle terminal|restore terminal)\b/i.test(text)) return false;
  const rect = node.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 12 || rect.height > 64) return false;
  const nearTerminal = Boolean(node.closest("[role='tablist']")) || /\bterminal\b/i.test(text) || /\$\s*$|%$|zsh|bash|node|npm|pnpm|echo/i.test(text);
  return nearTerminal;
}

function isTerminalTabCloseControl(node) {
  if (!(node instanceof Element)) return false;
  const control = node.closest("button, [role='button'], [aria-label], [title]");
  if (!(control instanceof HTMLElement)) return false;
  const label = compactText(`${control.textContent || ""} ${control.getAttribute("aria-label") || ""} ${control.getAttribute("title") || ""}`);
  if (!/\b(close|dismiss|remove)\b/i.test(label)) return false;
  return Boolean(control.closest("[data-tab-id^='terminal:']"));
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
  return terminalTabKeys(tab, index)[0];
}

function terminalTabKeys(tab, index) {
  const keys = [];
  const session = terminalSessionFromNode(globalThis.__codexppBetterTerminalState, tab);
  if (session?.sessionId) keys.push(`session:${session.sessionId}`);
  const tabId = tab.closest?.("[data-tab-id]")?.getAttribute("data-tab-id") || tab.getAttribute?.("data-tab-id");
  if (tabId) keys.push(tabId);
  const storedKey = tab.dataset?.[camel(TAB_KEY_ATTR)];
  if (storedKey) keys.push(storedKey);
  const text = compactText(tab.dataset[camel(ORIGINAL_TEXT_ATTR)] || tab.textContent || tab.getAttribute("aria-label") || "");
  keys.push(`${index}:${text || "terminal"}`);
  return Array.from(new Set(keys.filter(Boolean)));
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
    description: "Adds a terminal-tab context menu for live terminal actions, titles, and autoscroll.",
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
    settingsRow(
      "Terminal memory watchdog",
      "Freeze terminal process trees that exceed the configured system-memory limit.",
      nativeSwitch("Enable terminal memory watchdog", state.memoryWatchdogEnabled, (next) => {
        state.memoryWatchdogEnabled = next;
        state.api.storage.set("memory-watchdog-enabled", next);
        syncMemoryWatchdogSettingsToMain(state);
      }),
    ),
    settingsRow(
      "Freeze threshold",
      "Percentage of system RAM a terminal process tree can use before it is stopped.",
      nativeNumberInput("Terminal memory freeze threshold", state.memoryWatchdogThresholdPercent, (next) => {
        state.memoryWatchdogThresholdPercent = clampMemoryThreshold(next);
        state.api.storage.set("memory-watchdog-threshold-percent", state.memoryWatchdogThresholdPercent);
        syncMemoryWatchdogSettingsToMain(state);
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
    knob.dataset.state = button.dataset.state;
    track.className =
      "relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ease-out h-5 w-8 " +
      (value ? "bg-token-charts-blue" : "bg-token-foreground/10");
    knob.className =
      "rounded-full border border-[color:var(--gray-0)] bg-[color:var(--gray-0)] shadow-sm transition-transform duration-200 ease-out data-[state=unchecked]:translate-x-0 h-4 w-4 data-[state=unchecked]:translate-x-[2px] data-[state=checked]:translate-x-[14px]";
  };
  set(Boolean(initial));
  button.addEventListener("click", () => {
    const next = button.getAttribute("aria-checked") !== "true";
    set(next);
    onChange(next);
  });
  return button;
}

function nativeNumberInput(label, initial, onChange) {
  const wrapper = el("div", "flex items-center gap-2");
  const input = document.createElement("input");
  input.type = "number";
  input.min = "1";
  input.max = "95";
  input.step = "1";
  input.value = String(clampMemoryThreshold(initial));
  input.setAttribute("aria-label", label);
  input.className = "w-20 rounded-xl border border-token-border bg-token-main-surface-primary px-3 py-2 text-right text-sm text-token-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-token-focus-border";
  const suffix = el("span", "text-token-text-secondary text-sm");
  suffix.textContent = "%";
  input.addEventListener("change", () => {
    input.value = String(clampMemoryThreshold(input.value));
    onChange(Number(input.value));
  });
  wrapper.append(input, suffix);
  return wrapper;
}

function syncMemoryWatchdogSettingsToMain(state) {
  state.api.ipc.invoke?.(TERMINAL_MEMORY_WATCHDOG_CHANNEL, {
    action: "settings",
    enabled: Boolean(state.memoryWatchdogEnabled),
    thresholdPercent: clampMemoryThreshold(state.memoryWatchdogThresholdPercent),
  }).then((status) => {
    state.memoryWatchdogStatus = status || null;
    apply(state);
  }).catch((error) => {
    state.api.log.debug("[better-terminal] memory watchdog settings sync failed", String(error));
  });
}

function refreshMemoryWatchdogStatus(state) {
  state.api.ipc.invoke?.(TERMINAL_MEMORY_WATCHDOG_CHANNEL, { action: "status" }).then((status) => {
    state.memoryWatchdogStatus = status || null;
    apply(state);
  }).catch(() => {});
}

function runMemoryWatchdogAction(state, action, sessionId) {
  if (!sessionId) return;
  state.api.ipc.invoke?.(TERMINAL_MEMORY_WATCHDOG_CHANNEL, { action, sessionId }).then((status) => {
    state.memoryWatchdogStatus = status || null;
    apply(state);
  }).catch((error) => {
    state.api.log.warn("[better-terminal] terminal memory watchdog action failed", String(error));
  });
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

function readNumber(api, key, fallback) {
  const value = Number(api.storage.get(key, fallback));
  return Number.isFinite(value) ? value : fallback;
}

function readJson(api, key, fallback) {
  const value = api.storage.get(key, fallback);
  return value && typeof value === "object" ? value : fallback;
}

function readSplitPair() {
  try {
    const value = JSON.parse(localStorage.getItem(SPLIT_PAIR_KEY) || "null");
    if (
      !value ||
      !(
        typeof value.conversationId === "string" ||
        value.conversationId === null ||
        value.conversationId === undefined
      ) ||
      (value.anchor !== undefined && value.anchor !== null && typeof value.anchor !== "string") ||
      (
        !Array.isArray(value.sessions) &&
        (typeof value.left !== "string" || typeof value.right !== "string")
      )
    ) {
      return null;
    }
    const sessions = Array.from(new Set(
      (Array.isArray(value.sessions) ? value.sessions : [value.left, value.right])
        .filter((sessionId) => typeof sessionId === "string" && sessionId.length > 0),
    )).slice(0, MAX_SPLIT_SESSIONS);
    if (sessions.length < 2) return null;
    const existingSessions = Array.from(new Set(
      (Array.isArray(value.existingSessions) ? value.existingSessions : [])
        .filter((sessionId) => typeof sessionId === "string" && sessions.includes(sessionId)),
    ));
    const ratio = typeof value.ratio === "number" && Number.isFinite(value.ratio) ? value.ratio : 0.5;
    return {
      ...value,
      conversationId: value.conversationId || null,
      left: sessions[0],
      right: sessions[1],
      sessions,
      existingSessions,
      ratio: Math.max(0.2, Math.min(0.8, ratio)),
    };
  } catch {
    return null;
  }
}

function currentSplitPairForRoot(state, root) {
  const pair = readSplitPair();
  if (!pair) return null;
  const availableSessions = new Set(findTerminalSessions(root).map((session) => session.sessionId));
  if (availableSessions.size === 0) return pair;
  const ageMs = Date.now() - (typeof pair.createdAt === "number" ? pair.createdAt : 0);
  if (ageMs < 3000) return pair;
  const sessions = pair.sessions.filter((sessionId) => availableSessions.has(sessionId));
  if (sessions.length === 0) {
    clearSplitPair();
    state?.api?.log?.debug?.("[better-terminal] cleared stale split-pair state");
    return null;
  }
  if (sessions.length < 2) return pair;
  if (sessions.length === pair.sessions.length) return pair;
  const next = {
    ...pair,
    left: sessions[0],
    right: sessions[1],
    sessions,
    existingSessions: pair.existingSessions.filter((sessionId) => sessions.includes(sessionId)),
    anchor: sessions.includes(pair.anchor) ? pair.anchor : sessions[0],
  };
  writeSplitPair(next);
  return next;
}

function writeSplitPair(pair) {
  try {
    const ratio = typeof pair.ratio === "number" && Number.isFinite(pair.ratio) ? pair.ratio : 0.5;
    const sessions = Array.from(new Set(
      (Array.isArray(pair.sessions) ? pair.sessions : [pair.left, pair.right])
        .filter((sessionId) => typeof sessionId === "string" && sessionId.length > 0),
    )).slice(0, MAX_SPLIT_SESSIONS);
    if (sessions.length < 2) return;
    const existingSessions = Array.from(new Set(
      (Array.isArray(pair.existingSessions) ? pair.existingSessions : [])
        .filter((sessionId) => typeof sessionId === "string" && sessions.includes(sessionId)),
    ));
    localStorage.removeItem(SPLIT_MODE_KEY);
    localStorage.setItem(SPLIT_PAIR_KEY, JSON.stringify({
      ...pair,
      conversationId: pair.conversationId || null,
      left: sessions[0],
      right: sessions[1],
      sessions,
      existingSessions,
      ratio: Math.max(0.2, Math.min(0.8, ratio)),
    }));
    window.dispatchEvent(new Event("codexpp:better-terminal:split-change"));
  } catch {}
}

function clearSplitPair() {
  try {
    localStorage.removeItem(SPLIT_PAIR_KEY);
    localStorage.removeItem(SPLIT_MODE_KEY);
    window.dispatchEvent(new Event("codexpp:better-terminal:split-change"));
  } catch {}
}

function clearLegacySplitMode() {
  try {
    localStorage.removeItem(SPLIT_MODE_KEY);
  } catch {}
}

function dispatchMetaKey(key, code, target) {
  target?.dispatchEvent(new KeyboardEvent("keydown", {
    key,
    code,
    metaKey: true,
    bubbles: true,
    cancelable: true,
    composed: true,
  }));
}

function sendCodexRendererMessage(type, payload) {
  const message = { ...payload, type };
  if (typeof window.electronBridge?.sendMessageFromView === "function") {
    window.electronBridge.sendMessageFromView(message).catch(() => {});
  }
  window.dispatchEvent(new CustomEvent("codex-message-from-view", { detail: message }));
}

function centeredBounds(width, height) {
  const left = Math.max(0, Math.round((window.screen.availWidth - width) / 2));
  const top = Math.max(0, Math.round((window.screen.availHeight - height) / 2));
  return { x: left, y: top, width, height };
}

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function compactText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function camel(attr) {
  return attr.replace(/^data-/, "").replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}
