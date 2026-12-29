// The window of the endless world slides over it: (dx, dy) is added to every window coordinate (docs/WILD.md).
// All that the page keeps from earlier pictures moves along, so nothing jumps on the screen.

// Moves a grid of w x h places with `per` numbers each, in place; what comes in new gets `fill`.
export function shift(a, w, h, dx, dy, fill = 0, per = 1) {
  const W = w * per, D = dx * per; if (Math.abs(dx) >= w || Math.abs(dy) >= h) { a.fill(fill, 0, W * h); return a; }
  for (let k = 0; k < h; k++) {
    const y = dy > 0 ? h - 1 - k : k, from = y - dy, row = y * W; if (from < 0 || from >= h) { a.fill(fill, row, row + W); continue; }
    if (D >= 0) { a.copyWithin(row + D, from * W, (from + 1) * W - D); a.fill(fill, row, row + D); } else { a.copyWithin(row, from * W - D, (from + 1) * W); a.fill(fill, row + W + D, row + W); }
  }
  return a;
}
// Things with x and y; those far outside go.
export function carry(list, dx, dy) { for (const o of list) { o.x += dx; o.y += dy; } return list; }
// Cells as places in the grid: each at its new place, -1 for those that left it.
export const moved = (i, w, h, dx, dy) => { const x = i % w + dx, y = (i / w | 0) + dy; return x < 0 || x >= w || y < 0 || y >= h ? -1 : y * w + x; };
// The absolute cell of the window's first one, zero in other modes. Seeds and patterns are made from absolute cells,
// so a thing keeps its form when the window slides. From 8192 on it begins anew: numbers of the card stay exact.
export const origin = { x: 0, y: 0 };
export function setOrigin(ox, oy) { const near = v => ((v + 8192) % 16384 + 16384) % 16384 - 8192; origin.x = near(ox); origin.y = near(oy); }
// A number 0..1 that belongs to a cell of the world (i: its place in a window w wide), or to a column.
export const seedAt = (i, w) => { const v = (i + origin.y * w + origin.x) * 0.618 % 1; return v < 0 ? v + 1 : v; };
export const seedOn = x => { const v = (x + origin.x) * 0.37 % 1; return v < 0 ? v + 1 : v; };
export const places = (list, w, h, dx, dy) => { const out = []; for (const i of list) { const j = moved(i, w, h, dx, dy); if (j >= 0) out.push(j); } return out; };
