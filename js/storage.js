// ========================================
// ☁️ STORAGE — Firestore + Cache Local
// PSG Pelada São Geraldo — VERSÃO COMPLETA
// Compatível com admin.js + auth.js + partida.js
// ========================================

const DB = window.db;

// --- Helpers ---
function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function cacheGet(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
}
function cacheSet(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
}

// --- Coleções Firestore ---
const COL = {
    atletas: 'atletas',
    notas: 'notas',
    sorteios: 'sorteios',
    inscricoes: 'inscricoes',
    pagamentos: 'pagamentos',
    premios: 'premios',
    partida: 'partida',
    config: 'config',
    usuarios: 'usuarios'
};

// --- Constantes (TIPOS) ---
const TIPOS_PREMIO = {
    CRAQUE: '🌟 Craque da Rodada',
    ARTILHEIRO: '⚽ Artilheiro',
    ASSISTENTE: '🎯 Rei de Assistências',
    FENÔMENO: '🔥 Fenômeno',
    BATERIA: '🔋 Bateria (Mais Presenças)',
    PERSONALIZADO: '🏆 Personalizado'
};
const TIPOS_EVENTO = {
    GOL: '⚽ Gol',
    ASSISTENCIA: '🎯 Assistência',
    FALTA: '🟡 Falta',
    SUSPENSAO: '🔴 Suspensão',
    DESTAQUE: '⭐ Destaque',
    OUTRO: '📝 Outro'
};

// ========================================
// 🔄 SINCRONIZAÇÃO EM TEMPO REAL
// ========================================
let syncAtivo = false;
function iniciarSync() {
    if (syncAtivo || !DB) return;
    syncAtivo = true;

    const bind = (col, key, transform) => {
        DB.collection(col).onSnapshot(snap => {
            const arr = [];
            snap.forEach(d => arr.push(transform ? transform(d) : d.data()));
            cacheSet(key, arr);
            window.dispatchEvent(new CustomEvent('psg-sync', { detail: col }));
        });
    };

    bind(COL.atletas, 'psg-atletas');
    bind(COL.notas, 'psg-notas');
    bind(COL.sorteios, 'psg-sorteios', d => ({ id: d.id, ...d.data() }));
    bind(COL.inscricoes, 'psg-inscricoes');
    bind(COL.pagamentos, 'psg-pagamentos');
    bind(COL.premios, 'psg-premios');

    DB.collection(COL.partida).doc('atual').onSnapshot(doc => {
        if (doc.exists) cacheSet('psg-partida', doc.data());
        else localStorage.removeItem('psg-partida');
        window.dispatchEvent(new CustomEvent('psg-sync', { detail: 'partida' }));
    });
    DB.collection(COL.config).doc('rodada').onSnapshot(doc => {
        if (doc.exists) cacheSet('psg-rodada', doc.data());
        window.dispatchEvent(new CustomEvent('psg-sync', { detail: 'rodada' }));
    });
    DB.collection(COL.config).doc('admin').onSnapshot(doc => {
        if (doc.exists) cacheSet('psg-admin', doc.data());
        window.dispatchEvent(new CustomEvent('psg-sync', { detail: 'admin' }));
    });
    DB.collection(COL.config).doc('usuario').onSnapshot(doc => {
        if (doc.exists) cacheSet('psg-usuario-logado', doc.data());
        window.dispatchEvent(new CustomEvent('psg-sync', { detail: 'usuario' }));
    });

    console.log('🔄 Sincronização em tempo real ATIVA');
}

// ========================================
// 👤 USUÁRIO LOGADO — VERSÃO BLINDADA
// ========================================
function getUsuarioLogado() {
    // 1. Tenta localStorage direto (mais confiável)
    try {
        const raw = localStorage.getItem('psg-usuario-logado');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.nome) return parsed;
        }
    } catch (e) {
        console.warn('⚠️ Sessão corrompida, limpando...', e);
        localStorage.removeItem('psg-usuario-logado');
    }
    // 2. Fallback pro cache
    return cacheGet('psg-usuario-logado', null);
}

