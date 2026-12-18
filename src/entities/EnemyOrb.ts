import * as THREE from 'three';

export type EnemyKind = 'light' | 'heavy';

export class EnemyOrb {
  public active = false;
  public kind: EnemyKind = 'light';
  public readonly group = new THREE.Group();
  public hp = 3;
  public maxHp = 3;
  public hitRadius = 1.05;
  public scoreValue = 100;

  private model: THREE.Group;
  private hitboxMesh: THREE.Mesh;
  private gyroRing: THREE.Object3D | null = null;
  private muzzle: THREE.Object3D | null = null;

  // Heavy laser beam visuals
  private warnLine: THREE.Mesh;
  private laserBeam: THREE.Mesh;

  private stateTimer = 0;
  private targetZ = -34;
  private swayPhase = 0;
  private swayAmp = 2.0;
  private baseX = 0;
  private baseY = 0;
  private shotsFired = 0;
  private beamActive = false;
  private beamHitCooldown = 0;

  constructor(kind: EnemyKind, sourceModel: THREE.Group, scene: THREE.Scene) {
    this.kind = kind;
    this.model = sourceModel.clone(true);
    // Model faces -Z in glTF; rotate PI around Y to face +Z (player)
    this.model.rotation.y = Math.PI;
    this.group.add(this.model);

    this.gyroRing = this.model.getObjectByName('GyroRing') ?? null;
    this.muzzle = this.model.getObjectByName('muzzle_center') ?? null;

    this.hitRadius = kind === 'light' ? 1.1 : 1.95;
    this.maxHp = kind === 'light' ? 3 : 12;
    this.scoreValue = kind === 'light' ? 150 : 500;

    const hbGeo = new THREE.SphereGeometry(this.hitRadius, 12, 10);
    const hbMat = new THREE.MeshBasicMaterial({
      color: kind === 'light' ? 0xff9900 : 0xd946ef,
      wireframe: true,
    });
    this.hitboxMesh = new THREE.Mesh(hbGeo, hbMat);
    this.hitboxMesh.visible = false;
    this.group.add(this.hitboxMesh);

    // Warning targeting line & heavy beam (used by heavy orb)
    const warnGeo = new THREE.CylinderGeometry(0.03, 0.03, 55, 6);
    warnGeo.rotateX(Math.PI / 2);
    warnGeo.translate(0, 0, 27.5);
    const warnMat = new THREE.MeshBasicMaterial({
      color: 0xff2255,
      transparent: true,
      opacity: 0.55,
    });
    this.warnLine = new THREE.Mesh(warnGeo, warnMat);
    this.warnLine.visible = false;
    this.group.add(this.warnLine);

    const beamGeo = new THREE.CylinderGeometry(0.42, 0.42, 60, 10);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 30);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xd946ef,
      transparent: true,
      opacity: 0.85,
    });
    this.laserBeam = new THREE.Mesh(beamGeo, beamMat);
    this.laserBeam.visible = false;
    this.group.add(this.laserBeam);

    this.group.visible = false;
    scene.add(this.group);
  }

  public setHitboxVisible(visible: boolean): void {
    this.hitboxMesh.visible = visible;
  }

  public spawn(x: number, y: number, z: number, targetZ: number): void {
    this.active = true;
    this.hp = this.maxHp;
    this.baseX = x;
    this.baseY = y;
    this.targetZ = targetZ;
    this.stateTimer = 0;
    this.shotsFired = 0;
    this.beamActive = false;
    this.beamHitCooldown = 0;
    this.swayPhase = Math.random() * Math.PI * 2;
    this.swayAmp = this.kind === 'light' ? 2.2 : 0.8;
    this.warnLine.visible = false;
    this.laserBeam.visible = false;
    this.group.position.set(x, y, z);
    this.group.scale.setScalar(1);
    this.group.visible = true;
  }

  public deactivate(): void {
    this.active = false;
    this.beamActive = false;
    this.warnLine.visible = false;
    this.laserBeam.visible = false;
    this.group.visible = false;
  }

  public isBeamActive(): boolean {
    return this.active && this.beamActive;
  }

  public getBeamWorldOrigin(): THREE.Vector3 {
    const out = new THREE.Vector3();
    if (this.muzzle) {
      this.muzzle.getWorldPosition(out);
    } else {
      out.copy(this.group.position).add(new THREE.Vector3(0, 0, 1.2));
    }
    return out;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    onFireBolt: (origin: THREE.Vector3, target: THREE.Vector3) => void
  ): { beamHitsPlayer: boolean } {
    let beamHitsPlayer = false;
    if (!this.active) return { beamHitsPlayer };

    this.stateTimer += dt;
    if (this.beamHitCooldown > 0) this.beamHitCooldown -= dt;

    if (this.gyroRing) {
      this.gyroRing.rotation.z += dt * 2.4;
      this.gyroRing.rotation.x += dt * 1.1;
    }

    // Approach targetZ then strafe/hover before flying past
    if (this.group.position.z < this.targetZ && this.stateTimer < 4.5) {
      this.group.position.z = THREE.MathUtils.lerp(
        this.group.position.z,
        this.targetZ,
        Math.min(1, dt * 3.2)
      );
    } else if (this.stateTimer >= (this.kind === 'light' ? 4.8 : 6.2)) {
      // Fly past player
      this.group.position.z += 38 * dt;
    }

    // Sway movement
    this.swayPhase += dt * (this.kind === 'light' ? 2.2 : 1.0);
    if (!this.beamActive) {
      this.group.position.x = this.baseX + Math.sin(this.swayPhase) * this.swayAmp;
      this.group.position.y = this.baseY + Math.cos(this.swayPhase * 0.7) * 0.8;
    }

    if (this.kind === 'light') {
      // Fire 2 single shots during hover window
      if (this.shotsFired === 0 && this.stateTimer > 1.1) {
        this.shotsFired = 1;
        onFireBolt(this.getBeamWorldOrigin(), playerPos.clone());
      } else if (this.shotsFired === 1 && this.stateTimer > 2.6) {
        this.shotsFired = 2;
        onFireBolt(this.getBeamWorldOrigin(), playerPos.clone());
      }
    } else {
      // Heavy orb: 1.2s-2.6s charge warning line, 2.6s-4.4s continuous beam
      if (this.stateTimer >= 1.2 && this.stateTimer < 2.6) {
        this.warnLine.visible = true;
        this.laserBeam.visible = false;
        this.beamActive = false;
        const pulse = 1 + Math.sin(this.stateTimer * 24) * 0.08;
        this.group.scale.setScalar(pulse);
      } else if (this.stateTimer >= 2.6 && this.stateTimer < 4.4) {
        this.warnLine.visible = false;
        this.laserBeam.visible = true;
        this.beamActive = true;
        this.group.scale.setScalar(1);

        // Check cylinder corridor hit against player X-Y
        const dx = Math.abs(playerPos.x - this.group.position.x);
        const dy = Math.abs(playerPos.y - this.group.position.y);
        if (dx < 1.15 && dy < 1.15 && playerPos.z > this.group.position.z && this.beamHitCooldown <= 0) {
          beamHitsPlayer = true;
          this.beamHitCooldown = 0.25;
        }
      } else {
        this.warnLine.visible = false;
        this.laserBeam.visible = false;
        this.beamActive = false;
        this.group.scale.setScalar(1);
      }
    }

    if (this.group.position.z > 14) {
      this.deactivate();
    }

    return { beamHitsPlayer };
  }
}
