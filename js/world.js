import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export const DIMENSIONS = [
  { name: "Dschungel", start: 0, end: 64.5, sky: "#9bcbb7", fog: "#9bcbb7", ground: "#416e43", platform: "#557c45", accent: "#9ee37b" },
  { name: "Tempelruinen", start: 64.5, end: 129, sky: "#c5a77c", fog: "#c5a77c", ground: "#745a46", platform: "#96806a", accent: "#e5c28a" },
  { name: "Wolkenwelt", start: 129, end: 193.5, sky: "#92b9e8", fog: "#b5d5ef", ground: "#849bb2", platform: "#d8e6f4", accent: "#ffffff" },
  { name: "Vulkanwelt", start: 193.5, end: 258, sky: "#542b32", fog: "#783b37", ground: "#512d2b", platform: "#8a4434", accent: "#ff9b43" },
  { name: "Himmelsdimension", start: 258, end: 322.5, sky: "#292952", fog: "#5c5b91", ground: "#39366b", platform: "#7777c6", accent: "#b7aaff" }
];

export const PLATFORMS_PER_DIMENSION = 30;
export const TOTAL_ROUTE_PLATFORMS = PLATFORMS_PER_DIMENSION * DIMENSIONS.length;
export const MAX_HEIGHT = TOTAL_ROUTE_PLATFORMS * 2.15;

