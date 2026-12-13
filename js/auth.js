// ========================================
// 🔐 AUTH — Login e Cadastro (VERSÃO LIMPA)
// PSG Pelada São Geraldo
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const cadastroForm = document.getElementById('cadastroForm');
    const linkCadastro = document.getElementById('linkCadastro');
    const linkLogin = document.getElementById('linkLogin');
    const loginBox = document.querySelector('.login-box');
    const cadastroBox = document.getElementById('cadastroBox');

    // === TOGGLE LOGIN/CADASTRO ===
    if (linkCadastro) {
        linkCadastro.addEventListener('click', (e) => {
            e.preventDefault();
            if (loginBox) loginBox.style.display = 'none';
            if (cadastroBox) cadastroBox.style.display = 'block';
        });
    }

    if (linkLogin) {
        linkLogin.addEventListener('click', (e) => {
            e.preventDefault();
            if (cadastroBox) cadastroBox.style.display = 'none';
            if (loginBox) loginBox.style.display = 'block';
        });
    }

    // === OLHO DA SENHA ===
    function adicionarOlho(inputId) {
        const inp = document.getElementById(inputId);
        if (!inp || inp.dataset.olho) return;
        inp.dataset.olho = '1';

        const wrap = document.createElement('div');
        wrap.style.cssText = 'position:relative;width:100%;display:block;';
        inp.parentNode.insertBefore(wrap, inp);
        wrap.appendChild(inp);

        inp.style.boxSizing = 'border-box';
        inp.style.paddingRight = '44px';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = '👁️';
        btn.title = 'Mostrar senha';
        btn.style.cssText = 'position:absolute;right:8px;top:50%;transform:translateY(-50%);background:transparent;border:none;cursor:pointer;font-size:1.25em;line-height:1;padding:4px;z-index:5;';
        wrap.appendChild(btn);

        btn.addEventListener('click', () => {
            const visivel = inp.type === 'text';
            inp.type = visivel ? 'password' : 'text';
            btn.textContent = visivel ? '👁️' : '🙈';
        });
    }

    adicionarOlho('loginSenha');
    adicionarOlho('cadSenha');

    // === LOGIN ===
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nome = document.getElementById('loginNome').value.trim();
            const perfil = document.getElementById('loginPerfil').value;
            const senha = document.getElementById('loginSenha').value;

            if (perfil === 'admin') {
                const admin = Storage.getAdmin();
                if (!admin) {
                    alert('⚠️ Nenhum administrador cadastrado!');
                    return;
                }
                if (nome === admin.nome && senha === admin.senha) {
                    Storage.setUsuarioLogado({ nome: admin.nome, perfil: 'admin' });
                    alert(`Bem-vindo, ${admin.nome}! 👑`);
                    window.location.href = 'admin.html';
                } else {
                    alert('❌ Nome ou senha incorretos!');
                }
            } else if (perfil === 'atleta') {
                const atletas = Storage.getAtletas();
                const atleta = atletas.find(a => a.nome.toLowerCase() === nome.toLowerCase() && a.senha === senha);
                if (atleta) {
                    Storage.setUsuarioLogado({ nome: atleta.nome, perfil: 'atleta', id: atleta.id });
                    alert(`Bem-vindo, ${atleta.nome}! ⚽`);
                    window.location.href = 'atletas.html';
                } else {
                    alert('❌ Atleta não encontrado ou senha incorreta!');
                }
            } else {
                alert('⚠️ Selecione um perfil!');
            }
        });
    }

    // === CADASTRO DE ATLETA (SEM FOTO POR ENQUANTO) ===
    if (cadastroForm) {
        cadastroForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const nome = document.getElementById('cadNome').value.trim();
            const posicao = document.getElementById('cadPosicao').value;
            const pe = document.querySelector('input[name="pe"]:checked')?.value;
            const nascimento = document.getElementById('cadNascimento').value;
            const senha = document.getElementById('cadSenha').value;

            if (!nome || !posicao || !pe || !nascimento || !senha) {
                alert('⚠️ Preencha todos os campos!');
                return;
            }

            const dataNasc = new Date(nascimento);
            const hoje = new Date();
            let idade = hoje.getFullYear() - dataNasc.getFullYear();
            const mes = hoje.getMonth() - dataNasc.getMonth();
            if (mes < 0 || (mes === 0 && hoje.getDate() < dataNasc.getDate())) idade--;

            if (idade < 10 || idade > 99) {
                alert('⚠️ Idade entre 10 e 99 anos!');
                return;
            }

            const atletas = Storage.getAtletas();
            if (atletas.find(a => a.nome.toLowerCase() === nome.toLowerCase())) {
                alert('⚠️ Já existe atleta com esse nome!');
                return;
            }

            const novoAtleta = {
                nome,
                posicao,
                pe,
                nascimento,
                idade,
                senha,
                inscrito: false,
                pagamentoStatus: 'pendente',
                gols: 0,
                assistencias: 0,
                partidas: 0,
                nivel: 0,
                dataCadastro: new Date().toLocaleDateString('pt-BR')
            };

            try {
                Storage.addAtleta(novoAtleta);
                alert(`✅ ${nome} cadastrado!\n⚽ ${posicao} | 🦶 ${pe} | 🎂 ${idade} anos`);
                cadastroBox.style.display = 'none';
                loginBox.style.display = 'block';
                cadastroForm.reset();
            } catch (err) {
                alert(`❌ Erro ao cadastrar: ${err.message}`);
            }
        });
    }
});