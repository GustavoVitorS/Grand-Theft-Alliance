/** Pure geometry helpers shared by the simulation and rendering. */
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const direction = (x, y) => ((Math.round(Math.atan2(-x, y) / (Math.PI / 4)) % 8) + 8) % 8;
export const angle16 = angle => ((Math.round(angle / (Math.PI / 8)) % 16) + 16) % 16;
export const rand = seed => () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
};

/**
 * Arcade steering shared by keyboard and analog touch input.
 * Turn toward the requested world-space direction; slow down for tight turns.
 * If rotation is obstructed, allow a controlled reverse along the current axis.
 * The caller still performs all map, pedestrian and vehicle collision checks.
 */
export function vehicleMotion(car, axes, dt, braking, canRotate) {
    const motorcycle = car.type.startsWith('motorcycle');
    const strength = clamp(Math.hypot(axes.x, axes.y), 0, 1);
    const powered = car.fuel > 0 && car.hp > 0;
    let speed = Math.abs(car.velocity || 0);
    let sign = car.motionSign === -1 ? -1 : 1;
    let target = 0;
    const turnRate = motorcycle ? 12 : 10;

    if (powered && !braking && strength > .001) {
        const desired = Math.atan2(axes.x, -axes.y);
        const delta = Math.atan2(Math.sin(desired - car.angle), Math.cos(desired - car.angle));
        const step = clamp(delta, -turnRate * dt, turnRate * dt);
        let rotated = Math.abs(step) < .00001;
        // Smaller angular steps help release a vehicle near a corner.
        for (const fraction of [1, .5, .25]) {
            if (rotated)
                break;
            const angle = car.angle + step * fraction;
            if (canRotate(angle)) {
                car.angle = angle;
                rotated = true;
            }
        }
        const error = Math.atan2(Math.sin(desired - car.angle), Math.cos(desired - car.angle));
        const alignment = Math.cos(error);
        if (!rotated && alignment < -.15) {
            // Back away from the wall rather than repeatedly driving into it.
            sign = -1;
            target = 105 * strength * -alignment;
        }
        else {
            sign = 1;
            target = 300 * strength * Math.max(0, alignment);
        }
        if (sign !== (car.motionSign ?? 1))
            speed = 0;
    }

    const rate = braking ? 850 : target > speed ? 420 : strength > .001 ? 720 : 340;
    speed += clamp(target - speed, -rate * dt, rate * dt);
    if (speed < .7)
        speed = 0;
    car.motionSign = sign;
    car.velocity = speed;
    return {
        velocity: speed,
        dx: Math.sin(car.angle) * speed * dt * sign,
        dy: -Math.cos(car.angle) * speed * dt * sign
    };
}
