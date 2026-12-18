import * as THREE from 'three';

export class SpaceEnvironment {
  private stars: THREE.Points;
  private speedLines: THREE.LineSegments;
  private planet: THREE.Group;
  private canyonRocks: THREE.Group[] = [];
  private canyonActive = false;
  private canyonSpawnTimer = 0;

  constructor(scene: THREE.Scene, planetModel: THREE.Group, canyonRockModel: THREE.Group) {
    // 1. Distant Starfield
    const starCount = 1800;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 260;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 180;
      starPos[i * 3 + 2] = -Math.random() * 240;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xcbe8ff, size: 0.45, sizeAttenuation: true });
    this.stars = new THREE.Points(starGeo, starMat);
    scene.add(this.stars);

    // 2. After Burner Speed Lines
    const lineCount = 120;
    const linePos = new Float32Array(lineCount * 6);
    for (let i = 0; i < lineCount; i++) {
      const x = (Math.random() - 0.5) * 44;
      const y = (Math.random() - 0.5) * 28;
      const z = -Math.random() * 140;
      linePos[i * 6] = x;
      linePos[i * 6 + 1] = y;
      linePos[i * 6 + 2] = z;
      linePos[i * 6 + 3] = x;
      linePos[i * 6 + 4] = y;
      linePos[i * 6 + 5] = z - 4.5;
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.35,
    });
    this.speedLines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(this.speedLines);

    // 3. Distant Gas Giant Planet Landmark
    this.planet = planetModel.clone(true);
    this.planet.position.set(42, 22, -165);
    this.planet.scale.setScalar(4.2);
    scene.add(this.planet);

    // 4. Pooled Canyon Wall Rocks
    for (let i = 0; i < 16; i++) {
      const rock = canyonRockModel.clone(true);
      rock.visible = false;
      scene.add(rock);
      this.canyonRocks.push(rock);
    }
  }

  public setCanyonActive(active: boolean): void {
    this.canyonActive = active;
  }

  public reset(): void {
    this.canyonActive = false;
    this.canyonSpawnTimer = 0;
    for (const r of this.canyonRocks) {
      r.visible = false;
    }
  }

  public update(dt: number, scrollSpeed: number): void {
    this.planet.rotation.y += dt * 0.03;

    // Scroll stars
    const starAttr = this.stars.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < starAttr.count; i++) {
      let z = starAttr.getZ(i) + scrollSpeed * 0.35 * dt;
      if (z > 15) z = -220;
      starAttr.setZ(i, z);
    }
    starAttr.needsUpdate = true;

    // Scroll speed lines
    const lineAttr = this.speedLines.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < lineAttr.count; i += 2) {
      let z1 = lineAttr.getZ(i) + scrollSpeed * 1.65 * dt;
      let z2 = lineAttr.getZ(i + 1) + scrollSpeed * 1.65 * dt;
      if (z1 > 12) {
        z1 = -135;
        z2 = -139.5;
      }
      lineAttr.setZ(i, z1);
      lineAttr.setZ(i + 1, z2);
    }
    lineAttr.needsUpdate = true;

    // Canyon walls
    if (this.canyonActive) {
      this.canyonSpawnTimer -= dt;
      if (this.canyonSpawnTimer <= 0) {
        this.canyonSpawnTimer = 0.45;
        this.spawnCanyonPair();
      }
    }

    for (const r of this.canyonRocks) {
      if (!r.visible) continue;
      r.position.z += scrollSpeed * dt;
      if (r.position.z > 20) {
        r.visible = false;
      }
    }
  }

  private spawnCanyonPair(): void {
    const left = this.canyonRocks.find((r) => !r.visible);
    if (left) {
      left.visible = true;
      left.position.set(-16 - Math.random() * 3, (Math.random() - 0.5) * 4, -125);
      left.scale.setScalar(1.3 + Math.random() * 0.5);
      left.rotation.y = Math.random() * Math.PI * 2;
    }
    const right = this.canyonRocks.find((r) => !r.visible);
    if (right) {
      right.visible = true;
      right.position.set(16 + Math.random() * 3, (Math.random() - 0.5) * 4, -125);
      right.scale.setScalar(1.3 + Math.random() * 0.5);
      right.rotation.y = Math.random() * Math.PI * 2;
    }
  }
}
