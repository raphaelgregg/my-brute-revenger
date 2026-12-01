// Motor do jogo: regras, brutos, level-up e combate (dados de src/data.js).
// Não depende do DOM: pode ser testado em Node (ver tests/engine.test.js).

// ---------- Regras (editáveis no painel Admin; salvas em localStorage 'mybrute.rules.v1') ----------
const RULES_KEY = 'mybrute.rules.v1';
const RULE_META = { // label, mínimo, máximo, passo, inteiro?
  fightsPerDay: ['Lutas por dia', 0, 100, 1, true],
  xpWin: ['XP por vitória', 0, 50, 1, true],
  xpLoss: ['XP por derrota', 0, 50, 1, true],
  manualXpBonus: ['XP extra por vitória no modo manual', 0, 50, 1, true],
  xpBase: ['XP base para subir de nível', 0, 50, 1, true],
  xpPerLevel: ['XP extra por nível', 0, 20, 1, true],
  opponentsShown: ['Oponentes na arena', 1, 12, 1, true],
  opponentLevelRange: ['Variação de nível do oponente (±)', 0, 10, 1, true],
  maxWeapons: ['Máximo de armas', 0, 26, 1, true],
  maxBrutes: ['Máximo de brutos por jogador', 1, 20, 1, true],
  damageMultiplier: ['Multiplicador de dano', 0.1, 5, 0.1, false],
  startBonusPoints: ['Pontos extras na criação', 0, 20, 1, true],
};
const DEFAULT_RULES = {
  fightsPerDay: 6, xpWin: 2, xpLoss: 1, manualXpBonus: 1, xpBase: 1, xpPerLevel: 1,
  opponentsShown: 4, opponentLevelRange: 1, maxWeapons: 6, maxBrutes: 3, damageMultiplier: 1, startBonusPoints: 3,
};
// Descarta chaves desconhecidas e valores inválidos; limita ao intervalo permitido.
function sanitizeRules(r) {
  const out = { ...DEFAULT_RULES };
  if (!r || typeof r !== 'object') return out;
  for (const [k, [, mn, mx, , int]] of Object.entries(RULE_META)) {
    let v = Number(r[k]);
    if (!Number.isFinite(v)) continue;
    if (int) v = Math.round(v);
    out[k] = Math.min(mx, Math.max(mn, v));
  }
  return out;
}
function loadRules() {
  try { return sanitizeRules(JSON.parse(localStorage.getItem(RULES_KEY))); } catch (e) { return sanitizeRules(null); }
}
let RULES = loadRules();
function saveRules(r) { RULES = sanitizeRules(r); try { localStorage.setItem(RULES_KEY, JSON.stringify(RULES)); } catch (e) { /* ignora */ } }

const SKIN_TONES = ['#f6d7b8', '#e8b98f', '#c98f62', '#a06a45', '#6f4528', '#fbe6c8'];
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function weighted(entries) { // [[valor, peso], ...]
  const total = entries.reduce((s, e) => s + e[1], 0);
  let r = Math.random() * total;
  for (const [v, w] of entries) { if ((r -= w) <= 0) return v; }
  return entries[entries.length - 1][0];
}
// Data local (YYYY-MM-DD): o dia do jogo vira à meia-noite do jogador, não em UTC.
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const uuid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);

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
    id: uuid(), name, level: 1, xp: 0, victories: 0, losses: 0,
    hpStat: 12, strengthStat: 2, agilityStat: 2, speedStat: 2,
    weapons: [], skills: [], path: [], seed: ri(0, 1e9), pending: null,
    hue: ri(0, 359), skin: ri(0, SKIN_TONES.length - 1), hair: ri(0, 5), hairHue: ri(0, 359), outfit: ri(0, 4),
    accessory: weighted([[0, 6], [1, 2], [2, 2], [3, 1], [4, 1], [5, 2]]),
    fightsLeft: RULES.fightsPerDay, lastDay: today(), log: [],
  };
  for (let i = 0; i < RULES.startBonusPoints; i++) b[pick(['strengthStat', 'agilityStat', 'speedStat'])]++;
  return b;
}
function refreshDaily(b) { if (b.lastDay !== today()) { b.lastDay = today(); b.fightsLeft = RULES.fightsPerDay; } }

