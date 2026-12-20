import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { createWorld, MAX_HEIGHT, dimensionForHeight } from "./world.js";
import { Player } from "./player.js";
import { Coins } from "./coins.js";
import { Checkpoints } from "./checkpoints.js";
import { Shop } from "./shop.js";
import { UI } from "./ui.js";
import { loadSave, saveGame, resetSave, unlockAchievement } from "./saveSystem.js";

const state = loadSave();
const root = document.querySelector("#game");
const renderer = new THREE.WebGLRenderer({ antialias: state.quality !== "low" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualityRatio(state.quality)));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = state.quality !== "low";
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
root.append(renderer.domElement);

const world = createWorld();
const player = new Player(world.scene);
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 260);
const shopState = { message: "" };
let running = false;
let shopOpen = false;
let yaw = 0;
let pitch = 0.18;
let elapsed = 0;
let highestHeight = Math.max(0, state.bestHeight || 0);
let currentDimension = 0;
let previousTime = performance.now();
let activeAbilityName = "";
let toastCoin = null;

const ui = new UI(state, {
  start: startGame,
  pause: pauseGame,
  restart: restartGame,
  closeShop: closeShop,
  resetSave: clearSave,
  settingsChanged: applySettings,
  getCoins: () => state.coins,
  getMessage: () => shopState.message
});

const checkpoints = new Checkpoints(
  world.scene,
  world.checkpoints,
  state,
  new THREE.Vector3(0, 0, 0),
  (name) => {
    ui.notify(`Checkpoint aktiviert: ${name}`);
    unlockAchievement(state, "first-checkpoint");
  }
);
if (state.checkpoint?.position) {
  player.setPosition(new THREE.Vector3(...state.checkpoint.position));
}
const coins = new Coins(world.scene, world.route, state, (position) => {
  ui.notify("+1 Münze");
  toastCoin = { position: position.clone(), started: elapsed };
  saveGame(state);
});
const shop = new Shop(state, player, (text) => {
  shopState.message = text;
  ui.showShopMessage(text);
});

function qualityRatio(quality) {
  if (quality === "low") return 1;
  if (quality === "medium") return 1.5;
  return 2;
}

function applySettings() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualityRatio(state.quality)));
  renderer.shadowMap.enabled = state.quality !== "low";
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function startGame() {
  running = true;
  ui.hideMenu();
  renderer.domElement.requestPointerLock?.();
}

function pauseGame() {
  if (!running || shopOpen) return;
  running = false;
  ui.showMenu("Pausiert", "Dein Aufstieg wartet auf dich.", "Weiterspielen");
  if (document.pointerLockElement) document.exitPointerLock();
}

function restartGame() {
  player.setPosition(new THREE.Vector3(0, 0, 0));
  running = true;
  ui.hideMenu();
  renderer.domElement.requestPointerLock?.();
}

function openShop() {
  if (!running || shopOpen) return;
  shopOpen = true;
  running = false;
  shop.open = true;
  if (document.pointerLockElement) document.exitPointerLock();
  ui.showShop(state.coins, (id) => {
    const purchased = shop.buy(id, elapsed);
    saveGame(state);
    return purchased;
  });
}

function closeShop() {
  if (!shopOpen) return;
  shopOpen = false;
  shop.open = false;
  ui.hideShop();
  running = true;
  renderer.domElement.requestPointerLock?.();
}

function clearSave() {
  const confirmed = window.confirm("Möchtest du wirklich Münzen, Fortschritt und Einstellungen löschen?");
  if (!confirmed) return;
  const fresh = resetSave();
  Object.assign(state, fresh);
  window.location.reload();
}

document.addEventListener("mousemove", (event) => {
  if (!document.pointerLockElement || !running) return;
  yaw -= event.movementX * 0.0025;
  pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.002, -0.12, 0.82);
});

document.addEventListener("pointerlockchange", () => {
  // Pointer Lock ist nur für die Maus wichtig. Das Spiel bleibt auch ohne
  // explizites Lock laufen, damit Tastatursteuerung in allen Browsern funktioniert.
});

