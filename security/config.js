/**
 * Exam security feature switches.
 *
 * Safe defaults: every new module is disabled until explicitly enabled.
 * This file has no side effects and does not attach browser listeners.
 */
export const SECURITY_CONFIG = Object.freeze({
  enabled: false,
  modules: Object.freeze({
    visibility: false,
    fullscreen: false,
    focus: false,
    resize: false,
    clipboard: false,
    wakeLock: false,
    sessionTelemetry: false,
    questionTelemetry: false
  })
});

export function isSecurityModuleEnabled(name, config = SECURITY_CONFIG) {
  return Boolean(config.enabled && config.modules && config.modules[name] === true);
}
