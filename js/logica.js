// Regole dell'app: le stesse della versione Android, con lo stesso formato dei dati.
// Le funzioni che ricevono `d` lavorano sui dati e, dove indicato, li modificano.
import { FOODS, DEPS, GUESS, PACKS, STAPLES, UNITS, SAME, FAMILIES, NOT_SWAP, NOT_SPICE, COCKTAILS } from './tabelle.js';

export const SCHEMA = 5;
export const MEALS = ['Colazione', 'Pranzo', 'Cena'];
/** Categorie delle ricette: i pasti del menù, più i dolci e i cocktail. */
export const KINDS = [...MEALS, 'Dolci', 'Cocktail'];
export const SWEET = 3, DRINK = 4;
/** Reparto delle cose che stanno in cantina invece che fra le scorte. */
export const CELLAR = 'Vini e liquori';
/** Pasto speciale: ricette da comprare e cucinare fuori dal menù. */
export const OUT = 'x';
/** Portate di una cena. */
export const COURSES = ['Antipasti', 'Primi', 'Secondi', 'Contorni', 'Dolci', 'Da bere'];
export const SCALES = [[1, 'Intere'], [.75, 'Un po\' ridotte'], [.5, 'Assaggi']];
export const DAYS = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
export const SHIFTS = ['Nessun turno', 'Primo turno', 'Secondo turno'];
export const STATES = ["Ce n'è", 'Sta finendo', 'Finito'];
const EPS = 1e-6;

// ---- Date: sempre come testo "2026-12-28", per non dipendere dal fuso orario ----

const iso = t => new Date(t).toISOString().slice(0, 10);
const utc = k => { const [y, m, g] = k.split('-').map(Number); return Date.UTC(y, m - 1, g); };
export const addDays = (k, n) => iso(utc(k) + n * 864e5);
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const weekday = k => (new Date(utc(k)).getUTCDay() + 6) % 7;
export const today = () => { const t = new Date(); return iso(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())); };
export const monday = (offset = 0, day = today()) => addDays(day, offset * 7 - weekday(day));
export const showDate = (k, o) => new Date(utc(k)).toLocaleDateString('it-IT', { ...o, timeZone: 'UTC' });

// ---- Dati ----

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
export const emptyData = () => ({ version: SCHEMA, recipes: [], weeks: {}, templates: {}, extras: [], deps: {}, pantry: [], foods: {}, staples: [], counted: [], packs: {}, menus: [], dinners: [], often: [] });

const list = x => Array.isArray(x) ? x : [];
const map = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const values = (o, f) => Object.fromEntries(Object.entries(map(o)).map(([k, v]) => [k, f(v)]));
export const newDish = o => ({ recipe: null, text: null, portions: 1, whole: false, leftover: false, choices: [], cooked: false, used: [], ...o });
export const newRecipe = o => ({ id: newId(), name: '', meals: [], minutes: null, portions: 1, ingredients: '', steps: '', whole: null, favorite: false, ...o });
const newStaple = o => ({ state: 0, bought: null, next: null, days: o.spice ? 365 : stapleDays(o.name), cart: false, spice: null, ...o });
/** Una cena con più portate e la sua lista della spesa. `portions` null vuol dire una porzione per ogni persona. */
export const newDinner = o => ({ id: newId(), name: 'Cena con amici', date: null, note: '', guests: 6, scale: 1, pantry: true, done: false, ticked: {}, ...o,
  extras: list(o.extras).map(e => ({ id: newId(), done: false, dep: null, ...e })), dishes: list(o.dishes).map(newDinnerDish) });
export const newDinnerDish = o => ({ course: 0, recipe: null, text: null, label: null, portions: null, choices: [], ...o });
const slots = o => values(o, l => list(l).map(newDish));

/** Completa i campi mancanti. Lancia un errore se non sono dati di questa app. */
export function readData(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.recipes)) throw new Error('dati non riconosciuti');
  if ((x.version || 1) > SCHEMA) throw new Error('versione più recente');
  return {
    ...emptyData(), ...x, version: x.version || 1,
    recipes: x.recipes.map(newRecipe),
    weeks: values(x.weeks, w => ({ shift: w.shift || 0, dishes: slots(w.dishes), ticked: { ...map(w.ticked) } })),
    templates: values(x.templates, slots),
    extras: list(x.extras).map(e => ({ id: newId(), done: false, dep: null, ...e })),
    deps: { ...map(x.deps) }, foods: { ...map(x.foods) }, packs: { ...map(x.packs) },
    pantry: list(x.pantry).map(s => ({ qty: null, unit: '', ...s })),
    menus: list(x.menus).map(m => ({ id: newId(), name: '', ...m, dishes: slots(m.dishes) })),
    dinners: list(x.dinners).map(newDinner),
    staples: list(x.staples).map(newStaple), counted: list(x.counted), often: list(x.often).filter(o => o?.name).map(o => ({ text: o.name, dep: null, times: 1, last: '', ...o })),
  };
}

/** Porta i dati alla versione attuale e sistema i condimenti scritti fra le scorte. Modifica `d`. */
export function settle(d, day = today()) {
  if (d.version < 2) {
    const up = o => Object.values(o).flat().forEach(x => { if (x.recipe && !x.cooked) x.whole = true; });
    Object.values(d.templates).forEach(up);
    for (const [k, w] of Object.entries(d.weeks)) if (k >= monday(0, day)) up(w.dishes);
  }
  // Le spezie ora si controllano dopo un anno invece che dopo sei mesi.
  if (d.version < 4) d.staples.filter(s => s.days === 180 && isSpice(d, s.name)).forEach(s => { s.days = 365; if (s.next) s.next = addDays(s.next, 185); });
  d.version = SCHEMA;
  const names = [...new Set(d.pantry.map(s => s.name).filter(n => isStaple(d, n)))];
  d.pantry = d.pantry.filter(s => !names.includes(s.name));
  names.forEach(n => setStaple(d, n, 0, day));
  // In cantina si conta a bottiglie.
  if (d.pantry.some(s => s.unit === 'ml' && s.qty !== null && inCellar(d, s.name))) { const l = d.pantry; d.pantry = []; l.forEach(s => addStock(d, s)); }
  return d;
}

