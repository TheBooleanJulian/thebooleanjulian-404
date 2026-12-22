import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/worker.js";
import { renderPage } from "../src/page.js";

const req = (host, init = {}) => new Request(`https://${host}/x`, { headers: { Accept: "text/html" }, ...init });
const reply = (status, headers = {}) => async () => new Response("app body", { status, headers });
const unclaimed = reply(404, { "x-zeabur-request-id": "1" });

test("live app responses pass through as the same object", async () => {
  for (const status of [200, 302, 401, 404, 500, 502, 503]) {
    const res = new Response(null, { status });
    assert.equal(await handle(req("deckmate.thebooleanjulian.dev"), async () => res), res);
  }
});

test("a 404 from a real Zeabur app passes through", async () => {
  const up = reply(404, { "x-zeabur-request-id": "1", "x-zeabur-ip-country": "SG" });
  assert.equal(await (await handle(req("mikuquest.thebooleanjulian.dev"), up)).text(), "app body");
});

test("the original request reaches the app", async () => {
  const request = req("app.accurova.com", { method: "POST", body: "data" });
  let seen;
  await handle(request, async (r) => ((seen = r), new Response("ok")));
  assert.equal(seen, request);
});

test("unclaimed hosts get the page with the right brand and status", async () => {
  const cases = { "nope.thebooleanjulian.dev": "Go to TheBooleanJulian", "nope.accurova.com": "Go to Accurova" };
  for (const [host, text] of Object.entries(cases)) {
    const res = await handle(req(host), unclaimed);
    assert.equal(res.status, 404);
    const html = await res.text();
    assert.ok(html.includes(text) && html.includes(host) && html.includes("Built by TheBooleanJulian"));
  }
});

const clock = (elapsed) => { let first = true; return () => (first ? ((first = false), 0) : elapsed); };

test("a fast 522 (no server behind the wildcard) gets the page", async () => {
  assert.equal((await handle(req("nope.accurova.com"), reply(522), clock(40))).status, 404);
});

test("a real site that is down is not reported as unused", async () => {
  assert.equal((await handle(req("cdn.accurova.com"), reply(522), clock(19000))).status, 522);
  for (const status of [521, 523, 530]) {
    assert.equal((await handle(req("cdn.accurova.com"), reply(status), clock(40))).status, status);
  }
});

test("non-browser clients get plain text, HEAD gets no body", async () => {
  const text = await handle(req("nope.accurova.com", { headers: {} }), unclaimed);
  assert.equal(await text.text(), "Not Found\n");
  const head = await handle(req("nope.accurova.com", { method: "HEAD" }), unclaimed);
  assert.equal(await head.text(), "");
});

test("hostname is escaped", () => {
  assert.ok(!renderPage("<script>x").includes("<script>x"));
});
