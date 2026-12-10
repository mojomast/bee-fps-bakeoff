const PITCH_LIMIT = Math.PI / 2 - 0.05;
const SPEED = 5;
const RADIUS = 0.35;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function look(angles, dx, dy) {
  const yaw = angles.yaw - dx * 0.002;
  const pitch = clamp(angles.pitch - dy * 0.002, -PITCH_LIMIT, PITCH_LIMIT);
  return { ...angles, yaw, pitch };
}

export function move(player, input, dt, blocked) {
  let forward = Number(input?.forward) || 0;
  let strafe = Number(input?.strafe) || 0;
  forward = clamp(forward, -1, 1);
  strafe = clamp(strafe, -1, 1);

  const magnitude = Math.hypot(forward, strafe);
  if (magnitude > 1) {
    forward /= magnitude;
    strafe /= magnitude;
  }

  const yaw = player.yaw || 0;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const step = SPEED * dt;

  const dx = (strafe * cos - forward * sin) * step;
  const dz = (-strafe * sin - forward * cos) * step;

  let x = player.x;
  let z = player.z;

  if (!blocked(x + dx, z, RADIUS)) x += dx;
  if (!blocked(x, z + dz, RADIUS)) z += dz;

  return { ...player, x, z };
}
