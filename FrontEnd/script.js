const API = 'https://api-financeiro-production-d02a1562.up.railway.app'

function mostrarCadastro() {
  document.getElementById('login-box').style.display = 'none';
  document.getElementById('cadastro-box').style.display = 'block';
}

function mostrarLogin() {
  document.getElementById('cadastro-box').style.display = 'none';
  document.getElementById('login-box').style.display = 'block';
}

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
    headers: { 'Content-Type': 'application/json' },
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

async function login() {
  const email = document.getElementById('email').value;
  const senha = document.getElementById('senha').value;

  const res = await fetch(API + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

function sair() {
  localStorage.removeItem('token');
  localStorage.removeItem('nome');
  document.getElementById('app-box').style.display = 'none';
  document.getElementById('login-box').style.display = 'block';
}

function mostrarApp() {
  document.getElementById('nome-usuario').textContent = localStorage.getItem('nome') || '';
  document.getElementById('login-box').style.display = 'none';
  document.getElementById('cadastro-box').style.display = 'none';
  document.getElementById('app-box').style.display = 'block';
  document.getElementById('nome-usuario').innerText = localStorage.getItem('nome');
  carregarDados();
}

async function carregarDados() {
  const token = localStorage.getItem('token');

  const restransactions = await fetch(API + '/transactions', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  const transactions = await restransactions.json();
  console.log('TRANSAÇÕES:', transactions);

  const resResumo = await fetch(API + '/transactions/resumo', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  const resumo = await resResumo.json();
  console.log('RESUMO:', resumo);
  document.getElementById('total-entradas').innerText = 'R$ ' + Number(resumo.entradas || 0).toFixed(2).replace('.', ',');
  document.getElementById('total-saidas').innerText = 'R$ ' + Number(resumo.saidas || 0).toFixed(2).replace('.', ',');
  document.getElementById('saldo').innerText = 'R$ ' + Number(resumo.saldo || 0).toFixed(2).replace('.', ',');

  const listaEntradas = document.getElementById('lista-entradas');
const listaSaidas = document.getElementById('lista-saidas');
listaEntradas.innerHTML = '';
listaSaidas.innerHTML = '';

let totalEntradas = 0;
let totalSaidas = 0;

transactions.forEach(t => {
  const li = document.createElement('li');
  li.innerHTML = `
    <span class="desc">${t.description}</span>
    <span class="cat">${t.category || ''}</span>
    <span class="${t.type === 'entrada' ? 'valor-entrada' : 'valor-saida'}">${t.type === 'entrada' ? '+' : '-'} R$ ${Number(t.amount).toFixed(2).replace('.', ',')}</span>
    <button class="btn-excluir" onclick="excluirTransacao('${t.id}')">🗑️</button>
  `;
  if (t.type === 'entrada') {
    listaEntradas.appendChild(li);
    totalEntradas += Number(t.amount);
  } else {
    listaSaidas.appendChild(li);
    totalSaidas += Number(t.amount);
  }
});

document.getElementById('total-entradas').innerText = `Total: R$ ${totalEntradas.toFixed(2).replace('.', ',')}`;
document.getElementById('total-saidas').innerText = `Total: R$ ${totalSaidas.toFixed(2).replace('.', ',')}`;
}

async function adicionarTransacao() {
  const descricao = document.getElementById('descricao').value;
  const valor = document.getElementById('valor').value;
  const tipo = document.getElementById('tipo').value;
  const token = localStorage.getItem('token');

  if (!descricao || !valor) {
    alert('Preencha descrição e valor!');
    return;
  }

  const res = await fetch(API + '/transactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: JSON.stringify({
  type: document.getElementById('tipo').value, 
  description: document.getElementById('descricao').value,
  amount: Number(document.getElementById('valor').value),
  category: document.getElementById('categoria')?.value || 'Geral',
date: document.getElementById('data')?.value || new Date().toISOString().split('T')[0]
})
  });

  if (res.ok) {
    document.getElementById('descricao').value = '';
    document.getElementById('valor').value = '';
    carregarDados();
  } else {
    alert('Erro ao adicionar');
  }
}

async function excluir(id) {
  if (!confirm('Excluir essa transação?')) return;
  const token = localStorage.getItem('token');

  await fetch(API + '/transactions/' + id, {
    method: 'DELETE',
    headers: { 'Authorization': 'Bearer ' + token }
  });

  carregarDados();
}

// Se já estiver logado, mostra o app direto
if (localStorage.getItem('token')) {
  mostrarApp();
}
async function limparTudo() {
  if (!confirm("Tem certeza que quer apagar todas as entradas e saídas?")) return;

  const token = localStorage.getItem('token');

  // 1. Busca todas as transações que estão no servidor
  const res = await fetch(API + '/transactions', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  const transacoes = await res.json();

  // 2. Apaga uma por uma lá no servidor
  for (const t of transacoes) {
    await fetch(API + '/transactions/' + t.id, {
      method: 'DELETE',
      headers: { 'Authorization': 'Bearer ' + token }
    });
  }

  // 3. Recarrega já limpo, SEM deslogar
  carregarDados();
}