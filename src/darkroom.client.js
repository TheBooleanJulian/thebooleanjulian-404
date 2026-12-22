// Browser code for the Accurova page, sent inline. Keep it free of backticks and dollar-brace.
export default String.raw`
const canvas = document.getElementById("print"), ctx = canvas.getContext("2d"), tray = document.getElementById("tray");
const again = document.getElementById("again"), note = document.getElementById("note");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.classList.add("js");
const W = 900, H = 640, GW = 90, GH = 64;
canvas.width = W; canvas.height = H;
const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const scene = make(W, H), mask = make(GW, GH), layer = make(W, H);
const maskCtx = mask.getContext("2d"), maskData = maskCtx.createImageData(GW, GH), layerCtx = layer.getContext("2d");
let level = new Float32Array(GW * GH), speed = new Float32Array(GW * GH), light = null, last = 0, running = false, shot = 0, seed = 0;

function seedFrom(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; }
function rnd() { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const grey = (v, a) => "rgba(" + v + "," + v + "," + v + "," + (a === undefined ? 1 : a) + ")";

// A made-up black and white photograph: an empty stage, a harbour or a mountain lake, with 404 in lights.
function shoot(c) {
  const kind = shot % 3, horizon = H * (0.62 + rnd() * 0.05);
  let g = c.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, grey(14)); g.addColorStop(1, grey(kind === 2 ? 150 : 96));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (kind === 0) { // harbour skyline
    for (let row = 0; row < 2; row++) for (let x = -20; x < W; ) {
      const w = 34 + rnd() * 62, h = (row ? 60 : 130) + rnd() * (row ? 110 : 190);
      c.fillStyle = grey(row ? 22 : 48); c.fillRect(x, horizon - h, w, h);
      for (let wx = x + 6; wx < x + w - 6; wx += 10) for (let wy = horizon - h + 8; wy < horizon - 8; wy += 13) if (rnd() < 0.33) { c.fillStyle = grey(200 + rnd() * 55, 0.85); c.fillRect(wx, wy, 4, 6); }
      x += w + rnd() * 6;
    }
  } else if (kind === 1) { // empty stage with spotlights
    for (let i = 0; i < 5; i++) {
      const x = W * (0.1 + i * 0.2), to = x + (rnd() - 0.5) * 260;
      g = c.createLinearGradient(x, 0, to, horizon); g.addColorStop(0, grey(255, 0.6)); g.addColorStop(1, grey(255, 0.03));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 7, 0); c.lineTo(x + 7, 0); c.lineTo(to + 90, horizon + 40); c.lineTo(to - 90, horizon + 40); c.fill();
      c.fillStyle = grey(8); c.fillRect(x - 16, 0, 32, 20);
    }
  } else { // mountains
    for (let row = 0; row < 3; row++) {
      c.fillStyle = grey(120 - row * 42); c.beginPath(); c.moveTo(0, horizon); let y = 150 + row * 60;
      for (let x = 0; x <= W; x += 45) { c.lineTo(x, horizon - Math.max(16, 210 - y * 0.6 + (rnd() - 0.5) * 130)); }
      c.lineTo(W, horizon); c.fill();
    }
  }
  c.save(); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.font = "700 300px 'Chakra Petch', Rajdhani, system-ui, sans-serif";
  c.shadowColor = grey(255, 0.9); c.shadowBlur = 46; c.fillStyle = grey(250); c.fillText("404", W / 2, horizon - 12); c.fillText("404", W / 2, horizon - 12); c.restore();
  // Floor or water, reflecting everything above it.
  c.save(); c.beginPath(); c.rect(0, horizon, W, H - horizon); c.clip(); c.fillStyle = grey(16); c.fillRect(0, horizon, W, H);
  c.globalAlpha = 0.5; c.translate(0, horizon * 2); c.scale(1, -1); c.drawImage(c.canvas, 0, 0, W, horizon, 0, 0, W, horizon); c.restore();
  for (let y = horizon; y < H; y += 5) { c.fillStyle = grey(0, 0.1 + rnd() * 0.28); c.fillRect(0, y, W, 2); }
  for (let i = 0; i < 16; i++) { const r = 8 + rnd() * 30; c.fillStyle = grey(255, 0.05 + rnd() * 0.12); c.beginPath(); c.arc(rnd() * W, rnd() * H * 0.95, r, 0, 7); c.fill(); }
  g = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.66); g.addColorStop(0, grey(0, 0)); g.addColorStop(1, grey(0, 0.6)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const d = c.getImageData(0, 0, W, H); // grain, on a slightly warm paper tone
  for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i] + (rnd() - 0.5) * 34; d.data[i] = v + 4; d.data[i + 1] = v; d.data[i + 2] = v - 8; }
  c.putImageData(d, 0, 0);
}

function start() {
  seed = seedFrom(ADDRESS) + shot * 7919;
  shot += shot ? 0 : seed % 3;
  shoot(scene.getContext("2d", { willReadFrequently: true }));
  const cx = rnd() * GW, cy = rnd() * GH;
  for (let i = 0; i < level.length; i++) {
    const x = i % GW, y = (i / GW) | 0;
    speed[i] = Math.max(0.6, 0.85 + 0.3 * Math.sin(x * 0.11 + cx) * Math.cos(y * 0.13 + cy) - 0.25 * Math.min(1, Math.hypot(x - cx, y - cy) / GW));
    level[i] = calm.matches ? 1 : -0.12;
  }
  again.hidden = true; note.textContent = calm.matches ? "Developed." : "Developing. Move across the paper to bring it up faster.";
  if (calm.matches) finish();
  paint(calm.matches ? 1 : 0); if (!calm.matches) wake();
}
function finish() { again.hidden = false; note.textContent = "Developed. Lovely shot of nothing."; }
function paint(done) {
  for (let i = 0; i < level.length; i++) { const v = Math.max(0, Math.min(1, level[i])); maskData.data[i * 4 + 3] = 255 * v * v * (3 - 2 * v); }
  maskCtx.putImageData(maskData, 0, 0);
  layerCtx.globalCompositeOperation = "copy"; layerCtx.imageSmoothingQuality = "high"; layerCtx.drawImage(mask, 0, 0, W, H);
  layerCtx.globalCompositeOperation = "source-in"; layerCtx.drawImage(scene, 0, 0);
  ctx.fillStyle = "#f1ece2"; ctx.fillRect(0, 0, W, H); ctx.drawImage(layer, 0, 0);
  // Safelight: red over everything until the print is done.
  ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 1 - done; ctx.fillStyle = "#c8321f"; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  if (light && done < 1) {
    const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, 150); g.addColorStop(0, "rgba(255,214,190,.32)"); g.addColorStop(1, "rgba(255,214,190,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  tray.style.setProperty("--red", (1 - done).toFixed(3));
}
let lights = 0;
function frame(t) {
  const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; let low = 9;
  for (let i = 0; i < level.length; i++) {
    let add = speed[i] * 0.18;
    if (light) { const dx = (i % GW) * 10 + 5 - light.x, dy = ((i / GW) | 0) * 10 + 5 - light.y; add += 1.5 * Math.exp(-(dx * dx + dy * dy) / 13000); }
    level[i] = Math.min(1.05, level[i] + add * dt); if (level[i] < low) low = level[i];
  }
  if (low >= 0.97) { if (!lights) finish(); lights = Math.min(1, lights + dt * 0.9); }
  paint(lights);
  if (lights >= 1) { running = false; return; }
  requestAnimationFrame(frame);
}
function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
tray.addEventListener("pointermove", (e) => { const b = canvas.getBoundingClientRect(); light = { x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.height) * H }; });
for (const n of ["pointerleave", "pointercancel"]) tray.addEventListener(n, () => { light = null; });
again.addEventListener("click", () => { shot++; lights = 0; start(); note.focus(); });
Promise.race([document.fonts.load("700 300px 'Chakra Petch'"), new Promise((r) => setTimeout(r, 1200))]).then(start, start);
`;
