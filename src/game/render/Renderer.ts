import { ELEMENTS, getArmoredElements, PERK_META } from '../data/elements';
import {
  BREAKABLES,
  ENEMIES,
  getSectorAt,
  RING_RADII,
  SANCTUARIES,
  SECTORS,
  WORLD_RADIUS,
} from '../data/world';
import type { GameEngine } from '../engine/GameEngine';
import type { BreakableEntity, ElementType, EnemyEntity, GearTier, PerkType, WorldProp } from '../types';

const DEG = Math.PI / 180;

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

    ctx.fillStyle = '#070b11';
    ctx.fillRect(0, 0, this.width, this.height);

    const shakeX = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 1.4 : 0;
    const shakeY = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 1.4 : 0;
    const camX = engine.cameraX + shakeX;
    const camY = engine.cameraY + shakeY;

    ctx.save();
    ctx.translate(this.width / 2 - camX, this.height / 2 - camY);

    this.drawWorldGround(ctx, engine, camX, camY);
    this.drawGroundProps(ctx, engine, camX, camY);
    this.drawSanctuaries(ctx, engine);
    this.drawWalls(ctx, engine);
    this.drawBossTelegraphs(ctx, engine);
    this.drawRings(ctx, engine);
    this.drawBreakables(ctx, engine, camX, camY);
    this.drawTallProps(ctx, engine, camX, camY);
    this.drawLootDrops(ctx, engine);
    this.drawEnemies(ctx, engine, camX, camY);
    this.drawPlayerAndFloatingWeapons(ctx, engine);
    this.drawProjectiles(ctx, engine);
    this.drawLightningArcs(ctx, engine);
    this.drawParticles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);
    if (engine.debug.showDebugOverlay) {
      this.drawDebugOverlay(ctx, engine);
    }

    ctx.restore();

    // Screen-space atmospheric weather, indicators, minimap & joystick
    this.drawBiomeAtmosphere(ctx, engine);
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
    // 1. Paint Ring 3 (4 angular wedges), then Ring 2 (3 angular wedges), then Ring 1 (neutral inner circle)
    for (let ring = 3; ring >= 1; ring--) {
      const ringSectors = SECTORS.filter((s) => s.ring === ring);
      for (const s of ringSectors) {
        ctx.save();
        ctx.beginPath();
        if (s.endAngleDeg - s.startAngleDeg >= 360) {
          ctx.arc(0, 0, s.outerRadius, 0, Math.PI * 2);
        } else {
          ctx.arc(0, 0, s.outerRadius, s.startAngleDeg * DEG, s.endAngleDeg * DEG, false);
          ctx.arc(0, 0, s.innerRadius, s.endAngleDeg * DEG, s.startAngleDeg * DEG, true);
          ctx.closePath();
        }
        const grad = ctx.createRadialGradient(0, 0, s.innerRadius, 0, 0, s.outerRadius);
        grad.addColorStop(0, s.groundColor);
        grad.addColorStop(1, s.groundTint);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Ancient stone paths leading from Sanctuary Heart through the Ring gateways
    ctx.save();
    const roadAngles = [0, 120, 240];
    for (const deg of roadAngles) {
      const rad = deg * DEG;
      ctx.save();
      ctx.rotate(rad);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(225, -24, 820, 48);
      // Flagstone stepping slabs along the Ring 1 road
      ctx.fillStyle = 'rgba(203, 213, 225, 0.075)';
      for (let d = 250; d < 1015; d += 44) {
        const offset = (d / 44) % 2 === 0 ? -7 : 7;
        this.roundRect(ctx, d, offset - 10, 26, 20, 5);
        ctx.fill();
      }
      ctx.restore();
    }
    const outerRoads = [0, 90, 180, 270];
    for (const deg of outerRoads) {
      const rad = deg * DEG;
      ctx.save();
      ctx.rotate(rad);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.055)';
      ctx.fillRect(1780, -26, 220, 52);
      ctx.restore();
    }
    ctx.restore();

    // 3. Sector Radial Border Lines (clearly separating Ring 2's 3 sectors and Ring 3's 4 sectors!)
    ctx.save();
    // Ring 2 radial dividers (-60°, 60°, 180°)
    for (const deg of [-60, 60, 180]) {
      const rad = deg * DEG;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * RING_RADII[1], Math.sin(rad) * RING_RADII[1]);
      ctx.lineTo(Math.cos(rad) * RING_RADII[2], Math.sin(rad) * RING_RADII[2]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.2)';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * RING_RADII[1], Math.sin(rad) * RING_RADII[1]);
      ctx.lineTo(Math.cos(rad) * RING_RADII[2], Math.sin(rad) * RING_RADII[2]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([16, 14]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Ring 3 radial dividers (-45°, 45°, 135°, 225°)
    for (const deg of [-45, 45, 135, 225]) {
      const rad = deg * DEG;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * RING_RADII[2], Math.sin(rad) * RING_RADII[2]);
      ctx.lineTo(Math.cos(rad) * RING_RADII[3], Math.sin(rad) * RING_RADII[3]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * RING_RADII[2], Math.sin(rad) * RING_RADII[2]);
      ctx.lineTo(Math.cos(rad) * RING_RADII[3], Math.sin(rad) * RING_RADII[3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([18, 14]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Concentric Ring Architectural Borders (Ring 1→2, Ring 2→3, World Rim)
    const ringStyles = [
      { r: RING_RADII[1], width: 5, color: 'rgba(148, 163, 184, 0.28)' },
      { r: RING_RADII[2], width: 6, color: 'rgba(203, 213, 225, 0.32)' },
      { r: RING_RADII[3], width: 10, color: 'rgba(239, 68, 68, 0.35)' },
    ];
    for (const rs of ringStyles) {
      ctx.beginPath();
      ctx.arc(0, 0, rs.r, 0, Math.PI * 2);
      ctx.strokeStyle = rs.color;
      ctx.lineWidth = rs.width;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, rs.r - 14, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.1)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([12, 20]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // 4. Organic stone pebbles & etched rune flecks in camera viewport for crisp motion feel
    const cell = 155;
    const minGx = Math.floor((camX - this.width / 2 - cell) / cell);
    const maxGx = Math.ceil((camX + this.width / 2 + cell) / cell);
    const minGy = Math.floor((camY - this.height / 2 - cell) / cell);
    const maxGy = Math.ceil((camY + this.height / 2 + cell) / cell);

    ctx.save();
    for (let gx = minGx; gx <= maxGx; gx++) {
      for (let gy = minGy; gy <= maxGy; gy++) {
        const hash = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453;
        const frac = hash - Math.floor(hash);
        const px = gx * cell + (frac - 0.5) * 105;
        const py = gy * cell + (Math.cos(gx * 41.3 + gy * 19.7) * 0.5) * 105;
        const dist = Math.hypot(px, py);
        if (dist > WORLD_RADIUS - 30 || dist < 235) continue;

        ctx.fillStyle = 'rgba(226, 232, 240, 0.055)';
        if (frac > 0.62) {
          ctx.beginPath();
          ctx.moveTo(px, py - 5);
          ctx.lineTo(px + 5, py);
          ctx.lineTo(px, py + 5);
          ctx.lineTo(px - 5, py);
          ctx.closePath();
          ctx.fill();
        } else if (frac > 0.3) {
          ctx.beginPath();
          ctx.ellipse(px, py, 7 + frac * 6, 4 + frac * 3, frac * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, 2 + frac * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // 5. Boss Arena Sacred Floor Sigils
    for (const enemy of engine.enemies) {
      const tpl = ENEMIES[enemy.templateId];
      if (!tpl.isBoss) continue;
      const elemMeta = ELEMENTS[tpl.element];
      ctx.save();
      ctx.translate(enemy.spawnX, enemy.spawnY);
      ctx.beginPath();
      ctx.arc(0, 0, 152, 0, Math.PI * 2);
      ctx.fillStyle = `${elemMeta.color}14`;
      ctx.fill();
      ctx.strokeStyle = `${elemMeta.color}55`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 10]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner boss ring glyph
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.strokeStyle = `${elemMeta.color}2a`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawGroundProps(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
  ): void {
    const viewW = this.width / 2 + 140;
    const viewH = this.height / 2 + 140;
    const t = engine.time;

    for (const prop of engine.props) {
      if (prop.layer !== 'ground') continue;
      if (Math.abs(prop.x - camX) > viewW || Math.abs(prop.y - camY) > viewH) continue;
      this.drawSingleGroundProp(ctx, prop, t);
    }
  }

  private drawSingleGroundProp(ctx: CanvasRenderingContext2D, prop: WorldProp, t: number): void {
    ctx.save();
    ctx.translate(prop.x, prop.y);
    ctx.rotate(prop.rotation);
    const r = prop.radius;

    if (prop.kind === 'moss_patch') {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.15, r * 0.78, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Small stone slab resting in the moss
      ctx.fillStyle = 'rgba(148, 163, 184, 0.11)';
      this.roundRect(ctx, -r * 0.45, -r * 0.25, r * 0.85, r * 0.48, 6);
      ctx.fill();
    } else if (prop.kind === 'meadow_tuft') {
      // Stylized arcane fern / wildflower cluster
      const blades = 5;
      for (let i = 0; i < blades; i++) {
        const a = (Math.PI * 2 * i) / blades + prop.seed;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(r * 0.35, -r * 0.18, r * 0.68, 0);
        ctx.quadraticCurveTo(r * 0.35, r * 0.18, 0, 0);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(167, 243, 208, 0.65)';
      ctx.fill();
    } else if (prop.kind === 'storm_crater') {
      // Fractured cobalt slate scorch + glowing blue lightning veins
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const pulse = 0.32 + Math.sin(t * 3.2 + prop.seed * 12) * 0.16;
      ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 2 * i) / 4 + prop.seed;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a + 0.2) * r * 0.45, Math.sin(a + 0.2) * r * 0.45);
        ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
        ctx.stroke();
      }
    } else if (prop.kind === 'ice_lake') {
      // Translucent faceted frozen pond with crisp diagonal specular reflections
      ctx.beginPath();
      const sides = 7;
      for (let i = 0; i < sides; i++) {
        const a = (Math.PI * 2 * i) / sides;
        const rad = r * (0.78 + Math.sin(i * 2.3 + prop.seed * 6) * 0.2);
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad * 0.78;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.11)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Diagonal frost sheen lines
      ctx.strokeStyle = 'rgba(236, 254, 255, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.18);
      ctx.lineTo(r * 0.18, -r * 0.45);
      ctx.moveTo(-r * 0.2, r * 0.28);
      ctx.lineTo(r * 0.36, -r * 0.02);
      ctx.stroke();
    } else if (prop.kind === 'lava_fissure') {
      // Jagged volcanic magma crack with pulsing molten core
      const glow = 0.48 + Math.sin(t * 2.6 + prop.seed * 10) * 0.22;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(-r * 0.9, -r * 0.2);
      ctx.lineTo(-r * 0.32, r * 0.18);
      ctx.lineTo(r * 0.22, -r * 0.16);
      ctx.lineTo(r * 0.92, r * 0.22);
      ctx.strokeStyle = `${prop.accentColor}44`;
      ctx.lineWidth = 9;
      ctx.stroke();

      ctx.strokeStyle = `rgba(251, 146, 60, ${glow})`;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      ctx.strokeStyle = `rgba(254, 240, 138, ${glow * 0.85})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawTallProps(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
  ): void {
    const viewW = this.width / 2 + 120;
    const viewH = this.height / 2 + 120;
    const t = engine.time;

    for (const prop of engine.props) {
      if (prop.layer !== 'tall') continue;
      if (Math.abs(prop.x - camX) > viewW || Math.abs(prop.y - camY) > viewH) continue;
      this.drawSingleTallProp(ctx, prop, t);
    }
  }

  private drawSingleTallProp(ctx: CanvasRenderingContext2D, prop: WorldProp, t: number): void {
    ctx.save();
    ctx.translate(prop.x, prop.y);
    const r = prop.radius;

    // Ground drop shadow
    ctx.beginPath();
    ctx.ellipse(4, r * 0.55, r * 1.15, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();

    if (prop.kind === 'sanctuary_pillar') {
      // Carved Sanctuary courtyard pillar with softly glowing emerald brazier
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner brazier basin
      ctx.beginPath();
      ctx.arc(0, -2, r * 0.58, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      // Glowing emerald flame
      const flicker = 0.85 + Math.sin(t * 7 + prop.seed * 12) * 0.15;
      const grad = ctx.createRadialGradient(0, -2, 1, 0, -2, r * 1.45);
      grad.addColorStop(0, 'rgba(52, 211, 153, 0.55)');
      grad.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.beginPath();
      ctx.arc(0, -2, r * 1.45, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, -2, r * 0.34 * flicker, 0, Math.PI * 2);
      ctx.fillStyle = '#a7f3d0';
      ctx.fill();
    } else if (prop.kind === 'gate_obelisk') {
      // Monumental Ring Gateway Obelisk
      ctx.save();
      ctx.rotate(prop.rotation);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.2);
      ctx.lineTo(r * 0.9, -r * 0.4);
      ctx.lineTo(r * 0.9, r * 0.4);
      ctx.lineTo(0, r * 1.2);
      ctx.lineTo(-r * 0.9, r * 0.4);
      ctx.lineTo(-r * 0.9, -r * 0.4);
      ctx.closePath();
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = prop.accentColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = prop.accentColor;
      ctx.fill();
      ctx.restore();
    } else if (prop.kind === 'ruin_column') {
      // Weathered ancient mossy stone column
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#24303c';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-2, -2, r * 0.65, 0, Math.PI * 2);
      ctx.fillStyle = '#334155';
      ctx.fill();

      // Moss cap edge
      ctx.beginPath();
      ctx.arc(2, -3, r * 0.42, -0.4, 2.2);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (prop.kind === 'storm_pylon') {
      // Copper-slate lightning rod spire with crackling blue orb tip
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#17253b';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Conductive copper ring
      ctx.beginPath();
      ctx.arc(0, -3, r * 0.62, 0, Math.PI * 2);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing static tip
      const pulse = 0.8 + Math.sin(t * 6 + prop.seed * 15) * 0.2;
      const grad = ctx.createRadialGradient(0, -3, 1, 0, -3, r * 1.4);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.5)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.beginPath();
      ctx.arc(0, -3, r * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, -3, 4.5 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
    } else if (prop.kind === 'frost_pine') {
      // Layered crystalline snow-dusted pine tree (top-down canopy)
      const layers = [
        { rad: r * 1.32, fill: '#123142', stroke: '#38bdf8', rot: prop.rotation },
        { rad: r * 0.94, fill: '#194559', stroke: '#67e8f9', rot: prop.rotation + 0.5 },
        { rad: r * 0.52, fill: '#a5f3fc', stroke: '#ecfeff', rot: prop.rotation + 1.0 },
      ];
      for (const l of layers) {
        ctx.save();
        ctx.rotate(l.rot);
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (Math.PI * 2 * i) / 12;
          const rad = i % 2 === 0 ? l.rad : l.rad * 0.56;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = l.fill;
        ctx.fill();
        ctx.strokeStyle = l.stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    } else if (prop.kind === 'frost_arch') {
      // Faceted glacier crystal cluster landmark
      ctx.rotate(prop.rotation * 0.25);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.35);
      ctx.lineTo(r * 1.05, -r * 0.2);
      ctx.lineTo(r * 0.65, r * 0.95);
      ctx.lineTo(-r * 0.85, r * 0.85);
      ctx.lineTo(-r * 1.0, -r * 0.3);
      ctx.closePath();
      ctx.fillStyle = '#164e63';
      ctx.fill();
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -r * 1.35);
      ctx.lineTo(0, r * 0.85);
      ctx.strokeStyle = 'rgba(236, 254, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      // Basalt pillar & Obsidian monolith with glowing volcanic seams
      const isObsidian = prop.kind === 'obsidian_monolith';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + prop.rotation * 0.3;
        const px = Math.cos(a) * r * (isObsidian ? 1.08 : 1);
        const py = Math.sin(a) * r * (isObsidian ? 1.08 : 1);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = isObsidian ? '#1a101d' : '#261a1c';
      ctx.fill();
      ctx.strokeStyle = isObsidian ? '#ef4444' : '#78350f';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Glowing magma / crimson vein in center
      const pulse = 0.55 + Math.sin(t * 3.5 + prop.seed * 8) * 0.3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.25);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 0.42, r * 0.35);
      ctx.strokeStyle = isObsidian
        ? `rgba(239, 68, 68, ${pulse})`
        : `rgba(249, 115, 22, ${pulse})`;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawSanctuaries(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const t = engine.time;
    for (const s of SANCTUARIES) {
      ctx.save();
      ctx.translate(s.x, s.y);

      // Paved sanctuary courtyard stone disc
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = s.isMain ? '#13212b' : '#122029';
      ctx.fill();

      // Subtle concentric stone courtyard paving rings
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.84, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Soft warm emerald-teal radial healing illumination
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, s.radius);
      grad.addColorStop(0, 'rgba(52, 211, 153, 0.28)');
      grad.addColorStop(0.65, 'rgba(16, 185, 129, 0.1)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Outer sanctuary barrier ring
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.68)';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Rotating inner geometric rune mandala
      ctx.save();
      ctx.rotate(t * 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.68, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([14, 18]);
      ctx.stroke();

      const pips = s.isMain ? 8 : 6;
      for (let i = 0; i < pips; i++) {
        const a = (Math.PI * 2 * i) / pips;
        const rx = Math.cos(a) * s.radius * 0.68;
        const ry = Math.sin(a) * s.radius * 0.68;
        ctx.beginPath();
        ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#6ee7b7';
        ctx.fill();
      }
      ctx.restore();

      // Expanding shimmering ripple from central Healing Font
      const ripple = (t * 0.45) % 1;
      ctx.beginPath();
      ctx.arc(0, 0, 16 + ripple * (s.isMain ? 54 : 36), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(110, 231, 183, ${(1 - ripple) * 0.45})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Central Healing Font crystal basin
      const pulse = 1 + Math.sin(t * 3) * 0.08;
      ctx.save();
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, s.isMain ? 26 : 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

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

      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(167, 243, 208, 0.82)';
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
      this.drawShardPoly(ctx, -r * 0.35, r * 0.1, r * 0.45, r * 0.9, -0.35, fill, stroke);
      this.drawShardPoly(ctx, r * 0.38, r * 0.12, r * 0.42, r * 0.82, 0.38, fill, stroke);
      this.drawShardPoly(ctx, 0, -r * 0.08, r * 0.58, r * 1.15, 0, fill, stroke);
    } else if (tpl.shape === 'monolith' || tpl.shape === 'obelisk') {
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

    const hasDmgBar = brk.hp < brk.maxHp;
    if (hasDmgBar) {
      const bw = Math.max(28, r * 1.7);
      const bh = 4;
      const ratio = Math.max(0, brk.hp / brk.maxHp);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(-bw / 2, -r - 12, bw, bh);
      ctx.fillStyle = tpl.accentColor;
      ctx.fillRect(-bw / 2, -r - 12, bw * ratio, bh);
    }

    // Floating Perk Icon showing exact upgrade (Life, Power, Regen, or Armor)
    this.drawPerkBadge(ctx, 0, hasDmgBar ? -r - 24 : -r - 15, brk.perkType, 8.5);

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

    ctx.beginPath();
    ctx.ellipse(0, r * 0.65, r * 0.85, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fill();

    if (enemy.status.slowTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (enemy.status.burnTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 5 + Math.sin(t * 14) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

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

    const bodyFill = enemy.hitFlash > 0.25 ? '#ffffff' : elemMeta.dark;
    const strokeColor = enemy.hitFlash > 0.25 ? '#ffffff' : elemMeta.color;

    ctx.save();
    const bob = Math.sin(t * 4.5 + enemy.spawnX) * 2.2;
    ctx.translate(0, bob);

    if (tpl.isBoss) {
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

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = elemMeta.glow;
      ctx.fill();
    } else if (tpl.shape === 'wisp' || tpl.shape === 'wraith' || tpl.shape === 'fiend') {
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

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = elemMeta.glow;
      ctx.fill();
    }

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
    const bw = tpl.isBoss ? 86 : Math.max(36, r * 2);
    const bh = tpl.isBoss ? 7 : 4.5;
    const barY = -r - (tpl.isBoss ? 28 : 16);
    ctx.fillStyle = 'rgba(9, 13, 20, 0.88)';
    ctx.fillRect(-bw / 2 - 1, barY - 1, bw + 2, bh + 2);
    const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
    ctx.fillStyle = tpl.isBoss ? elemMeta.color : '#ef4444';
    ctx.fillRect(-bw / 2, barY, bw * hpRatio, bh);

    // Weakness + Multi-Element Armor badges (Ring 2+) + Single Perk Icon above EVERY enemy!
    const armored = getArmoredElements(enemy.elementArmor);
    const badgeY = barY - 13;
    if (enemy.weakness || armored.length > 0) {
      const armorPipWidth = armored.length > 0 ? 10 + armored.length * 10 : 0;
      const weakWidth = enemy.weakness ? 46 : 0;
      const totalW = weakWidth + armorPipWidth + 6;
      const startX = -totalW / 2 - 11;

      ctx.save();
      ctx.fillStyle = 'rgba(11, 16, 26, 0.9)';
      ctx.strokeStyle = enemy.weakness ? ELEMENTS[enemy.weakness].color : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, startX, badgeY - 8, totalW, 16, 8);
      ctx.fill();
      ctx.stroke();

      let curX = startX + 9;
      if (enemy.weakness) {
        const weakMeta = ELEMENTS[enemy.weakness];
        this.drawMiniElementIcon(ctx, curX, badgeY, enemy.weakness, 4.3);
        ctx.font = '700 8.5px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = weakMeta.core;
        ctx.fillText(weakMeta.shortLabel, curX + 7, badgeY + 0.5);
        curX += 38;
      }

      if (armored.length > 0) {
        ctx.beginPath();
        ctx.moveTo(curX - 3, badgeY - 5);
        ctx.lineTo(curX - 3, badgeY + 5);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        curX += 5;
        for (const a of armored) {
          const am = ELEMENTS[a.element];
          ctx.beginPath();
          ctx.arc(curX, badgeY, a.heavy ? 4 : 3.2, 0, Math.PI * 2);
          ctx.fillStyle = am.dark;
          ctx.fill();
          ctx.strokeStyle = am.color;
          ctx.lineWidth = a.heavy ? 1.8 : 1.1;
          ctx.stroke();
          curX += 10;
        }
      }
      ctx.restore();

      // Place Perk Icon cleanly to the right of the weakness pill
      this.drawPerkBadge(ctx, startX + totalW + 12, badgeY, enemy.perkType, tpl.isBoss ? 10 : 8.5);
    } else {
      // Neutral Ring 1 enemy: clean centered Perk Icon above HP bar!
      this.drawPerkBadge(ctx, 0, badgeY - 1, enemy.perkType, tpl.isBoss ? 10 : 8.5);
    }

    ctx.restore();
  }

  private drawPlayerAndFloatingWeapons(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const p = engine.player;
    const armor = engine.getEquippedArmorDef();
    const cloakColor = armor?.accentColor ?? '#94a3b8';

    ctx.save();
    ctx.translate(p.x, p.y);

    ctx.beginPath();
    ctx.ellipse(0, p.radius * 0.75, p.radius * 0.92, p.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();

    if (p.inSanctuary) {
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 9 + Math.sin(engine.time * 5) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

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

    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.58, 0, Math.PI * 2);
    ctx.fillStyle = cloakColor;
    ctx.fill();

    const fx = Math.cos(p.facing) * (p.radius * 0.42);
    const fy = Math.sin(p.facing) * (p.radius * 0.42);
    ctx.beginPath();
    ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();

    ctx.restore();
    ctx.restore();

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

    const glowR = 15 + tier * 3.5;
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
    grad.addColorStop(0, `${meta.color}66`);
    grad.addColorStop(1, `${meta.color}00`);
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 12 + tier * 1.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chargeRatio);
    ctx.strokeStyle = chargeRatio >= 0.95 ? meta.core : `${meta.color}aa`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.scale(scale, scale);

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

    if (element === 'arcane') {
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
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
        ctx.fillStyle = meta.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (proj.element === 'frost') {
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
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius * 1.15, 0, Math.PI * 2);
        ctx.fillStyle = meta.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(2, 0, proj.radius * 0.58, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
      } else {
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

      ctx.beginPath();
      ctx.moveTo(arc.points[0].x, arc.points[0].y);
      for (let i = 1; i < arc.points.length; i++) {
        ctx.lineTo(arc.points[i].x, arc.points[i].y);
      }
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = arc.width * 2.8;
      ctx.stroke();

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

      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      grad.addColorStop(0, `${drop.color}88`);
      grad.addColorStop(1, `${drop.color}00`);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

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

      ctx.font = '700 10px system-ui, -apple-system, sans-serif';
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
      ctx.font = `${ft.bold ? '700' : '600'} ${Math.round(13 * ft.scale)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private drawBiomeAtmosphere(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const sector = getSectorAt(engine.player.x, engine.player.y);
    const t = engine.time;
    const count = 24;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const seed = i * 97.31;
      let vx = 12;
      let vy = -14;
      let color = 'rgba(167, 243, 208, 0.25)';
      let radius = 2.0;

      if (sector.theme === 'sanctuary') {
        vx = Math.sin(t + seed) * 8;
        vy = -24;
        color = 'rgba(52, 211, 153, 0.34)';
        radius = 2.4;
      } else if (sector.theme === 'meadow') {
        vx = Math.sin(t * 0.7 + seed) * 14;
        vy = Math.cos(t * 0.5 + seed) * 10;
        color = 'rgba(253, 230, 138, 0.28)';
        radius = 2.1;
      } else if (sector.theme === 'storm') {
        vx = 52;
        vy = 14;
        color = 'rgba(125, 211, 252, 0.3)';
        radius = 1.8;
      } else if (sector.theme === 'frost') {
        vx = -22 + Math.sin(t + seed) * 10;
        vy = 34;
        color = 'rgba(224, 242, 254, 0.34)';
        radius = 2.2;
      } else {
        // ash, cinder, obsidian
        vx = Math.sin(t * 1.4 + seed) * 18;
        vy = -34;
        color = sector.theme === 'obsidian' ? 'rgba(248, 113, 113, 0.34)' : 'rgba(251, 146, 60, 0.36)';
        radius = 2.3;
      }

      const rawX = ((seed * 37 + t * vx - engine.cameraX * 0.22) % this.width + this.width) % this.width;
      const rawY = ((seed * 53 + t * vy - engine.cameraY * 0.22) % this.height + this.height) % this.height;
      const twinkle = 0.55 + 0.45 * Math.sin(t * 2.5 + seed);

      ctx.globalAlpha = twinkle;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(rawX, rawY, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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

      ctx.font = '700 10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = defeated ? '#cbd5e1' : meta.core;
      ctx.fillText(tpl.name.split(' ')[0], 0, 21);
      ctx.font = '600 9px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${dist}m`, 0, 32);

      ctx.restore();
    }
  }

  private drawMinimap(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const size = this.width < 640 ? 114 : 148;
    const cx = this.width - size / 2 - 16;
    const cy = 62 + size / 2;
    const radius = size / 2;
    const scale = (radius - 6) / WORLD_RADIUS;

    ctx.save();
    ctx.translate(cx, cy);

    // Circular frame
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9, 13, 20, 0.88)';
    ctx.fill();

    // Paint colored sector wedges onto the minimap!
    for (let ring = 3; ring >= 1; ring--) {
      for (const s of SECTORS) {
        if (s.ring !== ring) continue;
        ctx.beginPath();
        if (s.endAngleDeg - s.startAngleDeg >= 360) {
          ctx.arc(0, 0, s.outerRadius * scale, 0, Math.PI * 2);
        } else {
          ctx.arc(0, 0, s.outerRadius * scale, s.startAngleDeg * DEG, s.endAngleDeg * DEG, false);
          ctx.arc(0, 0, s.innerRadius * scale, s.endAngleDeg * DEG, s.startAngleDeg * DEG, true);
          ctx.closePath();
        }
        ctx.fillStyle = s.ring === 1 ? 'rgba(148, 163, 184, 0.14)' : `${s.accentColor}26`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.2)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    // Draw solid sector walls on the minimap with clear gaps at every gateway!
    ctx.lineCap = 'round';
    for (const w of engine.walls.arcWalls) {
      ctx.beginPath();
      ctx.arc(0, 0, w.radius * scale, w.startAngle, w.endAngle);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 2.1;
      ctx.stroke();
    }
    for (const rw of engine.walls.radialWalls) {
      ctx.beginPath();
      ctx.moveTo(rw.x1 * scale, rw.y1 * scale);
      ctx.lineTo(rw.x2 * scale, rw.y2 * scale);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 2.1;
      ctx.stroke();
    }

    // Sanctuaries
    for (const s of SANCTUARIES) {
      ctx.beginPath();
      ctx.arc(s.x * scale, s.y * scale, Math.max(3, s.radius * scale), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.65)';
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
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Outer minimap rim
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }

  private drawWalls(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const { arcWalls, radialWalls, gates } = engine.walls;

    // 1. Glowing stone threshold mats at every Gateway Entryway
    for (const g of gates) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.fillStyle = `${g.accentColor}1e`;
      this.roundRect(ctx, -28, -g.width / 2, 56, g.width, 10);
      ctx.fill();
      ctx.strokeStyle = `${g.accentColor}66`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Solid Arc Fortress Walls separating rings
    ctx.save();
    ctx.lineCap = 'round';
    for (const w of arcWalls) {
      // Soft drop shadow
      ctx.beginPath();
      ctx.arc(5, 8, w.radius, w.startAngle, w.endAngle);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = w.thickness + 8;
      ctx.stroke();

      // Main heavy stone masonry base
      ctx.beginPath();
      ctx.arc(0, 0, w.radius, w.startAngle, w.endAngle);
      ctx.strokeStyle = '#1b2535';
      ctx.lineWidth = w.thickness;
      ctx.stroke();

      // Raised bevel stone cap
      ctx.beginPath();
      ctx.arc(0, 0, w.radius, w.startAngle, w.endAngle);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = w.thickness - 8;
      ctx.stroke();

      // Carved glowing rune channel along wall crest
      ctx.beginPath();
      ctx.arc(0, 0, w.radius, w.startAngle, w.endAngle);
      ctx.strokeStyle = `${w.accentColor}88`;
      ctx.lineWidth = 3;
      ctx.setLineDash([18, 16]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Solid Radial Fortress Walls separating sectors
    for (const rw of radialWalls) {
      ctx.beginPath();
      ctx.moveTo(rw.x1 + 5, rw.y1 + 8);
      ctx.lineTo(rw.x2 + 5, rw.y2 + 8);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = rw.thickness + 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rw.x1, rw.y1);
      ctx.lineTo(rw.x2, rw.y2);
      ctx.strokeStyle = '#1b2535';
      ctx.lineWidth = rw.thickness;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rw.x1, rw.y1);
      ctx.lineTo(rw.x2, rw.y2);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = rw.thickness - 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rw.x1, rw.y1);
      ctx.lineTo(rw.x2, rw.y2);
      ctx.strokeStyle = `${rw.accentColor}99`;
      ctx.lineWidth = 3;
      ctx.setLineDash([18, 16]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  private drawPerkBadge(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    perk: PerkType,
    radius: number,
  ): void {
    const meta = PERK_META[perk];
    ctx.save();
    ctx.translate(x, y);

    // Circular crisp badge container
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9, 13, 20, 0.92)';
    ctx.fill();
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const s = radius * 0.56;
    ctx.fillStyle = meta.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.8;

    if (perk === 'life') {
      // Crisp Heart / Vitality icon
      ctx.beginPath();
      ctx.moveTo(0, s * 0.9);
      ctx.bezierCurveTo(-s * 1.15, s * 0.15, -s * 1.1, -s * 0.9, 0, -s * 0.28);
      ctx.bezierCurveTo(s * 1.1, -s * 0.9, s * 1.15, s * 0.15, 0, s * 0.9);
      ctx.closePath();
      ctx.fill();
    } else if (perk === 'power') {
      // Crisp 4-point Arcane Power Star
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 - Math.PI / 2;
        const rad = i % 2 === 0 ? s * 1.1 : s * 0.42;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (perk === 'regen') {
      // Crisp Healing Droplet icon
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.1);
      ctx.quadraticCurveTo(s * 0.95, s * 0.1, 0, s * 0.95);
      ctx.quadraticCurveTo(-s * 0.95, s * 0.1, 0, -s * 1.1);
      ctx.closePath();
      ctx.fill();
    } else {
      // Crisp Armor Shield icon
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.0);
      ctx.lineTo(s * 0.85, -s * 0.55);
      ctx.lineTo(s * 0.72, s * 0.3);
      ctx.lineTo(0, s * 1.0);
      ctx.lineTo(-s * 0.72, s * 0.3);
      ctx.lineTo(-s * 0.85, -s * 0.55);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private drawDebugOverlay(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    ctx.save();
    // Draw aggro ranges for nearby enemies
    for (const e of engine.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - engine.player.x, e.y - engine.player.y) > 900) continue;
      const tpl = ENEMIES[e.templateId];
      ctx.beginPath();
      ctx.arc(e.x, e.y, tpl.aggroRange, 0, Math.PI * 2);
      ctx.strokeStyle = e.aggro ? 'rgba(248, 113, 113, 0.35)' : 'rgba(250, 204, 21, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Highlight solid wall collision centerlines in neon green
    for (const w of engine.walls.arcWalls) {
      ctx.beginPath();
      ctx.arc(0, 0, w.radius, w.startAngle, w.endAngle);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (const rw of engine.walls.radialWalls) {
      ctx.beginPath();
      ctx.moveTo(rw.x1, rw.y1);
      ctx.lineTo(rw.x2, rw.y2);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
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
