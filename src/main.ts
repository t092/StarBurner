import './style.css';
import { loadAllAssets } from './systems/AssetLoader';
import { Game } from './game/Game';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const statusEl = document.getElementById('loading-status')!;
  const startBtn = document.getElementById('btn-start') as HTMLButtonElement;
  const restartBtn = document.getElementById('btn-restart') as HTMLButtonElement;

  try {
    const assets = await loadAllAssets((msg) => {
      statusEl.textContent = msg;
    });
    statusEl.textContent = '3D 模型載入完成，準備出擊！';
    startBtn.disabled = false;

    const game = new Game(canvas, assets);
    startBtn.addEventListener('click', () => game.startMission());
    restartBtn.addEventListener('click', () => game.startMission());
  } catch (err) {
    statusEl.textContent = `載入失敗：${err instanceof Error ? err.message : String(err)}`;
    statusEl.style.color = '#f87171';
  }
}

void bootstrap();
