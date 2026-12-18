import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface GameAssets {
  playerFighter: THREE.Group;
  orbInterceptor: THREE.Group;
  orbHeavy: THREE.Group;
  asteroids: THREE.Group[];
  planetGasGiant: THREE.Group;
  canyonRock: THREE.Group;
}

export async function loadAllAssets(onProgress?: (msg: string) => void): Promise<GameAssets> {
  const loader = new GLTFLoader();

  const load = (path: string, label: string): Promise<THREE.Group> =>
    new Promise((resolve, reject) => {
      onProgress?.(`載入模型：${label}...`);
      loader.load(
        path,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(new Error(`Failed to load ${path}: ${String(err)}`))
      );
    });

  const [
    playerFighter,
    orbInterceptor,
    orbHeavy,
    ast1,
    ast2,
    ast3,
    planetGasGiant,
    canyonRock,
  ] = await Promise.all([
    load('./assets/models/player/player_fighter.glb', '主角戰機'),
    load('./assets/models/enemies/orb_interceptor.glb', '輕型攔截球'),
    load('./assets/models/enemies/orb_heavy.glb', '重裝蓄力球'),
    load('./assets/models/obstacles/asteroid_01.glb', '隕石 01'),
    load('./assets/models/obstacles/asteroid_02.glb', '隕石 02'),
    load('./assets/models/obstacles/asteroid_03.glb', '隕石 03'),
    load('./assets/models/environment/planet_gas_giant.glb', '遠景行星'),
    load('./assets/models/environment/canyon_rock.glb', '峽谷巨岩'),
  ]);

  return {
    playerFighter,
    orbInterceptor,
    orbHeavy,
    asteroids: [ast1, ast2, ast3],
    planetGasGiant,
    canyonRock,
  };
}
