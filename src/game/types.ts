export type ElementType = 'arcane' | 'lightning' | 'frost' | 'fire';

export type GearTier = 1 | 2 | 3;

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
  // Arcane traits
  boltCount?: number;
  pierce?: number;
  // Lightning traits
  branchCount?: number;
  branchRange?: number;
  branchDecay?: number;
  secondaryBranch?: number;
  // Frost traits
  slowFactor?: number; // e.g. 0.45 reduces enemy attack speed & move speed
  slowDuration?: number;
  freezeChance?: number;
  freezeDuration?: number;
  frostbiteDpsRatio?: number;
  iceBurstRadius?: number;
  iceBurstRatio?: number;
  // Fire traits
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
  bonusRegenPct: number; // % of max HP per second
  resistElement?: ElementType;
  resistAmount?: number; // 0..0.6
  boostElement?: ElementType;
  boostAmount?: number; // 0..0.5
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

export interface ZoneDefinition {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  innerRadius: number;
  outerRadius: number;
  groundColor: string;
  accentColor: string;
  ringColor: string;
}

export interface SanctuaryZone {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  isMain: boolean;
}

export interface BreakableTemplate {
  id: string;
  name: string;
  zoneIndex: number;
  shape: 'crystal' | 'monolith' | 'urn' | 'obelisk' | 'glacier' | 'core';
  radius: number;
  maxHp: number;
  powerGain: number;
  hpGain: number;
  primaryColor: string;
  accentColor: string;
  weakness?: ElementType;
  respawnTime: number;
}

export interface BreakableEntity {
  id: string;
  templateId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  rotation: number;
  hitFlash: number;
  respawnTimer: number; // >0 means currently broken & waiting to respawn
  spawnAnchorX: number;
  spawnAnchorY: number;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  zoneIndex: number;
  isBoss: boolean;
  element: ElementType;
  weakness: ElementType;
  resistance?: ElementType;
  radius: number;
  maxHp: number;
  damage: number;
  moveSpeed: number;
  attackRange: number;
  attackCooldown: number;
  aggroRange: number;
  leashRange: number;
  powerGain: number;
  hpGain: number;
  weaponDropChance: number;
  armorDropChance: number;
  weaponDropPool: string[];
  armorDropPool: string[];
  // Boss-specific
  bossId?: string;
  bossTitle?: string;
  unlocksSlotNumber?: number; // 2, 3, or 4
  guaranteedFirstWeaponId?: string;
  guaranteedFirstArmorId?: string;
  respawnTime: number;
  shape: 'wisp' | 'sentinel' | 'stalker' | 'golem' | 'wraith' | 'knight' | 'fiend' | 'archon' | 'boss_lightning' | 'boss_frost' | 'boss_fire' | 'boss_apex';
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
  x: number;
  y: number;
  spawnX: number;
  spawnY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  attackTimer: number;
  specialTimer: number;
  hitFlash: number;
  facing: number;
  aggro: boolean;
  dead: boolean;
  respawnTimer: number;
  status: StatusEffects;
  // Boss telegraphing state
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
  // Element behavior payload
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
  moveSpeed: number;
  unlockedSlots: number; // starts at 1, up to 4
  equippedWeaponUids: Array<string | null>; // length 4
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
  unlockedSlots: number;
  equippedWeaponUids: Array<string | null>;
  equippedArmorUid: string | null;
  weapons: OwnedWeapon[];
  armors: OwnedArmor[];
  defeatedBossIds: string[];
  kills: number;
  objectsBroken: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  power: number;
  regenPerSec: number;
  inSanctuary: boolean;
  sanctuaryName: string | null;
  zoneName: string;
  zoneSubtitle: string;
  zoneAccent: string;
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
  nearestBoss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    weakness: ElementType;
    resistance?: ElementType;
    element: ElementType;
  } | null;
}
