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
    <section className="picker-drawer" aria-label="Gen 1 Pokédex">
      <div className="picker-titlebar">
        <div className="picker-titlebar-left">
          <span className="picker-title">POKÉDEX</span>
          <span className="picker-count">{filtered.length} / 151</span>
        </div>
        <button className="close-btn" onClick={onClose} title="Close Pokédex">
          <X size={15} />
        </button>
      </div>

      <div className="picker-body">
        <div className="picker-search">
          <Search size={14} className="search-icon" />
          <input
            id="input-pokedex-search"
            type="text"
            placeholder="Filter by name or # (e.g. Charizard, 25)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>

        <div className="type-filter-bar">
          <button
            className={`filter-chip ${typeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setTypeFilter('all')}
          >
            ALL
          </button>
          {ALL_TYPES.map((t) => (
            <button
              key={t}
              className={`filter-chip ${typeFilter === t ? 'active' : ''}`}
              style={
                typeFilter === t
                  ? { backgroundColor: TYPE_COLORS[t], color: '#14110f' }
                  : undefined
              }
              onClick={() => setTypeFilter(t)}
            >
              <span
                className="chip-dot"
                style={{ backgroundColor: TYPE_COLORS[t] }}
              />
              <span>{t.toUpperCase()}</span>
            </button>
          ))}
        </div>

        <div className="pokemon-grid">
          {filtered.map((p) => (
            <button
              key={p.id}
              className={`poke-slot ${selectedSpeciesId === p.id ? 'selected' : ''} ${
                p.isLegendary ? 'legendary' : ''
              }`}
              onClick={() => {
                onSelectSpecies(p.id);
                onClose();
              }}
              title={`#${p.id} ${p.name} (${p.types.join('/')})`}
            >
              <span className="poke-id">#{String(p.id).padStart(3, '0')}</span>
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
    </section>
  );
}
