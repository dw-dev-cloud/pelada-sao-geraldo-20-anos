// ========================================
// 👑 ADMIN — Painel do Administrador
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    const usuario = Storage.getUsuarioLogado();
    if (!usuario || usuario.perfil !== 'admin') {
        alert('⚠️ Acesso restrito ao administrador!');
        window.location.href = 'index.html';
        return;
    }

    const adminNome = document.getElementById('adminNome');
    if (adminNome) adminNome.textContent = usuario.nome;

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
            if (btn.getAttribute('data-tab') === 'lista') renderizarInscritos();
            if (btn.getAttribute('data-tab') === 'sorteio') renderizarSorteio();
            if (btn.getAttribute('data-tab') === 'config') carregarConfig();
        });
    });

    // ========================================
    // ABA: LISTA DE INSCRITOS
    // ========================================
    const btnAbrirLista = document.getElementById('btnAbrirLista');
    const btnFecharLista = document.getElementById('btnFecharLista');
    const statusLista = document.getElementById('statusLista');
    const infoRodada = document.getElementById('infoRodada');

    function atualizarStatusLista() {
        if (!statusLista) return;
        const rodada = Storage.getRodadaAtual();
        statusLista.textContent = rodada.aberta ? '🟢 Rodada Aberta' : '🔴 Rodada Fechada';
        statusLista.style.background = rodada.aberta ? '#2e7d32' : '#f44336';
        statusLista.style.color = '#fff';
        if (infoRodada) {
            infoRodada.innerHTML = rodada.aberta
                ? `📅 <strong>Rodada:</strong> ${rodada.data} | 💰 <strong>Valor:</strong> R$ ${rodada.valor.toFixed(2)}`
                : 'Nenhuma rodada aberta no momento.';
        }
    }

    // === MODAL DE ABRIR RODADA ===
    if (btnAbrirLista) {
        btnAbrirLista.addEventListener('click', () => {
            const rodada = Storage.getRodadaAtual();

            if (rodada.aberta) {
                if (!confirm(`⚠️ Já existe uma rodada aberta (${rodada.data}).\nDeseja reconfigurar?`)) {
                    return;
                }
            }

            const hoje = new Date().toISOString().split('T')[0];
            const inputData = document.getElementById('inputDataRodada');
            const inputValor = document.getElementById('inputValorRodada');
            const inputTipo = document.getElementById('inputTipoFim');
            const inputTempo = document.getElementById('inputTempoMax');
            const inputGols = document.getElementById('inputGolsVencer');
            const campoGols = document.getElementById('campoGolsVencer');

            if (inputData) inputData.value = hoje;
            if (inputValor) inputValor.value = rodada.valor || 20;
            if (inputTipo) inputTipo.value = rodada.tipoFim || 'tempo';
            if (inputTempo) inputTempo.value = rodada.tempoMax || 10;
            if (inputGols) inputGols.value = rodada.golsVencer || 5;

            if (campoGols) {
                campoGols.style.display = (rodada.tipoFim === 'gols') ? 'block' : 'none';
            }

            const modal = document.getElementById('modalAbrirRodada');
            if (modal) modal.style.display = 'flex';
        });
    }

    // Troca o campo de gols conforme o tipo (ÚNICA DECLARAÇÃO)
    const inputTipoFim = document.getElementById('inputTipoFim');
    if (inputTipoFim) {
        inputTipoFim.addEventListener('change', (e) => {
            const campoGols = document.getElementById('campoGolsVencer');
            if (campoGols) {
                campoGols.style.display = e.target.value === 'gols' ? 'block' : 'none';
            }
        });
    }

    // Confirmar abertura da rodada
    const btnConfirmarAbrir = document.getElementById('btnConfirmarAbrir');
    if (btnConfirmarAbrir) {
        btnConfirmarAbrir.addEventListener('click', () => {
            const dataInput = document.getElementById('inputDataRodada').value;
            const valor = parseFloat(document.getElementById('inputValorRodada').value) || 20;
            const tipoFim = document.getElementById('inputTipoFim').value;
            const tempoMax = parseInt(document.getElementById('inputTempoMax').value) || 10;
            const golsVencer = parseInt(document.getElementById('inputGolsVencer').value) || 0;

            if (!dataInput) { alert('⚠️ Informe a data!'); return; }
            if (tempoMax < 1) { alert('⚠️ Tempo mínimo: 1 minuto!'); return; }

            const dataFormatada = dataInput.split('-').reverse().join('/');

            Storage.abrirRodada(dataFormatada, tipoFim, tempoMax, golsVencer);
            Storage.configurarPix(Storage.getRodadaAtual().chavePix || '', valor);

            document.getElementById('modalAbrirRodada').style.display = 'none';
            atualizarStatusLista();
            renderizarInscritos();

            let regraTexto = `⏱️ ${tempoMax} minutos`;
            if (tipoFim === 'gols' && golsVencer > 0) {
                regraTexto += ` | ⚽ Primeiro a ${golsVencer} gols`;
            }
            alert(`✅ Rodada aberta para ${dataFormatada}!\nRegra: ${regraTexto}`);
        });
    }

    if (btnFecharLista) {
        btnFecharLista.addEventListener('click', () => {
            if (confirm('⚠️ Fechar a rodada vai ZERAR todas as inscrições e pagamentos. Confirma?')) {
                Storage.fecharRodada();
                atualizarStatusLista();
                renderizarInscritos();
                const areaJogo = document.getElementById('areaIniciarJogo');
                if (areaJogo) areaJogo.style.display = 'none';
                alert('🔒 Rodada fechada! Tudo zerado para a próxima.');
            }
        });
    }

    function renderizarInscritos() {
        const tbody = document.querySelector('#tabelaInscritos tbody');
        if (!tbody) return;
        const atletas = Storage.getAtletas();
        const inscritos = atletas.filter(a => a.inscrito);
        tbody.innerHTML = '';

        if (inscritos.length === 0) {
            const rodada = Storage.getRodadaAtual();
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#888;padding:20px;">
                ${rodada.aberta ? '🟢 Rodada aberta, aguardando inscrições...' : '🔴 Nenhuma rodada aberta.'}
            </td></tr>`;
            return;
        }

        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;background:var(--fundo-secundario);font-weight:bold;color:var(--destaque);padding:10px;">
            📋 ${inscritos.length} atleta(s) inscrito(s) — ${inscritos.filter(a => a.pagamentoStatus === 'confirmado').length} com pagamento confirmado
        </td></tr>`;

        inscritos.forEach(atleta => {
            const tr = document.createElement('tr');
            const statusPag = atleta.pagamentoStatus === 'confirmado' ? '✅ Confirmado' :
                              atleta.pagamentoStatus === 'aguardando' ? '⏳ Aguardando' : '❌ Não pagou';
            const corPag = atleta.pagamentoStatus === 'confirmado' ? '#2e7d32' :
                           atleta.pagamentoStatus === 'aguardando' ? '#FFD700' : '#f44336';
            tr.innerHTML = `
                <td>${atleta.nome}</td>
                <td>${atleta.posicao}</td>
                <td style="color:${corPag};font-weight:bold;">${statusPag}</td>
                <td>${atleta.pagamentoStatus === 'aguardando' ? `<button class="btn-confirmar-pag" data-id="${atleta.id}" style="background:#2e7d32;color:#fff;border:none;padding:5px 10px;border-radius:5px;cursor:pointer;">💰 Confirmar</button>` : '—'}</td>
                <td>${atleta.pagamentoStatus === 'confirmado' ? `<button class="btn-remover-insc" data-id="${atleta.id}" style="background:#f44336;color:#fff;border:none;padding:5px 10px;border-radius:5px;cursor:pointer;">Remover</button>` : '—'}</td>
            `;
            tbody.appendChild(tr);
        });

        document.querySelectorAll('.btn-confirmar-pag').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.getAttribute('data-id'));
                if (confirm('Confirmar recebimento do pagamento?')) {
                    Storage.confirmarPagamento(id);
                    renderizarInscritos();
                    alert('✅ Pagamento confirmado!');
                }
            });
        });

        document.querySelectorAll('.btn-remover-insc').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.getAttribute('data-id'));
                if (confirm('Remover este atleta da rodada?')) {
                    Storage.atualizarAtleta(id, { inscrito: false, pagamentoStatus: 'pendente' });
                    renderizarInscritos();
                }
            });
        });
    }

    // ========================================
    // ABA: SORTEIO
    // ========================================
    const btnSortear = document.getElementById('btnSortear');
    const numEquipesInput = document.getElementById('numEquipes');
    const resultadoSorteio = document.getElementById('resultadoSorteio');
    const infoSorteio = document.getElementById('infoSorteio');

    function renderizarSorteio() {
        if (!infoSorteio) return;
        const confirmados = Storage.getAtletas().filter(a => a.inscrito && a.pagamentoStatus === 'confirmado');
        infoSorteio.innerHTML = confirmados.length === 0
            ? '<p style="color:#f44336;font-weight:bold;">⚠️ Nenhum atleta com pagamento confirmado.</p>'
            : `<p style="color:#2e7d32;font-weight:bold;">✅ ${confirmados.length} atleta(s) prontos para o sorteio!</p>`;
    }

    if (btnSortear) {
        btnSortear.addEventListener('click', () => {
            const confirmados = Storage.getAtletas().filter(a => a.inscrito && a.pagamentoStatus === 'confirmado');
            if (confirmados.length === 0) { alert('⚠️ Nenhum atleta confirmado!'); return; }
            const num = parseInt(numEquipesInput.value);
            if (num < 2 || num > confirmados.length) { alert(`⚠️ Número entre 2 e ${confirmados.length}.`); return; }
            const equipes = Sorteio.gerarEquipes(confirmados, num);
            if (!equipes) { alert('❌ Erro.'); return; }
            Sorteio.salvarSorteio(equipes);
            renderizarEquipes(equipes);
            alert(`✅ Sorteio realizado!`);
        });
    }

    function renderizarEquipes(equipes) {
        if (!resultadoSorteio) return;
        let html = '<h3 style="margin-bottom:20px;color:var(--destaque);">🏆 Times Sorteados</h3>';
        equipes.forEach(eq => {
            html += `<div class="equipe"><h3>⚽ ${eq.nome} (${eq.jogadores.length})</h3><ul>${eq.jogadores.map(j => `<li><strong>${j.nome}</strong> <span style="color:var(--destaque);font-size:0.9em;">(${j.posicao} - ${j.pe} - ${j.nivel||0}⭐)</span></li>`).join('')}</ul></div>`;
        });
        resultadoSorteio.innerHTML = html;
        const areaJogo = document.getElementById('areaIniciarJogo');
        if (areaJogo) areaJogo.style.display = 'block';
    }

    // ========================================
    // ABA: PAGAMENTOS
    // ========================================
    const listaPagamentos = document.getElementById('listaPagamentos');
    if (listaPagamentos) {
        const pagamentos = Storage.getPagamentos();
        listaPagamentos.innerHTML = pagamentos.length === 0
            ? '<p style="color:#888;">Nenhum pagamento registrado.</p>'
            : `<table><thead><tr><th>Atleta</th><th>Status</th><th>Data</th></tr></thead><tbody>${pagamentos.map(p => {
                const atleta = Storage.getAtletas().find(a => a.id === p.atletaId);
                return `<tr><td>${atleta ? atleta.nome : 'N/A'}</td><td>${p.status === 'confirmado' ? '✅' : '⏳'}</td><td>${p.data}</td></tr>`;
            }).join('')}</tbody></table>`;
    }

    // ========================================
    // ABA: RANKING
    // ========================================
    const listaRanking = document.getElementById('listaRanking');
    if (listaRanking) {
        if (!document.getElementById('filtroRanking')) {
            listaRanking.insertAdjacentHTML('beforebegin', `
                <div style="margin-bottom:20px;">
                    <label style="font-weight:bold;color:var(--texto);display:block;margin-bottom:10px;">🔍 Filtrar por:</label>
                    <select id="filtroRanking" style="width:100%;padding:12px;border-radius:8px;border:2px solid var(--input-border);background:var(--input-bg);font-size:1em;">
                        <option value="nivel">⭐ Nível</option>
                        <option value="gols">⚽ Gols</option>
                        <option value="assistencias">🎯 Assistências</option>
                        <option value="partidas">📊 Partidas</option>
                        <option value="premios">🏆 Prêmios</option>
                    </select>
                </div>
            `);
        }

        function renderizarRanking() {
            const filtro = document.getElementById('filtroRanking')?.value || 'nivel';
            const atletas = Storage.getAtletas();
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
                const m = i<3 ? medalhas[i] : `${i+1}º`;
                const v = filtro==='nivel'?`${a.nivel||0}⭐`:filtro==='gols'?`⚽${a.gols||0}`:filtro==='assistencias'?`🎯${a.assistencias||0}`:filtro==='partidas'?`📊${a.partidas||0}`:`🏆${a.qtdPremios}`;
                return `<div class="equipe" style="${i<3?'border-left:5px solid var(--destaque);':''}"><h3>${m} ${a.nome} (${v})</h3><p>${a.posicao} | ${a.pe} | ⭐${a.nivel||0} | ⚽${a.gols||0} | 🎯${a.assistencias||0} | 🏆${a.qtdPremios}</p></div>`;
            }).join('') || '<p style="color:#888;">Nenhum atleta.</p>';
        }
        const sf = document.getElementById('filtroRanking');
        if (sf) sf.addEventListener('change', renderizarRanking);
        renderizarRanking();
    }

    // ========================================
    // ABA: PRÊMIOS
    // ========================================
    const formConquista = document.getElementById('formConquista');
    const listaConquistas = document.getElementById('listaConquistas');

    if (formConquista) {
        const selectAtleta = document.getElementById('conqAtleta');
        const selectTipoPremio = document.getElementById('tipoPremio');

        if (selectAtleta) {
            Storage.getAtletas().forEach(a => {
                const opt = document.createElement('option');
                opt.value = a.id;
                opt.textContent = `${a.nome} (${a.posicao})`;
                selectAtleta.appendChild(opt);
            });
        }

        if (selectTipoPremio) {
            Object.entries(Storage.TIPOS_PREMIO).forEach(([key, label]) => {
                const opt = document.createElement('option');
                opt.value = key;
                opt.textContent = label;
                selectTipoPremio.appendChild(opt);
            });
        }

        formConquista.addEventListener('submit', (e) => {
            e.preventDefault();
            const atletaId = parseInt(selectAtleta.value);
            const tipo = selectTipoPremio.value;
            const tituloPersonalizado = document.getElementById('tituloPersonalizado').value.trim();
            const descricao = document.getElementById('conqDescricao').value.trim();
            const rodada = document.getElementById('conqRodada').value.trim();
            if (!atletaId || !tipo) { alert('⚠️ Selecione atleta e tipo!'); return; }
            const atleta = Storage.getAtletas().find(a => a.id === atletaId);
            Storage.addPremio({ atletaId, atletaNome: atleta.nome, tipo, tituloPersonalizado, descricao, rodada });
            alert(`🏆 Prêmio concedido a ${atleta.nome}!`);
            formConquista.reset();
            renderizarConquistas();
        });
    }

    function renderizarConquistas() {
        if (!listaConquistas) return;
        const premios = Storage.getPremios();
        if (premios.length === 0) {
            listaConquistas.innerHTML = '<p style="color:#888;">Nenhum prêmio.</p>';
            return;
        }
        listaConquistas.innerHTML = [...premios].reverse().map(p => {
            const tipoLabel = Storage.TIPOS_PREMIO[p.tipo] || p.tipo;
            return `<div class="equipe"><div style="display:flex;justify-content:space-between;align-items:center;"><h3>${tipoLabel}</h3><button class="btn-remover-conq" data-id="${p.id}" style="background:#f44336;color:#fff;border:none;padding:5px 10px;border-radius:5px;cursor:pointer;">✕</button></div><p><strong>Atleta:</strong> ${p.atletaNome}</p>${p.tituloPersonalizado?`<p><strong>Título:</strong> ${p.tituloPersonalizado}</p>`:''}${p.descricao?`<p>${p.descricao}</p>`:''}<small style="color:#888;">📅 ${p.data}${p.rodada?` | 🏟️ ${p.rodada}`:''}</small></div>`;
        }).join('');
        document.querySelectorAll('.btn-remover-conq').forEach(btn => {
            btn.addEventListener('click', () => {
                if (confirm('Remover prêmio?')) { Storage.removerPremio(parseInt(btn.getAttribute('data-id'))); renderizarConquistas(); }
            });
        });
    }
    // ========================================
