import assert from 'node:assert/strict';
import test from 'node:test';
import * as arena from '../project/arena.mjs';
import * as THREE from '../project/vendor/three.module.js';

test('arena spawn points are fixed and clear', () => {
  assert.deepEqual(arena.PLAYER_SPAWN, { x: 0, z: 7 });
  assert.deepEqual(arena.BOT_SPAWNS, [{ x: -6, z: -5 }, { x: 0, z: -7 }, { x: 6, z: -5 }]);
  for (const { x, z } of [arena.PLAYER_SPAWN, ...arena.BOT_SPAWNS]) {
    assert.equal(arena.blocked(x, z, 0.55), false);
  }
});

test('arena blocks cover, edges and circle overlap', () => {
  assert.equal(arena.blocked(0, 0, 0.35), false);
  assert.equal(arena.blocked(-3, 0), true);
  assert.equal(arena.blocked(3, 0), true);
  assert.equal(arena.blocked(9.75, 0, 0.25), true);
  assert.equal(arena.blocked(1.75, 0, 0.25), true);
  assert.equal(arena.blocked(1.75, 1.25, 0.25), false);
});

test('ray distance handles cover, perimeter and axis-parallel rays', () => {
  assert.equal(arena.wallDistance({ x: 0, y: 1.6, z: 0 }, { x: 0.5, y: 0, z: 0 }), 4);
  assert.equal(arena.wallDistance({ x: 0, y: 1.6, z: 0 }, { x: 0, y: 0, z: -1 }), 10);
  assert.equal(arena.wallDistance({ x: 0, y: 1.6, z: 0 }, { x: 0, y: 1, z: 0 }), Infinity);
});

test('arena attaches renderable geometry to the scene', () => {
  const scene = new THREE.Scene();
  arena.buildArena(THREE, scene);
  let meshes = 0;
  scene.traverse(object => { if (object.isMesh) meshes++; });
  assert.ok(meshes > 0);
});
