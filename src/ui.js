// Interface: criação, célula (perfil), arena e replay de combate em canvas
const KEY = 'mybrute.v1';
let state = load();
function load() { // normalizeState valida e limpa qualquer dado salvo (versões antigas, JSON corrompido)
  try { return normalizeState(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return normalizeState(null); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignora */ } }
const $ = (s) => document.querySelector(s);
const cur = () => state.brutes.find((b) => b.id === state.current);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = $('#app');
let timers = [], activeFight = null, keyHandler = null;

let curView = 'cell', viewLoop = null, lastFrame = 0;
function frame(now) { // laço único de animação (banner + tela atual), ~30 fps
  requestAnimationFrame(frame);
  if (now - lastFrame < 33) return; lastFrame = now;
  paintBanner(); if (viewLoop) viewLoop(now);
}
function nav() {
  const b = cur();
  const tab = (v, label, extra = '') => `<button class="${extra} ${curView === v ? 'on' : ''}" data-go="${v}" ${curView === v ? 'aria-current="page"' : ''}>${label}</button>`;
  $('#nav').innerHTML = b
    ? tab('cell', 'Célula') + tab('arena', 'Arena') + tab('ranking', 'Ranking') + tab('custom', 'Personalizar') + tab('create', 'Novo bruto') + '<span class="sp"></span>' +
      (state.brutes.length > 1 ? `<select id="sel">${state.brutes.map((x) => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.name)} (nv ${x.level})</option>`).join('')}</select>` : '') + `<button class="ghost" id="snd" title="Efeitos sonoros">Som: ${Sfx.muted ? 'off' : 'on'}</button>` + tab('admin', 'Admin')
    : tab('cell', 'Jogo') + '<span class="sp"></span>' + tab('admin', 'Admin');
  $('#nav').querySelectorAll('[data-go]').forEach((e) => (e.onclick = () => { if (!leaveFightOk()) return; Sfx.play('click'); go(e.dataset.go); }));
  const snd = $('#snd'); if (snd) snd.onclick = () => { Sfx.toggle(); nav(); };
  const sel = $('#sel'); if (sel) sel.onchange = () => { if (!leaveFightOk()) { sel.value = state.current; return; } state.current = sel.value; save(); go('cell'); };
}
// Banner do topo: o bruto atual à esquerda e um valentão à direita, como no original
const MASCOT = { hue: 8, skin: 2, hair: 3, hairHue: 25, outfit: 1, accessory: 3, weapons: ['axe'] };
const DEMO = { hue: 210, skin: 0, hair: 1, hairHue: 30, outfit: 0, accessory: 0, weapons: ['sword'] };
function paintBanner() {
  const l = $('#hl').getContext('2d'), r = $('#hr').getContext('2d');
  l.clearRect(0, 0, 300, 300); r.clearRect(0, 0, 300, 300);
  const b = cur() || DEMO;
  drawFighter(l, 105, 292, b.hue, 1, 0, b, false, 0, 1.3);
  drawFighter(r, 195, 292, MASCOT.hue, -1, 0, MASCOT, false, 0, 1.3);
}
const ICONS = {
  hp: '<svg viewBox="0 0 24 24"><path fill="#c0392b" stroke="#7b2a20" stroke-width="1.5" d="M12 21S3 14.5 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 14.5 12 21 12 21z"/></svg>',
  str: '<svg viewBox="0 0 24 24"><path fill="#f0a33a" stroke="#8a5413" stroke-width="1.5" d="M5 14l4-9h6l4 9-3 5H8z"/><path fill="#8a5413" d="M9 14h6v2H9z"/></svg>',
  agi: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="#8cc3ee" stroke="#2b5f8e" stroke-width="1.5"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#2b5f8e" stroke-width="1.5"/><circle cx="12" cy="12" r="1.6" fill="#2b5f8e"/></svg>',
  spd: '<svg viewBox="0 0 24 24"><path fill="#c4a0ea" stroke="#5b3a8a" stroke-width="1.5" d="M13 2L5 13h6l-1 9 9-12h-6z"/></svg>',
  time: '<svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px"><circle cx="12" cy="12" r="9" fill="#fffdea" stroke="#634e33" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="#634e33" stroke-width="2" stroke-linecap="round"/></svg>',
};
// Luta manual que não terminou (aba trocada, página fechada) conta como derrota.
function leaveFightOk() { return !(activeFight && !activeFight.done && activeFight.manual) || confirm('Sair no meio de uma luta manual conta como derrota. Sair mesmo?'); }
function settlePending() {
  let changed = false;
  for (const b of state.brutes) if (b.pending) {
    const p = b.pending; b.pending = null; b.losses++; b.xp += RULES.xpLoss; changed = true;
    b.log.unshift({ cls: 'lose', kind: 'lose', text: `Fugiu da luta contra ${p.name} (nv ${p.level}) +${RULES.xpLoss} XP` }); b.log.length = Math.min(b.log.length, 50);
  }
  activeFight = null; if (changed) save();
}
window.addEventListener('beforeunload', (e) => { if (activeFight && !activeFight.done && activeFight.manual) { e.preventDefault(); e.returnValue = ''; } });
function go(view) {
  timers.forEach(clearTimeout); timers = [];
  if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
  settlePending(); advanceRivals();
  const b = cur();
  if (b) refreshDaily(b);
  curView = view; viewLoop = null; nav(); paintBanner();
  if (view === 'admin') return viewAdmin();
  if (view === 'create' || !b) return viewCreate();
  if (view === 'custom') return viewCustom();
  if (view === 'ranking') return viewRanking();
  if (b.xp >= xpNeeded(b.level) && view !== 'arena') return viewLevelUp();
  return view === 'arena' ? viewArena() : viewCell();
}

function viewCreate() {
  if (state.brutes.length >= RULES.maxBrutes) {
    app.innerHTML = `<div class="card center"><h2>Limite de brutos</h2><p>Você já tem ${state.brutes.length} bruto(s) e o limite é ${RULES.maxBrutes}. Exclua um no painel Admin para criar outro.</p></div>`;
    return;
  }
  app.innerHTML = `<div class="card center"><h2>Crie seu bruto</h2><p>Escolha um nome. Os atributos iniciais são sorteados.</p>
    <form id="cf" class="row" style="justify-content:center"><input id="nm" maxlength="16" placeholder="Nome do bruto" aria-label="Nome do bruto" autocomplete="off"><button id="ok" type="submit">Criar</button></form><p id="err" style="color:var(--bad)" role="alert"></p></div>`;
  $('#nm').focus();
  $('#cf').onsubmit = (ev) => {
    ev.preventDefault();
    const name = $('#nm').value.replace(/[<>]/g, '').trim();
    if (name.length < 3) return ($('#err').textContent = 'O nome precisa de pelo menos 3 caracteres.');
    if (state.brutes.some((x) => x.name.toLowerCase() === name.toLowerCase())) return ($('#err').textContent = 'Você já tem um bruto com esse nome.');
    const b = newBrute(name); state.brutes.push(b); state.current = b.id; state.opponents = []; save(); go('cell');
  };
}

const STAT_MAX = { hp: 160, str: 16, agi: 16, spd: 16 };
function statRow(key, label, val) { return `<span>${ICONS[key]}</span><span>${label}</span><div class="bar ${key}"><i style="width:${Math.min(100, (val / STAT_MAX[key]) * 100)}%"></i></div><b>${val}</b>`; }
const skillTile = (k) => `<div class="tile sk ${SKILLS[k] ? SKILLS[k].type : 'passive'}" title="${esc(skillName(k) + (SKILL_INFO[k] ? ' — ' + SKILL_INFO[k][1] : ''))}">${esc(skillName(k).split(' ').map((w) => w[0]).join('').slice(0, 2))}</div>`;
const weaponTile = (w) => `<div class="tile" title="${esc(WEAPON_NAMES[w] || w)}"><canvas width="88" height="88" data-w="${w}" role="img" aria-label="${esc(WEAPON_NAMES[w] || w)}"></canvas></div>`;
const logIcon = { win: '✓', lose: '✗', up: '▲' };
function viewCell() {
  const b = cur(), s = stats(b), need = xpNeeded(b.level);
  app.innerHTML = `<div class="cellgrid">
    <div>
      <div class="card"><div class="nameplate"><div class="lvl" title="Nível">${b.level}</div><h2>${esc(b.name)}</h2></div>
        <div class="stage"><canvas id="portrait" width="320" height="300" role="img" aria-label="Retrato de ${esc(b.name)}"></canvas></div>
        <div class="row" style="margin-top:12px;justify-content:center"><button class="big" data-go="arena">Para a arena!</button><button class="ghost" data-go="custom">Personalizar</button></div></div>
    </div>
    <div>
      <div class="card"><h3>Atributos</h3>
        <div class="stats">${statRow('hp', 'Vida', s.hp)}${statRow('str', 'Força', s.str)}${statRow('agi', 'Agilidade', s.agi)}${statRow('spd', 'Velocidade', s.spd)}</div>
        <p style="margin:12px 0 4px">Experiência <b>${b.xp}/${need}</b></p><div class="bar xp"><i style="width:${Math.min(100, (b.xp / need) * 100)}%"></i></div>
        <div class="chips"><span class="chip">Vitórias <b>${b.victories}</b></span><span class="chip">Derrotas <b>${b.losses}</b></span><span class="chip">Ranking <b>#${rankOf(b)}</b></span><span class="chip">${ICONS.time} Lutas hoje <b>${b.fightsLeft}</b></span></div></div>
      <div class="card"><h3>Armas</h3><div class="tiles">${b.weapons.map(weaponTile).join('') || '<span class="empty-note">Só os punhos, por enquanto.</span>'}</div>
        <h3>Habilidades</h3><div class="tiles">${b.skills.map(skillTile).join('') || '<span class="empty-note">Nenhuma ainda. Suba de nível para escolher.</span>'}</div></div>
      <div class="card"><h3>Histórico</h3><div class="log">${b.log.slice(0, 30).map((l) => { const k = l.kind || l.cls; return `<div class="entry ${k}"><span class="ic">${logIcon[k] || '•'}</span><span>${esc(l.text)}</span></div>`; }).join('') || 'Sem lutas ainda.'}</div></div>
    </div></div>`;
  app.querySelectorAll('[data-go]').forEach((e) => (e.onclick = () => go(e.dataset.go)));
  const pc = $('#portrait').getContext('2d');
  viewLoop = () => { pc.clearRect(0, 0, 320, 300); drawFighter(pc, 125, 285, b.hue, 1, 0, b, false, 0, 1.2); };
  viewLoop();
  paintWeaponIcons(app);
}

function viewLevelUp() {
  const b = cur(); const ch = (b._choices ||= levelUpChoices(b)); save();
  const label = (o) => o.kind === 'stat' ? `+${o.amount} ${{ hpStat: 'Vida', strengthStat: 'Força', agilityStat: 'Agilidade', speedStat: 'Velocidade' }[o.key]}`
    : o.kind === 'weapon' ? `Arma: ${WEAPON_NAMES[o.key]}` : `Habilidade: ${skillName(o.key)}<br><small>${SKILL_INFO[o.key][1]}</small>`;
  app.innerHTML = `<div class="card center"><div class="lvl" style="margin:0 auto 6px;width:62px;height:62px;font-size:1.8rem">${b.level + 1}</div><h2 style="margin-top:0">${esc(b.name)} subiu de nível!</h2><p>Escolha seu destino:</p>
    <div class="destiny">${ch.map((o, i) => `<button class="choice" data-i="${i}"><b>${i ? 'Direita' : 'Esquerda'}</b>${label(o)}</button>`).join('')}</div></div>`;
  app.querySelectorAll('.choice').forEach((e) => (e.onclick = () => {
    const pick = ch[+e.dataset.i]; Sfx.play('levelup'); applyChoice(b, pick); delete b._choices;
    b.log.unshift({ cls: 'win', kind: 'up', text: `Nível ${b.level}: ${label(pick).replace(/<[^>]+>/g, ' — ').replace(/ — $/, '')}` }); save(); go('cell');
  }));
}

function viewArena() {
  const b = cur(), manual = state.manual !== false;
  if (!state.opponents.length || state.opponentsFor !== b.id + today() + b.level) {
    state.opponents = Array.from({ length: RULES.opponentsShown }, () => makeOpponent(b)); state.opponentsFor = b.id + today() + b.level; save();
  }
  app.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Arena</h2><span class="chip">${ICONS.time} Lutas restantes hoje <b>${b.fightsLeft}</b></span></div>
    <div class="mode row" role="group" aria-label="Modo de luta"><span>Modo de luta:</span>
      <button class="seg ${manual ? 'on' : ''}" data-mode="manual" aria-pressed="${manual}">Manual</button><button class="seg ${manual ? '' : 'on'}" data-mode="auto" aria-pressed="${!manual}">Automático</button></div>
    <p class="hint">${manual ? `Você escolhe a ação de cada turno: atacar com a arma que quiser, golpe forte, defender, esquivar ou usar a poção.${RULES.manualXpBonus ? ` Vitória no manual dá <b>+${RULES.manualXpBonus} XP</b> extra.` : ''} Sair no meio conta como derrota.` : 'O bruto luta sozinho. Escolha um adversário!'}</p>
    <div class="grid">${state.opponents.map((o, i) => `<div class="foe"><canvas width="260" height="260" data-foe="${i}" role="img" aria-label="Adversário ${esc(o.name)}"></canvas>
      <div class="nameplate"><div class="lvl">${o.level}</div><h3>${esc(o.name)}</h3></div>
      <div class="tiles">${o.weapons.map(weaponTile).join('') || '<span class="empty-note">Punhos</span>'}</div>
      <button data-i="${i}" ${b.fightsLeft ? '' : 'disabled'}>Lutar!</button></div>`).join('') || '<p>Sem adversários disponíveis.</p>'}</div></div>
    <div class="card" id="fightbox" hidden>
      <div class="fightctl row"><button class="ghost" id="auto">Passar para automático</button><button class="ghost" id="spd"></button><button class="ghost" id="skip">Pular luta</button></div>
      <canvas id="cv" width="640" height="320" role="img" aria-label="Arena de combate"></canvas>
      <div id="actions" class="actions" hidden></div>
      <div class="log" id="flog" role="log" aria-live="polite" style="margin-top:10px"></div><div id="result" class="center"></div></div>`;
  const foes = [...app.querySelectorAll('canvas[data-foe]')].map((cv) => [cv.getContext('2d'), state.opponents[+cv.dataset.foe]]);
  viewLoop = () => foes.forEach(([fc, o]) => { fc.clearRect(0, 0, 260, 260); drawFighter(fc, 130, 250, o.hue, -1, 0, o, false, 0, 1.05); });
  viewLoop();
  paintWeaponIcons(app);
  app.querySelectorAll('[data-mode]').forEach((e) => (e.onclick = () => { state.manual = e.dataset.mode === 'manual'; save(); viewArena(); }));
  app.querySelectorAll('button[data-i]').forEach((e) => (e.onclick = () => startFight(+e.dataset.i)));
}

