// Items that create comebacks: leaders get defence, trailers get rockets.
// Ember Boost, Bubble Shield, Soap Slick, homing Comet, Triple Ember.
import { findSegment, wrapZ } from './track.js';

export function rollItem(place, total) {
  const r = Math.random();
  if (place <= 2) return r < 0.45 ? 'slick' : r < 0.8 ? 'shield' : 'boost';
  if (place <= 5) return r < 0.4 ? 'boost' : r < 0.65 ? 'comet' : r < 0.85 ? 'shield' : 'slick';
  return r < 0.4 ? 'triple' : r < 0.75 ? 'comet' : 'boost'; // comeback zone
}

export function useItem(G, kart) {
  if (!kart.item || kart.spinT > 0) return;
  const item = kart.item; kart.item = null;
  if (item === 'boost') { kart.boostT = Math.max(kart.boostT, 1.6); if (kart.isPlayer) G.audio.boost(); }
  if (item === 'triple') { kart.boostT = Math.max(kart.boostT, 4.2); if (kart.isPlayer) G.audio.boost(); }
  if (item === 'shield') kart.shield = true;
  if (item === 'slick') {
    const seg = findSegment(G.track, wrapZ(G.track, kart.dist - 700));
    seg.slick = { x: kart.x, owner: kart.id, t: 25 };
  }
  if (item === 'comet') {
    const ahead = G.racers.filter(k => k !== kart && k.dist > kart.dist && !k.finished)
      .sort((a, b) => a.dist - b.dist)[0];
    if (ahead) G.comets.push({ from: kart, target: ahead, t: 0.9, x: kart.x, dist: kart.dist });
    else { kart.boostT = Math.max(kart.boostT, 1.2); }
  }
  if (kart.isPlayer) G.flash = { text: item.toUpperCase() + '!', t: 1.1 };
}

export function hitKart(G, kart, cause) {
  if (kart.shield) { kart.shield = false; if (kart.isPlayer) G.flash = { text: 'SHIELD SAVED YOU!', t: 1.4 }; return; }
  if (kart.spinT > 0) return;
  kart.spinT = 1.15; kart.boostT = 0; // spins exactly once, then drives on
  if (kart.isPlayer) { G.audio.spin(); G.flash = { text: cause, t: 1.4 }; }
}

export function updateComets(G, dt) {
  for (const c of G.comets) {
    c.t -= dt; c.dist += (c.target.dist - c.dist) * Math.min(1, dt * 5);
    c.x += (c.target.x - c.x) * Math.min(1, dt * 5);
    if (c.t <= 0) { hitKart(G, c.target, 'COMET HIT!'); c.done = true; }
  }
  G.comets = G.comets.filter(c => !c.done);
}
