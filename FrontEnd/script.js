const API = 'https://api-financeiro-production-d02a1562.up.railway.app';

function mostrarCadastro() {
  document.getElementById('login-box').style.display = 'none';
  document.getElementById('cadastro-box').style.display = 'block';
}

function mostrarLogin() {
  document.getElementById('cadastro-box').style.display = 'none';
  document.getElementById('login-box').style.display = 'block';
}

// CADASTRO
async function cadastrar() {
  const nome = document.getElementById('nome-cadastro').value;
  const email = document.getElementById('email-cadastro').value;
  const senha = document.getElementById('senha-cadastro').value;

  if (!nome || !email || !senha) {
    alert('Preencha tudo!');
    return;
  }

  const res = await fetch(API + '/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ nome, email, senha })
  });

  const data = await res.json();

  if (res.ok) {
    alert('Conta criada! Agora faça login.');
    mostrarLogin();
  } else {
    alert(data.message || 'Erro ao cadastrar');
  }
}

// LOGIN
async function login() {
  const email = document.getElementById('email').value;
  const senha = document.getElementById('senha').value;

  const res = await fetch(API + '/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, senha })
  });

  const data = await res.json();

  if (res.ok) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('nome', data.user.name);
    mostrarApp();
  } else {
    alert(data.message || 'Erro ao entrar');
  }
}

// SAIR
function sair() {
  localStorage.removeItem('token');
  localStorage.removeItem('nome');

  document.getElementById('app-box').style.display = 'none';
  document.getElementById('login-box').style.display = 'block';
}

// MOSTRAR APLICAÇÃO
function mostrarApp() {
  document.getElementById('nome-usuario').textContent =
    localStorage.getItem('nome') || '';

  document.getElementById('login-box').style.display = 'none';
  document.getElementById('cadastro-box').style.display = 'none';
  document.getElementById('app-box').style.display = 'block';

  carregarDados();
}

// CARREGAR TRANSAÇÕES
async function carregarDados() {
  const token = localStorage.getItem('token');

  try {
    const resTransactions = await fetch(API + '/transactions', {
      headers: {
        'Authorization': 'Bearer ' + token
      }
    });

    if (!resTransactions.ok) {
      throw new Error('Erro ao carregar transações: ' + resTransactions.status);
    }

    const transactions = await resTransactions.json();

    console.log('TRANSAÇÕES:', transactions);

    const resResumo = await fetch(API + '/transactions/resumo', {
      headers: {
        'Authorization': 'Bearer ' + token
      }
    });

    if (!resResumo.ok) {
      throw new Error('Erro ao carregar resumo: ' + resResumo.status);
    }

    const resumo = await resResumo.json();

    console.log('RESUMO:', resumo);

    document.getElementById('saldo').innerText =
      'R$ ' + Number(resumo.saldo || 0).toFixed(2).replace('.', ',');

    const listaEntradas = document.getElementById('lista-entradas');
    const listaSaidas = document.getElementById('lista-saidas');

    listaEntradas.innerHTML = '';
    listaSaidas.innerHTML = '';

    let totalEntradas = 0;
    let totalSaidas = 0;

    transactions.forEach(t => {
      const li = document.createElement('li');
      const id = t.id ?? t._id;

      const descricao = document.createElement('span');
      descricao.className = 'desc';
      descricao.textContent = t.description;

      const categoria = document.createElement('span');
      categoria.className = 'cat';
      categoria.textContent = t.category || '';

      const valor = document.createElement('span');
      valor.className = t.type === 'entrada'
        ? 'valor-entrada'
        : 'valor-saida';

      valor.textContent =
        `${t.type === 'entrada' ? '+' : '-'} R$ ${Number(t.amount).toFixed(2).replace('.', ',')}`;

      const botaoExcluir = document.createElement('button');
      botaoExcluir.className = 'btn-excluir';
      botaoExcluir.type = 'button';
      botaoExcluir.textContent = '🗑️';
      botaoExcluir.title = 'Excluir transação';

      botaoExcluir.addEventListener('click', () => excluir(id));

      li.append(descricao, categoria, valor, botaoExcluir);

      if (t.type === 'entrada') {
        listaEntradas.appendChild(li);
        totalEntradas += Number(t.amount);
      } else {
        listaSaidas.appendChild(li);
        totalSaidas += Number(t.amount);
      }
    });

    document.getElementById('total-entradas').innerText =
      `Total: R$ ${totalEntradas.toFixed(2).replace('.', ',')}`;

    document.getElementById('total-saidas').innerText =
      `Total: R$ ${totalSaidas.toFixed(2).replace('.', ',')}`;

  } catch (erro) {
    console.error(erro);
    alert('Erro ao carregar os dados.');
  }
}

