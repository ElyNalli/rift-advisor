/**
 * Catálogo inicial da LOJA DE SKINS (lúdica). As imagens e os nomes oficiais
 * traduzidos vêm do Data Dragon da Riot pelo número da skin; o nome abaixo é só reserva.
 * Os "bônus" são piadas — skins não dão vantagem nenhuma no jogo. O pagamento é simulado.
 */
const R = { COMUM: 14.9, EPICA: 29.9, LENDARIA: 59.9, ULTIMATE: 99.9 };

// [campeão, número da skin, nome de reserva, raridade, ateliê (índice do parceiro 1..4)]
const SKINS = [
  ['Garen', 1, 'Sanguine Garen', 'COMUM', 1], ['Garen', 3, 'Commando Garen', 'EPICA', 2],
  ['Darius', 1, 'Lord Darius', 'EPICA', 1], ['Darius', 3, 'Woad King Darius', 'LENDARIA', 2],
  ['Malphite', 1, 'Shamrock Malphite', 'COMUM', 3], ['Malphite', 3, 'Marble Malphite', 'EPICA', 1],
  ['Teemo', 1, 'Happy Elf Teemo', 'COMUM', 3], ['Teemo', 3, 'Badger Teemo', 'LENDARIA', 2],
  ['LeeSin', 1, 'Traditional Lee Sin', 'COMUM', 1], ['LeeSin', 3, 'Dragon Fist Lee Sin', 'ULTIMATE', 2],
  ['Vi', 1, 'Neon Strike Vi', 'EPICA', 3], ['Vi', 3, 'Debonair Vi', 'LENDARIA', 1],
  ['Amumu', 1, 'Pharaoh Amumu', 'COMUM', 3], ['Amumu', 3, 'Emumu', 'EPICA', 2],
  ['Ahri', 1, 'Dynasty Ahri', 'EPICA', 1], ['Ahri', 3, 'Foxfire Ahri', 'LENDARIA', 2],
  ['Yasuo', 1, 'High Noon Yasuo', 'LENDARIA', 2], ['Yasuo', 2, 'PROJECT: Yasuo', 'ULTIMATE', 1],
  ['Zed', 1, 'Shockblade Zed', 'EPICA', 3], ['Zed', 3, 'PROJECT: Zed', 'LENDARIA', 1],
  ['Lux', 1, 'Sorceress Lux', 'COMUM', 2], ['Lux', 3, 'Commando Lux', 'EPICA', 3],
  ['Syndra', 1, 'Justicar Syndra', 'EPICA', 1], ['Syndra', 3, 'Queen of Diamonds Syndra', 'LENDARIA', 2],
  ['Jinx', 1, 'Mafia Jinx', 'EPICA', 3], ['Jinx', 2, 'Firecracker Jinx', 'LENDARIA', 2],
  ['Ezreal', 1, 'Nottingham Ezreal', 'COMUM', 1], ['Ezreal', 3, 'Frosted Ezreal', 'EPICA', 3],
  ['MissFortune', 1, 'Cowgirl Miss Fortune', 'COMUM', 2], ['MissFortune', 3, 'Secret Agent Miss Fortune', 'EPICA', 1],
  ['Morgana', 1, 'Exiled Morgana', 'COMUM', 3], ['Morgana', 3, 'Blade Mistress Morgana', 'EPICA', 2],
  ['Leona', 1, 'Valkyrie Leona', 'EPICA', 1], ['Leona', 3, 'Iron Solari Leona', 'LENDARIA', 3],
  ['Thresh', 1, 'Deep Terror Thresh', 'EPICA', 2], ['Thresh', 2, 'Championship Thresh', 'ULTIMATE', 1],
  ['Nautilus', 1, 'Abyssal Nautilus', 'COMUM', 3], ['Nautilus', 3, 'AstroNautilus', 'LENDARIA', 2],
];

/** "Bônus" irônicos (pt, en, es) — distribuídos entre as skins e editáveis no ERP. */
const BONUS = [
  ['+200% de chance de culpar o jungle quando der errado.', '+200% chance of blaming your jungler when things go wrong.', '+200% de probabilidad de culpar al jungla cuando sale mal.'],
  ['Não aumenta seu dano, mas você morre mais bonito.', "Doesn't increase your damage, but you die prettier.", 'No aumenta tu daño, pero mueres más bonito.'],
  ['+15 de Confiança Excessiva. Efeito colateral: flash na parede.', '+15 Overconfidence. Side effect: flashing into walls.', '+15 de Exceso de Confianza. Efecto secundario: flash contra la pared.'],
  ['Reduz em 0% o tempo de recarga. Mas o brilho é lindo.', 'Reduces cooldowns by 0%. But the glow is gorgeous.', 'Reduce el enfriamiento en un 0%. Pero el brillo es precioso.'],
  ['Passiva: seu time acha que você é bom (por 3 minutos).', 'Passive: your team thinks you are good (for 3 minutes).', 'Pasiva: tu equipo cree que eres bueno (durante 3 minutos).'],
  ['Comprovado: 100% dos donos já perderam uma partida.', 'Proven: 100% of owners have lost a game.', 'Comprobado: el 100% de los dueños ya perdió una partida.'],
  ['Ativo: digitar "gg ez" fica 40% mais convincente.', 'Active: typing "gg ez" becomes 40% more convincing.', 'Activo: escribir "gg ez" es un 40% más convincente.'],
  ['Aumenta a vontade de jogar "só mais uma".', 'Increases the urge to play "just one more".', 'Aumenta las ganas de jugar "solo una más".'],
  ['Inimigos param para admirar a skin (não param).', 'Enemies stop to admire the skin (they do not).', 'Los enemigos se detienen a admirar la skin (no lo hacen).'],
  ['Garantia de elo: o mesmo de antes, só que estiloso.', 'Rank guarantee: same as before, but stylish.', 'Garantía de rango: el mismo de antes, pero con estilo.'],
  ['+1 de Carisma no lobby. Nenhum efeito na Summoner\'s Rift.', "+1 Charisma in the lobby. No effect on Summoner's Rift.", '+1 de Carisma en el lobby. Ningún efecto en la Grieta.'],
  ['Edição limitada: tão limitada quanto a sua paciência com o ADC.', 'Limited edition: as limited as your patience with your ADC.', 'Edición limitada: tan limitada como tu paciencia con el tirador.'],
];

/** Estoque inicial por raridade (sim, skins digitais com estoque — faz parte da piada). */
const STOCK = { COMUM: 50, EPICA: 25, LENDARIA: 10, ULTIMATE: 3 };

module.exports = { SKINS, BONUS, STOCK, PRICES: R };
