import {
  Bomb,
  CloudRain,
  Droplets,
  Eye,
  Flame,
  FlaskConical,
  Grid,
  Mountain,
  Radiation,
  Shuffle,
  Snowflake,
  Sparkles,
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
}

const CATEGORIES: Array<{ id: ToolCategory; label: string; icon: React.ReactNode }> = [
  { id: 'biomes', label: 'Biomes', icon: <Trees size={15} /> },
  { id: 'pokemon', label: 'Pokémon', icon: <Sparkles size={15} /> },
  { id: 'explosives', label: 'Bombs', icon: <Bomb size={15} /> },
  { id: 'elements', label: 'Elements', icon: <Flame size={15} /> },
  { id: 'inspect', label: 'Inspect', icon: <Eye size={15} /> },
];

export function BottomDock({
  category,
  onChangeCategory,
  activeTool,
  onSelectTool,
  selectedSpeciesId,
  onOpenPokedex,
}: BottomDockProps) {
  const selectedSpec = POKEMON_BY_ID[selectedSpeciesId] || POKEMON_BY_ID[25];

  return (
    <div className="bottom-dock">
      <div className="category-tabs">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            className={`cat-tab ${category === cat.id ? 'active' : ''}`}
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

      <div className="tool-tray">
        {category === 'biomes' && (
          <>
            <ToolBtn
              active={activeTool === 'biome_deep_water'}
              onClick={() => onSelectTool('biome_deep_water')}
              color="#1d4ed8"
              icon={<Waves size={16} />}
              label="Ocean"
            />
            <ToolBtn
              active={activeTool === 'biome_shallow_water'}
              onClick={() => onSelectTool('biome_shallow_water')}
              color="#3b82f6"
              icon={<Droplets size={16} />}
              label="Shallows"
            />
            <ToolBtn
              active={activeTool === 'biome_sand'}
              onClick={() => onSelectTool('biome_sand')}
              color="#eab308"
              icon={<Grid size={16} />}
              label="Desert"
            />
            <ToolBtn
              active={activeTool === 'biome_grass'}
              onClick={() => onSelectTool('biome_grass')}
              color="#4ade80"
              icon={<Grid size={16} />}
              label="Plains"
            />
            <ToolBtn
              active={activeTool === 'biome_forest'}
              onClick={() => onSelectTool('biome_forest')}
              color="#16a34a"
              icon={<Trees size={16} />}
              label="Forest"
            />
            <ToolBtn
              active={activeTool === 'biome_swamp'}
              onClick={() => onSelectTool('biome_swamp')}
              color="#65a30d"
              icon={<Droplets size={16} />}
              label="Swamp"
            />
            <ToolBtn
              active={activeTool === 'biome_tundra'}
              onClick={() => onSelectTool('biome_tundra')}
              color="#38bdf8"
              icon={<Snowflake size={16} />}
              label="Tundra"
            />
            <ToolBtn
              active={activeTool === 'biome_volcano'}
              onClick={() => onSelectTool('biome_volcano')}
              color="#f97316"
              icon={<Flame size={16} />}
              label="Volcano"
            />
            <ToolBtn
              active={activeTool === 'biome_mountain'}
              onClick={() => onSelectTool('biome_mountain')}
              color="#78716c"
              icon={<Mountain size={16} />}
              label="Mountain"
            />
          </>
        )}

        {category === 'pokemon' && (
          <>
            <button
              className={`tool-btn wide ${activeTool === 'spawn_pokemon' ? 'active' : ''}`}
              onClick={() => onSelectTool('spawn_pokemon')}
            >
              <img
                src={getPokemonSpriteUrl(selectedSpec.id)}
                alt={selectedSpec.name}
                className="pixel-sprite-xs"
              />
              <span>Spawn {selectedSpec.name}</span>
            </button>
            <button className="tool-btn" onClick={onOpenPokedex}>
              <Grid size={16} />
              <span>Pokédex (151)</span>
            </button>
            <ToolBtn
              active={activeTool === 'spawn_random'}
              onClick={() => onSelectTool('spawn_random')}
              color="#a855f7"
              icon={<Shuffle size={16} />}
              label="Random"
            />
            <ToolBtn
              active={activeTool === 'spawn_biome_swarm'}
              onClick={() => onSelectTool('spawn_biome_swarm')}
              color="#22c55e"
              icon={<Sparkles size={16} />}
              label="Biome Swarm"
            />
          </>
        )}

        {category === 'explosives' && (
          <>
            <ToolBtn
              active={activeTool === 'bomb_tnt'}
              onClick={() => onSelectTool('bomb_tnt')}
              color="#dc2626"
              icon={<Bomb size={16} />}
              label="TNT"
            />
            <ToolBtn
              active={activeTool === 'bomb_voltorb'}
              onClick={() => onSelectTool('bomb_voltorb')}
              color="#ef4444"
              icon={
                <img
                  src={getPokemonSpriteUrl(100)}
                  alt="Voltorb"
                  className="pixel-sprite-xs"
                />
              }
              label="Voltorb Bomb"
            />
            <ToolBtn
              active={activeTool === 'bomb_electrode'}
              onClick={() => onSelectTool('bomb_electrode')}
              color="#f97316"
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
              color="#ea580c"
              icon={<Flame size={16} />}
              label="Meteor"
            />
            <ToolBtn
              active={activeTool === 'bomb_nuke'}
              onClick={() => onSelectTool('bomb_nuke')}
              color="#84cc16"
              icon={<Radiation size={16} />}
              label="Nuke"
            />
          </>
        )}

        {category === 'elements' && (
          <>
            <ToolBtn
              active={activeTool === 'elem_fire'}
              onClick={() => onSelectTool('elem_fire')}
              color="#f97316"
              icon={<Flame size={16} />}
              label="Fire"
            />
            <ToolBtn
              active={activeTool === 'elem_rain'}
              onClick={() => onSelectTool('elem_rain')}
              color="#3b82f6"
              icon={<CloudRain size={16} />}
              label="Rain"
            />
            <ToolBtn
              active={activeTool === 'elem_lightning'}
              onClick={() => onSelectTool('elem_lightning')}
              color="#eab308"
              icon={<Zap size={16} />}
              label="Lightning"
            />
            <ToolBtn
              active={activeTool === 'elem_blizzard'}
              onClick={() => onSelectTool('elem_blizzard')}
              color="#38bdf8"
              icon={<Snowflake size={16} />}
              label="Blizzard"
            />
            <ToolBtn
              active={activeTool === 'elem_lava'}
              onClick={() => onSelectTool('elem_lava')}
              color="#ea580c"
              icon={<Flame size={16} />}
              label="Lava"
            />
            <ToolBtn
              active={activeTool === 'elem_acid'}
              onClick={() => onSelectTool('elem_acid')}
              color="#84cc16"
              icon={<FlaskConical size={16} />}
              label="Acid"
            />
          </>
        )}

        {category === 'inspect' && (
          <div className="inspect-hint">
            <Eye size={16} />
            <span>Click any Pokémon on the map to inspect its stats, KOs, and apply god powers!</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface ToolBtnProps {
  active: boolean;
  onClick: () => void;
  color: string;
  icon: React.ReactNode;
  label: string;
}

function ToolBtn({ active, onClick, color, icon, label }: ToolBtnProps) {
  return (
    <button
      className={`tool-btn ${active ? 'active' : ''}`}
      onClick={onClick}
      style={active ? { borderColor: color, boxShadow: `0 0 10px ${color}55` } : undefined}
    >
      <span className="tool-icon" style={{ color }}>
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}
