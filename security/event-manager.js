/**
 * Central routing and duplicate-signal suppression for optional security modules.
 *
 * This module has no DOM/Firebase side effects. Browser modules call report()
 * and the application decides how to persist/display the resulting events.
 */
const PENALTY_SIGNAL_REASONS = new Set([
  "page-hidden",
  "focus-lost",
  "fullscreen-exit",
  "reduced-or-split-screen",
  "blocked-keyboard-command"
]);

const TELEMETRY_ONLY_REASONS = new Set([
  "copy-attempt",
  "paste-attempt",
  "context-menu-attempt"
]);

export function createSecurityEventManager({
  onViolation,
  onTelemetry,
  cooldownMs = 1200,
  now = () => Date.now()
} = {}) {
  if (typeof onViolation !== "function") {
    throw new TypeError("onViolation callback is required.");
  }
  if (!Number.isFinite(cooldownMs) || cooldownMs < 0) {
    throw new TypeError("cooldownMs must be a non-negative number.");
  }

  let lastViolationAt = Number.NEGATIVE_INFINITY;

  function report(reason, details = {}) {
    if (typeof reason !== "string" || !reason.trim()) return false;

    const event = Object.freeze({
      reason,
      at: now(),
      ...details
    });

    if (TELEMETRY_ONLY_REASONS.has(reason)) {
      if (typeof onTelemetry === "function") onTelemetry(event);
      return true;
    }

    if (!PENALTY_SIGNAL_REASONS.has(reason)) {
      if (typeof onTelemetry === "function") onTelemetry(event);
      return false;
    }

    const timestamp = Number(event.at);
    if (!Number.isFinite(timestamp)) return false;
    if (timestamp - lastViolationAt < cooldownMs) return false;

    lastViolationAt = timestamp;
    onViolation(event);
    return true;
  }

  function reset() {
    lastViolationAt = Number.NEGATIVE_INFINITY;
  }

  return Object.freeze({
    report,
    reset,
    getLastViolationAt: () => lastViolationAt
  });
}
