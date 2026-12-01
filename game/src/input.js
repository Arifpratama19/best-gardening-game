// Mouse + keyboard input for Sunpetal Acres.
// Converts page coordinates to the game's 1280x800 canvas space and
// hands clicks/keys to the callbacks the main loop registers.
export function setupInput(canvas, handlers) {
  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 800;
    return { x, y };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    if (handlers.onMove) handlers.onMove(p.x, p.y);
  });

  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    if (handlers.onClick) handlers.onClick(p.x, p.y);
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') {
      e.preventDefault();
      if (handlers.onEndDay) handlers.onEndDay();
      return;
    }
    if (handlers.onKey) handlers.onKey(k);
  });
}

// Key shortcuts shared by the help line and the main loop.
export const KEY_HELP = [
  ['1-5', 'Pick a seed'],
  ['Q / W / E', 'Can / Trowel / Shovel'],
  ['Click', 'Plant · Water · Harvest'],
  ['Space', 'End day'],
  ['S', 'Sell harvest'],
  ['M', 'Mute'],
  ['H', 'Help'],
];
