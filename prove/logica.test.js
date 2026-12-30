// Confronta la logica web con i risultati prodotti dall'app Android sugli stessi dati.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/logica.js';
import { THEMES, NEUTRAL, INK } from '../js/temi.js';

const rif = JSON.parse(readFileSync(new URL('riferimento-android.json', import.meta.url)));
const W = '2026-12-28', V = '2027-01-04', DAY = '2026-12-30';
const n = x => x === null || x === undefined ? null : Math.round(x * 1000) / 1000 + 0;
const sorted = a => [...a].sort();
const esito = d => Object.fromEntries([W, V].map(k => [k, {
  spesa: L.shopping(d, k, W).map(i => [i.key, n(i.qty), n(i.buy), i.home || '', i.covered, i.done, L.packText(i.packs, i.unit)]),
  giorni: L.DAYS.map((_, g) => { const t = L.dayNutrients(d, k, g); return [n(t.kcal), n(t.protein), n(t.carbs), n(t.fat), sorted(t.missing).join(','), sorted(t.assumed).join(',')]; }),
  controlla: L.toCheck(d, k, DAY).map(s => s.name),
  avanzi: L.leftoversFor(d, k, '6-2').map(b => `${b.recipe} ${b.date} ${b.meal} ${b.left}`),
  orfani: sorted(L.leftovers(d, k).orphans),
  residui: L.residues(d, k).map(r => [r.name, n(r.qty), r.unit, r.buy]),
  idee: L.suggest(d, k).map(o => [o.recipe.name, n(o.score), L.ideaNote(o)]),
}]));
// L'ordine della lista non conta; i numeri possono differire solo per l'arrotondamento.
const vicini = (a, b, dove) => {
  if (typeof a === 'number' && typeof b === 'number') return assert.ok(Math.abs(a - b) < .0021, `${dove}: ${a} / ${b}`);
  if (a && b && typeof a === 'object') { assert.deepEqual(Object.keys(a), Object.keys(b), dove); for (const k in a) vicini(a[k], b[k], `${dove}.${k}`); return; }
  assert.equal(a, b, dove);
};
// Le prove Android girano su Java, che a differenza del telefono non riconosce le parole con l'accento all'inizio o alla fine: non si confrontano.
const ACCENTATE = ['bustina di tè', 'tè', 'tè verde', 'àglio'];
const senzaStime = (o, nome) => ACCENTATE.includes(nome) ? { ...o, reparto: null, kcal: null } : o;
const ordina = e => { for (const w of Object.values(e)) { w.spesa.sort((a, b) => a[0] < b[0] ? -1 : 1); w.controlla.sort(); w.avanzi.sort(); } return e; };

test('ingredienti, reparti, calorie e formati come su Android', () => {
  assert.ok(rif.righe.length > 80);
  for (const r of rif.righe) {
    const a = L.parseLines(r.riga), d = L.emptyData(), i = a[0]?.[0];
    vicini(a.map(x => x.map(y => [y.name, n(y.qty), y.unit])), r.letta, r.riga);
    if (!i) continue;
    const p = L.packs(d, i.name);
    vicini(senzaStime({ reparto: L.dep(d, i.name), kcal: L.guessFood(i.name)?.kcal ?? null, consumabile: L.isStaple(d, i.name), testo: L.quantity(i.qty, i.unit, true), famiglia: L.family(i.name), spezia: L.isSpice(d, i.name), giorni: L.stapleDays(i.name), formati: p ? [...p.sizes, p.unit] : null }, i.name),
      senzaStime({ reparto: r.reparto, kcal: r.kcal, consumabile: r.consumabile, testo: r.testo, famiglia: r.famiglia, spezia: r.spezia, giorni: r.giorni, formati: r.formati }, i.name), r.riga);
  }
});

test('spesa, avanzi e nutrienti come su Android', () => {
  vicini(ordina(esito(L.readData(rif.dati))), ordina(rif.esito), 'esito');
});

test('acquisti in dispensa e piatti cucinati come su Android', () => {
  const d = L.readData(rif.presi);
  L.storeBought(d, W, DAY, W);
  L.cook(d, W, '0-0', 0); L.cook(d, W, '1-1', 0); L.cook(d, W, '3-0', 0); L.cook(d, W, L.OUT, 0); L.useMenu(d, V, d.menus[0].dishes);
  const s = l => [...l].sort((a, b) => (a[0] + a[2] < b[0] + b[2] ? -1 : 1));
  vicini(s(d.pantry.map(x => [x.name, n(x.qty), x.unit])), s(rif.dispensa), 'dispensa');
  vicini(ordina(esito(d)), ordina(rif.dopo), 'dopo');
  L.uncook(d, W, '0-0', 0);
  assert.equal(L.dishes(d, W, '0-0')[0].cooked, false);
});

