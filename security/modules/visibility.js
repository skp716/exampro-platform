/**
 * Optional page-visibility telemetry module.
 * No listener is attached until the returned factory is invoked.
 */
export function createVisibilityModule({ documentRef = globalThis.document, onViolation } = {}) {
  if (!documentRef?.addEventListener || typeof onViolation !== "function") {
    return () => {};
  }
  const handler = () => {
    if (documentRef.hidden) onViolation("page-hidden");
  };
  documentRef.addEventListener("visibilitychange", handler);
  return () => documentRef.removeEventListener("visibilitychange", handler);
}
