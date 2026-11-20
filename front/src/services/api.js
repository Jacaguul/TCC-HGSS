// src/services/api.js (ou apenas services/api.js dependendo da sua estrutura)

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function cadastrarUsuario(dadosUsuario) {
  try {
    const response = await fetch(`${API_BASE_URL}/usuarios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(dadosUsuario),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.erro || 'Erro ao criar usuário');
    }

    return data;
  } catch (error) {
    console.error('Erro no serviço de usuário:', error);
    throw error;
  }
}