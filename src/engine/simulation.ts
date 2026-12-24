import { POKEMON_BY_ID, POKEMON_GEN1 } from '../data/pokemonGen1';
import { getTypeEffectiveness, TYPE_COLORS, type PokemonType } from '../data/typeChart';
import type { Bomb, Creature, Structure, TileType, Village, WorldState } from './types';
import { getNativeSpeciesForTile } from './worldGen';

const MAX_PARTICLES = 900;
const MAX_CREATURES = 450;
const MAX_VILLAGES = 24;

export const TRIBE_NAMES: Record<PokemonType, string> = {
  normal: 'Nomad Folk',
  fire: 'Pyro Clan',
  water: 'Aqua Tribe',
  grass: 'Verdant Grove',
  electric: 'Volt Guild',
  ice: 'Frost Kin',
  fighting: 'Iron Fist',
  poison: 'Venom Sect',
  ground: 'Terra Clan',
  flying: 'Sky Flock',
  psychic: 'Psyche Order',
  bug: 'Hive Swarm',
  rock: 'Stone Bastion',
  ghost: 'Shadow Coven',
  dragon: 'Draco Reach',
  dark: 'Dusk Pack',
  steel: 'Forge Guild',
  fairy: 'Fae Circle',
};

const TRIBE_NAME_POOLS: Record<PokemonType, string[]> = {
  normal: ['Nomad Folk', 'Wander Kin', 'Hearth Pact', 'Meadow Clan', 'Starling Band'],
  fire: ['Pyro Clan', 'Ember Order', 'Cinder Kin', 'Blaze Pact', 'Inferno Guard'],
  water: ['Aqua Tribe', 'Tide Wardens', 'Coral Pact', 'Surge Clan', 'Abyssal Kin'],
  grass: ['Verdant Grove', 'Petal Clan', 'Root Wardens', 'Bramble Kin', 'Canopy Pact'],
  electric: ['Volt Guild', 'Spark Legion', 'Thunder Kin', 'Dynamo Clan', 'Storm Pact'],
  ice: ['Frost Kin', 'Glacier Pact', 'Rime Wardens', 'Blizzard Clan', 'Aurora Order'],
  fighting: ['Iron Fist', 'Dojo Clan', 'Valor Pact', 'Titan Guard', 'Brawler Kin'],
  poison: ['Venom Sect', 'Blight Clan', 'Toxin Guild', 'Mire Coven', 'Spore Pact'],
  ground: ['Terra Clan', 'Dune Wardens', 'Quake Kin', 'Canyon Pact', 'Silt Order'],
  flying: ['Sky Flock', 'Gale Wing', 'Talon Clan', 'Cloud Pact', 'Zephyr Kin'],
  psychic: ['Psyche Order', 'Astral Guild', 'Mind Coven', 'Oracle Pact', 'Zenith Clan'],
  bug: ['Hive Swarm', 'Chitin Clan', 'Silk Guild', 'Mantis Pact', 'Nectar Kin'],
  rock: ['Stone Bastion', 'Granite Clan', 'Crag Wardens', 'Ore Pact', 'Boulder Kin'],
  ghost: ['Shadow Coven', 'Wraith Pact', 'Gloom Clan', 'Phantom Kin', 'Dusk Order'],
  dragon: ['Draco Reach', 'Wyrm Clan', 'Scale Order', 'Fang Pact', 'Elder Kin'],
  dark: ['Dusk Pack', 'Night Clan', 'Eclipse Pact', 'Umbra Guild', 'Shadow Kin'],
  steel: ['Forge Guild', 'Anvil Clan', 'Alloy Pact', 'Chrome Guard', 'Gear Kin'],
  fairy: ['Fae Circle', 'Pixie Grove', 'Starlight Pact', 'Charm Clan', 'Moon Kin'],
};

const SUBVILLAGE_PREFIXES: Record<PokemonType, string[]> = {
  normal: ['Oak', 'Meadow', 'Hearth', 'Clover', 'Pebble'],
  fire: ['Ember', 'Cinder', 'Ash', 'Flare', 'Magma'],
  water: ['Tide', 'Coral', 'Pearl', 'Brine', 'Spray'],
  grass: ['Leaf', 'Moss', 'Vine', 'Sprout', 'Bramble'],
  electric: ['Spark', 'Volt', 'Arc', 'Static', 'Surge'],
  ice: ['Frost', 'Rime', 'Glacier', 'Snow', 'Chill'],
  fighting: ['Iron', 'Strike', 'Valor', 'Fist', 'Arena'],
  poison: ['Venom', 'Mire', 'Blight', 'Sludge', 'Spore'],
  ground: ['Dune', 'Clay', 'Canyon', 'Quake', 'Sand'],
  flying: ['Gale', 'Wing', 'Cloud', 'Perch', 'Breeze'],
  psychic: ['Astral', 'Rune', 'Mind', 'Mirage', 'Psy'],
  bug: ['Hive', 'Silk', 'Amber', 'Nectar', 'Chitin'],
  rock: ['Crag', 'Granite', 'Ore', 'Slate', 'Basalt'],
  ghost: ['Mist', 'Crypt', 'Wraith', 'Gloom', 'Haunt'],
  dragon: ['Drake', 'Wyrm', 'Scale', 'Fang', 'Claw'],
  dark: ['Dusk', 'Umbra', 'Night', 'Shade', 'Obsidian'],
  steel: ['Forge', 'Anvil', 'Gear', 'Alloy', 'Bolt'],
  fairy: ['Pixie', 'Moon', 'Star', 'Dew', 'Glimmer'],
};

const SUBVILLAGE_SUFFIXES = [
  'haven',
  'watch',
  'hold',
  'vale',
  'camp',
  'ridge',
  'hollow',
  'crest',
  'spire',
  'stead',
];

function generateTribeName(type: PokemonType, world: WorldState): string {
  const pool = TRIBE_NAME_POOLS[type] || [TRIBE_NAMES[type]];
  const used = new Set(world.villages.map((v) => v.tribeName));
  const available = pool.filter((n) => !used.has(n));
  const pickFrom = available.length > 0 ? available : pool;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)];
}

function generateSubvillageName(type: PokemonType, world: WorldState): string {
  const prefixes = SUBVILLAGE_PREFIXES[type] || ['Outpost'];
  const used = new Set(world.villages.map((v) => v.tribeName));
  for (let attempt = 0; attempt < 12; attempt++) {
    const pre = prefixes[Math.floor(Math.random() * prefixes.length)];
    const suf = SUBVILLAGE_SUFFIXES[Math.floor(Math.random() * SUBVILLAGE_SUFFIXES.length)];
    const name = `${pre}${suf}`;
    if (!used.has(name)) return name;
  }
  const pre = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suf = SUBVILLAGE_SUFFIXES[Math.floor(Math.random() * SUBVILLAGE_SUFFIXES.length)];
  return `${pre}${suf}`;
}

