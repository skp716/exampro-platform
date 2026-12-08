/**
 * Optional window-focus telemetry module.
 * Focus loss is a signal, not proof of misconduct.
 */
export function createFocusModule({ windowRef = globalThis.window, onViolation } = {}) {
  if (!windowRef?.addEventListener || typeof onViolation !== "function") {
    return () => {};
  }
  const handler = () => onViolation("focus-lost");
  windowRef.addEventListener("blur", handler);
  return () => windowRef.removeEventListener("blur", handler);
}
