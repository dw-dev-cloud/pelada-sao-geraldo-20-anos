// ========================================
// 🎮 PARTIDA — Modo Pelada Contínuo
// ========================================

let timerInterval = null;
let segundos = 0;
let placarA = 0;
let placarB = 0;
let casa = null;
let desafiante = null;
let fila = [];
let ultimoGol = null; // {jogador, lado}
let acrescimoAtivo = false;
let partidaEncerrada = false;

// Estado de pênaltis
let pen = { ativo: false, golsA: 0, golsB: 0, cobA: 0, cobB: 0, vez: 'A', fase: 'normal', morteSubita: false };

document.addEventListener('DOMContentLoaded', () => {
    carregarOuIniciarPartida();
    carregarRegra();
    atualizarPlacarUI();
    atualizarTimerUI();
    atualizarInfoFila();

    document.getElementById('btnIniciarTimer').addEventListener('click', iniciarTimer);
    document.getElementById('btnPausarTimer').addEventListener('click', pausarTimer);
    document.getElementById('btnZerarTimer').addEventListener('click', zerarTimer);

    document.getElementById('regraTipoFim').addEventListener('change', (e) => {
        document.getElementById('campoGolsRegra').style.display = e.target.value === 'gols' ? 'block' : 'none';
    });
});

// === INICIALIZAÇÃO ===
function carregarOuIniciarPartida() {
    let estado = Storage.getPartidaAtual();

    if (estado && estado.casa && estado.desafiante) {
        casa = estado.casa;
        desafiante = estado.desafiante;
        fila = estado.fila || [];
        segundos = estado.segundos || 0;
        placarA = estado.placarA || 0;
        placarB = estado.placarB || 0;
        reconstruirJogadores();
    } else {
        const sorteios = Storage.getSorteios();
        if (sorteios.length === 0) {
            alert('⚠️ Nenhum sorteio realizado!');
            window.location.href = 'admin.html';
            return;
        }
        const equipes = sorteios[sorteios.length - 1].equipes;
        if (equipes.length < 2) {
            alert('⚠️ Sorteio com menos de 2 times.');
            window.location.href = 'admin.html';
            return;
        }
        casa = { nome: equipes[0].nome, ids: equipes[0].jogadores.map(j => j.id) };
        desafiante = { nome: equipes[1].nome, ids: equipes[1].jogadores.map(j => j.id) };
        fila = equipes.slice(2).map(eq => ({ nome: eq.nome, ids: eq.jogadores.map(j => j.id) }));
        reconstruirJogadores();
        salvarEstado();
    }

    document.getElementById('nomeTimeA').textContent = casa.nome + ' (CASA)';
    document.getElementById('nomeTimeB').textContent = desafiante.nome + ' (DESAFIANTE)';
}

function reconstruirJogadores() {
    const todos = Storage.getAtletas();
    casa.jogadores = todos.filter(a => casa.ids.includes(a.id));
    desafiante.jogadores = todos.filter(a => desafiante.ids.includes(a.id));
    fila.forEach(t => { t.jogadores = todos.filter(a => t.ids.includes(a.id)); });
}

function salvarEstado() {
    Storage.salvarPartidaAtual({
        casa: { nome: casa.nome, ids: casa.ids },
        desafiante: { nome: desafiante.nome, ids: desafiante.ids },
        fila: fila.map(t => ({ nome: t.nome, ids: t.ids })),
        segundos, placarA, placarB
    });
}

// === REGRAS ===
function carregarRegra() {
    const r = Storage.getRodadaAtual();
    let texto = `⏱️ Máximo ${r.tempoMax || 10} min`;
    if (r.tipoFim === 'gols' && r.golsVencer > 0) texto += ` | ⚽ Primeiro a ${r.golsVencer} gols`;
    document.getElementById('textoRegra').textContent = texto;
    document.getElementById('regraTipoFim').value = r.tipoFim || 'tempo';
    document.getElementById('regraTempoMax').value = r.tempoMax || 10;
    document.getElementById('regraGolsVencer').value = r.golsVencer || 5;
    document.getElementById('campoGolsRegra').style.display = (r.tipoFim === 'gols') ? 'block' : 'none';
}

