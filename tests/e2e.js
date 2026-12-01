// Teste de ponta a ponta no navegador (requer `playwright` instalado). Execute: node tests/e2e.js
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.error('Instale o playwright para rodar este teste (npm i -D playwright).'); process.exit(2); }
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
let fails = 0;
const check = (name, ok, extra = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`); if (!ok) fails++; };

(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 960, height: 1100 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('dialog', (d) => d.accept());
  await page.goto(URL);

  console.log('Criação e personalização');
  await page.fill('#nm', 'ab'); await page.press('#nm', 'Enter');
  check('nome curto é recusado', /pelo menos 3/.test(await page.textContent('#err')));
  await page.fill('#nm', 'Char1'); await page.press('#nm', 'Enter');
  check('Enter cria o bruto', (await page.textContent('h2')).includes('Char1'));
  await page.click('.tabs [data-go=custom]'); await page.fill('#c-name', 'Heroi2'); await page.selectOption('#c-outfit', '4'); await page.click('#c-save');
  check('personalização salva', (await page.evaluate(() => cur().name + cur().outfit)) === 'Heroi24');

  console.log('Regras (admin)');
  await page.click('.tabs [data-go=admin]'); await page.fill('input[name=fightsPerDay]', '2.5'); await page.click('#r-save');
  check('rejeita decimal em regra inteira', /inválido/.test(await page.textContent('#r-msg')));
  await page.fill('input[name=fightsPerDay]', '3'); await page.click('#r-save');
  check('salva regra válida', (await page.evaluate(() => RULES.fightsPerDay)) === 3);
  await page.evaluate(() => { cur().fightsLeft = 3; save(); });

  console.log('Importação segura');
  const evil = { state: { brutes: [{ id: 'x', name: '<img src=x onerror=window.__pwn=1>', weapons: ['x" onload="window.__pwn=2', 'constructor', 'sword'], hue: 'abc', fightsLeft: 1 }], current: 'x' }, rules: { fightsPerDay: 'lixo' } };
  await page.setInputFiles('#imp', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(evil)) });
  await page.waitForTimeout(300); await page.click('.tabs [data-go=cell]'); await page.waitForTimeout(300);
  check('importação inválida não quebra nem executa script', (await page.evaluate(() => window.__pwn)) === undefined && (await page.locator('.entry, .tile').count()) >= 0);
  check('armas inválidas descartadas', (await page.evaluate(() => JSON.stringify(cur().weapons))) === '["sword"]');
  await page.evaluate(() => { localStorage.clear(); location.reload(); }); await page.waitForTimeout(300);
  await page.fill('#nm', 'Lutador'); await page.press('#nm', 'Enter');
  await page.evaluate(() => { const b = cur(); b.weapons = ['sword', 'axe']; b.hpStat = 60; save(); });

  console.log('Luta manual');
  await page.click('.tabs [data-go=arena]');
  check('modo manual é o padrão', (await page.textContent('.seg.on')) === 'Manual');
  await page.click('.foe button'); await page.waitForSelector('#actions:not([hidden]) .act', { timeout: 15000 });
  check('luta fica pendente até o fim', (await page.evaluate(() => !!cur().pending)));
  let turns = 0; const keys = ['2', '3', '1', '4', '1', '5'];
  while (turns < 80 && !(await page.locator('#cont').count())) {
    if (await page.locator('#actions:not([hidden]) .act:not([disabled])').count()) { await page.keyboard.press(keys[turns % keys.length]); turns++; }
    await page.waitForTimeout(150);
  }
  await page.waitForSelector('#cont', { timeout: 30000 });
  check('luta termina e resolve o pendente', (await page.evaluate(() => cur().pending)) === null);
  check('histórico registra modo manual', /manual/.test(await page.evaluate(() => cur().log[0].text)));
  await page.click('#cont'); await page.waitForTimeout(200);
  if (await page.locator('.choice').count()) { await page.locator('.choice').first().click(); await page.click('.tabs [data-go=arena]'); }

  console.log('Abandono de luta manual');
  const before = await page.evaluate(() => ({ l: cur().losses, f: cur().fightsLeft }));
  await page.click('.foe button'); await page.waitForSelector('#actions:not([hidden]) .act', { timeout: 15000 });
  await page.click('.tabs [data-go=cell]'); await page.waitForTimeout(200);
  const after = await page.evaluate(() => ({ l: cur().losses, f: cur().fightsLeft, p: cur().pending }));
  check('sair no meio conta derrota e gasta a luta', after.l === before.l + 1 && after.f === before.f - 1 && after.p === null);

  console.log('Luta automática');
  await page.click('.tabs [data-go=arena]'); await page.click('[data-mode=auto]'); await page.click('.foe button');
  await page.waitForSelector('#cont', { timeout: 40000 });
  check('automática termina com veredito', /Vitória|Derrota/.test(await page.textContent('.verdict')));
  await page.click('#cont');

  console.log('Ranking e erros');
  await page.click('.tabs [data-go=ranking]'); check('ranking lista rivais e o seu bruto', (await page.locator('table.rank tbody tr').count()) === 21);
  check('sem erros de JavaScript', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? `\n${fails} FALHA(S)` : '\nTudo certo.'); process.exit(fails ? 1 : 0);
})();
