// Browser code for the planet page, sent inline. Keep it free of backticks and dollar-brace.
export default String.raw`
function seedFrom(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
function randomFrom(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const KINDS = [
  { kind: "Ice world", hue: [185, 215], sat: 42, plant: "crystal", bumps: 1.1 },
  { kind: "Jungle world", hue: [95, 160], sat: 45, plant: "tree", bumps: 0.9 },
  { kind: "Desert world", hue: [18, 45], sat: 55, plant: "cactus", bumps: 0.6 },
  { kind: "Mushroom world", hue: [265, 320], sat: 42, plant: "mushroom", bumps: 0.8 },
  { kind: "Crystal world", hue: [225, 280], sat: 50, plant: "crystal", bumps: 1.3 },
  { kind: "Volcanic world", hue: [345, 372], sat: 45, plant: "spire", bumps: 1.5 },
  { kind: "Moss world", hue: [60, 110], sat: 38, plant: "mushroom", bumps: 0.7 },
];
const WORLD = 5200;
// The same name always gives the same planet.
function planetFrom(name) {
  const r = randomFrom(seedFrom(name.toLowerCase()));
  const k = KINDS[Math.floor(r() * KINDS.length)];
  const p = { name, kind: k.kind, plant: k.plant, sat: k.sat };
  p.hue = k.hue[0] + r() * (k.hue[1] - k.hue[0]);
  p.sky = p.hue + 120 + r() * 120;
  p.gravity = Math.round((0.2 + r() * 1.2) * 10) / 10;
  p.moons = Array.from({ length: Math.floor(r() * 4) }, () => ({ x: r(), y: 0.08 + r() * 0.3, size: 14 + r() * 40, hue: r() * 360 }));
  p.ring = r() < 0.4 ? 0.12 + r() * 0.2 : 0;
  p.waves = [1, 2, 3, 5, 8, 13].map((n) => ({ n, size: (k.bumps * 85 * (0.4 + r())) / Math.pow(n, 0.85), at: r() * 6.283 }));
  p.plants = Array.from({ length: 60 }, () => ({ x: r() * WORLD, size: 0.5 + r() * 1.1, tint: r() * 40 - 20, lean: r() - 0.5 }))
    .filter((f) => f.x > 420 && f.x < WORLD - 320);
  p.landmark = ["onion", "lighthouse", "pod"][Math.floor(r() * 3)];
  return p;
}
function groundAt(p, x) {
  let y = 0;
  for (const w of p.waves) y += Math.sin((x / WORLD) * 6.28318530718 * w.n + w.at) * w.size;
  return y;
}
function planetFacts(p) {
  const m = p.moons.length;
  return p.kind + " · " + p.gravity.toFixed(1) + " g · " + (m ? m + (m > 1 ? " moons" : " moon") : "no moons") + " · population 0";
}
//--- everything above has no DOM and is unit tested

const canvas = document.getElementById("sky"), ctx = canvas.getContext("2d");
const facts = document.getElementById("facts"), world = document.getElementById("world"), form = document.getElementById("visit");
const light = matchMedia("(prefers-color-scheme: light)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.classList.add("js");

const sprites = {};
let waiting = 0;
for (const [name, src] of Object.entries(SPRITES)) {
  const im = new Image(); waiting++;
  im.onload = () => { waiting--; wake(); };
  im.src = src; sprites[name] = im;
}
// Body centre in each picture. All of them face left.
const BODY = { idle: 70, run1: 62, run2: 66, run3: 66, run4: 60, jump: 58, hurt: 62, victory: 78, camera: 98 };

let W = 0, H = 0, planet, stars = [];
const her = { x: 0, y: 200, vx: 0, vy: 0, face: 1, tilt: 0, step: 0, hurt: 0, joy: 0, idle: 0, thrust: 0, grounded: false };
const cam = { x: 0, y: 0 };
const puffs = [], keys = {};
let pointer = null, flash = 0, clock = 0, last = 0, running = false, foundLandmark = false;

const wrap = (d) => { d %= WORLD; return d > WORLD / 2 ? d - WORLD : d < -WORLD / 2 ? d + WORLD : d; };
const hsl = (h, s, l, a) => "hsl(" + h + " " + s + "% " + l + "% / " + (a === undefined ? 1 : a) + ")";
const small = () => W < 600;
const size = () => (small() ? 0.5 : 0.64);
const baseline = () => H * (small() ? 0.8 : 0.76);
const bend = (sx) => Math.pow(sx - W / 2, 2) * 0.00011;
const toX = (x) => wrap(x - cam.x) + W / 2;
const toY = (y, sx) => baseline() - (y - cam.y) + bend(sx);

function land(name) {
  planet = planetFrom(name);
  Object.assign(her, { x: small() ? -90 : -170, vx: 0, vy: 0, face: 1, tilt: 0, hurt: 0, joy: 0, idle: 0 });
  her.y = groundAt(planet, her.x) + (calm.matches ? 0 : small() ? 110 : 260);
  cam.x = her.x + 90; cam.y = groundAt(planet, her.x);
  puffs.length = 0; foundLandmark = false;
  world.textContent = name; facts.textContent = planetFacts(planet);
  const r = randomFrom(seedFrom(name + "*"));
  stars = Array.from({ length: 170 }, () => ({ x: r(), y: r(), s: 0.5 + r() * 1.5, t: r() * 6 }));
  wake();
}

function resize() {
  const box = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  W = box.width; H = box.height;
  canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  wake();
}

function update(dt) {
  let ax = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), ay = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
  if (pointer) {
    const sx = toX(her.x), dx = pointer.x - sx, dy = toY(her.y, sx) - 60 * size() - pointer.y, far = Math.hypot(dx, dy);
    const pull = Math.min(1, far / 130);
    if (far > 8) { ax = (dx / far) * pull; ay = (dy / far) * pull; }
  }
  const flying = ax !== 0 || ay !== 0, floor = groundAt(planet, her.x);
  const onlyWalk = her.grounded && ay <= 0.25 && ax !== 0;
  her.vx += ax * (onlyWalk ? 900 : 1150) * dt;
  her.vy += ((ay > 0.05 || (flying && !onlyWalk) ? ay * 1150 : ay * 500) - (ay > 0.05 ? 0 : 420 * (0.45 + planet.gravity * 0.6))) * dt;
  const drag = Math.exp(-dt * (her.grounded && !ax ? 6 : 1.7));
  her.vx *= drag; her.vy *= Math.exp(-dt * 1.3);
  her.x += her.vx * dt; her.y += her.vy * dt;
  if (her.y > floor + 1500) { her.y = floor + 1500; her.vy = Math.min(her.vy, 0); }
  const now = groundAt(planet, her.x);
  if (her.y <= now + (her.grounded && ay <= 0.05 ? 7 : 0)) {
    if (!her.grounded && her.vy < -330) { her.hurt = 0.9; puff(10, 1.6); }
    her.y = now; her.vy = 0; her.grounded = true;
  } else her.grounded = false;
  her.thrust += ((ay > 0.05 || (!her.grounded && flying) ? 1 : 0) - her.thrust) * Math.min(1, dt * 10);
  if (Math.abs(her.vx) > 25) her.face = her.vx > 0 ? 1 : -1;
  const lean = her.grounded ? 0 : Math.max(-0.5, Math.min(0.5, her.vx / 900));
  her.tilt += (lean - her.tilt) * Math.min(1, dt * 7);
  her.step += Math.abs(her.vx) * dt * 0.032;
  her.hurt = Math.max(0, her.hurt - dt); her.joy = Math.max(0, her.joy - dt);
  her.idle = her.grounded && !flying && Math.abs(her.vx) < 12 ? her.idle + dt : 0;
  if (her.idle > 5 && her.idle - dt <= 5 && !calm.matches) flash = 1;
  if (her.idle > 7) her.idle = 0;
  flash = Math.max(0, flash - dt * 2.4);
  if (!foundLandmark && Math.abs(wrap(her.x - WORLD / 2)) < 120 && her.grounded) { foundLandmark = true; her.joy = 2.2; }
  if (her.thrust > 0.4 && Math.random() < dt * 40) puff(1, 0.7);
  for (let i = puffs.length; i--;) {
    const f = puffs[i]; f.life -= dt * 1.5; f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.life <= 0) puffs.splice(i, 1);
  }
  const ease = Math.min(1, dt * 3.5);
  cam.x += wrap(her.x + her.vx * 0.28 - cam.x) * ease;
  cam.y += (Math.max(now * 0.8, her.y - H * (small() ? 0.12 : 0.26)) - cam.y) * ease;
}
function puff(n, s) {
  if (puffs.length > 90) return;
  while (n--) puffs.push({ x: her.x - her.face * 18 + (Math.random() - 0.5) * 24, y: her.y + 4, vx: her.vx * 0.2 + (Math.random() - 0.5) * 90 * s, vy: -30 + Math.random() * 40 * s, life: 1, s: (3 + Math.random() * 6) * s });
}

function draw() {
  const day = light.matches, p = planet;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, day ? hsl(p.sky, 60, 78) : hsl(p.sky, 45, 6));
  g.addColorStop(0.75, day ? hsl(p.hue, 70, 90) : hsl(p.sky + 25, 48, 19));
  g.addColorStop(1, day ? hsl(p.hue, 70, 86) : hsl(p.hue, 50, 30));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const lift = cam.y * 0.06;
  for (const s of stars) {
    const x = (((s.x * W * 1.3 - cam.x * 0.03) % (W * 1.3)) + W * 1.3) % (W * 1.3);
    ctx.globalAlpha = (day ? 0.5 : 0.85) * (calm.matches ? 0.8 : 0.6 + 0.4 * Math.sin(clock * 1.5 + s.t));
    ctx.fillStyle = day ? "#fff" : "#e8ecff"; ctx.fillRect(x, s.y * H * 0.85 + lift * 0.5, s.s, s.s);
  }
  ctx.globalAlpha = 1;
  if (p.ring) {
    ctx.save(); ctx.translate(W * 0.55, H * 1.1 + lift); ctx.rotate(-0.22);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = hsl(p.hue + 30 + i * 9, 60, day ? 72 : 62, 0.32 - i * 0.05); ctx.lineWidth = 16 - i * 3;
      ctx.beginPath(); ctx.ellipse(0, 0, W * 0.85 + i * 24, H * (0.75 + p.ring) + i * 22, 0, 3.3, 6.2); ctx.stroke();
    }
    ctx.restore();
  }
  for (const m of p.moons) {
    const span = W + 200, x = (((m.x * span - cam.x * 0.05) % span) + span) % span - 100, y = H * m.y + 30 + lift;
    ctx.fillStyle = hsl(m.hue, 28, day ? 88 : 70); ctx.beginPath(); ctx.arc(x, y, m.size, 0, 7); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = hsl(m.hue, 30, day ? 78 : 38, 0.75);
    ctx.beginPath(); ctx.arc(x + m.size * 0.55, y + m.size * 0.2, m.size, 0, 7); ctx.fill(); ctx.restore();
  }
  hills(0.22, 150, 0.8, day ? hsl(p.hue + 20, p.sat * 0.6, 78) : hsl(p.sky + 35, 36, 23));
  hills(0.45, 75, 1.1, day ? hsl(p.hue + 10, p.sat * 0.8, 68) : hsl(p.hue + 15, p.sat * 0.8, 21));

  for (const f of p.plants) at(f.x, 160, () => plant(f, day), f.lean * 0.12);
  at(110, 330, () => sign(day), 0);
  at(WORLD / 2, 260, () => landmark(p.landmark, day), 0);

  ctx.beginPath(); ctx.moveTo(-5, H + 5);
  for (let sx = -5; sx <= W + 10; sx += 7) ctx.lineTo(sx, toY(groundAt(p, cam.x + sx - W / 2), sx));
  ctx.lineTo(W + 10, H + 5); ctx.closePath();
  const soil = ctx.createLinearGradient(0, H * 0.55, 0, H);
  soil.addColorStop(0, hsl(p.hue, p.sat, day ? 55 : 32)); soil.addColorStop(1, hsl(p.hue - 12, p.sat, day ? 36 : 12));
  ctx.fillStyle = soil; ctx.fill();
  ctx.strokeStyle = hsl(p.hue + 8, p.sat + 20, day ? 70 : 56); ctx.lineWidth = 4; ctx.stroke();

  for (const f of puffs) {
    const sx = toX(f.x); ctx.globalAlpha = f.life * 0.5; ctx.fillStyle = day ? "#ffffff" : "#8df3ff";
    ctx.beginPath(); ctx.arc(sx, toY(f.y, sx), f.s * (1.6 - f.life), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  museku();
}
function hills(speed, up, amp, colour) {
  ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(-5, H + 5);
  for (let sx = -5; sx <= W + 12; sx += 12) {
    const x = cam.x * speed + sx * 1.4 + up * 31;
    ctx.lineTo(sx, baseline() - up * (small() ? 0.6 : 1) - groundAt(planet, x) * amp * 0.55 + cam.y * speed * 0.8 + bend(sx) * 0.8);
  }
  ctx.lineTo(W + 12, H + 5); ctx.fill();
}
function at(x, margin, paint, lean) {
  const sx = toX(x); if (sx < -margin || sx > W + margin) return;
  const k = small() ? 0.72 : 1;
  ctx.save(); ctx.translate(sx, toY(groundAt(planet, x), sx) + 3); ctx.rotate(lean + (sx - W / 2) * 0.00022); ctx.scale(k, k); paint(); ctx.restore();
}
function shape(points, colour) {
  ctx.fillStyle = colour; ctx.beginPath();
  points.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill();
}
function plant(f, day) {
  const p = planet, h = p.hue + f.tint, l = day ? 46 : 38;
  ctx.scale(f.size, f.size);
  if (p.plant === "crystal") {
    for (const c of [[-16, 40, -0.35], [0, 72, 0], [15, 48, 0.3]]) {
      ctx.save(); ctx.translate(c[0], 4); ctx.rotate(c[2]);
      shape([[-8, 0], [-9, -c[1] * 0.7], [0, -c[1]], [0, 0]], hsl(h + 20, 60, l + 26)); shape([[0, 0], [0, -c[1]], [9, -c[1] * 0.7], [8, 0]], hsl(h + 20, 55, l + 8));
      ctx.restore();
    }
  } else if (p.plant === "tree") {
    shape([[-5, 2], [-3, -46], [3, -46], [5, 2]], hsl(25, 30, l - 12));
    for (let i = 0; i < 3; i++) shape([[-34 + i * 7, -28 - i * 24], [0, -82 - i * 22], [34 - i * 7, -28 - i * 24]], hsl(h, 42, l - 6 + i * 8));
  } else if (p.plant === "cactus") {
    ctx.strokeStyle = hsl(140 + f.tint, 35, l); ctx.lineCap = ctx.lineJoin = "round"; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -66); ctx.stroke(); ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-20, -26); ctx.lineTo(-20, -46); ctx.moveTo(0, -34); ctx.lineTo(19, -36); ctx.lineTo(19, -56); ctx.stroke();
  } else if (p.plant === "mushroom") {
    shape([[-6, 2], [-4, -40], [4, -40], [6, 2]], hsl(h, 20, l + 34));
    ctx.fillStyle = hsl(h + 25, 58, l + 14); ctx.beginPath(); ctx.ellipse(0, -38, 32, 26, 0, 3.14, 6.283); ctx.fill();
    ctx.fillStyle = hsl(h, 40, 86, 0.8); for (const d of [[-15, -47, 4], [2, -55, 5], [16, -45, 3]]) { ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, 7); ctx.fill(); }
  } else {
    shape([[-20, 3], [-7, -56], [2, -86], [6, -40], [18, 3]], hsl(p.hue, 25, l - 12)); shape([[2, -86], [6, -40], [18, 3], [4, 3]], hsl(p.hue + 15, 70, l + 12));
  }
}
function sign(day) {
  ctx.fillStyle = day ? "#414a78" : "#262d52"; ctx.fillRect(-86, -70, 7, 74); ctx.fillRect(79, -70, 7, 74);
  ctx.fillStyle = day ? "#0b1030" : "#0b0e1a"; ctx.strokeStyle = day ? "#6c76a8" : "#6370b6"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-118, -172, 236, 108, 10); ctx.fill(); ctx.stroke();
  ctx.font = "700 92px 'Chakra Petch', Rajdhani, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = "#00e5ff"; ctx.shadowBlur = 22; ctx.fillStyle = "#19e6ff"; ctx.fillText("404", 0, -114); ctx.shadowBlur = 0;
}
function landmark(kind, day) {
  if (kind === "onion") { // a giant spring onion, like the Y in her hair
    ctx.lineCap = "round";
    [[-34, -250], [6, -290], [44, -244]].forEach((q, i) => {
      ctx.strokeStyle = hsl(112, 48, 30 + i * 8); ctx.lineWidth = 22;
      ctx.beginPath(); ctx.moveTo(0, -120); ctx.quadraticCurveTo(q[0] * 0.3, -190, q[0], q[1]); ctx.stroke();
    });
    ctx.fillStyle = "#f0f4e4"; ctx.beginPath(); ctx.roundRect(-17, -138, 34, 150, 14); ctx.fill();
  } else if (kind === "lighthouse") {
    if (!day) { const b = ctx.createLinearGradient(0, 0, 260, 0); b.addColorStop(0, "rgba(255,236,170,.55)"); b.addColorStop(1, "rgba(255,236,170,0)"); shape([[0, -204], [260, -262], [260, -146]], b); }
    shape([[-30, 4], [-18, -186], [18, -186], [30, 4]], "#e8ecff"); shape([[-26, -60], [-22, -112], [22, -112], [26, -60]], "#c9304f");
    ctx.fillStyle = "#121629"; ctx.fillRect(-24, -192, 48, 8); ctx.fillStyle = "#ffecaa"; ctx.fillRect(-13, -216, 26, 24); shape([[-20, -216], [0, -240], [20, -216]], "#c9304f");
  } else {
    ctx.rotate(-0.3); ctx.fillStyle = "#aab2d8"; ctx.beginPath(); ctx.ellipse(0, -50, 48, 72, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#6370b6"; ctx.beginPath(); ctx.ellipse(14, -46, 32, 68, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#05060d"; ctx.beginPath(); ctx.arc(-4, -68, 21, 0, 7); ctx.fill(); ctx.fillStyle = "#19e6ff"; ctx.beginPath(); ctx.arc(-4, -68, 14, 0, 7); ctx.fill();
    shape([[-44, -14], [-74, 24], [-28, 18]], "#c9304f"); shape([[44, -14], [70, 26], [28, 18]], "#c9304f");
  }
}
function museku() {
  if (waiting) return;
  const moving = Math.abs(her.vx) > 25;
  let pose = "idle";
  if (her.hurt) pose = "hurt"; else if (her.joy && her.grounded) pose = "victory";
  else if (!her.grounded) pose = calm.matches || Math.sin(clock * 11) > 0 ? "jump" : "run4";
  else if (moving) pose = ["run1", "run2", "run3", "run4"][Math.floor(her.step) % 4];
  else if (her.idle > 4) pose = "camera";
  const im = sprites[pose], k = size(), sx = toX(her.x), floorY = toY(groundAt(planet, her.x), sx), high = Math.max(0, her.y - groundAt(planet, her.x));
  const bob = her.grounded || calm.matches ? 0 : Math.sin(clock * 5) * 2;
  ctx.fillStyle = "rgba(2,3,8," + Math.max(0, 0.4 - high / 900) + ")";
  ctx.beginPath(); ctx.ellipse(sx, floorY + 3, 40 * k * (1 + high / 500), 7 * k, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(sx, toY(her.y, sx) + bob + 4 - (her.grounded ? 0 : 12)); ctx.rotate(her.tilt); ctx.scale(pose === "idle" ? k : -her.face * k, k); // idle faces the front: never mirror her clips
  if (!her.grounded) { flame(46, -16, -0.5); flame(-16, -4, 0); }
  ctx.drawImage(im, -BODY[pose], -im.height);
  if (flash > 0 && pose === "camera") {
    const b = ctx.createRadialGradient(-80, -112, 0, -80, -112, 150); b.addColorStop(0, "rgba(255,255,255," + flash + ")"); b.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = b; ctx.fillRect(-240, -270, 320, 320);
  }
  ctx.restore();
}
function flame(x, y, turn) {
  const n = (22 + her.thrust * 46) * (calm.matches ? 1 : 0.85 + Math.random() * 0.3);
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  const g = ctx.createLinearGradient(0, 0, 0, n); g.addColorStop(0, "#ffffff"); g.addColorStop(0.3, "#19e6ff"); g.addColorStop(1, "rgba(0,229,255,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-5, n * 0.5, 0, n); ctx.quadraticCurveTo(5, n * 0.5, 8, 0); ctx.fill(); ctx.restore();
}

function frame(t) {
  const dt = Math.min(0.033, (t - last) / 1000 || 0); last = t; clock += dt;
  update(dt); draw();
  // With reduced motion, stop drawing once she has settled and nobody is steering.
  const busy = pointer || keys.up || keys.down || keys.left || keys.right || !her.grounded || Math.abs(her.vx) > 2 || puffs.length || her.hurt || her.joy;
  if (calm.matches && !busy) { running = false; her.idle = 0; return; }
  requestAnimationFrame(frame);
}
function wake() { if (!running && planet && W) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

const MAP = { ArrowUp: "up", KeyW: "up", Space: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
addEventListener("keydown", (e) => {
  const k = MAP[e.code]; if (!k || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, button, a")) return;
  e.preventDefault(); keys[k] = true; wake();
});
addEventListener("keyup", (e) => { if (MAP[e.code]) keys[MAP[e.code]] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; pointer = null; });
const aim = (e) => { const b = canvas.getBoundingClientRect(); pointer = { x: e.clientX - b.left, y: e.clientY - b.top }; wake(); };
canvas.addEventListener("pointerdown", (e) => { if (document.activeElement) document.activeElement.blur(); canvas.setPointerCapture(e.pointerId); aim(e); });
canvas.addEventListener("pointermove", (e) => { if (pointer) aim(e); });
for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { pointer = null; });
form.addEventListener("submit", (e) => {
  e.preventDefault(); const field = form.elements.planet, name = field.value.trim().slice(0, 40);
  if (name) { land(name); field.value = ""; field.blur(); }
});
light.addEventListener("change", wake); calm.addEventListener("change", wake);
new ResizeObserver(resize).observe(canvas);
resize(); land(PLANET);
document.fonts.load("700 92px 'Chakra Petch'").then(wake, () => {});
`;