export function spawnPokemon(
  world: WorldState,
  speciesId: number,
  wx: number,
  wy: number
): Creature | null {
  if (world.creatures.length >= MAX_CREATURES) return null;
  const spec = POKEMON_BY_ID[speciesId];
  if (!spec) return null;

  const worldW = world.cols * world.tileSize;
  const worldH = world.rows * world.tileSize;
  const x = Math.max(8, Math.min(worldW - 8, wx));
  const y = Math.max(8, Math.min(worldH - 8, wy));
  const tribeType = spec.types[0];

  const c: Creature = {
    uid: world.nextUid++,
    speciesId: spec.id,
    name: spec.name,
    types: spec.types,
    tribeType,
    tribeName: TRIBE_NAMES[tribeType],
    villageId: null,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: spec.hp,
    maxHp: spec.hp,
    atk: spec.atk,
    spd: spec.spd,
    level: spec.isLegendary ? 50 : 1,
    kills: 0,
    age: 0,
    attackCooldown: Math.random() * 0.4,
    hitFlash: 0,
    enraged: false,
    facingLeft: Math.random() < 0.5,
    targetUid: null,
    wanderAngle: Math.random() * Math.PI * 2,
    isLegendary: Boolean(spec.isLegendary),
  };

  world.creatures.push(c);
  spawnBurst(world, x, y, TYPE_COLORS[tribeType], 6, 40);
  return c;
}

export function spawnRandomPokemon(world: WorldState, wx: number, wy: number): Creature | null {
  const spec = POKEMON_GEN1[Math.floor(Math.random() * POKEMON_GEN1.length)];
  return spawnPokemon(world, spec.id, wx, wy);
}

export function spawnBiomeSwarm(world: WorldState, wx: number, wy: number, count = 5): void {
  const gx = Math.max(0, Math.min(world.cols - 1, Math.floor(wx / world.tileSize)));
  const gy = Math.max(0, Math.min(world.rows - 1, Math.floor(wy / world.tileSize)));
  const tile = world.tiles[gy * world.cols + gx];
  for (let i = 0; i < count; i++) {
    const ox = (Math.random() - 0.5) * 42;
    const oy = (Math.random() - 0.5) * 42;
    const id = getNativeSpeciesForTile(tile);
    spawnPokemon(world, id, wx + ox, wy + oy);
  }
}

export function spawnBomb(
  world: WorldState,
  kind: Bomb['kind'],
  wx: number,
  wy: number
): void {
  if (kind === 'meteor') {
    world.bombs.push({
      id: world.nextUid++,
      kind: 'meteor',
      x: wx - 220,
      y: wy - 280,
      vx: 220,
      vy: 280,
      z: 300,
      vz: -300,
      fuse: 1.0,
      maxFuse: 1.0,
      radius: 7,
    });
    return;
  }
  if (kind === 'nuke') {
    world.bombs.push({
      id: world.nextUid++,
      kind: 'nuke',
      x: wx,
      y: wy,
      vx: 0,
      vy: 0,
      z: 260,
      vz: -210,
      fuse: 1.24,
      maxFuse: 1.24,
      radius: 14,
    });
    return;
  }
  if (kind === 'voltorb' || kind === 'electrode') {
    world.bombs.push({
      id: world.nextUid++,
      kind,
      x: wx,
      y: wy,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      fuse: kind === 'voltorb' ? 2.6 : 2.2,
      maxFuse: kind === 'voltorb' ? 2.6 : 2.2,
      radius: kind === 'voltorb' ? 5 : 8,
    });
    return;
  }
  // TNT
  world.bombs.push({
    id: world.nextUid++,
    kind: 'tnt',
    x: wx,
    y: wy,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    fuse: 1.8,
    maxFuse: 1.8,
    radius: 4.5,
  });
}

export function applyElementBrush(
  world: WorldState,
  element: 'fire' | 'rain' | 'lightning' | 'blizzard' | 'lava' | 'acid',
  wx: number,
  wy: number,
  brushRadius: number
): void {
  const gx = Math.floor(wx / world.tileSize);
  const gy = Math.floor(wy / world.tileSize);
  const r2 = brushRadius * brushRadius;
  const minX = Math.max(0, Math.floor(gx - brushRadius));
  const maxX = Math.min(world.cols - 1, Math.ceil(gx + brushRadius));
  const minY = Math.max(0, Math.floor(gy - brushRadius));
  const maxY = Math.min(world.rows - 1, Math.ceil(gy + brushRadius));

  if (element === 'lightning') {
    strikeLightning(world, wx, wy, brushRadius * world.tileSize);
    return;
  }

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - gx;
      const dy = y - gy;
      if (dx * dx + dy * dy > r2) continue;
      const idx = y * world.cols + x;
      const tile = world.tiles[idx];

      if (element === 'fire') {
        if (tile !== 'deep_water' && tile !== 'shallow_water') {
          world.fireGrid[idx] = Math.max(world.fireGrid[idx], 4 + Math.random() * 4);
        }
      } else if (element === 'rain') {
        world.fireGrid[idx] = 0;
        if (tile === 'lava') {
          world.tiles[idx] = 'mountain';
        } else if (tile === 'scorched' && Math.random() < 0.25) {
          world.tiles[idx] = 'grass';
        }
      } else if (element === 'blizzard') {
        world.fireGrid[idx] = 0;
        if (tile === 'lava') {
          world.tiles[idx] = 'mountain';
        } else if (tile === 'shallow_water' || tile === 'deep_water') {
          world.tiles[idx] = 'tundra';
        } else if (tile !== 'mountain') {
          world.tiles[idx] = 'tundra';
        }
      } else if (element === 'lava') {
        world.fireGrid[idx] = 0;
        world.treeMask[idx] = 0;
        if (tile === 'deep_water' || tile === 'shallow_water') {
          world.tiles[idx] = 'mountain';
        } else {
          world.tiles[idx] = 'lava';
        }
      } else if (element === 'acid') {
        world.fireGrid[idx] = 0;
        world.treeMask[idx] = 0;
        if (tile !== 'deep_water') {
          world.tiles[idx] = 'acid';
        }
      }
    }
  }

  // Visual weather particles & creature interactions
  const worldRadius = brushRadius * world.tileSize;
  if (element === 'rain') {
    for (let i = 0; i < 6; i++) {
      addParticle(world, {
        x: wx + (Math.random() - 0.5) * worldRadius * 2,
        y: wy - 20 + (Math.random() - 0.5) * worldRadius,
        vx: -15,
        vy: 160,
        life: 0.35,
        maxLife: 0.35,
        size: 2,
        color: '#60a5fa',
        alpha: 0.8,
      });
    }
    for (const c of world.creatures) {
      if (Math.hypot(c.x - wx, c.y - wy) <= worldRadius) {
        if (c.types.includes('water')) {
          c.hp = Math.min(c.maxHp, c.hp + 1.5);
        } else if (c.types.includes('fire')) {
          c.hp -= 1.2;
        }
      }
    }
  } else if (element === 'blizzard') {
    for (let i = 0; i < 8; i++) {
      addParticle(world, {
        x: wx + (Math.random() - 0.5) * worldRadius * 2,
        y: wy + (Math.random() - 0.5) * worldRadius * 2,
        vx: -40 - Math.random() * 40,
        vy: 50 + Math.random() * 40,
        life: 0.5,
        maxLife: 0.5,
        size: 3,
        color: '#e0f2fe',
        alpha: 0.9,
      });
    }
    for (const c of world.creatures) {
      if (Math.hypot(c.x - wx, c.y - wy) <= worldRadius && !c.types.includes('ice')) {
        c.hp -= 1.0;
        c.vx *= 0.6;
        c.vy *= 0.6;
      }
    }
  } else if (element === 'fire') {
    for (let i = 0; i < 5; i++) {
      addParticle(world, {
        x: wx + (Math.random() - 0.5) * worldRadius * 1.5,
        y: wy + (Math.random() - 0.5) * worldRadius * 1.5,
        vx: (Math.random() - 0.5) * 20,
        vy: -30 - Math.random() * 30,
        life: 0.4,
        maxLife: 0.4,
        size: 3,
        color: Math.random() < 0.5 ? '#f97316' : '#facc15',
        alpha: 0.9,
      });
    }
  } else if (element === 'acid') {
    for (let i = 0; i < 4; i++) {
      addParticle(world, {
        x: wx + (Math.random() - 0.5) * worldRadius * 1.5,
        y: wy + (Math.random() - 0.5) * worldRadius * 1.5,
        vx: (Math.random() - 0.5) * 15,
        vy: -15 - Math.random() * 20,
        life: 0.45,
        maxLife: 0.45,
        size: 2.5,
        color: '#a3e635',
        alpha: 0.85,
      });
    }
  }
}

