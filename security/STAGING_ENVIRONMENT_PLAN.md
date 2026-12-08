# Safe Staging Environment Plan

Repository: `skp716/exampro-platform`
Branch: `security/development-20261208`
Status: preparation document only. No Firebase project, Hosting target, production setting, or deployment was created or changed.

## Why a separate staging project is required

The current repository's `firebase.json` contains only a Firestore Rules target. It does not define Firebase Hosting, Functions, or an Emulator configuration. The repository also has no root `package.json` at the time of inspection. Therefore this branch alone is not a runnable, isolated staging environment.

Do not point staging builds at the existing production Firebase project (`test-d6ee6`). A separate Firebase project is required so test attempts, results, sessions, authentication users, and rules tests cannot touch live data.

## Required isolation boundary

Create a new Firebase project dedicated to staging (project ID to be chosen by the repository owner). Configure separate:
- Firebase Authentication providers and test users.
- Firestore database and staging-only rules.
- Storage bucket, if the test build uses Firebase Storage.
- Cloud Functions, only if/when server-side evaluation is introduced.
- Hosting site or preview channel, if the app is deployed for browser tests.
- Environment configuration and secrets; never copy production credentials or service-account keys into Git.

The production project must not be selected by a staging build. Add an explicit startup guard that checks the expected staging project ID before allowing test writes.

## Safe setup sequence

1. In Firebase Console, create a separate staging project. Do not reuse `test-d6ee6`.
2. Register a staging web app and obtain its web config.
3. Store staging-only client config in an untracked local environment file or the hosting provider's environment settings. Do not commit credentials or private keys.
4. Configure a dedicated staging Firestore database and apply a reviewed copy of rules only to that staging project.
5. If using Hosting, configure a separate staging site/target. Confirm the target project ID before every deploy.
6. Seed synthetic test records only. Do not import real student names, emails, results, or exam attempts.
7. Enable test-only admin accounts; never reuse production admin credentials.
8. Run the test matrix below against staging, including desktop and mobile browsers.
9. Record results, logs, and rollback steps. Only after a successful review request explicit approval for any production change.

## Test matrix

| Area | Test cases | Pass condition |
|---|---|---|
| Project isolation | Inspect Firebase app config and active project before login/write | Staging build can only address the staging project |
| Authentication | Student login, invalid code, duplicate attempt, admin login | Existing auth and one-attempt behavior preserved |
| Exam lifecycle | Start, navigate, autosave, refresh/recover, finish | No lost answers or duplicate attempts |
| Visibility | Hide tab, return to tab, repeated rapid changes | At most one legacy penalty for a single overlapping event |
| Focus | Blur/focus and transient browser focus changes | Existing 80 ms guard and suppression behavior preserved |
| Fullscreen | Exit, continue, deny fullscreen, retry | Penalty flow and fullscreen resume work |
| Resize | Cross existing 72% threshold and return | Existing threshold behavior preserved; no accidental penalty on normal resize |
| Clipboard | Copy, paste, context menu | Block and log as currently designed; no marks deduction |
| Keyboard | F5, Ctrl/Cmd+R, C/X/V/P/S/U, F12 | Existing refresh confirmation and blocked-command behavior preserved |
| Question replacement | Trigger eligible violation with reserve questions | Correct subject reserve is used; answer/status/snapshot stay consistent |
| Max violations | Reach configured limit | Exactly one auto-submit; no double result |
| Result | Draft save, feedback, final submit, retry after network failure | Existing result flow and no duplicate completion preserved |
| Admin | Live sessions, pending attempts, reports, force-save | Existing admin permissions and submitted-attempt protection preserved |
| Cleanup | Submit, disqualify, leave exam, initialization failure | All newly attached listeners and timers are removed |

## Release gates

- No integration into `index.html` until the staging project is isolated and test matrix is executable.
- No production Firestore Rules or data changes as part of staging setup.
- No production Hosting deploy, main-branch merge, or live feature enablement without explicit user approval.
- A successful unit-test run is not a substitute for real-browser and Firebase Emulator tests.
- A staging failure must be fixed on this development branch and the full regression suite rerun.

## Current blockers

- A separate Firebase staging project has not yet been created.
- No staging web app config has been supplied.
- `firebase.json` currently defines Firestore Rules only; no Hosting, Functions, or Emulator targets are present.
- No root `package.json` or documented local test command was found.
- Browser automation and Firebase Emulator test execution have not been demonstrated in this repository context.

## Owner input needed before executable staging setup

The repository owner must create or authorize a separate Firebase staging project and provide its non-secret project ID / web-app config through an appropriate secure configuration path. Never send service-account private keys or passwords in chat or commit them to Git.
