# Rift Advisor — API REST

Base URL: `http://localhost:3000/api` · Swagger: `http://localhost:3000/api/docs` · OpenAPI: [`docs/openapi.yaml`](docs/openapi.yaml)

```bash
npm install
npm start          # cria o banco SQLite na primeira execução
npm run db:reset   # recria o banco com os dados iniciais
```
Variáveis opcionais (`.env`, veja `.env.example`): `PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`.

## Arquitetura (MVC em camadas)
```
src/
├── core/        núcleo: banco, JWT/perfis, i18n, erros, validação, log, repositório base
├── modules/     um módulo por domínio: *.routes.js → *.controller → *.service → *.repository
│   ├── auth/  jogadores/  parceiros/  conteudo/  builds-salvas/  lol/  erp/
├── database/    schema.sql, seed.js, content/ (builds, dicas, catálogo de reserva)
└── i18n/        mensagens da API em pt-BR, en-US e es-ES
```
Todas as consultas SQL são **parametrizadas** (prepared statements).

## Autenticação
```http
POST /api/auth/login
Content-Type: application/json

{ "email": "admin@riftadvisor.dev", "senha": "Admin@123" }
```
```json
200 OK
{ "token": "eyJhbGciOi...", "tokenType": "Bearer", "expiresAt": "2026-11-14T15:10:00.000Z",
  "usuario": { "id": 1, "nome": "Administrador", "email": "admin@riftadvisor.dev", "perfil": "admin" } }
```
Envie `Authorization: Bearer <token>` nas próximas requisições. O idioma das mensagens vem de `Accept-Language` ou de `?lang=en`.

## Recurso principal: `/api/jogadores` (perfis admin e editor)

| Método | Rota | Sucesso | Erros |
|---|---|---|---|
| GET | `/jogadores?q=&elo=&rota=&uf=&sort=-nivelConta&page=1&limit=10` | 200 | 401, 403 |
| GET | `/jogadores/{id}` | 200 | 404 |
| POST | `/jogadores` | 201 + `Location` | 400, 409 |
| PUT | `/jogadores/{id}` | 200 | 400, 404, 409 |
| PATCH | `/jogadores/{id}` | 200 | 400, 404 |
| DELETE | `/jogadores/{id}` | 204 | 404, 409 (tem vendas) |

**Exemplo — incluir**
```http
POST /api/jogadores
Authorization: Bearer <token>
Content-Type: application/json

{ "nome": "Ana Souza", "email": "ana@exemplo.com", "cpf": "529.982.247-25", "dataNascimento": "2000-05-10",
  "nivelConta": 230, "elo": "OURO", "rotaPrincipal": "MID", "cep": "01001-000", "cidade": "São Paulo", "uf": "SP" }
```
```json
201 Created
Location: /api/jogadores/23
{ "id": 23, "nome": "Ana Souza", "email": "ana@exemplo.com", "cpf": "52998224725", "dataNascimento": "2000-05-10",
  "nivelConta": 230, "elo": "OURO", "rotaPrincipal": "MID", "cep": "01001000", "cidade": "São Paulo", "uf": "SP",
  "ativo": true, "criadoEm": "2026-11-14 13:10:32", "atualizadoEm": "2026-11-14 13:10:32" }
```

**Exemplo — listar**
```json
GET /api/jogadores?elo=OURO&limit=2   → 200
{ "data": [ { "id": 4, "nome": "Diego Rocha", "...": "..." } ],
  "pagination": { "page": 1, "limit": 2, "total": 3, "totalPages": 2 } }
```

**Erro de validação (formato padrão)**
```json
400 Bad Request
{ "error": { "status": 400, "code": "VALIDATION_ERROR", "message": "Dados inválidos. Corrija os campos destacados.",
  "details": [ { "field": "cpf", "code": "INVALID_CPF", "message": "CPF inválido." },
               { "field": "elo", "code": "INVALID_OPTION", "message": "Opção inválida para elo." } ] } }
```
Outros: `401 TOKEN_MISSING | TOKEN_EXPIRED | INVALID_CREDENTIALS`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 EMAIL_IN_USE | CPF_IN_USE | IN_USE`, `500 INTERNAL_ERROR`.

## Demais endpoints
| Grupo | Rotas | Acesso |
|---|---|---|
| Auth | `POST /auth/login`, `POST /auth/registrar`, `GET /auth/me` | público / logado |
| LoL | `GET /lol/campeoes`, `GET /lol/campeoes/{id}`, `GET /lol/catalogo`, `GET /lol/analise?campeao=Garen&rota=TOP&inimigos=Teemo,Morgana` | público |
| Builds salvas | `GET/POST /me/builds`, `GET/PUT/DELETE /me/builds/{id}` | logado (só as próprias) |
| Loja (lúdica) | `GET /loja/skins?campeao=Ahri`, `POST /loja/compras`, `GET /loja/minhas-skins` | vitrine pública; compra e coleção para jogador logado |
| Skins (produtos) | CRUD em `/produtos`; `GET /lol/campeoes/{id}/skins` (skins oficiais) | admin, financeiro |
| Parceiros | CRUD em `/parceiros` | admin, financeiro |
| Conteúdo | CRUD em `/conteudo/builds` e `/conteudo/dicas` | admin, editor |
| ERP | `GET /erp/dashboard`, `/erp/vendas`, `/erp/estoque`, `GET/POST /erp/estoque/movimentos`, `GET /erp/financeiro`, `PATCH /erp/financeiro/{id}/pagar`, `/erp/usuarios`, `/erp/logs` | conforme o perfil |

**Exemplo — análise**
```http
GET /api/lol/analise?campeao=Leona&rota=SUPPORT&inimigos=Morgana,Jinx&lang=pt-BR
```
```json
{ "champion": { "id": "Leona", "name": "Leona" }, "role": "SUPPORT", "source": "curated",
  "runes": { "primary": { "keystone": { "id": 8439, "name": "Pós-Choque" } } },
  "items": { "core": [ { "id": 3190, "name": "Medalhão dos Solari de Ferro" } ], "situational": [] },
  "enemies": [ { "champion": { "id": "Morgana" }, "threat": "high", "tips": [
      { "type": "matchup", "text": "Espere o Escudo Negro da Morgana ser usado antes de entrar com o E." },
      { "type": "interaction", "text": "Cuidado: o Escudo Negro da Morgana (E) anula seus controles..." } ] } ] }
```

**Exemplo — compra na loja (pagamento simulado)**
```http
POST /api/loja/compras
Authorization: Bearer <token de um jogador>
Content-Type: application/json

{ "itens": [16], "pagamento": "BOLETO", "canal": "SITE" }
```
```json
201 Created
{ "id": 20, "data": "2026-11-15", "status": "ABERTA", "pagamento": "BOLETO", "total": 59.9,
  "itens": [ { "id": 16, "nome": "Foxfire Ahri", "raridade": "LENDARIA", "bonus": "Reduz em 0% o tempo de recarga. Mas o brilho é lindo." } ],
  "simulado": true }
```
Erros: `403 ONLY_PLAYERS_BUY` (conta que não é de jogador), `409 ALREADY_OWNED` (skin que o jogador já tem), `409 OUT_OF_STOCK` (esgotada), `404 PRODUCT_NOT_FOUND`.
