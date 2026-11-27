/** Autenticação: login, cadastro de jogador e dados do usuário logado. */
const bcrypt = require('bcryptjs');
const { db, transaction } = require('../../core/database');
const { signToken } = require('../../core/auth');
const { validate } = require('../../core/validators');
const { badRequest, unauthorized, conflict, notFound } = require('../../core/errors');
const jogadores = require('../jogadores/jogadores.service');
const config = require('../../config');
const jwt = require('jsonwebtoken');

const publicUser = (u) => ({ id: u.id, nome: u.nome, email: u.email, perfil: u.perfil, jogadorId: u.jogador_id });

function session(user) {
  const token = signToken(user);
  const { exp } = jwt.decode(token);
  return { token, tokenType: 'Bearer', expiresAt: new Date(exp * 1000).toISOString(), usuario: publicUser(user) };
}

module.exports = {
  login(body) {
    const { data, errors } = validate({ email: { type: 'email', required: true }, senha: { type: 'string', required: true } }, body);
    if (errors.length) throw badRequest(errors);
    const user = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(data.email);
    if (!user || !bcrypt.compareSync(data.senha, user.senha_hash)) throw unauthorized('INVALID_CREDENTIALS');
    if (!user.ativo) throw unauthorized('USER_INACTIVE');
    db.prepare('UPDATE usuarios SET ultimo_login = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
    return session(user);
  },

  register(body) {
    const schema = {
      nome: { type: 'string', required: true, minLength: 3, maxLength: 120 },
      email: { type: 'email', required: true },
      senha: { type: 'string', required: true, minLength: 8, maxLength: 72 },
      dataNascimento: { type: 'date', required: true, past: true },
      elo: { type: 'enum', required: true, values: jogadores.ELOS },
      rotaPrincipal: { type: 'enum', required: true, values: jogadores.ROTAS },
    };
    const { data, errors } = validate(schema, body);
    if (data.senha && !(/[A-Za-z]/.test(data.senha) && /\d/.test(data.senha))) errors.push({ field: 'senha', code: 'PASSWORD_WEAK' });
    if (errors.length) throw badRequest(errors);
    if (db.prepare('SELECT 1 FROM usuarios WHERE email = ?').get(data.email) || db.prepare('SELECT 1 FROM jogadores WHERE email = ?').get(data.email)) {
      throw conflict('EMAIL_IN_USE', [{ field: 'email', code: 'EMAIL_IN_USE' }]);
    }
    const user = transaction(() => {
      const jog = db.prepare(`INSERT INTO jogadores (nome, email, data_nascimento, nivel_conta, elo, rota_principal)
        VALUES (?,?,?,1,?,?)`).run(data.nome, data.email, data.dataNascimento, data.elo, data.rotaPrincipal);
      const u = db.prepare("INSERT INTO usuarios (nome, email, senha_hash, perfil, jogador_id) VALUES (?,?,?,'jogador',?)")
        .run(data.nome, data.email, bcrypt.hashSync(data.senha, 10), jog.lastInsertRowid);
      return db.prepare('SELECT * FROM usuarios WHERE id = ?').get(u.lastInsertRowid);
    });
    return session(user);
  },

  me(userId) {
    const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(userId);
    if (!user) throw notFound();
    return publicUser(user);
  },
};
