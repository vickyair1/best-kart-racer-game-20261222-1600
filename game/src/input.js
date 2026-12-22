// Keyboard + mouse input: arrows/WASD drive, Shift drifts, Space uses the
// item, P pauses, M mutes, R restarts; clicking the canvas starts / uses item.
export function createInput(canvas, hooks) {
  const keys = {};
  addEventListener('keydown', e => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys[e.key.toLowerCase()] = true;
    hooks.onAny();
    if (e.key === ' ' || e.key === 'Enter') hooks.onAction();
    if (e.key.toLowerCase() === 'p') hooks.onPause();
    if (e.key.toLowerCase() === 'm') hooks.onMute();
    if (e.key.toLowerCase() === 'r') hooks.onRestart();
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('pointerdown', e => { hooks.onAny(); hooks.onClick(e); });
  return {
    get steer() { return (keys['arrowleft'] || keys['a'] ? -1 : 0) + (keys['arrowright'] || keys['d'] ? 1 : 0); },
    get throttle() { return !!(keys['arrowup'] || keys['w']); },
    get brake() { return !!(keys['arrowdown'] || keys['s']); },
    get drift() { return !!(keys['shift']); },
  };
}
