import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GameAssets } from '../systems/AssetLoader';
import { InputSystem } from '../systems/InputSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { ParticleSystem } from '../systems/ParticleSystem';
import { Player } from '../entities/Player';
import { EnemyOrb } from '../entities/EnemyOrb';
import { Asteroid } from '../entities/Asteroid';
import { ProjectileManager } from '../entities/Projectile';
import { SpaceEnvironment } from './SpaceEnvironment';
import { createStage1Timeline, STAGE_1_DURATION, WaveEvent } from '../levels/level1';

type GameState = 'title' | 'playing' | 'gameover' | 'clear';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;

  private input = new InputSystem();
  private audio = new AudioSystem();
  private particles: ParticleSystem;
  private projectiles: ProjectileManager;
  private environment: SpaceEnvironment;
  private player: Player;

  private lightEnemies: EnemyOrb[] = [];
  private heavyEnemies: EnemyOrb[] = [];
  private asteroids: Asteroid[] = [];

  private state: GameState = 'title';
  private score = 0;
  private stageTime = 0;
  private thrustMultiplier = 1.0;
  private hitboxDebug = false;
  private events: WaveEvent[] = [];
  private nextEventIdx = 0;
  private lastTime = 0;
  private warningTimer = 0;

  // DOM refs
  private hudEl = document.getElementById('hud')!;
  private overlayTitleEl = document.getElementById('overlay-title')!;
  private overlayEndEl = document.getElementById('overlay-end')!;
  private shieldBarEl = document.getElementById('shield-bar')!;
  private shieldTextEl = document.getElementById('shield-text')!;
  private scoreEl = document.getElementById('score-value')!;
  private progressEl = document.getElementById('stage-progress-bar')!;
  private stageTimeEl = document.getElementById('stage-time')!;
  private speedLabelEl = document.getElementById('speed-label')!;
  private rollBarEl = document.getElementById('roll-bar')!;
  private warningEl = document.getElementById('warning-banner')!;
  private endBadgeEl = document.getElementById('end-badge')!;
  private endTitleEl = document.getElementById('end-title')!;
  private endReasonEl = document.getElementById('end-reason')!;
  private finalScoreEl = document.getElementById('final-score-value')!;

  constructor(canvas: HTMLCanvasElement, assets: GameAssets) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030611);
    this.scene.fog = new THREE.FogExp2(0x030611, 0.0055);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 400);
    this.camera.position.set(0, 2.3, 8.8);
    this.camera.lookAt(0, 0.3, -25);

    // Bloom post-processing for sci-fi thrusters & beams
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.55,
      0.35,
      0.78
    );
    this.composer.addPass(bloom);

    // Lighting
    const ambient = new THREE.AmbientLight(0x4b6b99, 1.3);
    this.scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(12, 18, 16);
    this.scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
    rimLight.position.set(-14, -6, -10);
    this.scene.add(rimLight);

    this.environment = new SpaceEnvironment(this.scene, assets.planetGasGiant, assets.canyonRock);
    this.particles = new ParticleSystem(this.scene);
    this.projectiles = new ProjectileManager(this.scene);

    this.player = new Player(assets.playerFighter);
    this.scene.add(this.player.group);

    // Object Pools
    for (let i = 0; i < 12; i++) {
      this.lightEnemies.push(new EnemyOrb('light', assets.orbInterceptor, this.scene));
    }
    for (let i = 0; i < 5; i++) {
      this.heavyEnemies.push(new EnemyOrb('heavy', assets.orbHeavy, this.scene));
    }
    for (let i = 0; i < 24; i++) {
      const model = assets.asteroids[i % assets.asteroids.length];
      this.asteroids.push(new Asteroid(model, this.scene));
    }

    window.addEventListener('resize', this.onResize);
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  public startMission(): void {
    this.audio.unlock();
    this.audio.startMusic();
    this.score = 0;
    this.stageTime = 0;
    this.thrustMultiplier = 1.0;
    this.warningTimer = 0;
    this.events = createStage1Timeline();
    this.nextEventIdx = 0;

    this.player.reset();
    this.environment.reset();
    this.projectiles.clearAll();
    this.particles.clearAll();
    for (const e of [...this.lightEnemies, ...this.heavyEnemies]) e.deactivate();
    for (const a of this.asteroids) a.deactivate();

    this.state = 'playing';
    this.overlayTitleEl.classList.add('hidden');
    this.overlayEndEl.classList.add('hidden');
    this.hudEl.classList.remove('hidden');
    this.warningEl.classList.add('hidden');
    this.updateHud();
  }

  private endMission(cleared: boolean, reason: string): void {
    this.audio.stopMusic();
    this.state = cleared ? 'clear' : 'gameover';
    this.hudEl.classList.add('hidden');
    this.overlayEndEl.classList.remove('hidden');
    this.finalScoreEl.textContent = String(this.score);

    if (cleared) {
      this.endBadgeEl.textContent = 'STAGE 01 CLEAR';
      this.endBadgeEl.className = 'badge clear';
      this.endTitleEl.textContent = 'BELT BREACHED!';
    } else {
      this.endBadgeEl.textContent = 'MISSION FAILED';
      this.endBadgeEl.className = 'badge danger';
      this.endTitleEl.textContent = 'FIGHTER DESTROYED';
    }
    this.endReasonEl.textContent = reason;
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  };

  private loop = (now: number): void => {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else {
      this.environment.update(dt, 18);
      this.particles.update(dt);
    }

    this.composer.render();
  };

  private updatePlaying(dt: number): void {
    this.stageTime += dt;
    if (this.stageTime >= STAGE_1_DURATION) {
      this.score += 1000;
      this.endMission(true, '成功突破小行星帶前哨封鎖線，準備進入下一空域！');
      return;
    }

    if (this.warningTimer > 0) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) this.warningEl.classList.add('hidden');
    }

    // Hitbox debug toggle
    if (this.input.consumeHitboxToggle()) {
      this.hitboxDebug = !this.hitboxDebug;
      this.player.hitboxMesh.visible = this.hitboxDebug;
      for (const e of [...this.lightEnemies, ...this.heavyEnemies]) e.setHitboxVisible(this.hitboxDebug);
      for (const a of this.asteroids) a.setHitboxVisible(this.hitboxDebug);
    }

    // Thrust control
    const thrustDelta = this.input.getThrustDelta();
    if (thrustDelta !== 0) {
      this.thrustMultiplier = THREE.MathUtils.clamp(this.thrustMultiplier + thrustDelta * dt * 0.9, 0.7, 1.45);
    } else {
      this.thrustMultiplier = THREE.MathUtils.lerp(this.thrustMultiplier, 1.0, dt * 1.2);
    }
    const scrollSpeed = 42 * this.thrustMultiplier;

    // Camera FOV & After Burner lag follow
    const targetFov = 62 + (this.thrustMultiplier - 1.0) * 18;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();

    const axis = this.input.getMoveAxis();
    if (this.input.consumeBarrelRoll() && this.player.tryBarrelRoll(axis.x)) {
      this.audio.playBarrelRoll();
    }
    this.player.update(dt, axis.x, axis.y, this.thrustMultiplier);

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.player.group.position.x * 0.55, Math.min(1, dt * 6));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.player.group.position.y * 0.45 + 2.3, Math.min(1, dt * 6));
    this.camera.lookAt(this.player.group.position.x * 0.35, this.player.group.position.y * 0.35 + 0.3, -25);

    // Player autocannon firing with soft aim assist
    if (this.input.isFiring() && this.player.canFire()) {
      const [left, right] = this.player.getMuzzleWorldPositions();
      const target = this.findAimAssistTarget();
      this.projectiles.spawnPlayerBullet(left, target);
      this.projectiles.spawnPlayerBullet(right, target);
      this.audio.playLaser();
    }

    // Spawn timeline events
    while (this.nextEventIdx < this.events.length && this.events[this.nextEventIdx].time <= this.stageTime) {
      this.handleEvent(this.events[this.nextEventIdx++]);
    }

    this.environment.update(dt, scrollSpeed);
    this.projectiles.update(dt, scrollSpeed);
    this.particles.update(dt);

    const pPos = this.player.group.position;

    // Update enemies
    for (const enemy of [...this.lightEnemies, ...this.heavyEnemies]) {
      if (!enemy.active) continue;
      const res = enemy.update(dt, pPos, (origin, target) => {
        this.projectiles.spawnEnemyBolt(origin, target);
        this.audio.playEnemyShot(enemy.kind === 'heavy');
      });

      if (res.beamHitsPlayer && !this.player.isRolling()) {
        this.damagePlayer(18, '遭重裝球敵人高能光束擊毀！');
        if (this.state !== 'playing') return;
      }
    }

    // Update asteroids + INSTANT DEATH collision
    for (const ast of this.asteroids) {
      if (!ast.active) continue;
      ast.update(dt, scrollSpeed);
      if (ast.group.position.distanceTo(pPos) < ast.hitRadius + this.player.hitRadius) {
        this.particles.emitExplosion(pPos, 45, 0xff4411, 26);
        this.audio.playExplosion(true);
        this.player.group.visible = false;
        this.endMission(false, '撞擊隕石，戰機瞬間解體（硬派規則：隕石碰撞即死）。');
        return;
      }
    }

    this.checkBulletCollisions();
    this.updateHud();
  }

  private handleEvent(ev: WaveEvent): void {
    if (ev.type === 'warning') {
      this.warningTimer = 3.2;
      this.warningEl.classList.remove('hidden');
      return;
    }
    if (ev.type === 'canyon_start') {
      this.environment.setCanyonActive(true);
      return;
    }
    if (ev.type === 'canyon_end') {
      this.environment.setCanyonActive(false);
      return;
    }
    if (ev.type === 'enemy') {
      const pool = ev.kind === 'heavy' ? this.heavyEnemies : this.lightEnemies;
      const enemy = pool.find((e) => !e.active);
      if (enemy) {
        enemy.spawn(ev.x ?? 0, ev.y ?? 0, -115, ev.targetZ ?? -34);
      }
    } else if (ev.type === 'asteroid') {
      const ast = this.asteroids.find((a) => !a.active);
      if (ast) {
        ast.spawn(ev.x ?? 0, ev.y ?? 0, -125, ev.scale ?? 2.0, ev.speedScale ?? 1.0);
      }
    }
  }

  private findAimAssistTarget(): THREE.Vector3 | undefined {
    const pPos = this.player.group.position;
    let best: THREE.Vector3 | undefined;
    let bestScore = Infinity;

    for (const enemy of [...this.lightEnemies, ...this.heavyEnemies]) {
      if (!enemy.active || enemy.group.position.z > -4) continue;
      const dx = enemy.group.position.x - pPos.x;
      const dy = enemy.group.position.y - pPos.y;
      const xyDist = Math.hypot(dx, dy);
      if (xyDist < 4.5 && xyDist < bestScore) {
        bestScore = xyDist;
        best = enemy.group.position;
      }
    }
    return best;
  }

  private checkBulletCollisions(): void {
    const pPos = this.player.group.position;

    // Player bullets vs enemies & asteroids
    for (const b of this.projectiles.playerBullets) {
      if (!b.active) continue;
      let hit = false;

      for (const enemy of [...this.lightEnemies, ...this.heavyEnemies]) {
        if (!enemy.active) continue;
        if (b.mesh.position.distanceTo(enemy.group.position) < enemy.hitRadius + 0.45) {
          b.active = false;
          b.mesh.visible = false;
          enemy.hp -= 1;
          this.particles.emitExplosion(b.mesh.position, 6, 0x38f8d8, 10);
          hit = true;

          if (enemy.hp <= 0) {
            this.score += enemy.scoreValue;
            this.particles.emitExplosion(
              enemy.group.position,
              enemy.kind === 'heavy' ? 32 : 18,
              enemy.kind === 'heavy' ? 0xd946ef : 0xff6622,
              enemy.kind === 'heavy' ? 22 : 15
            );
            this.audio.playExplosion(enemy.kind === 'heavy');
            enemy.deactivate();
          }
          break;
        }
      }

      if (hit) continue;

      for (const ast of this.asteroids) {
        if (!ast.active) continue;
        if (b.mesh.position.distanceTo(ast.group.position) < ast.hitRadius + 0.45) {
          b.active = false;
          b.mesh.visible = false;
          ast.hp -= 1;
          this.particles.emitExplosion(b.mesh.position, 5, 0xd6b88d, 9);

          if (ast.hp <= 0) {
            this.score += ast.scoreValue;
            this.particles.emitExplosion(ast.group.position, 24, 0xb89970, 18);
            this.audio.playExplosion(false);
            ast.deactivate();
          }
          break;
        }
      }
    }

    // Enemy beam bolts vs player
    for (const eb of this.projectiles.enemyBolts) {
      if (!eb.active) continue;
      if (eb.mesh.position.distanceTo(pPos) < this.player.hitRadius + eb.radius) {
        eb.active = false;
        eb.mesh.visible = false;
        if (!this.player.isRolling()) {
          this.damagePlayer(eb.damage, '護盾歸零，遭敵方光束擊墜！');
          if (this.state !== 'playing') return;
        }
      }
    }
  }

  private damagePlayer(amount: number, failReason: string): void {
    this.player.shield = Math.max(0, this.player.shield - amount);
    this.audio.playHit();
    this.particles.emitExplosion(this.player.group.position, 14, 0xff3344, 14);
    if (this.player.shield <= 0) {
      this.particles.emitExplosion(this.player.group.position, 40, 0xff5522, 24);
      this.audio.playExplosion(true);
      this.player.group.visible = false;
      this.endMission(false, failReason);
    }
  }

  private updateHud(): void {
    const shieldPct = Math.round((this.player.shield / this.player.maxShield) * 100);
    this.shieldBarEl.style.width = `${shieldPct}%`;
    this.shieldBarEl.classList.toggle('low', shieldPct <= 30);
    this.shieldTextEl.textContent = `${shieldPct}%`;

    this.scoreEl.textContent = String(this.score).padStart(6, '0');
    const prog = Math.min(100, (this.stageTime / STAGE_1_DURATION) * 100);
    this.progressEl.style.width = `${prog}%`;

    const fmt = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };
    this.stageTimeEl.textContent = `${fmt(this.stageTime)} / ${fmt(STAGE_1_DURATION)}`;
    this.speedLabelEl.textContent = `THRUST ${Math.round(this.thrustMultiplier * 100)}%`;
    this.rollBarEl.style.width = `${Math.round(this.player.getRollReadyRatio() * 100)}%`;
  }
}