// Resultado de uma luta: XP, contadores e histórico (o histórico guarda só as 50 últimas entradas).
function settleFight(b, o, win, manual) {
  b.pending = null;
  const gain = (win ? RULES.xpWin : RULES.xpLoss) + (win && manual ? RULES.manualXpBonus : 0);
  b.xp += gain; win ? b.victories++ : b.losses++;
  b.log.unshift({ cls: win ? 'win' : 'lose', kind: win ? 'win' : 'lose', text: `${win ? 'Vitória' : 'Derrota'} contra ${o.name} (nv ${o.level}) +${gain} XP${manual ? ' (manual)' : ''}` });
  b.log.length = Math.min(b.log.length, 50);
  save(); return gain;
}
function startFight(i) {
  const b = cur(), o = state.opponents[i];
  if (!b || !o || b.fightsLeft <= 0 || (activeFight && !activeFight.done)) return;
  const manual = state.manual !== false;
  b.fightsLeft--; state.opponents.splice(i, 1, makeOpponent(b)); // o adversário lutado é substituído por um novo
  const F = createFight(b, o, { manual });
  activeFight = { brute: b, F, done: false, manual, gain: 0 };
  if (manual) b.pending = { name: o.name, level: o.level }; // só vira resultado no fim da luta
  const first = F.run(); // automático: a luta inteira; manual: até o primeiro turno do jogador
  if (!manual) activeFight.gain = settleFight(b, o, F.winner === 'A', false);
  save();
  app.querySelectorAll('button[data-i], [data-mode]').forEach((e) => (e.disabled = true));
  $('#fightbox').hidden = false; $('#fightbox').scrollIntoView({ behavior: 'smooth' });
  replay(b, o, F, first);
}