function setUsuarioLogado(u) {
    // Salva em DOIS lugares pra redundância
    localStorage.setItem('psg-usuario-logado', JSON.stringify(u));
    cacheSet('psg-usuario-logado', u);
    // Firestore como backup (não bloqueia se falhar)
    if (DB) {
        DB.collection(COL.config).doc('usuario').set(u).catch(e => 
            console.warn('⚠️ Firestore falhou ao salvar sessão:', e)
        );
    }
}

function logout() {
    localStorage.removeItem('psg-usuario-logado');
    if (DB) {
        DB.collection(COL.config).doc('usuario').delete().catch(() => {});
    }
}

// ========================================
// 👥 ATLETAS
// ========================================
function getAtletas() { return cacheGet('psg-atletas', []); }

function addAtleta(atleta) {
    const arr = getAtletas();
    const novo = {
        id: uid(),
        presencas: 0, gols: 0, assistencias: 0, pontos: 0,
        nivel: 0, partidas: 0,
        peso: 0, altura: 0, imc: 0,
        inscrito: false, pagamentoStatus: 'pendente',
        ...atleta
    };
    arr.push(novo);
    cacheSet('psg-atletas', arr);
    return novo;
}

function deleteAtleta(id) {
    const arr = getAtletas().filter(a => String(a.id) !== String(id));
    cacheSet('psg-atletas', arr);
    // também limpa as notas desse atleta
    const notas = getNotas().filter(n => String(n.atletaId) !== String(id));
    cacheSet('psg-notas', notas);
}

// Alias compatível com auth.js (com callback)
function salvarAtleta(atleta, callback) {
    try {
        const novo = addAtleta(atleta);
        if (callback) callback(true);
        return novo;
    } catch (e) {
        if (callback) callback(false, e.message);
    }
}

function updateAtleta(id, dados) {
    const arr = getAtletas();
    const idx = arr.findIndex(a => String(a.id) === String(id));
    if (idx === -1) return;
    arr[idx] = { ...arr[idx], ...dados };
    cacheSet('psg-atletas', arr);
    if (DB) DB.collection(COL.atletas).doc(String(id)).update(dados).catch(() => {});
}
// Alias
function atualizarAtleta(id, dados) { updateAtleta(id, dados); }

function deleteAtleta(id) {
    let arr = getAtletas().filter(a => String(a.id) !== String(id));
    cacheSet('psg-atletas', arr);
    if (DB) DB.collection(COL.atletas).doc(String(id)).delete().catch(() => {});
}
function getAtleta(id) { return getAtletas().find(a => String(a.id) === String(id)) || null; }

// Estatísticas
function addPartida(id) {
    const arr = getAtletas();
    const a = arr.find(x => String(x.id) === String(id));
    if (!a) return;
    a.partidas = (a.partidas || 0) + 1;
    a.presencas = (a.presencas || 0) + 1;
    cacheSet('psg-atletas', arr);
    if (DB) DB.collection(COL.atletas).doc(String(id)).update({ partidas: a.partidas, presencas: a.presencas });
}
function addGols(id, qtd = 1) {
    const arr = getAtletas();
    const a = arr.find(x => String(x.id) === String(id));
    if (!a) return;
    a.gols = (a.gols || 0) + qtd;
    cacheSet('psg-atletas', arr);
    if (DB) DB.collection(COL.atletas).doc(String(id)).update({ gols: a.gols });
}
function addAssistencias(id, qtd = 1) {
    const arr = getAtletas();
    const a = arr.find(x => String(x.id) === String(id));
    if (!a) return;
    a.assistencias = (a.assistencias || 0) + qtd;
    cacheSet('psg-atletas', arr);
    if (DB) DB.collection(COL.atletas).doc(String(id)).update({ assistencias: a.assistencias });
}
function reverterGol(id) {
    const arr = getAtletas();
    const a = arr.find(x => String(x.id) === String(id));
    if (!a) return;
    a.gols = Math.max(0, (a.gols || 0) - 1);
    cacheSet('psg-atletas', arr);
    if (DB) DB.collection(COL.atletas).doc(String(id)).update({ gols: a.gols });
}
function atualizarNivelAtleta(id, n) {
    updateAtleta(id, { nivel: n });
}

