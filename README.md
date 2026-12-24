# Pokebox

A **WorldBox-style browser god-sandbox game** populated by all **151 Gen 1 Pokémon** — sculpt biomes, found Pokémon tribes and villages, watch them evolve and battle with type advantages, and unleash bombs, fires, and weather disasters.

**Live Demo:** https://vbouret.github.io/pokebox/

---

## Features

- **All 151 Gen 1 Pokémon:** Searchable & type-filterable Pokédex (`#001 Bulbasaur` – `#151 Mew`) with bundled official pixel sprites (zero external sprite requests).
- **Type-Advantage Auto-Battles:** Fast chaotic combat using the full Pokémon type chart (`2x` Super Effective, `0.5x` Not Very Effective, `0x` Immune), elemental projectiles, melee lunges, knockback, and floating damage numbers.
- **Tribes, Villages & Evolution Pods:**
  - Pokémon of the same primary type form **Tribes** with procedural tribe names (*Pyro Clan*, *Aqua Tribe*, *Volt Guild*, *Draco Reach*, etc.) and crisp double-ring **frontier outlines**.
  - Tribes found **Villages** and nearby **Sub-village Outposts** (with unique settlement names and dashed tribe roads), build **Spawn Houses** that produce new Pokémon, and construct **Evolution Pods** that evolve unevolved tribe members over time.
  - Nearby villages and tribes automatically **merge** when their territories overlap.
- **Procedural Worlds & Biome Brushes:**
  - 4 world presets: **Archipelago**, **Continents**, **Pangaea**, and **Volcanic Ring**.
  - Paintable biomes: **Ocean**, **Shallows**, **Desert**, **Plains**, **Forest**, **Swamp**, **Tundra**, **Volcano**, and **Mountain** (with shoreline foam, wildflowers, shadowed trees, and snow-capped ridges).
  - Only **Water-type Pokémon** can cross water tiles.
- **God Powers & Disasters:**
  - **Explosives:** TNT, living **Voltorb** & **Electrode** bombs, **Meteor**, and **Nuke**.
  - **Elements & Weather:** Spreading **Fire**, **Rain** (extinguishes fire, cools lava, heals Water types), **Lightning** (supercharges Electric types), **Blizzard**, **Lava**, and **Acid**.
- **Unit Inspector:** Click/tap any Pokémon to inspect its sprite, types, tribe, HP, ATK, SPD, and KOs, and trigger **Heal**, **Boost**, **Enrage**, or **Smite**.

---

## Controls

| Platform | Use Tool | Pan Camera | Zoom | Pause |
| :--- | :--- | :--- | :--- | :--- |
| **Desktop / Mouse** | Left-click / drag | Right-drag, Middle-drag, `Shift` + drag, or `WASD` / Arrows | — | `Space` |
| **Trackpad** | Click / drag | Two-finger scroll | Pinch to zoom | `Space` |
| **iPad / Touch** | 1-finger tap / drag | 2-finger drag | 2-finger pinch | Top bar button |

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Tech Stack

- **Vite + React + TypeScript**
- **HTML5 Canvas** 2D pixel-art renderer & 60fps simulation engine
- **GitHub Actions + GitHub Pages** for automated deployment via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
