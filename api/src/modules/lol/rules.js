/**
 * Regras usadas quando o campeão não tem build curada e para os itens
 * situacionais (com base na composição inimiga).
 */
const P = 8000, D = 8100, S = 8200, I = 8300, Rz = 8400;

/** Build genérica por perfil */
const GENERIC = {
  marksman: { runes: { primaryPath: P, keystone: 8008, primary: [8009, 9104, 8017], secondaryPath: I, secondary: [8304, 8345] },
    skills: 'Q > W > E', items: { start: [1055, 2003], boots: 3006, core: [6672, 3031, 3036] } },
  fighter: { runes: { primaryPath: P, keystone: 8010, primary: [9111, 9104, 8299], secondaryPath: Rz, secondary: [8444, 8242] },
    skills: 'Q > E > W', items: { start: [1055, 2003], boots: 3047, core: [3071, 3053, 6333] } },
  assassin: { runes: { primaryPath: D, keystone: 8112, primary: [8143, 8140, 8106], secondaryPath: S, secondary: [8210, 8237] },
    skills: 'Q > E > W', items: { start: [1036, 2003], boots: 3158, core: [3142, 6694, 3814] } },
  mage: { runes: { primaryPath: S, keystone: 8229, primary: [8226, 8210, 8237], secondaryPath: I, secondary: [8304, 8345] },
    skills: 'Q > E > W', items: { start: [1056, 2003], boots: 3020, core: [6655, 4645, 3089] } },
  apfighter: { runes: { primaryPath: P, keystone: 8010, primary: [9111, 9105, 8299], secondaryPath: Rz, secondary: [8444, 8242] },
    skills: 'Q > E > W', items: { start: [1056, 2003], boots: 3047, core: [4633, 3157, 4645] } },
  tank: { runes: { primaryPath: Rz, keystone: 8437, primary: [8446, 8444, 8451], secondaryPath: I, secondary: [8304, 8347] },
    skills: 'Q > E > W', items: { start: [1054, 2003], boots: 3047, core: [3068, 3075, 4401] } },
  enchanter: { runes: { primaryPath: S, keystone: 8214, primary: [8226, 8210, 8237], secondaryPath: Rz, secondary: [8463, 8453] },
    skills: 'E > Q > W', items: { start: [3865, 2003], boots: 3158, core: [6617, 3504, 3107] } },
  supporttank: { runes: { primaryPath: Rz, keystone: 8439, primary: [8463, 8473, 8242], secondaryPath: I, secondary: [8345, 8347] },
    skills: 'Q > W > E', items: { start: [3865, 2003], boots: 3047, core: [3190, 3109, 3075] } },
};

const SUMMONERS = {
  TOP: ['SummonerFlash', 'SummonerTeleport'], JUNGLE: ['SummonerSmite', 'SummonerFlash'], MID: ['SummonerFlash', 'SummonerDot'],
  ADC: ['SummonerFlash', 'SummonerHeal'], SUPPORT: ['SummonerFlash', 'SummonerDot'],
};

/** Campeões comuns por rota — sugeridos como prováveis oponentes. */
const ROLE_POOL = {
  TOP: ['Darius', 'Garen', 'Malphite', 'Teemo', 'Fiora', 'Jax', 'Sett', 'Renekton', 'Mordekaiser', 'Camille', 'Aatrox', 'KSante'],
  JUNGLE: ['LeeSin', 'Vi', 'Amumu', 'Graves', 'Kayn', 'Viego', 'Khazix', 'Warwick', 'Nocturne', 'Elise', 'Hecarim', 'JarvanIV'],
  MID: ['Ahri', 'Yasuo', 'Zed', 'Lux', 'Syndra', 'Sylas', 'Katarina', 'Akali', 'Viktor', 'Orianna', 'Yone', 'Fizz'],
  ADC: ['Jinx', 'Kaisa', 'Ezreal', 'MissFortune', 'Caitlyn', 'Jhin', 'Draven', 'Lucian', 'Vayne', 'Samira', 'Ashe', 'Smolder'],
  SUPPORT: ['Morgana', 'Leona', 'Thresh', 'Nautilus', 'Lulu', 'Nami', 'Blitzcrank', 'Pyke', 'Janna', 'Braum', 'Karma', 'Rakan'],
};

// Listas de características usadas pelas regras situacionais
const HEALERS = ['Soraka', 'Aatrox', 'Vladimir', 'Sylas', 'Warwick', 'Yuumi', 'DrMundo', 'Fiddlesticks', 'Swain', 'Briar', 'Nami',
  'Sona', 'Olaf', 'Darius', 'Volibear', 'Illaoi', 'Senna', 'Renata', 'Milio', 'Trundle', 'Udyr', 'Kayn', 'Irelia', 'Gwen', 'Belveth', 'Samira', 'Viego'];