test('le ricette scritte si rileggono uguali', () => {
  const a = L.parseRecipes(readFileSync(new URL('ricette-prova.txt', import.meta.url), 'utf8'));
  const senza = l => l.map(({ id, ...r }) => r);
  assert.equal(a.length, 5);
  assert.equal(L.shareText(a, 'https://davrari37.github.io/menu-spesa/'), rif.messaggio);
  assert.deepEqual(senza(L.parseRecipes(L.writeRecipes(a))), senza(a));
});

test('i dati di una versione più recente non si aprono, quelli vecchi si aggiornano', () => {
  assert.throws(() => L.readData({ version: L.SCHEMA + 1, recipes: [] }));
  assert.throws(() => L.readData({ altro: 1 }));
  const d = L.settle(L.readData({ version: 1, recipes: [{ id: 'a', name: 'A', portions: 3 }], pantry: [{ name: 'sale' }], weeks: { [W]: { dishes: { '0-0': [{ recipe: 'a' }] } } } }), DAY);
  assert.equal(L.dishes(d, W, '0-0')[0].whole, true);
  assert.equal(d.pantry.length, 0);
  assert.equal(L.staple(d, 'sale').state, 0);
});

test('idee con quello che avanza', () => {
  const R = (id, ingredients, portions = 1) => ({ id, name: id, portions, ingredients });
  const d = L.settle(L.readData({ version: 3, pantry: [{ name: 'guanciale', qty: 150, unit: 'g' }, { name: 'uova', qty: 3, unit: '' }, { name: 'riso', qty: 200, unit: 'g' }, { name: 'ceci' }], recipes: [
    R('Amatriciana', '100 g pasta\n50 g pancetta\n200 g passata\nsale q.b.'), R('Frittata', '4 uova\npepe q.b.'), R('Risotto', '200 g riso\n1 cipolla'), R('Arrosto', '1 kg vitello'), R('Farinata', '300 g farina di ceci'), R('Solo sale', 'sale q.b.'),
  ], weeks: { [W]: { dishes: { '0-0': [{ recipe: 'Risotto' }] } }, [V]: { dishes: { '1-1': [{ recipe: 'Amatriciana' }] } } } }), DAY);
  // Il riso è tutto impegnato dal menù; pasta e passata si comprano la settimana dopo.
  assert.deepEqual(L.residues(d, W).map(s => s.name), ['guanciale', 'uova', 'ceci']);
  const l = L.suggest(d, W);
  assert.deepEqual(l.map(o => o.recipe.name), ['Frittata', 'Amatriciana']);
  assert.deepEqual([l[0].some, l[1].swap, l[1].miss], [['uova'], [{ name: 'pancetta', with: 'guanciale' }], ['pasta', 'passata']]);
  // Nella settimana in cui si compra, l'avanzo delle confezioni conta.
  assert.deepEqual(L.residues(d, V).filter(s => s.buy).map(s => [s.name, s.qty]), [['pasta', 400], ['passata', 500]]);
  assert.equal(L.suggest(d, V)[0].recipe.name, 'Amatriciana');
});

test('ricette fuori dal menù, menù salvati e dolci', () => {
  const d = L.settle(L.readData({ version: 2, recipes: [{ id: 't', name: 'Torta', meals: [3], portions: 8, ingredients: '300 g farina\n3 uova' }, { id: 'p', name: 'Pane', portions: 2, ingredients: '1 kg pane' }] }), DAY);
  assert.equal(d.version, L.SCHEMA);
  L.addDish(d, W, L.OUT, { recipe: 't', portions: 8 }); L.addDish(d, W, '0-1', { recipe: 'p', cooked: true });
  assert.deepEqual(L.shopping(d, W, W).map(i => [i.name, i.qty]), [['farina', 300], ['uova', 3]]);
  assert.equal(L.dayNutrients(d, W, 0).kcal > 0, true);
  L.saveMenu(d, 'Ufficio', W);
  assert.deepEqual(Object.keys(d.menus[0].dishes), ['0-1']); assert.equal(d.menus[0].dishes['0-1'][0].cooked, false);
  L.addDish(d, V, L.OUT, { recipe: 't' }); L.addDish(d, V, '3-1', { text: 'Pizza' }); L.useMenu(d, V, d.menus[0].dishes);
  assert.deepEqual(Object.keys(d.weeks[V].dishes).sort(), ['0-1', 'x']);
  L.cook(d, W, L.OUT, 0); assert.equal(L.shopping(d, W, W).length, 0);
  L.deleteRecipe(d, 'p'); assert.deepEqual(d.menus[0].dishes, {});
  const [t] = L.parseRecipes(L.shareText([d.recipes[0]], 'https://esempio.it/'));
  assert.deepEqual([t.name, t.meals, t.portions, t.ingredients], ['Torta', [3], 8, '300 g farina\n3 uova']);
  assert.deepEqual(L.parseRecipes('# Crostata\nPasti: Dolce\nIngredienti:\n1 uovo')[0].meals, [3]);
});

