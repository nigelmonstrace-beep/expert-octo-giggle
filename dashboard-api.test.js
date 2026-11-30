"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

test("dashboard serves UI, origin-restricts normal APIs, and protects management routes with a key", async (t) => {
  const previousOrigin = process.env.PHOBIA_DASHBOARD_ORIGIN;
  process.env.PHOBIA_DASHBOARD_ORIGIN = "https://test-dashboard.example";

  const startDashboardApi = require("./dashboard-api");
  let paused = false;
  const server = startDashboardApi(0, () => ({
    ok: true,
    facebook_connected: true,
    bot_running: !paused,
    last_listener_error: null,
    last_message_at: "2026-10-26T00:00:00.000Z"
  }), {
    setPaused(value) { paused = Boolean(value); },
    getPaused() { return paused; },
    getSessionStatus() { return { configured: true }; },
    saveSession(cookie) { assert.equal(cookie, "test-cookie"); },
    clearSession() {},
    auth: {
      dashboardAuthorized(req) { return req.headers["x-phobia-dashboard-key"] === "test-dashboard-key"; }
    }
  });

  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => {
    server.close();
    if (previousOrigin === undefined) delete process.env.PHOBIA_DASHBOARD_ORIGIN;
    else process.env.PHOBIA_DASHBOARD_ORIGIN = previousOrigin;
  });

  const base = "http://127.0.0.1:" + server.address().port;
  const page = await fetch(base + "/dashboard");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Phobia/);

  const blocked = await fetch(base + "/api/dashboard/status", { headers: { Origin: "https://wrong.example", "X-PHOBIA-DASHBOARD-KEY": "test-dashboard-key" } });
  assert.equal(blocked.status, 403);

  const sameHostOrigin = "https://127.0.0.1:" + server.address().port;
  const sameHost = await fetch(base + "/api/dashboard/status", {
    headers: { Origin: sameHostOrigin, "X-Forwarded-Proto": "https" }
  });
  assert.equal(sameHost.status, 200);

  const headers = { Origin: "https://test-dashboard.example" };
  const status = await fetch(base + "/api/dashboard/status", { headers });
  assert.equal(status.status, 200);
  const data = await status.json();
  assert.equal(data.facebook_connected, true);
  assert.equal(data.bot_paused, false);
  assert.equal(typeof data.uptime_seconds, "number");
  assert.equal(data.last_listener_error, null);
  assert.equal(data.last_message_at, "2026-10-26T00:00:00.000Z");

  const managementBlocked = await fetch(base + "/api/dashboard/session", { headers });
  assert.equal(managementBlocked.status, 401);
  const managementAllowed = await fetch(base + "/api/dashboard/session", { headers: { ...headers, "X-PHOBIA-DASHBOARD-KEY": "test-dashboard-key" } });
  assert.equal(managementAllowed.status, 200);

  const blockedControl = await fetch(base + "/api/dashboard/bot/stop", {
    method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: "{}"
  });
  assert.equal(blockedControl.status, 401);

  const pause = await fetch(base + "/api/dashboard/bot/stop", {
    method: "POST", headers: { ...headers, "X-PHOBIA-DASHBOARD-KEY": "test-dashboard-key", "Content-Type": "application/json" }, body: "{}"
  });
  assert.equal(pause.status, 200);
  assert.equal(paused, true);

  const sessionBlocked = await fetch(base + "/api/dashboard/session", { headers });
  assert.equal(sessionBlocked.status, 401);
  const sessionStatus = await fetch(base + "/api/dashboard/session", { headers: { ...headers, "X-PHOBIA-DASHBOARD-KEY": "test-dashboard-key" } });
  assert.equal(sessionStatus.status, 200);
  assert.equal((await sessionStatus.json()).session.configured, true);
  const sessionSaved = await fetch(base + "/api/dashboard/session", {
    method: "POST",
    headers: { ...headers, "X-PHOBIA-DASHBOARD-KEY": "test-dashboard-key", "Content-Type": "application/json" },
    body: JSON.stringify({ cookie: "test-cookie" })
  });
  assert.equal(sessionSaved.status, 200);
  assert.equal((await sessionSaved.json()).saved, true);

  const events = await fetch(base + "/api/dashboard/events", { headers });
  assert.equal(events.status, 200);
  assert.equal((await events.json()).events[0].type, "session-validation-started");
});
