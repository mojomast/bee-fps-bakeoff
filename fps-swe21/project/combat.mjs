// Combat bee: implement combat and round state.

const SPHERE_RADIUS = 0.55;
const PULSE_COOLDOWN = 0.25;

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

  const remainingHealth = state.health - damage;
  const health = Math.max(0, remainingHealth);
  return {
    ...state,
    health,
    cooldown: Math.max(0, state.cooldown - dt),
    status: remainingHealth <= 0 ? 'lost' : state.status,
  };
}

export function fire(state, origin, direction, bots, wallDistance = Infinity) {
  if (state.status !== 'playing' || state.cooldown > 0) return { state, bots };

  const nextState = {
    ...state,
    shots: state.shots + 1,
    cooldown: PULSE_COOLDOWN,
  };
  let hitIndex = -1;
  let hitDistance = Infinity;

  for (let index = 0; index < bots.length; index += 1) {
    const target = bots[index];
    if (!target.alive) continue;

    const offsetX = target.x - origin.x;
    const offsetY = target.y - origin.y;
    const offsetZ = target.z - origin.z;
    const projection = offsetX * direction.x + offsetY * direction.y + offsetZ * direction.z;
    const closestX = offsetX - projection * direction.x;
    const closestY = offsetY - projection * direction.y;
    const closestZ = offsetZ - projection * direction.z;
    const closestApproachSquared = closestX * closestX + closestY * closestY + closestZ * closestZ;

    if (closestApproachSquared > SPHERE_RADIUS * SPHERE_RADIUS) continue;

    const halfChord = Math.sqrt(Math.max(0, SPHERE_RADIUS * SPHERE_RADIUS - closestApproachSquared));
    let distance = projection - halfChord;
    if (distance < 0) distance = projection + halfChord;
    if (distance < 0) continue;

    if (distance < hitDistance) {
      hitDistance = distance;
      hitIndex = index;
    }
  }

  if (hitIndex === -1 || hitDistance >= wallDistance) {
    return { state: nextState, bots };
  }

  const nextBots = bots.slice();
  nextBots[hitIndex] = { ...nextBots[hitIndex], alive: false };
  nextState.hits += 1;
  nextState.remaining = Math.max(0, nextState.remaining - 1);
  if (nextState.remaining === 0) nextState.status = 'won';

  return { state: nextState, bots: nextBots };
}