test('i colori si leggono bene in tutti i temi', () => {
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const k = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  for (const [id, t] of Object.entries(THEMES)) for (const m of ['light', 'dark']) {
    const c = t[m], n = NEUTRAL[m];
    for (const [a, b] of [['#ffffff', c.top], [c.accent, c.top], [INK, c.accent], [c.on, c.act], [c.act, n.bg], [c.act, n.box], [n.soft, n.bg], [n.soft, n.box]]) assert.ok(k(a, b) >= 4.5, `${id} ${m}: ${a} su ${b} = ${k(a, b).toFixed(2)}`);
  }
});

test('cene con più portate e spesa separata', () => {
  const R = (id, ingredients, portions = 4) => ({ id, name: id, portions, ingredients });
  const d = L.settle(L.readData({ version: 3, pantry: [{ name: 'pasta', qty: 700, unit: 'g' }, { name: 'uova', qty: 2, unit: '' }, { name: 'pepe' }], recipes: [
    R('Carbonara', '400 g pasta\n4 uova\npepe q.b.'), R('Torta', '300 g farina\n4 uova', 8), R('Scelta', '400 g pollo oppure 400 g tofu'),
  ], weeks: { [W]: { dishes: { '0-0': [{ recipe: 'Carbonara', whole: true, portions: 4 }] } } } }), DAY);
  d.dinners.push(L.newDinner({ id: 'c', name: ' Festa ', guests: 8, scale: .5, date: '2026-12-31', dishes: [{ course: 4, recipe: 'Torta' }, { course: 1, recipe: 'Carbonara' }, { course: 2, recipe: 'Scelta', portions: 4, choices: ['tofu'], label: 'Tofu fritto' }, { course: 0, text: 'Olive' }] }));
  const buy = () => Object.fromEntries(L.dinnerShopping(d, 'c', W, DAY).map(i => [i.name, [i.qty, i.covered]]));
  // Mezze porzioni per 8 = 4 intere; il menù della settimana prende prima 400 g di pasta e le uova.
  assert.deepEqual(buy(), { farina: [150, false], uova: [6, false], pasta: [100, false], tofu: [200, false] });
  assert.deepEqual(L.dinnerStaples(d, 'c'), ['pepe']);
  // La cena non tocca la spesa della settimana, ma le sue scorte non sono più "avanzate".
  assert.deepEqual(L.shopping(d, W, W).filter(i => !i.covered).map(i => [i.name, i.qty]), [['uova', 2]]);
  assert.equal(L.residues(d, W, DAY).some(s => s.name === 'pasta'), false);
  d.dinners[0].pantry = false; assert.deepEqual(buy().pasta, [400, false]); d.dinners[0].pantry = true;
  assert.deepEqual(L.dinnerMenu(d, d.dinners[0]), [['Antipasti', ['Olive']], ['Primi', ['Carbonara']], ['Secondi', ['Tofu fritto']], ['Dolci', ['Torta']]]);
  assert.match(L.dinnerText(d, d.dinners[0]), /^🍽️ \*Festa\*\nGiovedì 31 dicembre\n\n\*Antipasti\*\n• Olive/);
  // Comprata la pasta (500 g) e fatta la cena: dalla dispensa ne escono 300, ne restano 400 dal pacco.
  const pasta = L.dinnerShopping(d, 'c', W, DAY).find(i => i.name === 'pasta'); d.dinners[0].ticked[pasta.key] = pasta.buy;
  L.closeDinner(d, 'c', W, DAY);
  assert.equal(d.pantry.filter(s => s.name === 'pasta').reduce((a, s) => a + s.qty, 0), 800);
  assert.equal(d.pantry.find(s => s.name === 'uova').qty, 2);
  assert.equal(L.pendingDinners(d, DAY).length, 0);
  // Cancellando una ricetta il menù della cena resta leggibile.
  L.deleteRecipe(d, 'Carbonara'); assert.equal(L.dinnerTitle(d, d.dinners[0].dishes[1]), 'Carbonara');
});

