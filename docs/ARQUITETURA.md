# Arquitetura e módulos — Rift Advisor ERP (EX9)

**Autores:** Micaely Lima e Nickolas Souza

## 1. Visão geral

O sistema tem três aplicações separadas, que conversam **somente pela API REST**:

```mermaid
flowchart LR
    W["Site + ERP<br/>HTML5 · CSS3 · JS puro<br/>localhost:5500"] -- "fetch + JWT" --> A
    M["App mobile<br/>React Native · Expo"] -- "fetch + JWT" --> A
    A["API REST<br/>Node.js · Express<br/>localhost:3000/api"] --> DB[("SQLite<br/>node:sqlite")]
    A -- "dados oficiais do jogo" --> R["Data Dragon<br/>(Riot Games)"]
    W -- "preenche endereço" --> V["ViaCEP"]
```

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| API | Node.js 22+, Express 5, SQLite nativo (`node:sqlite`), JWT, bcrypt | Regras de negócio, validação, segurança, persistência e i18n das mensagens |
| Site + ERP | HTML5 semântico, CSS3 (mobile first), JavaScript em módulos ES | Interface responsiva e traduzida, consumo assíncrono da API |
| App | React Native + Expo (expo-router), i18next, SecureStore, NetInfo | Telas nativas, token seguro e cache offline |

## 2. Arquitetura da API: MVC em camadas

Cada requisição percorre as mesmas camadas:

```
Rota (routes)  →  Controller  →  Service (regras + validação)  →  Repository (SQL parametrizado)  →  Banco
```

- **Routes:** define o verbo HTTP, o caminho e os *middlewares* de autenticação e perfil.
- **Controller** (`core/crudController.js`): converte HTTP em chamada de serviço e devolve os códigos 200, 201, 204 etc.
- **Service:** valida os dados (`core/validators.js`) e aplica as regras de negócio. Exemplos: e-mail e CPF únicos, não excluir jogador com vendas, compra em transação.
- **Repository** (`core/baseRepository.js`): todo SQL usa *prepared statements* (`?`), e os nomes de coluna vêm só da configuração. Isso evita SQL Injection.
- Os **erros** saem sempre no mesmo formato JSON, já traduzidos (`core/errors.js` + `core/i18n.js`).

### Estrutura de pastas: núcleo separado dos módulos

```
api/src/
├── core/                 ← NÚCLEO (reaproveitado por todos os módulos)
│   ├── database.js         conexão SQLite + transações
│   ├── auth.js             JWT, autenticação e controle de acesso por perfil
│   ├── baseRepository.js   CRUD genérico com consultas parametrizadas
│   ├── crudController.js   controller REST genérico
│   ├── validators.js       validação (e-mail, CPF, CNPJ, CEP, datas, números…)
│   ├── errors.js           erros padronizados em JSON
│   ├── i18n.js             idioma por Accept-Language / ?lang=
│   ├── logger.js           log de ações
│   └── pagination.js
├── modules/              ← MÓDULOS (um por domínio)
│   ├── auth/               login, cadastro de jogador, usuário logado
│   ├── jogadores/          Cadastros › clientes            (CRUD completo)
│   ├── parceiros/          Cadastros › fornecedores        (CRUD completo)
│   ├── produtos/           Cadastros › produtos = skins    (CRUD completo)
│   ├── loja/               compra → Vendas + Estoque + Financeiro
│   ├── erp/                painel, vendas, estoque, financeiro, usuários, logs
│   ├── conteudo/           builds curadas e dicas          (CRUD completo)
│   ├── builds-salvas/      builds do jogador logado        (CRUD completo)
│   └── lol/                Data Dragon, análise de partida, itens contra inimigos
├── database/             schema.sql, seed.js, conteúdo inicial
└── i18n/                 mensagens da API em pt-BR, en-US e es-ES
```

O site segue a mesma separação. `web/js/core/` é o núcleo: chamadas à API, sessão, i18n, layout, motor de CRUD, validações e loja. As telas ficam em `web/js/pages/` e `web/js/pages/erp/`, uma por arquivo.

