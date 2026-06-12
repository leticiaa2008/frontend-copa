// Altere para a URL do seu backend hospedado (ex: https://seu-backend.vercel.app ou render, etc)
const API_URL = 'https://backend-copa.vercel.app/api'; 

let usuarioLogado = JSON.parse(localStorage.getItem('user_session')) || null;
let tokenLogado = localStorage.getItem('user_token') || null;
let isLoginMode = true;

// Inicialização do App
document.addEventListener('DOMContentLoaded', () => {
    configurarNavegacao();
    configurarFormAutenticacao();
    configurarSistemaDeTrocas();
    verificarSessao();
});

// Controle de Telas (Views)
function alterarTela(nomeTela) {
    const views = ['viewAuth', 'viewAlbum', 'viewTrocas'];
    views.forEach(v => document.getElementById(v).classList.remove('active-view'));
    
    document.getElementById(nomeTela).classList.add('active-view');
    
    // Atualiza estado visual da navbar inferior
    if (nomeTela === 'viewAlbum') {
        atualizarEstiloNav('navBtnAlbum', 'navBtnTrocas');
        carregarDadosDoAlbum();
    } else if (nomeTela === 'viewTrocas') {
        atualizarEstiloNav('navBtnTrocas', 'navBtnAlbum');
        carregarMercadoDeTrocas();
    }
}

function atualizarEstiloNav(activeId, inactiveId) {
    document.getElementById(activeId).className = "flex flex-col items-center gap-1 text-yellow-400 font-bold text-xs transition";
    document.getElementById(inactiveId).className = "flex flex-col items-center gap-1 text-slate-400 hover:text-slate-200 text-xs transition";
}

function verificarSessao() {
    if (tokenLogado && usuarioLogado) {
        document.getElementById('mainHeader').classList.remove('hidden');
        document.getElementById('bottomNav').classList.remove('hidden');
        document.getElementById('headerUserName').innerText = `Olá, ${usuarioLogado.nome}`;
        alterarTela('viewAlbum');
    } else {
        document.getElementById('mainHeader').classList.add('hidden');
        document.getElementById('bottomNav').classList.add('hidden');
        alterarTela('viewAuth');
    }
}

function configurarNavegacao() {
    document.getElementById('navBtnAlbum').addEventListener('click', () => alterarTela('viewAlbum'));
    document.getElementById('navBtnTrocas').addEventListener('click', () => alterarTela('viewTrocas'));
    
    document.getElementById('btnLogout').addEventListener('click', () => {
        localStorage.clear();
        usuarioLogado = null;
        tokenLogado = null;
        verificarSessao();
    });

    document.getElementById('btnToggleAuth').addEventListener('click', () => {
        isLoginMode = !isLoginMode;
        document.getElementById('authTitle').innerText = isLoginMode ? 'Entrar no Álbum' : 'Criar Nova Conta';
        document.getElementById('authSubtitle').innerText = isLoginMode ? 'Insira suas credenciais para acessar suas figurinhas' : 'Cadastre-se na tabela customizada do Supabase';
        document.getElementById('groupNome').style.display = isLoginMode ? 'none' : 'block';
        document.getElementById('btnAuthSubmit').innerText = isLoginMode ? 'ENTRAR' : 'CADASTRAR';
        document.getElementById('btnToggleAuth').innerText = isLoginMode ? 'Não tem conta? Cadastre-se aqui' : 'Já tem conta? Faça Login';
    });
}