export function strikeLightning(
  world: WorldState,
  wx: number,
  wy: number,
  aoeRadius: number
): void {
  const points: Array<{ x: number; y: number }> = [];
  const startY = wy - 240;
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const jitter = i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 28;
    points.push({
      x: wx + jitter,
      y: startY + (wy - startY) * t,
    });
  }
  world.lightningBolts.push({ points, life: 0.22, maxLife: 0.22 });
  world.screenFlash = Math.max(world.screenFlash, 0.25);
  world.screenFlashColor = '#fef08a';
  world.shake = Math.max(world.shake, 5);

  const gx = Math.floor(wx / world.tileSize);
  const gy = Math.floor(wy / world.tileSize);
  if (gx >= 0 && gx < world.cols && gy >= 0 && gy < world.rows) {
    const idx = gy * world.cols + gx;
    if (world.tiles[idx] !== 'deep_water' && world.tiles[idx] !== 'shallow_water') {
      world.fireGrid[idx] = 5;
    }
  }

  spawnBurst(world, wx, wy, '#facc15', 14, 110);

  const radius = Math.max(28, aoeRadius);
  for (const c of world.creatures) {
    const d = Math.hypot(c.x - wx, c.y - wy);
    if (d <= radius) {
      if (c.types.includes('electric')) {
        c.hp = Math.min(c.maxHp, c.hp + 30);
        c.atk += 2;
        addFloatingText(world, c.x, c.y - 12, 'CHARGED!', '#facc15');
      } else if (!c.types.includes('ground')) {
        const mult = getTypeEffectiveness('electric', c.types);
        const dmg = Math.round(45 * mult);
        damageCreature(world, c, dmg, null, mult);
      }
    }
  }
}

function detonateBomb(world: WorldState, b: Bomb): void {
  const tileRadius = b.radius;
  const worldRadius = tileRadius * world.tileSize;
  const gx = Math.floor(b.x / world.tileSize);
  const gy = Math.floor(b.y / world.tileSize);

  // Crater deformation
  const r2 = tileRadius * tileRadius;
  const minX = Math.max(0, Math.floor(gx - tileRadius));
  const maxX = Math.min(world.cols - 1, Math.ceil(gx + tileRadius));
  const minY = Math.max(0, Math.floor(gy - tileRadius));
  const maxY = Math.min(world.rows - 1, Math.ceil(gy + tileRadius));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - gx;
      const dy = y - gy;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2) {
        const idx = y * world.cols + x;
        world.treeMask[idx] = 0;
        const t = world.tiles[idx];
        if (b.kind === 'meteor' && d2 <= r2 * 0.35) {
          world.tiles[idx] = 'lava';
        } else if (t !== 'deep_water' && t !== 'shallow_water') {
          world.tiles[idx] = 'scorched';
          if (Math.random() < 0.35) {
            world.fireGrid[idx] = 4 + Math.random() * 4;
          }
        }
      }
    }
  }

  // Visual explosion & shake
  if (b.kind === 'nuke') {
    world.screenFlash = 0.85;
    world.screenFlashColor = '#fef9c3';
    world.shake = 18;
    spawnBurst(world, b.x, b.y, '#f97316', 55, 220);
    spawnBurst(world, b.x, b.y, '#facc15', 40, 140);
    spawnBurst(world, b.x, b.y, '#a3e635', 25, 180);
  } else if (b.kind === 'meteor') {
    world.screenFlash = 0.45;
    world.screenFlashColor = '#fed7aa';
    world.shake = 12;
    spawnBurst(world, b.x, b.y, '#ef4444', 35, 170);
    spawnBurst(world, b.x, b.y, '#facc15', 20, 120);
  } else if (b.kind === 'voltorb' || b.kind === 'electrode') {
    world.shake = b.kind === 'electrode' ? 9 : 6;
    spawnBurst(world, b.x, b.y, '#facc15', 26, 150);
    spawnBurst(world, b.x, b.y, '#ef4444', 18, 110);
  } else {
    world.shake = 6;
    spawnBurst(world, b.x, b.y, '#f97316', 22, 130);
  }

  // Blast damage & knockback
  const baseDmg =
    b.kind === 'nuke'
      ? 350
      : b.kind === 'meteor'
      ? 180
      : b.kind === 'electrode'
      ? 130
      : b.kind === 'voltorb'
      ? 90
      : 85;

  for (const c of world.creatures) {
    const dx = c.x - b.x;
    const dy = c.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d <= worldRadius * 1.15) {
      const falloff = 1 - d / (worldRadius * 1.2);
      const dmg = Math.max(15, Math.round(baseDmg * falloff));
      damageCreature(world, c, dmg, null, 1);
      const nx = d > 0.1 ? dx / d : Math.cos(Math.random() * Math.PI * 2);
      const ny = d > 0.1 ? dy / d : Math.sin(Math.random() * Math.PI * 2);
      const kb = (b.kind === 'nuke' ? 260 : 160) * falloff;
      c.vx += nx * kb;
      c.vy += ny * kb;
    }
  }

  for (let i = world.structures.length - 1; i >= 0; i--) {
    const s = world.structures[i];
    const d = Math.hypot(s.x - b.x, s.y - b.y);
    if (d <= worldRadius * 1.15) {
      const falloff = 1 - d / (worldRadius * 1.2);
      s.hp -= Math.max(25, Math.round(baseDmg * falloff));
      if (s.hp <= 0) {
        spawnBurst(world, s.x, s.y, s.color, 12, 85);
        world.structures.splice(i, 1);
      }
    }
  }
}

