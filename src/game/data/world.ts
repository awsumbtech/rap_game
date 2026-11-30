import type {
  BreakableTemplate,
  EnemyTemplate,
  PerkType,
  SanctuaryZone,
  SectorDefinition,
  WallArcSegment,
  WallGateMarker,
  WallRadialSegment,
  WorldProp,
} from '../types';

export const WORLD_RADIUS = 3780;
export const RING_RADII = [260, 1220, 2380, WORLD_RADIUS] as const;

const DEG = Math.PI / 180;

export const SECTORS: SectorDefinition[] = [
  // === CENTER: SANCTUARY ===
  {
    id: 'sanctuary_heart',
    ring: 0,
    name: 'Sanctuary Heart',
    subtitle: 'Safe Courtyard · Rapid Arcane Healing',
    difficultyRank: 0,
    theme: 'sanctuary',
    innerRadius: 0,
    outerRadius: RING_RADII[0],
    startAngleDeg: 0,
    endAngleDeg: 360,
    groundColor: '#13202a',
    groundTint: '#1a2f3a',
    accentColor: '#34d399',
    borderColor: 'rgba(52, 211, 153, 0.5)',
  },

  // === RING 1: INNER CIRCLE (NEUTRAL — NO WEAKNESSES, NO BUFFS) ===
  {
    id: 'ring1_meadow',
    ring: 1,
    name: 'Ring 1 · Arcane Meadow',
    subtitle: 'Neutral Inner Circle · 3 Gateways to Ring 2 · Boss 1 East',
    difficultyRank: 1,
    theme: 'meadow',
    innerRadius: RING_RADII[0],
    outerRadius: RING_RADII[1],
    startAngleDeg: 0,
    endAngleDeg: 360,
    groundColor: '#111b20',
    groundTint: '#162429',
    accentColor: '#94a3b8',
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },

  // === RING 2: 3 WALLED PROGRESSIVE SECTORS (120° EACH) ===
  {
    id: 'ring2_stormglass',
    ring: 2,
    name: 'Ring 2A · Stormglass Basin',
    subtitle: 'Lightning-Weak · Armored vs Arcane · Boss 2 East',
    difficultyRank: 2,
    theme: 'storm',
    innerRadius: RING_RADII[1],
    outerRadius: RING_RADII[2],
    startAngleDeg: -60,
    endAngleDeg: 60,
    groundColor: '#0f1829',
    groundTint: '#14243e',
    accentColor: '#38bdf8',
    borderColor: 'rgba(56, 189, 248, 0.38)',
    weakness: 'lightning',
    elementArmor: { arcane: 0.5 },
    buff: {
      id: 'charged',
      label: 'Charged',
      description: 'Static-infused enemies attack 12% faster.',
      attackRateMult: 1.12,
    },
  },
  {
    id: 'ring2_frostveil',
    ring: 2,
    name: 'Ring 2B · Frostveil Expanse',
    subtitle: 'Frost-Weak · Armored vs Arcane & Light vs Lightning',
    difficultyRank: 3,
    theme: 'frost',
    innerRadius: RING_RADII[1],
    outerRadius: RING_RADII[2],
    startAngleDeg: 60,
    endAngleDeg: 180,
    groundColor: '#0e1d2b',
    groundTint: '#132a3c',
    accentColor: '#22d3ee',
    borderColor: 'rgba(34, 211, 238, 0.38)',
    weakness: 'frost',
    elementArmor: { arcane: 0.48, lightning: 0.74 },
    buff: {
      id: 'rime_shell',
      label: 'Rime Shell',
      description: 'Frosted plating grants +15% Max HP.',
      hpMult: 1.15,
    },
  },
  {
    id: 'ring2_ashen',
    ring: 2,
    name: 'Ring 2C · Ashen Foothills',
    subtitle: 'Frost-Weak · Armored vs Arcane & Lightning · Boss 3 NW',
    difficultyRank: 4,
    theme: 'ash',
    innerRadius: RING_RADII[1],
    outerRadius: RING_RADII[2],
    startAngleDeg: 180,
    endAngleDeg: 300,
    groundColor: '#1a151c',
    groundTint: '#251a22',
    accentColor: '#fb923c',
    borderColor: 'rgba(251, 146, 60, 0.38)',
    weakness: 'frost',
    elementArmor: { arcane: 0.42, lightning: 0.7 },
    buff: {
      id: 'ember_touched',
      label: 'Ember-Touched',
      description: 'Scorching strikes deal +12% damage.',
      damageMult: 1.12,
    },
  },

  // === RING 3: 4 WALLED OUTER CRUCIBLE SECTORS (90° EACH) ===
  {
    id: 'ring3_tempest',
    ring: 3,
    name: 'Ring 3A · High Tempest Spires',
    subtitle: 'Lightning-Weak · Heavy Arcane Armor · 3 Entryways',
    difficultyRank: 5,
    theme: 'storm',
    innerRadius: RING_RADII[2],
    outerRadius: RING_RADII[3],
    startAngleDeg: -45,
    endAngleDeg: 45,
    groundColor: '#0c1526',
    groundTint: '#152744',
    accentColor: '#7dd3fc',
    borderColor: 'rgba(125, 211, 252, 0.42)',
    weakness: 'lightning',
    elementArmor: { arcane: 0.42 },
    buff: {
      id: 'overcharged',
      label: 'Overcharged',
      description: '+18% attack speed & +10% move speed.',
      attackRateMult: 1.18,
      speedMult: 1.1,
    },
  },
  {
    id: 'ring3_permafrost',
    ring: 3,
    name: 'Ring 3B · Permafrost Rift',
    subtitle: 'Frost-Weak · Heavy Arcane Armor & Light Lightning Armor',
    difficultyRank: 6,
    theme: 'frost',
    innerRadius: RING_RADII[2],
    outerRadius: RING_RADII[3],
    startAngleDeg: 45,
    endAngleDeg: 135,
    groundColor: '#0b1a28',
    groundTint: '#112c40',
    accentColor: '#67e8f9',
    borderColor: 'rgba(103, 232, 249, 0.42)',
    weakness: 'frost',
    elementArmor: { arcane: 0.4, lightning: 0.68 },
    buff: {
      id: 'glacial_carapace',
      label: 'Glacial Carapace',
      description: '+24% Max HP from crystalline ice plating.',
      hpMult: 1.24,
    },
  },
  {
    id: 'ring3_cinder',
    ring: 3,
    name: 'Ring 3C · Cinder Caldera',
    subtitle: 'Fire-Weak · Very Armored vs Arcane · Moderate vs Ltn/Frost',
    difficultyRank: 7,
    theme: 'cinder',
    innerRadius: RING_RADII[2],
    outerRadius: RING_RADII[3],
    startAngleDeg: 135,
    endAngleDeg: 225,
    groundColor: '#1d1213',
    groundTint: '#2b1617',
    accentColor: '#f97316',
    borderColor: 'rgba(249, 115, 22, 0.44)',
    weakness: 'fire',
    elementArmor: { arcane: 0.3, lightning: 0.68, frost: 0.72 },
    buff: {
      id: 'pyre_forged',
      label: 'Pyre-Forged',
      description: '+18% damage & +15% Max HP.',
      damageMult: 1.18,
      hpMult: 1.15,
    },
  },
  {
    id: 'ring3_obsidian',
    ring: 3,
    name: 'Ring 3D · Obsidian Sanctum',
    subtitle: 'Fire-Weak · Very Armored vs Arcane · Apex Boss North',
    difficultyRank: 8,
    theme: 'obsidian',
    innerRadius: RING_RADII[2],
    outerRadius: RING_RADII[3],
    startAngleDeg: 225,
    endAngleDeg: 315,
    groundColor: '#181018',
    groundTint: '#281524',
    accentColor: '#ef4444',
    borderColor: 'rgba(239, 68, 68, 0.44)',
    weakness: 'fire',
    elementArmor: { arcane: 0.26, lightning: 0.65, frost: 0.68 },
    buff: {
      id: 'obsidian_ward',
      label: 'Obsidian Ward',
      description: '+25% Max HP & +20% damage.',
      hpMult: 1.25,
      damageMult: 1.2,
    },
  },
];

