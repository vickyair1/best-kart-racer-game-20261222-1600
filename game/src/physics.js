// Driving model: acceleration, centrifugal push in curves, off-road drag,
// drift-to-boost, kart bumps, item pickups, laps, places and AI rivals that
// follow racing lines, dodge slicks and rubber-band gently for close races.
import { MAX_SPEED, TOTAL_LAPS, clamp, overlap } from './config.js';
import { findSegment, wrapZ } from './track.js';
import { rollItem, useItem, hitKart } from './items.js';

export function updatePlaces(G) {
  [...G.racers].sort((a, b) => (b.finished - a.finished)
    || (a.finished && b.finished ? a.finishTime - b.finishTime : b.dist - a.dist))
    .forEach((k, i) => { k.place = i + 1; });
}

export function updatePlayer(G, dt) {
  const p = G.player, seg = findSegment(G.track, wrapZ(G.track, p.dist));
  const speedPct = p.speed / MAX_SPEED, steer = G.input.steer;
  const dx = dt * 2.1 * (0.35 + speedPct);
  // Drift: hold Shift while steering to charge, release for a boost burst.
  if (G.input.drift && steer !== 0 && speedPct > 0.35 && p.spinT <= 0) {
    p.driftDir = steer; p.drift = Math.min(1.6, p.drift + dt);
    p.x += steer * dx * 1.25;
    if (p.drift > 0.55 && Math.random() < 0.5) G.particles.push(spark(p));
  } else {
    if (p.drift > 0.55) { p.boostT = Math.max(p.boostT, 0.7 + p.drift * 0.7); G.audio.boost(); G.flash = { text: 'DRIFT BOOST!', t: 0.9 }; }
    p.drift = 0; p.driftDir = 0; p.x += steer * dx;
  }
  p.x -= dx * speedPct * seg.curve * 0.18; // centrifugal push
  p.x = clamp(p.x, -2.4, 2.4);
  p.offroad = Math.abs(p.x) > 1 && !seg.shortcut;
  const top = MAX_SPEED * (p.boostT > 0 ? 1.27 : 1) * (p.offroad ? 0.55 : 1);
  if (p.spinT > 0) p.speed = Math.max(0, p.speed - MAX_SPEED * dt * 1.6);
  else if (G.input.throttle || G.autoDrive) p.speed += MAX_SPEED * dt * (p.boostT > 0 ? 0.85 : 0.42);
  else if (G.input.brake) p.speed -= MAX_SPEED * dt * 0.9;
  else p.speed -= MAX_SPEED * dt * 0.16;
  if (seg.boostPad && Math.abs(p.x) < 0.55 && p.speed > MAX_SPEED * 0.3) {
    if (p.boostT <= 0) G.flash = { text: 'BOOST PAD!', t: 0.8 };
    p.boostT = Math.max(p.boostT, 1.1);
  }
  if (seg.shortcut && Math.abs(p.x) > 1 && p.boostT <= 0) G.flash = { text: 'GOLDEN SHORTCUT!', t: 0.7 };
  p.speed = clamp(p.speed, 0, Math.max(top, p.speed - MAX_SPEED * dt * 0.8));
  advance(G, p, dt);
  checkPickups(G, p, seg);
  // Bump rivals: a nudge, never a wall.
  for (const k of G.racers) {
    if (k === p || Math.abs(k.dist - p.dist) > 650) continue;
    if (overlap(p.x, 0.55, k.x, 0.55, 0.9) && Math.abs(k.dist - p.dist) < 420) {
      p.x += (p.x < k.x ? -1 : 1) * dt * 1.4; k.x += (k.x < p.x ? -1 : 1) * dt * 0.8;
      if (p.speed > k.speed) { p.speed *= 0.985; G.audio.bump(); }
    }
  }
}

export function updateAI(G, dt) {
  for (const k of G.racers) {
    if (k.isPlayer || k.finished) continue;
    const seg = findSegment(G.track, wrapZ(G.track, k.dist + 1600));
    const rubber = clamp(1 + (G.player.dist - k.dist) / 300000, 0.985, 1.02);
    let top = MAX_SPEED * k.skill * rubber * (k.boostT > 0 ? 1.27 : 1);
    top *= 1 - Math.min(0.24, Math.abs(seg.curve) * 0.026); // brake for bends
    if (k.spinT > 0) k.speed = Math.max(0, k.speed - MAX_SPEED * dt * 1.6);
    else k.speed += clamp(top - k.speed, -MAX_SPEED * dt * 0.7, MAX_SPEED * dt * 0.36);
    // Racing line: apex inside the bend, wander a little, dodge slicks.
    let targetX = clamp(-seg.curve * 0.16, -0.72, 0.72) + Math.sin(G.time * 0.6 + k.wobble) * 0.22;
    const here = findSegment(G.track, wrapZ(G.track, k.dist));
    if (here.slick && Math.abs(here.slick.x - k.x) < 0.5) targetX = here.slick.x + (k.x < here.slick.x ? -0.8 : 0.8);
    k.x += clamp(targetX - k.x, -dt * 1.1, dt * 1.1);
    k.offroad = Math.abs(k.x) > 1 && !here.shortcut;
    advance(G, k, dt);
    checkPickups(G, k, here);
    k.aiItemT -= dt;
    if (k.item && k.aiItemT <= 0) { useItem(G, k); k.aiItemT = 5 + Math.random() * 8; }
  }
}

function advance(G, k, dt) {
  const before = Math.floor(k.dist / G.track.trackLength);
  k.dist += k.speed * dt;
  k.boostT = Math.max(0, k.boostT - dt);
  k.spinT = Math.max(0, k.spinT - dt);
  const after = Math.floor(k.dist / G.track.trackLength);
  k.lap = clamp(after + 1, 1, TOTAL_LAPS);
  if (after > before && after >= TOTAL_LAPS && !k.finished) {
    k.finished = true; k.finishTime = G.time;
    if (k.isPlayer) G.onPlayerFinish();
  } else if (k.isPlayer && after > before && after >= 1 && after < TOTAL_LAPS) {
    G.flash = { text: after === TOTAL_LAPS - 1 ? 'FINAL LAP!' : `LAP ${after + 1}`, t: 1.6 };
    G.audio.count(true);
  }
}

function checkPickups(G, k, seg) {
  if (seg.itemBox && !k.item) for (const box of seg.itemBox) {
    if (box.taken <= 0 && overlap(k.x, 0.5, box.x, 0.42, 1)) {
      box.taken = 6; k.item = rollItem(k.place, G.racers.length);
      if (k.isPlayer) { G.audio.pickup(); G.flash = { text: 'ITEM GET!', t: 0.8 }; }
      break;
    }
  }
  if (seg.slick && seg.slick.owner !== k.id && overlap(k.x, 0.5, seg.slick.x, 0.5, 0.85)) {
    hitKart(G, k, 'SOAP SLICK!'); seg.slick = null;
  }
}
function spark(p) {
  return { x: p.x, dist: p.dist, vx: (Math.random() - 0.5) * 2, life: 0.4, color: p.drift > 1 ? '#ff9e00' : '#4cc9f0' };
}
