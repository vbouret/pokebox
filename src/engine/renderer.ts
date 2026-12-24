import { getPokemonSpriteUrl } from '../data/pokemonGen1';
import { TYPE_COLORS } from '../data/typeChart';
import type { TileType, WorldState } from './types';

const TILE_COLORS: Record<TileType, string> = {
  deep_water: '#18468c',
  shallow_water: '#2b74c7',
  sand: '#e6c87a',
  grass: '#5eb858',
  forest: '#3c8c42',
  volcano: '#3f3836',
  lava: '#d94814',
  tundra: '#dce9f5',
  swamp: '#4b692f',
  mountain: '#6e6863',
  scorched: '#2a2625',
  acid: '#6ea81e',
};

function tileHash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) & 255;
}

function isWaterTile(t: TileType | undefined): boolean {
  return t === 'deep_water' || t === 'shallow_water';
}

const spriteCache = new Map<number, HTMLImageElement>();

export function getCachedSprite(speciesId: number): HTMLImageElement {
  let img = spriteCache.get(speciesId);
  if (!img) {
    img = new Image();
    img.src = getPokemonSpriteUrl(speciesId);
    spriteCache.set(speciesId, img);
  }
  return img;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface RenderOptions {
  selectedUid: number | null;
  hoverWorldX: number | null;
  hoverWorldY: number | null;
  brushRadiusTiles: number;
  showBrushPreview: boolean;
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  camera: Camera,
  width: number,
  height: number,
  opts: RenderOptions
): void {
  ctx.imageSmoothingEnabled = false;

  // Clear background
  ctx.fillStyle = '#0d0b0a';
  ctx.fillRect(0, 0, width, height);

  ctx.save();

  // Apply camera shake
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;

  ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  const { cols, rows, tileSize, tiles, treeMask, fireGrid } = world;
  const time = world.elapsedTime;

  // Visible tile bounds culling
  const halfW = width / 2 / camera.zoom;
  const halfH = height / 2 / camera.zoom;
  const minX = Math.max(0, Math.floor((camera.x - halfW) / tileSize) - 1);
  const maxX = Math.min(cols - 1, Math.ceil((camera.x + halfW) / tileSize) + 1);
  const minY = Math.max(0, Math.floor((camera.y - halfH) / tileSize) - 1);
  const maxY = Math.min(rows - 1, Math.ceil((camera.y + halfH) / tileSize) + 1);

  // 1. Pass 1: Terrain tiles, biome textures & edge transitions
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * cols + x;
      const t = tiles[idx];
      const px = x * tileSize;
      const py = y * tileSize;
      const h = tileHash(x, y);

      ctx.fillStyle = TILE_COLORS[t];
      ctx.fillRect(px, py, tileSize + 0.4, tileSize + 0.4);

      if (t === 'deep_water') {
        if (h < 85) {
          ctx.fillStyle = '#143c7a';
          ctx.fillRect(px, py, tileSize, tileSize);
        }
        const wave = ((x * 5 + y * 9 + Math.floor(time * 2.2)) % 17) === 0;
        if (wave) {
          ctx.fillStyle = 'rgba(147, 197, 253, 0.24)';
          ctx.fillRect(px + 2, py + 4, 5, 1.5);
          ctx.fillRect(px + 5, py + 6, 4, 1.5);
        }
      } else if (t === 'shallow_water') {
        if (h < 95) {
          ctx.fillStyle = '#3484d6';
          ctx.fillRect(px, py, tileSize, tileSize);
        }
        const shimmer = ((x * 7 + y * 11 + Math.floor(time * 2.8)) % 13) === 0;
        if (shimmer) {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.36)';
          ctx.fillRect(px + 2, py + 5, 6, 1.5);
        }
        // Animated shoreline foam where shallow water touches land
        const foamShift = Math.sin(time * 3 + x * 0.7 + y * 0.7) > 0 ? 2.5 : 1.5;
        const topLand = y > 0 && !isWaterTile(tiles[(y - 1) * cols + x]);
        const botLand = y < rows - 1 && !isWaterTile(tiles[(y + 1) * cols + x]);
        const leftLand = x > 0 && !isWaterTile(tiles[y * cols + (x - 1)]);
        const rightLand = x < cols - 1 && !isWaterTile(tiles[y * cols + (x + 1)]);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.62)';
        if (topLand) ctx.fillRect(px, py, tileSize, foamShift);
        if (botLand) ctx.fillRect(px, py + tileSize - foamShift, tileSize, foamShift);
        if (leftLand) ctx.fillRect(px, py, foamShift, tileSize);
        if (rightLand) ctx.fillRect(px + tileSize - foamShift, py, foamShift, tileSize);
      } else if (t === 'sand') {
        if (h < 90) {
          ctx.fillStyle = '#f0d890';
          ctx.fillRect(px + 1, py + (h % 6) + 2, 7, 2);
        } else if (h > 225) {
          // Tiny pebble / seashell
          ctx.fillStyle = '#c49b4f';
          ctx.fillRect(px + 4, py + 7, 2, 2);
          ctx.fillStyle = '#fff5d6';
          ctx.fillRect(px + 4, py + 6, 2, 1);
        }
        // Wet-sand edge where sand meets water
        if (y < rows - 1 && isWaterTile(tiles[(y + 1) * cols + x])) {
          ctx.fillStyle = '#cfa95c';
          ctx.fillRect(px, py + tileSize - 2, tileSize, 2);
        }
      } else if (t === 'grass') {
        if (h < 80) {
          ctx.fillStyle = '#52a84c';
          ctx.fillRect(px, py, tileSize, tileSize);
        } else if (h < 135) {
          // Pixel grass blades
          ctx.fillStyle = '#3f8f3b';
          const gx = px + (h % 6) + 2;
          const gy = py + ((h >> 3) % 5) + 4;
          ctx.fillRect(gx, gy, 1.5, 3);
          ctx.fillRect(gx + 2.5, gy + 1, 1.5, 2.5);
        } else if (h > 236) {
          // Tiny wildflower cluster (red, yellow, or white)
          ctx.fillStyle = '#357a32';
          ctx.fillRect(px + 5, py + 7, 2, 2);
          ctx.fillStyle = h % 3 === 0 ? '#fde047' : h % 3 === 1 ? '#f87171' : '#f8fafc';
          ctx.fillRect(px + 4, py + 5, 2, 2);
          ctx.fillRect(px + 7, py + 6, 2, 2);
        }
      } else if (t === 'forest') {
        if (h < 100) {
          ctx.fillStyle = '#337a38';
          ctx.fillRect(px, py, tileSize, tileSize);
        } else if (h > 215) {
          // Moss / clover patch
          ctx.fillStyle = '#52a84c';
          ctx.fillRect(px + 3, py + 5, 3, 2);
          ctx.fillRect(px + 5, py + 4, 2, 2);
        }
      } else if (t === 'swamp') {
        if (h < 85) {
          // Murky bog puddle
          ctx.fillStyle = '#344c26';
          ctx.fillRect(px + 1, py + 3, 9, 6);
          ctx.fillStyle = '#293d1e';
          ctx.fillRect(px + 3, py + 5, 5, 3);
        } else if (h > 218) {
          // Lily pad + occasional pink lotus
          ctx.fillStyle = '#2c4220';
          ctx.fillRect(px + 3, py + 5, 6, 4);
          ctx.fillStyle = '#7cb342';
          ctx.fillRect(px + 3, py + 4, 5, 4);
          if (h > 240) {
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(px + 5, py + 4, 2, 2);
          }
        }
      } else if (t === 'tundra') {
        if (h < 90) {
          ctx.fillStyle = '#edf5fc';
          ctx.fillRect(px + 1, py + 2, 8, 4);
        } else if (h > 210) {
          // Ice glint / snowdrift shadow
          ctx.fillStyle = '#b4d2ec';
          ctx.fillRect(px + 2, py + 8, 7, 2);
        }
      } else if (t === 'volcano') {
        if (h < 95) {
          ctx.fillStyle = '#322c2a';
          ctx.fillRect(px, py, tileSize, tileSize);
        } else if (h > 218) {
          // Glowing magma crack
          const glow = 0.65 + 0.35 * Math.sin(time * 4 + x + y);
          ctx.fillStyle = `rgba(249, 115, 22, ${glow})`;
          ctx.fillRect(px + 3, py + 5, 5, 1.5);
          ctx.fillRect(px + 6, py + 6, 3, 1.5);
        }
      } else if (t === 'lava') {
        const wave = Math.sin(time * 3 + x * 0.9 + y * 0.7);
        ctx.fillStyle = wave > 0.35 ? '#f59e0b' : '#ea580c';
        ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 2);
        if (wave > 0.65) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(px + 4, py + 4, 4, 3);
        }
      } else if (t === 'acid') {
        const bubble = ((x * 5 + y * 11 + Math.floor(time * 4)) % 11) === 0;
        if (h < 90) {
          ctx.fillStyle = '#5c9118';
          ctx.fillRect(px, py, tileSize, tileSize);
        }
        if (bubble) {
          ctx.fillStyle = '#bef264';
          ctx.fillRect(px + 4, py + 4, 3, 3);
          ctx.fillStyle = '#ecfccb';
          ctx.fillRect(px + 4, py + 4, 1.5, 1.5);
        }
      } else if (t === 'mountain') {
        const southIsMountain = y < rows - 1 && tiles[(y + 1) * cols + x] === 'mountain';
        const northIsMountain = y > 0 && tiles[(y - 1) * cols + x] === 'mountain';
        // Layered rocky ridge + 3D cliff face when overlooking lower terrain
        ctx.fillStyle = '#827b75';
        ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 4);
        ctx.fillStyle = '#57524e';
        ctx.fillRect(px, py + tileSize - 4, tileSize, 4);
        if (!southIsMountain) {
          ctx.fillStyle = '#3f3b38';
          ctx.fillRect(px, py + tileSize - 3, tileSize, 3);
        }
        if (northIsMountain && southIsMountain && h > 135) {
          // Snow-capped interior ridge
          ctx.fillStyle = '#eef4fa';
          ctx.fillRect(px + 2, py + 1, tileSize - 4, 4);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(px + 3, py + 5, tileSize - 6, 1.5);
        } else if (h > 170) {
          ctx.fillStyle = '#a39c95';
          ctx.fillRect(px + 2, py + 2, 5, 3);
        }
      } else if (t === 'scorched') {
        if (h < 95) {
          ctx.fillStyle = '#1e1b1a';
          ctx.fillRect(px + 2, py + 2, 7, 7);
        } else if (h > 240) {
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(px + 5, py + 5, 2, 2);
        }
      }
    }
  }

  // 2. Pass 2: Layered pixel-art biome props & animated fires (drawn in Y-order for overlap depth)
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * cols + x;
      const t = tiles[idx];
      const px = x * tileSize;
      const py = y * tileSize;
      const h = tileHash(x, y);

      if (treeMask[idx] === 1) {
        drawBiomeProp(ctx, t, px, py, h, time);
      }

      // Animated multi-layered flame tongues
      if (fireGrid[idx] > 0) {
        const sway = Math.sin(time * 14 + x * 1.7 + y * 1.3) * 1.4;
        ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
        ctx.fillRect(px + 2, py + 4, 8, 6);
        ctx.fillStyle = 'rgba(249, 115, 22, 0.92)';
        ctx.fillRect(px + 3 + sway * 0.5, py + 1, 6, 7);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.95)';
        ctx.fillRect(px + 4 + sway, py - 1, 4, 5);
      }
    }
  }

  // 3.5. Draw Tribe Village Territories, Frontiers & Sub-village Roads
  for (const v of world.villages) {
    if (v.parentVillageId !== null) {
      const parent = world.villages.find((p) => p.id === v.parentVillageId);
      if (parent) {
        ctx.save();
        ctx.strokeStyle = v.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(parent.x, parent.y);
        ctx.lineTo(v.x, v.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  for (const v of world.villages) {
    const isSub = v.parentVillageId !== null;
    ctx.save();

    // Soft territory tint
    ctx.fillStyle = v.color;
    ctx.globalAlpha = isSub ? 0.08 : 0.11;
    ctx.beginPath();
    ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
    ctx.fill();

    // Dark outer contrast halo for crisp frontier visibility
    ctx.strokeStyle = 'rgba(9, 13, 22, 0.75)';
    ctx.globalAlpha = 1;
    ctx.lineWidth = isSub ? 3.2 : 4.4;
    if (isSub) ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Bright tribe-colored frontier outline
    ctx.strokeStyle = v.color;
    ctx.globalAlpha = isSub ? 0.75 : 0.92;
    ctx.lineWidth = isSub ? 1.8 : 2.6;
    ctx.beginPath();
    ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Tribe / Outpost name banner
    ctx.font = isSub ? 'bold 8px sans-serif' : 'bold 9.5px sans-serif';
    ctx.textAlign = 'center';
    const displayLabel = isSub ? `⚑ ${v.tribeName}` : `★ ${v.tribeName}`;
    const labelW = ctx.measureText(displayLabel).width + 10;
    const labelH = isSub ? 11 : 13;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(v.x - labelW / 2, v.y - v.radius - labelH - 2, labelW, labelH);
    ctx.strokeStyle = v.color;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(v.x - labelW / 2, v.y - v.radius - labelH - 2, labelW, labelH);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(displayLabel, v.x, v.y - v.radius - 5);
  }

  // Precompute active evolution pod occupants for levitation animation
  const evolvingByUid = new Map<number, { progress: number; duration: number; x: number; y: number }>();
  for (const s of world.structures) {
    if (s.kind === 'evo_pod' && s.occupantUid !== null) {
      evolvingByUid.set(s.occupantUid, {
        progress: s.progress,
        duration: s.duration || 7,
        x: s.x,
        y: s.y,
      });
    }
  }

  // 3.6. Draw Houses & Evolution Upgrade Stations
  for (const s of world.structures) {
    if (s.kind === 'house') {
      drawHouseSprite(ctx, s.x, s.y, s.color, s.id, time);
    } else {
      drawEvoPodSprite(ctx, s.x, s.y, s.color, s.occupantUid !== null, s.progress, s.duration, time);
    }

    // Structure HP bar if damaged
    if (s.hp < s.maxHp) {
      const ratio = Math.max(0, s.hp / s.maxHp);
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(s.x - 10, s.y + 11, 20, 4);
      ctx.fillStyle = ratio > 0.5 ? '#48a868' : '#d94338';
      ctx.fillRect(s.x - 9, s.y + 12, 18 * ratio, 2);
    }
  }

  // 4. Draw bombs
  for (const b of world.bombs) {
    if (b.kind === 'meteor' || b.kind === 'nuke') {
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const drawY = b.y - b.z;
      if (b.kind === 'meteor') {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(b.x, drawY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(b.x, drawY, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Nuke warhead
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(b.x - 5, drawY - 12, 10, 20);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(b.x - 5, drawY - 4, 10, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(b.x - 3, drawY + 8, 6, 4);
      }
    } else if (b.kind === 'voltorb' || b.kind === 'electrode') {
      const spriteId = b.kind === 'voltorb' ? 100 : 101;
      const img = getCachedSprite(spriteId);
      const size = b.kind === 'electrode' ? 28 : 22;
      const pulse = 1 + Math.sin(time * 24) * 0.1;
      const flash = Math.floor(b.fuse * 10) % 2 === 0;
      if (flash) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, size * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(pulse, 2 - pulse);
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // TNT
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(b.x - 7, b.y - 7, 14, 14);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(b.x - 6, b.y - 6, 12, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(b.x - 6, b.y - 2, 12, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(b.x - 1, b.y - 9, 2, 3);
    }
  }

  // 5. Draw creatures (sorted by Y for depth) with expressive procedural animations
  const sorted = [...world.creatures].sort((a, b) => a.y - b.y);
  for (const c of sorted) {
    const size = c.isLegendary ? 34 : 26;
    const isSelected = c.uid === opts.selectedUid;
    const speed = Math.hypot(c.vx, c.vy);
    const isMoving = speed > 6;
    const isFloater =
      c.types.includes('flying') ||
      c.types.includes('ghost') ||
      c.types.includes('psychic') ||
      c.isLegendary;

    const gx = Math.max(0, Math.min(cols - 1, Math.floor(c.x / tileSize)));
    const gy = Math.max(0, Math.min(rows - 1, Math.floor(c.y / tileSize)));
    const onWater = isWaterTile(tiles[gy * cols + gx]);
    const evoInfo = evolvingByUid.get(c.uid);

    // Compute procedural hop, squash/stretch, and tilt
    const phaseOffset = c.uid * 1.73;
    let bobY = 0;
    let scaleX = 1;
    let scaleY = 1;
    let tilt = 0;

    if (evoInfo) {
      const pct = Math.min(1, evoInfo.progress / evoInfo.duration);
      bobY = -5 - Math.sin(time * (6 + pct * 14)) * 2.5;
      const pulse = 1 + Math.sin(time * (10 + pct * 22)) * (0.06 + pct * 0.08);
      scaleX = pulse;
      scaleY = pulse;
    } else if (isFloater) {
      bobY = -4 - Math.sin(time * 4.2 + phaseOffset) * 2.6;
      tilt = (c.vx / 140) * 0.12;
      const breath = Math.sin(time * 3.5 + phaseOffset) * 0.03;
      scaleX = 1 - breath;
      scaleY = 1 + breath;
    } else if (onWater) {
      bobY = Math.sin(time * 5 + phaseOffset) * 1.6;
      tilt = Math.sin(time * 4 + phaseOffset) * 0.06;
    } else if (isMoving) {
      const strideRate = 7.5 + Math.min(4, speed * 0.045);
      const wave = Math.sin(time * strideRate + phaseOffset);
      const hop = Math.abs(wave);
      bobY = -hop * 1.6;
      tilt = wave * 0.055;
      // Subtle step squash/stretch
      scaleX = 1.03 - hop * 0.05;
      scaleY = 0.97 + hop * 0.05;
    } else {
      // Subtle idle breathing
      const breath = Math.sin(time * 3.2 + phaseOffset) * 0.04;
      scaleX = 1 + breath * 0.7;
      scaleY = 1 - breath;
    }

    // Attack lunge stretch when an attack just fired
    if (c.attackCooldown > 0.48) {
      scaleX *= 1.14;
      scaleY *= 0.88;
      tilt += c.facingLeft ? -0.14 : 0.14;
    }

    // Hit recoil squash & knockback tilt
    if (c.hitFlash > 0) {
      scaleX *= 1 + c.hitFlash * 0.18;
      scaleY *= 1 - c.hitFlash * 0.18;
      tilt += (c.facingLeft ? 0.22 : -0.22) * c.hitFlash;
    }

    // Water swim ripples for Water Pokémon
    if (onWater && !evoInfo) {
      const ripple = (time * 1.8 + phaseOffset) % 1;
      ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - ripple) * 0.55})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(
        c.x,
        c.y + size * 0.24,
        size * (0.24 + ripple * 0.28),
        size * (0.1 + ripple * 0.12),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    // Dynamic ground shadow (shrinks when hopping/floating higher)
    const heightFactor = Math.max(0.55, 1 + bobY * 0.05);
    ctx.fillStyle = isFloater ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(
      c.x,
      c.y + size * 0.32,
      size * 0.32 * heightFactor,
      size * 0.13 * heightFactor,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Enraged aura ring
    if (c.enraged) {
      const aura = 0.45 + 0.35 * Math.sin(time * 10);
      ctx.strokeStyle = `rgba(239, 68, 68, ${aura})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + size * 0.26, size * 0.42, size * 0.19, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Selection ring
    if (isSelected) {
      ctx.strokeStyle = '#e4a83b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + size * 0.26, size * 0.46, size * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sprite with animated transform anchored near feet
    const img = getCachedSprite(c.speciesId);
    ctx.save();
    ctx.translate(c.x, c.y + bobY);
    ctx.rotate(tilt);
    ctx.scale(c.facingLeft ? -scaleX : scaleX, scaleY);

    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
    } else {
      ctx.fillStyle = TYPE_COLORS[c.types[0]];
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Evolution glow shimmer
    if (evoInfo) {
      const pct = Math.min(1, evoInfo.progress / evoInfo.duration);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.18 + pct * 0.45 * (0.5 + 0.5 * Math.sin(time * 18))})`;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }

    if (c.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${c.hitFlash * 0.65})`;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // HP bar if damaged or selected
    if (c.hp < c.maxHp || isSelected) {
      const bw = 20;
      const bh = 3;
      const bx = c.x - bw / 2;
      const by = c.y + bobY - size * 0.5;
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      const ratio = Math.max(0, c.hp / c.maxHp);
      ctx.fillStyle = ratio > 0.5 ? '#48a868' : ratio > 0.25 ? '#e4a83b' : '#d94338';
      ctx.fillRect(bx, by, bw * ratio, bh);
    }
  }

  // 6. Projectiles
  for (const p of world.projectiles) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Particles
  for (const pt of world.particles) {
    const alpha = Math.max(0, (pt.life / pt.maxLife) * pt.alpha);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // 8. Lightning bolts
  for (const bolt of world.lightningBolts) {
    const alpha = bolt.life / bolt.maxLife;
    ctx.strokeStyle = `rgba(254, 240, 138, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    bolt.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // 9. Floating damage / KO texts
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  for (const ft of world.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = '#000000';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  // 10. Brush preview circle
  if (opts.showBrushPreview && opts.hoverWorldX !== null && opts.hoverWorldY !== null) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.5 / camera.zoom;
    ctx.beginPath();
    ctx.arc(
      opts.hoverWorldX,
      opts.hoverWorldY,
      opts.brushRadiusTiles * tileSize,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  ctx.restore();

  // Screen flash (for Nuke / Meteor / Lightning)
  if (world.screenFlash > 0) {
    ctx.fillStyle = world.screenFlashColor;
    ctx.globalAlpha = Math.min(0.7, world.screenFlash);
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }
}

function drawHouseSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tribeColor: string,
  id: number,
  time: number
): void {
  const px = Math.round(x);
  const py = Math.round(y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(px, py + 8, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated chimney smoke puffs
  const smokePhase = (time * 0.9 + id * 0.37) % 1;
  const smokePhase2 = (smokePhase + 0.5) % 1;
  for (const sp of [smokePhase, smokePhase2]) {
    ctx.fillStyle = `rgba(226, 232, 240, ${(1 - sp) * 0.5})`;
    const sx = px + 6 + Math.sin(sp * 4 + id) * 2.5;
    const sy = py - 14 - sp * 10;
    const sr = 1.5 + sp * 2.2;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone chimney (behind roof right)
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(px + 4, py - 15, 5, 8);
  ctx.fillStyle = '#78716c';
  ctx.fillRect(px + 5, py - 14, 3, 6);
  ctx.fillStyle = '#a8a29e';
  ctx.fillRect(px + 5, py - 14, 3, 1);

  // Main cottage outer ink outline
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(px - 10, py - 4, 20, 13);

  // Stone foundation
  ctx.fillStyle = '#57534e';
  ctx.fillRect(px - 9, py + 6, 18, 2);

  // Warm plaster walls
  ctx.fillStyle = '#f4ede2';
  ctx.fillRect(px - 9, py - 3, 18, 9);

  // Wall shadow right under eaves
  ctx.fillStyle = '#d6ccc0';
  ctx.fillRect(px - 9, py - 3, 18, 2);

  // Timber corner beams
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(px - 9, py - 3, 2, 9);
  ctx.fillRect(px + 7, py - 3, 2, 9);

  // Arched wooden door + brass knob
  ctx.fillStyle = '#3f2612';
  ctx.fillRect(px - 5, py + 1, 5, 7);
  ctx.fillStyle = '#7c4a21';
  ctx.fillRect(px - 4, py + 2, 3, 6);
  ctx.fillStyle = '#e4a83b';
  ctx.fillRect(px - 2, py + 4, 1, 1);

  // Warm paned lantern window
  const flicker = 0.85 + 0.15 * Math.sin(time * 7 + id);
  ctx.fillStyle = '#3f2612';
  ctx.fillRect(px + 1, py, 5, 5);
  ctx.fillStyle = `rgba(253, 224, 71, ${flicker})`;
  ctx.fillRect(px + 2, py + 1, 3, 3);
  ctx.fillStyle = '#3f2612';
  ctx.fillRect(px + 3, py + 1, 1, 3);

  // Pitched tribe-colored roof with dark outline & shingle highlight
  ctx.fillStyle = '#0c0a09';
  ctx.beginPath();
  ctx.moveTo(px - 12, py - 2);
  ctx.lineTo(px, py - 14);
  ctx.lineTo(px + 12, py - 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = tribeColor;
  ctx.beginPath();
  ctx.moveTo(px - 10, py - 3);
  ctx.lineTo(px, py - 12);
  ctx.lineTo(px + 10, py - 3);
  ctx.closePath();
  ctx.fill();

  // Roof ridge highlight + shaded right slope
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(px - 9, py - 4);
  ctx.lineTo(px, py - 12);
  ctx.lineTo(px, py - 9);
  ctx.lineTo(px - 6, py - 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.moveTo(px, py - 12);
  ctx.lineTo(px + 10, py - 3);
  ctx.lineTo(px, py - 3);
  ctx.closePath();
  ctx.fill();

  // Fluttering tribe pennant on roof peak
  const wave = Math.sin(time * 6 + id) * 1.2;
  ctx.fillStyle = '#d6ccc0';
  ctx.fillRect(px, py - 18, 1, 6);
  ctx.fillStyle = tribeColor;
  ctx.beginPath();
  ctx.moveTo(px + 1, py - 18);
  ctx.lineTo(px + 6, py - 16.5 + wave);
  ctx.lineTo(px + 1, py - 14.5);
  ctx.closePath();
  ctx.fill();
}

function drawEvoPodSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tribeColor: string,
  isActive: boolean,
  progress: number,
  duration: number,
  time: number
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const pulse = 0.65 + 0.35 * Math.sin(time * (isActive ? 9 : 3.5));

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(px, py + 8, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Active energy floor ring
  if (isActive) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.4 + pulse * 0.45})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(px, py + 6, 13 + pulse * 2, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Heavy metallic pedestal base (stepped with ink outline)
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(px - 11, py + 2, 22, 7);
  ctx.fillStyle = '#334155';
  ctx.fillRect(px - 10, py + 3, 20, 5);
  ctx.fillStyle = '#475569';
  ctx.fillRect(px - 9, py + 3, 18, 2);
  // Pedestal status LEDs
  ctx.fillStyle = isActive ? '#38bdf8' : '#48a868';
  ctx.fillRect(px - 7, py + 5, 2, 2);
  ctx.fillStyle = isActive ? '#facc15' : '#64748b';
  ctx.fillRect(px - 3, py + 5, 2, 2);
  ctx.fillStyle = tribeColor;
  ctx.fillRect(px + 2, py + 5, 5, 2);

  // Side energy pylons
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(px - 11, py - 10, 4, 13);
  ctx.fillRect(px + 7, py - 10, 4, 13);
  ctx.fillStyle = '#475569';
  ctx.fillRect(px - 10, py - 9, 2, 11);
  ctx.fillRect(px + 8, py - 9, 2, 11);
  // Glowing pylon coils
  ctx.fillStyle = isActive ? '#38bdf8' : tribeColor;
  ctx.fillRect(px - 10, py - 7, 2, 2);
  ctx.fillRect(px - 10, py - 3, 2, 2);
  ctx.fillRect(px + 8, py - 7, 2, 2);
  ctx.fillRect(px + 8, py - 3, 2, 2);

  // Glass incubation chamber
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(px - 8, py - 13, 16, 16);
  ctx.fillStyle = isActive
    ? `rgba(56, 189, 248, ${0.42 + pulse * 0.35})`
    : 'rgba(14, 116, 144, 0.42)';
  ctx.fillRect(px - 7, py - 12, 14, 14);

  // Vertical scanning beam inside active chamber
  if (isActive) {
    const scanY = py - 11 + ((time * 22) % 12);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.fillRect(px - 6, scanY, 12, 2);
  }

  // Specular glass highlight streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(px - 5, py - 11, 2, 10);

  // Top emitter dome + tribe cap
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(px - 9, py - 16, 18, 4);
  ctx.fillStyle = '#334155';
  ctx.fillRect(px - 8, py - 15, 16, 2);
  ctx.fillStyle = tribeColor;
  ctx.fillRect(px - 5, py - 18, 10, 3);
  // Top emitter beacon orb
  ctx.fillStyle = isActive ? '#facc15' : '#38bdf8';
  ctx.fillRect(px - 2, py - 20, 4, 2);

  // Evolution progress bar when active
  if (isActive && duration > 0) {
    const pct = Math.min(1, progress / duration);
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(px - 11, py - 25, 22, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px - 10, py - 24, 20 * pct, 2);
  }
}

function drawBiomeProp(
  ctx: CanvasRenderingContext2D,
  t: TileType,
  px: number,
  py: number,
  h: number,
  time: number
): void {
  const sway = Math.sin(time * 1.8 + h * 0.25) * 0.6;

  if (t === 'forest') {
    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(px + 2, py + 9, 9, 3);

    if (h % 3 === 0) {
      // Conifer pine tree (tiered boughs)
      ctx.fillStyle = '#5c3a1e';
      ctx.fillRect(px + 5, py + 7, 2, 4);
      // Dark outline / deep foliage
      ctx.fillStyle = '#0e3b24';
      ctx.fillRect(px + 1, py + 4, 10, 4);
      ctx.fillRect(px + 2 + sway * 0.5, py + 1, 8, 4);
      ctx.fillRect(px + 4 + sway, py - 2, 4, 4);
      // Mid foliage
      ctx.fillStyle = '#1d6b3c';
      ctx.fillRect(px + 2, py + 4, 8, 3);
      ctx.fillRect(px + 3 + sway * 0.5, py + 1, 6, 3);
      ctx.fillRect(px + 4.5 + sway, py - 1, 3, 2);
      // Sunlit tip
      ctx.fillStyle = '#3fa357';
      ctx.fillRect(px + 3 + sway * 0.5, py + 1, 3, 1.5);
      ctx.fillRect(px + 5 + sway, py - 1, 2, 1.5);
    } else {
      // Lush oak tree (overlapping canopy)
      ctx.fillStyle = '#5c3a1e';
      ctx.fillRect(px + 5, py + 6, 2.5, 5);
      ctx.fillStyle = '#3f2612';
      ctx.fillRect(px + 6.5, py + 6, 1, 5);
      // Canopy shadow base
      ctx.fillStyle = '#134726';
      ctx.fillRect(px + 1, py + 1, 10, 6);
      ctx.fillRect(px + 2, py - 1, 8, 3);
      // Mid canopy
      ctx.fillStyle = '#257d3e';
      ctx.fillRect(px + 2 + sway * 0.5, py, 8, 5);
      ctx.fillRect(px + 3 + sway, py - 2, 6, 3);
      // Sunlit crown highlights
      ctx.fillStyle = '#52b858';
      ctx.fillRect(px + 3 + sway, py - 1, 4, 2.5);
      ctx.fillRect(px + 2.5 + sway * 0.5, py + 1, 2.5, 2);
    }
  } else if (t === 'grass') {
    if (h % 2 === 0) {
      // Pokémon berry bush
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(px + 2, py + 9, 8, 2);
      ctx.fillStyle = '#1b5e2e';
      ctx.fillRect(px + 2, py + 4, 8, 6);
      ctx.fillStyle = '#389947';
      ctx.fillRect(px + 3, py + 3, 6, 5);
      // Berries (red Oran/Cheri accent)
      ctx.fillStyle = h % 4 === 0 ? '#ef4444' : '#38bdf8';
      ctx.fillRect(px + 4, py + 5, 1.5, 1.5);
      ctx.fillRect(px + 7, py + 6, 1.5, 1.5);
    } else {
      // Standalone meadow tree
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(px + 2, py + 9, 8, 2.5);
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(px + 5, py + 6, 2, 5);
      ctx.fillStyle = '#1b5e2e';
      ctx.fillRect(px + 2, py + 1, 8, 6);
      ctx.fillStyle = '#3ea34b';
      ctx.fillRect(px + 2.5 + sway * 0.5, py, 7, 4.5);
      ctx.fillStyle = '#73d16b';
      ctx.fillRect(px + 3.5 + sway, py, 3.5, 2);
    }
  } else if (t === 'sand') {
    // Detailed saguaro cactus with flower or sandstone boulder
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(px + 3, py + 9, 6, 2);
    if (h % 3 === 0) {
      // Sandstone rock
      ctx.fillStyle = '#785a32';
      ctx.fillRect(px + 2, py + 5, 8, 5);
      ctx.fillStyle = '#b88c4a';
      ctx.fillRect(px + 3, py + 4, 6, 4);
      ctx.fillStyle = '#e0b973';
      ctx.fillRect(px + 4, py + 4, 3, 2);
    } else {
      // Saguaro cactus
      ctx.fillStyle = '#14532d';
      ctx.fillRect(px + 5, py, 2.5, 10);
      ctx.fillRect(px + 2.5, py + 3, 2.5, 3.5);
      ctx.fillRect(px + 7.5, py + 2, 2.5, 3.5);
      ctx.fillStyle = '#228b45';
      ctx.fillRect(px + 5.5, py + 1, 1.5, 8);
      ctx.fillRect(px + 3, py + 3, 1.5, 2.5);
      ctx.fillRect(px + 8, py + 2, 1.5, 2.5);
      if (h > 140) {
        // Tiny pink cactus blossom
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(px + 5.5, py - 1, 2, 1.5);
      }
    }
  } else if (t === 'tundra') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.fillRect(px + 2, py + 9, 8, 2.5);
    if (h % 2 === 0) {
      // Snow-dusted pine tree
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(px + 5, py + 7, 2, 4);
      ctx.fillStyle = '#1e4e5f';
      ctx.fillRect(px + 1, py + 4, 10, 4);
      ctx.fillRect(px + 2, py + 1, 8, 4);
      ctx.fillRect(px + 4, py - 2, 4, 4);
      // Snow caps on boughs
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + 2, py + 4, 8, 1.5);
      ctx.fillRect(px + 3, py + 1, 6, 1.5);
      ctx.fillRect(px + 4.5, py - 2, 3, 2);
    } else {
      // Faceted ice crystal cluster
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(px + 4, py + 1, 4, 9);
      ctx.fillRect(px + 2, py + 5, 3, 5);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(px + 5, py + 2, 2.5, 7);
      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(px + 5, py + 2, 1.5, 4);
    }
  } else if (t === 'swamp') {
    if (h % 3 === 0) {
      // Spotted swamp mushroom
      ctx.fillStyle = '#d6ccc0';
      ctx.fillRect(px + 5, py + 6, 2.5, 4);
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(px + 2.5, py + 3, 7, 4);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(px + 4, py + 4, 1.5, 1.5);
      ctx.fillRect(px + 7, py + 5, 1.5, 1.5);
    } else {
      // Cattail reeds
      ctx.fillStyle = '#2d4719';
      ctx.fillRect(px + 3, py + 3, 1.5, 7);
      ctx.fillRect(px + 6 + sway * 0.5, py + 2, 1.5, 8);
      ctx.fillRect(px + 8.5, py + 4, 1.5, 6);
      ctx.fillStyle = '#6b3e1b';
      ctx.fillRect(px + 2.5, py + 2, 2.5, 2.5);
      ctx.fillRect(px + 5.5 + sway * 0.5, py + 1, 2.5, 2.5);
    }
  } else if (t === 'volcano') {
    // Jagged obsidian spire with glowing magma base
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(px + 3, py + 1, 6, 9);
    ctx.fillRect(px + 4, py - 1, 4, 3);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(px + 4, py + 1, 2.5, 7);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(px + 3, py + 8, 6, 1.5);
  }
}