export function stepWorld(world: WorldState, dt: number): void {
  world.elapsedTime += dt;

  if (world.screenFlash > 0) {
    world.screenFlash = Math.max(0, world.screenFlash - dt * 1.6);
  }
  if (world.shake > 0) {
    world.shake = Math.max(0, world.shake - dt * 28);
  }

  // 1. Update lightning bolts
  for (let i = world.lightningBolts.length - 1; i >= 0; i--) {
    world.lightningBolts[i].life -= dt;
    if (world.lightningBolts[i].life <= 0) {
      world.lightningBolts.splice(i, 1);
    }
  }

  // 2. Update bombs
  for (let i = world.bombs.length - 1; i >= 0; i--) {
    const b = world.bombs[i];
    b.fuse -= dt;

    if (b.kind === 'meteor' || b.kind === 'nuke') {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = Math.max(0, b.z + b.vz * dt);
      if (b.kind === 'meteor' && Math.random() < 0.85) {
        addParticle(world, {
          x: b.x,
          y: b.y - b.z,
          vx: (Math.random() - 0.5) * 30,
          vy: -20,
          life: 0.3,
          maxLife: 0.3,
          size: 4,
          color: Math.random() < 0.5 ? '#f97316' : '#facc15',
          alpha: 0.9,
        });
      }
      if (b.z <= 0 || b.fuse <= 0) {
        detonateBomb(world, b);
        world.bombs.splice(i, 1);
      }
      continue;
    }

    if (b.kind === 'voltorb' || b.kind === 'electrode') {
      // Chase nearest Pokémon
      let nearest: Creature | null = null;
      let bestD = 180;
      for (const c of world.creatures) {
        const d = Math.hypot(c.x - b.x, c.y - b.y);
        if (d < bestD) {
          bestD = d;
          nearest = c;
        }
      }
      if (nearest) {
        const ang = Math.atan2(nearest.y - b.y, nearest.x - b.x);
        const speed = b.kind === 'electrode' ? 95 : 65;
        b.x += Math.cos(ang) * speed * dt;
        b.y += Math.sin(ang) * speed * dt;
      }
      if (bestD < 14 || b.fuse <= 0) {
        detonateBomb(world, b);
        world.bombs.splice(i, 1);
      }
      continue;
    }

    // TNT
    if (Math.random() < 0.4) {
      addParticle(world, {
        x: b.x,
        y: b.y - 6,
        vx: (Math.random() - 0.5) * 20,
        vy: -30,
        life: 0.25,
        maxLife: 0.25,
        size: 2,
        color: '#facc15',
        alpha: 1,
      });
    }
    if (b.fuse <= 0) {
      detonateBomb(world, b);
      world.bombs.splice(i, 1);
    }
  }

  // 3. Fire spread & tile decay
  stepFire(world, dt);

  // 4. Tribes, villages, houses & evolution pods
  stepVillagesAndStructures(world, dt);

  // 5. Update creatures (AI + physics + combat)
  stepCreatures(world, dt);

  // 6. Update projectiles
  stepProjectiles(world, dt);

  // 6. Update particles
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.gravity) p.vy += p.gravity * dt;
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
    }
  }

  // 7. Update floating texts
  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) {
      world.floatingTexts.splice(i, 1);
    }
  }
}

function stepFire(world: WorldState, dt: number): void {
  const { cols, rows, tiles, fireGrid, treeMask } = world;
  for (let i = 0; i < fireGrid.length; i++) {
    if (fireGrid[i] <= 0) continue;
    fireGrid[i] -= dt;
    const t = tiles[i];
    if (t === 'deep_water' || t === 'shallow_water') {
      fireGrid[i] = 0;
      continue;
    }

    // Occasional fire particle
    if (Math.random() < 0.06) {
      const gx = i % cols;
      const gy = Math.floor(i / cols);
      addParticle(world, {
        x: (gx + Math.random()) * world.tileSize,
        y: (gy + Math.random()) * world.tileSize,
        vx: (Math.random() - 0.5) * 12,
        vy: -22 - Math.random() * 18,
        life: 0.35,
        maxLife: 0.35,
        size: 2.5,
        color: Math.random() < 0.5 ? '#f97316' : '#facc15',
        alpha: 0.85,
      });
    }

    // Spread to neighbors
    if (Math.random() < dt * 0.85) {
      const gx = i % cols;
      const gy = Math.floor(i / cols);
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      const [dx, dy] = dirs[Math.floor(Math.random() * 4)];
      const nx = gx + dx;
      const ny = gy + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
        const nIdx = ny * cols + nx;
        const nt = tiles[nIdx];
        if (
          fireGrid[nIdx] <= 0 &&
          (nt === 'forest' || nt === 'grass' || nt === 'swamp')
        ) {
          fireGrid[nIdx] = 3.5 + Math.random() * 4;
        }
      }
    }

    // Burn out terrain
    if (fireGrid[i] <= 0) {
      fireGrid[i] = 0;
      treeMask[i] = 0;
      if (t === 'forest') {
        tiles[i] = 'grass';
      } else if (t === 'grass' || t === 'swamp') {
        tiles[i] = 'scorched';
      }
    }
  }
}

function isBuildableTile(tile: TileType, type: PokemonType): boolean {
  if (tile === 'lava' || tile === 'acid' || tile === 'mountain') return false;
  if (tile === 'deep_water') return false;
  if (tile === 'shallow_water') return type === 'water';
  return true;
}

function evolveCreature(world: WorldState, c: Creature, nextSpeciesId: number): void {
  const nextSpec = POKEMON_BY_ID[nextSpeciesId];
  if (!nextSpec) return;
  const hpRatio = c.maxHp > 0 ? c.hp / c.maxHp : 1;
  c.speciesId = nextSpec.id;
  c.name = nextSpec.name;
  c.types = nextSpec.types;
  c.maxHp = Math.max(c.maxHp + 35, nextSpec.hp);
  c.hp = Math.min(c.maxHp, Math.max(c.maxHp * hpRatio, c.maxHp * 0.85));
  c.atk = Math.max(c.atk + 6, nextSpec.atk);
  c.spd = Math.max(c.spd, nextSpec.spd);
  c.level += 5;
  c.hitFlash = 1;
  spawnBurst(world, c.x, c.y, '#facc15', 16, 105);
  spawnBurst(world, c.x, c.y, TYPE_COLORS[c.tribeType], 10, 80);
  addFloatingText(world, c.x, c.y - 16, `${nextSpec.name}!`, '#facc15');
}

