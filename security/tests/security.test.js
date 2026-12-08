import test from "node:test";
import assert from "node:assert/strict";
import { createSecurityManager } from "../core.js";
import { SECURITY_CONFIG, isSecurityModuleEnabled } from "../config.js";
import { createVisibilityModule } from "../modules/visibility.js";
import { createFullscreenModule } from "../modules/fullscreen.js";
import { createFocusModule } from "../modules/focus.js";
import { createResizeModule } from "../modules/resize.js";
import { createClipboardModule } from "../modules/clipboard.js";

class FakeTarget {
  constructor() { this.listeners = new Map(); }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
  }
  removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn); }
  emit(type, event = {}) {
    for (const fn of [...(this.listeners.get(type) || [])]) fn(event);
  }
  count(type) { return this.listeners.get(type)?.size || 0; }
}

test("new security configuration is disabled by default", () => {
  assert.equal(SECURITY_CONFIG.enabled, false);
  for (const enabled of Object.values(SECURITY_CONFIG.modules)) assert.equal(enabled, false);
  assert.equal(isSecurityModuleEnabled("visibility"), false);
  assert.equal(isSecurityModuleEnabled("not-a-module"), false);
});

test("manager does not start disabled modules and prevents duplicate starts", () => {
  const target = new FakeTarget();
  let calls = 0;
  const manager = createSecurityManager({ enabled: true, modules: { visibility: true } });
  manager.register("visibility", () => {
    target.addEventListener("visibilitychange", () => calls++);
    return () => target.listeners.clear();
  });
  assert.equal(manager.start("visibility"), true);
  assert.equal(manager.start("visibility"), false);
  assert.equal(target.count("visibilitychange"), 1);
  manager.stop("visibility");
  assert.equal(target.count("visibilitychange"), 0);
  assert.equal(manager.stop("visibility"), false);
});

test("visibility module reports hidden state and cleans up", () => {
  const doc = new FakeTarget(); doc.hidden = false;
  const events = [];
  const cleanup = createVisibilityModule({ documentRef: doc, onViolation: x => events.push(x) });
  doc.hidden = true; doc.emit("visibilitychange");
  assert.deepEqual(events, ["page-hidden"]);
  cleanup(); doc.emit("visibilitychange");
  assert.equal(events.length, 1);
});

test("fullscreen module reports exit only and cleans up", () => {
  const doc = new FakeTarget(); doc.fullscreenElement = null;
  const events = [];
  const cleanup = createFullscreenModule({ documentRef: doc, onViolation: x => events.push(x) });
  doc.emit("fullscreenchange");
  assert.deepEqual(events, ["fullscreen-exit"]);
  doc.fullscreenElement = {}; doc.emit("fullscreenchange");
  assert.equal(events.length, 1);
  cleanup(); doc.fullscreenElement = null; doc.emit("fullscreenchange");
  assert.equal(events.length, 1);
});

test("focus module reports blur and cleans up", () => {
  const win = new FakeTarget(); const events = [];
  const cleanup = createFocusModule({ windowRef: win, onViolation: x => events.push(x) });
  win.emit("blur");
  assert.deepEqual(events, ["focus-lost"]);
  cleanup(); win.emit("blur");
  assert.equal(events.length, 1);
});

test("resize module applies supplied baseline and threshold", () => {
  const win = new FakeTarget(); win.innerWidth = 800; win.innerHeight = 600;
  const events = [];
  const cleanup = createResizeModule({
    windowRef: win, getBaselineArea: () => 800 * 600, threshold: 0.72,
    onViolation: x => events.push(x)
  });
  win.innerWidth = 550; win.innerHeight = 600; win.emit("resize");
  assert.deepEqual(events, ["reduced-or-split-screen"]);
  win.innerWidth = 800; win.innerHeight = 600; win.emit("resize");
  assert.equal(events.length, 1);
  cleanup(); win.innerWidth = 100; win.emit("resize");
  assert.equal(events.length, 1);
});

