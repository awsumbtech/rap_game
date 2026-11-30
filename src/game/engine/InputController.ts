import type { GameEngine } from './GameEngine';

export class InputController {
  private keys = new Set<string>();
  private activePointerId: number | null = null;
  private onToggleBag?: () => void;
  private onToggleDebug?: () => void;

  private canvas: HTMLCanvasElement;
  private engine: GameEngine;

  constructor(
    canvas: HTMLCanvasElement,
    engine: GameEngine,
    opts?: { onToggleBag?: () => void; onToggleDebug?: () => void },
  ) {
    this.canvas = canvas;
    this.engine = engine;
    this.onToggleBag = opts?.onToggleBag;
    this.onToggleDebug = opts?.onToggleDebug;
    this.bindEvents();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.engine.audio.unlock();
    const k = e.key.toLowerCase();
    if (k === '`' || k === 'f1') {
      e.preventDefault();
      this.onToggleDebug?.();
      return;
    }
    if (k === 'b' || k === 'i' || k === 'tab') {
      e.preventDefault();
      this.onToggleBag?.();
      return;
    }
    if (k === 'escape') {
      if (this.engine.paused) {
        this.onToggleBag?.();
      }
      return;
    }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      this.keys.add(k);
      this.syncVector();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (this.keys.delete(k)) {
      this.syncVector();
    }
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.activePointerId = null;
    this.engine.joystickActive = false;
    this.engine.inputX = 0;
    this.engine.inputY = 0;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.engine.paused) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.engine.audio.unlock();
    this.activePointerId = e.pointerId;
    this.engine.joystickActive = true;
    this.engine.joystickOriginX = e.clientX;
    this.engine.joystickOriginY = e.clientY;
    this.engine.joystickCurrentX = e.clientX;
    this.engine.joystickCurrentY = e.clientY;
    this.syncVector();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;
    const dx = e.clientX - this.engine.joystickOriginX;
    const dy = e.clientY - this.engine.joystickOriginY;
    const maxR = 46;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    this.engine.joystickCurrentX = this.engine.joystickOriginX + Math.cos(angle) * clamped;
    this.engine.joystickCurrentY = this.engine.joystickOriginY + Math.sin(angle) * clamped;
    this.syncVector();
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    this.engine.joystickActive = false;
    this.syncVector();
  };

  private syncVector(): void {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) kx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) kx += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) ky -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) ky += 1;

    if (kx !== 0 || ky !== 0) {
      this.engine.inputX = kx;
      this.engine.inputY = ky;
      return;
    }

    if (this.engine.joystickActive) {
      const dx = this.engine.joystickCurrentX - this.engine.joystickOriginX;
      const dy = this.engine.joystickCurrentY - this.engine.joystickOriginY;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        this.engine.inputX = dx / 46;
        this.engine.inputY = dy / 46;
        return;
      }
    }

    this.engine.inputX = 0;
    this.engine.inputY = 0;
  }
}
