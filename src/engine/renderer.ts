import { getPokemonSpriteUrl } from '../data/pokemonGen1';
import { TYPE_COLORS } from '../data/typeChart';
import type { TileType, WorldState } from './types';

const TILE_COLORS: Record<TileType, string> = {
  deep_water: '#1e40af',
  shallow_water: '#2563eb',
  sand: '#f3d27a',
  grass: '#4ade80',
  forest: '#16a34a',
  volcano: '#3f3f46',
  lava: '#ea580c',
  tundra: '#dbeafe',
  swamp: '#4d7c0f',
  mountain: '#78716c',
  scorched: '#27272a',
  acid: '#65a30d',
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
  ctx.fillStyle = '#090d16';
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

  // 1. Draw terrain tiles with rich pixel-art variation & shoreline edges
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * cols + x;
      const t = tiles[idx];
      const px = x * tileSize;
      const py = y * tileSize;
      const h = tileHash(x, y);

      ctx.fillStyle = TILE_COLORS[t];
      ctx.fillRect(px, py, tileSize + 0.4, tileSize + 0.4);

      // Per-biome micro-details
      if (t === 'deep_water') {
        if (h < 70) {
          ctx.fillStyle = '#1d4ed8';
          ctx.fillRect(px, py, tileSize, tileSize);
        }
        const wave = ((x * 5 + y * 9 + Math.floor(time * 2.2)) % 19) === 0;
        if (wave) {
          ctx.fillStyle = 'rgba(147, 197, 253, 0.25)';
          ctx.fillRect(px + 2, py + 5, tileSize - 5, 2);
        }
      } else if (t === 'shallow_water') {
        if (h < 90) {
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(px, py, tileSize, tileSize);
        }
        const shimmer = ((x * 7 + y * 11 + Math.floor(time * 2.8)) % 14) === 0;
        if (shimmer) {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
          ctx.fillRect(px + 3, py + 4, tileSize - 6, 2);
        }
        // Shoreline foam where shallow water touches land
        const topLand = y > 0 && !isWaterTile(tiles[(y - 1) * cols + x]);
        const leftLand = x > 0 && !isWaterTile(tiles[y * cols + (x - 1)]);
        const rightLand = x < cols - 1 && !isWaterTile(tiles[y * cols + (x + 1)]);
        const botLand = y < rows - 1 && !isWaterTile(tiles[(y + 1) * cols + x]);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
        if (topLand) ctx.fillRect(px, py, tileSize, 2);
        if (botLand) ctx.fillRect(px, py + tileSize - 2, tileSize, 2);
        if (leftLand) ctx.fillRect(px, py, 2, tileSize);
        if (rightLand) ctx.fillRect(px + tileSize - 2, py, 2, tileSize);
      } else if (t === 'sand') {
        if (h < 80) {
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(px + (h % 6), py + ((h >> 3) % 6), 4, 3);
        } else if (h > 220) {
          ctx.fillStyle = '#d97706';
          ctx.fillRect(px + 4, py + 7, 2, 2);
        }
      } else if (t === 'grass') {
        if (h < 95) {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(px + (h % 7), py + ((h >> 2) % 7), 3, 2);
        } else if (h > 238) {
          // Tiny wildflower
          ctx.fillStyle = h % 2 === 0 ? '#fef08a' : '#f9a8d4';
          ctx.fillRect(px + 5, py + 5, 2, 2);
        }
      } else if (t === 'forest') {
        if (h < 110) {
          ctx.fillStyle = '#15803d';
          ctx.fillRect(px + 2, py + 2, tileSize - 4, tileSize - 4);
        }
      } else if (t === 'swamp') {
        if (h < 85) {
          ctx.fillStyle = '#365314';
          ctx.fillRect(px + 2, py + 3, 6, 4);
        } else if (h > 225) {
          // Lily pad
          ctx.fillStyle = '#84cc16';
          ctx.fillRect(px + 4, py + 5, 4, 3);
        }
      } else if (t === 'tundra') {
        if (h < 95) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(px + (h % 5), py + 2, 6, 4);
        } else if (h > 220) {
          ctx.fillStyle = '#93c5fd';
          ctx.fillRect(px + 3, py + 7, 5, 2);
        }
      } else if (t === 'volcano') {
        if (h < 90) {
          ctx.fillStyle = '#27272a';
          ctx.fillRect(px + 2, py + 2, 6, 6);
        } else if (h > 225) {
          // Glowing magma crack
          ctx.fillStyle = '#f97316';
          ctx.fillRect(px + 4, py + 5, 4, 1);
        }
      } else if (t === 'lava') {
        const pulse = ((x * 11 + y * 5 + Math.floor(time * 3.5)) % 7) === 0;
        ctx.fillStyle = pulse ? '#facc15' : '#f97316';
        ctx.fillRect(px + 2, py + 2, tileSize - 4, tileSize - 4);
        if (pulse) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(px + 4, py + 4, 4, 4);
        }
      } else if (t === 'acid') {
        if (((x * 5 + y * 11 + Math.floor(time * 4)) % 9) === 0) {
          ctx.fillStyle = '#bef264';
          ctx.fillRect(px + 3, py + 3, 4, 4);
        }
      } else if (t === 'mountain') {
        ctx.fillStyle = '#57534e';
        ctx.fillRect(px, py + tileSize - 4, tileSize, 4);
        ctx.fillStyle = '#a8a29e';
        ctx.fillRect(px + 2, py + 1, tileSize - 4, 4);
        if (h > 190) {
          // Snow-capped peak
          ctx.fillStyle = '#f1f5f9';
          ctx.fillRect(px + 3, py + 1, tileSize - 6, 3);
        }
      } else if (t === 'scorched') {
        if (h < 90) {
          ctx.fillStyle = '#18181b';
          ctx.fillRect(px + 3, py + 3, 5, 5);
        }
      }

      // 2. Biome props (richer layered pixel art)
      if (treeMask[idx] === 1) {
        if (t === 'forest' || t === 'grass') {
          // Ground shadow
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(px + 3, py + 9, 7, 3);
          // Trunk
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px + 5, py + 6, 2, 5);
          // Layered canopy
          ctx.fillStyle = '#14532d';
          ctx.fillRect(px + 2, py + 2, 8, 6);
          ctx.fillStyle = t === 'forest' ? '#16a34a' : '#22c55e';
          ctx.fillRect(px + 2, py + 1, 7, 5);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(px + 3, py + 1, 4, 2);
        } else if (t === 'sand') {
          // Cactus with shadow
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(px + 4, py + 9, 5, 2);
          ctx.fillStyle = '#15803d';
          ctx.fillRect(px + 5, py + 2, 2, 8);
          ctx.fillRect(px + 3, py + 4, 2, 3);
          ctx.fillRect(px + 7, py + 3, 2, 3);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(px + 5, py + 2, 1, 4);
        } else if (t === 'tundra') {
          // Ice crystal
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(px + 4, py + 2, 4, 8);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(px + 5, py + 3, 2, 5);
        } else if (t === 'swamp') {
          // Cattail reeds
          ctx.fillStyle = '#365314';
          ctx.fillRect(px + 3, py + 4, 2, 6);
          ctx.fillRect(px + 7, py + 3, 2, 7);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px + 3, py + 3, 2, 2);
        } else if (t === 'volcano') {
          // Obsidian spire
          ctx.fillStyle = '#18181b';
          ctx.fillRect(px + 3, py + 3, 6, 7);
          ctx.fillStyle = '#52525b';
          ctx.fillRect(px + 4, py + 3, 2, 4);
        }
      }

      // 3. Fire overlay
      if (fireGrid[idx] > 0) {
        const flicker = ((x + y + Math.floor(time * 12)) % 2) === 0;
        ctx.fillStyle = flicker ? 'rgba(249, 115, 22, 0.85)' : 'rgba(250, 204, 21, 0.85)';
        ctx.fillRect(px + 2, py + 2, tileSize - 4, tileSize - 4);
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

  // 3.6. Draw Houses & Evolution Pods
  for (const s of world.structures) {
    if (s.kind === 'house') {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(s.x - 8, s.y + 5, 16, 4);
      // Walls
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(s.x - 7, s.y - 3, 14, 10);
      // Tribe-colored roof
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(s.x - 9, s.y - 3);
      ctx.lineTo(s.x, s.y - 11);
      ctx.lineTo(s.x + 9, s.y - 3);
      ctx.closePath();
      ctx.fill();
      // Door & warm window
      ctx.fillStyle = '#78350f';
      ctx.fillRect(s.x - 2, s.y + 1, 4, 6);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(s.x + 3, s.y - 1, 2, 2);
    } else {
      // Evolution Pod
      const pulse = 0.65 + 0.35 * Math.sin(time * 5);
      // Base platform
      ctx.fillStyle = '#334155';
      ctx.fillRect(s.x - 8, s.y + 3, 16, 5);
      // Glowing glass capsule
      ctx.fillStyle = s.occupantUid !== null ? `rgba(56, 189, 248, ${0.55 + pulse * 0.35})` : 'rgba(56, 189, 248, 0.32)';
      ctx.fillRect(s.x - 6, s.y - 10, 12, 13);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(s.x - 6, s.y - 10, 12, 13);
      // Top cap
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 7, s.y - 12, 14, 3);

      // Evolution progress bar
      if (s.occupantUid !== null && s.duration > 0) {
        const pct = Math.min(1, s.progress / s.duration);
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(s.x - 9, s.y - 17, 18, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(s.x - 9, s.y - 17, 18 * pct, 3);
      }
    }

    // Structure HP bar if damaged
    if (s.hp < s.maxHp) {
      const ratio = Math.max(0, s.hp / s.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(s.x - 8, s.y + 10, 16, 2.5);
      ctx.fillStyle = ratio > 0.5 ? '#22c55e' : '#ef4444';
      ctx.fillRect(s.x - 8, s.y + 10, 16 * ratio, 2.5);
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
      const flash = Math.floor(b.fuse * 10) % 2 === 0;
      if (flash) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, b.x - size / 2, b.y - size / 2, size, size);
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // TNT
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(b.x - 6, b.y - 6, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x - 6, b.y - 2, 12, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(b.x - 1, b.y - 9, 2, 3);
    }
  }

  // 5. Draw creatures (sorted by Y for depth)
  const sorted = [...world.creatures].sort((a, b) => a.y - b.y);
  for (const c of sorted) {
    const size = c.isLegendary ? 34 : 26;
    const isSelected = c.uid === opts.selectedUid;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + size * 0.32, size * 0.32, size * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Selection ring
    if (isSelected) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + size * 0.25, size * 0.45, size * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sprite
    const img = getCachedSprite(c.speciesId);
    ctx.save();
    ctx.translate(c.x, c.y);
    if (c.facingLeft) {
      ctx.scale(-1, 1);
    }
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
    } else {
      ctx.fillStyle = TYPE_COLORS[c.types[0]];
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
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
      const by = c.y - size * 0.48;
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      const ratio = Math.max(0, c.hp / c.maxHp);
      ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#eab308' : '#ef4444';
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
