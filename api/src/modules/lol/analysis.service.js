/**
 * Análise de partida: dado o campeão, a rota e os inimigos, monta
 * runas, feitiços, itens (base + situacionais), dicas e alertas de confronto.
 */
const dd = require('./ddragon.service');
const rules = require('./rules');
const { counterItemsFor, adaptedBuild } = require('./counters');
const conteudoRepo = require('../conteudo/conteudo.repository');
const { t, pickText } = require('../../core/i18n');
const { AppError, badRequest } = require('../../core/errors');

const ROLES = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];

const brief = (c) => ({ id: c.id, name: c.name, title: c.title, tags: c.tags, image: c.image });
const isAP = (c) => (c.info ? c.info.magic > c.info.attack : false);
const isTanky = (c) => c.tags[0] === 'Tank' || (c.tags[0] === 'Fighter' && c.tags[1] === 'Tank');
const has = (list, c) => list.includes(c.id);
const names = (arr) => arr.map((c) => c.name).join(', ');

function resolveItem(map, id) {
  const it = map.get(Number(id));
  return it ? { id: it.id, name: it.name, image: it.image, plaintext: it.plaintext, gold: it.gold } : { id: Number(id), name: `#${id}`, image: null };
}
function resolveRune(byId, id) {
  const r = byId.get(Number(id));
  return r ? { id: r.id, name: r.name, icon: r.icon, shortDesc: r.shortDesc || '' } : { id: Number(id), name: `#${id}`, icon: null };
}

/** Resolve uma lista de campeões (ids) — lança 400 se algum não existir. */
function resolveChampions(map, ids, field) {
  const result = [];
  for (const raw of ids) {
    const c = map.get(String(raw).toLowerCase());
    if (!c) throw badRequest([{ field, code: 'UNKNOWN_CHAMPION' }]);
    if (!result.find((r) => r.id === c.id)) result.push(c);
  }
  return result;
}

function damageClass(profile) {
  if (['marksman', 'fighter', 'assassin'].includes(profile)) return 'ad';
  if (['tank', 'supporttank'].includes(profile)) return 'tank';
  return 'ap';
}

/** Itens situacionais a partir da composição inimiga. */
function situational(profile, enemies, coreIds, lang) {
  const cls = damageClass(profile);
  const out = new Map();
  const add = (id, key, params) => {
    if (!id || coreIds.includes(id)) return;
    const reason = t(lang, `analysis.reasons.${key}`, params);
    if (out.has(id)) out.get(id).reasons.push(reason);
    else out.set(id, { id, reasons: [reason] });
  };
  const healers = enemies.filter((e) => has(rules.HEALERS, e));
  const ap = enemies.filter(isAP);
  const ad = enemies.filter((e) => !isAP(e));
  const tanks = enemies.filter(isTanky);
  const cc = enemies.filter((e) => has(rules.HEAVY_CC, e));
  const supp = enemies.filter((e) => has(rules.SUPPRESSION, e));
  const assassinsAD = enemies.filter((e) => e.tags.includes('Assassin') && !isAP(e));
  const assassinsAP = enemies.filter((e) => e.tags.includes('Assassin') && isAP(e));
  const shielders = enemies.filter((e) => has(rules.SHIELDERS, e));
  const zhonyaTargets = enemies.filter((e) => has(rules.ZHONYA_TARGETS, e));
  const autoAttackers = enemies.filter((e) => has(rules.AUTO_ATTACKERS, e) || e.tags[0] === 'Marksman');

  if (healers.length) {
    const map = { marksman: 3033, fighter: 6609, assassin: 6609, tank: 3075, supporttank: 3075 };
    const key = cls === 'ad' ? 'antihealAD' : cls === 'tank' ? 'antihealTank' : 'antihealAP';
    add(map[profile] || 3165, key, { names: names(healers) });
  }
  if (ap.length >= 3) {
    const map = { marksman: 3156, fighter: 3065, assassin: 3156, mage: 3102, apfighter: 3102, tank: 4401, supporttank: 4401, enchanter: 3222 };
    add(map[profile], 'manyAP', { count: ap.length });
    if (!['mage', 'enchanter'].includes(profile)) add(3111, 'manyAP', { count: ap.length });
  }
  if (ad.length >= 3) {
    const map = { marksman: 3026, fighter: coreIds.includes(6333) ? 3026 : 6333, assassin: 3026, mage: 3157, apfighter: 3157, tank: 3143, supporttank: 3143, enchanter: 3109 };
    add(map[profile], 'manyAD', { count: ad.length });
    if (['fighter', 'tank', 'supporttank', 'assassin'].includes(profile)) add(3047, 'manyAD', { count: ad.length });
  }
  if (tanks.length >= 2) {
    const map = { marksman: coreIds.includes(3036) ? 3153 : 3036, fighter: coreIds.includes(3071) ? 3153 : 3071, assassin: 6694, mage: 3135, apfighter: 6653 };
    add(map[profile], 'manyTanks', { count: tanks.length });
    if (profile === 'mage') add(6653, 'manyTanks', { count: tanks.length });
  }
  if (cc.length >= 2) {
    if (['mage', 'enchanter'].includes(profile)) add(3102, 'manyCC', { names: names(cc) });
    else add(3111, 'manyCC', { names: names(cc) });
  }
  if (supp.length) {
    if (profile === 'marksman') add(3139, 'suppression', { names: names(supp) });
    if (profile === 'mage') add(3140, 'suppression', { names: names(supp) });
  }
  if (assassinsAD.length) {
    const map = { mage: 3157, apfighter: 3157, enchanter: 3157, marksman: 3026, fighter: 6333 };
    add(map[profile], 'burstAD', { names: names(assassinsAD) });
  }
  if (assassinsAP.length) {
    const map = { marksman: 3156, fighter: 3156, assassin: 3156, mage: 3102, apfighter: 3102, tank: 4401 };
    add(map[profile], 'burstAP', { names: names(assassinsAP) });
  }
  if (shielders.length >= 2 && cls === 'ad') add(6695, 'shields', { names: names(shielders) });
  if (zhonyaTargets.length && ['mage', 'apfighter'].includes(profile)) add(3157, 'zhonya', { names: names(zhonyaTargets) });
  if (autoAttackers.length >= 2 && cls === 'tank') add(3110, 'autoAttackers', { names: names(autoAttackers) });

  return [...out.values()].slice(0, 6);
}

