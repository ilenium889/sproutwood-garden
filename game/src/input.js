// Pointer and keyboard input, translated into the canvas's logical
// coordinates. main.js polls this once a frame; clicks arrive as a queue
// so no tap is lost between frames.
import { VIEW_W, VIEW_H } from './config.js';

export const KEY_SEED = 'Digit1';
export const KEY_WATER = 'Digit2';
export const KEY_HARVEST = 'Digit3';

export function createInput(canvas) {
  const clicks = [];
  const keys = [];
  const pointer = { x: -1, y: -1, inside: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    clicks.push(p);
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) keys.push(event.code);
  });

  return {
    pointer,
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    takeKeys() {
      return keys.splice(0, keys.length);
    },
  };
}
