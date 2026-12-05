'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

const API_URL = '/api';
const POKEAPI_URL = 'https://pokeapi.co/api/v2';
const HGSS_MAX_DEX = 493;

const DEFAULT_IVS = {
  hp: 31,
  attack: 31,
  defense: 31,
  'special-attack': 31,
  'special-defense': 31,
  speed: 31
};

const DEFAULT_EVS = {
  hp: 0,
  attack: 0,
  defense: 0,
  'special-attack': 0,
  'special-defense': 0,
  speed: 0
};

const STAT_LABELS = {
  hp: 'HP',
  attack: 'Atk',
  defense: 'Def',
  'special-attack': 'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed: 'Spe'
};

function getGenerationByDex(dexId) {
  if (dexId <= 151) return 'generation-i';
  if (dexId <= 251) return 'generation-ii';
  if (dexId <= 386) return 'generation-iii';
  return 'generation-iv';
}

function formatGenerationLabel(gen) {
  const map = {
    'generation-i': 'Gen I (Kanto)',
    'generation-ii': 'Gen II (Johto)',
    'generation-iii': 'Gen III (Hoenn)',
    'generation-iv': 'Gen IV (Sinnoh)'
  };
  return map[gen] || gen;
}

function getHgssSprite(id, isShiny = false) {
  if (!id) return null;
  return isShiny
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iv/heartgold-soulsilver/shiny/${id}.png`
    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iv/heartgold-soulsilver/${id}.png`;
}

function calcStat(statName, base, iv, ev, level) {
  const safeBase = Number(base) || 50;
  const safeIv = Math.max(0, Math.min(31, Number(iv) || 0));
  const safeEv = Math.max(0, Math.min(252, Number(ev) || 0));
  const safeLv = Math.max(1, Math.min(100, Number(level) || 50));
  const evBonus = Math.floor(safeEv / 4);

  if (statName === 'hp') {
    return Math.floor(((2 * safeBase + safeIv + evBonus) * safeLv) / 100) + safeLv + 10;
  }
  return Math.floor(((2 * safeBase + safeIv + evBonus) * safeLv) / 100) + 5;
}

function extractNextEvolutions(chainNode, currentSpeciesName) {
  if (!chainNode) return [];
  if (chainNode.species?.name === currentSpeciesName) {
    return (chainNode.evolves_to || []).map((evo) => evo.species?.name).filter(Boolean);
  }
  for (const child of chainNode.evolves_to || []) {
    const found = extractNextEvolutions(child, currentSpeciesName);
    if (found.length > 0) return found;
  }
  return [];
}

function buildSlotFromApiData(pokeData, existingSlot = {}) {
  const id = pokeData.id_api || pokeData.id;
  const abilities = pokeData.abilities || [];
  const moves = pokeData.moves || [];
  const stats = pokeData.stats || [];

  return {
    id_api: id,
    name: pokeData.name,
    types: pokeData.types || [],
    abilities,
    stats,
    moves,
    generation: pokeData.generation || getGenerationByDex(id),
    sprites: {
      hgss_normal: getHgssSprite(id, false),
      hgss_shiny: getHgssSprite(id, true),
      front_default: pokeData.sprites?.front_default || getHgssSprite(id, false)
    },
    isShiny: Boolean(existingSlot.isShiny),
    level: existingSlot.level || 50,
    ability: abilities.includes(existingSlot.ability)
      ? existingSlot.ability
      : abilities[0] || '',
    selectedMoves: Array.isArray(existingSlot.selectedMoves)
      ? existingSlot.selectedMoves.filter((m) => moves.includes(m)).slice(0, 4)
      : moves.slice(0, 4),
    ivs: { ...DEFAULT_IVS, ...(existingSlot.ivs || {}) },
    evs: { ...DEFAULT_EVS, ...(existingSlot.evs || {}) }
  };
}

function EditTimeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const timeId = searchParams.get('id');

  const [time, setTime] = useState(null);
  const [slots, setSlots] = useState(Array(6).fill(null));
  const [activeSlotIndex, setActiveSlotIndex] = useState(null);
  const [panelMode, setPanelMode] = useState(null); // 'picker' | 'editor'

  const [catalog, setCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('dex'); // 'dex' | 'alpha'
  const [typeFilter, setTypeFilter] = useState('all');
  const [genFilter, setGenFilter] = useState('all');
  const [pickerShinyPreview, setPickerShinyPreview] = useState(false);

  const [loadingTime, setLoadingTime] = useState(true);
  const [syncingPokemon, setSyncingPokemon] = useState(false);
  const [savingTime, setSavingTime] = useState(false);
  const [evolutions, setEvolutions] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!timeId) {
      setLoadingTime(false);
      setErro('ID do time não informado na URL (?id=...).');
      return;
    }

    async function fetchTime() {
      setLoadingTime(true);
      setErro('');
      try {
        const res = await fetch(`${API_URL}/times/${encodeURIComponent(timeId)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.erro || 'Não foi possível carregar o time.');
        }
        setTime(data);

        const initialSlots = Array(6).fill(null);
        if (Array.isArray(data.pokemons)) {
          data.pokemons.slice(0, 6).forEach((item, idx) => {
            if (item) {
              initialSlots[idx] = buildSlotFromApiData(item, item);
            }
          });
        }
        setSlots(initialSlots);
      } catch (err) {
        setErro(err.message);
      } finally {
        setLoadingTime(false);
      }
    }

    fetchTime();
  }, [timeId]);

  useEffect(() => {
    let cancelled = false;

    async function loadHgssDex() {
      setLoadingCatalog(true);
      try {
        const listRes = await fetch(`${POKEAPI_URL}/pokemon?limit=${HGSS_MAX_DEX}&offset=0`);
        const listData = await listRes.json();

        const baseEntries = (listData.results || []).map((item, idx) => {
          const dexId = idx + 1;
          return {
            id: dexId,
            name: item.name,
            generation: getGenerationByDex(dexId),
            types: []
          };
        });

        if (!cancelled) {
          setCatalog(baseEntries);
          setLoadingCatalog(false);
        }

        const batchSize = 40;
        for (let i = 0; i < baseEntries.length; i += batchSize) {
          if (cancelled) return;
          const batch = baseEntries.slice(i, i + batchSize);
          const detailedBatch = await Promise.all(
            batch.map(async (entry) => {
              try {
                const r = await fetch(`${POKEAPI_URL}/pokemon/${entry.id}`);
                const d = await r.json();
                return {
                  ...entry,
                  types: d.types.map((t) => t.type.name)
                };
              } catch {
                return entry;
              }
            })
          );

          if (!cancelled) {
            setCatalog((prev) => {
              const mapById = new Map(prev.map((p) => [p.id, p]));
              detailedBatch.forEach((item) => mapById.set(item.id, item));
              return Array.from(mapById.values());
            });
          }
        }
      } catch {
        if (!cancelled) {
          setErro('Falha ao carregar a Pokédex de HGSS na PokeAPI.');
          setLoadingCatalog(false);
        }
      }
    }

    loadHgssDex();
    return () => {
      cancelled = true;
    };
  }, []);

  const activePokemon = activeSlotIndex !== null ? slots[activeSlotIndex] : null;

  useEffect(() => {
    if (panelMode !== 'editor' || !activePokemon?.id_api) {
      setEvolutions([]);
      return;
    }

    let cancelled = false;
    async function loadEvolutionChain() {
      try {
        const speciesRes = await fetch(`${POKEAPI_URL}/pokemon-species/${activePokemon.id_api}`);
        const speciesData = await speciesRes.json();
        const chainUrl = speciesData.evolution_chain?.url;
        if (!chainUrl) return;

        const chainRes = await fetch(chainUrl);
        const chainData = await chainRes.json();
        const nextEvos = extractNextEvolutions(chainData.chain, speciesData.name);

        if (!cancelled) {
          setEvolutions(nextEvos);
        }
      } catch {
        if (!cancelled) setEvolutions([]);
      }
    }

    loadEvolutionChain();
    return () => {
      cancelled = true;
    };
  }, [panelMode, activePokemon?.id_api, activePokemon?.name]);

  const availableTypes = useMemo(() => {
    const set = new Set();
    catalog.forEach((p) => (p.types || []).forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = catalog.filter((poke) => {
      const matchesQuery =
        !q ||
        poke.name.toLowerCase().includes(q) ||
        String(poke.id) === q ||
        `#${String(poke.id).padStart(3, '0')}`.includes(q);

      const matchesType = typeFilter === 'all' || (poke.types || []).includes(typeFilter);
      const matchesGen = genFilter === 'all' || poke.generation === genFilter;

      return matchesQuery && matchesType && matchesGen;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'alpha') return a.name.localeCompare(b.name);
      return a.id - b.id;
    });
  }, [catalog, searchQuery, sortBy, typeFilter, genFilter]);

  function handleSlotClick(index) {
    setErro('');
    setFeedback('');
    setActiveSlotIndex(index);
    setPanelMode(slots[index] ? 'editor' : 'picker');
  }

  async function sincronizarECarregarPokemon(nomeOuId, existingSlot = {}) {
    setSyncingPokemon(true);
    setErro('');
    try {
      const syncRes = await fetch(`${API_URL}/pokemons/${encodeURIComponent(nomeOuId)}`, {
        method: 'POST'
      });
      const syncJson = await syncRes.json();

      if (!syncRes.ok || !syncJson.data) {
        throw new Error(syncJson.erro || 'Erro ao sincronizar Pokémon com a PokeAPI.');
      }

      const built = buildSlotFromApiData(syncJson.data, existingSlot);
      setSlots((prev) => {
        const next = [...prev];
        next[activeSlotIndex] = built;
        return next;
      });
      setPanelMode('editor');
    } catch (err) {
      setErro(err.message);
    } finally {
      setSyncingPokemon(false);
    }
  }

  async function handleSelectFromPicker(pokeEntry) {
    if (activeSlotIndex === null) return;
    await sincronizarECarregarPokemon(pokeEntry.name, {
      isShiny: pickerShinyPreview
    });
  }

  function updateActiveSlot(updater) {
    if (activeSlotIndex === null) return;
    setSlots((prev) => {
      const next = [...prev];
      const current = next[activeSlotIndex];
      if (!current) return prev;
      next[activeSlotIndex] =
        typeof updater === 'function' ? updater(current) : { ...current, ...updater };
      return next;
    });
  }

  function handleToggleMove(moveName) {
    updateActiveSlot((curr) => {
      const currentMoves = curr.selectedMoves || [];
      if (currentMoves.includes(moveName)) {
        return { ...curr, selectedMoves: currentMoves.filter((m) => m !== moveName) };
      }
      if (currentMoves.length >= 4) return curr;
      return { ...curr, selectedMoves: [...currentMoves, moveName] };
    });
  }

  function handleEvChange(statKey, rawValue) {
    const clamped = Math.max(0, Math.min(252, Number(rawValue) || 0));
    updateActiveSlot((curr) => {
      const otherEvsSum = Object.entries(curr.evs || {}).reduce((acc, [key, val]) => {
        if (key === statKey) return acc;
        return acc + (Number(val) || 0);
      }, 0);
      const allowed = Math.max(0, Math.min(clamped, 510 - otherEvsSum));

      return {
        ...curr,
        evs: {
          ...(curr.evs || DEFAULT_EVS),
          [statKey]: allowed
        }
      };
    });
  }

  async function handleEvolve(targetSpeciesName) {
    if (!activePokemon) return;
    await sincronizarECarregarPokemon(targetSpeciesName, {
      isShiny: activePokemon.isShiny,
      level: activePokemon.level,
      ivs: activePokemon.ivs,
      evs: activePokemon.evs,
      selectedMoves: activePokemon.selectedMoves
    });
  }

  function handleClearSlot(index, e) {
    e.stopPropagation();
    setSlots((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    if (activeSlotIndex === index) {
      setActiveSlotIndex(null);
      setPanelMode(null);
    }
  }

  async function handleSaveTeam() {
    if (!timeId || savingTime) return;
    setSavingTime(true);
    setErro('');
    setFeedback('');

    try {
      const payloadPokemons = slots.filter(Boolean);
      const res = await fetch(`${API_URL}/times/${encodeURIComponent(timeId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: time?.name || 'Time HGSS',
          pokemons: payloadPokemons
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.erro || 'Erro ao salvar alterações do time.');
      }

      setFeedback('Time salvo com sucesso!');
    } catch (err) {
      setErro(err.message);
    } finally {
      setSavingTime(false);
    }
  }

  const totalEvs = activePokemon
    ? Object.values(activePokemon.evs || DEFAULT_EVS).reduce((a, b) => a + (Number(b) || 0), 0)
    : 0;

  if (loadingTime) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 p-8">
        <div className="mx-auto max-w-6xl animate-pulse space-y-6">
          <div className="h-10 w-64 rounded-xl bg-slate-900" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-slate-900" />
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              ← Voltar
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
                Editor de Equipe • HGSS
              </p>
              <h1 className="text-2xl font-bold text-white">
                {time?.name || 'Editar Time'}
              </h1>
            </div>
          </div>

          <button
            type="button"
            disabled={savingTime}
            onClick={handleSaveTeam}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
          >
            {savingTime ? 'Salvando...' : 'Salvar Time'}
          </button>
        </header>

        {erro && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
            {erro}
          </div>
        )}

        {feedback && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-200">
            {feedback}
          </div>
        )}

        {/* 6 Slots do Time */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {slots.map((poke, idx) => {
            const isSelected = activeSlotIndex === idx;

            if (!poke) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSlotClick(idx)}
                  className={`flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-4 text-center transition cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 bg-amber-400/10'
                      : 'border-slate-800 bg-slate-900/50 hover:border-amber-400/60 hover:bg-slate-900'
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-xl font-bold text-amber-400">
                    +
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Slot {idx + 1}
                  </span>
                  <span className="text-xs text-slate-500">Adicionar Pokémon</span>
                </button>
              );
            }

            const spriteUrl = getHgssSprite(poke.id_api, Boolean(poke.isShiny));

            return (
              <div
                key={idx}
                role="button"
                tabIndex={0}
                onClick={() => handleSlotClick(idx)}
                onKeyDown={(e) => e.key === 'Enter' && handleSlotClick(idx)}
                className={`flex min-h-48 flex-col justify-between rounded-2xl border p-3.5 transition cursor-pointer ${
                  isSelected
                    ? 'border-amber-400 bg-slate-900 ring-2 ring-amber-400/30'
                    : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">
                    Lv.{poke.level || 50}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleClearSlot(idx, e)}
                    title="Remover do slot"
                    className="rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-red-950 hover:text-red-300 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex flex-col items-center text-center">
                  {spriteUrl && (
                    <img src={spriteUrl} alt={poke.name} className="h-16 w-16 object-contain" />
                  )}
                  <p className="mt-1 text-sm font-bold capitalize text-white">
                    {poke.name} {poke.isShiny ? '★' : ''}
                  </p>
                  <p className="text-[11px] capitalize text-slate-400">
                    {poke.ability || 'Sem habilidade'}
                  </p>
                </div>

                <div className="mt-2 border-t border-slate-800/80 pt-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Movimentos
                  </p>
                  <ul className="mt-1 space-y-0.5 text-[11px] capitalize text-slate-300">
                    {(poke.selectedMoves || []).slice(0, 4).map((move) => (
                      <li key={move} className="truncate">
                        • {move.replaceAll('-', ' ')}
                      </li>
                    ))}
                    {(!poke.selectedMoves || poke.selectedMoves.length === 0) && (
                      <li className="text-slate-500">Nenhum selecionado</li>
                    )}
                  </ul>
                </div>
              </div>
            );
          })}
        </section>

        {syncingPokemon && (
          <div className="rounded-2xl border border-amber-400/30 bg-slate-900 p-6 text-center text-sm text-amber-300">
            Sincronizando dados do Pokémon com a PokeAPI...
          </div>
        )}

        {!syncingPokemon && panelMode === 'picker' && activeSlotIndex !== null && (
          <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Selecionar Pokémon para o Slot {activeSlotIndex + 1} (Dex HGSS)
                </h2>
                <p className="text-xs text-slate-400">
                  Dados oficiais da PokéAPI • Ordenação e filtros ativos
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPanelMode(null);
                  setActiveSlotIndex(null);
                }}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nome ou nº Dex..."
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none lg:col-span-2"
              />

              <button
                type="button"
                onClick={() => setSortBy((prev) => (prev === 'dex' ? 'alpha' : 'dex'))}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-amber-300 hover:border-amber-400 cursor-pointer"
              >
                Ordem: {sortBy === 'dex' ? 'Dex (#001–#493)' : 'Alfabética (A–Z)'}
              </button>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm capitalize text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="all">Tipagem: Todas</option>
                {availableTypes.map((typeName) => (
                  <option key={typeName} value={typeName}>
                    {typeName}
                  </option>
                ))}
              </select>

              <select
                value={genFilter}
                onChange={(e) => setGenFilter(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="all">Geração: Todas (HGSS)</option>
                <option value="generation-i">Gen I (Kanto)</option>
                <option value="generation-ii">Gen II (Johto)</option>
                <option value="generation-iii">Gen III (Hoenn)</option>
                <option value="generation-iv">Gen IV (Sinnoh)</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pickerShinyPreview}
                  onChange={(e) => setPickerShinyPreview(e.target.checked)}
                />
                Pré-visualizar sprites Shiny
              </label>
              <span className="text-xs text-slate-400">
                {loadingCatalog ? 'Carregando Dex...' : `${filteredCatalog.length} Pokémon`}
              </span>
            </div>

            <div className="grid max-h-[480px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {filteredCatalog.map((poke) => (
                <div
                  key={poke.id}
                  className="flex flex-col items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-center"
                >
                  <span className="text-[11px] font-mono text-slate-500">
                    #{String(poke.id).padStart(3, '0')}
                  </span>
                  <img
                    src={getHgssSprite(poke.id, pickerShinyPreview)}
                    alt={poke.name}
                    loading="lazy"
                    className="h-14 w-14 object-contain"
                  />
                  <div>
                    <p className="text-xs font-bold capitalize text-white">{poke.name}</p>
                    <div className="mt-1 flex flex-wrap justify-center gap-1">
                      {(poke.types || []).map((t) => (
                        <span
                          key={t}
                          className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] capitalize text-slate-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectFromPicker(poke)}
                    className="mt-1 w-full rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 cursor-pointer"
                  >
                    Selecionar
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {!syncingPokemon && panelMode === 'editor' && activePokemon && (
          <section className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={getHgssSprite(activePokemon.id_api, Boolean(activePokemon.isShiny))}
                  alt={activePokemon.name}
                  className="h-20 w-20 rounded-xl border border-slate-800 bg-slate-950 p-1 object-contain"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-bold capitalize text-white">
                      {activePokemon.name}
                    </h2>
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      #{String(activePokemon.id_api).padStart(3, '0')}
                    </span>
                    <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-xs font-medium text-amber-300">
                      {formatGenerationLabel(activePokemon.generation)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(activePokemon.types || []).map((type) => (
                      <span
                        key={type}
                        className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs capitalize text-slate-200"
                      >
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {evolutions.map((evoName) => (
                  <button
                    key={evoName}
                    type="button"
                    onClick={() => handleEvolve(evoName)}
                    className="rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold capitalize text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    Evoluir para {evoName}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPanelMode('picker')}
                  className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Trocar Pokémon
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Shiny
                </label>
                <button
                  type="button"
                  onClick={() =>
                    updateActiveSlot((curr) => ({ ...curr, isShiny: !curr.isShiny }))
                  }
                  className={`mt-2 w-full rounded-lg px-3 py-2 text-sm font-semibold transition cursor-pointer ${
                    activePokemon.isShiny
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {activePokemon.isShiny ? '★ Shiny Ativado' : 'Normal (Clique p/ Shiny)'}
                </button>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="poke-level"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                  >
                    Nível
                  </label>
                  <span className="text-sm font-bold text-amber-400">
                    Lv. {activePokemon.level || 50}
                  </span>
                </div>
                <input
                  id="poke-level"
                  type="range"
                  min={1}
                  max={100}
                  value={activePokemon.level || 50}
                  onChange={(e) => updateActiveSlot({ level: Number(e.target.value) })}
                  className="mt-3 w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <label
                  htmlFor="poke-ability"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Habilidade
                </label>
                <select
                  id="poke-ability"
                  value={activePokemon.ability || ''}
                  onChange={(e) => updateActiveSlot({ ability: e.target.value })}
                  className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm capitalize text-white focus:border-amber-400 focus:outline-none"
                >
                  {(activePokemon.abilities || []).map((ab) => (
                    <option key={ab} value={ab}>
                      {ab.replaceAll('-', ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                  Status, IVs (0–31) e EVs (0–252)
                </h3>
                <span className="text-xs text-slate-400">
                  EVs usados: <strong className="text-amber-400">{totalEvs}</strong> / 510
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(activePokemon.stats || []).map((st) => {
                  const key = st.name;
                  const ivVal = activePokemon.ivs?.[key] ?? 31;
                  const evVal = activePokemon.evs?.[key] ?? 0;
                  const computed = calcStat(
                    key,
                    st.base,
                    ivVal,
                    evVal,
                    activePokemon.level || 50
                  );

                  return (
                    <div
                      key={key}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200">
                          {STAT_LABELS[key] || key}
                        </span>
                        <span className="rounded bg-emerald-950 px-2 py-0.5 text-xs font-bold text-emerald-300">
                          Total: {computed}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <label className="space-y-1 text-slate-400">
                          <span>IV</span>
                          <input
                            type="number"
                            min={0}
                            max={31}
                            value={ivVal}
                            onChange={(e) =>
                              updateActiveSlot((curr) => ({
                                ...curr,
                                ivs: {
                                  ...(curr.ivs || DEFAULT_IVS),
                                  [key]: Math.max(0, Math.min(31, Number(e.target.value) || 0))
                                }
                              }))
                            }
                            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
                          />
                        </label>

                        <label className="space-y-1 text-slate-400">
                          <span>EV</span>
                          <input
                            type="number"
                            min={0}
                            max={252}
                            value={evVal}
                            onChange={(e) => handleEvChange(key, e.target.value)}
                            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                Movimentos ({(activePokemon.selectedMoves || []).length}/4 selecionados)
              </h3>

              <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto pr-1">
                {(activePokemon.moves || []).map((move) => {
                  const isChecked = (activePokemon.selectedMoves || []).includes(move);
                  const isDisabled = !isChecked && (activePokemon.selectedMoves || []).length >= 4;

                  return (
                    <button
                      key={move}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleToggleMove(move)}
                      className={`rounded-lg px-3 py-1.5 text-xs capitalize transition cursor-pointer ${
                        isChecked
                          ? 'bg-emerald-600 font-semibold text-white'
                          : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600 disabled:opacity-40'
                      }`}
                    >
                      {move.replaceAll('-', ' ')}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default function EditTimePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 text-slate-100 p-8">
          <p className="text-sm text-slate-400">Carregando editor de time...</p>
        </main>
      }
    >
      <EditTimeContent />
    </Suspense>
  );
}