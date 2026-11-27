/**
 * Dados iniciais (seed): usuários de cada perfil, jogadores, parceiros, produtos,
 * vendas, estoque, contas e o conteúdo curado (builds + dicas).
 */
const bcrypt = require('bcryptjs');
const builds = require('./content/builds');
const dicas = require('./content/dicas');
const { SKINS, BONUS, STOCK, PRICES } = require('./content/skins');

// Gera CPF/CNPJ válidos a partir de uma base numérica (somente para dados de exemplo)
function makeCPF(base) {
  const d = String(base).padStart(9, '0').slice(0, 9).split('').map(Number);
  const dv = (arr) => { const s = arr.reduce((a, n, i) => a + n * (arr.length + 1 - i), 0); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  d.push(dv(d)); d.push(dv(d));
  return d.join('');
}
function makeCNPJ(base) {
  const d = (String(base).padStart(8, '0').slice(0, 8) + '0001').split('').map(Number);
  const dv = (arr, w) => { const s = arr.reduce((a, n, i) => a + n * w[i], 0); const r = s % 11; return r < 2 ? 0 : 11 - r; };
  d.push(dv(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]));
  d.push(dv(d, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]));
  return d.join('');
}

const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const daysAhead = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

function run(db) {
  const tx = db.transaction(() => {
    // ---------------- jogadores (clientes) ----------------
    const elos = ['FERRO', 'BRONZE', 'PRATA', 'OURO', 'PLATINA', 'ESMERALDA', 'DIAMANTE', 'MESTRE', 'GRAO_MESTRE', 'DESAFIANTE'];
    const rotas = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];
    const cidades = [['01001000', 'São Paulo', 'SP'], ['20040002', 'Rio de Janeiro', 'RJ'], ['30130010', 'Belo Horizonte', 'MG'],
      ['80010000', 'Curitiba', 'PR'], ['90010150', 'Porto Alegre', 'RS'], ['40020000', 'Salvador', 'BA'], ['60060000', 'Fortaleza', 'CE'],
      ['70040010', 'Brasília', 'DF'], ['88010000', 'Florianópolis', 'SC'], ['50030000', 'Recife', 'PE']];
    const nomes = ['Ana Souza', 'Bruno Lima', 'Carla Mendes', 'Diego Rocha', 'Eduarda Alves', 'Felipe Costa', 'Gabriela Dias',
      'Henrique Martins', 'Isabela Freitas', 'João Pereira', 'Karen Ribeiro', 'Lucas Barbosa', 'Mariana Teixeira', 'Nicolas Cardoso',
      'Olivia Nunes', 'Pedro Gomes', 'Rafaela Moura', 'Samuel Araújo', 'Tatiane Castro', 'Vinícius Pinto', 'Yasmin Lopes', 'Lia Santos'];
    const insJog = db.prepare(`INSERT INTO jogadores (nome, email, cpf, data_nascimento, nivel_conta, elo, rota_principal, cep, cidade, uf, criado_em)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
    nomes.forEach((nome, i) => {
      const [cep, cidade, uf] = cidades[i % cidades.length];
      const email = `${nome.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')}${i + 1}@exemplo.com`;
      insJog.run(nome, email, makeCPF(123456000 + i * 7919), `${1990 + (i % 15)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
        30 + i * 23, elos[i % elos.length], rotas[i % rotas.length], cep, cidade, uf, `${daysAgo(60 - i * 2)} 10:00:00`);
    });

    // ---------------- usuários (um de cada perfil) ----------------
    const hash = (s) => bcrypt.hashSync(s, 10);
    const insUser = db.prepare('INSERT INTO usuarios (nome, email, senha_hash, perfil, jogador_id) VALUES (?,?,?,?,?)');
    insUser.run('Administrador', 'admin@riftadvisor.dev', hash('Admin@123'), 'admin', null);
    insUser.run('Editora de Conteúdo', 'editor@riftadvisor.dev', hash('Editor@123'), 'editor', null);
    insUser.run('Analista Financeiro', 'financeiro@riftadvisor.dev', hash('Financeiro@123'), 'financeiro', null);
    const jog = db.prepare("SELECT id FROM jogadores WHERE email LIKE 'lia%'").get();
    const { lastInsertRowid: jogadorUserId } = insUser.run('Lia Santos', 'jogador@riftadvisor.dev', hash('Jogador@123'), 'jogador', jog.id);

    // ---------------- parceiros (fornecedores: ateliês que criam as skins) ----------------
    const insPar = db.prepare(`INSERT INTO parceiros (razao_social, nome_fantasia, cnpj, tipo, email, telefone, data_inicio, comissao_percentual, cep, cidade, uf)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
    [
      ['Ateliê Hextec de Cosméticos LTDA', 'Ateliê Hextec', 'ATELIE', 30, 0],
      ['Forja Dourada Estúdio de Arte LTDA', 'Forja Dourada', 'ATELIE', 25, 1],
      ['Pincel do Vazio Artes Digitais ME', 'Pincel do Vazio', 'ARTISTA', 35, 2],
      ['Barão Gamer Equipamentos SA', 'Barão Gear', 'PATROCINADOR', 5, 3],
      ['Lane Stream Produções ME', 'LaneStream', 'STREAMER', 10, 4],
    ].forEach(([razao, fantasia, tipo, comissao, i]) => {
      const [cep, cidade, uf] = cidades[i];
      insPar.run(razao, fantasia, makeCNPJ(11222333 + i * 104729), tipo, `contato@${fantasia.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s/g, '')}.com.br`,
        `1199${String(1000000 + i * 1234567).slice(0, 7)}`, daysAgo(400 - i * 50), comissao, cep, cidade, uf);
    });

    // ---------------- produtos (skins) + estoque inicial ----------------
    const insProd = db.prepare(`INSERT INTO produtos (campeao_id, skin_num, nome, raridade, preco, parceiro_id, bonus_pt, bonus_en, bonus_es)
      VALUES (?,?,?,?,?,?,?,?,?)`);
    const insMov = db.prepare('INSERT INTO estoque_movimentos (produto_id, tipo, quantidade, motivo, data_movimento, usuario_id) VALUES (?,?,?,?,?,?)');
    SKINS.forEach(([champ, num, nome, raridade, atelie], i) => {
      const [pt, en, es] = BONUS[i % BONUS.length];
      const { lastInsertRowid: id } = insProd.run(champ, num, nome, raridade, PRICES[raridade], atelie, pt, en, es);
      insMov.run(id, 'ENTRADA', STOCK[raridade], 'Lote inicial do ateliê', daysAgo(60), 3);
    });

    // ---------------- vendas de exemplo (geram itens, baixa de estoque e financeiro) ----------------
    const insVenda = db.prepare('INSERT INTO vendas (jogador_id, vendedor_id, data_venda, status, forma_pagamento, canal, valor_total) VALUES (?,?,?,?,?,?,?)');
    const insItem = db.prepare('INSERT INTO vendas_itens (venda_id, produto_id, quantidade, preco_unitario) VALUES (?,?,?,?)');
    const insConta = db.prepare(`INSERT INTO contas (tipo, descricao, valor, data_vencimento, data_pagamento, status, parceiro_id, jogador_id, venda_id)
      VALUES (?,?,?,?,?,?,?,?,?)`);
    const prods = db.prepare('SELECT p.id, p.preco, p.nome, p.parceiro_id, pa.comissao_percentual AS comissao FROM produtos p LEFT JOIN parceiros pa ON pa.id = p.parceiro_id ORDER BY p.id').all();
    const vendidos = new Set();
    for (let i = 0; i < 18; i++) {
      const p = prods[(i * 7) % prods.length];
      const jogadorId = (i % 8) + 1;
      if (vendidos.has(`${jogadorId}-${p.id}`)) continue;
      vendidos.add(`${jogadorId}-${p.id}`);
      const boleto = i % 5 === 0;
      const status = boleto ? 'ABERTA' : 'PAGA';
      const data = daysAgo(i * 3);
      const { lastInsertRowid: vendaId } = insVenda.run(jogadorId, null, data, status, boleto ? 'BOLETO' : 'PIX', i % 3 === 0 ? 'APP' : 'SITE', p.preco);
      insItem.run(vendaId, p.id, 1, p.preco);
      insMov.run(p.id, 'SAIDA', 1, `Venda #${vendaId}`, data, null);
      insConta.run('RECEBER', `Venda #${vendaId} - ${p.nome}`, p.preco, boleto ? daysAhead(3 - i) : data, boleto ? null : data,
        boleto ? (3 - i < 0 ? 'ATRASADA' : 'ABERTA') : 'PAGA', null, jogadorId, vendaId);
      if (p.parceiro_id && p.comissao) {
        const valor = Math.round(p.preco * p.comissao) / 100;
        insConta.run('PAGAR', `Comissão do ateliê - venda #${vendaId}`, valor, daysAhead(30 - i * 3), null, 'ABERTA', p.parceiro_id, null, vendaId);
      }
    }
    // outras contas a pagar
    [['Servidor em nuvem', 189.9, 5, 'ABERTA', null], ['Patrocínio Barão Gear (mídia)', 320, 10, 'ABERTA', 4],
      ['Cachê LaneStream', 210.5, -3, 'ATRASADA', 5], ['Domínio e e-mail', 59.9, -15, 'PAGA', null]]
      .forEach(([desc, valor, venc, status, parceiro]) => {
        insConta.run('PAGAR', desc, valor, venc >= 0 ? daysAhead(venc) : daysAgo(-venc), status === 'PAGA' ? daysAgo(-venc) : null, status, parceiro, null, null);
      });
    // a jogadora de demonstração já tem uma skin comprada (aparece em "Minhas skins")
    const ahri = db.prepare("SELECT id, preco, nome FROM produtos WHERE campeao_id = 'Ahri' AND skin_num = 1").get();
    const { lastInsertRowid: vLia } = insVenda.run(jog.id, null, daysAgo(2), 'PAGA', 'PIX', 'SITE', ahri.preco);
    insItem.run(vLia, ahri.id, 1, ahri.preco);
    insMov.run(ahri.id, 'SAIDA', 1, `Venda #${vLia}`, daysAgo(2), null);
    insConta.run('RECEBER', `Venda #${vLia} - ${ahri.nome}`, ahri.preco, daysAgo(2), daysAgo(2), 'PAGA', null, jog.id, vLia);
    insMov.run(prods[0].id, 'AJUSTE', -1, 'Skin com defeito no brilho (ajuste de inventário)', daysAgo(5), 1);

    // ---------------- conteúdo curado ----------------
    const insBuild = db.prepare(`INSERT INTO builds_curadas (campeao_id, rota, perfil, feiticos, runas, ordem_habilidades, itens, counters)
      VALUES (?,?,?,?,?,?,?,?)`);
    const insDica = db.prepare('INSERT INTO dicas (campeao_id, inimigo_id, tipo, texto_pt, texto_en, texto_es) VALUES (?,?,?,?,?,?)');
    for (const bd of builds) {
      insBuild.run(bd.champion, bd.role, bd.profile, JSON.stringify(bd.summoners), JSON.stringify(bd.runes), bd.skills,
        JSON.stringify(bd.items), JSON.stringify(bd.counters));
      bd.tips.pt.forEach((pt, i) => insDica.run(bd.champion, null, 'JOGAR', pt, bd.tips.en[i], bd.tips.es ? bd.tips.es[i] : null));
    }
    for (const d of dicas) insDica.run(d.champion, d.enemy || null, d.tipo, d.pt, d.en, d.es || null);

    // ---------------- builds salvas do jogador de exemplo ----------------
    const insSalva = db.prepare('INSERT INTO builds_salvas (usuario_id, campeao_id, rota, inimigos, nome, observacao) VALUES (?,?,?,?,?,?)');
    insSalva.run(jogadorUserId, 'Ahri', 'MID', JSON.stringify(['Zed', 'LeeSin', 'Jinx']), 'Ahri contra assassinos', 'Comprar Zhonya cedo se o Zed estiver forte.');
    insSalva.run(jogadorUserId, 'Morgana', 'SUPPORT', JSON.stringify(['Leona', 'Draven']), 'Morgana anti-engage', null);
    insSalva.run(jogadorUserId, 'Garen', 'TOP', JSON.stringify(['Teemo']), 'Garen x Teemo', 'Correr nele com Q.');
  });
  tx();
}

module.exports = { run, makeCPF, makeCNPJ };
