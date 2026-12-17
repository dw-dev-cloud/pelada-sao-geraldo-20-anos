// ========================================
// 🏃 ATLETA — Painel do Jogador
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    const usuario = Storage.getUsuarioLogado();
    if (!usuario || usuario.perfil !== 'atleta') {
        alert('⚠️ Acesso restrito a atletas!');
        window.location.href = 'index.html';
        return;
    }

    const atletaNome = document.getElementById('atletaNome');
    if (atletaNome) atletaNome.textContent = usuario.nome;

    const btnSair = document.getElementById('btnSair');
    if (btnSair) btnSair.addEventListener('click', () => { Storage.logout(); window.location.href = 'index.html'; });

    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            btn.classList.add('active');
            const tab = document.getElementById(`tab-${btn.getAttribute('data-tab')}`);
            if (tab) tab.classList.add('active');
        });
    });

    const atletas = Storage.getAtletas();
    const meuAtleta = atletas.find(a => a.id === usuario.id);
    if (!meuAtleta) { alert('❌ Atleta não encontrado!'); Storage.logout(); window.location.href = 'index.html'; return; }

    // ========================================
    // ABA: INSCRIÇÃO + PAGAMENTO
    // ========================================
    const statusInscricao = document.getElementById('statusInscricao');
    const btnInscrever = document.getElementById('btnInscrever');
    const areaPagamento = document.getElementById('areaPagamento');

    function atualizarInscricao() {
        const rodada = Storage.getRodadaAtual();
        if (statusInscricao) {
            if (meuAtleta.inscrito) {
                statusInscricao.innerHTML = `<p style="color:#2e7d32;font-weight:bold;font-size:1.1em;">✅ Você está inscrito na rodada de <strong>${rodada.data}</strong>!</p>`;
                btnInscrever.disabled = true;
                btnInscrever.textContent = '✅ Inscrito';
            } else if (rodada.aberta) {
                statusInscricao.innerHTML = `<p style="color:#FFD700;font-weight:bold;font-size:1.1em;">🟢 Rodada aberta: <strong>${rodada.data}</strong> — Confirme sua presença!</p>`;
                btnInscrever.disabled = false;
                btnInscrever.textContent = '⚽ Confirmar Presença';
            } else {
                statusInscricao.innerHTML = '<p style="color:#f44336;font-weight:bold;">🔴 Nenhuma rodada aberta no momento.</p>';
                btnInscrever.disabled = true;
                btnInscrever.textContent = '🔒 Fechada';
            }
        }
        renderizarPagamento();
    }

    if (btnInscrever) {
        btnInscrever.addEventListener('click', () => {
            Storage.atualizarAtleta(usuario.id, { inscrito: true });
            meuAtleta.inscrito = true;
            atualizarInscricao();
            alert('✅ Presença confirmada! Agora faça o pagamento.');
        });
    }

    function renderizarPagamento() {
        if (!areaPagamento) return;
        const rodada = Storage.getRodadaAtual();
        
        if (!meuAtleta.inscrito) {
            areaPagamento.innerHTML = '<p style="color:#888;">Inscreva-se primeiro para liberar o pagamento.</p>';
            return;
        }

        if (meuAtleta.pagamentoStatus === 'confirmado') {
            areaPagamento.innerHTML = `<div class="pagamento-card pago"><h3>✅ PAGAMENTO CONFIRMADO</h3><p class="valor">R$ ${rodada.valor.toFixed(2)}</p><p>Você está liberado para o sorteio! 🎲</p></div>`;
            return;
        }

        if (meuAtleta.pagamentoStatus === 'aguardando') {
            areaPagamento.innerHTML = `<div class="pagamento-card" style="background:linear-gradient(135deg,#FFD700,#ff9800);color:#000;"><h3>⏳ AGUARDANDO CONFIRMAÇÃO</h3><p>O Presidente precisa confirmar seu pagamento.</p></div>`;
            return;
        }

        // Status pendente — mostrar QR PIX
        areaPagamento.innerHTML = `
            <div style="background:var(--fundo-secundario);padding:20px;border-radius:12px;text-align:center;">
                <h3 style="color:var(--destaque);margin-bottom:15px;">💰 Pagar Rodada — R$ ${rodada.valor.toFixed(2)}</h3>
                <div id="qrContainer" style="margin:20px auto;display:flex;justify-content:center;"></div>
                <div style="background:var(--card-bg);padding:15px;border-radius:8px;margin-bottom:15px;">
                    <p><strong>Chave PIX:</strong></p>
                    <p id="chavePixTexto" style="font-size:1.1em;color:var(--destaque);word-break:break-all;">${rodada.chavePix || 'Admin não configurou PIX ainda'}</p>
                    <button id="btnCopiarPix" class="btn-azul" style="margin-top:10px;">📋 Copiar Chave</button>
                </div>
                <button id="btnJáPaguei" class="btn-verde" ${!rodada.chavePix?'disabled':''}>✅ Já Fiz o Pagamento</button>
            </div>
        `;

        // Gerar QR code
        if (rodada.chavePix) {
            gerarQRCode(rodada.chavePix, rodada.valor);
        }

        const btnCopiar = document.getElementById('btnCopiarPix');
        if (btnCopiar) {
            btnCopiar.addEventListener('click', () => {
                navigator.clipboard.writeText(rodada.chavePix);
                btnCopiar.textContent = '✅ Copiado!';
                setTimeout(() => btnCopiar.textContent = '📋 Copiar Chave', 2000);
            });
        }

        const btnPaguei = document.getElementById('btnJáPaguei');
        if (btnPaguei) {
            btnPaguei.addEventListener('click', () => {
                if (confirm('Confirmar que você fez o pagamento de R$ ' + rodada.valor.toFixed(2) + '?')) {
                    Storage.marcarPagamentoAguardando(usuario.id);
                    meuAtleta.pagamentoStatus = 'aguardando';
                    atualizarInscricao();
                    alert('⏳ Pagamento registrado! Aguarde a confirmação do Presidente.');
                }
            });
        }
    }

    function gerarQRCode(chave, valor) {
        const container = document.getElementById('qrContainer');
        if (!container) return;
        // Usa API pública do qrcode (leva ~1s)
        const url = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent('pix:' + chave + '&valor=' + valor)}`;
        container.innerHTML = `<img src="${url}" alt="QR PIX" style="border-radius:8px;border:3px solid var(--destaque);max-width:200px;">`;
    }

    // ========================================
    // ABA: MEU STATUS
    // ========================================
    const meuStatus = document.getElementById('meuStatus');
    if (meuStatus) {
        const inicial = meuAtleta.nome.charAt(0).toUpperCase();
        const peTxt = meuAtleta.pe==='D'?'Pé Direito':meuAtleta.pe==='E'?'Pé Esquerdo':meuAtleta.pe==='A'?'Ambidestro':(meuAtleta.pe||'—');
        const imcVal = meuAtleta.imc || (meuAtleta.peso && meuAtleta.altura ? Math.round((meuAtleta.peso/Math.pow(meuAtleta.altura/100,2))*10)/10 : 0);
        const imcTxt = !imcVal ? '—' : imcVal<18.5?`${imcVal} (Abaixo)` : imcVal<=24.9?`${imcVal} (Normal)` : imcVal<=29.9?`${imcVal} (Sobrepeso)` : `${imcVal} (Obeso)`;
        const fotoHTML = meuAtleta.foto
            ? `<img src="${meuAtleta.foto}" alt="${meuAtleta.nome}" class="foto-perfil">`
            : `<div class="foto-perfil-placeholder">${inicial}</div>`;
        const nivel = meuAtleta.nivel || 0;
        const estrelasHTML = `
            <div class="nivel-container">
                <div class="nivel-titulo">⭐ Nível do Jogador</div>
                <div class="estrelas">${'★'.repeat(nivel)}<span class="estrela-vazia">${'★'.repeat(10-nivel)}</span></div>
                <div class="nivel-numero">Nível ${nivel}/10</div>
                <p style="color:#888;font-size:0.9em;margin-top:10px;">🏆 Avaliação do Presidente</p>
            </div>
        `;
        const statsHTML = `
            <div class="info-atleta" style="margin-top:20px;">
                <h3 style="color:var(--primaria);margin-bottom:15px;border-bottom:2px solid var(--secundaria);padding-bottom:10px;">📊 Estatísticas</h3>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center;">
                    <div style="background:var(--fundo-secundario);padding:15px;border-radius:8px;"><div style="font-size:2em;">⚽</div><div style="font-size:1.5em;font-weight:900;">${meuAtleta.gols||0}</div><div style="font-size:0.9em;color:#888;">Gols</div></div>
                    <div style="background:var(--fundo-secundario);padding:15px;border-radius:8px;"><div style="font-size:2em;">🎯</div><div style="font-size:1.5em;font-weight:900;">${meuAtleta.assistencias||0}</div><div style="font-size:0.9em;color:#888;">Assist.</div></div>
                    <div style="background:var(--fundo-secundario);padding:15px;border-radius:8px;"><div style="font-size:2em;">📊</div><div style="font-size:1.5em;font-weight:900;">${meuAtleta.partidas||0}</div><div style="font-size:0.9em;color:#888;">Partidas</div></div>
                </div>
            </div>
        `;
        const notas = Storage.getNotasDoAtleta(usuario.id);
        const premios = Storage.getPremiosDoAtleta(usuario.id);
        let historicoHTML = '';
        if (notas.length > 0 || premios.length > 0) {
            historicoHTML = `<div class="info-atleta" style="margin-top:20px;"><h3 style="color:var(--primaria);margin-bottom:15px;border-bottom:2px solid var(--secundaria);padding-bottom:10px;">📋 Histórico</h3>`;
            [...notas].reverse().slice(0,5).forEach(n => {
                const tl = Storage.TIPOS_EVENTO[n.tipo] || n.tipo;
                historicoHTML += `<div style="border-left:4px solid var(--destaque);padding:10px;margin-bottom:8px;background:var(--fundo-secundario);border-radius:6px;"><strong>${tl} ${n.quantidade>1?`x${n.quantidade}`:''}</strong>${n.descricao?`<p style="margin:5px 0;font-size:0.95em;">${n.descricao}</p>`:''}<small style="color:#888;">📅 ${n.data}</small></div>`;
            });
            [...premios].reverse().forEach(p => {
                const tl = Storage.TIPOS_PREMIO[p.tipo] || p.tipo;
                historicoHTML += `<div style="border-left:4px solid var(--destaque);padding:10px;margin-bottom:8px;background:var(--fundo-secundario);border-radius:6px;"><strong>🏆 ${tl}</strong>${p.tituloPersonalizado?`<p style="margin:5px 0;color:var(--destaque);font-weight:bold;">"${p.tituloPersonalizado}"</p>`:''}<small style="color:#888;">📅 ${p.data}</small></div>`;
            });
            historicoHTML += '</div>';
        }
        meuStatus.innerHTML = `
            ${fotoHTML}
            ${estrelasHTML}
            <div class="info-atleta">
                <p><strong>👤 Nome:</strong> ${meuAtleta.nome}</p>
                <p><strong>⚽ Posição:</strong> ${meuAtleta.posicao}</p>
                <p><strong>🦶 Pé:</strong> ${peTxt}</p>
                <p><strong>🎂 Idade:</strong> ${meuAtleta.idade||'—'} anos</p>
                <p><strong>⚖️ Peso:</strong> <input id="meuPeso" type="number" min="0" step="0.1" value="${meuAtleta.peso||''}" placeholder="kg" style="width:70px;padding:4px;border-radius:6px;border:1px solid var(--input-border);background:var(--input-bg);color:var(--texto);"> kg</p>
                <p><strong>📏 Altura:</strong> <input id="meuAltura" type="number" min="0" step="1" value="${meuAtleta.altura||''}" placeholder="cm" style="width:70px;padding:4px;border-radius:6px;border:1px solid var(--input-border);background:var(--input-bg);color:var(--texto);"> cm</p>
                <p><strong>🩺 IMC:</strong> <span id="meuIMC">${imcTxt}</span></p>
                <button id="btnSalvarMeusDados" style="background:var(--destaque);color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:bold;cursor:pointer;margin-top:8px;">💾 Salvar meus dados</button>
                <p><strong>📋 Rodada atual:</strong> ${meuAtleta.inscrito ? '✅ Inscrito' : '❌ Não inscrito'}</p>
                <p><strong>💰 Pagamento:</strong> ${meuAtleta.pagamentoStatus === 'confirmado' ? '✅ Confirmado' : meuAtleta.pagamentoStatus === 'aguardando' ? '⏳ Aguardando' : '❌ Pendente'}</p>
                <p><strong>📅 Cadastrado em:</strong> ${meuAtleta.dataCadastro}</p>
            </div>
            ${statsHTML}
            ${historicoHTML}
        `;
    }

    // ========================================
    // ABA: RANKING
    // ========================================
    const listaRanking = document.getElementById('listaRanking');
    if (listaRanking) {
        if (!document.getElementById('filtroRankingAtleta')) {
            listaRanking.insertAdjacentHTML('beforebegin', `
                <div style="margin-bottom:20px;">
                    <label style="font-weight:bold;color:var(--texto);display:block;margin-bottom:10px;">🔍 Ver ranking por:</label>
                    <select id="filtroRankingAtleta" style="width:100%;padding:12px;border-radius:8px;border:2px solid var(--input-border);background:var(--input-bg);font-size:1em;">
                        <option value="nivel">⭐ Nível</option>
                        <option value="gols">⚽ Gols</option>
                        <option value="assistencias">🎯 Assistências</option>
                        <option value="partidas">📊 Partidas</option>
                        <option value="premios">🏆 Prêmios</option>
                    </select>
                </div>
            `);
        }
        function renderizarRankingAtleta() {
            const filtro = document.getElementById('filtroRankingAtleta')?.value || 'nivel';
            const premios = Storage.getPremios();
            const comPremios = atletas.map(a => ({ ...a, qtdPremios: premios.filter(p => p.atletaId === a.id).length }));
            let ordenados;
            switch(filtro) {
                case 'gols': ordenados = [...comPremios].sort((a,b) => (b.gols||0)-(a.gols||0)); break;
                case 'assistencias': ordenados = [...comPremios].sort((a,b) => (b.assistencias||0)-(a.assistencias||0)); break;
                case 'partidas': ordenados = [...comPremios].sort((a,b) => (b.partidas||0)-(a.partidas||0)); break;
                case 'premios': ordenados = [...comPremios].sort((a,b) => b.qtdPremios-a.qtdPremios); break;
                default: ordenados = [...comPremios].sort((a,b) => (b.nivel||0)-(a.nivel||0));
            }
            const medalhas = ['🥇','🥈','🥉'];
            listaRanking.innerHTML = ordenados.map((a,i) => {
                const m = i<3?medalhas[i]:`${i+1}º`;
                const v = filtro==='nivel'?`${a.nivel||0}⭐`:filtro==='gols'?`⚽${a.gols||0}`:filtro==='assistencias'?`🎯${a.assistencias||0}`:filtro==='partidas'?`📊${a.partidas||0}`:`🏆${a.qtdPremios}`;
                const ehEu = a.id===usuario.id?'style="border:2px solid var(--destaque);background:var(--fundo-secundario);"':'';
                return `<div class="equipe" ${ehEu}><h3>${m} ${a.nome} ${a.id===usuario.id?'👈 VOCÊ':''} (${v})</h3><p>${a.posicao} | ${a.pe} | ⭐${a.nivel||0} | ⚽${a.gols||0} | 🎯${a.assistencias||0} | 🏆${a.qtdPremios}</p></div>`;
            }).join('') || '<p style="color:#888;">Nenhum atleta.</p>';
        }
        const sf = document.getElementById('filtroRankingAtleta');
        if (sf) sf.addEventListener('change', renderizarRankingAtleta);
        renderizarRankingAtleta();
    }

    // ========================================
    // ABA: MINHAS CONQUISTAS
    // ========================================
    const minhasConquistas = document.getElementById('minhasConquistas');
    if (minhasConquistas) {
        const premios = Storage.getPremiosDoAtleta(usuario.id);
        minhasConquistas.innerHTML = premios.length === 0
            ? '<p style="color:#888;text-align:center;padding:20px;">Nenhum prêmio ainda. Continue jogando! 🏆</p>'
            : premios.map(p => {
                const tl = Storage.TIPOS_PREMIO[p.tipo] || p.tipo;
                return `<div class="equipe"><h3>${tl}</h3>${p.tituloPersonalizado?`<p style="color:var(--destaque);font-weight:bold;">"${p.tituloPersonalizado}"</p>`:''}${p.descricao?`<p>${p.descricao}</p>`:''}<p>📅 ${p.data}</p></div>`;
            }).join('');
    }
    const btnSalvarMeus = document.getElementById('btnSalvarMeusDados');
if (btnSalvarMeus) {
    const mp = document.getElementById('meuPeso');
    const ma = document.getElementById('meuAltura');
    const mi = document.getElementById('meuIMC');
    function recalcIMC(){
        const p=parseFloat(mp.value)||0, a=parseFloat(ma.value)||0;
        const imc=(p&&a)?Math.round((p/Math.pow(a/100,2))*10)/10:0;
        mi.textContent = !imc?'—':imc<18.5?`${imc} (Abaixo)`:imc<=24.9?`${imc} (Normal)`:imc<=29.9?`${imc} (Sobrepeso)`:`${imc} (Obeso)`;
    }
    mp.addEventListener('input', recalcIMC);
    ma.addEventListener('input', recalcIMC);
    btnSalvarMeus.addEventListener('click', () => {
        const p=parseFloat(mp.value)||0, a=parseFloat(ma.value)||0;
        const imc=(p&&a)?Math.round((p/Math.pow(a/100,2))*10)/10:0;
        Storage.atualizarAtleta(usuario.id, { peso:p, altura:a, imc });
        meuAtleta.peso=p; meuAtleta.altura=a; meuAtleta.imc=imc;
        alert('✅ Seus dados foram salvos!');
    });
}

    atualizarInscricao();
});