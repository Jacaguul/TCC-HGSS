import { db } from '../db/firebase.js';
import { doc, setDoc } from 'firebase/firestore';
import axios from 'axios';

export async function sincronizarPokemon(req, res) {
    try {
        const { nomeOuId } = req.params; // ex: 'lucario' ou '448'
        
        const response = await axios.get(`https://pokeapi.co/api/v2/pokemon/${nomeOuId}`);
        const data = response.data;

        const pokemonData = {
            id_api: data.id,
            name: data.name,
            types: data.types.map(t => t.type.name),
            abilities: data.abilities.map(a => a.ability.name),
            stats: data.stats.map(s => ({
                name: s.stat.name,
                base: s.base_stat
            })),
            sprites: {
                front_default: data.sprites.front_default,
                gen4_front: data.sprites.versions['generation-iv']['heartgold-soulsilver'].front_default
            },
            moves: data.moves.slice(0, 20).map(m => m.move.name),
            generation: "generation-iv" 
        };

        // Sintaxe Modular V9+ para salvar com ID personalizado (data.name)
        const pokemonRef = doc(db, 'pokemons', data.name);
        await setDoc(pokemonRef, pokemonData);

        res.status(200).json({ mensagem: 'Pokémon salvo no Firestore', data: pokemonData });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: error.message });
    }
}