// --- INTEGRAÇÃO COM BACKEND: AUTENTICAÇÃO ---
function configurarFormAutenticacao() {
    document.getElementById('authForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('authEmail').value;
        const senha = document.getElementById('authSenha').value;
        const nome = document.getElementById('authNome').value;

        const rota = isLoginMode ? '/auth/login' : '/auth/registrar';
        const corpoRequisicao = isLoginMode ? { email, senha } : { nome, email, senha };

        try {
            const res = await fetch(`${API_URL}${rota}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(corpoRequisicao)
            });

            const dados = await res.json();

            if (!res.ok) throw new Error(dados.error || 'Erro na requisição');

            if (isLoginMode) {
                localStorage.setItem('user_token', dados.token);
                localStorage.setItem('user_session', JSON.stringify(dados.usuario));
                tokenLogado = dados.token;
                usuarioLogado = dados.usuario;
                alert('Bem-vindo à Copa 2026!');
                verificarSessao();
            } else {
                alert('Cadastro efetuado com sucesso na tabela! Faça login agora.');
                isLoginMode = true;
                document.getElementById('btnToggleAuth').click();
            }
        } catch (err) {
            alert(err.message);
        }
    });
}

// --- INTEGRAÇÃO COM BACKEND: ÁLBUM E FIGURINHAS ---
async function carregarDadosDoAlbum() {
    try {
        // Buscar todos os produtos disponíveis
        const resProdutos = await fetch(`${API_URL}/produtos`, {
            headers: { 'Authorization': `Bearer ${tokenLogado}` }
        });
        const todosOsProdutos = await resProdutos.json();

        // Buscar meu inventário
        const resMeuAlbum = await fetch(`${API_URL}/meu-album`, {
            headers: { 'Authorization': `Bearer ${tokenLogado}` }
        });
        const meuInventario = await resMeuAlbum.json();

        // Mapear quantidades que eu tenho de cada produto
        const mapaInventario = {};
        meuInventario.forEach(item => {
            if(item.produtos) {
                mapaInventario[item.produtos.id] = item.quantidade;
            }
        });

        renderizarGridAlbum(todosOsProdutos, mapaInventario);
        atualizarEstatisticas(todosOsProdutos.length, Object.keys(mapaInventario).length);
        atualizarSelectsDeTroca(todosOsProdutos, meuInventario);

    } catch (err) {
        console.error('Erro ao buscar dados do álbum:', err);
    }
}

function renderizarGridAlbum(produtos, mapaInventario) {
    const grid = document.getElementById('albumGrid');
    grid.innerHTML = '';

    produtos.forEach(p => {
        const qtd = mapaInventario[p.id] || 0;
        const possui = qtd > 0;

        const card = document.createElement('div');
        card.className = `p-3 rounded-xl border flex flex-col items-center justify-between transition relative ${
            possui ? 'bg-slate-800 border-yellow-500/50' : 'bg-slate-800/40 border-slate-700 opacity-40'
        }`;

        card.innerHTML = `
            ${qtd > 1 ? `<span class="absolute top-2 right-2 bg-yellow-500 text-slate-950 font-black text-xs px-2 py-0.5 rounded-full shadow">+${qtd - 1}</span>` : ''}
            <div class="text-center">
                <span class="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">${p.categorias?.nome || 'Copa'}</span>
                <span class="text-xs text-yellow-500 font-mono font-bold">Nº ${p.numero_figurinha || p.id}</span>
            </div>
            <div class="w-16 h-16 my-2 bg-slate-900 rounded-full flex items-center justify-center text-xl border border-slate-700">
                👤
            </div>
            <div class="text-center">
                <h4 class="text-sm font-bold truncate max-w-[140px] text-slate-200">${p.nome}</h4>
                <p class="text-[11px] text-slate-400">${p.posicao}</p>
            </div>
        `;
        grid.appendChild(card);
    });
}

function atualizarEstatisticas(total, totalPossui) {
    const porcentagem = total > 0 ? (totalPossui / total) * 100 : 0;
    document.getElementById('albumProgressBar').style.width = `${porcentagem}%`;
    document.getElementById('albumStatsText').innerText = `${totalPossui} / ${total} Figurinhas`;
}

// Botão de simular ganho de figurinha (Pacotinho)
document.getElementById('btnAbrirPacotinho').addEventListener('click', async () => {
    try {
        // Busca a lista total de IDs de produtos para simular um ganho aleatório
        const res = await fetch(`${API_URL}/produtos`, { headers: { 'Authorization': `Bearer ${tokenLogado}` } });
        const produtos = await res.json();
        
        if (produtos.length === 0) return alert('Nenhum produto cadastrado no banco ainda.');
        
        const produtoAleatorio = produtos[Math.floor(Math.random() * produtos.length)];

        const resAdd = await fetch(`${API_URL}/meu-album/adicionar`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenLogado}`
            },
            body: JSON.stringify({ produtoId: produtoAleatorio.id })
        });

        const dadosAdd = await resAdd.json();
        alert(dadosAdd.message + ` (${produtoAleatorio.nome})`);
        carregarDadosDoAlbum();
    } catch (err) {
        alert('Erro ao sortear produto');
    }
});

