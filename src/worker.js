import { renderPage } from "./page.js";

// The wildcard DNS record points at 100:: (no server), so a hostname nobody uses fails with a 522 in
// well under a second. A real site whose server is down takes ~19 s to give a 522, or gives another
// 52x: that is an outage, not an unused address, so it passes through.
const FAST_MS = 3000;

export function isUnclaimed(res, elapsedMs) {
  if (res.status === 522) return elapsedMs < FAST_MS;
  // Hosts still pointed at Zeabur: its edge answers unknown hostnames with a request id but without
  // the x-zeabur-ip-country header a real service adds. Safe to delete once Zeabur is gone.
  return res.status === 404 && res.headers.has("x-zeabur-request-id") && !res.headers.has("x-zeabur-ip-country");
}

export function notFound(request) {
  const url = new URL(request.url);
  const headers = {
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
  const wantsHtml = (request.headers.get("Accept") || "").includes("text/html");
  headers["Content-Type"] = wantsHtml ? "text/html; charset=utf-8" : "text/plain; charset=utf-8";
  const nonce = crypto.randomUUID();
  if (wantsHtml) {
    headers["Content-Security-Policy"] =
      `default-src 'none'; script-src 'nonce-${nonce}'; img-src data:; ` +
      "style-src 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src https://fonts.gstatic.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
  }
  const body = request.method === "HEAD" ? null : wantsHtml ? renderPage(url.hostname, nonce) : "Not Found\n";
  return new Response(body, { status: 404, headers });
}

export async function handle(request, upstream = fetch, now = Date.now) {
  // On workers.dev there is nothing behind this Worker, so always show the page.
  const { hostname } = new URL(request.url);
  if (hostname.endsWith(".workers.dev") || hostname === "localhost" || hostname === "127.0.0.1") {
    return notFound(request);
  }
  // Pass through first: a live app's response (any status, WebSockets too) is returned untouched.
  const start = now();
  const res = await upstream(request);
  return isUnclaimed(res, now() - start) ? notFound(request) : res;
}

export default { fetch: (request) => handle(request) };
