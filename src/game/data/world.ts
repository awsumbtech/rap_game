import type {
  BreakableTemplate,
  EnemyTemplate,
  SanctuaryZone,
  SectorDefinition,
  WorldProp,
} from '../types';

export const WORLD_RADIUS = 2950;
export const RING_RADII = [230, 980, 1860, WORLD_RADIUS] as const;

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
    outerRadius: 230,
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
    subtitle: 'Neutral Inner Circle · No Weaknesses or Armor · Boss 1 East',
    difficultyRank: 1,
    theme: 'meadow',
    innerRadius: 230,
    outerRadius: 980,
    startAngleDeg: 0,
    endAngleDeg: 360,
    groundColor: '#111b20',
    groundTint: '#162429',
    accentColor: '#94a3b8',
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },

  // === RING 2: 3 PROGRESSIVE ELEMENTAL SECTORS (120° EACH) ===
  {
    id: 'ring2_stormglass',
    ring: 2,
    name: 'Ring 2A · Stormglass Basin',
    subtitle: 'Lightning-Weak · Armored vs Arcane · Boss 2 East',
    difficultyRank: 2,
    theme: 'storm',
    innerRadius: 980,
    outerRadius: 1860,
    startAngleDeg: -60,
    endAngleDeg: 60,
    groundColor: '#0f1829',
    groundTint: '#14243e',
    accentColor: '#38bdf8',
    borderColor: 'rgba(56, 189, 248, 0.35)',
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
    innerRadius: 980,
    outerRadius: 1860,
    startAngleDeg: 60,
    endAngleDeg: 180,
    groundColor: '#0e1d2b',
    groundTint: '#132a3c',
    accentColor: '#22d3ee',
    borderColor: 'rgba(34, 211, 238, 0.35)',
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
    innerRadius: 980,
    outerRadius: 1860,
    startAngleDeg: 180,
    endAngleDeg: 300,
    groundColor: '#1a151c',
    groundTint: '#251a22',
    accentColor: '#fb923c',
    borderColor: 'rgba(251, 146, 60, 0.34)',
    weakness: 'frost',
    elementArmor: { arcane: 0.42, lightning: 0.7 },
    buff: {
      id: 'ember_touched',
      label: 'Ember-Touched',
      description: 'Scorching strikes deal +12% damage.',
      damageMult: 1.12,
    },
  },

  // === RING 3: 4 PROGRESSIVE OUTER CRUCIBLE SECTORS (90° EACH) ===
  {
    id: 'ring3_tempest',
    ring: 3,
    name: 'Ring 3A · High Tempest Spires',
    subtitle: 'Lightning-Weak · Heavy Arcane Armor · High Storm Loot',
    difficultyRank: 5,
    theme: 'storm',
    innerRadius: 1860,
    outerRadius: WORLD_RADIUS,
    startAngleDeg: -45,
    endAngleDeg: 45,
    groundColor: '#0c1526',
    groundTint: '#152744',
    accentColor: '#7dd3fc',
    borderColor: 'rgba(125, 211, 252, 0.4)',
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
    innerRadius: 1860,
    outerRadius: WORLD_RADIUS,
    startAngleDeg: 45,
    endAngleDeg: 135,
    groundColor: '#0b1a28',
    groundTint: '#112c40',
    accentColor: '#67e8f9',
    borderColor: 'rgba(103, 232, 249, 0.4)',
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
    innerRadius: 1860,
    outerRadius: WORLD_RADIUS,
    startAngleDeg: 135,
    endAngleDeg: 225,
    groundColor: '#1d1213',
    groundTint: '#2b1617',
    accentColor: '#f97316',
    borderColor: 'rgba(249, 115, 22, 0.42)',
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
    innerRadius: 1860,
    outerRadius: WORLD_RADIUS,
    startAngleDeg: 225,
    endAngleDeg: 315,
    groundColor: '#181018',
    groundTint: '#281524',
    accentColor: '#ef4444',
    borderColor: 'rgba(239, 68, 68, 0.42)',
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
    radius: 230,
    isMain: true,
  },
  {
    id: 'wayshrine_southeast',
    name: 'Storm-Frost Wayshrine',
    x: 720,
    y: 1245,
    radius: 135,
    isMain: false,
  },
  {
    id: 'wayshrine_west',
    name: 'Cinderborder Wayshrine',
    x: -1440,
    y: 120,
    radius: 135,
    isMain: false,
  },
  {
    id: 'wayshrine_northeast',
    name: 'Spiregate Wayshrine',
    x: 1180,
    y: -1500,
    radius: 140,
    isMain: false,
  },
];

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
  if (dist <= 230) return SECTORS[0];
  if (dist <= 980) return SECTORS[1];

  const angleDeg = (Math.atan2(y, x) * 180) / Math.PI;
  const ring = dist <= 1860 ? 2 : 3;
  for (const s of SECTORS) {
    if (s.ring === ring && isAngleInSector(angleDeg, s.startAngleDeg, s.endAngleDeg)) {
      return s;
    }
  }
  return SECTORS[SECTORS.length - 1];
}