function abrirModalRegra() { document.getElementById('modalRegra').classList.add('ativo'); }
function fecharModalRegra() { document.getElementById('modalRegra').classList.remove('ativo'); }

function salvarRegra() {
    const tipo = document.getElementById('regraTipoFim').value;
    const tempoMax = parseInt(document.getElementById('regraTempoMax').value) || 10;
    const golsVencer = parseInt(document.getElementById('regraGolsVencer').value) || 0;
    if (tempoMax < 1) { alert('⚠️ Tempo mínimo: 1 minuto!'); return; }
    Storage.atualizarRegraRodada(tipo, tempoMax, golsVencer);
    carregarRegra();
    fecharModalRegra();
    alert('✅ Regra atualizada!');
}

// === CRONÔMETRO ===
function iniciarTimer() {
    if (timerInterval || partidaEncerrada) return;
    timerInterval = setInterval(() => {
        segundos++;
        atualizarTimerUI();
        salvarEstado();
        verificarFim();
    }, 1000);
}

function pausarTimer() { clearInterval(timerInterval); timerInterval = null; }

function zerarTimer() {
    if (!confirm('⚠️ Zerar o cronômetro?')) return;
    pausarTimer();
    segundos = 0;
    atualizarTimerUI();
    salvarEstado();
}

function atualizarTimerUI() {
    const min = Math.floor(segundos / 60).toString().padStart(2, '0');
    const sec = (segundos % 60).toString().padStart(2, '0');
    document.getElementById('cronometroDisplay').textContent = `${min}:${sec}`;
}

// === VERIFICAÇÃO DE FIM ===
function verificarFim() {
    if (partidaEncerrada) return;
    const r = Storage.getRodadaAtual();

    if (r.tipoFim === 'gols' && r.golsVencer > 0) {
        if (placarA >= r.golsVencer || placarB >= r.golsVencer) {
            mostrarOverlayFim();
            return;
        }
    }
    if (segundos >= (r.tempoMax || 10) * 60) {
        mostrarOverlayFim();
    }
}

function mostrarOverlayFim() {
    pausarTimer();
    partidaEncerrada = true;
    const empate = placarA === placarB;
    let texto;
    if (empate) texto = `🤝 EMPATE! ${casa.nome} ${placarA} x ${placarB} ${desafiante.nome}`;
    else {
        const vencedor = placarA > placarB ? casa.nome : desafiante.nome;
        texto = `🏆 ${vencedor} venceu por ${placarA} x ${placarB}!`;
    }
    document.getElementById('textoFim').textContent = texto;
    document.getElementById('btnAcrescimo').style.display = empate ? 'block' : 'none';
    document.getElementById('btnPenaltis').style.display = empate ? 'block' : 'none';
    document.getElementById('overlayFim').classList.add('ativo');
}

// === FIM / GOL ANULADO ===
function encerrarPartida() {
    document.getElementById('overlayFim').classList.remove('ativo');
    const empate = placarA === placarB;
    let vencedor, perdedor;

    if (empate) {
        fila.push(casa);
        fila.push(desafiante);
    } else {
        vencedor = placarA > placarB ? casa : desafiante;
        perdedor = placarA > placarB ? desafiante : casa;
        perdedor.ids.forEach(id => Storage.addPartida(id));
        fila.push(perdedor);
    }

    if (fila.length < 2) {
        alert('🏁 Torneio encerrado!');
        Storage.limparPartidaAtual();
        window.location.href = 'admin.html';
        return;
    }

    if (empate) {
        casa = fila.shift();
        desafiante = fila.shift();
    } else {
        casa = vencedor;
        desafiante = fila.shift();
    }

    placarA = 0; placarB = 0; segundos = 0;
    partidaEncerrada = false;
    ultimoGol = null;
    document.getElementById('nomeTimeA').textContent = casa.nome + ' (CASA)';
    document.getElementById('nomeTimeB').textContent = desafiante.nome + ' (DESAFIANTE)';
    atualizarPlacarUI();
    atualizarTimerUI();
    atualizarInfoFila();
    salvarEstado();
    alert(`🎮 Próxima: ${casa.nome} vs ${desafiante.nome}`);
}

