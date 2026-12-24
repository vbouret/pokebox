import { Flame, Home, Pause, Play, RefreshCw, Skull, Trash2, Users } from 'lucide-react';
import type { SimulationStats, WorldPreset } from '../engine/types';

interface TopBarProps {
  paused: boolean;
  onTogglePause: () => void;
  speed: number;
  onChangeSpeed: (s: number) => void;
  preset: WorldPreset;
  onRegenerateWorld: (preset: WorldPreset) => void;
  onClearCreatures: () => void;
  stats: SimulationStats;
}

function PokeballMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="pokeball-svg">
      <circle cx="8" cy="8" r="7" fill="#f4ede2" stroke="#0d0b0a" strokeWidth="1.5" />
      <path d="M1 8a7 7 0 0 1 14 0H1z" fill="#d94338" stroke="#0d0b0a" strokeWidth="1.5" />
      <line x1="1" y1="8" x2="15" y2="8" stroke="#0d0b0a" strokeWidth="1.8" />
      <circle cx="8" cy="8" r="2.3" fill="#f4ede2" stroke="#0d0b0a" strokeWidth="1.5" />
    </svg>
  );
}

export function TopBar({
  paused,
  onTogglePause,
  speed,
  onChangeSpeed,
  preset,
  onRegenerateWorld,
  onClearCreatures,
  stats,
}: TopBarProps) {
  return (
    <header className="top-hud">
      <div className="hud-panel top-left-panel">
        <div className="brand">
          <PokeballMark />
          <h1 className="brand-title">POKEBOX</h1>
        </div>

        <div className="hud-sep" />

        <div className="sim-controls">
          <button
            id="btn-toggle-pause"
            className={`game-btn ${paused ? 'is-paused' : 'is-running'}`}
            onClick={onTogglePause}
            title={paused ? 'Resume Simulation (Space)' : 'Pause Simulation (Space)'}
          >
            {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
            <span>{paused ? 'Paused' : 'Live'}</span>
          </button>

          <div className="speed-group" role="group" aria-label="Simulation speed">
            {[1, 2, 4].map((s) => (
              <button
                key={s}
                id={`btn-speed-${s}x`}
                className={`speed-btn ${speed === s && !paused ? 'selected' : ''}`}
                onClick={() => onChangeSpeed(s)}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        <div className="hud-sep" />

        <div className="world-controls">
          <select
            id="select-world-preset"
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
            id="btn-new-world"
            className="game-btn"
            onClick={() => onRegenerateWorld(preset)}
            title="Generate New World"
          >
            <RefreshCw size={13} />
            <span>New</span>
          </button>
          <button
            id="btn-clear-pokemon"
            className="game-btn icon-only danger"
            onClick={onClearCreatures}
            title="Clear All Pokémon & Villages"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <div className="hud-panel stats-ledger" aria-label="World statistics">
        <div className="ledger-item" title="Active Pokémon">
          <Users size={13} className="ledger-icon" />
          <span className="ledger-val">{stats.population}</span>
        </div>
        <div className="ledger-sep" />
        <div className="ledger-item" title="Tribe Villages">
          <Home size={13} className="ledger-icon is-emerald" />
          <span className="ledger-val">{stats.villages}</span>
        </div>
        <div className="ledger-sep" />
        <div className="ledger-item" title="Total KOs">
          <Skull size={13} className="ledger-icon is-crimson" />
          <span className="ledger-val">{stats.totalKOs}</span>
        </div>
        <div className="ledger-sep" />
        <div className="ledger-item" title="Active Fires">
          <Flame size={13} className="ledger-icon is-gold" />
          <span className="ledger-val">{stats.activeFires}</span>
        </div>
      </div>
    </header>
  );
}
