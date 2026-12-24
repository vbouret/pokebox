import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { InspectorPanel } from './components/InspectorPanel';
import { PokemonPicker } from './components/PokemonPicker';
import { TopBar } from './components/TopBar';
import { renderWorld, type Camera } from './engine/renderer';
import {
  applyElementBrush,
  getActiveFireCount,
  spawnBiomeSwarm,
  spawnBomb,
  spawnBurst,
  spawnPokemon,
  spawnRandomPokemon,
  stepWorld,
} from './engine/simulation';
import type {
  Creature,
  SimulationStats,
  TileType,
  ToolCategory,
  ToolId,
  WorldPreset,
  WorldState,
} from './engine/types';
import {
  createWorld,
  paintBiomeBrush,
  TILE_SIZE,
  WORLD_COLS,
  WORLD_ROWS,
} from './engine/worldGen';

const STARTER_IDS = [1, 4, 7, 25, 92, 147, 133, 58, 63, 66, 74, 129];

import { POKEMON_BY_ID } from './data/pokemonGen1';

function seedInitialBattles(world: WorldState): void {
  const worldW = world.cols * world.tileSize;
  const worldH = world.rows * world.tileSize;
  for (let i = 0; i < 12; i++) {
    const id = STARTER_IDS[i % STARTER_IDS.length];
    const spec = POKEMON_BY_ID[id];
    const isWater = spec?.types.includes('water');
    let cx = worldW * (0.2 + Math.random() * 0.6);
    let cy = worldH * (0.2 + Math.random() * 0.6);

    if (!isWater) {
      for (let attempt = 0; attempt < 25; attempt++) {
        const tx = worldW * (0.15 + Math.random() * 0.7);
        const ty = worldH * (0.15 + Math.random() * 0.7);
        const gx = Math.floor(tx / world.tileSize);
        const gy = Math.floor(ty / world.tileSize);
        const t = world.tiles[gy * world.cols + gx];
        if (t !== 'deep_water' && t !== 'shallow_water' && t !== 'lava') {
          cx = tx;
          cy = ty;
          break;
        }
      }
    }
    // Spawn 2-3 members of the same tribe together so villages & pods form quickly
    for (let k = 0; k < 2; k++) {
      spawnPokemon(world, id, cx + (Math.random() - 0.5) * 24, cy + (Math.random() - 0.5) * 24);
    }
  }
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldState | null>(null);
  if (!worldRef.current) {
    const w = createWorld('archipelago');
    seedInitialBattles(w);
    worldRef.current = w;
  }

  const cameraRef = useRef<Camera>({
    x: (WORLD_COLS * TILE_SIZE) / 2,
    y: (WORLD_ROWS * TILE_SIZE) / 2,
    zoom: 0.72,
  });

  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [brushSize, setBrushSize] = useState(3);
  const [preset, setPreset] = useState<WorldPreset>('archipelago');
  const [category, setCategory] = useState<ToolCategory>('pokemon');
  const [activeTool, setActiveTool] = useState<ToolId>('spawn_pokemon');
  const [selectedSpeciesId, setSelectedSpeciesId] = useState(25); // Pikachu default
  const [pokedexOpen, setPokedexOpen] = useState(false);
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [inspectedCreature, setInspectedCreature] = useState<Creature | null>(null);
  const [stats, setStats] = useState<SimulationStats>({
    population: 24,
    totalKOs: 0,
    activeFires: 0,
    villages: 0,
    structures: 0,
    elapsedTime: 0,
  });

  // Refs for RAF loop access
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const brushRef = useRef(brushSize);
  brushRef.current = brushSize;
  const toolRef = useRef(activeTool);
  toolRef.current = activeTool;
  const speciesRef = useRef(selectedSpeciesId);
  speciesRef.current = selectedSpeciesId;
  const selectedUidRef = useRef(selectedUid);
  selectedUidRef.current = selectedUid;

  const hoverRef = useRef<{ x: number | null; y: number | null }>({ x: null, y: null });
  const isPaintingRef = useRef(false);
  const isPanningRef = useRef(false);
  const lastPanRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pinchRef = useRef<{ dist: number; midX: number; midY: number } | null>(null);
  const lastSpawnTimeRef = useRef(0);
  const keysDownRef = useRef<Set<string>>(new Set());

  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = cameraRef.current;
    return {
      x: (sx - canvas.width / 2) / cam.zoom + cam.x,
      y: (sy - canvas.height / 2) / cam.zoom + cam.y,
    };
  }, []);

  const applyToolAt = useCallback((wx: number, wy: number, isClick: boolean) => {
    const world = worldRef.current;
    if (!world) return;
    const tool = toolRef.current;
    const brush = brushRef.current;

    if (tool === 'inspect') {
      if (!isClick) return;
      let nearest: Creature | null = null;
      let bestD = 22 / cameraRef.current.zoom;
      for (const c of world.creatures) {
        const d = Math.hypot(c.x - wx, c.y - wy);
        if (d < bestD) {
          bestD = d;
          nearest = c;
        }
      }
      setSelectedUid(nearest ? nearest.uid : null);
      setInspectedCreature(nearest ? { ...nearest } : null);
      return;
    }

    if (tool.startsWith('biome_')) {
      const tileMap: Record<string, TileType> = {
        biome_deep_water: 'deep_water',
        biome_shallow_water: 'shallow_water',
        biome_sand: 'sand',
        biome_grass: 'grass',
        biome_forest: 'forest',
        biome_volcano: 'volcano',
        biome_tundra: 'tundra',
        biome_swamp: 'swamp',
        biome_mountain: 'mountain',
      };
      const tileType = tileMap[tool];
      if (tileType) {
        paintBiomeBrush(
          world,
          wx / world.tileSize,
          wy / world.tileSize,
          brush,
          tileType
        );
      }
      return;
    }

    if (tool.startsWith('spawn_')) {
      const now = performance.now();
      if (!isClick && now - lastSpawnTimeRef.current < 120) return;
      lastSpawnTimeRef.current = now;
      if (tool === 'spawn_pokemon') {
        spawnPokemon(world, speciesRef.current, wx, wy);
      } else if (tool === 'spawn_random') {
        spawnRandomPokemon(world, wx, wy);
      } else if (tool === 'spawn_biome_swarm') {
        spawnBiomeSwarm(world, wx, wy, 5);
      }
      return;
    }

    if (tool.startsWith('bomb_')) {
      if (!isClick) return;
      const kindMap: Record<string, 'tnt' | 'voltorb' | 'electrode' | 'meteor' | 'nuke'> = {
        bomb_tnt: 'tnt',
        bomb_voltorb: 'voltorb',
        bomb_electrode: 'electrode',
        bomb_meteor: 'meteor',
        bomb_nuke: 'nuke',
      };
      const kind = kindMap[tool];
      if (kind) spawnBomb(world, kind, wx, wy);
      return;
    }

    if (tool.startsWith('elem_')) {
      if (tool === 'elem_lightning' && !isClick) return;
      const elemMap: Record<string, 'fire' | 'rain' | 'lightning' | 'blizzard' | 'lava' | 'acid'> = {
        elem_fire: 'fire',
        elem_rain: 'rain',
        elem_lightning: 'lightning',
        elem_blizzard: 'blizzard',
        elem_lava: 'lava',
        elem_acid: 'acid',
      };
      const elem = elemMap[tool];
      if (elem) applyElementBrush(world, elem, wx, wy, brush);
    }
  }, []);

  // Main simulation & render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey) {
        // Trackpad pinch-to-zoom anchored at cursor
        const oldZoom = cameraRef.current.zoom;
        const factor = Math.exp(-e.deltaY * 0.01);
        const newZoom = Math.max(0.4, Math.min(3.5, oldZoom * factor));
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left - canvas.width / 2;
        const sy = e.clientY - rect.top - canvas.height / 2;
        cameraRef.current.x += sx * (1 / oldZoom - 1 / newZoom);
        cameraRef.current.y += sy * (1 / oldZoom - 1 / newZoom);
        cameraRef.current.zoom = newZoom;
      } else {
        // Trackpad two-finger scroll to pan
        cameraRef.current.x += e.deltaX / cameraRef.current.zoom;
        cameraRef.current.y += e.deltaY / cameraRef.current.zoom;
      }
    };
    const preventGesture = (e: Event) => e.preventDefault();

    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('gesturestart', preventGesture, { passive: false });
    canvas.addEventListener('gesturechange', preventGesture, { passive: false });

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }
      keysDownRef.current.add(e.key.toLowerCase());
      if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastTime = performance.now();
    let uiTimer = 0;

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Keyboard camera pan
      const panSpeed = 360 / cameraRef.current.zoom;
      const keys = keysDownRef.current;
      if (keys.has('w') || keys.has('arrowup')) cameraRef.current.y -= panSpeed * rawDt;
      if (keys.has('s') || keys.has('arrowdown')) cameraRef.current.y += panSpeed * rawDt;
      if (keys.has('a') || keys.has('arrowleft')) cameraRef.current.x -= panSpeed * rawDt;
      if (keys.has('d') || keys.has('arrowright')) cameraRef.current.x += panSpeed * rawDt;

      const world = worldRef.current;
      if (world) {
        if (!pausedRef.current) {
          const steps = speedRef.current;
          for (let s = 0; s < steps; s++) {
            stepWorld(world, rawDt);
          }
        }

        const showBrush =
          toolRef.current.startsWith('biome_') ||
          (toolRef.current.startsWith('elem_') && toolRef.current !== 'elem_lightning');

        renderWorld(ctx, world, cameraRef.current, canvas.width, canvas.height, {
          selectedUid: selectedUidRef.current,
          hoverWorldX: hoverRef.current.x,
          hoverWorldY: hoverRef.current.y,
          brushRadiusTiles: brushRef.current,
          showBrushPreview: showBrush,
        });

        uiTimer += rawDt;
        if (uiTimer >= 0.12) {
          uiTimer = 0;
          setStats({
            population: world.creatures.length,
            totalKOs: world.totalKOs,
            activeFires: getActiveFireCount(world),
            villages: world.villages.length,
            structures: world.structures.length,
            elapsedTime: world.elapsedTime,
          });
          if (selectedUidRef.current !== null) {
            const found = world.creatures.find((c) => c.uid === selectedUidRef.current);
            setInspectedCreature(found ? { ...found } : null);
            if (!found) setSelectedUid(null);
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('gesturestart', preventGesture);
      canvas.removeEventListener('gesturechange', preventGesture);
    };
  }, []);

  const handleRegenerateWorld = (newPreset: WorldPreset) => {
    setPreset(newPreset);
    const w = createWorld(newPreset);
    seedInitialBattles(w);
    worldRef.current = w;
    setSelectedUid(null);
    setInspectedCreature(null);
    cameraRef.current = {
      x: (WORLD_COLS * TILE_SIZE) / 2,
      y: (WORLD_ROWS * TILE_SIZE) / 2,
      zoom: 0.72,
    };
  };

  const handleClearCreatures = () => {
    if (!worldRef.current) return;
    worldRef.current.creatures = [];
    worldRef.current.villages = [];
    worldRef.current.structures = [];
    worldRef.current.projectiles = [];
    setSelectedUid(null);
    setInspectedCreature(null);
  };

  const handleHeal = (uid: number) => {
    const c = worldRef.current?.creatures.find((cr) => cr.uid === uid);
    if (c && worldRef.current) {
      c.hp = c.maxHp;
      spawnBurst(worldRef.current, c.x, c.y, '#22c55e', 10, 60);
    }
  };

  const handlePowerUp = (uid: number) => {
    const c = worldRef.current?.creatures.find((cr) => cr.uid === uid);
    if (c && worldRef.current) {
      c.level += 5;
      c.maxHp += 40;
      c.hp = c.maxHp;
      c.atk += 8;
      spawnBurst(worldRef.current, c.x, c.y, '#facc15', 12, 75);
    }
  };

  const handleEnrage = (uid: number) => {
    const c = worldRef.current?.creatures.find((cr) => cr.uid === uid);
    if (c) c.enraged = !c.enraged;
  };

  const handleSmite = (uid: number) => {
    const world = worldRef.current;
    const c = world?.creatures.find((cr) => cr.uid === uid);
    if (c && world) {
      c.hp = 0;
      world.totalKOs += 1;
      spawnBurst(world, c.x, c.y, '#ef4444', 18, 110);
      setSelectedUid(null);
      setInspectedCreature(null);
    }
  };

  return (
    <div className="pokebox-root">
      <canvas
        ref={canvasRef}
        className="game-canvas"
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={(e) => {
          if (e.button === 1 || e.button === 2 || e.shiftKey) {
            isPanningRef.current = true;
            lastPanRef.current = { x: e.clientX, y: e.clientY };
            return;
          }
          if (e.button === 0) {
            isPaintingRef.current = true;
            const { x, y } = screenToWorld(e.clientX, e.clientY);
            applyToolAt(x, y, true);
          }
        }}
        onMouseMove={(e) => {
          if (isPanningRef.current) {
            const dx = e.clientX - lastPanRef.current.x;
            const dy = e.clientY - lastPanRef.current.y;
            lastPanRef.current = { x: e.clientX, y: e.clientY };
            cameraRef.current.x -= dx / cameraRef.current.zoom;
            cameraRef.current.y -= dy / cameraRef.current.zoom;
            return;
          }
          const { x, y } = screenToWorld(e.clientX, e.clientY);
          hoverRef.current = { x, y };
          if (isPaintingRef.current) {
            applyToolAt(x, y, false);
          }
        }}
        onMouseUp={() => {
          isPaintingRef.current = false;
          isPanningRef.current = false;
        }}
        onMouseLeave={() => {
          isPaintingRef.current = false;
          isPanningRef.current = false;
          hoverRef.current = { x: null, y: null };
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            e.preventDefault();
            isPaintingRef.current = false;
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            pinchRef.current = {
              dist: Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY),
              midX: (t1.clientX + t2.clientX) / 2,
              midY: (t1.clientY + t2.clientY) / 2,
            };
          } else if (e.touches.length === 1) {
            e.preventDefault();
            pinchRef.current = null;
            isPaintingRef.current = true;
            const t = e.touches[0];
            const { x, y } = screenToWorld(t.clientX, t.clientY);
            hoverRef.current = { x, y };
            applyToolAt(x, y, true);
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && pinchRef.current) {
            e.preventDefault();
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const newDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            const newMidX = (t1.clientX + t2.clientX) / 2;
            const newMidY = (t1.clientY + t2.clientY) / 2;
            const prev = pinchRef.current;

            cameraRef.current.x -= (newMidX - prev.midX) / cameraRef.current.zoom;
            cameraRef.current.y -= (newMidY - prev.midY) / cameraRef.current.zoom;

            if (prev.dist > 5) {
              const oldZoom = cameraRef.current.zoom;
              const newZoom = Math.max(0.4, Math.min(3.5, oldZoom * (newDist / prev.dist)));
              const canvas = canvasRef.current;
              if (canvas) {
                const rect = canvas.getBoundingClientRect();
                const sx = newMidX - rect.left - canvas.width / 2;
                const sy = newMidY - rect.top - canvas.height / 2;
                cameraRef.current.x += sx * (1 / oldZoom - 1 / newZoom);
                cameraRef.current.y += sy * (1 / oldZoom - 1 / newZoom);
              }
              cameraRef.current.zoom = newZoom;
            }

            pinchRef.current = { dist: newDist, midX: newMidX, midY: newMidY };
          } else if (e.touches.length === 1 && isPaintingRef.current) {
            e.preventDefault();
            const t = e.touches[0];
            const { x, y } = screenToWorld(t.clientX, t.clientY);
            hoverRef.current = { x, y };
            applyToolAt(x, y, false);
          }
        }}
        onTouchEnd={(e) => {
          if (e.touches.length < 2) {
            pinchRef.current = null;
          }
          if (e.touches.length === 0) {
            isPaintingRef.current = false;
            hoverRef.current = { x: null, y: null };
          }
        }}
        onTouchCancel={() => {
          pinchRef.current = null;
          isPaintingRef.current = false;
          hoverRef.current = { x: null, y: null };
        }}
      />

      <TopBar
        paused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        speed={speed}
        onChangeSpeed={(s) => {
          setSpeed(s);
          setPaused(false);
        }}
        brushSize={brushSize}
        onChangeBrushSize={setBrushSize}
        preset={preset}
        onRegenerateWorld={handleRegenerateWorld}
        onClearCreatures={handleClearCreatures}
        stats={stats}
      />

      <InspectorPanel
        creature={inspectedCreature}
        onClose={() => {
          setSelectedUid(null);
          setInspectedCreature(null);
        }}
        onHeal={handleHeal}
        onPowerUp={handlePowerUp}
        onEnrage={handleEnrage}
        onSmite={handleSmite}
      />

      {pokedexOpen && (
        <PokemonPicker
          selectedSpeciesId={selectedSpeciesId}
          onSelectSpecies={(id) => {
            setSelectedSpeciesId(id);
            setCategory('pokemon');
            setActiveTool('spawn_pokemon');
          }}
          onClose={() => setPokedexOpen(false)}
        />
      )}

      <BottomDock
        category={category}
        onChangeCategory={setCategory}
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        selectedSpeciesId={selectedSpeciesId}
        onOpenPokedex={() => setPokedexOpen((v) => !v)}
      />

      <div className="controls-hint">
        Tap/Click: Use tool • 2-finger / Trackpad scroll: Pan • Pinch: Zoom • Space: Pause
      </div>
    </div>
  );
}

export default App;
