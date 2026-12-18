export class InputSystem {
  private keys = new Set<string>();
  private mouseFire = false;
  private rollQueued = false;
  private hitboxToggleQueued = false;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (!this.keys.has(code)) {
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.rollQueued = true;
      }
      if (code === 'KeyH') {
        this.hitboxToggleQueued = true;
      }
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseFire = true;
    if (e.button === 2) this.rollQueued = true;
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseFire = false;
  };

  public getMoveAxis(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y -= 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  public getThrustDelta(): number {
    let t = 0;
    if (this.keys.has('KeyE')) t += 1;
    if (this.keys.has('KeyQ')) t -= 1;
    return t;
  }

  public isFiring(): boolean {
    return this.keys.has('Space') || this.mouseFire;
  }

  public consumeBarrelRoll(): boolean {
    if (this.rollQueued) {
      this.rollQueued = false;
      return true;
    }
    return false;
  }

  public consumeHitboxToggle(): boolean {
    if (this.hitboxToggleQueued) {
      this.hitboxToggleQueued = false;
      return true;
    }
    return false;
  }
}
