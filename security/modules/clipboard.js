/**
 * Optional clipboard/context-menu deterrent.
 * This module prevents these browser events only when explicitly started.
 * It does not attempt to block developer tools or guarantee content protection.
 */
export function createClipboardModule({ documentRef = globalThis.document, onViolation } = {}) {
  if (!documentRef?.addEventListener) return () => {};
  const handlers = [];
  const block = (event, reason) => {
    event.preventDefault();
    if (typeof onViolation === "function") onViolation(reason);
  };
  const bindings = [
    ["copy", "copy-attempt"],
    ["paste", "paste-attempt"],
    ["contextmenu", "context-menu-attempt"]
  ];
  for (const [eventName, reason] of bindings) {
    const handler = event => block(event, reason);
    documentRef.addEventListener(eventName, handler);
    handlers.push([eventName, handler]);
  }
  return () => {
    for (const [eventName, handler] of handlers) {
      documentRef.removeEventListener(eventName, handler);
    }
  };
}