function anularUltimoGol() {
    if (!ultimoGol) {
        alert('⚠️ Nenhum gol para anular!');
        return;
    }
    if (lado === 'A') placarA = Math.max(0, placarA - 1);
    else placarB = Math.max(0, placarB - 1);
    
    Storage.reverterGol(ultimoGol.jogador.id);
    
    const nomeJogador = ultimoGol.jogador.nome;
    ultimoGol = null;
    atualizarPlacarUI();
    
    document.getElementById('overlayFim').classList.remove('ativo');
    partidaEncerrada = false;
    
    alert(`❌ Gol de ${nomeJogador} anulado!`);
    iniciarTimer();
    salvarEstado();
}

// === PLACAR ===
function atualizarPlacarUI() {
    document.getElementById('golsTimeA').textContent = placarA;
    document.getElementById('golsTimeB').textContent = placarB;
}

function atualizarInfoFila() {
    const el = document.getElementById('infoFila');
    if (!el) return;
    el.textContent = fila.length > 0
        ? `🪑 Na fila: ${fila.map(t => t.nome).join(' | ')}`
        : '🪑 Fila vazia (última partida)';
}

// === GOL ===
function abrirModalGol(lado) {
    if (partidaEncerrada) return;
    const time = lado === 'A' ? casa : desafiante;
    montarModal(time.jogadores, `⚽ Gol do ${time.nome} - Quem marcou?`, (jogador) => confirmarGol(jogador, lado));
}

function confirmarGol(jogador, lado) {
    fecharModalJogador();
    if (lado === 'A') placarA++; else placarB++;
    atualizarPlacarUI();

    const r = Storage.getRodadaAtual();
    Storage.addNota({
        atletaId: jogador.id,
        atletaNome: jogador.nome,
        tipo: 'GOL',
        descricao: `Gol aos ${document.getElementById('cronometroDisplay').textContent}`,
        quantidade: 1,
        rodada: r.data || 'Amistoso'
    });
    Storage.addGols(jogador.id, 1);
    ultimoGol = { jogador, lado };
    salvarEstado();

    // Verifica fim SEMPRE
    verificarFim();
    if (partidaEncerrada) return;

    // Pergunta assistência (funciona tanto no tempo normal quanto no acréscimo/gol de ouro)
    setTimeout(() => {
        const teveAssist = confirm(`⚽ Gol de ${jogador.nome}!\nTeve assistência? (OK = Sim, Cancelar = Não)`);
        if (teveAssist) abrirModalAssistencia(jogador, lado);
    }, 200);
}

function abrirModalAssistencia(marcador, lado) {
    // Mostra APENAS jogadores do time do marcador
    const time = lado === 'A' ? casa : desafiante;
    const jogadoresDoTime = time.jogadores.filter(j => j.id !== marcador.id);
    
    montarModal(jogadoresDoTime, `🎯 Quem deu a assistência para ${marcador.nome}?`, (jogador) => confirmarAssistencia(jogador, marcador), true);
}

function confirmarAssistencia(jogador, marcador) {
    fecharModalJogador();
    const r = Storage.getRodadaAtual();
    Storage.addNota({
        atletaId: jogador.id,
        atletaNome: jogador.nome,
        tipo: 'ASSISTENCIA',
        descricao: `Assistência para gol de ${marcador.nome}`,
        quantidade: 1,
        rodada: r.data || 'Amistoso'
    });
    Storage.addAssistencias(jogador.id, 1);
    salvarEstado();
}

// === FALTA 2 MIN (COM NOMES REAIS DAS EQUIPES) ===
function abrirModalFalta() {
    if (partidaEncerrada) return;
    // Usa confirm com os nomes reais das equipes
    const lado = confirm(`Qual time cometeu a falta?\n\nOK = ${casa.nome} (CASA)\nCancelar = ${desafiante.nome} (DESAFIANTE)`) ? 'A' : 'B';
    const time = lado === 'A' ? casa : desafiante;
    montarModal(time.jogadores, `⏱️ 2 Min Fora - ${time.nome}`, (jogador) => confirmarFalta(jogador));
}