function stepVillagesAndStructures(world: WorldState, dt: number): void {
  const worldW = world.cols * world.tileSize;
  const worldH = world.rows * world.tileSize;

  // 1. Found new villages when un-villaged Pokémon of a tribe gather on buildable land
  if (world.villages.length < MAX_VILLAGES) {
    for (const c of world.creatures) {
      if (c.hp <= 0 || c.age < 1.5) continue;
      const gx = Math.max(0, Math.min(world.cols - 1, Math.floor(c.x / world.tileSize)));
      const gy = Math.max(0, Math.min(world.rows - 1, Math.floor(c.y / world.tileSize)));
      const tile = world.tiles[gy * world.cols + gx];
      if (!isBuildableTile(tile, c.tribeType)) continue;

      const hasNearbySameTribeVillage = world.villages.some(
        (v) => v.type === c.tribeType && Math.hypot(v.x - c.x, v.y - c.y) < 190
      );
      if (hasNearbySameTribeVillage) continue;

      const tooCloseToAnyVillage = world.villages.some(
        (v) => Math.hypot(v.x - c.x, v.y - c.y) < 110
      );
      if (tooCloseToAnyVillage) continue;

      // Require at least 1 ally nearby OR older lone pioneer
      const hasAlly = world.creatures.some(
        (o) => o.uid !== c.uid && o.tribeType === c.tribeType && Math.hypot(o.x - c.x, o.y - c.y) < 120
      );
      if (!hasAlly && c.age < 6) continue;

      const vId = world.nextUid++;
      const color = TYPE_COLORS[c.tribeType];
      const tribeName = generateTribeName(c.tribeType, world);
      c.tribeName = tribeName;
      const village: Village = {
        id: vId,
        parentVillageId: null,
        type: c.tribeType,
        tribeName,
        color,
        x: c.x,
        y: c.y,
        radius: 68,
        houseTimer: 9 + Math.random() * 4,
        podTimer: 10 + Math.random() * 5,
        subvillageTimer: 12 + Math.random() * 6,
      };
      world.villages.push(village);
      c.villageId = vId;

      // Build initial House
      world.structures.push({
        id: world.nextUid++,
        kind: 'house',
        villageId: vId,
        type: c.tribeType,
        color,
        x: c.x + (Math.random() - 0.5) * 20,
        y: c.y + (Math.random() - 0.5) * 20,
        hp: 160,
        maxHp: 160,
        spawnSpeciesId: c.speciesId,
        spawnTimer: 6 + Math.random() * 3,
        occupantUid: null,
        progress: 0,
        duration: 0,
      });

      addFloatingText(world, c.x, c.y - 16, `${c.tribeName}!`, color);
      spawnBurst(world, c.x, c.y, color, 12, 70);
      break; // At most 1 new village per tick
    }
  }

  // 1.5. Merge nearby villages & tribes when their territories are close/overlapping
  for (let i = 0; i < world.villages.length; i++) {
    let mergedThisTick = false;
    for (let j = i + 1; j < world.villages.length; j++) {
      const a = world.villages[i];
      const b = world.villages[j];
      // Don't merge a sub-village with its own parent or sibling sub-villages
      if (
        a.parentVillageId === b.id ||
        b.parentVillageId === a.id ||
        (a.parentVillageId !== null && a.parentVillageId === b.parentVillageId)
      ) {
        continue;
      }
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const sameTribe = a.type === b.type;
      const mergeDist = sameTribe
        ? (a.radius + b.radius) * 0.9
        : (a.radius + b.radius) * 0.72;

      if (dist < mergeDist) {
        const aCount = world.structures.filter((s) => s.villageId === a.id).length;
        const bCount = world.structures.filter((s) => s.villageId === b.id).length;
        const keeper = aCount >= bCount ? a : b;
        const absorbed = keeper === a ? b : a;
        const absorbedIdx = keeper === a ? j : i;

        keeper.x = keeper.x * 0.65 + absorbed.x * 0.35;
        keeper.y = keeper.y * 0.65 + absorbed.y * 0.35;
        keeper.radius = Math.min(135, Math.max(keeper.radius, absorbed.radius) + 12);

        for (const s of world.structures) {
          if (s.villageId === absorbed.id) {
            s.villageId = keeper.id;
            s.type = keeper.type;
            s.color = keeper.color;
          }
        }
        for (const c of world.creatures) {
          if (
            c.villageId === absorbed.id ||
            (c.tribeType === absorbed.type &&
              Math.hypot(c.x - absorbed.x, c.y - absorbed.y) <= absorbed.radius + 45)
          ) {
            c.villageId = keeper.id;
            c.tribeType = keeper.type;
            c.tribeName = keeper.tribeName;
          }
        }

        world.villages.splice(absorbedIdx, 1);
        addFloatingText(
          world,
          keeper.x,
          keeper.y - 18,
          sameTribe ? 'VILLAGES MERGED!' : 'TRIBES MERGED!',
          '#facc15'
        );
        spawnBurst(world, keeper.x, keeper.y, '#facc15', 14, 85);
        mergedThisTick = true;
        break;
      }
    }
    if (mergedThisTick) break;
  }

  // 2. Grow villages (build Houses & Evolution Pods) & prune empty destroyed villages
  for (let i = world.villages.length - 1; i >= 0; i--) {
    const v = world.villages[i];
    const villageStructures = world.structures.filter((s) => s.villageId === v.id);
    const nearbyAllies = world.creatures.filter(
      (c) => c.tribeType === v.type && Math.hypot(c.x - v.x, c.y - v.y) < v.radius + 70
    );

    if (villageStructures.length === 0 && nearbyAllies.length === 0) {
      world.villages.splice(i, 1);
      continue;
    }

    const houses = villageStructures.filter((s) => s.kind === 'house');
    const pods = villageStructures.filter((s) => s.kind === 'evo_pod');
    v.radius = Math.min(135, 58 + villageStructures.length * 9);

    v.houseTimer -= dt;
    if (v.houseTimer <= 0 && houses.length < 5 && nearbyAllies.length > 0) {
      v.houseTimer = 11 + Math.random() * 5;
      const ang = Math.random() * Math.PI * 2;
      const dist = 18 + Math.random() * (v.radius - 20);
      const sx = Math.max(16, Math.min(worldW - 16, v.x + Math.cos(ang) * dist));
      const sy = Math.max(16, Math.min(worldH - 16, v.y + Math.sin(ang) * dist));
      const gx = Math.floor(sx / world.tileSize);
      const gy = Math.floor(sy / world.tileSize);
      const tile = world.tiles[gy * world.cols + gx];
      if (isBuildableTile(tile, v.type)) {
        const sampleAlly = nearbyAllies[Math.floor(Math.random() * nearbyAllies.length)];
        world.structures.push({
          id: world.nextUid++,
          kind: 'house',
          villageId: v.id,
          type: v.type,
          color: v.color,
          x: sx,
          y: sy,
          hp: 160,
          maxHp: 160,
          spawnSpeciesId: sampleAlly.speciesId,
          spawnTimer: 7 + Math.random() * 4,
          occupantUid: null,
          progress: 0,
          duration: 0,
        });
        spawnBurst(world, sx, sy, v.color, 8, 55);
      }
    }

    v.podTimer -= dt;
    if (v.podTimer <= 0 && pods.length < 2 && nearbyAllies.length > 0) {
      v.podTimer = 12 + Math.random() * 6;
      const ang = Math.random() * Math.PI * 2;
      const dist = 18 + Math.random() * (v.radius - 20);
      const sx = Math.max(16, Math.min(worldW - 16, v.x + Math.cos(ang) * dist));
      const sy = Math.max(16, Math.min(worldH - 16, v.y + Math.sin(ang) * dist));
      const gx = Math.floor(sx / world.tileSize);
      const gy = Math.floor(sy / world.tileSize);
      const tile = world.tiles[gy * world.cols + gx];
      if (isBuildableTile(tile, v.type)) {
        world.structures.push({
          id: world.nextUid++,
          kind: 'evo_pod',
          villageId: v.id,
          type: v.type,
          color: v.color,
          x: sx,
          y: sy,
          hp: 200,
          maxHp: 200,
          spawnSpeciesId: 0,
          spawnTimer: 0,
          occupantUid: null,
          progress: 0,
          duration: 7.0,
        });
        spawnBurst(world, sx, sy, '#38bdf8', 10, 65);
        addFloatingText(world, sx, sy - 12, 'EVO POD!', '#38bdf8');
      }
    }

    // Found sub-villages (outposts) for main tribe capitals
    if (v.parentVillageId !== null) {
      if (!world.villages.some((p) => p.id === v.parentVillageId)) {
        v.parentVillageId = null;
      }
    } else {
      v.subvillageTimer -= dt;
      const subCount = world.villages.filter((sv) => sv.parentVillageId === v.id).length;
      if (
        v.subvillageTimer <= 0 &&
        subCount < 2 &&
        villageStructures.length >= 2 &&
        nearbyAllies.length >= 2 &&
        world.villages.length < MAX_VILLAGES + 12
      ) {
        v.subvillageTimer = 15 + Math.random() * 6;
        const ang = Math.random() * Math.PI * 2;
        const dist = v.radius + 32 + Math.random() * 34;
        const sx = Math.max(24, Math.min(worldW - 24, v.x + Math.cos(ang) * dist));
        const sy = Math.max(24, Math.min(worldH - 24, v.y + Math.sin(ang) * dist));
        const gx = Math.floor(sx / world.tileSize);
        const gy = Math.floor(sy / world.tileSize);
        const tile = world.tiles[gy * world.cols + gx];
        const tooClose = world.villages.some((other) => Math.hypot(other.x - sx, other.y - sy) < 65);
        if (!tooClose && isBuildableTile(tile, v.type)) {
          const subId = world.nextUid++;
          const sampleAlly = nearbyAllies[Math.floor(Math.random() * nearbyAllies.length)];
          const subName = generateSubvillageName(v.type, world);
          world.villages.push({
            id: subId,
            parentVillageId: v.id,
            type: v.type,
            tribeName: subName,
            color: v.color,
            x: sx,
            y: sy,
            radius: 46,
            houseTimer: 10 + Math.random() * 4,
            podTimer: 14 + Math.random() * 6,
            subvillageTimer: 999,
          });
          world.structures.push({
            id: world.nextUid++,
            kind: 'house',
            villageId: subId,
            type: v.type,
            color: v.color,
            x: sx + (Math.random() - 0.5) * 12,
            y: sy + (Math.random() - 0.5) * 12,
            hp: 150,
            maxHp: 150,
            spawnSpeciesId: sampleAlly.speciesId,
            spawnTimer: 7 + Math.random() * 3,
            occupantUid: null,
            progress: 0,
            duration: 0,
          });
          spawnBurst(world, sx, sy, v.color, 10, 65);
          addFloatingText(world, sx, sy - 14, subName, v.color);
        }
      }
    }
  }

  // 3. Step Houses (spawn Pokémon) & Evolution Pods (evolve Pokémon after a timer)
  for (let i = world.structures.length - 1; i >= 0; i--) {
    const s = world.structures[i];
    const gx = Math.max(0, Math.min(world.cols - 1, Math.floor(s.x / world.tileSize)));
    const gy = Math.max(0, Math.min(world.rows - 1, Math.floor(s.y / world.tileSize)));
    const idx = gy * world.cols + gx;
    const tile = world.tiles[idx];

    // Environmental damage to structures
    if (world.fireGrid[idx] > 0 && s.type !== 'fire') s.hp -= 14 * dt;
    if (tile === 'lava' && s.type !== 'fire') s.hp -= 35 * dt;
    if (tile === 'acid' && s.type !== 'poison') s.hp -= 24 * dt;

    if (s.hp <= 0) {
      spawnBurst(world, s.x, s.y, s.color, 10, 75);
      world.structures.splice(i, 1);
      continue;
    }

    if (s.kind === 'house') {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        s.spawnTimer = 9 + Math.random() * 4;
        if (world.creatures.length < MAX_CREATURES) {
          const nearbyTribeCount = world.creatures.filter(
            (c) => c.tribeType === s.type && Math.hypot(c.x - s.x, c.y - s.y) < 110
          ).length;
          if (nearbyTribeCount < 12) {
            const spawned = spawnPokemon(
              world,
              s.spawnSpeciesId,
              s.x + (Math.random() - 0.5) * 18,
              s.y + (Math.random() - 0.5) * 18
            );
            if (spawned) {
              spawned.villageId = s.villageId;
            }
          }
        }
      }
    } else if (s.kind === 'evo_pod') {
      if (s.occupantUid !== null) {
        const occ = world.creatures.find((c) => c.uid === s.occupantUid && c.hp > 0);
        const evos = occ ? POKEMON_BY_ID[occ.speciesId]?.evolvesTo : undefined;
        if (!occ || !evos || evos.length === 0 || Math.hypot(occ.x - s.x, occ.y - s.y) > 36) {
          s.occupantUid = null;
          s.progress = 0;
        } else {
          // Hold Pokémon gently near pod & charge evolution
          occ.vx *= 0.6;
          occ.vy *= 0.6;
          occ.x += (s.x - occ.x) * Math.min(1, dt * 4);
          occ.y += (s.y - occ.y) * Math.min(1, dt * 4);
          s.progress += dt;

          if (Math.random() < 0.35) {
            addParticle(world, {
              x: s.x + (Math.random() - 0.5) * 14,
              y: s.y + 4,
              vx: 0,
              vy: -28 - Math.random() * 18,
              life: 0.45,
              maxLife: 0.45,
              size: 2.5,
              color: '#38bdf8',
              alpha: 0.9,
            });
          }

          if (s.progress >= s.duration) {
            const nextId = evos[Math.floor(Math.random() * evos.length)];
            evolveCreature(world, occ, nextId);
            s.occupantUid = null;
            s.progress = 0;
          }
        }
      } else {
        // Look for an evolvable same-tribe Pokémon within range
        for (const c of world.creatures) {
          if (c.hp <= 0 || c.tribeType !== s.type) continue;
          const evos = POKEMON_BY_ID[c.speciesId]?.evolvesTo;
          if (!evos || evos.length === 0) continue;
          if (Math.hypot(c.x - s.x, c.y - s.y) <= 24) {
            s.occupantUid = c.uid;
            s.progress = 0;
            break;
          }
        }
      }
    }
  }
}

