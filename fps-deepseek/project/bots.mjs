const BOT_RADIUS = 0.55;
const SPEED = 2;
const STOP_DISTANCE = 0.75;
const CONTACT_RANGE = 1;
const CONTACT_DAMAGE_PER_SECOND = 18;

export function createBots(spawns) {
  return spawns.map((spawn, id) => ({
    id,
    x: spawn.x,
    y: 1.35,
    z: spawn.z,
    alive: true,
  }));
}

export function stepBots(bots, player, dt, blocked) {
  let damage = 0;
  const next = bots.map((bot) => {
    if (!bot.alive) return { ...bot };

    const dx = player.x - bot.x;
    const dz = player.z - bot.z;
    const distance = Math.hypot(dx, dz);

    let x = bot.x;
    let z = bot.z;

    if (distance > 0) {
      const stepSize = Math.min(
        SPEED * dt,
        Math.max(0, distance - STOP_DISTANCE),
      );

      if (stepSize > 0) {
        const ux = dx / distance;
        const uz = dz / distance;

        const nextX = bot.x + ux * stepSize;
        if (!blocked(nextX, bot.z, BOT_RADIUS)) x = nextX;

        const nextZ = bot.z + uz * stepSize;
        if (!blocked(x, nextZ, BOT_RADIUS)) z = nextZ;
      }
    }

    const remaining = Math.hypot(player.x - x, player.z - z);
    if (remaining <= CONTACT_RANGE) damage += CONTACT_DAMAGE_PER_SECOND * dt;

    return { ...bot, x, z };
  });

  return { bots: next, damage };
}

export function buildBot(THREE) {
  const drone = new THREE.Group();
  drone.name = 'training-drone';

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(BOT_RADIUS, 24, 16),
    new THREE.MeshStandardMaterial({
      color: 0x2b3a55,
      metalness: 0.55,
      roughness: 0.35,
      emissive: 0x0b1a2a,
      emissiveIntensity: 0.6,
    }),
  );
  drone.add(shell);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.045, 10, 32),
    new THREE.MeshStandardMaterial({
      color: 0x54e0ff,
      metalness: 0.3,
      roughness: 0.25,
      emissive: 0x1aa7c9,
      emissiveIntensity: 1.4,
    }),
  );
  band.rotation.x = Math.PI / 2;
  drone.add(band);

  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: 0xff6a00,
      emissiveIntensity: 2,
      metalness: 0.1,
      roughness: 0.2,
    }),
  );
  eye.position.set(0, 0.05, BOT_RADIUS - 0.03);
  drone.add(eye);

  const finMaterial = new THREE.MeshStandardMaterial({
    color: 0x8fa6c8,
    metalness: 0.6,
    roughness: 0.4,
  });

  for (let i = 0; i < 3; i += 1) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.16, 0.22),
      finMaterial,
    );
    const angle = (i / 3) * Math.PI * 2;
    fin.position.set(Math.cos(angle) * 0.48, -0.18, Math.sin(angle) * 0.48);
    fin.rotation.y = -angle;
    drone.add(fin);
  }

  return drone;
}
