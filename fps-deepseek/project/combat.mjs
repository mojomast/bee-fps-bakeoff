const SPHERE_RADIUS = 0.55;
const SHOT_COOLDOWN = 0.25;

export function createRound(botCount) {
  return {
    health: 100,
    shots: 0,
    hits: 0,
    remaining: botCount,
    cooldown: 0,
    status: botCount === 0 ? 'won' : 'playing',
  };
}

export function tickRound(state, dt, damage) {
  if (state.status !== 'playing') return state;
  const cooldown = Math.max(0, state.cooldown - dt);
  const health = Math.max(0, state.health - damage);
  return {
    ...state,
    health,
    cooldown,
    status: health <= 0 ? 'lost' : 'playing',
  };
}

function raySphereDistance(origin, direction, center, radius) {
  const ox = origin.x - center.x;
  const oy = origin.y - center.y;
  const oz = origin.z - center.z;
  const b = ox * direction.x + oy * direction.y + oz * direction.z;
  const c = ox * ox + oy * oy + oz * oz - radius * radius;
  const discriminant = b * b - c;
  if (discriminant < 0) return Infinity;
  const root = Math.sqrt(discriminant);
  let t = -b - root;
  if (t < 0) t = -b + root;
  return t >= 0 ? t : Infinity;
}

export function fire(state, origin, direction, bots, wallDistance = Infinity) {
  if (state.status !== 'playing' || state.cooldown > 0) {
    return { state, bots };
  }

  let closest = -1;
  let closestDistance = wallDistance;
  for (let i = 0; i < bots.length; i += 1) {
    const candidate = bots[i];
    if (!candidate.alive) continue;
    const distance = raySphereDistance(origin, direction, candidate, SPHERE_RADIUS);
    if (distance < closestDistance) {
      closest = i;
      closestDistance = distance;
    }
  }

  let nextBots = bots;
  let hits = state.hits;
  let remaining = state.remaining;
  let status = state.status;
  if (closest !== -1) {
    nextBots = bots.map((candidate, index) =>
      index === closest ? { ...candidate, alive: false } : candidate,
    );
    hits += 1;
    remaining = Math.max(0, remaining - 1);
    if (remaining === 0) status = 'won';
  }

  return {
    state: {
      ...state,
      shots: state.shots + 1,
      hits,
      remaining,
      cooldown: SHOT_COOLDOWN,
      status,
    },
    bots: nextBots,
  };
}