## 3. Autenticação e controle de acesso por perfil

- O login (`POST /api/auth/login`) devolve um **JWT válido por 2 horas**. As senhas são guardadas com **bcrypt**.
- Toda rota protegida usa `authenticate` (exige o token) e `authorize(...perfis)`, que responde **403** se o perfil não tem permissão.
- No site, o menu lateral do ERP mostra só os módulos do perfil, e cada página confere o perfil ao abrir. Se a sessão expira, o usuário volta para o login com aviso.

| Perfil | Acesso |
|---|---|
| **admin** | todos os módulos, usuários e log |
| **editor** | painel, jogadores, builds e dicas |
| **financeiro** | painel, parceiros, skins, vendas, estoque e financeiro |
| **jogador** | site e app: builds salvas, loja e "Minhas skins" (sem acesso ao ERP) |

## 4. Módulos do ERP

| Módulo | Situação | Telas e funções |
|---|---|---|
| **Painel** | pronto | indicadores (jogadores ativos, skins vendidas, vendas do mês, a receber, a pagar), gráficos de vendas e de elo, skins mais vendidas, estoque baixo, últimas ações |
| **Cadastros › Jogadores** (clientes) | **completo** | CRUD, pesquisa, filtros, ordenação, paginação, validação de CPF/CEP, ViaCEP |
| **Cadastros › Parceiros** (fornecedores) | **completo** | CRUD com CNPJ, tipo (ateliê, artista, patrocinador, streamer) e comissão |
| **Cadastros › Skins** (produtos) | **completo** | CRUD com imagem oficial da Riot, raridade, preço, estoque inicial e "bônus" irônico |
| **Conteúdo › Builds e dicas** | **completo** | editor visual de runas e itens; dicas em 3 idiomas |
| **Vendas** | integrado à loja | pedidos do site e do app (canal e forma de pagamento) |
| **Estoque** | integrado à loja | saldo por skin, movimentações, reposição e ajuste |
| **Financeiro** | integrado à loja | contas a receber (vendas) e a pagar (comissões), baixa de contas |
| **Administração › Usuários** | consulta | usuários e perfis |
| **Administração › Log de ações** | consulta | login (sucesso e falha), cadastro, inclusão, alteração, exclusão e compra |

### Integração entre os módulos: a compra na loja
`POST /api/loja/compras` faz tudo numa **única transação** (se algo falhar, nada é gravado):

```mermaid
flowchart LR
    C["Jogador compra uma skin<br/>(site ou app)"] --> V["VENDAS<br/>pedido + itens"]
    V --> E["ESTOQUE<br/>saída da skin"]
    V --> F1["FINANCEIRO<br/>conta a receber"]
    V --> F2["FINANCEIRO<br/>comissão do ateliê a pagar"]
    F1 -- "baixa no ERP" --> P["venda passa para PAGA"]
```

## 5. Banco de dados
- Diagrama entidade-relacionamento: [`der.png`](der.png) e [`DER.md`](DER.md).
- Script SQL: [`schema.sql`](schema.sql). O banco é criado e populado automaticamente ao iniciar a API (`npm run db:reset` recria do zero).
- A view **`vw_produtos`** calcula o saldo de estoque e a quantidade vendida de cada skin.

## 6. Conceitos dos exercícios anteriores reaproveitados no ERP
| Exercício | Como aparece no ERP |
|---|---|
| EX1 (responsividade) | Mesmo CSS mobile first: o menu lateral vira gaveta (hambúrguer) e as tabelas viram cartões no celular |
| EX2 (i18n) | Todas as telas do ERP em português, inglês e espanhol, com datas, números e moeda regionais |
| EX3 (cadastro) | O motor de CRUD (`web/js/core/crud.js`) atende Jogadores, Parceiros, Skins e Dicas |
| EX4 (API) | O ERP só acessa os dados pela API REST, com JWT |
| EX6 (web + API) | Requisições assíncronas, carregamento, erros amigáveis e atualização sem recarregar |
