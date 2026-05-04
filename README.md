# Better Terminal

Codex++ tweak for improving Codex terminal panels.

## Features

- New terminal tab: right-click a terminal tab and choose "Open new terminal tab". This uses Codex's own live terminal shortcut path.
- Pop out live terminal: right-click a terminal tab and choose "Pop out live terminal". This floats the actual active terminal panel in-app instead of copying terminal output into a snapshot.
- Set tab title: right-click a terminal tab and choose "Set tab title" to assign a persistent local alias.
- Disable autoscroll: right-click a terminal tab and choose "Disable autoscroll", or set it as the default in Settings.

This v0 avoids private Codex terminal session APIs and uses reversible DOM marks so the tweak can be disabled cleanly.
