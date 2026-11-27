/** Endpoints públicos de dados do jogo e análise (login opcional). */
const dd = require('./ddragon.service');
const analysis = require('./analysis.service');
const conteudoRepo = require('../conteudo/conteudo.repository');
const { readPagination, paginated } = require('../../core/pagination');
const { AppError } = require('../../core/errors');

const splitList = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => s.trim()).filter(Boolean);

module.exports = {
  /** GET /api/lol/campeoes?q=&tag=&page=&limit= */
  async listChampions(req, res) {
    const all = await dd.getChampions(req.lang);
    const curated = new Set(conteudoRepo.curatedChampions());
    const q = String(req.query.q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const tag = req.query.tag;
    const filtered = all.filter((c) => {
      const name = c.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      return (!q || name.includes(q) || c.id.toLowerCase().includes(q)) && (!tag || c.tags.includes(tag));
    });
    const page = readPagination(req.query, 24, 200);
    const data = filtered.slice(page.offset, page.offset + page.limit)
      .map((c) => ({ id: c.id, name: c.name, title: c.title, tags: c.tags, image: c.image, curated: curated.has(c.id) }));
    res.json({ ...paginated(data, filtered.length, page), patch: dd.status() });
  },

  /** GET /api/lol/campeoes/:id */
  async getChampion(req, res) {
    const map = await dd.getChampionMap(req.lang);
    const c = map.get(String(req.params.id).toLowerCase());
    if (!c) throw new AppError(404, 'CHAMPION_NOT_FOUND');
    res.json({ ...c, curatedRoles: ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'].filter((r) => conteudoRepo.findBuild(c.id, r)) });
  },

  /** GET /api/lol/campeoes/:id/skins — skins oficiais do campeão (usado no cadastro de produtos do ERP) */
  async championSkins(req, res) {
    const map = await dd.getChampionMap(req.lang);
    const c = map.get(String(req.params.id).toLowerCase());
    if (!c) throw new AppError(404, 'CHAMPION_NOT_FOUND');
    res.json({ data: await dd.getChampionSkins(c.id, req.lang), offline: dd.status().offline });
  },

  /** GET /api/lol/catalogo — itens, runas e feitiços (usado no editor de builds do ERP) */
  async catalog(req, res) {
    const [items, runes, spells] = await Promise.all([dd.getItems(req.lang), dd.getRunes(req.lang), dd.getSummoners(req.lang)]);
    const list = [...items.values()]
      .filter((i) => i.purchasable && (!i.maps || i.maps['11']) && i.gold !== 0)
      .map(({ id, name, image, gold, tags }) => ({ id, name, image, gold, tags }))
      .sort((a, b) => a.name.localeCompare(b.name, req.lang));
    res.json({ patch: dd.status(), items: list, runes: runes.tree, summoners: [...spells.values()] });
  },

  /** GET /api/lol/analise?campeao=Ahri&rota=MID&inimigos=Zed,LeeSin */
  async analyze(req, res) {
    const result = await analysis.analyze({
      championId: req.query.campeao,
      role: req.query.rota,
      enemies: splitList(req.query.inimigos),
      lang: req.lang,
    });
    res.json({ ...result, canSave: Boolean(req.user) });
  },

  status(req, res) {
    res.json(dd.status());
  },
};
