# Better Terminal

Codex++ tweak for improving Codex terminal panels.

## Features

- Split Screen: shows the current terminal beside a second terminal when Codex has more than one terminal mounted. If only one terminal is mounted, Better Terminal opens a read-only mirror pane so the split layout is still useful for reading output while typing in the live pane.
- Pop out to mini window: opens a compact snapshot of the active terminal output in a separate browser window.
- Set tab title: assigns a persistent local alias to the active terminal tab.
- Disable autoscroll: prevents terminal scroll containers from being forced back to the bottom while the lock is enabled.

This is a renderer-only v0. It avoids private Codex terminal session APIs and uses reversible DOM marks so the tweak can be disabled cleanly.