// --- INTEGRAÇÃO COM BACKEND: SISTEMA DE TROCAS ---
function configurarSistemaDeTrocas() {
    const modal = document.getElementById('modalTroca');
    document.getElementById('btnAbrirModalTroca').addEventListener('click', () => modal.classList.remove('hidden'));
    document.getElementById('btnFecharModalTroca').addEventListener('click', () => modal.classList.add('hidden'));

    document.getElementById('formProporTroca').addEventListener('submit', async (e) => {
        e.preventDefault();
        const produtoOferecidoId = document.getElementById('selectOferecida').value;
        const produtoDesejadoId = document.getElementById('selectDesejada').value;

        try {
            const res = await fetch(`${API_URL}/trocas/propor`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${tokenLogado}`
                },
                body: JSON.stringify({ produtoOferecidoId, produtoDesejadoId })
            });

            const dados = await res.json();
            if(!res.ok) throw new Error(dados.error);

            alert('Proposta enviada ao mercado de trocas!');
            modal.classList.add('hidden');
            carregarMercadoDeTrocas();
            carregarDadosDoAlbum();
        } catch(err) {
            alert(err.message);
        }
    });
}

async function carregarMercadoDeTrocas() {
    try {
        const res = await fetch(`${API_URL}/trocas/mercado`, {
            headers: { 'Authorization': `Bearer ${tokenLogado}` }
        });
        const trocas = await res.json();
        renderizarMercadoDeTrocas(trocas);
    } catch (err) {
        console.error(err);
    }
}

function renderizarMercadoDeTrocas(trocas) {
    const lista = document.getElementById('listaTrocas');
    lista.innerHTML = '';

    if(trocas.length === 0) {
        lista.innerHTML = `<p class="text-center text-sm text-slate-500 py-6">Nenhuma proposta ativa no momento.</p>`;
        return;
    }

    trocas.forEach(t => {
        const card = document.createElement('div');
        card.className = "bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col justify-between gap-3";
        card.innerHTML = `
            <div class="flex justify-between items-center text-xs text-slate-400">
                <span>Colecionador: <strong class="text-slate-200">${t.usuarios?.nome || 'Anônimo'}</strong></span>
                <span class="bg-yellow-500/20 text-yellow-400 font-bold px-2 py-0.5 rounded-full">${t.status}</span>
            </div>
            <div class="grid grid-cols-3 items-center text-center bg-slate-900 p-2 rounded-lg">
                <div>
                    <p class="text-[10px] text-green-400 font-bold uppercase">Oferece</p>
                    <p class="text-sm font-bold truncate text-slate-100">${t.oferecido?.nome}</p>
                </div>
                <div class="text-slate-500"><i class="fa-solid fa-right-left"></i></div>
                <div>
                    <p class="text-[10px] text-red-400 font-bold uppercase">Procura</p>
                    <p class="text-sm font-bold truncate text-slate-100">${t.desejado?.nome}</p>
                </div>
            </div>
        `;
        lista.appendChild(card);
    });
}

function atualizarSelectsDeTroca(todosOsProdutos, meuInventario) {
    const selectOferecida = document.getElementById('selectOferecida');
    const selectDesejada = document.getElementById('selectDesejada');

    selectOferecida.innerHTML = '<option value="">Selecione uma repetida...</option>';
    selectDesejada.innerHTML = '<option value="">Selecione quem você quer...</option>';

    // Apenas produtos com quantidade > 1 podem ser oferecidos
    meuInventario.forEach(item => {
        if (item.quantidade > 1 && item.produtos) {
            selectOferecida.innerHTML += `<option value="${item.produtos.id}">${item.produtos.nome} (Possui ${item.quantidade - 1} repetidas)</option>`;
        }
    });

    // Qualquer produto do catálogo oficial pode ser desejado
    todosOsProdutos.forEach(p => {
        selectDesejada.innerHTML += `<option value="${p.id}">${p.nome} (${p.categorias?.nome || 'Time'})</option>`;
    });
}