// 🔐 GESTÃO DE CONTA (editar senha do admin)
// ========================================
const painelConta = document.createElement('div');
painelConta.className = 'tab-content';
painelConta.id = 'tab-conta';
painelConta.innerHTML = `
    <h3 style="color:var(--destaque);margin-bottom:20px;">🔐 Gestão de Conta</h3>
    <div style="background:var(--card-bg);padding:20px;border-radius:12px;max-width:500px;">
        <div style="margin-bottom:15px;">
            <label style="font-weight:bold;color:var(--texto);display:block;margin-bottom:8px;">👤 Nome do Administrador</label>
            <input type="text" id="adminNomeEdit" readonly 
                   style="width:100%;padding:12px;border-radius:8px;border:2px solid var(--input-border);background:var(--input-bg);font-size:1em;color:#888;">
        </div>
        <div style="margin-bottom:15px;">
            <label style="font-weight:bold;color:var(--texto);display:block;margin-bottom:8px;">🔑 Nova Senha</label>
            <div style="position:relative;">
                <input type="password" id="adminNovaSenha" placeholder="Digite a nova senha (mín. 4 caracteres)"
                       style="width:100%;padding:12px;padding-right:44px;border-radius:8px;border:2px solid var(--input-border);background:var(--input-bg);font-size:1em;">
                <button type="button" id="olhoNovaSenha" 
                        style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:transparent;border:none;cursor:pointer;font-size:1.25em;">👁️</button>
            </div>
        </div>
        <div style="margin-bottom:20px;">
            <label style="font-weight:bold;color:var(--texto);display:block;margin-bottom:8px;">🔑 Confirmar Nova Senha</label>
            <div style="position:relative;">
                <input type="password" id="adminConfirmaSenha" placeholder="Repita a nova senha"
                       style="width:100%;padding:12px;padding-right:44px;border-radius:8px;border:2px solid var(--input-border);background:var(--input-bg);font-size:1em;">
                <button type="button" id="olhoConfirmaSenha" 
                        style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:transparent;border:none;cursor:pointer;font-size:1.25em;">👁️</button>
            </div>
        </div>
        <button id="btnSalvarSenha" 
                style="background:var(--destaque);color:#fff;border:none;padding:12px 24px;border-radius:8px;font-size:1em;font-weight:bold;cursor:pointer;">
            💾 Salvar Nova Senha
        </button>
    </div>
`;