export const recipe = (d, id) => id ? d.recipes.find(r => r.id === id) : undefined;
const NO_WEEK = Object.freeze({ shift: 0, dishes: Object.freeze({}), ticked: Object.freeze({}) });
export const week = (d, k) => d.weeks[k] || NO_WEEK;
/** La settimana da modificare: la crea se manca. */
export const editWeek = (d, k) => d.weeks[k] ||= { shift: 0, dishes: {}, ticked: {} };
export const dishes = (d, k, slot) => week(d, k).dishes[slot] || [];
export const allDishes = (d, k) => Object.values(week(d, k).dishes).flat();
export function addDish(d, k, slot, dish) { (editWeek(d, k).dishes[slot] ||= []).push(newDish(dish)); }
export function removeDish(d, k, slot, i) {
  const o = editWeek(d, k).dishes;
  o[slot]?.splice(i, 1);
  if (!o[slot]?.length) delete o[slot];
}
/** I piatti copiati in un'altra settimana ripartono da cucinare. */
export const fresh = o => values(o, l => l.map(x => ({ ...x, choices: [...x.choices], cooked: false, used: [] })));

/** Solo i pasti della settimana, senza le ricette fuori dal menù. */
export const planned = o => Object.fromEntries(Object.entries(o).filter(([k]) => k !== OUT));
/** Mette un menù in una settimana al posto di quello che c'è. Modifica `d`. */
export function useMenu(d, k, o) {
  const w = editWeek(d, k), out = w.dishes[OUT];
  w.dishes = { ...fresh(planned(o)), ...(out && { [OUT]: out }) };
}
/** Salva i pasti di una settimana fra i menù preferiti. Modifica `d`. */
export const saveMenu = (d, name, k) => { d.menus.push({ id: newId(), name, dishes: fresh(planned(week(d, k).dishes)) }); };

export function saveRecipe(d, r) {
  const i = d.recipes.findIndex(x => x.id === r.id);
  if (i < 0) d.recipes.push(r); else d.recipes[i] = r;
}
export function deleteRecipe(d, id) {
  // Nelle cene resta il nome del piatto, così i menù passati si leggono ancora.
  const name = recipe(d, id)?.name;
  d.dinners.flatMap(c => c.dishes).filter(x => x.recipe === id).forEach(x => { x.recipe = null; x.text = name; });
  const clean = o => { for (const k in o) { o[k] = o[k].filter(x => x.recipe !== id); if (!o[k].length) delete o[k]; } };
  d.recipes = d.recipes.filter(r => r.id !== id);
  Object.values(d.weeks).forEach(w => clean(w.dishes));
  Object.values(d.templates).forEach(clean);
  d.menus.forEach(m => clean(m.dishes));
}

// ---- Nomi ----

export const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const compile = rows => rows.map(([e, ...rest]) => [new RegExp(e), rest]);
const RE_FOODS = compile(FOODS), RE_PACKS = compile(PACKS), RE_GUESS = GUESS.map(([n, e]) => [new RegExp(e), n]), RE_STAPLES = new RegExp(STAPLES);
export const guessDep = n => RE_GUESS.find(([re]) => re.test(fold(n)))?.[1] || 'Altro';
export const dep = (d, n) => DEPS.includes(d.deps[n.toLowerCase()]) ? d.deps[n.toLowerCase()] : guessDep(n);
export const inCellar = (d, n) => dep(d, n) === CELLAR;
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ---- Lettura degli ingredienti ----

