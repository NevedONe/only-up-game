import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { saveGame } from "./saveSystem.js";

export class Checkpoints {
  constructor(scene, checkpointData, state, initialPosition, onActivate) {
    this.scene = scene;
    this.state = state;
    this.onActivate = onActivate;
    this.items = [];
    this.activeIndex = -1;

    checkpointData.forEach((data, index) => {
      const mesh = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 1, 0.25, 18),
        new THREE.MeshStandardMaterial({ color: "#6d7565", roughness: 0.6 })
      );
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55),
        new THREE.MeshStandardMaterial({
          color: "#91e2c7",
          emissive: "#1d916e",
          emissiveIntensity: 0.3
        })
      );
      crystal.position.y = 1.1;
      mesh.add(base, crystal);
      mesh.position.copy(data.position);
      scene.add(mesh);
      this.items.push({ ...data, mesh, crystal });
    });

    const saved = state.checkpoint;
    const savedIndex = saved ? this.items.findIndex((item) => item.name === saved.name) : -1;
    if (savedIndex >= 0) {
      this.activeIndex = savedIndex;
      const checkpoint = this.items[savedIndex];
      const validPosition = Array.isArray(saved.position) && saved.position.length === 3;
      const savedPosition = validPosition ? new THREE.Vector3(...saved.position) : null;
      if (!savedPosition || savedPosition.distanceTo(checkpoint.position) > 3) {
        this.state.checkpoint = {
          name: checkpoint.name,
          position: checkpoint.position.toArray(),
          dimension: checkpoint.dimension
        };
        saveGame(this.state);
      }
    }
    else {
      this.state.checkpoint = {
        name: "Start",
        position: initialPosition.toArray(),
        dimension: 0
      };
      saveGame(this.state);
    }
  }

  update(playerPosition, elapsed) {
    for (const item of this.items) {
      item.crystal.rotation.y = elapsed * 0.9;
      item.crystal.position.y = 1.1 + Math.sin(elapsed * 2) * 0.12;
    }
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (playerPosition.distanceTo(item.position) < 1.8 && i > this.activeIndex) {
        this.activeIndex = i;
        this.state.checkpoint = {
          name: item.name,
          position: item.position.toArray(),
          dimension: item.dimension
        };
        saveGame(this.state);
        item.crystal.material.emissiveIntensity = 1.2;
        this.onActivate(item.name);
      }
    }
  }

  respawn(player, protectedFromFall = false) {
    const checkpoint = this.state.checkpoint;
    const position = checkpoint?.position
      ? new THREE.Vector3(...checkpoint.position)
      : new THREE.Vector3(0, 0, 0);
    position.y += protectedFromFall ? 0.2 : 0.05;
    player.setPosition(position);
  }

  getName() {
    return this.state.checkpoint?.name ?? "Start";
  }
}
