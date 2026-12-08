/**
 * Optional viewport-reduction telemetry module.
 * The baseline is supplied by the caller after fullscreen is established.
 */
export function createResizeModule({
  windowRef = globalThis.window,
  getBaselineArea,
  threshold = 0.72,
  onViolation
} = {}) {
  if (!windowRef?.addEventListener || typeof getBaselineArea !== "function" ||
      typeof onViolation !== "function" || !(threshold > 0 && threshold < 1)) {
    return () => {};
  }
  const handler = () => {
    const baseline = Number(getBaselineArea());
    const width = Number(windowRef.innerWidth);
    const height = Number(windowRef.innerHeight);
    if (!Number.isFinite(baseline) || baseline <= 0 ||
        !Number.isFinite(width) || !Number.isFinite(height)) return;
    if (width * height < baseline * threshold) {
      onViolation("reduced-or-split-screen");
    }
  };
  windowRef.addEventListener("resize", handler);
  return () => windowRef.removeEventListener("resize", handler);
}
