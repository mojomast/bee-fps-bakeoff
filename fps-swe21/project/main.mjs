import * as THREE from './vendor/three.module.js';
import { PLAYER_SPAWN, BOT_SPAWNS, blocked, wallDistance, buildArena } from './arena.mjs';
import { createBots, stepBots, buildBot } from './bots.mjs';
import { createRound, tickRound, fire } from './combat.mjs';
import { renderHud } from './hud.mjs';
import { look, move } from './player.mjs';

const EYE_HEIGHT = 1.6;
const MAX_DELTA = 0.05;
const PULSE_VISIBLE_SECONDS = 0.09;

export function boot() {
  const canvas = document.getElementById('game');
  const hudNode = document.getElementById('hud');
  const statusNode = document.getElementById('status');
  const statusMessage = document.getElementById('status-message');
  const errorNode = document.getElementById('error');

  if (!canvas || !hudNode || !statusNode || !statusMessage || !errorNode) {
    throw new Error('The game page is missing a required element.');
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020617);
  scene.fog = new THREE.Fog(0x020617, 16, 42);

  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 100);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  scene.add(new THREE.HemisphereLight(0x9db8ff, 0x101827, 1.15));

  const keyLight = new THREE.DirectionalLight(0xdbeafe, 1.5);
  keyLight.position.set(5, 9, 6);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x38bdf8, 18, 24, 1.8);
  rimLight.position.set(0, 4, -5);
  scene.add(rimLight);

  buildArena(THREE, scene);

  const keys = new Set();
  const botMeshes = new Map();
  const pulseEffects = [];
  const viewDirection = new THREE.Vector3();

  let player;
  let bots;
  let round;
  let lastTime = performance.now();
  let lockProblem = '';
  let hasStarted = false;

  function setError(message) {
    errorNode.textContent = message;
    errorNode.hidden = !message;
  }

  function updateCamera() {
    camera.position.set(player.x, EYE_HEIGHT, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  }

  function syncBotMeshes() {
    for (const bot of bots) {
      let mesh = botMeshes.get(bot.id);
      if (!mesh) {
        mesh = buildBot(THREE);
        scene.add(mesh);
        botMeshes.set(bot.id, mesh);
      }
      mesh.position.set(bot.x, bot.y, bot.z);
      mesh.visible = bot.alive;
    }
  }

  function updateOverlay() {
    const locked = document.pointerLockElement === canvas;
    const terminal = round.status !== 'playing';

    if (lockProblem) {
      statusMessage.textContent = lockProblem;
    } else if (round.status === 'won') {
      statusMessage.textContent = 'Arena cleared. Press R to restart.';
    } else if (round.status === 'lost') {
      statusMessage.textContent = 'Training failed. Press R to restart.';
    } else {
      statusMessage.textContent = hasStarted ? 'Click to resume.' : 'Click to start.';
    }

    statusNode.hidden = locked && !terminal && !lockProblem;
  }

  function resetGame() {
    player = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z, yaw: 0, pitch: 0 };
    bots = createBots(BOT_SPAWNS);
    round = createRound(bots.length);
    keys.clear();
    syncBotMeshes();
    updateCamera();
    renderHud(hudNode, round);
    updateOverlay();
  }

  function movementInput() {
    const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    return { forward, strafe };
  }

  function requestLock() {
    lockProblem = '';
    updateOverlay();
    try {
      const request = canvas.requestPointerLock();
      if (request && typeof request.catch === 'function') {
        request.catch(() => {
          lockProblem = 'Pointer lock was denied. Click the arena to try again.';
          updateOverlay();
        });
      }
    } catch {
      lockProblem = 'Pointer lock is unavailable in this browser.';
      updateOverlay();
    }
  }

  function addPulseEffect(origin, direction, distance) {
    const length = Math.max(0.5, Math.min(Number.isFinite(distance) ? distance : 24, 32));
    const start = new THREE.Vector3(
      origin.x + direction.x * 0.35,
      origin.y + direction.y * 0.35,
      origin.z + direction.z * 0.35,
    );
    const end = new THREE.Vector3(
      origin.x + direction.x * length,
      origin.y + direction.y * length,
      origin.z + direction.z * length,
    );
    const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
    const material = new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.95 });
    const beam = new THREE.Line(geometry, material);
    scene.add(beam);
    pulseEffects.push({ beam, until: performance.now() / 1000 + PULSE_VISIBLE_SECONDS });
  }

  function expirePulseEffects(now) {
    for (let index = pulseEffects.length - 1; index >= 0; index -= 1) {
      const effect = pulseEffects[index];
      if (effect.until <= now) {
        scene.remove(effect.beam);
        effect.beam.geometry.dispose();
        effect.beam.material.dispose();
        pulseEffects.splice(index, 1);
      }
    }
  }

  function firePulse() {
    if (round.status !== 'playing') return;

    updateCamera();
    camera.updateMatrixWorld();
    camera.getWorldDirection(viewDirection).normalize();

    const origin = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const direction = { x: viewDirection.x, y: viewDirection.y, z: viewDirection.z };
    const limitingDistance = wallDistance(origin, direction);
    const result = fire(round, origin, direction, bots, limitingDistance);
    const shotFired = result.state.shots !== round.shots;

    round = result.state;
    bots = result.bots;
    if (shotFired) addPulseEffect(origin, direction, limitingDistance);
    syncBotMeshes();
    renderHud(hudNode, round);
    updateOverlay();
  }

  function resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
  }

  function frame(now) {
    const seconds = now / 1000;
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0), MAX_DELTA);
    lastTime = now;

    if (document.pointerLockElement === canvas && round.status === 'playing') {
      player = move(player, movementInput(), dt, blocked);
      const stepped = stepBots(bots, player, dt, blocked);
      bots = stepped.bots;
      round = tickRound(round, dt, stepped.damage);
      syncBotMeshes();
    }

    expirePulseEffects(seconds);
    updateCamera();
    renderer.render(scene, camera);
    renderHud(hudNode, round);
    updateOverlay();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener('click', event => {
    if (event.button !== 0) return;
    if (document.pointerLockElement !== canvas) {
      requestLock();
      return;
    }
    firePulse();
  });

  document.addEventListener('mousemove', event => {
    if (document.pointerLockElement !== canvas) return;
    const angles = look(player, event.movementX, event.movementY);
    player = { ...player, yaw: angles.yaw, pitch: angles.pitch };
  });

  document.addEventListener('pointerlockchange', () => {
    keys.clear();
    if (document.pointerLockElement === canvas) {
      lockProblem = '';
      hasStarted = true;
    }
    updateOverlay();
  });

  document.addEventListener('pointerlockerror', () => {
    lockProblem = 'Pointer lock could not be enabled. Click the arena to try again.';
    updateOverlay();
  });

  window.addEventListener('keydown', event => {
    if (event.code === 'KeyR' && round.status !== 'playing') {
      resetGame();
      event.preventDefault();
      return;
    }

    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(event.code)) {
      keys.add(event.code);
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', event => {
    keys.delete(event.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
  });

  window.addEventListener('resize', resize);

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    setError('The WebGL rendering context was lost. Reload the page to restart the arena.');
  });

  resize();
  resetGame();
  requestAnimationFrame(frame);

  return { scene, camera, renderer };
}

function showStartupError(error) {
  const errorNode = document.getElementById('error');
  if (!errorNode) return;
  const message = error instanceof Error ? error.message : String(error);
  errorNode.textContent = `Unable to start the training arena: ${message}`;
  errorNode.hidden = false;
}

function start() {
  try {
    boot();
  } catch (error) {
    showStartupError(error);
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}
