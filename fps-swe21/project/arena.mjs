// Arena bee: implement arena mechanics and rendering.
export const PLAYER_SPAWN = { x: 0, z: 7 };
export const BOT_SPAWNS = [{ x: -6, z: -5 }, { x: 0, z: -7 }, { x: 6, z: -5 }];

const ARENA_LIMIT = 10;
const COVERS = [
  { minX: -4, maxX: -2, minZ: -3, maxZ: 1 },
  { minX: 2, maxX: 4, minZ: -3, maxZ: 1 },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function blocked(x, z, radius = 0) {
  if (
    x - radius <= -ARENA_LIMIT ||
    x + radius >= ARENA_LIMIT ||
    z - radius <= -ARENA_LIMIT ||
    z + radius >= ARENA_LIMIT
  ) {
    return true;
  }

  const radiusSquared = radius * radius;
  for (const cover of COVERS) {
    const nearestX = clamp(x, cover.minX, cover.maxX);
    const nearestZ = clamp(z, cover.minZ, cover.maxZ);
    const dx = x - nearestX;
    const dz = z - nearestZ;
    if (dx * dx + dz * dz <= radiusSquared) return true;
  }
  return false;
}

function coverDistance(origin, direction, cover) {
  let enter = -Infinity;
  let exit = Infinity;

  for (const [position, component, min, max] of [
    [origin.x, direction.x, cover.minX, cover.maxX],
    [origin.z, direction.z, cover.minZ, cover.maxZ],
  ]) {
    if (component === 0) {
      if (position < min || position > max) return Infinity;
      continue;
    }

    const first = (min - position) / component;
    const second = (max - position) / component;
    enter = Math.max(enter, Math.min(first, second));
    exit = Math.min(exit, Math.max(first, second));
  }

  if (exit < Math.max(enter, 0)) return Infinity;
  return Math.max(enter, 0);
}

function boundaryDistance(origin, direction) {
  let exit = Infinity;
  let startsInside = true;

  for (const [position, component] of [
    [origin.x, direction.x],
    [origin.z, direction.z],
  ]) {
    if (position < -ARENA_LIMIT || position > ARENA_LIMIT) startsInside = false;
    if (component === 0) {
      if (position < -ARENA_LIMIT || position > ARENA_LIMIT) return 0;
      continue;
    }

    const first = (-ARENA_LIMIT - position) / component;
    const second = (ARENA_LIMIT - position) / component;
    exit = Math.min(exit, Math.max(first, second));
  }

  if (!startsInside) return 0;
  return exit >= 0 ? exit : Infinity;
}

export function wallDistance(origin, direction) {
  let nearest = boundaryDistance(origin, direction);
  for (const cover of COVERS) {
    nearest = Math.min(nearest, coverDistance(origin, direction, cover));
  }
  return nearest;
}

function makeBox(THREE, width, height, depth, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function buildArena(THREE, scene) {
  const group = new THREE.Group();
  group.name = 'training-arena';

  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x18232f, roughness: 0.9, metalness: 0.05 });
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x263648, roughness: 0.7, metalness: 0.25 });
  const coverMaterial = new THREE.MeshStandardMaterial({ color: 0x1f8a9e, roughness: 0.45, metalness: 0.35 });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x60d6e8,
    emissive: 0x1b6f82,
    roughness: 0.35,
    metalness: 0.2,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_LIMIT * 2, ARENA_LIMIT * 2), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  group.add(floor);

  const wallHeight = 2.6;
  const wallThickness = 0.4;
  const wallCenter = ARENA_LIMIT + wallThickness / 2;
  group.add(makeBox(THREE, ARENA_LIMIT * 2 + wallThickness * 2, wallHeight, wallThickness, 0, wallHeight / 2, -wallCenter, wallMaterial));
  group.add(makeBox(THREE, ARENA_LIMIT * 2 + wallThickness * 2, wallHeight, wallThickness, 0, wallHeight / 2, wallCenter, wallMaterial));
  group.add(makeBox(THREE, wallThickness, wallHeight, ARENA_LIMIT * 2, -wallCenter, wallHeight / 2, 0, wallMaterial));
  group.add(makeBox(THREE, wallThickness, wallHeight, ARENA_LIMIT * 2, wallCenter, wallHeight / 2, 0, wallMaterial));

  for (const cover of COVERS) {
    const width = cover.maxX - cover.minX;
    const depth = cover.maxZ - cover.minZ;
    const x = (cover.minX + cover.maxX) / 2;
    const z = (cover.minZ + cover.maxZ) / 2;
    const height = 2.2;
    group.add(makeBox(THREE, width, height, depth, x, height / 2, z, coverMaterial));
    group.add(makeBox(THREE, width, 0.08, depth, x, height + 0.04, z, trimMaterial));
  }

  scene.add(group);
  return group;
}
