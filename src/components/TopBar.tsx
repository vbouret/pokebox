import { Flame, Home, Pause, Play, RefreshCw, Skull, Sparkles, Trash2, Users } from 'lucide-react';
import type { SimulationStats, WorldPreset } from '../engine/types';

interface TopBarProps {
  paused: boolean;
  onTogglePause: () => void;
  speed: number;
  onChangeSpeed: (s: number) => void;
  brushSize: number;
  onChangeBrushSize: (size: number) => void;
  preset: WorldPreset;
  onRegenerateWorld: (preset: WorldPreset) => void;
  onClearCreatures: () => void;
  stats: SimulationStats;
}

export function TopBar({
  paused,
  onTogglePause,
  speed,
  onChangeSpeed,
  brushSize,
  onChangeBrushSize,
  preset,
  onRegenerateWorld,
  onClearCreatures,
  stats,
}: TopBarProps) {
  return (
    <header className="top-bar">
      <div className="brand">
        <Sparkles size={18} className="brand-icon" />
        <span className="brand-title">POKEBOX</span>
        <span className="brand-sub">GEN 1 SANDBOX</span>
      </div>

      <div className="top-controls">
        <button
          className={`ctrl-btn ${paused ? 'active-warn' : 'active-play'}`}
          onClick={onTogglePause}
          title={paused ? 'Resume Simulation' : 'Pause Simulation'}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
          <span>{paused ? 'Paused' : 'Running'}</span>
        </button>

        <div className="speed-group">
          {[1, 2, 4].map((s) => (
            <button
              key={s}
              className={`speed-btn ${speed === s && !paused ? 'selected' : ''}`}
              onClick={() => onChangeSpeed(s)}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="divider" />

        <label className="brush-control">
          <span>Brush</span>
          <input
            type="range"
            min={1}
            max={12}
            value={brushSize}
            onChange={(e) => onChangeBrushSize(Number(e.target.value))}
          />
          <span className="brush-val">{brushSize}</span>
        </label>

        <div className="divider" />

        <div className="world-gen-group">
          <select
            value={preset}
            onChange={(e) => onRegenerateWorld(e.target.value as WorldPreset)}
            className="preset-select"
            title="World Generator Preset"
          >
            <option value="archipelago">Archipelago</option>
            <option value="continents">Continents</option>
            <option value="pangaea">Pangaea</option>
            <option value="volcanic_ring">Volcanic Ring</option>
          </select>
          <button
            className="ctrl-btn"
            onClick={() => onRegenerateWorld(preset)}
            title="Generate New World"
          >
            <RefreshCw size={14} />
            <span>New World</span>
          </button>
          <button
            className="ctrl-btn danger"
            onClick={onClearCreatures}
            title="Clear All Pokémon"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="stats-bar">
        <div className="stat-pill" title="Active Pokémon">
          <Users size={14} className="text-sky" />
          <span>{stats.population}</span>
        </div>
        <div className="stat-pill" title="Tribe Villages">
          <Home size={14} className="text-emerald" />
          <span>{stats.villages}</span>
        </div>
        <div className="stat-pill" title="Total KOs">
          <Skull size={14} className="text-rose" />
          <span>{stats.totalKOs}</span>
        </div>
        <div className="stat-pill" title="Active Fires">
          <Flame size={14} className="text-amber" />
          <span>{stats.activeFires}</span>
        </div>
      </div>
    </header>
  );
}
