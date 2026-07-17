# Manual de Inicialização e Deploy — Wound Care ERP

Este guia explica a estrutura do sistema, como executá-lo localmente com um único comando e como realizar o deploy correto de produção (Frontend na Vercel e Backend em serviços como Render ou Railway).

---

## 🏗️ Estrutura do Sistema

O sistema foi estruturado como um monorepositório profissional dividido em duas partes principais:

1. **`backend/` (Express API + SQLite + TypeScript):**
   * Porta de Execução Local: `5001`
   * Banco de dados SQLite (`woundcare.db`) com sistema de **Auto-Bootstrap** (ele se auto-inicializa e auto-seedeia com todos os 61 materiais e usuários padrão na primeira execução caso o arquivo do banco não exista).
   * Criptografia de senhas (`bcryptjs`) e autenticação protegida por tokens `JWT`.

2. **`frontend/` (React + Vite + Tailwind CSS v4 + TypeScript):**
   * Porta de Execução Local: `5173`
   * Dashboard interativo estilo Power BI com tema Claro/Escuro (Modo Escuro integrado), calculadora inteligente de faturamento e gestão de prontuários.

---

## 🔑 Credenciais de Acesso de Produção

Após a primeira inicialização do sistema, as credenciais padrão criadas serão:

* **Administrador (Dr. Luiz Henrique):**
  * **Usuário / E-mail:** `luizhenriquedelimaleal@gmail.com`
  * **Senha:** `felipe210492#`

* **Outros usuários para testes de permissão de tela (Senha padrão para todos: `123456`):**
  * Enfermeira: `nurse`
  * Técnico: `tech`
  * Financeiro: `finance`
  * Assistente: `assistant`
  * Somente Leitura (Visitante): `visitor`

---

## 💻 1. Executando Localmente (Recomendado para Uso Geral)

Para rodar todo o sistema localmente em sua máquina de forma rápida, siga os passos abaixo:

### Passo Único de Inicialização

1. Certifique-se de que possui o **Node.js** instalado.
2. Abra o terminal na raiz do projeto e execute os seguintes comandos:

```bash
# 1. Configurar e rodar o Backend (API)
cd backend
npm install
npm run build
npm run start
```

*(O banco de dados se auto-inicializará automaticamente na primeira execução!)*

3. Abra um **segundo terminal** na pasta do frontend e execute:

```bash
# 2. Configurar e rodar o Frontend (Interface)
cd frontend
npm install
npm run dev
```

4. Agora, basta abrir seu navegador e acessar: **`http://localhost:5173`**

---

## 🚀 2. Como Fazer o Deploy de Produção (Atenção ao Vercel)

Você informou que realizou o deploy pelo **Vercel** e obteve erro. É muito importante entender por que isso ocorre e como resolver de forma profissional:

### Por que o Backend dá erro no Vercel?
O Vercel foi projetado exclusivamente para **Aplicações Estáticas (Frontend)** e **Funções Serverless (sem estado)**.
* O nosso backend Express utiliza o **SQLite** (`better-sqlite3`), que é um arquivo local em disco. No Vercel, o sistema de arquivos é **somente-leitura** e efêmero (os dados salvos desaparecem a cada minuto quando o servidor entra em repouso).
* Além disso, bibliotecas nativas de C++ (como o driver do SQLite) não compilam corretamente no ambiente de funções serverless do Vercel sem configurações avançadas de container.

### A Solução Profissional e Gratuita:
O correto para sistemas desse tipo é dividir o deploy em dois servidores (ambos gratuitos e automatizados):

### 🌟 Deploy do Frontend (Vercel)
O frontend Vite + React funciona de forma espetacular no Vercel!

1. Conecte seu repositório Git no painel da **Vercel** (`vercel.com`).
2. Adicione um novo projeto e selecione a pasta **`frontend`** como o **Root Directory** (Diretório Raiz) nas configurações do Vercel.
3. Configure os comandos de build do Vercel:
   * **Build Command:** `npm run build`
   * **Output Directory:** `dist`
4. Clique em **Deploy**. Seu frontend estará ativo e rodando em um endereço do tipo `seu-sistema.vercel.app`.

---

### 🌟 Deploy do Backend (Render ou Railway)
Para rodar a API Node.js Express de forma contínua com banco de dados SQLite persistente, utilize o **Render.com** ou **Railway.app** (ambos gratuitos e fáceis de configurar):

#### No Render.com:
1. Cadastre-se gratuitamente no **Render.com** e crie um novo **Web Service**.
2. Conecte seu repositório Git.
3. Nas configurações, mude:
   * **Root Directory:** `backend`
   * **Build Command:** `npm install && npm run build`
   * **Start Command:** `npm run start`
4. Para garantir que o banco de dados SQLite não seja apagado a cada novo deploy, adicione um **Disk / Mount Volume** de 1 GB de espaço no Render apontando para o arquivo `woundcare.db`.
5. Clique em Deploy. Ele gerará uma URL de API (ex: `https://seu-backend.onrender.com`).

#### Conectando Frontend e Backend:
* No código do frontend (`frontend/src/context/AuthContext.tsx` e demais views), mude as chamadas de `http://localhost:5001` para a nova URL gerada pelo seu backend de produção (ex: `https://seu-backend.onrender.com`).

---

Dessa forma, o seu sistema estará online, seguro, rápido e pronto para gerenciar todo o seu consultório de curativos com faturamento analítico de ponta a ponta!
