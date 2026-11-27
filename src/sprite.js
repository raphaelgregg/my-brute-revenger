// Desenho dos lutadores em canvas (arte original, sem assets externos).
// Estilo cartoon: contorno grosso, proporções exageradas, sombreamento em duas camadas.
// Origem = centro dos pés; y negativo = para cima. Altura total ≈ 200 unidades.
const OUTFITS = ['Camiseta', 'Armadura', 'Colete', 'Túnica', 'Gladiador'];
const ACCESSORIES = ['Nenhum', 'Faixa', 'Óculos', 'Elmo com chifres', 'Tapa-olho', 'Barba'];
const HAIR_STYLES = ['Careca', 'Curto', 'Espetado', 'Comprido', 'Moicano', 'Rabo de cavalo'];
const OL = '#2b1a0e'; // cor do contorno

const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${l}%)`;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function shape(c, fill, w = 3) { c.fillStyle = fill; c.fill(); c.lineWidth = w; c.strokeStyle = OL; c.lineJoin = 'round'; c.stroke(); }
// membro com contorno: linha grossa escura por baixo, linha colorida por cima
function limb(c, pts, w, col) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  [[OL, w + 6], [col, w]].forEach(([colr, lw]) => { c.strokeStyle = colr; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); });
}
// cinemática inversa de 2 ossos: devolve cotovelo (sempre para baixo) e mão
function ik(sx, sy, hx, hy, l1, l2) {
  let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy); const mx = l1 + l2 - 0.5;
  if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; hx = sx + dx; hy = sy + dy; }
  d = Math.max(d, 14);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), base = Math.atan2(dy, dx);
  const e1 = [sx + Math.cos(base + a) * l1, sy + Math.sin(base + a) * l1], e2 = [sx + Math.cos(base - a) * l1, sy + Math.sin(base - a) * l1];
  return { e: e1[1] > e2[1] ? e1 : e2, h: [hx, hy] };
}

// Arma na mão (origem na mão; aponta para +x). Desenhada conforme o nome/tipo.
function drawWeapon(c, name) {
  const SWORD = ['sword', 'broadsword', 'scimitar', 'knife', 'sai'], AXE = ['axe', 'hatchet'],
    POLE = ['baton', 'lance', 'halbard', 'trident'], CLUB = ['mug', 'morningStar', 'mammothBone', 'racquet', 'fryingPan', 'bumps', 'keyboard', 'trombone', 'leek', 'noodleBowl', 'fan', 'piopio', 'flail'];
  c.lineCap = 'round';
  if (SWORD.includes(name)) {
    const len = { knife: 34, sai: 36, sword: 62, broadsword: 74, scimitar: 64 }[name];
    c.fillStyle = '#6b4a2b'; rr(c, -6, -4, 14, 8, 3); c.fill();                       // punho
    c.fillStyle = '#c9a14a'; c.fillRect(8, -11, 5, 22);                                // guarda
    const g = c.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#f1f5f8'); g.addColorStop(1, '#8e9aa5');
    c.fillStyle = g; c.beginPath(); c.moveTo(13, -6); c.lineTo(13 + len * (name === 'scimitar' ? 0.8 : 1), name === 'scimitar' ? -14 : -2); c.lineTo(13 + len + 8, name === 'scimitar' ? -4 : 0);
    c.lineTo(13, 6); c.closePath(); c.fill(); c.strokeStyle = '#5c6770'; c.lineWidth = 1.5; c.stroke();
  } else if (AXE.includes(name)) {
    const big = name === 'axe';
    c.strokeStyle = '#7a5230'; c.lineWidth = 6; c.beginPath(); c.moveTo(-8, 0); c.lineTo(big ? 62 : 48, 0); c.stroke();
    c.fillStyle = '#aeb8c0'; c.beginPath(); const x = big ? 46 : 36; c.moveTo(x, -4); c.quadraticCurveTo(x + 10, big ? -34 : -26, x + 26, big ? -30 : -22);
    c.lineTo(x + 26, big ? 30 : 22); c.quadraticCurveTo(x + 10, big ? 34 : 26, x, 4); c.closePath(); c.fill(); c.strokeStyle = '#5c6770'; c.lineWidth = 2; c.stroke();
  } else if (POLE.includes(name)) {
    c.strokeStyle = '#8b6238'; c.lineWidth = 5; c.beginPath(); c.moveTo(-26, 0); c.lineTo(86, 0); c.stroke();
    c.fillStyle = '#cfd6dc'; c.strokeStyle = '#5c6770'; c.lineWidth = 1.5;
    if (name === 'trident') { c.beginPath(); c.moveTo(86, -14); c.lineTo(104, -14); c.moveTo(86, 14); c.lineTo(104, 14); c.moveTo(86, 0); c.lineTo(108, 0); c.moveTo(86, -14); c.lineTo(86, 14); c.stroke(); }
    else if (name === 'halbard') { c.beginPath(); c.moveTo(78, -3); c.lineTo(88, -26); c.lineTo(100, -10); c.lineTo(104, 0); c.lineTo(88, 3); c.closePath(); c.fill(); c.stroke(); }
    else if (name === 'lance') { c.beginPath(); c.moveTo(86, -6); c.lineTo(112, 0); c.lineTo(86, 6); c.closePath(); c.fill(); c.stroke(); }
  } else if (name === 'whip') {
    c.strokeStyle = '#3b2a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(30, -30, 60, 30, 96, -6); c.stroke();
  } else if (name === 'shuriken') {
    c.fillStyle = '#bcc6ce'; c.strokeStyle = '#5c6770'; c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 7 : 20; c.lineTo(14 + Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
  } else if (CLUB.includes(name)) {
    c.strokeStyle = '#7a5230'; c.lineWidth = 7; c.beginPath(); c.moveTo(-8, 0); c.lineTo(48, 0); c.stroke();
    c.fillStyle = name === 'fryingPan' ? '#444' : name === 'leek' ? '#74c25a' : '#9aa4ac';
    c.beginPath(); c.arc(56, 0, name === 'fryingPan' ? 20 : 15, 0, 7); c.fill(); c.strokeStyle = '#3a3f44'; c.lineWidth = 2; c.stroke();
    if (name === 'morningStar' || name === 'bumps') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(56 + Math.cos(a) * 15, Math.sin(a) * 15); c.lineTo(56 + Math.cos(a) * 23, Math.sin(a) * 23); c.stroke(); } }
  } else { c.strokeStyle = '#9aa4ac'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(50, 0); c.stroke(); }
}

// ---------- Sombreamento ----------
function cel(c, clipFn, x0, alpha = 0.24) { // sombra "cel" do lado direito dentro de uma forma
  c.save(); clipFn(); c.clip(); c.fillStyle = `rgba(50,20,0,${alpha})`; c.fillRect(x0, -400, 500, 800); c.restore();
}
function shine(c, x, y, rx, ry, a = 0.38, rot = -0.5) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); }

// ---------- Cabelo ----------
function hairBack(c, f) { // parte de trás (desenhada antes do corpo)
  if (f.helmet) return;
  if (f.hair === 3) { c.beginPath(); c.moveTo(-26, -168); c.quadraticCurveTo(-46, -150, -42, -100); c.quadraticCurveTo(-38, -86, -26, -92); c.lineTo(-20, -150); c.closePath(); shape(c, f.hairC); }
  if (f.hair === 5) { // rabo de cavalo balançando
    const sw = Math.sin(performance.now() / 260) * 4 + (f.lean || 0) * -30;
    c.beginPath(); c.moveTo(-22, -170); c.bezierCurveTo(-48, -176 + sw, -62, -140 + sw, -50, -106 + sw); c.bezierCurveTo(-44, -122, -34, -134, -20, -146); c.closePath(); shape(c, f.hairC);
    c.fillStyle = f.accent; rr(c, -30, -172, 12, 9, 3); c.fill(); c.lineWidth = 2; c.strokeStyle = OL; c.stroke();
  }
}
function hairFront(c, f) { // desenhada sobre a cabeça (origem no centro da cabeça)
  if (f.helmet) return;
  const H = f.hairC, L = f.hairL;
  if (f.hair === 0) { shine(c, -8, -17, 9, 4, 0.45, -0.3); return; }
  if (f.hair === 4) { // moicano
    c.beginPath(); c.moveTo(-9, -22); for (let i = 0; i < 5; i++) { c.lineTo(-9 + i * 4.5 + 2, -52 - (i % 2 ? 6 : 0) - (i === 2 ? 8 : 0)); c.lineTo(-9 + i * 4.5 + 4.5, -22); } c.lineTo(9, -14); c.lineTo(-9, -14); c.closePath(); shape(c, H);
    c.fillStyle = 'rgba(50,20,0,.28)'; c.beginPath(); c.ellipse(0, -15, 25, 11, 0, Math.PI, 0); c.fill(); return;
  }
  // base (boné de cabelo)
  c.beginPath(); c.moveTo(-28, -2); c.quadraticCurveTo(-32, -34, 0, -34); c.quadraticCurveTo(32, -34, 28, -2);
  if (f.hair === 2) { c.lineTo(22, -10); } else { c.lineTo(24, -8); }
  c.lineTo(14, -14); c.lineTo(4, -6); c.lineTo(-6, -17); c.lineTo(-16, -7); c.lineTo(-24, -14); c.closePath(); shape(c, H);
  shine(c, -10, -26, 10, 3.5, 0.3);
  if (f.hair === 2) for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 8 - 6, -30 + Math.abs(i)); c.lineTo(i * 8 + (i * 1.5), -52 - (3 - Math.abs(i)) * 5); c.lineTo(i * 8 + 6, -30 + Math.abs(i)); c.closePath(); shape(c, H, 2.5); }
  if (f.hair === 3) { c.beginPath(); c.moveTo(24, -10); c.quadraticCurveTo(34, 10, 26, 36); c.lineTo(20, 30); c.lineTo(20, -6); c.closePath(); shape(c, H); }
}

// ---------- Cabeça e rosto ----------
function drawHead(c, f) {
  c.save(); c.translate(0, -160); c.rotate(f.headTilt);
  // orelhas
  [[-26], [26]].forEach(([ex]) => { c.beginPath(); c.ellipse(ex, 2, 6, 9, 0, 0, 7); shape(c, f.skin, 2.5); });
  // cabeça (cranio + mandíbula quadrada)
  const head = () => { c.beginPath(); c.moveTo(-27, -4); c.bezierCurveTo(-28, -30, 28, -30, 27, -4); c.bezierCurveTo(28, 18, 20, 32, 0, 33); c.bezierCurveTo(-20, 32, -28, 18, -27, -4); c.closePath(); };
  head(); shape(c, f.skin);
  cel(c, head, 9, 0.2); shine(c, -13, -18, 7, 4, 0.35);
  // bochecha
  c.fillStyle = 'rgba(220,90,70,.22)'; c.beginPath(); c.ellipse(-16, 12, 6, 4, 0, 0, 7); c.fill();
  // cicatriz
  if (f.scar) { c.strokeStyle = 'rgba(120,30,30,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(14, -12); c.lineTo(22, 6); c.stroke(); c.lineWidth = 1.5; [[16, -6], [18, 0], [20, 4]].forEach(([sx, sy]) => { c.beginPath(); c.moveTo(sx - 3, sy); c.lineTo(sx + 3, sy); c.stroke(); }); }
  // nariz
  c.beginPath(); c.ellipse(4, 6, 5, 4.5, 0, 0, 7); shape(c, f.skin, 2); shine(c, 2, 4, 1.8, 1.2, 0.5);

  // olhos (olham para a direita = adversário)
  const eyeH = f.dead ? 8 : f.hurt ? 2.6 : 8;
  [[-10, 0], [13, 0]].forEach(([ex], idx) => {
    if (f.dead) { c.strokeStyle = OL; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - 6, -6); c.lineTo(ex + 6, 6); c.moveTo(ex + 6, -6); c.lineTo(ex - 6, 6); c.stroke(); return; }
    if (f.patch && idx === 0) return;
    c.beginPath(); c.ellipse(ex, 0, 8.5, eyeH, 0, 0, 7); shape(c, '#fff', 2.5);
    if (!f.hurt) {
      c.fillStyle = '#2b2a35'; c.beginPath(); c.arc(ex + 3, 0.5, 4.8, 0, 7); c.fill();
      c.fillStyle = f.iris; c.beginPath(); c.arc(ex + 3, 0.5, 3.2, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 4.6, -1.6, 1.6, 0, 7); c.fill();
    } else { c.strokeStyle = OL; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ex - 6, -4); c.lineTo(ex + 5, 0); c.lineTo(ex - 6, 4); c.stroke(); }
  });
  // sobrancelhas
  c.strokeStyle = f.browC; c.lineCap = 'round'; c.lineWidth = 5.5;
  const angry = f.attacking || f.hurt;
  c.beginPath(); if (!f.dead) {
    if (angry) { c.moveTo(-22, -13); c.lineTo(-5, -5); c.moveTo(5, -5); c.lineTo(25, -14); }
    else { c.moveTo(-21, -12); c.lineTo(-4, -9); c.moveTo(5, -9); c.lineTo(24, -13); }
  } c.stroke();
  if (f.patch) { c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(-27, -12); c.lineTo(27, 4); c.stroke(); c.beginPath(); c.ellipse(-10, 1, 10, 9, 0.2, 0, 7); shape(c, '#2a2a2a', 2.5); }

  // barba/bigode antes da boca
  if (f.beard) { c.beginPath(); c.moveTo(-26, 8); c.quadraticCurveTo(-28, 34, 0, 44); c.quadraticCurveTo(28, 34, 26, 8); c.quadraticCurveTo(14, 20, 0, 17); c.quadraticCurveTo(-14, 20, -26, 8); c.closePath(); shape(c, f.hairC); shine(c, -12, 26, 5, 8, 0.2); }
  // boca
  if (f.dead) { c.fillStyle = '#7a1f2a'; c.beginPath(); c.ellipse(2, 20, 7, 4, 0, 0, 7); shape(c, '#7a1f2a', 2); c.beginPath(); c.ellipse(5, 25, 4, 6, 0, 0, 7); shape(c, '#e0707f', 2); }
  else if (f.attacking) { // grito
    c.beginPath(); c.moveTo(-9, 15); c.quadraticCurveTo(2, 14, 14, 13); c.quadraticCurveTo(14, 32, 2, 32); c.quadraticCurveTo(-9, 30, -9, 15); c.closePath(); shape(c, '#5a1420', 2.5);
    c.fillStyle = '#fff'; c.fillRect(-7, 15, 20, 5); c.fillStyle = '#e0707f'; c.beginPath(); c.ellipse(3, 29, 7, 3.5, 0, 0, 7); c.fill();
  } else if (f.hurt) {
    c.beginPath(); c.moveTo(-10, 24); for (let i = 0; i <= 5; i++) c.lineTo(-10 + i * 4.5, 24 + (i % 2 ? -3 : 3)); c.lineTo(12, 30); c.lineTo(-10, 30); c.closePath(); shape(c, '#5a1420', 2); c.fillStyle = '#fff'; c.fillRect(-8, 24, 18, 3);
  } else { // sorriso de canto
    c.strokeStyle = OL; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, 20); c.quadraticCurveTo(4, 29, 16, 14); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(8, 23); c.lineTo(13, 19); c.lineTo(15, 16); c.lineTo(10, 25); c.closePath(); c.fill();
  }
  if (f.mustache) { c.beginPath(); c.moveTo(2, 12); c.quadraticCurveTo(-14, 6, -20, 18); c.quadraticCurveTo(-8, 16, 2, 15); c.quadraticCurveTo(14, 16, 24, 18); c.quadraticCurveTo(18, 6, 2, 12); shape(c, f.hairC, 2.5); }

  hairFront(c, f);
  // acessórios
  if (f.accIdx === 1) { c.fillStyle = f.accent; rr(c, -29, -22, 58, 11, 4); shape(c, f.accent, 2.5); c.beginPath(); c.moveTo(-28, -17); c.lineTo(-48, -6 + Math.sin(performance.now() / 200) * 3); c.lineTo(-44, -22); c.closePath(); shape(c, f.accent, 2.5); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-22, -20, 12, 3); }
  if (f.accIdx === 2) { // óculos de aviador
    c.beginPath(); c.ellipse(-10, 1, 11, 9, 0, 0, 7); shape(c, '#1f1f26', 2.5); c.beginPath(); c.ellipse(13, 1, 11, 9, 0, 0, 7); shape(c, '#1f1f26', 2.5);
    c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(1, 0); c.lineTo(2, 0); c.stroke();
    c.fillStyle = 'rgba(130,200,255,.55)'; c.beginPath(); c.ellipse(-13, -2, 5, 3, -0.5, 0, 7); c.ellipse(10, -2, 5, 3, -0.5, 0, 7); c.fill();
  }
  if (f.helmet) {
    c.beginPath(); c.moveTo(-30, -2); c.bezierCurveTo(-34, -46, 34, -46, 30, -2); c.lineTo(-30, -2); c.closePath(); shape(c, '#aab4bc');
    cel(c, () => { c.beginPath(); c.moveTo(-30, -2); c.bezierCurveTo(-34, -46, 34, -46, 30, -2); c.closePath(); }, 6, 0.28); shine(c, -14, -26, 12, 4, 0.5);
    rr(c, -31, -12, 62, 9, 3); shape(c, '#7e8a94', 2.5); c.fillStyle = '#e6c25a'; [-20, 0, 20].forEach((rx) => { c.beginPath(); c.arc(rx, -7.5, 2, 0, 7); c.fill(); });
    c.beginPath(); c.moveTo(-4, -12); c.lineTo(-4, 6); c.lineTo(4, 6); c.lineTo(4, -12); c.closePath(); shape(c, '#8c97a1', 2.5); // protetor de nariz
    [-1, 1].forEach((sd) => { c.beginPath(); c.moveTo(sd * 27, -14); c.bezierCurveTo(sd * 52, -14, sd * 56, -42, sd * 46, -62); c.bezierCurveTo(sd * 42, -40, sd * 30, -32, sd * 22, -30); c.closePath(); shape(c, '#f2e9d0'); c.strokeStyle = 'rgba(120,100,60,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(sd * 36, -22); c.lineTo(sd * 43, -34); c.stroke(); });
  }
  c.restore();
}

// ---------- Braços ----------
function drawArm(c, f, sx, sy, hx, hy, opts = {}) {
  const r = ik(sx, sy, hx, hy, 34, 32), E = r.e, Hn = r.h;
  limb(c, [[sx, sy], E, Hn], 17, f.skin);
  if (opts.sleeve) { const k = opts.sleeveFrac ?? 0.6, mx = lerp(sx, E[0], k), my = lerp(sy, E[1], k); limb(c, [[sx, sy], [mx, my]], 20, opts.sleeve); if (opts.long) limb(c, [E, [lerp(E[0], Hn[0], 0.55), lerp(E[1], Hn[1], 0.55)]], 18, opts.long); }
  if (opts.wrap) { const wx = lerp(E[0], Hn[0], 0.62), wy = lerp(E[1], Hn[1], 0.62); limb(c, [[wx, wy], [lerp(E[0], Hn[0], 0.92), lerp(E[1], Hn[1], 0.92)]], 18, opts.wrap); }
  shine(c, lerp(sx, E[0], 0.5) - 3, lerp(sy, E[1], 0.5) - 3, 3, 6, 0.28, 0.6);
  return Hn;
}
function drawHand(c, f, hx, hy, fist) {
  c.beginPath(); c.arc(hx, hy, fist ? 12.5 : 11, 0, 7); shape(c, f.skin, 3); cel(c, () => { c.beginPath(); c.arc(hx, hy, 11, 0, 7); }, hx + 2, 0.22);
  c.strokeStyle = 'rgba(60,25,5,.55)'; c.lineWidth = 1.8; c.lineCap = 'round';
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(hx + 1, hy + i * 4); c.lineTo(hx + 9, hy + i * 4); c.stroke(); }
}

// ---------- Corpo por roupa ----------
function torsoPath(c) { c.beginPath(); c.moveTo(-24, -136); c.quadraticCurveTo(0, -143, 24, -136); c.lineTo(38, -120); c.quadraticCurveTo(42, -94, 27, -62); c.lineTo(-27, -62); c.quadraticCurveTo(-42, -94, -38, -120); c.closePath(); }
function drawTorso(c, f) {
  const o = f.outfit, { cloth, clothD, clothL, accent } = f;
  torsoPath(c);
  if (o === 1) { shape(c, '#98a3ac'); } else if (o === 2 || o === 4) { shape(c, f.skin); } else if (o === 3) { shape(c, cloth); } else { shape(c, cloth); }
  cel(c, () => torsoPath(c), 12, o === 1 ? 0.3 : 0.22);
  if (o === 0) { // camiseta com listra e emblema
    c.save(); torsoPath(c); c.clip(); c.fillStyle = accent; c.fillRect(-60, -110, 120, 10); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-60, -110, 120, 3); c.restore();
    c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, -139); c.quadraticCurveTo(0, -122, 14, -139); c.stroke();
    c.beginPath(); c.arc(-14, -84, 8, 0, 7); shape(c, clothL, 2.5); c.fillStyle = clothD; c.font = '700 11px sans-serif'; c.textAlign = 'center'; c.fillText('★', -14, -80);
    shine(c, -24, -126, 5, 10, 0.25);
  }
  if (o === 1) { // armadura de placas
    c.strokeStyle = 'rgba(40,50,60,.6)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -140); c.lineTo(0, -66); c.moveTo(-34, -112); c.quadraticCurveTo(0, -100, 36, -112); c.moveTo(-31, -88); c.quadraticCurveTo(0, -78, 33, -88); c.stroke();
    shine(c, -20, -122, 5, 12, 0.5, 0.2);
    c.fillStyle = '#e6c25a'; [[-24, -122], [24, -122], [-22, -76], [22, -76]].forEach(([rx, ry]) => { c.beginPath(); c.arc(rx, ry, 2.8, 0, 7); c.fill(); c.lineWidth = 1.5; c.strokeStyle = OL; c.stroke(); });
    c.beginPath(); c.moveTo(-3, -100); c.lineTo(-10, -92); c.lineTo(-3, -84); c.lineTo(4, -92); c.closePath(); shape(c, accent, 2); // emblema
  }
  if (o === 2) { // peitoral e abdômen + colete
    c.strokeStyle = 'rgba(70,30,10,.5)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, -128); c.lineTo(0, -66); c.moveTo(-22, -104); c.quadraticCurveTo(-10, -96, 0, -104); c.moveTo(22, -104); c.quadraticCurveTo(10, -96, 0, -104);
    [-92, -80].forEach((ay) => { c.moveTo(-10, ay); c.lineTo(10, ay); }); c.stroke();
    c.beginPath(); c.moveTo(-24, -136); c.lineTo(-6, -138); c.lineTo(-12, -62); c.lineTo(-27, -62); c.quadraticCurveTo(-42, -94, -38, -120); c.closePath(); shape(c, cloth);
    c.beginPath(); c.moveTo(24, -136); c.lineTo(6, -138); c.lineTo(12, -62); c.lineTo(27, -62); c.quadraticCurveTo(42, -94, 38, -120); c.closePath(); shape(c, cloth);
    cel(c, () => { c.beginPath(); c.moveTo(24, -136); c.lineTo(6, -138); c.lineTo(12, -62); c.lineTo(27, -62); c.quadraticCurveTo(42, -94, 38, -120); c.closePath(); }, 0, 0.25);
    c.fillStyle = '#e6c25a'; [-110, -90, -72].forEach((sy) => { c.beginPath(); c.arc(-19, sy, 2.5, 0, 7); c.fill(); c.beginPath(); c.arc(19, sy, 2.5, 0, 7); c.fill(); });
  }
  if (o === 3) { // gola em V e faixa
    c.beginPath(); c.moveTo(-14, -140); c.lineTo(0, -112); c.lineTo(14, -140); c.closePath(); shape(c, f.skin, 2.5);
    c.strokeStyle = clothD; c.lineWidth = 3; c.beginPath(); c.moveTo(-30, -130); c.lineTo(-14, -140); c.moveTo(30, -130); c.lineTo(14, -140); c.stroke();
    c.beginPath(); c.moveTo(-34, -82); c.lineTo(8, -90); c.lineTo(34, -70); c.lineTo(-30, -66); c.closePath(); shape(c, accent, 2.5);
  }
  if (o === 4) { // gladiador: tiras de couro em X
    c.strokeStyle = 'rgba(70,30,10,.45)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, -128); c.lineTo(0, -66); c.moveTo(-22, -108); c.quadraticCurveTo(-10, -100, 0, -108); c.moveTo(22, -108); c.quadraticCurveTo(10, -100, 0, -108); c.stroke();
    limb(c, [[-30, -132], [26, -68]], 9, '#7a4a25'); limb(c, [[30, -132], [-26, -68]], 9, '#8d5a2e');
    c.fillStyle = '#d8b24a'; [[0, -100], [-14, -116], [14, -116], [-14, -84], [14, -84]].forEach(([sx, sy]) => { c.beginPath(); c.arc(sx, sy, 3.2, 0, 7); c.fill(); c.lineWidth = 1.5; c.strokeStyle = OL; c.stroke(); });
  }
  // cinto
  if (o !== 3) { rr(c, -29, -70, 58, 13, 4); shape(c, o === 1 ? '#4a3a2a' : '#5b3a1e', 3); c.fillStyle = '#e6c25a'; rr(c, -7, -72, 14, 16, 3); shape(c, '#e6c25a', 2.5); }
}
function drawBottom(c, f) { // saia/tassets sobre as pernas (no referencial do corpo)
  const o = f.outfit;
  if (o === 3) { // saia da túnica
    c.beginPath(); c.moveTo(-30, -66); c.lineTo(30, -66); c.lineTo(42, -26); for (let i = 0; i < 6; i++) c.lineTo(42 - (i + 0.5) * 14, -26 + (i % 2 ? -7 : 5)); c.lineTo(-42, -26); c.closePath(); shape(c, f.cloth);
    cel(c, () => { c.beginPath(); c.moveTo(-30, -66); c.lineTo(30, -66); c.lineTo(42, -26); c.lineTo(-42, -26); c.closePath(); }, 8, 0.2);
    c.strokeStyle = f.clothD; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-8, -64); c.lineTo(-14, -30); c.moveTo(10, -64); c.lineTo(16, -30); c.stroke();
  } else if (o === 4) { // tiras de couro (kilt)
    for (let i = 0; i < 5; i++) { const kx = -26 + i * 13; rr(c, kx, -62, 13, 34 - Math.abs(i - 2) * 2, 5); shape(c, i % 2 ? '#8d5a2e' : '#7a4a25', 2.5); c.fillStyle = '#d8b24a'; c.beginPath(); c.arc(kx + 6.5, -54, 2.2, 0, 7); c.fill(); }
  } else if (o === 1) { // tassets
    [[-27, '#98a3ac'], [-9, '#aab4bc'], [9, '#98a3ac']].forEach(([tx, col]) => { c.beginPath(); c.moveTo(tx, -60); c.lineTo(tx + 18, -60); c.lineTo(tx + 16, -34); c.lineTo(tx + 2, -30); c.closePath(); shape(c, col, 2.5); });
  }
}

// ---------- Lutador completo ----------
// b: bruto (hue, skin, hair, hairHue, outfit, accessory, weapons). p: progresso do ataque 0..1.
// dir: 1 olha para a direita, -1 para a esquerda. flash: reação de dor 0..1. sc: escala.
function drawFighter(c, x, y, hue, dir, p, b, dead, flash, sc = 1) {
  b = b || {};
  const now = performance.now();
  const outfit = (b.outfit ?? 0) % OUTFITS.length, acc = b.accessory ?? 0, hairH = b.hairHue ?? 30;
  const attacking = p > 0 && !dead, hurt = (flash || 0) > 0.2 && !dead, w = b.weapons && b.weapons[0];
  const f = {
    outfit, accIdx: acc, hair: b.hair ?? 1, hairHue: hairH, dead: !!dead, hurt, attacking, lean: 0,
    skin: b.skin != null ? SKIN_TONES[b.skin] : hsl((hue % 40) + 15, 60, 72),
    cloth: hsl(hue, 62, 48), clothD: hsl(hue, 62, 30), clothL: hsl(hue, 68, 66), accent: hsl(hue + 150, 75, 55),
    hairC: hsl(hairH, 55, 30), hairL: hsl(hairH, 60, 48), browC: hsl(hairH, 50, 22), iris: hsl(hue + 60, 70, 45),
    helmet: acc === 3, patch: acc === 4, beard: acc === 5, mustache: (b.seed || 0) % 5 === 0 && acc !== 5, scar: (b.seed || 0) % 3 === 0,
    headTilt: 0,
  };
  const pants = outfit === 0 ? hsl(hue + 200, 35, 30) : outfit === 1 ? '#3b3f48' : outfit === 2 ? '#5b4630' : outfit === 3 ? f.skin : f.skin;
  const bootC = outfit === 1 ? '#5a636d' : '#3b2616';

  // --- pose (referencial do tronco, olhando para +x) ---
  const idleH = w ? [60, -100] : [54, -104], windH = w ? [20, -178] : [26, -118], strikeH = w ? [98, -112] : [114, -126];
  const idleW = w ? -1.05 : 0, windW = -2.3, strikeW = 0.12;
  let H = idleH, W = idleW, lean = 0, phase = 'idle', t = 0;
  if (attacking) {
    if (p < 0.3) { t = smooth(p / 0.3); H = [lerp(idleH[0], windH[0], t), lerp(idleH[1], windH[1], t)]; W = lerp(idleW, windW, t); lean = -0.15 * t; phase = 'wind'; }
    else if (p < 0.65) { t = smooth((p - 0.3) / 0.35); H = [lerp(windH[0], strikeH[0], t), lerp(windH[1], strikeH[1], t)]; W = lerp(windW, strikeW, t); lean = lerp(-0.15, 0.22, t); phase = 'strike'; }
    else { t = smooth((p - 0.65) / 0.35); H = [lerp(strikeH[0], idleH[0], t), lerp(strikeH[1], idleH[1], t)]; W = lerp(strikeW, idleW, t); lean = lerp(0.22, 0, t); phase = 'recover'; }
  } else { const bob = Math.sin(now / 380 + (b.seed || 0)) * 2.2; H = [idleH[0], idleH[1] + bob]; }
  if (hurt) { lean = -0.22 * flash; f.headTilt = -0.2 * flash; }
  f.lean = lean;
  const breath = dead ? 0 : Math.sin(now / 380 + (b.seed || 0)) * 0.012;

  c.save(); c.translate(x, y); c.scale(dir * sc, sc * (1 + breath));
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 3, 46, 9, 0, 0, 7); c.fill(); // sombra
  if (dead) { c.translate(78, 0); c.rotate(-Math.PI / 2.1); c.translate(0, 18); }

  // --- pernas e botas ---
  const stepF = phase === 'strike' ? 16 * t : phase === 'recover' ? 16 * (1 - t) : 0, stepB = phase === 'wind' ? -8 * t : 0;
  [[-14, -26 + stepB, true], [14, 28 + stepF, false]].forEach(([hx, fx, back]) => {
    limb(c, [[hx, -66], [lerp(hx, fx, 0.55), -36], [fx, -20]], 25, pants);
    if (outfit === 4 || outfit === 3) shine(c, hx - 4, -50, 3, 9, 0.25, 0.1);
    c.beginPath(); c.moveTo(fx - 13, -36); c.lineTo(fx + 13, -36); c.lineTo(fx + 15, -18); c.quadraticCurveTo(fx + 38, -17, fx + 38, 0); c.lineTo(fx - 15, 0); c.closePath(); shape(c, bootC, 3);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(fx - 11, -34, 22, 4); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(fx - 15, -4, 53, 4);
    if (outfit === 1) { c.beginPath(); c.moveTo(fx - 13, -46); c.lineTo(fx + 13, -46); c.lineTo(fx + 12, -30); c.lineTo(fx - 12, -30); c.closePath(); shape(c, '#aab4bc', 2.5); }
  });

  // --- tronco (com inclinação) ---
  c.save(); c.translate(0, -64); c.rotate(lean); c.translate(0, 64);
  hairBack(c, f);
  // braço de trás (guarda)
  const backH = attacking ? [-58 + (phase === 'wind' ? -8 : 0), -104] : [-50, -100 + Math.sin(now / 380 + 1) * 1.5];
  const sleeveC = outfit === 0 ? f.cloth : outfit === 3 ? f.cloth : outfit === 1 ? '#98a3ac' : null;
  const armOpts = { sleeve: sleeveC, sleeveFrac: outfit === 1 || outfit === 3 ? 1 : 0.55, long: outfit === 1 ? '#8a959e' : outfit === 3 ? f.cloth : null, wrap: outfit === 2 || outfit === 4 ? '#e8dfc4' : null };
  const bh = drawArm(c, f, -34, -124, backH[0], backH[1], armOpts); drawHand(c, f, bh[0], bh[1], true);
  drawTorso(c, f); drawBottom(c, f);
  if (outfit === 1) { [[-36, '#aab4bc'], [36, '#aab4bc']].forEach(([px]) => { c.beginPath(); c.ellipse(px, -126, 19, 15, px < 0 ? -0.3 : 0.3, 0, 7); shape(c, '#aab4bc', 3); shine(c, px - 5, -131, 7, 3, 0.55); c.fillStyle = '#e6c25a'; c.beginPath(); c.arc(px, -126, 2.5, 0, 7); c.fill(); }); }
  if (outfit === 4) { c.beginPath(); c.ellipse(38, -128, 17, 13, 0.3, 0, 7); shape(c, '#8d5a2e', 3); shine(c, 33, -133, 6, 3, 0.4); c.fillStyle = '#d8b24a'; [-6, 0, 6].forEach((sx) => { c.beginPath(); c.arc(38 + sx, -128 + Math.abs(sx) * 0.3, 2.2, 0, 7); c.fill(); }); }
  // pescoço + cabeça
  rr(c, -9, -146, 18, 18, 5); shape(c, f.skin, 2.5);
  drawHead(c, f);
  // braço da frente + arma
  if (attacking && phase === 'strike' && t > 0.1 && t < 0.95) { // rastro do golpe
    c.save(); c.translate(34, -124); c.lineCap = 'round';
    if (w) { const a1 = W, a0 = a1 - 1.5; [[16, 0.18], [10, 0.4], [4, 0.7]].forEach(([lw, al]) => { c.strokeStyle = `rgba(255,255,255,${al})`; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, 104, a0, a1); c.stroke(); }); }
    else { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5; [-14, 0, 14].forEach((oy) => { c.beginPath(); c.moveTo(-10, -2 + oy); c.lineTo(52, -2 + oy); c.stroke(); }); }
    c.restore();
  }
  const fh = drawArm(c, f, 34, -124, H[0], H[1], armOpts);
  if (w) { c.save(); c.translate(fh[0], fh[1]); c.rotate(W); c.scale(1.1, 1.1); drawWeapon(c, w); c.restore(); }
  drawHand(c, f, fh[0], fh[1], !w);
  c.restore(); // fim do tronco
  c.restore();
}

// Ícones de arma (canvas[data-w]) dentro de um container
function paintWeaponIcons(root) {
  root.querySelectorAll('canvas[data-w]').forEach((cv) => {
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    c.save(); c.translate(10, 64); c.rotate(-0.45); c.scale(0.72, 0.72); drawWeapon(c, cv.dataset.w); c.restore();
  });
}
