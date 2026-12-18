import * as THREE from 'three';

export class Player {
  public readonly group = new THREE.Group();
  public readonly mesh: THREE.Group;
  public readonly hitRadius = 0.85;

  public shield = 100;
  public readonly maxShield = 100;

  public readonly boundsX = 9.5;
  public readonly boundsY = 5.4;

  private velocity = new THREE.Vector2(0, 0);
  private readonly moveSpeed = 19;
  private readonly accel = 13;

  // Barrel roll state
  private rollTimer = 0;
  private readonly rollDuration = 0.36;
  private rollCooldown = 0;
  private readonly rollMaxCooldown = 1.35;
  private rollDirection = 1;

  // Fire state
  private fireCooldown = 0;
  private readonly fireInterval = 0.11;

  // Markers from Blender
  private muzzleLeft: THREE.Object3D | null = null;
  private muzzleRight: THREE.Object3D | null = null;
  private thrusterGlow: THREE.Object3D | null = null;

  public hitboxMesh: THREE.Mesh;

  constructor(model: THREE.Group) {
    this.mesh = model.clone(true);
    this.group.add(this.mesh);

    this.muzzleLeft = this.mesh.getObjectByName('muzzle_left') ?? null;
    this.muzzleRight = this.mesh.getObjectByName('muzzle_right') ?? null;
    this.thrusterGlow = this.mesh.getObjectByName('ThrusterGlow') ?? null;

    const hbGeo = new THREE.SphereGeometry(this.hitRadius, 12, 10);
    const hbMat = new THREE.MeshBasicMaterial({ color: 0x00ff88, wireframe: true });
    this.hitboxMesh = new THREE.Mesh(hbGeo, hbMat);
    this.hitboxMesh.visible = false;
    this.group.add(this.hitboxMesh);
  }

  public reset(): void {
    this.shield = this.maxShield;
    this.group.position.set(0, 0, 0);
    this.group.rotation.set(0, 0, 0);
    this.mesh.rotation.set(0, 0, 0);
    this.velocity.set(0, 0);
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.fireCooldown = 0;
    this.group.visible = true;
  }

  public isRolling(): boolean {
    return this.rollTimer > 0;
  }

  public getRollReadyRatio(): number {
    if (this.rollCooldown <= 0) return 1;
    return Math.max(0, 1 - this.rollCooldown / this.rollMaxCooldown);
  }

  public tryBarrelRoll(axisX: number): boolean {
    if (this.rollCooldown > 0 || this.rollTimer > 0) return false;
    this.rollDirection = axisX !== 0 ? Math.sign(axisX) : (this.velocity.x >= 0 ? 1 : -1);
    this.rollTimer = this.rollDuration;
    this.rollCooldown = this.rollMaxCooldown;
    return true;
  }

  public update(dt: number, axisX: number, axisY: number, thrustMultiplier: number): void {
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.rollCooldown > 0) this.rollCooldown -= dt;

    let targetVx = axisX * this.moveSpeed;
    const targetVy = axisY * this.moveSpeed * 0.85;

    if (this.rollTimer > 0) {
      this.rollTimer -= dt;
      targetVx = this.rollDirection * 32;
      const progress = 1 - Math.max(0, this.rollTimer) / this.rollDuration;
      this.mesh.rotation.z = -this.rollDirection * progress * Math.PI * 2;
    } else {
      // Smooth After Burner banking
      const targetRoll = -this.velocity.x * 0.032;
      this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, targetRoll, Math.min(1, dt * 10));
    }

    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVx, Math.min(1, dt * this.accel));
    this.velocity.y = THREE.MathUtils.lerp(this.velocity.y, targetVy, Math.min(1, dt * this.accel));

    this.group.position.x = THREE.MathUtils.clamp(
      this.group.position.x + this.velocity.x * dt,
      -this.boundsX,
      this.boundsX
    );
    this.group.position.y = THREE.MathUtils.clamp(
      this.group.position.y + this.velocity.y * dt,
      -this.boundsY,
      this.boundsY
    );

    const targetPitch = this.velocity.y * 0.02;
    this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, targetPitch, Math.min(1, dt * 10));

    if (this.thrusterGlow) {
      const pulse = 0.92 + Math.sin(performance.now() * 0.03) * 0.08;
      this.thrusterGlow.scale.setScalar(pulse * (0.85 + thrustMultiplier * 0.25));
    }
  }

  public canFire(): boolean {
    if (this.fireCooldown <= 0) {
      this.fireCooldown = this.fireInterval;
      return true;
    }
    return false;
  }

  public getMuzzleWorldPositions(): [THREE.Vector3, THREE.Vector3] {
    this.group.updateMatrixWorld(true);
    const left = new THREE.Vector3();
    const right = new THREE.Vector3();
    if (this.muzzleLeft && this.muzzleRight) {
      this.muzzleLeft.getWorldPosition(left);
      this.muzzleRight.getWorldPosition(right);
    } else {
      left.copy(this.group.position).add(new THREE.Vector3(-0.55, -0.06, -1.25));
      right.copy(this.group.position).add(new THREE.Vector3(0.55, -0.06, -1.25));
    }
    return [left, right];
  }
}
