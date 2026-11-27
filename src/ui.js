// Interface: criação, célula (perfil), arena e replay de combate em canvas
const KEY = 'mybrute.v1';
let state = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.brutes) return s; } catch (e) { /* ignora */ }
  return { brutes: [], current: null, opponents: [] };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignora */ } }
const $ = (s) => document.querySelector(s);
const cur = () => state.brutes.find((b) => b.id === state.current);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = $('#app');
let timers = [];

let curView = 'cell';
function nav() {
  const b = cur();
  const tab = (v, label, extra = '') => `<button class="${extra} ${curView === v ? 'on' : ''}" data-go="${v}">${label}</button>`;
  $('#nav').innerHTML = b
    ? tab('cell', 'Célula') + tab('arena', 'Arena') + tab('custom', 'Personalizar') + tab('create', 'Novo bruto') + '<span class="sp"></span>' +
      (state.brutes.length > 1 ? `<select id="sel">${state.brutes.map((x) => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.name)} (nv ${x.level})</option>`).join('')}</select>` : '') + tab('admin', 'Admin')
    : tab('cell', 'Jogo') + '<span class="sp"></span>' + tab('admin', 'Admin');
  $('#nav').querySelectorAll('[data-go]').forEach((e) => (e.onclick = () => go(e.dataset.go)));
  const sel = $('#sel'); if (sel) sel.onchange = () => { state.current = sel.value; save(); go('cell'); };
}
// Banner do topo: o bruto atual à esquerda e um valentão à direita, como no original
const MASCOT = { hue: 8, skin: 2, hair: 3, hairHue: 25, outfit: 1, accessory: 3, weapons: ['axe'] };
const DEMO = { hue: 210, skin: 0, hair: 1, hairHue: 30, outfit: 0, accessory: 0, weapons: ['sword'] };
function paintBanner() {
  const l = $('#hl').getContext('2d'), r = $('#hr').getContext('2d');
  l.clearRect(0, 0, 300, 300); r.clearRect(0, 0, 300, 300);
  const b = cur() || DEMO;
  drawFighter(l, 105, 292, b.hue, 1, 0, b, false, 0, 1.45);
  drawFighter(r, 195, 292, MASCOT.hue, -1, 0, MASCOT, false, 0, 1.45);
}
const ICONS = {
  hp: '<svg viewBox="0 0 24 24"><path fill="#c0392b" stroke="#7b2a20" stroke-width="1.5" d="M12 21S3 14.5 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 14.5 12 21 12 21z"/></svg>',
  str: '<svg viewBox="0 0 24 24"><path fill="#f0a33a" stroke="#8a5413" stroke-width="1.5" d="M5 14l4-9h6l4 9-3 5H8z"/><path fill="#8a5413" d="M9 14h6v2H9z"/></svg>',
  agi: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="#8cc3ee" stroke="#2b5f8e" stroke-width="1.5"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#2b5f8e" stroke-width="1.5"/><circle cx="12" cy="12" r="1.6" fill="#2b5f8e"/></svg>',
  spd: '<svg viewBox="0 0 24 24"><path fill="#c4a0ea" stroke="#5b3a8a" stroke-width="1.5" d="M13 2L5 13h6l-1 9 9-12h-6z"/></svg>',
  time: '<svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px"><circle cx="12" cy="12" r="9" fill="#fffdea" stroke="#634e33" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="#634e33" stroke-width="2" stroke-linecap="round"/></svg>',
};
function go(view) {
  timers.forEach(clearTimeout); timers = [];
  const b = cur();
  if (b) refreshDaily(b);
  curView = view; nav(); paintBanner();
  if (view === 'admin') return viewAdmin();
  if (view === 'create' || !b) return viewCreate();
  if (view === 'custom') return viewCustom();
  if (b.xp >= xpNeeded(b.level) && view !== 'arena') return viewLevelUp();
  return view === 'arena' ? viewArena() : viewCell();
}

function viewCreate() {
  app.innerHTML = `<div class="card center"><h2>Crie seu bruto</h2><p>Escolha um nome. Os atributos iniciais são sorteados.</p>
    <div class="row" style="justify-content:center"><input id="nm" maxlength="16" placeholder="Nome do bruto"><button id="ok">Criar</button></div><p id="err" style="color:var(--bad)"></p></div>`;
  $('#ok').onclick = () => {
    const name = $('#nm').value.trim();
    if (name.length < 3) return ($('#err').textContent = 'O nome precisa de pelo menos 3 caracteres.');
    if (state.brutes.some((x) => x.name.toLowerCase() === name.toLowerCase())) return ($('#err').textContent = 'Você já tem um bruto com esse nome.');
    const b = newBrute(name); state.brutes.push(b); state.current = b.id; state.opponents = []; save(); go('cell');
  };
}

const STAT_MAX = { hp: 160, str: 16, agi: 16, spd: 16 };
function statRow(key, label, val) { return `<span>${ICONS[key]}</span><span>${label}</span><div class="bar ${key}"><i style="width:${Math.min(100, (val / STAT_MAX[key]) * 100)}%"></i></div><b>${val}</b>`; }
const skillTile = (k) => `<div class="tile sk ${SKILLS[k] ? SKILLS[k].type : 'passive'}" title="${esc(skillName(k) + (SKILL_INFO[k] ? ' — ' + SKILL_INFO[k][1] : ''))}">${esc(skillName(k).split(' ').map((w) => w[0]).join('').slice(0, 2))}</div>`;
const weaponTile = (w) => `<div class="tile" title="${esc(WEAPON_NAMES[w] || w)}"><canvas width="88" height="88" data-w="${w}"></canvas></div>`;
const logIcon = { win: '✓', lose: '✗', up: '▲' };
function viewCell() {
  const b = cur(), s = stats(b), need = xpNeeded(b.level);
  app.innerHTML = `<div class="cellgrid">
    <div>
      <div class="card"><div class="nameplate"><div class="lvl" title="Nível">${b.level}</div><h2>${esc(b.name)}</h2></div>
        <div class="stage"><canvas id="portrait" width="320" height="300"></canvas></div>
        <div class="row" style="margin-top:12px;justify-content:center"><button class="big" data-go="arena">Para a arena!</button><button class="ghost" data-go="custom">Personalizar</button></div></div>
    </div>
    <div>
      <div class="card"><h3>Atributos</h3>
        <div class="stats">${statRow('hp', 'Vida', s.hp)}${statRow('str', 'Força', s.str)}${statRow('agi', 'Agilidade', s.agi)}${statRow('spd', 'Velocidade', s.spd)}</div>
        <p style="margin:12px 0 4px">Experiência <b>${b.xp}/${need}</b></p><div class="bar xp"><i style="width:${Math.min(100, (b.xp / need) * 100)}%"></i></div>
        <div class="chips"><span class="chip">Vitórias <b>${b.victories}</b></span><span class="chip">Derrotas <b>${b.losses}</b></span><span class="chip">${ICONS.time} Lutas hoje <b>${b.fightsLeft}</b></span></div></div>
      <div class="card"><h3>Armas</h3><div class="tiles">${b.weapons.map(weaponTile).join('') || '<span class="empty-note">Só os punhos, por enquanto.</span>'}</div>
        <h3>Habilidades</h3><div class="tiles">${b.skills.map(skillTile).join('') || '<span class="empty-note">Nenhuma ainda. Suba de nível para escolher.</span>'}</div></div>
      <div class="card"><h3>Histórico</h3><div class="log">${b.log.slice(0, 30).map((l) => { const k = l.kind || l.cls; return `<div class="entry ${k}"><span class="ic">${logIcon[k] || '•'}</span><span>${esc(l.text)}</span></div>`; }).join('') || 'Sem lutas ainda.'}</div></div>
    </div></div>`;
  app.querySelectorAll('[data-go]').forEach((e) => (e.onclick = () => go(e.dataset.go)));
  drawFighter($('#portrait').getContext('2d'), 125, 285, b.hue, 1, 0, b, false, 0, 1.25);
  paintWeaponIcons(app);
}

function viewLevelUp() {
  const b = cur(); const ch = (b._choices ||= levelUpChoices(b)); save();
  const label = (o) => o.kind === 'stat' ? `+${o.amount} ${{ hpStat: 'Vida', strengthStat: 'Força', agilityStat: 'Agilidade', speedStat: 'Velocidade' }[o.key]}`
    : o.kind === 'weapon' ? `Arma: ${WEAPON_NAMES[o.key]}` : `Habilidade: ${skillName(o.key)}<br><small>${SKILL_INFO[o.key][1]}</small>`;
  app.innerHTML = `<div class="card center"><div class="lvl" style="margin:0 auto 6px;width:62px;height:62px;font-size:1.8rem">${b.level + 1}</div><h2 style="margin-top:0">${esc(b.name)} subiu de nível!</h2><p>Escolha seu destino:</p>
    <div class="destiny">${ch.map((o, i) => `<button class="choice" data-i="${i}"><b>${i ? 'Direita' : 'Esquerda'}</b>${label(o)}</button>`).join('')}</div></div>`;
  app.querySelectorAll('.choice').forEach((e) => (e.onclick = () => {
    const pick = ch[+e.dataset.i]; applyChoice(b, pick); delete b._choices;
    b.log.unshift({ cls: 'win', kind: 'up', text: `Nível ${b.level}: ${label(pick).replace(/<[^>]+>/g, ' — ').replace(/ — $/, '')}` }); save(); go('cell');
  }));
}

function viewArena() {
  const b = cur();
  if (!state.opponents.length || state.opponentsFor !== b.id + today() + b.level) {
    state.opponents = Array.from({ length: RULES.opponentsShown }, () => makeOpponent(b)); state.opponentsFor = b.id + today() + b.level; save();
  }
  app.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Arena</h2><span class="chip">${ICONS.time} Lutas restantes hoje <b>${b.fightsLeft}</b></span></div>
    <p>Escolha um adversário. O combate é automático!</p>
    <div class="grid">${state.opponents.map((o, i) => `<div class="foe"><canvas width="260" height="260" data-foe="${i}"></canvas>
      <div class="nameplate"><div class="lvl">${o.level}</div><h3>${esc(o.name)}</h3></div>
      <div class="tiles">${o.weapons.map(weaponTile).join('') || '<span class="empty-note">Punhos</span>'}</div>
      <button data-i="${i}" ${b.fightsLeft ? '' : 'disabled'}>Lutar!</button></div>`).join('') || '<p>Sem adversários disponíveis.</p>'}</div></div>
    <div class="card" id="fightbox" hidden><canvas id="cv" width="640" height="320"></canvas><div class="log" id="flog" style="margin-top:10px"></div><div id="result" class="center"></div></div>`;
  app.querySelectorAll('canvas[data-foe]').forEach((cv) => { const o = state.opponents[+cv.dataset.foe]; drawFighter(cv.getContext('2d'), 130, 250, o.hue, -1, 0, o, false, 0, 1.05); });
  paintWeaponIcons(app);
  app.querySelectorAll('button[data-i]').forEach((e) => (e.onclick = () => startFight(+e.dataset.i)));
}

