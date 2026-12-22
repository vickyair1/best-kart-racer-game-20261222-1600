// Scene renderer: sunset sky, volcano and sea backdrop, projected road
// segments with rumble strips and chequered finish, scenery sprites, glowing
// item boxes, boost pads, soap slicks, comets and every kart on track.
import { W, H, SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, DRAW_DIST, clamp } from './config.js';
import { wrapZ } from './track.js';
import { drawKart, rr } from './karts.js';

const project = (p, camX, camY, camZ) => {
  p.camera.x = (p.world.x || 0) - camX; p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
};

export function drawScene(ctx, G) {
  drawSky(ctx, G);
  const p = G.player, baseZ = wrapZ(G.track, p.dist);
  const baseSeg = G.track.segments[Math.floor(baseZ / SEG_LEN) % G.track.segments.length];
  const basePct = (baseZ % SEG_LEN) / SEG_LEN;
  const playerSeg = G.track.segments[Math.floor(wrapZ(G.track, p.dist + 900) / SEG_LEN) % G.track.segments.length];
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * ((wrapZ(G.track, p.dist + 900) % SEG_LEN) / SEG_LEN);
  let x = 0, dx = -(baseSeg.curve * basePct), maxY = H;
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = G.track.segments[(baseSeg.index + n) % G.track.segments.length];
    const looped = seg.index < baseSeg.index;
    const camZ = baseZ - (looped ? G.track.trackLength : 0);
    seg.looped = looped; seg.fog = Math.pow(n / DRAW_DIST, 2) * 0.75;
    seg.clip = maxY;
    project(seg.p1, p.x * ROAD_W - x, playerY + CAM_H, camZ);
    project(seg.p2, p.x * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawSegment(ctx, seg);
    maxY = seg.p1.screen.y; drawn.push(seg);
  }
  // Sprites, boxes and karts back to front.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    for (const s of seg.sprites) drawSprite(ctx, G, seg, s);
    if (seg.itemBox) for (const b of seg.itemBox) if (b.taken <= 0) drawItemBox(ctx, G, seg, b.x);
    if (seg.slick) drawSlick(ctx, seg);
  }
  const visible = G.racers.filter(k => !k.isPlayer)
    .map(k => ({ k, rel: relDist(G, k.dist, p.dist) }))
    .filter(o => o.rel > 150 && o.rel < (DRAW_DIST - 4) * SEG_LEN)
    .sort((a, b) => b.rel - a.rel);
  for (const { k, rel } of visible) {
    const seg = G.track.segments[Math.floor(wrapZ(G.track, k.dist) / SEG_LEN) % G.track.segments.length];
    const pct = (wrapZ(G.track, k.dist) % SEG_LEN) / SEG_LEN;
    const segX = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct;
    const segW = seg.p1.screen.w + (seg.p2.screen.w - seg.p1.screen.w) * pct;
    const sx = segX + k.x * segW;
    const sy = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
    if (!isFinite(sx + sy + segW) || sy > H + 80 || sy < 0 || sx < -220 || sx > W + 220) continue;
    drawKart(ctx, k, sx, sy, clamp(segW / 820, 0.04, 1.25), 0);
  }
  for (const c of G.comets) {
    const rel = relDist(G, c.dist, p.dist); if (rel < 0) continue;
    const kScale = 900 / Math.max(300, rel + 900);
    const cx = W / 2 + (c.x - p.x) * 420 * kScale, cy = H * 0.55 - 190 * kScale;
    ctx.fillStyle = '#ff9e00'; ctx.beginPath(); ctx.arc(cx, cy, clamp(34 * kScale, 4, 34), 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(cx, cy, clamp(17 * kScale, 2, 17), 0, 7); ctx.fill();
  }
  // Player kart, big at the bottom centre, leaning with steering and drift.
  const bounce = Math.sin(G.time * 22) * (p.speed > 0 ? 2.2 : 0.6) + (p.offroad ? Math.sin(G.time * 47) * 4 : 0);
  drawKart(ctx, p, W / 2, H - 18 + bounce, 1.38, G.input.steer, false);
  if (p.boostT > 0) drawSpeedLines(ctx, G);
  if (G.flash && G.flash.t > 0) drawFlash(ctx, G.flash.text);
}
export const relDist = (G, dist, from) => {
  let d = dist - from; const L = G.track.trackLength;
  if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d;
};

