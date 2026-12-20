import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Coins {
  constructor(scene, route, state, onCollect) {
    this.scene = scene;
    this.state = state;
    this.onCollect = onCollect;
    this.items = [];
    const geometry = new THREE.TorusGeometry(0.35, 0.11, 8, 18);
    const material = new THREE.MeshStandardMaterial({
      color: "#ffd85c",
      emissive: "#8f5710",
      emissiveIntensity: 0.45,
      metalness: 0.65,
      roughness: 0.28
    });

    route.forEach((platform, index) => {
      const count = index % 5 === 0 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const coin = new THREE.Mesh(geometry, material);
        const side = count === 2 ? (i === 0 ? -0.75 : 0.75) : 0;
        coin.position.set(platform.x + side, platform.y + 1.05, platform.z);
        coin.rotation.x = Math.PI / 2;
        coin.castShadow = true;
        scene.add(coin);
        this.items.push({ mesh: coin, baseY: coin.position.y, collected: false, phase: index * 0.4 + i });
      }
    });
  }

  update(delta, elapsed, player, magnetActive) {
    const playerCenter = player.position.clone().add(new THREE.Vector3(0, 0.9, 0));
    for (const item of this.items) {
      if (item.collected) continue;
      item.mesh.rotation.z += delta * 2.5;
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2 + item.phase) * 0.12;
      const distance = item.mesh.position.distanceTo(playerCenter);
      const collectDistance = magnetActive ? 5 : 1.05;
      if (distance < collectDistance) {
        item.collected = true;
        this.scene.remove(item.mesh);
        this.state.coins += 1;
        this.onCollect(item.mesh.position);
      }
    }
  }
}
