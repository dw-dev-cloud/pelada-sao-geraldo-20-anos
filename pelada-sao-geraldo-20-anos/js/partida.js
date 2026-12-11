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
let ultimoGol = null;
let acrescimoAtivo = false;
let partidaEncerrada = false;

let pen = { 
    ativo: false, golsA: 0, golsB: 0, cobA: 0, cobB: 0, 
    vez: 'A', fase: 'normal', morteSubita: false,
    cobradoresA: [], cobradoresB: []
};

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
    
    if (ultimoGol.lado === 'A') placarA = Math.max(0, placarA - 1);
    else placarB = Math.max(0, placarB - 1);
    
    Storage.reverterGol(ultimoGol.jogador.id);
    
    const nomeJogador = ultimoGol.jogador.nome;
    ultimoGol = null;
    atualizarPlacarUI();
    
    document.getElementById('overlayFim').classList.remove('ativo');
    partidaEncerrada = false;
    
    alert(`❌ Gol de ${nomeJogador} anulado! Jogo retomado.`);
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

    setTimeout(() => {
        const teveAssist = confirm(`⚽ Gol de ${jogador.nome}!\nTeve assistência? (OK = Sim, Cancelar = Não)`);
        if (teveAssist) {
            abrirModalAssistencia(jogador, lado);
        } else {
            verificarFim();
        }
    }, 200);
}

function abrirModalAssistencia(marcador, lado) {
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
    verificarFim();
}

