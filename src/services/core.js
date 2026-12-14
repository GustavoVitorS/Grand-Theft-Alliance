/** Pure geometry helpers shared by the simulation and rendering. */
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const direction = (x, y) => ((Math.round(Math.atan2(-x, y) / (Math.PI / 4)) % 8) + 8) % 8;
export const angle16 = angle => ((Math.round(angle / (Math.PI / 8)) % 16) + 16) % 16;
export const rand = seed => () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
};
