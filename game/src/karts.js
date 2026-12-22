// Racers: state creation and the vector kart sprite (body, driver, spoiler,
// spinning wheels, boost flames, shield bubble, spin stars, name plate).
import { RACERS, clamp } from './config.js';

export function createRacers() {
  return RACERS.map((r, i) => ({
    ...r, id: i, isPlayer: i === 0,
    dist: -Math.floor(i / 2) * 900 - 400,       // staggered starting grid
    x: (i % 2 === 0 ? -0.42 : 0.42), speed: 0,
    lap: 1, finished: false, finishTime: 0, place: i + 1,
    item: null, boostT: 0, spinT: 0, shield: false, drift: 0, driftDir: 0,
    wobble: Math.random() * 9, aiItemT: 4 + Math.random() * 7, offroad: false,
  }));
}

export function drawKart(ctx, kart, cx, cy, scale, steer = 0, showName = true) {
  const w = 190 * scale, h = 118 * scale;
  if (!isFinite(w + h + cx + cy) || w < 4) return;
  ctx.save(); ctx.translate(cx, cy);
  if (kart.spinT > 0) ctx.rotate(Math.sin(kart.spinT * 14) * 0.55);
  ctx.rotate(clamp(steer, -1, 1) * 0.06 + (kart.driftDir || 0) * 0.16);
  // shadow
  ctx.fillStyle = 'rgba(20,10,40,.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.16, 0, 0, 7); ctx.fill();
  // boost flames
  if (kart.boostT > 0) for (const sx of [-0.26, 0.26]) {
    const fl = (0.7 + Math.random() * 0.6) * h;
    const g = ctx.createLinearGradient(0, -h * 0.18, 0, fl * 0.7);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#ff9e00'); g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(w * sx - w * 0.09, -h * 0.16); ctx.lineTo(w * sx + w * 0.09, -h * 0.16);
    ctx.lineTo(w * sx, fl * 0.72); ctx.closePath(); ctx.fill();
  }
  // rear wheels
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#191924'; rr(ctx, sx * w * 0.46 - w * 0.11, -h * 0.42, w * 0.22, h * 0.42, w * 0.06); ctx.fill();
    ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.arc(sx * w * 0.46, -h * 0.21, w * 0.055, 0, 7); ctx.fill();
    ctx.fillStyle = '#191924'; rr(ctx, sx * w * 0.38 - w * 0.07, -h * 0.78, w * 0.14, h * 0.3, w * 0.04); ctx.fill();
  }
  // body
  const body = ctx.createLinearGradient(0, -h, 0, 0);
  body.addColorStop(0, kart.color); body.addColorStop(1, kart.dark);
  ctx.fillStyle = body; rr(ctx, -w * 0.42, -h * 0.62, w * 0.84, h * 0.55, w * 0.16); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(ctx, -w * 0.1, -h * 0.62, w * 0.2, h * 0.55, w * 0.05); ctx.fill();
  // spoiler + exhausts
  ctx.fillStyle = kart.dark; rr(ctx, -w * 0.5, -h * 1.02, w, h * 0.13, w * 0.05); ctx.fill();
  ctx.fillRect(-w * 0.34, -h * 0.9, w * 0.07, h * 0.3); ctx.fillRect(w * 0.27, -h * 0.9, w * 0.07, h * 0.3);
  ctx.fillStyle = '#343a40';
  for (const sx of [-0.26, 0.26]) { ctx.beginPath(); ctx.arc(w * sx, -h * 0.18, w * 0.07, 0, 7); ctx.fill(); }
  // seat + driver + helmet
  ctx.fillStyle = '#2b2d42'; rr(ctx, -w * 0.24, -h * 0.95, w * 0.48, h * 0.42, w * 0.1); ctx.fill();
  ctx.fillStyle = kart.dark; rr(ctx, -w * 0.19, -h * 1.02, w * 0.38, h * 0.34, w * 0.09); ctx.fill();
  const helm = ctx.createRadialGradient(-w * 0.06, -h * 1.28, w * 0.03, 0, -h * 1.18, w * 0.24);
  helm.addColorStop(0, '#ffffff'); helm.addColorStop(0.35, kart.helmet); helm.addColorStop(1, kart.dark);
  ctx.fillStyle = helm; ctx.beginPath(); ctx.arc(0, -h * 1.18, w * 0.21, 0, 7); ctx.fill();
  ctx.fillStyle = '#14213d'; rr(ctx, -w * 0.17, -h * 1.24, w * 0.34, h * 0.13, w * 0.06); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(-w * 0.035, -h * 1.39, w * 0.07, h * 0.2);
  // shield bubble + spin stars
  if (kart.shield) {
    ctx.strokeStyle = 'rgba(120,230,255,.95)'; ctx.lineWidth = Math.max(2, w * 0.03);
    ctx.fillStyle = 'rgba(120,230,255,.16)';
    ctx.beginPath(); ctx.arc(0, -h * 0.62, w * 0.62, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (kart.spinT > 0) {
    ctx.fillStyle = '#ffd60a'; ctx.font = `bold ${Math.max(10, w * 0.16)}px system-ui`;
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) ctx.fillText('★', Math.cos(kart.spinT * 9 + i * 2.1) * w * 0.3, -h * 1.55 + Math.sin(kart.spinT * 9 + i * 2.1) * h * 0.12);
  }
  ctx.restore();
  if (showName && w > 46) {
    ctx.save(); ctx.font = `800 ${clamp(w * 0.13, 11, 19)}px system-ui`; ctx.textAlign = 'center';
    const label = `${kart.place}. ${kart.name}`;
    const tw = ctx.measureText(label).width + 16;
    ctx.fillStyle = kart.isPlayer ? 'rgba(255,207,63,.95)' : 'rgba(18,16,44,.78)';
    rr(ctx, cx - tw / 2, cy - h * 1.78 - 22, tw, 24, 12); ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#3a2400' : '#fff';
    ctx.fillText(label, cx, cy - h * 1.78 - 5); ctx.restore();
  }
}
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
