import { Router } from 'express';

import { criarUsuario, loginUsuario } from '../controllers/usuarioController.js';
import { sincronizarPokemon } from '../controllers/pokemonController.js';
import {
  criarTime,
  buscarTimesDoUsuario,
  buscarTimePorId,
  editarTime,
  excluirTime
} from '../controllers/timeController.js';

const router = Router();

// Rotas de Usuário
router.post('/usuarios', criarUsuario);
router.post('/login', loginUsuario);

// Rotas de Pokémon (Cache da PokeAPI para o Firestore)
router.post('/pokemons/:nomeOuId', sincronizarPokemon);

// Rotas de Time
router.post('/times', criarTime);
router.get('/times/usuario/:user_id', buscarTimesDoUsuario);
router.get('/times/:id', buscarTimePorId);
router.put('/times/:id', editarTime);
router.delete('/times/:id', excluirTime);

export default router;