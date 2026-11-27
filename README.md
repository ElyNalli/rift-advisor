# Rift Advisor

Autores: Micaely Lima e Nickolas Souza

Disciplina: Atividades Avaliativas, Fatec Americana, Prof. José William Pinto Gomes, 2026

Neste repositório estão os exercícios EX1, EX2, EX3, EX4, EX5, EX6, EX7 e EX9. A Calculadora (EX8) foi entregue em um projeto separado.

## Sobre o projeto

O Rift Advisor é um sistema para quem joga League of Legends. A pessoa escolhe o campeão e a rota, informa quais campeões estão no time inimigo e recebe as runas, os feitiços, os itens, a ordem das habilidades e dicas para o confronto, como o aviso de que o escudo da Morgana anula os controles.

Quando um inimigo é adicionado, o sistema já mostra os itens que ajudam contra ele e monta uma build adaptada: as botas certas para aquele time, os itens que deixam o campeão forte mais cedo e os itens de contra-ataque no momento certo. Essas regras ficam em `api/src/modules/lol/counters.js` e funcionam para qualquer campeão.

Dá para usar sem conta, analisando um campeão e uma rota por vez, sem salvar nada. Quem cria uma conta pode salvar as builds, que aparecem na tela inicial logo abaixo da pesquisa.

Para o ERP, transformamos o sistema numa loja de skins de brincadeira. Ao abrir um campeão, aparecem as skins dele à venda com "bônus" irônicos, como "+200% de chance de culpar o jungle". O pagamento é simulado, por Pix ou boleto. Cada compra vira uma venda no ERP, baixa o estoque e gera as contas a receber e a comissão do ateliê a pagar.

O visual é preto e dourado, e tudo está em português, inglês e espanhol.

O projeto tem três partes:

```
rift-advisor/
├── api/      API REST em Node.js, Express e SQLite        (EX3, EX4, EX9)
├── web/      Site e ERP em HTML, CSS e JavaScript         (EX1, EX2, EX6, EX9)
├── mobile/   Aplicativo em React Native com Expo          (EX5, EX7)
└── docs/     arquitetura, diagrama do banco, script SQL, coleção do Postman e prints
```

## Como rodar

É preciso ter o Node.js 22.5 ou mais recente (testamos com as versões 22 e 24). O banco usa o SQLite que já vem no Node, então não é necessário instalar mais nada. Cada parte roda em um terminal separado.

### API (porta 3000)

```
cd api
npm install
npm start
```

Na primeira execução o banco é criado e preenchido com dados de exemplo. Para apagar tudo e começar de novo, use `npm run db:reset`. A documentação dos endpoints (Swagger) abre em http://localhost:3000/api/docs.

Os dados dos campeões, itens e runas vêm do Data Dragon, o serviço oficial da Riot, e ficam guardados em `api/data/cache`. Se não houver internet, a API usa uma lista de reserva e continua funcionando.

### Site e ERP (porta 5500)

```
cd web
npm start
```

Depois é só abrir http://localhost:5500 no navegador. O site é separado da API e conversa com ela por `fetch`. Se a API estiver em outro endereço, basta alterar `web/js/config.js`.

### Aplicativo

```
cd mobile
npm install
npx expo start
```

No celular, abra o app Expo Go e leia o QR code (celular e computador precisam estar na mesma rede Wi-Fi). No emulador do Android Studio, deixe o emulador ligado e aperte `a` no terminal. O app encontra sozinho o endereço da API. Se não conectar, dá para mudar em Configurações, dentro do app (no emulador, use `http://10.0.2.2:3000/api`).

Para gerar o app instalável no emulador, use `npx expo run:android`. O nome traduzido do aplicativo só aparece nessa versão; no Expo Go, o nome mostrado é sempre o do Expo Go.

### Contas para teste

| Perfil | E-mail | Senha | O que acessa |
|---|---|---|---|
| Administrador | admin@riftadvisor.dev | Admin@123 | todo o ERP |
| Editor de conteúdo | editor@riftadvisor.dev | Editor@123 | painel, jogadores, builds e dicas |
| Financeiro | financeiro@riftadvisor.dev | Financeiro@123 | painel, parceiros, skins, vendas, estoque e financeiro |
| Jogador | jogador@riftadvisor.dev | Jogador@123 | builds salvas e compra de skins, no site e no app |

Na tela de login do site, clicar em uma dessas contas já preenche o formulário. Entrando como administrador, você vai direto para o painel do ERP, e o link "Painel ERP" passa a aparecer no menu do site.

### Um teste rápido do ERP

1. Entre como jogador, abra a Jinx, role até a loja de skins e compre uma skin pagando com boleto.
2. Em "Minhas skins", ela aparece como aguardando pagamento.
3. Saia e entre como administrador. No painel aparecem a venda, as skins mais vendidas e o estoque mais baixo.
4. Em Vendas está o pedido, e em Estoque a saída da skin.
5. Em Financeiro, encontre a conta a receber e clique em "Dar baixa". A venda passa a constar como paga, e a comissão do ateliê fica nas contas a pagar.
6. Em Log de ações aparece o registro da compra.

