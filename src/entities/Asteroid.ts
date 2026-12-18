import * as THREE from 'three';

export class Asteroid {
  public active = false;
  public readonly group = new THREE.Group();
  public hitRadius = 1.0;
  public hp = 6;
  public maxHp = 6;
  public scoreValue = 100;

  private rotVel = new THREE.Vector3();
  private speedScale = 1.0;
  private hitboxMesh: THREE.Mesh;

  constructor(sourceModel: THREE.Group, scene: THREE.Scene) {
    const model = sourceModel.clone(true);
    this.group.add(model);

    const hbGeo = new THREE.SphereGeometry(1.0, 10, 8);
    const hbMat = new THREE.MeshBasicMaterial({ color: 0xff2222, wireframe: true });
    this.hitboxMesh = new THREE.Mesh(hbGeo, hbMat);
    this.hitboxMesh.visible = false;
    this.group.add(this.hitboxMesh);

    this.group.visible = false;
    scene.add(this.group);
  }

  public setHitboxVisible(visible: boolean): void {
    this.hitboxMesh.visible = visible;
  }

  public spawn(x: number, y: number, z: number, scale: number, speedScale = 1.0): void {
    this.active = true;
    this.hitRadius = 0.92 * scale;
    this.maxHp = Math.max(4, Math.round(scale * 3));
    this.hp = this.maxHp;
    this.scoreValue = Math.round(scale * 50);
    this.speedScale = speedScale;
    this.group.position.set(x, y, z);
    this.group.scale.setScalar(scale);
    this.group.rotation.set(
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2
    );
    this.rotVel.set(
      (Math.random() - 0.5) * 1.4,
      (Math.random() - 0.5) * 1.4,
      (Math.random() - 0.5) * 1.4
    );
    this.group.visible = true;
  }

  public deactivate(): void {
    this.active = false;
    this.group.visible = false;
  }

  public update(dt: number, worldScrollSpeed: number): void {
    if (!this.active) return;
    this.group.position.z += worldScrollSpeed * this.speedScale * dt;
    this.group.rotation.x += this.rotVel.x * dt;
    this.group.rotation.y += this.rotVel.y * dt;
    this.group.rotation.z += this.rotVel.z * dt;

    if (this.group.position.z > 14) {
      this.deactivate();
    }
  }
}
