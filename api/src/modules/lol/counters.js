/**
 * Itens CONTRA CADA INIMIGO e BUILD ADAPTADA.
 *
 * counterItemsFor(): olha as características do inimigo (tipo de dano, classe,
 *   cura, controle, supressão, escudos, ultimate) e o perfil do SEU campeão e
 *   devolve até 3 itens para combatê-lo, cada um com o motivo.
 * adaptedBuild(): monta a ordem de compra completa para "crescer" na partida:
 *   botas certas -> 2 itens de pico de poder -> itens contra os inimigos -> itens de escala.
 */
const rules = require('./rules');
const { t } = require('../../core/i18n');

const isAP = (c) => (c.info ? c.info.magic > c.info.attack : false);
const isTanky = (c) => c.tags[0] === 'Tank' || (c.tags[0] === 'Fighter' && c.tags[1] === 'Tank');
const isAssassin = (c) => c.tags.includes('Assassin');
const isAutoAttacker = (c) => c.tags[0] === 'Marksman' || rules.AUTO_ATTACKERS.includes(c.id);

/**
 * Tabela: característica do inimigo -> item recomendado para cada perfil do SEU campeão.
 * Perfis: marksman, fighter, assassin, mage, apfighter, tank, enchanter, supporttank
 */
const TABLE = {
  healing: { marksman: 3033, fighter: 6609, assassin: 6609, mage: 3165, apfighter: 3165, tank: 3075, enchanter: 3165, supporttank: 3075 },
  apBurst: { marksman: 3156, fighter: 3156, assassin: 3156, mage: 3102, apfighter: 3102, tank: 4401, enchanter: 3222, supporttank: 4401 },
  apSustained: { marksman: 3091, fighter: 3065, assassin: 3156, mage: 3102, apfighter: 3065, tank: 4401, enchanter: 3222, supporttank: 4401 },
  adBurst: { marksman: 3026, fighter: 6333, assassin: 3814, mage: 3157, apfighter: 3157, tank: 3143, enchanter: 3157, supporttank: 3109 },
  autoAttack: { marksman: 3026, fighter: 3047, assassin: 3047, mage: 3157, apfighter: 3047, tank: 3143, enchanter: 3047, supporttank: 3110 },
  adFighter: { marksman: 3026, fighter: 6333, assassin: 3814, mage: 3157, apfighter: 3047, tank: 3075, enchanter: 3109, supporttank: 3075 },
  tank: { marksman: 3036, fighter: 3153, assassin: 6694, mage: 3135, apfighter: 6653, tank: 3071, enchanter: 3916, supporttank: 3050 },
  cc: { marksman: 3140, fighter: 3111, assassin: 3111, mage: 3102, apfighter: 3111, tank: 3111, enchanter: 3222, supporttank: 3111 },
  suppression: { marksman: 3139, fighter: 3140, assassin: 3140, mage: 3140, apfighter: 3140, tank: 3111, enchanter: 3222, supporttank: 3111 },
  shields: { marksman: 6695, fighter: 6695, assassin: 6695, mage: null, apfighter: null, tank: null, enchanter: null, supporttank: null },
  ultimate: { mage: 3157, apfighter: 3157, enchanter: 3157, marksman: 3026, fighter: 3026, assassin: 3814, tank: null, supporttank: null },
};
// itens de bota (contam como botas, não como item principal)
const BOOTS = [3006, 3009, 3020, 3047, 3111, 3117, 3158];
// itens de escala para completar a build (5 itens + botas)
const LATE = {
  marksman: [3036, 3026, 3072], fighter: [3026, 3065, 3071], assassin: [3036, 3026, 3814], mage: [3135, 3157, 3102],
  apfighter: [3089, 3065, 3157], tank: [3065, 3143, 4401], enchanter: [3222, 3107, 3504], supporttank: [3050, 3110, 3190],
};
// botas que respondem ao tipo de dano do inimigo (mostradas como 2ª opção contra cada inimigo)
const DEFENSIVE_BOOTS = { ap: 3111, ad: 3047 };

/** Lista de motivos (características) do inimigo, da mais importante para a menos importante. */
function traitsOf(enemy) {
  const traits = [];
  if (rules.HEALERS.includes(enemy.id)) traits.push('healing');
  if (rules.SUPPRESSION.includes(enemy.id)) traits.push('suppression');
  if (isAP(enemy)) traits.push(isAssassin(enemy) ? 'apBurst' : 'apSustained');
  else if (isAssassin(enemy) && enemy.tags[0] !== 'Marksman') traits.push('adBurst');
  else if (isAutoAttacker(enemy)) traits.push('autoAttack');
  else if (!isTanky(enemy)) traits.push('adFighter');
  if (isTanky(enemy)) traits.push('tank');
  if (rules.HEAVY_CC.includes(enemy.id)) traits.push('cc');
  if (rules.SHIELDERS.includes(enemy.id)) traits.push('shields');
  if (rules.ZHONYA_TARGETS.includes(enemy.id)) traits.push('ultimate');
  return traits;
}

