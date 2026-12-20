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
    this.baseJump = 9.5;
    this.doubleJumpUsed = false;
    this.abilities = {};
    this.platformUnderfoot = null;
    this.coyoteTime = 0;
    this.jumpBuffer = 0;

    this.mesh = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 0.8, 4, 8),
      new THREE.MeshStandardMaterial({ color: "#4b5d82", roughness: 0.42, metalness: 0.18 })
    );
    body.position.y = 0.68;
    body.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 12),
      new THREE.MeshStandardMaterial({ color: "#f0c58f" })
    );
    head.position.y = 1.48;
    head.castShadow = true;
    this.mesh.add(body, head);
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

  update(delta, cameraYaw, platforms, now) {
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
    const movement = forwardDirection.multiplyScalar(forward).add(
      rightDirection.multiplyScalar(sideways)
    );

    if (movement.lengthSq() > 0) {
      const speed = this.baseSpeed * (this.hasAbility("sprint", now) ? 1.75 : 1);
      movement.normalize().multiplyScalar(speed * delta);
      this.position.x += movement.x;
      this.position.z += movement.z;
      this.mesh.rotation.y = Math.atan2(movement.x, movement.z);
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

    this.mesh.position.copy(this.position);
  }

  setPosition(position) {
    this.position.copy(position);
    this.velocity.set(0, 0, 0);
    this.onGround = false;
    this.doubleJumpUsed = false;
    this.mesh.position.copy(this.position);
  }
}