function canCrossTile(c: Creature, tile: TileType): boolean {
  if (tile === 'deep_water' || tile === 'shallow_water') {
    return c.types.includes('water');
  }
  return true;
}

function stepCreatures(world: WorldState, dt: number): void {
  const creatures = world.creatures;
  const worldW = world.cols * world.tileSize;
  const worldH = world.rows * world.tileSize;

  for (let i = creatures.length - 1; i >= 0; i--) {
    const c = creatures[i];
    if (c.hp <= 0) continue;

    c.age += dt;
    if (c.attackCooldown > 0) c.attackCooldown -= dt;
    if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt * 5);

    // Environmental hazards & biome affinity
    const gx = Math.max(0, Math.min(world.cols - 1, Math.floor(c.x / world.tileSize)));
    const gy = Math.max(0, Math.min(world.rows - 1, Math.floor(c.y / world.tileSize)));
    const idx = gy * world.cols + gx;
    const tile: TileType = world.tiles[idx];

    if (world.fireGrid[idx] > 0 && !c.types.includes('fire') && !c.types.includes('flying')) {
      c.hp -= 12 * dt;
    }
    if (tile === 'lava' && !c.types.includes('fire') && !c.types.includes('flying')) {
      c.hp -= 28 * dt;
    }
    if (tile === 'acid' && !c.types.includes('poison') && !c.types.includes('steel')) {
      c.hp -= 22 * dt;
    }

    if (c.hp <= 0) {
      handleKO(world, c, null);
      continue;
    }

    // Target acquisition: find nearest rival tribe Pokémon (or any if enraged)
    let target: Creature | null = null;
    let bestDist = 185;
    for (let j = 0; j < creatures.length; j++) {
      if (i === j) continue;
      const other = creatures[j];
      if (other.hp <= 0) continue;
      if (!c.enraged && other.tribeType === c.tribeType) continue;
      const d = Math.hypot(other.x - c.x, other.y - c.y);
      if (d < bestDist) {
        bestDist = d;
        target = other;
      }
    }

    // If no rival Pokémon nearby, check for enemy structures or an empty friendly Evolution Pod
    let targetStruct: Structure | null = null;
    let seekPod: Structure | null = null;
    if (!target) {
      let bestStructDist = 150;
      for (const s of world.structures) {
        if (s.type !== c.tribeType) {
          const d = Math.hypot(s.x - c.x, s.y - c.y);
          if (d < bestStructDist) {
            bestStructDist = d;
            targetStruct = s;
          }
        }
      }
      if (!targetStruct) {
        const canEvolve = Boolean(POKEMON_BY_ID[c.speciesId]?.evolvesTo?.length);
        if (canEvolve) {
          let bestPodDist = 115;
          for (const s of world.structures) {
            if (s.kind === 'evo_pod' && s.type === c.tribeType && s.occupantUid === null) {
              const d = Math.hypot(s.x - c.x, s.y - c.y);
              if (d < bestPodDist) {
                bestPodDist = d;
                seekPod = s;
              }
            }
          }
        }
      }
    }

    let speedMult = 1.0;
    if (tile === 'deep_water') {
      speedMult = c.types.includes('water') ? 1.25 : 0.4;
    } else if (tile === 'shallow_water') {
      speedMult = c.types.includes('water') ? 1.2 : 0.6;
    } else if (tile === 'tundra') {
      speedMult = c.types.includes('ice') ? 1.2 : 0.75;
    } else if (tile === 'mountain') {
      speedMult = c.types.includes('flying') || c.types.includes('rock') ? 1.0 : 0.55;
    }

    const baseSpeed = (24 + c.spd * 0.42) * speedMult;

    if (target) {
      c.targetUid = target.uid;
      const dx = target.x - c.x;
      const dy = target.y - c.y;
      const dist = Math.hypot(dx, dy);
      const isRanged = isRangedType(c.types[0]);
      const preferredRange = isRanged ? 68 : 18;

      if (dist > preferredRange) {
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        c.vx += (nx * baseSpeed - c.vx) * Math.min(1, dt * 6);
        c.vy += (ny * baseSpeed - c.vy) * Math.min(1, dt * 6);
      } else {
        c.vx *= 0.85;
        c.vy *= 0.85;
        if (c.attackCooldown <= 0) {
          performAttack(world, c, target, isRanged);
        }
      }
    } else if (targetStruct) {
      c.targetUid = null;
      const dx = targetStruct.x - c.x;
      const dy = targetStruct.y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 22) {
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        c.vx += (nx * baseSpeed - c.vx) * Math.min(1, dt * 5);
        c.vy += (ny * baseSpeed - c.vy) * Math.min(1, dt * 5);
      } else {
        c.vx *= 0.8;
        c.vy *= 0.8;
        if (c.attackCooldown <= 0) {
          c.attackCooldown = 0.7;
          targetStruct.hp -= c.atk;
          spawnBurst(world, targetStruct.x, targetStruct.y, TYPE_COLORS[c.tribeType], 4, 55);
        }
      }
    } else if (seekPod) {
      c.targetUid = null;
      const dx = seekPod.x - c.x;
      const dy = seekPod.y - c.y;
      const dist = Math.hypot(dx, dy) || 1;
      c.vx += ((dx / dist) * baseSpeed * 0.85 - c.vx) * Math.min(1, dt * 4);
      c.vy += ((dy / dist) * baseSpeed * 0.85 - c.vy) * Math.min(1, dt * 4);
    } else {
      c.targetUid = null;
      c.wanderAngle += (Math.random() - 0.5) * dt * 4;
      const wx = Math.cos(c.wanderAngle) * baseSpeed * 0.55;
      const wy = Math.sin(c.wanderAngle) * baseSpeed * 0.55;
      c.vx += (wx - c.vx) * Math.min(1, dt * 3);
      c.vy += (wy - c.vy) * Math.min(1, dt * 3);
    }

    if (Math.abs(c.vx) > 2) {
      c.facingLeft = c.vx < 0;
    }

    // Move with water-crossing restriction (only Water-type Pokémon can enter water)
    const nextX = Math.max(8, Math.min(worldW - 8, c.x + c.vx * dt));
    const nextY = Math.max(8, Math.min(worldH - 8, c.y + c.vy * dt));
    const curIsWater = tile === 'deep_water' || tile === 'shallow_water';

    const ngx = Math.max(0, Math.min(world.cols - 1, Math.floor(nextX / world.tileSize)));
    const ngy = Math.max(0, Math.min(world.rows - 1, Math.floor(nextY / world.tileSize)));
    const tileX = world.tiles[gy * world.cols + ngx];
    const tileY = world.tiles[ngy * world.cols + gx];

    if (curIsWater && !c.types.includes('water')) {
      // Stranded on water (e.g. spawned on water or water painted underneath): allow moving freely to escape toward shore
      c.x = nextX;
      c.y = nextY;
    } else {
      if (canCrossTile(c, tileX)) {
        c.x = nextX;
      } else {
        c.vx = -c.vx * 0.6;
        c.wanderAngle = Math.PI - c.wanderAngle + (Math.random() - 0.5) * 0.5;
      }
      if (canCrossTile(c, tileY)) {
        c.y = nextY;
      } else {
        c.vy = -c.vy * 0.6;
        c.wanderAngle = -c.wanderAngle + (Math.random() - 0.5) * 0.5;
      }
    }

    // World bounds bounce
    if (c.x <= 8) {
      c.x = 8;
      c.vx = Math.abs(c.vx);
      c.wanderAngle = 0;
    } else if (c.x >= worldW - 8) {
      c.x = worldW - 8;
      c.vx = -Math.abs(c.vx);
      c.wanderAngle = Math.PI;
    }
    if (c.y <= 8) {
      c.y = 8;
      c.vy = Math.abs(c.vy);
      c.wanderAngle = Math.PI / 2;
    } else if (c.y >= worldH - 8) {
      c.y = worldH - 8;
      c.vy = -Math.abs(c.vy);
      c.wanderAngle = -Math.PI / 2;
    }
  }

  // Remove dead creatures
  for (let i = creatures.length - 1; i >= 0; i--) {
    if (creatures[i].hp <= 0) {
      creatures.splice(i, 1);
    }
  }
}

