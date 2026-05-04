# Better Terminal

Codex++ tweak for improving Codex terminal panels.

## Features

- Split Screen: right-click a terminal tab and choose "Open split snapshot". This opens a non-invasive split snapshot overlay without rearranging Codex's terminal layout.
- Pop out to mini window: right-click a terminal tab and choose "Pop out to mini window". Pop-outs use an Electron mini-window from the main process, so they are not blocked by renderer popup rules.
- Set tab title: right-click a terminal tab and choose "Set tab title" to assign a persistent local alias.
- Disable autoscroll: right-click a terminal tab and choose "Disable autoscroll", or set it as the default in Settings.

This v0 avoids private Codex terminal session APIs and uses reversible DOM marks so the tweak can be disabled cleanly.
