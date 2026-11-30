import { ELEMENTS } from '../game/data/elements';
import type { ElementType, GearTier } from '../game/types';

export function getElementSvg(element: ElementType, tier: GearTier = 1, size = 28): string {
  const meta = ELEMENTS[element];
  const ring =
    tier >= 2
      ? `<circle cx="16" cy="16" r="13.2" fill="none" stroke="${meta.glow}" stroke-width="1.3" stroke-dasharray="${tier === 3 ? '4 2.5' : '2.5 4'}" opacity="0.9"/>`
      : '';
  const crown =
    tier === 3
      ? `<circle cx="16" cy="2.6" r="1.7" fill="${meta.core}"/><circle cx="27.6" cy="22.7" r="1.7" fill="${meta.core}"/><circle cx="4.4" cy="22.7" r="1.7" fill="${meta.core}"/>`
      : '';

  let body = '';
  if (element === 'arcane') {
    body =
      tier === 3
        ? `<polygon points="16,5 19,12 26,12 20.5,16.5 22.5,24 16,19.8 9.5,24 11.5,16.5 6,12 13,12" fill="${meta.color}" stroke="${meta.core}" stroke-width="1.3"/>`
        : `<polygon points="16,5.5 24,16 16,26.5 8,16" fill="${meta.color}" stroke="${meta.core}" stroke-width="1.5"/><circle cx="16" cy="16" r="3" fill="${meta.core}"/>`;
  } else if (element === 'lightning') {
    body = `<polygon points="18.2,4.5 9.8,17.2 15.6,17.2 13.4,27.5 22.8,14.2 16.8,14.2" fill="${meta.core}" stroke="${meta.color}" stroke-width="1.5" stroke-linejoin="round"/>`;
  } else if (element === 'frost') {
    body = `<g stroke="${meta.core}" stroke-width="1.8" stroke-linecap="round">
      <line x1="16" y1="5.5" x2="16" y2="26.5"/>
      <line x1="6.9" y1="10.8" x2="25.1" y2="21.2"/>
      <line x1="25.1" y1="10.8" x2="6.9" y2="21.2"/>
    </g>
    <circle cx="16" cy="16" r="4.2" fill="${meta.color}" stroke="${meta.core}" stroke-width="1.3"/>`;
  } else {
    body = `<path d="M16 4.8 C22.5 11.5 24 18.5 20.5 23.2 C18.8 25.5 13.2 25.5 11.5 23.2 C8 18.5 9.5 11.5 16 4.8 Z" fill="${meta.color}" stroke="#fef08a" stroke-width="1.4"/>
    <circle cx="16" cy="18.5" r="3.4" fill="#fffbeb"/>`;
  }

  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${ring}${crown}${body}</svg>`;
}

export function getArmorSvg(accentColor: string, tier: GearTier = 1, size = 26): string {
  const trim = tier === 3 ? '#fef08a' : tier === 2 ? '#e2e8f0' : '#94a3b8';
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 4 L26 8.2 V16.2 C26 22.3 21.6 26.7 16 28.5 C10.4 26.7 6 22.3 6 16.2 V8.2 Z" fill="${accentColor}33" stroke="${accentColor}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M16 8.2 L21.6 10.7 V16 C21.6 19.6 19.1 22.3 16 23.5 C12.9 22.3 10.4 19.6 10.4 16 V10.7 Z" fill="${accentColor}" opacity="0.72"/>
    <circle cx="16" cy="15.5" r="${tier === 3 ? 3.2 : 2.3}" fill="${trim}"/>
  </svg>`;
}
