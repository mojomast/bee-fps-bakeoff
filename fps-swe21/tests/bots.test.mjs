import assert from 'node:assert/strict';
import test from 'node:test';
import * as drone from '../project/bots.mjs';
import * as THREE from '../project/vendor/three.module.js';

const make = (x, z, overrides = {}) => Object.freeze({ id: 0, x, y: 1.35, z, alive: true, ...overrides });

test('drones spawn as independent live targets', () => {
  const spawns = [{ x: -6, z: 0 }, { x: 0, z: 4 }];
  const bots = drone.createBots(spawns);
  assert.deepEqual(bots, [make(-6, 0), make(0, 4, { id: 1 })]);
  bots[0].x = -5;
  assert.equal(spawns[0].x, -6);
});

test('living drones pursue and slide without moving tagged drones', () => {
  const bots = Object.freeze([make(0, 0), make(0, 0, { id: 1, alive: false })]);
  const result = drone.stepBots(bots, { x: 4, z: 4 }, 0.5, (x, z, radius) => {
    assert.equal(radius, 0.55);
    return x > 0;
  });
  assert.equal(result.bots[0].x, 0);
  assert.ok(Math.abs(result.bots[0].z - Math.SQRT1_2) < 1e-9);
  assert.deepEqual(result.bots[1], bots[1]);
  assert.equal(result.damage, 0);
});

test('drones stop short and contact damage accumulates', () => {
  const bots = [make(2, 0), make(0, 0, { id: 1 }), make(0, 0, { id: 2, alive: false })];
  const result = drone.stepBots(bots, { x: 0, z: 0 }, 1, () => false);
  assert.equal(result.bots[0].x, 0.75);
  assert.equal(result.bots[1].x, 0);
  assert.equal(result.damage, 36);
});

test('drone builds renderable geometry at its local origin', () => {
  const mesh = drone.buildBot(THREE);
  assert.ok(mesh.isObject3D);
  assert.deepEqual(mesh.position.toArray(), [0, 0, 0]);
  let renderable = false;
  mesh.traverse(object => { if (object.isMesh) renderable = true; });
  assert.ok(renderable);
});
