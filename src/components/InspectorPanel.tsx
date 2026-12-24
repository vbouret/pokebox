import { Flame, Heart, Swords, X, Zap } from 'lucide-react';
import { getPokemonSpriteUrl } from '../data/pokemonGen1';
import { TYPE_COLORS } from '../data/typeChart';
import type { Creature } from '../engine/types';

interface InspectorPanelProps {
  creature: Creature | null;
  onClose: () => void;
  onHeal: (uid: number) => void;
  onPowerUp: (uid: number) => void;
  onEnrage: (uid: number) => void;
  onSmite: (uid: number) => void;
}

export function InspectorPanel({
  creature,
  onClose,
  onHeal,
  onPowerUp,
  onEnrage,
  onSmite,
}: InspectorPanelProps) {
  if (!creature) return null;

  const hpPct = Math.max(0, Math.min(100, (creature.hp / creature.maxHp) * 100));

  return (
    <aside className="inspector-card">
      <div className="inspector-header">
        <div className="inspector-title">
          <span className="dex-num">#{String(creature.speciesId).padStart(3, '0')}</span>
          <h3>{creature.name}</h3>
          <span className="lvl-badge">Lv.{creature.level}</span>
        </div>
        <button className="close-btn" onClick={onClose} title="Close Inspector">
          <X size={16} />
        </button>
      </div>

      <div className="inspector-body">
        <div className="sprite-box">
          <img
            src={getPokemonSpriteUrl(creature.speciesId)}
            alt={creature.name}
            className="pixel-sprite"
          />
          {creature.enraged && <span className="enraged-tag">ENRAGED</span>}
        </div>

        <div className="type-row">
          {creature.types.map((t) => (
            <span
              key={t}
              className="type-badge"
              style={{ backgroundColor: TYPE_COLORS[t] }}
            >
              {t.toUpperCase()}
            </span>
          ))}
          <span className="tribe-badge">{creature.tribeName}</span>
        </div>

        <div className="hp-section">
          <div className="hp-labels">
            <span>HP</span>
            <span>
              {Math.ceil(creature.hp)} / {creature.maxHp}
            </span>
          </div>
          <div className="hp-track">
            <div
              className="hp-fill"
              style={{
                width: `${hpPct}%`,
                backgroundColor: hpPct > 50 ? '#22c55e' : hpPct > 25 ? '#eab308' : '#ef4444',
              }}
            />
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat-cell">
            <span className="stat-label">ATK</span>
            <span className="stat-val">{creature.atk}</span>
          </div>
          <div className="stat-cell">
            <span className="stat-label">SPD</span>
            <span className="stat-val">{creature.spd}</span>
          </div>
          <div className="stat-cell">
            <span className="stat-label">KOs</span>
            <span className="stat-val text-rose">{creature.kills}</span>
          </div>
        </div>

        <div className="god-actions">
          <button className="god-btn heal" onClick={() => onHeal(creature.uid)}>
            <Heart size={13} />
            <span>Heal</span>
          </button>
          <button className="god-btn boost" onClick={() => onPowerUp(creature.uid)}>
            <Zap size={13} />
            <span>Boost</span>
          </button>
          <button className="god-btn enrage" onClick={() => onEnrage(creature.uid)}>
            <Swords size={13} />
            <span>{creature.enraged ? 'Calm' : 'Enrage'}</span>
          </button>
          <button className="god-btn smite" onClick={() => onSmite(creature.uid)}>
            <Flame size={13} />
            <span>Smite</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
