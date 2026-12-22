const BRANDS = {
  tbj: { name: "TheBooleanJulian", home: "https://thebooleanjulian.dev" },
  accurova: { name: "Accurova", home: "https://home.accurova.com" },
};

export function brandFor(hostname) {
  return hostname === "accurova.com" || hostname.endsWith(".accurova.com") ? BRANDS.accurova : BRANDS.tbj;
}

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Colours and fonts: Julian Unified UI (tbj-brand/dist/tokens.css).
export function renderPage(hostname) {
  const brand = brandFor(hostname);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>404: nothing here | ${brand.name}</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=IBM+Plex+Sans:wght@400;600&family=JetBrains+Mono:wght@400&display=swap">
<style>
:root {
  color-scheme: dark light;
  --font-display: "Chakra Petch", "Rajdhani", system-ui, sans-serif;
  --font-sans: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "Cascadia Code", Consolas, monospace;
  --bg: #05060d; --ink: #e8ecff; --ink-muted: #9ca5d4;
  --cyan: #00e5ff; --cyan-ink: #19e6ff; --on-accent: #02101a;
}
@media (prefers-color-scheme: light) {
  :root { --bg: #f3f5ff; --ink: #0b1030; --ink-muted: #414a78; --cyan: #00c8e8; --cyan-ink: #00657d; }
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column;
  background: var(--bg); color: var(--ink); font: 16px/1.6 var(--font-sans); }
main { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 32px 24px; text-align: center; }
.code { margin: 0; font: 700 clamp(96px, 24vw, 200px)/1 var(--font-display); color: var(--cyan-ink); }
h1 { margin: 16px 0 8px; font: 600 28px/1.25 var(--font-display); }
p { margin: 0 0 24px; max-width: 46ch; color: var(--ink-muted); }
.host { font-family: var(--font-mono); font-size: .9em; color: var(--ink); overflow-wrap: anywhere; }
a.home { padding: 10px 20px; border-radius: 6px; background: var(--cyan); color: var(--on-accent);
  font-weight: 600; text-decoration: none; }
a.home:focus-visible { outline: 2px solid var(--cyan-ink); outline-offset: 3px; }
footer { padding: 16px 24px; text-align: center; font-size: 14px; color: var(--ink-muted); }
</style>
</head>
<body>
<main>
<div id="stage"><p class="code">404</p></div><!-- the fun part goes here -->
<h1>There is no site at this address</h1>
<p><span class="host">${escapeHtml(hostname)}</span> isn't in use. Check the spelling, or start from the home page.</p>
<a class="home" href="${brand.home}">Go to ${brand.name}</a>
</main>
<footer>Built by TheBooleanJulian</footer>
</body>
</html>
`;
}
