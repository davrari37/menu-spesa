// Confronta la logica web con i risultati prodotti dall'app Android sugli stessi dati.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/logica.js';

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
}]));
// L'ordine della lista non conta; i numeri possono differire solo per l'arrotondamento.
const vicini = (a, b, dove) => {
  if (typeof a === 'number' && typeof b === 'number') return assert.ok(Math.abs(a - b) < .0021, `${dove}: ${a} / ${b}`);
  if (a && b && typeof a === 'object') { assert.deepEqual(Object.keys(a), Object.keys(b), dove); for (const k in a) vicini(a[k], b[k], `${dove}.${k}`); return; }
  assert.equal(a, b, dove);
};
// Android non riconosce alcune parole con l'accento all'inizio o alla fine: qui reparto e calorie sono migliori e non si confrontano.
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
    vicini(senzaStime({ reparto: L.dep(d, i.name), kcal: L.guessFood(i.name)?.kcal ?? null, consumabile: L.isStaple(d, i.name), testo: L.quantity(i.qty, i.unit, true), formati: p ? [...p.sizes, p.unit] : null }, i.name),
      senzaStime({ reparto: r.reparto, kcal: r.kcal, consumabile: r.consumabile, testo: r.testo, formati: r.formati }, i.name), r.riga);
  }
});

test('spesa, avanzi e nutrienti come su Android', () => {
  vicini(ordina(esito(L.readData(rif.dati))), ordina(rif.esito), 'esito');
});

test('acquisti in dispensa e piatti cucinati come su Android', () => {
  const d = L.readData(rif.presi);
  L.storeBought(d, W, DAY, W);
  L.cook(d, W, '0-0', 0); L.cook(d, W, '1-1', 0); L.cook(d, W, '3-0', 0);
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
