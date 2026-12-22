// Turbo Tumble — Ember Coast Grand Prix. Game loop and state machine:
// title grid → countdown → 3-lap race vs 7 AI rivals → finish podium.
// Drive with arrows/WASD, drift with Shift for boost, Space uses items.
import { W, H } from './config.js';
import { buildTrack } from './track.js';
import { createRacers } from './karts.js';
import { updatePlayer, updateAI, updatePlaces } from './physics.js';
import { useItem, updateComets } from './items.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawPodium, drawPause } from './hud.js';
import { KartAudio } from './audio.js';
import { createInput } from './input.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const G = {
  track: buildTrack(), racers: createRacers(), comets: [], particles: [],
  state: 'title', time: 0, raceTime: 0, countdown: 0, lastCount: 9,
  flash: null, autoDrive: false, audio: new KartAudio(), input: null,
  onPlayerFinish() {
    this.state = 'finished'; this.audio.fanfare(); this.audio.setEngine(0, false);
    status.textContent = `Finished ${this.player.place} of ${this.racers.length}`;
  },
};
G.player = G.racers[0];

function resetRace() {
  G.racers = createRacers(); G.player = G.racers[0];
  G.track = buildTrack(); G.comets = []; G.particles = [];
  G.raceTime = 0; G.flash = null; G.autoDrive = false;
}
function startRace() {
  resetRace(); G.state = 'countdown'; G.countdown = 3.6; G.lastCount = 9;
  status.textContent = 'Race starting: 3 laps, 8 karts';
}
G.input = createInput(canvas, {
  onAny: () => G.audio.ensure(),
  onAction: () => {
    if (G.state === 'title' || G.state === 'finished') startRace();
    else if (G.state === 'racing') useItem(G, G.player);
  },
  onClick: () => {
    if (G.state === 'title' || G.state === 'finished') startRace();
    else if (G.state === 'racing' && G.player.item) useItem(G, G.player);
  },
  onPause: () => {
    if (G.state === 'racing') G.state = 'paused';
    else if (G.state === 'paused') G.state = 'racing';
  },
  onMute: () => { G.audio.muted = !G.audio.muted; },
  onRestart: () => { if (G.state !== 'title') startRace(); },
});

if (shot) setupShot(G, shot);
updatePlaces(G);
if (shot === 'finish') G.racers.forEach((k, i) => { k.place = i + 1; });

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  G.time += dt;
  if (G.flash) { G.flash.t -= dt; if (G.flash.t <= 0) G.flash = null; }
  for (const seg of G.track.segments) {
    if (seg.itemBox) for (const b of seg.itemBox) b.taken = Math.max(0, b.taken - dt);
    if (seg.slick) { seg.slick.t -= dt; if (seg.slick.t <= 0) seg.slick = null; }
  }
  if (!shot) {
    if (G.state === 'countdown') {
      G.countdown -= dt;
      const n = Math.ceil(G.countdown - 0.6);
      if (n !== G.lastCount && n >= 0) { G.lastCount = n; G.audio.count(n === 0); }
      if (G.countdown <= 0.6) { G.state = 'racing'; G.flash = { text: 'GO!', t: 0.9 }; }
    } else if (G.state === 'racing') {
      G.raceTime += dt;
      updatePlayer(G, dt); updateAI(G, dt); updateComets(G, dt); updatePlaces(G);
      G.audio.setEngine(G.player.speed / 8600, G.player.boostT > 0);
      G.audio.musicTick(dt, true);
    } else if (G.state === 'title') {
      // Attract mode: rivals cruise the grid straight behind the title.
      for (const k of G.racers) if (!k.isPlayer) k.dist += dt * 2600;
    }
  }
  drawScene(ctx, G);
  if (G.state === 'title') drawTitle(ctx, G);
  else if (G.state === 'countdown') { drawHud(ctx, G); drawCountdown(ctx, Math.max(0, Math.ceil(G.countdown - 0.6))); }
  else if (G.state === 'racing') drawHud(ctx, G);
  else if (G.state === 'paused') { drawHud(ctx, G); drawPause(ctx); }
  else if (G.state === 'finished') drawPodium(ctx, G);
}
requestAnimationFrame(frame);
