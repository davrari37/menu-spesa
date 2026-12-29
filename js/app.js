// Schermate dell'app. Le regole (spesa, avanzi, calorie…) stanno in logica.js.
import * as L from './logica.js';
import { DEPS, AI_REQUEST } from './tabelle.js';

const { MEALS, DAYS, SHIFTS, STATES, cap, quantity } = L;
const $ = q => document.querySelector(q);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const low = s => s.toLowerCase();
const byName = (a, b) => a.name.localeCompare(b.name, 'it');

// ---- Dati sul telefono ----

const KEY = 'menu-spesa', OLD = 'menu-spesa-prima-di-aggiornare', DRAFT = 'menu-spesa-bozza', INFO = 'menu-spesa-info';
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

let data, info = load(INFO) || {}, saved = true, blocked = '';
function open() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { saved = false; }
  if (!raw) { data = L.emptyData(); return; }
  try {
    data = L.readData(JSON.parse(raw));
    // Prima di convertire i dati per una versione nuova se ne tiene una copia intatta.
    if (data.version < L.SCHEMA) try { localStorage.setItem(OLD, raw); } catch { /* memoria piena: si prosegue */ }
    L.settle(data);
  } catch (e) {
    data = L.emptyData();
    blocked = e.message === 'versione più recente'
      ? 'I dati su questo telefono sono di una versione più recente dell\'app. Chiudi l\'app, riaprila con la rete attiva e aggiornala.'
      : 'Non riesco a leggere i dati salvati. Non ho cancellato nulla: salva il file qui sotto e mandalo a chi ti ha dato l\'app.';
  }
}
open();
if (!info.start) { info.start = L.today(); store(INFO, info); }
navigator.storage?.persist?.().catch(() => {});

/** Ogni modifica passa di qui: salva, ridisegna e, se c'è un messaggio, permette di annullare. */
function update(message, change) {
  const before = JSON.stringify(data);
  change(data);
  L.settle(data);
  saved = store(KEY, data);
  // Senza messaggio sparisce l'"Annulla" precedente, che cancellerebbe anche questa modifica.
  if (message) say(message, before); else hush();
  render();
}

let toast = null, timer;
function say(text, before) {
  clearTimeout(timer);
  toast = { text, before };
  $('#toast').innerHTML = `<div><span>${E(text)}</span>${before ? '<button data-a="undo">Annulla</button>' : ''}</div>`;
  timer = setTimeout(hush, before ? 6000 : 3500);
}
function hush() { toast = null; $('#toast').innerHTML = ''; }

// ---- Navigazione: ogni schermata è un indirizzo dopo #, così funziona anche il gesto "indietro" ----

const TABS = ['menu', 'ricette', 'spesa', 'dispensa'];
let tab = 'menu', offset = 0, month = false, weekday = L.weekday(L.today()), filter = '', staples = false;
let states = [], scrolls = [];
const level = () => history.state?.n || 0;
const parts = () => location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return ''; } });
const path = (...p) => '#/' + p.map(encodeURIComponent).join('/');
/** Stato della schermata aperta: testi scritti e pannelli aperti. Resta finché ce n'è un'altra sopra. */
const st = () => states[level()] ||= {};

function go(...p) {
  const n = level();
  hush(); // l'avviso coprirebbe i pulsanti in basso della schermata nuova
  scrolls[n] = scrollY;
  states.length = n + 1;
  history.pushState({ n: n + 1, tab }, '', path(...p));
  show(0);
}
function swap(...p) {
  delete states[level()];
  history.replaceState({ n: level(), tab }, '', path(...p));
  show(0);
}
function back() { if (level() > 0) history.back(); else swap(tab); }
function show(y) { render(); scrollTo(0, y); $('h1')?.focus({ preventScroll: true }); }
history.scrollRestoration = 'manual';
addEventListener('popstate', () => { states.length = Math.min(states.length, level() + 1); show(scrolls[level()] || 0); });

// ---- Pezzi comuni ----

