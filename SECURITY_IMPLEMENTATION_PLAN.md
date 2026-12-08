# Bookesh / Exam Elite Security Hardening Plan

Repository: `skp716/exampro-platform`
Protected baseline: `main` at `c6c1fc58028509247e0e0149ffe8e005c7092db6`
Working branch: `security/development-20261208`
Backup branch: `backup/pre-security-audit-20261208`
Status: Modular foundation and isolated browser-monitoring modules staged; production unchanged.

## Staging progress (2026-12-08)

- Added safe-default configuration and lifecycle manager under `security/`.
- Added isolated visibility, fullscreen, focus, resize, and clipboard/context-menu modules. Each module attaches listeners only when explicitly started and returns cleanup.
- Added a central event manager that deduplicates overlapping penalty-eligible browser signals within a 1,200 ms cooldown; clipboard/context-menu events remain telemetry-only in the new framework.
- Added an explicit opt-in browser suite that composes the modules but does not start itself and is not imported by the portal.
- Added Node built-in test runner and 13 unit tests; all 13 passed in the local isolated Node test run (Node v22.16.0).
- Confirmed `index.html`, `admin.html`, `firestore.rules`, and `firebase.json` are not changed in this development diff.
- Existing inline student monitoring already handles these same browser events and applies penalties. Therefore the new modules remain unreferenced and disabled; integrating them directly now could duplicate events/penalties. A single deduplicating adapter and a controlled replacement plan are required before integration.
- No browser end-to-end test, Firebase Emulator test, or production test has been run yet.

## Non-negotiable guardrails

- Work only in this repository and the working branch above.
- Do not modify `main`, merge, or deploy to the live website without explicit approval.
- Preserve existing login, exam UI, question banks, student workflow, admin screens, reports, leaderboard, feedback, recovery and force-save behavior.
- Keep security modules in the separate `security/` directory. Do not edit `index.html` for this foundation stage.
- No production Firestore Rules, Auth, Functions, Hosting, App Check or database changes during staging work.
- Do not delete or rewrite existing results, attempts, sessions, question banks or institute configuration.
- Feature modules must be independently configurable and reversible. A client-side feature flag does not roll back server rules or backend deployments; those require separately versioned release and rollback steps.

## Verified baseline observations

1. Student portal in `index.html` uses Firebase Anonymous Authentication and the existing name/email + center-code flow.
2. Student-side code calculates correct/wrong counts, marks, negative deductions and final score.
3. Browser code writes progress, draft results and completion data to Firestore.
4. Firestore Rules are configured through `firebase.json`; rule enforcement cannot independently verify a score against a private answer key.
5. Attempt locks and session documents are present; ownership is tied to Firebase UID, while entered email is not independently verified.
6. Tab visibility, blur/focus, fullscreen, resize, copy/paste and related penalties are monitored in browser code. These are useful telemetry, not tamper-proof proof of misconduct.
7. `security.js` contains overlapping copy/paste and tab monitoring logic but is not loaded by the current `index.html`. Blindly importing it risks duplicate listeners and duplicate penalties.
8. `screen-awake.js` is a separate Wake Lock helper.
9. The repository contains public question JSON/assets. Any answer key delivered in public static files or to student browsers must be treated as discoverable.
10. Admin code uses Firebase Auth and an `admins/{uid}` active membership check; institute scope and role boundaries require a full Rules + query + function audit before tightening.
11. `firebase.json` currently declares Firestore Rules configuration; no Cloud Functions source/package was found in the inspected repository tree.

These findings are based on static source inspection. They do not yet constitute a full live Firebase configuration audit or penetration test.

## Architecture

- `security/config.js`: centralized, safe-default feature flags.
- `security/core.js`: small lifecycle/registry layer; modules are explicitly registered and started/stopped.
- Future modules will each own their listeners/resources and return cleanup functions.
- No module attaches listeners merely by being imported.
- No integration into the student portal until module-level tests and duplicate-listener checks pass.
- Security events should be treated as telemetry; only trusted server-side validation may authorize final results.

## Phased implementation

### Phase 0 — Safety baseline (in progress)
- Preserve backup and development branches.
- Record existing Firestore shapes, rules, and all read/write paths.
- Capture regression cases for login, center validation, exam start/resume, autosave, feedback, result review, admin leaderboard, force-save, exports and retake behavior.
- Establish Emulator/browser tests before security-sensitive changes.

### Phase 1 — Dormant modular foundation
- Add isolated config and lifecycle core under `security/`.
- Default all new modules to disabled.
- Keep the foundation unreferenced by existing pages initially.
- Verify syntax, safe defaults, idempotent start/stop and cleanup behavior.

### Phase 2 — Browser monitoring modules
- Refactor existing monitoring only after mapping current handlers and persisted counters.
- Ensure exactly one authoritative listener per event and no stacked penalties.
- Add independent toggles for visibility/focus, fullscreen, resize/split-screen, copy/paste and wake lock.
- Preserve existing penalty thresholds and student-facing messages unless separately approved.

### Phase 3 — Trusted result evaluation (separate backend change)
- Design Firebase Cloud Functions (2nd gen) and Emulator tests.
- Move answer-key evaluation, marks, negative marking, penalty caps, deadline checks and finalization to trusted server code.
- Keep client result fields compatible with admin reporting.
- Do not publish or deploy functions until reviewed and explicitly approved.
- Move answer keys to server-readable, student-inaccessible storage only with a verified migration/rollback plan.

### Phase 4 — Attempt/session integrity
- Consider server-issued start/deadline timestamps and transactional finalization.
- Preserve existing anonymous login; treat entered email as a claimed field, not verified identity.
- Test duplicate tabs, resume, interrupted network, retake and force-save.

### Phase 5 — Admin/institute authorization
- Map admin roles, center ownership, all Firestore reads/writes and existing document shapes.
- Enforce scope in rules/functions, not only UI filters.
- Test cross-institute access denial in Emulator before any rules rollout.

### Phase 6 — Firebase/dependency hardening
- Evaluate App Check rollout, authorized domains, API-key restrictions, dependencies and any actual Storage usage.
- Do not add or deploy unused services.

### Phase 7 — Release gate
- Run Firestore Rules and Functions Emulator tests plus browser regression tests for student, institute-admin and super-admin workflows.
- Verify old records remain readable and reports/exports are unchanged.
- Present exact diff, test report, risks and rollback plan.
- Live deployment and merge require separate explicit user approval.

## Release blockers

- Any regression in existing login, exam flow, resume, feedback, result review, admin access, leaderboard, export, retake or force-save.
- Any loss of access to historical records.
- Any rule change that blocks existing clients before compatible code is ready.
- Any client-side duplicate listeners or duplicate penalties.
- Any unverified answer-key migration.
- Any production Firebase change without explicit approval.
