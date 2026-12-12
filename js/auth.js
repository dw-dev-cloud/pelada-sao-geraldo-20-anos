// ========================================
// 🔐 AUTH — Login e Cadastro (com compressão de imagem)
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    // 👁️ OLHO — mostra/esconde a senha do login
const senhaInput = document.getElementById('loginSenha');
if (senhaInput && senhaInput.parentElement && !document.getElementById('toggleSenha')) {
    senhaInput.parentElement.style.position = 'relative';
    const btn = document.createElement('button');
    btn.id = 'toggleSenha';
    btn.type = 'button';
    btn.textContent = '👁️';
    btn.title = 'Mostrar senha';
    btn.style.cssText = 'position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:1.2em;padding:0;';
    senhaInput.parentElement.appendChild(btn);
    btn.addEventListener('click', () => {
        const mostrando = senhaInput.type === 'text';
        senhaInput.type = mostrando ? 'password' : 'text';
        btn.textContent = mostrando ? '👁️' : '🙈';
    });
}
    const loginForm = document.getElementById('loginForm');
    const cadastroForm = document.getElementById('cadastroForm');
    const linkCadastro = document.getElementById('linkCadastro');
    const linkLogin = document.getElementById('linkLogin');
    const loginBox = document.querySelector('.login-box');
    const cadastroBox = document.getElementById('cadastroBox');

    if (linkCadastro) {
        linkCadastro.addEventListener('click', (e) => {
            e.preventDefault();
            loginBox.style.display = 'none';
            cadastroBox.style.display = 'block';
        });
    }

    if (linkLogin) {
        linkLogin.addEventListener('click', (e) => {
            e.preventDefault();
            cadastroBox.style.display = 'none';
            loginBox.style.display = 'block';
        });
    }

    // === CÁLCULO AUTOMÁTICO DE IDADE ===
    const inputNascimento = document.getElementById('cadNascimento');
    const divIdade = document.getElementById('idadeCalculada');

    if (inputNascimento && divIdade) {
        inputNascimento.addEventListener('change', () => {
            const dataNasc = new Date(inputNascimento.value);
            const hoje = new Date();
            let idade = hoje.getFullYear() - dataNasc.getFullYear();
            const mes = hoje.getMonth() - dataNasc.getMonth();
            if (mes < 0 || (mes === 0 && hoje.getDate() < dataNasc.getDate())) idade--;

            if (idade >= 10 && idade <= 99) {
                divIdade.style.display = 'block';
                divIdade.className = 'idade-info';
                divIdade.innerHTML = `🎂 Idade calculada: <span>${idade} anos</span>`;
            } else if (idade < 10 && idade > 0) {
                divIdade.style.display = 'block';
                divIdade.className = 'idade-info erro';
                divIdade.innerHTML = `⚠️ Idade mínima: <span>10 anos</span>`;
            } else if (idade <= 0) {
                divIdade.style.display = 'block';
                divIdade.className = 'idade-info erro';
                divIdade.innerHTML = `⚠️ Data inválida`;
            } else {
                divIdade.style.display = 'none';
            }
        });
    }

    // === PREVIEW DA FOTO (com compressão) ===
    const fotoPreview = document.getElementById('fotoPreview');
    let fotoBase64 = '';

    function carregarFoto(input) {
        if (!input) return;
        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                // Limita tamanho do arquivo antes de processar (max 5MB)
                if (file.size > 5 * 1024 * 1024) {
                    alert('⚠️ Imagem muito grande! Máximo 5MB.');
                    return;
                }
                const reader = new FileReader();
                reader.onload = (event) => {
                    fotoBase64 = event.target.result;
                    fotoPreview.innerHTML = `<img src="${fotoBase64}" alt="Preview">`;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    const inputCamera = document.getElementById('cadFotoCamera');
    const inputGaleria = document.getElementById('cadFotoGaleria');
    const inputFotoUnico = document.getElementById('cadFoto');

    if (inputCamera) carregarFoto(inputCamera);
    if (inputGaleria) carregarFoto(inputGaleria);
    if (inputFotoUnico) carregarFoto(inputFotoUnico);

    // === LOGIN ===
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nome = document.getElementById('loginNome').value.trim();
            const perfil = document.getElementById('loginPerfil').value;
            const senha = document.getElementById('loginSenha').value;

            if (perfil === 'admin') {
                const admin = Storage.getAdmin();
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

    // === CADASTRO DE ATLETA (com compressão) ===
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
                id: Date.now(),
                nome,
                posicao,
                pe,
                nascimento,
                idade,
                senha,
                foto: fotoBase64 || '',
                inscrito: false,
                pagamentoStatus: 'pendente',
                gols: 0,
                assistencias: 0,
                partidas: 0,
                nivel: 0,
                dataCadastro: new Date().toLocaleDateString('pt-BR')
            };

            // Salva com compressão
            Storage.salvarAtleta(novoAtleta, (sucesso, erro) => {
                if (sucesso) {
                    alert(`✅ ${nome} cadastrado!\n⚽ ${posicao} | 🦶 ${pe} | 🎂 ${idade} anos`);
                    cadastroBox.style.display = 'none';
                    loginBox.style.display = 'block';
                    cadastroForm.reset();
                    if (divIdade) divIdade.style.display = 'none';
                    fotoBase64 = '';
                    if (fotoPreview) fotoPreview.innerHTML = '📷 Tirar foto ou escolher da galeria';
                } else {
                    alert(`❌ Erro ao cadastrar: ${erro || 'Tente sem foto.'}`);
                }
            });
        });
    }
});