import { POKEMON_BY_ID, POKEMON_GEN1 } from '../data/pokemonGen1';
import { getTypeEffectiveness, TYPE_COLORS } from '../data/typeChart';
import type { Bomb, Creature, TileType, WorldState } from './types';
import { getNativeSpeciesForTile } from './worldGen';

const MAX_PARTICLES = 900;
const MAX_CREATURES = 450;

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

  const c: Creature = {
    uid: world.nextUid++,
    speciesId: spec.id,
    name: spec.name,
    types: spec.types,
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
  spawnBurst(world, x, y, TYPE_COLORS[spec.types[0]], 6, 40);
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

  // 4. Update creatures (AI + physics + combat)
  stepCreatures(world, dt);

  // 5. Update projectiles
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

    // Target acquisition: find nearest rival (different species, or any if enraged)
    let target: Creature | null = null;
    let bestDist = 185;
    for (let j = 0; j < creatures.length; j++) {
      if (i === j) continue;
      const other = creatures[j];
      if (other.hp <= 0) continue;
      if (!c.enraged && other.speciesId === c.speciesId) continue;
      const d = Math.hypot(other.x - c.x, other.y - c.y);
      if (d < bestDist) {
        bestDist = d;
        target = other;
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
      ownerSpeciesId: attacker.speciesId,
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
      if (c.speciesId === p.ownerSpeciesId && !c.enraged) continue;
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