## Onde está cada requisito

### EX1 - Aplicação web responsiva

- Seis páginas com o mesmo menu: início, campeões, análise, sobre e contato, login e cadastro.
- HTML semântico (header, nav, main, section, article, aside e footer) em todas as páginas.
- O CSS (`web/css/main.css`) foi feito pensando primeiro no celular, com breakpoints em 576px, 768px, 992px e 1200px.
- O layout usa CSS Grid e Flexbox, por exemplo na grade de campeões, nos formulários e na página de análise.
- Não há rolagem horizontal: as imagens se ajustam à largura e, em telas pequenas, as tabelas viram cartões.
- Abaixo de 992px o menu vira hambúrguer. No ERP, o menu lateral vira uma gaveta.
- A página tem a meta tag viewport, e as medidas usam rem, %, vw e clamp().

### EX2 - Internacionalização do site

- Três idiomas: português, inglês e espanhol, em `web/i18n/` (513 textos em cada arquivo).
- Nenhum texto fica no HTML: os elementos usam o atributo `data-i18n`, e o JavaScript usa a função `t()` de `web/js/core/i18n.js`.
- O seletor de idioma fica no cabeçalho, e a escolha é guardada no localStorage, valendo para todas as páginas.
- Datas, números e moeda seguem o idioma (R$ 1.234,56 / $1,234.56 / 1234,56 €). Os valores são guardados em reais e convertidos por uma cotação de referência.
- Mensagens de validação e de erro, títulos das páginas e o atributo lang do HTML também são traduzidos. A API devolve as mensagens no idioma pedido.

### EX3 - Módulo de cadastro

- A entidade principal é o Jogador (cliente), com nome, e-mail, CPF, data de nascimento, nível, elo, rota principal, CEP, cidade, UF e situação.
- O cadastro fica em ERP > Jogadores. Dá para incluir, listar, ver, alterar e excluir; a exclusão pede confirmação.
- O script SQL está em `docs/schema.sql`.
- A validação acontece no navegador (`web/js/core/validators.js`) e de novo na API (`api/src/core/validators.js`): campos obrigatórios, e-mail, CPF, CNPJ, CEP e datas.
- A listagem tem pesquisa, filtros por elo, rota e UF, ordenação por coluna e paginação.
- O código segue camadas (rota, controller, service e repository), e todas as consultas são parametrizadas.
- Mensagens de sucesso e de erro aparecem na tela, com o erro indicado em cada campo.

Também estão completos os cadastros de Parceiros (fornecedores, com CNPJ), Skins e Builds e dicas.

### EX4 - API REST

- O recurso principal é `/api/jogadores`, com GET, GET por id, POST, PUT, PATCH e DELETE.
- A API usa os códigos 200, 201, 204, 400, 401, 403, 404, 409 e 500, e todo erro tem o mesmo formato em JSON.
- A autenticação é por token JWT (`POST /api/auth/login`), e o CORS está liberado para o site.
- A documentação está no Swagger (`api/docs/openapi.yaml`, aberto em /api/docs) e em `api/README.md`, com exemplos de requisição e resposta.
- Em `docs/postman/` há uma coleção do Postman com 33 requisições e testes automáticos. Para usar, importe o arquivo no Postman e rode a coleção; o login guarda o token sozinho.

### EX5 - Internacionalização do aplicativo

- O app usa i18next com expo-localization (`mobile/src/i18n/`).
- Ele detecta o idioma do aparelho; em Configurações dá para deixar no automático ou escolher um idioma.
- Telas, botões, alertas, mensagens e o nome do aplicativo estão traduzidos. O nome fica em `mobile/locales/app/`.
- Datas, números e moeda seguem o idioma escolhido.

### EX6 - Site consumindo a API

- O site é separado da API e faz todas as operações com `fetch` (`web/js/core/api.js`), enviando o token em cada requisição.
- Quando a sessão expira, o usuário volta para a tela de login com um aviso.
- Durante as requisições aparece uma barra de carregamento no topo, e os botões mostram um indicador.
- Se a API estiver fora do ar, se algo não for encontrado ou se houver erro de validação, aparece uma mensagem clara.
- A tela é atualizada sem recarregar a página.
- O site também consome o ViaCEP, que preenche cidade e UF a partir do CEP.

### EX7 - Aplicativo consumindo a API

- Telas de login, listagem (campeões e builds salvas), detalhe (análise) e formulário para incluir, alterar e excluir builds.
- As chamadas à API são assíncronas, e o token fica guardado com o expo-secure-store.
- Sem internet, o app avisa com uma faixa vermelha e mostra os últimos dados salvos no aparelho.
- As listas usam FlatList, e há indicador de carregamento nas telas.
- Para rodar no emulador ou gerar o app, veja a seção "Como rodar".