test('le cene danno gli stessi risultati di Android', () => {
  const n = x => x === null ? null : Math.round(x * 1000) / 1000, vicini = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m);
  for (const [k, r] of rif.cene.entries()) {
    const d = L.readData(structuredClone(rif.dati)), c = d.dinners[k];
    const items = () => L.dinnerShopping(d, c.id, W, DAY).map(i => [i.key, n(i.qty), n(i.buy), i.home || '', !!i.covered, i.done]);
    vicini(items(), r.spesa, c.name); vicini(L.dinnerStaples(d, c.id), r.condimenti); assert.equal(L.dinnerText(d, c), r.testo);
    for (const i of L.dinnerShopping(d, c.id, W, DAY)) if (!i.covered) c.ticked[i.key] = i.buy ?? 0;
    vicini(items(), r.presa); L.closeDinner(d, c.id, W, DAY); vicini(d.pantry.map(s => [s.name, n(s.qty), s.unit]), r.dopo, c.name + ' dopo');
  }
});

test('le spezie stanno a parte e durano di più', () => {
  const d = L.settle(L.readData({ version: 3, recipes: [], staples: [{ name: 'origano', state: 1, next: '2027-01-10', days: 180 }, { name: 'olio', days: 30 }, { name: 'paprika', days: 60, next: '2027-01-10' }] }), DAY);
  assert.deepEqual(['origano', 'paprika', 'olio', 'sale', 'aceto', 'cumino'].map(n => L.isSpice(d, n)), [true, true, false, false, false, true]);
  assert.deepEqual(d.staples.map(s => [s.days, s.next]), [[365, '2027-07-14'], [30, null], [60, '2027-01-10']]);
  L.setSpice(d, 'olio', true, DAY); assert.equal(L.isSpice(d, 'olio'), true); assert.equal(L.staple(d, 'olio').days, 365);
  L.setSpice(d, 'olio', false, DAY); assert.equal(L.staple(d, 'olio').days, 30);
});

test('cantina, cocktail e uso come lista della spesa', () => {
  const d = L.emptyData(), add = t => L.addHome(d, L.parseIngredient(t)), have = () => Object.fromEntries(d.pantry.map(s => [s.name, L.stockText(d, s)]));
  ['2 bottiglie di gin', 'campari', '500 ml vermouth rosso', 'aceto di vino', '300 g riso'].forEach(add);
  assert.deepEqual(have(), { gin: '2 bottiglie', campari: '1 bottiglia', 'vermouth rosso': '500 ml', 'aceto di vino': "c'è", riso: '300 g' });
  assert.deepEqual(['gin', 'ginger beer', 'rum bianco', 'babà al rum', 'liquore al caffè', 'bicchieri da vino', 'lievito di birra', 'cacao amaro', 'amaro'].map(n => L.inCellar(d, n)), [true, false, true, false, true, false, false, false, true]);
  L.newCocktails(d).forEach(r => L.saveRecipe(d, r)); assert.equal(d.recipes.length, 10); assert.equal(L.newCocktails(d).length, 0);
  assert.equal(L.suggest(d, W, true)[0].recipe.name, 'Negroni'); assert.equal(L.suggest(d, W).length, 0);
  const r = d.recipes.find(x => x.name === 'Negroni');
  assert.equal(L.buyMissing(d, r, 2), 1); assert.equal(L.buyMissing(d, r, 2), 0); assert.equal(d.extras[0].text, '1 arance');
  L.cookNow(d, r, 2); assert.equal(have().gin, '1 bottiglia + 640 ml'); assert.equal(have()['vermouth rosso'], '440 ml');
  assert.deepEqual(L.splitItems('latte, 1,5 l acqua;pane\n'), ['latte', '1,5 l acqua', 'pane']);
  d.extras.push({ id: 'a', text: 'Detersivo', done: false, dep: null }, { id: 'b', text: 'olio', done: false, dep: null });
  L.takeAll(d, W, W); L.storeBought(d, W, DAY, W);
  assert.equal(d.extras.length, 0); assert.equal(have().arance, '1'); assert.equal(have().Detersivo, undefined); assert.equal(L.staple(d, 'olio').bought, DAY);
  assert.deepEqual(L.frequent(d).map(o => o.name), ['arance', 'detersivo', 'olio']);
  d.extras.push({ id: 'c', text: 'Detersivo', done: false, dep: null }); assert.equal(L.frequent(d).length, 2); L.dropExtra(d, 'c'); assert.equal(L.frequent(d).length, 2);
  assert.deepEqual(L.parseRecipes('# Spritz\nPasti: Cocktail\nIngredienti:\n60 ml aperol')[0].meals, [4]);
});