// Insere a aba ANTES da aba gestão de atletas
const tabGestao = document.getElementById('tab-gestao');
if (tabGestao) {
    tabGestao.parentNode.insertBefore(painelConta, tabGestao);
}

// Adiciona o botão da aba no menu (junto com Gestão e Config)
const menuAbas = document.querySelector('.tab-buttons') || document.querySelector('[style*="GESTÃO"]')?.parentElement;
if (!document.getElementById('btn-tab-conta')) {
    const btnConta = document.createElement('button');
    btnConta.id = 'btn-tab-conta';
    btnConta.className = 'tab-btn';
    btnConta.setAttribute('data-tab', 'conta');
    btnConta.innerHTML = '🔐 CONTA';
    btnConta.style.cssText = 'background:var(--card-bg);color:var(--texto);border:2px solid var(--input-border);padding:12px 20px;border-radius:8px;font-size:1em;cursor:pointer;font-weight:bold;';
    
    // Tenta achar onde inserir (ao lado dos botões Gestão e Config)
    const btnGestao = [...document.querySelectorAll('.tab-btn')].find(b => b.getAttribute('data-tab') === 'gestao');
    if (btnGestao) {
        btnGestao.parentNode.insertBefore(btnConta, btnGestao.nextSibling);
    } else {
        // Fallback: adiciona no final do container de abas
        const container = document.querySelector('.tab-buttons') || document.querySelector('button[data-tab="config"]')?.parentElement;
        if (container) container.appendChild(btnConta);
    }
}

