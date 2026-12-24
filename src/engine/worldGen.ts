import type { TileType, WorldPreset, WorldState } from './types';
import { POKEMON_GEN1 } from '../data/pokemonGen1';
import type { PokemonType } from '../data/typeChart';

export const WORLD_COLS = 180;
export const WORLD_ROWS = 120;
export const TILE_SIZE = 12;

// Simple deterministic 2D value noise with smooth interpolation
class Noise2D {
  private perm: Uint8Array;

  constructor(seed: number) {
    this.perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    let s = seed >>> 0;
    for (let i = 255; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (i + 1);
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) {
      this.perm[i] = p[i & 255];
    }
  }

  private fade(t: number): number {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  private lerp(a: number, b: number, t: number): number {
    return a + t * (b - a);
  }

  private hash(ix: number, iy: number): number {
    return this.perm[(this.perm[ix & 255] + (iy & 255)) & 255] / 255;
  }

  public sample(x: number, y: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = this.fade(fx);
    const v = this.fade(fy);

    const a = this.hash(ix, iy);
    const b = this.hash(ix + 1, iy);
    const c = this.hash(ix, iy + 1);
    const d = this.hash(ix + 1, iy + 1);

    return this.lerp(this.lerp(a, b, u), this.lerp(c, d, u), v);
  }

  public fbm(x: number, y: number, octaves = 4): number {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += this.sample(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return val / norm;
  }
}

export function createWorld(preset: WorldPreset = 'archipelago', seed = Math.floor(Math.random() * 100000)): WorldState {
  const cols = WORLD_COLS;
  const rows = WORLD_ROWS;
  const total = cols * rows;
  const tiles = new Array<TileType>(total);
  const treeMask = new Uint8Array(total);
  const fireGrid = new Float32Array(total);

  const elevNoise = new Noise2D(seed);
  const moistNoise = new Noise2D(seed + 1337);
  const tempNoise = new Noise2D(seed + 7919);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const nx = x / cols - 0.5;
      const ny = y / rows - 0.5;
      const dist = Math.sqrt(nx * nx * 1.1 + ny * ny * 1.1) * 2;

      let e = elevNoise.fbm(x * 0.055, y * 0.055, 4);
      const m = moistNoise.fbm(x * 0.05, y * 0.05, 3);
      const t = tempNoise.fbm(x * 0.045, y * 0.045, 3);

      if (preset === 'archipelago') {
        e = e - dist * 0.28 + 0.16;
      } else if (preset === 'continents') {
        const ridge = Math.abs(nx) * 1.3;
        e = e + (ridge > 0.18 ? 0.16 : -0.14) - dist * 0.2;
      } else if (preset === 'pangaea') {
        e = e + 0.32 - dist * 0.52;
      } else if (preset === 'volcanic_ring') {
        const ring = Math.abs(dist - 0.45);
        e = e + (0.32 - ring * 0.8);
      }

      let tile: TileType;
      if (e < 0.24) {
        tile = 'deep_water';
      } else if (e < 0.30) {
        tile = 'shallow_water';
      } else if (e < 0.35) {
        tile = 'sand';
      } else if (e > 0.76) {
        if (preset === 'volcanic_ring' && dist < 0.25) {
          tile = 'lava';
        } else if (t > 0.62) {
          tile = 'volcano';
        } else {
          tile = 'mountain';
        }
      } else if (e > 0.70) {
        tile = t > 0.66 ? 'volcano' : 'mountain';
      } else {
        // Land biomes based on temperature & moisture
        if (t < 0.34) {
          tile = 'tundra';
        } else if (t > 0.64 && m < 0.45) {
          tile = 'sand';
        } else if (m > 0.62 && t > 0.44) {
          tile = t > 0.58 ? 'swamp' : 'forest';
        } else if (m > 0.48) {
          tile = 'forest';
        } else {
          tile = 'grass';
        }
      }

      const idx = y * cols + x;
      tiles[idx] = tile;

      // Decorative biome props (trees, cacti, crystals, rocks)
      const r = Math.random();
      if (tile === 'forest' && r < 0.34) treeMask[idx] = 1;
      else if (tile === 'grass' && r < 0.04) treeMask[idx] = 1;
      else if (tile === 'sand' && r < 0.03) treeMask[idx] = 1;
      else if (tile === 'tundra' && r < 0.06) treeMask[idx] = 1;
      else if (tile === 'swamp' && r < 0.14) treeMask[idx] = 1;
      else if (tile === 'volcano' && r < 0.05) treeMask[idx] = 1;
    }
  }