export function dimensionForHeight(height) {
  const index = Math.min(DIMENSIONS.length - 1, Math.floor(Math.max(0, height) / DIMENSIONS[0].end));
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
  const climbables = [];
  const waterfalls = [];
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
    const accent = DIMENSIONS[section].accent;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, thickness, depth),
      material(color)
    );
    const underside = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.16, 0.2, depth + 0.16),
      material(accent, 0.52, accent)
    );
    underside.position.y = -0.13;
    underside.castShadow = true;
    mesh.add(underside);
    const topInset = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.5, width - 0.18), 0.025, Math.max(0.5, depth - 0.18)),
      material(color, 0.92)
    );
    topInset.position.y = thickness / 2 + 0.008;
    mesh.add(topInset);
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
      fallingTime: 0,
      deltaX: 0,
      deltaY: 0,
      deltaZ: 0
    };
    platforms.push(platform);
    return platform;
  }

  addPlatform({ x: 0, y: 0, z: 0, width: 42, depth: 42, color: DIMENSIONS[0].ground, name: "Start" });

  const route = [];
  for (let section = 0; section < DIMENSIONS.length; section++) {
    const theme = DIMENSIONS[section];
    for (let local = 0; local < PLATFORMS_PER_DIMENSION; local++) {
      const index = section * PLATFORMS_PER_DIMENSION + local;
      const y = (index + 1) * 2.15;
      const angle = -0.75 + index * 0.58;
      const radius = 4.5 + (local % 4) * 0.32;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const difficulty = local / PLATFORMS_PER_DIMENSION;
      const width = Math.max(2.3, 4.8 - section * 0.28 - difficulty * 1.1);
      let kind = "static";
      if (local > 5 && index % 11 === 7) kind = "moving";
      else if (local > 8 && index % 13 === 9) kind = "disappearing";
      else if (local > 10 && index % 17 === 11) kind = "falling";
      const platform = addPlatform({
        x, y, z, width, depth: width,
        color: theme.platform,
        name: `${theme.name} ${local + 1}`,
        kind, section
      });
      route.push(platform);

      // Climbable kapok trees are optional shortcuts in the jungle.
      if (section === 0 && [5, 14, 23].includes(local)) {
        const treeX = x + Math.cos(angle + Math.PI / 2) * 3.4;
        const treeZ = z + Math.sin(angle + Math.PI / 2) * 3.4;
        const treeHeight = 11;
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.82, 1.25, treeHeight, 12),
          material("#593a2c", 0.95)
        );
        trunk.position.set(treeX, y + treeHeight / 2, treeZ);
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        scene.add(trunk);
        const crown = new THREE.Mesh(
          new THREE.IcosahedronGeometry(3.2, 1),
          material("#23724b", 0.9)
        );
        crown.position.set(treeX, y + treeHeight + 1.4, treeZ);
        crown.castShadow = true;
        scene.add(crown);
        const vine = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.065, treeHeight - 1, 6),
          new THREE.MeshStandardMaterial({ color: "#77ce73", emissive: "#214c20", emissiveIntensity: 0.4 })
        );
        vine.position.set(treeX + 0.78, y + treeHeight / 2, treeZ);
        scene.add(vine);
        addPlatform({
          x: treeX, y: y + treeHeight, z: treeZ,
          width: 4.4, depth: 4.4, color: "#3d8d62",
          name: "Baumkrone", section
        });
        climbables.push({ x: treeX, z: treeZ, bottom: y, top: y + treeHeight, radius: 1.9 });
      }

      if (section === 3 && local % 4 === 1) {
        const lava = new THREE.Mesh(
          new THREE.CircleGeometry(2.8, 24),
          new THREE.MeshBasicMaterial({ color: "#ff542f", transparent: true, opacity: 0.8 })
        );
        lava.rotation.x = -Math.PI / 2;
        lava.position.set(x, y - 3.2, z);
        scene.add(lava);
        hazards.push({
          type: "lava",
          center: new THREE.Vector3(x, y - 3.2, z),
          radius: 2.8
        });
      }

      if (section === 3 && local % 4 === 2) {
        const fireball = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 16, 12),
          new THREE.MeshStandardMaterial({ color: "#ff713a", emissive: "#ef361b", emissiveIntensity: 1.2 })
        );
        fireball.position.set(x + 2, y + 1.2, z);
        fireball.castShadow = true;
        scene.add(fireball);
        hazards.push({
          type: "fireball",
          mesh: fireball,
          center: new THREE.Vector3(x, y + 1.2, z),
          phase: Math.random() * 6,
          radius: 2.1
        });
      }

      if (section === 1 && local % 6 === 2) {
        const pillarHeight = 2.8 + (local % 3) * 0.7;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.52, pillarHeight, 8),
          material("#89745e")
        );
        pillar.position.set(x + width * 0.42, y + pillarHeight / 2, z);
        pillar.castShadow = true;
        scene.add(pillar);
        const capital = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.25, 1.15),
          material("#b09a78")
        );
        capital.position.set(pillar.position.x, y + pillarHeight, z);
        scene.add(capital);
      }

      if (section === 2 && local % 4 === 1) {
        const cloudMaterial = new THREE.MeshStandardMaterial({
          color: "#e5f1ff",
          roughness: 1,
          transparent: true,
          opacity: 0.82
        });
        for (let puff = 0; puff < 4; puff++) {
          const cloud = new THREE.Mesh(
            new THREE.SphereGeometry(1.2 + (puff % 2) * 0.35, 10, 8),
            cloudMaterial
          );
          cloud.position.set(
            x + (puff - 1.5) * 1.35,
            y - 3.2 - (puff % 2) * 0.3,
            z + Math.sin(puff) * 0.65
          );
          cloud.scale.y = 0.62;
          scene.add(cloud);
        }
      }

      if (section === 3 && local % 5 === 3) {
        const basalt = new THREE.Mesh(
          new THREE.ConeGeometry(1.15, 3.2 + (local % 3), 6),
          material("#342b31", 1)
        );
        basalt.position.set(x - width * 0.48, y + 1.4, z);
        basalt.rotation.z = -0.14;
        basalt.castShadow = true;
        scene.add(basalt);
      }

      if (section === 4 && local % 4 === 2) {
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.72 + (local % 3) * 0.14),
          new THREE.MeshStandardMaterial({
            color: "#a9a0ff",
            emissive: "#4435cf",
            emissiveIntensity: 1.1,
            metalness: 0.35,
            roughness: 0.22
          })
        );
        crystal.position.set(x + width * 0.42, y + 1, z);
        crystal.castShadow = true;
        scene.add(crystal);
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
  const goalHeight = lastPlatform.y + 1.75;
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

  for (let sectionIndex = 0; sectionIndex < DIMENSIONS.length; sectionIndex++) {
    const section = DIMENSIONS[sectionIndex];
    const checkpointPlatform = route[(sectionIndex + 1) * PLATFORMS_PER_DIMENSION - 1];
    checkpoints.push({
      name: `${section.name} Checkpoint`,
      position: new THREE.Vector3(checkpointPlatform.x, checkpointPlatform.y, checkpointPlatform.z),
      dimension: sectionIndex
    });

    const shopPlatform = route[sectionIndex * PLATFORMS_PER_DIMENSION + 15];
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

  // Procedural waterfall sheets and mist bring the jungle start to life.
  const mistPositions = [];
  for (let i = 0; i < 180; i++) {
    mistPositions.push(
      (Math.random() - 0.5) * 7,
      Math.random() * 15,
      (Math.random() - 0.5) * 2.2
    );
  }
  const mistGeometry = new THREE.BufferGeometry();
  mistGeometry.setAttribute("position", new THREE.Float32BufferAttribute(mistPositions, 3));
  const mist = new THREE.Points(
    mistGeometry,
    new THREE.PointsMaterial({ color: "#b9f4ff", size: 0.13, transparent: true, opacity: 0.72 })
  );
  mist.position.set(0, 0, -16);
  scene.add(mist);

  for (const x of [-15, 15]) {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 16, 8, 24),
      new THREE.MeshBasicMaterial({
        color: "#4ec9e8",
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    water.position.set(x, 8.3, -13);
    scene.add(water);
    const rockFace = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 17, 6),
      material("#354c43", 1)
    );
    rockFace.position.set(x + (x < 0 ? -3.1 : 3.1), 8, -13);
    scene.add(rockFace);
    waterfalls.push({ mesh: water, phase: x, baseX: x });
  }

  const decoration = new THREE.Group();
  for (let i = 0; i < 42; i++) {
    const angle = i * 2.4;
    const radius = 17 + (i % 5) * 1.25;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.58, 5 + (i % 4), 7),
      material(i % 2 ? "#60452e" : "#755337")
    );
    trunk.position.set(Math.cos(angle) * radius, 2.7, Math.sin(angle) * radius);
    const crown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.1 + (i % 3) * 0.35, 1),
      material(i % 2 ? "#3d7945" : "#528c4a")
    );
    crown.position.copy(trunk.position).add(new THREE.Vector3(0, 3.1, 0));
    decoration.add(trunk, crown);
  }

  for (let i = 0; i < 36; i++) {
    const angle = i * 2.399;
    const radius = 9 + (i % 6) * 1.45;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.65 + (i % 4) * 0.22, 0),
      material(i % 2 ? "#4c5a49" : "#59624b")
    );
    rock.position.set(Math.cos(angle) * radius, 0.25, Math.sin(angle) * radius);
    rock.scale.y = 0.6 + (i % 3) * 0.35;
    rock.rotation.set(angle * 0.3, angle, angle * 0.2);
    rock.castShadow = true;
    decoration.add(rock);
  }
  scene.add(decoration);

  function update(delta, elapsed) {
    starField.position.y = Math.sin(elapsed * 0.08) * 0.8;
    starField.rotation.y = elapsed * 0.002;
    for (const waterfall of waterfalls) {
      waterfall.mesh.position.x = waterfall.baseX + Math.sin(elapsed * 3 + waterfall.phase) * 0.035;
      waterfall.mesh.material.opacity = 0.52 + Math.sin(elapsed * 4 + waterfall.phase) * 0.1;
    }
    const mistAttribute = mist.geometry.attributes.position;
    for (let i = 0; i < mistAttribute.count; i++) {
      const y = mistAttribute.getY(i) - delta * (0.8 + (i % 5) * 0.18);
      mistAttribute.setY(i, y < 0 ? 15 : y);
      mistAttribute.setX(i, mistAttribute.getX(i) + Math.sin(elapsed + i) * delta * 0.14);
    }
    mistAttribute.needsUpdate = true;
    for (const platform of platforms) {
      const oldX = platform.mesh.position.x;
      const oldY = platform.mesh.position.y;
      const oldZ = platform.mesh.position.z;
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
          if (platform.fallingTime < 1.25) {
            platform.mesh.position.y -= 9 * delta;
            platform.mesh.visible = platform.mesh.position.y > platform.start.y - 7;
            platform.active = platform.mesh.visible;
          } else if (platform.fallingTime > 4.25) {
            platform.mesh.position.copy(platform.start);
            platform.mesh.visible = true;
            platform.active = true;
            platform.triggered = false;
            platform.fallingTime = 0;
          }
        }
      }
      platform.x = platform.mesh.position.x;
      platform.z = platform.mesh.position.z;
      platform.top = platform.mesh.position.y + platform.thickness / 2;
      platform.deltaX = platform.x - oldX;
      platform.deltaY = platform.mesh.position.y - oldY;
      platform.deltaZ = platform.z - oldZ;
      if (platform.active === undefined) platform.active = true;
    }

    for (const hazard of hazards) {
      if (hazard.type !== "fireball") continue;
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
    const colors = ["#0c1d27", "#19172d", "#101d42", "#1f0d1d", "#080c31"];
    const fogs = ["#173329", "#342c40", "#263f66", "#44201c", "#1c1c49"];
    scene.background.set(colors[index]);
    scene.fog.color.set(fogs[index]);
    sun.color.set(DIMENSIONS[index].accent);
  }

  return {
    scene, platforms, route, hazards, shops, checkpoints, climbables, goalHeight,
    maxHeight: MAX_HEIGHT, update, setDimension
  };
}
