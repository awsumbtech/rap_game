export type ElementType = 'arcane' | 'lightning' | 'frost' | 'fire';

export type GearTier = 1 | 2 | 3;

export type PerkType = 'life' | 'power' | 'regen' | 'armor';

export type ElementArmorMap = Partial<Record<ElementType, number>>;

export interface ElementMeta {
  id: ElementType;
  name: string;
  color: string;
  glow: string;
  core: string;
  dark: string;
  shortLabel: string;
}

export interface WeaponDefinition {
  id: string;
  name: string;
  element: ElementType;
  tier: GearTier;
  tagline: string;
  description: string;
  powerMult: number;
  baseDamage: number;
  cooldown: number;
  range: number;
  projectileSpeed: number; // 0 = instant arc (Lightning)
  boltCount?: number;
  pierce?: number;
  branchCount?: number;
  branchRange?: number;
  branchDecay?: number;
  secondaryBranch?: number;
  slowFactor?: number;
  slowDuration?: number;
  freezeChance?: number;
  freezeDuration?: number;
  frostbiteDpsRatio?: number;
  iceBurstRadius?: number;
  iceBurstRatio?: number;
  burnDpsRatio?: number;
  burnDuration?: number;
  burnSpreadRadius?: number;
  explosionRadius?: number;
  explosionRatio?: number;
}

export interface ArmorDefinition {
  id: string;
  name: string;
  tier: GearTier;
  tagline: string;
  description: string;
  bonusHp: number;
  bonusPower: number;
  bonusRegenPct: number;
  bonusArmor: number;
  resistElement?: ElementType;
  resistAmount?: number;
  boostElement?: ElementType;
  boostAmount?: number;
  accentColor: string;
}

export interface OwnedWeapon {
  uid: string;
  defId: string;
  acquiredAt: number;
  isNew?: boolean;
}

export interface OwnedArmor {
  uid: string;
  defId: string;
  acquiredAt: number;
  isNew?: boolean;
}

export type BiomeTheme = 'sanctuary' | 'meadow' | 'storm' | 'frost' | 'ash' | 'cinder' | 'obsidian';

export interface SectorBuff {
  id: string;
  label: string;
  description: string;
  hpMult?: number;
  damageMult?: number;
  speedMult?: number;
  attackRateMult?: number;
}

export interface SectorDefinition {
  id: string;
  ring: number;
  name: string;
  subtitle: string;
  difficultyRank: number;
  theme: BiomeTheme;
  innerRadius: number;
  outerRadius: number;
  startAngleDeg: number;
  endAngleDeg: number;
  groundColor: string;
  groundTint: string;
  accentColor: string;
  borderColor: string;
  weakness?: ElementType;
  elementArmor?: ElementArmorMap;
  buff?: SectorBuff;
}

export interface SanctuaryZone {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  isMain: boolean;
}

export interface WallArcSegment {
  id: string;
  radius: number;
  startAngle: number; // radians
  endAngle: number; // radians, always > startAngle
  thickness: number;
  accentColor: string;
}

export interface WallRadialSegment {
  id: string;
  angle: number; // radians
  innerRadius: number;
  outerRadius: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  accentColor: string;
}

export interface WallGateMarker {
  x: number;
  y: number;
  angle: number;
  width: number;
  accentColor: string;
}

export type PropKind =
  | 'sanctuary_pillar'
  | 'ruin_column'
  | 'meadow_tuft'
  | 'moss_patch'
  | 'storm_pylon'
  | 'storm_crater'
  | 'ice_lake'
  | 'frost_pine'
  | 'frost_arch'
  | 'lava_fissure'
  | 'basalt_pillar'
  | 'obsidian_monolith'
  | 'gate_obelisk';

export interface WorldProp {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  radius: number;
  scale: number;
  rotation: number;
  solid: boolean;
  layer: 'ground' | 'tall';
  accentColor: string;
  seed: number;
}

export interface BreakableTemplate {
  id: string;
  name: string;
  ring: number;
  shape: 'crystal' | 'monolith' | 'urn' | 'obelisk' | 'glacier' | 'core';
  radius: number;
  maxHp: number;
  perkType: PerkType;
  perkAmount: number;
  primaryColor: string;
  accentColor: string;
  weakness?: ElementType;
  elementArmor?: ElementArmorMap;
  respawnTime: number;
}

export interface BreakableEntity {
  id: string;
  templateId: string;
  x: number;
  y: number;
  hp: number;
  baseMaxHp: number;
  maxHp: number;
  radius: number;
  rotation: number;
  hitFlash: number;
  respawnTimer: number;
  spawnAnchorX: number;
  spawnAnchorY: number;
  perkType: PerkType;
  perkAmount: number;
  weakness?: ElementType;
  elementArmor?: ElementArmorMap;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  ring: number;
  isBoss: boolean;
  element: ElementType;
  weakness?: ElementType;
  elementArmor?: ElementArmorMap;
  perkType: PerkType;
  perkAmount: number;
  radius: number;
  maxHp: number;
  damage: number;
  moveSpeed: number;
  attackRange: number;
  attackCooldown: number;
  aggroRange: number;
  leashRange: number;
  weaponDropChance: number;
  armorDropChance: number;
  weaponDropPool: string[];
  armorDropPool: string[];
  bossId?: string;
  bossTitle?: string;
  unlocksSlotNumber?: number;
  guaranteedFirstWeaponId?: string;
  guaranteedFirstArmorId?: string;
  respawnTime: number;
  shape:
    | 'wisp'
    | 'sentinel'
    | 'stalker'
    | 'golem'
    | 'wraith'
    | 'knight'
    | 'fiend'
    | 'archon'
    | 'boss_lightning'
    | 'boss_frost'
    | 'boss_fire'
    | 'boss_apex';
}

