import {
  Bomb,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  Flame,
  FlaskConical,
  Grid2x2,
  Mountain,
  Radiation,
  Shuffle,
  Snowflake,
  Trees,
  Waves,
  Zap,
} from 'lucide-react';
import { getPokemonSpriteUrl, POKEMON_BY_ID } from '../data/pokemonGen1';
import type { ToolCategory, ToolId } from '../engine/types';

interface BottomDockProps {
  category: ToolCategory;
  onChangeCategory: (c: ToolCategory) => void;
  activeTool: ToolId;
  onSelectTool: (t: ToolId) => void;
  selectedSpeciesId: number;
  onOpenPokedex: () => void;
  brushSize: number;
  onChangeBrushSize: (size: number) => void;
}

function MiniPokeball() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <line x1="1.5" y1="8" x2="14.5" y2="8" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8" cy="8" r="2.2" fill="currentColor" />
    </svg>
  );
}

const CATEGORIES: Array<{ id: ToolCategory; label: string; icon: React.ReactNode }> = [
  { id: 'biomes', label: 'Biomes', icon: <Trees size={13} /> },
  { id: 'pokemon', label: 'Pokémon', icon: <MiniPokeball /> },
  { id: 'explosives', label: 'Bombs', icon: <Bomb size={13} /> },
  { id: 'elements', label: 'Elements', icon: <Flame size={13} /> },
  { id: 'inspect', label: 'Inspect', icon: <Eye size={13} /> },
];