window.addEventListener("keydown", (event) => {
  if (event.code === "KeyE" && running) {
    const nearby = world.shops.find((item) => {
      const shopPosition = item.position.clone();
      shopPosition.y += 0.8;
      return shopPosition.distanceTo(player.position.clone().add(new THREE.Vector3(0, 0.8, 0))) < 3;
    });
    if (nearby) openShop();
    else ui.notify("Kein Shop in der Nähe.");
  }
  if (event.key === "Escape" && running) pauseGame();
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener("blur", () => {
  player.keys.clear();
  player.jumpRequested = false;
  player.jumpBuffer = 0;
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    player.keys.clear();
    player.jumpRequested = false;
  }
});

function updateCamera(delta) {
  const distance = 7.3;
  const horizontal = Math.cos(pitch) * distance;
  const destination = new THREE.Vector3(
    player.position.x + Math.sin(yaw) * horizontal,
    player.position.y + 2 + Math.sin(pitch) * distance,
    player.position.z + Math.cos(yaw) * horizontal
  );
  camera.position.lerp(destination, 1 - Math.exp(-6 * delta));
  camera.lookAt(player.position.x, player.position.y + 1.0, player.position.z);
}

function checkHazards() {
  const center = player.position.clone().add(new THREE.Vector3(0, 0.9, 0));
  return world.hazards.some((hazard) => {
    if (hazard.type === "lava") {
      const horizontalDistance = Math.hypot(center.x - hazard.center.x, center.z - hazard.center.z);
      return horizontalDistance < hazard.radius && center.y < hazard.center.y + 1.1 &&
        center.y > hazard.center.y - 1.5;
    }
    return center.distanceTo(hazard.mesh.position) < 0.85;
  });
}

function respawn(reason) {
  if (player.abilities.shield) {
    delete player.abilities.shield;
    ui.notify("Sturzschutz hat dich gerettet!");
    checkpoints.respawn(player, true);
    return;
  }
  ui.notify(reason);
  checkpoints.respawn(player);
}

function updateAbilityHud() {
  const abilities = [
    ["highJump", "Hochsprung"],
    ["sprint", "Sprint"],
    ["doubleJump", "Doppelsprung"],
    ["magnet", "Münzmagnet"]
  ];
  const active = abilities.find(([id]) => (player.abilities[id] ?? 0) > elapsed);
  activeAbilityName = active?.[1] ?? (player.abilities.shield ? "Sturzschutz" : "");
  const timeLeft = active ? player.abilities[active[0]] - elapsed : 0;
  return { name: activeAbilityName, time: timeLeft };
}

function update(time) {
  requestAnimationFrame(update);
  const delta = Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;

  if (running) {
    elapsed += delta;
    world.update(delta, elapsed);
    player.update(delta, yaw, world.platforms, elapsed, world.climbables);

    if (player.position.y < (state.checkpoint?.position?.[1] ?? 0) - 12) {
      respawn("Sturz! Du bist beim letzten Checkpoint.");
    } else if (checkHazards()) {
      respawn("Lava! Der letzte Checkpoint wartet.");
    }

    const height = Math.max(0, player.position.y);
    highestHeight = Math.max(highestHeight, height);
    state.bestHeight = Math.max(state.bestHeight, Math.floor(highestHeight));

    const dimension = dimensionForHeight(height);
    if (dimension.index !== currentDimension) {
      currentDimension = dimension.index;
      world.setDimension(currentDimension);
      state.highestDimension = Math.max(state.highestDimension, currentDimension);
      saveGame(state);
      ui.notify(`Willkommen in der ${dimension.name}!`);
      unlockAchievement(state, `dimension-${currentDimension}`);
    }

    checkpoints.update(player.position, elapsed);
    const magnetActive = player.hasAbility("magnet", elapsed);
    coins.update(delta, elapsed, player, magnetActive);

    const ability = updateAbilityHud();
    ui.update({
      height,
      progress: (height / MAX_HEIGHT) * 100,
      coins: state.coins,
      dimension: dimension.name,
      ability: ability.name,
      abilityTime: ability.time,
      checkpoint: checkpoints.getName()
    });

    if (player.onGround && player.position.y >= world.goalHeight - 0.1) {
      unlockAchievement(state, "reached-the-sky");
      ui.notify("Du hast den Himmel erreicht! Glückwunsch!");
      checkpoints.respawn(player);
    }

    if (toastCoin && elapsed - toastCoin.started > 0.35) toastCoin = null;
    if (Math.floor(time / 3000) !== Math.floor((time - delta * 1000) / 3000)) saveGame(state);
    updateCamera(delta);
  }

  renderer.render(world.scene, camera);
}

updateCamera(1);
requestAnimationFrame(update);
