const { db } = require('./database');

const insert = db.prepare(`INSERT INTO logs (usuario_id, usuario_email, acao, entidade, entidade_id, detalhes, ip)
                           VALUES (@usuario_id, @usuario_email, @acao, @entidade, @entidade_id, @detalhes, @ip)`);

/** Registra ação importante (login, inclusão, alteração, exclusão). Nunca derruba a requisição. */
function logAction(req, acao, entidade = null, entidadeId = null, detalhes = null, emailOverride = null) {
  try {
    insert.run({
      usuario_id: req.user ? req.user.id : null,
      usuario_email: emailOverride || (req.user ? req.user.email : null),
      acao,
      entidade,
      entidade_id: entidadeId,
      detalhes: detalhes ? (typeof detalhes === 'string' ? detalhes : JSON.stringify(detalhes)) : null,
      ip: req.ip,
    });
  } catch (e) {
    console.error('[LOG] falha ao registrar ação', e.message);
  }
}

module.exports = { logAction };
