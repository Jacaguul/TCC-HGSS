import { db } from '../db/firebase.js';
// Importando as funções necessárias do Firestore Modular
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';

export async function criarTime(req, res) {
    try {
        const { user_id, name, pokemons } = req.body;
        
        // Validações básicas (um time HGSS tem no máximo 6 pokémons)
        if (pokemons && pokemons.length > 6) {
            return res.status(400).json({ erro: 'Um time não pode ter mais de 6 Pokémons.' });
        }

        // Sintaxe atualizada usando addDoc e collection
        const timeRef = await addDoc(collection(db, 'times'), {
            user_id,
            name,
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
        
        // Sintaxe atualizada usando query, where e getDocs para buscar registros
        const q = query(collection(db, 'times'), where('user_id', '==', user_id));
        const snapshot = await getDocs(q);
        
        const times = [];
        snapshot.forEach((doc) => {
            // doc.id não faz parte do data(), por isso é extraído separadamente
            times.push({ id: doc.id, ...doc.data() }); 
        });

        res.status(200).json(times);
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: error.message });
    }
}