// Cenário da luta: céu, plateia, muro de pedra e areia
const CROWD = Array.from({ length: 46 }, (_, i) => ({ x: 8 + i * 14 + (i % 3) * 3, h: (i * 53) % 360, y: 118 + (i % 2) * 9 }));
function paintArena(c) {
  const sky = c.createLinearGradient(0, 0, 0, 190); sky.addColorStop(0, '#9fcbe6'); sky.addColorStop(1, '#f3e6b8');
  c.fillStyle = sky; c.fillRect(0, 0, 640, 190);
  CROWD.forEach((p) => { c.fillStyle = `hsl(${p.h},45%,45%)`; c.beginPath(); c.arc(p.x, p.y, 6, 0, 7); c.fill(); c.fillStyle = '#e6c9a0'; c.beginPath(); c.arc(p.x, p.y - 9, 5, 0, 7); c.fill(); });
  const wall = c.createLinearGradient(0, 150, 0, 205); wall.addColorStop(0, '#b5a58a'); wall.addColorStop(1, '#8c7c63');
  c.fillStyle = wall; c.fillRect(0, 150, 640, 52);
  c.strokeStyle = 'rgba(60,45,30,.35)'; c.lineWidth = 2;
  for (let x = 0; x < 640; x += 64) { c.strokeRect(x, 150, 64, 26); c.strokeRect(x + 32, 176, 64, 26); }
  const sand = c.createLinearGradient(0, 200, 0, 320); sand.addColorStop(0, '#dcc08a'); sand.addColorStop(1, '#c4a265');
  c.fillStyle = sand; c.fillRect(0, 200, 640, 120);
}
let selWeapon = null;
function drawBuff(c, kind, x, y) { // ícone de guarda (escudo) ou esquiva (vento) ao lado da barra de vida
  c.save(); c.translate(x, y); c.lineWidth = 2.5; c.strokeStyle = '#3a2410'; c.lineJoin = 'round';
  if (kind === 'guard') { c.beginPath(); c.moveTo(-10, -9); c.lineTo(10, -9); c.lineTo(10, 1); c.quadraticCurveTo(10, 10, 0, 14); c.quadraticCurveTo(-10, 10, -10, 1); c.closePath(); c.fillStyle = '#8cc3ee'; c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-6, -6, 4, 12); }
  else { c.lineCap = 'round'; c.strokeStyle = '#3a2410'; c.lineWidth = 5; [[-8, -6], [-2, 0], [-8, 6]].forEach(([ox, oy]) => { c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(ox + 12, oy - 6, ox + 18, oy); c.stroke(); }); c.strokeStyle = '#c7ecff'; c.lineWidth = 2.5; [[-8, -6], [-2, 0], [-8, 6]].forEach(([ox, oy]) => { c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(ox + 12, oy - 6, ox + 18, oy); c.stroke(); }); }
  c.restore();
}
const SHORT = { power: `+${Math.round((COMBAT.powerMult - 1) * 100)}% dano`, guard: `-${Math.round((1 - COMBAT.guardDamage) * 100)}% dano recebido`, dodge: `+${Math.round(COMBAT.dodgeBonus * 100)}% esquiva`, potion: `+${Math.round(COMBAT.potionHeal * 100)}% vida` };
const ACTION_KEYS = ['attack', 'power', 'guard', 'dodge', 'potion'];

