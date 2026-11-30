import { ELEMENT_ORDER, ELEMENTS, getArmoredElements } from '../game/data/elements';
import { ARMORS, BOSS_SLOT_UNLOCK_NAMES, WEAPONS } from '../game/data/gear';
import type { GameEngine } from '../game/engine/GameEngine';
import type { Renderer } from '../game/render/Renderer';
import type { HudSnapshot, ToastNotification } from '../game/types';
import { getArmorSvg, getElementSvg } from './icons';

export class HudController {
  private bagOpen = false;
  private bagTab: 'weapons' | 'armor' = 'weapons';
  private selectedSlotIndex = 0;
  private helpOpen = false;
  private resetConfirmUntil = 0;

  // Cached DOM refs
  private hpFill!: HTMLElement;
  private hpText!: HTMLElement;
  private regenBadge!: HTMLElement;
  private powerText!: HTMLElement;
  private statsSubText!: HTMLElement;
  private zoneNameEl!: HTMLElement;
  private zoneSubEl!: HTMLElement;
  private zonePillsEl!: HTMLElement;
  private bossBarWrap!: HTMLElement;
  private bossNameEl!: HTMLElement;
  private bossTitleEl!: HTMLElement;
  private bossHpFill!: HTMLElement;
  private bossHpText!: HTMLElement;
  private bossMatchupEl!: HTMLElement;
  private dockSlotsEl!: HTMLElement;
  private dockArmorEl!: HTMLElement;
  private bagUnreadBadge!: HTMLElement;
  private bagModal!: HTMLElement;
  private bagBody!: HTMLElement;
  private bagSlotStrip!: HTMLElement;
  private toastContainer!: HTMLElement;
  private helpModal!: HTMLElement;
  private muteBtn!: HTMLButtonElement;
  private mapBtn!: HTMLButtonElement;
  private resetBtn!: HTMLButtonElement;

  private lastDockSignature = '';
  private lastSectorSig = '';

  private root: HTMLElement;
  private engine: GameEngine;
  private renderer: Renderer;