// Handler do botão da aba
const btnTabConta = document.getElementById('btn-tab-conta');
if (btnTabConta) {
    btnTabConta.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        btnTabConta.classList.add('active');
        painelConta.classList.add('active');
        carregarDadosConta();
    });
}

// Preenche o nome do admin atual
function carregarDadosConta() {
    const admin = Storage.getAdmin();
    const nomeInput = document.getElementById('adminNomeEdit');
    if (nomeInput && admin) nomeInput.value = admin.nome || '—';
}

// Olhos das senhas
['olhoNovaSenha', 'olhoConfirmaSenha'].forEach(id => {
    const btn = document.getElementById(id);
    const inputId = id === 'olhoNovaSenha' ? 'adminNovaSenha' : 'adminConfirmaSenha';
    const input = document.getElementById(inputId);
    if (btn && input) {
        btn.addEventListener('click', () => {
            const visivel = input.type === 'text';
            input.type = visivel ? 'password' : 'text';
            btn.textContent = visivel ? '👁️' : '🙈';
        });
    }
});

// Salvar nova senha
const btnSalvarSenha = document.getElementById('btnSalvarSenha');
if (btnSalvarSenha) {
    btnSalvarSenha.addEventListener('click', () => {
        const nova = document.getElementById('adminNovaSenha').value.trim();
        const confirma = document.getElementById('adminConfirmaSenha').value.trim();
        const admin = Storage.getAdmin();

        if (!admin) { alert('⚠️ Nenhum admin cadastrado!'); return; }
        if (nova.length < 4) { alert('⚠️ Senha deve ter pelo menos 4 caracteres!'); return; }
        if (nova !== confirma) { alert('⚠️ As senhas não conferem!'); return; }

        Storage.setAdmin({ ...admin, senha: nova });
        document.getElementById('adminNovaSenha').value = '';
        document.getElementById('adminConfirmaSenha').value = '';
        alert('✅ Senha alterada com sucesso!');
    });
}

    // ========================================
    // ABA: GESTÃO DE ATLETAS
    // ========================================
    const selectAtletaGestao = document.getElementById('selectAtletaGestao');
    const painelGestao = document.getElementById('painelGestao');
    const sliderNivelGestao = document.getElementById('sliderNivelGestao');
    const valorNivelGestao = document.getElementById('valorNivelGestao');
    const btnSalvarNivel = document.getElementById('btnSalvarNivel');
    const btnRegistrarEvento = document.getElementById('btnRegistrarEvento');
    const historicoAtleta = document.getElementById('historicoAtleta');

    let atletaSelecionado = null;

    function preencherSelectAtletas() {
        if (!selectAtletaGestao) return;
        selectAtletaGestao.innerHTML = '<option value="">Selecione um atleta</option>';
        Storage.getAtletas().forEach(a => {
            const opt = document.createElement('option');
            opt.value = a.id;
            opt.textContent = `${a.nome} (${a.posicao}) - ${a.nivel||0}⭐`;
            selectAtletaGestao.appendChild(opt);
        });
    }

    if (selectAtletaGestao) {
        selectAtletaGestao.addEventListener('change', (e) => {
            const id = parseInt(e.target.value);
            if (!id) { painelGestao.style.display = 'none'; atletaSelecionado = null; return; }
            atletaSelecionado = Storage.getAtletas().find(a => a.id === id);
            if (atletaSelecionado) {
                painelGestao.style.display = 'block';
                sliderNivelGestao.value = atletaSelecionado.nivel || 0;
                valorNivelGestao.textContent = `${atletaSelecionado.nivel||0}⭐`;
                renderizarHistorico();
            }
        });
    }

    if (btnSalvarNivel) {
        btnSalvarNivel.addEventListener('click', () => {
            if (!atletaSelecionado) return;
            const n = parseInt(sliderNivelGestao.value);
            Storage.atualizarNivelAtleta(atletaSelecionado.id, n);
            atletaSelecionado.nivel = n;
            alert(`✅ Nível: ${n}⭐`);
            preencherSelectAtletas();
            selectAtletaGestao.value = atletaSelecionado.id;
        });
    }

    if (sliderNivelGestao) sliderNivelGestao.addEventListener('input', (e) => { valorNivelGestao.textContent = `${e.target.value}⭐`; });

    if (btnRegistrarEvento) {
        btnRegistrarEvento.addEventListener('click', () => {
            if (!atletaSelecionado) return;
            const tipo = document.getElementById('tipoEvento').value;
            const descricao = document.getElementById('descricaoEvento').value.trim();
            const rodada = document.getElementById('rodadaEvento').value.trim();
            const quantidade = parseInt(document.getElementById('quantidadeEvento').value) || 1;
            if (!tipo) { alert('⚠️ Selecione tipo!'); return; }
            Storage.addNota({ atletaId: atletaSelecionado.id, atletaNome: atletaSelecionado.nome, tipo, descricao, quantidade, rodada });
            if (tipo === 'GOL') Storage.addGols(atletaSelecionado.id, quantidade);
            else if (tipo === 'ASSISTENCIA') Storage.addAssistencias(atletaSelecionado.id, quantidade);
            else if (tipo === 'FALTA' || tipo === 'SUSPENSAO') Storage.addPartida(atletaSelecionado.id);
            alert(`✅ ${Storage.TIPOS_EVENTO[tipo]} registrado!`);
            document.getElementById('descricaoEvento').value = '';
            document.getElementById('rodadaEvento').value = '';
            document.getElementById('quantidadeEvento').value = '1';
            renderizarHistorico();
            preencherSelectAtletas();
            selectAtletaGestao.value = atletaSelecionado.id;
        });
    }

    function renderizarHistorico() {
        if (!historicoAtleta || !atletaSelecionado) return;
        const notas = Storage.getNotasDoAtleta(atletaSelecionado.id);
        const premios = Storage.getPremiosDoAtleta(atletaSelecionado.id);
        const atleta = Storage.getAtletas().find(a => a.id === atletaSelecionado.id);
        if (notas.length === 0 && premios.length === 0) {
            historicoAtleta.innerHTML = '<p style="color:#888;text-align:center;padding:20px;">Nenhum registro.</p>';
            return;
        }
        let html = `<div style="margin-bottom:15px;padding:10px;background:var(--card-bg);border-radius:8px;"><p><strong>⚽ Gols:</strong> ${atleta.gols||0}</p><p><strong>🎯 Assistências:</strong> ${atleta.assistencias||0}</p><p><strong>📊 Partidas:</strong> ${atleta.partidas||0}</p></div>`;
        if (notas.length > 0) {
            html += '<h4 style="color:var(--texto);margin:15px 0 10px;">📝 Eventos</h4>';
            [...notas].reverse().forEach(n => {
                const tl = Storage.TIPOS_EVENTO[n.tipo] || n.tipo;
                const cor = n.tipo==='SUSPENSAO'?'#f44336':n.tipo==='GOL'?'#2e7d32':'var(--destaque)';
                html += `<div style="border-left:4px solid ${cor};padding:12px;margin-bottom:10px;background:var(--card-bg);border-radius:8px;"><div style="display:flex;justify-content:space-between;"><strong>${tl} ${n.quantidade>1?`x${n.quantidade}`:''}</strong><button class="btn-remover-nota" data-id="${n.id}" style="background:#f44336;color:#fff;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;font-size:0.8em;">✕</button></div>${n.descricao?`<p style="margin:5px 0;">${n.descricao}</p>`:''}<small style="color:#888;">📅 ${n.data}${n.rodada?` | 🏟️ ${n.rodada}`:''}</small></div>`;
            });
        }
        if (premios.length > 0) {
            html += '<h4 style="color:var(--texto);margin:15px 0 10px;">🏆 Prêmios</h4>';
            [...premios].reverse().forEach(p => {
                const tl = Storage.TIPOS_PREMIO[p.tipo] || p.tipo;
                html += `<div style="border-left:4px solid var(--destaque);padding:12px;margin-bottom:10px;background:var(--card-bg);border-radius:8px;"><strong>${tl}</strong>${p.tituloPersonalizado?`<p style="margin:5px 0;color:var(--destaque);font-weight:bold;">"${p.tituloPersonalizado}"</p>`:''}<small style="color:#888;">📅 ${p.data}</small></div>`;
            });
        }
        historicoAtleta.innerHTML = html;
        document.querySelectorAll('.btn-remover-nota').forEach(btn => {
            btn.addEventListener('click', () => {
                if (confirm('Remover?')) { Storage.removerNota(parseInt(btn.getAttribute('data-id'))); renderizarHistorico(); }
            });
        });
    }

    // ========================================
    // ABA: CONFIGURAÇÕES (PIX)
    // ========================================
    function carregarConfig() {
        const rodada = Storage.getRodadaAtual();
        const chaveInput = document.getElementById('configChavePix');
        const valorInput = document.getElementById('configValorPix');
        if (chaveInput) chaveInput.value = rodada.chavePix || '';
        if (valorInput) valorInput.value = rodada.valor || 20;
    }// Depois de cada alert() de sucesso, adiciona:
SoundFX.success();

// Depois de cada alert() de erro, adiciona:
SoundFX.error();

    const btnSalvarConfig = document.getElementById('btnSalvarConfig');
    if (btnSalvarConfig) {
        btnSalvarConfig.addEventListener('click', () => {
            const chave = document.getElementById('configChavePix').value.trim();
            const valor = parseFloat(document.getElementById('configValorPix').value) || 20;
            if (!chave) { alert('⚠️ Informe a chave PIX!'); return; }
            Storage.configurarPix(chave, valor);
            alert(`✅ PIX configurado!\nChave: ${chave}\nValor: R$ ${valor.toFixed(2)}`);
        });
    }

    // INICIALIZAÇÃO
    atualizarStatusLista();
    renderizarInscritos();
    renderizarSorteio();
    renderizarConquistas();
    preencherSelectAtletas();
    carregarConfig();
});