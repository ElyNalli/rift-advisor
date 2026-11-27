# Lista de prints

Coloque cada print na pasta do exercício correspondente (`ex1`, `ex2`...). Vale dar nomes que expliquem o que aparece, como `01-inicio-celular.png` e `02-inicio-tablet.png`, para o professor entender sem abrir um por um.

Antes de começar, rode `npm run db:reset` na pasta `api` para ter os dados de exemplo limpos. No Windows, Win + Shift + S tira print de uma parte da tela.

## ex1 - Aplicação web responsiva

Use o modo de dispositivo do navegador (F12 e depois Ctrl + Shift + M) para trocar a largura da tela.

- [ ] Página inicial no celular (375px), no tablet (768px) e no desktop (1280px)
- [ ] Lista de campeões nas três larguras, mostrando a grade mudando de colunas
- [ ] Menu hambúrguer aberto no celular
- [ ] Tabela de jogadores do ERP no celular, virando cartões (sem rolagem para o lado)
- [ ] Página de análise e página "Sobre e contato" no celular

## ex2 - Internacionalização do site

- [ ] A mesma página (por exemplo, a análise da Jinx) em português, inglês e espanhol
- [ ] O seletor de idioma aberto no cabeçalho
- [ ] Outra página depois de navegar, mostrando que o idioma escolhido continuou
- [ ] Financeiro do ERP em português e em inglês, mostrando a diferença nas datas e na moeda
- [ ] Mensagens de validação do formulário "Criar conta" em inglês

## ex3 - Módulo de cadastro

Entre como admin@riftadvisor.dev / Admin@123 e abra ERP > Jogadores.

- [ ] Listagem com pesquisa e filtro aplicados, mostrando a paginação
- [ ] Formulário de inclusão com erros (e-mail e CPF inválidos)
- [ ] Formulário preenchido, com cidade e UF vindas do CEP 01001-000
- [ ] Mensagem de sucesso depois de salvar
- [ ] Tela de edição de um jogador
- [ ] Janela de confirmação da exclusão
- [ ] Erro de e-mail já cadastrado (validação da API)

## ex4 - API REST

- [ ] Swagger aberto em http://localhost:3000/api/docs
- [ ] Postman com a coleção `docs/postman/rift-advisor.postman_collection.json` executada (Run collection), mostrando os testes passando
- [ ] Login devolvendo o token
- [ ] POST de jogador com resposta 201
- [ ] Requisição com dados inválidos e resposta 400
- [ ] Requisição sem token com resposta 401
- [ ] DELETE com resposta 204 e GET do mesmo id com resposta 404

## ex5 - Internacionalização do aplicativo

No emulador, troque o idioma em Configurações do Android > Sistema > Idiomas.

- [ ] Tela de login e lista de campeões com o aparelho em português, em inglês e em espanhol
- [ ] Tela de configurações do app com a escolha de idioma
- [ ] Tela de análise traduzida
- [ ] Ícone com o nome do app traduzido (só aparece na versão gerada com `npx expo run:android`)

## ex6 - Site consumindo a API

- [ ] DevTools, aba Network, mostrando uma requisição com o cabeçalho Authorization
- [ ] Barra de carregamento no topo durante uma requisição
- [ ] Mensagem de erro com a API desligada
- [ ] Tela de login com o aviso de sessão expirada ou de login necessário
- [ ] Análise de um campeão com inimigos, mostrando a build adaptada e os itens contra cada inimigo

## ex7 - Aplicativo consumindo a API

- [ ] Tela de login
- [ ] Lista de campeões com as builds salvas embaixo da pesquisa
- [ ] Tela de análise (detalhe) com a build adaptada
- [ ] Formulário de salvar build e de editar build
- [ ] Confirmação de exclusão de build
- [ ] Faixa vermelha de "sem conexão" com o modo avião ligado
- [ ] Loja de skins e tela "Minhas skins"

## ex9 - Estrutura de ERP

- [ ] Tela de login
- [ ] Painel com os indicadores, mostrando o menu lateral e o usuário logado no cabeçalho
- [ ] Compra de uma skin no site (janela de pagamento) e a tela "Minhas skins"
- [ ] Vendas com o pedido feito na loja
- [ ] Estoque com a saída da skin e a janela de reposição
- [ ] Financeiro com o botão "Dar baixa" e a conta já paga
- [ ] Cadastro de parceiros e cadastro de skins (formulário com a imagem da skin)
- [ ] Menu de um usuário do perfil financeiro, mostrando que ele vê menos módulos
- [ ] Log de ações com login, inclusão, exclusão e compra
- [ ] ERP no celular e em inglês