// ADICIONAR TRANSAÇÃO
async function adicionarTransacao() {
  const descricao = document.getElementById('descricao').value;
  const valor = document.getElementById('valor').value;
  const tipo = document.getElementById('tipo').value;
  const token = localStorage.getItem('token');

  if (!descricao || !valor) {
    alert('Preencha descrição e valor!');
    return;
  }

  if (!Number.isFinite(Number(valor)) || Number(valor) <= 0) {
    alert('Informe um valor válido!');
    return;
  }

  try {
    const res = await fetch(API + '/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({
        type: tipo,
        description: descricao,
        amount: Number(valor),
        category: document.getElementById('categoria')?.value || 'Geral',
        date: document.getElementById('data')?.value ||
          new Date().toISOString().split('T')[0]
      })
    });

    if (res.ok) {
      document.getElementById('descricao').value = '';
      document.getElementById('valor').value = '';

      await carregarDados();
    } else {
      console.error(await res.text());
      alert('Erro ao adicionar: ' + res.status);
    }

  } catch (erro) {
    console.error(erro);
    alert('Erro de conexão com o servidor.');
  }
}

// EXCLUIR TRANSAÇÃO INDIVIDUAL
async function excluir(id) {
  if (id === undefined || id === null || id === '') {
    alert('ID da transação não encontrado!');
    return;
  }

  if (!confirm('Excluir essa transação?')) return;

  const token = localStorage.getItem('token');

  const url = API + '/transactions/' + encodeURIComponent(id);

  console.log('ID DA TRANSAÇÃO:', id);
  console.log('URL DE EXCLUSÃO:', url);

  try {
    const res = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Authorization': 'Bearer ' + token
      }
    });

    if (res.ok) {
      alert('Transação excluída com sucesso!');
      await carregarDados();
    } else {
      const mensagem = await res.text();

      console.error('STATUS:', res.status);
      console.error('RESPOSTA DA API:', mensagem);

      alert('Erro ao excluir transação: ' + res.status);
    }

  } catch (erro) {
    console.error(erro);
    alert('Erro de conexão com o servidor.');
  }
}

// LIMPAR TODAS AS TRANSAÇÕES
async function limparTudo() {
  if (!confirm('Tem certeza que quer apagar todas as entradas e saídas?')) {
    return;
  }

  const token = localStorage.getItem('token');

  try {
    const res = await fetch(API + '/transactions', {
      headers: {
        'Authorization': 'Bearer ' + token
      }
    });

    if (!res.ok) {
      throw new Error('Erro ao buscar transações: ' + res.status);
    }

    const transacoes = await res.json();

    let excluidas = 0;
    let falhas = 0;

    for (const t of transacoes) {
      const id = t.id ?? t._id;

      if (id === undefined || id === null || id === '') {
        falhas++;
        continue;
      }

      try {
        const resposta = await fetch(
          API + '/transactions/' + encodeURIComponent(id),
          {
            method: 'DELETE',
            headers: {
              'Authorization': 'Bearer ' + token
            }
          }
        );

        if (resposta.ok) {
          excluidas++;
        } else {
          falhas++;
          console.error('Erro ao excluir:', id, resposta.status);
          console.error(await resposta.text());
        }
      } catch (erro) {
        falhas++;
        console.error(erro);
      }
    }

    await carregarDados();

    if (falhas === 0) {
      alert('Todas as transações foram excluídas!');
    } else {
      alert(
        `${excluidas} transações excluídas. ${falhas} não puderam ser excluídas.`
      );
    }

  } catch (erro) {
    console.error(erro);
    alert('Erro ao limpar as transações.');
  }
}

// VERIFICAR SE JÁ ESTÁ LOGADO
if (localStorage.getItem('token')) {
  mostrarApp();
}