const ICONS = {
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', add: 'M12 5v14M5 12h14', more: 'M12 5v.01M12 12v.01M12 19v.01',
  share: 'M12 3v12M8 7l4-4 4 4M5 12v8h14v-8', menu: 'M4 6h16v14H4zM4 11h16M8 3v4M16 3v4', ricette: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14',
  spesa: 'M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6', dispensa: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const attrs = (a, v, x = '') => `data-a="${a}"${v === undefined ? '' : ` data-v="${E(v)}"`} ${x}`;
const btn = (label, a, v, cls = '', x = '') => `<button type="button" class="${cls}" ${attrs(a, v, x)}>${E(label)}</button>`;
const ic = (name, label, a, v, cls = '') => `<button type="button" class="ic ${cls}" ${attrs(a, v)} aria-label="${E(label)}">${icon(name)}</button>`;
const chip = (label, on, a, v, x = '') => btn(label, a, v, 'chip', `aria-pressed="${!!on}" ${x}`);
const header = (title, right = '', below = '') => `<header><div class="bar"><h1 tabindex="-1">${E(title)}</h1>${right}</div>${below}</header>`;
const sub = (title, right = '', below = '') => `<header class="sub"><div class="bar">${ic('back', 'Indietro', 'back')}<h1 tabindex="-1">${E(title)}</h1>${right}</div>${below}</header>`;
const soft = t => `<p class="soft">${E(t)}</p>`;
const field = (label, id, value, x = '') => `<label class="f">${E(label)}<input id="${id}" value="${E(value)}" autocomplete="off" ${x}></label>`;
const live = (id, html, x = '') => `<div id="${id}" data-live ${x}>${html}</div>`;
const count = (n, one, many) => n === 1 ? `1 ${one}` : `${n} ${many}`;
const stepper = (n, max = 99) => `<div class="step"><button type="button" ${attrs('portions', -1)} aria-label="Meno porzioni" ${n <= 1 ? 'disabled' : ''}>−</button><b>${count(n, 'porzione', 'porzioni')}</b><button type="button" ${attrs('portions', 1)} aria-label="Più porzioni" ${n >= max ? 'disabled' : ''}>+</button></div>`;
const depSelect = (id, dep, name, act) => `<select id="${id}" data-c="${act}" data-v="${E(name)}" aria-label="Reparto di ${E(name)}">${DEPS.map(d => `<option ${d === dep ? 'selected' : ''}>${d}</option>`).join('')}</select>`;

const weekKey = () => L.monday(offset);
const range = k => { const o = { day: 'numeric', month: 'short' }; return `${L.showDate(k, o)} – ${L.showDate(L.addDays(k, 6), o)}`; };
const weekName = () => ({ 0: 'Questa settimana', 1: 'Prossima settimana', [-1]: 'Settimana scorsa' })[offset] || 'Settimana';
const weekBar = () => `<div class="week">${ic('back', 'Settimana precedente', 'week', -1)}<p>${weekName()}<br>${range(weekKey())}</p>${ic('next', 'Settimana successiva', 'week', 1)}</div>`;
const nav = () => `<nav aria-label="Sezioni">${[['menu', 'Menù'], ['ricette', 'Ricette'], ['spesa', 'Spesa'], ['dispensa', 'Dispensa']].map(([k, t]) => `<button type="button" ${attrs('tab', k)} ${tab === k ? 'aria-current="page"' : ''}><span>${icon(k)}</span>${t}</button>`).join('')}</nav>`;

const kcal = n => `≈ ${Math.round(n.kcal).toLocaleString('it-IT', { useGrouping: 'always' })} kcal`;
const macros = n => `proteine ${Math.round(n.protein)} g · carboidrati ${Math.round(n.carbs)} g · grassi ${Math.round(n.fat)} g`;
const dishTitle = x => x.text || L.recipe(data, x.recipe)?.name || '';
const about = r => [r.meals.map(m => MEALS[m]).join(', '), r.minutes ? r.minutes + ' min' : ''].filter(Boolean).join(' · ');
const matches = (r, q) => low(r.name + ' ' + r.ingredients).includes(low((q || '').trim()));
const recipeItem = (r, a) => `<li><button type="button" class="item" ${attrs(a, r.id)}>${E(r.name)}<span>${E(about(r))}</span></button></li>`;

// ---- Avvisi in alto ----

const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
let newVersion = null;
function notices() {
  const out = [];
  if (!saved) out.push(`<p><b>Il telefono non sta salvando i dati.</b> Libera un po' di spazio, oppure esci dalla navigazione privata.</p>${btn('Salva una copia', 'go', 'copia')}`);
  if (newVersion) out.push(`<p><b>C'è una versione nuova dell'app.</b> Le ricette e il menù restano al loro posto.</p>${btn('Aggiorna', 'upgrade', undefined, 'go')}`);
  if (apple && !installed) out.push('<p><b>Prima di iniziare, aggiungi l\'app alla schermata Home.</b> In Safari tocca Condividi, poi «Aggiungi alla schermata Home», e apri l\'app da lì. Quello che scrivi in questa pagina non passa all\'icona e può essere cancellato da Safari.</p>');
  const last = info.later || info.backup || info.start;
  if (data.recipes.length > 2 && L.daysBetween(last, L.today()) >= (info.backup || info.later ? 30 : 7)) out.push(`<p><b>${info.backup ? 'È passato un po\' dall\'ultima copia di sicurezza.' : 'Non hai ancora fatto una copia di sicurezza.'}</b> Se perdi il telefono o cancelli l'app, è l'unico modo per riavere le ricette.</p><div class="row">${btn('Salva una copia', 'go', 'copia')}${btn('Più avanti', 'later', undefined, 'txt')}</div>`);
  return out.map(x => `<div class="box wide">${x}</div>`).join('');
}

// ---- Menù ----

const canon = o => JSON.stringify(Object.entries(L.fresh(o)).sort(([a], [b]) => a < b ? -1 : 1));
function shiftBar(key) {
  const w = L.week(data, key), prev = L.week(data, L.addDays(key, -7)), t = data.templates[w.shift] || {}, name = low(SHIFTS[w.shift]);
  const empty = !Object.keys(w.dishes).length;
  let more = '';
  if (empty) {
    if (Object.keys(t).length) more += btn(`Usa il menù tipo del ${name}`, 'template', undefined, 'go');
    if (Object.keys(prev.dishes).length) more += btn('Copia la settimana precedente', 'copyWeek');
    if (!data.recipes.length) more += soft('Per cominciare, scrivi qualche piatto nella sezione Ricette.');
  } else if (w.shift) more = canon(t) === canon(w.dishes) ? soft(`Questo è il menù tipo del ${name}.`) : btn(`Salva come menù tipo del ${name}`, 'saveTemplate', undefined, 'txt');
  return `<div class="row">${[1, 2].map(s => chip(SHIFTS[s], w.shift === s, 'shift', s)).join('')}</div>${more ? `<div class="row">${more}</div>` : ''}`;
}
function dishNote(x, key, slot, i) {
  const r = L.recipe(data, x.recipe);
  if (!r) return '';
  const n = L.dishNutrients(data, x), names = L.parseLines(r.ingredients).filter(a => a.length > 1).map(a => L.pick(a, x.choices).name), more = L.cookedPortions(x, r) - x.portions;
  return [
    x.leftover && (L.isOrphan(data, key, slot, i) ? 'avanzi, ma nel menù non ne restano abbastanza' : 'avanzi'),
    names.length && 'con ' + names.join(', '), x.portions > 1 && x.portions + ' porzioni',
    more > 0 && (more === 1 ? 'ne avanza 1' : 'ne avanzano ' + more), n.kcal > 0 && kcal(n), x.cooked && 'cucinato ✓',
  ].filter(Boolean).join(' · ');
}
function dayBlock(key, d) {
  const date = L.addDays(key, d), now = date === L.today(), n = L.dayNutrients(data, key, d);
  return `<section class="day ${now ? 'now' : ''}"><h2><span>${DAYS[d]}</span> <small>${L.showDate(date, { day: 'numeric', month: 'long' })}${now ? ', oggi' : ''}</small></h2>
    ${n.kcal > 0 ? `<p class="soft small">${kcal(n)}${n.missing.length ? ', stima parziale' : ''}<br>${macros(n)}</p>` : ''}
    ${MEALS.map((m, j) => `<div class="meal"><h3>${m}</h3><div>${L.dishes(data, key, `${d}-${j}`).map((x, i) => {
      const t = dishTitle(x), v = `${key}/${d}-${j}/${i}`;
      return `<div class="dish"><button type="button" class="item" ${attrs('dish', v)}>${E(t)}<span>${E(dishNote(x, key, `${d}-${j}`, i))}</span></button>${ic('close', `Togli ${t} da ${m}, ${DAYS[d]}`, 'removeDish', v)}</div>`;
    }).join('')}</div>${ic('add', `Aggiungi a ${m}, ${DAYS[d]}`, 'pick', `${key}/${d}-${j}`, 'red')}</div>`).join('')}</section>`;
}
function monthGrid(day) {
  const m = day.slice(0, 7), rows = [];
  for (let w = L.monday(0, m + '-01'); w.slice(0, 7) <= m; w = L.addDays(w, 7)) {
    const k = L.week(data, w);
    rows.push(`<tr><th scope="row" aria-label="${SHIFTS[k.shift]}">${['–', '1°', '2°'][k.shift]}</th>${DAYS.map((_, i) => {
      const d = L.addDays(w, i), on = MEALS.map((_, j) => !!k.dishes[`${i}-${j}`]?.length), names = MEALS.filter((_, j) => on[j]);
      return `<td><button type="button" class="${d === L.today() ? 'now' : ''} ${d.slice(0, 7) === m ? '' : 'out'}" ${attrs('day', d)} aria-pressed="${d === day}" aria-label="${L.showDate(d, { day: 'numeric', month: 'long' })}, ${names.join(', ') || 'nessun pasto'}">${+d.slice(8)}<span class="dots">${on.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</span></button></td>`;
    }).join('')}</tr>`);
  }
  return `<section><table class="month"><thead><tr><th scope="col">Turno</th>${DAYS.map(d => `<th scope="col">${d.slice(0, 3)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table><p class="soft small">I tre punti sono colazione, pranzo e cena: pieni quando il pasto è deciso.</p></section>`;
}
function menuView() {
  const key = weekKey(), day = L.addDays(key, weekday);
  const bar = month ? `<div class="week">${ic('back', 'Mese precedente', 'month', -1)}<p>${cap(L.showDate(day, { month: 'long', year: 'numeric' }))}</p>${ic('next', 'Mese successivo', 'month', 1)}</div>` : weekBar();
  return header('Menù', btn(month ? 'Vedi settimana' : 'Vedi calendario', 'calendar'), bar) + `<main>${notices()}${month ? monthGrid(day) : ''}${shiftBar(key)}${month ? dayBlock(key, weekday) : DAYS.map((_, d) => dayBlock(key, d)).join('')}</main>`;
}

function pickView([, key, slot]) {
  const [d, m] = slot.split('-').map(Number), q = st().q || '';
  const found = data.recipes.filter(r => matches(r, q)).sort((a, b) => b.meals.includes(m) - a.meals.includes(m) || byName(a, b));
  const rest = L.leftoversFor(data, key, slot).filter(b => found.some(r => r.id === b.recipe));
  return sub(`${MEALS[m]} di ${low(DAYS[d])}`) + `<main>${field('Cerca, o scrivi «pizza fuori»', 'q', q, 'data-i="q" type="search" enterkeyhint="search"')}${live('found', `<ul>${
    rest.map((b, i) => `<li class="rest"><button type="button" class="item" ${attrs('putRest', i)}>Avanzi: ${E(L.recipe(data, b.recipe).name)}<span>${count(b.left, 'porzione', 'porzioni')}, ${low(MEALS[b.meal])} di ${low(DAYS[L.weekday(b.date)])} ${+b.date.slice(8)}</span></button></li>`).join('')
  }${found.map(r => recipeItem(r, 'put')).join('')}${q.trim() ? `<li><button type="button" class="item" ${attrs('putText')}>Scrivi solo «${E(q.trim())}»<span>Senza ricetta: non entra nella spesa</span></button></li>` : ''}</ul>${!found.length && !q.trim() ? soft('Non hai ancora ricette. Puoi comunque scrivere il nome di un piatto qui sopra.') : ''}`, 'class="wide"')}</main>`;
}

const spare = n => n > 0 ? soft(n === 1 ? 'Ne avanza 1 porzione: la trovi fra gli avanzi quando scegli i pasti successivi.' : `Ne avanzano ${n} porzioni: le trovi fra gli avanzi quando scegli i pasti successivi.`) : '';
function ingredients(r, portions, choices) {
  const lines = L.parseLines(r.ingredients);
  return lines.length ? `<section><h2>Ingredienti</h2><ul>${lines.map(a => `<li>${(choices ? [L.pick(a, choices)] : a).map((i, n) => `<div class="line"><span>${E(n ? 'oppure ' + i.name : cap(i.name))}</span><b>${quantity(i.qty === null ? null : i.qty * portions / Math.max(1, r.portions), i.unit)}</b></div>`).join('')}</li>`).join('')}</ul></section>` : '';
}
function nutrition(r, choices = []) {
  if (!r.ingredients.trim()) return '';
  const n = L.recipeNutrients(data, r, choices), open = st().detail;
  return `<div class="box wide"><p class="soft small">Una porzione, stima</p><p class="big">${kcal(n)}</p><p>${macros(n)}</p>
    ${n.missing.length ? `<p class="err">Non conta: ${E(n.missing.join(', '))}</p>` : ''}${n.assumed.length ? `<p class="soft small">${E(cap(n.assumed.join(' e ')))} q.b.: conto un cucchiaio a porzione</p>` : ''}
    ${btn(open ? 'Nascondi il dettaglio' : 'Dettaglio e correzioni', 'detail', undefined, 'txt')}
    ${open ? `<ul class="wide">${L.chosen(r, choices).map(i => { const x = L.ingredientNutrients(data, r, i); return `<li><button type="button" class="item line" ${attrs('go', 'valori/' + encodeURIComponent(i.name))}><b>${E(cap(i.name))}</b><b>${x.missing.length ? 'inserisci' : i.qty === null && !x.kcal ? 'q.b.' : Math.round(x.kcal) + ' kcal'}</b></button></li>`; }).join('')}</ul><p class="soft small">Tocca un ingrediente per correggerlo con i valori dell'etichetta.</p>` : ''}</div>`;
}
const steps = r => r.steps.trim() ? `<section><h2>Preparazione</h2><p class="pre">${E(r.steps)}</p></section>` : '';

const current = () => { const [, key, slot, i] = parts(); return { key, slot, i: +i, dish: L.dishes(data, key, slot)[+i] }; };
function dishView() {
  const { key, slot, i, dish: x } = current();
  if (!x) return null;
  const r = L.recipe(data, x.recipe), [d, m] = slot.split('-').map(Number);
  let body = '';
  if (r) {
    const cooked = L.cookedPortions(x, r), eat = `<section><h2>Quanto ne mangi</h2>${stepper(x.portions, x.cooked ? cooked : 99)}</section>`;
    if (x.leftover) body = soft(L.isOrphan(data, key, slot, i) ? 'Nel menù non restano abbastanza avanzi di questo piatto: cucinalo intero in un pasto precedente, oppure riduci le porzioni.' : 'Sono avanzi: contano per le calorie, non per la spesa.') + eat;
    else if (x.cooked) body = soft('Cucinato: gli ingredienti sono stati tolti dalla dispensa.') + btn('Non l\'ho cucinato', 'uncook') + (cooked > 1 && x.whole ? eat + spare(cooked - x.portions) : '');
    else {
      const all = L.cookedPortions({ ...x, whole: true }, r);
      body = btn('L\'ho cucinato', 'cook', undefined, 'go') + eat + (r.portions > 1 ? `<section><h2>Quanto ne cucini</h2><div class="chips wrap">${
        chip(all === r.portions ? `Tutta la ricetta, per ${all}` : `${all / r.portions} volte la ricetta, per ${all}`, x.whole, 'whole', 1)}${chip(x.portions === 1 ? 'Solo 1 porzione' : `Solo ${x.portions} porzioni`, !x.whole, 'whole', '')}</div>${spare(cooked - x.portions)}</section>` : '')
        + L.parseLines(r.ingredients).filter(a => a.length > 1).map(a => `<section><h2>Scegli tra</h2><div class="chips wrap">${a.map(o => chip(cap(o.name), L.pick(a, x.choices) === o, 'choose', JSON.stringify([a.map(y => y.name), o.name]))).join('')}</div></section>`).join('');
    }
    body += (x.leftover ? '' : ingredients(r, cooked, x.choices)) + nutrition(r, x.choices) + steps(r);
  }
  return sub(dishTitle(x), '', `<p>${MEALS[m]} di ${low(DAYS[d])}</p>`) + `<main>${body}<div class="row">${btn('Togli dal menù', 'dropDish')}${r ? btn('Modifica ricetta', 'go', 'modifica/' + r.id, 'txt') : ''}</div></main>`;
}

// ---- Ricette ----

function recipesView() {
  const q = st().q || '', found = data.recipes.filter(r => matches(r, q)).sort(byName);
  return header('Ricettario', btn('Importa', 'go', 'importa') + btn('Copia', 'go', 'copia')) + `<main>${notices()}${btn('Nuova ricetta', 'go', 'nuova', 'go')}${data.recipes.length
    ? field('Cerca per nome o ingrediente', 'q', q, 'data-i="q" type="search" enterkeyhint="search"') + live('found', found.length ? `<ul>${found.map(r => recipeItem(r, 'recipe')).join('')}</ul>` : soft('Nessuna ricetta trovata.'), 'class="wide"')
    : `<section><h2>Il ricettario è vuoto</h2>${soft('Comincia da un piatto che fai spesso: bastano il nome e gli ingredienti.')}${soft('Con «Importa» le prendi da una foto o da un testo copiato.')}</section>`}</main>`;
}
function recipeView([, id]) {
  const r = L.recipe(data, id);
  if (!r) return null;
  const n = st().portions ||= r.portions;
  return sub(r.name) + `<main>${about(r) ? soft(about(r)) : ''}${stepper(n)}${ingredients(r, n)}${nutrition(r)}${steps(r)}<div class="row">${btn('Modifica', 'go', 'modifica/' + id, 'go')}${btn('Elimina', 'deleteRecipe', id, 'txt')}</div></main>`;
}

/** Quello che si scrive in una ricetta resta come bozza finché non si salva o si scarta. */
const blank = old => ({ id: old?.id || '', name: old?.name || '', meals: old?.meals || [], portions: String(old?.portions || 1), minutes: String(old?.minutes ?? ''), ingredients: old?.ingredients || '', steps: old?.steps || '' });
function editState(id = '') {
  const s = st();
  if (!s.form) {
    const old = L.recipe(data, id);
    if (id && !old) return null;
    const draft = load(DRAFT);
    s.form = blank(old);
    if (draft?.id === id) { s.form = { ...s.form, ...draft }; s.resumed = !draft.imported; }
  }
  return s;
}
const readLines = f => {
  const l = L.parseLines(f.ingredients);
  return l.length ? `<h2>Letti così, con il reparto</h2>${l.flatMap((a, x) => a.map((i, n) => `<div class="line"><span>${E((n ? 'oppure ' : '') + i.name)}, <b>${quantity(i.qty, i.unit)}</b></span>${depSelect(`dep-${x}-${n}`, L.dep(data, i.name), i.name, 'dep')}</div>`)).join('')}` : '';
};
function editView([, id]) {
  const s = editState(id);
  if (!s) return null;
  const f = s.form;
  return sub(id ? 'Modifica ricetta' : 'Nuova ricetta', live('save', btn('Salva', 'saveRecipe', undefined, '', f.name.trim() ? '' : 'disabled'))) + `<main>
    ${s.resumed ? `<div class="box wide"><p>Ho ripreso quello che avevi scritto senza salvare.</p>${btn(id ? 'Scarta le modifiche' : 'Ricomincia da vuota', 'dropDraft', undefined, 'txt')}</div>` : ''}
    ${field('Nome', 'f-name', f.name, 'data-f="name" autocapitalize="sentences"')}
    <div class="chips wrap" role="group" aria-label="Quando la mangi">${MEALS.map((m, i) => chip(m, f.meals.includes(i), 'meal', i)).join('')}</div>
    <div class="two wide">${field('Porzioni', 'f-portions', f.portions, 'data-f="portions" inputmode="numeric" maxlength="2"')}${field('Minuti', 'f-minutes', f.minutes, 'data-f="minutes" inputmode="numeric" maxlength="3"')}</div>
    <label class="f">Ingredienti, uno per riga<textarea id="f-ingredients" data-f="ingredients" rows="6" placeholder="300 g pollo oppure 4 uova&#10;2 zucchine&#10;sale q.b.">${E(f.ingredients)}</textarea></label>
    <p class="soft small">Scrivi «oppure» tra due ingredienti intercambiabili.</p>
    ${live('read', readLines(f), 'class="wide"')}
    <label class="f">Preparazione (facoltativa)<textarea id="f-steps" data-f="steps" rows="5">${E(f.steps)}</textarea></label></main>`;
}

function importView() {
  const text = st().text || '', ready = L.parseRecipes(text), old = new Set(data.recipes.map(r => low(r.name))), fresh = ready.filter(r => !old.has(low(r.name)));
  const result = ready.length > 1
    ? `<ul>${ready.map(r => { const n = L.parseLines(r.ingredients).length; return `<li><div class="item">${E(r.name)}<span>${old.has(low(r.name)) ? 'già nel ricettario, non la aggiungo' : count(n, 'ingrediente', 'ingredienti') + ((r.name + r.ingredients + r.steps).includes('[?]') ? ', da controllare: ci sono parti illeggibili' : '')}</span></div></li>`; }).join('')}</ul>${btn(`Aggiungi ${count(fresh.length, 'ricetta', 'ricette')}`, 'addAll', undefined, 'go', fresh.length ? '' : 'disabled')}`
    : btn('Controlla e salva', 'checkText', undefined, 'go', text.trim() ? '' : 'disabled');
  return sub('Importa una ricetta') + `<main>
    <section><h2>Da una foto</h2><ol><li>Copia la richiesta.</li><li>Incollala in Claude o ChatGPT insieme alle foto: anche più ricette per pagina, o una ricetta su più pagine.</li><li>Copia la risposta e incollala qui sotto.</li></ol><div>${btn('Copia la richiesta', 'copyRequest', undefined, 'go')}</div></section><hr>
    <section><h2>Da un sito o da un testo</h2>${soft('Copia nome, ingredienti e preparazione dalla pagina e incollali qui.')}
    <label class="f">Testo incollato<textarea id="text" data-i="text" rows="7">${E(text)}</textarea></label>${live('ready', result, 'class="wide"')}</section></main>`;
}

// ---- Spesa ----

function shoppingLines(key) {
  const all = L.shopping(data, key);
  return {
    home: all.filter(i => i.covered).sort(byName),
    lines: [
      ...all.filter(i => !i.covered).map(i => ({ id: 'i:' + i.key, name: cap(i.name), qty: i.packs.length ? L.packText(i.packs, i.unit) : quantity(i.qty, i.unit, true), done: i.done, dep: L.dep(data, i.name), item: i })),
      ...data.staples.filter(s => s.state).map(s => ({ id: 's:' + s.name, name: cap(s.name), done: s.cart, dep: L.dep(data, s.name), staple: s })),
      ...data.extras.map(e => ({ id: 'e:' + e.id, name: cap(e.text), done: e.done, dep: e.dep || L.dep(data, e.text), extra: e })),
    ],
  };
}
const groupsOf = lines => DEPS.map(d => [d, lines.filter(x => x.dep === d).sort(byName)]).filter(g => g[1].length);
function lineRow(key, x) {
  const i = x.item, packed = i?.packs.length, had = x.done && i && i.qty !== null ? L.week(data, key).ticked[i.key] : undefined;
  let info = '';
  if (packed) info = `<span class="p">${E(had !== undefined && had !== i.buy ? 'Preso: ' + quantity(had, i.unit) : x.qty)}</span><small>${i.qty === 1 ? 'ne serve 1' : 'ne servono ' + quantity(i.qty, i.unit)}</small>`;
  else if (had > i?.qty + 1e-6) info = `<small>Preso: ${quantity(had, i.unit)}</small>`;
  const note = i?.home || x.staple && low(STATES[x.staple.state]);
  return `<li class="buy"><label><input type="checkbox" id="t-${E(x.id)}" data-c="tick" data-v="${E(x.id)}" ${x.done ? 'checked' : ''}><span>${E(x.name)}${info}${note ? `<small>${E(note)}</small>` : ''}</span>${x.qty && !packed ? `<b>${E(x.qty)}</b>` : ''}</label>${
    i && i.qty !== null ? ic('more', 'Quantità e formati: ' + x.name, 'go', `quanto/${key}/${encodeURIComponent(i.name)}`) : ''}${x.extra ? ic('close', 'Togli ' + x.name, 'dropExtra', x.extra.id) : ''}</li>`;
}
function shoppingView() {
  const key = weekKey(), { home, lines } = shoppingLines(key), checks = L.toCheck(data, key), groups = groupsOf(lines), done = lines.filter(x => x.done).length;
  const shown = groups.some(g => g[0] === filter) ? filter : '', left = l => l.filter(x => !x.done).length, s = st(), text = s.extra || '';
  return header('Lista della spesa', done < lines.length ? ic('share', 'Condividi la lista', 'share') : '', weekBar() + (lines.length ? `<progress value="${done}" max="${lines.length}" aria-hidden="true"></progress><p>${done} di ${lines.length} nel carrello</p>` : '')) + `<main>
    ${checks.length ? `<div class="box wide"><h2>Da controllare</h2><p class="soft">Servono per il menù: ce n'è ancora?</p>${checks.map(c => `<div class="line ask wide"><span><b>${E(cap(c.name))}</b><br><span class="soft small">${L.boughtText(c)}</span></span>${btn('Ce n\'è', 'have', c.name, '', `aria-label="Ce n'è: ${E(c.name)}"`)}${btn('Aggiungi', 'need', c.name, '', `aria-label="Aggiungi alla spesa: ${E(c.name)}"`)}</div>`).join('')}${checks.length > 1 ? btn('Ce li ho tutti', 'haveAll') : ''}</div>` : ''}
    ${groups.length ? `<div class="chips" role="group" aria-label="Reparti">${chip(`Tutti ${lines.length - done}`, !shown, 'filter', '')}${groups.map(([d, l]) => chip(`${d} ${left(l) || '✓'}`, shown === d, 'filter', d)).join('')}</div>`
      : soft(home.length || checks.length ? 'Hai già in casa tutto quello che serve per questa settimana.' : 'Scegli le ricette nel menù di questa settimana e gli ingredienti compariranno qui.')}
    ${lines.some(x => x.done && !x.extra) ? btn('Metti in dispensa quello che ho preso', 'storeBought', undefined, 'go') : ''}
    ${groups.filter(([d]) => !shown || d === shown).map(([d, l]) => `<section class="dep"><h2>${d}<small>${left(l) ? left(l) + ' da prendere' : 'completo'}</small></h2><ul>${l.map(x => lineRow(key, x)).join('')}</ul></section>`).join('')}
    ${home.length && !shown ? `<section><h2>Già in casa</h2><ul>${home.map(i => `<li class="line soft"><span>${E(cap(i.name))}</span><span>${E(i.home.replace('in casa: ', ''))}</span></li>`).join('')}</ul></section>` : ''}
    <form data-s="addExtra"><h2>Aggiungi altro</h2>${field('Per esempio detersivo piatti', 'extra', text, 'data-i="extra" enterkeyhint="done" autocapitalize="sentences"')}${live('extraGo', `<div class="row">${text.trim() ? depSelect('extraDep', s.dep || L.dep(data, text), text, 'extraDep') : ''}<button class="go" ${text.trim() ? '' : 'disabled'}>Aggiungi</button></div>`)}</form>
    ${data.extras.some(e => e.done) ? btn('Togli gli articoli a mano già presi', 'clearExtras', undefined, 'txt') : ''}</main>`;
}

const amount = (id, label, button) => `<form class="amount" data-s="${id}">${field(label, id, st()[id] || '', `data-i="${id}" enterkeyhint="done"`)}${live(id + 'Go', `<button class="go" ${(st()[id] || '').trim() ? '' : 'disabled'}>${button}</button>`)}</form>${st().bad === id ? '<p class="err">Scrivi una quantità come 500 g, 1 l oppure 6</p>' : ''}`;
const wanted = (key, name) => L.shopping(data, key).find(i => i.name === name && i.qty !== null && !i.covered);
function buyView([, key, name]) {
  const i = wanted(key, name), p = L.packs(data, name), s = st();
  if (i?.done && s.had === undefined) s.had = quantity(L.week(data, key).ticked[i.key], i.unit);
  return sub(cap(name)) + `<main>${i ? `<p>Per il menù ne ${i.qty === 1 ? 'serve' : 'servono'} ${quantity(i.qty, i.unit, !i.packs.length)}.${i.packs.length ? ` Da comprare: ${L.packText(i.packs, i.unit)}.` : ''}</p>
    <section><h2>Quanto ne hai preso</h2>${amount('had', 'Per esempio 1 kg', 'Salva')}${soft('Serve solo se hai preso un formato diverso: in dispensa andrà questa quantità.')}</section><hr>` : ''}
    <section><h2>Formati in vendita</h2>${p ? `<ul>${[...p.sizes].sort((a, b) => a - b).map(x => { const t = (p.unit ? '' : 'Da ') + quantity(x, p.unit); return `<li class="line"><b>${t}</b>${ic('close', 'Togli il formato ' + t, 'dropPack', x)}</li>`; }).join('')}</ul>` : soft('Nessun formato: si compra sfuso, a peso o a pezzi.')}
    ${amount('pack', 'Nuovo formato, per esempio 500 g', 'Aggiungi')}${p ? btn('Si compra sfuso, senza formati', 'loose', undefined, 'txt') : ''}${soft('I formati valgono per tutte le settimane.')}</section></main>`;
}

// ---- Dispensa ----

const EVERY = [[14, '2 settimane'], [30, '1 mese'], [60, '2 mesi'], [90, '3 mesi'], [180, '6 mesi'], [365, '1 anno']];
const stockText = s => s.qty === null ? 'c\'è' : quantity(s.qty, s.unit);
function pantryView() {
  const text = st().stock || '', i = L.parseLines(text)[0]?.[0];
  const hint = staples ? 'Quello che usi a occhio, senza contarlo' : i ? `${i.name}: ${L.isStaple(data, i.name) ? 'va nei consumabili' : stockText(i)}` : 'Senza quantità vuol dire solo «ce n\'è»';
  const add = `<form class="amount" data-s="addStock">${field(staples ? 'Aggiungi un consumabile' : 'Cosa hai in casa', 'stock', text, `data-i="stock" enterkeyhint="done" placeholder="${staples ? 'origano' : '500 g riso'}"`)}${live('stockGo', `<button class="go" ${i ? '' : 'disabled'}>Aggiungi</button>`)}</form>${live('hint', `<p class="soft small">${E(hint)}</p>`)}`;
  let body;
  if (staples) {
    const all = L.allStaples(data);
    body = all.length ? `<ul>${all.map(s => {
      const known = s.state || s.next;
      return `<li><button type="button" class="item line" ${attrs('go', 'consumabile/' + encodeURIComponent(s.name))}><b>${E(cap(s.name))}</b><span>${known ? L.boughtText(s) : 'da segnare'}</span>${icon('more')}</button><div class="chips">${STATES.map((t, n) => chip(t, known && s.state === n, 'state', `${n}/${s.name}`, `aria-label="${E(s.name)}: ${t}"`)).join('')}</div></li>`;
    }).join('')}</ul>` : soft('Qui compariranno da soli sale, olio e spezie delle tue ricette.');
  } else body = data.pantry.length ? DEPS.map(d => [d, data.pantry.map((s, n) => ({ ...s, n })).filter(s => L.dep(data, s.name) === d).sort(byName)]).filter(g => g[1].length).map(([d, l]) => `<section class="dep"><h2>${d}</h2><ul>${l.map(s => `<li class="buy"><button type="button" class="item line" ${attrs('go', 'scorta/' + s.n)}><b>${E(cap(s.name))}</b><b>${stockText(s)}</b></button>${ic('close', 'Togli ' + s.name, 'dropStock', s.n)}</li>`).join('')}</ul></section>`).join('')
    : soft('La dispensa è vuota. Puoi scrivere qui le scorte, oppure lasciarla riempire da sola: nella Spesa, quando hai finito, tocca «Metti in dispensa».');
  return header('Dispensa', '', `<p>${staples ? 'Condimenti e spezie: segna quando stanno finendo' : 'Quello che hai in casa non finisce nella spesa'}</p>`) + `<main><div class="row">${chip('Scorte', !staples, 'staples', '')}${chip('Consumabili', staples, 'staples', 1)}</div>${add}${body}</main>`;
}
function stockView([, n]) {
  const s = data.pantry[n];
  if (!s) return null;
  if (st().left === undefined) st().left = s.qty === null ? '' : quantity(s.qty, s.unit);
  return sub(cap(s.name)) + `<main><form data-s="left"><div class="amount">${field('Quantità in casa', 'left', st().left, 'data-i="left" enterkeyhint="done"')}<button class="go">Salva</button></div></form>${st().bad === 'left' ? '<p class="err">Scrivi per esempio 500 g, 1 l oppure 3</p>' : soft('Vuoto vuol dire solo «ce n\'è».')}${btn('Sposta tra i consumabili', 'toStaples', n, 'txt')}</main>`;
}
function stapleView([, name]) {
  const s = L.staple(data, name);
  return sub(cap(name)) + `<main><section><p>Se è nel menù, chiedimi se ce n'è ancora dopo:</p><div class="chips wrap">${EVERY.map(([d, t]) => chip(t, s.days === d, 'every', d)).join('')}</div></section>${btn('L\'ho comprato oggi', 'boughtToday')}${btn('Conta le quantità, come le altre scorte', 'countIt', undefined, 'txt')}${data.staples.some(x => x.name === name) ? btn('Togli', 'dropStaple', undefined, 'txt') : ''}</main>`;
}
const VALUES = [['kcal', 'Calorie (kcal)'], ['protein', 'Proteine (g)'], ['carbs', 'Carboidrati (g)'], ['fat', 'Grassi (g)'], ['piece', 'Peso di un pezzo (g), se si conta a pezzi']];
function foodView([, name]) {
  const s = st();
  if (!s.values) { const f = L.food(data, name) || {}; s.values = Object.fromEntries(VALUES.map(([k]) => [k, f[k] == null ? '' : String(f[k]).replace('.', ',')])); }
  return sub(cap(name)) + `<main><form data-s="food"><p>Valori per 100 g, come in etichetta</p>${VALUES.map(([k, t]) => field(t, 'v-' + k, s.values[k], `data-n="${k}" inputmode="decimal" maxlength="6"`)).join('')}${s.bad === 'food' ? '<p class="err">Controlla i numeri: le calorie servono sempre.</p>' : ''}<div><button class="go">Salva</button></div></form>${name in data.foods ? btn('Torna alla stima dell\'app', 'dropFood', undefined, 'txt') : ''}</main>`;
}

// ---- Copia di sicurezza ----

function backupView() {
  const s = st();
  return sub('Copia di sicurezza') + `<main>${soft('I dati stanno solo su questo telefono. Salva ogni tanto ricette, menù, spesa e dispensa in un file, per esempio in File, iCloud o Drive.')}
    ${soft(info.backup ? `Ultima copia: ${L.showDate(info.backup, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Non hai ancora salvato una copia.')}
    ${btn('Salva una copia', 'backup', undefined, 'go')}<hr>
    <section><h2>Ripristina una copia</h2><label class="f">Scegli il file<input type="file" id="file" data-c="file" accept=".json,application/json"></label>
    ${s.restored ? `<div class="box"><p>La copia contiene ${count(s.restored.recipes.length, 'ricetta', 'ricette')} e sostituisce tutto quello che c'è ora nell'app.</p><div class="row">${btn('Ripristina', 'restore', undefined, 'go')}${btn('Annulla', 'noRestore')}</div></div>` : ''}</section></main>`;
}
async function saveFile(text, name) {
  const file = new File([text], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
async function copy(text, message) {
  try { await navigator.clipboard.writeText(text); say(message); } catch { st().copy = text; render(); }
}

// ---- Disegno ----

const VIEWS = { menu: menuView, ricette: recipesView, spesa: shoppingView, dispensa: pantryView, scegli: pickView, piatto: dishView, ricetta: recipeView, nuova: editView, modifica: editView, importa: importView, quanto: buyView, scorta: stockView, consumabile: stapleView, valori: foodView, copia: backupView };
function html() {
  if (blocked) return `${header('Menù e spesa')}<main><p>${E(blocked)}</p>${btn('Salva il file dei dati', 'rescue')}${newVersion ? btn('Aggiorna', 'upgrade', undefined, 'go') : ''}</main>`;
  const p = parts(), name = Object.hasOwn(VIEWS, p[0]) ? p[0] : tab;
  if (TABS.includes(name)) tab = name;
  const h = VIEWS[name](p);
  if (h === null) return null;
  const text = st().copy;
  return `<div class="${TABS.includes(name) ? 'tabs' : 'screen'}">${h}${TABS.includes(name) ? nav() : ''}</div>`.replace('<main>', () => '<main>' + (text ? `<div class="box wide"><p>Tieni premuto sul testo per copiarlo.</p><textarea class="wide" rows="8" readonly aria-label="Testo da copiare">${E(text)}</textarea>${btn('Chiudi', 'closeCopy')}</div>` : ''));
}
function render() {
  const h = html();
  if (h === null) { back(); return; }
  const was = document.activeElement, chips = [...document.querySelectorAll('.chips')].map(c => c.scrollLeft);
  const find = was?.id ? '#' + CSS.escape(was.id) : was?.dataset?.a ? `[data-a="${was.dataset.a}"]` + (was.dataset.v === undefined ? '' : `[data-v="${CSS.escape(was.dataset.v)}"]`) : null;
  const sel = was?.selectionStart, y = scrollY;
  $('#app').className = '';
  $('#app').innerHTML = h;
  $('#app').className = $('#app > .tabs') ? 'tabs' : '';
  document.querySelectorAll('.chips').forEach((c, i) => { c.scrollLeft = chips[i] || 0; });
  scrollTo(0, y);
  const now = find && $(find);
  if (now) { now.focus({ preventScroll: true }); if (typeof sel === 'number') try { now.setSelectionRange(sel, sel); } catch {} }
}
/** Mentre si scrive cambiano solo le parti segnate, così la tastiera non si chiude. */
function refresh() {
  const t = document.createElement('template');
  t.innerHTML = html() || '';
  t.content.querySelectorAll('[data-live]').forEach(n => { const o = document.getElementById(n.id); if (o && o.innerHTML !== n.innerHTML) o.innerHTML = n.innerHTML; });
}

// ---- Azioni ----

const setOffset = d => { offset = Math.round(L.daysBetween(L.monday(), L.monday(0, d)) / 7); weekday = L.weekday(d); };
function put(dish) {
  const [, key, slot] = parts(), n = L.dishes(data, key, slot).length, r = L.recipe(data, dish.recipe);
  // La prima volta si apre il piatto per scegliere se cucinarlo intero; poi l'app ricorda la scelta.
  const first = r && r.whole === null && r.portions > 1, choice = r && !dish.leftover && L.parseLines(r.ingredients).some(a => a.length > 1);
  const change = d => { if (first) L.recipe(d, r.id).whole = true; L.addDish(d, key, slot, dish); };
  const before = JSON.stringify(data);
  change(data);
  saved = store(KEY, data);
  say('Aggiunto al menù', before);
  if (choice || first) swap('piatto', key, slot, n); else back();
}
/** Cambia i dati e poi torna indietro, senza ridisegnare la schermata che si chiude. */
function finish(message, change) {
  const before = JSON.stringify(data);
  change(data); L.settle(data); saved = store(KEY, data);
  if (message) say(message, before); else hush();
  back();
}
const setDish = change => update(null, d => { const { key, slot, i } = current(); change(L.dishes(d, key, slot)[i], d); });
const slotOf = v => { const [key, slot, i] = v.split('/'); return [key, slot, +i]; };

const A = {
  back, undo() { const b = toast?.before; hush(); if (!b) return; data = L.readData(JSON.parse(b)); saved = store(KEY, data); render(); },
  tab(v) { if (tab !== v || parts()[0] !== v) { hush(); tab = v; swap(v); } else scrollTo(0, 0); },
  go(v) { go(...v.split('/').map(decodeURIComponent)); },
  later() { info.later = L.today(); store(INFO, info); render(); },
  upgrade() { newVersion?.postMessage('aggiorna'); },
  rescue() { saveFile(localStorage.getItem(KEY) || '', 'menu-spesa-da-recuperare.json'); },
  closeCopy() { delete st().copy; render(); },

  week(v) { offset += +v; render(); },
  calendar() { month = !month; render(); },
  month(v) { const [y, m] = L.addDays(weekKey(), weekday).split('-').map(Number); setOffset(new Date(Date.UTC(y, m - 1 + +v, 1)).toISOString().slice(0, 10)); render(); },
  day(v) { setOffset(v); render(); },
  shift(v) { update(null, d => { const w = L.editWeek(d, weekKey()); w.shift = w.shift === +v ? 0 : +v; }); },
  template() { update('Menù tipo inserito', d => { const w = L.editWeek(d, weekKey()); w.dishes = L.fresh(d.templates[w.shift]); }); },
  copyWeek() { update('Settimana copiata', d => { L.editWeek(d, weekKey()).dishes = L.fresh(L.week(d, L.addDays(weekKey(), -7)).dishes); }); },
  saveTemplate() { const w = L.week(data, weekKey()); update(`Menù tipo del ${low(SHIFTS[w.shift])} salvato`, d => { d.templates[w.shift] = L.fresh(w.dishes); }); },
  pick(v) { go('scegli', ...v.split('/')); },
  dish(v) { go('piatto', ...v.split('/')); },
  removeDish(v) { update('Tolto dal menù', d => L.removeDish(d, ...slotOf(v))); },
  put(v) { put({ recipe: v, whole: L.recipe(data, v).whole ?? true }); },
  putRest(v) { const [, key, slot] = parts(), b = L.leftoversFor(data, key, slot).filter(x => matches(L.recipe(data, x.recipe), st().q))[v]; put({ recipe: b.recipe, leftover: true, choices: [...b.choices] }); },
  putText() { put({ text: st().q.trim() }); },
  portions(v) {
    if (parts()[0] === 'ricetta') { st().portions = Math.max(1, Math.min(99, st().portions + +v)); render(); return; }
    setDish((x, d) => { const top = x.cooked ? L.cookedPortions(x, L.recipe(d, x.recipe)) : 99; x.portions = Math.max(1, Math.min(top, x.portions + +v)); });
  },
  whole(v) { setDish((x, d) => { x.whole = !!v; L.recipe(d, x.recipe).whole = !!v; }); },
  choose(v) { const [all, one] = JSON.parse(v); setDish(x => { x.choices = [...x.choices.filter(c => !all.includes(c)), one]; }); },
  cook() { const { key, slot, i } = current(); finish('Tolto dalla dispensa quello che hai usato', d => L.cook(d, key, slot, i)); },
  uncook() { const { key, slot, i } = current(); update(null, d => L.uncook(d, key, slot, i)); },
  dropDish() { const { key, slot, i } = current(); finish('Tolto dal menù', d => L.removeDish(d, key, slot, i)); },
  detail() { st().detail = !st().detail; render(); },

  recipe(v) { go('ricetta', v); },
  deleteRecipe(v) { finish('Ricetta eliminata', d => L.deleteRecipe(d, v)); },
  meal(v) { const f = st().form; f.meals = MEALS.map((_, i) => i).filter(i => f.meals.includes(i) !== (i === +v)); store(DRAFT, f); render(); },
  dropDraft() { localStorage.removeItem(DRAFT); states[level()] = {}; render(); },
  saveRecipe() {
    const f = st().form, int = s => /^\d+$/.test(s.trim()) ? +s : null;
    if (!f.name.trim()) return;
    const r = L.newRecipe({ ...L.recipe(data, f.id), id: f.id || L.newId(), name: f.name.trim(), meals: f.meals, portions: Math.max(1, int(f.portions) ?? 1), minutes: int(f.minutes), ingredients: f.ingredients.trim(), steps: f.steps.trim() });
    finish('Ricetta salvata', d => L.saveRecipe(d, r));
    if (saved) localStorage.removeItem(DRAFT);
  },
  copyRequest() { copy(AI_REQUEST, 'Richiesta copiata'); },
  checkText() {
    const t = st().text, r = L.parseRecipes(t)[0] || L.recipeFromText(t);
    store(DRAFT, { ...blank(r), id: '', imported: true });
    swap('nuova');
  },
  addAll() {
    const old = new Set(data.recipes.map(r => low(r.name))), l = L.parseRecipes(st().text).filter(r => !old.has(low(r.name)));
    finish(l.length === 1 ? '1 ricetta aggiunta' : `${l.length} ricette aggiunte`, d => l.forEach(r => L.saveRecipe(d, r)));
  },

  filter(v) { filter = v; render(); },
  have(v) { update(`Segnato: ${v} in casa`, d => L.setStaple(d, v, 0)); },
  need(v) { update('Aggiunto alla spesa', d => L.setStaple(d, v, 1)); },
  haveAll() { const l = L.toCheck(data, weekKey()); update('Segnati tutti in casa', d => l.forEach(s => L.setStaple(d, s.name, 0))); },
  storeBought() { update('Messo in dispensa', d => L.storeBought(d, weekKey())); },
  dropExtra(v) { update('Tolto dalla lista', d => { d.extras = d.extras.filter(e => e.id !== v); }); },
  clearExtras() { update('Articoli presi tolti', d => { d.extras = d.extras.filter(e => !e.done); }); },
  async share() {
    const text = groupsOf(shoppingLines(weekKey()).lines.filter(x => !x.done)).map(([d, l]) => d + '\n' + l.map(x => `- ${x.name}${x.qty ? ': ' + x.qty : ''}`).join('\n')).join('\n\n');
    if (navigator.share) try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    copy(text, 'Lista copiata');
  },
  dropPack(v) { update('Formato tolto', d => L.removePack(d, parts()[2], +v)); },
  loose() { const n = parts()[2]; update('Ora si compra sfuso', d => { d.packs[n] = { sizes: [], unit: L.packs(d, n).unit }; }); },

  staples(v) { staples = !!v; st().stock = ''; render(); },
  state(v) { const [n, ...name] = v.split('/'), s = name.join('/'); update(+n ? `${cap(s)} nella spesa` : null, d => L.setStaple(d, s, +n)); },
  dropStock(v) { update('Tolto dalla dispensa', d => d.pantry.splice(+v, 1)); },
  toStaples(v) { const { name } = data.pantry[v]; finish('Spostato tra i consumabili', d => L.makeStaple(d, name)); },
  every(v) { update(null, d => L.stapleEvery(d, parts()[1], +v)); },
  boughtToday() { finish('Segnato come comprato oggi', d => L.boughtStaple(d, parts()[1])); },
  countIt() { finish('Spostato tra le scorte', d => L.countInstead(d, parts()[1])); },
  dropStaple() { const n = parts()[1]; finish('Tolto dai consumabili', d => { d.staples = d.staples.filter(s => s.name !== n); }); },
  dropFood() { const n = parts()[1]; finish('Valori salvati', d => { delete d.foods[n]; }); },

  async backup() {
    if (await saveFile(JSON.stringify(data), `menu-spesa-${L.today()}.json`)) { info = { ...info, backup: L.today(), later: null }; store(INFO, info); say('Copia pronta'); render(); }
  },
  restore() { const r = st().restored; delete st().restored; update('Copia ripristinata', () => { data = r; }); },
  noRestore() { delete st().restored; render(); },
};

/** Campi che cambiano con una scelta invece che con un tocco. */
const C = {
  tick(v, el) {
    const on = el.checked, id = v.slice(2);
    update(null, d => {
      if (v[0] === 's') L.editStaple(d, id).cart = on;
      else if (v[0] === 'e') d.extras.find(e => e.id === id).done = on;
      else { const t = L.editWeek(d, weekKey()).ticked, i = L.shopping(d, weekKey()).find(x => x.key === id); if (on) t[id] = i.buy ?? 0; else delete t[id]; }
    });
  },
  dep(v, el) { update(null, d => { d.deps[v] = el.value; }); },
  extraDep(v, el) { st().dep = el.value; },
  async file(v, el) {
    const s = st();
    try { s.restored = L.readData(JSON.parse(await el.files[0].text())); } catch { say('Questo file non è una copia dell\'app'); }
    render();
  },
};
const bad = id => { st().bad = id; render(); };
const F = {
  addExtra() { const s = st(), t = (s.extra || '').trim(); if (!t) return; const dep = s.dep || null; s.extra = ''; s.dep = null; update('Aggiunto alla lista', d => d.extras.push({ id: L.newId(), text: t, done: false, dep })); },
  had() {
    const [, key, name] = parts(), a = L.parseAmount(st().had || ''), i = wanted(key, name), q = a && i && L.convert(data, name, a.qty, a.unit, i.unit);
    if (q) finish('Segnato nel carrello', d => { L.editWeek(d, key).ticked[i.key] = q; }); else bad('had');
  },
  pack() {
    const n = parts()[2], a = L.parseAmount(st().pack || ''), p = a && L.packs(data, n);
    if (!a || p && L.convert(data, n, a.qty, a.unit, p.unit) === null) return bad('pack');
    st().pack = ''; st().bad = null;
    update('Formato aggiunto', d => L.addPack(d, n, a.qty, a.unit));
  },
  addStock() {
    const l = L.parseLines(st().stock || '').map(a => a[0]);
    if (!l.length) return;
    st().stock = '';
    update(staples ? 'Aggiunto ai consumabili' : 'Aggiunto alla dispensa', d => l.forEach(i => staples ? L.makeStaple(d, i.name) : L.addStock(d, i)));
  },
  left() {
    const n = +parts()[1], t = st().left.trim(), a = L.parseAmount(t);
    if (t && !a) return bad('left');
    finish(null, d => Object.assign(d.pantry[n], a || { qty: null, unit: '' }));
  },
  food() {
    const n = parts()[1], v = Object.fromEntries(Object.entries(st().values).map(([k, x]) => [k, x.trim() ? +x.replace(',', '.') : null]));
    if (v.kcal === null || Object.values(v).some(x => x !== null && !(x >= 0))) return bad('food');
    finish('Valori salvati', d => { d.foods[n] = { kcal: v.kcal, protein: v.protein || 0, carbs: v.carbs || 0, fat: v.fat || 0, piece: v.piece || null }; });
  },
};

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('change', e => { const { c, v } = e.target.dataset; if (c) C[c](v, e.target); });
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.s]?.(); });
document.addEventListener('input', e => {
  const { i, f, n } = e.target.dataset, s = st();
  if (i) { s[i] = e.target.value; if (i === 'extra') s.dep = null; } else if (n) s.values[n] = e.target.value; else if (f) { s.form[f] = e.target.value; store(DRAFT, s.form); } else return;
  refresh();
});
// Un'altra finestra della stessa app ha cambiato i dati.
addEventListener('storage', e => { if (e.key === KEY && e.newValue && !blocked) { open(); hush(); render(); } });
let shownDay = L.today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (shownDay !== L.today()) { shownDay = L.today(); render(); }
  registration?.update().catch(() => {});
});

// Se il telefono ha chiuso l'app a metà, si riparte dalla stessa schermata.
if (TABS.includes(history.state?.tab)) tab = history.state.tab;
if (!Object.hasOwn(VIEWS, parts()[0])) history.replaceState({ n: 0, tab }, '', path(tab));
render();

// ---- Aggiornamenti dell'app: si installano solo quando lo decide chi la usa ----

let registration = null;
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(r => {
    registration = r;
    const ready = w => { if (w && navigator.serviceWorker.controller) { newVersion = w; render(); } };
    ready(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); });
  }).catch(() => {});
}