// ---------- Validação de dados (save antigo, importação, localStorage corrompido) ----------
const clampInt = (v, d, mn, mx) => { v = Number(v); return Number.isFinite(v) ? Math.min(mx, Math.max(mn, Math.round(v))) : d; };
const cleanText = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
function normalizeBrute(r) {
  if (!r || typeof r !== 'object') return null;
  const name = cleanText(r.name, 16);
  if (!name) return null;
  const uniq = (arr, ok, max) => [...new Set((Array.isArray(arr) ? arr : []).filter((k) => typeof k === 'string' && ok(k)))].slice(0, max);
  return {
    id: typeof r.id === 'string' && /^[\w-]{1,64}$/.test(r.id) ? r.id : uuid(),
    name, level: clampInt(r.level, 1, 1, 999), xp: clampInt(r.xp, 0, 0, 1e6),
    victories: clampInt(r.victories, 0, 0, 1e6), losses: clampInt(r.losses, 0, 0, 1e6),
    hpStat: clampInt(r.hpStat, 12, 1, 9999), strengthStat: clampInt(r.strengthStat, 2, 1, 999),
    agilityStat: clampInt(r.agilityStat, 2, 1, 999), speedStat: clampInt(r.speedStat, 2, 1, 999),
    weapons: uniq(r.weapons, (k) => hasOwn(WEAPONS, k), 26), skills: uniq(r.skills, (k) => hasOwn(SKILLS, k), 60),
    path: (Array.isArray(r.path) ? r.path : []).filter((k) => ['stat', 'weapon', 'skill'].includes(k)).slice(0, 999),
    seed: clampInt(r.seed, ri(0, 1e9), 0, 1e9), hue: clampInt(r.hue, 0, 0, 359), skin: clampInt(r.skin, 0, 0, SKIN_TONES.length - 1),
    hair: clampInt(r.hair, 1, 0, 5), hairHue: clampInt(r.hairHue, 30, 0, 359), outfit: clampInt(r.outfit, 0, 0, 4), accessory: clampInt(r.accessory, 0, 0, 5),
    fightsLeft: clampInt(r.fightsLeft, RULES.fightsPerDay, 0, 1000), lastDay: typeof r.lastDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.lastDay) ? r.lastDay : today(),
    log: (Array.isArray(r.log) ? r.log : []).slice(0, 50).filter((l) => l && typeof l === 'object').map((l) => ({
      cls: l.cls === 'lose' ? 'lose' : 'win', kind: ['win', 'lose', 'up'].includes(l.kind) ? l.kind : (l.cls === 'lose' ? 'lose' : 'win'), text: cleanText(l.text, 200),
    })),
    pending: r.pending && typeof r.pending === 'object' ? { name: cleanText(r.pending.name, 16) || '???', level: clampInt(r.pending.level, 1, 1, 999) } : null,
  };
}
function normalizeState(raw) {
  const s = { brutes: [], current: null, opponents: [], opponentsFor: null, rivals: null, rivalsDay: null, speed: 1, manual: true };
  if (!raw || typeof raw !== 'object') return s;
  const ids = new Set();
  for (const r of Array.isArray(raw.brutes) ? raw.brutes.slice(0, 50) : []) {
    const b = normalizeBrute(r);
    if (b && !ids.has(b.id)) { ids.add(b.id); s.brutes.push(b); }
  }
  s.current = ids.has(raw.current) ? raw.current : (s.brutes[0] ? s.brutes[0].id : null);
  s.opponents = (Array.isArray(raw.opponents) ? raw.opponents : []).slice(0, 12).map(normalizeBrute).filter(Boolean);
  s.opponentsFor = typeof raw.opponentsFor === 'string' ? raw.opponentsFor.slice(0, 120) : null;
  if (Array.isArray(raw.rivals)) s.rivals = raw.rivals.slice(0, 40).filter((r) => r && typeof r === 'object' && cleanText(r.name, 16)).map((r) => ({ name: cleanText(r.name, 16), level: clampInt(r.level, 1, 1, 99), xp: clampInt(r.xp, 0, 0, 999), victories: clampInt(r.victories, 0, 0, 1e6), losses: clampInt(r.losses, 0, 0, 1e6) }));
  s.rivalsDay = typeof raw.rivalsDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.rivalsDay) ? raw.rivalsDay : null;
  s.speed = [1, 2, 4].includes(raw.speed) ? raw.speed : 1;
  s.manual = raw.manual !== false;
  return s;
}

