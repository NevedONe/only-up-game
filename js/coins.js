import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Coins {
  constructor(scene, route, state, onCollect) {
    this.scene = scene;
    this.state = state;
    this.onCollect = onCollect;
    this.items = [];
    this.effects = [];
    if (!Array.isArray(state.collectedCoins)) state.collectedCoins = [];
    const collected = new Set(state.collectedCoins);
    const geometry = new THREE.TorusGeometry(0.35, 0.11, 8, 18);
    const material = new THREE.MeshStandardMaterial({
      color: "#79dcff",
      emissive: "#087fc2",
      emissiveIntensity: 1.05,
      metalness: 0.65,
      roughness: 0.28
    });

    route.forEach((platform, index) => {
      const count = index % 5 === 0 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const id = `${index}-${i}`;
        if (collected.has(id)) continue;
        const coin = new THREE.Mesh(geometry, material);
        const side = count === 2 ? (i === 0 ? -0.75 : 0.75) : 0;
        coin.position.set(platform.x + side, platform.y + 1.05, platform.z);
        coin.rotation.x = Math.PI / 2;
        coin.castShadow = true;
        scene.add(coin);
        this.items.push({ id, mesh: coin, baseY: coin.position.y, collected: false, phase: index * 0.4 + i });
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
        this.state.collectedCoins.push(item.id);
        this.state.coins += 1;
        this.createPickupEffect(item.mesh.position);
        this.onCollect(item.mesh.position);
      }
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const effect = this.effects[i];
      effect.age += delta;
      effect.group.position.y += delta * 1.4;
      effect.group.scale.setScalar(0.55 + effect.age * 2.2);
      effect.material.opacity = Math.max(0, 1 - effect.age / 0.55);
      if (effect.age >= 0.55) {
        this.scene.remove(effect.group);
        for (const child of effect.group.children) child.geometry.dispose();
        effect.material.dispose();
        this.effects.splice(i, 1);
      }
    }
  }

  createPickupEffect(position) {
    const group = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({
      color: "#83e9ff",
      transparent: true,
      opacity: 1,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 18), material);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    for (let i = 0; i < 6; i++) {
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), material);
      const angle = (i / 6) * Math.PI * 2;
      spark.position.set(Math.cos(angle) * 0.45, 0.08, Math.sin(angle) * 0.45);
      group.add(spark);
    }
    group.position.copy(position);
    this.scene.add(group);
    this.effects.push({ group, material, age: 0 });
  }
}