export interface StatusEffects {
  slowTimer: number;
  slowFactor: number;
  freezeTimer: number;
  frostbiteDps: number;
  burnTimer: number;
  burnDps: number;
  burnSpreadRadius: number;
  burnSpreadTick: number;
}

export interface EnemyEntity {
  id: string;
  templateId: string;
  sectorId: string;
  x: number;
  y: number;
  spawnX: number;
  spawnY: number;
  vx: number;
  vy: number;
  hp: number;
  baseMaxHp: number;
  maxHp: number;
  baseDamage: number;
  damage: number;
  moveSpeed: number;
  attackCooldown: number;
  radius: number;
  perkType: PerkType;
  perkAmount: number;
  weakness?: ElementType;
  elementArmor?: ElementArmorMap;
  buffLabel?: string;
  attackTimer: number;
  specialTimer: number;
  hitFlash: number;
  facing: number;
  aggro: boolean;
  dead: boolean;
  respawnTimer: number;
  status: StatusEffects;
  telegraph?: {
    kind: 'ring' | 'bolts' | 'meteor' | 'nova';
    x: number;
    y: number;
    radius: number;
    timer: number;
    duration: number;
    damage: number;
    element: ElementType;
    angle?: number;
  };
}

export interface Projectile {
  id: string;
  fromPlayer: boolean;
  element: ElementType;
  weaponDefId?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  pierceLeft: number;
  hitIds: Set<string>;
  slowFactor?: number;
  slowDuration?: number;
  freezeChance?: number;
  freezeDuration?: number;
  frostbiteDpsRatio?: number;
  iceBurstRadius?: number;
  iceBurstRatio?: number;
  burnDpsRatio?: number;
  burnDuration?: number;
  burnSpreadRadius?: number;
  explosionRadius?: number;
  explosionRatio?: number;
  targetId?: string;
}

export interface LightningArcEffect {
  points: Array<{ x: number; y: number }>;
  color: string;
  coreColor: string;
  width: number;
  life: number;
  maxLife: number;
}

export interface RingEffect {
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  color: string;
  fillAlpha: number;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'diamond' | 'shard' | 'spark';
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  bold?: boolean;
}

export interface LootDrop {
  id: string;
  kind: 'weapon' | 'armor';
  defId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  label: string;
  tier: GearTier;
  bobPhase: number;
  life: number;
}

export interface FloatingWeaponRuntime {
  slotIndex: number;
  x: number;
  y: number;
  cooldownTimer: number;
  maxCooldown: number;
  recoil: number;
  angle: number;
}

export interface DebugConfig {
  difficultyMult: number; // 0.25 .. 5.0 (scales enemy HP, enemy dmg, and object HP)
  objectToughnessMult: number; // 0.25 .. 6.0 (extra multiplier specifically on breakable objects)
  perkGainMult: number; // 0.5 .. 10.0 (scales stat perk gains per kill)
  godMode: boolean;
  showDebugOverlay: boolean;
  moveSpeed: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  radius: number;
  hp: number;
  baseMaxHp: number;
  basePower: number;
  baseRegen: number; // flat HP/s passive regen earned from Regen perk kills
  baseArmor: number; // flat Armor earned from Armor perk kills
  moveSpeed: number;
  unlockedSlots: number;
  equippedWeaponUids: Array<string | null>;
  equippedArmorUid: string | null;
  weapons: OwnedWeapon[];
  armors: OwnedArmor[];
  defeatedBossIds: string[];
  hitFlash: number;
  inSanctuary: boolean;
  sanctuaryName: string | null;
  kills: number;
  objectsBroken: number;
}

export interface ToastNotification {
  id: string;
  title: string;
  subtitle: string;
  accentColor: string;
  createdAt: number;
  duration: number;
}

export interface SaveData {
  version: number;
  baseMaxHp: number;
  basePower: number;
  baseRegen: number;
  baseArmor: number;
  unlockedSlots: number;
  equippedWeaponUids: Array<string | null>;
  equippedArmorUid: string | null;
  weapons: OwnedWeapon[];
  armors: OwnedArmor[];
  defeatedBossIds: string[];
  kills: number;
  objectsBroken: number;
  difficultyMult?: number;
  objectToughnessMult?: number;
  perkGainMult?: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  power: number;
  armor: number;
  armorReductionPct: number;
  regenPerSec: number;
  inSanctuary: boolean;
  sanctuaryName: string | null;
  sectorId: string;
  sectorRing: number;
  sectorName: string;
  sectorSubtitle: string;
  sectorAccent: string;
  sectorWeakness?: ElementType;
  sectorArmor?: ElementArmorMap;
  sectorBuffLabel?: string;
  unlockedSlots: number;
  equippedWeaponUids: Array<string | null>;
  equippedArmorUid: string | null;
  slotCooldowns: Array<{ ratio: number; ready: boolean }>;
  weapons: OwnedWeapon[];
  armors: OwnedArmor[];
  defeatedBossIds: string[];
  kills: number;
  objectsBroken: number;
  unreadGearCount: number;
  playerX: number;
  playerY: number;
  fps: number;
  debug: DebugConfig;
  nearestBoss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    weakness?: ElementType;
    elementArmor?: ElementArmorMap;
    element: ElementType;
  } | null;
}
