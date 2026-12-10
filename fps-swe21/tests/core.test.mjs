import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import * as player from '../project/player.mjs';

const initial = { x: 0, z: 0, yaw: 0, pitch: 0 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('look scales mouse deltas and clamps pitch', () => {
  const start = Object.freeze({ yaw: 1, pitch: 0.2 });
  const angles = player.look(start, 25, 50);
  near(angles.yaw, 0.95);
  near(angles.pitch, 0.1);
  near(player.look(start, 0, -2000).pitch, Math.PI / 2 - 0.05);
  near(player.look(start, 0, 2000).pitch, -Math.PI / 2 + 0.05);
});

test('move normalizes diagonals, honors yaw and slides', () => {
  const start = Object.freeze(initial);
  const diagonal = player.move(start, { forward: 1, strafe: 1 }, 0.2, () => false);
  near(diagonal.x, Math.SQRT1_2);
  near(diagonal.z, -Math.SQRT1_2);

  const forward = player.move({ ...start, yaw: Math.PI / 2 }, { forward: 0.5, strafe: 0 }, 0.2, () => false);
  near(forward.x, -0.5);
  near(forward.z, 0);

  const sliding = player.move(start, { forward: 1, strafe: 1 }, 0.2, (x, z, radius) => {
    assert.equal(radius, 0.35);
    return x > 0.1;
  });
  near(sliding.x, 0);
  near(sliding.z, -Math.SQRT1_2);
});

test('index loads the browser entry as a relative module', async () => {
  const html = await readFile(new URL('../project/index.html', import.meta.url), 'utf8');
  assert.match(html, /<script\b(?=[^>]*\btype\s*=\s*["']module["'])(?=[^>]*\bsrc\s*=\s*["'](?:\.\/)?main\.mjs["'])[^>]*>/i);
  const { status, stderr } = spawnSync(process.execPath, ['--check', fileURLToPath(new URL('../project/main.mjs', import.meta.url))], { encoding: 'utf8' });
  assert.equal(status, 0, stderr);
});