### EX8 - Calculadora

Entregue em um projeto separado.

### EX9 - Estrutura de ERP

- A arquitetura e os módulos estão descritos em `docs/ARQUITETURA.md`.
- O diagrama do banco está em `docs/der.png` (e em `docs/DER.md`), e o script SQL em `docs/schema.sql`. O banco cobre cadastros (clientes, fornecedores e produtos), vendas, estoque, financeiro, conteúdo e usuários.
- Na API, o núcleo (`api/src/core`) fica separado dos módulos (`api/src/modules`). No site, a separação é entre `web/js/core` e `web/js/pages/erp`.
- O login controla o acesso por perfil (administrador, editor, financeiro e jogador). O menu lateral mostra só os módulos permitidos, e a API bloqueia o que o perfil não pode acessar.
- O ERP tem tela de login, menu lateral por módulos, cabeçalho com o usuário logado e um painel com indicadores.
- Os cadastros de Jogadores, Parceiros, Skins e Builds e dicas estão completos. Vendas, Estoque e Financeiro recebem os dados da loja e permitem repor estoque e dar baixa em contas. Usuários e Log de ações são telas de consulta.
- A responsividade e os três idiomas do site valem também no ERP.
- Ficam registrados no log: login (inclusive tentativa com senha errada), cadastro, inclusão, alteração, exclusão e compra.

Para encaixar o ERP no tema, os clientes são os jogadores e os fornecedores são os ateliês e artistas que criam as skins (e recebem comissão). Os produtos são as skins, e o estoque é o saldo de cada uma; sim, skins digitais com estoque, faz parte da brincadeira. As vendas são os pedidos feitos no site e no app. O financeiro reúne as contas a receber das vendas e as contas a pagar das comissões e despesas. A compra está em `api/src/modules/loja/loja.service.js`.

## Prints

Os prints de cada exercício estão na pasta `docs/prints/`, separados por exercício.

## Observações

- A loja é fictícia: nada é cobrado e nenhuma skin é entregue no jogo. As imagens das skins são da Riot, e o site e o app avisam isso na hora da compra.
- Há 38 skins cadastradas para os 20 campeões com build revisada. Para cadastrar outras no ERP, basta escolher o campeão, e o formulário mostra as skins oficiais dele.
- As builds dos 20 campeões (Garen, Darius, Malphite, Teemo, Lee Sin, Vi, Amumu, Ahri, Yasuo, Zed, Lux, Syndra, Jinx, Kai'Sa, Ezreal, Miss Fortune, Morgana, Leona, Thresh e Nautilus) e as dicas são sugestões. Como o jogo muda a cada atualização, elas podem ser ajustadas no ERP, em Builds e dicas.
- Os outros campeões recebem uma build montada automaticamente pela classe deles, e os itens contra o time inimigo são calculados para todos.
- As dicas estão em português e inglês. No espanhol, aparecem em inglês até alguém preencher a versão em espanhol no ERP.
- O Rift Advisor não tem ligação com a Riot Games. League of Legends é marca registrada da Riot Games, Inc.

## Uso de inteligência artificial

Usamos o Claude, assistente de IA da Anthropic, como apoio no desenvolvimento deste projeto. Como pede a orientação da disciplina, registramos aqui onde ele foi usado.

A IA gerou a maior parte do código e da documentação: a API (camadas, autenticação com JWT e perfis, validações, regras de análise das builds e dos itens contra cada inimigo, loja de skins e módulos do ERP), o site e o ERP (layout responsivo, traduções, telas de cadastro e consumo da API), o aplicativo (telas, traduções, armazenamento do token e cache offline), o banco de dados (script SQL, dados de exemplo e diagrama), a documentação (Swagger, coleção do Postman, documento de arquitetura e este README) e os textos das builds, das dicas e dos bônus das skins.

A ideia do sistema e as principais decisões foram nossas:

- o funcionamento: escolher o campeão e a rota, informar os inimigos e receber runas, itens e dicas;
- poder usar sem conta, com a opção de salvar as builds para quem se cadastra;
- o tema preto e dourado;
- os itens contra cada inimigo aparecendo automaticamente;
- transformar o ERP numa loja de skins de brincadeira.

Definimos as tecnologias junto com a IA. Rodamos e testamos o sistema no computador e no Android, apontamos os erros que encontramos (como a falha na instalação do banco no Windows) e pedimos as correções e os ajustes até chegar a esta versão.

Acompanhamos a construção passo a passo e fomos aprendendo enquanto cada parte era feita: como uma API REST é organizada em camadas, como o token JWT e os perfis protegem as rotas, por que usar consultas parametrizadas contra SQL Injection, como as media queries e o menu hambúrguer adaptam o layout, como separar os textos em arquivos de tradução, como o aplicativo consome a API e guarda dados para usar sem internet, e como uma compra no site vira venda, saída de estoque e lançamento no financeiro do ERP.
