import type { ElementMeta, ElementType } from '../types';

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
export const RESISTANCE_MULTIPLIER = 0.6;

export function getElementDamageMultiplier(
  attackElement: ElementType,
  targetWeakness?: ElementType,
  targetResistance?: ElementType,
): { mult: number; relation: 'weak' | 'resist' | 'neutral' } {
  if (targetWeakness && attackElement === targetWeakness) {
    return { mult: WEAKNESS_MULTIPLIER, relation: 'weak' };
  }
  if (targetResistance && attackElement === targetResistance) {
    return { mult: RESISTANCE_MULTIPLIER, relation: 'resist' };
  }
  return { mult: 1, relation: 'neutral' };
}
