# Existing Student Portal Security Integration Map

Repository: `skp716/exampro-platform`
Working branch: `security/development-20261208`
Scope: static source mapping only. No production or portal code changed.

## Existing authoritative handlers in index.html

| Browser signal | Existing handler | Existing behavior that must be preserved |
|---|---|---|
| `visibilitychange` | Calls `recordSecurityViolation('page-hidden')` when hidden | Violation counter, penalty, question replacement, progress save, max-violation auto-submit |
| `blur` | Delayed 80 ms; checks `isExamActive && !document.hasFocus()` | Same violation flow; delay avoids some transient blur events |
| `fullscreenchange` | Calls violation flow only when exam active and fullscreen is absent | Existing penalty and Continue action |
| `resize` | Compares viewport area with `initialFullscreenArea * 0.72` | Split-screen/reduced viewport signal |
| `copy` | Prevents default while exam active; increments `copiesAttempted`, logs event, saves progress and displays modal | No mark penalty |
| `paste` | Prevents default while exam active; increments `copiesAttempted`, logs event, saves progress and displays modal | No mark penalty |
| `contextmenu` | Prevents default | No violation count and no mark penalty |
| `keydown` | Blocks refresh with confirmation; blocks Ctrl/Cmd+C/X/V/P/S/U and F12 through violation flow | Refresh confirmation must remain distinct; blocked commands currently count as security violations |

## Existing penalty pipeline

`recordSecurityViolation(reason)` currently:

1. Ignores events outside an active exam, within `securitySuppressedUntil`, during multi-touch, or within 1,200 ms of the previous security event.
2. Increments the capped tab-switch counter and applies the configured penalty.
3. Replaces the current question when a reserve question is available.
4. Adds a security event record and persists session counters/progress.
5. On reaching the maximum violation count, stops the timer and submits the exam automatically.
6. Otherwise shows the security alert and the existing fullscreen-resume action.

This pipeline is business-critical and must remain the single authority for penalty, question replacement, autosave, and auto-submit behavior.

## New isolated modules

The new `security/modules/*` modules and `security/browser-suite.js` are currently unreferenced by `index.html`. The suite's event manager passes an event object to `onViolation`, whereas the legacy function accepts a reason string. An adapter is therefore required; direct callback wiring would be incorrect.

The new event manager applies its own 1,200 ms cooldown across all penalty-eligible reasons. The legacy handler also has a 1,200 ms gate plus multi-touch and suppression checks. Running both gates without a designed adapter could suppress legitimate signals or change penalty timing. The new manager also does not currently implement the legacy keyboard or refresh-confirmation behavior.

## Integration requirements before any portal code change

- Keep the legacy handlers authoritative until an approved, tested replacement is ready.
- Do not attach the new suite beside the old listeners.
- Design one adapter with a single deduplication policy; avoid stacking the new cooldown on top of the legacy cooldown.
- Preserve the legacy 80 ms blur check, multi-touch suppression, `securitySuppressedUntil`, 72% resize threshold, counter caps, configured penalty, question replacement, autosave, maximum-violation auto-submit, and fullscreen resume.
- Preserve copy/paste telemetry and student-facing modals without applying a marks penalty.
- Preserve context-menu blocking without treating it as a violation.
- Preserve the refresh confirmation flow and blocked keyboard command behavior; these are not fully represented in the new browser suite yet.
- Start monitoring only after the exam is genuinely active; stop it on every terminal/cleanup path.
- Add integration tests for start/resume/submit/disqualification, repeated and overlapping events, multi-touch, resize, fullscreen recovery, copy/paste, keyboard shortcuts, and listener cleanup.

## Test status and release gate

- Existing isolated Node unit-test source is present under `security/tests/`.
- Unit tests are not a substitute for real-browser tests.
- Browser end-to-end tests, mobile split-screen tests, and Firebase Emulator regression tests remain outstanding.
- No integration into `index.html` or `admin.html` is authorized by this mapping document.
- No Firestore Rules, Firebase configuration, hosting, or production data were changed.
