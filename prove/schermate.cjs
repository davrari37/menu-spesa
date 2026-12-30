// Percorso completo in un browser vero. Uso: node prove/schermate.cjs [cartella per le immagini]
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let version = '1.1', down = false;
const server = http.createServer((q, a) => {
  if (down) return q.socket.destroy();
  let f = new URL(q.url, 'http://x').pathname.replace(/^\/menu-spesa\//, '') || 'index.html';
  try {
    let b = fs.readFileSync(path.join(ROOT, f));
    if (f === 'sw.js') b = String(b).replace(/VERSION = '[^']+'/, `VERSION = '${version}'`);
    a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }).end(b);
  } catch { a.writeHead(404).end(); }
});
(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/menu-spesa/`, browser = await chromium.launch(), errors = [];
  let shots = 0, checks = 0;
  const watch = p => { p.setDefaultTimeout(5000); p.on('pageerror', e => errors.push(String(e))); p.on('console', m => m.type() === 'error' && !down && errors.push(m.text())); };
  const has = async (p, t) => { await p.getByText(t).first().waitFor(); checks++; };
  const tap = async (p, name, o = {}) => {
    const t = p.locator('#toast span'); // si toglie l'avviso, come farebbe una persona
    if (name !== 'Annulla' && await t.count()) await t.click({ timeout: 1000 }).catch(() => {});
    await p.getByRole(o.role || 'button', { name, exact: o.exact ?? true }).first().click();
  };
  const shot = async (p, n) => {
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 0, `${n}: la pagina esce di ${over} px`); checks++;
    if (OUT) await p.screenshot({ path: path.join(OUT, `${String(++shots).padStart(2, '0')}-${n}.png`) });
  };
  const data = p => p.evaluate(() => JSON.parse(localStorage.getItem('menu-spesa')));
  const DAY = '2026-12-30T10:00:00';
  try {
    // 1. Percorso principale, su un iPhone
    const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
    const p = await ctx.newPage(); watch(p); await p.clock.setFixedTime(new Date(DAY)); await p.goto(url);
    await has(p, 'aggiungi l\'app alla schermata Home'); await shot(p, 'inizio');
    await tap(p, 'Ricette'); await tap(p, 'Nuova ricetta');
    await p.getByLabel('Nome').fill('Pulled <b>pork</b>');
    await p.getByLabel('Porzioni').fill('3');
    await p.getByLabel('Ingredienti, uno per riga').pressSequentially('1 kg maiale\npaprika q.b.');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'f-ingredients'); checks++;
    await has(p, 'Letti così');
    // La bozza resta anche se l'app si chiude
    await p.reload(); await has(p, 'Ho ripreso'); await tap(p, 'Pranzo'); await tap(p, 'Cena'); await shot(p, 'modifica');
    await tap(p, 'Salva'); await has(p, 'Pulled <b>pork</b>');
    await tap(p, 'Importa');
    await p.getByLabel('Testo incollato').fill(fs.readFileSync(path.join(__dirname, 'ricette-prova.txt'), 'utf8'));
    await shot(p, 'importa'); await tap(p, 'Aggiungi 5 ricette'); await has(p, '5 ricette aggiunte'); await shot(p, 'ricette');
    await tap(p, 'Importa'); await p.getByLabel('Testo incollato').fill('Torta\nIngredienti\n200 g farina\nPreparazione\nInforna.');
    await tap(p, 'Controlla e salva'); assert.equal(await p.getByLabel('Nome').inputValue(), 'Torta'); checks++; await tap(p, 'Salva');
    await tap(p, 'Menù');
    await tap(p, 'Aggiungi a Pranzo, Mercoledì'); await p.getByLabel('Cerca').fill('pulled'); await tap(p, /^Pulled <b>/);
    await has(p, 'Aggiunto al menù'); await tap(p, /^Pulled .*ne avanzano 2/s); await has(p, 'Ne avanzano 2'); await shot(p, 'piatto'); await tap(p, 'Indietro');
    await tap(p, 'Aggiungi a Cena, Giovedì'); await shot(p, 'avanzi'); await tap(p, /^Avanzi: Pulled/);
    await tap(p, 'Aggiungi a Cena, Venerdì'); await tap(p, /^Pasta al pomodoro/); await tap(p, /^Pasta al pomodoro/); await tap(p, 'Solo 1 porzione');
    await has(p, '80 g'); await tap(p, 'Dettaglio e correzioni'); await tap(p, /^Intruglio/);
    await p.getByLabel('Calorie (kcal)').fill('100'); await tap(p, 'Salva'); await has(p, 'Intruglio');
    await p.goBack(); await tap(p, 'Aggiungi a Cena, Sabato'); await tap(p, /^Pollo o tofu/); await has(p, /con petto di pollo/); await tap(p, /^Pollo o tofu/); await tap(p, 'Tofu'); await tap(p, 'Indietro');
    await has(p, /con tofu/); await tap(p, 'Primo turno'); await tap(p, 'Salva come menù tipo del primo turno'); await shot(p, 'menu');
    await tap(p, 'Vedi calendario'); await shot(p, 'calendario'); await tap(p, 'Mese successivo'); await has(p, 'Gennaio 2027'); await tap(p, 'Mese precedente'); await tap(p, 'Vedi settimana');
    // La lista riparte da questa settimana
    while (!await p.locator('header').getByText('Questa settimana').count()) await tap(p, 'Settimana successiva');
    await tap(p, 'Spesa'); await has(p, '1 confezione da 500 g'); await shot(p, 'spesa');
    await tap(p, 'Ce li ho tutti');
    await tap(p, 'Quantità e formati: Pasta'); await p.getByLabel('Per esempio 1 kg').fill('boh'); await tap(p, 'Salva'); await has(p, 'Scrivi una quantità');
    await shot(p, 'formati'); await p.getByLabel('Per esempio 1 kg').fill('1 kg'); await p.keyboard.press('Enter'); await has(p, 'Preso: 1 kg');
    await p.getByLabel('Per esempio detersivo piatti').fill('candeggina'); assert.equal(await p.locator('#extraDep').inputValue(), 'Casa e igiene'); checks++; await p.keyboard.press('Enter');
    await p.getByRole('checkbox', { name: /^Maiale/ }).check(); await shot(p, 'carrello');
    await tap(p, 'Metti in dispensa quello che ho preso');
    await tap(p, 'Dispensa'); await has(p, '1 kg'); await p.getByLabel('Cosa hai in casa').fill('300 g riso'); await p.keyboard.press('Enter'); await shot(p, 'dispensa');
    await tap(p, 'Riso 300 g'); await p.getByLabel('Quantità in casa').fill('2 kg'); await tap(p, 'Salva'); await has(p, '2 kg');
    await tap(p, 'Consumabili'); await shot(p, 'consumabili'); await tap(p, 'Spezie'); await shot(p, 'spezie'); await tap(p, 'paprika: Sta finendo'); await tap(p, 'Annulla');
    await tap(p, 'paprika: Finito'); await tap(p, 'Consumabili'); await tap(p, /^Olio/); await tap(p, '2 mesi'); await shot(p, 'consumabile'); await tap(p, 'L\'ho comprato oggi');
    await tap(p, 'Spesa'); await has(p, 'Paprika');
    await tap(p, 'Menù'); const box = p.getByRole('checkbox', { name: /^Cucinato: Pulled/ });
    await box.check(); await has(p, 'Cucinato: tolto dalla dispensa'); await box.uncheck(); await has(p, 'Rimesso in dispensa'); assert.equal((await data(p)).pantry.find(s => s.name === 'maiale').qty, 1000); checks++;
    await box.check(); await has(p, 'cucinato ✓'); await shot(p, 'casella-cucinato'); await p.waitForTimeout(50);
    let d = await data(p);
    assert.equal(d.pantry.find(s => s.name === 'maiale'), undefined); assert.equal(d.pantry.find(s => s.name === 'pasta').qty, 1000); checks += 2;
    await tap(p, 'Togli Pasta al pomodoro da Cena, Venerdì'); await tap(p, 'Annulla'); assert.deepEqual(await data(p), d); checks++;
    // Copia e ripristino
    await tap(p, 'Ricette'); await tap(p, 'Copia');
    const [file] = await Promise.all([p.waitForEvent('download'), tap(p, 'Salva una copia')]); const saved = await file.path();
    await shot(p, 'copia'); await tap(p, 'Indietro'); await tap(p, /^Torta/); await tap(p, 'Elimina'); assert.equal((await data(p)).recipes.length, 6);
    await tap(p, 'Copia'); await p.locator('#file').setInputFiles(saved); await tap(p, 'Ripristina'); await p.waitForTimeout(100); assert.deepEqual(await data(p), d); checks += 2;
    await p.locator('#file').setInputFiles(path.join(ROOT, 'package.json')); await has(p, 'Questo file non è una copia');

    // Novità della 1.1
    await tap(p, 'Indietro'); await tap(p, 'Dolci'); await has(p, 'Nessuna ricetta in «Dolci»'); await tap(p, 'Tutte');
    await tap(p, /^Torta/); await tap(p, 'Modifica'); await tap(p, 'Dolci'); await tap(p, 'Salva'); await tap(p, 'Aggiungi alla spesa'); await has(p, 'Nella spesa di questa settimana'); await shot(p, 'ricetta');
    await tap(p, 'Condividi'); const msg = await p.evaluate(() => navigator.clipboard.readText()); assert.match(msg, /# Torta\nPasti: Dolci/); checks++;
    await tap(p, 'Indietro'); await tap(p, 'Dolci'); await has(p, 'Torta'); assert.equal(await p.getByText('Frittata').count(), 0); checks++; await shot(p, 'dolci'); await tap(p, 'Tutte');
    await tap(p, 'Condividi'); await p.getByRole('checkbox', { name: 'Torta' }).check(); await p.getByRole('checkbox', { name: 'Frittata' }).check(); await shot(p, 'condividi'); await tap(p, 'Condividi 2 ricette'); await tap(p, 'Indietro');
    await tap(p, 'Importa'); await tap(p, 'Incolla'); await has(p, 'già nel ricettario'); await tap(p, 'Indietro');
    await tap(p, 'Cosa cucino?'); await has(p, 'Quello che ti avanza'); await shot(p, 'idee'); await tap(p, 'Indietro');
    await tap(p, 'Spesa'); await has(p, 'Farina'); await p.getByText('Ricette fuori dal menù').scrollIntoViewIfNeeded(); await shot(p, 'fuori-menu');
    await tap(p, 'Aggiungi una ricetta'); await tap(p, 'Con quello che ho'); await has(p, /Hai: /); await tap(p, 'Indietro');
    await tap(p, 'Menù'); await tap(p, 'Menù salvati'); await p.getByLabel(/^Nome/).fill('Ufficio'); await p.keyboard.press('Enter'); await has(p, 'Menù salvato'); await shot(p, 'menu-salvati'); await tap(p, 'Indietro');
    await tap(p, 'Settimana successiva'); await tap(p, 'Usa un menù salvato'); await tap(p, /^Ufficio/); await shot(p, 'menu-salvato'); await tap(p, /^Usa per/); await has(p, 'Menù inserito');
    d = await data(p); assert.ok(d.weeks['2027-01-04'].dishes['4-2'] && !d.weeks['2027-01-04'].dishes.x); checks++;
    await tap(p, 'Impostazioni'); await tap(p, 'Nascondi'); await tap(p, 'Blu notte'); await tap(p, 'Scuro'); await shot(p, 'impostazioni');
    await p.reload(); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('header')).backgroundColor), 'rgb(24, 34, 64)'); checks++;
    await tap(p, 'Indietro'); assert.equal(await p.getByRole('button', { name: 'Primo turno' }).count(), 0); checks++; await shot(p, 'notte');
    // Preferite
    await tap(p, 'Ricette'); await tap(p, /^Torta/); await tap(p, 'Preferita'); await tap(p, 'Indietro'); await tap(p, '★ Preferite'); await has(p, '★');
    assert.equal(await p.locator('ul .item').count(), 1); checks++; await shot(p, 'preferite'); await tap(p, 'Tutte');
    // Una cena con gli amici
    await tap(p, 'Menù'); await tap(p, 'Impostazioni'); await tap(p, 'Vino rosso'); await tap(p, 'Chiaro'); await tap(p, 'Indietro');
    await tap(p, 'Cene'); await tap(p, 'Nuova cena');
    for (const [c, l] of [['Antipasti', ['Frittata']], ['Primi', ['Pasta al pomodoro']], ['Secondi', ['Pulled pork di prova', 'Pollo o tofu']], ['Dolci', ['Torta']]]) {
      await tap(p, 'Aggiungi a ' + c); for (const n of l) await p.getByRole('checkbox', { name: n }).check();
      if (c === 'Antipasti') { await p.getByLabel(/^Cerca/).fill('Olive e taralli'); await tap(p, /^Aggiungi solo/); await has(p, /Scelti: Frittata, Olive/); await shot(p, 'cena-scegli'); }
      await tap(p, 'Fatto');
    }
    await tap(p, 'Più persone'); await tap(p, 'Più persone'); await tap(p, 'Assaggi');
    await p.getByLabel('Nome').fill('Cena di Capodanno'); await p.getByLabel('Data').fill('2026-12-31'); await p.getByLabel(/^Messaggio/).fill('Vi aspetto alle 20:30!'); await p.getByLabel(/^Messaggio/).blur();
    await has(p, 'Giovedì 31 dicembre, 8 persone'); await p.evaluate(() => scrollTo(0, 0)); await shot(p, 'cena');
    d = await data(p); assert.equal(d.dinners[0].dishes.length, 6); assert.equal(d.dinners[0].scale, .5); checks += 2;
    await tap(p, /^Pollo o tofu/); await tap(p, 'Tofu'); await tap(p, 'Meno persone'); await p.getByLabel('Nome nel menù').fill('Tofu croccante'); await p.getByLabel('Nome nel menù').blur(); await has(p, 'Per tutti e 8'); await shot(p, 'cena-piatto'); await tap(p, 'Indietro'); await has(p, /per 7 · con tofu/);
    await tap(p, 'Lista della spesa'); await has(p, 'Controlla di avere'); await p.getByLabel(/^Per esempio vino/).fill('Prosecco'); await p.keyboard.press('Enter'); await has(p, 'Prosecco'); await p.evaluate(() => scrollTo(0, 0)); await shot(p, 'cena-spesa');
    const week = JSON.stringify((await data(p)).weeks); await p.locator('main input[type=checkbox]').first().check(); d = await data(p);
    assert.equal(JSON.stringify(d.weeks), week); assert.equal(Object.keys(d.dinners[0].ticked).length + d.dinners[0].extras.filter(e => e.done).length, 1); assert.equal(d.dinners[0].extras.length, 1); checks += 3;
    await tap(p, 'Indietro'); await tap(p, 'Manda il menù'); await shot(p, 'cena-invito');
    if (OUT) fs.writeFileSync(path.join(OUT, 'cartolina.png'), Buffer.from((await p.locator('img.card').getAttribute('src')).split(',')[1], 'base64'));
    await tap(p, 'Scuro'); if (OUT) fs.writeFileSync(path.join(OUT, 'cartolina-scura.png'), Buffer.from((await p.locator('img.card').getAttribute('src')).split(',')[1], 'base64'));
    await tap(p, 'Manda come testo'); const menu = await p.evaluate(() => navigator.clipboard.readText());
    assert.equal(menu, '🍽️ *Cena di Capodanno*\nGiovedì 31 dicembre\n\n*Antipasti*\n• Frittata\n• Olive e taralli\n\n*Primi*\n• Pasta al pomodoro\n\n*Secondi*\n• Pulled pork di prova\n• Tofu croccante\n\n*Dolci*\n• Torta\n\n_Vi aspetto alle 20:30!_'); checks++;
    const got = p.waitForEvent('download'); await tap(p, 'Manda l\'immagine'); assert.equal((await got).suggestedFilename(), 'menu-cena.png'); checks++;
    await tap(p, 'Indietro'); await tap(p, 'Indietro'); await tap(p, 'Indietro'); await tap(p, 'Spesa'); await p.getByText('Spesa per «Cena di Capodanno»').scrollIntoViewIfNeeded(); await shot(p, 'spesa-con-cena');
    await tap(p, /^Spesa per «Cena/); await tap(p, 'Indietro'); await tap(p, 'Menù'); await tap(p, 'Cene'); await tap(p, /^Cena di Cap/); await tap(p, 'Cena fatta'); await has(p, 'Già fatte'); await shot(p, 'cene');

    // Novità della 1.3: cantina e cocktail
    await tap(p, 'Indietro'); await tap(p, 'Dispensa'); await tap(p, 'Cantina'); await has(p, 'La cantina è vuota'); await p.getByLabel('Cosa hai in cantina').fill('2 gin'); await has(p, 'gin: 2 bottiglie'); await p.keyboard.press('Enter');
    for (const x of ['campari', '500 ml vermouth rosso', 'Genziana del nonno']) { await p.getByLabel('Cosa hai in cantina').fill(x); await p.keyboard.press('Enter'); }
    await has(p, '500 ml'); await shot(p, 'cantina'); await tap(p, 'Quali cocktail posso fare?'); await tap(p, 'Aggiungi 10 cocktail classici'); await has(p, 'Con quello che hai'); await shot(p, 'cocktail');
    await tap(p, /^Negroni/); await tap(p, 'Lo preparo adesso'); await tap(p, 'Più porzioni'); await has(p, 'Ti manca'); await shot(p, 'cucino-adesso'); await tap(p, 'Metti nella lista quello che manca'); await has(p, '1 cosa aggiunta alla lista');
    await tap(p, 'Preparato: togli dalla dispensa'); await has(p, 'Tolto dalla dispensa'); await tap(p, 'Indietro'); await tap(p, 'Indietro'); await has(p, '1 bottiglia + 640 ml');
    await tap(p, /^Genziana/); await tap(p, 'Sposta fra le scorte'); await tap(p, 'Scorte'); await has(p, 'Genziana del nonno'); assert.equal(await p.getByText('Campari').count(), 0); checks++;
    await tap(p, 'Ricette'); await tap(p, 'Cocktail'); await has(p, 'Spritz'); await shot(p, 'categoria-cocktail'); await tap(p, 'Tutte');
    // Spesa finita in un tocco
    await tap(p, 'Spesa'); await p.getByText('Spesa finita?').scrollIntoViewIfNeeded(); await shot(p, 'spesa-finita');
    await tap(p, 'Ho preso tutto: metti in dispensa'); await has(p, 'Preso tutto'); d = await data(p); assert.equal(d.extras.length, 0); assert.ok(d.pantry.some(s => s.name === 'arance')); checks += 2;
    await tap(p, 'Annulla'); assert.ok((await data(p)).extras.length > 0); checks++;
    await ctx.close();

    // 1b. Chi la usa come lista della spesa
    const c4 = await browser.newContext({ ...devices['iPhone SE'], locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block' });
    const q = await c4.newPage(); watch(q); await q.clock.setFixedTime(new Date(DAY)); await q.goto(url);
    await tap(q, 'Uso la lista'); await has(q, 'La lista è vuota'); await shot(q, 'lista-vuota');
    await q.getByLabel(/^Cosa ti serve/).fill('latte, 1,5 kg patate, detersivo piatti, prosecco'); await tap(q, 'Aggiungi 4 cose'); await has(q, '1,5 kg patate'); await shot(q, 'lista-piena');
    await q.getByRole('checkbox', { name: /patate/ }).check(); await q.getByRole('checkbox', { name: /Detersivo/ }).check(); await q.getByRole('checkbox', { name: /Prosecco/ }).check();
    await tap(q, 'Metti in dispensa quello che ho preso'); d = await data(q); assert.deepEqual(d.extras.map(e => e.text), ['latte']); assert.deepEqual(d.pantry.map(s => [s.name, s.qty, s.unit]), [['patate', 1500, 'g'], ['prosecco', 1, '']]); checks += 2;
    await has(q, 'Compri spesso'); await shot(q, 'compri-spesso'); await tap(q, '+ Detersivo piatti'); await has(q, 'Casa e igiene'); await q.reload(); await has(q, 'Lista della spesa');
    await tap(q, 'Dispensa'); await tap(q, 'Cantina'); await has(q, '1 bottiglia'); await shot(q, 'lista-cantina');
    await tap(q, 'Spesa'); await tap(q, 'Impostazioni'); await shot(q, 'lista-impostazioni'); await tap(q, 'Menù della settimana'); await tap(q, 'Indietro'); await c4.close();

    // 2. Una copia fatta con l'app Android, tema scuro, schermo piccolo
    const c2 = await browser.newContext({ ...devices['iPhone SE'], colorScheme: 'dark', locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block' });
    const p2 = await c2.newPage(); watch(p2); await p2.clock.setFixedTime(new Date(DAY)); await p2.goto(url);
    const android = JSON.stringify({ ...JSON.parse(fs.readFileSync(path.join(__dirname, 'riferimento-android.json'))).dati, version: 1 });
    await p2.evaluate(x => localStorage.setItem('menu-spesa', x), android); await p2.reload(); await has(p2, 'Pulled pork di prova'); await shot(p2, 'scuro-menu');
    assert.equal(await p2.evaluate(() => localStorage.getItem('menu-spesa-prima-di-aggiornare')), android); checks++;
    for (const [t, n] of [['Spesa', 'scuro-spesa'], ['Dispensa', 'scuro-dispensa'], ['Ricette', 'scuro-ricette']]) { await tap(p2, t); await shot(p2, n); }
    // Dati illeggibili o più recenti: mai sovrascritti
    for (const raw of ['{rotto', '{"version":99,"recipes":[]}']) {
      await p2.evaluate(x => localStorage.setItem('menu-spesa', x), raw); await p2.goto(url); await p2.reload(); await has(p2, 'Salva il file dei dati');
      assert.equal(await p2.evaluate(() => localStorage.getItem('menu-spesa')), raw); checks++;
    }
    await c2.close();

    // 3. Senza rete, e aggiornamento che conserva i dati
    const c3 = await browser.newContext({ locale: 'it-IT' }), p3 = await c3.newPage(); watch(p3); await p3.goto(url);
    await p3.evaluate(() => navigator.serviceWorker.ready); await p3.waitForFunction(() => navigator.serviceWorker.controller);
    await tap(p3, 'Ricette'); await tap(p3, 'Nuova ricetta'); await p3.getByLabel('Nome').fill('Zuppa'); await tap(p3, 'Salva'); await has(p3, 'Zuppa');
    down = true; await p3.reload(); await has(p3, 'Zuppa'); down = false;
    version = 'prova'; await p3.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update()); await has(p3, 'C\'è una versione nuova');
    assert.ok((await p3.evaluate(() => caches.keys())).includes('menu-spesa-1.1'));
    await Promise.all([p3.waitForEvent('load'), tap(p3, 'Aggiorna')]); await has(p3, 'Zuppa');
    await p3.waitForFunction(async () => (await caches.keys()).join() === 'menu-spesa-prova'); checks += 2;
    assert.deepEqual(errors, []);
    console.log(`Tutto a posto: ${checks} controlli superati`);
  } catch (e) { console.error('NON RIUSCITO', e, errors); process.exitCode = 1; for (const c of browser.contexts()) for (const q of c.pages()) if (OUT) await q.screenshot({ path: path.join(OUT, 'errore.png') }).catch(() => {}); }
  await browser.close(); server.closeAllConnections(); server.close();
})();