function replay(pb, ob, F, firstSteps) {
  const c = $('#cv').getContext('2d'), logEl = $('#flog'); logEl.innerHTML = ''; $('#result').innerHTML = '';
  const A = F.A.name, B = F.B.name, manual = activeFight.manual;
  const hp = { [A]: F.A.maxHp, [B]: F.B.maxHp }, max = { [A]: F.A.maxHp, [B]: F.B.maxHp }, side = { [A]: 0, [B]: 1 };
  let fx = null, anim = null, hits = {}, dodges = {}, buffs = {}, parts = [], shake = 0, over = false, skipped = false, ended = false, waiting = false, speed = state.speed || 1;
  let queue = [...firstSteps];
  const t0 = performance.now(), ease = (k) => 1 - (1 - k) ** 3;
  const msg = { evade: 'esquivou', block: 'bloqueou', hit: '', crit: 'CRÍTICO', counter: 'contra-ataca', combo: 'combo', heal: 'curou', regen: 'regenerou', guard: 'em guarda', dodge: 'prepara esquiva' };
  const setSpeed = () => { $('#spd').textContent = `Velocidade ${speed}x`; };
  $('#spd').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; state.speed = speed; save(); setSpeed(); };
  setSpeed(); ['#skip', '#spd'].forEach((s) => { $(s).hidden = false; }); $('#auto').hidden = !manual; $('#actions').hidden = true;
  const spark = (x, y, col, n, dir) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.3) * 7 * dir, vy: -Math.random() * 6 - 1, life: 1, col }); };

  viewLoop = (now) => {
    const k = ease(Math.min(1, (now - t0) / (750 / speed)));
    c.save();
    if (shake > 0) { c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake = Math.max(0, shake - 1.3); }
    c.clearRect(-10, -10, 660, 340); paintArena(c);
    [[A, pb, 150], [B, ob, 490]].forEach(([n, br, x]) => {
      const s = side[n], slide = (1 - k) * (s ? 190 : -190);
      const lunge = anim && anim.actor === n ? Math.sin(anim.p * Math.PI) * 50 * (s ? -1 : 1) : 0;
      const jump = over && hp[n] > 0 ? -Math.abs(Math.sin(now / 170)) * 14 : 0;
      hits[n] = Math.max(0, (hits[n] || 0) - 0.07); dodges[n] = Math.max(0, (dodges[n] || 0) - 0.09);
      const side_ = dodges[n] ? Math.sin(dodges[n] * Math.PI) * 38 * (s ? 1 : -1) : 0;
      drawFighter(c, x + slide + lunge + side_ + (hits[n] ? (Math.random() - 0.5) * 8 * hits[n] : 0), 270 + jump, br.hue, s ? -1 : 1, anim && anim.actor === n ? anim.p : 0, br, hp[n] <= 0, hits[n]);
      c.fillStyle = '#1d130b'; c.fillRect(x - 61, 19, 122, 14); c.fillStyle = hp[n] / max[n] > 0.3 ? '#7ccf5a' : '#e0594a'; c.fillRect(x - 60, 20, 120 * Math.max(0, hp[n]) / max[n], 12);
      c.font = 'bold 14px Acme, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#3a2410'; c.lineJoin = 'round';
      const tx = `${n} ${Math.max(0, hp[n])}/${max[n]}`; c.strokeText(tx, x, 50); c.fillStyle = '#fff'; c.fillText(tx, x, 50);
      if (buffs[n] && hp[n] > 0) drawBuff(c, buffs[n], x + 80, 27);
    });
    parts = parts.filter((q) => q.life > 0);
    parts.forEach((q) => { q.x += q.vx; q.y += q.vy; q.vy += 0.4; q.life -= 0.045; c.globalAlpha = Math.max(0, q.life); c.fillStyle = q.col; c.fillRect(q.x, q.y, 5, 5); });
    c.globalAlpha = 1;
    if (fx) { fx.p = Math.min(1, fx.p + 0.05 * speed); c.globalAlpha = 1 - fx.p * 0.6; c.font = `${fx.big ? 34 : 26}px Lilita One, sans-serif`; c.lineWidth = 5; c.strokeStyle = '#3a2410'; c.textAlign = 'center';
      c.strokeText(fx.text, fx.x, fx.y - fx.p * 45); c.fillStyle = fx.color; c.fillText(fx.text, fx.x, fx.y - fx.p * 45); c.globalAlpha = 1; }
    c.restore();
  };

  const logLine = (s) => {
    const wn = s.weapon && !['fist', 'treat', 'potion'].includes(s.weapon) ? WEAPON_NAMES[s.weapon] : s.weapon === 'fist' ? 'punhos' : '';
    const line = document.createElement('div'); let t;
    if (s.type === 'hit' || s.type === 'crit') t = `${s.actor} acerta ${s.target} (${wn}) -${s.dmg}${s.power ? ' · golpe forte' : ''}${s.guarded ? ' · defendido' : ''}${s.type === 'crit' ? ' · CRÍTICO' : ''}`;
    else if (s.type === 'guard') t = `${s.actor} assume a guarda`;
    else if (s.type === 'dodge') t = `${s.actor} se prepara para esquivar`;
    else if (s.type === 'heal' && s.weapon === 'potion') t = `${s.actor} usa uma poção +${s.dmg}`;
    else if (s.type === 'block' || s.type === 'evade') t = `${s.actor} ataca${s.power ? ' (golpe forte)' : ''}: ${s.target} ${msg[s.type]}`;
    else t = `${s.actor}: ${msg[s.type]}${s.dmg ? ' ' + s.dmg : ''}`;
    line.textContent = t; logEl.appendChild(line); logEl.scrollTop = logEl.scrollHeight;
  };
  const apply = (s) => {
    s.applied = true; if (s.hp) Object.assign(hp, s.hp);
    const tx = side[s.target] ? 490 : 150, dmgType = s.type === 'hit' || s.type === 'crit', incoming = ['hit', 'crit', 'block', 'evade'].includes(s.type);
    if (s.type === 'guard' || s.type === 'dodge') buffs[s.actor] = s.type;
    if (incoming) delete buffs[s.target]; // o golpe recebido consome a guarda/esquiva
    hits[s.target] = dmgType ? 1 : 0; if (s.type === 'evade') dodges[s.target] = 1;
    const col = { crit: '#ffd54a', hit: '#fff', heal: '#7ccf5a', regen: '#7ccf5a', evade: '#9cf', block: '#ddd', counter: '#f5b25d', combo: '#f5b25d', guard: '#8cc3ee', dodge: '#c7ecff' }[s.type] || '#fff';
    const label = s.dmg ? ((s.type === 'heal' || s.type === 'regen' ? '+' : '-') + s.dmg + (s.type === 'crit' ? '!' : '')) : (s.type === 'guard' ? 'GUARDA' : s.type === 'dodge' ? 'ESQUIVA' : msg[s.type] || '');
    fx = { text: s.power && dmgType ? `FORTE ${label}` : label, x: tx, y: 175, p: 0, color: col, big: s.type === 'crit' || (s.power && dmgType) };
    if (dmgType) { spark(tx, 205, s.type === 'crit' ? '#ffd54a' : '#fff', s.type === 'crit' || s.power ? 18 : 9, side[s.target] ? 1 : -1); shake = s.type === 'crit' || s.power ? 14 : Math.max(shake, 4); }
    if (s.type === 'block') spark(tx, 205, '#ccd3d9', 6, side[s.target] ? -1 : 1);
    if (s.type === 'guard') spark(tx, 200, '#8cc3ee', 8, 1);
    Sfx.play(s.type === 'regen' ? 'heal' : s.type === 'guard' ? 'block' : s.type === 'dodge' ? 'evade' : s.type);
    logLine(s);
  };

  // ---- Barra de ações (modo manual) ----
  const hideActions = () => { waiting = false; $('#actions').hidden = true; };
  const choose = (type) => {
    if (!waiting || ended || skipped || actionBlocked(F, type)) return;
    hideActions(); Sfx.play('click');
    queue.push(...F.run({ type, weapon: selWeapon })); pump();
  };
  const showActions = () => {
    waiting = true;
    const el = $('#actions'), ws = [...pb.weapons, 'fist'];
    if (!ws.includes(selWeapon)) selWeapon = ws[0];
    const wname = (w) => (w === 'fist' ? 'Punhos' : WEAPON_NAMES[w] || w);
    el.hidden = false;
    el.innerHTML = `<div class="act-head"><b>Sua vez!</b><span class="act-hint">Teclas 1–5 escolhem a ação${ws.length > 1 ? ' · W troca de arma' : ''}</span></div>
      <div class="wsel" role="radiogroup" aria-label="Arma do ataque">${ws.map((w) => `<button type="button" class="wbtn ${w === selWeapon ? 'on' : ''}" data-wk="${w}" role="radio" aria-checked="${w === selWeapon}" title="${esc(wname(w))}">${w === 'fist' ? '<span class="fistlbl">Punhos</span>' : `<canvas width="88" height="88" data-w="${w}"></canvas>`}</button>`).join('')}</div>
      <div class="acts">${ACTION_KEYS.map((t, i) => { const why = actionBlocked(F, t); return `<button type="button" class="act" data-act="${t}" ${why ? 'disabled' : ''} title="${esc(ACTIONS[t].desc)}"><kbd>${i + 1}</kbd><b>${ACTIONS[t].label}</b><small>${esc(why || (t === 'attack' ? wname(selWeapon) : SHORT[t]))}</small></button>`; }).join('')}</div>`;
    paintWeaponIcons(el);
    el.querySelectorAll('.wbtn').forEach((e) => (e.onclick = () => { selWeapon = e.dataset.wk; showActions(); }));
    el.querySelectorAll('.act').forEach((e) => (e.onclick = () => choose(e.dataset.act)));
    const first = el.querySelector('.act:not([disabled])'); if (first) first.focus({ preventScroll: true });
  };
  keyHandler = (e) => {
    if (!waiting || e.ctrlKey || e.metaKey || e.altKey || (e.target && e.target.matches && e.target.matches('input,textarea,select'))) return;
    const i = '12345'.indexOf(e.key);
    if (i >= 0) { e.preventDefault(); choose(ACTION_KEYS[i]); }
    else if (e.key === 'w' || e.key === 'W') { const ws = [...pb.weapons, 'fist']; selWeapon = ws[(ws.indexOf(selWeapon) + 1) % ws.length]; showActions(); }
  };
  document.addEventListener('keydown', keyHandler);

  const finish = () => {
    if (ended) return; ended = true; over = true; anim = null; hideActions(); ['#skip', '#spd', '#auto'].forEach((s) => { $(s).hidden = true; });
    const win = F.winner === 'A';
    if (activeFight.manual) activeFight.gain = settleFight(pb, ob, win, true); // manual: só agora vira resultado
    activeFight.done = true; Sfx.play(win ? 'win' : 'lose');
    $('#result').innerHTML = `<div class="verdict ${win ? 'win' : 'lose'}">${win ? 'Vitória!' : 'Derrota…'}</div><p>+${activeFight.gain} XP</p><button id="cont">Continuar</button>`;
    $('#cont').onclick = () => { Sfx.play('click'); go(pb.xp >= xpNeeded(pb.level) ? 'cell' : 'arena'); };
    $('#cont').focus({ preventScroll: true });
  };
  const pump = () => {
    if (skipped || ended) return;
    if (queue.length) return play(queue.shift());
    if (F.over) return finish();
    if (F.awaiting()) return showActions();
    queue.push(...F.run()); // jogador passou para o automático no meio da luta
    if (queue.length) pump(); else finish();
  };
  const play = (s) => {
    let p = 0; const self = s.actor === s.target; // ações sobre si mesmo (guarda, poção…) não "avançam" no adversário
    const tick = () => {
      if (skipped) return;
      p += 0.2; anim = self ? null : { actor: s.actor, p: Math.min(p, 1) };
      if (p >= 0.5 && !s.applied) apply(s);
      if (p < 1.2) timers.push(setTimeout(tick, 30 / speed)); else { anim = null; timers.push(setTimeout(pump, (s.type === 'regen' ? 40 : 170) / speed)); }
    };
    tick();
  };
  $('#auto').onclick = () => { activeFight.manual = false; $('#auto').hidden = true; if (waiting) { hideActions(); pump(); } F.manual = false; };
  $('#skip').onclick = () => {
    if (ended) return;
    skipped = true; timers.forEach(clearTimeout); timers = []; hideActions(); activeFight.manual = false;
    [...queue, ...F.runToEnd()].forEach((s) => { if (s.hp) Object.assign(hp, s.hp); }); queue = []; buffs = {};
    const note = document.createElement('div'); note.textContent = '(luta resumida)'; logEl.appendChild(note); logEl.scrollTop = logEl.scrollHeight;
    fx = null; finish();
  };
  timers.push(setTimeout(pump, 800 / speed));
}

