// Motor do jogo: brutos, level-up e simulação de combate (dados de src/data.js)
// Regras do jogo (editáveis no painel Admin; salvas em localStorage 'mybrute.rules.v1')
const RULES_KEY = 'mybrute.rules.v1';
const DEFAULT_RULES = {
  fightsPerDay: 6,      // lutas por dia
  xpWin: 2,             // XP por vitória
  xpLoss: 1,            // XP por derrota
  xpBase: 1,            // XP p/ subir = xpBase + nível * xpPerLevel
  xpPerLevel: 1,
  opponentsShown: 4,    // oponentes listados na arena
  opponentLevelRange: 1,// oponente tem nível do jogador ± este valor
  maxWeapons: 6,        // máximo de armas por bruto
  damageMultiplier: 1,  // multiplicador global de dano
  startBonusPoints: 3,  // pontos aleatórios extras na criação
};
function loadRules() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(RULES_KEY)) || {}; } catch (e) { /* sem localStorage */ }
  return { ...DEFAULT_RULES, ...saved };
}
let RULES = loadRules();
function saveRules(r) { RULES = { ...DEFAULT_RULES, ...r }; try { localStorage.setItem(RULES_KEY, JSON.stringify(RULES)); } catch (e) { /* ignora */ } }
const SKIN_TONES = ['#f6d7b8', '#e8b98f', '#c98f62', '#a06a45', '#6f4528', '#fbe6c8'];
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function weighted(entries) { // [[valor, peso], ...]
  const total = entries.reduce((s, e) => s + e[1], 0);
  let r = Math.random() * total;
  for (const [v, w] of entries) { if ((r -= w) <= 0) return v; }
  return entries[entries.length - 1][0];
}

// Efeitos de skills implementados. As demais aparecem na UI como "em breve".
const SKILL_INFO = {
  herculeanStrength: ['Força Hercúlea', '+3 de força'],
  felineAgility: ['Agilidade Felina', '+3 de agilidade'],
  lightningBolt: ['Raio', '+3 de velocidade'],
  vitality: ['Vitalidade', '+14 de vida (x1.33)'],
  immortality: ['Imortalidade', '+100 de vida'],
  armor: ['Armadura', '-10% de dano recebido'],
  toughenedSkin: ['Pele Grossa', '-5% de dano recebido'],
  shield: ['Escudo', '+20% de chance de bloqueio'],
  counterAttack: ['Contra-ataque', '+15% de chance de contra-atacar'],
  firstStrike: ['Primeiro Golpe', 'Sempre ataca primeiro'],
  vampirism: ['Vampirismo', 'Cura 25% do dano causado'],
  fastMetabolism: ['Metabolismo Rápido', 'Regenera 1% da vida por turno'],
  regeneration: ['Regeneração', 'Regenera 2% da vida por turno'],
  resistant: ['Resistente', '+15% de vida máxima'],
  hostility: ['Hostilidade', '+25% de dano contra quem acabou de atacar'],
  relentless: ['Implacável', '+10% de chance de combo'],
  haste: ['Pressa', '-20% no tempo entre ataques'],
  treat: ['Petisco', 'Cura 30% da vida uma vez, abaixo de 40%'],
  weaponsMaster: ['Mestre das Armas', '+15% de dano com armas'],
  martialArts: ['Artes Marciais', 'Punhos causam o dobro de dano'],
  fistsOfFury: ['Punhos de Fúria', 'Punhos atacam mais rápido'],
  sixthSense: ['Sexto Sentido', '+8% de esquiva'],
  untouchable: ['Intocável', '+15% de esquiva'],
};
const WEAPON_NAMES = {
  fan: 'Leque', keyboard: 'Teclado', knife: 'Faca', leek: 'Alho-poró', mug: 'Caneca', sai: 'Sai', racquet: 'Raquete',
  axe: 'Machado', bumps: 'Bumps', flail: 'Mangual', fryingPan: 'Frigideira', hatchet: 'Machadinha', mammothBone: 'Osso de Mamute',
  morningStar: 'Maça', trombone: 'Trombone', baton: 'Bastão', halbard: 'Alabarda', lance: 'Lança', trident: 'Tridente',
  whip: 'Chicote', noodleBowl: 'Tigela de Macarrão', piopio: 'Piopio', shuriken: 'Shuriken', broadsword: 'Montante',
  scimitar: 'Cimitarra', sword: 'Espada',
};
const skillName = (k) => (SKILL_INFO[k] ? SKILL_INFO[k][0] : k);
const hasEffect = (k) => !!SKILL_INFO[k];

const xpNeeded = (level) => Math.max(1, Math.round(RULES.xpBase + level * RULES.xpPerLevel));
const stats = (b) => ({
  hp: Math.round(50 + b.hpStat * 4 / 3),
  str: b.strengthStat, agi: b.agilityStat, spd: b.speedStat,
});

