import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Player {
  constructor(scene, startPosition = new THREE.Vector3(0, 0, 0)) {
    this.scene = scene;
    this.position = startPosition.clone();
    this.velocity = new THREE.Vector3();
    this.keys = new Set();
    this.jumpRequested = false;
    this.onGround = false;
    this.radius = 0.34;
    this.height = 1.75;
    this.baseSpeed = 6.2;
    this.baseJump = 10.3;
    this.doubleJumpUsed = false;
    this.abilities = {};
    this.platformUnderfoot = null;
    this.coyoteTime = 0;
    this.jumpBuffer = 0;
    this.isClimbing = false;
    this.limbs = {};

    this.mesh = new THREE.Group();
    const outfit = new THREE.MeshStandardMaterial({ color: "#385f9b", roughness: 0.48 });
    const pants = new THREE.MeshStandardMaterial({ color: "#27344f", roughness: 0.72 });
    const skin = new THREE.MeshStandardMaterial({ color: "#d99b70", roughness: 0.75 });
    const boots = new THREE.MeshStandardMaterial({ color: "#222334", roughness: 0.8 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.56, 4, 8), outfit);
    torso.position.y = 0.91;
    torso.castShadow = true;
    this.mesh.add(torso);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 20, 16),
      skin
    );
    head.position.set(0, 1.55, 0);
    head.castShadow = true;
    this.mesh.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.245, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
      new THREE.MeshStandardMaterial({ color: "#25212a", roughness: 0.92 })
    );
    hair.position.set(0, 1.62, -0.015);
    this.mesh.add(hair);

    const backpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.48, 0.2),
      new THREE.MeshStandardMaterial({ color: "#bd8a46", roughness: 0.8 })
    );
    backpack.position.set(0, 0.99, -0.3);
    this.mesh.add(backpack);

    const limbGeometry = new THREE.CapsuleGeometry(0.105, 0.48, 3, 7);
    for (const [side, sign] of [["left", -1], ["right", 1]]) {
      const arm = new THREE.Group();
      arm.position.set(sign * 0.37, 1.2, 0);
      const armMesh = new THREE.Mesh(limbGeometry, outfit);
      armMesh.position.y = -0.28;
      armMesh.castShadow = true;
      arm.add(armMesh);
      this.mesh.add(arm);
      this.limbs[`${side}Arm`] = arm;

      const leg = new THREE.Group();
      leg.position.set(sign * 0.16, 0.63, 0);
      const legMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.13, 0.45, 3, 7),
        pants
      );
      legMesh.position.y = -0.29;
      legMesh.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.34), boots);
      boot.position.set(0, -0.33, 0.045);
      legMesh.add(boot);
      leg.add(legMesh);
      this.mesh.add(leg);
      this.limbs[`${side}Leg`] = leg;
    }

    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);

    window.addEventListener("keydown", (event) => {
      const key = this.normalizeKey(event);
      if (["move-forward", "move-backward", "move-left", "move-right", "jump"].includes(key)) {
        event.preventDefault();
      }
      if (key === "jump") {
        this.jumpBuffer = 0.14;
        this.jumpRequested = true;
      }
      this.keys.add(key);
    });
    window.addEventListener("keyup", (event) => {
      this.keys.delete(this.normalizeKey(event));
    });
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.jumpRequested = false;
      this.jumpBuffer = 0;
    });
  }

  normalizeKey(event) {
    const code = event.code || "";
    const key = (event.key || "").toLowerCase();
    if (code === "KeyW" || key === "w" || code === "ArrowUp" || key === "arrowup") return "move-forward";
    if (code === "KeyS" || key === "s" || code === "ArrowDown" || key === "arrowdown") return "move-backward";
    if (code === "KeyA" || key === "a" || code === "ArrowLeft" || key === "arrowleft") return "move-left";
    if (code === "KeyD" || key === "d" || code === "ArrowRight" || key === "arrowright") return "move-right";
    if (code === "Space" || key === " ") return "jump";
    return key;
  }

  hasAbility(name, now) {
    return (this.abilities[name] ?? 0) > now;
  }

  update(delta, cameraYaw, platforms, now, climbables = []) {
    if (this.onGround && this.platformUnderfoot) {
      this.position.x += this.platformUnderfoot.deltaX ?? 0;
      this.position.y += this.platformUnderfoot.deltaY ?? 0;
      this.position.z += this.platformUnderfoot.deltaZ ?? 0;
    }

    const forward =
      Number(this.keys.has("move-forward") || this.keys.has("w") || this.keys.has("arrowup")) -
      Number(this.keys.has("move-backward") || this.keys.has("s") || this.keys.has("arrowdown"));
    const sideways =
      Number(this.keys.has("move-right") || this.keys.has("d") || this.keys.has("arrowright")) -
      Number(this.keys.has("move-left") || this.keys.has("a") || this.keys.has("arrowleft"));
    const forwardDirection = new THREE.Vector3(
      -Math.sin(cameraYaw),
      0,
      -Math.cos(cameraYaw)
    );
    const rightDirection = new THREE.Vector3(
      Math.cos(cameraYaw),
      0,
      -Math.sin(cameraYaw)
    );
    const movement = forwardDirection.clone().multiplyScalar(forward).add(
      rightDirection.clone().multiplyScalar(sideways)
    );
    const climbable = climbables.find((tree) => {
      const distance = Math.hypot(this.position.x - tree.x, this.position.z - tree.z);
      return distance <= tree.radius &&
        this.position.y >= tree.bottom - 0.4 &&
        this.position.y <= tree.top + 0.25;
    });
    this.isClimbing = Boolean(climbable && forward > 0 && !this.jumpRequested);

    if (movement.lengthSq() > 0) {
      const speed = this.baseSpeed * (this.hasAbility("sprint", now) ? 1.75 : 1);
      if (this.isClimbing) {
        const lateral = rightDirection.multiplyScalar(sideways * speed * delta);
        this.position.x += lateral.x;
        this.position.z += lateral.z;
        const dx = this.position.x - climbable.x;
        const dz = this.position.z - climbable.z;
        const distance = Math.hypot(dx, dz);
        if (distance > climbable.radius * 0.85) {
          this.position.x = climbable.x + (dx / distance) * climbable.radius * 0.85;
          this.position.z = climbable.z + (dz / distance) * climbable.radius * 0.85;
        }
      } else {
        movement.normalize().multiplyScalar(speed * delta);
        this.position.x += movement.x;
        this.position.z += movement.z;
      }
      if (movement.lengthSq() > 0) this.mesh.rotation.y = Math.atan2(movement.x, movement.z);
    }

    if (this.isClimbing && climbable) {
      this.velocity.y = 0;
      this.onGround = false;
      this.platformUnderfoot = null;
      this.position.y = Math.min(climbable.top, this.position.y + 3.7 * delta);
      if (this.position.y >= climbable.top - 0.05) {
        this.position.y = climbable.top;
        this.isClimbing = false;
        this.onGround = true;
      }
      this.animateLimbs(now, true);
      this.mesh.position.copy(this.position);
      return;
    }

    if (this.onGround) {
      this.coyoteTime = 0.12;
    } else {
      this.coyoteTime = Math.max(0, this.coyoteTime - delta);
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - delta);

    const wasGrounded = this.onGround;
    if (this.jumpRequested || this.jumpBuffer > 0) {
      if (wasGrounded || this.coyoteTime > 0) {
        this.velocity.y = this.baseJump * (this.hasAbility("highJump", now) ? 1.65 : 1);
        this.onGround = false;
        this.doubleJumpUsed = false;
        this.coyoteTime = 0;
        this.jumpBuffer = 0;
      } else if (this.hasAbility("doubleJump", now) && !this.doubleJumpUsed) {
        this.velocity.y = this.baseJump * 0.88;
        this.doubleJumpUsed = true;
        this.jumpBuffer = 0;
      }
    }
    this.jumpRequested = false;

    const previousFeet = this.position.y;
    this.velocity.y -= 19 * delta;
    this.position.y += this.velocity.y * delta;
    this.onGround = false;
    this.platformUnderfoot = null;

    if (this.velocity.y <= 0) {
      for (const platform of platforms) {
        if (!platform.active || !platform.mesh.visible) continue;
        const overlapsX = Math.abs(this.position.x - platform.x) < platform.width / 2 + this.radius;
        const overlapsZ = Math.abs(this.position.z - platform.z) < platform.depth / 2 + this.radius;
        const crossedTop = previousFeet >= platform.top - 0.1 && this.position.y <= platform.top;
        if (overlapsX && overlapsZ && crossedTop) {
          this.position.y = platform.top;
          this.velocity.y = 0;
          this.onGround = true;
          this.platformUnderfoot = platform;
          if (platform.kind === "falling") platform.triggered = true;
          break;
        }
      }
    }

    this.animateLimbs(now, movement.lengthSq() > 0);
    this.mesh.position.copy(this.position);
  }

  animateLimbs(time, moving) {
    const swing = moving ? Math.sin(time * 10) * (this.isClimbing ? 0.8 : 0.55) : 0;
    this.limbs.leftArm.rotation.x = swing + (this.isClimbing ? -0.55 : 0);
    this.limbs.rightArm.rotation.x = -swing + (this.isClimbing ? -0.55 : 0);
    this.limbs.leftLeg.rotation.x = -swing;
    this.limbs.rightLeg.rotation.x = swing;
  }

  setPosition(position) {
    this.position.copy(position);
    this.velocity.set(0, 0, 0);
    this.onGround = false;
    this.doubleJumpUsed = false;
    this.isClimbing = false;
    this.mesh.position.copy(this.position);
  }
}
