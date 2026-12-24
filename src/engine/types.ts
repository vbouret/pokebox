import type { PokemonType } from '../data/typeChart';

export type TileType =
  | 'deep_water'
  | 'shallow_water'
  | 'sand'
  | 'grass'
  | 'forest'
  | 'volcano'
  | 'lava'
  | 'tundra'
  | 'swamp'
  | 'mountain'
  | 'scorched'
  | 'acid';

export type WorldPreset = 'archipelago' | 'continents' | 'pangaea' | 'volcanic_ring';

export type ToolCategory = 'biomes' | 'pokemon' | 'explosives' | 'elements' | 'inspect';

export type ToolId =
  // Biomes
  | 'biome_deep_water'
  | 'biome_shallow_water'
  | 'biome_sand'
  | 'biome_grass'
  | 'biome_forest'
  | 'biome_volcano'
  | 'biome_tundra'
  | 'biome_swamp'
  | 'biome_mountain'
  // Pokemon
  | 'spawn_pokemon'
  | 'spawn_random'
  | 'spawn_biome_swarm'
  // Explosives
  | 'bomb_tnt'
  | 'bomb_voltorb'
  | 'bomb_electrode'
  | 'bomb_meteor'
  | 'bomb_nuke'
  // Elements & Weather
  | 'elem_fire'
  | 'elem_rain'
  | 'elem_lightning'
  | 'elem_blizzard'
  | 'elem_lava'
  | 'elem_acid'
  // Inspect
  | 'inspect';

export interface Creature {
  uid: number;
  speciesId: number;
  name: string;
  types: PokemonType[];
  tribeType: PokemonType;
  tribeName: string;
  villageId: number | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  atk: number;
  spd: number;
  level: number;
  kills: number;
  age: number;
  attackCooldown: number;
  hitFlash: number;
  enraged: boolean;
  facingLeft: boolean;
  targetUid: number | null;
  wanderAngle: number;
  isLegendary: boolean;
}

export interface Village {
  id: number;
  parentVillageId: number | null;
  type: PokemonType;
  tribeName: string;
  color: string;
  x: number;
  y: number;
  radius: number;
  houseTimer: number;
  podTimer: number;
  subvillageTimer: number;
}

export interface Structure {
  id: number;
  kind: 'house' | 'evo_pod';
  villageId: number;
  type: PokemonType;
  color: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  spawnSpeciesId: number;
  spawnTimer: number;
  // Evolution pod fields
  occupantUid: number | null;
  progress: number;
  duration: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ownerUid: number;
  ownerType: PokemonType;
  type: PokemonType;
  damage: number;
  life: number;
  color: string;
  radius: number;
}

export interface Bomb {
  id: number;
  kind: 'tnt' | 'voltorb' | 'electrode' | 'meteor' | 'nuke';
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number; // height above ground (for meteor/nuke)
  vz: number;
  fuse: number;
  maxFuse: number;
  radius: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  gravity?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface LightningBolt {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
}

export interface WorldState {
  cols: number;
  rows: number;
  tileSize: number;
  tiles: TileType[];
  treeMask: Uint8Array; // 1 if decorative tree/cactus/crystal/boulder exists
  fireGrid: Float32Array; // > 0 means burning
  creatures: Creature[];
  villages: Village[];
  structures: Structure[];
  projectiles: Projectile[];
  bombs: Bomb[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  lightningBolts: LightningBolt[];
  screenFlash: number;
  screenFlashColor: string;
  shake: number;
  totalKOs: number;
  elapsedTime: number;
  nextUid: number;
}

export interface SimulationStats {
  population: number;
  totalKOs: number;
  activeFires: number;
  villages: number;
  structures: number;
  elapsedTime: number;
}
