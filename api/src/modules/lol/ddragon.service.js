/**
 * Integração com o Data Dragon (CDN oficial e gratuito da Riot Games).
 * - Busca a versão atual do patch, campeões, itens, runas e feitiços por idioma.
 * - Guarda em memória e em arquivo (data/cache) para funcionar mesmo sem internet.
 * - Se nunca conseguiu baixar, usa o catálogo de reserva (database/content/catalog.js).
 */
const fs = require('fs');
const path = require('path');
const config = require('../../config');
const fallback = require('../../database/content/catalog');

const BOOTS = [3006, 3009, 3020, 3047, 3111, 3117, 3158];
const LOCALES = { 'pt-BR': 'pt_BR', 'en-US': 'en_US', 'es-ES': 'es_ES' };
const TTL = 6 * 60 * 60 * 1000; // 6 horas
const memory = new Map();
let state = { version: null, checkedAt: 0, offline: false };

fs.mkdirSync(config.cacheDir, { recursive: true });

async function fetchJson(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), config.ddragonTimeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const cacheFile = (name) => path.join(config.cacheDir, `${name.replace(/[\\/]/g, '_')}.json`);
function readCache(name) {
  try { return JSON.parse(fs.readFileSync(cacheFile(name), 'utf8')); } catch { return null; }
}
function writeCache(name, data) {
  try { fs.writeFileSync(cacheFile(name), JSON.stringify(data)); } catch (e) { console.warn('[DDragon] cache', e.message); }
}

async function getVersion() {
  // online: revalida a cada 6h; offline: tenta de novo a cada 2 min
  if (state.checkedAt && Date.now() - state.checkedAt < (state.offline ? 120000 : TTL)) return state.version;
  try {
    const versions = await fetchJson(`${config.ddragonApi}/versions.json`);
    state = { version: versions[0], checkedAt: Date.now(), offline: false };
    writeCache('version', { version: versions[0] });
  } catch (e) {
    const cached = readCache('version');
    state = { version: cached ? cached.version : null, checkedAt: Date.now(), offline: true };
    if (!state.version) console.warn('[DDragon] sem internet e sem cache — usando catálogo de reserva.');
  }
  return state.version;
}

/** Busca um arquivo do Data Dragon com cache em memória + disco. */
async function loadFile(file, lang) {
  const version = await getVersion();
  const locale = LOCALES[lang] || 'pt_BR';
  const key = `${file}-${locale}`;
  const mem = memory.get(key);
  if (mem && mem.version === version) return mem.data;

  let data = null;
  if (version) {
    const cached = readCache(`${version}-${key}`);
    if (cached) data = cached;
    else {
      try {
        data = await fetchJson(`${config.ddragonCdn}/${version}/data/${locale}/${file}.json`);
        writeCache(`${version}-${key}`, data);
      } catch (e) {
        console.warn(`[DDragon] falha ao baixar ${file} (${locale}):`, e.message);
      }
    }
  }
  if (data) memory.set(key, { version, data });
  return data;
}

const imgVersion = () => state.version || config.ddragonFallbackVersion;
const champImages = (id, full) => ({
  square: `${config.ddragonCdn}/${imgVersion()}/img/champion/${full || `${id}.png`}`,
  splash: `${config.ddragonCdn}/img/champion/splash/${id}_0.jpg`,
  loading: `${config.ddragonCdn}/img/champion/loading/${id}_0.jpg`,
});

/** Lista de campeões normalizada e ordenada por nome. */
async function getChampions(lang) {
  const json = await loadFile('champion', lang);
  let list;
  if (json && json.data) {
    list = Object.values(json.data).map((c) => ({
      id: c.id, key: c.key, name: c.name, title: c.title, tags: c.tags, info: c.info, partype: c.partype,
      range: c.stats ? c.stats.attackrange : 125, image: champImages(c.id, c.image.full),
    }));
  } else {
    list = fallback.champions.map((c) => ({ ...c, title: '', image: champImages(c.id) }));
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, lang));
}

async function getChampionMap(lang) {
  const list = await getChampions(lang);
  return new Map(list.map((c) => [c.id.toLowerCase(), c]));
}