export const SANCTUARIES: SanctuaryZone[] = [
  {
    id: 'sanctuary_main',
    name: 'Sanctuary Heart',
    x: 0,
    y: 0,
    radius: RING_RADII[0],
    isMain: true,
  },
  {
    id: 'wayshrine_storm',
    name: 'Stormgate Wayshrine',
    x: 1520,
    y: 440,
    radius: 145,
    isMain: false,
  },
  {
    id: 'wayshrine_frost',
    name: 'Frostveil Wayshrine',
    x: -760,
    y: 1620,
    radius: 145,
    isMain: false,
  },
  {
    id: 'wayshrine_ashen',
    name: 'Ashen Wayshrine',
    x: -1480,
    y: -920,
    radius: 145,
    isMain: false,
  },
];

export interface WorldWallsData {
  arcWalls: WallArcSegment[];
  radialWalls: WallRadialSegment[];
  gates: WallGateMarker[];
}

export function generateWorldWalls(): WorldWallsData {
  const arcWalls: WallArcSegment[] = [];
  const radialWalls: WallRadialSegment[] = [];
  const gates: WallGateMarker[] = [];

  const addRingArcWall = (
    idPrefix: string,
    radius: number,
    gateAnglesDeg: number[],
    gateWidthPx: number,
    thickness: number,
    accentColor: string,
  ): void => {
    const sorted = [...gateAnglesDeg].map((d) => ((d % 360) + 360) % 360).sort((a, b) => a - b);
    const halfGapRad = gateWidthPx / (2 * radius);

    for (const deg of sorted) {
      const rad = deg * DEG;
      gates.push({
        x: Math.cos(rad) * radius,
        y: Math.sin(rad) * radius,
        angle: rad,
        width: gateWidthPx,
        accentColor,
      });
    }

    for (let i = 0; i < sorted.length; i++) {
      const curr = sorted[i] * DEG;
      const next = (i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + 360) * DEG;
      const startAngle = curr + halfGapRad;
      const endAngle = next - halfGapRad;
      if (endAngle > startAngle + 0.02) {
        arcWalls.push({
          id: `${idPrefix}_${i}`,
          radius,
          startAngle,
          endAngle,
          thickness,
          accentColor,
        });
      }
    }
  };

  const addRadialWallWithGaps = (
    idPrefix: string,
    angleDeg: number,
    innerR: number,
    outerR: number,
    gapRadii: number[],
    gapWidthPx: number,
    thickness: number,
    accentColor: string,
  ): void => {
    const angle = angleDeg * DEG;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const halfGap = gapWidthPx / 2;
    const sortedGaps = [...gapRadii].sort((a, b) => a - b);

    let cursor = innerR;
    sortedGaps.forEach((gr, idx) => {
      const segEnd = gr - halfGap;
      if (segEnd > cursor + 18) {
        radialWalls.push({
          id: `${idPrefix}_${idx}`,
          angle,
          innerRadius: cursor,
          outerRadius: segEnd,
          x1: cos * cursor,
          y1: sin * cursor,
          x2: cos * segEnd,
          y2: sin * segEnd,
          thickness,
          accentColor,
        });
      }
      gates.push({
        x: cos * gr,
        y: sin * gr,
        angle: angle + Math.PI / 2,
        width: gapWidthPx,
        accentColor,
      });
      cursor = gr + halfGap;
    });

    if (outerR > cursor + 18) {
      radialWalls.push({
        id: `${idPrefix}_end`,
        angle,
        innerRadius: cursor,
        outerRadius: outerR,
        x1: cos * cursor,
        y1: sin * cursor,
        x2: cos * outerR,
        y2: sin * outerR,
        thickness,
        accentColor,
      });
    }
  };

  // Ring 1 -> Ring 2 wall (r = 1220) with 3 wide entryways (East 0°, SW 120°, NW 240°)
  addRingArcWall('wall_r1', RING_RADII[1], [0, 120, 240], 210, 34, '#94a3b8');

  // Ring 2 radial walls separating Stormglass / Frostveil / Ashen (each with 1 mid passageway)
  addRadialWallWithGaps('rad_r2_a', -60, RING_RADII[1], RING_RADII[2], [1800], 200, 34, '#38bdf8');
  addRadialWallWithGaps('rad_r2_b', 60, RING_RADII[1], RING_RADII[2], [1800], 200, 34, '#22d3ee');
  addRadialWallWithGaps('rad_r2_c', 180, RING_RADII[1], RING_RADII[2], [1800], 200, 34, '#fb923c');

  // Ring 2 -> Ring 3 wall (r = 2380) with 4 wide entryways into Ring 3's 4 lands (0°, 90°, 180°, 270°)
  addRingArcWall('wall_r2', RING_RADII[2], [0, 90, 180, 270], 220, 38, '#cbd5e1');

  // Ring 3 radial walls separating Tempest / Permafrost / Cinder / Obsidian (each with 1 wide passageway)
  addRadialWallWithGaps('rad_r3_a', -45, RING_RADII[2], RING_RADII[3], [3080], 210, 38, '#7dd3fc');
  addRadialWallWithGaps('rad_r3_b', 45, RING_RADII[2], RING_RADII[3], [3080], 210, 38, '#67e8f9');
  addRadialWallWithGaps('rad_r3_c', 135, RING_RADII[2], RING_RADII[3], [3080], 210, 38, '#f97316');
  addRadialWallWithGaps('rad_r3_d', 225, RING_RADII[2], RING_RADII[3], [3080], 210, 38, '#ef4444');

  return { arcWalls, radialWalls, gates };
}