function confirmarFalta(jogador) {
    fecharModalJogador();
    const r = Storage.getRodadaAtual();
    Storage.addNota({
        atletaId: jogador.id,
        atletaNome: jogador.nome,
        tipo: 'FALTA_2MIN',
        descricao: `2 minutos fora aos ${document.getElementById('cronometroDisplay').textContent}`,
        quantidade: 1,
        rodada: r.data || 'Amistoso'
    });
    Storage.addPartida(jogador.id);
    alert(`⏱️ ${jogador.nome} está 2 minutos fora!`);
    salvarEstado();
}

// === MODAL GENÉRICO ===
function montarModal(jogadores, titulo, callback, temPular = false) {
    const lista = document.getElementById('listaJogadoresModal');
    document.getElementById('tituloModalJogador').textContent = titulo;
    lista.innerHTML = '';
    if (temPular) {
        const pular = document.createElement('button');
        pular.className = 'btn-jogador-modal';
        pular.style.background = '#f44336';
        pular.style.color = '#fff';
        pular.textContent = '❌ Sem assistência';
        pular.onclick = fecharModalJogador;
        lista.appendChild(pular);
    }
    jogadores.forEach(j => {
        const btn = document.createElement('button');
        btn.className = 'btn-jogador-modal';
        btn.textContent = `${j.nome} (${j.posicao})`;
        btn.onclick = () => callback(j);
        lista.appendChild(btn);
    });
    document.getElementById('modalJogador').classList.add('ativo');
}

function fecharModalJogador() { document.getElementById('modalJogador').classList.remove('ativo'); }

// === ACRÉSCIMOS (pergunta minutos) ===
function pedirAcrescimos() {
    const minutos = prompt('⏱️ Quantos minutos de acréscimo?', '5');
    if (!minutos || parseInt(minutos) <= 0) return;
    
    const min = parseInt(minutos);
    document.getElementById('overlayFim').classList.remove('ativo');
    partidaEncerrada = false;
    acrescimoAtivo = true;
    segundos = 0; // zera cronômetro
    atualizarTimerUI();
    document.getElementById('cronometroDisplay').classList.add('acrescimo');
    
    alert(`⏱️ ${min} minutos de acréscimo! Gol de ouro: primeiro a marcar vence.`);
    iniciarTimer();
    
    // Monitora fim dos acréscimos
    const maxSeg = min * 60;
    const checkAcrescimo = setInterval(() => {
        if (segundos >= maxSeg) {
            clearInterval(checkAcrescimo);
            pausarTimer();
            acrescimoAtivo = false;
            document.getElementById('cronometroDisplay').classList.remove('acrescimo');
            alert('⏱️ Fim dos acréscimos!');
            verificarFim();
        }
    }, 1000);
}

// === PÊNALTI ===
function iniciarPenaltis() {
    document.getElementById('overlayFim').classList.remove('ativo');
    pen = { ativo: true, golsA: 0, golsB: 0, cobA: 0, cobB: 0, vez: 'A', fase: 'normal', morteSubita: false };
    
    document.getElementById('penNomeA').textContent = casa.nome;
    document.getElementById('penNomeB').textContent = desafiante.nome;
    atualizarPenaltisUI();
    document.getElementById('modalPenaltis').classList.add('ativo');
}

function atualizarPenaltisUI() {
    document.getElementById('penGolsA').textContent = pen.golsA;
    document.getElementById('penGolsB').textContent = pen.golsB;
    document.getElementById('penCobA').textContent = `${pen.cobA} cobranças`;
    document.getElementById('penCobB').textContent = `${pen.cobB} cobranças`;
    
    const timeNome = pen.vez === 'A' ? casa.nome : desafiante.nome;
    document.getElementById('penInfo').textContent = `Vez do ${timeNome}`;
    
    if (pen.morteSubita) {
        document.getElementById('penFase').textContent = '⚡ MORTE SÚBITA - Próximo a marcar vence!';
    } else {
        document.getElementById('penFase').textContent = `5 cobranças cada | ${pen.cobA + pen.cobB} cobranças no total`;
    }
}

