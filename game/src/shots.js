// Deterministic screenshot scenes (?shot=cover|grid|drift|finish): each one
// stages the real game — same renderer, same HUD — at a moment that shows a
// complete kart racer: track, karts, item boxes, lap counter, finish line.
export function setupShot(G, shot) {
  const L = G.track.trackLength;
  const place = (k, dist, x, speed = 9000) => { k.dist = dist; k.x = x; k.speed = speed; };
  G.state = 'racing'; G.autoDrive = true;
  if (shot === 'cover') {
    // Final lap, player leading a pack toward the chequered finish, item
    // boxes ahead, boost flames on, comet item in the slot.
    G.raceTime = 48.4;
    place(G.player, L * 2 + L - 5600, -0.18, 8200);
    G.player.item = 'comet'; G.player.boostT = 1.4; G.player.lap = 3;
    const pack = [[3600, 0.28], [2600, -0.34], [ -600, 0.72], [-1600, -0.72], [-2400, 0.35], [-4000, -0.45], [-5800, 0.6]];
    pack.forEach(([d, x], i) => place(G.racers[i + 1], G.player.dist + d, x, 5900));
    G.racers[1].boostT = 1; G.racers[3].shield = true;
    G.flash = { text: 'FINAL LAP!', t: 2 };
  } else if (shot === 'grid') {
    // Title over the starting grid: eight karts, grandstands, finish line.
    G.state = 'title'; G.raceTime = 0;
    G.racers.forEach((k, i) => place(k, -Math.floor(i / 2) * 900 - 400, i % 2 ? 0.42 : -0.42, 0));
    place(G.player, -3000, 0, 0); // camera behind the whole grid + finish line
  } else if (shot === 'drift') {
    // Market hairpin drift: charge bar full, sparks, item row, slick down.
    G.raceTime = 27.6;
    place(G.player, L + 262 * 200, 0.35, 5600);
    G.player.drift = 1.25; G.player.driftDir = -1; G.player.item = 'boost'; G.player.lap = 2;
    [[3400, -0.3], [2400, 0.34], [-1800, 0.72], [-3400, -0.45], [-5200, 0.2], [-7000, -0.7], [-9000, 0.55]]
      .forEach(([d, x], i) => place(G.racers[i + 1], G.player.dist + d, x, 5400));
    G.flash = { text: 'DRIFT BOOST READY!', t: 2 };
  } else if (shot === 'finish') {
    // Podium after crossing first: trophy, top three karts, full standings.
    G.state = 'finished'; G.raceTime = 55.8;
    G.racers.forEach((k, i) => { k.place = i + 1; k.finished = i < 3; k.finishTime = 55.8 + i * 2.7; });
    G.player.place = 1; G.player.finishTime = 55.8;
    place(G.player, L * 3 + 3000, 0, 4200);
    G.racers.slice(1).forEach((k, i) => place(k, G.player.dist - 2000 - i * 1600, (i % 2 ? 0.5 : -0.5), 5000));
  }
}