// ========================================
// 📝 NOTAS / EVENTOS
// ========================================
function getNotas() { return cacheGet('psg-notas', []); }
function addNota(nota) {
    const arr = getNotas();
    const nova = { id: uid(), data: new Date().toISOString(), ...nota };
    arr.push(nova);
    cacheSet('psg-notas', arr);
    if (DB) DB.collection(COL.notas).doc(nova.id).set(nova);
    return nova;
}
function getNotasDoAtleta(id) { return getNotas().filter(n => String(n.atletaId) === String(id)); }
function getNotasPorAtleta(id) { return getNotasDoAtleta(id); }
function removerNota(id) {
    let arr = getNotas().filter(n => String(n.id) !== String(id));
    cacheSet('psg-notas', arr);
    if (DB) DB.collection(COL.notas).doc(String(id)).delete().catch(() => {});
}

// ========================================
// 🎲 SORTEIOS
// ========================================
function getSorteios() { return cacheGet('psg-sorteios', []); }
function salvarSorteio(sorteio) {
    const arr = getSorteios();
    const novo = { id: uid(), data: new Date().toISOString(), ...sorteio };
    arr.push(novo);
    cacheSet('psg-sorteios', arr);
    if (DB) DB.collection(COL.sorteios).doc(novo.id).set(novo);
}

// ========================================
// 🪪 INSCRIÇÕES
// ========================================
function getInscricoes() { return cacheGet('psg-inscricoes', []); }
function addInscricao(insc) {
    const arr = getInscricoes();
    const nova = { id: uid(), status: 'pendente', data: new Date().toISOString(), ...insc };
    arr.push(nova);
    cacheSet('psg-inscricoes', arr);
    if (DB) DB.collection(COL.inscricoes).doc(nova.id).set(nova);
}
function confirmarPagamento(id) {
    const arr = getInscricoes();
    const i = arr.find(x => String(x.id) === String(id));
    if (i) { i.status = 'confirmado'; cacheSet('psg-inscricoes', arr); if (DB) DB.collection(COL.inscricoes).doc(String(id)).update({ status: 'confirmado' }); }
}
function rejeitarPagamento(id) {
    const arr = getInscricoes();
    const i = arr.find(x => String(x.id) === String(id));
    if (i) { i.status = 'rejeitado'; cacheSet('psg-inscricoes', arr); if (DB) DB.collection(COL.inscricoes).doc(String(id)).update({ status: 'rejeitado' }); }
}

// ========================================
// 💰 PAGAMENTOS (lista separada)
// ========================================
function getPagamentos() { return cacheGet('psg-pagamentos', []); }

// ========================================
// 🏆 PRÊMIOS
// ========================================
function getPremios() { return cacheGet('psg-premios', []); }
function addPremio(p) {
    const arr = getPremios();
    const novo = { id: uid(), data: new Date().toLocaleDateString('pt-BR'), ...p };
    arr.push(novo);
    cacheSet('psg-premios', arr);
    if (DB) DB.collection(COL.premios).doc(novo.id).set(novo);
}
function removerPremio(id) {
    let arr = getPremios().filter(p => String(p.id) !== String(id));
    cacheSet('psg-premios', arr);
    if (DB) DB.collection(COL.premios).doc(String(id)).delete().catch(() => {});
}
function getPremiosDoAtleta(id) { return getPremios().filter(p => String(p.atletaId) === String(id)); }

