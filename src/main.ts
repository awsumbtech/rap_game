import './style.css';
import { GameEngine } from './game/engine/GameEngine';
import { InputController } from './game/engine/InputController';
import { Renderer } from './game/render/Renderer';
import { HudController } from './ui/HudController';

const app = document.getElementById('app') as HTMLElement;
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud-root') as HTMLElement;

const engine = new GameEngine();
const renderer = new Renderer(canvas);
const hud = new HudController(hudRoot, engine, renderer);
new InputController(canvas, engine, {
  onToggleBag: () => hud.toggleBag(),
  onToggleDebug: () => hud.toggleDebug(),
});

window.addEventListener('resize', () => renderer.resize());
if (typeof ResizeObserver !== 'undefined' && app) {
  new ResizeObserver(() => renderer.resize()).observe(app);
}
window.requestAnimationFrame(() => renderer.resize());

let lastTime = performance.now();
let hudAccumulator = 0;

function frame(now: number): void {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  engine.update(dt);
  renderer.render(engine);

  // Sync HUD smoothly at ~20 Hz so cooldown sweeps & HP bars stay silky without DOM churn
  hudAccumulator += dt;
  if (hudAccumulator >= 0.05) {
    hudAccumulator = 0;
    hud.update(engine.getHudSnapshot());
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
