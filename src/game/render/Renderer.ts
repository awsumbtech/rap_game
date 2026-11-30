import { ELEMENTS } from '../data/elements';
import { BREAKABLES, ENEMIES, SANCTUARIES, WORLD_RADIUS, ZONES } from '../data/world';
import type { GameEngine } from '../engine/GameEngine';
import type { BreakableEntity, ElementType, EnemyEntity, GearTier } from '../types';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private dpr = 1;
  public showMinimap = true;

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const parent = this.canvas.parentElement;
    this.width = Math.max(320, parent?.clientWidth || window.innerWidth || 800);
    this.height = Math.max(320, parent?.clientHeight || window.innerHeight || 600);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  public render(engine: GameEngine): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Clear deep obsidian background
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, this.width, this.height);

    // Camera transform with subtle screen shake
    const shakeX = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 1.4 : 0;
    const shakeY = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 1.4 : 0;
    const camX = engine.cameraX + shakeX;
    const camY = engine.cameraY + shakeY;

    ctx.save();
    ctx.translate(this.width / 2 - camX, this.height / 2 - camY);

    this.drawWorldGround(ctx, engine, camX, camY);
    this.drawSanctuaries(ctx, engine);
    this.drawBossTelegraphs(ctx, engine);
    this.drawRings(ctx, engine);
    this.drawBreakables(ctx, engine, camX, camY);
    this.drawLootDrops(ctx, engine);
    this.drawEnemies(ctx, engine, camX, camY);
    this.drawPlayerAndFloatingWeapons(ctx, engine);
    this.drawProjectiles(ctx, engine);
    this.drawLightningArcs(ctx, engine);
    this.drawParticles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);

    ctx.restore();

    // Screen-space overlays
    this.drawBossDirectionalIndicators(ctx, engine, camX, camY);
    if (this.showMinimap) {
      this.drawMinimap(ctx, engine);
    }
    if (engine.joystickActive) {
      this.drawVirtualJoystick(ctx, engine);
    }

    ctx.restore();
  }

  private drawWorldGround(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
  ): void {
    // Draw concentric biome discs from outer to inner
    for (let i = ZONES.length - 1; i >= 0; i--) {
      const z = ZONES[i];
      ctx.beginPath();
      ctx.arc(0, 0, z.outerRadius, 0, Math.PI * 2);
      ctx.fillStyle = z.groundColor;
      ctx.fill();

      // Crisp carved zone border ring
      ctx.beginPath();
      ctx.arc(0, 0, z.outerRadius, 0, Math.PI * 2);
      ctx.strokeStyle = z.ringColor;
      ctx.lineWidth = i === ZONES.length - 1 ? 6 : 2.5;
      ctx.stroke();

      // Subtle dashed inner arcane compass ring
      if (i > 0) {
        ctx.save();
        ctx.setLineDash([12, 22]);
        ctx.beginPath();
        ctx.arc(0, 0, z.outerRadius - 14, 0, Math.PI * 2);
        ctx.strokeStyle = z.ringColor;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Subtle radial leyline compass rays emanating from Sanctuary Heart
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 245, Math.sin(angle) * 245);
      ctx.lineTo(Math.cos(angle) * WORLD_RADIUS, Math.sin(angle) * WORLD_RADIUS);
      ctx.stroke();
    }
    ctx.restore();

    // Organic carved floor flagstones/stars around camera viewport for movement depth
    const cell = 180;
    const minGx = Math.floor((camX - this.width / 2 - cell) / cell);
    const maxGx = Math.ceil((camX + this.width / 2 + cell) / cell);
    const minGy = Math.floor((camY - this.height / 2 - cell) / cell);
    const maxGy = Math.ceil((camY + this.height / 2 + cell) / cell);

    ctx.save();
    for (let gx = minGx; gx <= maxGx; gx++) {
      for (let gy = minGy; gy <= maxGy; gy++) {
        const hash = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453;
        const frac = hash - Math.floor(hash);
        const px = gx * cell + (frac - 0.5) * 110;
        const py = gy * cell + (Math.cos(gx * 41.3 + gy * 19.7) * 0.5) * 110;
        const dist = Math.hypot(px, py);
        if (dist > WORLD_RADIUS - 30) continue;

        ctx.fillStyle = 'rgba(226, 232, 240, 0.045)';
        if (frac > 0.55) {
          // Subtle rune diamond etched on stone
          ctx.beginPath();
          ctx.moveTo(px, py - 6);
          ctx.lineTo(px + 6, py);
          ctx.lineTo(px, py + 6);
          ctx.lineTo(px - 6, py);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, 2.2 + (frac * 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Subtle Boss arena floor sigils
    for (const enemy of engine.enemies) {
      const tpl = ENEMIES[enemy.templateId];
      if (!tpl.isBoss) continue;
      const elemMeta = ELEMENTS[tpl.element];
      ctx.save();
      ctx.translate(enemy.spawnX, enemy.spawnY);
      ctx.beginPath();
      ctx.arc(0, 0, 145, 0, Math.PI * 2);
      ctx.fillStyle = `${elemMeta.color}12`;
      ctx.fill();
      ctx.strokeStyle = `${elemMeta.color}44`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawSanctuaries(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const t = engine.time;
    for (const s of SANCTUARIES) {
      ctx.save();
      ctx.translate(s.x, s.y);

      // Soft warm emerald-teal radial aura
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, s.radius);
      grad.addColorStop(0, 'rgba(52, 211, 153, 0.24)');
      grad.addColorStop(0.65, 'rgba(16, 185, 129, 0.09)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Outer sanctuary boundary ring
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Rotating inner geometric rune ring
      ctx.save();
      ctx.rotate(t * 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.72, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([14, 18]);
      ctx.stroke();

      // Carved rune pips
      const pips = s.isMain ? 8 : 6;
      for (let i = 0; i < pips; i++) {
        const a = (Math.PI * 2 * i) / pips;
        const rx = Math.cos(a) * s.radius * 0.72;
        const ry = Math.sin(a) * s.radius * 0.72;
        ctx.beginPath();
        ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#6ee7b7';
        ctx.fill();
      }
      ctx.restore();

      // Central Healing Font crystal
      const pulse = 1 + Math.sin(t * 3) * 0.08;
      ctx.save();
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, s.isMain ? 24 : 16, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, s.isMain ? -16 : -11);
      ctx.lineTo(s.isMain ? 12 : 8, 0);
      ctx.lineTo(0, s.isMain ? 16 : 11);
      ctx.lineTo(s.isMain ? -12 : -8, 0);
      ctx.closePath();
      ctx.fillStyle = '#34d399';
      ctx.fill();
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Subtle sanctuary label
      ctx.font = '600 11px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(167, 243, 208, 0.78)';
      ctx.fillText(s.name.toUpperCase(), 0, s.radius - 16);

      ctx.restore();
    }
  }

  private drawBreakables(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
  ): void {
    const viewW = this.width / 2 + 80;
    const viewH = this.height / 2 + 80;

    for (const brk of engine.breakables) {
      if (brk.respawnTimer > 0) continue;
      if (Math.abs(brk.x - camX) > viewW || Math.abs(brk.y - camY) > viewH) continue;

      const tpl = BREAKABLES[brk.templateId];
      this.drawSingleBreakable(ctx, brk, tpl);
    }
  }

  private drawSingleBreakable(
    ctx: CanvasRenderingContext2D,
    brk: BreakableEntity,
    tpl: (typeof BREAKABLES)[string],
  ): void {
    ctx.save();
    ctx.translate(brk.x, brk.y);

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(0, brk.radius * 0.55, brk.radius * 0.9, brk.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.fill();

    const fill = brk.hitFlash > 0.25 ? '#ffffff' : tpl.primaryColor;
    const stroke = tpl.accentColor;
    const r = brk.radius;

    ctx.save();
    if (tpl.shape === 'crystal' || tpl.shape === 'glacier') {
      ctx.rotate(brk.rotation * 0.15);
      // 3-shard crystalline cluster
      this.drawShardPoly(ctx, -r * 0.35, r * 0.1, r * 0.45, r * 0.9, -0.35, fill, stroke);
      this.drawShardPoly(ctx, r * 0.38, r * 0.12, r * 0.42, r * 0.82, 0.38, fill, stroke);
      this.drawShardPoly(ctx, 0, -r * 0.08, r * 0.58, r * 1.15, 0, fill, stroke);
    } else if (tpl.shape === 'monolith' || tpl.shape === 'obelisk') {
      // Faceted arcane stone monolith
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r * 0.72, -r * 0.35);
      ctx.lineTo(r * 0.62, r * 0.78);
      ctx.lineTo(-r * 0.62, r * 0.78);
      ctx.lineTo(-r * 0.72, -r * 0.35);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Inner glowing rune line
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(0, r * 0.42);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (tpl.shape === 'urn') {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.78, r * 0.92, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.2);
      ctx.lineTo(r * 0.65, -r * 0.2);
      ctx.stroke();
    } else {
      // Magma / Solar Core octagon
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + brk.rotation * 0.2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = stroke;
      ctx.fill();
    }
    ctx.restore();

    // HP bar only when damaged
    if (brk.hp < brk.maxHp) {
      const bw = Math.max(28, r * 1.7);
      const bh = 4;
      const ratio = Math.max(0, brk.hp / brk.maxHp);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(-bw / 2, -r - 12, bw, bh);
      ctx.fillStyle = tpl.accentColor;
      ctx.fillRect(-bw / 2, -r - 12, bw * ratio, bh);
    }

    ctx.restore();
  }

  private drawShardPoly(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    rot: number,
    fill: string,
    stroke: string,
  ): void {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(w, -h * 0.15);
    ctx.lineTo(w * 0.6, h * 0.55);
    ctx.lineTo(-w * 0.6, h * 0.55);
    ctx.lineTo(-w, -h * 0.15);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private drawEnemies(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
  ): void {
    const viewW = this.width / 2 + 120;
    const viewH = this.height / 2 + 120;

    for (const enemy of engine.enemies) {
      if (enemy.dead) continue;
      if (Math.abs(enemy.x - camX) > viewW || Math.abs(enemy.y - camY) > viewH) continue;
      this.drawSingleEnemy(ctx, enemy, engine.time);
    }
  }

  private drawSingleEnemy(ctx: CanvasRenderingContext2D, enemy: EnemyEntity, t: number): void {
    const tpl = ENEMIES[enemy.templateId];
    const elemMeta = ELEMENTS[tpl.element];
    const r = enemy.radius;

    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    // Shadow
    ctx.beginPath();
    ctx.ellipse(0, r * 0.65, r * 0.85, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fill();

    // Slowed frost ground ring
    if (enemy.status.slowTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Burning aura ring
    if (enemy.status.burnTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 5 + Math.sin(t * 14) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Boss rotating outer rune crown
    if (tpl.isBoss) {
      ctx.save();
      ctx.rotate(t * 0.75);
      ctx.beginPath();
      ctx.arc(0, 0, r + 13, 0, Math.PI * 2);
      ctx.strokeStyle = elemMeta.color;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([12, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 2 * i) / 4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (r + 13), Math.sin(a) * (r + 13), 4, 0, Math.PI * 2);
        ctx.fillStyle = elemMeta.core;
        ctx.fill();
      }
      ctx.restore();
    }

    // Enemy geometric body
    const bodyFill = enemy.hitFlash > 0.25 ? '#ffffff' : elemMeta.dark;
    const strokeColor = enemy.hitFlash > 0.25 ? '#ffffff' : elemMeta.color;

    ctx.save();
    const bob = Math.sin(t * 4.5 + enemy.spawnX) * 2.2;
    ctx.translate(0, bob);

    if (tpl.isBoss) {
      // Ornate 8-point arcane boss star
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 * i) / 16 + t * 0.35;
        const rad = i % 2 === 0 ? r * 1.08 : r * 0.72;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner boss eye/core
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = elemMeta.glow;
      ctx.fill();
    } else if (tpl.shape === 'wisp' || tpl.shape === 'wraith' || tpl.shape === 'fiend') {
      // Diamond floating spirit
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r * 0.9, 0);
      ctx.lineTo(0, r * 1.15);
      ctx.lineTo(-r * 0.9, 0);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = elemMeta.core;
      ctx.fill();
    } else if (tpl.shape === 'stalker') {
      // Sharp chevron hunter rotated toward facing
      ctx.rotate(enemy.facing);
      ctx.beginPath();
      ctx.moveTo(r * 1.25, 0);
      ctx.lineTo(-r * 0.85, -r * 0.92);
      ctx.lineTo(-r * 0.42, 0);
      ctx.lineTo(-r * 0.85, r * 0.92);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else {
      // Armored Hexagon Construct / Golem / Sentinel / Knight / Archon
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Core glyph
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = elemMeta.glow;
      ctx.fill();
    }

    // Frozen crystal prison overlay!
    if (enemy.status.freezeTimer > 0) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const px = Math.cos(a) * (r * 1.18);
        const py = Math.sin(a) * (r * 1.18);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(103, 232, 249, 0.36)';
      ctx.fill();
      ctx.strokeStyle = '#cffafe';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();

    // HP Bar
    const bw = tpl.isBoss ? 84 : Math.max(36, r * 2);
    const bh = tpl.isBoss ? 7 : 4.5;
    const barY = -r - (tpl.isBoss ? 28 : 16);
    ctx.fillStyle = 'rgba(9, 13, 20, 0.88)';
    ctx.fillRect(-bw / 2 - 1, barY - 1, bw + 2, bh + 2);
    const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
    ctx.fillStyle = tpl.isBoss ? elemMeta.color : '#ef4444';
    ctx.fillRect(-bw / 2, barY, bw * hpRatio, bh);

    // Clear Weakness Badge right above HP bar so player knows what gear to swap!
    const weakMeta = ELEMENTS[tpl.weakness];
    const badgeY = barY - 12;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = weakMeta.color;
    ctx.lineWidth = 1.3;
    const badgeW = tpl.isBoss ? 70 : 50;
    const badgeH = 15;
    this.roundRect(ctx, -badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 7);
    ctx.fill();
    ctx.stroke();

    // Small element icon + short label
    this.drawMiniElementIcon(ctx, -badgeW / 2 + 10, badgeY, tpl.weakness, 4.5);
    ctx.font = '700 8.5px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = weakMeta.core;
    ctx.fillText(tpl.isBoss ? `WK ${weakMeta.shortLabel}` : weakMeta.shortLabel, -badgeW / 2 + 18, badgeY + 0.5);
    ctx.restore();

    ctx.restore();
  }

  private drawPlayerAndFloatingWeapons(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const p = engine.player;
    const armor = engine.getEquippedArmorDef();
    const cloakColor = armor?.accentColor ?? '#94a3b8';

    // Draw player mage
    ctx.save();
    ctx.translate(p.x, p.y);

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(0, p.radius * 0.75, p.radius * 0.92, p.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();

    // Subtle Sanctuary healing aura ring on player
    if (p.inSanctuary) {
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 9 + Math.sin(engine.time * 5) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Mage cloak mantle
    ctx.save();
    const moveBob = Math.hypot(p.vx, p.vy) > 10 ? Math.sin(engine.time * 13) * 1.8 : Math.sin(engine.time * 3) * 1;
    ctx.translate(0, moveBob);

    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.hitFlash > 0.25 ? '#ffffff' : '#1e293b';
    ctx.fill();
    ctx.strokeStyle = p.hitFlash > 0.25 ? '#ffffff' : cloakColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner rune hood / shoulders
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.58, 0, Math.PI * 2);
    ctx.fillStyle = cloakColor;
    ctx.fill();

    // Facing indicator crest
    const fx = Math.cos(p.facing) * (p.radius * 0.42);
    const fy = Math.sin(p.facing) * (p.radius * 0.42);
    ctx.beginPath();
    ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();

    ctx.restore();
    ctx.restore();

    // === FLOATING ORBITING WEAPON ICONS (Distinct by Element & Tier!) ===
    for (let i = 0; i < p.unlockedSlots; i++) {
      const def = engine.getEquippedWeaponDef(i);
      if (!def) continue;
      const fw = engine.floatingWeapons[i];
      this.drawFloatingWeaponIcon(
        ctx,
        fw.x,
        fw.y,
        def.element,
        def.tier,
        engine.time,
        fw.maxCooldown > 0 ? Math.max(0, Math.min(1, 1 - fw.cooldownTimer / fw.maxCooldown)) : 1,
        fw.recoil,
      );
    }
  }

  private drawFloatingWeaponIcon(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    element: ElementType,
    tier: GearTier,
    t: number,
    chargeRatio: number,
    recoil: number,
  ): void {
    const meta = ELEMENTS[element];
    const scale = 1 + recoil * 0.28 + (tier - 1) * 0.1;

    ctx.save();
    ctx.translate(x, y);

    // Subtle soft glow halo
    const glowR = 15 + tier * 3.5;
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
    grad.addColorStop(0, `${meta.color}66`);
    grad.addColorStop(1, `${meta.color}00`);
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Cooldown progress arc
    ctx.beginPath();
    ctx.arc(0, 0, 12 + tier * 1.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chargeRatio);
    ctx.strokeStyle = chargeRatio >= 0.95 ? meta.core : `${meta.color}aa`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.scale(scale, scale);

    // Tier 2 & Tier 3 outer ornate rings / rotating facets
    if (tier >= 2) {
      ctx.save();
      ctx.rotate(t * (element === 'lightning' ? 2.6 : 1.5));
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.strokeStyle = meta.glow;
      ctx.lineWidth = 1.3;
      ctx.setLineDash(tier === 3 ? [5, 3] : [3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (tier === 3) {
        // Ornate Tier 3 orbiting crown sparks
        for (let k = 0; k < 3; k++) {
          const a = (Math.PI * 2 * k) / 3;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = meta.core;
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Distinct element center icon
    if (element === 'arcane') {
      // Purple arcane faceted sigil/orb
      ctx.save();
      ctx.rotate(t * 0.9);
      ctx.beginPath();
      const pts = tier === 3 ? 6 : 4;
      for (let i = 0; i < pts * 2; i++) {
        const a = (Math.PI * 2 * i) / (pts * 2);
        const rad = i % 2 === 0 ? 8.5 : 4.2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = meta.color;
      ctx.fill();
      ctx.strokeStyle = meta.core;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    } else if (element === 'lightning') {
      // Crisp electric bolt / spark conduit
      ctx.beginPath();
      ctx.moveTo(2, -9);
      ctx.lineTo(-5, 0.5);
      ctx.lineTo(0.5, 0.5);
      ctx.lineTo(-2.5, 9);
      ctx.lineTo(5.5, -1);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fillStyle = meta.core;
      ctx.fill();
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (element === 'frost') {
      // Crystalline cyan ice prism / 6-point snowflake
      ctx.save();
      ctx.rotate(-t * 0.6);
      ctx.strokeStyle = meta.core;
      ctx.lineWidth = 1.8;
      const spokes = tier >= 2 ? 6 : 4;
      for (let i = 0; i < spokes; i++) {
        const a = (Math.PI * 2 * i) / spokes;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 8.5, Math.sin(a) * 8.5);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = meta.color;
      ctx.fill();
      ctx.strokeStyle = meta.core;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    } else {
      // Fire: Fiery crimson-orange ember core / solar flare
      ctx.beginPath();
      ctx.moveTo(0, -9.5);
      ctx.quadraticCurveTo(7.5, -2, 5.5, 5);
      ctx.quadraticCurveTo(0, 9.5, -5.5, 5);
      ctx.quadraticCurveTo(-7.5, -2, 0, -9.5);
      ctx.closePath();
      ctx.fillStyle = meta.color;
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 2, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = '#fffbeb';
      ctx.fill();
    }

    ctx.restore();
  }

  private drawMiniElementIcon(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    element: ElementType,
    size: number,
  ): void {
    const meta = ELEMENTS[element];
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = meta.color;
    ctx.strokeStyle = meta.core;
    ctx.lineWidth = 1;

    if (element === 'arcane') {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size, 0);
      ctx.lineTo(0, size);
      ctx.lineTo(-size, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (element === 'lightning') {
      ctx.beginPath();
      ctx.moveTo(1, -size);
      ctx.lineTo(-size * 0.8, 0.5);
      ctx.lineTo(0.5, 0.5);
      ctx.lineTo(-1, size);
      ctx.lineTo(size * 0.85, -0.5);
      ctx.lineTo(-0.5, -0.5);
      ctx.closePath();
      ctx.fill();
    } else if (element === 'frost') {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size, 0, 0, size);
      ctx.quadraticCurveTo(-size, 0, 0, -size);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBossTelegraphs(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const enemy of engine.enemies) {
      if (enemy.dead || !enemy.telegraph) continue;
      const tg = enemy.telegraph;
      const progress = Math.max(0, Math.min(1, 1 - tg.timer / tg.duration));
      const meta = ELEMENTS[tg.element];

      ctx.save();
      ctx.translate(tg.x, tg.y);

      ctx.beginPath();
      ctx.arc(0, 0, tg.radius, 0, Math.PI * 2);
      ctx.fillStyle = `${meta.color}1c`;
      ctx.fill();
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Filling inner charge circle
      ctx.beginPath();
      ctx.arc(0, 0, tg.radius * progress, 0, Math.PI * 2);
      ctx.fillStyle = `${meta.color}38`;
      ctx.fill();

      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const proj of engine.projectiles) {
      const meta = ELEMENTS[proj.element];
      const angle = Math.atan2(proj.vy, proj.vx);

      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.rotate(angle);

      if (!proj.fromPlayer) {
        // Enemy orb
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
        ctx.fillStyle = meta.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (proj.element === 'frost') {
        // Sharp ice shard
        ctx.beginPath();
        ctx.moveTo(proj.radius * 1.9, 0);
        ctx.lineTo(-proj.radius, -proj.radius * 0.8);
        ctx.lineTo(-proj.radius * 1.4, 0);
        ctx.lineTo(-proj.radius, proj.radius * 0.8);
        ctx.closePath();
        ctx.fillStyle = meta.core;
        ctx.fill();
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else if (proj.element === 'fire') {
        // Blazing fireball with tail
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius * 1.15, 0, Math.PI * 2);
        ctx.fillStyle = meta.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(2, 0, proj.radius * 0.58, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
      } else {
        // Arcane bolt or piercing lance
        const len = proj.pierceLeft > 1 ? proj.radius * 3.1 : proj.radius * 1.9;
        ctx.beginPath();
        ctx.moveTo(len, 0);
        ctx.lineTo(-len * 0.6, -proj.radius * 0.72);
        ctx.lineTo(-len * 0.9, 0);
        ctx.lineTo(-len * 0.6, proj.radius * 0.72);
        ctx.closePath();
        ctx.fillStyle = meta.color;
        ctx.fill();
        ctx.strokeStyle = meta.core;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawLightningArcs(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const arc of engine.lightningArcs) {
      const alpha = Math.max(0, 1 - arc.life / arc.maxLife);
      if (arc.points.length < 2) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer electric glow
      ctx.beginPath();
      ctx.moveTo(arc.points[0].x, arc.points[0].y);
      for (let i = 1; i < arc.points.length; i++) {
        ctx.lineTo(arc.points[i].x, arc.points[i].y);
      }
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = arc.width * 2.8;
      ctx.stroke();

      // Razor white-blue core
      ctx.strokeStyle = arc.coreColor;
      ctx.lineWidth = arc.width;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawRings(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const ring of engine.rings) {
      const progress = ring.life / ring.maxLife;
      const radius = ring.startRadius + (ring.endRadius - ring.startRadius) * (1 - Math.pow(1 - progress, 2));
      const alpha = Math.max(0, 1 - progress);

      ctx.save();
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.globalAlpha = alpha * ring.fillAlpha;
      ctx.fillStyle = ring.color;
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.lineWidth;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLootDrops(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const t = engine.time;
    for (const drop of engine.lootDrops) {
      const bob = Math.sin(t * 4.2 + drop.bobPhase) * 4;
      ctx.save();
      ctx.translate(drop.x, drop.y + bob);

      // Beacon aura
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      grad.addColorStop(0, `${drop.color}88`);
      grad.addColorStop(1, `${drop.color}00`);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Diamond relic gem
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fillStyle = drop.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Label above drop
      ctx.font = '700 10px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`T${drop.tier} ${drop.label}`, 0, -17);

      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const pt of engine.particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife) * pt.alpha;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      ctx.fillStyle = pt.color;

      if (pt.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -pt.size);
        ctx.lineTo(pt.size * 0.75, 0);
        ctx.lineTo(0, pt.size);
        ctx.lineTo(-pt.size * 0.75, 0);
        ctx.closePath();
        ctx.fill();
      } else if (pt.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -pt.size * 1.4);
        ctx.lineTo(pt.size * 0.6, pt.size * 0.7);
        ctx.lineTo(-pt.size * 0.6, pt.size * 0.7);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const ft of engine.floatingTexts) {
      const progress = ft.life / ft.maxLife;
      const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `${ft.bold ? '700' : '600'} ${Math.round(13 * ft.scale)}px "Space Grotesk", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private drawBossDirectionalIndicators(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
  ): void {
    const padX = this.width / 2 - 58;
    const padY = this.height / 2 - 74;

    for (const enemy of engine.enemies) {
      if (enemy.dead) continue;
      const tpl = ENEMIES[enemy.templateId];
      if (!tpl.isBoss) continue;

      const dx = enemy.x - camX;
      const dy = enemy.y - camY;
      // Skip if already visible on screen
      if (Math.abs(dx) < this.width / 2 - 20 && Math.abs(dy) < this.height / 2 - 20) continue;

      const angle = Math.atan2(dy, dx);
      const scale = Math.min(
        Math.abs(padX / (Math.cos(angle) || 0.0001)),
        Math.abs(padY / (Math.sin(angle) || 0.0001)),
      );
      const ix = this.width / 2 + Math.cos(angle) * scale;
      const iy = this.height / 2 + Math.sin(angle) * scale;
      const dist = Math.round(Math.hypot(enemy.x - engine.player.x, enemy.y - engine.player.y) / 10);
      const meta = ELEMENTS[tpl.element];
      const defeated = tpl.bossId ? engine.player.defeatedBossIds.includes(tpl.bossId) : false;

      ctx.save();
      ctx.translate(ix, iy);

      // Arrow chevron
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fillStyle = defeated ? 'rgba(148, 163, 184, 0.7)' : meta.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      ctx.font = '700 10px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = defeated ? '#cbd5e1' : meta.core;
      ctx.fillText(tpl.name.split(' ')[0], 0, 21);
      ctx.font = '600 9px "Space Grotesk", system-ui, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${dist}m`, 0, 32);

      ctx.restore();
    }
  }

  private drawMinimap(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const size = this.width < 640 ? 108 : 138;
    const cx = this.width - size / 2 - 18;
    const cy = 62 + size / 2;
    const radius = size / 2;
    const scale = (radius - 6) / WORLD_RADIUS;

    ctx.save();
    ctx.translate(cx, cy);

    // Circular map frame
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 16, 26, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Zone rings
    for (const z of ZONES) {
      ctx.beginPath();
      ctx.arc(0, 0, z.outerRadius * scale, 0, Math.PI * 2);
      ctx.strokeStyle = z.ringColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Sanctuaries
    for (const s of SANCTUARIES) {
      ctx.beginPath();
      ctx.arc(s.x * scale, s.y * scale, Math.max(3, s.radius * scale), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.48)';
      ctx.fill();
    }

    // Bosses
    for (const e of engine.enemies) {
      if (e.dead) continue;
      const tpl = ENEMIES[e.templateId];
      if (!tpl.isBoss) continue;
      const meta = ELEMENTS[tpl.element];
      ctx.beginPath();
      ctx.arc(e.x * scale, e.y * scale, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = meta.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Player dot
    ctx.beginPath();
    ctx.arc(engine.player.x * scale, engine.player.y * scale, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();

    ctx.restore();
  }

  private drawVirtualJoystick(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(engine.joystickOriginX, engine.joystickOriginY, 46, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(engine.joystickCurrentX, engine.joystickCurrentY, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.52)';
    ctx.fill();
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
