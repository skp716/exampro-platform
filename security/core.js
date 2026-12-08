/**
 * Minimal lifecycle registry for optional security modules.
 *
 * Importing this file does not modify the DOM, Firebase, or global scope.
 * A module factory receives a read-only context and may return a cleanup
 * function. Modules must own and clean up every listener/resource they add.
 */
export function createSecurityManager(config) {
  const factories = new Map();
  const cleanups = new Map();

  function register(name, factory) {
    if (typeof name !== "string" || !name.trim()) {
      throw new TypeError("A non-empty security module name is required.");
    }
    if (typeof factory !== "function") {
      throw new TypeError("Security module factory must be a function.");
    }
    if (factories.has(name)) {
      throw new Error(`Security module "${name}" is already registered.`);
    }
    factories.set(name, factory);
    return () => stop(name);
  }

  function isEnabled(name) {
    return Boolean(
      config?.enabled === true &&
      config?.modules?.[name] === true
    );
  }

  function start(name, context = {}) {
    if (!isEnabled(name) || cleanups.has(name)) return false;
    const factory = factories.get(name);
    if (!factory) return false;

    const cleanup = factory(Object.freeze({ ...context }));
    if (typeof cleanup === "function") cleanups.set(name, cleanup);
    else cleanups.set(name, () => {});
    return true;
  }

  function stop(name) {
    const cleanup = cleanups.get(name);
    if (!cleanup) return false;
    cleanups.delete(name);
    try {
      cleanup();
    } catch (error) {
      // Cleanup failures must not prevent other modules from being stopped.
      console.error(`Security module cleanup failed: ${name}`, error);
    }
    return true;
  }

  function stopAll() {
    for (const name of [...cleanups.keys()]) stop(name);
  }

  function getStatus() {
    return Object.freeze({
      registered: [...factories.keys()],
      running: [...cleanups.keys()]
    });
  }

  return Object.freeze({ register, start, stop, stopAll, getStatus });
}
