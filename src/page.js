import planetScript from "./planet.client.js";
import darkroomScript from "./darkroom.client.js";
import sprites from "./museku.sprites.js";

const BRANDS = {
  tbj: { name: "TheBooleanJulian", home: "https://thebooleanjulian.dev" },
  accurova: { name: "Accurova", home: "https://home.accurova.com" },
};

export function brandFor(hostname) {
  return hostname === "accurova.com" || hostname.endsWith(".accurova.com") ? BRANDS.accurova : BRANDS.tbj;
}

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// JSON that cannot close the script element it sits in.
const inScript = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

// Colours and fonts: Julian Unified UI (thebooleanjulian-brand/dist/tokens.css). The scenes themselves are artwork.
const BASE_CSS = `
:root {
  color-scheme: dark light;
  --font-display: "Chakra Petch", "Rajdhani", system-ui, sans-serif;
  --font-sans: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "Cascadia Code", Consolas, monospace;
  --bg: #05060d; --surface: #0b0e1a; --line-strong: #6370b6; --ink: #e8ecff; --ink-muted: #9ca5d4;
  --cyan: #00e5ff; --cyan-ink: #19e6ff; --on-accent: #02101a;
}
@media (prefers-color-scheme: light) {
  :root { --bg: #f3f5ff; --surface: #ffffff; --line-strong: #6c76a8; --ink: #0b1030; --ink-muted: #414a78; --cyan: #00c8e8; --cyan-ink: #00657d; }
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column;
  background: var(--bg); color: var(--ink); font: 16px/1.5 var(--font-sans); }
.code { margin: 0; font: 700 15px/1.2 var(--font-display); letter-spacing: .08em; color: var(--cyan-ink); }
h1 { margin: 4px 0 8px; font: 600 26px/1.2 var(--font-display); text-wrap: balance; }
p { margin: 0 0 12px; color: var(--ink-muted); }
.host { font-family: var(--font-mono); font-size: .9em; color: var(--ink); overflow-wrap: anywhere; }
.btn { display: inline-block; padding: 9px 18px; border: 1px solid transparent; border-radius: 6px; font: 600 15px/1.4 var(--font-sans); text-decoration: none; cursor: pointer; }
.home { background: var(--cyan); color: var(--on-accent); }
.quiet { background: transparent; border-color: var(--line-strong); color: var(--ink); }
:focus-visible { outline: 2px solid var(--cyan-ink); outline-offset: 3px; }
footer { font-size: 14px; color: var(--ink-muted); }
html:not(.js) .needs-js { display: none; }
`;

const PLANET_CSS = `
main { position: relative; flex: 1; min-height: 340px; overflow: hidden; }
#sky { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
.card { position: relative; width: min(400px, calc(100% - 48px)); margin: 24px; padding: 18px 20px 20px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--surface); }
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 24px; padding: 12px 24px; background: var(--bg); }
.now { min-width: 0; } .now p { margin: 0; font-size: 14px; }
.now b { font: 600 16px var(--font-display); color: var(--ink); overflow-wrap: anywhere; }
form { display: flex; gap: 8px; align-items: center; }
label { font-size: 14px; color: var(--ink-muted); }
input { width: 150px; padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--surface); color: var(--ink); font: 16px var(--font-mono); }
input::placeholder { color: var(--ink-muted); opacity: 1; }
@media (max-width: 640px) {
  .card { width: auto; margin: 12px; padding: 12px 14px 14px; } h1 { font-size: 21px; } .card p { font-size: 15px; margin-bottom: 10px; }
  .bar { padding: 10px 14px; gap: 8px; } form { width: 100%; } input { flex: 1; min-width: 0; }
}
`;

const DARKROOM_CSS = `
main { flex: 1; display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(260px, 1fr); gap: 48px; align-items: center; width: min(1180px, 100%); margin: 0 auto; padding: 32px; }
#tray { --red: 1; display: none; padding: clamp(14px, 3vw, 34px); border-radius: 10px; touch-action: pan-y; background: color-mix(in srgb, #240605 calc(var(--red) * 100%), #14161d); }
html.js #tray { display: block; }
.paper { padding: clamp(8px, 1.6vw, 18px); padding-bottom: 0; background: color-mix(in srgb, #b23a2b calc(var(--red) * 100%), #f1ece2); }
#print { display: block; width: 100%; height: auto; aspect-ratio: 900 / 640; }
.edge { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0 10px; font: 400 13px/1.3 var(--font-mono); color: #0d0605; }
.edge span:first-child { overflow-wrap: anywhere; }
.row { display: flex; flex-wrap: wrap; gap: 10px; }
#note { margin: 16px 0 0; font-size: 14px; min-height: 3em; }
footer { padding: 16px 24px; text-align: center; }
@media (max-width: 820px) { main { grid-template-columns: 1fr; gap: 20px; padding: 16px; align-content: center; } }
`;

function shell({ brand, css, body, script, nonce }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>404: nothing here | ${brand.name}</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=IBM+Plex+Sans:wght@400;600&family=JetBrains+Mono:wght@400&display=swap">
<style>${BASE_CSS}${css}</style>
</head>
<body>
${body}
<script nonce="${nonce}">(() => {${script}})();</script>
</body>
</html>
`;
}

const message = (hostname, brand) => `<p class="code">404</p>
<h1>There is no site at this address</h1>
<p><span class="host">${escapeHtml(hostname)}</span> isn't in use. Check the spelling, or start from the home page.</p>`;
const homeLink = (brand) => `<a class="btn home" href="${brand.home}">Go to ${brand.name}</a>`;

export function renderPage(hostname, nonce = "") {
  const brand = brandFor(hostname);
  if (brand === BRANDS.accurova) {
    return shell({ brand, nonce, css: DARKROOM_CSS, script: `const ADDRESS = ${inScript(hostname)};${darkroomScript}`, body: `<main>
<div id="tray"><div class="paper"><canvas id="print" role="img" aria-label="A black and white photograph of the number 404 in lights, slowly developing"></canvas>
<div class="edge"><span>${escapeHtml(hostname)}</span><span>404A</span></div></div></div>
<div>
${message(hostname)}
<div class="row">${homeLink(brand)}<button class="btn quiet needs-js" id="again" type="button" hidden>Develop another</button></div>
<p id="note" class="needs-js" role="status" tabindex="-1"></p>
</div>
</main>
<footer>Built by TheBooleanJulian</footer>` });
  }
  const planet = hostname.split(".")[0];
  return shell({ brand, nonce, css: PLANET_CSS, script: `const PLANET = ${inScript(planet)}, SPRITES = ${inScript(sprites)};${planetScript}`, body: `<main>
<canvas id="sky" class="needs-js" role="img" aria-label="Museku, a small character with rocket boots, on an empty planet with a 404 sign"></canvas>
<div class="card">
${message(hostname)}
${homeLink(brand)}
</div>
</main>
<div class="bar">
<div class="now needs-js"><p role="status">Planet <b id="world"></b><br><span id="facts"></span></p><p>Hold anywhere to fly Museku, or use the arrow keys.</p></div>
<form id="visit" class="needs-js"><label for="planet">Visit</label><input id="planet" name="planet" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="any name"><button class="btn quiet" type="submit">Go</button></form>
<footer>Built by TheBooleanJulian</footer>
</div>` });
}
