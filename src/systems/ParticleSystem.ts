import * as THREE from 'three';

interface Spark {
  active: boolean;
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  private sparks: Spark[] = [];

  constructor(scene: THREE.Scene) {
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    for (let i = 0; i < 140; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffaa33 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.sparks.push({
        active: false,
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
      });
    }
  }

  public emitExplosion(pos: THREE.Vector3, count = 18, color = 0xff8822, speed = 18): void {
    let spawned = 0;
    for (const s of this.sparks) {
      if (s.active) continue;
      s.active = true;
      s.life = 0.35 + Math.random() * 0.35;
      s.maxLife = s.life;
      s.mesh.position.copy(pos);
      s.mesh.scale.setScalar(0.8 + Math.random() * 1.2);
      (s.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
      s.vel
        .set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      s.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public update(dt: number): void {
    for (const s of this.sparks) {
      if (!s.active) continue;
      s.life -= dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      const t = Math.max(0, s.life / s.maxLife);
      s.mesh.scale.setScalar(t);
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
      }
    }
  }

  public clearAll(): void {
    for (const s of this.sparks) {
      s.active = false;
      s.mesh.visible = false;
    }
  }
}