function composition(enemies, lang) {
  if (!enemies.length) return { ap: 0, ad: 0, notes: [t(lang, 'analysis.composition.noEnemies')] };
  const ap = enemies.filter(isAP).length;
  const apPct = Math.round((ap / enemies.length) * 100);
  const notes = [t(lang, 'analysis.composition.damageMix', { ap: apPct, ad: 100 - apPct })];
  notes.push(t(lang, `analysis.composition.${apPct >= 65 ? 'heavyAP' : apPct <= 35 ? 'heavyAD' : 'mixed'}`));
  const tanks = enemies.filter(isTanky).length;
  if (enemies.length >= 3) notes.push(t(lang, `analysis.composition.${tanks >= 2 ? 'tanky' : 'squishy'}`));
  if (enemies.filter((e) => has(rules.HEAVY_CC, e)).length >= 2) notes.push(t(lang, 'analysis.composition.cc'));
  return { ap: apPct, ad: 100 - apPct, notes };
}

/** Dicas sobre cada inimigo: matchup específico, "como jogar contra" e interações especiais. */
function enemyTips(me, enemy, counters, lang) {
  const tips = [];
  const matchup = conteudoRepo.findTips(me.id, 'MATCHUP', enemy.id);
  matchup.forEach((d) => tips.push({ type: 'matchup', text: pickText(d, lang) }));

  const ccReliant = rules.CC_RELIANT.includes(me.id);
  const add = (key, params) => tips.push({ type: 'interaction', text: t(lang, `analysis.interactions.${key}`, params) });
  if (enemy.id === 'Morgana' && ccReliant) add('morganaShield');
  if (enemy.id === 'Sivir' && ccReliant) add('sivirShield');
  if (enemy.id === 'Olaf' && ccReliant) add('olafUlt');
  if (enemy.id === 'Nocturne' && ccReliant) add('nocturneShield');
  if (enemy.id === 'Malzahar') add('malzaharShield');
  if (rules.UNTARGETABLE.includes(enemy.id)) add('untargetable', { name: enemy.name });

  const contra = conteudoRepo.findTips(enemy.id, 'CONTRA');
  if (contra.length) contra.forEach((d) => tips.push({ type: 'counter', text: pickText(d, lang) }));
  else tips.push({ type: 'generic', text: t(lang, `analysis.enemyByTag.${enemy.tags[0]}`, { name: enemy.name }) });

  return { champion: brief(enemy), threat: counters.includes(enemy.id) ? 'high' : 'normal', tips };
}