function normalizeDeg(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function isAngleInSector(angleDeg: number, startDeg: number, endDeg: number): boolean {
  if (endDeg - startDeg >= 360) return true;
  const a = normalizeDeg(angleDeg);
  const s = normalizeDeg(startDeg);
  const e = normalizeDeg(endDeg);
  if (s < e) {
    return a >= s && a < e;
  }
  return a >= s || a < e;
}

export function getSectorAt(x: number, y: number): SectorDefinition {
  const dist = Math.hypot(x, y);
  if (dist <= RING_RADII[0]) return SECTORS[0];
  if (dist <= RING_RADII[1]) return SECTORS[1];

  const angleDeg = (Math.atan2(y, x) * 180) / Math.PI;
  const ring = dist <= RING_RADII[2] ? 2 : 3;
  for (const s of SECTORS) {
    if (s.ring === ring && isAngleInSector(angleDeg, s.startAngleDeg, s.endAngleDeg)) {
      return s;
    }
  }
  return SECTORS[SECTORS.length - 1];
}

// === BREAKABLES: Chunkier HP + Each grants ONLY ONE PERK (life | power | regen | armor) ===
export const BREAKABLES: Record<string, BreakableTemplate> = {
  // === RING 1 (NEUTRAL — ZERO WEAKNESS, ZERO ARMOR) ===
  arcane_crystal: {
    id: 'arcane_crystal',
    name: 'Power Crystal',
    ring: 1,
    shape: 'crystal',
    radius: 19,
    maxHp: 115,
    perkType: 'power',
    perkAmount: 2,
    primaryColor: '#a855f7',
    accentColor: '#f5d0fe',
    respawnTime: 12,
  },
  vitality_monolith: {
    id: 'vitality_monolith',
    name: 'Vitality Monolith',
    ring: 1,
    shape: 'monolith',
    radius: 22,
    maxHp: 155,
    perkType: 'life',
    perkAmount: 14,
    primaryColor: '#10b981',
    accentColor: '#a7f3d0',
    respawnTime: 13,
  },
  regen_urn: {
    id: 'regen_urn',
    name: 'Mending Urn',
    ring: 1,
    shape: 'urn',
    radius: 19,
    maxHp: 135,
    perkType: 'regen',
    perkAmount: 0.4,
    primaryColor: '#14b8a6',
    accentColor: '#99f6e4',
    respawnTime: 13,
  },
  ward_stone: {
    id: 'ward_stone',
    name: 'Ward Obelisk',
    ring: 1,
    shape: 'obelisk',
    radius: 21,
    maxHp: 170,
    perkType: 'armor',
    perkAmount: 1.5,
    primaryColor: '#3b82f6',
    accentColor: '#bfdbfe',
    respawnTime: 14,
  },

  // === RING 2 (INHERITS SECTOR WEAKNESS & ARMOR) ===
  storm_quartz: {
    id: 'storm_quartz',
    name: 'Storm Quartz',
    ring: 2,
    shape: 'crystal',
    radius: 23,
    maxHp: 640,
    perkType: 'power',
    perkAmount: 5,
    primaryColor: '#38bdf8',
    accentColor: '#e0f2fe',
    respawnTime: 15,
  },
  aether_obelisk: {
    id: 'aether_obelisk',
    name: 'Aether Bulwark',
    ring: 2,
    shape: 'obelisk',
    radius: 26,
    maxHp: 820,
    perkType: 'armor',
    perkAmount: 3.5,
    primaryColor: '#6366f1',
    accentColor: '#c7d2fe',
    respawnTime: 16,
  },
  cryo_pillar: {
    id: 'cryo_pillar',
    name: 'Cryo Font',
    ring: 2,
    shape: 'glacier',
    radius: 25,
    maxHp: 960,
    perkType: 'regen',
    perkAmount: 1.1,
    primaryColor: '#22d3ee',
    accentColor: '#cffafe',
    respawnTime: 16,
  },
  ashen_urn: {
    id: 'ashen_urn',
    name: 'Ashen Heartstone',
    ring: 2,
    shape: 'monolith',
    radius: 25,
    maxHp: 1180,
    perkType: 'life',
    perkAmount: 42,
    primaryColor: '#fb923c',
    accentColor: '#ffedd5',
    respawnTime: 17,
  },

  // === RING 3 (OUTER CRUCIBLE — BIG SINGLE-PERK GAINS) ===
  tempest_crystal: {
    id: 'tempest_crystal',
    name: 'Tempest Spire',
    ring: 3,
    shape: 'crystal',
    radius: 26,
    maxHp: 2450,
    perkType: 'power',
    perkAmount: 14,
    primaryColor: '#0ea5e9',
    accentColor: '#e0f2fe',
    respawnTime: 17,
  },
  glacier_heart: {
    id: 'glacier_heart',
    name: 'Glacier Well',
    ring: 3,
    shape: 'glacier',
    radius: 28,
    maxHp: 3200,
    perkType: 'regen',
    perkAmount: 2.8,
    primaryColor: '#06b6d4',
    accentColor: '#ecfeff',
    respawnTime: 18,
  },
  magma_relic: {
    id: 'magma_relic',
    name: 'Magma Bastion',
    ring: 3,
    shape: 'obelisk',
    radius: 28,
    maxHp: 4600,
    perkType: 'armor',
    perkAmount: 7,
    primaryColor: '#f97316',
    accentColor: '#ffedd5',
    respawnTime: 19,
  },
  solar_core: {
    id: 'solar_core',
    name: 'Obsidian Life Core',
    ring: 3,
    shape: 'core',
    radius: 31,
    maxHp: 6400,
    perkType: 'life',
    perkAmount: 135,
    primaryColor: '#ef4444',
    accentColor: '#fef08a',
    respawnTime: 22,
  },
};

// === ENEMIES: Each grants ONLY ONE PERK (life | power | regen | armor) ===
export const ENEMIES: Record<string, EnemyTemplate> = {
  // === RING 1: COMPLETELY NEUTRAL ===
  glimmer_wisp: {
    id: 'glimmer_wisp',
    name: 'Meadow Wisp',
    ring: 1,
    isBoss: false,
    element: 'arcane',
    perkType: 'power',
    perkAmount: 2.5,
    radius: 16,
    maxHp: 95,
    damage: 11,
    moveSpeed: 96,
    attackRange: 168,
    attackCooldown: 1.75,
    aggroRange: 260,
    leashRange: 440,
    weaponDropChance: 0.16,
    armorDropChance: 0.14,
    weaponDropPool: ['arcane_t1', 'arcane_t2'],
    armorDropPool: ['armor_arcane_shroud'],
    respawnTime: 14,
    shape: 'wisp',
  },
  stone_sentinel: {
    id: 'stone_sentinel',
    name: 'Runic Sentinel',
    ring: 1,
    isBoss: false,
    element: 'arcane',
    perkType: 'armor',
    perkAmount: 2,
    radius: 22,
    maxHp: 175,
    damage: 15,
    moveSpeed: 76,
    attackRange: 44,
    attackCooldown: 1.48,
    aggroRange: 255,
    leashRange: 450,
    weaponDropChance: 0.22,
    armorDropChance: 0.2,
    weaponDropPool: ['arcane_t2'],
    armorDropPool: ['armor_arcane_shroud', 'armor_storm_mantle'],
    respawnTime: 16,
    shape: 'sentinel',
  },

  // === BOSS 1 (Ring 1 East — Neutral → Unlocks Slot 2 + Lightning) ===
  boss_voltaic_warden: {
    id: 'boss_voltaic_warden',
    bossId: 'voltaic_warden',
    name: 'Voltaic Warden',
    bossTitle: 'Ring 1 Guardian · Unlocks Slot 2 & Lightning',
    ring: 1,
    isBoss: true,
    element: 'lightning',
    perkType: 'power',
    perkAmount: 18,
    radius: 40,
    maxHp: 720,
    damage: 23,
    moveSpeed: 84,
    attackRange: 230,
    attackCooldown: 1.65,
    aggroRange: 330,
    leashRange: 520,
    weaponDropChance: 0.75,
    armorDropChance: 0.5,
    weaponDropPool: ['lightning_t1', 'lightning_t2', 'arcane_t2'],
    armorDropPool: ['armor_storm_mantle'],
    unlocksSlotNumber: 2,
    guaranteedFirstWeaponId: 'lightning_t1',
    guaranteedFirstArmorId: 'armor_storm_mantle',
    respawnTime: 35,
    shape: 'boss_lightning',
  },

  // === RING 2 ===
  arc_stalker: {
    id: 'arc_stalker',
    name: 'Stormglass Stalker',
    ring: 2,
    isBoss: false,
    element: 'lightning',
    perkType: 'power',
    perkAmount: 7,
    radius: 19,
    maxHp: 350,
    damage: 25,
    moveSpeed: 120,
    attackRange: 48,
    attackCooldown: 1.3,
    aggroRange: 295,
    leashRange: 490,
    weaponDropChance: 0.22,
    armorDropChance: 0.16,
    weaponDropPool: ['lightning_t1', 'lightning_t2', 'arcane_t2'],
    armorDropPool: ['armor_storm_mantle', 'armor_frost_ward'],
    respawnTime: 15,
    shape: 'stalker',
  },
  voltaic_golem: {
    id: 'voltaic_golem',
    name: 'Stormglass Golem',
    ring: 2,
    isBoss: false,
    element: 'lightning',
    perkType: 'armor',
    perkAmount: 4,
    radius: 26,
    maxHp: 540,
    damage: 32,
    moveSpeed: 74,
    attackRange: 205,
    attackCooldown: 1.8,
    aggroRange: 305,
    leashRange: 510,
    weaponDropChance: 0.26,
    armorDropChance: 0.22,
    weaponDropPool: ['lightning_t2', 'arcane_t3'],
    armorDropPool: ['armor_frost_ward', 'armor_tempest_raiment'],
    respawnTime: 17,
    shape: 'golem',
  },

  // === BOSS 2 (Ring 2A Stormglass — Weak: Lightning, Armored: Arcane → Unlocks Slot 3 + Frost) ===
  boss_glacial_sovereign: {
    id: 'boss_glacial_sovereign',
    bossId: 'glacial_sovereign',
    name: 'Glacial Sovereign',
    bossTitle: 'Rime-Crowned Construct · Unlocks Slot 3 & Frost',
    ring: 2,
    isBoss: true,
    element: 'frost',
    weakness: 'lightning',
    elementArmor: { arcane: 0.48 },
    perkType: 'life',
    perkAmount: 110,
    radius: 44,
    maxHp: 2150,
    damage: 42,
    moveSpeed: 82,
    attackRange: 250,
    attackCooldown: 1.6,
    aggroRange: 350,
    leashRange: 560,
    weaponDropChance: 0.8,
    armorDropChance: 0.55,
    weaponDropPool: ['frost_t1', 'frost_t2', 'lightning_t2', 'lightning_t3'],
    armorDropPool: ['armor_frost_ward', 'armor_tempest_raiment'],
    unlocksSlotNumber: 3,
    guaranteedFirstWeaponId: 'frost_t1',
    guaranteedFirstArmorId: 'armor_frost_ward',
    respawnTime: 38,
    shape: 'boss_frost',
  },

  rime_wraith: {
    id: 'rime_wraith',
    name: 'Frostveil Wraith',
    ring: 2,
    isBoss: false,
    element: 'frost',
    perkType: 'regen',
    perkAmount: 1.3,
    radius: 21,
    maxHp: 690,
    damage: 40,
    moveSpeed: 112,
    attackRange: 215,
    attackCooldown: 1.6,
    aggroRange: 310,
    leashRange: 520,
    weaponDropChance: 0.22,
    armorDropChance: 0.18,
    weaponDropPool: ['frost_t1', 'frost_t2', 'lightning_t2'],
    armorDropPool: ['armor_frost_ward', 'armor_cinder_aegis'],
    respawnTime: 15,
    shape: 'wraith',
  },
  frostbound_knight: {
    id: 'frostbound_knight',
    name: 'Ashen Templar',
    ring: 2,
    isBoss: false,
    element: 'fire',
    perkType: 'life',
    perkAmount: 55,
    radius: 26,
    maxHp: 1020,
    damage: 52,
    moveSpeed: 86,
    attackRange: 56,
    attackCooldown: 1.4,
    aggroRange: 315,
    leashRange: 530,
    weaponDropChance: 0.26,
    armorDropChance: 0.2,
    weaponDropPool: ['frost_t2', 'lightning_t3', 'arcane_t3'],
    armorDropPool: ['armor_cinder_aegis', 'armor_permafrost_regalia'],
    respawnTime: 17,
    shape: 'knight',
  },

  // === BOSS 3 (Ring 2C Ashen — Weak: Frost, Heavy Arcane Armor, Light Lightning Armor → Unlocks Slot 4 + Fire) ===
  boss_inferno_overlord: {
    id: 'boss_inferno_overlord',
    bossId: 'inferno_overlord',
    name: 'Inferno Overlord',
    bossTitle: 'Pyre Monarch · Unlocks Slot 4 & Fire',
    ring: 2,
    isBoss: true,
    element: 'fire',
    weakness: 'frost',
    elementArmor: { arcane: 0.38, lightning: 0.68 },
    perkType: 'armor',
    perkAmount: 14,
    radius: 48,
    maxHp: 5200,
    damage: 72,
    moveSpeed: 88,
    attackRange: 270,
    attackCooldown: 1.5,
    aggroRange: 375,
    leashRange: 600,
    weaponDropChance: 0.85,
    armorDropChance: 0.6,
    weaponDropPool: ['fire_t1', 'fire_t2', 'frost_t3'],
    armorDropPool: ['armor_cinder_aegis', 'armor_archmage_vestments'],
    unlocksSlotNumber: 4,
    guaranteedFirstWeaponId: 'fire_t1',
    guaranteedFirstArmorId: 'armor_cinder_aegis',
    respawnTime: 40,
    shape: 'boss_fire',
  },

  // === RING 3 ===
  tempest_archon: {
    id: 'tempest_archon',
    name: 'Tempest Sovereign',
    ring: 3,
    isBoss: false,
    element: 'lightning',
    perkType: 'power',
    perkAmount: 20,
    radius: 25,
    maxHp: 1750,
    damage: 68,
    moveSpeed: 118,
    attackRange: 235,
    attackCooldown: 1.45,
    aggroRange: 340,
    leashRange: 560,
    weaponDropChance: 0.25,
    armorDropChance: 0.2,
    weaponDropPool: ['lightning_t2', 'lightning_t3', 'arcane_t3'],
    armorDropPool: ['armor_tempest_raiment'],
    respawnTime: 16,
    shape: 'stalker',
  },
  permafrost_warden: {
    id: 'permafrost_warden',
    name: 'Permafrost Colossus',
    ring: 3,
    isBoss: false,
    element: 'frost',
    perkType: 'regen',
    perkAmount: 3.2,
    radius: 28,
    maxHp: 2500,
    damage: 82,
    moveSpeed: 86,
    attackRange: 225,
    attackCooldown: 1.5,
    aggroRange: 340,
    leashRange: 560,
    weaponDropChance: 0.26,
    armorDropChance: 0.22,
    weaponDropPool: ['frost_t2', 'frost_t3', 'lightning_t3'],
    armorDropPool: ['armor_permafrost_regalia', 'armor_cinder_aegis'],
    respawnTime: 17,
    shape: 'golem',
  },
  cinder_fiend: {
    id: 'cinder_fiend',
    name: 'Cinder Fiend',
    ring: 3,
    isBoss: false,
    element: 'fire',
    perkType: 'life',
    perkAmount: 120,
    radius: 23,
    maxHp: 3450,
    damage: 98,
    moveSpeed: 124,
    attackRange: 235,
    attackCooldown: 1.4,
    aggroRange: 350,
    leashRange: 580,
    weaponDropChance: 0.26,
    armorDropChance: 0.22,
    weaponDropPool: ['fire_t2', 'frost_t3', 'lightning_t3'],
    armorDropPool: ['armor_permafrost_regalia', 'armor_archmage_vestments'],
    respawnTime: 16,
    shape: 'fiend',
  },
  obsidian_archon: {
    id: 'obsidian_archon',
    name: 'Obsidian Archon',
    ring: 3,
    isBoss: false,
    element: 'arcane',
    perkType: 'armor',
    perkAmount: 9,
    radius: 29,
    maxHp: 4900,
    damage: 118,
    moveSpeed: 94,
    attackRange: 260,
    attackCooldown: 1.45,
    aggroRange: 365,
    leashRange: 600,
    weaponDropChance: 0.3,
    armorDropChance: 0.25,
    weaponDropPool: ['fire_t2', 'fire_t3', 'frost_t3', 'lightning_t3'],
    armorDropPool: ['armor_archmage_vestments'],
    respawnTime: 19,
    shape: 'archon',
  },

  // === APEX BOSS (Ring 3D Obsidian Sanctum) ===
  boss_cataclysm_weaver: {
    id: 'boss_cataclysm_weaver',
    bossId: 'cataclysm_weaver',
    name: 'Cataclysm Weaver',
    bossTitle: 'Obsidian Apex Sovereign · Drops Cataclysm Pyre',
    ring: 3,
    isBoss: true,
    element: 'fire',
    weakness: 'fire',
    elementArmor: { arcane: 0.26, lightning: 0.65, frost: 0.68 },
    perkType: 'power',
    perkAmount: 90,
    radius: 54,
    maxHp: 15500,
    damage: 142,
    moveSpeed: 96,
    attackRange: 300,
    attackCooldown: 1.4,
    aggroRange: 420,
    leashRange: 660,
    weaponDropChance: 1.0,
    armorDropChance: 0.85,
    weaponDropPool: ['fire_t3', 'frost_t3', 'lightning_t3', 'arcane_t3'],
    armorDropPool: ['armor_archmage_vestments'],
    guaranteedFirstWeaponId: 'fire_t3',
    guaranteedFirstArmorId: 'armor_archmage_vestments',
    respawnTime: 45,
    shape: 'boss_apex',
  },
};

export interface BossSpawnConfig {
  templateId: string;
  x: number;
  y: number;
}

export const BOSS_SPAWNS: BossSpawnConfig[] = [
  { templateId: 'boss_voltaic_warden', x: 930, y: -140 },
  { templateId: 'boss_glacial_sovereign', x: 1960, y: -280 },
  { templateId: 'boss_inferno_overlord', x: -1240, y: -1440 },
  { templateId: 'boss_cataclysm_weaver', x: 220, y: -3120 },
];

export interface TeleportTarget {
  id: string;
  label: string;
  x: number;
  y: number;
  category: 'land' | 'boss';
}

export const TELEPORT_TARGETS: TeleportTarget[] = [
  { id: 'tp_sanctuary', label: 'Sanctuary', x: 0, y: 45, category: 'land' },
  { id: 'tp_r1', label: 'R1 Meadow', x: 560, y: 80, category: 'land' },
  { id: 'tp_r2a', label: 'R2A Storm', x: 1650, y: 0, category: 'land' },
  { id: 'tp_r2b', label: 'R2B Frost', x: -640, y: 1560, category: 'land' },
  { id: 'tp_r2c', label: 'R2C Ashen', x: -1280, y: -1020, category: 'land' },
  { id: 'tp_r3a', label: 'R3A Tempest', x: 2950, y: 0, category: 'land' },
  { id: 'tp_r3b', label: 'R3B Permafrost', x: 0, y: 2950, category: 'land' },
  { id: 'tp_r3c', label: 'R3C Cinder', x: -2950, y: 0, category: 'land' },
  { id: 'tp_r3d', label: 'R3D Obsidian', x: 0, y: -2750, category: 'land' },
  { id: 'tp_b1', label: 'Boss 1 (Slot 2)', x: 740, y: -140, category: 'boss' },
  { id: 'tp_b2', label: 'Boss 2 (Slot 3)', x: 1740, y: -280, category: 'boss' },
  { id: 'tp_b3', label: 'Boss 3 (Slot 4)', x: -1040, y: -1360, category: 'boss' },
  { id: 'tp_b4', label: 'Apex Boss', x: 220, y: -2860, category: 'boss' },
];

export const PERK_CYCLE: PerkType[] = ['power', 'life', 'regen', 'armor'];

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function isNearWall(
  x: number,
  y: number,
  pad: number,
  walls: WorldWallsData,
): boolean {
  const dist = Math.hypot(x, y);
  const ang = Math.atan2(y, x);
  const normAng = ang < 0 ? ang + Math.PI * 2 : ang;

  for (const w of walls.arcWalls) {
    if (Math.abs(dist - w.radius) < w.thickness / 2 + pad) {
      let a = normAng;
      if (a < w.startAngle) a += Math.PI * 2;
      if (a >= w.startAngle - 0.04 && a <= w.endAngle + 0.04) {
        return true;
      }
    }
  }

  for (const rw of walls.radialWalls) {
    const vx = rw.x2 - rw.x1;
    const vy = rw.y2 - rw.y1;
    const lenSq = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((x - rw.x1) * vx + (y - rw.y1) * vy) / lenSq));
    const px = rw.x1 + vx * t;
    const py = rw.y1 + vy * t;
    if (Math.hypot(x - px, y - py) < rw.thickness / 2 + pad) {
      return true;
    }
  }
  return false;
}

