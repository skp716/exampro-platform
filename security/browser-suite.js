/**
 * Explicit opt-in wiring for the isolated browser security modules.
 *
 * This file has no startup side effects. The host must call startEnabled()
 * during a known exam-active lifecycle, and stopAll() when the exam ends.
 * It is intentionally not imported by the current Student Portal yet.
 */
import { createSecurityManager } from "./core.js";
import { createSecurityEventManager } from "./event-manager.js";
import { createVisibilityModule } from "./modules/visibility.js";
import { createFullscreenModule } from "./modules/fullscreen.js";
import { createFocusModule } from "./modules/focus.js";
import { createResizeModule } from "./modules/resize.js";
import { createClipboardModule } from "./modules/clipboard.js";

export function createBrowserSecuritySuite({
  config,
  onViolation,
  onTelemetry,
  documentRef = globalThis.document,
  windowRef = globalThis.window,
  getBaselineArea,
  resizeThreshold = 0.72,
  cooldownMs = 1200,
  now
} = {}) {
  const lifecycle = createSecurityManager(config);
  const events = createSecurityEventManager({
    onViolation,
    onTelemetry,
    cooldownMs,
    ...(typeof now === "function" ? { now } : {})
  });

  lifecycle.register("visibility", () =>
    createVisibilityModule({ documentRef, onViolation: reason => events.report(reason) })
  );
  lifecycle.register("fullscreen", () =>
    createFullscreenModule({ documentRef, onViolation: reason => events.report(reason) })
  );
  lifecycle.register("focus", () =>
    createFocusModule({ windowRef, onViolation: reason => events.report(reason) })
  );
  lifecycle.register("resize", () =>
    createResizeModule({
      windowRef,
      getBaselineArea,
      threshold: resizeThreshold,
      onViolation: reason => events.report(reason)
    })
  );
  lifecycle.register("clipboard", () =>
    createClipboardModule({ documentRef, onViolation: reason => events.report(reason) })
  );

  function startEnabled() {
    const names = ["visibility", "fullscreen", "focus", "resize", "clipboard"];
    return names.filter(name => lifecycle.start(name));
  }

  function stopAll() {
    lifecycle.stopAll();
    events.reset();
  }

  return Object.freeze({
    startEnabled,
    stopAll,
    getStatus: lifecycle.getStatus,
    report: events.report
  });
}