// === FALTA 2 MIN ===
function abrirModalFalta() {
    if (partidaEncerrada) return;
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

function fecharModalJogador() { 
    document.getElementById('modalJogador').classList.remove('ativo'); 
}

// === ACRÉSCIMOS ===
function pedirAcrescimos() {
    const minutos = prompt('⏱️ Quantos minutos de acréscimo?', '5');
    if (!minutos || parseInt(minutos) <= 0) return;
    
    const min = parseInt(minutos);
    document.getElementById('overlayFim').classList.remove('ativo');
    partidaEncerrada = false;
    acrescimoAtivo = true;
    segundos = 0;
    atualizarTimerUI();
    document.getElementById('cronometroDisplay').classList.add('acrescimo');
    
    alert(`⏱️ ${min} minutos de acréscimo! Gol de ouro: primeiro a marcar vence.`);
    iniciarTimer();
    
    const maxSeg = min * 60;
    const checkAcrescimo = setInterval(() => {
        if (segundos >= maxSeg) {
            clearInterval(checkAcrescimo);
            pausarTimer();
            acrescimoAtivo = false;
            document.getElementById('cronometroDisplay').classList.remove('acrescimo');
            
            // Se ainda empatou após acréscimos, vai pra pênaltis
            if (placarA === placarB) {
                alert('⏱️ Fim dos acréscimos! Placar empatado. Vamos para os pênaltis!');
                mostrarOverlayFim();
            } else {
                alert('⏱️ Fim dos acréscimos!');
                verificarFim();
            }
        }
    }, 1000);
}

// === PÊNALTI ===
function iniciarPenaltis() {
    document.getElementById('overlayFim').classList.remove('ativo');
    
    reconstruirJogadores();
    
    pen = { 
        ativo: true, 
        golsA: 0, golsB: 0, 
        cobA: 0, cobB: 0, 
        vez: 'A', 
        fase: 'normal', 
        morteSubita: false,
        cobradoresA: [],
        cobradoresB: []
    };
    
    document.getElementById('penNomeA').textContent = casa.nome;
    document.getElementById('penNomeB').textContent = desafiante.nome;
    
    const maxBolas = Math.max(casa.jogadores.length, desafiante.jogadores.length, 5);
    criarBolas('A', maxBolas);
    criarBolas('B', maxBolas);
    
    atualizarPenaltisUI();
    document.getElementById('modalPenaltis').classList.add('ativo');
}

function criarBolas(lado, quantidade) {
    const container = document.getElementById(lado === 'A' ? 'bolasA' : 'bolasB');
    container.innerHTML = '';
    
    for (let i = 0; i < quantidade; i++) {
        const bola = document.createElement('div');
        bola.className = 'bola-penalti';
        bola.id = `bola-${lado}-${i}`;
        bola.textContent = '⚽';
        container.appendChild(bola);
    }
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
    
    atualizarBolas('A');
    atualizarBolas('B');
    mostrarProximoCobrador();
}

function atualizarBolas(lado) {
    const cobradores = lado === 'A' ? pen.cobradoresA : pen.cobradoresB;
    const cobrancas = lado === 'A' ? pen.cobA : pen.cobB;
    
    for (let i = 0; i < 10; i++) {
        const bola = document.getElementById(`bola-${lado}-${i}`);
        if (!bola) continue;
        
        if (i < cobradores.length) {
            const resultado = cobradores[i].resultado;
            if (resultado === 'gol') {
                bola.className = 'bola-penalti gol';
                bola.textContent = '✓';
            } else {
                bola.className = 'bola-penalti erro';
                bola.textContent = '✗';
            }
        } else if (i === cobrancas && lado === pen.vez) {
            bola.className = 'bola-penalti atual';
            bola.textContent = '⚽';
        } else {
            bola.className = 'bola-penalti';
            bola.textContent = '⚽';
        }
    }
}

function mostrarProximoCobrador() {
    const jogadores = pen.vez === 'A' ? casa.jogadores : desafiante.jogadores;
    const cobradores = pen.vez === 'A' ? pen.cobradoresA : pen.cobradoresB;
    
    const proximo = jogadores.find(j => !cobradores.find(c => c.id === j.id));
    
    if (proximo) {
        document.getElementById('penJogadorAtual').textContent = `Próximo: ${proximo.nome} (${proximo.posicao})`;
    } else {
        document.getElementById('penJogadorAtual').textContent = 'Todos já cobraram!';
    }
}

function cobrancaPenalti(gol) {
    const jogadores = pen.vez === 'A' ? casa.jogadores : desafiante.jogadores;
    const cobradores = pen.vez === 'A' ? pen.cobradoresA : pen.cobradoresB;
    
    const proximo = jogadores.find(j => !cobradores.find(c => c.id === j.id));
    
    if (!proximo) {
        alert('⚠️ Todos os jogadores já cobraram!');
        return;
    }
    
    document.getElementById('modalPenaltis').classList.remove('ativo');
    
    const lista = document.getElementById('listaJogadoresModal');
    document.getElementById('tituloModalJogador').textContent = `🎯 ${proximo.nome} vai cobrar! Confirmar?`;
    lista.innerHTML = '';
    
    const btnConfirmar = document.createElement('button');
    btnConfirmar.className = 'btn-jogador-modal';
    btnConfirmar.style.background = gol ? '#2e7d32' : '#c62828';
    btnConfirmar.style.color = '#fff';
    btnConfirmar.textContent = `✅ ${proximo.nome} (${proximo.posicao}) — ${gol ? 'GOL' : 'ERRO'}`;
    btnConfirmar.onclick = () => {
        fecharModalJogador();
        finalizarCobranca(proximo, gol);
        document.getElementById('modalPenaltis').classList.add('ativo');
    };
    lista.appendChild(btnConfirmar);
    
    const btnTrocar = document.createElement('button');
    btnTrocar.className = 'btn-jogador-modal';
    btnTrocar.textContent = '🔄 Trocar cobrador';
    btnTrocar.onclick = () => {
        fecharModalJogador();
        abrirSelecaoCobrador(gol);
    };
    lista.appendChild(btnTrocar);
    
    document.getElementById('modalJogador').classList.add('ativo');
}

function abrirSelecaoCobrador(gol) {
    const jogadores = pen.vez === 'A' ? casa.jogadores : desafiante.jogadores;
    const cobradores = pen.vez === 'A' ? pen.cobradoresA : pen.cobradoresB;
    const disponiveis = jogadores.filter(j => !cobradores.find(c => c.id === j.id));
    
    if (disponiveis.length === 0) {
        alert('⚠️ Todos os jogadores já cobraram!');
        return;
    }
    
    const lista = document.getElementById('listaJogadoresModal');
    document.getElementById('tituloModalJogador').textContent = `🎯 Escolha o cobrador — ${gol ? 'GOL' : 'ERRO'}`;
    lista.innerHTML = '';
    
    disponiveis.forEach(j => {
        const btn = document.createElement('button');
        btn.className = 'btn-jogador-modal';
        btn.textContent = `${j.nome} (${j.posicao})`;
        btn.onclick = () => {
            fecharModalJogador();
            finalizarCobranca(j, gol);
            document.getElementById('modalPenaltis').classList.add('ativo');
        };
        lista.appendChild(btn);
    });
    
    document.getElementById('modalJogador').classList.add('ativo');
}

function finalizarCobranca(jogador, gol) {
    const cobranca = {
        id: jogador.id,
        nome: jogador.nome,
        resultado: gol ? 'gol' : 'erro'
    };
    
    if (pen.vez === 'A') {
        pen.cobradoresA.push(cobranca);
        pen.cobA++;
        if (gol) pen.golsA++;
    } else {
        pen.cobradoresB.push(cobranca);
        pen.cobB++;
        if (gol) pen.golsB++;
    }
    
    if (gol) {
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
    
    pen.vez = pen.vez === 'A' ? 'B' : 'A';
    
    atualizarPenaltisUI();
    verificarFimPenalti();
}

function verificarFimPenalti() {
    const restantesA = Math.max(0, 5 - pen.cobA);
    const restantesB = Math.max(0, 5 - pen.cobB);
    
    let fimAntecipado = false;
    let vencedor = null;
    
    if (pen.morteSubita) {
        if (pen.cobA === pen.cobB && pen.golsA !== pen.golsB) {
            fimAntecipado = true;
            vencedor = pen.golsA > pen.golsB ? casa.nome : desafiante.nome;
        }
    } else {
        if (pen.golsA > pen.golsB + restantesB) {
            fimAntecipado = true;
            vencedor = casa.nome;
        } else if (pen.golsB > pen.golsA + restantesA) {
            fimAntecipado = true;
            vencedor = desafiante.nome;
        } else if (pen.cobA >= 5 && pen.cobB >= 5) {
            if (pen.golsA !== pen.golsB) {
                fimAntecipado = true;
                vencedor = pen.golsA > pen.golsB ? casa.nome : desafiante.nome;
            } else {
                pen.morteSubita = true;
                alert('⚡ MORTE SÚBITA! Próximo a marcar vence!');
                atualizarPenaltisUI();
                return;
            }
        }
    }
    
    if (fimAntecipado && vencedor) {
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