function drawSegment(ctx, seg) {
  const { p1, p2 } = seg, alt = seg.color === 0;
  const grass = seg.shortcut ? (alt ? '#e9c46a' : '#ddb04f') : (alt ? '#2a9d5c' : '#238a4f');
  ctx.fillStyle = grass; ctx.fillRect(0, p2.screen.y, W, p1.screen.y - p2.screen.y);
  // sand shoulder then rumble then asphalt
  poly(ctx, 0, p1.screen.y, W, p1.screen.y, W, p2.screen.y, 0, p2.screen.y, 'rgba(244,211,140,.0)');
  const r1 = p1.screen.w * 1.16, r2 = p2.screen.w * 1.16;
  poly(ctx, p1.screen.x - r1, p1.screen.y, p1.screen.x + r1, p1.screen.y,
       p2.screen.x + r2, p2.screen.y, p2.screen.x - r2, p2.screen.y, alt ? '#e63946' : '#f8f9fa');
  const road = seg.finish ? '#343a40' : (alt ? '#4a4e69' : '#43465f');
  poly(ctx, p1.screen.x - p1.screen.w, p1.screen.y, p1.screen.x + p1.screen.w, p1.screen.y,
       p2.screen.x + p2.screen.w, p2.screen.y, p2.screen.x - p2.screen.w, p2.screen.y, road);
  if (seg.finish) { // chequered finish line, readable at a glance
    const cells = 10;
    for (let i = 0; i < cells; i++) {
      const fx1 = p1.screen.x - p1.screen.w + (2 * p1.screen.w * i) / cells;
      const fx2 = p1.screen.x - p1.screen.w + (2 * p1.screen.w * (i + 1)) / cells;
      const gx1 = p2.screen.x - p2.screen.w + (2 * p2.screen.w * i) / cells;
      const gx2 = p2.screen.x - p2.screen.w + (2 * p2.screen.w * (i + 1)) / cells;
      poly(ctx, fx1, p1.screen.y, fx2, p1.screen.y, gx2, p2.screen.y, gx1, p2.screen.y,
        (i + seg.index) % 2 ? '#111' : '#fff');
    }
  } else if (alt) { // centre dashes + edge lines
    poly(ctx, p1.screen.x - p1.screen.w * 0.025, p1.screen.y, p1.screen.x + p1.screen.w * 0.025, p1.screen.y,
         p2.screen.x + p2.screen.w * 0.025, p2.screen.y, p2.screen.x - p2.screen.w * 0.025, p2.screen.y, '#ffe66d');
  }
  if (seg.boostPad) {
    poly(ctx, p1.screen.x - p1.screen.w * 0.55, p1.screen.y, p1.screen.x + p1.screen.w * 0.55, p1.screen.y,
         p2.screen.x + p2.screen.w * 0.55, p2.screen.y, p2.screen.x - p2.screen.w * 0.55, p2.screen.y, '#ff9e00');
    poly(ctx, p1.screen.x - p1.screen.w * 0.3, p1.screen.y, p1.screen.x + p1.screen.w * 0.3, p1.screen.y,
         p2.screen.x + p2.screen.w * 0.3, p2.screen.y, p2.screen.x - p2.screen.w * 0.3, p2.screen.y, '#fff3b0');
  }
  if (seg.fog > 0.02) { ctx.fillStyle = `rgba(255,183,140,${seg.fog * 0.55})`; ctx.fillRect(0, p2.screen.y, W, p1.screen.y - p2.screen.y); }
}
function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
}

