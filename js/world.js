import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export const DIMENSIONS = [
  { name: "Dschungel", start: 0, end: 15, sky: "#9bcbb7", fog: "#9bcbb7", ground: "#416e43", platform: "#557c45", accent: "#9ee37b" },
  { name: "Tempelruinen", start: 15, end: 30, sky: "#c5a77c", fog: "#c5a77c", ground: "#745a46", platform: "#96806a", accent: "#e5c28a" },
  { name: "Wolkenwelt", start: 30, end: 45, sky: "#92b9e8", fog: "#b5d5ef", ground: "#849bb2", platform: "#d8e6f4", accent: "#ffffff" },
  { name: "Vulkanwelt", start: 45, end: 60, sky: "#542b32", fog: "#783b37", ground: "#512d2b", platform: "#8a4434", accent: "#ff9b43" },
  { name: "Himmelsdimension", start: 60, end: 75, sky: "#292952", fog: "#5c5b91", ground: "#39366b", platform: "#7777c6", accent: "#b7aaff" }
];

export function dimensionForHeight(height) {
  const index = Math.min(DIMENSIONS.length - 1, Math.floor(Math.max(0, height) / 32.25));
  return { ...DIMENSIONS[index], index };
}

export function createWorld() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#090a24");
  scene.fog = new THREE.Fog("#08091d", 36, 145);
  scene.add(new THREE.HemisphereLight("#7db6ff", "#17132f", 1.8));
  const sun = new THREE.DirectionalLight("#fff1d1", 2.5);
  sun.position.set(-20, 45, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const platforms = [];
  const hazards = [];
  const shops = [];
  const checkpoints = [];
  const materials = new Map();

  // Dichtes, langsames Sternenfeld fuer eine kuhlere Dimension.
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = [];
  for (let i = 0; i < 420; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 18 + Math.random() * 48;
    starPositions.push(
      Math.cos(angle) * radius,
      4 + Math.random() * 150,
      Math.sin(angle) * radius
    );
  }
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
  const starField = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
      color: "#91caff",
      size: 0.16,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true
    })
  );
  scene.add(starField);

  function material(color, roughness = 0.8, emissive = "#000000") {
    const key = `${color}:${roughness}:${emissive}`;
    if (!materials.has(key)) {
      materials.set(key, new THREE.MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity: 0.45 }));
    }
    return materials.get(key);
  }

  function addPlatform({ x, y, z, width, depth, color, name, kind = "static", section = 0 }) {
    const thickness = 0.65;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, thickness, depth),
      material(color)
    );
    mesh.position.set(x, y - thickness / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.platformKind = kind;
    scene.add(mesh);
    const platform = {
      mesh, x, y, z, width, depth, top: y, thickness, name, kind, section,
      phase: Math.random() * Math.PI * 2,
      start: new THREE.Vector3(x, mesh.position.y, z),
      triggered: false,
      fallingTime: 0
    };
    platforms.push(platform);
    return platform;
  }

  addPlatform({ x: 0, y: 0, z: 0, width: 18, depth: 18, color: DIMENSIONS[0].ground, name: "Start" });

  const route = [];
  for (let section = 0; section < DIMENSIONS.length; section++) {
    const theme = DIMENSIONS[section];
    for (let local = 0; local < 15; local++) {
      const index = section * 15 + local;
      const y = (index + 1) * 2.15;
      const angle = -0.75 + index * 0.58;
      const radius = 4.1 + (local % 4) * 0.18;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const shrink = Math.min(1.65, index * 0.012);
      const width = Math.max(2.35, 4.5 - shrink);
      let kind = "static";
      if (index > 8 && index % 13 === 7) kind = "moving";
      else if (index > 10 && index % 17 === 9) kind = "disappearing";
      else if (index > 12 && index % 19 === 11) kind = "falling";
      const platform = addPlatform({
        x, y, z, width, depth: width,
        color: theme.platform,
        name: `${theme.name} ${local + 1}`,
        kind, section
      });
      route.push(platform);

      if (section === 3 && local % 3 === 1) {
        const lava = new THREE.Mesh(
          new THREE.CircleGeometry(2.2, 24),
          new THREE.MeshBasicMaterial({ color: "#ff542f", transparent: true, opacity: 0.7 })
        );
        lava.rotation.x = -Math.PI / 2;
        lava.position.set(x, y - 2.9, z);
        scene.add(lava);
      }

      if (section === 3 && local % 3 === 2) {
        const fireball = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 16, 12),
          new THREE.MeshStandardMaterial({ color: "#ff713a", emissive: "#ef361b", emissiveIntensity: 1.2 })
        );
        fireball.position.set(x + 2, y + 1.2, z);
        fireball.castShadow = true;
        scene.add(fireball);
        hazards.push({ mesh: fireball, center: new THREE.Vector3(x, y + 1.2, z), phase: Math.random() * 6, radius: 2.1 });
      }

      if (local === 13) {
        const portal = new THREE.Mesh(
          new THREE.TorusGeometry(1.8, 0.11, 12, 48),
          new THREE.MeshStandardMaterial({ color: "#70d7ff", emissive: "#1587ff", emissiveIntensity: 1.5 })
        );
        portal.position.set(x, y + 1.9, z);
        portal.rotation.y = angle + Math.PI / 2;
        scene.add(portal);

        const innerGlow = new THREE.Mesh(
          new THREE.CircleGeometry(1.55, 32),
          new THREE.MeshBasicMaterial({
            color: "#38aaff",
            transparent: true,
            opacity: 0.09,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        innerGlow.position.copy(portal.position);
        innerGlow.rotation.copy(portal.rotation);
        scene.add(innerGlow);
      }
    }
  }

  const lastPlatform = route[route.length - 1];
  const goalHeight = lastPlatform.y + 2.35;
  addPlatform({
    x: lastPlatform.x,
    y: goalHeight,
    z: lastPlatform.z,
    width: 8,
    depth: 8,
    color: DIMENSIONS[4].accent,
    name: "Zielplattform",
    section: 4
  });
  const goalLight = new THREE.PointLight(DIMENSIONS[4].accent, 4, 18);
  goalLight.position.set(lastPlatform.x, goalHeight + 4, lastPlatform.z);
  scene.add(goalLight);

  const start = route[0];
  addPlatform({ x: start.x, y: start.y, z: start.z, width: 5.4, depth: 5.4, color: DIMENSIONS[0].platform, name: "Erster Sprung" });

  for (const section of DIMENSIONS) {
    const checkpointPlatform = route[section.start + 14];
    checkpoints.push({
      name: `${section.name} Checkpoint`,
      position: new THREE.Vector3(checkpointPlatform.x, checkpointPlatform.y, checkpointPlatform.z),
      dimension: section.index ?? DIMENSIONS.indexOf(section)
    });

    const shopPlatform = route[section.start + 7];
    const shop = new THREE.Group();
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.05, 0.25, 16),
      material("#d4ae68")
    );
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.8, 0.12),
      material("#493c2d")
    );
    sign.position.y = 1.15;
    shop.add(stand, sign);
    shop.position.set(shopPlatform.x + 1.25, shopPlatform.y, shopPlatform.z);
    shop.userData.label = "Shop";
    scene.add(shop);
    shops.push({ mesh: shop, position: shop.position.clone(), name: "Reisenden-Shop" });
  }

  const decoration = new THREE.Group();
  for (let i = 0; i < 22; i++) {
    const angle = i * 2.4;
    const radius = 10 + (i % 4) * 1.5;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.45, 3 + (i % 3), 7),
      material(i % 2 ? "#60452e" : "#755337")
    );
    trunk.position.set(Math.cos(angle) * radius, 1.7, Math.sin(angle) * radius);
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(1.4 + (i % 3) * 0.2, 9, 7),
      material(i % 2 ? "#3d7945" : "#528c4a")
    );
    crown.position.copy(trunk.position).add(new THREE.Vector3(0, 2.2, 0));
    decoration.add(trunk, crown);
  }
  scene.add(decoration);

  function update(delta, elapsed) {
    starField.position.y = Math.sin(elapsed * 0.08) * 0.8;
    starField.rotation.y = elapsed * 0.002;
    for (const platform of platforms) {
      if (platform.kind === "moving") {
        platform.mesh.position.x = platform.start.x + Math.sin(elapsed * 0.9 + platform.phase) * 1.5;
        platform.mesh.position.z = platform.start.z + Math.cos(elapsed * 0.7 + platform.phase) * 0.7;
      } else if (platform.kind === "disappearing") {
        const visible = Math.sin(elapsed * 1.5 + platform.phase) > -0.15;
        platform.mesh.visible = visible;
        platform.active = visible;
      } else if (platform.kind === "falling" && platform.triggered) {
        platform.fallingTime += delta;
        if (platform.fallingTime > 0.35) {
          platform.mesh.position.y -= 9 * delta;
          platform.mesh.visible = platform.mesh.position.y > platform.start.y - 7;
          platform.active = platform.mesh.visible;
        }
      }
      platform.x = platform.mesh.position.x;
      platform.z = platform.mesh.position.z;
      platform.top = platform.mesh.position.y + platform.thickness / 2;
      if (platform.active === undefined) platform.active = true;
    }

    for (const hazard of hazards) {
      const t = elapsed * 1.3 + hazard.phase;
      hazard.mesh.position.set(
        hazard.center.x + Math.cos(t) * hazard.radius,
        hazard.center.y + Math.sin(t * 1.7) * 0.8,
        hazard.center.z + Math.sin(t) * hazard.radius
      );
    }
    for (const shop of shops) shop.mesh.rotation.y += delta * 0.4;
  }

  function setDimension(index) {
    const theme = DIMENSIONS[index];
    const colors = ["#0c1d27", "#19172d", "#101d42", "#1f0d1d", "#080c31"];
    const fogs = ["#0c1d27", "#19172d", "#101d42", "#1f0d1d", "#080c31"];
    scene.background.set(colors[index]);
    scene.fog.color.set(fogs[index]);
  }

  return { scene, platforms, route, hazards, shops, checkpoints, goalHeight, update, setDimension };
}
