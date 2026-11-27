# Diagrama Entidade-Relacionamento — Rift Advisor ERP

Imagem: [`der.png`](der.png). O mesmo diagrama em Mermaid (renderiza no GitHub e em https://mermaid.live):

```mermaid
erDiagram
    USUARIOS ||--o{ LOGS : "registra"
    USUARIOS ||--o{ BUILDS_SALVAS : "salva"
    JOGADORES |o--o| USUARIOS : "conta de acesso"
    JOGADORES ||--o{ VENDAS : "compra"
    USUARIOS ||--o{ VENDAS : "vende"
    VENDAS ||--|{ VENDAS_ITENS : "contém"
    PRODUTOS ||--o{ VENDAS_ITENS : "vendido em"
    PRODUTOS ||--o{ ESTOQUE_MOVIMENTOS : "movimenta"
    PARCEIROS |o--o{ PRODUTOS : "ateliê cria a skin"
    PARCEIROS |o--o{ CONTAS : "a pagar"
    JOGADORES |o--o{ CONTAS : "a receber"
    VENDAS |o--o{ CONTAS : "gera"
    BUILDS_CURADAS }o..o{ DICAS : "mesmo campeao_id"

    USUARIOS {
        int id PK
        varchar nome
        varchar email UK
        varchar senha_hash
        varchar perfil "admin|editor|financeiro|jogador"
        int jogador_id FK
        bool ativo
        datetime ultimo_login
    }
    LOGS {
        int id PK
        int usuario_id FK
        varchar acao "LOGIN|INCLUIR|ALTERAR|EXCLUIR..."
        varchar entidade
        int entidade_id
        text detalhes
        varchar ip
        datetime criado_em
    }
    JOGADORES {
        int id PK
        varchar nome
        varchar email UK
        char cpf UK
        date data_nascimento
        int nivel_conta
        varchar elo
        varchar rota_principal
        char cep
        varchar cidade
        char uf
        bool ativo
    }
    PARCEIROS {
        int id PK
        varchar razao_social
        varchar nome_fantasia
        char cnpj UK
        varchar tipo "ATELIE|ARTISTA|PATROCINADOR|STREAMER"
        varchar email
        date data_inicio
        real comissao_percentual
    }
    PRODUTOS {
        int id PK
        varchar campeao_id "id Data Dragon"
        int skin_num "imagem oficial"
        varchar nome
        varchar raridade "COMUM|EPICA|LENDARIA|ULTIMATE"
        real preco
        int parceiro_id FK
        varchar bonus_pt "bonus ironico"
        varchar bonus_en
        varchar bonus_es
        bool ativo
    }
    VENDAS {
        int id PK
        int jogador_id FK
        int vendedor_id FK
        date data_venda
        varchar status
        varchar forma_pagamento "PIX|BOLETO"
        varchar canal "SITE|APP|ERP"
        real valor_total
    }
    VENDAS_ITENS {
        int id PK
        int venda_id FK
        int produto_id FK
        int quantidade
        real preco_unitario
    }
    ESTOQUE_MOVIMENTOS {
        int id PK
        int produto_id FK
        varchar tipo "ENTRADA|SAIDA|AJUSTE"
        int quantidade
        date data_movimento
    }
    CONTAS {
        int id PK
        varchar tipo "PAGAR|RECEBER"
        varchar descricao
        real valor
        date data_vencimento
        varchar status
        int parceiro_id FK
        int jogador_id FK
        int venda_id FK
    }
    BUILDS_CURADAS {
        int id PK
        varchar campeao_id "id Data Dragon"
        varchar rota
        varchar perfil
        json feiticos
        json runas
        json itens
        json counters
    }
    DICAS {
        int id PK
        varchar campeao_id
        varchar inimigo_id
        varchar tipo "JOGAR|CONTRA|MATCHUP"
        text texto_pt
        text texto_en
        text texto_es
    }
    BUILDS_SALVAS {
        int id PK
        int usuario_id FK
        varchar campeao_id
        varchar rota
        json inimigos
        varchar nome
        varchar observacao
    }
```

## Módulos
| Módulo | Tabelas |
|---|---|
| Núcleo (autenticação, perfis, log) | `usuarios`, `logs` |
| Cadastros | `jogadores` (clientes), `parceiros` (fornecedores = ateliês), `produtos` (skins) + view `vw_produtos` (saldo e vendidos) |
| Conteúdo | `builds_curadas`, `dicas`, `builds_salvas` |
| Vendas/Pedidos | `vendas`, `vendas_itens` |
| Estoque | `estoque_movimentos` |
| Financeiro | `contas` (a pagar / a receber) |

## Fluxo da loja de skins → ERP
Uma compra (`POST /api/loja/compras`) grava, numa única transação:
1. **Vendas:** `vendas` + `vendas_itens`. Pix entra como PAGA; boleto entra como ABERTA.
2. **Estoque:** `estoque_movimentos` com uma SAÍDA por skin vendida.
3. **Financeiro:** `contas` RECEBER do jogador e `contas` PAGAR com a comissão do ateliê.

Quando o financeiro dá baixa numa conta a receber de boleto (`PATCH /api/erp/financeiro/{id}/pagar`), a venda passa para PAGA.