const stripHtml = (s = '') => s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/** Itens: Map(id -> {id, name, plaintext, gold, image}) */
async function getItems(lang) {
  const json = await loadFile('item', lang);
  const map = new Map();
  if (json && json.data) {
    for (const [id, it] of Object.entries(json.data)) {
      map.set(Number(id), {
        id: Number(id), name: it.name, plaintext: it.plaintext || stripHtml(it.description).slice(0, 140),
        gold: it.gold ? it.gold.total : null, purchasable: it.gold ? it.gold.purchasable : false,
        maps: it.maps, tags: it.tags || [],
        image: `${config.ddragonCdn}/${imgVersion()}/img/item/${id}.png`,
      });
    }
  }
  // complementa com o catálogo de reserva (ids não encontrados no patch atual)
  for (const [id, name] of Object.entries(fallback.items)) {
    if (!map.has(Number(id))) {
      map.set(Number(id), { id: Number(id), name, plaintext: '', gold: null, purchasable: true, tags: BOOTS.includes(Number(id)) ? ['Boots'] : [], image: `${config.ddragonCdn}/${imgVersion()}/img/item/${id}.png`, fallback: true });
    }
  }
  return map;
}

/** Runas: árvore + Map(id -> runa) */
async function getRunes(lang) {
  const json = await loadFile('runesReforged', lang);
  let tree;
  if (Array.isArray(json)) {
    tree = json.map((p) => ({
      id: p.id, name: p.name, icon: `${config.ddragonCdn}/img/${p.icon}`,
      slots: p.slots.map((s) => s.runes.map((r) => ({ id: r.id, name: r.name, icon: `${config.ddragonCdn}/img/${r.icon}`, shortDesc: stripHtml(r.shortDesc) }))),
    }));
  } else {
    const pick = (o) => (lang === 'pt-BR' ? o.pt : o.en);
    tree = fallback.runes.map((p) => ({
      id: p.id, name: pick(p), icon: null,
      slots: p.slots.map((s) => s.map((r) => ({ id: r.id, name: pick(r), icon: null, shortDesc: '' }))),
    }));
  }
  const byId = new Map();
  for (const p of tree) {
    byId.set(p.id, { id: p.id, name: p.name, icon: p.icon, isPath: true });
    p.slots.forEach((s, i) => s.forEach((r) => byId.set(r.id, { ...r, pathId: p.id, slot: i })));
  }
  return { tree, byId };
}

/** Feitiços de invocador: Map(id -> {id, name, image}) */
async function getSummoners(lang) {
  const json = await loadFile('summoner', lang);
  const map = new Map();
  const idx = lang === 'pt-BR' ? 1 : lang === 'es-ES' ? 2 : 0;
  for (const [id, names] of Object.entries(fallback.summoners)) {
    const real = json && json.data && json.data[id];
    map.set(id, { id, name: real ? real.name : names[idx], image: `${config.ddragonCdn}/${imgVersion()}/img/spell/${id}.png` });
  }
  return map;
}

/**
 * Skins oficiais de um campeão (arquivo champion/<Id>.json do Data Dragon).
 * Devolve [{ num, name, splash, loading }] — vazio se estiver offline sem cache.
 */
async function getChampionSkins(championId, lang) {
  const json = await loadFile(`champion/${championId}`, lang);
  const c = json && json.data && json.data[championId];
  if (!c) return [];
  return c.skins.filter((s) => s.num > 0).map((s) => ({ num: s.num, name: s.name, ...skinImages(championId, s.num) }));
}
const skinImages = (id, num) => ({
  splash: `${config.ddragonCdn}/img/champion/splash/${id}_${num}.jpg`,
  loading: `${config.ddragonCdn}/img/champion/loading/${id}_${num}.jpg`,
});

function status() {
  return { version: state.version || config.ddragonFallbackVersion, offline: state.offline || !state.version };
}

module.exports = { getChampionSkins, skinImages, getVersion, getChampions, getChampionMap, getItems, getRunes, getSummoners, status };
