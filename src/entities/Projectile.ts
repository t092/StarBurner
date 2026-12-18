import * as THREE from 'three';

export interface PlayerBullet {
  active: boolean;
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
}

export interface EnemyBeamBolt {
  active: boolean;
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  damage: number;
  radius: number;
}

export class ProjectileManager {
  public readonly playerBullets: PlayerBullet[] = [];
  public readonly enemyBolts: EnemyBeamBolt[] = [];
  private readonly scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    const pGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6);
    pGeo.rotateX(Math.PI / 2);
    const pMat = new THREE.MeshBasicMaterial({ color: 0x38f8d8 });

    for (let i = 0; i < 60; i++) {
      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.playerBullets.push({
        active: false,
        mesh,
        velocity: new THREE.Vector3(),
        life: 0,
      });
    }

    const eGeo = new THREE.CylinderGeometry(0.14, 0.14, 2.4, 8);
    eGeo.rotateX(Math.PI / 2);
    const eMat = new THREE.MeshBasicMaterial({ color: 0xff4518 });

    for (let i = 0; i < 40; i++) {
      const mesh = new THREE.Mesh(eGeo, eMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.enemyBolts.push({
        active: false,
        mesh,
        velocity: new THREE.Vector3(),
        life: 0,
        damage: 18,
        radius: 0.35,
      });
    }
  }

  public spawnPlayerBullet(origin: THREE.Vector3, targetPos?: THREE.Vector3): void {
    const b = this.playerBullets.find((item) => !item.active);
    if (!b) return;
    b.active = true;
    b.life = 1.6;
    b.mesh.position.copy(origin);
    b.mesh.visible = true;

    const dir = new THREE.Vector3(0, 0, -1);
    if (targetPos) {
      const toTarget = targetPos.clone().sub(origin).normalize();
      // Soft aim assist toward enemy within narrow cone
      if (toTarget.z < -0.5 && toTarget.dot(dir) > 0.94) {
        dir.lerp(toTarget, 0.55).normalize();
      }
    }
    b.velocity.copy(dir).multiplyScalar(115);
    b.mesh.lookAt(origin.clone().add(dir));
  }

  public spawnEnemyBolt(origin: THREE.Vector3, targetPos: THREE.Vector3): void {
    const b = this.enemyBolts.find((item) => !item.active);
    if (!b) return;
    b.active = true;
    b.life = 3.2;
    b.mesh.position.copy(origin);
    b.mesh.visible = true;

    const dir = targetPos.clone().sub(origin).normalize();
    b.velocity.copy(dir).multiplyScalar(48);
    b.mesh.lookAt(origin.clone().add(dir));
  }

  public update(dt: number, worldScrollSpeed: number): void {
    for (const b of this.playerBullets) {
      if (!b.active) continue;
      b.life -= dt;
      b.mesh.position.addScaledVector(b.velocity, dt);
      if (b.life <= 0 || b.mesh.position.z < -150) {
        b.active = false;
        b.mesh.visible = false;
      }
    }

    for (const b of this.enemyBolts) {
      if (!b.active) continue;
      b.life -= dt;
      b.mesh.position.addScaledVector(b.velocity, dt);
      b.mesh.position.z += worldScrollSpeed * 0.25 * dt;
      if (b.life <= 0 || b.mesh.position.z > 14) {
        b.active = false;
        b.mesh.visible = false;
      }
    }
  }

  public clearAll(): void {
    for (const b of this.playerBullets) {
      b.active = false;
      b.mesh.visible = false;
    }
    for (const b of this.enemyBolts) {
      b.active = false;
      b.mesh.visible = false;
    }
  }
}
