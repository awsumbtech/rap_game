import type { ElementArmorMap, ElementMeta, ElementType } from '../types';

export const ELEMENTS: Record<ElementType, ElementMeta> = {
  arcane: {
    id: 'arcane',
    name: 'Arcane',
    color: '#a855f7',
    glow: '#c084fc',
    core: '#f3e8ff',
    dark: '#4c1d95',
    shortLabel: 'ARC',
  },
  lightning: {
    id: 'lightning',
    name: 'Lightning',
    color: '#38bdf8',
    glow: '#7dd3fc',
    core: '#f0f9ff',
    dark: '#0c4a6e',
    shortLabel: 'LTN',
  },
  frost: {
    id: 'frost',
    name: 'Frost',
    color: '#22d3ee',
    glow: '#67e8f9',
    core: '#ecfeff',
    dark: '#164e63',
    shortLabel: 'FRS',
  },
  fire: {
    id: 'fire',
    name: 'Fire',
    color: '#f97316',
    glow: '#fb923c',
    core: '#fff7ed',
    dark: '#7c2d12',
    shortLabel: 'FIR',
  },
};

export const ELEMENT_ORDER: ElementType[] = ['arcane', 'lightning', 'frost', 'fire'];

export const WEAKNESS_MULTIPLIER = 1.65;

export function getElementDamageMultiplier(
  attackElement: ElementType,
  targetWeakness?: ElementType,
  targetArmor?: ElementArmorMap,
): { mult: number; relation: 'weak' | 'armored' | 'heavy_armor' | 'neutral' } {
  if (targetWeakness && attackElement === targetWeakness) {
    return { mult: WEAKNESS_MULTIPLIER, relation: 'weak' };
  }
  const armorMult = targetArmor?.[attackElement];
  if (typeof armorMult === 'number' && armorMult < 0.99) {
    return {
      mult: armorMult,
      relation: armorMult <= 0.45 ? 'heavy_armor' : 'armored',
    };
  }
  return { mult: 1, relation: 'neutral' };
}

export function getArmoredElements(armor?: ElementArmorMap): Array<{ element: ElementType; mult: number; heavy: boolean }> {
  if (!armor) return [];
  return ELEMENT_ORDER.filter((el) => typeof armor[el] === 'number' && (armor[el] as number) < 0.99).map((el) => ({
    element: el,
    mult: armor[el] as number,
    heavy: (armor[el] as number) <= 0.45,
  }));
}

export const PERK_META = {
  life: {
    id: 'life',
    name: 'Life',
    shortLabel: 'HP',
    color: '#34d399',
    bg: '#064e3b',
  },
  power: {
    id: 'power',
    name: 'Power',
    shortLabel: 'PWR',
    color: '#f59e0b',
    bg: '#78350f',
  },
  regen: {
    id: 'regen',
    name: 'Regen',
    shortLabel: 'REG',
    color: '#2dd4bf',
    bg: '#134e4a',
  },
  armor: {
    id: 'armor',
    name: 'Armor',
    shortLabel: 'ARM',
    color: '#60a5fa',
    bg: '#1e3a8a',
  },
} as const;
