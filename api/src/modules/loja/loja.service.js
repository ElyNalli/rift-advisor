/**
 * LOJA DE SKINS (lúdica, pagamento simulado) — é aqui que o site/app alimenta o ERP:
 * uma compra gera, numa única transação:
 *   VENDAS (pedido + itens)  ->  ESTOQUE (saída)  ->  FINANCEIRO (conta a receber + comissão a pagar ao ateliê)
 */
const dd = require('../lol/ddragon.service');
const { db, transaction } = require('../../core/database');
const { validate } = require('../../core/validators');
const { AppError, badRequest, conflict } = require('../../core/errors');

const pickBonus = (p, lang) => (lang === 'en-US' ? p.bonus_en : lang === 'es-ES' ? (p.bonus_es || p.bonus_en) : p.bonus_pt);

/** IDs das skins que o jogador já tem (compras não canceladas) */
function ownedIds(jogadorId) {
  if (!jogadorId) return new Set();
  return new Set(db.prepare(`SELECT DISTINCT vi.produto_id AS id FROM vendas_itens vi JOIN vendas v ON v.id = vi.venda_id
    WHERE v.jogador_id = ? AND v.status <> 'CANCELADA'`).all(jogadorId).map((r) => r.id));
}

function jogadorDoUsuario(userId) {
  const u = db.prepare('SELECT perfil, jogador_id FROM usuarios WHERE id = ?').get(userId);
  return u && u.perfil === 'jogador' ? u.jogador_id : null;
}

/** Nome oficial traduzido (Data Dragon); usa o nome de reserva se estiver offline */
async function officialNames(rows, lang) {
  const names = new Map();
  for (const champ of [...new Set(rows.map((r) => r.campeao_id))]) {
    const skins = await dd.getChampionSkins(champ, lang).catch(() => []);
    skins.forEach((s) => names.set(`${champ}#${s.num}`, s.name));
  }
  return names;
}

async function toSkin(rows, lang, owned) {
  const names = await officialNames(rows, lang);
  const champs = await dd.getChampionMap(lang);
  return rows.map((p) => ({
    id: p.id,
    campeaoId: p.campeao_id,
    campeaoNome: champs.get(p.campeao_id.toLowerCase())?.name || p.campeao_id,
    skinNum: p.skin_num,
    nome: names.get(`${p.campeao_id}#${p.skin_num}`) || p.nome,
    raridade: p.raridade,
    preco: p.preco,
    bonus: pickBonus(p, lang),
    estoque: p.estoque,
    esgotada: p.estoque <= 0,
    jaPossui: owned.has(p.id),
    imagem: dd.skinImages(p.campeao_id, p.skin_num),
  }));
}

