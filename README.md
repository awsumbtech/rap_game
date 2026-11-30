# Arcane Ascension (`rap_game`)

A top-down **Magic Action-Incremental / Arcade-Idle** browser game built with **TypeScript + Vite + HTML5 Canvas (2D)** in a clean vector/arcane visual style.

## Core Mechanics

- **Zero Upgrade Menus / Zero Upgrade Pads:** Destroy inanimate arcane objects (Arcane Crystals, Vitality Monoliths, Runic Urns, Obelisks, Cryo Pillars, Solar Cores) and enemies to directly gain permanent **Spell Power** and **Max HP**.
- **Sanctuary Fast-Heal Zones:** Step inside the central **Sanctuary Heart** (or outer Wayshrines) to regenerate HP rapidly while enemies leash away at the boundary.
- **Bosses Unlock Expanding Weapon Slots (1 → 4):**
  1. **Starter (Slot 1) — Arcane (Purple):** Single bolt → Twin converging bolts → Piercing Astral Lance.
  2. **Boss 1: Voltaic Warden (+Slot 2) — Lightning (Electric Blue):** Instant single strike → Branch Lightning (2 forks) → Super Branch Storm (4+ cascading forks).
  3. **Boss 2: Glacial Sovereign (+Slot 3) — Frost (Cyan Ice):** Slows enemy attack & move speed → Freeze + Frostbite DoT → Ice Burst AoE shatter.
  4. **Boss 3: Inferno Overlord (+Slot 4) — Fire (Orange/Crimson, Strongest):** Heavy burn that catches nearby enemies on fire → Explosive fireballs → Massive Cataclysm Pyre explosions.
- **Floating Orbiting Weapon Icons:** Every equipped weapon floats and orbits around your mage with unique vector iconography per element and tier (T1 → T3) and fires directly from its icon.
- **Arcane Bag & Elemental Weaknesses:** Keep every weapon and armor piece you collect. Inspect enemy weakness badges above enemies/bosses and press **`B`** (or click **Bag**) to swap weapons & elemental ward armor on the fly.

## Controls

- **Move:** `WASD` / `Arrow Keys` or **Click & Drag** (mouse/touch virtual joystick)
- **Open / Close Bag:** `B`, `I`, `Tab`, or click any slot / the **Bag** button
- **Combat:** 100% automatic spell casting from all equipped floating weapons

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Architecture

Game simulation is cleanly separated from rendering and UI so mechanics can be tuned rapidly in the browser and later packaged (Capacitor / Tauri) or ported:

- `src/game/data/` — Data-driven elements, weapons, armor, zones, breakables, enemies, and bosses
- `src/game/engine/` — Pure `GameEngine` loop, input handling, Web Audio SFX, and `localStorage` auto-save
- `src/game/render/` — Clean 2D vector/arcane Canvas renderer
- `src/ui/` — HUD, Boss bar, Loadout dock, and Arcane Bag gear-swapping overlay
