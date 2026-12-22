import { renderPage } from "./page.js";

// Zeabur's edge answers unknown hostnames itself: a 404 with a request id but without the
// x-zeabur-ip-country header it adds when a real service handled the request.
export function isUnclaimed(res) {
  if (res.status === 404) {
    return res.headers.has("x-zeabur-request-id") && !res.headers.has("x-zeabur-ip-country");
  }
  // Cloudflare could not reach any origin (what the wildcard gives once Zeabur is gone).
  return res.status >= 521 && res.status <= 523 || res.status === 530;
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
  if (wantsHtml) {
    headers["Content-Security-Policy"] =
      "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src https://fonts.gstatic.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
  }
  const body = request.method === "HEAD" ? null : wantsHtml ? renderPage(url.hostname) : "Not Found\n";
  return new Response(body, { status: 404, headers });
}

export async function handle(request, upstream = fetch) {
  // On workers.dev there is nothing behind this Worker, so always show the page.
  const { hostname } = new URL(request.url);
  if (hostname.endsWith(".workers.dev") || hostname === "localhost" || hostname === "127.0.0.1") {
    return notFound(request);
  }
  // Pass through first: a live app's response (any status, WebSockets too) is returned untouched.
  const res = await upstream(request);
  return isUnclaimed(res) ? notFound(request) : res;
}

export default { fetch: (request) => handle(request) };