function newBrute(name) {
  const b = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
    name, level: 1, xp: 0, victories: 0, losses: 0,
    hpStat: 12, strengthStat: 2, agilityStat: 2, speedStat: 2,
    weapons: [], skills: [], path: [], seed: ri(0, 1e9),
    hue: ri(0, 359), skin: ri(0, SKIN_TONES.length - 1), hair: ri(0, 5), hairHue: ri(0, 359), outfit: ri(0, 4), accessory: weighted([[0, 6], [1, 2], [2, 2], [3, 1], [4, 1], [5, 2]]), fightsLeft: RULES.fightsPerDay, lastDay: today(), log: [],
  };
  // distribui 3 pontos extras aleatórios
  for (let i = 0; i < RULES.startBonusPoints; i++) b[pick(['strengthStat', 'agilityStat', 'speedStat'])]++;
  return b;
}
function today() { return new Date().toISOString().slice(0, 10); }
function refreshDaily(b) { if (b.lastDay !== today()) { b.lastDay = today(); b.fightsLeft = RULES.fightsPerDay; } }

// Gera duas opções de level-up (como a "escolha de destino" do jogo)
function levelUpChoices(b) {
  const make = () => {
    const kind = weighted([['stat', 5], ['weapon', 3], ['skill', 3]]);
    if (kind === 'weapon') {
      const pool = Object.entries(WEAPONS).filter(([k]) => !b.weapons.includes(k) && b.weapons.length < RULES.maxWeapons);
      if (pool.length) return { kind, key: weighted(pool.map(([k, w]) => [k, w.odds])) };
    }
    if (kind === 'skill') {
      const pool = Object.entries(SKILLS).filter(([k, s]) => !b.skills.includes(k) && s.type !== 'talent' && hasEffect(k));
      if (pool.length) return { kind, key: weighted(pool.map(([k, s]) => [k, s.odds])) };
    }
    return { kind: 'stat', key: pick(['hpStat', 'strengthStat', 'agilityStat', 'speedStat']), amount: 0 };
  };
  const a = make(); let c = make(), tries = 0;
  while (c.kind === a.kind && c.key === a.key && tries++ < 20) c = make();
  [a, c].forEach((o) => { if (o.kind === 'stat') o.amount = o.key === 'hpStat' ? ri(5, 8) : ri(1, 2); });
  return [a, c];
}
function applyChoice(b, ch) {
  if (ch.kind === 'stat') b[ch.key] += ch.amount;
  else if (ch.kind === 'weapon') b.weapons.push(ch.key);
  else if (ch.kind === 'skill') {
    b.skills.push(ch.key);
    if (ch.key === 'herculeanStrength') b.strengthStat += 3;
    if (ch.key === 'felineAgility') b.agilityStat += 3;
    if (ch.key === 'lightningBolt') b.speedStat += 3;
    if (ch.key === 'vitality') b.hpStat += 14;
    if (ch.key === 'immortality') b.hpStat += 75;
  }
  b.level++; b.xp = 0;
  b.path.push(ch.kind);
}
function gainXP(b, n) { // devolve true se subiu de nível
  b.xp += n;
  if (b.xp >= xpNeeded(b.level)) return true;
  return false;
}

function makeOpponent(player) {
  const level = Math.max(1, player.level + ri(-RULES.opponentLevelRange, RULES.opponentLevelRange));
  const o = newBrute(pick(['FuryGoat', 'xUeki', 'vyakor4', 'Bruto', 'Mazinho', 'Hadouk', 'GrosBill', 'Ratinho', 'Kaboom', 'Titan', 'Zorg', 'Pirika']) + ri(1, 99));
  while (o.level < level) applyChoice(o, pick(levelUpChoices(o)));
  return o;
}