export const BREAKABLES: Record<string, BreakableTemplate> = {
  // === RING 1 (NEUTRAL — ZERO WEAKNESS, ZERO ARMOR) ===
  arcane_crystal: {
    id: 'arcane_crystal',
    name: 'Arcane Crystal',
    ring: 1,
    shape: 'crystal',
    radius: 18,
    maxHp: 28,
    powerGain: 1.5,
    hpGain: 4,
    primaryColor: '#a855f7',
    accentColor: '#e9d5ff',
    respawnTime: 10,
  },
  vitality_monolith: {
    id: 'vitality_monolith',
    name: 'Vitality Monolith',
    ring: 1,
    shape: 'monolith',
    radius: 22,
    maxHp: 46,
    powerGain: 1,
    hpGain: 10,
    primaryColor: '#10b981',
    accentColor: '#a7f3d0',
    respawnTime: 12,
  },
  runic_urn: {
    id: 'runic_urn',
    name: 'Runic Urn',
    ring: 1,
    shape: 'urn',
    radius: 19,
    maxHp: 62,
    powerGain: 2.5,
    hpGain: 7,
    primaryColor: '#818cf8',
    accentColor: '#e0e7ff',
    respawnTime: 13,
  },

  // === RING 2 (INHERITS SECTOR WEAKNESS & ARMOR) ===
  storm_quartz: {
    id: 'storm_quartz',
    name: 'Storm Quartz',
    ring: 2,
    shape: 'crystal',
    radius: 22,
    maxHp: 175,
    powerGain: 4.5,
    hpGain: 15,
    primaryColor: '#38bdf8',
    accentColor: '#e0f2fe',
    respawnTime: 14,
  },
  aether_obelisk: {
    id: 'aether_obelisk',
    name: 'Aether Obelisk',
    ring: 2,
    shape: 'obelisk',
    radius: 26,
    maxHp: 265,
    powerGain: 5.5,
    hpGain: 25,
    primaryColor: '#6366f1',
    accentColor: '#c7d2fe',
    respawnTime: 16,
  },
  cryo_pillar: {
    id: 'cryo_pillar',
    name: 'Cryo Pillar',
    ring: 2,
    shape: 'glacier',
    radius: 24,
    maxHp: 340,
    powerGain: 6.5,
    hpGain: 28,
    primaryColor: '#22d3ee',
    accentColor: '#cffafe',
    respawnTime: 15,
  },
  ashen_urn: {
    id: 'ashen_urn',
    name: 'Ashen Relic',
    ring: 2,
    shape: 'urn',
    radius: 24,
    maxHp: 440,
    powerGain: 8,
    hpGain: 34,
    primaryColor: '#fb923c',
    accentColor: '#ffedd5',
    respawnTime: 16,
  },

  // === RING 3 (OUTER CRUCIBLE — BIG STAT GAINS) ===
  tempest_crystal: {
    id: 'tempest_crystal',
    name: 'Tempest Spire',
    ring: 3,
    shape: 'obelisk',
    radius: 26,
    maxHp: 780,
    powerGain: 12,
    hpGain: 48,
    primaryColor: '#0ea5e9',
    accentColor: '#e0f2fe',
    respawnTime: 16,
  },
  glacier_heart: {
    id: 'glacier_heart',
    name: 'Glacier Heart',
    ring: 3,
    shape: 'glacier',
    radius: 28,
    maxHp: 1120,
    powerGain: 15,
    hpGain: 64,
    primaryColor: '#06b6d4',
    accentColor: '#ecfeff',
    respawnTime: 17,
  },
  magma_relic: {
    id: 'magma_relic',
    name: 'Magma Relic',
    ring: 3,
    shape: 'core',
    radius: 28,
    maxHp: 1680,
    powerGain: 20,
    hpGain: 85,
    primaryColor: '#f97316',
    accentColor: '#ffedd5',
    respawnTime: 18,
  },
  solar_core: {
    id: 'solar_core',
    name: 'Obsidian Solar Core',
    ring: 3,
    shape: 'core',
    radius: 31,
    maxHp: 2350,
    powerGain: 28,
    hpGain: 120,
    primaryColor: '#ef4444',
    accentColor: '#fef08a',
    respawnTime: 21,
  },
};

