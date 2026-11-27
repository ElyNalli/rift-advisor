/** Consultas do painel ERP (dashboard e telas iniciais dos módulos). Todas parametrizadas. */
const { db } = require('../../core/database');

const page = (sql, countSql, params, { limit, offset }) => ({
  rows: db.prepare(`${sql} LIMIT ? OFFSET ?`).all(...params, limit, offset),
  total: db.prepare(countSql).get(...params).n,
});

module.exports = {
  dashboard() {
    const one = (sql, ...p) => db.prepare(sql).get(...p);
    const month = new Date().toISOString().slice(0, 7);
    return {
      jogadores: one('SELECT COUNT(*) n FROM jogadores WHERE ativo = 1').n,
      usuarios: one("SELECT COUNT(*) n FROM usuarios WHERE perfil = 'jogador'").n,
      buildsSalvas: one('SELECT COUNT(*) n FROM builds_salvas').n,
      buildsCuradas: one('SELECT COUNT(*) n FROM builds_curadas').n,
      dicas: one('SELECT COUNT(*) n FROM dicas WHERE ativo = 1').n,
      parceiros: one('SELECT COUNT(*) n FROM parceiros WHERE ativo = 1').n,
      vendasMes: one("SELECT COUNT(*) n, ROUND(COALESCE(SUM(valor_total),0),2) total FROM vendas WHERE status <> 'CANCELADA' AND substr(data_venda,1,7) = ?", month),
      receber: one("SELECT ROUND(COALESCE(SUM(valor),0),2) total FROM contas WHERE tipo='RECEBER' AND status IN ('ABERTA','ATRASADA')").total,
      pagar: one("SELECT ROUND(COALESCE(SUM(valor),0),2) total FROM contas WHERE tipo='PAGAR' AND status IN ('ABERTA','ATRASADA')").total,
      contasAtrasadas: one("SELECT COUNT(*) n FROM contas WHERE status = 'ATRASADA' OR (status='ABERTA' AND data_vencimento < date('now'))").n,
      skinsVendidasMes: one(`SELECT COALESCE(SUM(vi.quantidade),0) n FROM vendas_itens vi JOIN vendas v ON v.id = vi.venda_id
        WHERE v.status <> 'CANCELADA' AND substr(v.data_venda,1,7) = ?`, month).n,
      topSkins: db.prepare(`SELECT p.id, p.campeao_id AS campeaoId, p.skin_num AS skinNum, p.nome, p.raridade, SUM(vi.quantidade) AS total
        FROM vendas_itens vi JOIN vendas v ON v.id = vi.venda_id JOIN produtos p ON p.id = vi.produto_id
        WHERE v.status <> 'CANCELADA' GROUP BY p.id ORDER BY total DESC, p.preco DESC LIMIT 5`).all(),
      estoqueBaixo: one('SELECT COUNT(*) n FROM vw_produtos WHERE ativo = 1 AND estoque <= 3').n,
      estoqueBaixoLista: db.prepare(`SELECT id, campeao_id AS campeaoId, skin_num AS skinNum, nome, raridade, estoque
        FROM vw_produtos WHERE ativo = 1 ORDER BY estoque ASC, nome LIMIT 5`).all(),
      topCampeoes: db.prepare('SELECT campeao_id AS id, COUNT(*) AS total FROM builds_salvas GROUP BY campeao_id ORDER BY total DESC LIMIT 5').all(),
      jogadoresPorElo: db.prepare('SELECT elo, COUNT(*) total FROM jogadores GROUP BY elo').all(),
      vendasPorDia: db.prepare(`SELECT data_venda AS dia, ROUND(SUM(valor_total),2) AS total FROM vendas
        WHERE status <> 'CANCELADA' AND data_venda >= date('now','-30 day') GROUP BY data_venda ORDER BY data_venda`).all(),
      ultimosLogs: db.prepare('SELECT acao, entidade, usuario_email AS usuario, criado_em AS data FROM logs ORDER BY id DESC LIMIT 6').all(),
    };
  },

  vendas(q, p) {
    return page(`SELECT v.*, j.nome AS jogador, (SELECT GROUP_CONCAT(pr.nome, ', ') FROM vendas_itens vi JOIN produtos pr ON pr.id = vi.produto_id WHERE vi.venda_id = v.id) AS itens,
      (SELECT pr.campeao_id || '#' || pr.skin_num FROM vendas_itens vi JOIN produtos pr ON pr.id = vi.produto_id WHERE vi.venda_id = v.id LIMIT 1) AS skin
      FROM vendas v JOIN jogadores j ON j.id = v.jogador_id WHERE j.nome LIKE ? ORDER BY v.data_venda DESC, v.id DESC`,
    'SELECT COUNT(*) n FROM vendas v JOIN jogadores j ON j.id = v.jogador_id WHERE j.nome LIKE ?', [`%${q}%`], p);
  },
  estoque() {
    return db.prepare(`SELECT id, campeao_id AS campeaoId, skin_num AS skinNum, nome, raridade, estoque AS saldo, vendidos,
      (SELECT MAX(data_movimento) FROM estoque_movimentos m WHERE m.produto_id = vw_produtos.id) AS ultimoMovimento
      FROM vw_produtos WHERE ativo = 1 ORDER BY estoque ASC, nome LIMIT 12`).all();
  },
  addMovimento({ produtoId, tipo, quantidade, motivo }, userId) {
    const info = db.prepare(`INSERT INTO estoque_movimentos (produto_id, tipo, quantidade, motivo, data_movimento, usuario_id)
      VALUES (?, ?, ?, ?, date('now'), ?)`).run(produtoId, tipo, quantidade, motivo, userId);
    return db.prepare('SELECT m.*, p.nome AS produto FROM estoque_movimentos m JOIN produtos p ON p.id = m.produto_id WHERE m.id = ?').get(info.lastInsertRowid);
  },
  /** Baixa de uma conta (marca como paga). Se for a conta a receber de uma venda em boleto, a venda também fica PAGA. */
  pagarConta(id) {
    const c = db.prepare('SELECT * FROM contas WHERE id = ?').get(id);
    if (!c) return null;
    db.prepare("UPDATE contas SET status = 'PAGA', data_pagamento = date('now') WHERE id = ?").run(id);
    if (c.tipo === 'RECEBER' && c.venda_id) db.prepare("UPDATE vendas SET status = 'PAGA' WHERE id = ? AND status = 'ABERTA'").run(c.venda_id);
    return db.prepare('SELECT * FROM contas WHERE id = ?').get(id);
  },
  contaById: (id) => db.prepare('SELECT * FROM contas WHERE id = ?').get(id),
  movimentos(q, p) {
    return page(`SELECT m.*, p.nome AS produto, p.campeao_id || '#' || p.skin_num AS skin FROM estoque_movimentos m JOIN produtos p ON p.id = m.produto_id
      WHERE p.nome LIKE ? ORDER BY m.data_movimento DESC, m.id DESC`,
    'SELECT COUNT(*) n FROM estoque_movimentos m JOIN produtos p ON p.id = m.produto_id WHERE p.nome LIKE ?', [`%${q}%`], p);
  },
  contas(q, tipo, p) {
    db.prepare("UPDATE contas SET status = 'ATRASADA' WHERE status = 'ABERTA' AND data_vencimento < date('now')").run();
    const params = [`%${q}%`, tipo || '%'];
    return page(`SELECT c.*, pa.nome_fantasia AS parceiro, j.nome AS jogador FROM contas c
      LEFT JOIN parceiros pa ON pa.id = c.parceiro_id LEFT JOIN jogadores j ON j.id = c.jogador_id
      WHERE c.descricao LIKE ? AND c.tipo LIKE ? ORDER BY c.data_vencimento DESC`,
    'SELECT COUNT(*) n FROM contas WHERE descricao LIKE ? AND tipo LIKE ?', params, p);
  },
  usuarios(q, p) {
    return page('SELECT id, nome, email, perfil, ativo, ultimo_login, criado_em FROM usuarios WHERE nome LIKE ? OR email LIKE ? ORDER BY id',
      'SELECT COUNT(*) n FROM usuarios WHERE nome LIKE ? OR email LIKE ?', [`%${q}%`, `%${q}%`], p);
  },
  logs(q, acao, p) {
    const params = [`%${q}%`, acao || '%'];
    return page('SELECT * FROM logs WHERE COALESCE(usuario_email, \'\') LIKE ? AND acao LIKE ? ORDER BY id DESC',
      'SELECT COUNT(*) n FROM logs WHERE COALESCE(usuario_email, \'\') LIKE ? AND acao LIKE ?', params, p);
  },
};