module.exports = {
  /** Vitrine: skins ativas (opcionalmente de um campeão) */
  async listSkins({ campeao, user, lang }) {
    const rows = campeao
      ? db.prepare('SELECT * FROM vw_produtos WHERE ativo = 1 AND lower(campeao_id) = lower(?) ORDER BY preco').all(String(campeao))
      : db.prepare('SELECT * FROM vw_produtos WHERE ativo = 1 ORDER BY campeao_id, preco').all();
    const owned = ownedIds(user ? jogadorDoUsuario(user.id) : null);
    return { data: await toSkin(rows, lang, owned), simulado: true };
  },

  /** Compra: { itens: [produtoId], pagamento: 'PIX' | 'BOLETO', canal: 'SITE' | 'APP' } */
  async comprar(body, user, lang) {
    const { data, errors } = validate({
      itens: { type: 'array', required: true, maxItems: 10 },
      pagamento: { type: 'enum', required: true, values: ['PIX', 'BOLETO'] },
      canal: { type: 'enum', values: ['SITE', 'APP'], default: 'SITE' },
    }, body);
    if (data.itens && (!data.itens.length || !data.itens.every((i) => Number.isInteger(Number(i))))) errors.push({ field: 'itens', code: 'INVALID_LIST' });
    if (errors.length) throw badRequest(errors);

    const jogadorId = jogadorDoUsuario(user.id);
    if (!jogadorId) throw new AppError(403, 'ONLY_PLAYERS_BUY');
    const ids = [...new Set(data.itens.map(Number))];
    const owned = ownedIds(jogadorId);

    const vendaId = transaction(() => {
      const produtos = ids.map((id) => {
        const p = db.prepare('SELECT * FROM vw_produtos WHERE id = ?').get(id);
        if (!p || !p.ativo) throw new AppError(404, 'PRODUCT_NOT_FOUND');
        if (owned.has(p.id)) throw conflict('ALREADY_OWNED', [{ field: 'itens', code: 'ALREADY_OWNED' }]);
        if (p.estoque <= 0) throw conflict('OUT_OF_STOCK', [{ field: 'itens', code: 'OUT_OF_STOCK' }]);
        return p;
      });
      const total = Math.round(produtos.reduce((s, p) => s + p.preco, 0) * 100) / 100;
      const pix = data.pagamento === 'PIX';
      // 1) VENDAS: pedido + itens
      const venda = db.prepare(`INSERT INTO vendas (jogador_id, vendedor_id, data_venda, status, forma_pagamento, canal, valor_total)
        VALUES (?, NULL, date('now'), ?, ?, ?, ?)`).run(jogadorId, pix ? 'PAGA' : 'ABERTA', data.pagamento, data.canal || 'SITE', total);
      const id = venda.lastInsertRowid;
      for (const p of produtos) {
        db.prepare('INSERT INTO vendas_itens (venda_id, produto_id, quantidade, preco_unitario) VALUES (?, ?, 1, ?)').run(id, p.id, p.preco);
        // 2) ESTOQUE: baixa
        db.prepare("INSERT INTO estoque_movimentos (produto_id, tipo, quantidade, motivo, data_movimento, usuario_id) VALUES (?, 'SAIDA', 1, ?, date('now'), ?)")
          .run(p.id, `Venda #${id}`, user.id);
        // 3b) FINANCEIRO: comissão do ateliê (conta a pagar)
        const par = p.parceiro_id ? db.prepare('SELECT comissao_percentual FROM parceiros WHERE id = ?').get(p.parceiro_id) : null;
        if (par && par.comissao_percentual > 0) {
          db.prepare(`INSERT INTO contas (tipo, descricao, valor, data_vencimento, status, parceiro_id, venda_id)
            VALUES ('PAGAR', ?, ?, date('now', '+30 day'), 'ABERTA', ?, ?)`)
            .run(`Comissão do ateliê - venda #${id}`, Math.round(p.preco * par.comissao_percentual) / 100, p.parceiro_id, id);
        }
      }
      // 3a) FINANCEIRO: conta a receber (Pix = paga na hora; boleto = vence em 3 dias)
      db.prepare(`INSERT INTO contas (tipo, descricao, valor, data_vencimento, data_pagamento, status, jogador_id, venda_id)
        VALUES ('RECEBER', ?, ?, ${pix ? "date('now')" : "date('now', '+3 day')"}, ${pix ? "date('now')" : 'NULL'}, ?, ?, ?)`)
        .run(`Venda #${id} - ${produtos.map((p) => p.nome).join(', ')}`, total, pix ? 'PAGA' : 'ABERTA', jogadorId, id);
      return id;
    });
    return this.pedido(vendaId, lang);
  },

  async pedido(vendaId, lang) {
    const v = db.prepare('SELECT * FROM vendas WHERE id = ?').get(vendaId);
    const itens = db.prepare('SELECT p.* FROM vendas_itens vi JOIN vw_produtos p ON p.id = vi.produto_id WHERE vi.venda_id = ?').all(vendaId);
    return {
      id: v.id, data: v.data_venda, status: v.status, pagamento: v.forma_pagamento, canal: v.canal, total: v.valor_total,
      itens: await toSkin(itens, lang, new Set(itens.map((i) => i.id))),
      simulado: true,
    };
  },

  /** Skins compradas pelo jogador logado */
  async minhasSkins(user, lang) {
    const jogadorId = jogadorDoUsuario(user.id);
    if (!jogadorId) return { data: [] };
    const rows = db.prepare(`SELECT p.*, v.id AS venda_id, v.data_venda, v.status AS venda_status, v.forma_pagamento, vi.preco_unitario
      FROM vendas v JOIN vendas_itens vi ON vi.venda_id = v.id JOIN vw_produtos p ON p.id = vi.produto_id
      WHERE v.jogador_id = ? AND v.status <> 'CANCELADA' ORDER BY v.data_venda DESC, v.id DESC`).all(jogadorId);
    const skins = await toSkin(rows, lang, new Set(rows.map((r) => r.id)));
    return {
      data: skins.map((s, i) => ({ ...s, venda: { id: rows[i].venda_id, data: rows[i].data_venda, status: rows[i].venda_status, pagamento: rows[i].forma_pagamento, valorPago: rows[i].preco_unitario } })),
    };
  },
};