function isRangedType(type: string): boolean {
  return (
    type === 'fire' ||
    type === 'water' ||
    type === 'electric' ||
    type === 'psychic' ||
    type === 'ice' ||
    type === 'grass' ||
    type === 'dragon' ||
    type === 'ghost' ||
    type === 'poison'
  );
}

function performAttack(
  world: WorldState,
  attacker: Creature,
  defender: Creature,
  isRanged: boolean
): void {
  const atkType = attacker.types[0];
  attacker.attackCooldown = Math.max(0.32, 0.95 - attacker.spd * 0.003);

  if (isRanged) {
    const dx = defender.x - attacker.x;
    const dy = defender.y - attacker.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 210;
    world.projectiles.push({
      id: world.nextUid++,
      x: attacker.x,
      y: attacker.y,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      ownerUid: attacker.uid,
      ownerType: attacker.tribeType,
      type: atkType,
      damage: attacker.atk,
      life: 0.75,
      color: TYPE_COLORS[atkType],
      radius: attacker.isLegendary ? 4.5 : 3.2,
    });
  } else {
    // Melee lunge
    const dx = defender.x - attacker.x;
    const dy = defender.y - attacker.y;
    const dist = Math.hypot(dx, dy) || 1;
    attacker.vx += (dx / dist) * 60;
    attacker.vy += (dy / dist) * 60;

    const mult = getTypeEffectiveness(atkType, defender.types);
    const crit = Math.random() < 0.1 ? 1.5 : 1;
    const dmg = Math.max(1, Math.round(attacker.atk * mult * crit * (0.85 + Math.random() * 0.3)));
    damageCreature(world, defender, dmg, attacker, mult);
    defender.vx += (dx / dist) * 75;
    defender.vy += (dy / dist) * 75;
    spawnBurst(world, defender.x, defender.y, TYPE_COLORS[atkType], 5, 65);
  }
}

