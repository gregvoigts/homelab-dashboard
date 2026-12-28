# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Home Assistant Lovelace card (`custom:homelab-card`), distributed through HACS as a "Dashboard" repository. The whole card is one dependency-free vanilla JS file, `dist/homelab-card.js`. **That file is the hand-written source, not build output: edit it directly.** `hacs.json` refers to it by filename.

## Commands

There is no build, package manager, linter or test suite. Syntax check:

```sh
node --check dist/homelab-card.js
```

To try a change, copy the file to `/config/www/` in Home Assistant and register `/local/homelab-card.js` as a JavaScript module (Settings -> Dashboards -> Resources).

## Architecture

`HomelabCard` is a custom element driven by Home Assistant through two entry points:

- `setConfig(config)` validates only that `node` and a `guests` array exist.
- `set hass(hass)` runs on every HA state change. It extracts all entity IDs from the config by regex, joins their states into a key and calls `_render()` only when that key changes. At most every 5 minutes it also calls `_loadEnergy()`, which reads month/day consumption from HA's long-term statistics (websocket `recorder/statistic_during_period`) and normalises Wh to kWh.

`_render()` first builds view models (node, pools, guests with their items), collecting KPI counters and `alerts` along the way, then replaces the entire `shadowRoot.innerHTML`.

`_layout()` picks one of three templates from the window width (`PHONE`, `TABLET` media queries): the desktop template inside `_render()`, `_tabletHtml()` or `_phoneHtml()`. Clicks in the small layouts go through `data-act="kind:value"` to `_act()`, which changes `_sel`, `_tab` or `_filter` and re-renders.

Consequences to keep in mind:

- The entity regex matches only `sensor.*` and `binary_sensor.*`. An entity from another domain can be read but will not trigger a re-render.
- Only `state` is part of the key; attribute-only changes do not re-render.
- DOM state is lost on each render. Expanded groups survive only because their keys (`guest/group`) are kept in `this._open`; any new interactive element needs similar handling.
- Everything is interpolated into HTML strings, so config and entity values must go through `esc()`. Monitor URLs become links only if they match `http(s)://`.

### Status semantics

`_mon()` maps an Uptime Kuma monitor (`up`, `down`, `pending`, `maintenance`) to label and colours. Any other state, such as `unavailable`, means "no data" (`known: false`) and deliberately raises no alert. `_ct()` rewords that result for containers and services, where `down` means stopped.

Guest `items` come in three kinds, which are counted differently: `container` and the `children` of a `group` count as Docker containers and raise alerts; `service` counts only as a further service and raises no alert for its own status. The optional `web` monitor of any item counts towards the reachable websites.

## Conventions

- UI text and number formats are German (`de()`, `eur()`); the README is English. Code comments are mostly German, with umlauts written as ae/oe/ue.
- Missing values render as `–`.
- No entity IDs are hard-coded; they all come from the YAML config. `README.md` is the only documentation of the config schema, so update its example when adding or changing a key.
