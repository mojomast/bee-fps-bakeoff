import assert from 'node:assert/strict';
import test from 'node:test';
import * as combat from '../project/combat.mjs';
import * as hud from '../project/hud.mjs';

const origin = { x: 0, y: 1.35, z: 0 };
const forward = { x: 0, y: 0, z: -1 };
const bot = (id, z, overrides = {}) => Object.freeze({ ...origin, z, id, alive: true, ...overrides });

test('round tick reduces cooldown and health and preserves terminal state', () => {
  const state = combat.createRound(3);
  assert.deepEqual(state, { health: 100, shots: 0, hits: 0, remaining: 3, cooldown: 0, status: 'playing' });
  assert.equal(combat.createRound(0).status, 'won');
  const active = Object.freeze({ ...state, cooldown: 0.25 });
  const hurt = combat.tickRound(active, 0.125, 20);
  assert.equal(hurt.health, 80);
  assert.equal(hurt.cooldown, 0.125);
  const lost = combat.tickRound(hurt, 1, 100);
  assert.equal(lost.status, 'lost');
  assert.equal(lost.health, 0);
  assert.equal(lost.cooldown, 0);
  assert.deepEqual(combat.tickRound(lost, 1, 10), lost);
});

test('pulse picks the closest live sphere and cannot tag through cover', () => {
  const bots = Object.freeze([bot(0, -8), bot(1, -1, { alive: false }), bot(2, -3)]);
  const state = Object.freeze(combat.createRound(2));
  const blocked = combat.fire(state, origin, forward, bots, 2);
  assert.equal(blocked.state.shots, 1);
  assert.equal(blocked.state.hits, 0);
  assert.deepEqual(blocked.bots, bots);
  const hit = combat.fire(state, origin, forward, bots, 3);
  assert.equal(hit.bots[0].alive, true);
  assert.equal(hit.bots[2].alive, false);
  assert.deepEqual(hit.state, { ...state, shots: 1, hits: 1, remaining: 1, cooldown: 0.25 });
  assert.deepEqual(combat.fire(hit.state, origin, forward, hit.bots).state, hit.state);
});

test('pulse respects height and forward direction and ends round on final tag', () => {
  const state = combat.createRound(1);
  const bots = [bot(0, 1), bot(1, -2, { y: 2.2 }), bot(2, -3)];
  assert.equal(combat.fire(state, origin, forward, bots.slice(0, 2)).state.hits, 0);
  const win = combat.fire(state, origin, forward, bots);
  assert.equal(win.state.status, 'won');
  assert.equal(win.state.remaining, 0);
  assert.deepEqual(combat.fire(win.state, origin, forward, win.bots).state, win.state);
});

test('HUD exposes a DOM-agnostic entry module', () => {
  assert.equal(typeof hud.renderHud, 'function');
});
