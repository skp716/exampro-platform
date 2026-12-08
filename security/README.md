# Modular Security Foundation

This directory contains the isolated security framework for the existing Exam Elite / Bookesh portal.

## Safety status

- Not imported by `index.html` or `admin.html`.
- No Firebase calls, DOM listeners, network requests, or global mutations occur on import.
- All new module switches default to `false`.
- No production configuration or database changes are made here.

## Files

- `config.js` — centralized safe-default feature flags.
- `core.js` — explicit module registration and start/stop lifecycle with cleanup.

## Module contract

A future module is registered as a factory. The factory may attach only the resources it owns and must return a cleanup function that removes every listener/resource it created. Modules must be independently gated by `SECURITY_CONFIG.enabled` and their own module switch. Importing a module must not start it automatically.

## Current limitation

This is a dormant foundation only. It does not yet replace or enable any existing student-portal security behavior. Existing monitoring remains untouched until each module is mapped, tested, and integrated without duplicate event handlers.

See the repository root `SECURITY_IMPLEMENTATION_PLAN.md` for the phased plan and release gates.