export const ENEMIES: Record<string, EnemyTemplate> = {
  // === RING 1: COMPLETELY NEUTRAL (NO WEAKNESS, NO ARMOR, NO BUFF) ===
  glimmer_wisp: {
    id: 'glimmer_wisp',
    name: 'Meadow Wisp',
    ring: 1,
    isBoss: false,
    element: 'arcane',
    radius: 16,
    maxHp: 72,
    damage: 11,
    moveSpeed: 96,
    attackRange: 168,
    attackCooldown: 1.75,
    aggroRange: 260,
    leashRange: 430,
    powerGain: 2.2,
    hpGain: 6,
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
    radius: 22,
    maxHp: 140,
    damage: 15,
    moveSpeed: 76,
    attackRange: 44,
    attackCooldown: 1.48,
    aggroRange: 255,
    leashRange: 440,
    powerGain: 3.5,
    hpGain: 11,
    weaponDropChance: 0.22,
    armorDropChance: 0.2,
    weaponDropPool: ['arcane_t2'],
    armorDropPool: ['armor_arcane_shroud', 'armor_storm_mantle'],
    respawnTime: 16,
    shape: 'sentinel',
  },

  // === BOSS 1 (Ring 1 Gateway — Neutral so Starter Arcane beats him → Unlocks Slot 2 + Lightning) ===
  boss_voltaic_warden: {
    id: 'boss_voltaic_warden',
    bossId: 'voltaic_warden',
    name: 'Voltaic Warden',
    bossTitle: 'Ring 1 Guardian · Unlocks Slot 2 & Lightning',
    ring: 1,
    isBoss: true,
    element: 'lightning',
    radius: 40,
    maxHp: 620,
    damage: 23,
    moveSpeed: 84,
    attackRange: 230,
    attackCooldown: 1.65,
    aggroRange: 330,
    leashRange: 520,
    powerGain: 15,
    hpGain: 42,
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

  // === RING 2A (Stormglass — Weak: Lightning, Armored: Arcane) ===
  arc_stalker: {
    id: 'arc_stalker',
    name: 'Stormglass Stalker',
    ring: 2,
    isBoss: false,
    element: 'lightning',
    radius: 19,
    maxHp: 300,
    damage: 25,
    moveSpeed: 120,
    attackRange: 48,
    attackCooldown: 1.3,
    aggroRange: 295,
    leashRange: 490,
    powerGain: 6.5,
    hpGain: 18,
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
    radius: 26,
    maxHp: 460,
    damage: 32,
    moveSpeed: 74,
    attackRange: 205,
    attackCooldown: 1.8,
    aggroRange: 305,
    leashRange: 510,
    powerGain: 8.5,
    hpGain: 26,
    weaponDropChance: 0.26,
    armorDropChance: 0.22,
    weaponDropPool: ['lightning_t2', 'arcane_t3'],
    armorDropPool: ['armor_frost_ward', 'armor_tempest_raiment'],
    respawnTime: 17,
    shape: 'golem',
  },

  // === BOSS 2 (Ring 2A — Weak: Lightning, Armored: Arcane → Unlocks Slot 3 + Frost) ===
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
    radius: 44,
    maxHp: 1950,
    damage: 42,
    moveSpeed: 82,
    attackRange: 250,
    attackCooldown: 1.6,
    aggroRange: 350,
    leashRange: 560,
    powerGain: 28,
    hpGain: 85,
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

  // === RING 2B & 2C (Frost-Weak Sectors — Armored vs Arcane & Light vs Lightning) ===
  rime_wraith: {
    id: 'rime_wraith',
    name: 'Frostveil Wraith',
    ring: 2,
    isBoss: false,
    element: 'frost',
    radius: 21,
    maxHp: 620,
    damage: 40,
    moveSpeed: 112,
    attackRange: 215,
    attackCooldown: 1.6,
    aggroRange: 310,
    leashRange: 520,
    powerGain: 10.5,
    hpGain: 32,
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
    radius: 26,
    maxHp: 940,
    damage: 52,
    moveSpeed: 86,
    attackRange: 56,
    attackCooldown: 1.4,
    aggroRange: 315,
    leashRange: 530,
    powerGain: 14,
    hpGain: 44,
    weaponDropChance: 0.26,
    armorDropChance: 0.2,
    weaponDropPool: ['frost_t2', 'lightning_t3', 'arcane_t3'],
    armorDropPool: ['armor_cinder_aegis', 'armor_permafrost_regalia'],
    respawnTime: 17,
    shape: 'knight',
  },

  // === BOSS 3 (Ring 2C — Weak: Frost, Heavy Arcane Armor, Light Lightning Armor → Unlocks Slot 4 + Fire) ===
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
    radius: 48,
    maxHp: 4900,
    damage: 72,
    moveSpeed: 88,
    attackRange: 270,
    attackCooldown: 1.5,
    aggroRange: 375,
    leashRange: 600,
    powerGain: 48,
    hpGain: 150,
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

  // === RING 3 (OUTER CRUCIBLE — 4 PROGRESSIVE SECTORS) ===
  tempest_archon: {
    id: 'tempest_archon',
    name: 'Tempest Sovereign',
    ring: 3,
    isBoss: false,
    element: 'lightning',
    radius: 25,
    maxHp: 1550,
    damage: 68,
    moveSpeed: 118,
    attackRange: 235,
    attackCooldown: 1.45,
    aggroRange: 340,
    leashRange: 560,
    powerGain: 19,
    hpGain: 58,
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
    radius: 28,
    maxHp: 2250,
    damage: 82,
    moveSpeed: 86,
    attackRange: 225,
    attackCooldown: 1.5,
    aggroRange: 340,
    leashRange: 560,
    powerGain: 24,
    hpGain: 74,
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
    radius: 23,
    maxHp: 3100,
    damage: 98,
    moveSpeed: 124,
    attackRange: 235,
    attackCooldown: 1.4,
    aggroRange: 350,
    leashRange: 580,
    powerGain: 30,
    hpGain: 92,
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
    radius: 29,
    maxHp: 4400,
    damage: 118,
    moveSpeed: 94,
    attackRange: 260,
    attackCooldown: 1.45,
    aggroRange: 365,
    leashRange: 600,
    powerGain: 38,
    hpGain: 120,
    weaponDropChance: 0.3,
    armorDropChance: 0.25,
    weaponDropPool: ['fire_t2', 'fire_t3', 'frost_t3', 'lightning_t3'],
    armorDropPool: ['armor_archmage_vestments'],
    respawnTime: 19,
    shape: 'archon',
  },

  // === APEX BOSS (Ring 3D Obsidian Sanctum — Fire-Weak, Very Armored vs Arcane, Light vs Ltn/Frost) ===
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
    radius: 54,
    maxHp: 14200,
    damage: 142,
    moveSpeed: 96,
    attackRange: 300,
    attackCooldown: 1.4,
    aggroRange: 420,
    leashRange: 660,
    powerGain: 110,
    hpGain: 340,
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
  { templateId: 'boss_voltaic_warden', x: 820, y: -90 },
  { templateId: 'boss_glacial_sovereign', x: 1520, y: -260 },
  { templateId: 'boss_inferno_overlord', x: -1160, y: -1020 },
  { templateId: 'boss_cataclysm_weaver', x: 160, y: -2420 },
];

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateWorldProps(): WorldProp[] {
  const props: WorldProp[] = [];
  const rand = createSeededRng(90421);
  let idx = 1;

  const isBlocked = (x: number, y: number, pad: number): boolean => {
    for (const s of SANCTUARIES) {
      if (Math.hypot(x - s.x, y - s.y) < s.radius + pad) return true;
    }
    for (const b of BOSS_SPAWNS) {
      if (Math.hypot(x - b.x, y - b.y) < 175 + pad) return true;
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

  // 2. Twin Gateway Obelisks along Ring 1→2 (r=980) and Ring 2→3 (r=1860) road thresholds
  const gateAngles = [0, 120, 240];
  for (const deg of gateAngles) {
    const rad = (deg * Math.PI) / 180;
    const spread = 0.065;
    for (const side of [-1, 1]) {
      const a = rad + side * spread;
      props.push({
        id: `prop_${idx++}`,
        kind: 'gate_obelisk',
        x: Math.cos(a) * 980,
        y: Math.sin(a) * 980,
        radius: 16,
        scale: 1.15,
        rotation: rad,
        solid: true,
        layer: 'tall',
        accentColor: '#cbd5e1',
        seed: rand(),
      });
    }
  }

  const outerGateAngles = [0, 90, 180, 270];
  for (const deg of outerGateAngles) {
    const rad = (deg * Math.PI) / 180;
    const spread = 0.042;
    const sector = getSectorAt(Math.cos(rad) * 2050, Math.sin(rad) * 2050);
    for (const side of [-1, 1]) {
      const a = rad + side * spread;
      props.push({
        id: `prop_${idx++}`,
        kind: 'gate_obelisk',
        x: Math.cos(a) * 1860,
        y: Math.sin(a) * 1860,
        radius: 18,
        scale: 1.3,
        rotation: rad,
        solid: true,
        layer: 'tall',
        accentColor: sector.accentColor,
        seed: rand(),
      });
    }
  }

  // 3. Ground terrain features (ice lakes, lava fissures, moss patches, storm craters) — non-colliding
  const groundCount = 145;
  for (let i = 0; i < groundCount; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 285 + Math.sqrt(rand()) * (WORLD_RADIUS - 390);
    const x = Math.cos(a) * dist;
    const y = Math.sin(a) * dist;
    if (isBlocked(x, y, 20)) continue;

    const sector = getSectorAt(x, y);
    if (sector.theme === 'meadow') {
      props.push({
        id: `prop_${idx++}`,
        kind: rand() < 0.55 ? 'moss_patch' : 'meadow_tuft',
        x,
        y,
        radius: 26 + rand() * 34,
        scale: 0.8 + rand() * 0.65,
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
        radius: 30 + rand() * 38,
        scale: 0.8 + rand() * 0.7,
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
        radius: 46 + rand() * 54,
        scale: 0.9 + rand() * 0.65,
        rotation: rand() * Math.PI * 2,
        solid: false,
        layer: 'ground',
        accentColor: '#67e8f9',
        seed: rand(),
      });
    } else {
      // ash, cinder, obsidian
      props.push({
        id: `prop_${idx++}`,
        kind: 'lava_fissure',
        x,
        y,
        radius: 38 + rand() * 44,
        scale: 0.85 + rand() * 0.7,
        rotation: rand() * Math.PI * 2,
        solid: false,
        layer: 'ground',
        accentColor: sector.theme === 'obsidian' ? '#ef4444' : '#f97316',
        seed: rand(),
      });
    }
  }

  // 4. Tall architectural / natural biome landmarks (solid pillars/pylons/pines/columns)
  const tallCount = 110;
  for (let i = 0; i < tallCount; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 340 + Math.sqrt(rand()) * (WORLD_RADIUS - 440);
    const x = Math.cos(a) * dist;
    const y = Math.sin(a) * dist;
    if (isBlocked(x, y, 55)) continue;
    // Keep clear of existing tall props
    if (props.some((p) => p.solid && Math.hypot(p.x - x, p.y - y) < 125)) continue;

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
