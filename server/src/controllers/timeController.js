import { db } from '../db/firebase.js';
import {
  collection,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';

export async function criarTime(req, res) {
  try {
    const { user_id, name, pokemons } = req.body;

    if (!user_id || !name?.trim()) {
      return res.status(400).json({ erro: 'user_id e nome do time são obrigatórios.' });
    }

    if (pokemons && pokemons.length > 6) {
      return res.status(400).json({ erro: 'Um time não pode ter mais de 6 Pokémons.' });
    }

    const timeRef = await addDoc(collection(db, 'times'), {
      user_id,
      name: name.trim(),
      pokemons: pokemons || [],
      criadoEm: new Date()
    });

    res.status(201).json({ id: timeRef.id, mensagem: 'Time criado com sucesso!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: error.message });
  }
}

export async function buscarTimesDoUsuario(req, res) {
  try {
    const { user_id } = req.params;

    const q = query(collection(db, 'times'), where('user_id', '==', user_id));
    const snapshot = await getDocs(q);

    const times = [];
    snapshot.forEach((docSnap) => {
      times.push({ id: docSnap.id, ...docSnap.data() });
    });

    res.status(200).json(times);
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: error.message });
  }
}

export async function buscarTimePorId(req, res) {
  try {
    const { id } = req.params;
    const timeRef = doc(db, 'times', id);
    const snapshot = await getDoc(timeRef);

    if (!snapshot.exists()) {
      return res.status(404).json({ erro: 'Time não encontrado.' });
    }

    res.status(200).json({ id: snapshot.id, ...snapshot.data() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: error.message });
  }
}

export async function editarTime(req, res) {
  try {
    const { id } = req.params;
    const { name, pokemons } = req.body;

    if (pokemons && pokemons.length > 6) {
      return res.status(400).json({ erro: 'Um time não pode ter mais de 6 Pokémons.' });
    }

    const timeRef = doc(db, 'times', id);
    const updatePayload = {};
    if (typeof name === 'string' && name.trim()) {
      updatePayload.name = name.trim();
    }
    if (Array.isArray(pokemons)) {
      updatePayload.pokemons = pokemons;
    }

    await updateDoc(timeRef, updatePayload);
    res.status(200).json({ mensagem: 'Time atualizado com sucesso!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: error.message });
  }
}

export async function excluirTime(req, res) {
  try {
    const { id } = req.params;
    const timeDocRef = doc(db, 'times', id);
    await deleteDoc(timeDocRef);

    res.status(200).json({ mensagem: 'Time excluído com sucesso!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: error.message });
  }
}