// ---------- Level-up ----------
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
  b.xp = Math.max(0, b.xp - xpNeeded(b.level)); // o XP excedente passa para o próximo nível
  b.level++;
  b.path.push(ch.kind);
}

function makeOpponent(player) {
  const level = Math.max(1, player.level + ri(-RULES.opponentLevelRange, RULES.opponentLevelRange));
  const o = newBrute(pick(['FuryGoat', 'xUeki', 'vyakor', 'Bruto', 'Mazinho', 'Hadouk', 'GrosBill', 'Ratinho', 'Kaboom', 'Titan', 'Zorg', 'Pirika']) + ri(1, 99));
  while (o.level < level) applyChoice(o, pick(levelUpChoices(o)));
  o.xp = 0;
  return o;
}

// ---------- Combate ----------
// Ações do jogador no modo manual. Cada ação gasta o turno; o tempo até o próximo turno depende dela.
const COMBAT = {
  powerMult: 1.6, powerAccPenalty: 0.2, powerCooldown: 2, powerTime: 1.4,   // golpe forte
  guardDamage: 0.4, guardBlock: 0.3, guardCounter: 0.25, guardTime: 0.7,    // defender (vale para o próximo golpe recebido)
  dodgeBonus: 0.45, dodgeCooldown: 2, dodgeTime: 0.8,                       // esquivar (vale para o próximo golpe recebido)
  potionHeal: 0.3, potionTime: 1,                                           // poção (1 por luta)
  evadeCap: 0.6, evadeCapDodging: 0.85, maxTurns: 300,
};
const ACTIONS = {
  attack: { label: 'Atacar', desc: 'Ataque normal com a arma escolhida.' },
  power: { label: 'Golpe forte', desc: `+${Math.round((COMBAT.powerMult - 1) * 100)}% de dano, mas erra mais e demora a se recuperar. Recarga: ${COMBAT.powerCooldown} turnos.` },
  guard: { label: 'Defender', desc: `O próximo golpe recebido causa ${Math.round(COMBAT.guardDamage * 100)}% do dano, com mais chance de bloquear e contra-atacar. Você age mais rápido.` },
  dodge: { label: 'Esquivar', desc: `+${Math.round(COMBAT.dodgeBonus * 100)}% de esquiva contra o próximo golpe recebido. Recarga: ${COMBAT.dodgeCooldown} turnos.` },
  potion: { label: 'Poção', desc: `Recupera ${Math.round(COMBAT.potionHeal * 100)}% da vida máxima. Uma vez por luta.` },
};
function fighter(b) {
  const s = stats(b);
  let maxHp = s.hp;
  if (b.skills.includes('resistant')) maxHp = Math.round(maxHp * 1.15);
  return {
    b, name: b.name, maxHp, hp: maxHp, str: s.str, agi: s.agi, spd: s.spd,
    next: 0, treat: b.skills.includes('treat'), has: (k) => b.skills.includes(k),
    guard: false, dodge: false, cd: { power: 0, dodge: 0 }, potions: 1,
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
// Um golpe de `att` em `def`. `forced`: arma já escolhida no turno; `mods.power`: golpe forte.
function strike(att, def, steps, depth = 0, forced = null, mods = {}) {
  const w = forced || chooseWeapon(att);
  const wd = w === 'fist' ? { damage: 6, accuracy: 0, criticalChance: 0.05, reversal: 0 } : WEAPONS[w];
  const guarded = def.guard, dodging = def.dodge; def.guard = false; def.dodge = false; // consumidos pelo golpe recebido
  const base = { actor: att.name, target: def.name, weapon: w, ...(mods.power ? { power: true } : {}) };
  const evade = Math.min(dodging ? COMBAT.evadeCapDodging : COMBAT.evadeCap, Math.max(0,
    0.04 + def.agi * 0.02 + (def.has('sixthSense') ? 0.08 : 0) + (def.has('untouchable') ? 0.15 : 0) - wd.accuracy * 0.5
    + (mods.power ? COMBAT.powerAccPenalty : 0) + (dodging ? COMBAT.dodgeBonus : 0)));
  if (Math.random() < evade) { steps.push({ ...base, type: 'evade' }); return; }
  const blockC = Math.min(0.75, def.b.weapons.reduce((m, k) => Math.max(m, WEAPONS[k].block), 0) * 0.5 + (def.has('shield') ? 0.2 : 0) + (guarded ? COMBAT.guardBlock : 0));
  if (blockC > 0 && Math.random() < blockC) { steps.push({ ...base, type: 'block', ...(guarded ? { guarded: true } : {}) }); return; }
  let dmg = wd.damage * (0.8 + Math.random() * 0.4) * (1 + att.str * 0.08) * RULES.damageMultiplier;
  if (mods.power) dmg *= COMBAT.powerMult;
  if (w === 'fist' && att.has('martialArts')) dmg *= 2;
  if (w !== 'fist' && att.has('weaponsMaster')) dmg *= 1.15;
  if (att.has('hostility') && att.lastHitBy === def.name) dmg *= 1.25;
  const crit = Math.random() < wd.criticalChance * 0.5;
  if (crit) dmg *= 1.5;
  if (def.has('armor')) dmg *= 0.9;
  if (def.has('toughenedSkin')) dmg *= 0.95;
  if (guarded) dmg *= COMBAT.guardDamage;
  dmg = Math.max(1, Math.round(dmg));
  def.hp = Math.max(0, def.hp - dmg); def.lastHitBy = att.name;
  let heal = 0;
  if (att.has('vampirism')) { heal = Math.round(dmg * 0.25); att.hp = Math.min(att.maxHp, att.hp + heal); }
  steps.push({ ...base, type: crit ? 'crit' : 'hit', dmg, heal, ...(guarded ? { guarded: true } : {}), hp: { [att.name]: att.hp, [def.name]: def.hp } });
  if (def.treat && def.hp > 0 && def.hp < def.maxHp * 0.4) {
    def.treat = false; const h = Math.round(def.maxHp * 0.3); def.hp += h;
    steps.push({ actor: def.name, target: def.name, type: 'heal', dmg: h, weapon: 'treat', hp: { [def.name]: def.hp, [att.name]: att.hp } });
  }
  if (def.hp > 0 && depth < 2) { // reversão / contra-ataque
    const counter = Math.max(0, def.b.weapons.reduce((m, k) => Math.max(m, WEAPONS[k].reversal), 0) * 0.5 + (def.has('counterAttack') ? 0.15 : 0) + (guarded ? COMBAT.guardCounter : 0));
    if (Math.random() < counter) { steps.push({ actor: def.name, target: att.name, type: 'counter' }); strike(def, att, steps, depth + 1); return; }
    if (att.hp > 0 && Math.random() < Math.max(0, wd.combo || 0) + (att.has('relentless') ? 0.1 : 0)) { steps.push({ actor: att.name, target: def.name, type: 'combo' }); strike(att, def, steps, depth + 1); }
  }
}

// Disponibilidade das ações do jogador (nulo = disponível; texto = motivo da indisponibilidade).
function actionBlocked(F, type) {
  const A = F.A;
  if (type === 'power' && A.cd.power > 0) return `Recarga: ${A.cd.power} turno(s)`;
  if (type === 'dodge' && A.cd.dodge > 0) return `Recarga: ${A.cd.dodge} turno(s)`;
  if (type === 'guard' && A.guard) return 'Já em guarda';
  if (type === 'potion') { if (A.potions <= 0) return 'Já usada'; if (A.hp >= A.maxHp) return 'Vida cheia'; }
  return null;
}

// Luta passo a passo. `F.run(ação)` avança até o próximo turno do jogador (modo manual) ou até o fim.
// Cada passo (step) descreve um evento para a animação: hit, crit, block, evade, counter, combo, heal, regen, guard, dodge.
function createFight(playerBrute, oppBrute, opts = {}) {
  const A = fighter(playerBrute), B = fighter(oppBrute);
  if (B.name === A.name) B.name = `${B.name} (2)`;
  const first = A.has('firstStrike') ? A : B.has('firstStrike') ? B : null;
  A.next = (first === A ? -1 : 0) + Math.random() * 0.1; B.next = (first === B ? -1 : 0) + Math.random() * 0.1;
  const F = { A, B, steps: [], over: false, winner: null, manual: !!opts.manual, turns: 0 };
  const nextActor = () => (A.next <= B.next ? A : B);
  F.awaiting = () => !F.over && F.manual && nextActor() === A;
  const end = () => {
    if (A.hp > 0 && B.hp > 0 && F.turns < COMBAT.maxTurns) return;
    F.over = true;
    F.winner = A.hp > 0 && B.hp <= 0 ? 'A' : B.hp > 0 && A.hp <= 0 ? 'B' : (A.hp / A.maxHp >= B.hp / B.maxHp ? 'A' : 'B');
  };
  const turn = (att, act, out) => {
    const def = att === A ? B : A; let w = null, tmul = 1;
    const self = (type, extra = {}) => out.push({ actor: att.name, target: att.name, type, ...extra, hp: { [att.name]: att.hp, [def.name]: def.hp } });
    const type = act.type;
    if (type === 'guard') { att.guard = true; tmul = COMBAT.guardTime; self('guard'); }
    else if (type === 'dodge') { att.dodge = true; att.cd.dodge = COMBAT.dodgeCooldown + 1; tmul = COMBAT.dodgeTime; self('dodge'); }
    else if (type === 'potion') { const h = Math.min(att.maxHp - att.hp, Math.round(att.maxHp * COMBAT.potionHeal)); att.hp += h; att.potions--; tmul = COMBAT.potionTime; self('heal', { dmg: h, weapon: 'potion' }); }
    else {
      w = act.weapon === 'fist' || (act.weapon && att.b.weapons.includes(act.weapon)) ? act.weapon : chooseWeapon(att);
      const power = type === 'power';
      if (power) { att.cd.power = COMBAT.powerCooldown + 1; tmul = COMBAT.powerTime; }
      strike(att, def, out, 0, w, power ? { power: true } : {});
    }
    att.next += interval(att, w || 'fist') * tmul;
    if (att === A) { A.cd.power = Math.max(0, A.cd.power - 1); A.cd.dodge = Math.max(0, A.cd.dodge - 1); }
    const r = att.has('regeneration') ? 0.02 : att.has('fastMetabolism') ? 0.01 : 0; // regeneração no próprio turno
    if (r && att.hp > 0 && att.hp < att.maxHp) {
      const h = Math.max(1, Math.round(att.maxHp * r)); att.hp = Math.min(att.maxHp, att.hp + h);
      out.push({ actor: att.name, target: att.name, type: 'regen', dmg: h, hp: { [att.name]: att.hp, [def.name]: def.hp } });
    }
    F.turns++;
  };
  F.run = (action = null) => {
    const out = [];
    while (!F.over) {
      const att = nextActor();
      if (att === A && F.manual && !action) break; // aguardando o jogador
      let act = { type: 'attack' };
      if (att === A && action) { act = actionBlocked(F, action.type) || !ACTIONS[action.type] ? { type: 'attack', weapon: action.weapon } : action; action = null; }
      turn(att, act, out); end();
    }
    F.steps.push(...out);
    return out;
  };
  F.runToEnd = () => { F.manual = false; return F.run(); };
  F.result = () => ({ win: F.winner === 'A', player: A.name, opponent: B.name });
  return F;
}
// Luta inteira no automático (usada por testes e simulações).
function simulate(playerBrute, oppBrute) {
  const F = createFight(playerBrute, oppBrute); F.run();
  return { steps: F.steps, winner: F.winner === 'A' ? 'player' : 'opponent', a: { name: F.A.name, maxHp: F.A.maxHp }, b: { name: F.B.name, maxHp: F.B.maxHp } };
}
if (typeof module !== 'undefined') module.exports = {
  newBrute, normalizeBrute, normalizeState, sanitizeRules, createFight, actionBlocked, simulate, makeOpponent, levelUpChoices, applyChoice,
  xpNeeded, stats, refreshDaily, today, DEFAULT_RULES, RULE_META, COMBAT, ACTIONS, saveRules, SKIN_TONES, getRules: () => RULES,
};
