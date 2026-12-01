// Testes do motor do jogo. Execute: node tests/engine.test.js
const assert = require('assert');
const E = require('./load')();
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('  ok  ', name); } catch (e) { console.error('  FAIL', name, '\n      ', e.message); process.exitCode = 1; } };
const mk = (name, lvl = 1) => { const b = E.newBrute(name); for (let i = 1; i < lvl; i++) E.applyChoice(b, E.levelUpChoices(b)[0]); return b; };

console.log('Regras');
test('sanitizeRules descarta lixo e limita intervalos', () => {
  const r = E.sanitizeRules({ fightsPerDay: 'abc', xpWin: 999, xpLoss: -5, damageMultiplier: 2.46, __proto__x: 1, maxBrutes: 2.6 });
  assert.strictEqual(r.fightsPerDay, E.DEFAULT_RULES.fightsPerDay);
  assert.strictEqual(r.xpWin, 50); assert.strictEqual(r.xpLoss, 0);
  assert.strictEqual(r.damageMultiplier, 2.46); assert.strictEqual(r.maxBrutes, 3);
  assert.ok(!('__proto__x' in r));
});
test('saveRules persiste e é validado ao recarregar', () => {
  E.saveRules({ fightsPerDay: 9 });
  assert.strictEqual(E.getRules().fightsPerDay, 9);
  E.saveRules({});
});

console.log('Dados / validação');
test('today() usa data local (YYYY-MM-DD)', () => {
  const d = new Date(), exp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  assert.strictEqual(E.today(), exp);
});
test('normalizeBrute remove armas/skills inválidas, incluindo chaves do protótipo', () => {
  const b = E.normalizeBrute({ name: '<b>Zé</b>', weapons: ['sword', 'constructor', '__proto__', 'x" onload="1', 'sword'], skills: ['armor', 'toString'], level: 'NaN', hpStat: -4, log: 'x' });
  assert.deepStrictEqual(Array.from(b.weapons), ['sword']); assert.deepStrictEqual(Array.from(b.skills), ['armor']);
  assert.strictEqual(b.name, 'bZé/b'); assert.strictEqual(b.level, 1); assert.strictEqual(b.hpStat, 1); assert.deepStrictEqual(Array.from(b.log), []);
});
test('normalizeBrute rejeita entradas sem nome e não-objetos', () => {
  assert.strictEqual(E.normalizeBrute(null), null); assert.strictEqual(E.normalizeBrute({ name: '   ' }), null); assert.strictEqual(E.normalizeBrute('x'), null);
});
test('normalizeState sobrevive a lixo', () => {
  for (const raw of [null, 5, 'x', [], { brutes: 3 }, { brutes: [null, 1, { name: 'A' }, { name: 'A', id: 'dup' }], current: 'zzz', speed: 99 }]) {
    const s = E.normalizeState(raw); assert.ok(Array.isArray(s.brutes)); assert.ok([1, 2, 4].includes(s.speed));
    assert.ok(s.current === null || s.brutes.some((b) => b.id === s.current));
  }
});
test('ids duplicados são descartados', () => {
  const s = E.normalizeState({ brutes: [{ name: 'A', id: 'x' }, { name: 'B', id: 'x' }] }); assert.strictEqual(s.brutes.length, 1);
});

console.log('Progressão');
test('XP excedente passa para o próximo nível', () => {
  const b = mk('Xp'); b.xp = 7; const need = E.xpNeeded(1); E.applyChoice(b, { kind: 'stat', key: 'hpStat', amount: 1 });
  assert.strictEqual(b.level, 2); assert.strictEqual(b.xp, 7 - need);
});
test('refreshDaily repõe as lutas só quando o dia muda', () => {
  const b = mk('Dia'); b.fightsLeft = 1; E.refreshDaily(b); assert.strictEqual(b.fightsLeft, 1);
  b.lastDay = '2000-01-01'; E.refreshDaily(b); assert.strictEqual(b.fightsLeft, E.getRules().fightsPerDay);
});
test('level-up nunca oferece skill/arma já possuída', () => {
  const b = mk('Opc'); for (let i = 0; i < 200; i++) { const [x, y] = E.levelUpChoices(b); for (const o of [x, y]) { if (o.kind === 'weapon') assert.ok(!b.weapons.includes(o.key)); if (o.kind === 'skill') assert.ok(!b.skills.includes(o.key)); } E.applyChoice(b, x); }
});

console.log('Combate automático');
test('1000 lutas terminam, com vida coerente e vencedor definido', () => {
  for (let i = 0; i < 1000; i++) {
    const a = mk('A' + i, 1 + (i % 8)), o = E.makeOpponent(a); const r = E.simulate(a, o);
    assert.ok(['player', 'opponent'].includes(r.winner)); assert.ok(r.steps.length > 0 && r.steps.length < 2000);
    for (const s of r.steps) if (s.hp) for (const v of Object.values(s.hp)) assert.ok(v >= 0 && Number.isFinite(v));
  }
});
test('equilíbrio: brutos iguais vencem ~50% (±8%)', () => {
  let w = 0; const N = 3000;
  for (let i = 0; i < N; i++) { const a = mk('A', 5), o = E.makeOpponent(a); if (E.simulate(a, o).winner === 'player') w++; }
  assert.ok(Math.abs(w / N - 0.5) < 0.08, `taxa ${(w / N).toFixed(2)}`);
});
test('nomes iguais não quebram a luta', () => { const a = mk('Igual'), o = mk('Igual'); const r = E.simulate(a, o); assert.notStrictEqual(r.a.name, r.b.name); });

