import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { getPokemonSpriteUrl, POKEMON_GEN1 } from '../data/pokemonGen1';
import { ALL_TYPES, TYPE_COLORS, type PokemonType } from '../data/typeChart';

interface PokemonPickerProps {
  selectedSpeciesId: number;
  onSelectSpecies: (id: number) => void;
  onClose: () => void;
}

export function PokemonPicker({
  selectedSpeciesId,
  onSelectSpecies,
  onClose,
}: PokemonPickerProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<PokemonType | 'all'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POKEMON_GEN1.filter((p) => {
      if (typeFilter !== 'all' && !p.types.includes(typeFilter)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        String(p.id).includes(q)
      );
    });
  }, [query, typeFilter]);

  return (
    <div className="picker-drawer">
      <div className="picker-header">
        <div className="picker-search">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            placeholder="Search Gen 1 Pokémon (# or name)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>
        <button className="close-btn" onClick={onClose} title="Close Pokédex">
          <X size={16} />
        </button>
      </div>

      <div className="type-filter-bar">
        <button
          className={`filter-pill ${typeFilter === 'all' ? 'active' : ''}`}
          onClick={() => setTypeFilter('all')}
        >
          ALL (151)
        </button>
        {ALL_TYPES.map((t) => (
          <button
            key={t}
            className={`filter-pill ${typeFilter === t ? 'active' : ''}`}
            style={
              typeFilter === t
                ? { backgroundColor: TYPE_COLORS[t], color: '#0f172a' }
                : { borderColor: TYPE_COLORS[t] }
            }
            onClick={() => setTypeFilter(t)}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="pokemon-grid">
        {filtered.map((p) => (
          <button
            key={p.id}
            className={`poke-card ${selectedSpeciesId === p.id ? 'selected' : ''} ${
              p.isLegendary ? 'legendary' : ''
            }`}
            onClick={() => {
              onSelectSpecies(p.id);
              onClose();
            }}
            title={`#${p.id} ${p.name} (${p.types.join('/')})`}
          >
            <span className="poke-id">#{p.id}</span>
            <img
              src={getPokemonSpriteUrl(p.id)}
              alt={p.name}
              loading="lazy"
              className="pixel-sprite-sm"
            />
            <span className="poke-name">{p.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