export function generateWorldProps(walls: WorldWallsData): WorldProp[] {
  const props: WorldProp[] = [];
  const rand = createSeededRng(90421);
  let idx = 1;

  const isBlocked = (x: number, y: number, pad: number): boolean => {
    for (const s of SANCTUARIES) {
      if (Math.hypot(x - s.x, y - s.y) < s.radius + pad) return true;
    }
    for (const b of BOSS_SPAWNS) {
      if (Math.hypot(x - b.x, y - b.y) < 185 + pad) return true;
    }
    if (isNearWall(x, y, pad + 12, walls)) return true;
    for (const g of walls.gates) {
      if (Math.hypot(x - g.x, y - g.y) < 145) return true;
    }
    return false;
  };

  // 1. Sanctuary Courtyard Pillars with glowing emerald braziers
  for (const s of SANCTUARIES) {
    const count = s.isMain ? 8 : 4;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.PI / count;
      props.push({
        id: `prop_${idx++}`,
        kind: 'sanctuary_pillar',
        x: s.x + Math.cos(a) * (s.radius - 10),
        y: s.y + Math.sin(a) * (s.radius - 10),
        radius: 14,
        scale: s.isMain ? 1.1 : 0.85,
        rotation: a,
        solid: true,
        layer: 'tall',
        accentColor: '#34d399',
        seed: rand(),
      });
    }
  }

  // 2. Twin Gateway Obelisks framing every carved wall entryway
  for (const g of walls.gates) {
    const perpX = -Math.sin(g.angle);
    const perpY = Math.cos(g.angle);
    const offset = g.width / 2 + 12;
    for (const side of [-1, 1]) {
      props.push({
        id: `prop_${idx++}`,
        kind: 'gate_obelisk',
        x: g.x + perpX * offset * side,
        y: g.y + perpY * offset * side,
        radius: 18,
        scale: 1.25,
        rotation: g.angle,
        solid: true,
        layer: 'tall',
        accentColor: g.accentColor,
        seed: rand(),
      });
    }
  }

  // 3. Ground terrain features (ice lakes, lava fissures, moss patches, storm craters)
  const groundCount = 210;
  for (let i = 0; i < groundCount; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 310 + Math.sqrt(rand()) * (WORLD_RADIUS - 420);
    const x = Math.cos(a) * dist;
    const y = Math.sin(a) * dist;
    if (isBlocked(x, y, 22)) continue;

    const sector = getSectorAt(x, y);
    if (sector.theme === 'meadow') {
      props.push({
        id: `prop_${idx++}`,
        kind: rand() < 0.55 ? 'moss_patch' : 'meadow_tuft',
        x,
        y,
        radius: 28 + rand() * 36,
        scale: 0.85 + rand() * 0.65,
        rotation: rand() * Math.PI * 2,
        solid: false,
        layer: 'ground',
        accentColor: '#34d399',
        seed: rand(),
      });
    } else if (sector.theme === 'storm') {
      props.push({
        id: `prop_${idx++}`,
        kind: 'storm_crater',
        x,
        y,
        radius: 32 + rand() * 40,
        scale: 0.85 + rand() * 0.7,
        rotation: rand() * Math.PI * 2,
        solid: false,
        layer: 'ground',
        accentColor: '#38bdf8',
        seed: rand(),
      });
    } else if (sector.theme === 'frost') {
      props.push({
        id: `prop_${idx++}`,
        kind: 'ice_lake',
        x,
        y,
        radius: 50 + rand() * 58,
        scale: 0.9 + rand() * 0.65,
        rotation: rand() * Math.PI * 2,
        solid: false,
        layer: 'ground',
        accentColor: '#67e8f9',
        seed: rand(),
      });
    } else {
      props.push({
        id: `prop_${idx++}`,
        kind: 'lava_fissure',
        x,
        y,
        radius: 42 + rand() * 46,
        scale: 0.9 + rand() * 0.7,
        rotation: rand() * Math.PI * 2,
        solid: false,
        layer: 'ground',
        accentColor: sector.theme === 'obsidian' ? '#ef4444' : '#f97316',
        seed: rand(),
      });
    }
  }

  // 4. Tall biome landmarks (columns, storm pylons, frost pines, basalt/obsidian spires)
  const tallCount = 155;
  for (let i = 0; i < tallCount; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 360 + Math.sqrt(rand()) * (WORLD_RADIUS - 470);
    const x = Math.cos(a) * dist;
    const y = Math.sin(a) * dist;
    if (isBlocked(x, y, 56)) continue;
    if (props.some((p) => p.solid && Math.hypot(p.x - x, p.y - y) < 135)) continue;

    const sector = getSectorAt(x, y);
    if (sector.theme === 'meadow') {
      props.push({
        id: `prop_${idx++}`,
        kind: 'ruin_column',
        x,
        y,
        radius: 17,
        scale: 0.9 + rand() * 0.45,
        rotation: rand() * Math.PI * 2,
        solid: true,
        layer: 'tall',
        accentColor: '#94a3b8',
        seed: rand(),
      });
    } else if (sector.theme === 'storm') {
      props.push({
        id: `prop_${idx++}`,
        kind: 'storm_pylon',
        x,
        y,
        radius: 18,
        scale: 0.95 + rand() * 0.45,
        rotation: rand() * Math.PI * 2,
        solid: true,
        layer: 'tall',
        accentColor: '#38bdf8',
        seed: rand(),
      });
    } else if (sector.theme === 'frost') {
      props.push({
        id: `prop_${idx++}`,
        kind: rand() < 0.7 ? 'frost_pine' : 'frost_arch',
        x,
        y,
        radius: 19,
        scale: 0.95 + rand() * 0.45,
        rotation: rand() * Math.PI * 2,
        solid: true,
        layer: 'tall',
        accentColor: '#67e8f9',
        seed: rand(),
      });
    } else {
      props.push({
        id: `prop_${idx++}`,
        kind: sector.theme === 'obsidian' && rand() < 0.5 ? 'obsidian_monolith' : 'basalt_pillar',
        x,
        y,
        radius: 20,
        scale: 0.95 + rand() * 0.45,
        rotation: rand() * Math.PI * 2,
        solid: true,
        layer: 'tall',
        accentColor: sector.accentColor,
        seed: rand(),
      });
    }
  }

  return props;
}