const U_RE = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|'), NUM = '\\d+/\\d+|\\d+(?:[.,]\\d+)?';
const FIRST = new RegExp(`^(${NUM})\\s*(?:(${U_RE})\\b\\.?)?\\s*(.+)$`), LAST = new RegExp(`^(.+?)[,:]?\\s+(${NUM})\\s*(${U_RE})?$`);
const QB = /[,:\s]*\b(q\.?\s?b\.?|quanto basta|a piacere|a occhio)$/;
const PINCH = /^(?:(?:un[oa]?|qualche|\d+)\s+)?(?:pizzic\w+|filo|goccio|goccia|gocce|presa|manciat\w|spolverat\w|macinat\w|spruzz\w+)\s+(?:di\s+|d'\s*)/;
const number = s => {
  const [a, b] = s.split('/');
  const v = b === undefined ? +s.replace(',', '.') : a / b;
  return Number.isFinite(v) ? v : null;
};

export function parseIngredient(text) {
  let s = text.trim().toLowerCase().replace(/’/g, "'").replace(/^[-•*]\s*/, '').replace(/½/g, '1/2').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  let qty = null, unit = '', m;
  if (PINCH.test(s)) s = s.replace(QB, '').replace(PINCH, '');
  else if (QB.test(s)) s = s.replace(QB, '');
  else if ((m = FIRST.exec(s))) { qty = number(m[1]); unit = m[2] || ''; s = m[3]; }
  else if ((m = LAST.exec(s))) { qty = number(m[2]); unit = m[3] || ''; s = m[1]; }
  s = s.replace(/^(di\s+|d'\s*)/, '').trim();
  if (!s) return null;
  if (Object.hasOwn(UNITS, unit)) { const [to, k] = UNITS[unit]; if (qty !== null) qty *= k; unit = to; }
  return { name: Object.hasOwn(SAME, s) ? SAME[s] : s, qty, unit: qty === null ? '' : unit };
}

/** "Olio, sale e pepe q.b." vale come tre righe. */
function splitStaples(line) {
  if (/\d/.test(line)) return [line];
  const parts = line.trim().toLowerCase().replace(QB, '').split(/,\s*|\s+ed?\s+/).filter(p => p.trim());
  return parts.length > 1 && parts.every(p => { const i = parseIngredient(p); return i && guessStaple(i.name); }) ? parts : [line];
}

/** Una voce per riga; ogni voce è l'elenco delle alternative, la prima è quella predefinita. */
export const parseLines = text => text.split('\n').flatMap(splitStaples).map(l => l.trim().split(/\s+oppure\s+/i).map(parseIngredient).filter(Boolean)).filter(a => a.length);
export const pick = (alt, choices) => alt.find(i => choices.includes(i.name)) || alt[0];
export const chosen = (r, choices = []) => parseLines(r.ingredients).map(a => pick(a, choices));

/** Legge "500 g", "1 l" o "6"; null se non è una quantità. */
export function parseAmount(text) {
  const i = parseIngredient(text.trim() + ' x');
  return i && i.name === 'x' && i.qty > 0 ? { qty: i.qty, unit: i.unit } : null;
}

// ---- Quantità ----

const ONE = { cucchiai: 'cucchiaio', cucchiaini: 'cucchiaino', spicchi: 'spicchio', fette: 'fetta' };
const num = x => String(Math.round(x * 100) / 100).replace('.', ',');
/** Con `buy` gli articoli a pezzi si arrotondano per eccesso: mezza cipolla si compra intera. */
export function quantity(q, unit, buy) {
  if (q === null || q === undefined) return 'q.b.';
  if (unit === 'g' && q >= 1000) return num(q / 1000) + ' kg';
  if (unit === 'ml' && q >= 1000) return num(q / 1000) + ' l';
  if (unit === 'g' || unit === 'ml') return Math.max(1, Math.round(q)) + ' ' + unit;
  if (unit) return num(q) + ' ' + (q <= 1 ? ONE[unit] || unit : unit);
  return num(buy ? Math.ceil(q - 1e-9) : q);
}

export function guessFood(name) {
  const f = RE_FOODS.find(([re]) => re.test(fold(name)))?.[1];
  return f ? { kcal: f[0], protein: f[1], carbs: f[2], fat: f[3], piece: f[4] } : null;
}
export const food = (d, name) => d.foods[name] || guessFood(name);

/** Grammi corrispondenti a un'unità di misura, oppure null se non si può stimare. */
function gramsPer(d, name, unit) {
  const oil = name.startsWith('olio'), piece = food(d, name)?.piece ?? null;
  switch (unit) {
    case 'g': return 1;
    case 'ml': return oil ? .92 : 1;
    case 'cucchiai': return oil ? 10 : 12;
    case 'cucchiaini': return oil ? 4 : 5;
    case 'spicchi': return name === 'aglio' ? 5 : piece && piece / 8;
    case 'fette': return name.includes('biscottat') ? 9 : 30;
    default: return piece ?? (inCellar(d, name) ? bottle(d, name) : null);
  }
}
/** Millilitri di una bottiglia. */
const bottle = (d, name) => food(d, name)?.piece ?? guessFood(name)?.piece ?? 700;
/** Quantità di una scorta come si legge; in cantina bottiglie intere più quella aperta. */
export function stockText(d, s) {
  if (s.qty === null) return "c'è";
  if (s.unit || !inCellar(d, s.name)) return quantity(s.qty, s.unit);
  const ml = Math.max(1, Math.round(s.qty * bottle(d, s.name))), size = Math.round(bottle(d, s.name)), n = Math.floor(ml / size), rest = ml - n * size;
  return [n && (n === 1 ? '1 bottiglia' : n + ' bottiglie'), rest && quantity(rest, 'ml')].filter(Boolean).join(' + ');
}
/** La stessa quantità in una forma che si può correggere e rileggere. */
export const stockEdit = (d, s) => s.qty === null ? '' : !s.unit && inCellar(d, s.name) && Math.abs(s.qty - Math.round(s.qty)) > .001 ? quantity(s.qty * bottle(d, s.name), 'ml') : quantity(s.qty, s.unit);
/** Una bottiglia aperta scritta in millilitri diventa una parte di bottiglia. */
export const asBottles = (d, s) => s.unit === 'ml' && s.qty !== null && inCellar(d, s.name) ? { ...s, qty: s.qty / bottle(d, s.name), unit: '' } : s;
export function convert(d, name, q, from, to) {
  if (from === to) return q;
  const a = gramsPer(d, name, from), b = gramsPer(d, name, to);
  return a && b ? q * a / b : null;
}

// ---- Calorie e nutrienti ----

const NONE = () => ({ kcal: 0, protein: 0, carbs: 0, fat: 0, missing: [], assumed: [] });
const sum = l => l.reduce((a, b) => ({
  kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat,
  missing: [...new Set([...a.missing, ...b.missing])], assumed: [...new Set([...a.assumed, ...b.assumed])],
}), NONE());
const times = (n, k) => ({ ...n, kcal: n.kcal * k, protein: n.protein * k, carbs: n.carbs * k, fat: n.fat * k });
const size = r => Math.max(1, r.portions);

/** Valori di un ingrediente per tutta la ricetta, che è per `portions` persone. */
function ofIngredient(d, i, portions) {
  // Un cucchiaio d'olio vale circa 90 kcal: ignorarlo falserebbe il totale.
  if (i.qty === null && /^(olio|burro)\b/.test(i.name)) return { ...ofIngredient(d, { ...i, qty: portions, unit: 'cucchiai' }, portions), assumed: [i.name] };
  const f = food(d, i.name);
  if (!f) return { ...NONE(), missing: [i.name] };
  if (i.qty === null) return NONE();
  const g = gramsPer(d, i.name, i.unit);
  if (g === null) return { ...NONE(), missing: f.kcal > 0 ? [i.name] : [] };
  const k = g * i.qty / 100;
  return { ...NONE(), kcal: f.kcal * k, protein: f.protein * k, carbs: f.carbs * k, fat: f.fat * k };
}
/** Valori per porzione. */
export const ingredientNutrients = (d, r, i) => times(ofIngredient(d, i, size(r)), 1 / size(r));
export const recipeNutrients = (d, r, choices = []) => sum(chosen(r, choices).map(i => ingredientNutrients(d, r, i)));
export function dishNutrients(d, x) {
  const r = recipe(d, x.recipe);
  if (!r) return { ...NONE(), missing: x.text ? [x.text] : [] };
  if (!r.ingredients.trim()) return { ...NONE(), missing: [r.name] };
  return times(recipeNutrients(d, r, x.choices), x.portions);
}
export const dayNutrients = (d, k, day) => sum(MEALS.flatMap((_, m) => dishes(d, k, `${day}-${m}`)).map(x => dishNutrients(d, x)));

// ---- Porzioni cucinate e avanzi ----

export const cookedPortions = (x, r) => x.leftover ? 0 : x.whole ? Math.ceil(x.portions / size(r)) * size(r) : x.portions;
const KEEP = 7;

/** Ripercorre in ordine i pasti intorno alla settimana e assegna gli avanzi, dal più vecchio. */
export function leftovers(d, key) {
  const batches = [], orphans = new Set();
  for (let w = -2; w <= 1; w++) for (let g = 0; g < 7; g++) for (let m = 0; m < 3; m++) {
    const start = addDays(key, w * 7), date = addDays(start, g), made = [];
    dishes(d, start, `${g}-${m}`).forEach((x, i) => {
      const r = recipe(d, x.recipe);
      if (!r) return;
      if (x.leftover) {
        let need = x.portions;
        for (const b of batches) if (b.recipe === r.id && b.date >= addDays(date, -KEEP)) { const t = Math.min(need, b.left); b.left -= t; need -= t; }
        if (need > 0) orphans.add(`${start}/${g}-${m}/${i}`);
      } else {
        const left = cookedPortions(x, r) - x.portions;
        if (left > 0) made.push({ recipe: r.id, choices: x.choices, date, meal: m, left });
      }
    });
    batches.push(...made); // disponibili dai pasti successivi
  }
  return { batches, orphans };
}
export function leftoversFor(d, key, slot) {
  const [g, m] = slot.split('-').map(Number), date = addDays(key, g);
  return leftovers(d, key).batches.filter(b => b.left > 0 && b.date >= addDays(date, -KEEP) && (b.date < date || b.date === date && b.meal < m));
}
export const isOrphan = (d, key, slot, i) => leftovers(d, key).orphans.has(`${key}/${slot}/${i}`);

// ---- Confezioni ----

export function packs(d, name) {
  const g = RE_PACKS.find(([re]) => re.test(fold(name)))?.[1];
  const p = d.packs[name] || (g && { sizes: g[0], unit: g[1] });
  return p?.sizes.length ? p : null;
}
/** Le confezioni da comprare: quelle che avanzano meno e, a parità, il minor numero di pezzi. */
export function choosePacks(need, sizes) {
  const s = [...new Set(sizes.map(Math.round))].filter(x => x > 0).sort((a, b) => b - a);
  if (!s.length || need <= 0) return [];
  const n = Math.ceil(need - EPS);
  if (n > 50000) return [[s[0], Math.ceil(n / s[0])]];
  const top = n + s[0], count = new Array(top + 1).fill(Infinity), last = [];
  count[0] = 0;
  for (let t = 1; t <= top; t++) for (const x of s) if (x <= t && count[t - x] + 1 < count[t]) { count[t] = count[t - x] + 1; last[t] = x; }
  let t = n;
  while (count[t] === Infinity) t++;
  const out = new Map();
  for (; t > 0; t -= last[t]) out.set(last[t], (out.get(last[t]) || 0) + 1);
  return [...out].sort((a, b) => b[0] - a[0]);
}
export const packText = (l, unit) => l.map(([s, n], i) => (i ? n : n === 1 ? '1 confezione' : n + ' confezioni') + ' da ' + quantity(s, unit)).join(' + ');
/** Modifica `d`; false se l'unità non si può confrontare con quella degli altri formati. */
export function addPack(d, name, qty, unit) {
  const old = packs(d, name);
  if (!old) { d.packs[name] = { sizes: [qty], unit }; return true; }
  const q = convert(d, name, qty, unit, old.unit);
  if (q === null) return false;
  d.packs[name] = { unit: old.unit, sizes: [...new Set([...old.sizes, q])].sort((a, b) => a - b) };
  return true;
}
export function removePack(d, name, s) { const p = packs(d, name); if (p) d.packs[name] = { ...p, sizes: p.sizes.filter(x => x !== s) }; }

// ---- Scorte e spesa ----

export function addStock(d, x) {
  const s = asBottles(d, x);
  const old = d.pantry.find(x => x.name === s.name && (x.unit === s.unit || x.qty === null || s.qty === null));
  if (!old) d.pantry.push({ ...s });
  else if (old.qty === null || s.qty === null) { old.qty = null; old.unit = ''; } else old.qty += s.qty;
}
/** Mette in casa quello che si è scritto: di una bottiglia senza quantità se ne conta una. */
export const addHome = (d, i) => addStock(d, i.qty === null && inCellar(d, i.name) ? { name: i.name, qty: 1, unit: '' } : i);
const WATER = /^(acqua( (calda|fredda|tiepida|bollente|naturale|di cottura))?|(cubetti di )?ghiaccio( tritato| a cubetti)?)$/;

/** Ingredienti ancora da cucinare in una settimana, sommati per nome e unità. */
export const needs = (d, key) => gather(d, allDishes(d, key).filter(x => !x.cooked && !x.leftover).map(x => { const r = recipe(d, x.recipe); return r && [r, x.choices, cookedPortions(x, r)]; }));
function gather(d, rows) {
  const out = new Map();
  for (const [r, choices, portions] of rows.filter(Boolean)) {
    for (const i of chosen(r, choices)) {
      // I condimenti hanno la loro sezione; l'acqua del rubinetto non si compra.
      if (isStaple(d, i.name) || WATER.test(i.name)) continue;
      let unit = i.unit, q = i.qty === null ? null : i.qty * portions / size(r);
      const p = packs(d, i.name)?.unit;
      if (q !== null && p !== undefined) { const c = convert(d, i.name, q, unit, p); if (c !== null) { q = c; unit = p; } }
      const k = i.name + '|' + (q === null ? 'qb' : unit), old = out.get(k);
      out.set(k, { key: k, name: i.name, unit, qty: q === null ? null : (old?.qty || 0) + q, home: null, covered: false, done: false, packs: [] });
    }
  }
  const l = [...out.values()], measured = new Set(l.filter(i => i.qty !== null).map(i => i.name));
  return l.filter(i => i.qty !== null || !measured.has(i.name));
}

/** Quello che serve meno quello che c'è in casa. Le settimane si servono in ordine: una scorta non conta due volte. */
export const shopping = (d, key, current = monday()) => serveWeeks(d, key, current).items;
/** Toglie le scorte dalle cose che servono, ricordando quello che resta. */
function pantryServer(d) {
  const left = d.pantry.map(s => s.qty);
  const serve = item => {
    const own = d.pantry.map((s, n) => n).filter(n => d.pantry[n].name === item.name);
    if (!own.length) return item;
    if (item.qty === null || own.some(n => d.pantry[n].qty === null)) return { ...item, home: "c'è in casa", covered: own.some(n => left[n] === null || left[n] > EPS) };
    let need = item.qty, used = false;
    for (const n of own) {
      const s = d.pantry[n], have = convert(d, s.name, left[n], s.unit, item.unit);
      if (have === null || have <= EPS || need <= EPS) continue;
      const take = Math.min(have, need);
      left[n] *= 1 - take / have; need -= take; used = true;
    }
    const home = 'in casa: ' + own.map(n => stockText(d, d.pantry[n])).join(' + ');
    return used ? { ...item, qty: Math.max(0, need), home, covered: need <= EPS } : { ...item, home };
  };
  return { left, serve };
}
function serveWeeks(d, key, current) {
  const { left, serve } = pantryServer(d), { ticked } = week(d, key);
  if (key >= current) Object.keys(d.weeks).filter(k => k >= current && k < key).sort().forEach(k => needs(d, k).forEach(serve));
  return { items: toBuy(d, needs(d, key).map(serve), ticked), left };
}
/** Aggiunge confezioni e spunte alle cose che servono. */
function toBuy(d, items, ticked) {
  return items.map(i => {
    const had = ticked[i.key], p = packs(d, i.name);
    const l = !p || i.covered || i.qty === null || i.unit !== p.unit ? [] : choosePacks(i.qty, p.sizes);
    return { ...i, packs: l, buy: l.length ? l.reduce((a, [s, n]) => a + s * n, 0) : i.qty, done: !i.covered && had !== undefined && (i.qty === null || i.qty <= had + EPS) };
  });
}

// ---- Cene: tante portate in un solo pasto, con una spesa a parte ----

export const dinner = (d, id) => d.dinners.find(c => c.id === id);
export const dinnerPortions = (c, x) => (x.portions ?? c.guests) * c.scale;
export const dinnerTitle = (d, x) => x.label || x.text || recipe(d, x.recipe)?.name || '';
const dinnerNeeds = (d, c) => gather(d, c.dishes.map(x => { const r = recipe(d, x.recipe); return r && [r, x.choices, dinnerPortions(c, x)]; }));
/** Cene ancora da fare, in ordine di data; quelle senza data vengono per ultime. */
export const pendingDinners = (d, day = today()) => d.dinners.filter(c => !c.done && (!c.date || c.date >= day)).sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : (a.date || '9') > (b.date || '9') ? 1 : 0);
/** Spesa di una cena: dalla dispensa usa solo quello che non serve al menù settimanale né alle cene precedenti. */
export function dinnerShopping(d, id, current = monday(), day = current) {
  const c = dinner(d, id), { serve } = pantryServer(d);
  let need = dinnerNeeds(d, c);
  if (c.pantry) {
    Object.keys(d.weeks).filter(k => k >= current).sort().forEach(k => needs(d, k).forEach(serve));
    const before = pendingDinners(d, day);
    for (const o of before.slice(0, Math.max(0, before.findIndex(o => o.id === id)))) { if (o.pantry) dinnerNeeds(d, o).forEach(serve); }
    need = need.map(serve);
  }
  return toBuy(d, need, c.ticked);
}
/** Condimenti che servono alla cena: non hanno quantità, basta controllare che ci siano. */
export const dinnerStaples = (d, id) => [...new Set(dinner(d, id).dishes.flatMap(x => { const r = recipe(d, x.recipe); return r ? chosen(r, x.choices) : []; }).map(i => i.name).filter(n => isStaple(d, n)))].sort((a, b) => a.localeCompare(b, 'it'));
/** A cena fatta toglie dalla dispensa quello che è servito e ci mette il resto delle confezioni comprate. Modifica `d`. */
export function closeDinner(d, id, current = monday(), day = current) {
  const c = dinner(d, id), need = new Map(dinnerNeeds(d, c).map(i => [i.key, i.qty])), items = dinnerShopping(d, id, current, day);
  for (const i of items) {
    if (i.qty === null) continue;
    let take = need.get(i.key) - i.qty;
    for (const s of d.pantry) {
      if (s.name !== i.name || s.qty === null || take <= EPS) continue;
      const have = convert(d, s.name, s.qty, s.unit, i.unit);
      if (have === null || have <= EPS) continue;
      const t = Math.min(have, take);
      s.qty -= s.qty * t / have; take -= t;
    }
    if (i.done && c.ticked[i.key] - i.qty > EPS) addStock(d, { name: i.name, qty: c.ticked[i.key] - i.qty, unit: i.unit });
  }
  d.pantry = d.pantry.filter(s => s.qty === null || s.qty > EPS);
  c.done = true;
}
/** Le liste della spesa hanno una chiave: il lunedì della settimana oppure "cena-" e il codice della cena. */
const DINNER = 'cena-';
export const dinnerKey = id => DINNER + id;
export const listItems = (d, key) => key.startsWith(DINNER) ? dinnerShopping(d, key.slice(DINNER.length), monday(), today()) : shopping(d, key);
export const listTicked = (d, key) => key.startsWith(DINNER) ? dinner(d, key.slice(DINNER.length)).ticked : week(d, key).ticked;
export const editTicked = (d, key) => key.startsWith(DINNER) ? listTicked(d, key) : editWeek(d, key).ticked;

/** Il menù di una cena, portata per portata. */
export const dinnerMenu = (d, c) => COURSES.map((n, i) => [n, c.dishes.filter(x => x.course === i).map(x => dinnerTitle(d, x))]).filter(([, l]) => l.length);
export const dinnerDate = c => c.date ? cap(showDate(c.date, { weekday: 'long', day: 'numeric', month: 'long' })) : '';
/** Messaggio per WhatsApp: gli asterischi diventano grassetto. */
export const dinnerText = (d, c) => [`🍽️ *${c.name.trim()}*`, dinnerDate(c)].filter(Boolean).join('\n') + dinnerMenu(d, c).map(([n, l]) => `\n\n*${n}*\n` + l.map(x => '• ' + x).join('\n')).join('') + (c.note.trim() ? `\n\n_${c.note.trim()}_` : '');


// ---- Cosa cucino con quello che avanza ----

/** Quello che resta libero: le scorte non impegnate dal menù e l'avanzo delle confezioni di questa settimana. */
export function residues(d, current = monday(), today = current) {
  const out = [], add = (name, qty, unit, buy) => { if (qty === null || qty > EPS) out.push({ name, qty, unit, buy }); };
  const { left, serve } = pantryServer(d);
  Object.keys(d.weeks).filter(k => k >= current).sort().forEach(k => needs(d, k).forEach(serve));
  pendingDinners(d, today).filter(c => c.pantry).forEach(c => dinnerNeeds(d, c).forEach(serve));
  d.pantry.forEach((s, n) => add(s.name, left[n], s.unit, false));
  const { ticked } = week(d, current);
  for (const i of shopping(d, current, current)) if (!i.covered && i.qty !== null) add(i.name, (i.done ? ticked[i.key] : i.buy) - i.qty, i.unit, true);
  return out;
}
const RE_FAMILIES = FAMILIES.map(([n, e]) => [new RegExp(e), n]), RE_NOT = new RegExp(NOT_SWAP);
export const family = n => { const f = fold(n); return RE_NOT.test(f) ? null : RE_FAMILIES.find(([re]) => re.test(f))?.[1] || null; };

/** Ricette ordinate per quanto si possono fare con i residui; quello che manca si può sostituire o comprare. */
export function suggest(d, current = monday(), drinks = false) {
  const free = residues(d, current), names = [...new Set(free.map(s => s.name))];
  if (!free.length) return [];
  return d.recipes.filter(r => drinks ? r.meals.includes(DRINK) : !r.meals.length || r.meals.some(m => m !== DRINK)).map(r => {
    const o = { recipe: r, have: [], some: [], swap: [], miss: [] }, seen = new Set();
    for (const alt of parseLines(r.ingredients)) {
      const l = alt.filter(i => !isStaple(d, i.name) && !WATER.test(i.name));
      if (l.length < alt.length || seen.has(alt[0].name)) continue; // condimenti, acqua e righe ripetute non contano
      seen.add(alt[0].name);
      let best = [0, 'miss', alt[0].name];
      for (const i of l) {
        const own = free.filter(s => s.name === i.name);
        let v = null;
        if (own.length) {
          let got = 0;
          for (const s of own) { const c = i.qty === null || s.qty === null ? null : convert(d, s.name, s.qty, s.unit, i.unit); got += c === null ? Infinity : c; }
          v = i.qty === null || got >= i.qty * .999 ? [3, 'have', i.name] : [2, 'some', i.name];
        } else {
          const f = family(i.name), other = f && names.find(n => family(n) === f);
          if (other) v = [1, 'swap', { name: i.name, with: other }];
        }
        if (v && v[0] > best[0]) best = v;
      }
      o[best[1]].push(best[2]);
    }
    o.total = o.have.length + o.some.length + o.swap.length + o.miss.length;
    o.score = o.total ? (o.have.length + (o.some.length + o.swap.length) * .6) / o.total : 0;
    return o;
  }).filter(o => o.score > 0).sort((a, b) => b.score - a.score || a.miss.length - b.miss.length || a.recipe.name.localeCompare(b.recipe.name, 'it'));
}

/** Quello che è nel carrello diventa scorta. Modifica `d`. */
export function storeBought(d, key, day = today(), current = monday()) {
  const ticked = editWeek(d, key).ticked;
  const bought = shopping(d, key, current).filter(i => i.done);
  d.staples.filter(s => s.cart && s.state).map(s => s.name).forEach(n => boughtStaple(d, n, day));
  for (const i of bought) {
    const q = i.qty === null ? null : ticked[i.key];
    addStock(d, { name: i.name, qty: q === null || i.unit ? q : Math.ceil(q - 1e-9), unit: i.unit });
    delete ticked[i.key];
  }
  const extras = d.extras.filter(e => e.done);
  for (const e of extras) {
    const i = extraItem(e);
    if (goesHome(d, e)) { if (isStaple(d, i.name)) boughtStaple(d, i.name, day); else addHome(d, i); }
  }
  clearExtras(d, day);
}

// ---- Cose scritte a mano nella lista ----

/** "latte, 2 kg patate, pane": una voce per ogni cosa, senza spezzare "1,5 l". */
export const splitItems = text => text.replace(/(\d),(\d)/g, '$1\u0000$2').split(/[\n,;]/).map(s => s.replace(/\u0000/g, ',').trim()).filter(Boolean);
export const extraItem = e => parseIngredient(e.text) || { name: e.text.trim().toLowerCase(), qty: null, unit: '' };
export const extraDep = (d, e) => e.dep || dep(d, extraItem(e).name);
/** Le cose da mangiare e da bere vanno in dispensa; detersivi e simili no. */
export const goesHome = (d, e) => !['Casa e igiene', 'Altro'].includes(extraDep(d, e));
/** Toglie dalla lista le cose prese, ricordando quante volte si comprano. Modifica `d`. */
export function clearExtras(d, day = today()) {
  for (const e of d.extras.filter(x => x.done)) {
    const { name } = extraItem(e), old = d.often.find(o => o.name === name);
    if (old) Object.assign(old, { text: e.text, dep: e.dep, times: old.times + 1, last: day });
    else d.often.push({ name, text: e.text, dep: e.dep, times: 1, last: day });
  }
  d.extras = d.extras.filter(e => !e.done);
  if (d.often.length > 80) d.often = byHabit(d.often).slice(0, 80);
}
const byHabit = l => [...l].sort((a, b) => b.times - a.times || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0) || (a.name < b.name ? -1 : 1));
/** Le cose comprate più spesso che non sono già nella lista. */
export const frequent = (d, max = 8) => { const here = new Set(d.extras.map(e => extraItem(e).name)); return byHabit(d.often.filter(o => !here.has(o.name))).slice(0, max); };
/** Chi toglie dalla lista una cosa non presa la vedrà proposta di meno. Modifica `d`. */
export function dropExtra(d, id) {
  const e = d.extras.find(x => x.id === id), o = e && !e.done && d.often.find(x => x.name === extraItem(e).name);
  if (o) o.times--;
  d.often = d.often.filter(x => x.times > 0);
  d.extras = d.extras.filter(x => x.id !== id);
}

// ---- Cucinare senza menù ----

/** Quello che serve per cucinare adesso una ricetta, con quello che c'è in casa. */
export const cookNeeds = (d, r, portions, choices = []) => toBuy(d, gather(d, [[r, choices, portions]]).map(pantryServer(d).serve), {});
/** Mette nella lista quello che manca, senza ripetere cose già scritte. Modifica `d`. */
export function buyMissing(d, r, portions, choices = []) {
  const here = new Set(d.extras.filter(e => !e.done).map(e => extraItem(e).name)), l = cookNeeds(d, r, portions, choices).filter(i => !i.covered && !here.has(i.name));
  l.forEach(i => d.extras.push({ id: newId(), text: i.buy === null ? i.name : quantity(i.buy, i.unit, true) + ' ' + i.name, done: false, dep: null }));
  return l.length;
}
/** Toglie dalle scorte gli ingredienti di una ricetta cucinata senza metterla nel menù. Modifica `d`. */
export const cookNow = (d, r, portions, choices = []) => use(d, r, choices, portions);
/** I cocktail classici che non sono ancora nel ricettario. */
export const newCocktails = d => { const old = new Set(d.recipes.map(r => r.name.toLowerCase())); return parseRecipes(COCKTAILS).filter(r => !old.has(r.name.toLowerCase())).map(r => ({ ...r, meals: [DRINK] })); };

/** Mette nel carrello tutta la lista, in un colpo solo. Modifica `d`. */
export function takeAll(d, key, current = monday()) {
  const ticked = editWeek(d, key).ticked;
  for (const i of shopping(d, key, current)) if (!i.covered && !i.done) ticked[i.key] = i.buy ?? 0;
  d.staples.filter(s => s.state).forEach(s => { s.cart = true; });
  d.extras.forEach(e => { e.done = true; });
}

/** Segna un piatto come cucinato e toglie gli ingredienti dalle scorte, ricordando quanto ha tolto. Modifica `d`. */
export function cook(d, key, slot, n) {
  const x = dishes(d, key, slot)[n], r = recipe(d, x?.recipe);
  if (!r || x.cooked || x.leftover) return;
  x.used = use(d, r, x.choices, cookedPortions(x, r));
  x.cooked = true;
}
function use(d, r, choices, portions) {
  const used = [];
  for (const i of chosen(r, choices)) {
    if (i.qty === null || isStaple(d, i.name)) continue;
    let need = i.qty * portions / size(r);
    for (const s of d.pantry) {
      if (s.name !== i.name || s.qty === null || need <= EPS) continue;
      const have = convert(d, s.name, s.qty, s.unit, i.unit);
      if (have === null || have <= EPS) continue;
      const take = Math.min(have, need), out = s.qty * take / have;
      s.qty -= out; need -= take;
      used.push({ name: s.name, qty: out, unit: s.unit });
    }
  }
  d.pantry = d.pantry.filter(s => s.qty === null || s.qty > EPS);
  return used;
}
export function uncook(d, key, slot, n) {
  const x = dishes(d, key, slot)[n];
  if (!x?.cooked) return;
  x.used.filter(s => !isStaple(d, s.name)).forEach(s => addStock(d, s));
  x.cooked = false; x.used = [];
}

export const ideaNote = o => [
  o.have.length && 'Hai: ' + o.have.join(', '), o.some.length && 'Ne hai un po\': ' + o.some.join(', '),
  ...o.swap.map(x => `Al posto di ${x.name}: ${x.with}`), o.miss.length && 'Manca: ' + o.miss.join(', '),
].filter(Boolean).join('\n');

// ---- Consumabili: condimenti che si usano a occhio ----

const RE_NOT_SPICE = new RegExp(NOT_SPICE);
export const guessSpice = n => !RE_NOT_SPICE.test(fold(n));
/** Le spezie sono consumabili che durano molto: hanno una sezione a parte. */
export const isSpice = (d, n) => d.staples.find(s => s.name === n)?.spice ?? guessSpice(n);
export const guessStaple = n => RE_STAPLES.test(fold(n)) && !n.includes('fresc');
export const stapleDays = n => n.startsWith('olio') ? 30 : /^(aceto|zucchero|dado|senape|salsa di soia)/.test(n) ? 90 : guessStaple(n) && guessSpice(n) ? 365 : 180;
export const isStaple = (d, n) => d.staples.some(s => s.name === n) || !d.counted.includes(n) && guessStaple(n);
export const staple = (d, n) => d.staples.find(s => s.name === n) || newStaple({ name: n });
export function editStaple(d, n) {
  let s = d.staples.find(x => x.name === n);
  if (!s) d.staples.push(s = newStaple({ name: n }));
  d.counted = d.counted.filter(x => x !== n);
  return s;
}
export function setStaple(d, n, state, day = today()) {
  const s = editStaple(d, n);
  s.state = state;
  if (state) return;
  // Se c'è ancora dopo il tempo previsto, la domanda torna prima: a quel punto è più probabile che stia finendo.
  const late = s.next && s.bought && s.next <= day;
  s.cart = false;
  s.next = addDays(day, late ? Math.max(14, Math.floor(s.days / 2)) : s.days);
}
export function boughtStaple(d, n, day = today()) {
  const s = editStaple(d, n);
  Object.assign(s, { state: 0, cart: false, bought: day, next: addDays(day, s.days) });
}
export function stapleEvery(d, n, days, day = today()) {
  const s = editStaple(d, n);
  s.days = days;
  if (s.next) s.next = addDays(s.bought || day, days);
}
/** Passa un prodotto dai consumabili alle scorte contate, e viceversa. */
export function countInstead(d, n) {
  const have = staple(d, n).state === 0;
  d.staples = d.staples.filter(s => s.name !== n);
  if (!d.counted.includes(n)) d.counted.push(n);
  if (have && !d.pantry.some(s => s.name === n)) d.pantry.push({ name: n, qty: null, unit: '' });
}
export function makeStaple(d, n, spice = null) {
  d.pantry = d.pantry.filter(s => s.name !== n);
  if (spice !== null && spice !== isSpice(d, n)) setSpice(d, n, spice);
  setStaple(d, n, 0);
}
/** Sposta un prodotto fra consumabili e spezie. */
export function setSpice(d, n, spice, day = today()) {
  editStaple(d, n).spice = spice;
  stapleEvery(d, n, spice ? 365 : guessSpice(n) ? 180 : stapleDays(n), day);
}
export const allStaples = d => [...new Set([...d.staples.map(s => s.name), ...d.recipes.flatMap(r => parseLines(r.ingredients).flat()).map(i => i.name).filter(n => isStaple(d, n))])].sort((a, b) => a.localeCompare(b, 'it')).map(n => staple(d, n));
/** Consumabili usati nel menù della settimana di cui è ora di chiedere se ce n'è ancora. */
export function toCheck(d, key, day = today()) {
  if (key < monday(0, day)) return [];
  const names = allDishes(d, key).filter(x => !x.cooked && !x.leftover).flatMap(x => { const r = recipe(d, x.recipe); return r ? chosen(r, x.choices) : []; }).map(i => i.name);
  return [...new Set(names)].filter(n => isStaple(d, n)).map(n => staple(d, n)).filter(s => !s.state && (!s.next || s.next <= day)).sort((a, b) => a.name.localeCompare(b.name, 'it'));
}
export function boughtText(s, day = today()) {
  if (!s.bought) return 'acquisto non registrato';
  const n = daysBetween(s.bought, day);
  return n <= 0 ? 'comprato oggi' : n === 1 ? 'comprato ieri' : n < 60 ? `comprato ${n} giorni fa` : `comprato ${Math.floor(n / 30)} mesi fa`;
}

// ---- Ricette da testo ----

/** Legge le ricette nel formato chiesto a Claude e ChatGPT; tollera grassetti e titoli di livello diverso. */
export function parseRecipes(text) {
  const t = text.replace(/\r\n/g, '\n').replace(/\*\*/g, '').replace(/^\s*```.*$/gm, '').replace(/^#+[ \t]*(?=(Ingredienti|Preparazione|Pasti|Porzioni|Minuti)\b)/gm, '').replace(/^#{2,6} /gm, '# ');
  return t.split(/^# /m).slice(1).map(b => {
    const name = b.split('\n')[0].trim();
    if (!name) return null;
    const field = k => (new RegExp(`^${k}:[ \\t]*(.*)$`, 'm').exec(b)?.[1] || '').trim();
    const int = s => /^\d+$/.test(s) ? +s : null;
    const after = (s, m) => { const i = s.indexOf(m); return i < 0 ? '' : s.slice(i + m.length).replace(/^:/, ''); };
    const body = after(b, '\nIngredienti');
    return newRecipe({
      name, meals: KINDS.flatMap((m, i) => field('Pasti').includes(m) || i === SWEET && /\bdolc[ei]\b/i.test(field('Pasti')) || i === DRINK && /\bcocktails?\b/i.test(field('Pasti')) ? [i] : []), portions: Math.max(1, int(field('Porzioni')) ?? 1), minutes: int(field('Minuti')),
      ingredients: body.split('\nPreparazione')[0].trim(), steps: after(body, '\nPreparazione').trim(),
    });
  }).filter(Boolean);
}
export const writeRecipes = l => l.map(r => `# ${r.name}\nPasti: ${r.meals.map(m => KINDS[m]).join(', ')}\nPorzioni: ${r.portions}\nMinuti: ${r.minutes ?? ''}\nIngredienti:\n${r.ingredients}\nPreparazione:\n${r.steps.replace(/^#+ /gm, '')}`).join('\n\n');
/** Messaggio per un'altra persona: si legge da solo e si può incollare in Importa. */
export const shareText = (l, link) => `${l.length === 1 ? 'Una ricetta' : l.length + ' ricette'} da «Menù e spesa».\nPer aggiungerl${l.length === 1 ? 'a' : 'e'}: copia tutto il messaggio e incollalo nell'app, in Ricette → Importa.\nL'app: ${link}\n\n` + writeRecipes(l);

const H_ING = /^\W*ingredienti\b(.*)$/i, H_STEPS = /^\W*(preparazione|procedimento|esecuzione|istruzioni|come si prepara|come preparar\w*)\b[\s:.]*(.*)$/i;
const PEOPLE = /(\d+)\s*(?:persone|porzioni|pers\b)/i, LOOKS = /^[-•*]?\s*(\d|½|un[oa]?\s).{2,55}$|^.{2,50}\bq\.?\s?b\.?$/i;
/** Interpreta un testo libero: nel dubbio lascia le righe nella preparazione, senza perderne. */
export function recipeFromText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const i = lines.findIndex(l => H_ING.test(l));
  let s = lines.findIndex(l => H_STEPS.test(l));
  if (i >= 0 && s < i) s = -1;
  const people = lines.map(l => PEOPLE.exec(l)?.[1]).find(Boolean);
  const name = i !== 0 && s !== 0 ? lines.find(l => !H_ING.test(l) && !H_STEPS.test(l) && !PEOPLE.test(l)) || '' : '';
  let ing, steps;
  if (i >= 0) {
    const block = lines.slice(i + 1, s > i ? s : undefined);
    let n = s > i ? -1 : block.findIndex(l => !LOOKS.test(l) && l.length > 45);
    if (n < 0) n = block.length;
    ing = block.slice(0, n);
    const alone = l => { const m = PEOPLE.exec(l); return m && m[0] === l; };
    steps = [...lines.slice(0, i).filter(l => l !== name && !alone(l)), ...block.slice(n), ...(s > i ? [H_STEPS.exec(lines[s])[2], ...lines.slice(s + 1)].filter(Boolean) : [])];
  } else {
    const rest = lines.filter((l, n) => n !== s && l !== name);
    ing = rest.filter(l => LOOKS.test(l));
    steps = rest.filter(l => !LOOKS.test(l));
  }
  return newRecipe({ name: name.slice(0, 80), portions: people ? Math.min(99, Math.max(1, +people)) : 1, ingredients: ing.map(l => l.replace(/^[-•*]\s*/, '')).join('\n'), steps: steps.join('\n') });
}
