# ⚽ PSG — Pelada São Geraldo

> **Sistema Web de Organização, Sorteio e Gestão de Equipes para Eventos Comunitários**
>
> 🏆 *Celebrando 20 anos da pelada do bairro São Geraldo*

---

## 📖 Sobre o Projeto

O **PSG — Pelada São Geraldo** é um sistema web gratuito e open-source desenvolvido para automatizar a organização das peladas do grupo comunitário **Raxa**, que em 2026 celebra **20 anos de história** no bairro São Geraldo.

O projeto nasceu como **Atividade Extensionista** do curso de Análise e Desenvolvimento de Sistemas (ADS) da **Gran Faculdade**, conectando o conhecimento técnico acadêmico a uma demanda real da comunidade.

---

## 🎯 Funcionalidades

### 👑 Para o Administrador (Presidente da Pelada)
- ✅ Cadastro e gestão de atletas (CRUD: adicionar, editar, excluir, resetar stats)
- ✅ Controle de peso, altura e IMC de cada atleta (cálculo automático)
- ✅ Abertura e fechamento de listas de inscrição por rodada
- ✅ Algoritmo de sorteio balanceado de equipes
- ✅ Controle de pagamentos via PIX
- ✅ Gestão de ranking e conquistas
- ✅ Dashboard geral da rodada

### 🏃 Para o Atleta
- ✅ Inscrição na rodada (quando liberada pelo admin)
- ✅ Confirmação de pagamento
- ✅ Visualização do status pessoal (nível, gols, assistências, IMC)
- ✅ Consulta ao ranking geral
- ✅ Galeria de conquistas e prêmios
- ✅ Histórico de partidas

---

## 🛠️ Tecnologias Utilizadas

| Camada | Tecnologia |
|--------|-----------|
| **Frontend** | HTML5, CSS3, JavaScript (ES6+) |
| **Back-end / Banco** | Firebase (Firestore + Authentication) |
| **Cache local** | localStorage (sincronizado em tempo real com Firestore) |
| **Responsividade** | Media Queries (mobile-first) |
| **Versionamento** | Git + GitHub |
| **Hospedagem** | GitHub Pages |

---

## 🎨 Identidade Visual

O projeto adota as cores do **Paris Saint-Germain** como homenagem ao nome "PSG" (Pelada São Geraldo):

- 🔵 **Azul PSG:** `#004170`
- 🔴 **Vermelho PSG:** `#DA291C`
- ⚪ **Branco:** `#FFFFFF`
- 🟡 **Dourado (detalhes):** `#FFD700`

---

## 🚀 Como Rodar o Projeto

1. Clone o repositório:
   ```bash
   git clone https://github.com/dw-dev-cloud/pelada-sao-geraldo-20-anos.git