/** Até 3 itens contra um inimigo específico. */
function counterItemsFor(profile, enemy, lang) {
  const out = [];
  for (const trait of traitsOf(enemy)) {
    const id = (TABLE[trait] || {})[profile];
    if (!id || out.some((o) => o.id === id)) continue;
    out.push({ id, trait, reason: t(lang, `analysis.counterReasons.${trait}`, { name: enemy.name }) });
    if (out.length === 3) break;
  }
  // sempre ao menos 2 opções: completa com a bota defensiva certa para o tipo de dano dele
  if (out.length < 2 && !['mage', 'enchanter', 'marksman'].includes(profile)) {
    const boots = DEFENSIVE_BOOTS[isAP(enemy) ? 'ap' : 'ad'];
    if (!out.some((o) => o.id === boots)) out.push({ id: boots, trait: 'boots', reason: t(lang, `analysis.counterReasons.${isAP(enemy) ? 'bootsAP' : 'bootsAD'}`, { name: enemy.name }) });
  }
  if (out.length < 2) {
    const extra = (TABLE[isAP(enemy) ? 'apSustained' : 'adFighter'] || {})[profile];
    if (extra && !out.some((o) => o.id === extra)) out.push({ id: extra, trait: 'extra', reason: t(lang, `analysis.counterReasons.${isAP(enemy) ? 'apSustained' : 'adFighter'}`, { name: enemy.name }) });
  }
  return out;
}

/** Botas escolhidas conforme o time inimigo */
function chooseBoots(profile, baseBoots, enemies, lang) {
  if (!enemies.length) return { id: baseBoots, reason: t(lang, 'analysis.adapted.bootsDefault') };
  const ap = enemies.filter(isAP).length;
  const ad = enemies.length - ap;
  const cc = enemies.filter((e) => rules.HEAVY_CC.includes(e.id)).length;
  const physicalThreat = enemies.filter((e) => !isAP(e) && (isAutoAttacker(e) || isAssassin(e))).length;
  // magos e atiradores mantêm as botas de dano, a não ser que o perigo seja muito grande
  const keepDamageBoots = ['mage', 'enchanter', 'marksman'].includes(profile);
  const duel = enemies.length <= 2; // contra o oponente de rota, já vale trocar a bota
  if ((ap > ad && (cc >= 1 || ap >= 2 || duel)) || cc >= 3) {
    if (!keepDamageBoots || cc >= 3) return { id: 3111, reason: t(lang, 'analysis.adapted.bootsMercury') };
  }
  if ((physicalThreat >= 2 || (duel && physicalThreat >= 1)) && ad > ap) {
    if (!keepDamageBoots || physicalThreat >= 3) return { id: 3047, reason: t(lang, 'analysis.adapted.bootsSteelcaps') };
  }
  return { id: baseBoots, reason: t(lang, 'analysis.adapted.bootsDefault') };
}

/**
 * Ordem de compra: 2 itens de pico de poder (para crescer na partida),
 * depois os itens contra os inimigos mais importantes e, por fim, os itens de escala.
 * Sempre 6 itens no total (5 + botas).
 */
function adaptedBuild(profile, baseItems, enemies, perEnemy, situational, counters, lang) {
  const core = baseItems.core.map(Number);
  const boots = chooseBoots(profile, Number(baseItems.boots), enemies, lang);

  // pontua cada item contra-inimigo: counters perigosos valem mais; itens que servem para vários inimigos sobem
  const score = new Map();
  const why = new Map();
  perEnemy.forEach(({ enemy, items }) => {
    items.forEach((it, idx) => {
      if (BOOTS.includes(it.id)) return;
      const weight = (counters.includes(enemy.id) ? 3 : 2) - idx * 0.5;
      score.set(it.id, (score.get(it.id) || 0) + weight);
      if (!why.has(it.id)) why.set(it.id, new Set());
      why.get(it.id).add(enemy.name);
    });
  });
  situational.forEach((s) => {
    if (BOOTS.includes(s.id)) return;
    score.set(s.id, (score.get(s.id) || 0) + 1.5);
    if (!why.has(s.id)) why.set(s.id, new Set());
  });
  const counterIds = [...score.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id).filter((id) => !core.slice(0, 2).includes(id));

  const order = [];
  const push = (id, kind, reason) => { if (order.length < 5 && !order.some((o) => o.id === id)) order.push({ id, kind, reason }); };
  core.slice(0, 2).forEach((id, i) => push(id, 'core', t(lang, i === 0 ? 'analysis.adapted.firstItem' : 'analysis.adapted.secondItem')));
  counterIds.slice(0, enemies.length ? 2 : 0).forEach((id) => {
    const names = [...(why.get(id) || [])];
    push(id, 'counter', names.length ? t(lang, 'analysis.adapted.against', { names: names.join(', ') }) : t(lang, 'analysis.adapted.againstTeam'));
  });
  core.slice(2).forEach((id) => push(id, 'core', t(lang, 'analysis.adapted.scaling')));
  counterIds.slice(2).forEach((id) => {
    const names = [...(why.get(id) || [])];
    push(id, 'counter', names.length ? t(lang, 'analysis.adapted.against', { names: names.join(', ') }) : t(lang, 'analysis.adapted.againstTeam'));
  });
  (LATE[profile] || []).forEach((id) => push(id, 'core', t(lang, 'analysis.adapted.scaling')));
  return { boots, order };
}

module.exports = { counterItemsFor, adaptedBuild, traitsOf };
