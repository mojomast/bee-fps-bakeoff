const PITCH_LIMIT = Math.PI / 2 - 0.05;
const MOVE_SPEED = 5;
const PLAYER_RADIUS = 0.35;

export function look({ yaw, pitch }, dx, dy) {
  return {
    yaw: yaw - dx * 0.002,
    pitch: Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch - dy * 0.002)),
  };
}

export function move(player, input, dt, blocked) {
  let forward = input.forward;
  let strafe = input.strafe;
  const magnitude = Math.hypot(forward, strafe);

  if (magnitude > 1) {
    forward /= magnitude;
    strafe /= magnitude;
  }

  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  const distance = MOVE_SPEED * dt;
  const dx = (strafe * cos - forward * sin) * distance;
  const dz = (-forward * cos - strafe * sin) * distance;

  let x = player.x;
  let z = player.z;

  if (dx !== 0) {
    const nextX = x + dx;
    if (!blocked(nextX, z, PLAYER_RADIUS)) x = nextX;
  }

  if (dz !== 0) {
    const nextZ = z + dz;
    if (!blocked(x, nextZ, PLAYER_RADIUS)) z = nextZ;
  }

  return { x, z, yaw: player.yaw, pitch: player.pitch };
}
