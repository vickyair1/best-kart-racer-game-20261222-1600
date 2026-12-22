// Ember Coast circuit: segment-built track with curves, hills, item rows,
// boost pads, a golden shortcut ramp, scenery and the chequered finish.
import { SEG_LEN, RUMBLE } from './config.js';

export function buildTrack() {
  const segs = [];
  const addSeg = (curve, y) => {
    const n = segs.length;
    segs.push({
      index: n, curve,
      p1: { world: { y: lastY(segs), z: n * SEG_LEN }, camera: {}, screen: {} },
      p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
      sprites: [], karts: [], itemBox: null, slick: null,
      boostPad: false, shortcut: false, finish: false, color: Math.floor(n / RUMBLE) % 2,
    });
  };
  const lastY = s => s.length ? s[s.length - 1].p2.world.y : 0;
  const addRoad = (enter, hold, leave, curve, dy) => {
    const startY = lastY(segs), endY = startY + dy * SEG_LEN, total = enter + hold + leave;
    for (let n = 0; n < enter; n++) addSeg(curve * (n / enter), startY + (endY - startY) * (n / total));
    for (let n = 0; n < hold; n++) addSeg(curve, startY + (endY - startY) * ((enter + n) / total));
    for (let n = 0; n < leave; n++) addSeg(curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
  };
  // A lap worth learning: harbour straight, volcano sweep, palm esses,
  // lighthouse climb, market hairpin, golden shortcut, beach run home.
  addRoad(25, 25, 25, 0, 0);        // start / finish straight
  addRoad(30, 30, 30, 2.2, 12);     // volcano sweep right, climbing
  addRoad(25, 25, 25, -3.4, -6);    // palm esses left
  addRoad(25, 25, 25, 3.8, 18);     // lighthouse climb
  addRoad(20, 20, 20, 0, -22);      // crest and drop to the beach
  addRoad(30, 30, 30, -4.6, 0);     // market hairpin (drift here!)
  addRoad(25, 25, 25, 1.6, 8);      // golden shortcut bend
  addRoad(25, 25, 25, -2.0, -10);   // beach run
  addRoad(20, 20, 20, 0, 0);        // home straight
  const trackLength = segs.length * SEG_LEN;
  decorate(segs);
  // Flatten the join so the loop is seamless.
  const dy = segs[segs.length - 1].p2.world.y;
  segs.forEach((s, i) => { s.p1.world.y -= dy * i / segs.length; s.p2.world.y -= dy * (i + 1) / segs.length; });
  return { segments: segs, trackLength };
}

function decorate(segs) {
  const kinds = ['palm', 'palm', 'rock', 'sign', 'palm', 'lantern', 'rock', 'banner'];
  segs.forEach((s, i) => {
    if (i % 7 === 0) s.sprites.push({ kind: kinds[(i / 7) % kinds.length | 0], offset: -2.6 - (i % 3) * 0.5 });
    if (i % 9 === 4) s.sprites.push({ kind: kinds[((i / 9) + 3) % kinds.length | 0], offset: 2.6 + (i % 2) * 0.6 });
    if (i > 12 && i % 55 === 20) { // item rows across the road
      s.itemBox = [-0.62, 0, 0.62].map(x => ({ x, taken: 0 }));
    }
    if (i % 90 === 62) s.boostPad = true;
    if (i >= 345 && i < 385) s.shortcut = true; // golden ramp: off-road is fast here
  });
  for (let i = 0; i < 6; i++) segs[i].finish = i < 2;
  // Extra item rows on the home straight and after the hairpin.
  segs[segs.length - 11].itemBox = [-0.62, 0, 0.62].map(x => ({ x, taken: 0 }));
  segs[282].itemBox = [-0.62, 0, 0.62].map(x => ({ x, taken: 0 }));
  // Grandstand + start gantry scenery near the line.
  segs[4].sprites.push({ kind: 'grandstand', offset: -4.4 }, { kind: 'grandstand', offset: 4.4 });
  segs[10].sprites.push({ kind: 'volcano-sign', offset: 3.4 });
  segs[150].sprites.push({ kind: 'lighthouse', offset: -4.2 });
  segs[262].sprites.push({ kind: 'market', offset: 3.8 });
}

export const findSegment = (track, z) =>
  track.segments[Math.floor(z / SEG_LEN) % track.segments.length];
export const wrapZ = (track, z) => ((z % track.trackLength) + track.trackLength) % track.trackLength;
