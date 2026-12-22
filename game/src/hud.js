// HUD and screens: lap counter, position, item slot, speedometer, minimap
// with every kart as a coloured dot, live standings, title grid, countdown,
// pause and the finish podium with trophy.
import { W, H, TOTAL_LAPS, ITEMS, clamp, fmtTime, ordinal } from './config.js';
import { drawKart, rr } from './karts.js';

function panel(ctx, x, y, w, h, fill = 'rgba(18,14,48,.78)') {
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 16); ctx.stroke();
}
export function drawHud(ctx, G) {
  const p = G.player;
  // Position + lap, huge and readable when shrunk.
  panel(ctx, 22, 20, 252, 104);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd60a';
  ctx.font = '900 58px system-ui'; ctx.fillText(ordinal(p.place), 40, 82);
  ctx.fillStyle = '#fff'; ctx.font = '800 25px system-ui';
  ctx.fillText(`of ${G.racers.length}`, 150, 82);
  ctx.font = '900 30px system-ui'; ctx.fillStyle = '#7bf1ff';
  ctx.fillText(`LAP ${p.lap}/${TOTAL_LAPS}`, 40, 114);
  // Timer + best lap
  panel(ctx, W / 2 - 130, 18, 260, 62);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '900 34px system-ui';
  ctx.fillText(fmtTime(G.raceTime), W / 2, 60);
  // Item slot
  panel(ctx, W - 196, 20, 174, 104, p.item ? 'rgba(120,53,0,.88)' : 'rgba(18,14,48,.78)');
  ctx.textAlign = 'center';
  if (p.item) {
    ctx.font = '52px system-ui'; ctx.fillText(ITEMS[p.item].icon, W - 109, 76);
    ctx.fillStyle = '#ffd60a'; ctx.font = '900 19px system-ui';
    ctx.fillText(ITEMS[p.item].label, W - 109, 106);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '900 40px system-ui';
    ctx.fillText('?', W - 109, 76);
    ctx.font = '800 16px system-ui'; ctx.fillText('ITEM BOX →', W - 109, 104);
  }
  drawStandings(ctx, G); drawMinimap(ctx, G); drawSpeedo(ctx, G);
  if (p.drift > 0.1) { // drift charge bar
    panel(ctx, W / 2 - 150, H - 158, 300, 30);
    ctx.fillStyle = p.drift > 1 ? '#ff9e00' : '#4cc9f0';
    rr(ctx, W / 2 - 140, H - 150, 280 * clamp(p.drift / 1.6, 0, 1), 14, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(p.drift > 0.55 ? 'RELEASE SHIFT = BOOST!' : 'DRIFTING…', W / 2, H - 139);
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '700 16px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('↑ drive · ←→ steer · SHIFT drift · SPACE item · P pause · M mute', 24, H - 18);
}
function drawStandings(ctx, G) {
  panel(ctx, 22, 140, 196, 8 * 27 + 16);
  ctx.textAlign = 'left'; ctx.font = '800 19px system-ui';
  [...G.racers].sort((a, b) => a.place - b.place).forEach((k, i) => {
    const y = 168 + i * 27;
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(44, y - 6, 8, 0, 7); ctx.fill();
    ctx.fillStyle = k.isPlayer ? '#ffd60a' : '#fff';
    ctx.fillText(`${k.place}. ${k.name}`, 60, y);
  });
}
function drawMinimap(ctx, G) {
  const cx = W - 128, cy = H - 128, R = 92;
  panel(ctx, cx - R - 14, cy - R - 14, (R + 14) * 2, (R + 14) * 2, 'rgba(10,30,40,.72)');
  const pt = t => {
    const a = t * Math.PI * 2 - Math.PI / 2;
    const r = R * (0.78 + 0.2 * Math.sin(a * 3 + 1.2));
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.82];
  };
  ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = 13; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i <= 90; i++) { const [x, y] = pt(i / 90); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  ctx.strokeStyle = '#4a4e69'; ctx.lineWidth = 8; ctx.stroke();
  const [fx, fy] = pt(0);
  ctx.fillStyle = '#111'; ctx.fillRect(fx - 9, fy - 5, 9, 10);
  ctx.fillStyle = '#fff'; ctx.fillRect(fx, fy - 5, 9, 10);
  for (const k of G.racers) {
    const t = ((k.dist / G.track.trackLength) % 1 + 1) % 1;
    const [x, y] = pt(t);
    ctx.fillStyle = k.color; ctx.strokeStyle = k.isPlayer ? '#fff' : 'rgba(0,0,0,.5)';
    ctx.lineWidth = k.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(x, y, k.isPlayer ? 9 : 7, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('EMBER COAST', cx, cy + R + 6);
}
function drawSpeedo(ctx, G) {
  const kmh = Math.round(G.player.speed / 6200 * 168);
  panel(ctx, W - 372, H - 96, 150, 76);
  ctx.textAlign = 'center'; ctx.fillStyle = G.player.boostT > 0 ? '#ff9e00' : '#fff';
  ctx.font = '900 42px system-ui'; ctx.fillText(String(kmh), W - 297, H - 52);
  ctx.font = '800 15px system-ui'; ctx.fillStyle = '#7bf1ff';
  ctx.fillText(G.player.boostT > 0 ? 'km/h BOOST!' : 'km/h', W - 297, H - 30);
}
export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(16,8,44,.42)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui'; ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(58,20,0,.9)';
  ctx.strokeText('TURBO TUMBLE', W / 2, 128);
  const g = ctx.createLinearGradient(0, 55, 0, 135);
  g.addColorStop(0, '#fff3b0'); g.addColorStop(0.55, '#ffd60a'); g.addColorStop(1, '#ff6d00');
  ctx.fillStyle = g; ctx.fillText('TURBO TUMBLE', W / 2, 128);
  ctx.font = '900 34px system-ui'; ctx.fillStyle = '#7bf1ff';
  ctx.fillText('🏁  EMBER COAST GRAND PRIX  🏁', W / 2, 176);
  panel(ctx, W / 2 - 360, 196, 720, 118, 'rgba(18,14,48,.82)');
  ctx.fillStyle = '#fff'; ctx.font = '800 24px system-ui';
  ctx.fillText('3 laps · 8 karts · items, drifts & a golden shortcut', W / 2, 234);
  ctx.font = '700 21px system-ui'; ctx.fillStyle = '#ffe66d';
  ctx.fillText('↑/W drive    ←→/AD steer    SHIFT drift → boost    SPACE item', W / 2, 270);
  ctx.fillStyle = '#fff';
  ctx.fillText('Grab ? boxes: 🔥 boost · 🫧 shield · 🧼 slick · ☄️ comet', W / 2, 300);
  const pulse = 1 + Math.sin(G.time * 5) * 0.04;
  ctx.save(); ctx.translate(W / 2, 386); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e63946'; rr(ctx, -210, -38, 420, 76, 38); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, -210, -38, 420, 76, 38); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 38px system-ui';
  ctx.fillText('▶  START RACE', 0, 14); ctx.restore();
  ctx.font = '700 19px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.fillText('Click or press SPACE · cross the chequered finish first!', W / 2, 462);
}
export function drawCountdown(ctx, n) {
  ctx.textAlign = 'center'; ctx.font = '900 170px system-ui';
  ctx.lineWidth = 20; ctx.strokeStyle = 'rgba(58,20,0,.9)';
  const label = n > 0 ? String(n) : 'GO!';
  ctx.strokeText(label, W / 2, H / 2 - 40);
  ctx.fillStyle = n > 0 ? '#ffd60a' : '#80ed99'; ctx.fillText(label, W / 2, H / 2 - 40);
}
export function drawPodium(ctx, G) {
  ctx.fillStyle = 'rgba(16,8,44,.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui'; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(58,20,0,.9)';
  const title = G.player.place === 1 ? '🏆 YOU WIN!' : `🏁 ${ordinal(G.player.place)} PLACE`;
  ctx.strokeText(title, W / 2, 112); ctx.fillStyle = '#ffd60a'; ctx.fillText(title, W / 2, 112);
  ctx.font = '800 27px system-ui'; ctx.fillStyle = '#fff';
  ctx.fillText(`Ember Coast Grand Prix · your time ${fmtTime(G.player.finishTime)}`, W / 2, 154);
  const sorted = [...G.racers].sort((a, b) => a.place - b.place);
  const spots = [[W / 2, 430, 1.25, 190], [W / 2 - 300, 478, 1.0, 132], [W / 2 + 300, 478, 1.0, 92]];
  spots.forEach(([x, y, s, ph], i) => {
    const k = sorted[i]; if (!k) return;
    ctx.fillStyle = ['#ffd60a', '#ced4da', '#e09f3e'][i];
    rr(ctx, x - 110, y, 220, ph, 10); ctx.fill();
    ctx.fillStyle = 'rgba(58,20,0,.85)'; ctx.font = '900 64px system-ui';
    ctx.fillText(String(i + 1), x, y + 76);
    drawKart(ctx, k, x, y - 6, s, 0, false);
    ctx.fillStyle = '#fff'; ctx.font = '900 26px system-ui';
    ctx.fillText(k.name, x, y - 196 * s);
  });
  panel(ctx, W / 2 - 250, 592, 500, 92, 'rgba(18,14,48,.85)');
  ctx.fillStyle = '#fff'; ctx.font = '800 22px system-ui';
  sorted.slice(3).forEach((k, i) =>
    ctx.fillText(`${k.place}. ${k.name}`, W / 2 - 150 + (i % 3) * 150, 628 + Math.floor(i / 3) * 32));
  ctx.fillStyle = '#ffe66d'; ctx.font = '900 23px system-ui';
  ctx.fillText('Press R or click to race again', W / 2, 706);
}
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(16,8,44,.6)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '900 72px system-ui';
  ctx.fillText('⏸ PAUSED', W / 2, H / 2);
  ctx.font = '800 26px system-ui'; ctx.fillText('P to resume · R to restart', W / 2, H / 2 + 56);
}