test("clipboard module blocks configured events and removes listeners", () => {
  const doc = new FakeTarget(); const events = [];
  const cleanup = createClipboardModule({ documentRef: doc, onViolation: x => events.push(x) });
  for (const [name, reason] of [["copy","copy-attempt"],["paste","paste-attempt"],["contextmenu","context-menu-attempt"]]) {
    let prevented = false;
    doc.emit(name, { preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(events.at(-1), reason);
  }
  cleanup();
  assert.equal(doc.count("copy"), 0);
  assert.equal(doc.count("paste"), 0);
  assert.equal(doc.count("contextmenu"), 0);
});

test("invalid module inputs fail closed without attaching listeners", () => {
  const doc = new FakeTarget();
  const cleanup = createVisibilityModule({ documentRef: doc });
  cleanup();
  assert.equal(doc.count("visibilitychange"), 0);
  const win = new FakeTarget();
  const resizeCleanup = createResizeModule({ windowRef: win, getBaselineArea: () => 100, threshold: 2, onViolation() {} });
  resizeCleanup();
  assert.equal(win.count("resize"), 0);
});

import { createSecurityEventManager } from "../event-manager.js";
import { createBrowserSecuritySuite } from "../browser-suite.js";

test("central event manager deduplicates overlapping penalty signals", () => {
  const violations = [];
  const telemetry = [];
  let clock = 10000;
  const manager = createSecurityEventManager({
    onViolation: event => violations.push(event),
    onTelemetry: event => telemetry.push(event),
    cooldownMs: 1200,
    now: () => clock
  });
  assert.equal(manager.report("page-hidden"), true);
  clock += 100;
  assert.equal(manager.report("focus-lost"), false);
  clock += 100;
  assert.equal(manager.report("fullscreen-exit"), false);
  assert.equal(violations.length, 1);
  clock += 1200;
  assert.equal(manager.report("reduced-or-split-screen"), true);
  assert.equal(violations.length, 2);
});

test("central event manager keeps clipboard events telemetry-only", () => {
  const violations = [];
  const telemetry = [];
  const manager = createSecurityEventManager({
    onViolation: event => violations.push(event),
    onTelemetry: event => telemetry.push(event),
    now: () => 5000
  });
  assert.equal(manager.report("copy-attempt"), true);
  assert.equal(manager.report("paste-attempt"), true);
  assert.equal(manager.report("context-menu-attempt"), true);
  assert.equal(violations.length, 0);
  assert.deepEqual(telemetry.map(event => event.reason), [
    "copy-attempt", "paste-attempt", "context-menu-attempt"
  ]);
});

test("central event manager can reset cooldown and rejects unknown penalty reasons", () => {
  const violations = [];
  const telemetry = [];
  let clock = 100;
  const manager = createSecurityEventManager({
    onViolation: event => violations.push(event),
    onTelemetry: event => telemetry.push(event),
    now: () => clock
  });
  assert.equal(manager.report("page-hidden"), true);
  assert.equal(manager.report("made-up-reason"), false);
  assert.equal(telemetry.length, 1);
  assert.equal(manager.report("focus-lost"), false);
  manager.reset();
  assert.equal(manager.report("focus-lost"), true);
  assert.equal(violations.length, 2);
});


test("event manager does not allow caller details to override reason or timestamp", () => {
  const violations = [];
  const manager = createSecurityEventManager({
    onViolation: event => violations.push(event),
    now: () => 12345
  });
  manager.report("page-hidden", { reason: "focus-lost", at: 1 });
  assert.equal(violations[0].reason, "page-hidden");
  assert.equal(violations[0].at, 12345);
});

test("browser suite remains dormant until enabled and cleans up all listeners", () => {
  const doc = new FakeTarget();
  doc.hidden = false;
  doc.fullscreenElement = {};
  const win = new FakeTarget();
  win.innerWidth = 800;
  win.innerHeight = 600;
  const disabled = createBrowserSecuritySuite({
    config: { enabled: false, modules: { visibility: true } },
    onViolation() {},
    documentRef: doc,
    windowRef: win,
    getBaselineArea: () => 800 * 600
  });
  assert.deepEqual(disabled.startEnabled(), []);
  assert.equal(doc.count("visibilitychange"), 0);

  const violations = [];
  const suite = createBrowserSecuritySuite({
    config: { enabled: true, modules: {
      visibility: true, fullscreen: true, focus: true, resize: true, clipboard: true
    } },
    onViolation: event => violations.push(event),
    documentRef: doc,
    windowRef: win,
    getBaselineArea: () => 800 * 600,
    now: () => 20000
  });
  assert.deepEqual(suite.startEnabled(), ["visibility", "fullscreen", "focus", "resize", "clipboard"]);
  assert.deepEqual(suite.startEnabled(), []);
  doc.hidden = true;
  doc.emit("visibilitychange");
  win.emit("blur");
  doc.fullscreenElement = null;
  doc.emit("fullscreenchange");
  assert.equal(violations.length, 1);
  suite.stopAll();
  assert.equal(doc.count("visibilitychange"), 0);
  assert.equal(doc.count("fullscreenchange"), 0);
  assert.equal(doc.count("copy"), 0);
  assert.equal(win.count("blur"), 0);
  assert.equal(win.count("resize"), 0);
});
