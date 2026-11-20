import { db } from '../db/firebase.js'; // Sua importação do firebase-admin
import { collection, addDoc } from 'firebase/firestore';
import bcrypt from 'bcrypt';

export async function criarUsuario(req, res) {
    try {
        const { nome, email, senha, imagem } = req.body;
        
        // Hasheando a senha antes de salvar no banco
        const salt = await bcrypt.genSalt(10);
        const senhaHash = await bcrypt.hash(senha, salt);
        const usuarioRef = await addDoc(collection(db, 'usuarios'), {
            nome,
            email,
            senha: senhaHash,
            imagem: imagem || ""
        });

        res.status(201).json({ id: usuarioRef.id, mensagem: 'Usuário criado com sucesso!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: error.message });
    }
}

