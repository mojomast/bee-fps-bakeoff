import * as THREE from './vendor/three.module.js';
import { PLAYER_SPAWN, BOT_SPAWNS, blocked, wallDistance, buildArena } from './arena.mjs';
import { createBots, stepBots, buildBot } from './bots.mjs';
import { createRound, tickRound, fire } from './combat.mjs';
import { renderHud } from './hud.mjs';
import { look, move } from './player.mjs';

const EYE_HEIGHT = 1.6;
const MAX_DELTA = 0.05;

const canvas = document.getElementById('game');
const hudRoot = document.getElementById('hud');
const overlay = document.getElementById('overlay');
const errorBox = document.getElementById('error');

function showError(error) {
  const message = error && error.stack ? error.stack : String(error);
  if (errorBox) {
    errorBox.style.display = 'block';
    errorBox.textContent = message;
  }
  console.error(error);
}

window.addEventListener('error', (event) => showError(event.error || event.message));
window.addEventListener('unhandledrejection', (event) => showError(event.reason));

function createGame() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x05070c, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x070d16, 18, 42);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.rotation.order = 'YXZ';

  const hemi = new THREE.HemisphereLight(0x8fc4ff, 0x0a1420, 0.9);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xdfefff, 1.1);
  key.position.set(6, 12, 8);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x2f7fff, 0.7);
  rim.position.set(-8, 6, -10);
  scene.add(rim);

  buildArena(THREE, scene);

  const drones = createBots(BOT_SPAWNS);
  const droneMeshes = drones.map((drone) => {
    const mesh = buildBot(THREE);
    mesh.position.set(drone.x, drone.y, drone.z);
    scene.add(mesh);
    return mesh;
  });

  const state = {
    player: { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z, yaw: 0, pitch: 0 },
    bots: drones,
    round: createRound(drones.length),
    locked: false,
    keys: new Set(),
    lastTime: 0,
  };

  function syncPlayer() {
    camera.position.set(state.player.x, EYE_HEIGHT, state.player.z);
    camera.rotation.set(state.player.pitch, state.player.yaw, 0, 'YXZ');
  }

  function syncDrones() {
    state.bots.forEach((drone, index) => {
      const mesh = droneMeshes[index];
      mesh.visible = drone.alive;
      mesh.position.set(drone.x, drone.y, drone.z);
    });
  }

  function resetRound() {
    state.player = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z, yaw: 0, pitch: 0 };
    state.bots = createBots(BOT_SPAWNS);
    state.round = createRound(state.bots.length);
    state.keys.clear();
    syncPlayer();
    syncDrones();
    renderHud(hudRoot, state.round);
  }

  function inputVector() {
    let forward = 0;
    let strafe = 0;
    if (state.keys.has('KeyW') || state.keys.has('ArrowUp')) forward += 1;
    if (state.keys.has('KeyS') || state.keys.has('ArrowDown')) forward -= 1;
    if (state.keys.has('KeyD') || state.keys.has('ArrowRight')) strafe += 1;
    if (state.keys.has('KeyA') || state.keys.has('ArrowLeft')) strafe -= 1;
    return { forward, strafe };
  }

  function step(dt) {
    if (!state.locked || state.round.status !== 'playing') {
      syncPlayer();
      syncDrones();
      return;
    }

    state.player = move(state.player, inputVector(), dt, blocked);

    const result = stepBots(state.bots, state.player, dt, blocked);
    state.bots = result.bots;
    state.round = tickRound(state.round, dt, result.damage);

    syncPlayer();
    syncDrones();
  }

  function firePulse() {
    if (!state.locked || state.round.status !== 'playing') return;
    const origin = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const dir = camera.getWorldDirection(new THREE.Vector3());
    const direction = { x: dir.x, y: dir.y, z: dir.z };
    const limit = wallDistance(origin, direction);
    const result = fire(state.round, origin, direction, state.bots, limit);
    state.round = result.state;
    state.bots = result.bots;
    syncDrones();
  }

  function frame(time) {
    const now = time * 0.001;
    let dt = state.lastTime ? now - state.lastTime : 0;
    state.lastTime = now;
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    if (dt > MAX_DELTA) dt = MAX_DELTA;

    try {
      step(dt);
      renderer.render(scene, camera);
      renderHud(hudRoot, state.round);
      overlay.style.display = state.locked ? 'none' : 'flex';
    } catch (error) {
      showError(error);
    }

    requestAnimationFrame(frame);
  }

  function requestLock() {
    if (state.locked) return;
    try {
      const request = canvas.requestPointerLock({ unadjustedMovement: false });
      if (request && typeof request.catch === 'function') {
        request.catch((error) => {
          if (error && error.name === 'NotSupportedError') {
            requestPointerLockFallback();
          } else {
            showError(error);
          }
        });
      }
    } catch (error) {
      requestPointerLockFallback();
    }
  }

  function requestPointerLockFallback() {
    try {
      const request = canvas.requestPointerLock();
      if (request && typeof request.catch === 'function') request.catch(showError);
    } catch (error) {
      showError(error);
    }
  }

  canvas.addEventListener('click', () => {
    if (!state.locked) {
      requestLock();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    state.locked = document.pointerLockElement === canvas;
    state.keys.clear();
    if (!state.locked) {
      overlay.style.display = 'flex';
    } else {
      state.lastTime = 0;
    }
  });

  document.addEventListener('pointerlockerror', () => {
    showError(new Error('Pointer lock was refused. Click the arena to try again.'));
  });

  document.addEventListener('mousemove', (event) => {
    if (!state.locked) return;
    state.player = look(state.player, event.movementX || 0, event.movementY || 0);
    syncPlayer();
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    if (!state.locked) return;
    firePulse();
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyR') {
      if (state.round.status === 'won' || state.round.status === 'lost') {
        resetRound();
      }
      return;
    }
    state.keys.add(event.code);
    if (state.locked) event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    state.keys.delete(event.code);
  });

  window.addEventListener('blur', () => {
    state.keys.clear();
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  });

  syncPlayer();
  syncDrones();
  renderHud(hudRoot, state.round);
  overlay.style.display = 'flex';

  requestAnimationFrame(frame);
}

try {
  createGame();
} catch (error) {
  showError(error);
}
