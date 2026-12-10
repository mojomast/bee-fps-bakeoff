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
  const speed = 2;
  const radius = 0.55;
  const stopDistance = 0.75;

  const nextBots = bots.map((bot) => {
    const next = { ...bot };
    if (!bot.alive) {
      return next;
    }

    const dx = player.x - bot.x;
    const dz = player.z - bot.z;
    const distance = Math.hypot(dx, dz);

    if (distance > stopDistance) {
      const travel = Math.min(speed * dt, distance - stopDistance);
      if (travel > 0) {
        const moveX = (dx / distance) * travel;
        const moveZ = (dz / distance) * travel;
        const nextX = next.x + moveX;

        if (!blocked(nextX, next.z, radius)) {
          next.x = nextX;
        }

        const nextZ = next.z + moveZ;
        if (!blocked(next.x, nextZ, radius)) {
          next.z = nextZ;
        }
      }
    }

    if (Math.hypot(player.x - next.x, player.z - next.z) <= 1) {
      damage += 18 * dt;
    }

    return next;
  });

  return { bots: nextBots, damage };
}

export function buildBot(THREE) {
  const drone = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xff7a1a,
    emissive: 0x2a0800,
    roughness: 0.35,
    metalness: 0.35,
  });
  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x1b2430,
    roughness: 0.5,
    metalness: 0.65,
  });
  const glowMaterial = new THREE.MeshStandardMaterial({
    color: 0x66ddff,
    emissive: 0x2288ff,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), bodyMaterial);
  drone.add(body);

  const equator = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 40), darkMaterial);
  equator.rotation.x = Math.PI / 2;
  drone.add(equator);

  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 12), glowMaterial);
  visor.scale.set(1.35, 0.6, 0.45);
  visor.position.set(0, 0.08, -0.47);
  drone.add(visor);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 10), darkMaterial);
  antenna.position.set(0, 0.66, 0);
  drone.add(antenna);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), glowMaterial);
  beacon.position.set(0, 0.84, 0);
  drone.add(beacon);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.22), darkMaterial);
    wing.position.set(side * 0.6, -0.04, 0.05);
    wing.rotation.z = side * 0.18;
    drone.add(wing);

    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 14), glowMaterial);
    thruster.rotation.z = Math.PI / 2;
    thruster.position.set(side * 0.78, -0.04, 0.05);
    drone.add(thruster);
  }

  return drone;
}