function cobrancaPenalti(gol) {
    const time = pen.vez === 'A' ? casa : desafiante;
    const jogadores = time.jogadores;
    
    const lista = document.getElementById('listaJogadoresModal');
    document.getElementById('tituloModalJogador').textContent = `🎯 ${time.nome} - Quem cobrou?`;
    lista.innerHTML = '';
    jogadores.forEach(j => {
        const btn = document.createElement('button');
        btn.className = 'btn-jogador-modal';
        btn.textContent = `${j.nome} (${j.posicao})`;
        btn.onclick = () => {
            fecharModalJogador();
            finalizarCobranca(j, gol);
        };
        lista.appendChild(btn);
    });
    document.getElementById('modalJogador').classList.add('ativo');
}

function finalizarCobranca(jogador, gol) {
    if (gol) {
        if (pen.vez === 'A') pen.golsA++; else pen.golsB++;
        Storage.addNota({
            atletaId: jogador.id,
            atletaNome: jogador.nome,
            tipo: 'GOL',
            descricao: `Gol de pênalti`,
            quantidade: 1,
            rodada: 'Disputa de Pênaltis'
        });
        Storage.addGols(jogador.id, 1);
    }
    
    if (pen.vez === 'A') pen.cobA++; else pen.cobB++;
    pen.vez = pen.vez === 'A' ? 'B' : 'A';
    
    atualizarPenaltisUI();
    
    const totalRodadas = Math.max(pen.cobA, pen.cobB);
    const restantesA = 5 - pen.cobA;
    const restantesB = 5 - pen.cobB;
    
    let fimAntecipado = false;
    
    if (pen.morteSubita) {
        if (pen.cobA === pen.cobB && pen.golsA !== pen.golsB) {
            fimAntecipado = true;
        }
    } else {
        if (totalRodadas >= 5 && pen.golsA !== pen.golsB) fimAntecipado = true;
        if (pen.golsA > pen.golsB + restantesB) fimAntecipado = true;
        if (pen.golsB > pen.golsA + restantesA) fimAntecipado = true;
        
        if (pen.cobA >= 5 && pen.cobB >= 5 && pen.golsA === pen.golsB) {
            pen.morteSubita = true;
            alert('⚡ MORTE SÚBITA! Próximo a marcar vence!');
            atualizarPenaltisUI();
            return;
        }
    }
    
    if (fimAntecipado) {
        const vencedor = pen.golsA > pen.golsB ? casa.nome : desafiante.nome;
        setTimeout(() => {
            alert(`🏆 ${vencedor} venceu nos pênaltis por ${pen.golsA} x ${pen.golsB}!`);
            fecharPenaltis();
        }, 500);
    }
}

function fecharPenaltis() {
    document.getElementById('modalPenaltis').classList.remove('ativo');
    pen.ativo = false;
    const vencedor = pen.golsA > pen.golsB ? casa : desafiante;
    const perdedor = pen.golsA > pen.golsB ? desafiante : casa;
    perdedor.ids.forEach(id => Storage.addPartida(id));
    fila.push(perdedor);
    
    if (fila.length < 2) {
        alert('🏁 Torneio encerrado!');
        Storage.limparPartidaAtual();
        window.location.href = 'admin.html';
        return;
    }
    
    casa = vencedor;
    desafiante = fila.shift();
    placarA = 0; placarB = 0; segundos = 0;
    partidaEncerrada = false;
    ultimoGol = null;
    document.getElementById('nomeTimeA').textContent = casa.nome + ' (CASA)';
    document.getElementById('nomeTimeB').textContent = desafiante.nome + ' (DESAFIANTE)';
    atualizarPlacarUI();
    atualizarTimerUI();
    atualizarInfoFila();
    salvarEstado();
    alert(`🎮 Próxima: ${casa.nome} vs ${desafiante.nome}`);
}