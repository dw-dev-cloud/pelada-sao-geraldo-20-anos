// ========================================
// 🎲 SORTEIO — Algoritmo de Distribuição
// ========================================

const Sorteio = {
    embaralhar(array) {
        const novoArray = [...array];
        for (let i = novoArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [novoArray[i], novoArray[j]] = [novoArray[j], novoArray[i]];
        }
        return novoArray;
    },

    gerarEquipes(atletasConfirmados, numEquipes) {
        if (atletasConfirmados.length < numEquipes) return null;
        const embaralhados = this.embaralhar(atletasConfirmados);
        const equipes = Array.from({ length: numEquipes }, (_, i) => ({
            id: i + 1,
            nome: `Equipe ${i + 1}`,
            jogadores: []
        }));
        embaralhados.forEach((atleta, index) => {
            equipes[index % numEquipes].jogadores.push(atleta);
        });
        return equipes;
    },

    salvarSorteio(equipes) {
        const sorteios = Storage.getSorteios();
        sorteios.push({ id: Date.now(), data: new Date().toLocaleDateString('pt-BR'), equipes });
        localStorage.setItem('psg-sorteios', JSON.stringify(sorteios));
    }
};