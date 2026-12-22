// Turbo Tumble — Ember Coast Grand Prix: shared constants, racers and items.
export const W = 1280, H = 720;
export const SEG_LEN = 200, RUMBLE = 3, ROAD_W = 2100;
export const CAM_H = 1150, CAM_DEPTH = 0.84, DRAW_DIST = 110;
export const MAX_SPEED = SEG_LEN * 31, TOTAL_LAPS = 3;
export const RACERS = [
  { name: 'YOU · Pip', color: '#ffcf3f', dark: '#c78a00', helmet: '#ff5a3c', skill: 1.00 },
  { name: 'Vex', color: '#ff4d6d', dark: '#a4133c', helmet: '#2b2d42', skill: 0.995 },
  { name: 'Momo', color: '#4cc9f0', dark: '#1668a8', helmet: '#ffffff', skill: 0.985 },
  { name: 'Bram', color: '#80ed99', dark: '#2d6a4f', helmet: '#ffcf3f', skill: 0.975 },
  { name: 'Suki', color: '#c77dff', dark: '#5a189a', helmet: '#ff9e00', skill: 0.965 },
  { name: 'Otto', color: '#ff9e00', dark: '#9d4e00', helmet: '#4361ee', skill: 0.955 },
  { name: 'Lila', color: '#f72585', dark: '#7209b7', helmet: '#80ed99', skill: 0.945 },
  { name: 'Gus', color: '#e9ecef', dark: '#495057', helmet: '#e63946', skill: 0.935 },
];
export const ITEMS = {
  boost:  { label: 'EMBER BOOST', icon: '🔥', hint: 'Space: rocket forward' },
  shield: { label: 'BUBBLE SHIELD', icon: '🫧', hint: 'Space: block one hit' },
  slick:  { label: 'SOAP SLICK', icon: '🧼', hint: 'Space: drop behind you' },
  comet:  { label: 'COMET', icon: '☄️', hint: 'Space: spin the kart ahead' },
  triple: { label: 'TRIPLE EMBER', icon: '🌋', hint: 'Space: three boosts in a row' },
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (x1, w1, x2, w2, p = 1) => {
  const h1 = w1 * p / 2, h2 = w2 * p / 2;
  return !(x1 + h1 < x2 - h2 || x1 - h1 > x2 + h2);
};
export function fmtTime(sec) {
  if (!isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
export function ordinal(n) { return n + (['th','st','nd','rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th'); }
