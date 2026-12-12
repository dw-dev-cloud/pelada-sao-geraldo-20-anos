// ========================================
// ☁️ STORAGE — Firestore + Cache Local
// PSG Pelada São Geraldo
// ========================================

const DB = window.db; // vem do firebase-init.js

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

// --- Coleções do Firestore ---
const COL = {
    atletas: 'atletas',
    notas: 'notas',
    sorteios: 'sorteios',
    inscricoes: 'inscricoes',
    partida: 'partida',   // doc 'atual'
    config: 'config'      // docs 'rodada' e 'admin'
};

// ========================================
// 🔄 SINCRONIZAÇÃO EM TEMPO REAL
// ========================================
let syncAtivo = false;

function iniciarSync() {
    if (syncAtivo || !DB) return;
    syncAtivo = true;

    // Atletas
    DB.collection(COL.atletas).onSnapshot(snap => {
        const arr = [];
        snap.forEach(d => arr.push(d.data()));
        cacheSet('psg-atletas', arr);
        notificar('atletas');
    });

    // Notas
    DB.collection(COL.notas).onSnapshot(snap => {
        const arr = [];
        snap.forEach(d => arr.push(d.data()));
        cacheSet('psg-notas', arr);
        notificar('notas');
    });

    // Sorteios
    DB.collection(COL.sorteios).onSnapshot(snap => {
        const arr = [];
        snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
        arr.sort((a, b) => (a.data || '').localeCompare(b.data || ''));
        cacheSet('psg-sorteios', arr);
        notificar('sorteios');
    });

    // Inscrições
    DB.collection(COL.inscricoes).onSnapshot(snap => {
        const arr = [];
        snap.forEach(d => arr.push(d.data()));
        cacheSet('psg-inscricoes', arr);
        notificar('inscricoes');
    });

    // Partida atual (doc único)
    DB.collection(COL.partida).doc('atual').onSnapshot(doc => {
        if (doc.exists) cacheSet('psg-partida', doc.data());
        else localStorage.removeItem('psg-partida');
        notificar('partida');
    });

    // Config rodada (doc único)
    DB.collection(COL.config).doc('rodada').onSnapshot(doc => {
        if (doc.exists) cacheSet('psg-rodada', doc.data());
        notificar('rodada');
    });

    // Config admin (doc único)
    DB.collection(COL.config).doc('admin').onSnapshot(doc => {
        if (doc.exists) cacheSet('psg-admin', doc.data());
        notificar('admin');
    });

    console.log('🔄 Sincronização em tempo real ATIVA');
}

function notificar(tipo) {
    window.dispatchEvent(new CustomEvent('psg-sync', { detail: tipo }));
}

// ========================================
// 👥 ATLETAS
// ========================================
function getAtletas() { return cacheGet('psg-atletas', []); }

function addAtleta(atleta) {
    const arr = getAtletas();
    const novo = { id: uid(), presencas: 0, gols: 0, assistencias: 0, pontos: 0, ...atleta };
    arr.push(novo);
    cacheSet('psg-atletas', arr);
    DB.collection(COL.atletas).doc(novo.id).set(novo);
    return novo;
}

function updateAtleta(id, dados) {
    const arr = getAtletas();
    const idx = arr.findIndex(a => a.id === id);
    if (idx === -1) return;
    arr[idx] = { ...arr[idx], ...dados };
    cacheSet('psg-atletas', arr);
    DB.collection(COL.atletas).doc(id).update(dados);
}

function deleteAtleta(id) {
    let arr = getAtletas();
    arr = arr.filter(a => a.id !== id);
    cacheSet('psg-atletas', arr);
    DB.collection(COL.atletas).doc(id).delete();
}

function getAtleta(id) {
    return getAtletas().find(a => a.id === id) || null;
}

// --- Estatísticas incrementais ---
function addPartida(id) {
    const arr = getAtletas();
    const a = arr.find(x => x.id === id);
    if (!a) return;
    a.presencas = (a.presencas || 0) + 1;
    cacheSet('psg-atletas', arr);
    DB.collection(COL.atletas).doc(id).update({ presencas: a.presencas });
}
function addGols(id, qtd = 1) {
    const arr = getAtletas();
    const a = arr.find(x => x.id === id);
    if (!a) return;
    a.gols = (a.gols || 0) + qtd;
    cacheSet('psg-atletas', arr);
    DB.collection(COL.atletas).doc(id).update({ gols: a.gols });
}
function addAssistencias(id, qtd = 1) {
    const arr = getAtletas();
    const a = arr.find(x => x.id === id);
    if (!a) return;
    a.assistencias = (a.assistencias || 0) + qtd;
    cacheSet('psg-atletas', arr);
    DB.collection(COL.atletas).doc(id).update({ assistencias: a.assistencias });
}
function reverterGol(id) {
    const arr = getAtletas();
    const a = arr.find(x => x.id === id);
    if (!a) return;
    a.gols = Math.max(0, (a.gols || 0) - 1);
    cacheSet('psg-atletas', arr);
    DB.collection(COL.atletas).doc(id).update({ gols: a.gols });
}