// ========================================
// ⚙️ RODADA / REGRAS
// ========================================
function getRodadaAtual() {
    return cacheGet('psg-rodada', {
        data: new Date().toLocaleDateString('pt-BR'),
        tipoFim: 'tempo', tempoMax: 10, golsVencer: 0,
        aberta: false, valor: 20, chavePix: ''
    });
}
function abrirRodada(data, tipoFim, tempoMax, golsVencer) {
    const novo = {
        data: data || new Date().toLocaleDateString('pt-BR'),
        tipoFim: tipoFim || 'tempo',
        tempoMax: tempoMax || 10,
        golsVencer: golsVencer || 0,
        aberta: true,
        valor: getRodadaAtual().valor || 20,
        chavePix: getRodadaAtual().chavePix || ''
    };
    cacheSet('psg-rodada', novo);
    if (DB) DB.collection(COL.config).doc('rodada').set(novo);
}
function fecharRodada() {
    const r = getRodadaAtual();
    const novo = { ...r, aberta: false };
    cacheSet('psg-rodada', novo);
    if (DB) DB.collection(COL.config).doc('rodada').set(novo);
    // Zera inscrições
    const atletas = getAtletas().map(a => ({ ...a, inscrito: false, pagamentoStatus: 'pendente' }));
    cacheSet('psg-atletas', atletas);
    if (DB) {
        atletas.forEach(a => DB.collection(COL.atletas).doc(String(a.id)).update({ inscrito: false, pagamentoStatus: 'pendente' }).catch(() => {}));
    }
}
function atualizarRegraRodada(tipoFim, tempoMax, golsVencer) {
    const r = getRodadaAtual();
    const novo = { ...r, tipoFim, tempoMax, golsVencer };
    cacheSet('psg-rodada', novo);
    if (DB) DB.collection(COL.config).doc('rodada').set(novo);
}

// ========================================
// 💳 PIX
// ========================================
function configurarPix(chave, valor) {
    const r = getRodadaAtual();
    const novo = { ...r, chavePix: chave, valor: valor };
    cacheSet('psg-rodada', novo);
    if (DB) DB.collection(COL.config).doc('rodada').set(novo);
}

// ========================================
// 🏟️ PARTIDA ATUAL
// ========================================
function getPartidaAtual() { return cacheGet('psg-partida', null); }
function salvarPartidaAtual(estado) {
    cacheSet('psg-partida', estado);
    if (DB) DB.collection(COL.partida).doc('atual').set(estado);
}
function limparPartidaAtual() {
    localStorage.removeItem('psg-partida');
    if (DB) DB.collection(COL.partida).doc('atual').delete().catch(() => {});
}

// ========================================
// 👑 ADMIN
// ========================================
function getAdmin() { return cacheGet('psg-admin', null); }
function setAdmin(admin) {
    cacheSet('psg-admin', admin);
    if (DB) DB.collection(COL.config).doc('admin').set(admin);
}

// ========================================
// 🏆 RANKING
// ========================================
function getRanking() {
    return getAtletas().map(a => ({
        ...a,
        pontos: (a.gols || 0) * 3 + (a.assistencias || 0) * 2 + (a.presencas || 0)
    })).sort((x, y) => y.pontos - x.pontos);
}

// ========================================
// 🚀 BOOT
// ========================================
if (DB) {
    iniciarSync();
} else {
    console.warn('⚠️ Firestore não disponível. Usando só localStorage.');
}

// Expose global — COBERTURA TOTAL
window.Storage = {
    // Usuário
    getUsuarioLogado, setUsuarioLogado, logout,
    // Atletas
    getAtletas, addAtleta, salvarAtleta, updateAtleta, atualizarAtleta,
    deleteAtleta, getAtleta, atualizarNivelAtleta,
    addPartida, addGols, addAssistencias, reverterGol,
    // Notas
    getNotas, addNota, getNotasDoAtleta, getNotasPorAtleta, removerNota,
    // Sorteios
    getSorteios, salvarSorteio,
    // Inscrições
    getInscricoes, addInscricao, confirmarPagamento, rejeitarPagamento,
    // Pagamentos
    getPagamentos,
    // Prêmios
    getPremios, addPremio, removerPremio, getPremiosDoAtleta,
    TIPOS_PREMIO, TIPOS_EVENTO,
    // Rodada
    getRodadaAtual, abrirRodada, fecharRodada, atualizarRegraRodada,
    // PIX
    configurarPix,
    // Partida
    getPartidaAtual, salvarPartidaAtual, limparPartidaAtual,
    // Admin
    getAdmin, setAdmin,
    // Ranking
    getRanking
};