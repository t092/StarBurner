import { EnemyKind } from '../entities/EnemyOrb';

export interface WaveEvent {
  time: number;
  type: 'enemy' | 'asteroid' | 'canyon_start' | 'canyon_end' | 'warning';
  kind?: EnemyKind;
  x?: number;
  y?: number;
  targetZ?: number;
  scale?: number;
  speedScale?: number;
}

export const STAGE_1_DURATION = 105;

export function createStage1Timeline(): WaveEvent[] {
  const events: WaveEvent[] = [];

  // 0-20s: Warmup with Light Interceptor Orbs
  events.push({ time: 1.5, type: 'enemy', kind: 'light', x: -3.5, y: 1.2, targetZ: -32 });
  events.push({ time: 2.2, type: 'enemy', kind: 'light', x: 3.5, y: 1.2, targetZ: -32 });

  events.push({ time: 6.5, type: 'enemy', kind: 'light', x: 0, y: 2.4, targetZ: -36 });
  events.push({ time: 7.5, type: 'enemy', kind: 'light', x: -5.5, y: -1.5, targetZ: -30 });
  events.push({ time: 8.2, type: 'enemy', kind: 'light', x: 5.5, y: -1.5, targetZ: -30 });

  events.push({ time: 13.5, type: 'enemy', kind: 'light', x: -4.0, y: 2.5, targetZ: -34 });
  events.push({ time: 14.0, type: 'enemy', kind: 'light', x: 0.0, y: 0.5, targetZ: -36 });
  events.push({ time: 14.5, type: 'enemy', kind: 'light', x: 4.0, y: -2.0, targetZ: -34 });

  // 20-45s: Entering the Asteroid Belt
  events.push({ time: 19.5, type: 'warning' });
  const beltPattern = [
    { t: 21.0, x: -3.5, y: 0.0, s: 2.0 },
    { t: 23.0, x: 4.0, y: 1.8, s: 2.3 },
    { t: 25.0, x: 0.5, y: -2.0, s: 2.1 },
    { t: 27.5, x: -6.0, y: 2.5, s: 2.4 },
    { t: 28.0, x: 2.0, y: 0.0, s: 1.8 },
    { t: 31.0, x: -1.5, y: -1.5, s: 2.5 },
    { t: 33.0, x: 5.5, y: 2.0, s: 2.0 },
    { t: 35.5, x: -4.5, y: -2.2, s: 2.2 },
    { t: 37.5, x: 1.5, y: 2.4, s: 2.6 },
    { t: 40.0, x: -2.0, y: 0.2, s: 2.1 },
    { t: 42.0, x: 6.0, y: -1.2, s: 2.2 },
  ];
  for (const a of beltPattern) {
    events.push({ time: a.t, type: 'asteroid', x: a.x, y: a.y, scale: a.s, speedScale: 1.0 });
  }
  events.push({ time: 26.0, type: 'enemy', kind: 'light', x: 4.5, y: 1.5, targetZ: -35 });
  events.push({ time: 34.0, type: 'enemy', kind: 'light', x: -4.5, y: 1.5, targetZ: -35 });
  events.push({ time: 39.0, type: 'enemy', kind: 'light', x: 0.0, y: -1.5, targetZ: -33 });

  // 45-80s: Dual Pressure (Heavy Laser Orbs + Asteroids)
  events.push({ time: 45.5, type: 'enemy', kind: 'heavy', x: -4.2, y: 0.5, targetZ: -38 });
  events.push({ time: 47.0, type: 'asteroid', x: 4.5, y: 1.5, scale: 2.3, speedScale: 1.05 });
  events.push({ time: 50.0, type: 'asteroid', x: 3.0, y: -2.2, scale: 2.0, speedScale: 1.05 });

  events.push({ time: 54.0, type: 'enemy', kind: 'heavy', x: 4.5, y: -0.5, targetZ: -38 });
  events.push({ time: 55.5, type: 'enemy', kind: 'light', x: -5.0, y: 2.5, targetZ: -32 });
  events.push({ time: 57.5, type: 'asteroid', x: -3.5, y: -1.2, scale: 2.4, speedScale: 1.1 });
  events.push({ time: 60.5, type: 'asteroid', x: 0.0, y: 2.0, scale: 2.2, speedScale: 1.1 });

  events.push({ time: 64.5, type: 'enemy', kind: 'heavy', x: 0.0, y: 1.8, targetZ: -40 });
  events.push({ time: 66.5, type: 'asteroid', x: -5.5, y: -1.0, scale: 2.1, speedScale: 1.1 });
  events.push({ time: 67.5, type: 'asteroid', x: 5.5, y: -1.0, scale: 2.1, speedScale: 1.1 });
  events.push({ time: 71.0, type: 'enemy', kind: 'light', x: -3.5, y: -2.0, targetZ: -30 });
  events.push({ time: 71.5, type: 'enemy', kind: 'light', x: 3.5, y: -2.0, targetZ: -30 });
  events.push({ time: 75.0, type: 'asteroid', x: -1.0, y: 0.0, scale: 2.6, speedScale: 1.15 });

  // 80-100s: Asteroid Canyon Climax
  events.push({ time: 79.5, type: 'canyon_start' });
  events.push({ time: 80.5, type: 'enemy', kind: 'heavy', x: -3.5, y: 0.0, targetZ: -38 });
  events.push({ time: 82.0, type: 'asteroid', x: 3.8, y: 1.8, scale: 2.0, speedScale: 1.15 });
  events.push({ time: 84.5, type: 'asteroid', x: 2.5, y: -2.0, scale: 2.2, speedScale: 1.15 });
  events.push({ time: 86.5, type: 'enemy', kind: 'light', x: -4.5, y: 2.2, targetZ: -32 });
  events.push({ time: 87.0, type: 'enemy', kind: 'light', x: 4.5, y: 2.2, targetZ: -32 });
  events.push({ time: 89.5, type: 'enemy', kind: 'heavy', x: 3.8, y: 0.5, targetZ: -38 });
  events.push({ time: 91.5, type: 'asteroid', x: -3.8, y: -1.5, scale: 2.3, speedScale: 1.2 });
  events.push({ time: 94.0, type: 'asteroid', x: 0.0, y: 1.5, scale: 2.1, speedScale: 1.2 });
  events.push({ time: 96.5, type: 'asteroid', x: -4.5, y: 1.8, scale: 2.0, speedScale: 1.2 });
  events.push({ time: 99.0, type: 'canyon_end' });

  return events.sort((a, b) => a.time - b.time);
}
