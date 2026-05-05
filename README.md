# Better Terminal

Codex++ tweak for improving Codex terminal panels.

## Features

- New terminal tab: right-click a terminal tab and choose "Open new terminal tab". This uses Codex's own live terminal shortcut path.
- Split terminal right: right-click a terminal tab and choose "Split terminal right". This opens a new live Codex terminal session and asks the Codex++ renderer patch to mount the two terminal sessions side by side.
- Pop out terminal window: right-click a terminal tab and choose "Pop out terminal window". This opens a native Codex mini-window for the current chat and expands the terminal to fill it.
- Rename title: right-click a terminal tab and choose "Rename title" to assign a persistent local alias in a Codex-style rename dialog.
- Disable autoscroll: right-click a terminal tab and choose "Disable autoscroll", or set it as the default in Settings.

The split-view command depends on the Codex++ terminal renderer patch included in the current `0.1.5` branch.