  constructor(root: HTMLElement, engine: GameEngine, renderer: Renderer) {
    this.root = root;
    this.engine = engine;
    this.renderer = renderer;
    this.buildShell();
    this.engine.setToastListener((toast) => this.showToast(toast));
    this.update(this.engine.getHudSnapshot());
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <div class="hud-top-left" aria-label="Character status">
        <div class="status-card">
          <div class="hp-row">
            <span class="hp-label">VITALITY</span>
            <span class="hp-value" id="hud-hp-text">120 / 120</span>
            <span class="regen-pill" id="hud-regen-badge">+24/s · Sanctuary</span>
          </div>
          <div class="hp-track">
            <div class="hp-fill" id="hud-hp-fill"></div>
          </div>
          <div class="stat-row">
            <div class="stat-chip">
              <span class="stat-key">SPELL POWER</span>
              <span class="stat-val" id="hud-power-text">12</span>
            </div>
            <div class="stat-meta" id="hud-stats-sub">0 broken · 0 slain</div>
          </div>
        </div>
        <div class="zone-strip">
          <div class="zone-name" id="hud-zone-name">Sanctuary Heart</div>
          <div class="zone-sub" id="hud-zone-sub">Safe Courtyard · Rapid Arcane Healing</div>
          <div class="zone-pills" id="hud-zone-pills"></div>
        </div>
      </div>

      <div class="boss-bar-wrap hidden" id="hud-boss-wrap">
        <div class="boss-header">
          <div>
            <div class="boss-name" id="hud-boss-name">Voltaic Warden</div>
            <div class="boss-title" id="hud-boss-title"></div>
          </div>
          <div class="boss-matchup" id="hud-boss-matchup"></div>
        </div>
        <div class="boss-track">
          <div class="boss-fill" id="hud-boss-fill"></div>
          <span class="boss-hp-text" id="hud-boss-hp-text">640 / 640</span>
        </div>
      </div>

      <div class="hud-top-right">
        <button class="icon-btn" id="btn-mute" title="Toggle Sound">SFX On</button>
        <button class="icon-btn" id="btn-map" title="Toggle Minimap">Map</button>
        <button class="icon-btn" id="btn-help" title="Controls & Guide">?</button>
        <button class="icon-btn danger" id="btn-reset" title="Reset Progress">Reset</button>
      </div>

      <div class="toast-stack" id="hud-toasts"></div>

      <div class="hud-bottom-dock">
        <div class="dock-slots" id="dock-slots"></div>
        <div class="dock-divider"></div>
        <button class="dock-armor-btn" id="dock-armor" title="Equipped Armor — Click to open Bag"></button>
        <button class="dock-bag-btn" id="btn-bag" title="Open Bag (B)">
          <span class="bag-label">BAG</span>
          <span class="bag-key">B</span>
          <span class="unread-dot hidden" id="bag-unread-badge">0</span>
        </button>
      </div>

      <div class="modal-backdrop hidden" id="bag-modal" role="dialog" aria-modal="true" aria-label="Arcane Bag">
        <div class="bag-panel">
          <div class="bag-header">
            <div>
              <h2>Arcane Bag</h2>
              <p class="bag-subtitle">All collected weapons &amp; armor stay here — swap freely to exploit sector weaknesses.</p>
            </div>
            <button class="close-btn" id="btn-bag-close" aria-label="Close Bag">✕</button>
          </div>

          <div class="bag-tabs">
            <button class="tab-btn active" data-tab="weapons" id="tab-weapons">Weapons</button>
            <button class="tab-btn" data-tab="armor" id="tab-armor">Armor &amp; Wards</button>
            <div class="matchup-hint">Weak: <strong>1.65×</strong> · Armor: <strong>0.7×</strong> · Heavy Armor: <strong>0.3×</strong></div>
          </div>

          <div class="bag-slot-strip" id="bag-slot-strip"></div>
          <div class="bag-body" id="bag-body"></div>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="help-modal" role="dialog" aria-modal="true" aria-label="How to Play">
        <div class="help-panel">
          <div class="bag-header">
            <div>
              <h2>How to Play</h2>
              <p class="bag-subtitle">Magic Action-Incremental · Zero Upgrade Menus</p>
            </div>
            <button class="close-btn" id="btn-help-close" aria-label="Close Guide">✕</button>
          </div>
          <ul class="help-list">
            <li><strong>Move:</strong> Use <code>WASD</code> / <code>Arrow Keys</code> or <strong>Click &amp; Drag</strong> anywhere to steer with the virtual joystick. Your orbiting spells cast automatically.</li>
            <li><strong>Ring 1 (Neutral):</strong> No weaknesses or buffs — shatter crystals &amp; fight wisps to grow Spell Power and Max HP, then beat <strong>Voltaic Warden</strong> (East) to unlock Slot 2 &amp; Lightning.</li>
            <li><strong>Outer Ring Sectors:</strong> Ring 2 (3 sectors) and Ring 3 (4 sectors) introduce elemental weaknesses, buffs, and armor against older magic types — press <code>B</code> to swap gear for each sector!</li>
            <li><strong>Sanctuary Fast Healing:</strong> Step back into <strong>Sanctuary Heart</strong> or outer Wayshrines to heal rapidly while enemies leash away.</li>
          </ul>
        </div>
      </div>
    `;

    this.hpFill = this.root.querySelector('#hud-hp-fill')!;
    this.hpText = this.root.querySelector('#hud-hp-text')!;
    this.regenBadge = this.root.querySelector('#hud-regen-badge')!;
    this.powerText = this.root.querySelector('#hud-power-text')!;
    this.statsSubText = this.root.querySelector('#hud-stats-sub')!;
    this.zoneNameEl = this.root.querySelector('#hud-zone-name')!;
    this.zoneSubEl = this.root.querySelector('#hud-zone-sub')!;
    this.zonePillsEl = this.root.querySelector('#hud-zone-pills')!;
    this.bossBarWrap = this.root.querySelector('#hud-boss-wrap')!;
    this.bossNameEl = this.root.querySelector('#hud-boss-name')!;
    this.bossTitleEl = this.root.querySelector('#hud-boss-title')!;
    this.bossHpFill = this.root.querySelector('#hud-boss-fill')!;
    this.bossHpText = this.root.querySelector('#hud-boss-hp-text')!;
    this.bossMatchupEl = this.root.querySelector('#hud-boss-matchup')!;
    this.dockSlotsEl = this.root.querySelector('#dock-slots')!;
    this.dockArmorEl = this.root.querySelector('#dock-armor')!;
    this.bagUnreadBadge = this.root.querySelector('#bag-unread-badge')!;
    this.bagModal = this.root.querySelector('#bag-modal')!;
    this.bagBody = this.root.querySelector('#bag-body')!;
    this.bagSlotStrip = this.root.querySelector('#bag-slot-strip')!;
    this.toastContainer = this.root.querySelector('#hud-toasts')!;
    this.helpModal = this.root.querySelector('#help-modal')!;
    this.muteBtn = this.root.querySelector('#btn-mute')!;
    this.mapBtn = this.root.querySelector('#btn-map')!;
    this.resetBtn = this.root.querySelector('#btn-reset')!;

    this.muteBtn.textContent = this.engine.audio.isMuted() ? 'SFX Off' : 'SFX On';

    this.root.querySelector('#btn-bag')!.addEventListener('click', () => this.toggleBag());
    this.root.querySelector('#btn-bag-close')!.addEventListener('click', () => this.setBagOpen(false));
    this.bagModal.addEventListener('click', (e) => {
      if (e.target === this.bagModal) this.setBagOpen(false);
    });

    this.dockArmorEl.addEventListener('click', () => {
      this.bagTab = 'armor';
      this.setBagOpen(true);
    });

    this.root.querySelector('#tab-weapons')!.addEventListener('click', () => {
      this.bagTab = 'weapons';
      this.renderBag();
    });
    this.root.querySelector('#tab-armor')!.addEventListener('click', () => {
      this.bagTab = 'armor';
      this.renderBag();
    });

    this.muteBtn.addEventListener('click', () => {
      this.engine.audio.unlock();
      const muted = this.engine.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'SFX Off' : 'SFX On';
    });

    this.mapBtn.addEventListener('click', () => {
      this.renderer.showMinimap = !this.renderer.showMinimap;
      this.mapBtn.textContent = this.renderer.showMinimap ? 'Map' : 'Map Off';
    });

    this.root.querySelector('#btn-help')!.addEventListener('click', () => this.setHelpOpen(!this.helpOpen));
    this.root.querySelector('#btn-help-close')!.addEventListener('click', () => this.setHelpOpen(false));
    this.helpModal.addEventListener('click', (e) => {
      if (e.target === this.helpModal) this.setHelpOpen(false);
    });

    this.resetBtn.addEventListener('click', () => {
      const now = performance.now();
      if (now < this.resetConfirmUntil) {
        this.resetConfirmUntil = 0;
        this.resetBtn.textContent = 'Reset';
        this.engine.resetSave();
        this.lastDockSignature = '';
        this.update(this.engine.getHudSnapshot());
        if (this.bagOpen) this.renderBag();
      } else {
        this.resetConfirmUntil = now + 3500;
        this.resetBtn.textContent = 'Confirm?';
        window.setTimeout(() => {
          if (performance.now() >= this.resetConfirmUntil) {
            this.resetBtn.textContent = 'Reset';
          }
        }, 3600);
      }
    });
  }

  public toggleBag(): void {
    if (this.helpOpen) {
      this.setHelpOpen(false);
      return;
    }
    this.setBagOpen(!this.bagOpen);
  }

  public setBagOpen(open: boolean): void {
    this.bagOpen = open;
    this.engine.paused = open || this.helpOpen;
    this.bagModal.classList.toggle('hidden', !open);
    if (open) {
      this.engine.markAllGearSeen();
      if (this.selectedSlotIndex >= this.engine.player.unlockedSlots) {
        this.selectedSlotIndex = 0;
      }
      this.renderBag();
    }
  }

  private setHelpOpen(open: boolean): void {
    this.helpOpen = open;
    if (open) {
      this.bagOpen = false;
      this.bagModal.classList.add('hidden');
    }
    this.engine.paused = open || this.bagOpen;
    this.helpModal.classList.toggle('hidden', !open);
  }

  public update(snap: HudSnapshot): void {
    // Vitality bar
    const hpPct = Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.maxHp)) * 100));
    this.hpFill.style.width = `${hpPct}%`;
    this.hpFill.classList.toggle('sanctuary-heal', snap.inSanctuary);
    this.hpText.textContent = `${snap.hp} / ${snap.maxHp}`;

    this.regenBadge.textContent = snap.inSanctuary
      ? `+${Math.round(snap.regenPerSec)}/s · ${snap.sanctuaryName}`
      : `+${snap.regenPerSec.toFixed(1)}/s`;
    this.regenBadge.classList.toggle('active', snap.inSanctuary);

    this.powerText.textContent = `${snap.power}`;
    this.statsSubText.textContent = `${snap.objectsBroken} broken · ${snap.kills} slain`;

    const sectorSig = `${snap.sectorName}|${snap.sectorWeakness ?? ''}|${snap.sectorBuffLabel ?? ''}`;
    if (sectorSig !== this.lastSectorSig) {
      this.lastSectorSig = sectorSig;
      this.zoneNameEl.textContent = snap.sectorName;
      this.zoneNameEl.style.color = snap.sectorAccent;
      this.zoneSubEl.textContent = snap.sectorSubtitle;

      const pills: string[] = [];
      if (snap.sectorRing === 1) {
        pills.push('<span class="sector-pill neutral">Neutral · No Weaknesses or Buffs</span>');
      } else if (snap.sectorRing >= 2) {
        if (snap.sectorWeakness) {
          const wm = ELEMENTS[snap.sectorWeakness];
          pills.push(
            `<span class="sector-pill" style="border-color:${wm.color};color:${wm.core}">Weak: ${wm.name}</span>`,
          );
        }
        const armored = getArmoredElements(snap.sectorArmor);
        for (const a of armored) {
          const am = ELEMENTS[a.element];
          pills.push(
            `<span class="sector-pill armor">${a.heavy ? 'Heavy Armor' : 'Armor'}: ${am.shortLabel}</span>`,
          );
        }
        if (snap.sectorBuffLabel) {
          pills.push(`<span class="sector-pill buff">Buff: ${snap.sectorBuffLabel}</span>`);
        }
      }
      this.zonePillsEl.innerHTML = pills.join('');
    }

    // Boss bar
    if (snap.nearestBoss) {
      const b = snap.nearestBoss;
      this.bossBarWrap.classList.remove('hidden');
      this.bossNameEl.textContent = b.name;
      this.bossTitleEl.textContent = b.title;
      const pct = Math.max(0, Math.min(100, (b.hp / Math.max(1, b.maxHp)) * 100));
      this.bossHpFill.style.width = `${pct}%`;
      this.bossHpFill.style.background = ELEMENTS[b.element].color;
      this.bossHpText.textContent = `${Math.ceil(b.hp)} / ${b.maxHp}`;

      const bossPills: string[] = [];
      if (b.weakness) {
        const weakMeta = ELEMENTS[b.weakness];
        bossPills.push(
          `<span class="match-pill weak" style="border-color:${weakMeta.color};color:${weakMeta.core}">WEAK: ${weakMeta.name.toUpperCase()}</span>`,
        );
      } else {
        bossPills.push('<span class="match-pill resist">NEUTRAL</span>');
      }
      for (const a of getArmoredElements(b.elementArmor)) {
        bossPills.push(
          `<span class="match-pill resist">${a.heavy ? 'HEAVY ARM' : 'ARM'}: ${ELEMENTS[a.element].shortLabel}</span>`,
        );
      }
      this.bossMatchupEl.innerHTML = bossPills.join('');
    } else {
      this.bossBarWrap.classList.add('hidden');
    }

    // Unread loot indicator
    if (snap.unreadGearCount > 0) {
      this.bagUnreadBadge.textContent = `${snap.unreadGearCount}`;
      this.bagUnreadBadge.classList.remove('hidden');
    } else {
      this.bagUnreadBadge.classList.add('hidden');
    }

    // Rebuild dock slots only when loadout/unlock changes; update cooldown fills every tick
    const sig = `${snap.unlockedSlots}|${snap.equippedWeaponUids.join(',')}|${snap.equippedArmorUid}`;
    if (sig !== this.lastDockSignature) {
      this.lastDockSignature = sig;
      this.renderDock(snap);
    }
    this.updateDockCooldowns(snap);
  }

  private renderDock(snap: HudSnapshot): void {
    const slotHtml: string[] = [];
    for (let i = 0; i < 4; i++) {
      const unlocked = i < snap.unlockedSlots;
      const uid = snap.equippedWeaponUids[i];
      const owned = uid ? snap.weapons.find((w) => w.uid === uid) : null;
      const def = owned ? WEAPONS[owned.defId] : null;

      if (!unlocked) {
        const info = BOSS_SLOT_UNLOCK_NAMES[i + 1];
        slotHtml.push(`
          <div class="dock-slot locked" title="Defeat ${info?.bossName ?? 'Boss'} to unlock Slot ${i + 1} (${info?.elementName ?? ''})">
            <span class="slot-num">${i + 1}</span>
            <span class="lock-icon">🔒</span>
            <span class="lock-hint">${info?.elementName ?? 'Locked'}</span>
          </div>
        `);
      } else if (def) {
        const meta = ELEMENTS[def.element];
        slotHtml.push(`
          <button class="dock-slot active" data-slot="${i}" title="Slot ${i + 1}: ${def.name} (T${def.tier}) — Click to swap">
            <div class="cd-overlay" id="dock-cd-${i}"></div>
            <span class="slot-num">${i + 1}</span>
            <div class="slot-icon">${getElementSvg(def.element, def.tier, 28)}</div>
            <span class="tier-pill" style="color:${meta.core};background:${meta.dark}">T${def.tier}</span>
          </button>
        `);
      } else {
        slotHtml.push(`
          <button class="dock-slot empty" data-slot="${i}" title="Empty Slot ${i + 1} — Click to equip weapon">
            <span class="slot-num">${i + 1}</span>
            <span class="empty-plus">+</span>
          </button>
        `);
      }
    }

    this.dockSlotsEl.innerHTML = slotHtml.join('');
    this.dockSlotsEl.querySelectorAll<HTMLButtonElement>('button[data-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedSlotIndex = Number(btn.dataset.slot);
        this.bagTab = 'weapons';
        this.setBagOpen(true);
      });
    });

    // Equipped armor button
    const armorOwned = snap.equippedArmorUid
      ? snap.armors.find((a) => a.uid === snap.equippedArmorUid)
      : null;
    const armorDef = armorOwned ? ARMORS[armorOwned.defId] : null;
    if (armorDef) {
      this.dockArmorEl.innerHTML = `
        <div class="slot-icon">${getArmorSvg(armorDef.accentColor, armorDef.tier, 26)}</div>
        <span class="armor-mini-label">T${armorDef.tier} WARD</span>
      `;
    } else {
      this.dockArmorEl.innerHTML = `<span class="armor-mini-label">ARMOR</span>`;
    }
  }

  private updateDockCooldowns(snap: HudSnapshot): void {
    for (let i = 0; i < snap.unlockedSlots; i++) {
      const el = this.dockSlotsEl.querySelector<HTMLElement>(`#dock-cd-${i}`);
      if (!el) continue;
      const cd = snap.slotCooldowns[i];
      const remainingPct = Math.max(0, Math.min(100, (1 - (cd?.ratio ?? 1)) * 100));
      el.style.height = `${remainingPct}%`;
    }
  }

  private renderBag(): void {
    const snap = this.engine.getHudSnapshot();
    const tabWeaponsBtn = this.root.querySelector('#tab-weapons')!;
    const tabArmorBtn = this.root.querySelector('#tab-armor')!;
    tabWeaponsBtn.classList.toggle('active', this.bagTab === 'weapons');
    tabArmorBtn.classList.toggle('active', this.bagTab === 'armor');

    if (this.bagTab === 'weapons') {
      this.bagSlotStrip.classList.remove('hidden');
      this.renderBagSlotStrip(snap);
      this.renderWeaponsList(snap);
    } else {
      this.bagSlotStrip.classList.add('hidden');
      this.renderArmorList(snap);
    }
  }

  private renderBagSlotStrip(snap: HudSnapshot): void {
    const items: string[] = [];
    for (let i = 0; i < 4; i++) {
      const unlocked = i < snap.unlockedSlots;
      const uid = snap.equippedWeaponUids[i];
      const owned = uid ? snap.weapons.find((w) => w.uid === uid) : null;
      const def = owned ? WEAPONS[owned.defId] : null;
      const selected = i === this.selectedSlotIndex;

      if (!unlocked) {
        const info = BOSS_SLOT_UNLOCK_NAMES[i + 1];
        items.push(`
          <div class="bag-slot-card locked">
            <div class="bag-slot-top">Slot ${i + 1} · Locked</div>
            <div class="bag-slot-lock">Defeat ${info?.bossName ?? 'Boss'}</div>
          </div>
        `);
      } else {
        items.push(`
          <button class="bag-slot-card ${selected ? 'selected' : ''}" data-pick-slot="${i}">
            <div class="bag-slot-top">
              <span>Slot ${i + 1}</span>
              ${selected ? '<span class="assign-tag">EQUIPPING</span>' : ''}
            </div>
            <div class="bag-slot-main">
              ${def ? getElementSvg(def.element, def.tier, 24) : '<span class="empty-dash">—</span>'}
              <div class="bag-slot-info">
                <div class="bag-slot-name">${def ? def.name : 'Empty Slot'}</div>
                <div class="bag-slot-sub">${def ? `${ELEMENTS[def.element].name} · T${def.tier}` : 'Click a weapon below'}</div>
              </div>
            </div>
          </button>
        `);
      }
    }
    this.bagSlotStrip.innerHTML = items.join('');
    this.bagSlotStrip.querySelectorAll<HTMLButtonElement>('[data-pick-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedSlotIndex = Number(btn.dataset.pickSlot);
        this.renderBag();
      });
    });
  }

  private renderWeaponsList(snap: HudSnapshot): void {
    const sorted = [...snap.weapons].sort((a, b) => {
      const da = WEAPONS[a.defId];
      const db = WEAPONS[b.defId];
      const eDiff = ELEMENT_ORDER.indexOf(da.element) - ELEMENT_ORDER.indexOf(db.element);
      if (eDiff !== 0) return eDiff;
      return db.tier - da.tier;
    });

    const cards = sorted.map((owned) => {
      const def = WEAPONS[owned.defId];
      const meta = ELEMENTS[def.element];
      const equippedSlot = snap.equippedWeaponUids.indexOf(owned.uid);
      const inSelectedSlot = equippedSlot === this.selectedSlotIndex;

      return `
        <button class="gear-card ${equippedSlot !== -1 ? 'equipped' : ''}" data-equip-weapon="${owned.uid}">
          <div class="gear-card-head">
            <div class="gear-icon-box" style="background:${meta.dark}55">
              ${getElementSvg(def.element, def.tier, 32)}
            </div>
            <div class="gear-titles">
              <div class="gear-name">${def.name}</div>
              <div class="gear-badges">
                <span class="elem-tag" style="color:${meta.core};background:${meta.dark}">${meta.name}</span>
                <span class="tier-tag">Tier ${def.tier}</span>
                ${equippedSlot !== -1 ? `<span class="eq-tag">Slot ${equippedSlot + 1}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="gear-tagline">${def.tagline}</div>
          <div class="gear-desc">${def.description}</div>
          <div class="gear-stats">
            <span>Power ×${def.powerMult.toFixed(2)} +${def.baseDamage}</span>
            <span>CD ${def.cooldown.toFixed(2)}s</span>
          </div>
          <div class="gear-action">
            ${inSelectedSlot ? `Equipped in Slot ${this.selectedSlotIndex + 1}` : `Equip to Slot ${this.selectedSlotIndex + 1}`}
          </div>
        </button>
      `;
    });

    this.bagBody.innerHTML = `<div class="gear-grid">${cards.join('')}</div>`;
    this.bagBody.querySelectorAll<HTMLButtonElement>('[data-equip-weapon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.equipWeapon!;
        this.engine.equipWeapon(uid, this.selectedSlotIndex);
        this.lastDockSignature = '';
        this.update(this.engine.getHudSnapshot());
        this.renderBag();
      });
    });
  }

  private renderArmorList(snap: HudSnapshot): void {
    const sorted = [...snap.armors].sort((a, b) => {
      const da = ARMORS[a.defId];
      const db = ARMORS[b.defId];
      return db.tier - da.tier || db.bonusHp - da.bonusHp;
    });

    const cards = sorted.map((owned) => {
      const def = ARMORS[owned.defId];
      const isEquipped = snap.equippedArmorUid === owned.uid;
      const resistStr = def.resistElement
        ? `${Math.round((def.resistAmount ?? 0) * 100)}% ${ELEMENTS[def.resistElement].name} Ward`
        : '';
      const boostStr = def.boostElement
        ? `+${Math.round((def.boostAmount ?? 0) * 100)}% ${ELEMENTS[def.boostElement].name} Dmg`
        : '';

      return `
        <button class="gear-card ${isEquipped ? 'equipped' : ''}" data-equip-armor="${owned.uid}">
          <div class="gear-card-head">
            <div class="gear-icon-box" style="background:${def.accentColor}22">
              ${getArmorSvg(def.accentColor, def.tier, 32)}
            </div>
            <div class="gear-titles">
              <div class="gear-name">${def.name}</div>
              <div class="gear-badges">
                <span class="tier-tag">Tier ${def.tier}</span>
                ${isEquipped ? '<span class="eq-tag">Equipped</span>' : ''}
              </div>
            </div>
          </div>
          <div class="gear-tagline">${def.tagline}</div>
          <div class="gear-desc">${def.description}</div>
          <div class="gear-stats">
            <span>+${def.bonusHp} Max HP</span>
            <span>+${def.bonusPower} Power</span>
            <span>+${def.bonusRegenPct}%/s Regen</span>
          </div>
          ${resistStr || boostStr ? `<div class="gear-affixes">${[resistStr, boostStr].filter(Boolean).join(' · ')}</div>` : ''}
          <div class="gear-action">${isEquipped ? 'Currently Wearing' : 'Equip Armor'}</div>
        </button>
      `;
    });

    this.bagBody.innerHTML = `<div class="gear-grid">${cards.join('')}</div>`;
    this.bagBody.querySelectorAll<HTMLButtonElement>('[data-equip-armor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.engine.equipArmor(btn.dataset.equipArmor!);
        this.lastDockSignature = '';
        this.update(this.engine.getHudSnapshot());
        this.renderBag();
      });
    });
  }

  private showToast(toast: ToastNotification): void {
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.style.borderLeftColor = toast.accentColor;
    el.innerHTML = `
      <div class="toast-title">${toast.title}</div>
      <div class="toast-sub">${toast.subtitle}</div>
    `;
    this.toastContainer.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('fade-out');
      window.setTimeout(() => el.remove(), 350);
    }, toast.duration);
  }
}