async function analyze({ championId, role, enemies = [], lang }) {
  role = String(role || '').toUpperCase();
  if (!ROLES.includes(role)) throw badRequest([{ field: 'rota', code: 'INVALID_OPTION' }]);
  if (enemies.length > 5) throw badRequest([{ field: 'inimigos', code: 'MAX_ITEMS', params: { max: 5 } }]);

  const [champMap, items, runes, spells] = await Promise.all([
    dd.getChampionMap(lang), dd.getItems(lang), dd.getRunes(lang), dd.getSummoners(lang),
  ]);
  const champ = champMap.get(String(championId || '').toLowerCase());
  if (!champ) throw new AppError(404, 'CHAMPION_NOT_FOUND');
  const enemyList = resolveChampions(champMap, enemies, 'inimigos').filter((e) => e.id !== champ.id);

  const curated = conteudoRepo.findBuild(champ.id, role);
  let profile; let base; let summoners; let counters;
  if (curated) {
    profile = curated.perfil;
    base = { runes: curated.runas, skills: curated.ordemHabilidades, items: curated.itens };
    summoners = curated.feiticos;
    counters = curated.counters;
  } else {
    profile = rules.profileOf(champ, role);
    base = rules.adaptForRole(rules.GENERIC[profile], role, profile);
    summoners = [...rules.SUMMONERS[role]];
    if (role === 'SUPPORT' && profile === 'enchanter') summoners = ['SummonerFlash', 'SummonerExhaust'];
    counters = [];
  }

  const coreIds = [...base.items.core, base.items.boots].map(Number);
  const situRaw = situational(profile, enemyList, coreIds, lang);
  const situ = situRaw.map((s) => ({ item: resolveItem(items, s.id), reasons: s.reasons }));
  // itens contra cada inimigo + ordem de compra adaptada
  const perEnemy = enemyList.map((e) => ({ enemy: e, items: counterItemsFor(profile, e, lang) }));
  const adapted = adaptedBuild(profile, base.items, enemyList, perEnemy, situRaw, counters, lang);
  const finalIds = [adapted.boots.id, ...adapted.order.map((o) => o.id)];

  const playTips = conteudoRepo.findTips(champ.id, 'JOGAR').map((d) => pickText(d, lang));
  const tips = playTips.length ? playTips : t(lang, `analysis.generic.${profile === 'apfighter' ? 'fighter' : profile}`);

  const suggestionIds = (counters.length ? counters : rules.ROLE_POOL[role]).filter((id) => id !== champ.id);
  const suggested = suggestionIds.map((id) => champMap.get(id.toLowerCase())).filter(Boolean).map(brief);

  const path = (id) => resolveRune(runes.byId, id);
  return {
    champion: brief(champ),
    role,
    roleName: t(lang, `analysis.roles.${role}`),
    profile,
    source: curated ? 'curated' : 'generated',
    sourceNote: t(lang, curated ? 'analysis.sourceCurated' : 'analysis.sourceGenerated'),
    patch: dd.status().version,
    summoners: summoners.map((id) => spells.get(id) || { id, name: id, image: null }),
    runes: {
      primary: { path: path(base.runes.primaryPath), keystone: path(base.runes.keystone), runes: base.runes.primary.map(path) },
      secondary: { path: path(base.runes.secondaryPath), runes: base.runes.secondary.map(path) },
      shards: t(lang, `analysis.shards.${profile === 'apfighter' ? 'fighter' : profile}`),
    },
    skillOrder: base.skills,
    items: {
      start: base.items.start.map((id) => resolveItem(items, id)),
      boots: resolveItem(items, base.items.boots),
      core: base.items.core.map((id) => resolveItem(items, id)),
      situational: situ,
      adapted: {
        boots: { item: resolveItem(items, adapted.boots.id), reason: adapted.boots.reason },
        order: adapted.order.map((o, i) => ({ step: i + 1, item: resolveItem(items, o.id), kind: o.kind, reason: o.reason })),
      },
    },
    tips,
    composition: composition(enemyList, lang),
    enemies: enemyList.map((e, i) => ({
      ...enemyTips(champ, e, counters, lang),
      counterItems: perEnemy[i].items.map((c) => ({ item: resolveItem(items, c.id), reason: c.reason, inBuild: finalIds.includes(c.id) })),
    })),
    suggestedEnemies: suggested,
  };
}

module.exports = { analyze, ROLES };