// ========================================
// 📝 NOTAS
// ========================================
function getNotas() { return cacheGet('psg-notas', []); }

function addNota(nota) {
    const arr = getNotas();
    const nova = { id: uid(), data: new Date().toISOString(), ...nota };
    arr.push(nova);
    cacheSet('psg-notas', arr);
    DB.collection(COL.notas).doc(nova.id).set(nova);
}

function getNotasPorAtleta(id) {
    return getNotas().filter(n => n.atletaId === id);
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
    DB.collection(COL.sorteios).doc(novo.id).set(novo);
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
    DB.collection(COL.inscricoes).doc(nova.id).set(nova);
}

function confirmarPagamento(id) {
    const arr = getInscricoes();
    const i = arr.find(x => x.id === id);
    if (i) { i.status = 'confirmado'; cacheSet('psg-inscricoes', arr); DB.collection(COL.inscricoes).doc(id).update({ status: 'confirmado' }); }
}
function rejeitarPagamento(id) {
    const arr = getInscricoes();
    const i = arr.find(x => x.id === id);
    if (i) { i.status = 'rejeitado'; cacheSet('psg-inscricoes', arr); DB.collection(COL.inscricoes).doc(id).update({ status: 'rejeitado' }); }
}

// ========================================
// ⚙️ RODADA / REGRAS
// ========================================
function getRodadaAtual() {
    return cacheGet('psg-rodada', {
        data: new Date().toLocaleDateString('pt-BR'),
        tipoFim: 'tempo', tempoMax: 10, golsVencer: 0, aberta: true
    });
}
function atualizarRegraRodada(tipoFim, tempoMax, golsVencer) {
    const r = getRodadaAtual();
    const novo = { ...r, tipoFim, tempoMax, golsVencer };
    cacheSet('psg-rodada', novo);
    DB.collection(COL.config).doc('rodada').set(novo);
}
function abrirRodada() {
    const r = getRodadaAtual();
    const novo = { ...r, aberta: true };
    cacheSet('psg-rodada', novo);
    DB.collection(COL.config).doc('rodada').set(novo);
}
function fecharRodada() {
    const r = getRodadaAtual();
    const novo = { ...r, aberta: false };
    cacheSet('psg-rodada', novo);
    DB.collection(COL.config).doc('rodada').set(novo);
}

// ========================================
// 🏟️ PARTIDA ATUAL
// ========================================
function getPartidaAtual() { return cacheGet('psg-partida', null); }
function salvarPartidaAtual(estado) {
    cacheSet('psg-partida', estado);
    DB.collection(COL.partida).doc('atual').set(estado);
}
function limparPartidaAtual() {
    localStorage.removeItem('psg-partida');
    DB.collection(COL.partida).doc('atual').delete().catch(() => {});
}

// ========================================
// 👑 ADMIN
// ========================================
function getAdmin() { return cacheGet('psg-admin', null); }
function setAdmin(admin) {
    cacheSet('psg-admin', admin);
    DB.collection(COL.config).doc('admin').set(admin);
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
// 🚀 BOOT — carrega cache e liga o sync
// ========================================
if (DB) {
    iniciarSync();
} else {
    console.warn('⚠️ Firestore não disponível. Usando só localStorage.');
}

// Expose global
window.Storage = {
    getAtletas, addAtleta, updateAtleta, deleteAtleta, getAtleta,
    addPartida, addGols, addAssistencias, reverterGol,
    getNotas, addNota, getNotasPorAtleta,
    getSorteios, salvarSorteio,
    getInscricoes, addInscricao, confirmarPagamento, rejeitarPagamento,
    getRodadaAtual, atualizarRegraRodada, abrirRodada, fecharRodada,
    getPartidaAtual, salvarPartidaAtual, limparPartidaAtual,
    getAdmin, setAdmin,
    getRanking
};