// ---------- Ranking ----------
const RIVALS = ['Gorak', 'FuryGoat', 'xUeki', 'Mazinho', 'Hadouk', 'GrosBill', 'Ratinho', 'Kaboom', 'Titan', 'Zorg', 'Pirika', 'Tchoupi', 'Bagarreur', 'Cogneur', 'Mordicus', 'Pitbull', 'Balafré', 'Colosso', 'Dentuço', 'Trovão'];
function ensureRivals() {
  if (state.rivals && state.rivals.length) return;
  state.rivals = RIVALS.map((n) => { const level = ri(1, 12); return { name: n, level, xp: ri(0, level), victories: level * 2 + ri(0, 8), losses: ri(0, level * 2) }; });
  save();
}
// Os rivais evoluem a cada dia (até 30 dias de atraso), para o ranking não ficar parado.
function advanceRivals() {
  ensureRivals(); const t = today();
  if (state.rivalsDay === t) return;
  const days = state.rivalsDay ? Math.min(30, Math.max(1, Math.round((Date.parse(t) - Date.parse(state.rivalsDay)) / 864e5) || 1)) : 0;
  for (let d = 0; d < days; d++) state.rivals.forEach((r) => { r.victories += ri(0, 4); r.losses += ri(0, 3); if (Math.random() < 0.15 && r.level < 40) r.level++; });
  state.rivalsDay = t; save();
}
function rankingList() {
  ensureRivals();
  const mine = state.brutes.map((b) => ({ name: b.name, level: b.level, xp: b.xp, victories: b.victories, losses: b.losses, me: b.id === state.current, own: true }));
  return [...state.rivals, ...mine].sort((a, b) => b.level - a.level || b.xp - a.xp || b.victories - a.victories);
}
function rankOf(b) { return rankingList().findIndex((r) => r.own && r.name === b.name) + 1; }
function viewRanking() {
  const list = rankingList();
  app.innerHTML = `<div class="card"><h2>Ranking</h2><p>Os melhores brutos, por nível. Os rivais são fictícios e ficam só neste navegador.</p>
    <table class="rank"><thead><tr><th>#</th><th>Bruto</th><th>Nível</th><th>V</th><th>D</th></tr></thead><tbody>
    ${list.map((r, i) => `<tr class="${r.own ? 'own' : ''} ${r.me ? 'me' : ''}"><td><span class="pos p${i < 3 ? i + 1 : 0}">${i + 1}</span></td><td>${esc(r.name)}${r.own ? ' <small>(seu)</small>' : ''}</td><td>${r.level}</td><td>${r.victories}</td><td>${r.losses}</td></tr>`).join('')}
    </tbody></table></div>`;
}

