/**
 * Optional fullscreen-exit telemetry module.
 * This reports an event only; it does not impose penalties or force fullscreen.
 */
export function createFullscreenModule({ documentRef = globalThis.document, onViolation } = {}) {
  if (!documentRef?.addEventListener || typeof onViolation !== "function") {
    return () => {};
  }
  const handler = () => {
    if (!documentRef.fullscreenElement) onViolation("fullscreen-exit");
  };
  documentRef.addEventListener("fullscreenchange", handler);
  return () => documentRef.removeEventListener("fullscreenchange", handler);
}