function startFight(i) {
  const b = cur(), o = state.opponents[i];
  b.fightsLeft--; state.opponents.splice(i, 1);
  const res = simulate(b, o), win = res.winner === 'player';
  const gain = win ? RULES.xpWin : RULES.xpLoss; b.xp += gain; win ? b.victories++ : b.losses++;
  b.log.unshift({ cls: win ? 'win' : 'lose', kind: win ? 'win' : 'lose', text: `${win ? 'Vitória' : 'Derrota'} contra ${o.name} (nv ${o.level}) +${gain} XP` });
  save();
  app.querySelectorAll('button[data-i]').forEach((e) => (e.disabled = true));
  $('#fightbox').hidden = false; $('#fightbox').scrollIntoView({ behavior: 'smooth' });
  replay(b, o, res, win);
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
function replay(pb, ob, res, win) {
  const cv = $('#cv'), c = cv.getContext('2d'), logEl = $('#flog'); logEl.innerHTML = ''; $('#result').innerHTML = '';
  const hp = { [res.a.name]: res.a.maxHp, [res.b.name]: res.b.maxHp };
  const max = { [res.a.name]: res.a.maxHp, [res.b.name]: res.b.maxHp };
  const side = { [res.a.name]: 0, [res.b.name]: 1 };
  let fx = null, anim = null, hits = {};
  const msg = { evade: 'esquivou', block: 'bloqueou', hit: '', crit: 'CRÍTICO', counter: 'contra-ataca', combo: 'combo', heal: 'curou', regen: 'regenerou' };
  const draw = () => {
    c.clearRect(0, 0, 640, 320);
    paintArena(c);
    [[res.a.name, pb, 150], [res.b.name, ob, 490]].forEach(([n, br, x]) => {
      const s = side[n], atk = anim && anim.actor === n ? Math.sin(anim.p * Math.PI) * 50 * (s ? -1 : 1) : 0;
      const shake = hits[n] ? (Math.random() - 0.5) * 8 * hits[n] : 0;
      drawFighter(c, x + atk + shake, 270, br.hue, s ? -1 : 1, anim && anim.actor === n ? anim.p : 0, br, hp[n] <= 0, hits[n] || 0);
      c.fillStyle = '#1d130b'; c.fillRect(x - 60, 20, 120, 12); c.fillStyle = hp[n] / max[n] > 0.3 ? '#7ccf5a' : '#e0594a'; c.fillRect(x - 60, 20, 120 * Math.max(0, hp[n]) / max[n], 12);
      c.font = 'bold 14px Acme, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#3a2410'; c.lineJoin = 'round'; const tx = `${n} ${Math.max(0, hp[n])}/${max[n]}`; c.strokeText(tx, x, 48); c.fillStyle = '#fff'; c.fillText(tx, x, 48);
    });
    if (fx) { c.font = 'bold 26px Lilita One, sans-serif'; c.lineWidth = 5; c.strokeStyle = '#3a2410'; c.strokeText(fx.text, fx.x, fx.y - fx.p * 40); c.fillStyle = fx.color; c.fillText(fx.text, fx.x, fx.y - fx.p * 40); }
  };
  draw();
  const step = (idx) => {
    if (idx >= res.steps.length) return finish();
    const s = res.steps[idx]; let p = 0;
    const tick = () => {
      p += 0.2; anim = { actor: s.actor, p: Math.min(p, 1) };
      if (p >= 0.5 && !s.applied) { s.applied = true; if (s.hp) Object.assign(hp, s.hp); hits[s.target] = (s.type === 'hit' || s.type === 'crit') ? 1 : 0;
        const col = { crit: '#ffd54a', hit: '#fff', heal: '#7ccf5a', regen: '#7ccf5a', evade: '#9cf', block: '#ccc' }[s.type] || '#fff';
        fx = { text: s.dmg ? ((s.type === 'heal' || s.type === 'regen' ? '+' : '-') + s.dmg + (s.type === 'crit' ? '!' : '')) : msg[s.type] || '', x: side[s.target] ? 490 : 150, y: 180, p: 0, color: col };
        const wn = s.weapon && s.weapon !== 'fist' && s.weapon !== 'treat' ? WEAPON_NAMES[s.weapon] : s.weapon === 'fist' ? 'punhos' : '';
        const line = document.createElement('div');
        line.textContent = s.type === 'hit' || s.type === 'crit' ? `${s.actor} acerta ${s.target} (${wn}) -${s.dmg}${s.type === 'crit' ? ' CRÍTICO' : ''}` : `${s.actor}: ${msg[s.type]}${s.dmg ? ' ' + s.dmg : ''}`;
        logEl.appendChild(line); logEl.scrollTop = logEl.scrollHeight; }
      if (fx) fx.p = Math.min(1, fx.p + 0.15);
      for (const k in hits) hits[k] = Math.max(0, hits[k] - 0.1);
      draw();
      if (p < 1.2) timers.push(setTimeout(tick, 30)); else { anim = null; timers.push(setTimeout(() => step(idx + 1), s.type === 'regen' ? 40 : 160)); }
    };
    tick();
  };
  const finish = () => {
    draw();
    $('#result').innerHTML = `<div class="verdict ${win ? 'win' : 'lose'}">${win ? 'Vitória!' : 'Derrota…'}</div>
      <button id="cont">Continuar</button>`;
    $('#cont').onclick = () => go(pb.xp >= xpNeeded(pb.level) ? 'cell' : 'arena');
  };
  step(0);
}


// ---------- Personalização ----------
const HAIR_NAMES = ['Careca', 'Curto', 'Espetado', 'Comprido'];
function viewCustom() {
  const b = cur();
  app.innerHTML = `<div class="grid"><div class="card center"><canvas id="pv" width="300" height="240" style="max-width:300px"></canvas></div>
    <div class="card"><h2 style="margin-top:0">Personalizar ${esc(b.name)}</h2>
      <p><label>Nome <input id="c-name" maxlength="16" value="${esc(b.name)}"></label></p>
      <p>Tom de pele<br><span id="c-skin" class="row">${SKIN_TONES.map((c, i) => `<button class="swatch" data-i="${i}" style="background:${c}" aria-label="Tom ${i + 1}"></button>`).join('')}</span></p>
      <p><label>Roupa <select id="c-outfit">${OUTFITS.map((n, i) => `<option value="${i}" ${(b.outfit ?? 0) === i ? 'selected' : ''}>${n}</option>`).join('')}</select></label></p>
      <p><label>Cor da roupa <input type="range" id="c-hue" min="0" max="359" value="${b.hue}"></label></p>
      <p><label>Acessório <select id="c-acc">${ACCESSORIES.map((n, i) => `<option value="${i}" ${(b.accessory ?? 0) === i ? 'selected' : ''}>${n}</option>`).join('')}</select></label></p>
      <p>Cabelo<br><select id="c-hair">${HAIR_NAMES.map((n, i) => `<option value="${i}" ${b.hair === i ? 'selected' : ''}>${n}</option>`).join('')}</select></p>
      <p><label>Cor do cabelo <input type="range" id="c-hh" min="0" max="359" value="${b.hairHue}"></label></p>
      <div class="row"><button id="c-rand" class="ghost">Aleatório</button><button id="c-save">Salvar</button></div><p id="c-msg"></p></div></div>`;
  const draft = { outfit: b.outfit ?? 0, accessory: b.accessory ?? 0, hue: b.hue, skin: b.skin ?? 0, hair: b.hair ?? 1, hairHue: b.hairHue ?? 30 };
  const paint = () => { const c = $('#pv').getContext('2d'); c.clearRect(0, 0, 300, 240); drawFighter(c, 150, 232, draft.hue, 1, 0, { ...b, ...draft }, false, 0, 1.1); };
  paint();
  app.querySelectorAll('#c-skin button').forEach((e) => (e.onclick = () => { draft.skin = +e.dataset.i; paint(); }));
  $('#c-hue').oninput = (e) => { draft.hue = +e.target.value; paint(); };
  $('#c-hh').oninput = (e) => { draft.hairHue = +e.target.value; paint(); };
  $('#c-outfit').onchange = (e) => { draft.outfit = +e.target.value; paint(); };
  $('#c-acc').onchange = (e) => { draft.accessory = +e.target.value; paint(); };
  $('#c-hair').onchange = (e) => { draft.hair = +e.target.value; paint(); };
  $('#c-rand').onclick = () => {
    draft.hue = ri(0, 359); draft.skin = ri(0, SKIN_TONES.length - 1); draft.hair = ri(0, 3); draft.hairHue = ri(0, 359); draft.outfit = ri(0, 3); draft.accessory = ri(0, 3);
    $('#c-outfit').value = draft.outfit; $('#c-acc').value = draft.accessory; $('#c-hue').value = draft.hue; $('#c-hh').value = draft.hairHue; $('#c-hair').value = draft.hair; paint();
  };
  $('#c-save').onclick = () => {
    const name = $('#c-name').value.trim();
    if (name.length < 3) return ($('#c-msg').textContent = 'O nome precisa de pelo menos 3 caracteres.');
    if (state.brutes.some((x) => x !== b && x.name.toLowerCase() === name.toLowerCase())) return ($('#c-msg').textContent = 'Já existe um bruto com esse nome.');
    Object.assign(b, draft, { name }); save(); go('cell');
  };
}

// ---------- Admin ----------
const RULE_LABELS = {
  fightsPerDay: ['Lutas por dia', 0, 100, 1], xpWin: ['XP por vitória', 0, 50, 1], xpLoss: ['XP por derrota', 0, 50, 1],
  xpBase: ['XP base p/ subir de nível', 0, 50, 1], xpPerLevel: ['XP extra por nível', 0, 20, 1],
  opponentsShown: ['Oponentes na arena', 1, 12, 1], opponentLevelRange: ['Variação de nível do oponente (±)', 0, 10, 1],
  maxWeapons: ['Máximo de armas', 0, 26, 1], damageMultiplier: ['Multiplicador de dano', 0.1, 5, 0.1], startBonusPoints: ['Pontos extras na criação', 0, 20, 1],
};
function viewAdmin() {
  app.innerHTML = `<div class="card"><h2 style="margin-top:0">Painel Admin — regras do jogo</h2>
    <p class="note">Aviso: o jogo roda só no navegador, então este painel não tem autenticação real: qualquer pessoa com acesso à página pode abri-lo. As regras valem para este navegador.</p>
    <form id="rules" class="rules">${Object.entries(RULE_LABELS).map(([k, [l, mn, mx, st]]) => `<label>${l}<input type="number" name="${k}" min="${mn}" max="${mx}" step="${st}" value="${RULES[k]}"></label>`).join('')}</form>
    <div class="row"><button id="r-save">Salvar regras</button><button id="r-reset" class="ghost">Restaurar padrão</button><span id="r-msg"></span></div></div>
    <div class="card"><h3 style="margin-top:0">Brutos</h3>
    ${state.brutes.length ? `<table><thead><tr><th>Nome</th><th>Nv</th><th>V/D</th><th>Lutas</th><th></th></tr></thead><tbody>${state.brutes.map((b) => `<tr><td>${esc(b.name)}</td><td>${b.level}</td><td>${b.victories}/${b.losses}</td><td>${b.fightsLeft}</td>
      <td><button class="ghost" data-act="fights" data-id="${b.id}">Repor lutas</button> <button class="ghost" data-act="del" data-id="${b.id}">Excluir</button></td></tr>`).join('')}</tbody></table>
      <p><button id="b-fights" class="ghost">Repor lutas de todos</button></p>` : '<p>Nenhum bruto criado.</p>'}</div>
    <div class="card"><h3 style="margin-top:0">Backup do save</h3><div class="row"><button id="exp" class="ghost">Exportar JSON</button><label class="ghost filebtn">Importar JSON<input type="file" id="imp" accept="application/json" hidden></label></div></div>`;
  const msg = (t) => { $('#r-msg').textContent = t; };
  $('#r-save').onclick = () => {
    const f = new FormData($('#rules')), r = {};
    for (const [k, [l, mn, mx]] of Object.entries(RULE_LABELS)) {
      const v = parseFloat(f.get(k));
      if (!Number.isFinite(v) || v < mn || v > mx) return msg(`Valor inválido em "${l}" (${mn} a ${mx}).`);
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
      const d = JSON.parse(await e.target.files[0].text());
      if (!d.state || !Array.isArray(d.state.brutes)) throw new Error('formato');
      state = d.state; if (d.rules) saveRules(d.rules); save(); nav(); viewAdmin(); msg('Save importado.');
    } catch (err) { msg('Arquivo inválido.'); }
  };
}

go('cell');
