/**
 * Repositório base (camada Model/DAO). Todas as consultas usam prepared
 * statements com parâmetros (?), evitando SQL Injection. Nomes de colunas
 * vêm SOMENTE da configuração do repositório, nunca da requisição.
 */
const { db } = require('./database');

class BaseRepository {
  /**
   * @param {object} cfg
   * @param {string} cfg.table          nome da tabela
   * @param {string} [cfg.view]         VIEW usada nas leituras (opcional)
   * @param {object} cfg.fields         { nomeNaApi: 'coluna_no_banco' }
   * @param {string[]} cfg.searchFields colunas pesquisadas pelo ?q=
   * @param {object} cfg.filters        { parametro: { col, op } } op: '=' | 'like'
   * @param {object} cfg.sortable       { nomeNaApi: 'coluna' } campos que aceitam ordenação
   * @param {string[]} cfg.json         campos (nome na API) guardados como JSON
   * @param {string[]} cfg.bool         campos (nome na API) booleanos (0/1)
   */
  constructor(cfg) {
    Object.assign(this, { searchFields: [], filters: {}, sortable: {}, json: [], bool: [], defaultSort: 'id DESC' }, cfg);
    this.fields = { id: 'id', ...cfg.fields };
    this.readFrom = cfg.view || cfg.table; // leitura pode vir de uma VIEW (ex.: com saldo calculado)
  }

  toApi(row) {
    if (!row) return null;
    const out = {};
    for (const [api, col] of Object.entries(this.fields)) {
      if (!(col in row)) continue;
      let v = row[col];
      if (this.json.includes(api) && typeof v === 'string') { try { v = JSON.parse(v); } catch { /* mantém texto */ } }
      if (this.bool.includes(api)) v = Boolean(v);
      out[api] = v;
    }
    return out;
  }

  toDb(data) {
    const out = {};
    for (const [api, value] of Object.entries(data)) {
      const col = this.fields[api];
      if (!col || api === 'id') continue;
      out[col] = this.json.includes(api) && value !== null && typeof value !== 'string' ? JSON.stringify(value) : value;
    }
    return out;
  }

  buildWhere(query = {}) {
    const where = [];
    const params = [];
    if (query.q && this.searchFields.length) {
      where.push(`(${this.searchFields.map((c) => `${c} LIKE ?`).join(' OR ')})`);
      this.searchFields.forEach(() => params.push(`%${query.q}%`));
    }
    for (const [param, { col, op }] of Object.entries(this.filters)) {
      const v = query[param];
      if (v === undefined || v === null || v === '') continue;
      if (op === 'like') { where.push(`${col} LIKE ?`); params.push(`%${v}%`); }
      else { where.push(`${col} = ?`); params.push(v); }
    }
    return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
  }

  orderBy(sort) {
    if (!sort) return this.defaultSort;
    const desc = sort.startsWith('-');
    const col = this.sortable[desc ? sort.slice(1) : sort];
    return col ? `${col} ${desc ? 'DESC' : 'ASC'}` : this.defaultSort;
  }

  list(query, { limit, offset }) {
    const { sql, params } = this.buildWhere(query);
    const total = db.prepare(`SELECT COUNT(*) AS n FROM ${this.readFrom} ${sql}`).get(...params).n;
    const rows = db.prepare(`SELECT * FROM ${this.readFrom} ${sql} ORDER BY ${this.orderBy(query.sort)} LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);
    return { rows: rows.map((r) => this.toApi(r)), total };
  }

  findById(id) {
    return this.toApi(db.prepare(`SELECT * FROM ${this.readFrom} WHERE id = ?`).get(id));
  }

  create(data) {
    const row = this.toDb(data);
    const cols = Object.keys(row);
    const info = db.prepare(`INSERT INTO ${this.table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
      .run(...cols.map((c) => row[c]));
    return this.findById(info.lastInsertRowid);
  }

  update(id, data) {
    const row = this.toDb(data);
    const cols = Object.keys(row);
    if (!cols.length) return this.findById(id);
    const hasUpdatedAt = Object.values(this.fields).includes('atualizado_em');
    const set = cols.map((c) => `${c} = ?`).concat(hasUpdatedAt ? ['atualizado_em = CURRENT_TIMESTAMP'] : []);
    const info = db.prepare(`UPDATE ${this.table} SET ${set.join(', ')} WHERE id = ?`).run(...cols.map((c) => row[c]), id);
    return info.changes ? this.findById(id) : null;
  }

  remove(id) {
    return db.prepare(`DELETE FROM ${this.table} WHERE id = ?`).run(id).changes > 0;
  }

  /** Verifica duplicidade (ex.: e-mail já usado por outro registro). */
  exists(apiField, value, exceptId = null) {
    const col = this.fields[apiField];
    const row = db.prepare(`SELECT id FROM ${this.table} WHERE ${col} = ? AND id <> ?`).get(value, exceptId || 0);
    return Boolean(row);
  }
}

module.exports = BaseRepository;