function stepProjectiles(world: WorldState, dt: number): void {
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const p = world.projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    let hit = false;
    for (const c of world.creatures) {
      if (c.uid === p.ownerUid || c.hp <= 0) continue;
      if (c.tribeType === p.ownerType && !c.enraged) continue;
      if (Math.hypot(c.x - p.x, c.y - p.y) <= 11 + p.radius) {
        const mult = getTypeEffectiveness(p.type, c.types);
        const dmg = Math.max(1, Math.round(p.damage * mult * (0.85 + Math.random() * 0.3)));
        const owner = world.creatures.find((o) => o.uid === p.ownerUid) || null;
        damageCreature(world, c, dmg, owner, mult);
        spawnBurst(world, p.x, p.y, p.color, 6, 70);
        hit = true;
        break;
      }
    }

    if (hit || p.life <= 0) {
      world.projectiles.splice(i, 1);
    }
  }
}

export function damageCreature(
  world: WorldState,
  target: Creature,
  dmg: number,
  attacker: Creature | null,
  mult: number
): void {
  if (target.hp <= 0) return;
  target.hp -= dmg;
  target.hitFlash = 1;

  let text = `${dmg}`;
  let color = '#ffffff';
  if (mult >= 2) {
    text = `${dmg}!`;
    color = '#facc15';
  } else if (mult === 0) {
    text = '0';
    color = '#94a3b8';
  } else if (mult < 1) {
    color = '#cbd5e1';
  }
  addFloatingText(world, target.x, target.y - 10, text, color);

  if (target.hp <= 0) {
    handleKO(world, target, attacker);
  }
}

function handleKO(world: WorldState, victim: Creature, attacker: Creature | null): void {
  victim.hp = 0;
  world.totalKOs += 1;
  spawnBurst(world, victim.x, victim.y, TYPE_COLORS[victim.types[0]], 12, 95);
  addFloatingText(world, victim.x, victim.y - 14, 'KO!', '#ef4444');

  if (attacker && attacker.hp > 0) {
    attacker.kills += 1;
    attacker.level += 1;
    attacker.maxHp += 8;
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + 15);
    attacker.atk += 2;
  }
}

export function spawnBurst(
  world: WorldState,
  x: number,
  y: number,
  color: string,
  count: number,
  speed: number
): void {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.7) * speed;
    addParticle(world, {
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.25 + Math.random() * 0.3,
      maxLife: 0.55,
      size: 2 + Math.random() * 2.5,
      color,
      alpha: 1,
    });
  }
}

function addParticle(world: WorldState, p: WorldState['particles'][number]): void {
  if (world.particles.length >= MAX_PARTICLES) {
    world.particles.shift();
  }
  world.particles.push(p);
}

function addFloatingText(
  world: WorldState,
  x: number,
  y: number,
  text: string,
  color: string
): void {
  if (world.floatingTexts.length > 100) {
    world.floatingTexts.shift();
  }
  world.floatingTexts.push({
    x: x + (Math.random() - 0.5) * 6,
    y,
    vy: -24,
    text,
    color,
    life: 0.65,
    maxLife: 0.65,
  });
}

export function getActiveFireCount(world: WorldState): number {
  let count = 0;
  for (let i = 0; i < world.fireGrid.length; i++) {
    if (world.fireGrid[i] > 0) count++;
  }
  return count;
}
