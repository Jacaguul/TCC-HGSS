import { db } from '../db/firebase.js';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import bcrypt from 'bcrypt';


export async function criarUsuario(req, res) {
    try {
        const { nome, email, senha, imagem } = req.body;

        if (!nome || !email || !senha) {
            return res.status(400).json({ erro: 'Nome, email e senha são obrigatórios.' });
        }

        // Evita duplicidade de e-mail
        const usuariosRef = collection(db, 'usuarios');
        const emailNormalizado = email.trim().toLowerCase();
        const consultaEmail = query(usuariosRef, where('email', '==', emailNormalizado));
        const existente = await getDocs(consultaEmail);

        if (!existente.empty) {
            return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
        }

        // Hasheando a senha antes de salvar no banco
        const salt = await bcrypt.genSalt(10);
        const senhaHash = await bcrypt.hash(senha, salt);

        const usuarioRef = await addDoc(usuariosRef, {
            nome: nome.trim(),
            email: emailNormalizado,
            senha: senhaHash,
            imagem: imagem || ""
        });

        return res.status(201).json({
            id: usuarioRef.id,
            mensagem: 'Usuário criado com sucesso!'
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ erro: error.message });
    }
}

export async function loginUsuario(req, res) {
    try {
        const { email, senha } = req.body;

        if (!email || !senha) {
            return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });
        }

        const usuariosRef = collection(db, 'usuarios');
        const emailNormalizado = email.trim().toLowerCase();
        const consulta = query(usuariosRef, where('email', '==', emailNormalizado));
        const snapshot = await getDocs(consulta);

        // Mensagem genérica por segurança (não revela se o e-mail existe ou não)
        if (snapshot.empty) {
            return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
        }

        const docSnap = snapshot.docs[0];
        const usuario = docSnap.data();

        const senhaValida = await bcrypt.compare(senha, usuario.senha);
        if (!senhaValida) {
            return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
        }


        // Remove o campo `senha` antes de responder
        const { senha: _, ...dadosUsuario } = usuario;

        return res.status(200).json({
            mensagem: 'Login realizado com sucesso!',
            // token,
            usuario: {
                id: docSnap.id,
                ...dadosUsuario
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ erro: error.message });
    }
}