function drawSky(ctx, G) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, '#2b1055'); g.addColorStop(0.42, '#7597de'); g.addColorStop(0.72, '#ff9a8b'); g.addColorStop(1, '#ffd6a5');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sun + clouds
  const sun = ctx.createRadialGradient(W * 0.78, H * 0.2, 8, W * 0.78, H * 0.2, 150);
  sun.addColorStop(0, 'rgba(255,243,176,1)'); sun.addColorStop(0.35, 'rgba(255,183,3,.85)'); sun.addColorStop(1, 'rgba(255,183,3,0)');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.2, 150, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.88)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 230 + G.time * (6 + i * 2)) % (W + 260)) - 130, cy = 52 + (i % 3) * 46;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24]]) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, 7); ctx.fill(); }
  }
  // volcano with lava cap, sea, layered hills
  ctx.fillStyle = '#5a4a7a'; ctx.beginPath();
  ctx.moveTo(W * 0.02, H * 0.55); ctx.lineTo(W * 0.24, H * 0.13); ctx.lineTo(W * 0.31, H * 0.13); ctx.lineTo(W * 0.52, H * 0.55); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff6d00'; ctx.beginPath();
  ctx.moveTo(W * 0.242, H * 0.132); ctx.lineTo(W * 0.308, H * 0.132); ctx.lineTo(W * 0.288, H * 0.2); ctx.lineTo(W * 0.264, H * 0.2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(W * 0.275 + Math.sin(G.time + i) * 9, H * (0.11 - i * 0.028), 15 + i * 8, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#118ab2'; ctx.fillRect(W * 0.55, H * 0.47, W * 0.45, H * 0.09);
  ctx.fillStyle = 'rgba(255,255,255,.65)';
  for (let i = 0; i < 12; i++) ctx.fillRect(W * 0.57 + ((i * 97 + G.time * 30) % (W * 0.4)), H * 0.485 + (i % 3) * 14, 34, 3);
  ctx.fillStyle = '#2d6a4f'; ctx.beginPath(); ctx.moveTo(0, H * 0.56);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H * 0.56 - 26 - Math.sin(x * 0.011 + 2) * 30);
  ctx.lineTo(W, H * 0.56); ctx.closePath(); ctx.fill();
}

