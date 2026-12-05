"use client";

import { useState } from 'react';
import { cadastrarUsuario } from '@/services/api';
import { useRouter } from 'next/navigation';

export default function UserForm() {
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    imagem: ''
  });
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });
  const router = useRouter();
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: '', success: '' });

    try {
      const resposta = await cadastrarUsuario(formData);
      setStatus({ loading: false, error: '', success: resposta.mensagem });
      
      // Limpa o formulário após o sucesso
      setFormData({ nome: '', email: '', senha: '', imagem: '' });
      router.push('/'); // Redireciona para a página de login após o cadastro
    } catch (error) {
      setStatus({ loading: false, error: error.message, success: '' });
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-8 bg-white rounded-xl shadow-lg border border-gray-100">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
        Criar Nova Conta
      </h2>

      {status.success && (
        <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-md text-sm font-medium text-center">
          {status.success}
        </div>
      )}
      
      {status.error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm font-medium text-center">
          {status.error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-1">
            Nome Completo
          </label>
          <input
            type="text"
            id="nome"
            name="nome"
            required
            value={formData.nome}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-gray-900"
            placeholder="João da Silva"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            E-mail
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            value={formData.email}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-gray-900"
            placeholder="joao@exemplo.com"
          />
        </div>

        <div>
          <label htmlFor="senha" className="block text-sm font-medium text-gray-700 mb-1">
            Senha
          </label>
          <input
            type="password"
            id="senha"
            name="senha"
            required
            value={formData.senha}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-gray-900"
            placeholder="••••••••"
          />
        </div>

        <div>
          <label htmlFor="imagem" className="block text-sm font-medium text-gray-700 mb-1">
            URL da Imagem (Opcional)
          </label>
          <input
            type="url"
            id="imagem"
            name="imagem"
            value={formData.imagem}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-gray-900"
            placeholder="https://exemplo.com/foto.jpg"
          />
        </div>

        <button
          type="submit"
          disabled={status.loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition-colors focus:ring-4 focus:ring-blue-200 disabled:bg-blue-400 disabled:cursor-not-allowed mt-2"
        >
          {status.loading ? 'Cadastrando...' : 'Cadastrar Usuário'}
        </button>
      </form>
    </div>
  );
}