# Modular Security Foundation

This directory contains the isolated security framework for the existing Exam Elite / Bookesh portal.

## Safety status

- Not imported by `index.html` or `admin.html`.
- No Firebase calls, network requests, or global mutations occur on import.
- All new module switches default to `false`.
- No production configuration or database changes are made here.
- The existing inline Student Portal handlers remain the active production-code path.

## Files

- `config.js` — centralized safe-default feature flags.
- `core.js` — explicit module registration and start/stop lifecycle with cleanup.
- `event-manager.js` — central event routing and 1,200 ms suppression of overlapping penalty signals.
- `browser-suite.js` — opt-in composition of the five browser modules; it does not start itself.
- `modules/` — visibility, fullscreen, focus, resize and clipboard/context-menu handlers.
- `tests/` — Node built-in unit tests.

## Event behavior

Visibility, focus, fullscreen, resize and blocked-keyboard signals are treated as penalty-eligible signals and passed through one cooldown gate. Copy, paste and context-menu events are telemetry-only in this new framework. The host application remains responsible for deciding how events are saved and shown.

## Module contract

A future host integration must explicitly create the suite during a known exam-active lifecycle, call `startEnabled()`, route penalty callbacks through the existing approved penalty flow, and call `stopAll()` on exam completion/disqualification. Each module owns its listeners and returns cleanup. Do not run the new suite beside the existing inline listeners without first replacing or disabling those listeners in a controlled, regression-tested change.

## Current limitation

This is still a dormant staging framework. It is not imported by existing pages and does not replace or enable current student-portal security behavior. Unit tests pass, but browser end-to-end and Firebase Emulator tests remain outstanding.

See the repository root `SECURITY_IMPLEMENTATION_PLAN.md` for phased implementation and release gates.
