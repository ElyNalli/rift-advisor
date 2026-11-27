-- =====================================================================
--  Rift Advisor - Script de criação do banco de dados (SQLite)
--  Compatível com SQLite 3 (o banco é criado automaticamente ao iniciar a API).
-- =====================================================================
PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------
-- NÚCLEO: usuários, perfis e log de ações
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  nome           VARCHAR(120) NOT NULL,
  email          VARCHAR(160) NOT NULL UNIQUE,
  senha_hash     VARCHAR(100) NOT NULL,
  perfil         VARCHAR(20)  NOT NULL DEFAULT 'jogador'
                 CHECK (perfil IN ('admin','editor','financeiro','jogador')),
  jogador_id     INTEGER REFERENCES jogadores(id) ON DELETE SET NULL,
  ativo          INTEGER NOT NULL DEFAULT 1,
  ultimo_login   DATETIME,
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS logs (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id     INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  usuario_email  VARCHAR(160),
  acao           VARCHAR(30) NOT NULL,          -- LOGIN, LOGIN_FALHOU, INCLUIR, ALTERAR, EXCLUIR, REGISTRAR
  entidade       VARCHAR(40),
  entidade_id    INTEGER,
  detalhes       TEXT,
  ip             VARCHAR(60),
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- MÓDULO CADASTROS
-- ---------------------------------------------------------------------
-- Clientes  -> jogadores
CREATE TABLE IF NOT EXISTS jogadores (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  nome             VARCHAR(120) NOT NULL,
  email            VARCHAR(160) NOT NULL UNIQUE,
  cpf              CHAR(11) UNIQUE,
  data_nascimento  DATE NOT NULL,
  nivel_conta      INTEGER NOT NULL DEFAULT 1 CHECK (nivel_conta BETWEEN 1 AND 3000),
  elo              VARCHAR(20) NOT NULL
                   CHECK (elo IN ('FERRO','BRONZE','PRATA','OURO','PLATINA','ESMERALDA','DIAMANTE','MESTRE','GRAO_MESTRE','DESAFIANTE')),
  rota_principal   VARCHAR(10) NOT NULL CHECK (rota_principal IN ('TOP','JUNGLE','MID','ADC','SUPPORT')),
  cep              CHAR(8),
  cidade           VARCHAR(80),
  uf               CHAR(2),
  ativo            INTEGER NOT NULL DEFAULT 1,
  criado_em        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Fornecedores -> parceiros (ateliês e artistas que criam as skins, patrocinadores, streamers)
CREATE TABLE IF NOT EXISTS parceiros (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  razao_social         VARCHAR(150) NOT NULL,
  nome_fantasia        VARCHAR(120),
  cnpj                 CHAR(14) NOT NULL UNIQUE,
  tipo                 VARCHAR(20) NOT NULL CHECK (tipo IN ('ATELIE','ARTISTA','PATROCINADOR','STREAMER')),
  email                VARCHAR(160) NOT NULL,
  telefone             VARCHAR(20),
  data_inicio          DATE NOT NULL,
  comissao_percentual  REAL NOT NULL DEFAULT 0 CHECK (comissao_percentual BETWEEN 0 AND 100),
  cep                  CHAR(8),
  cidade               VARCHAR(80),
  uf                   CHAR(2),
  ativo                INTEGER NOT NULL DEFAULT 1,
  criado_em            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Produtos -> skins da loja (lúdica: os "bônus" são irônicos e o pagamento é simulado)
CREATE TABLE IF NOT EXISTS produtos (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  campeao_id       VARCHAR(40) NOT NULL,            -- id do Data Dragon (ex.: "Ahri")
  skin_num         INTEGER NOT NULL,                -- número da skin no Data Dragon (imagem oficial)
  nome             VARCHAR(120) NOT NULL,           -- nome de reserva (online vem o nome oficial traduzido)
  raridade         VARCHAR(10) NOT NULL CHECK (raridade IN ('COMUM','EPICA','LENDARIA','ULTIMATE')),
  preco            REAL NOT NULL CHECK (preco > 0),
  parceiro_id      INTEGER REFERENCES parceiros(id) ON DELETE SET NULL,   -- ateliê que fornece a skin
  bonus_pt         VARCHAR(200) NOT NULL,           -- "bônus" irônico
  bonus_en         VARCHAR(200) NOT NULL,
  bonus_es         VARCHAR(200),
  ativo            INTEGER NOT NULL DEFAULT 1,
  criado_em        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (campeao_id, skin_num)
);

-- ---------------------------------------------------------------------
-- MÓDULO CONTEÚDO (builds curadas e dicas de confronto)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS builds_curadas (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  campeao_id         VARCHAR(40) NOT NULL,          -- id do Data Dragon (ex.: "LeeSin")
  rota               VARCHAR(10) NOT NULL CHECK (rota IN ('TOP','JUNGLE','MID','ADC','SUPPORT')),
  perfil             VARCHAR(20) NOT NULL,          -- marksman, fighter, mage, tank, enchanter, assassin, supporttank
  feiticos           TEXT NOT NULL,                 -- JSON: ["SummonerFlash","SummonerDot"]
  runas              TEXT NOT NULL,                 -- JSON: {primaryPath, keystone, primary[], secondaryPath, secondary[]}
  ordem_habilidades  VARCHAR(30) NOT NULL,
  itens              TEXT NOT NULL,                 -- JSON: {start[], boots, core[]}
  counters           TEXT NOT NULL DEFAULT '[]',    -- JSON: ids de campeões fortes contra este
  criado_em          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (campeao_id, rota)
);

CREATE TABLE IF NOT EXISTS dicas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  campeao_id     VARCHAR(40) NOT NULL,
  inimigo_id     VARCHAR(40),                       -- preenchido só em tipo MATCHUP
  tipo           VARCHAR(10) NOT NULL CHECK (tipo IN ('JOGAR','CONTRA','MATCHUP')),
  texto_pt       TEXT NOT NULL,
  texto_en       TEXT NOT NULL,
  texto_es       TEXT,
  ativo          INTEGER NOT NULL DEFAULT 1,
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_dicas_campeao ON dicas (campeao_id, tipo);

-- Builds salvas pelos jogadores logados
CREATE TABLE IF NOT EXISTS builds_salvas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  campeao_id     VARCHAR(40) NOT NULL,
  rota           VARCHAR(10) NOT NULL CHECK (rota IN ('TOP','JUNGLE','MID','ADC','SUPPORT')),
  inimigos       TEXT NOT NULL DEFAULT '[]',        -- JSON com até 5 ids
  nome           VARCHAR(80) NOT NULL,
  observacao     VARCHAR(500),
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_builds_salvas_usuario ON builds_salvas (usuario_id);

-- ---------------------------------------------------------------------
-- MÓDULO VENDAS / PEDIDOS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vendas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  jogador_id     INTEGER NOT NULL REFERENCES jogadores(id),
  vendedor_id    INTEGER REFERENCES usuarios(id),
  data_venda     DATE NOT NULL,
  status         VARCHAR(15) NOT NULL DEFAULT 'ABERTA' CHECK (status IN ('ABERTA','PAGA','CANCELADA')),
  forma_pagamento VARCHAR(10) NOT NULL DEFAULT 'PIX' CHECK (forma_pagamento IN ('PIX','BOLETO')),
  canal          VARCHAR(10) NOT NULL DEFAULT 'SITE' CHECK (canal IN ('SITE','APP','ERP')),
  valor_total    REAL NOT NULL DEFAULT 0,
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vendas_itens (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  venda_id       INTEGER NOT NULL REFERENCES vendas(id) ON DELETE CASCADE,
  produto_id     INTEGER NOT NULL REFERENCES produtos(id),
  quantidade     INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unitario REAL NOT NULL
);

-- ---------------------------------------------------------------------
-- MÓDULO ESTOQUE
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estoque_movimentos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  produto_id     INTEGER NOT NULL REFERENCES produtos(id),
  tipo           VARCHAR(10) NOT NULL CHECK (tipo IN ('ENTRADA','SAIDA','AJUSTE')),
  quantidade     INTEGER NOT NULL,
  motivo         VARCHAR(200),
  data_movimento DATE NOT NULL,
  usuario_id     INTEGER REFERENCES usuarios(id),
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- MÓDULO FINANCEIRO (contas a pagar e a receber)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contas (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo             VARCHAR(10) NOT NULL CHECK (tipo IN ('PAGAR','RECEBER')),
  descricao        VARCHAR(200) NOT NULL,
  valor            REAL NOT NULL CHECK (valor > 0),
  data_vencimento  DATE NOT NULL,
  data_pagamento   DATE,
  status           VARCHAR(10) NOT NULL DEFAULT 'ABERTA' CHECK (status IN ('ABERTA','PAGA','ATRASADA','CANCELADA')),
  parceiro_id      INTEGER REFERENCES parceiros(id) ON DELETE SET NULL,
  jogador_id       INTEGER REFERENCES jogadores(id) ON DELETE SET NULL,
  venda_id         INTEGER REFERENCES vendas(id) ON DELETE SET NULL,
  criado_em        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- VIEW: skins com saldo de estoque, quantidade vendida e nome do ateliê
-- ---------------------------------------------------------------------
CREATE VIEW IF NOT EXISTS vw_produtos AS
SELECT p.*,
       pa.nome_fantasia AS parceiro_nome,
       COALESCE((SELECT SUM(CASE WHEN m.tipo = 'SAIDA' THEN -m.quantidade ELSE m.quantidade END)
                 FROM estoque_movimentos m WHERE m.produto_id = p.id), 0) AS estoque,
       COALESCE((SELECT SUM(vi.quantidade) FROM vendas_itens vi JOIN vendas v ON v.id = vi.venda_id
                 WHERE vi.produto_id = p.id AND v.status <> 'CANCELADA'), 0) AS vendidos
FROM produtos p
LEFT JOIN parceiros pa ON pa.id = p.parceiro_id;