function drawSprite(ctx, G, seg, s) {
  const sx = seg.p1.screen.x + s.offset * seg.p1.screen.w;
  const sy = seg.p1.screen.y, u = seg.p1.screen.w * 0.3;
  if (sx < -260 || sx > W + 260 || u < 2) return;
  ctx.save(); ctx.translate(sx, sy);
  if (s.kind === 'palm') {
    ctx.strokeStyle = '#7f5539'; ctx.lineWidth = Math.max(2, u * 0.05);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(u * 0.12, -u * 0.7, u * 0.3, -u * 1.15); ctx.stroke();
    ctx.strokeStyle = '#1b8a4b'; ctx.lineWidth = Math.max(2, u * 0.045);
    for (let i = 0; i < 6; i++) {
      const a = -0.3 - i * 0.42;
      ctx.beginPath(); ctx.moveTo(u * 0.3, -u * 1.15);
      ctx.quadraticCurveTo(u * 0.3 + Math.cos(a) * u * 0.55, -u * 1.15 + Math.sin(a) * u * 0.4 - u * 0.18,
        u * 0.3 + Math.cos(a) * u * 0.85, -u * 1.15 + Math.sin(a) * u * 0.55 + u * 0.22); ctx.stroke();
    }
    ctx.fillStyle = '#9c6644'; ctx.beginPath(); ctx.arc(u * 0.26, -u * 1.08, u * 0.07, 0, 7); ctx.fill();
  } else if (s.kind === 'grandstand') {
    ctx.fillStyle = '#e9ecef'; rr(ctx, -u * 1.5, -u * 1.25, u * 3, u * 1.25, u * 0.08); ctx.fill();
    ctx.fillStyle = '#e63946'; rr(ctx, -u * 1.62, -u * 1.48, u * 3.24, u * 0.28, u * 0.08); ctx.fill();
    const cols = ['#ffd60a', '#4cc9f0', '#ff4d6d', '#80ed99', '#fff'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 16; c++) {
      ctx.fillStyle = cols[(r * 7 + c * 3) % cols.length];
      ctx.beginPath(); ctx.arc(-u * 1.32 + c * u * 0.176, -u * (0.28 + r * 0.24) + Math.sin(G.time * 6 + c) * u * 0.02, u * 0.055, 0, 7); ctx.fill();
    }
  } else if (s.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e63946'; ctx.fillRect(-u * 0.22, -u * (0.4 + i * 0.42), u * 0.44, u * 0.42); }
    ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(0, -u * 2.62, u * 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#343a40'; ctx.beginPath(); ctx.moveTo(-u * 0.32, -u * 2.78); ctx.lineTo(u * 0.32, -u * 2.78); ctx.lineTo(0, -u * 3.15); ctx.closePath(); ctx.fill();
  } else if (s.kind === 'market' || s.kind === 'volcano-sign' || s.kind === 'sign' || s.kind === 'banner') {
    ctx.fillStyle = '#7f5539'; ctx.fillRect(-u * 0.05, -u * 1.1, u * 0.1, u * 1.1);
    ctx.fillStyle = s.kind === 'market' ? '#ff9e00' : '#ffd60a';
    rr(ctx, -u * 0.85, -u * 1.75, u * 1.7, u * 0.68, u * 0.1); ctx.fill();
    ctx.fillStyle = '#3a2400'; ctx.font = `900 ${Math.max(8, u * 0.34)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText(s.kind === 'market' ? 'MARKET' : s.kind === 'volcano-sign' ? 'EMBER COAST' : 'TURBO!', 0, -u * 1.28);
  } else if (s.kind === 'lantern') {
    ctx.fillStyle = '#343a40'; ctx.fillRect(-u * 0.04, -u * 1.3, u * 0.08, u * 1.3);
    const glow = ctx.createRadialGradient(0, -u * 1.42, 2, 0, -u * 1.42, u * 0.42);
    glow.addColorStop(0, 'rgba(255,214,10,.95)'); glow.addColorStop(1, 'rgba(255,214,10,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -u * 1.42, u * 0.42, 0, 7); ctx.fill();
  } else { // rock
    ctx.fillStyle = '#6c757d'; ctx.beginPath();
    ctx.moveTo(-u * 0.5, 0); ctx.lineTo(-u * 0.28, -u * 0.62); ctx.lineTo(u * 0.18, -u * 0.8); ctx.lineTo(u * 0.52, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#adb5bd'; ctx.beginPath();
    ctx.moveTo(-u * 0.28, -u * 0.62); ctx.lineTo(u * 0.18, -u * 0.8); ctx.lineTo(u * 0.1, -u * 0.3); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawItemBox(ctx, G, seg, x) {
  const sx = seg.p1.screen.x + x * seg.p1.screen.w;
  const bob = Math.sin(G.time * 4 + seg.index) * clamp(seg.p1.screen.w * 0.03, 1, 9);
  const sy = seg.p1.screen.y - seg.p1.screen.w * 0.22 - bob;
  const s = clamp(seg.p1.screen.w * 0.17, 6, 66);
  const g = ctx.createLinearGradient(sx, sy - s, sx, sy + s);
  g.addColorStop(0, '#ffe66d'); g.addColorStop(0.5, '#ff9e00'); g.addColorStop(1, '#e63946');
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.sin(G.time * 3 + seg.index) * 0.18);
  ctx.shadowColor = '#ffd60a'; ctx.shadowBlur = s * 0.45;
  ctx.fillStyle = g; rr(ctx, -s / 2, -s / 2, s, s, s * 0.2); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, s * 0.07);
  rr(ctx, -s / 2, -s / 2, s, s, s * 0.2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `900 ${s * 0.72}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('?', 0, s * 0.27); ctx.restore();
}
function drawSlick(ctx, seg) {
  const sx = seg.p1.screen.x + seg.slick.x * seg.p1.screen.w;
  ctx.fillStyle = 'rgba(120,230,255,.75)';
  ctx.beginPath(); ctx.ellipse(sx, seg.p1.screen.y, clamp(seg.p1.screen.w * 0.3, 5, 90), clamp(seg.p1.screen.w * 0.08, 2, 24), 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.ellipse(sx - 8, seg.p1.screen.y - 3, clamp(seg.p1.screen.w * 0.1, 2, 28), 4, 0, 0, 7); ctx.fill();
}
function drawSpeedLines(ctx, G) {
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + G.time * 2;
    const r1 = 300 + (i % 4) * 60, r2 = r1 + 90;
    ctx.beginPath();
    ctx.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 0.62);
    ctx.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2 * 0.62); ctx.stroke();
  }
}
export function drawFlash(ctx, text) {
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '900 54px system-ui';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(58,20,0,.85)';
  ctx.strokeText(text, W / 2, 150);
  const g = ctx.createLinearGradient(0, 105, 0, 155);
  g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#ff9e00');
  ctx.fillStyle = g; ctx.fillText(text, W / 2, 150); ctx.restore();
}
