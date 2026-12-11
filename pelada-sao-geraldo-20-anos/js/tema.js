// ========================================
// 🎨 TEMA + SONS CYBERPUNK PSG
// ========================================

// Sistema de sons usando Web Audio API (sem arquivos externos)
const SoundFX = {
    ctx: null,
    
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    },

    click() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + 0.08);
    },

    success() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523, this.ctx.currentTime);
        osc.frequency.setValueAtTime(659, this.ctx.currentTime + 0.1);
        osc.frequency.setValueAtTime(784, this.ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + 0.3);
    },

    error() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + 0.2);
    },

    toggle() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = 'square';
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + 0.12);
    },

    gol() {
        this.init();
        const notes = [523, 659, 784, 1047];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime + i * 0.1);
            gain.gain.setValueAtTime(0.08, this.ctx.currentTime + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + i * 0.1 + 0.2);
            osc.start(this.ctx.currentTime + i * 0.1);
            osc.stop(this.ctx.currentTime + i * 0.1 + 0.2);
        });
    }
};

// Sistema de Tema
const Tema = {
    btnTema: null,
    temaAtual: 'escuro',

    init() {
        const temaSalvo = localStorage.getItem('psg-tema') || 'escuro';
        this.temaAtual = temaSalvo;
        this.aplicarTema(temaSalvo);

        this.btnTema = document.getElementById('btnTema');
        if (this.btnTema) {
            this.btnTema.addEventListener('click', () => this.alternarTema());
        } else {
            console.log('⚠️ Botão de tema não encontrado nesta página');
        }

        this.adicionarSonsGlobais();
    },

    aplicarTema(tema) {
        document.documentElement.setAttribute('data-theme', tema);
        this.temaAtual = tema;
        localStorage.setItem('psg-tema', tema);
        
        if (this.btnTema) {
            this.btnTema.innerHTML = tema === 'escuro' 
                ? '👕 Camisa Clara' 
                : '👕 Camisa Escura';
        }
    },

    alternarTema() {
        const novoTema = this.temaAtual === 'escuro' ? 'claro' : 'escuro';
        this.aplicarTema(novoTema);
        SoundFX.toggle();
    },

    adicionarSonsGlobais() {
        document.querySelectorAll('button:not(#btnTema), .btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.classList.contains('btn-verde') || btn.classList.contains('btn-confirmar')) {
                    SoundFX.success();
                } else if (btn.classList.contains('btn-vermelho') || btn.classList.contains('btn-remover') || btn.classList.contains('btn-sair')) {
                    SoundFX.error();
                } else {
                    SoundFX.click();
                }
            });
        });
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Tema.init());
} else {
    Tema.init();
}