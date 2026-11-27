// Desenho dos lutadores em canvas (arte original, sem assets externos).
// Origem = centro dos pés; y negativo = para cima. Altura total ≈ 190 unidades.
const OUTFITS = ['Camiseta', 'Armadura', 'Colete', 'Túnica'];
const ACCESSORIES = ['Nenhum', 'Faixa', 'Óculos', 'Elmo com chifres'];

const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${l}%)`;
function shade(c, x0, x1, base, light, dark) { // gradiente horizontal para dar volume
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, light); g.addColorStop(0.55, base); g.addColorStop(1, dark);
  return g;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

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

// b: bruto (hue, skin, hair, hairHue, outfit, accessory, weapons). p: 0..1 progresso do ataque.
// state: 'idle' | 'hurt' | 'dead'. dir: 1 = olha para a direita, -1 = esquerda.
function drawFighter(c, x, y, hue, dir, p, b, dead, flash, sc = 1) {
  b = b || {};
  const skin = b.skin != null ? SKIN_TONES[b.skin] : hsl((hue % 40) + 15, 60, 72);
  const skinDark = `rgba(80,40,10,.25)`;
  const outfit = b.outfit ?? 0, acc = b.accessory ?? 0, hair = b.hair ?? 1, hairC = hsl(b.hairHue ?? 30, 50, 30);
  const cloth = hsl(hue, 55, 46), clothL = hsl(hue, 55, 60), clothD = hsl(hue, 55, 30);
  const pants = hsl(hue + 200, 30, 28), boots = '#2a1c12';
  const hurt = flash > 0.2, attacking = p > 0 && !dead;
  const w = b.weapons && b.weapons[0];
  const lunge = attacking ? Math.sin(p * Math.PI) : 0;

  const breath = dead ? 0 : Math.sin(performance.now() / 380 + (b.seed || 0)) * 0.012;
  c.save(); c.translate(x, y); c.scale(dir * sc, sc * (1 + breath));
  // sombra
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 2, 38, 8, 0, 0, 7); c.fill();
  if (dead) { c.translate(78, 0); c.rotate(-Math.PI / 2.1); c.translate(0, 18); }
  const stride = attacking ? 10 * lunge : 0;

  // pernas + botas
  [[-14 - stride * 0.6, 0], [14 + stride, 1]].forEach(([lx]) => {
    c.fillStyle = shade(c, lx - 11, lx + 11, pants, hsl(hue + 200, 30, 38), hsl(hue + 200, 30, 20)); rr(c, lx - 11, -62, 22, 56, 7); c.fill();
    c.fillStyle = boots; rr(c, lx - 13, -12, 30, 14, 6); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, lx - 11, -12, 24, 4, 2); c.fill();
  });

  // braço de trás
  const backA = attacking ? -0.4 - lunge * 0.3 : 0.25;
  c.save(); c.translate(-26, -118); c.rotate(backA);
  c.fillStyle = outfit === 1 ? '#8e9aa5' : cloth; rr(c, -7, -4, 14, 30, 7); c.fill();
  c.fillStyle = skin; rr(c, -6, 22, 12, 24, 6); c.fill(); c.beginPath(); c.arc(0, 48, 8, 0, 7); c.fill(); c.restore();

  // tronco
  const tx0 = -28, tx1 = 28;
  if (outfit === 3) { // túnica com saia
    c.fillStyle = shade(c, tx0, tx1, cloth, clothL, clothD); c.beginPath(); c.moveTo(-26, -126); c.lineTo(26, -126); c.lineTo(34, -42); c.lineTo(-34, -42); c.closePath(); c.fill();
    c.fillStyle = clothD; c.fillRect(-27, -86, 54, 8); c.fillStyle = '#d4a93a'; rr(c, -6, -88, 12, 12, 2); c.fill();
    c.strokeStyle = clothD; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -126); c.lineTo(0, -88); c.stroke();
  } else if (outfit === 1) { // armadura
    c.fillStyle = shade(c, tx0, tx1, '#9aa5ae', '#d5dde3', '#5f6a73'); rr(c, tx0, -128, 56, 78, 12); c.fill();
    c.strokeStyle = '#444d55'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(0, -126); c.lineTo(0, -52); c.moveTo(-26, -96); c.lineTo(26, -96); c.stroke();
    c.fillStyle = '#e6c25a'; [[-18, -112], [18, -112], [-18, -72], [18, -72]].forEach(([rx, ry]) => { c.beginPath(); c.arc(rx, ry, 2.5, 0, 7); c.fill(); });
    c.fillStyle = shade(c, -40, -16, '#aab4bc', '#dfe6eb', '#6a757e'); c.beginPath(); c.ellipse(-30, -124, 14, 10, -0.2, 0, 7); c.fill(); c.stroke();
    c.fillStyle = shade(c, 16, 40, '#aab4bc', '#dfe6eb', '#6a757e'); c.beginPath(); c.ellipse(30, -124, 14, 10, 0.2, 0, 7); c.fill(); c.stroke();
    c.fillStyle = clothD; rr(c, tx0, -56, 56, 10, 3); c.fill();
  } else if (outfit === 2) { // colete aberto, peito à mostra
    c.fillStyle = shade(c, tx0, tx1, skin, skin, skin); rr(c, tx0, -128, 56, 78, 12); c.fill();
    c.fillStyle = skinDark; c.beginPath(); c.ellipse(-8, -104, 9, 6, 0, 0, 7); c.ellipse(9, -104, 9, 6, 0, 0, 7); c.fill();
    c.fillStyle = shade(c, tx0, -8, cloth, clothL, clothD); c.beginPath(); c.moveTo(-28, -126); c.lineTo(-8, -128); c.lineTo(-12, -52); c.lineTo(-28, -52); c.closePath(); c.fill();
    c.fillStyle = shade(c, 8, tx1, cloth, clothL, clothD); c.beginPath(); c.moveTo(28, -126); c.lineTo(8, -128); c.lineTo(12, -52); c.lineTo(28, -52); c.closePath(); c.fill();
    c.fillStyle = '#3b2a1a'; rr(c, tx0, -58, 56, 9, 3); c.fill(); c.fillStyle = '#d4a93a'; rr(c, -5, -60, 10, 12, 2); c.fill();
  } else { // camiseta
    c.fillStyle = shade(c, tx0, tx1, cloth, clothL, clothD); rr(c, tx0, -128, 56, 78, 14); c.fill();
    c.fillStyle = clothD; rr(c, tx0, -58, 56, 8, 3); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; c.beginPath(); c.arc(0, -128, 11, 0.1, Math.PI - 0.1); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(0, -96, 9, 0, 7); c.fill();
  }

  // cabeça
  c.fillStyle = skin; c.beginPath(); c.ellipse(-20, -150, 5, 8, 0, 0, 7); c.ellipse(20, -150, 5, 8, 0, 0, 7); c.fill(); // orelhas
  const hg = c.createRadialGradient(-6, -158, 4, 0, -150, 26); hg.addColorStop(0, skin); hg.addColorStop(1, skinDark.replace('.25', '.5') && skin);
  c.fillStyle = hg; c.beginPath(); c.ellipse(0, -150, 21, 24, 0, 0, 7); c.fill();
  c.fillStyle = skinDark; c.beginPath(); c.ellipse(8, -150, 13, 22, 0, -1.2, 1.2); c.fill();
  c.fillStyle = skin; c.fillRect(-7, -130, 14, 8); // pescoço

  // cabelo (atrás da testa)
  const helmet = acc === 3;
  if (!helmet && hair) {
    c.fillStyle = hairC;
    if (hair === 1) { c.beginPath(); c.ellipse(0, -160, 22, 14, 0, Math.PI, 0); c.fill(); c.fillRect(-22, -162, 6, 10); }
    else if (hair === 2) { for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 7 - 5, -166); c.lineTo(i * 7, -190 + Math.abs(i) * 4); c.lineTo(i * 7 + 5, -166); c.fill(); } c.beginPath(); c.ellipse(0, -163, 21, 9, 0, Math.PI, 0); c.fill(); }
    else { c.beginPath(); c.ellipse(0, -160, 23, 15, 0, Math.PI, 0); c.fill(); c.beginPath(); c.moveTo(-23, -160); c.quadraticCurveTo(-34, -120, -22, -104); c.lineTo(-16, -112); c.lineTo(-16, -158); c.fill(); c.beginPath(); c.moveTo(23, -160); c.quadraticCurveTo(32, -128, 24, -112); c.lineTo(16, -118); c.lineTo(16, -158); c.fill(); }
  }

  // rosto
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-8, -152, 6, hurt ? 3 : 5, 0, 0, 7); c.ellipse(10, -152, 6, hurt ? 3 : 5, 0, 0, 7); c.fill();
  c.fillStyle = '#222'; c.beginPath(); c.arc(-6, -152, 2.6, 0, 7); c.arc(12, -152, 2.6, 0, 7); c.fill();
  c.strokeStyle = hairC; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
  if (attacking || hurt) { c.moveTo(-15, -162); c.lineTo(-3, -158); c.moveTo(18, -162); c.lineTo(5, -158); } // sobrancelha brava
  else { c.moveTo(-15, -160); c.lineTo(-3, -160); c.moveTo(5, -160); c.lineTo(18, -160); }
  c.stroke();
  c.strokeStyle = skinDark.replace('.25', '.6'); c.lineWidth = 2; c.beginPath(); c.moveTo(2, -150); c.lineTo(5, -143); c.lineTo(1, -142); c.stroke(); // nariz
  c.fillStyle = '#5a1f1a';
  if (dead) { c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.moveTo(-12, -156); c.lineTo(-4, -148); c.moveTo(-4, -156); c.lineTo(-12, -148); c.moveTo(6, -156); c.lineTo(14, -148); c.moveTo(14, -156); c.lineTo(6, -148); c.stroke(); }
  if (attacking || hurt || dead) { c.beginPath(); c.ellipse(2, -134, 6, hurt || dead ? 5 : 4, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(-2, -137, 8, 2); }
  else { c.strokeStyle = '#5a1f1a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-5, -136); c.quadraticCurveTo(3, -131, 10, -136); c.stroke(); }

  // acessórios
  if (acc === 1) { c.fillStyle = hsl(hue + 120, 70, 50); c.fillRect(-22, -168, 44, 8); c.beginPath(); c.moveTo(-22, -166); c.lineTo(-36, -158); c.lineTo(-34, -170); c.closePath(); c.fill(); }
  if (acc === 2) { c.fillStyle = '#111'; rr(c, -17, -158, 18, 10, 4); c.fill(); rr(c, 3, -158, 18, 10, 4); c.fill(); c.fillRect(0, -156, 4, 3); c.fillStyle = 'rgba(120,200,255,.5)'; c.fillRect(-14, -156, 6, 3); c.fillRect(6, -156, 6, 3); }
  if (helmet) {
    c.fillStyle = shade(c, -24, 24, '#9aa5ae', '#dfe6eb', '#5f6a73'); c.beginPath(); c.ellipse(0, -158, 24, 20, 0, Math.PI, 0); c.fill(); c.fillRect(-24, -160, 48, 8);
    c.strokeStyle = '#444d55'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#efe6cf'; [-1, 1].forEach((sd) => { c.beginPath(); c.moveTo(sd * 22, -166); c.quadraticCurveTo(sd * 40, -170, sd * 38, -196); c.quadraticCurveTo(sd * 30, -176, sd * 16, -170); c.closePath(); c.fill(); c.strokeStyle = '#8a7d5e'; c.lineWidth = 1.5; c.stroke(); });
  }

  // braço de ataque + arma (na frente)
  const base = attacking ? -1.5 + p * 2.6 : -0.5; // levanta e desce
  c.save(); c.translate(28, -118); c.rotate(base * 0.55);
  c.fillStyle = outfit === 1 ? '#aab4bc' : outfit === 2 ? skin : cloth; rr(c, -7, -4, 14, 30, 7); c.fill();
  c.translate(0, 24); c.rotate(base * 0.55 - 0.6);
  c.fillStyle = skin; rr(c, -6, -2, 12, 28, 6); c.fill();
  c.translate(0, 26); c.rotate(Math.PI / 2 - base * 0.25);
  if (w) drawWeapon(c, w);
  c.fillStyle = skin; c.beginPath(); c.arc(0, 0, 8.5, 0, 7); c.fill(); c.strokeStyle = skinDark; c.lineWidth = 1.5; c.stroke();
  c.restore();
  c.restore();
}

// Ícones de arma (canvas[data-w]) dentro de um container
function paintWeaponIcons(root) {
  root.querySelectorAll('canvas[data-w]').forEach((cv) => {
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    c.save(); c.translate(10, 64); c.rotate(-0.45); c.scale(0.72, 0.72); drawWeapon(c, cv.dataset.w); c.restore();
  });
}