export function BottomDock({
  category,
  onChangeCategory,
  activeTool,
  onSelectTool,
  selectedSpeciesId,
  onOpenPokedex,
  brushSize,
  onChangeBrushSize,
}: BottomDockProps) {
  const selectedSpec = POKEMON_BY_ID[selectedSpeciesId] || POKEMON_BY_ID[25];
  const showBrushControl = category === 'biomes' || category === 'elements';

  return (
    <nav className="bottom-dock" aria-label="Sandbox tools">
      <div className="dock-tabs">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            id={`tab-${cat.id}`}
            className={`dock-tab ${category === cat.id ? 'active' : ''}`}
            onClick={() => {
              onChangeCategory(cat.id);
              if (cat.id === 'inspect') onSelectTool('inspect');
              else if (cat.id === 'pokemon' && !activeTool.startsWith('spawn_')) {
                onSelectTool('spawn_pokemon');
              } else if (cat.id === 'biomes' && !activeTool.startsWith('biome_')) {
                onSelectTool('biome_forest');
              } else if (cat.id === 'explosives' && !activeTool.startsWith('bomb_')) {
                onSelectTool('bomb_tnt');
              } else if (cat.id === 'elements' && !activeTool.startsWith('elem_')) {
                onSelectTool('elem_fire');
              }
            }}
          >
            {cat.icon}
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      <div className="dock-tray">
        {showBrushControl && (
          <div className="brush-well" title="Brush Radius">
            <span className="brush-label">SIZE</span>
            <input
              id="slider-brush-size"
              type="range"
              min={1}
              max={12}
              value={brushSize}
              onChange={(e) => onChangeBrushSize(Number(e.target.value))}
            />
            <span className="brush-val">{brushSize}</span>
          </div>
        )}

        <div className="tool-list">
          {category === 'biomes' && (
            <>
              <ToolBtn
                active={activeTool === 'biome_deep_water'}
                onClick={() => onSelectTool('biome_deep_water')}
                swatch="#1e40af"
                icon={<Waves size={14} />}
                label="Ocean"
              />
              <ToolBtn
                active={activeTool === 'biome_shallow_water'}
                onClick={() => onSelectTool('biome_shallow_water')}
                swatch="#3b82f6"
                icon={<Droplets size={14} />}
                label="Shallows"
              />
              <ToolBtn
                active={activeTool === 'biome_sand'}
                onClick={() => onSelectTool('biome_sand')}
                swatch="#e4b95b"
                icon={<Grid2x2 size={14} />}
                label="Desert"
              />
              <ToolBtn
                active={activeTool === 'biome_grass'}
                onClick={() => onSelectTool('biome_grass')}
                swatch="#48b868"
                icon={<Grid2x2 size={14} />}
                label="Plains"
              />
              <ToolBtn
                active={activeTool === 'biome_forest'}
                onClick={() => onSelectTool('biome_forest')}
                swatch="#1f8a4c"
                icon={<Trees size={14} />}
                label="Forest"
              />
              <ToolBtn
                active={activeTool === 'biome_swamp'}
                onClick={() => onSelectTool('biome_swamp')}
                swatch="#658a24"
                icon={<Droplets size={14} />}
                label="Swamp"
              />
              <ToolBtn
                active={activeTool === 'biome_tundra'}
                onClick={() => onSelectTool('biome_tundra')}
                swatch="#8dcbe8"
                icon={<Snowflake size={14} />}
                label="Tundra"
              />
              <ToolBtn
                active={activeTool === 'biome_volcano'}
                onClick={() => onSelectTool('biome_volcano')}
                swatch="#d95f2b"
                icon={<Flame size={14} />}
                label="Volcano"
              />
              <ToolBtn
                active={activeTool === 'biome_mountain'}
                onClick={() => onSelectTool('biome_mountain')}
                swatch="#8a8279"
                icon={<Mountain size={14} />}
                label="Mountain"
              />
            </>
          )}

          {category === 'pokemon' && (
            <>
              <button
                id="tool-spawn-pokemon"
                className={`tool-slot ${activeTool === 'spawn_pokemon' ? 'active' : ''}`}
                onClick={() => onSelectTool('spawn_pokemon')}
              >
                <img
                  src={getPokemonSpriteUrl(selectedSpec.id)}
                  alt={selectedSpec.name}
                  className="pixel-sprite-xs"
                />
                <span>{selectedSpec.name}</span>
              </button>
              <button id="btn-open-pokedex" className="tool-slot pokedex-trigger" onClick={onOpenPokedex}>
                <Grid2x2 size={14} />
                <span>Pokédex (151)</span>
              </button>
              <ToolBtn
                active={activeTool === 'spawn_random'}
                onClick={() => onSelectTool('spawn_random')}
                swatch="#e4a83b"
                icon={<Shuffle size={14} />}
                label="Random"
              />
              <ToolBtn
                active={activeTool === 'spawn_biome_swarm'}
                onClick={() => onSelectTool('spawn_biome_swarm')}
                swatch="#48a868"
                icon={<Compass size={14} />}
                label="Biome Swarm"
              />
            </>
          )}

          {category === 'explosives' && (
            <>
              <ToolBtn
                active={activeTool === 'bomb_tnt'}
                onClick={() => onSelectTool('bomb_tnt')}
                swatch="#d94338"
                icon={<Bomb size={14} />}
                label="TNT"
              />
              <ToolBtn
                active={activeTool === 'bomb_voltorb'}
                onClick={() => onSelectTool('bomb_voltorb')}
                swatch="#e0483e"
                icon={
                  <img
                    src={getPokemonSpriteUrl(100)}
                    alt="Voltorb"
                    className="pixel-sprite-xs"
                  />
                }
                label="Voltorb"
              />
              <ToolBtn
                active={activeTool === 'bomb_electrode'}
                onClick={() => onSelectTool('bomb_electrode')}
                swatch="#e4803b"
                icon={
                  <img
                    src={getPokemonSpriteUrl(101)}
                    alt="Electrode"
                    className="pixel-sprite-xs"
                  />
                }
                label="Electrode"
              />
              <ToolBtn
                active={activeTool === 'bomb_meteor'}
                onClick={() => onSelectTool('bomb_meteor')}
                swatch="#d95f2b"
                icon={<Flame size={14} />}
                label="Meteor"
              />
              <ToolBtn
                active={activeTool === 'bomb_nuke'}
                onClick={() => onSelectTool('bomb_nuke')}
                swatch="#84b830"
                icon={<Radiation size={14} />}
                label="Nuke"
              />
            </>
          )}

          {category === 'elements' && (
            <>
              <ToolBtn
                active={activeTool === 'elem_fire'}
                onClick={() => onSelectTool('elem_fire')}
                swatch="#e46c2b"
                icon={<Flame size={14} />}
                label="Fire"
              />
              <ToolBtn
                active={activeTool === 'elem_rain'}
                onClick={() => onSelectTool('elem_rain')}
                swatch="#488cd8"
                icon={<CloudRain size={14} />}
                label="Rain"
              />
              <ToolBtn
                active={activeTool === 'elem_lightning'}
                onClick={() => onSelectTool('elem_lightning')}
                swatch="#e4b838"
                icon={<Zap size={14} />}
                label="Lightning"
              />
              <ToolBtn
                active={activeTool === 'elem_blizzard'}
                onClick={() => onSelectTool('elem_blizzard')}
                swatch="#7cc2e8"
                icon={<Snowflake size={14} />}
                label="Blizzard"
              />
              <ToolBtn
                active={activeTool === 'elem_lava'}
                onClick={() => onSelectTool('elem_lava')}
                swatch="#d95224"
                icon={<Flame size={14} />}
                label="Lava"
              />
              <ToolBtn
                active={activeTool === 'elem_acid'}
                onClick={() => onSelectTool('elem_acid')}
                swatch="#84b830"
                icon={<FlaskConical size={14} />}
                label="Acid"
              />
            </>
          )}

          {category === 'inspect' && (
            <div className="inspect-hint">
              <Eye size={14} />
              <span>Select any Pokémon on the map to inspect its stats, tribe, and god actions.</span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

interface ToolBtnProps {
  active: boolean;
  onClick: () => void;
  swatch: string;
  icon: React.ReactNode;
  label: string;
}

function ToolBtn({ active, onClick, swatch, icon, label }: ToolBtnProps) {
  return (
    <button
      className={`tool-slot ${active ? 'active' : ''}`}
      onClick={onClick}
    >
      <span className="tool-swatch" style={{ backgroundColor: swatch }} />
      <span className="tool-icon">{icon}</span>
      <span>{label}</span>
    </button>
  );
}