const HEAVY_CC = ['Leona', 'Nautilus', 'Thresh', 'Morgana', 'Amumu', 'Malphite', 'Sejuani', 'Maokai', 'Lissandra', 'Ashe', 'Annie',
  'Rell', 'Alistar', 'Blitzcrank', 'Lux', 'Zyra', 'Rammus', 'Zac', 'Galio', 'Braum', 'Taric', 'Skarner', 'Vi', 'JarvanIV', 'Ornn', 'Sion', 'Poppy', 'Neeko', 'Seraphine'];
const SUPPRESSION = ['Malzahar', 'Warwick', 'Skarner', 'Urgot'];
const SHIELDERS = ['Lulu', 'Janna', 'Karma', 'Sett', 'Yuumi', 'Seraphine', 'Rakan', 'Lux', 'Ivern', 'Milio', 'Renata', 'Orianna', 'Braum', 'Shen', 'Taric', 'Sion'];
const UNTARGETABLE = ['Kindred', 'Tryndamere', 'Zilean', 'Kayle', 'Taric', 'Fiora', 'Vladimir'];
const AUTO_ATTACKERS = ['MasterYi', 'Jax', 'Vayne', 'Twitch', 'KogMaw', 'Tryndamere', 'Kayle', 'Yasuo', 'Yone', 'Belveth', 'Jinx', 'Draven', 'Fiora'];
// Campeões cuja força depende de controles (afetados pelo Escudo Negro / Escudo de Feitiço)
const CC_RELIANT = ['Leona', 'Nautilus', 'Thresh', 'Blitzcrank', 'Amumu', 'Malphite', 'Morgana', 'Lux', 'Ahri', 'Alistar', 'Rell',
  'Pyke', 'Rakan', 'Sejuani', 'Maokai', 'Zyra', 'Annie', 'Ashe', 'Vi', 'LeeSin', 'Lissandra', 'Syndra', 'Galio', 'Rammus', 'Neeko', 'Seraphine', 'Braum', 'Zac', 'JarvanIV', 'Skarner', 'Poppy'];
// Ultimates/engages que se anulam com estase (Zhonya)
const ZHONYA_TARGETS = ['Zed', 'Fizz', 'Karthus', 'Vladimir', 'Mordekaiser', 'Malzahar', 'Nocturne', 'Talon', 'Katarina', 'Diana', 'Kennen', 'Amumu', 'Leona', 'Sett'];

/** Define o "perfil" do campeão a partir das tags/info do Data Dragon e da rota. */
function profileOf(champ, role) {
  const [t1, t2] = champ.tags || [];
  const ap = (champ.info && champ.info.magic) > (champ.info && champ.info.attack);
  if (role === 'SUPPORT') {
    if (t1 === 'Tank' || t2 === 'Tank') return 'supporttank';
    if (t1 === 'Support') return ap ? 'enchanter' : 'supporttank';
    if (t1 === 'Marksman') return 'marksman';
    if (t1 === 'Mage' || ap) return 'mage';
    return 'supporttank';
  }
  if (t1 === 'Marksman') return ap ? 'mage' : 'marksman';
  if (t1 === 'Tank') return role === 'MID' && ap ? 'mage' : 'tank';
  if (t1 === 'Mage') return 'mage';
  if (t1 === 'Support') return ap ? 'mage' : 'fighter';
  if (t1 === 'Assassin') return ap ? 'mage' : 'assassin';
  if (t1 === 'Fighter') return ap ? 'apfighter' : 'fighter';
  return ap ? 'mage' : 'fighter';
}

/** Ajusta a build genérica para a rota (selva/suporte). */
function adaptForRole(build, role, profile) {
  const items = { ...build.items, start: [...build.items.start], core: [...build.items.core] };
  if (role === 'JUNGLE') items.start = [profile === 'tank' ? 1103 : profile === 'mage' || profile === 'apfighter' ? 1102 : 1101, 2003];
  if (role === 'SUPPORT' && !['enchanter', 'supporttank'].includes(profile)) items.start = [3865, 2003];
  return { ...build, items };
}

module.exports = {
  GENERIC, SUMMONERS, ROLE_POOL, HEALERS, HEAVY_CC, SUPPRESSION, SHIELDERS, UNTARGETABLE,
  AUTO_ATTACKERS, CC_RELIANT, ZHONYA_TARGETS, profileOf, adaptForRole,
};
