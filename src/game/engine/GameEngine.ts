import { ELEMENTS, getElementDamageMultiplier, PERK_META } from '../data/elements';
import { ARMORS, WEAPONS } from '../data/gear';
import {
  BOSS_SPAWNS,
  BREAKABLES,
  ENEMIES,
  generateWorldProps,
  generateWorldWalls,
  getSectorAt,
  isNearWall,
  RING_RADII,
  SANCTUARIES,
  WORLD_RADIUS,
  type WorldWallsData,
} from '../data/world';
import type {
  ArmorDefinition,
  BreakableEntity,
  DebugConfig,
  ElementType,
  EnemyEntity,
  FloatingText,
  FloatingWeaponRuntime,
  HudSnapshot,
  LightningArcEffect,
  LootDrop,
  OwnedArmor,
  OwnedWeapon,
  Particle,
  PerkType,
  PlayerState,
  Projectile,
  RingEffect,
  SaveData,
  ToastNotification,
  WeaponDefinition,
  WorldProp,
} from '../types';
import { AudioManager } from './AudioManager';

const SAVE_KEY = 'arcane_ascension_save_v2';
const MAX_COPIES_PER_WEAPON = 3;

function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let uidCounter = 1;
function makeUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export class GameEngine {
  public player: PlayerState;
  public walls: WorldWallsData;
  public props: WorldProp[] = [];
  public breakables: BreakableEntity[] = [];
  public enemies: EnemyEntity[] = [];
  public projectiles: Projectile[] = [];
  public lightningArcs: LightningArcEffect[] = [];
  public rings: RingEffect[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public lootDrops: LootDrop[] = [];
  public floatingWeapons: FloatingWeaponRuntime[] = [];
  public toasts: ToastNotification[] = [];

  public debug: DebugConfig = {
    difficultyMult: 1.0,
    objectToughnessMult: 1.0,
    perkGainMult: 1.0,
    godMode: false,
    showDebugOverlay: false,
    moveSpeed: 235,
  };

  public time = 0;
  public cameraX = 0;
  public cameraY = 0;
  public screenShake = 0;
  public paused = false;
  public fps = 60;

  // Input state
  public inputX = 0;
  public inputY = 0;
  public joystickActive = false;
  public joystickOriginX = 0;
  public joystickOriginY = 0;
  public joystickCurrentX = 0;
  public joystickCurrentY = 0;

  public readonly audio = new AudioManager();

  private saveTimer = 0;
  private onToastCallback?: (toast: ToastNotification) => void;

  constructor() {
    this.player = this.createInitialPlayer();
    this.loadSave();
    this.initFloatingWeapons();
    this.walls = generateWorldWalls();
    this.props = generateWorldProps(this.walls);
    this.populateWorld();
    this.applyDifficultyScaling();
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;
  }

  public setToastListener(cb: (toast: ToastNotification) => void): void {
    this.onToastCallback = cb;
  }

  private createInitialPlayer(): PlayerState {
    const starterWeapon: OwnedWeapon = {
      uid: 'starter_arcane_t1',
      defId: 'arcane_t1',
      acquiredAt: Date.now(),
    };
    const starterArmor: OwnedArmor = {
      uid: 'starter_apprentice_robe',
      defId: 'armor_apprentice',
      acquiredAt: Date.now(),
    };

    return {
      x: 0,
      y: 44,
      vx: 0,
      vy: 0,
      facing: 0,
      radius: 17,
      hp: 120,
      baseMaxHp: 100,
      basePower: 10,
      baseRegen: 0,
      baseArmor: 0,
      moveSpeed: 235,
      unlockedSlots: 1,
      equippedWeaponUids: [starterWeapon.uid, null, null, null],
      equippedArmorUid: starterArmor.uid,
      weapons: [starterWeapon],
      armors: [starterArmor],
      defeatedBossIds: [],
      hitFlash: 0,
      inSanctuary: true,
      sanctuaryName: 'Sanctuary Heart',
      kills: 0,
      objectsBroken: 0,
    };
  }

  private initFloatingWeapons(): void {
    this.floatingWeapons = [];
    for (let i = 0; i < 4; i++) {
      this.floatingWeapons.push({
        slotIndex: i,
        x: this.player.x,
        y: this.player.y,
        cooldownTimer: 0.15 * i,
        maxCooldown: 0.8,
        recoil: 0,
        angle: (Math.PI * 2 * i) / 4,
      });
    }
  }

  public getEquippedArmorDef(): ArmorDefinition | null {
    if (!this.player.equippedArmorUid) return null;
    const owned = this.player.armors.find((a) => a.uid === this.player.equippedArmorUid);
    return owned ? ARMORS[owned.defId] ?? null : null;
  }

  public getEquippedWeaponDef(slotIndex: number): WeaponDefinition | null {
    const uid = this.player.equippedWeaponUids[slotIndex];
    if (!uid) return null;
    const owned = this.player.weapons.find((w) => w.uid === uid);
    return owned ? WEAPONS[owned.defId] ?? null : null;
  }

  public getMaxHp(): number {
    const armor = this.getEquippedArmorDef();
    return Math.round(this.player.baseMaxHp + (armor?.bonusHp ?? 0));
  }

  public getTotalPower(): number {
    const armor = this.getEquippedArmorDef();
    return this.player.basePower + (armor?.bonusPower ?? 0);
  }

  public getTotalArmor(): number {
    const armor = this.getEquippedArmorDef();
    return this.player.baseArmor + (armor?.bonusArmor ?? 0);
  }

  public getArmorDamageReduction(): number {
    const arm = Math.max(0, this.getTotalArmor());
    // Smooth diminishing returns: 30 arm = 25% DR, 90 arm = 50% DR, 180 arm = 67% DR
    return arm / (arm + 90);
  }

  public getRegenPerSec(): number {
    const maxHp = this.getMaxHp();
    const armor = this.getEquippedArmorDef();
    if (this.player.inSanctuary) {
      return maxHp * 0.24 + 12 + this.player.baseRegen * 2;
    }
    const pct = 0.012 + (armor?.bonusRegenPct ?? 0) / 100;
    return maxHp * pct + this.player.baseRegen;
  }

  private isInsideAnySanctuary(x: number, y: number, pad = 0): boolean {
    for (const s of SANCTUARIES) {
      if (Math.hypot(x - s.x, y - s.y) < s.radius + pad) return true;
    }
    return false;
  }

  private isNearBossArena(x: number, y: number, pad = 200): boolean {
    for (const b of BOSS_SPAWNS) {
      if (Math.hypot(x - b.x, y - b.y) < pad) return true;
    }
    return false;
  }

  private isNearSolidProp(x: number, y: number, pad = 28): boolean {
    for (const prop of this.props) {
      if (!prop.solid) continue;
      if (Math.hypot(x - prop.x, y - prop.y) < prop.radius + pad) return true;
    }
    return false;
  }

  private populateWorld(): void {
    this.breakables = [];
    this.enemies = [];
    const rand = createSeededRandom(42077);

    // Beginner ring of all 4 perk objects right outside Sanctuary Heart so players can immediately pick their stats!
    const starterPool = ['arcane_crystal', 'vitality_monolith', 'regen_urn', 'ward_stone'];
    const starterRingCount = 16;
    for (let i = 0; i < starterRingCount; i++) {
      const angle = (Math.PI * 2 * i) / starterRingCount + (rand() - 0.5) * 0.1;
      const dist = 325 + rand() * 145;
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      if (this.isNearSolidProp(x, y, 24) || isNearWall(x, y, 42, this.walls)) continue;
      const tplId = starterPool[i % starterPool.length];
      this.spawnBreakable(tplId, x, y, rand() * Math.PI * 2);
    }

    // Breakables across expanded Ring 1 (neutral), Ring 2 (3 walled lands), Ring 3 (4 walled lands)
    const ringBreakableCounts: Array<{ minR: number; maxR: number; count: number }> = [
      { minR: 480, maxR: RING_RADII[1] - 75, count: 44 },
      { minR: RING_RADII[1] + 75, maxR: RING_RADII[2] - 75, count: 72 },
      { minR: RING_RADII[2] + 85, maxR: WORLD_RADIUS - 140, count: 88 },
    ];

    for (const band of ringBreakableCounts) {
      let placed = 0;
      let attempts = 0;
      while (placed < band.count && attempts < band.count * 12) {
        attempts += 1;
        const angle = rand() * Math.PI * 2;
        const dist = band.minR + rand() * (band.maxR - band.minR);
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist;
        if (this.isInsideAnySanctuary(x, y, 48)) continue;
        if (this.isNearBossArena(x, y, 165)) continue;
        if (this.isNearSolidProp(x, y, 30)) continue;
        if (isNearWall(x, y, 48, this.walls)) continue;
        if (this.breakables.some((b) => Math.hypot(b.x - x, b.y - y) < 70)) continue;

        const sector = getSectorAt(x, y);
        const pool = this.getBreakablePoolForSector(sector.id);
        const tplId = pool[placed % pool.length];
        this.spawnBreakable(tplId, x, y, rand() * Math.PI * 2);
        placed += 1;
      }
    }

    // Enemies across Ring 1, Ring 2, Ring 3
    const ringEnemyCounts: Array<{ minR: number; maxR: number; count: number }> = [
      { minR: 520, maxR: RING_RADII[1] - 90, count: 20 },
      { minR: RING_RADII[1] + 95, maxR: RING_RADII[2] - 95, count: 38 },
      { minR: RING_RADII[2] + 110, maxR: WORLD_RADIUS - 165, count: 52 },
    ];

    for (const band of ringEnemyCounts) {
      let placed = 0;
      let attempts = 0;
      while (placed < band.count && attempts < band.count * 14) {
        attempts += 1;
        const angle = rand() * Math.PI * 2;
        const dist = band.minR + rand() * (band.maxR - band.minR);
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist;
        if (this.isInsideAnySanctuary(x, y, 110)) continue;
        if (this.isNearBossArena(x, y, 220)) continue;
        if (this.isNearSolidProp(x, y, 36)) continue;
        if (isNearWall(x, y, 56, this.walls)) continue;
        if (this.enemies.some((e) => Math.hypot(e.x - x, e.y - y) < 130)) continue;

        const sector = getSectorAt(x, y);
        const pool = this.getEnemyPoolForSector(sector.id);
        const tplId = pool[Math.floor(rand() * pool.length)];
        this.spawnEnemy(tplId, x, y);
        placed += 1;
      }
    }

    // Spawn Bosses
    for (const bossCfg of BOSS_SPAWNS) {
      this.spawnEnemy(bossCfg.templateId, bossCfg.x, bossCfg.y);
    }
  }

  private getBreakablePoolForSector(sectorId: string): string[] {
    // Every land offers all 4 perks (Power, Life, Regen, Armor) with biome weighting
    switch (sectorId) {
      case 'ring1_meadow':
        return ['arcane_crystal', 'vitality_monolith', 'regen_urn', 'ward_stone'];
      case 'ring2_stormglass':
        return ['storm_quartz', 'aether_obelisk', 'cryo_pillar', 'ashen_urn'];
      case 'ring2_frostveil':
        return ['cryo_pillar', 'ashen_urn', 'storm_quartz', 'aether_obelisk'];
      case 'ring2_ashen':
        return ['ashen_urn', 'storm_quartz', 'aether_obelisk', 'cryo_pillar'];
      case 'ring3_tempest':
        return ['tempest_crystal', 'magma_relic', 'glacier_heart', 'solar_core'];
      case 'ring3_permafrost':
        return ['glacier_heart', 'solar_core', 'tempest_crystal', 'magma_relic'];
      case 'ring3_cinder':
        return ['magma_relic', 'solar_core', 'tempest_crystal', 'glacier_heart'];
      case 'ring3_obsidian':
      default:
        return ['solar_core', 'magma_relic', 'tempest_crystal', 'glacier_heart'];
    }
  }

  private getEnemyPoolForSector(sectorId: string): string[] {
    switch (sectorId) {
      case 'ring1_meadow':
        return ['glimmer_wisp', 'stone_sentinel'];
      case 'ring2_stormglass':
        return ['arc_stalker', 'voltaic_golem'];
      case 'ring2_frostveil':
        return ['rime_wraith', 'voltaic_golem'];
      case 'ring2_ashen':
        return ['frostbound_knight', 'rime_wraith'];
      case 'ring3_tempest':
        return ['tempest_archon', 'voltaic_golem'];
      case 'ring3_permafrost':
        return ['permafrost_warden', 'rime_wraith'];
      case 'ring3_cinder':
        return ['cinder_fiend', 'frostbound_knight'];
      case 'ring3_obsidian':
      default:
        return ['obsidian_archon', 'cinder_fiend'];
    }
  }

  private spawnBreakable(templateId: string, x: number, y: number, rotation: number): void {
    const tpl = BREAKABLES[templateId];
    if (!tpl) return;
    const sector = getSectorAt(x, y);
    const weakness = sector.ring >= 2 ? tpl.weakness ?? sector.weakness : undefined;
    const elementArmor = sector.ring >= 2 ? tpl.elementArmor ?? sector.elementArmor : undefined;

    const scaledMaxHp = Math.max(
      1,
      Math.round(tpl.maxHp * this.debug.difficultyMult * this.debug.objectToughnessMult),
    );

    this.breakables.push({
      id: makeUid('brk'),
      templateId,
      x,
      y,
      hp: scaledMaxHp,
      baseMaxHp: tpl.maxHp,
      maxHp: scaledMaxHp,
      radius: tpl.radius,
      rotation,
      hitFlash: 0,
      respawnTimer: 0,
      spawnAnchorX: x,
      spawnAnchorY: y,
      perkType: tpl.perkType,
      perkAmount: tpl.perkAmount,
      weakness,
      elementArmor,
    });
  }

  private spawnEnemy(templateId: string, x: number, y: number): void {
    const tpl = ENEMIES[templateId];
    if (!tpl) return;
    const sector = getSectorAt(x, y);

    const buff = !tpl.isBoss && sector.ring >= 2 ? sector.buff : undefined;
    const baseMaxHp = Math.round(tpl.maxHp * (buff?.hpMult ?? 1));
    const baseDamage = Math.round(tpl.damage * (buff?.damageMult ?? 1));
    const moveSpeed = tpl.moveSpeed * (buff?.speedMult ?? 1);
    const attackCooldown = tpl.attackCooldown / (buff?.attackRateMult ?? 1);

    const weakness = tpl.isBoss
      ? tpl.weakness
      : sector.ring >= 2
        ? tpl.weakness ?? sector.weakness
        : undefined;
    const elementArmor = tpl.isBoss
      ? tpl.elementArmor
      : sector.ring >= 2
        ? tpl.elementArmor ?? sector.elementArmor
        : undefined;

    const scaledHp = Math.max(1, Math.round(baseMaxHp * this.debug.difficultyMult));
    const scaledDmg = Math.max(1, Math.round(baseDamage * this.debug.difficultyMult));

    this.enemies.push({
      id: makeUid('enm'),
      templateId,
      sectorId: sector.id,
      x,
      y,
      spawnX: x,
      spawnY: y,
      vx: 0,
      vy: 0,
      hp: scaledHp,
      baseMaxHp,
      maxHp: scaledHp,
      baseDamage,
      damage: scaledDmg,
      moveSpeed,
      attackCooldown,
      radius: tpl.radius,
      perkType: tpl.perkType,
      perkAmount: tpl.perkAmount,
      weakness,
      elementArmor,
      buffLabel: buff?.label,
      attackTimer: 0.6 + Math.random() * 0.6,
      specialTimer: 3.4,
      hitFlash: 0,
      facing: 0,
      aggro: false,
      dead: false,
      respawnTimer: 0,
      status: {
        slowTimer: 0,
        slowFactor: 0,
        freezeTimer: 0,
        frostbiteDps: 0,
        burnTimer: 0,
        burnDps: 0,
        burnSpreadRadius: 0,
        burnSpreadTick: 0,
      },
    });
  }

  // === Real-time Difficulty & Debugger Scaling ===
  public applyDifficultyScaling(): void {
    const diff = this.debug.difficultyMult;
    const objMult = this.debug.objectToughnessMult;

    for (const brk of this.breakables) {
      const ratio = brk.maxHp > 0 ? brk.hp / brk.maxHp : 1;
      brk.maxHp = Math.max(1, Math.round(brk.baseMaxHp * diff * objMult));
      if (brk.respawnTimer <= 0) {
        brk.hp = Math.max(1, Math.min(brk.maxHp, Math.round(brk.maxHp * ratio)));
      }
    }

    for (const enemy of this.enemies) {
      const ratio = enemy.maxHp > 0 ? enemy.hp / enemy.maxHp : 1;
      enemy.maxHp = Math.max(1, Math.round(enemy.baseMaxHp * diff));
      enemy.damage = Math.max(1, Math.round(enemy.baseDamage * diff));
      if (!enemy.dead) {
        enemy.hp = Math.max(1, Math.min(enemy.maxHp, Math.round(enemy.maxHp * ratio)));
      }
    }
  }

  public setDifficulty(mult: number): void {
    this.debug.difficultyMult = Math.max(0.2, Math.min(5, Math.round(mult * 20) / 20));
    this.applyDifficultyScaling();
    this.saveGame();
  }

  public setObjectToughness(mult: number): void {
    this.debug.objectToughnessMult = Math.max(0.2, Math.min(6, Math.round(mult * 20) / 20));
    this.applyDifficultyScaling();
    this.saveGame();
  }

  public setPerkGainMult(mult: number): void {
    this.debug.perkGainMult = Math.max(0.25, Math.min(10, Math.round(mult * 4) / 4));
    this.saveGame();
  }

  public setMoveSpeed(speed: number): void {
    this.debug.moveSpeed = Math.max(140, Math.min(550, Math.round(speed)));
    this.player.moveSpeed = this.debug.moveSpeed;
  }

  public setGodMode(enabled: boolean): void {
    this.debug.godMode = enabled;
    if (enabled) this.player.hp = this.getMaxHp();
  }

  public setDebugOverlay(enabled: boolean): void {
    this.debug.showDebugOverlay = enabled;
  }

  public debugGrantStat(perkType: PerkType, amount: number): void {
    this.grantSinglePerk(perkType, amount, this.player.x, this.player.y - 16, 1.15, true);
    this.saveGame();
  }

  public debugFullHeal(): void {
    this.player.hp = this.getMaxHp();
    this.spawnFloatingText(this.player.x, this.player.y - 24, 'FULL HEAL', '#34d399', 1.1, true);
  }

  public debugUnlockAllSlots(): void {
    this.player.unlockedSlots = 4;
    this.pushToast('Debug: All 4 Slots Unlocked', 'Equip any weapon combination in your Bag (B).', '#38bdf8');
    this.saveGame();
  }

  public debugGrantAllGear(): void {
    let addedWeapons = 0;
    let addedArmors = 0;
    for (const defId of Object.keys(WEAPONS)) {
      if (!this.player.weapons.some((w) => w.defId === defId)) {
        this.player.weapons.push({
          uid: makeUid('wpn'),
          defId,
          acquiredAt: Date.now(),
          isNew: true,
        });
        addedWeapons += 1;
      }
    }
    for (const defId of Object.keys(ARMORS)) {
      if (!this.player.armors.some((a) => a.defId === defId)) {
        this.player.armors.push({
          uid: makeUid('arm'),
          defId,
          acquiredAt: Date.now(),
          isNew: true,
        });
        addedArmors += 1;
      }
    }
    this.audio.playBossUnlock();
    this.pushToast(
      'Debug: Full Arsenal Granted',
      `Added ${addedWeapons} weapons & ${addedArmors} armors to your Bag (B).`,
      '#f59e0b',
    );
    this.saveGame();
  }

  public debugTeleport(x: number, y: number, label?: string): void {
    this.player.x = x;
    this.player.y = y;
    this.resolveWallCollision(this.player);
    this.resolveSolidPropCollision(this.player);
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;
    for (const e of this.enemies) {
      e.aggro = false;
      e.telegraph = undefined;
    }
    this.projectiles = [];
    if (label) {
      this.pushToast(`Warped to ${label}`, `(${Math.round(this.player.x)}, ${Math.round(this.player.y)})`, '#38bdf8');
    }
  }

  public debugRespawnAll(): void {
    for (const brk of this.breakables) {
      brk.respawnTimer = 0;
      brk.hp = brk.maxHp;
    }
    for (const enemy of this.enemies) {
      enemy.dead = false;
      enemy.respawnTimer = 0;
      enemy.hp = enemy.maxHp;
      enemy.x = enemy.spawnX;
      enemy.y = enemy.spawnY;
      enemy.aggro = false;
      enemy.telegraph = undefined;
    }
    this.pushToast('World Respawned', 'All bosses, enemies, and objects have refreshed.', '#34d399');
  }

  public update(rawDt: number): void {
    if (rawDt > 0.001) {
      const instFps = Math.min(144, 1 / rawDt);
      this.fps = this.fps * 0.9 + instFps * 0.1;
    }
    if (this.paused) return;
    const dt = Math.min(rawDt, 0.05);
    this.time += dt;

    this.updatePlayer(dt);
    this.updateFloatingWeapons(dt);
    this.updateBreakables(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateLootDrops(dt);
    this.updateEffects(dt);

    const camLerp = 1 - Math.exp(-8.5 * dt);
    this.cameraX += (this.player.x - this.cameraX) * camLerp;
    this.cameraY += (this.player.y - this.cameraY) * camLerp;
    this.screenShake = Math.max(0, this.screenShake - dt * 26);

    this.saveTimer += dt;
    if (this.saveTimer >= 5) {
      this.saveTimer = 0;
      this.saveGame();
    }
  }

  private resolveSolidPropCollision(entity: { x: number; y: number; radius: number }): void {
    for (const prop of this.props) {
      if (!prop.solid) continue;
      const dx = entity.x - prop.x;
      const dy = entity.y - prop.y;
      const d = Math.hypot(dx, dy);
      const minD = entity.radius + prop.radius;
      if (d > 0.001 && d < minD) {
        const push = minD - d;
        entity.x += (dx / d) * push;
        entity.y += (dy / d) * push;
      }
    }
  }

  private resolveWallCollision(entity: { x: number; y: number; radius: number }): void {
    // 1. Circular Arc Walls + rounded gateway endcaps
    for (const wall of this.walls.arcWalls) {
      const halfThick = wall.thickness / 2;
      const r = Math.hypot(entity.x, entity.y);
      const minDist = halfThick + entity.radius;

      if (Math.abs(r - wall.radius) < minDist + 24) {
        let ang = Math.atan2(entity.y, entity.x);
        if (ang < 0) ang += Math.PI * 2;
        let testAng = ang;
        if (testAng < wall.startAngle) testAng += Math.PI * 2;

        if (testAng >= wall.startAngle && testAng <= wall.endAngle) {
          if (Math.abs(r - wall.radius) < minDist && r > 0.001) {
            const targetR = r >= wall.radius ? wall.radius + minDist : wall.radius - minDist;
            entity.x = (entity.x / r) * targetR;
            entity.y = (entity.y / r) * targetR;
          }
        } else {
          // Smooth rounded gateway endpoint caps so player slides effortlessly into doors
          const cap1x = Math.cos(wall.startAngle) * wall.radius;
          const cap1y = Math.sin(wall.startAngle) * wall.radius;
          const d1 = Math.hypot(entity.x - cap1x, entity.y - cap1y);
          if (d1 > 0.001 && d1 < minDist) {
            const push = minDist - d1;
            entity.x += ((entity.x - cap1x) / d1) * push;
            entity.y += ((entity.y - cap1y) / d1) * push;
          }

          const cap2x = Math.cos(wall.endAngle) * wall.radius;
          const cap2y = Math.sin(wall.endAngle) * wall.radius;
          const d2 = Math.hypot(entity.x - cap2x, entity.y - cap2y);
          if (d2 > 0.001 && d2 < minDist) {
            const push = minDist - d2;
            entity.x += ((entity.x - cap2x) / d2) * push;
            entity.y += ((entity.y - cap2y) / d2) * push;
          }
        }
      }
    }

    // 2. Radial Straight Wall Segments (capsule collision)
    for (const rw of this.walls.radialWalls) {
      const vx = rw.x2 - rw.x1;
      const vy = rw.y2 - rw.y1;
      const lenSq = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((entity.x - rw.x1) * vx + (entity.y - rw.y1) * vy) / lenSq));
      const px = rw.x1 + vx * t;
      const py = rw.y1 + vy * t;
      const dx = entity.x - px;
      const dy = entity.y - py;
      const d = Math.hypot(dx, dy);
      const minDist = rw.thickness / 2 + entity.radius;
      if (d > 0.001 && d < minDist) {
        const push = minDist - d;
        entity.x += (dx / d) * push;
        entity.y += (dy / d) * push;
      }
    }
  }

  private hitsAnyWall(x: number, y: number, radius: number): boolean {
    const r = Math.hypot(x, y);
    let ang = Math.atan2(y, x);
    if (ang < 0) ang += Math.PI * 2;

    for (const wall of this.walls.arcWalls) {
      const minDist = wall.thickness / 2 + radius;
      if (Math.abs(r - wall.radius) < minDist) {
        let testAng = ang;
        if (testAng < wall.startAngle) testAng += Math.PI * 2;
        if (testAng >= wall.startAngle && testAng <= wall.endAngle) return true;
      }
    }

    for (const rw of this.walls.radialWalls) {
      const vx = rw.x2 - rw.x1;
      const vy = rw.y2 - rw.y1;
      const lenSq = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((x - rw.x1) * vx + (y - rw.y1) * vy) / lenSq));
      const px = rw.x1 + vx * t;
      const py = rw.y1 + vy * t;
      if (Math.hypot(x - px, y - py) < rw.thickness / 2 + radius) return true;
    }
    return false;
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.moveSpeed = this.debug.moveSpeed;
    const len = Math.hypot(this.inputX, this.inputY);
    const nx = len > 0.01 ? this.inputX / Math.max(1, len) : 0;
    const ny = len > 0.01 ? this.inputY / Math.max(1, len) : 0;

    p.vx = nx * p.moveSpeed;
    p.vy = ny * p.moveSpeed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (len > 0.08) {
      p.facing = Math.atan2(ny, nx);
    }

    const distFromCenter = Math.hypot(p.x, p.y);
    const maxDist = WORLD_RADIUS - p.radius - 18;
    if (distFromCenter > maxDist) {
      const scale = maxDist / distFromCenter;
      p.x *= scale;
      p.y *= scale;
    }

    for (const brk of this.breakables) {
      if (brk.respawnTimer > 0) continue;
      const dx = p.x - brk.x;
      const dy = p.y - brk.y;
      const d = Math.hypot(dx, dy);
      const minD = p.radius + brk.radius;
      if (d > 0.001 && d < minD) {
        const push = minD - d;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
      }
    }
    this.resolveSolidPropCollision(p);
    this.resolveWallCollision(p);

    let inside: string | null = null;
    for (const s of SANCTUARIES) {
      if (Math.hypot(p.x - s.x, p.y - s.y) <= s.radius) {
        inside = s.name;
        break;
      }
    }
    p.inSanctuary = inside !== null;
    p.sanctuaryName = inside;

    const maxHp = this.getMaxHp();
    if (p.hp < maxHp) {
      const regen = this.getRegenPerSec() * dt;
      p.hp = Math.min(maxHp, p.hp + regen);
      if (p.inSanctuary && Math.random() < dt * 7) {
        this.spawnParticle(
          p.x + (Math.random() - 0.5) * 28,
          p.y + (Math.random() - 0.5) * 24,
          0,
          -36 - Math.random() * 24,
          '#34d399',
          3.2,
          0.65,
          'diamond',
        );
      }
    } else if (p.hp > maxHp) {
      p.hp = maxHp;
    }

    p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
  }

  private updateFloatingWeapons(dt: number): void {
    const p = this.player;
    const activeSlots: number[] = [];
    for (let i = 0; i < p.unlockedSlots; i++) {
      if (this.getEquippedWeaponDef(i)) activeSlots.push(i);
    }

    const orbitRadius = 38;
    const orbitSpeed = 0.85;

    for (let idx = 0; idx < activeSlots.length; idx++) {
      const slotIdx = activeSlots[idx];
      const runtime = this.floatingWeapons[slotIdx];
      const def = this.getEquippedWeaponDef(slotIdx)!;
      runtime.maxCooldown = def.cooldown;

      const baseAngle = this.time * orbitSpeed + (Math.PI * 2 * idx) / activeSlots.length;
      const bob = Math.sin(this.time * 3.4 + idx * 1.7) * 3.5;
      const recoilOffset = runtime.recoil * 8;
      const targetX = p.x + Math.cos(baseAngle) * (orbitRadius - recoilOffset);
      const targetY = p.y + Math.sin(baseAngle) * (orbitRadius - recoilOffset) + bob;

      runtime.x += (targetX - runtime.x) * (1 - Math.exp(-16 * dt));
      runtime.y += (targetY - runtime.y) * (1 - Math.exp(-16 * dt));
      runtime.angle = baseAngle;
      runtime.recoil = Math.max(0, runtime.recoil - dt * 5);

      runtime.cooldownTimer -= dt;
      if (runtime.cooldownTimer <= 0) {
        const target = this.findBestTargetForWeapon(def);
        if (target) {
          this.fireWeapon(def, runtime, target);
          runtime.cooldownTimer = def.cooldown;
          runtime.recoil = 1;
        } else {
          runtime.cooldownTimer = 0.06;
        }
      }
    }
  }

  private hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const steps = 6;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.hitsAnyWall(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 2)) return false;
    }
    return true;
  }

  private findBestTargetForWeapon(
    def: WeaponDefinition,
  ): { kind: 'enemy'; entity: EnemyEntity } | { kind: 'breakable'; entity: BreakableEntity } | null {
    const p = this.player;
    let bestEnemy: EnemyEntity | null = null;
    let bestEnemyScore = Infinity;

    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y) - enemy.radius;
      if (dist > def.range) continue;
      if (!this.hasLineOfSight(p.x, p.y, enemy.x, enemy.y)) continue;

      let score = dist;
      if (enemy.weakness === def.element) score *= 0.7;
      if (enemy.aggro) score *= 0.82;
      if (score < bestEnemyScore) {
        bestEnemyScore = score;
        bestEnemy = enemy;
      }
    }

    if (bestEnemy) {
      return { kind: 'enemy', entity: bestEnemy };
    }

    let bestBrk: BreakableEntity | null = null;
    let bestBrkDist = Infinity;
    for (const brk of this.breakables) {
      if (brk.respawnTimer > 0) continue;
      const dist = Math.hypot(brk.x - p.x, brk.y - p.y) - brk.radius;
      if (dist <= def.range && dist < bestBrkDist) {
        if (!this.hasLineOfSight(p.x, p.y, brk.x, brk.y)) continue;
        bestBrkDist = dist;
        bestBrk = brk;
      }
    }

    if (bestBrk) {
      return { kind: 'breakable', entity: bestBrk };
    }

    return null;
  }

  private computeWeaponDamage(def: WeaponDefinition): number {
    const base = this.getTotalPower() * def.powerMult + def.baseDamage;
    const armor = this.getEquippedArmorDef();
    const elemBoost = armor?.boostElement === def.element ? 1 + (armor.boostAmount ?? 0) : 1;
    return base * elemBoost;
  }

  private fireWeapon(
    def: WeaponDefinition,
    runtime: FloatingWeaponRuntime,
    target: { kind: 'enemy'; entity: EnemyEntity } | { kind: 'breakable'; entity: BreakableEntity },
  ): void {
    const tx = target.entity.x;
    const ty = target.entity.y;
    const damage = this.computeWeaponDamage(def);
    const elemMeta = ELEMENTS[def.element];

    this.audio.playCast(def.element, def.tier);

    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 55;
      this.spawnParticle(
        runtime.x,
        runtime.y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        elemMeta.glow,
        2.8,
        0.24,
        'spark',
      );
    }

    if (def.element === 'lightning') {
      this.fireLightningWeapon(def, runtime.x, runtime.y, target, damage);
      return;
    }

    const angle = Math.atan2(ty - runtime.y, tx - runtime.x);
    const boltCount = def.boltCount ?? 1;

    for (let b = 0; b < boltCount; b++) {
      const spreadOffset = boltCount === 1 ? 0 : (b === 0 ? -1 : 1) * 11;
      const perpX = -Math.sin(angle) * spreadOffset;
      const perpY = Math.cos(angle) * spreadOffset;
      const sx = runtime.x + perpX;
      const sy = runtime.y + perpY;
      const boltAngle = Math.atan2(ty - sy, tx - sx);

      this.projectiles.push({
        id: makeUid('proj'),
        fromPlayer: true,
        element: def.element,
        weaponDefId: def.id,
        x: sx,
        y: sy,
        vx: Math.cos(boltAngle) * def.projectileSpeed,
        vy: Math.sin(boltAngle) * def.projectileSpeed,
        radius: def.element === 'fire' ? 7 + def.tier * 2 : def.pierce ? 7 : 6,
        damage,
        life: 0,
        maxLife: (def.range + 110) / def.projectileSpeed,
        pierceLeft: def.pierce ?? 1,
        hitIds: new Set<string>(),
        slowFactor: def.slowFactor,
        slowDuration: def.slowDuration,
        freezeChance: def.freezeChance,
        freezeDuration: def.freezeDuration,
        frostbiteDpsRatio: def.frostbiteDpsRatio,
        iceBurstRadius: def.iceBurstRadius,
        iceBurstRatio: def.iceBurstRatio,
        burnDpsRatio: def.burnDpsRatio,
        burnDuration: def.burnDuration,
        burnSpreadRadius: def.burnSpreadRadius,
        explosionRadius: def.explosionRadius,
        explosionRatio: def.explosionRatio,
        targetId: target.entity.id,
      });
    }
  }

  private fireLightningWeapon(
    def: WeaponDefinition,
    originX: number,
    originY: number,
    primary: { kind: 'enemy'; entity: EnemyEntity } | { kind: 'breakable'; entity: BreakableEntity },
    damage: number,
  ): void {
    const elemMeta = ELEMENTS.lightning;
    const hitIds = new Set<string>([primary.entity.id]);

    this.spawnLightningArc(
      originX,
      originY,
      primary.entity.x,
      primary.entity.y,
      elemMeta.color,
      elemMeta.core,
      2.2 + def.tier * 0.7,
    );

    if (primary.kind === 'enemy') {
      this.damageEnemy(primary.entity, damage, 'lightning');
    } else {
      this.damageBreakable(primary.entity, damage, 'lightning');
    }

    const branchCount = def.branchCount ?? 0;
    const branchRange = def.branchRange ?? 190;
    const branchDecay = def.branchDecay ?? 0.75;

    if (branchCount > 0) {
      const branchTargets = this.findNearestBranchTargets(
        primary.entity.x,
        primary.entity.y,
        branchRange,
        branchCount,
        hitIds,
      );

      for (const bt of branchTargets) {
        hitIds.add(bt.entity.id);
        const branchDmg = damage * branchDecay;
        this.spawnLightningArc(
          primary.entity.x,
          primary.entity.y,
          bt.entity.x,
          bt.entity.y,
          elemMeta.glow,
          elemMeta.core,
          2.0,
        );
        if (bt.kind === 'enemy') {
          this.damageEnemy(bt.entity, branchDmg, 'lightning');
        } else {
          this.damageBreakable(bt.entity, branchDmg, 'lightning');
        }

        if (def.secondaryBranch && def.secondaryBranch > 0) {
          const subTargets = this.findNearestBranchTargets(
            bt.entity.x,
            bt.entity.y,
            branchRange * 0.82,
            def.secondaryBranch,
            hitIds,
          );
          for (const st of subTargets) {
            hitIds.add(st.entity.id);
            this.spawnLightningArc(
              bt.entity.x,
              bt.entity.y,
              st.entity.x,
              st.entity.y,
              '#bae6fd',
              '#ffffff',
              1.5,
            );
            if (st.kind === 'enemy') {
              this.damageEnemy(st.entity, branchDmg * 0.78, 'lightning');
            } else {
              this.damageBreakable(st.entity, branchDmg * 0.78, 'lightning');
            }
          }
        }
      }
    }
  }

  private findNearestBranchTargets(
    x: number,
    y: number,
    range: number,
    maxCount: number,
    excludeIds: Set<string>,
  ): Array<
    { kind: 'enemy'; entity: EnemyEntity; dist: number } | { kind: 'breakable'; entity: BreakableEntity; dist: number }
  > {
    const candidates: Array<
      | { kind: 'enemy'; entity: EnemyEntity; dist: number }
      | { kind: 'breakable'; entity: BreakableEntity; dist: number }
    > = [];

    for (const enemy of this.enemies) {
      if (enemy.dead || excludeIds.has(enemy.id)) continue;
      const dist = Math.hypot(enemy.x - x, enemy.y - y);
      if (dist <= range && this.hasLineOfSight(x, y, enemy.x, enemy.y)) {
        candidates.push({ kind: 'enemy', entity: enemy, dist });
      }
    }
    for (const brk of this.breakables) {
      if (brk.respawnTimer > 0 || excludeIds.has(brk.id)) continue;
      const dist = Math.hypot(brk.x - x, brk.y - y);
      if (dist <= range && this.hasLineOfSight(x, y, brk.x, brk.y)) {
        candidates.push({ kind: 'breakable', entity: brk, dist: dist + 35 });
      }
    }

    candidates.sort((a, b) => a.dist - b.dist);
    return candidates.slice(0, maxCount);
  }

  private spawnLightningArc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    coreColor: string,
    width: number,
  ): void {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const segments = Math.max(4, Math.min(10, Math.floor(dist / 36)));
    const points: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, dist);
    const nx = -dy / len;
    const ny = dx / len;

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const jitter = (Math.random() - 0.5) * Math.min(26, dist * 0.16);
      points.push({
        x: x1 + dx * t + nx * jitter,
        y: y1 + dy * t + ny * jitter,
      });
    }
    points.push({ x: x2, y: y2 });

    this.lightningArcs.push({
      points,
      color,
      coreColor,
      width,
      life: 0,
      maxLife: 0.19,
    });
  }

  private grantSinglePerk(
    perkType: PerkType,
    rawAmount: number,
    x: number,
    y: number,
    scale = 1.08,
    ignoreMult = false,
  ): void {
    const amount = ignoreMult ? rawAmount : rawAmount * this.debug.perkGainMult;
    const meta = PERK_META[perkType];
    let text = '';

    if (perkType === 'life') {
      const gain = Math.max(1, Math.round(amount));
      this.player.baseMaxHp += gain;
      this.player.hp = Math.min(this.getMaxHp(), this.player.hp + gain);
      text = `+${gain} LIFE`;
    } else if (perkType === 'power') {
      const gain = Math.round(amount * 10) / 10;
      this.player.basePower += gain;
      text = `+${Number.isInteger(gain) ? gain : gain.toFixed(1)} PWR`;
    } else if (perkType === 'regen') {
      const gain = Math.round(amount * 10) / 10;
      this.player.baseRegen += gain;
      text = `+${gain.toFixed(1)}/s REGEN`;
    } else {
      const gain = Math.round(amount * 10) / 10;
      this.player.baseArmor += gain;
      text = `+${Number.isInteger(gain) ? gain : gain.toFixed(1)} ARMOR`;
    }

    this.spawnFloatingText(x, y, text, meta.color, scale, true);
  }

  private updateBreakables(dt: number): void {
    for (const brk of this.breakables) {
      brk.hitFlash = Math.max(0, brk.hitFlash - dt * 6);
      if (brk.respawnTimer > 0) {
        brk.respawnTimer -= dt;
        if (brk.respawnTimer <= 0) {
          brk.hp = brk.maxHp;
          brk.respawnTimer = 0;
          this.rings.push({
            x: brk.x,
            y: brk.y,
            startRadius: 4,
            endRadius: brk.radius + 14,
            color: BREAKABLES[brk.templateId].primaryColor,
            fillAlpha: 0.12,
            life: 0,
            maxLife: 0.35,
            lineWidth: 2,
          });
        }
      }
    }
  }

  private damageBreakable(brk: BreakableEntity, rawDamage: number, element: ElementType): void {
    if (brk.respawnTimer > 0) return;
    const tpl = BREAKABLES[brk.templateId];
    const { mult, relation } = getElementDamageMultiplier(element, brk.weakness, brk.elementArmor);
    const dmg = Math.max(1, Math.round(rawDamage * mult));

    brk.hp -= dmg;
    brk.hitFlash = 1;

    const label =
      relation === 'weak'
        ? `${dmg}!`
        : relation === 'heavy_armor'
          ? `${dmg} ARM`
          : `${dmg}`;
    const color =
      relation === 'weak'
        ? '#fde047'
        : relation === 'heavy_armor' || relation === 'armored'
          ? '#94a3b8'
          : ELEMENTS[element].glow;

    this.spawnFloatingText(
      brk.x + (Math.random() - 0.5) * 14,
      brk.y - brk.radius - 4,
      label,
      color,
      relation === 'weak' ? 1.08 : 0.88,
      relation === 'weak',
    );

    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 45 + Math.random() * 85;
      this.spawnParticle(
        brk.x,
        brk.y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        tpl.accentColor,
        3.2,
        0.34,
        'shard',
      );
    }

    if (brk.hp <= 0) {
      brk.hp = 0;
      brk.respawnTimer = tpl.respawnTime;
      this.player.objectsBroken += 1;
      this.audio.playBreak();

      // Grant ONLY this object's single perk (Life, Power, Regen, or Armor)!
      this.grantSinglePerk(brk.perkType, brk.perkAmount, brk.x, brk.y - 12, 1.12);

      this.rings.push({
        x: brk.x,
        y: brk.y,
        startRadius: brk.radius * 0.5,
        endRadius: brk.radius * 2.1,
        color: PERK_META[brk.perkType].color,
        fillAlpha: 0.18,
        life: 0,
        maxLife: 0.34,
        lineWidth: 2.2,
      });

      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 65 + Math.random() * 140;
        this.spawnParticle(
          brk.x,
          brk.y,
          Math.cos(a) * sp,
          Math.sin(a) * sp,
          i % 2 === 0 ? tpl.primaryColor : PERK_META[brk.perkType].color,
          4.2,
          0.5,
          'shard',
        );
      }
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;

    for (const enemy of this.enemies) {
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt * 5.5);

      if (enemy.dead) {
        enemy.respawnTimer -= dt;
        if (enemy.respawnTimer <= 0) {
          enemy.dead = false;
          enemy.hp = enemy.maxHp;
          enemy.x = enemy.spawnX;
          enemy.y = enemy.spawnY;
          enemy.aggro = false;
          enemy.telegraph = undefined;
          enemy.status = {
            slowTimer: 0,
            slowFactor: 0,
            freezeTimer: 0,
            frostbiteDps: 0,
            burnTimer: 0,
            burnDps: 0,
            burnSpreadRadius: 0,
            burnSpreadTick: 0,
          };
        }
        continue;
      }

      const tpl = ENEMIES[enemy.templateId];

      const st = enemy.status;
      if (st.slowTimer > 0) st.slowTimer = Math.max(0, st.slowTimer - dt);
      if (st.freezeTimer > 0) {
        st.freezeTimer = Math.max(0, st.freezeTimer - dt);
        if (st.frostbiteDps > 0) {
          this.applyDotDamage(enemy, st.frostbiteDps * dt, 'frost');
          if (enemy.dead) continue;
        }
      }
      if (st.burnTimer > 0) {
        st.burnTimer = Math.max(0, st.burnTimer - dt);
        if (st.burnDps > 0) {
          this.applyDotDamage(enemy, st.burnDps * dt, 'fire');
          if (enemy.dead) continue;
        }
        if (Math.random() < dt * 7) {
          this.spawnParticle(
            enemy.x + (Math.random() - 0.5) * enemy.radius * 1.3,
            enemy.y + (Math.random() - 0.5) * enemy.radius,
            (Math.random() - 0.5) * 20,
            -38 - Math.random() * 28,
            '#fb923c',
            3.5,
            0.35,
            'diamond',
          );
        }
        st.burnSpreadTick -= dt;
        if (st.burnSpreadTick <= 0 && st.burnSpreadRadius > 0) {
          st.burnSpreadTick = 0.85;
          for (const other of this.enemies) {
            if (other.dead || other.id === enemy.id) continue;
            if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= st.burnSpreadRadius + other.radius) {
              if (other.status.burnTimer < 1.2) {
                other.status.burnTimer = Math.max(other.status.burnTimer, 3.2);
                other.status.burnDps = Math.max(other.status.burnDps, st.burnDps * 0.85);
                other.status.burnSpreadRadius = Math.max(other.status.burnSpreadRadius, st.burnSpreadRadius * 0.85);
                other.status.burnSpreadTick = 0.9;
                this.spawnFloatingText(other.x, other.y - other.radius - 10, 'IGNITED!', '#fb923c', 0.85, true);
                this.rings.push({
                  x: other.x,
                  y: other.y,
                  startRadius: 6,
                  endRadius: other.radius + 16,
                  color: '#f97316',
                  fillAlpha: 0.14,
                  life: 0,
                  maxLife: 0.25,
                  lineWidth: 2,
                });
              }
            }
          }
        }
      }

      if (st.freezeTimer > 0) {
        if (Math.random() < dt * 5) {
          this.spawnParticle(
            enemy.x + (Math.random() - 0.5) * enemy.radius * 1.4,
            enemy.y + (Math.random() - 0.5) * enemy.radius * 1.4,
            0,
            -12,
            '#a5f3fc',
            3,
            0.35,
            'shard',
          );
        }
        continue;
      }

      const speedMult = st.slowTimer > 0 ? 1 - st.slowFactor : 1;
      const attackRateMult = st.slowTimer > 0 ? 1 - st.slowFactor * 0.9 : 1;

      if (enemy.telegraph) {
        enemy.telegraph.timer -= dt * (0.45 + 0.55 * attackRateMult);
        if (enemy.telegraph.timer <= 0) {
          this.resolveBossTelegraph(enemy);
          enemy.telegraph = undefined;
        }
        continue;
      }

      const distToPlayer = Math.hypot(p.x - enemy.x, p.y - enemy.y);
      const distFromHome = Math.hypot(enemy.x - enemy.spawnX, enemy.y - enemy.spawnY);

      if (p.inSanctuary) {
        enemy.aggro = false;
      } else if (
        !enemy.aggro &&
        distToPlayer <= tpl.aggroRange &&
        this.hasLineOfSight(enemy.x, enemy.y, p.x, p.y)
      ) {
        enemy.aggro = true;
      } else if (enemy.aggro && (distFromHome > tpl.leashRange || distToPlayer > tpl.leashRange * 1.15)) {
        enemy.aggro = false;
      }

      if (enemy.aggro) {
        const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
        enemy.facing = angle;
        const desiredRange = Math.max(tpl.attackRange * 0.85, enemy.radius + p.radius + 8);

        if (distToPlayer > desiredRange) {
          const nextX = enemy.x + Math.cos(angle) * enemy.moveSpeed * speedMult * dt;
          const nextY = enemy.y + Math.sin(angle) * enemy.moveSpeed * speedMult * dt;
          if (!this.isInsideAnySanctuary(nextX, nextY, enemy.radius + 6)) {
            enemy.x = nextX;
            enemy.y = nextY;
            this.resolveSolidPropCollision(enemy);
            this.resolveWallCollision(enemy);
          } else {
            enemy.aggro = false;
          }
        }

        enemy.attackTimer -= dt * attackRateMult;
        if (
          enemy.attackTimer <= 0 &&
          distToPlayer <= tpl.attackRange + p.radius + 14 &&
          this.hasLineOfSight(enemy.x, enemy.y, p.x, p.y)
        ) {
          enemy.attackTimer = enemy.attackCooldown;
          this.performEnemyAttack(enemy, tpl);
        }

        if (tpl.isBoss) {
          enemy.specialTimer -= dt * attackRateMult;
          if (enemy.specialTimer <= 0 && distToPlayer <= tpl.aggroRange + 90) {
            enemy.specialTimer = 4.4;
            this.startBossTelegraph(enemy, tpl);
          }
        }
      } else {
        if (distFromHome > 12) {
          const homeAngle = Math.atan2(enemy.spawnY - enemy.y, enemy.spawnX - enemy.x);
          enemy.x += Math.cos(homeAngle) * enemy.moveSpeed * 0.9 * dt;
          enemy.y += Math.sin(homeAngle) * enemy.moveSpeed * 0.9 * dt;
          this.resolveSolidPropCollision(enemy);
          this.resolveWallCollision(enemy);
          enemy.facing = homeAngle;
        }
        if (enemy.hp < enemy.maxHp) {
          enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.maxHp * 0.14 * dt);
        }
      }
    }
  }

  private performEnemyAttack(enemy: EnemyEntity, tpl: (typeof ENEMIES)[string]): void {
    const p = this.player;
    const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);

    if (tpl.attackRange <= 70) {
      this.rings.push({
        x: enemy.x + Math.cos(angle) * (enemy.radius + 10),
        y: enemy.y + Math.sin(angle) * (enemy.radius + 10),
        startRadius: 6,
        endRadius: 34,
        color: ELEMENTS[tpl.element].color,
        fillAlpha: 0.18,
        life: 0,
        maxLife: 0.22,
        lineWidth: 2,
      });
      if (Math.hypot(p.x - enemy.x, p.y - enemy.y) <= tpl.attackRange + p.radius + 16) {
        this.damagePlayer(enemy.damage, tpl.element);
      }
    } else {
      const speed = tpl.isBoss ? 320 : 275;
      const count = tpl.isBoss ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const spread = count === 1 ? 0 : (i - 1) * 0.2;
        this.projectiles.push({
          id: makeUid('eproj'),
          fromPlayer: false,
          element: tpl.element,
          x: enemy.x + Math.cos(angle + spread) * (enemy.radius + 4),
          y: enemy.y + Math.sin(angle + spread) * (enemy.radius + 4),
          vx: Math.cos(angle + spread) * speed,
          vy: Math.sin(angle + spread) * speed,
          radius: tpl.isBoss ? 8 : 6,
          damage: enemy.damage,
          life: 0,
          maxLife: 1.65,
          pierceLeft: 1,
          hitIds: new Set<string>(),
        });
      }
    }
  }

  private startBossTelegraph(enemy: EnemyEntity, tpl: (typeof ENEMIES)[string]): void {
    const p = this.player;
    if (tpl.element === 'lightning') {
      enemy.telegraph = {
        kind: 'ring',
        x: p.x,
        y: p.y,
        radius: 88,
        timer: 1.05,
        duration: 1.05,
        damage: enemy.damage * 1.65,
        element: 'lightning',
      };
    } else if (tpl.element === 'frost') {
      enemy.telegraph = {
        kind: 'nova',
        x: enemy.x,
        y: enemy.y,
        radius: 190,
        timer: 1.15,
        duration: 1.15,
        damage: enemy.damage * 1.55,
        element: 'frost',
      };
    } else {
      enemy.telegraph = {
        kind: 'meteor',
        x: p.x,
        y: p.y,
        radius: 108,
        timer: 1.15,
        duration: 1.15,
        damage: enemy.damage * 1.75,
        element: 'fire',
      };
    }
  }

  private resolveBossTelegraph(enemy: EnemyEntity): void {
    const tg = enemy.telegraph;
    if (!tg) return;
    const elemMeta = ELEMENTS[tg.element];
    this.audio.playExplosion(tg.element === 'frost');
    this.screenShake = Math.max(this.screenShake, 7);

    this.rings.push({
      x: tg.x,
      y: tg.y,
      startRadius: 12,
      endRadius: tg.radius,
      color: elemMeta.color,
      fillAlpha: 0.28,
      life: 0,
      maxLife: 0.38,
      lineWidth: 3.5,
    });

    if (tg.kind === 'ring') {
      this.spawnLightningArc(enemy.x, enemy.y - 30, tg.x, tg.y, elemMeta.color, elemMeta.core, 4);
    }

    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18;
      const sp = 70 + Math.random() * 140;
      this.spawnParticle(tg.x, tg.y, Math.cos(a) * sp, Math.sin(a) * sp, elemMeta.glow, 4.5, 0.45, 'diamond');
    }

    if (tg.kind === 'nova' || tg.kind === 'meteor') {
      const bolts = tg.kind === 'nova' ? 8 : 6;
      for (let i = 0; i < bolts; i++) {
        const a = (Math.PI * 2 * i) / bolts + this.time * 0.4;
        this.projectiles.push({
          id: makeUid('bproj'),
          fromPlayer: false,
          element: tg.element,
          x: tg.x,
          y: tg.y,
          vx: Math.cos(a) * 245,
          vy: Math.sin(a) * 245,
          radius: 7,
          damage: tg.damage * 0.55,
          life: 0,
          maxLife: 1.45,
          pierceLeft: 1,
          hitIds: new Set<string>(),
        });
      }
    }

    const p = this.player;
    if (!p.inSanctuary && Math.hypot(p.x - tg.x, p.y - tg.y) <= tg.radius + p.radius * 0.7) {
      this.damagePlayer(tg.damage, tg.element);
    }
  }

  private damagePlayer(rawDamage: number, element: ElementType): void {
    const p = this.player;
    if (p.inSanctuary) return;
    if (this.debug.godMode) {
      this.spawnFloatingText(p.x, p.y - p.radius - 10, 'GOD', '#fde047', 0.85, true);
      return;
    }

    const armorDef = this.getEquippedArmorDef();
    const elemWardMult = armorDef?.resistElement === element ? 1 - (armorDef.resistAmount ?? 0) : 1;
    const flatArmorMult = 1 - this.getArmorDamageReduction();
    const dmg = Math.max(1, Math.round(rawDamage * elemWardMult * flatArmorMult));

    p.hp -= dmg;
    p.hitFlash = 1;
    this.screenShake = Math.max(this.screenShake, 4.5);

    this.spawnFloatingText(
      p.x + (Math.random() - 0.5) * 16,
      p.y - p.radius - 10,
      elemWardMult < 1 ? `-${dmg} WARD` : `-${dmg}`,
      elemWardMult < 1 ? '#93c5fd' : '#fca5a5',
      0.95,
      true,
    );

    if (p.hp <= 0) {
      p.x = 0;
      p.y = 44;
      p.hp = this.getMaxHp();
      p.inSanctuary = true;
      p.sanctuaryName = 'Sanctuary Heart';
      for (const e of this.enemies) {
        e.aggro = false;
        e.telegraph = undefined;
      }
      this.rings.push({
        x: p.x,
        y: p.y,
        startRadius: 10,
        endRadius: 95,
        color: '#34d399',
        fillAlpha: 0.25,
        life: 0,
        maxLife: 0.55,
        lineWidth: 3,
      });
      this.pushToast(
        'Returned to Sanctuary',
        'Your HP is restored — all stats and Bag gear are kept.',
        '#34d399',
      );
    }
  }

  private applyDotDamage(enemy: EnemyEntity, amount: number, element: ElementType): void {
    if (enemy.dead || amount <= 0) return;
    const { mult } = getElementDamageMultiplier(element, enemy.weakness, enemy.elementArmor);
    const dmg = amount * mult;
    enemy.hp -= dmg;

    if (Math.random() < 0.16) {
      this.spawnFloatingText(
        enemy.x + (Math.random() - 0.5) * 18,
        enemy.y - enemy.radius - 6,
        `${Math.max(1, Math.round(dmg * 6))}`,
        element === 'frost' ? '#67e8f9' : '#fb923c',
        0.78,
        false,
      );
    }
    if (enemy.hp <= 0) {
      this.handleEnemyKilled(enemy);
    }
  }

  private damageEnemy(
    enemy: EnemyEntity,
    rawDamage: number,
    element: ElementType,
    proj?: Projectile,
  ): void {
    if (enemy.dead) return;
    const tpl = ENEMIES[enemy.templateId];
    const { mult, relation } = getElementDamageMultiplier(element, enemy.weakness, enemy.elementArmor);
    const dmg = Math.max(1, Math.round(rawDamage * mult));

    enemy.hp -= dmg;
    enemy.hitFlash = 1;
    enemy.aggro = true;

    const label =
      relation === 'weak'
        ? `${dmg} WEAK!`
        : relation === 'heavy_armor'
          ? `${dmg} ARMORED`
          : relation === 'armored'
            ? `${dmg} ARM`
            : `${dmg}`;
    const color =
      relation === 'weak'
        ? '#fde047'
        : relation === 'heavy_armor'
          ? '#64748b'
          : relation === 'armored'
            ? '#94a3b8'
            : ELEMENTS[element].glow;

    this.spawnFloatingText(
      enemy.x + (Math.random() - 0.5) * 16,
      enemy.y - enemy.radius - 8,
      label,
      color,
      relation === 'weak' ? 1.12 : relation === 'heavy_armor' ? 0.84 : 0.94,
      relation === 'weak',
    );

    if (proj && element === 'frost') {
      if (proj.slowFactor && proj.slowDuration) {
        enemy.status.slowFactor = Math.max(enemy.status.slowFactor, proj.slowFactor);
        enemy.status.slowTimer = Math.max(enemy.status.slowTimer, proj.slowDuration);
      }
      if (proj.freezeChance && proj.freezeDuration && Math.random() < proj.freezeChance) {
        const freezeDur = tpl.isBoss ? proj.freezeDuration * 0.45 : proj.freezeDuration;
        enemy.status.freezeTimer = Math.max(enemy.status.freezeTimer, freezeDur);
        if (proj.frostbiteDpsRatio) {
          enemy.status.frostbiteDps = Math.max(enemy.status.frostbiteDps, dmg * proj.frostbiteDpsRatio);
        }
        this.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 24, 'FROZEN!', '#67e8f9', 0.92, true);
      } else if (proj.frostbiteDpsRatio && enemy.status.slowTimer > 0) {
        enemy.status.frostbiteDps = Math.max(enemy.status.frostbiteDps, dmg * proj.frostbiteDpsRatio * 0.55);
      }

      if (proj.iceBurstRadius && proj.iceBurstRatio) {
        this.triggerIceBurst(enemy.x, enemy.y, proj.iceBurstRadius, dmg * proj.iceBurstRatio, enemy.id);
      }
    }

    if (proj && element === 'fire') {
      if (proj.burnDuration && proj.burnDpsRatio) {
        enemy.status.burnTimer = Math.max(enemy.status.burnTimer, proj.burnDuration);
        enemy.status.burnDps = Math.max(enemy.status.burnDps, dmg * proj.burnDpsRatio);
        enemy.status.burnSpreadRadius = Math.max(enemy.status.burnSpreadRadius, proj.burnSpreadRadius ?? 90);
        if (enemy.status.burnSpreadTick <= 0) enemy.status.burnSpreadTick = 0.65;
      }
      if (proj.explosionRadius && proj.explosionRatio) {
        this.triggerFireExplosion(
          enemy.x,
          enemy.y,
          proj.explosionRadius,
          rawDamage * proj.explosionRatio,
          proj.burnDuration ?? 4.5,
          proj.burnDpsRatio ?? 0.45,
          proj.burnSpreadRadius ?? 120,
          enemy.id,
        );
      }
    }

    const elemMeta = ELEMENTS[element];
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 95;
      this.spawnParticle(enemy.x, enemy.y, Math.cos(a) * sp, Math.sin(a) * sp, elemMeta.glow, 3.3, 0.3, 'spark');
    }

    if (enemy.hp <= 0) {
      this.handleEnemyKilled(enemy);
    }
  }

  private triggerIceBurst(x: number, y: number, radius: number, burstDamage: number, excludeId: string): void {
    this.audio.playExplosion(true);
    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: radius,
      color: '#22d3ee',
      fillAlpha: 0.24,
      life: 0,
      maxLife: 0.34,
      lineWidth: 3,
    });
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const sp = 110 + Math.random() * 120;
      this.spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, '#a5f3fc', 4.5, 0.42, 'shard');
    }
    for (const other of this.enemies) {
      if (other.dead || other.id === excludeId) continue;
      if (Math.hypot(other.x - x, other.y - y) <= radius + other.radius) {
        other.status.slowFactor = Math.max(other.status.slowFactor, 0.5);
        other.status.slowTimer = Math.max(other.status.slowTimer, 3.0);
        this.damageEnemy(other, burstDamage, 'frost');
      }
    }
    for (const brk of this.breakables) {
      if (brk.respawnTimer > 0) continue;
      if (Math.hypot(brk.x - x, brk.y - y) <= radius + brk.radius) {
        this.damageBreakable(brk, burstDamage, 'frost');
      }
    }
  }

  private triggerFireExplosion(
    x: number,
    y: number,
    radius: number,
    aoeDamage: number,
    burnDuration: number,
    burnDpsRatio: number,
    burnSpreadRadius: number,
    excludeId: string,
  ): void {
    this.audio.playExplosion(false);
    this.screenShake = Math.max(this.screenShake, radius > 140 ? 6.5 : 3.5);

    this.rings.push({
      x,
      y,
      startRadius: 12,
      endRadius: radius,
      color: '#f97316',
      fillAlpha: 0.3,
      life: 0,
      maxLife: 0.36,
      lineWidth: 3.5,
    });
    this.rings.push({
      x,
      y,
      startRadius: 6,
      endRadius: radius * 0.72,
      color: '#fde047',
      fillAlpha: 0.18,
      life: 0,
      maxLife: 0.24,
      lineWidth: 2,
    });

    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 85 + Math.random() * 170;
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        i % 2 === 0 ? '#f97316' : '#fef08a',
        5,
        0.46,
        'diamond',
      );
    }

    for (const other of this.enemies) {
      if (other.dead || other.id === excludeId) continue;
      if (Math.hypot(other.x - x, other.y - y) <= radius + other.radius) {
        other.status.burnTimer = Math.max(other.status.burnTimer, burnDuration);
        other.status.burnDps = Math.max(other.status.burnDps, aoeDamage * burnDpsRatio);
        other.status.burnSpreadRadius = Math.max(other.status.burnSpreadRadius, burnSpreadRadius);
        this.damageEnemy(other, aoeDamage, 'fire');
      }
    }
    for (const brk of this.breakables) {
      if (brk.respawnTimer > 0) continue;
      if (Math.hypot(brk.x - x, brk.y - y) <= radius + brk.radius) {
        this.damageBreakable(brk, aoeDamage, 'fire');
      }
    }
  }

  private handleEnemyKilled(enemy: EnemyEntity): void {
    const tpl = ENEMIES[enemy.templateId];
    enemy.dead = true;
    enemy.hp = 0;
    enemy.telegraph = undefined;
    enemy.respawnTimer = tpl.respawnTime;

    this.player.kills += 1;

    // Grant ONLY this enemy's single perk (Life, Power, Regen, or Armor)!
    this.grantSinglePerk(enemy.perkType, enemy.perkAmount, enemy.x, enemy.y - 12, tpl.isBoss ? 1.32 : 1.12);

    const elemMeta = ELEMENTS[tpl.element];
    this.rings.push({
      x: enemy.x,
      y: enemy.y,
      startRadius: enemy.radius * 0.4,
      endRadius: enemy.radius * (tpl.isBoss ? 3.5 : 2.3),
      color: elemMeta.color,
      fillAlpha: 0.25,
      life: 0,
      maxLife: tpl.isBoss ? 0.65 : 0.35,
      lineWidth: tpl.isBoss ? 4 : 2.5,
    });

    const burstCount = tpl.isBoss ? 32 : 14;
    for (let i = 0; i < burstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * (tpl.isBoss ? 220 : 140);
      this.spawnParticle(
        enemy.x,
        enemy.y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        i % 2 === 0 ? elemMeta.color : elemMeta.core,
        tpl.isBoss ? 5.5 : 3.8,
        tpl.isBoss ? 0.7 : 0.45,
        'diamond',
      );
    }

    if (tpl.isBoss && tpl.bossId) {
      this.screenShake = Math.max(this.screenShake, 10);
      const isFirstKill = !this.player.defeatedBossIds.includes(tpl.bossId);
      if (isFirstKill) {
        this.player.defeatedBossIds.push(tpl.bossId);
        this.audio.playBossUnlock();

        let slotUnlockedNow = false;
        if (tpl.unlocksSlotNumber && this.player.unlockedSlots < tpl.unlocksSlotNumber) {
          this.player.unlockedSlots = tpl.unlocksSlotNumber;
          slotUnlockedNow = true;
        }

        if (tpl.guaranteedFirstWeaponId) {
          const added = this.grantWeaponDirectly(tpl.guaranteedFirstWeaponId, slotUnlockedNow);
          const wDef = WEAPONS[tpl.guaranteedFirstWeaponId];
          this.pushToast(
            slotUnlockedNow
              ? `Slot ${this.player.unlockedSlots} Unlocked! + ${wDef.name}`
              : `${tpl.name} Defeated!`,
            added.autoEquipped
              ? `${wDef.name} (${ELEMENTS[wDef.element].name}) is now orbiting you!`
              : `${wDef.name} added to your Bag.`,
            ELEMENTS[wDef.element].color,
          );
        }

        if (tpl.guaranteedFirstArmorId) {
          this.spawnLootDrop('armor', tpl.guaranteedFirstArmorId, enemy.x + 26, enemy.y - 14);
        }
        this.saveGame();
        return;
      }
    }

    if (tpl.weaponDropPool.length > 0 && Math.random() < tpl.weaponDropChance) {
      const wId = tpl.weaponDropPool[Math.floor(Math.random() * tpl.weaponDropPool.length)];
      this.spawnLootDrop('weapon', wId, enemy.x - 14, enemy.y);
    }
    if (tpl.armorDropPool.length > 0 && Math.random() < tpl.armorDropChance) {
      const aId = tpl.armorDropPool[Math.floor(Math.random() * tpl.armorDropPool.length)];
      this.spawnLootDrop('armor', aId, enemy.x + 14, enemy.y);
    }
  }

  private spawnLootDrop(kind: 'weapon' | 'armor', defId: string, x: number, y: number): void {
    const angle = Math.random() * Math.PI * 2;
    const speed = 55 + Math.random() * 50;
    if (kind === 'weapon') {
      const def = WEAPONS[defId];
      if (!def) return;
      this.lootDrops.push({
        id: makeUid('loot'),
        kind,
        defId,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: ELEMENTS[def.element].color,
        label: def.name,
        tier: def.tier,
        bobPhase: Math.random() * Math.PI * 2,
        life: 0,
      });
    } else {
      const def = ARMORS[defId];
      if (!def) return;
      this.lootDrops.push({
        id: makeUid('loot'),
        kind,
        defId,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: def.accentColor,
        label: def.name,
        tier: def.tier,
        bobPhase: Math.random() * Math.PI * 2,
        life: 0,
      });
    }
  }

  private updateLootDrops(dt: number): void {
    const p = this.player;
    const magnetRadius = 210;

    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      drop.life += dt;
      drop.vx *= Math.exp(-5 * dt);
      drop.vy *= Math.exp(-5 * dt);
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;

      const dx = p.x - drop.x;
      const dy = p.y - drop.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetRadius && drop.life > 0.22) {
        const pull = 440 + (magnetRadius - dist) * 2.2;
        drop.x += (dx / Math.max(1, dist)) * pull * dt;
        drop.y += (dy / Math.max(1, dist)) * pull * dt;
      }

      if (dist <= p.radius + 16 && drop.life > 0.22) {
        this.collectLootDrop(drop);
        this.lootDrops.splice(i, 1);
      }
    }
  }

  private grantWeaponDirectly(
    defId: string,
    autoEquipIfEmpty: boolean,
  ): { absorbed: boolean; autoEquipped: boolean } {
    const def = WEAPONS[defId];
    const existingCount = this.player.weapons.filter((w) => w.defId === defId).length;
    if (existingCount >= MAX_COPIES_PER_WEAPON) {
      this.grantSinglePerk('power', def.tier * 5, this.player.x, this.player.y - 26, 1.05);
      return { absorbed: true, autoEquipped: false };
    }

    const owned: OwnedWeapon = {
      uid: makeUid('wpn'),
      defId,
      acquiredAt: Date.now(),
      isNew: true,
    };
    this.player.weapons.push(owned);

    let autoEquipped = false;
    if (autoEquipIfEmpty) {
      for (let s = 0; s < this.player.unlockedSlots; s++) {
        if (!this.player.equippedWeaponUids[s]) {
          this.player.equippedWeaponUids[s] = owned.uid;
          owned.isNew = false;
          autoEquipped = true;
          break;
        }
      }
    }
    return { absorbed: false, autoEquipped };
  }

  private collectLootDrop(drop: LootDrop): void {
    this.audio.playLoot();

    if (drop.kind === 'weapon') {
      const def = WEAPONS[drop.defId];
      if (!def) return;
      const res = this.grantWeaponDirectly(drop.defId, true);
      if (!res.absorbed) {
        this.pushToast(
          `Looted: ${def.name} (T${def.tier})`,
          res.autoEquipped ? 'Auto-equipped into an open weapon slot!' : 'Stored in your Bag — press B to swap gear.',
          ELEMENTS[def.element].color,
        );
      }
    } else {
      const def = ARMORS[drop.defId];
      if (!def) return;
      const alreadyHas = this.player.armors.some((a) => a.defId === drop.defId);
      if (alreadyHas) {
        this.grantSinglePerk('armor', def.tier * 3, this.player.x, this.player.y - 28, 1.02);
      } else {
        const owned: OwnedArmor = {
          uid: makeUid('arm'),
          defId: drop.defId,
          acquiredAt: Date.now(),
          isNew: true,
        };
        this.player.armors.push(owned);
        this.pushToast(
          `New Armor: ${def.name} (T${def.tier})`,
          `${def.tagline} — stored in your Bag (B).`,
          def.accentColor,
        );
      }
    }

    this.saveGame();
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life += dt;
      if (proj.life >= proj.maxLife) {
        this.projectiles.splice(i, 1);
        continue;
      }

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      // Projectiles stop on solid land walls!
      if (this.hitsAnyWall(proj.x, proj.y, proj.radius * 0.7)) {
        const elemMeta = ELEMENTS[proj.element];
        for (let k = 0; k < 4; k++) {
          const a = Math.random() * Math.PI * 2;
          this.spawnParticle(proj.x, proj.y, Math.cos(a) * 60, Math.sin(a) * 60, elemMeta.glow, 3, 0.25, 'spark');
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (Math.random() < dt * 28) {
        const elemMeta = ELEMENTS[proj.element];
        this.spawnParticle(
          proj.x + (Math.random() - 0.5) * 4,
          proj.y + (Math.random() - 0.5) * 4,
          -proj.vx * 0.08,
          -proj.vy * 0.08,
          elemMeta.glow,
          proj.radius * 0.48,
          0.22,
          proj.element === 'frost' ? 'shard' : 'circle',
        );
      }

      if (proj.fromPlayer) {
        let destroyed = false;

        for (const enemy of this.enemies) {
          if (enemy.dead || proj.hitIds.has(enemy.id)) continue;
          if (Math.hypot(enemy.x - proj.x, enemy.y - proj.y) <= enemy.radius + proj.radius) {
            proj.hitIds.add(enemy.id);
            this.damageEnemy(enemy, proj.damage, proj.element, proj);
            proj.pierceLeft -= 1;
            if (proj.pierceLeft <= 0) {
              destroyed = true;
              break;
            }
          }
        }

        if (!destroyed) {
          for (const brk of this.breakables) {
            if (brk.respawnTimer > 0 || proj.hitIds.has(brk.id)) continue;
            if (Math.hypot(brk.x - proj.x, brk.y - proj.y) <= brk.radius + proj.radius) {
              proj.hitIds.add(brk.id);
              this.damageBreakable(brk, proj.damage, proj.element);
              if (proj.element === 'fire' && proj.explosionRadius && proj.explosionRatio) {
                this.triggerFireExplosion(
                  brk.x,
                  brk.y,
                  proj.explosionRadius,
                  proj.damage * proj.explosionRatio,
                  proj.burnDuration ?? 4,
                  proj.burnDpsRatio ?? 0.45,
                  proj.burnSpreadRadius ?? 110,
                  '',
                );
              }
              if (proj.element === 'frost' && proj.iceBurstRadius && proj.iceBurstRatio) {
                this.triggerIceBurst(brk.x, brk.y, proj.iceBurstRadius, proj.damage * proj.iceBurstRatio, '');
              }
              proj.pierceLeft -= 1;
              if (proj.pierceLeft <= 0) {
                destroyed = true;
                break;
              }
            }
          }
        }

        if (destroyed) {
          this.projectiles.splice(i, 1);
        }
      } else {
        if (this.isInsideAnySanctuary(proj.x, proj.y, 0)) {
          this.spawnParticle(proj.x, proj.y, 0, 0, '#34d399', 5, 0.22, 'diamond');
          this.projectiles.splice(i, 1);
          continue;
        }
        if (Math.hypot(p.x - proj.x, p.y - proj.y) <= p.radius + proj.radius) {
          this.damagePlayer(proj.damage, proj.element);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life += dt;
      if (this.lightningArcs[i].life >= this.lightningArcs[i].maxLife) {
        this.lightningArcs.splice(i, 1);
      }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) {
        this.rings.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-3.2 * dt);
      pt.vy *= Math.exp(-3.2 * dt);
      pt.rotation += pt.vRot * dt;
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= Math.exp(-2.4 * dt);
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    size: number,
    maxLife: number,
    shape: Particle['shape'],
  ): void {
    if (this.particles.length > 360) return;
    this.particles.push({
      x,
      y,
      vx,
      vy,
      size,
      color,
      alpha: 1,
      life: 0,
      maxLife,
      shape,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 9,
    });
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1,
    bold = false,
  ): void {
    if (this.floatingTexts.length > 90) {
      this.floatingTexts.shift();
    }
    this.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      scale,
      life: 0,
      maxLife: 0.9,
      bold,
    });
  }

  private pushToast(title: string, subtitle: string, accentColor: string): void {
    const toast: ToastNotification = {
      id: makeUid('toast'),
      title,
      subtitle,
      accentColor,
      createdAt: performance.now(),
      duration: 4200,
    };
    this.toasts.push(toast);
    if (this.onToastCallback) this.onToastCallback(toast);
  }

  public equipWeapon(weaponUid: string, targetSlotIndex: number): void {
    if (targetSlotIndex < 0 || targetSlotIndex >= this.player.unlockedSlots) return;
    const owned = this.player.weapons.find((w) => w.uid === weaponUid);
    if (!owned) return;

    const existingSlot = this.player.equippedWeaponUids.indexOf(weaponUid);
    const previousInTarget = this.player.equippedWeaponUids[targetSlotIndex];

    if (existingSlot !== -1) {
      this.player.equippedWeaponUids[existingSlot] = previousInTarget;
    }
    this.player.equippedWeaponUids[targetSlotIndex] = weaponUid;
    owned.isNew = false;

    const fw = this.floatingWeapons[targetSlotIndex];
    if (fw) {
      fw.cooldownTimer = Math.min(fw.cooldownTimer, 0.25);
    }
    this.audio.playLoot();
    this.saveGame();
  }

  public equipArmor(armorUid: string): void {
    const owned = this.player.armors.find((a) => a.uid === armorUid);
    if (!owned) return;
    const prevMax = this.getMaxHp();
    const hpRatio = prevMax > 0 ? this.player.hp / prevMax : 1;

    this.player.equippedArmorUid = armorUid;
    owned.isNew = false;

    const newMax = this.getMaxHp();
    this.player.hp = Math.min(newMax, Math.max(1, Math.round(newMax * hpRatio)));
    this.audio.playLoot();
    this.saveGame();
  }

  public markAllGearSeen(): void {
    for (const w of this.player.weapons) w.isNew = false;
    for (const a of this.player.armors) a.isNew = false;
  }

  public getHudSnapshot(): HudSnapshot {
    const p = this.player;
    const sector = getSectorAt(p.x, p.y);

    let nearestBoss: HudSnapshot['nearestBoss'] = null;
    let nearestBossDist = 560;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const tpl = ENEMIES[enemy.templateId];
      if (!tpl.isBoss) continue;
      const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
      if (d < nearestBossDist) {
        nearestBossDist = d;
        nearestBoss = {
          name: tpl.name,
          title: tpl.bossTitle ?? '',
          hp: enemy.hp,
          maxHp: enemy.maxHp,
          weakness: enemy.weakness,
          elementArmor: enemy.elementArmor,
          element: tpl.element,
        };
      }
    }

    const unreadGearCount =
      p.weapons.filter((w) => w.isNew).length + p.armors.filter((a) => a.isNew).length;

    return {
      hp: Math.ceil(p.hp),
      maxHp: this.getMaxHp(),
      power: Math.round(this.getTotalPower() * 10) / 10,
      armor: Math.round(this.getTotalArmor() * 10) / 10,
      armorReductionPct: Math.round(this.getArmorDamageReduction() * 100),
      regenPerSec: Math.round(this.getRegenPerSec() * 10) / 10,
      inSanctuary: p.inSanctuary,
      sanctuaryName: p.sanctuaryName,
      sectorId: sector.id,
      sectorRing: sector.ring,
      sectorName: sector.name,
      sectorSubtitle: sector.subtitle,
      sectorAccent: sector.accentColor,
      sectorWeakness: sector.weakness,
      sectorArmor: sector.elementArmor,
      sectorBuffLabel: sector.buff?.label,
      unlockedSlots: p.unlockedSlots,
      equippedWeaponUids: [...p.equippedWeaponUids],
      equippedArmorUid: p.equippedArmorUid,
      slotCooldowns: this.floatingWeapons.map((fw) => ({
        ratio: fw.maxCooldown > 0 ? Math.max(0, Math.min(1, 1 - fw.cooldownTimer / fw.maxCooldown)) : 1,
        ready: fw.cooldownTimer <= 0.08,
      })),
      weapons: p.weapons,
      armors: p.armors,
      defeatedBossIds: p.defeatedBossIds,
      kills: p.kills,
      objectsBroken: p.objectsBroken,
      unreadGearCount,
      playerX: Math.round(p.x),
      playerY: Math.round(p.y),
      fps: Math.round(this.fps),
      debug: { ...this.debug },
      nearestBoss,
    };
  }

  public saveGame(): void {
    const p = this.player;
    const data: SaveData = {
      version: 2,
      baseMaxHp: p.baseMaxHp,
      basePower: p.basePower,
      baseRegen: p.baseRegen,
      baseArmor: p.baseArmor,
      unlockedSlots: p.unlockedSlots,
      equippedWeaponUids: p.equippedWeaponUids,
      equippedArmorUid: p.equippedArmorUid,
      weapons: p.weapons,
      armors: p.armors,
      defeatedBossIds: p.defeatedBossIds,
      kills: p.kills,
      objectsBroken: p.objectsBroken,
      difficultyMult: this.debug.difficultyMult,
      objectToughnessMult: this.debug.objectToughnessMult,
      perkGainMult: this.debug.perkGainMult,
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage restrictions
    }
  }

  private loadSave(): void {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as SaveData;
      if (data.version !== 2) return;

      const p = this.player;
      p.baseMaxHp = Math.max(100, data.baseMaxHp || 100);
      p.basePower = Math.max(10, data.basePower || 10);
      p.baseRegen = Math.max(0, data.baseRegen || 0);
      p.baseArmor = Math.max(0, data.baseArmor || 0);
      p.unlockedSlots = Math.max(1, Math.min(4, data.unlockedSlots || 1));
      if (Array.isArray(data.weapons) && data.weapons.length > 0) {
        p.weapons = data.weapons.filter((w) => Boolean(WEAPONS[w.defId]));
      }
      if (Array.isArray(data.armors) && data.armors.length > 0) {
        p.armors = data.armors.filter((a) => Boolean(ARMORS[a.defId]));
      }
      if (Array.isArray(data.equippedWeaponUids) && data.equippedWeaponUids.length === 4) {
        p.equippedWeaponUids = data.equippedWeaponUids.map((uid) =>
          uid && p.weapons.some((w) => w.uid === uid) ? uid : null,
        );
      }
      if (!p.equippedWeaponUids[0] && p.weapons.length > 0) {
        p.equippedWeaponUids[0] = p.weapons[0].uid;
      }
      if (data.equippedArmorUid && p.armors.some((a) => a.uid === data.equippedArmorUid)) {
        p.equippedArmorUid = data.equippedArmorUid;
      }
      p.defeatedBossIds = Array.isArray(data.defeatedBossIds) ? data.defeatedBossIds : [];
      p.kills = data.kills || 0;
      p.objectsBroken = data.objectsBroken || 0;
      if (typeof data.difficultyMult === 'number') this.debug.difficultyMult = data.difficultyMult;
      if (typeof data.objectToughnessMult === 'number') this.debug.objectToughnessMult = data.objectToughnessMult;
      if (typeof data.perkGainMult === 'number') this.debug.perkGainMult = data.perkGainMult;
      p.hp = this.getMaxHp();
    } catch {
      // Fall back to fresh game
    }
  }

  public resetSave(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore storage restrictions
    }
    this.player = this.createInitialPlayer();
    this.debug.godMode = false;
    this.initFloatingWeapons();
    this.projectiles = [];
    this.lightningArcs = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.lootDrops = [];
    this.populateWorld();
    this.applyDifficultyScaling();
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;
    this.pushToast('New Journey Started', 'Look for perk icons above crystals & foes!', '#34d399');
  }
}
