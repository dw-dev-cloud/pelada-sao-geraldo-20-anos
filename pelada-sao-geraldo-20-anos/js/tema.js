// ========================================
// 🎨 ALTERNÂNCIA DE TEMA (Camisa Clara / Camisa Escura)
// ========================================

// Aguarda o DOM carregar completamente
document.addEventListener('DOMContentLoaded', () => {
    const btnTema = document.getElementById('btnTema');
    
    if (!btnTema) {
        console.log('Botão de tema não encontrado');
        return;
    }

    // Carrega o tema salvo no localStorage
    const temaSalvo = localStorage.getItem('psg-tema') || 'claro';
    aplicarTema(temaSalvo);

    // Evento de clique no botão
    btnTema.addEventListener('click', () => {
        const html = document.documentElement;
        const temaAtual = html.getAttribute('data-theme') || 'claro';
        const novoTema = temaAtual === 'claro' ? 'escuro' : 'claro';
        
        console.log('Trocando tema de', temaAtual, 'para', novoTema);
        
        aplicarTema(novoTema);
        localStorage.setItem('psg-tema', novoTema);
    });
});

function aplicarTema(tema) {
    const html = document.documentElement;
    const btnTema = document.getElementById('btnTema');
    
    if (tema === 'escuro') {
        html.setAttribute('data-theme', 'escuro');
        if (btnTema) {
            btnTema.innerHTML = '👕 Camisa Clara';
        }
    } else {
        html.removeAttribute('data-theme');
        if (btnTema) {
            btnTema.innerHTML = '👕 Camisa Escura';
        }
    }
}