// ---------- Personalização ----------
function viewCustom() {
  const b = cur();
  app.innerHTML = `<div class="grid"><div class="card center"><canvas id="pv" width="300" height="240" style="max-width:300px" role="img" aria-label="Pré-visualização do bruto"></canvas></div>
    <div class="card"><h2 style="margin-top:0">Personalizar ${esc(b.name)}</h2>
      <p><label>Nome <input id="c-name" maxlength="16" value="${esc(b.name)}"></label></p>
      <p>Tom de pele<br><span id="c-skin" class="row">${SKIN_TONES.map((c, i) => `<button class="swatch" data-i="${i}" style="background:${c}" aria-label="Tom ${i + 1}"></button>`).join('')}</span></p>
      <p><label>Roupa <select id="c-outfit">${OUTFITS.map((n, i) => `<option value="${i}" ${(b.outfit ?? 0) === i ? 'selected' : ''}>${n}</option>`).join('')}</select></label></p>
      <p><label>Cor da roupa <input type="range" id="c-hue" min="0" max="359" value="${b.hue}"></label></p>
      <p><label>Acessório <select id="c-acc">${ACCESSORIES.map((n, i) => `<option value="${i}" ${(b.accessory ?? 0) === i ? 'selected' : ''}>${n}</option>`).join('')}</select></label></p>
      <p>Cabelo<br><select id="c-hair">${HAIR_STYLES.map((n, i) => `<option value="${i}" ${b.hair === i ? 'selected' : ''}>${n}</option>`).join('')}</select></p>
      <p><label>Cor do cabelo <input type="range" id="c-hh" min="0" max="359" value="${b.hairHue}"></label></p>
      <div class="row"><button id="c-rand" class="ghost">Aleatório</button><button id="c-save">Salvar</button></div><p id="c-msg"></p></div></div>`;
  const draft = { outfit: b.outfit ?? 0, accessory: b.accessory ?? 0, hue: b.hue, skin: b.skin ?? 0, hair: b.hair ?? 1, hairHue: b.hairHue ?? 30 };
  viewLoop = () => { const c = $('#pv').getContext('2d'); c.clearRect(0, 0, 300, 240); drawFighter(c, 150, 232, draft.hue, 1, 0, { ...b, ...draft }, false, 0, 1.1); };
  viewLoop();
  app.querySelectorAll('#c-skin button').forEach((e) => (e.onclick = () => { draft.skin = +e.dataset.i; }));
  $('#c-hue').oninput = (e) => { draft.hue = +e.target.value; };
  $('#c-hh').oninput = (e) => { draft.hairHue = +e.target.value; };
  $('#c-outfit').onchange = (e) => { draft.outfit = +e.target.value; };
  $('#c-acc').onchange = (e) => { draft.accessory = +e.target.value; };
  $('#c-hair').onchange = (e) => { draft.hair = +e.target.value; };
  $('#c-rand').onclick = () => {
    draft.hue = ri(0, 359); draft.skin = ri(0, SKIN_TONES.length - 1); draft.hair = ri(0, HAIR_STYLES.length - 1); draft.hairHue = ri(0, 359); draft.outfit = ri(0, OUTFITS.length - 1); draft.accessory = ri(0, ACCESSORIES.length - 1);
    $('#c-outfit').value = draft.outfit; $('#c-acc').value = draft.accessory; $('#c-hue').value = draft.hue; $('#c-hh').value = draft.hairHue; $('#c-hair').value = draft.hair;
  };
  $('#c-save').onclick = () => {
    const name = $('#c-name').value.trim();
    if (name.length < 3) return ($('#c-msg').textContent = 'O nome precisa de pelo menos 3 caracteres.');
    if (state.brutes.some((x) => x !== b && x.name.toLowerCase() === name.toLowerCase())) return ($('#c-msg').textContent = 'Já existe um bruto com esse nome.');
    Object.assign(b, draft, { name }); save(); go('cell');
  };
}