console.log('Combate manual (ações do jogador)');
const manual = (lvl = 3) => { const a = mk('Jog', lvl), o = E.makeOpponent(a); return E.createFight(a, o, { manual: true }); };
test('no modo manual a luta pausa no turno do jogador', () => {
  for (let i = 0; i < 100; i++) { const F = manual(); F.run(); assert.ok(F.over || F.awaiting()); }
});
test('ações são consumidas e a luta progride até o fim', () => {
  for (let i = 0; i < 200; i++) { const F = manual(); F.run(); let g = 0; while (!F.over && g++ < 500) { F.run({ type: 'attack' }); } assert.ok(F.over); assert.ok(['A', 'B'].includes(F.winner)); }
});
test('golpe forte entra em recarga e volta a ficar disponível', () => {
  const F = manual(); F.run(); if (F.over) return;
  F.A.hp = F.A.maxHp; F.B.hp = 9999; F.B.maxHp = 9999; assert.strictEqual(E.actionBlocked(F, 'power'), null);
  F.run({ type: 'power' }); assert.ok(E.actionBlocked(F, 'power'));
  let turns = 0; while (E.actionBlocked(F, 'power') && turns++ < 10 && !F.over) F.run({ type: 'attack' }); assert.ok(!E.actionBlocked(F, 'power') || F.over);
  assert.ok(turns <= E.COMBAT.powerCooldown + 1);
});
test('ação inválida (em recarga) vira ataque em vez de quebrar', () => {
  const F = manual(); F.run(); if (F.over) return; F.B.hp = F.B.maxHp = 9999;
  F.run({ type: 'power' }); const before = F.steps.length;
  if (F.awaiting()) { F.run({ type: 'power' }); assert.ok(F.steps.length > before); assert.ok(!F.steps.slice(before).some((s) => s.power && s.actor === F.A.name)); }
});
test('poção cura uma vez por luta e só se faltar vida', () => {
  const F = manual(); F.run(); if (F.over) return; F.B.hp = F.B.maxHp = 9999;
  F.A.hp = F.A.maxHp; assert.ok(E.actionBlocked(F, 'potion')); // vida cheia
  F.A.hp = Math.floor(F.A.maxHp / 2); const h0 = F.A.hp; F.run({ type: 'potion' });
  assert.ok(F.A.hp > h0 || F.over); assert.strictEqual(F.A.potions, 0); assert.ok(E.actionBlocked(F, 'potion'));
});
test('defender reduz o dano médio recebido', () => {
  const avg = (guard) => { let tot = 0, n = 0; for (let i = 0; i < 400; i++) {
    const a = mk('A', 4), o = E.makeOpponent(a); const F = E.createFight(a, o, { manual: true }); F.run(); if (F.over || !F.awaiting()) continue;
    F.A.hp = F.A.maxHp = 9999; F.B.hp = F.B.maxHp = 9999; if (guard) F.A.guard = true;
    const out = []; for (let k = 0; k < 6 && !F.over; k++) { const s = F.run({ type: 'attack' }); out.push(...s); }
    for (const s of out) if ((s.type === 'hit' || s.type === 'crit') && s.target === F.A.name) { tot += s.dmg; n++; break; } } return tot / Math.max(1, n); };
  const noGuard = avg(false), withGuard = avg(true); assert.ok(withGuard < noGuard * 0.8, `${withGuard.toFixed(1)} vs ${noGuard.toFixed(1)}`);
});
test('esquivar aumenta a taxa de esquiva contra o próximo golpe', () => {
  const rate = (dodge) => { let ev = 0, n = 0; for (let i = 0; i < 1500; i++) {
    const a = mk('A', 4), o = E.makeOpponent(a); const F = E.createFight(a, o, { manual: true }); F.run(); if (F.over || !F.awaiting()) continue;
    F.A.hp = F.A.maxHp = 9999; F.B.hp = F.B.maxHp = 9999; if (dodge) F.A.dodge = true;
    const s = F.run({ type: 'attack' }).find((x) => x.target === F.A.name && ['hit', 'crit', 'block', 'evade'].includes(x.type)); if (s) { n++; if (s.type === 'evade') ev++; } } return ev / Math.max(1, n); };
  const base = rate(false), dodged = rate(true); assert.ok(dodged > base + 0.2, `${dodged.toFixed(2)} vs ${base.toFixed(2)}`);
});
test('runToEnd termina a luta mesmo no modo manual', () => { const F = manual(); F.run(); F.runToEnd(); assert.ok(F.over); });

console.log(`\n${passed} testes passaram${process.exitCode ? ' (HÁ FALHAS)' : ''}.`);
