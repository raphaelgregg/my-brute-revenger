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

function nav() {
  const b = cur();
  $('#nav').innerHTML = b
    ? `<button data-go="cell">Célula</button><button data-go="arena">Arena</button><button data-go="custom">Personalizar</button><button class="ghost" data-go="create">Novo bruto</button><button class="ghost" data-go="admin">Admin</button>` +
      (state.brutes.length > 1 ? ` <select id="sel">${state.brutes.map((x) => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.name)} (nv ${x.level})</option>`).join('')}</select>` : '')
    : `<button data-go="cell">Jogo</button><button class="ghost" data-go="admin">Admin</button>`;
  $('#nav').querySelectorAll('[data-go]').forEach((e) => (e.onclick = () => go(e.dataset.go)));
  const sel = $('#sel'); if (sel) sel.onchange = () => { state.current = sel.value; save(); go('cell'); };
}
function go(view) {
  timers.forEach(clearTimeout); timers = [];
  const b = cur();
  if (b) refreshDaily(b);
  nav();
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

function statRow(label, val, extra = '') { return `<span>${label}</span><div class="bar"><i style="width:${Math.min(100, val * 3)}%"></i></div><b>${val}${extra}</b>`; }
function viewCell() {
  const b = cur(), s = stats(b), need = xpNeeded(b.level);
  app.innerHTML = `<div class="grid">
    <div class="card"><canvas id="portrait" width="300" height="220" style="max-width:300px"></canvas></div>
    <div class="card"><h2 style="margin-top:0">${esc(b.name)} <small>nível ${b.level}</small></h2>
      <div class="stats">${statRow('Vida', s.hp)}${statRow('Força', s.str)}${statRow('Agilidade', s.agi)}${statRow('Velocidade', s.spd)}</div>
      <p>XP ${b.xp}/${need}</p><div class="bar xp"><i style="width:${(b.xp / need) * 100}%"></i></div>
      <p>Vitórias <b>${b.victories}</b> · Derrotas <b>${b.losses}</b> · Lutas restantes hoje <b>${b.fightsLeft}</b></p></div></div>
    <div class="card"><h3>Armas</h3>${b.weapons.map((w) => `<span class="tag">${WEAPON_NAMES[w] || w}</span>`).join('') || '<span class="tag dim">Apenas punhos</span>'}
      <h3>Skills</h3>${b.skills.map((k) => `<span class="tag" title="${esc(SKILL_INFO[k] ? SKILL_INFO[k][1] : '')}">${skillName(k)}</span>`).join('') || '<span class="tag dim">Nenhuma ainda</span>'}</div>
    <div class="card"><h3>Histórico</h3><div class="log">${b.log.slice(0, 30).map((l) => `<div class="${l.cls}">${esc(l.text)}</div>`).join('') || 'Sem lutas ainda.'}</div></div>`;
  drawFighter($('#portrait').getContext('2d'), 150, 180, b.hue, 1.2, 0, b);
}

function viewLevelUp() {
  const b = cur(); const ch = (b._choices ||= levelUpChoices(b)); save();
  const label = (o) => o.kind === 'stat' ? `+${o.amount} ${{ hpStat: 'Vida', strengthStat: 'Força', agilityStat: 'Agilidade', speedStat: 'Velocidade' }[o.key]}`
    : o.kind === 'weapon' ? `Arma: ${WEAPON_NAMES[o.key]}` : `Skill: ${skillName(o.key)} — ${SKILL_INFO[o.key][1]}`;
  app.innerHTML = `<div class="card"><h2>${esc(b.name)} subiu para o nível ${b.level + 1}!</h2><p>Escolha seu destino:</p>
    ${ch.map((o, i) => `<button class="choice" data-i="${i}"><b>${i ? 'Direita' : 'Esquerda'}</b><br>${label(o)}</button>`).join('')}</div>`;
  app.querySelectorAll('.choice').forEach((e) => (e.onclick = () => {
    applyChoice(b, ch[+e.dataset.i]); delete b._choices;
    b.log.unshift({ cls: 'win', text: `Subiu para o nível ${b.level}: ${label(ch[+e.dataset.i])}` }); save(); go('cell');
  }));
}

function viewArena() {
  const b = cur();
  if (!state.opponents.length || state.opponentsFor !== b.id + today() + b.level) {
    state.opponents = Array.from({ length: RULES.opponentsShown }, () => makeOpponent(b)); state.opponentsFor = b.id + today() + b.level; save();
  }
  app.innerHTML = `<div class="card"><h2>Arena</h2><p>Lutas restantes hoje: <b>${b.fightsLeft}</b></p>
    <div class="grid">${state.opponents.map((o, i) => `<div class="card" style="background:var(--panel2)"><b>${esc(o.name)}</b> nível ${o.level}
      <div>${o.weapons.map((w) => `<span class="tag">${WEAPON_NAMES[w]}</span>`).join('')}</div>
      <button data-i="${i}" ${b.fightsLeft ? '' : 'disabled'}>Lutar</button></div>`).join('')}</div></div>
    <div class="card" id="fightbox" hidden><canvas id="cv" width="640" height="320"></canvas><div class="log" id="flog" style="margin-top:10px"></div><div id="result" class="center"></div></div>`;
  app.querySelectorAll('button[data-i]').forEach((e) => (e.onclick = () => startFight(+e.dataset.i)));
}

function startFight(i) {
  const b = cur(), o = state.opponents[i];
  b.fightsLeft--; state.opponents.splice(i, 1);
  const res = simulate(b, o), win = res.winner === 'player';
  const gain = win ? RULES.xpWin : RULES.xpLoss; b.xp += gain; win ? b.victories++ : b.losses++;
  b.log.unshift({ cls: win ? 'win' : 'lose', text: `${win ? 'Vitória' : 'Derrota'} contra ${o.name} (nv ${o.level}) +${gain} XP` });
  save();
  app.querySelectorAll('button[data-i]').forEach((e) => (e.disabled = true));
  $('#fightbox').hidden = false; $('#fightbox').scrollIntoView({ behavior: 'smooth' });
  replay(b, o, res, win);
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
    c.fillStyle = '#7fb0d4'; c.fillRect(0, 0, 640, 190); c.fillStyle = '#c9a46a'; c.fillRect(0, 190, 640, 130);
    [[res.a.name, pb, 150], [res.b.name, ob, 490]].forEach(([n, br, x]) => {
      const s = side[n], atk = anim && anim.actor === n ? Math.sin(anim.p * Math.PI) * 50 * (s ? -1 : 1) : 0;
      const shake = hits[n] ? (Math.random() - 0.5) * 8 * hits[n] : 0;
      drawFighter(c, x + atk + shake, 270, br.hue, s ? -1 : 1, anim && anim.actor === n ? anim.p : 0, br, hp[n] <= 0);
      c.fillStyle = '#1d130b'; c.fillRect(x - 60, 20, 120, 12); c.fillStyle = hp[n] / max[n] > 0.3 ? '#7ccf5a' : '#e0594a'; c.fillRect(x - 60, 20, 120 * Math.max(0, hp[n]) / max[n], 12);
      c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.fillText(`${n} ${Math.max(0, hp[n])}/${max[n]}`, x, 48);
    });
    if (fx) { c.fillStyle = fx.color; c.font = 'bold 22px sans-serif'; c.fillText(fx.text, fx.x, fx.y - fx.p * 40); }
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
    $('#result').innerHTML = `<h2 class="${win ? 'win' : 'lose'}" style="color:var(${win ? '--good' : '--bad'})">${win ? 'Vitória!' : 'Derrota…'}</h2>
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
      <p><label>Cor da roupa <input type="range" id="c-hue" min="0" max="359" value="${b.hue}"></label></p>
      <p>Cabelo<br><select id="c-hair">${HAIR_NAMES.map((n, i) => `<option value="${i}" ${b.hair === i ? 'selected' : ''}>${n}</option>`).join('')}</select></p>
      <p><label>Cor do cabelo <input type="range" id="c-hh" min="0" max="359" value="${b.hairHue}"></label></p>
      <div class="row"><button id="c-rand" class="ghost">Aleatório</button><button id="c-save">Salvar</button></div><p id="c-msg"></p></div></div>`;
  const draft = { hue: b.hue, skin: b.skin ?? 0, hair: b.hair ?? 1, hairHue: b.hairHue ?? 30 };
  const paint = () => { const c = $('#pv').getContext('2d'); c.clearRect(0, 0, 300, 240); drawFighter(c, 150, 220, draft.hue, 1.3, 0, { ...b, ...draft }); };
  paint();
  app.querySelectorAll('#c-skin button').forEach((e) => (e.onclick = () => { draft.skin = +e.dataset.i; paint(); }));
  $('#c-hue').oninput = (e) => { draft.hue = +e.target.value; paint(); };
  $('#c-hh').oninput = (e) => { draft.hairHue = +e.target.value; paint(); };
  $('#c-hair').onchange = (e) => { draft.hair = +e.target.value; paint(); };
  $('#c-rand').onclick = () => {
    draft.hue = ri(0, 359); draft.skin = ri(0, SKIN_TONES.length - 1); draft.hair = ri(0, 3); draft.hairHue = ri(0, 359);
    $('#c-hue').value = draft.hue; $('#c-hh').value = draft.hairHue; $('#c-hair').value = draft.hair; paint();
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

// Desenha um lutador simples (arte original) — cor derivada do matiz do bruto
function drawFighter(c, x, y, hue, dir, p, b, dead) {
  c.save(); c.translate(x, y); c.scale(dir, 1); if (dead) { c.rotate(-Math.PI / 2.2); c.translate(0, 20); }
  const skin = b && b.skin != null ? SKIN_TONES[b.skin] : `hsl(${(hue % 40) + 15},60%,72%)`, cloth = `hsl(${hue},55%,45%)`, dark = `hsl(${hue},45%,25%)`;
  const swing = Math.sin(p * Math.PI) * 1.2 - 0.4;
  c.fillStyle = dark; c.fillRect(-16, -50, 12, 50); c.fillRect(4, -50, 12, 50);          // pernas
  c.fillStyle = cloth; c.beginPath(); c.roundRect(-24, -118, 48, 72, 10); c.fill();      // tronco
  c.fillStyle = skin; c.beginPath(); c.arc(0, -138, 20, 0, 7); c.fill();                 // cabeça
  if (b && b.hair) {                                                                     // cabelo
    c.fillStyle = `hsl(${b.hairHue ?? 30},50%,30%)`;
    if (b.hair === 1) { c.beginPath(); c.arc(0, -142, 21, Math.PI, 0); c.fill(); }
    else if (b.hair === 2) { for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 8 - 5, -154); c.lineTo(i * 8, -176 + Math.abs(i) * 4); c.lineTo(i * 8 + 5, -154); c.fill(); } }
    else { c.beginPath(); c.arc(0, -142, 22, Math.PI, 0); c.fill(); c.fillRect(-22, -142, 10, 40); }
  }
  c.fillStyle = '#111'; c.fillRect(6, -142, 4, 4);                                       // olho
  c.save(); c.translate(22, -104); c.rotate(swing);                                      // braço de ataque
  c.fillStyle = skin; c.fillRect(0, -6, 38, 12);
  const w = b && b.weapons && b.weapons[0];
  if (w) { c.strokeStyle = '#cfd8dc'; c.lineWidth = 6; c.beginPath(); c.moveTo(38, 0); c.lineTo(38 + 26 + WEAPONS[w].reach * 14, -6); c.stroke(); }
  else { c.fillStyle = skin; c.beginPath(); c.arc(40, 0, 9, 0, 7); c.fill(); }
  c.restore(); c.restore();
}

go('cell');