// ---------- Admin ----------
function viewAdmin() {
  app.innerHTML = `<div class="card"><h2 style="margin-top:0">Painel Admin — regras do jogo</h2>
    <p class="note">Aviso: o jogo roda só no navegador, então este painel não tem autenticação real: qualquer pessoa com acesso à página pode abri-lo. As regras valem para este navegador.</p>
    <form id="rules" class="rules">${Object.entries(RULE_META).map(([k, [l, mn, mx, st, int]]) => `<label>${l}<input type="number" name="${k}" min="${mn}" max="${mx}" step="${int ? 1 : st}" value="${RULES[k]}"></label>`).join('')}</form>
    <div class="row"><button id="r-save">Salvar regras</button><button id="r-reset" class="ghost">Restaurar padrão</button><span id="r-msg"></span></div></div>
    <div class="card"><h3 style="margin-top:0">Brutos</h3>
    ${state.brutes.length ? `<table><thead><tr><th>Nome</th><th>Nv</th><th>V/D</th><th>Lutas</th><th></th></tr></thead><tbody>${state.brutes.map((b) => `<tr><td>${esc(b.name)}</td><td>${b.level}</td><td>${b.victories}/${b.losses}</td><td>${b.fightsLeft}</td>
      <td><button class="ghost" data-act="fights" data-id="${b.id}">Repor lutas</button> <button class="ghost" data-act="del" data-id="${b.id}">Excluir</button></td></tr>`).join('')}</tbody></table>
      <p><button id="b-fights" class="ghost">Repor lutas de todos</button></p>` : '<p>Nenhum bruto criado.</p>'}</div>
    <div class="card"><h3 style="margin-top:0">Backup do save</h3><div class="row"><button id="exp" class="ghost">Exportar JSON</button><label class="ghost filebtn">Importar JSON<input type="file" id="imp" accept="application/json" hidden></label></div></div>`;
  const msg = (t) => { $('#r-msg').textContent = t; };
  $('#r-save').onclick = () => {
    const f = new FormData($('#rules')), r = {};
    for (const [k, [l, mn, mx, , int]] of Object.entries(RULE_META)) {
      const v = Number(f.get(k));
      if (f.get(k) === '' || !Number.isFinite(v) || v < mn || v > mx || (int && !Number.isInteger(v))) return msg(`Valor inválido em "${l}" (${int ? 'inteiro de' : ''} ${mn} a ${mx}).`);
      r[k] = v;
    }
    saveRules(r); msg('Regras salvas.');
  };
  $('#r-reset').onclick = () => { saveRules(DEFAULT_RULES); viewAdmin(); };
  app.querySelectorAll('[data-act]').forEach((e) => (e.onclick = () => {
    const b = state.brutes.find((x) => x.id === e.dataset.id);
    if (e.dataset.act === 'fights') b.fightsLeft = RULES.fightsPerDay;
    else if (confirm(`Excluir ${b.name}? Isso não pode ser desfeito.`)) { state.brutes = state.brutes.filter((x) => x !== b); if (state.current === b.id) state.current = state.brutes[0]?.id ?? null; state.opponents = []; }
    else return;
    save(); nav(); viewAdmin();
  }));
  const all = $('#b-fights'); if (all) all.onclick = () => { state.brutes.forEach((b) => (b.fightsLeft = RULES.fightsPerDay)); save(); viewAdmin(); };
  $('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify({ state, rules: RULES }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mybrute-save.json'; a.click();
  };
  $('#imp').onchange = async (e) => {
    try {
      const f = e.target.files[0]; if (!f || f.size > 2e6) throw new Error('tamanho');
      const d = JSON.parse(await f.text());
      if (!d || !d.state || !Array.isArray(d.state.brutes)) throw new Error('formato');
      state = normalizeState(d.state); if (d.rules) saveRules(d.rules); save(); nav(); viewAdmin(); msg(`Save importado (${state.brutes.length} bruto(s)).`);
    } catch (err) { msg('Arquivo inválido.'); }
  };
}

requestAnimationFrame(frame);
go('cell');
