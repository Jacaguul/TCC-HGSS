const API_BASE_URL = '/api';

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

export async function loginUsuario(credenciais) {
  try {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credenciais),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.erro || 'Erro ao realizar login');
    }

    return data;
  } catch (error) {
    console.error('Erro no serviço de login:', error);
    throw error;
  }
}