// ========================================
// 💾 STORAGE — Banco de dados local
// ========================================

const Storage = {
    TIPOS_EVENTO: {
        GOL: '⚽ Gol',
        ASSISTENCIA: '🎯 Assistência',
        FALTA_2MIN: '⏱️ 2 Min Fora',
        CARTAO_VERMELHO: '🟥 Cartão Vermelho',
        OBSERVACAO: '📝 Observação',
        ELOGIO: '👏 Elogio'
    },

    TIPOS_PREMIO: {
        MELHOR_RODADA: '🏆 Melhor Jogador da Rodada',
        MELHOR_ANO: '👑 Melhor Jogador do Ano',
        GOL_BONITO_MES: '✨ Gol Mais Bonito do Mês',
        GOL_BONITO_ANO: '🌟 Gol Mais Bonito do Ano',
        REVELACAO: '💎 Jogador Revelação',
        ARQUEIRO_MES: '🧤 Melhor Goleiro do Mês',
        CRAQUE: '⭐ Craque da Pelada',
        BOM_COMPANHEIRO: '🤝 Bom Companheiro',
        OUTRO: '🎖️ Outro Prêmio'
    },

    init() {
        if (!localStorage.getItem('psg-atletas')) localStorage.setItem('psg-atletas', JSON.stringify([]));
        if (!localStorage.getItem('psg-admins')) localStorage.setItem('psg-admins', JSON.stringify([{ nome: 'Presidente', senha: 'admin123', perfil: 'admin' }]));
        if (!localStorage.getItem('psg-rodada-atual')) localStorage.setItem('psg-rodada-atual', JSON.stringify({ aberta: false, data: '', chavePix: '', valor: 20, tipoFim: 'tempo', tempoMax: 10, golsVencer: 0 }));
        if (!localStorage.getItem('psg-sorteios')) localStorage.setItem('psg-sorteios', JSON.stringify([]));
        if (!localStorage.getItem('psg-conquistas')) localStorage.setItem('psg-conquistas', JSON.stringify([]));
        if (!localStorage.getItem('psg-pagamentos')) localStorage.setItem('psg-pagamentos', JSON.stringify([]));
        if (!localStorage.getItem('psg-notas')) localStorage.setItem('psg-notas', JSON.stringify([]));
        if (!localStorage.getItem('psg-premios')) localStorage.setItem('psg-premios', JSON.stringify([]));
        if (!localStorage.getItem('psg-partida-atual')) localStorage.setItem('psg-partida-atual', JSON.stringify(null));
        console.log('✅ Storage inicializado');
    },

    // Compressão de imagem
    comprimirImagem(base64, callback) {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const maxSize = 300;
            let width = img.width;
            let height = img.height;
            if (width > height && width > maxSize) { height = (height * maxSize) / width; width = maxSize; }
            else if (height > maxSize) { width = (width * maxSize) / height; height = maxSize; }
            canvas.width = width;
            canvas.height = height;
            canvas.getContext('2d').drawImage(img, 0, 0, width, height);
            callback(canvas.toDataURL('image/jpeg', 0.6));
        };
        img.src = base64;
    },

    getAtletas() { return JSON.parse(localStorage.getItem('psg-atletas')) || []; },

    salvarAtleta(atleta, callback) {
        const atletas = this.getAtletas();
        if (atleta.nivel === undefined) atleta.nivel = 0;
        if (atleta.gols === undefined) atleta.gols = 0;
        if (atleta.assistencias === undefined) atleta.assistencias = 0;
        if (atleta.partidas === undefined) atleta.partidas = 0;
        if (atleta.inscrito === undefined) atleta.inscrito = false;
        if (atleta.pagamentoStatus === undefined) atleta.pagamentoStatus = 'pendente';

        const finalizar = (atletaFinal) => {
            atletas.push(atletaFinal);
            try {
                localStorage.setItem('psg-atletas', JSON.stringify(atletas));
                if (callback) callback(true);
            } catch (e) {
                atletas.pop();
                if (callback) callback(false, 'localStorage cheio!');
            }
        };

        if (atleta.foto && callback) {
            this.comprimirImagem(atleta.foto, (fotoComprimida) => {
                atleta.foto = fotoComprimida;
                finalizar(atleta);
            });
        } else {
            finalizar(atleta);
        }
    },

    atualizarAtleta(id, dados) {
        const atletas = this.getAtletas();
        const index = atletas.findIndex(a => a.id === id);
        if (index !== -1) {
            atletas[index] = { ...atletas[index], ...dados };
            localStorage.setItem('psg-atletas', JSON.stringify(atletas));
        }
    },

    atualizarNivelAtleta(id, nivel) { this.atualizarAtleta(id, { nivel }); },

    removerAtleta(id) {
        localStorage.setItem('psg-atletas', JSON.stringify(this.getAtletas().filter(a => a.id !== id)));
    },

    // RODADA
    getRodadaAtual() {
        return JSON.parse(localStorage.getItem('psg-rodada-atual')) || {
            aberta: false, data: '', chavePix: '', valor: 20,
            tipoFim: 'tempo', tempoMax: 10, golsVencer: 0
        };
    },

    abrirRodada(data, tipoFim = 'tempo', tempoMax = 10, golsVencer = 0) {
        const rodada = this.getRodadaAtual();
        rodada.aberta = true;
        rodada.data = data;
        rodada.tipoFim = tipoFim;
        rodada.tempoMax = tempoMax;
        rodada.golsVencer = golsVencer;
        localStorage.setItem('psg-rodada-atual', JSON.stringify(rodada));
    },

    atualizarRegraRodada(tipoFim, tempoMax, golsVencer) {
        const rodada = this.getRodadaAtual();
        rodada.tipoFim = tipoFim;
        rodada.tempoMax = tempoMax;
        rodada.golsVencer = golsVencer;
        localStorage.setItem('psg-rodada-atual', JSON.stringify(rodada));
    },

    fecharRodada() {
        const rodada = this.getRodadaAtual();
        rodada.aberta = false;
        rodada.data = '';
        localStorage.setItem('psg-rodada-atual', JSON.stringify(rodada));
        const atletas = this.getAtletas();
        atletas.forEach(a => { a.inscrito = false; a.pagamentoStatus = 'pendente'; });
        localStorage.setItem('psg-atletas', JSON.stringify(atletas));
        this.limparPartidaAtual();
    },

    configurarPix(chavePix, valor) {
        const rodada = this.getRodadaAtual();
        rodada.chavePix = chavePix;
        rodada.valor = valor;
        localStorage.setItem('psg-rodada-atual', JSON.stringify(rodada));
    },

    // PAGAMENTOS
    marcarPagamentoAguardando(atletaId) {
        this.atualizarAtleta(atletaId, { pagamentoStatus: 'aguardando' });
        const pagamentos = this.getPagamentos();
        pagamentos.push({ id: Date.now(), atletaId, status: 'aguardando', data: new Date().toLocaleDateString('pt-BR') });
        localStorage.setItem('psg-pagamentos', JSON.stringify(pagamentos));
    },

    confirmarPagamento(atletaId) {
        this.atualizarAtleta(atletaId, { pagamentoStatus: 'confirmado' });
        const pagamentos = this.getPagamentos();
        const index = pagamentos.findIndex(p => p.atletaId === atletaId && p.status === 'aguardando');
        if (index !== -1) pagamentos[index].status = 'confirmado';
        localStorage.setItem('psg-pagamentos', JSON.stringify(pagamentos));
    },

    getPagamentos() { return JSON.parse(localStorage.getItem('psg-pagamentos')) || []; },

    getAdmins() { return JSON.parse(localStorage.getItem('psg-admins')) || []; },
    getAdmin() { const a = this.getAdmins(); return a.length > 0 ? a[0] : null; },

    setUsuarioLogado(u) { localStorage.setItem('psg-usuario-logado', JSON.stringify(u)); },
    getUsuarioLogado() { return JSON.parse(localStorage.getItem('psg-usuario-logado')); },
    logout() { localStorage.removeItem('psg-usuario-logado'); },

    getConquistas() { return JSON.parse(localStorage.getItem('psg-conquistas')) || []; },
    addConquista(c) {
        const conquistas = this.getConquistas();
        conquistas.push(c);
        localStorage.setItem('psg-conquistas', JSON.stringify(conquistas));
    },

    getSorteios() { return JSON.parse(localStorage.getItem('psg-sorteios')) || []; },
    salvarSorteio(equipes) {
        const sorteios = this.getSorteios();
        sorteios.push({ id: Date.now(), data: new Date().toLocaleDateString('pt-BR'), equipes });
        localStorage.setItem('psg-sorteios', JSON.stringify(sorteios));
    },

    getNotas() { return JSON.parse(localStorage.getItem('psg-notas')) || []; },
    addNota(nota) {
        const notas = this.getNotas();
        notas.push({
            id: Date.now(),
            atletaId: nota.atletaId,
            atletaNome: nota.atletaNome,
            tipo: nota.tipo,
            descricao: nota.descricao || '',
            quantidade: nota.quantidade || 1,
            data: new Date().toLocaleDateString('pt-BR'),
            hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            rodada: nota.rodada || ''
        });
        localStorage.setItem('psg-notas', JSON.stringify(notas));
    },
    getNotasDoAtleta(atletaId) { return this.getNotas().filter(n => n.atletaId === atletaId); },
    removerNota(id) {
        localStorage.setItem('psg-notas', JSON.stringify(this.getNotas().filter(n => n.id !== id)));
    },

    getPremios() { return JSON.parse(localStorage.getItem('psg-premios')) || []; },
    addPremio(premio) {
        const premios = this.getPremios();
        premios.push({
            id: Date.now(),
            atletaId: premio.atletaId,
            atletaNome: premio.atletaNome,
            tipo: premio.tipo,
            tituloPersonalizado: premio.tituloPersonalizado || '',
            descricao: premio.descricao || '',
            data: new Date().toLocaleDateString('pt-BR'),
            rodada: premio.rodada || ''
        });
        localStorage.setItem('psg-premios', JSON.stringify(premios));
    },
    getPremiosDoAtleta(atletaId) { return this.getPremios().filter(p => p.atletaId === atletaId); },
    removerPremio(id) {
        localStorage.setItem('psg-premios', JSON.stringify(this.getPremios().filter(p => p.id !== id)));
    },

    addGols(atletaId, qtd) {
        const atletas = this.getAtletas();
        const index = atletas.findIndex(a => a.id === atletaId);
        if (index !== -1) {
            atletas[index].gols = (atletas[index].gols || 0) + qtd;
            atletas[index].partidas = (atletas[index].partidas || 0) + 1;
            localStorage.setItem('psg-atletas', JSON.stringify(atletas));
        }
    },

    addAssistencias(atletaId, qtd) {
        const atletas = this.getAtletas();
        const index = atletas.findIndex(a => a.id === atletaId);
        if (index !== -1) {
            atletas[index].assistencias = (atletas[index].assistencias || 0) + qtd;
            localStorage.setItem('psg-atletas', JSON.stringify(atletas));
        }
    },

    addPartida(atletaId) {
        const atletas = this.getAtletas();
        const index = atletas.findIndex(a => a.id === atletaId);
        if (index !== -1) {
            atletas[index].partidas = (atletas[index].partidas || 0) + 1;
            localStorage.setItem('psg-atletas', JSON.stringify(atletas));
        }
    },

    // Reverte um gol (usado no botão "Gol Anulado")
    reverterGol(atletaId) {
        const atletas = this.getAtletas();
        const index = atletas.findIndex(a => a.id === atletaId);
        if (index !== -1) {
            atletas[index].gols = Math.max(0, (atletas[index].gols || 0) - 1);
            atletas[index].partidas = Math.max(0, (atletas[index].partidas || 0) - 1);
            localStorage.setItem('psg-atletas', JSON.stringify(atletas));
        }
        // Remove a última nota de GOL deste atleta
        const notas = this.getNotas();
        for (let i = notas.length - 1; i >= 0; i--) {
            if (notas[i].atletaId === atletaId && notas[i].tipo === 'GOL') {
                notas.splice(i, 1);
                break;
            }
        }
        localStorage.setItem('psg-notas', JSON.stringify(notas));
    },

    // PARTIDA ATUAL (estado do jogo ao vivo / modo pelada)
    getPartidaAtual() { return JSON.parse(localStorage.getItem('psg-partida-atual')); },
    salvarPartidaAtual(partida) { localStorage.setItem('psg-partida-atual', JSON.stringify(partida)); },
    limparPartidaAtual() { localStorage.setItem('psg-partida-atual', JSON.stringify(null)); }
};

Storage.init();