// ---------- Combate ----------
function fighter(b) {
  const s = stats(b);
  let maxHp = s.hp;
  if (b.skills.includes('resistant')) maxHp = Math.round(maxHp * 1.15);
  return {
    b, name: b.name, maxHp, hp: maxHp, str: s.str, agi: s.agi, spd: s.spd,
    next: 0, treat: b.skills.includes('treat'), has: (k) => b.skills.includes(k),
  };
}
function chooseWeapon(f) {
  const pool = f.b.weapons.map((k) => [k, WEAPONS[k].odds]);
  pool.push(['fist', Math.max(5, 30 / (f.b.weapons.length + 1))]);
  return weighted(pool);
}
function interval(f, w) {
  let t = w === 'fist' ? (f.has('fistsOfFury') ? 0.9 : 1.2) : WEAPONS[w].tempo;
  if (f.has('haste')) t *= 0.8;
  return t * 10 / (10 + f.spd * 0.9);
}
function strike(att, def, steps, depth = 0) {
  const w = chooseWeapon(att);
  const wd = w === 'fist' ? { damage: 6, accuracy: 0, criticalChance: 0.05, reversal: 0 } : WEAPONS[w];
  const evade = Math.min(0.6, Math.max(0, 0.04 + def.agi * 0.02 + (def.has('sixthSense') ? 0.08 : 0) + (def.has('untouchable') ? 0.15 : 0) - wd.accuracy * 0.5));
  const base = { actor: att.name, target: def.name, weapon: w };
  if (Math.random() < evade) { steps.push({ ...base, type: 'evade' }); return; }
  const blockC = Math.min(0.55, def.b.weapons.reduce((m, k) => Math.max(m, WEAPONS[k].block), 0) * 0.5 + (def.has('shield') ? 0.2 : 0));
  if (blockC > 0 && Math.random() < blockC) { steps.push({ ...base, type: 'block' }); return; }
  let dmg = wd.damage * (0.8 + Math.random() * 0.4) * (1 + att.str * 0.08) * RULES.damageMultiplier;
  if (w === 'fist' && att.has('martialArts')) dmg *= 2;
  if (w !== 'fist' && att.has('weaponsMaster')) dmg *= 1.15;
  if (att.has('hostility') && att.lastHitBy === def.name) dmg *= 1.25;
  const crit = Math.random() < wd.criticalChance * 0.5;
  if (crit) dmg *= 1.5;
  if (def.has('armor')) dmg *= 0.9;
  if (def.has('toughenedSkin')) dmg *= 0.95;
  dmg = Math.max(1, Math.round(dmg));
  def.hp = Math.max(0, def.hp - dmg); def.lastHitBy = att.name;
  let heal = 0;
  if (att.has('vampirism')) { heal = Math.round(dmg * 0.25); att.hp = Math.min(att.maxHp, att.hp + heal); }
  steps.push({ ...base, type: crit ? 'crit' : 'hit', dmg, heal, hp: { [att.name]: att.hp, [def.name]: def.hp } });
  if (def.treat && def.hp > 0 && def.hp < def.maxHp * 0.4) {
    def.treat = false; const h = Math.round(def.maxHp * 0.3); def.hp += h;
    steps.push({ actor: def.name, target: def.name, type: 'heal', dmg: h, weapon: 'treat', hp: { [def.name]: def.hp, [att.name]: att.hp } });
  }
  if (def.hp > 0 && depth < 2) { // reversão / contra-ataque
    const counter = Math.max(0, (def.b.weapons.reduce((m, k) => Math.max(m, WEAPONS[k].reversal), 0)) * 0.5 + (def.has('counterAttack') ? 0.15 : 0));
    if (Math.random() < counter) { steps.push({ actor: def.name, target: att.name, type: 'counter' }); strike(def, att, steps, depth + 1); return; }
    if (att.hp > 0 && Math.random() < Math.max(0, wd.combo || 0) + (att.has('relentless') ? 0.1 : 0)) { steps.push({ actor: att.name, target: def.name, type: 'combo' }); strike(att, def, steps, depth + 1); }
  }
}
function simulate(playerBrute, oppBrute) {
  const A = fighter(playerBrute), B = fighter(oppBrute);
  if (B.name === A.name) B.name = B.name + ' (2)';
  const steps = [];
  const first = A.has('firstStrike') ? A : B.has('firstStrike') ? B : null;
  A.next = (first === A ? -1 : 0) + Math.random() * 0.1; B.next = (first === B ? -1 : 0) + Math.random() * 0.1;
  let guard = 0;
  while (A.hp > 0 && B.hp > 0 && guard++ < 400) {
    const att = A.next <= B.next ? A : B, def = att === A ? B : A;
    strike(att, def, steps);
    att.next += interval(att, chooseWeapon(att));
    for (const f of [A, B]) {
      const r = f.has('regeneration') ? 0.02 : f.has('fastMetabolism') ? 0.01 : 0;
      if (r && f.hp > 0 && f.hp < f.maxHp) {
        const h = Math.max(1, Math.round(f.maxHp * r)); f.hp = Math.min(f.maxHp, f.hp + h);
        steps.push({ actor: f.name, target: f.name, type: 'regen', dmg: h, hp: { [f.name]: f.hp, [(f === A ? B : A).name]: (f === A ? B : A).hp } });
      }
    }
  }
  const winner = A.hp > 0 ? A : B.hp > 0 ? B : (Math.random() < 0.5 ? A : B);
  return { steps, winner: winner === A ? 'player' : 'opponent', a: { name: A.name, maxHp: A.maxHp }, b: { name: B.name, maxHp: B.maxHp } };
}
if (typeof module !== 'undefined') module.exports = { newBrute, simulate, makeOpponent, levelUpChoices, applyChoice, gainXP, xpNeeded, stats, refreshDaily, DEFAULT_RULES, saveRules, SKIN_TONES };
