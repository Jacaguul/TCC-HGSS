import express from 'express';
import { Router } from 'express';

import { criarUsuario } from '../controllers/usuarioController.js';
import { sincronizarPokemon } from '../controllers/pokemonController.js';
import { criarTime, buscarTimesDoUsuario } from '../controllers/timeController.js';

const router = Router();

// Rotas de Usuário
router.post('/usuarios', criarUsuario);

// Rotas de Pokémon (Cache da PokeAPI para o Firestore)
router.post('/pokemons/:nomeOuId', sincronizarPokemon);

// Rotas de Time
router.post('/times', criarTime);
router.get('/times/usuario/:user_id', buscarTimesDoUsuario);

export default router;