  // Add a lava core in volcanic_ring center
  if (preset === 'volcanic_ring') {
    const cx = Math.floor(cols / 2);
    const cy = Math.floor(rows / 2);
    for (let y = cy - 6; y <= cy + 6; y++) {
      for (let x = cx - 6; x <= cx + 6; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d < 3.5) {
          tiles[y * cols + x] = 'lava';
          treeMask[y * cols + x] = 0;
        } else if (d < 6) {
          tiles[y * cols + x] = 'volcano';
          treeMask[y * cols + x] = 0;
        }
      }
    }
  }

  return {
    cols,
    rows,
    tileSize: TILE_SIZE,
    tiles,
    treeMask,
    fireGrid,
    creatures: [],
    villages: [],
    structures: [],
    projectiles: [],
    bombs: [],
    particles: [],
    floatingTexts: [],
    lightningBolts: [],
    screenFlash: 0,
    screenFlashColor: '#ffffff',
    shake: 0,
    totalKOs: 0,
    elapsedTime: 0,
    nextUid: 1,
  };
}

export function paintBiomeBrush(
  world: WorldState,
  gx: number,
  gy: number,
  radius: number,
  tileType: TileType
): void {
  const r2 = radius * radius;
  const minX = Math.max(0, Math.floor(gx - radius));
  const maxX = Math.min(world.cols - 1, Math.ceil(gx + radius));
  const minY = Math.max(0, Math.floor(gy - radius));
  const maxY = Math.min(world.rows - 1, Math.ceil(gy + radius));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - gx;
      const dy = y - gy;
      if (dx * dx + dy * dy <= r2) {
        const idx = y * world.cols + x;
        world.tiles[idx] = tileType;
        if (tileType === 'deep_water' || tileType === 'shallow_water' || tileType === 'lava' || tileType === 'acid' || tileType === 'scorched') {
          world.fireGrid[idx] = 0;
          world.treeMask[idx] = 0;
        } else if (tileType === 'forest') {
          world.treeMask[idx] = Math.random() < 0.36 ? 1 : 0;
        } else if (tileType === 'sand') {
          world.treeMask[idx] = Math.random() < 0.03 ? 1 : 0;
        } else if (tileType === 'tundra') {
          world.treeMask[idx] = Math.random() < 0.06 ? 1 : 0;
        } else if (tileType === 'swamp') {
          world.treeMask[idx] = Math.random() < 0.14 ? 1 : 0;
        } else if (tileType === 'grass') {
          world.treeMask[idx] = Math.random() < 0.04 ? 1 : 0;
        } else {
          world.treeMask[idx] = 0;
        }
      }
    }
  }
}

const BIOME_TYPES: Record<TileType, PokemonType[]> = {
  deep_water: ['water', 'ice'],
  shallow_water: ['water'],
  sand: ['ground', 'rock', 'fighting'],
  grass: ['normal', 'electric', 'fairy'],
  forest: ['grass', 'bug', 'flying'],
  volcano: ['fire', 'dragon', 'rock'],
  lava: ['fire'],
  tundra: ['ice', 'water'],
  swamp: ['poison', 'ghost', 'water'],
  mountain: ['rock', 'ground', 'flying', 'dragon'],
  scorched: ['fire', 'ghost', 'poison'],
  acid: ['poison'],
};

export function getNativeSpeciesForTile(tile: TileType): number {
  const preferred = BIOME_TYPES[tile] || ['normal'];
  const candidates = POKEMON_GEN1.filter(
    (p) => !p.isLegendary && p.types.some((t) => preferred.includes(t))
  );
  const pool = candidates.length > 0 ? candidates : POKEMON_GEN1;
  return pool[Math.floor(Math.random() * pool.length)].id;
}
