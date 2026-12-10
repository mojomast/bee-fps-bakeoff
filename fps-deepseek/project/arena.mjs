// Arena: training-arena layout, collision and rendering.

export const PLAYER_SPAWN = { x: 0, z: 7 };
export const BOT_SPAWNS = [
  { x: -6, z: -5 },
  { x: 0, z: -7 },
  { x: 6, z: -5 },
];

const BOUND = 10;
const COVERS = [
  { minX: -4, maxX: -2, minZ: -3, maxZ: 1 },
  { minX: 2, maxX: 4, minZ: -3, maxZ: 1 },
];

function circleOverlapsBox(x, z, radius, box) {
  const nx = Math.min(Math.max(x, box.minX), box.maxX);
  const nz = Math.min(Math.max(z, box.minZ), box.maxZ);
  const dx = x - nx;
  const dz = z - nz;
  return dx * dx + dz * dz <= radius * radius;
}

export function blocked(x, z, radius = 0) {
  if (
    x + radius >= BOUND ||
    x - radius <= -BOUND ||
    z + radius >= BOUND ||
    z - radius <= -BOUND
  ) {
    return true;
  }
  for (const box of COVERS) {
    if (circleOverlapsBox(x, z, radius, box)) return true;
  }
  return false;
}

function rayBoxDistance(ox, oz, dx, dz, box) {
  let tMin = -Infinity;
  let tMax = Infinity;

  if (dx === 0) {
    if (ox < box.minX || ox > box.maxX) return Infinity;
  } else {
    let t1 = (box.minX - ox) / dx;
    let t2 = (box.maxX - ox) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
  }

  if (dz === 0) {
    if (oz < box.minZ || oz > box.maxZ) return Infinity;
  } else {
    let t1 = (box.minZ - oz) / dz;
    let t2 = (box.maxZ - oz) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
  }

  if (tMax < 0 || tMin > tMax) return Infinity;
  return tMin >= 0 ? tMin : 0;
}

export function wallDistance(origin, direction) {
  const ox = origin.x;
  const oz = origin.z;
  const dx = direction.x;
  const dz = direction.z;

  let nearest = Infinity;

  for (const box of COVERS) {
    const t = rayBoxDistance(ox, oz, dx, dz, box);
    if (t < nearest) nearest = t;
  }

  if (dx !== 0) {
    const t = ((dx > 0 ? BOUND : -BOUND) - ox) / dx;
    if (t >= 0 && t < nearest) nearest = t;
  }
  if (dz !== 0) {
    const t = ((dz > 0 ? BOUND : -BOUND) - oz) / dz;
    if (t >= 0 && t < nearest) nearest = t;
  }

  return nearest;
}

export function buildArena(THREE, scene) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x22303f, roughness: 0.7, metalness: 0.5 });
  const panel = new THREE.MeshStandardMaterial({ color: 0x2d4250, roughness: 0.85, metalness: 0.25 });
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x3a6b78,
    roughness: 0.5,
    metalness: 0.4,
    emissive: 0x0b2a33,
    emissiveIntensity: 0.6,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x35d0d8,
    roughness: 0.3,
    metalness: 0.2,
    emissive: 0x22b8c4,
    emissiveIntensity: 1.1,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(BOUND * 2, BOUND * 2), panel);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'arena-floor';
  scene.add(floor);

  const grid = new THREE.GridHelper(BOUND * 2, 20, 0x3f6f7d, 0x2a4550);
  grid.position.y = 0.01;
  grid.name = 'arena-grid';
  scene.add(grid);

  const wallHeight = 3.2;
  const wallThickness = 0.5;
  const wallOffset = BOUND + wallThickness / 2;
  const wallGeometry = new THREE.BoxGeometry(BOUND * 2 + wallThickness * 2, wallHeight, wallThickness);

  const walls = [
    { x: 0, z: -wallOffset, rot: 0 },
    { x: 0, z: wallOffset, rot: 0 },
    { x: -wallOffset, z: 0, rot: Math.PI / 2 },
    { x: wallOffset, z: 0, rot: Math.PI / 2 },
  ];

  for (const w of walls) {
    const mesh = new THREE.Mesh(wallGeometry, metal);
    mesh.position.set(w.x, wallHeight / 2, w.z);
    mesh.rotation.y = w.rot;
    mesh.receiveShadow = true;
    mesh.name = 'arena-wall';
    scene.add(mesh);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(BOUND * 2, 0.12, 0.6),
      trimMat,
    );
    trim.position.set(w.x, wallHeight - 0.25, w.z);
    trim.rotation.y = w.rot;
    trim.name = 'arena-wall-trim';
    scene.add(trim);
  }

  const coverHeight = 1.6;
  for (const box of COVERS) {
    const width = box.maxX - box.minX;
    const depth = box.maxZ - box.minZ;
    const cx = (box.minX + box.maxX) / 2;
    const cz = (box.minZ + box.maxZ) / 2;

    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(width, coverHeight, depth),
      coverMat,
    );
    cover.position.set(cx, coverHeight / 2, cz);
    cover.castShadow = true;
    cover.receiveShadow = true;
    cover.name = 'arena-cover';
    scene.add(cover);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.08, 0.1, depth + 0.08),
      trimMat,
    );
    cap.position.set(cx, coverHeight + 0.05, cz);
    cap.name = 'arena-cover-trim';
    scene.add(cap);
  }

  return scene;
}
