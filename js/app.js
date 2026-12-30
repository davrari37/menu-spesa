// Schermate dell'app. Le regole (spesa, avanzi, calorie…) stanno in logica.js.
import * as L from './logica.js';
import { DEPS, AI_REQUEST } from './tabelle.js';
import { THEMES, INK } from './temi.js';
import { drawCard } from './cartolina.js';

const LINK = 'https://davrari37.github.io/menu-spesa/';
const { MEALS, KINDS, SWEET, DRINK, OUT, DAYS, SHIFTS, STATES, COURSES, SCALES, cap, quantity } = L;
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

// ---- Aspetto: è una preferenza di questo telefono, non fa parte dei dati ----

const systemDark = matchMedia('(prefers-color-scheme: dark)');
function paint() {
  const dark = info.mode ? info.mode === 'scuro' : systemDark.matches, t = (THEMES[info.color] || THEMES.vino)[dark ? 'dark' : 'light'], root = document.documentElement;
  root.dataset.mode = dark ? 'dark' : 'light';
  for (const [k, v] of Object.entries({ top: t.top, red: t.act, on: t.on, lemon: t.accent, dot: dark ? t.accent : t.top, 'on-lemon': INK, 'dot-on': THEMES[info.color]?.light.top || THEMES.vino.light.top })) root.style.setProperty('--' + k, v);
  $('meta[name=theme-color]').content = t.top;
}
systemDark.addEventListener('change', paint);
paint();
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
let tab = info.list ? 'spesa' : 'menu', kind = '', offset = 0, month = false, weekday = L.weekday(L.today()), filter = '', staples = 0;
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
  cantina: 'M10 3h4v5l2 3v10H8V11l2-3z', star: 'M12 4l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z', settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M13 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0', spesa: 'M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6', dispensa: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const attrs = (a, v, x = '') => `data-a="${a}"${v === undefined ? '' : ` data-v="${E(v)}"`} ${x}`;
const btn = (label, a, v, cls = '', x = '') => `<button type="button" class="${cls}" ${attrs(a, v, x)}>${E(label)}</button>`;
const ic = (name, label, a, v, cls = '') => `<button type="button" class="ic ${cls}" ${attrs(a, v)} aria-label="${E(label)}">${icon(name)}</button>`;
const chip = (label, on, a, v, x = '') => btn(label, a, v, 'chip', `aria-pressed="${!!on}" ${x}`);
const header = (title, right = '', below = '') => `<header><div class="bar"><h1 tabindex="-1">${E(title)}</h1>${right}</div>${below}</header>`;
const stepBy = (n, act, one, many, max = 99) => `<div class="step"><button type="button" ${attrs(act, -1)} aria-label="Meno ${many}" ${n <= 1 ? 'disabled' : ''}>−</button><b>${count(n, one, many)}</b><button type="button" ${attrs(act, 1)} aria-label="Più ${many}" ${n >= max ? 'disabled' : ''}>+</button></div>`;
const sub = (title, right = '', below = '', id = '') => `<header class="sub"><div class="bar">${ic('back', 'Indietro', 'back')}<h1 tabindex="-1" ${id && `id="${id}" data-live`}>${E(title)}</h1>${right}</div>${below}</header>`;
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
const nav = () => `<nav aria-label="Sezioni">${(info.list ? ['spesa', 'dispensa', 'ricette', 'menu'] : TABS).map(k => [k, { menu: 'Menù' }[k] || cap(k)]).map(([k, t]) => `<button type="button" ${attrs('tab', k)} ${tab === k ? 'aria-current="page"' : ''}><span>${icon(k)}</span>${t}</button>`).join('')}</nav>`;

const kcal = n => `≈ ${Math.round(n.kcal).toLocaleString('it-IT', { useGrouping: 'always' })} kcal`;
const macros = n => `proteine ${Math.round(n.protein)} g · carboidrati ${Math.round(n.carbs)} g · grassi ${Math.round(n.fat)} g`;
const dishTitle = x => x.text || L.recipe(data, x.recipe)?.name || '';
const about = r => [r.meals.map(m => KINDS[m]).join(', '), r.minutes ? r.minutes + ' min' : ''].filter(Boolean).join(' · ');
const matches = (r, q) => low(r.name + ' ' + r.ingredients).includes(low((q || '').trim()));
const star = r => r.favorite ? '<i class="star" role="img" aria-label="Preferita">★</i> ' : '';
const recipeItem = (r, a) => `<li><button type="button" class="item" ${attrs(a, r.id)}>${star(r)}${E(r.name)}<span>${E(about(r))}</span></button></li>`;

// ---- Avvisi in alto ----

const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
let newVersion = null;
function notices() {
  const out = [];
  if (!saved) out.push(`<p><b>Il telefono non sta salvando i dati.</b> Libera un po' di spazio, oppure esci dalla navigazione privata.</p>${btn('Salva una copia', 'go', 'copia')}`);
  if (newVersion) out.push(`<p><b>C'è una versione nuova dell'app.</b> Le ricette e il menù restano al loro posto.</p>${btn('Aggiorna', 'upgrade', undefined, 'go')}`);
  if (apple && !installed) out.push('<p><b>Prima di iniziare, aggiungi l\'app alla schermata Home.</b> In Safari tocca Condividi, poi «Aggiungi alla schermata Home», e apri l\'app da lì. Quello che scrivi in questa pagina non passa all\'icona e può essere cancellato da Safari.</p>');
  if (info.list === undefined && !data.recipes.length && !data.extras.length) out.push(`<p><b>Come vuoi usare l'app?</b> Puoi partire dal menù della settimana, oppure usarla come lista della spesa e decidere al momento cosa cucinare. Si cambia quando vuoi nelle Impostazioni.</p><div class="row">${btn('Parto dal menù', 'useAs', '')}${btn('Uso la lista', 'useAs', 1)}</div>`);
  const last = info.later || info.backup || info.start;
  if (data.recipes.length > 2 && L.daysBetween(last, L.today()) >= (info.backup || info.later ? 30 : 7)) out.push(`<p><b>${info.backup ? 'È passato un po\' dall\'ultima copia di sicurezza.' : 'Non hai ancora fatto una copia di sicurezza.'}</b> Se perdi il telefono o cancelli l'app, è l'unico modo per riavere le ricette.</p><div class="row">${btn('Salva una copia', 'go', 'copia')}${btn('Più avanti', 'later', undefined, 'txt')}</div>`);
  return out.map(x => `<div class="box wide">${x}</div>`).join('');
}

// ---- Menù ----

const canon = o => JSON.stringify(Object.entries(L.fresh(L.planned(o))).sort(([a], [b]) => a < b ? -1 : 1));
function shiftBar(key) {
  const w = L.week(data, key), prev = L.week(data, L.addDays(key, -7)), t = data.templates[w.shift] || {}, name = low(SHIFTS[w.shift]);
  const empty = !Object.keys(L.planned(w.dishes)).length, shifts = info.shifts !== false;
  let more = '';
  if (empty) {
    if (shifts && Object.keys(t).length) more += btn(`Usa il menù tipo del ${name}`, 'template', undefined, 'go');
    if (data.menus.length) more += btn('Usa un menù salvato', 'go', 'menu-salvati', 'go');
    if (Object.keys(L.planned(prev.dishes)).length) more += btn('Copia la settimana precedente', 'copyWeek');
    if (!data.recipes.length) more += soft('Per cominciare, scrivi qualche piatto nella sezione Ricette.');
  } else if (shifts && w.shift) more = canon(t) === canon(w.dishes) ? soft(`Questo è il menù tipo del ${name}.`) : btn(`Salva come menù tipo del ${name}`, 'saveTemplate', undefined, 'txt');
  return `<div class="row">${shifts ? [1, 2].map(s => chip(SHIFTS[s], w.shift === s, 'shift', s)).join('') : ''}${btn('Menù salvati', 'go', 'menu-salvati', 'txt pad')}${btn('Cene', 'go', 'cene', 'txt pad')}</div>${more ? `<div class="row">${more}</div>` : ''}`;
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
const dishRow = (x, i, key, slot, where) => {
  const t = dishTitle(x), v = `${key}/${slot}/${i}`;
  const r = L.recipe(data, x.recipe) && !x.leftover;
  return `<div class="dish">${r ? `<label class="done"><input type="checkbox" id="k-${E(v)}" data-c="cooked" data-v="${E(v)}" ${x.cooked ? 'checked' : ''} aria-label="Cucinato: ${E(t)}, ${E(where)}"></label>` : ''}<button type="button" class="item" ${attrs('dish', v)}>${E(t)}<span>${E(slot === OUT ? outNote(x) : dishNote(x, key, slot, i))}</span></button>${ic('close', `Togli ${t} da ${where}`, 'removeDish', v)}</div>`;
};
const outNote = x => [count(x.portions, 'porzione', 'porzioni'), ...L.parseLines(L.recipe(data, x.recipe)?.ingredients || '').filter(a => a.length > 1).map(a => 'con ' + L.pick(a, x.choices).name), x.cooked && 'cucinato ✓'].filter(Boolean).join(' · ');
function outBlock(key) {
  const l = L.dishes(data, key, OUT);
  return `<section><h2>Fuori dal menù</h2>${soft('Dolci e altre ricette da comprare e cucinare questa settimana, senza un pasto preciso.')}${l.map((x, i) => dishRow(x, i, key, OUT, 'fuori dal menù')).join('')}<div>${btn('Aggiungi una ricetta', 'pick', `${key}/${OUT}`)}</div></section>`;
}
function dayBlock(key, d) {
  const date = L.addDays(key, d), now = date === L.today(), n = L.dayNutrients(data, key, d);
  return `<section class="day ${now ? 'now' : ''}"><h2><span>${DAYS[d]}</span> <small>${L.showDate(date, { day: 'numeric', month: 'long' })}${now ? ', oggi' : ''}</small></h2>
    ${n.kcal > 0 ? `<p class="soft small">${kcal(n)}${n.missing.length ? ', stima parziale' : ''}<br>${macros(n)}</p>` : ''}
    ${MEALS.map((m, j) => `<div class="meal"><h3>${m}</h3><div>${L.dishes(data, key, `${d}-${j}`).map((x, i) => dishRow(x, i, key, `${d}-${j}`, `${m}, ${DAYS[d]}`)).join('')}</div>${ic('add', `Aggiungi a ${m}, ${DAYS[d]}`, 'pick', `${key}/${d}-${j}`, 'red')}</div>`).join('')}</section>`;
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
  return header('Menù', btn(month ? 'Vedi settimana' : 'Vedi calendario', 'calendar') + ic('settings', 'Impostazioni', 'go', 'impostazioni'), bar) + `<main>${notices()}${month ? monthGrid(day) : ''}${shiftBar(key)}${L.allDishes(data, key).some(x => L.recipe(data, x.recipe)) ? `<p class="soft small">Spunta un piatto quando l'hai cucinato: gli ingredienti escono dalla dispensa.</p>` : ''}${month ? dayBlock(key, weekday) : DAYS.map((_, d) => dayBlock(key, d)).join('')}${outBlock(key)}</main>`;
}

const ideaItem = (o, a) => `<li><button type="button" class="item" ${attrs(a, o.recipe.id)}>${E(o.recipe.name)}<span class="pre">${E(L.ideaNote(o))}</span></button></li>`;
function pickView([, key, slot]) {
  const out = slot === OUT, [d, m] = out ? [0, SWEET] : slot.split('-').map(Number), q = st().q || '', ideas = st().ideas;
  const found = data.recipes.filter(r => matches(r, q)).sort((a, b) => b.meals.includes(m) - a.meals.includes(m) || b.favorite - a.favorite || byName(a, b));
  const list = ideas ? L.suggest(data).filter(o => matches(o.recipe, q)) : [];
  const rest = out ? [] : L.leftoversFor(data, key, slot).filter(b => found.some(r => r.id === b.recipe));
  return sub(out ? 'Aggiungi una ricetta' : `${MEALS[m]} di ${low(DAYS[d])}`) + `<main>${field(out ? 'Cerca' : 'Cerca, o scrivi «pizza fuori»', 'q', q, 'data-i="q" type="search" enterkeyhint="search"')}${data.recipes.length ? `<div class="row">${chip('Con quello che ho', ideas, 'ideas')}</div>` : ''}${live('found', `<ul>${
    rest.map((b, i) => `<li class="rest"><button type="button" class="item" ${attrs('putRest', i)}>Avanzi: ${E(L.recipe(data, b.recipe).name)}<span>${count(b.left, 'porzione', 'porzioni')}, ${low(MEALS[b.meal])} di ${low(DAYS[L.weekday(b.date)])} ${+b.date.slice(8)}</span></button></li>`).join('')
  }${ideas ? list.map(o => ideaItem(o, 'put')).join('') : found.map(r => recipeItem(r, 'put')).join('')}${q.trim() && !out ? `<li><button type="button" class="item" ${attrs('putText')}>Scrivi solo «${E(q.trim())}»<span>Senza ricetta: non entra nella spesa</span></button></li>` : ''}</ul>${
    ideas && !list.length ? soft('Con quello che resta in casa non trovo ricette.') : !found.length && !q.trim() ? soft(out ? 'Non hai ancora ricette.' : 'Non hai ancora ricette. Puoi comunque scrivere il nome di un piatto qui sopra.') : ''}`, 'class="wide"')}</main>`;
}
function cocktailView() {
  const own = data.recipes.filter(r => r.meals.includes(DRINK)), l = L.suggest(data, undefined, true), rest = own.filter(r => !l.some(o => o.recipe.id === r.id)).sort(byName), more = L.newCocktails(data).length;
  return sub('Cocktail') + `<main>${l.length ? `<section><h2>Con quello che hai</h2><ul>${l.map(o => ideaItem(o, 'recipe')).join('')}</ul></section>` : own.length ? soft('Con quello che hai in casa non trovo cocktail: scrivi le bottiglie in Dispensa, Cantina.') : ''}
    ${rest.length ? `<section><h2>Gli altri</h2><ul>${rest.map(r => recipeItem(r, 'recipe')).join('')}</ul></section>` : ''}
    ${own.length ? '' : soft('Non hai ancora cocktail nel ricettario. Puoi partire dai classici, oppure scrivere i tuoi in Ricette, nella categoria Cocktail.')}${more ? btn(more === 1 ? 'Aggiungi il classico che manca' : `Aggiungi ${more} cocktail classici`, 'classics', undefined, own.length ? 'txt' : 'go') : ''}</main>`;
}
const isDrink = r => r.meals.length > 0 && r.meals.every(m => m === DRINK);
function cookView([, id]) {
  const r = L.recipe(data, id), s = st();
  if (!r) return null;
  const n = s.portions ||= Math.max(1, +parts()[2] || r.portions), choices = s.choices ||= [], need = L.cookNeeds(data, r, n, choices), miss = need.filter(i => !i.covered), have = need.filter(i => i.covered);
  const rows = (l, f) => `<ul>${l.map(i => `<li class="line"><span>${E(cap(i.name))}</span><span class="soft">${E(f(i))}</span></li>`).join('')}</ul>`;
  return sub(isDrink(r) ? 'Lo preparo adesso' : 'La cucino adesso', '', `<p>${E(r.name)}</p>`) + `<main>${stepper(n)}
    ${L.parseLines(r.ingredients).filter(a => a.length > 1).map(a => `<section><h2>Scegli tra</h2><div class="chips wrap">${a.map(o => chip(cap(o.name), L.pick(a, choices) === o, 'nowChoose', JSON.stringify([a.map(y => y.name), o.name]))).join('')}</div></section>`).join('')}
    ${miss.length ? `<section><h2>Ti manca</h2>${rows(miss, i => [quantity(i.qty, i.unit, true), i.home].filter(Boolean).join(', '))}<div>${btn('Metti nella lista quello che manca', 'buyMissing')}</div></section>` : need.length ? soft('Hai già in casa tutto quello che serve.') : ''}
    ${have.length ? `<section><h2>Hai in casa</h2>${rows(have, i => i.home.replace('in casa: ', ''))}</section>` : ''}
    ${btn(isDrink(r) ? 'Preparato: togli dalla dispensa' : 'Cucinata: togli dalla dispensa', 'cookNow', undefined, 'go')}${ingredients(r, n, choices)}${steps(r)}</main>`;
}
function ideasView() {
  const free = L.residues(data), l = L.suggest(data), show = b => free.filter(s => s.buy === b).map(s => s.name + (s.qty === null ? '' : ' ' + L.stockText(data, s))).join(', ');
  return sub('Cosa cucino?') + `<main>${free.length ? `<div class="box wide"><h2>Quello che ti avanza</h2>${show(false) ? `<p><b>In dispensa:</b> ${E(show(false))}</p>` : ''}${show(true) ? `<p><b>Dalle confezioni di questa settimana:</b> ${E(show(true))}</p>` : ''}<p class="soft small">Ho già tolto quello che serve per il menù.</p></div>` : ''}
    ${l.length ? `<ul>${l.map(o => ideaItem(o, 'recipe')).join('')}</ul>${soft('Le sostituzioni sono solo uno spunto: decidi tu se ci stanno.')}` : soft(free.length ? 'Nessuna delle tue ricette usa quello che ti avanza.' : 'Non ti avanza niente: scrivi quello che hai in casa nella Dispensa, oppure metti la spesa in dispensa quando torni.')}</main>`;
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
  const r = L.recipe(data, x.recipe), out = slot === OUT, [d, m] = slot.split('-').map(Number);
  let body = '';
  if (r) {
    const cooked = L.cookedPortions(x, r), eat = `<section><h2>${out ? 'Quante porzioni' : 'Quanto ne mangi'}</h2>${stepper(x.portions, x.cooked ? cooked : 99)}</section>`;
    if (x.leftover) body = soft(L.isOrphan(data, key, slot, i) ? 'Nel menù non restano abbastanza avanzi di questo piatto: cucinalo intero in un pasto precedente, oppure riduci le porzioni.' : 'Sono avanzi: contano per le calorie, non per la spesa.') + eat;
    else if (x.cooked) body = soft('Cucinato: gli ingredienti sono stati tolti dalla dispensa.') + btn('Non l\'ho cucinato', 'uncook') + (cooked > 1 && x.whole ? eat + spare(cooked - x.portions) : '');
    else {
      const all = L.cookedPortions({ ...x, whole: true }, r);
      body = btn('L\'ho cucinato', 'cook', undefined, 'go') + eat + (r.portions > 1 && !out ? `<section><h2>Quanto ne cucini</h2><div class="chips wrap">${
        chip(all === r.portions ? `Tutta la ricetta, per ${all}` : `${all / r.portions} volte la ricetta, per ${all}`, x.whole, 'whole', 1)}${chip(x.portions === 1 ? 'Solo 1 porzione' : `Solo ${x.portions} porzioni`, !x.whole, 'whole', '')}</div>${spare(cooked - x.portions)}</section>` : '')
        + L.parseLines(r.ingredients).filter(a => a.length > 1).map(a => `<section><h2>Scegli tra</h2><div class="chips wrap">${a.map(o => chip(cap(o.name), L.pick(a, x.choices) === o, 'choose', JSON.stringify([a.map(y => y.name), o.name]))).join('')}</div></section>`).join('');
    }
    body += (x.leftover ? '' : ingredients(r, cooked, x.choices)) + nutrition(r, x.choices) + steps(r);
  }
  return sub(dishTitle(x), '', `<p>${out ? 'Fuori dal menù' : `${MEALS[m]} di ${low(DAYS[d])}`}</p>`) + `<main>${body}<div class="row">${btn(out ? 'Togli dalla spesa' : 'Togli dal menù', 'dropDish')}${r ? btn('Modifica ricetta', 'go', 'modifica/' + r.id, 'txt') : ''}</div></main>`;
}

// ---- Ricette ----

function recipesView() {
  const q = st().q || '', found = data.recipes.filter(r => matches(r, q) && (kind === '' || (kind === '*' ? r.favorite : r.meals.includes(+kind)))).sort(byName), any = data.recipes.length;
  return header('Ricettario', btn('Importa', 'go', 'importa') + btn('Copia', 'go', 'copia')) + `<main>${notices()}<div class="row">${btn('Nuova ricetta', 'go', 'nuova', 'go')}${any ? btn('Cosa cucino?', 'go', 'idee') + btn('Condividi', 'go', 'condividi') : ''}</div>${any
    ? `<div class="chips" role="group" aria-label="Categorie">${chip('Tutte', kind === '', 'kind', '')}${chip('★ Preferite', kind === '*', 'kind', '*')}${KINDS.map((k, i) => chip(k, kind === String(i), 'kind', i)).join('')}</div>${field('Cerca per nome o ingrediente', 'q', q, 'data-i="q" type="search" enterkeyhint="search"')}` + live('found', found.length ? `<ul>${found.map(r => recipeItem(r, 'recipe')).join('')}</ul>` : soft(kind === '*' && !q ? 'Non hai ancora preferite: apri una ricetta e tocca la stella in alto.' : kind && !q ? `Nessuna ricetta in «${KINDS[kind]}». La categoria si sceglie modificando la ricetta.` : 'Nessuna ricetta trovata.') + (kind === String(DRINK) && !q ? `<p>${btn(L.newCocktails(data).length ? 'Cocktail classici e cosa puoi fare' : 'Quali posso fare?', 'go', 'cocktail', 'txt')}</p>` : ''), 'class="wide"')
    : `<section><h2>Il ricettario è vuoto</h2>${soft('Comincia da un piatto che fai spesso: bastano il nome e gli ingredienti.')}${soft('Con «Importa» le prendi da una foto, da un testo copiato o dal messaggio di un amico.')}</section>`}</main>`;
}
function shareView() {
  const on = st().sel ||= [], l = [...data.recipes].sort(byName);
  return sub('Condividi ricette') + `<main>${soft('Scegli le ricette da mandare. Chi le riceve copia il messaggio e lo incolla nella sua app, in Ricette → Importa: funziona fra iPhone e Android.')}
    <div class="row">${btn(on.length ? `Condividi ${count(on.length, 'ricetta', 'ricette')}` : 'Condividi', 'sendRecipes', undefined, 'go', on.length ? '' : 'disabled')}${btn(on.length === l.length ? 'Nessuna' : 'Tutte', 'selectAll', undefined, 'txt')}</div>
    <ul>${l.map(r => `<li class="buy"><label><input type="checkbox" id="s-${E(r.id)}" data-c="select" data-v="${E(r.id)}" ${on.includes(r.id) ? 'checked' : ''}><em>${E(r.name)}</em></label></li>`).join('')}</ul></main>`;
}
function recipeView([, id]) {
  const r = L.recipe(data, id);
  if (!r) return null;
  const n = st().portions ||= r.portions;
  return sub(r.name, `<button type="button" class="ic fav" ${attrs('favorite', id)} aria-label="Preferita" aria-pressed="${r.favorite}">${icon('star')}</button>`) + `<main>${about(r) ? soft(about(r)) : ''}${stepper(n)}${ingredients(r, n)}${nutrition(r)}${steps(r)}<div class="row">${btn('Aggiungi alla spesa', 'shopRecipe', id, 'go')}${btn(isDrink(r) ? 'Lo preparo adesso' : 'La cucino adesso', 'cookStart', id)}${btn('Condividi', 'sendOne', id)}${btn('Modifica', 'go', 'modifica/' + id)}${btn('Elimina', 'deleteRecipe', id, 'txt')}</div></main>`;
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
    <div class="chips wrap" role="group" aria-label="Categorie">${KINDS.map((m, i) => chip(m, f.meals.includes(i), 'meal', i)).join('')}</div>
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
    <section><h2>Da un amico, da un sito o da un testo</h2>${soft('Incolla qui il messaggio con le ricette, oppure nome, ingredienti e preparazione copiati da una pagina.')}<div>${btn('Incolla', 'paste')}</div>
    <label class="f">Testo incollato<textarea id="text" data-i="text" rows="7">${E(text)}</textarea></label>${live('ready', result, 'class="wide"')}</section></main>`;
}

// ---- Spesa ----

function shoppingLines(key) {
  const all = L.listItems(data, key);
  const c = key.startsWith('cena-') ? L.dinner(data, key.slice(5)) : null; // la spesa di una cena ha solo le sue cose
  return {
    home: all.filter(i => i.covered).sort(byName),
    lines: [
      ...all.filter(i => !i.covered).map(i => ({ id: 'i:' + i.key, name: cap(i.name), qty: i.packs.length ? L.packText(i.packs, i.unit) : quantity(i.qty, i.unit, true), done: i.done, dep: L.dep(data, i.name), item: i })),
      ...(c ? [] : data.staples.filter(s => s.state)).map(s => ({ id: 's:' + s.name, name: cap(s.name), done: s.cart, dep: L.dep(data, s.name), staple: s })),
      ...(c || data).extras.map(e => ({ id: 'e:' + e.id, name: cap(e.text), done: e.done, dep: L.extraDep(data, e), extra: e })),
    ],
  };
}
const groupsOf = lines => DEPS.map(d => [d, lines.filter(x => x.dep === d).sort(byName)]).filter(g => g[1].length);
function lineRow(key, x) {
  const i = x.item, packed = i?.packs.length, had = x.done && i && i.qty !== null ? L.listTicked(data, key)[i.key] : undefined;
  let info = '';
  if (packed) info = `<span class="p">${E(had !== undefined && had !== i.buy ? 'Preso: ' + quantity(had, i.unit) : x.qty)}</span><small>${i.qty === 1 ? 'ne serve 1' : 'ne servono ' + quantity(i.qty, i.unit)}</small>`;
  else if (had > i?.qty + 1e-6) info = `<small>Preso: ${quantity(had, i.unit)}</small>`;
  const note = i?.home || x.staple && low(STATES[x.staple.state]);
  return `<li class="buy"><label><input type="checkbox" id="t-${E(x.id)}" data-c="tick" data-v="${E(x.id)}" ${x.done ? 'checked' : ''}><span>${E(x.name)}${info}${note ? `<small>${E(note)}</small>` : ''}</span>${x.qty && !packed ? `<b>${E(x.qty)}</b>` : ''}</label>${
    i && i.qty !== null ? ic('more', 'Quantità e formati: ' + x.name, 'go', `quanto/${key}/${encodeURIComponent(i.name)}`) : ''}${x.extra ? ic('close', 'Togli ' + x.name, 'dropExtra', x.extra.id) : ''}</li>`;
}
/** Aggiunta veloce: anche più cose insieme, separate da virgola, più quelle comprate spesso. */
function addForm(hint, often) {
  const s = st(), text = s.extra || '', l = L.splitItems(text), one = l.length === 1, usual = often ? L.frequent(data) : [];
  return `<form data-s="addExtra">${field(hint, 'extra', text, 'data-i="extra" enterkeyhint="done" autocapitalize="sentences"')}${live('extraGo', `<div class="row">${one ? depSelect('extraDep', L.extraDep(data, { text, dep: s.dep }), text, 'extraDep') : ''}<button class="go" ${l.length ? '' : 'disabled'}>${l.length > 1 ? `Aggiungi ${l.length} cose` : 'Aggiungi'}</button></div>`)}</form>
    ${usual.length ? `<section><h3 class="soft small">Compri spesso</h3><div class="chips wrap">${usual.map(o => chip('+ ' + cap(o.text), false, 'again', o.name)).join('')}</div></section>` : ''}`;
}
function shoppingView() {
  const key = weekKey(), { home, lines } = shoppingLines(key), checks = L.toCheck(data, key), groups = groupsOf(lines), done = lines.filter(x => x.done).length, quick = !!info.list;
  const shown = groups.some(g => g[0] === filter) ? filter : '', left = l => l.filter(x => !x.done).length, outs = L.dishes(data, key, OUT).map((x, i) => [x, i]).filter(([x]) => !x.cooked);
  const add = quick ? addForm('Cosa ti serve? Per esempio latte, 2 kg patate', true) : `<section><h2>Aggiungi altro</h2>${addForm('Per esempio detersivo piatti, latte', true)}</section>`;
  return header('Lista della spesa', (done < lines.length ? ic('share', 'Condividi la lista', 'share') : '') + (quick ? ic('settings', 'Impostazioni', 'go', 'impostazioni') : ''), (quick && !offset ? '' : weekBar()) + (lines.length ? `<progress value="${done}" max="${lines.length}" aria-hidden="true"></progress><p>${done} di ${lines.length} nel carrello</p>` : '')) + `<main>
    ${quick ? add + notices() : ''}
    ${L.pendingDinners(data).filter(c => c.dishes.length).map(c => `<button type="button" class="wide between" ${attrs('go', 'cena-spesa/' + c.id)}><span>Spesa per «${E(c.name)}»</span>${icon('next')}</button>`).join('')}
    ${checks.length ? `<div class="box wide"><h2>Da controllare</h2><p class="soft">Servono per il menù: ce n'è ancora?</p>${checks.map(c => `<div class="line ask wide"><span><b>${E(cap(c.name))}</b><br><span class="soft small">${L.boughtText(c)}</span></span>${btn('Ce n\'è', 'have', c.name, '', `aria-label="Ce n'è: ${E(c.name)}"`)}${btn('Aggiungi', 'need', c.name, '', `aria-label="Aggiungi alla spesa: ${E(c.name)}"`)}</div>`).join('')}${checks.length > 1 ? btn('Ce li ho tutti', 'haveAll') : ''}</div>` : ''}
    ${groups.length ? `<div class="chips" role="group" aria-label="Reparti">${chip(`Tutti ${lines.length - done}`, !shown, 'filter', '')}${groups.map(([d, l]) => chip(`${d} ${left(l) || '✓'}`, shown === d, 'filter', d)).join('')}</div>`
      : soft(home.length || checks.length ? 'Hai già in casa tutto quello che serve per questa settimana.' : quick ? 'La lista è vuota.' : 'Scegli le ricette nel menù di questa settimana e gli ingredienti compariranno qui.')}
    ${groups.filter(([d]) => !shown || d === shown).map(([d, l]) => `<section class="dep"><h2>${d}<small>${left(l) ? left(l) + ' da prendere' : 'completo'}</small></h2><ul>${l.map(x => lineRow(key, x)).join('')}</ul></section>`).join('')}
    ${lines.length ? `<div class="box wide"><h2>Spesa finita?</h2>${done ? btn('Metti in dispensa quello che ho preso', 'storeBought', undefined, 'go wide') : ''}${done < lines.length ? btn('Ho preso tutto: metti in dispensa', 'storeAll', undefined, done ? 'wide' : 'go wide') : ''}${lines.some(x => x.done && x.extra) ? btn('Togli gli articoli a mano già presi, senza metterli in dispensa', 'clearExtras', undefined, 'txt') : ''}${lines.some(x => x.extra && !L.goesHome(data, x.extra)) ? '<p class="soft small">Detersivi e articoli del reparto Altro li tolgo solo dalla lista.</p>' : ''}</div>` : ''}
    ${shown ? '' : `<section><h2>Ricette fuori dal menù</h2>${outs.map(([x, i]) => dishRow(x, i, key, OUT, 'spesa')).join('')}${outs.length ? '' : soft('Per esempio un dolce: gli ingredienti entrano in questa lista.')}<div class="row">${btn('Aggiungi una ricetta', 'pick', `${key}/${OUT}`)}${data.recipes.length ? btn(quick ? 'Cosa cucino con quello che ho?' : 'Cosa cucino con quello che avanza?', 'go', 'idee', 'txt') : ''}</div></section>`}
    ${home.length && !shown ? `<section><h2>Già in casa</h2><ul>${home.map(i => `<li class="line soft"><span>${E(cap(i.name))}</span><span>${E(i.home.replace('in casa: ', ''))}</span></li>`).join('')}</ul></section>` : ''}
    ${quick ? '' : add}</main>`;
}

const amount = (id, label, button) => `<form class="amount" data-s="${id}">${field(label, id, st()[id] || '', `data-i="${id}" enterkeyhint="done"`)}${live(id + 'Go', `<button class="go" ${(st()[id] || '').trim() ? '' : 'disabled'}>${button}</button>`)}</form>${st().bad === id ? '<p class="err">Scrivi una quantità come 500 g, 1 l oppure 6</p>' : ''}`;
const wanted = (key, name) => L.listItems(data, key).find(i => i.name === name && i.qty !== null && !i.covered);
function buyView([, key, name]) {
  const i = wanted(key, name), p = L.packs(data, name), s = st();
  if (i?.done && s.had === undefined) s.had = quantity(L.listTicked(data, key)[i.key], i.unit);
  return sub(cap(name)) + `<main>${i ? `<p>${key.startsWith('cena-') ? 'Per la cena' : 'Per il menù'} ne ${i.qty === 1 ? 'serve' : 'servono'} ${quantity(i.qty, i.unit, !i.packs.length)}.${i.packs.length ? ` Da comprare: ${L.packText(i.packs, i.unit)}.` : ''}</p>
    <section><h2>Quanto ne hai preso</h2>${amount('had', 'Per esempio 1 kg', 'Salva')}${soft('Serve solo se hai preso un formato diverso: in dispensa andrà questa quantità.')}</section><hr>` : ''}
    <section><h2>Formati in vendita</h2>${p ? `<ul>${[...p.sizes].sort((a, b) => a - b).map(x => { const t = (p.unit ? '' : 'Da ') + quantity(x, p.unit); return `<li class="line"><b>${t}</b>${ic('close', 'Togli il formato ' + t, 'dropPack', x)}</li>`; }).join('')}</ul>` : soft('Nessun formato: si compra sfuso, a peso o a pezzi.')}
    ${amount('pack', 'Nuovo formato, per esempio 500 g', 'Aggiungi')}${p ? btn('Si compra sfuso, senza formati', 'loose', undefined, 'txt') : ''}${soft('I formati valgono per tutte le settimane.')}</section></main>`;
}

// ---- Dispensa ----

const EVERY = [[14, '2 settimane'], [30, '1 mese'], [60, '2 mesi'], [90, '3 mesi'], [180, '6 mesi'], [365, '1 anno'], [730, '2 anni']];
const CANTINA = 3; // le sezioni della Dispensa: 0 scorte, 1 consumabili, 2 spezie, 3 cantina
function pantryView() {
  const text = st().stock || '', i = L.parseLines(text)[0]?.[0], cellar = staples === CANTINA, shown = i && L.asBottles(data, i);
  const goes = i && (L.isStaple(data, i.name) ? L.isSpice(data, i.name) ? 'va nelle spezie' : 'va nei consumabili' : !cellar && L.inCellar(data, i.name) ? 'va in cantina' : L.stockText(data, shown));
  const hint = cellar ? i ? `${i.name}: ${i.qty === null ? '1 bottiglia' : i.unit === '' || shown.unit === '' ? L.stockText(data, shown) : quantity(i.qty, i.unit)}` : 'Conta le bottiglie. Se una è aperta puoi scrivere quanto ne resta: 500 ml gin' : staples ? ['', 'Quello che usi a occhio, senza contarlo', 'I barattolini che durano mesi: l\'app te ne chiede una volta l\'anno'][staples] : i ? `${i.name}: ${goes}` : 'Senza quantità vuol dire solo «ce n\'è»';
  const add = `<form class="amount" data-s="addStock">${field(['Cosa hai in casa', 'Aggiungi un consumabile', 'Aggiungi una spezia', 'Cosa hai in cantina'][staples], 'stock', text, `data-i="stock" enterkeyhint="done" placeholder="${['500 g riso', 'olio', 'origano', '2 prosecco'][staples]}"`)}${live('stockGo', `<button class="go" ${i ? '' : 'disabled'}>Aggiungi</button>`)}</form>${live('hint', `<p class="soft small">${E(hint)}</p>`)}`;
  const own = data.pantry.map((s, n) => ({ ...s, n })).filter(s => L.inCellar(data, s.name) === cellar).sort(byName);
  const rows = l => `<ul>${l.map(s => `<li class="buy"><button type="button" class="item line" ${attrs('go', 'scorta/' + s.n)}><b>${E(cap(s.name))}</b><b>${L.stockText(data, s)}</b></button>${ic('close', 'Togli ' + s.name, 'dropStock', s.n)}</li>`).join('')}</ul>`;
  let body;
  if (cellar) body = own.length ? rows(own) : soft('La cantina è vuota. Scrivi qui vini, birre e liquori che hai in casa: quando li compri con la lista della spesa ci entrano da soli.');
  else if (staples) {
    const all = L.allStaples(data).filter(s => L.isSpice(data, s.name) === (staples === 2));
    body = all.length ? `<ul>${all.map(s => {
      const known = s.state || s.next;
      return `<li><button type="button" class="item line" ${attrs('go', 'consumabile/' + encodeURIComponent(s.name))}><b>${E(cap(s.name))}</b><span>${known ? L.boughtText(s) : 'da segnare'}</span>${icon('more')}</button><div class="chips">${STATES.map((t, n) => chip(t, known && s.state === n, 'state', `${n}/${s.name}`, `aria-label="${E(s.name)}: ${t}"`)).join('')}</div></li>`;
    }).join('')}</ul>` : soft(staples === 2 ? 'Qui compariranno da sole le spezie delle tue ricette.' : 'Qui compariranno da soli sale, olio e altri condimenti delle tue ricette.');
  } else body = own.length ? DEPS.map(d => [d, own.filter(s => L.dep(data, s.name) === d)]).filter(g => g[1].length).map(([d, l]) => `<section class="dep"><h2>${d}</h2>${rows(l)}</section>`).join('')
    : soft('La dispensa è vuota. Puoi scrivere qui le scorte, oppure lasciarla riempire da sola: nella Spesa, quando hai finito, tocca «Metti in dispensa».');
  return header('Dispensa', '', `<p>${staples ? ['', 'Condimenti: segna quando stanno finendo', 'Spezie: segna quando stanno finendo', 'Vini, birre e liquori che hai in casa'][staples] : 'Quello che hai in casa non finisce nella spesa'}</p>`) + `<main><div class="row">${chip('Scorte', !staples, 'staples', 0)}${chip('Cantina', cellar, 'staples', CANTINA)}${chip('Consumabili', staples === 1, 'staples', 1)}${chip('Spezie', staples === 2, 'staples', 2)}</div>${add}${!staples && data.recipes.length ? btn('Cosa cucino con quello che ho?', 'go', 'idee') : ''}${cellar ? btn('Quali cocktail posso fare?', 'go', 'cocktail') : ''}${body}</main>`;
}
function stockView([, n]) {
  const s = data.pantry[n];
  if (!s) return null;
  if (st().left === undefined) st().left = L.stockEdit(data, s);
  const cellar = L.inCellar(data, s.name);
  return sub(cap(s.name)) + `<main><form data-s="left"><div class="amount">${field('Quantità in casa', 'left', st().left, 'data-i="left" enterkeyhint="done"')}<button class="go">Salva</button></div></form>${st().bad === 'left' ? '<p class="err">Scrivi per esempio 500 g, 1 l oppure 3</p>' : soft(cellar ? 'Un numero sono bottiglie. Se è aperta scrivi quanto resta, per esempio 500 ml. Vuoto vuol dire solo «ce n\'è».' : 'Vuoto vuol dire solo «ce n\'è».')}${btn(cellar ? 'Sposta fra le scorte' : 'Sposta in cantina', 'moveCellar', n, 'txt')}${cellar ? '' : btn('Sposta tra i consumabili', 'toStaples', n, 'txt')}</main>`;
}
function stapleView([, name]) {
  const s = L.staple(data, name);
  return sub(cap(name)) + `<main><section><p>Se è nel menù, chiedimi se ce n'è ancora dopo:</p><div class="chips wrap">${EVERY.map(([d, t]) => chip(t, s.days === d, 'every', d)).join('')}</div></section>${btn('L\'ho comprato oggi', 'boughtToday')}${btn(L.isSpice(data, name) ? 'Sposta fra i consumabili' : 'Sposta fra le spezie', 'moveSpice', undefined, 'txt')}${btn('Conta le quantità, come le altre scorte', 'countIt', undefined, 'txt')}${data.staples.some(x => x.name === name) ? btn('Togli', 'dropStaple', undefined, 'txt') : ''}</main>`;
}
const VALUES = [['kcal', 'Calorie (kcal)'], ['protein', 'Proteine (g)'], ['carbs', 'Carboidrati (g)'], ['fat', 'Grassi (g)'], ['piece', 'Peso di un pezzo (g), se si conta a pezzi']];
function foodView([, name]) {
  const s = st();
  if (!s.values) { const f = L.food(data, name) || {}; s.values = Object.fromEntries(VALUES.map(([k]) => [k, f[k] == null ? '' : String(f[k]).replace('.', ',')])); }
  return sub(cap(name)) + `<main><form data-s="food"><p>Valori per 100 g, come in etichetta</p>${VALUES.map(([k, t]) => field(t, 'v-' + k, s.values[k], `data-n="${k}" inputmode="decimal" maxlength="6"`)).join('')}${s.bad === 'food' ? '<p class="err">Controlla i numeri: le calorie servono sempre.</p>' : ''}<div><button class="go">Salva</button></div></form>${name in data.foods ? btn('Torna alla stima dell\'app', 'dropFood', undefined, 'txt') : ''}</main>`;
}

// ---- Menù salvati e impostazioni ----

const dishCount = o => count(Object.values(o).flat().length, 'piatto', 'piatti');
function menusView() {
  const name = st().menuName || '', now = L.planned(L.week(data, weekKey()).dishes), any = Object.keys(now).length;
  return sub('Menù salvati') + `<main>${data.menus.length ? `<ul>${data.menus.map(m => `<li><button type="button" class="item" ${attrs('go', 'menu-salvato/' + m.id)}>${E(m.name)}<span>${dishCount(m.dishes)}</span></button></li>`).join('')}</ul>` : soft('Qui puoi tenere tutti i menù settimanali che vuoi e riusarli quando ti servono.')}
    <section><h2>Salva la settimana ${range(weekKey())}</h2>${any ? `${soft(dishCount(now))}<form class="amount" data-s="saveMenu">${field('Nome, per esempio Settimana leggera', 'menuName', name, 'data-i="menuName" enterkeyhint="done" autocapitalize="sentences" maxlength="60"')}${live('menuNameGo', `<button class="go" ${name.trim() ? '' : 'disabled'}>Salva</button>`)}</form>` : soft('Questa settimana è vuota: scegli prima i piatti nel Menù.')}</section></main>`;
}
function menuDetail([, id]) {
  const m = data.menus.find(x => x.id === id);
  if (!m) return null;
  const name = st().menuName ??= m.name, any = Object.keys(L.planned(L.week(data, weekKey()).dishes)).length;
  return sub(m.name) + `<main>${any ? soft(`Nella settimana ${range(weekKey())} ci sono già dei piatti: verranno sostituiti.`) : ''}${btn(`Usa per ${range(weekKey())}`, 'useMenu', id, 'go')}
    ${DAYS.map((d, i) => { const l = MEALS.flatMap((x, j) => (m.dishes[`${i}-${j}`] || []).map(y => `<div class="line"><span>${E(dishTitle(y))}${y.leftover ? ' (avanzi)' : ''}</span><span class="soft">${x}</span></div>`)); return l.length ? `<section class="day"><h2>${d}</h2>${l.join('')}</section>` : ''; }).join('')}
    <form class="amount" data-s="renameMenu">${field('Nome', 'menuName', name, 'data-i="menuName" enterkeyhint="done" maxlength="60"')}${live('menuNameGo', `<button class="go" ${name.trim() && name.trim() !== m.name ? '' : 'disabled'}>Rinomina</button>`)}</form>
    <div class="row">${any ? btn('Sostituisci con la settimana mostrata', 'replaceMenu', id) : ''}${btn('Elimina', 'dropMenu', id, 'txt')}</div></main>`;
}
function settingsView() {
  const color = THEMES[info.color] ? info.color : 'vino', dark = document.documentElement.dataset.mode;
  return sub('Impostazioni') + `<main><section><h2>Come usi l'app</h2>${soft(info.list ? 'L\'app si apre sulla lista della spesa, con l\'aggiunta veloce in alto. Il menù resta a disposizione.' : 'L\'app si apre sul menù della settimana e la spesa si prepara da sola.')}<div class="chips wrap">${chip('Menù della settimana', !info.list, 'useAs', '')}${chip('Lista della spesa', info.list, 'useAs', 1)}</div></section>
    <section><h2>Colore</h2><div class="colors">${Object.entries(THEMES).map(([k, t]) => `<button type="button" class="color" ${attrs('color', k)} aria-pressed="${k === color}"><svg viewBox="0 0 40 26" aria-hidden="true"><rect width="40" height="26" rx="6" fill="${t[dark].top}"/><circle cx="14" cy="13" r="6" fill="${t[dark].accent}"/><circle cx="28" cy="13" r="6" fill="${t[dark].act}"/></svg>${t.name}</button>`).join('')}</div></section>
    <section><h2>Sfondo</h2><div class="chips wrap">${[['', 'Come il telefono'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']].map(([k, t]) => chip(t, (info.mode || '') === k, 'mode', k)).join('')}</div></section>
    <section><h2>Turni di lavoro</h2>${soft('Se non lavori a turni puoi nasconderli e usare solo i menù salvati.')}<div class="chips wrap">${chip('Mostra', info.shifts !== false, 'shifts', 1)}${chip('Nascondi', info.shifts === false, 'shifts', '')}</div></section>
    <section><h2>Dati</h2><div>${btn('Copia di sicurezza', 'go', 'copia')}</div></section></main>`;
}

// ---- Cene con amici ----

const theDinner = () => L.dinner(data, parts()[1]);
const edit = (message, change) => update(message, d => change(L.dinner(d, parts()[1])));
const people = n => count(n, 'persona', 'persone');
function dinnersView() {
  const next = L.pendingDinners(data), past = data.dinners.filter(c => !next.includes(c)).sort((a, b) => (a.date || '') < (b.date || '') ? 1 : -1);
  const item = c => `<li><button type="button" class="item" ${attrs('go', 'cena/' + c.id)}>${E(c.name)}<span>${[L.dinnerDate(c), people(c.guests), count(c.dishes.length, 'piatto', 'piatti')].filter(Boolean).join(' · ')}</span></button></li>`;
  return sub('Cene con amici') + `<main>${soft('Tutte le portate che vuoi, con una spesa separata e un menù da mandare agli invitati.')}${btn('Nuova cena', 'newDinner', undefined, 'go')}
    ${next.length ? `<ul>${next.map(item).join('')}</ul>` : ''}${past.length ? `<section><h2>Già fatte</h2><ul>${past.map(item).join('')}</ul></section>` : ''}</main>`;
}
function dinnerView() {
  const c = theDinner();
  if (!c) return null;
  return sub(c.name, '', live('dInfo', `<p>${c.done ? 'Cena fatta' : [L.dinnerDate(c), people(c.guests)].filter(Boolean).join(', ')}</p>`), 'dTitle') + `<main>
    ${c.dishes.length ? `<div class="row">${btn('Manda il menù', 'go', 'cena-invito/' + c.id, 'go')}${c.done ? '' : btn('Lista della spesa', 'go', 'cena-spesa/' + c.id)}</div>` : ''}
    ${COURSES.map((n, k) => `<section class="course"><div class="line"><h2>${n}</h2>${ic('add', 'Aggiungi a ' + n, 'go', `cena-scegli/${c.id}/${k}`, 'red')}</div>${c.dishes.map((x, i) => x.course !== k ? '' : `<div class="dish"><button type="button" class="item" ${attrs('go', `cena-piatto/${c.id}/${i}`)}>${E(L.dinnerTitle(data, x))}<span>${E(dinnerNote(c, x))}</span></button>${ic('close', 'Togli ' + L.dinnerTitle(data, x), 'dinnerDrop', i)}</div>`).join('')}</section>`).join('')}
    <section><h2>Invitati</h2>${stepBy(c.guests, 'guests', 'persona', 'persone')}</section>
    <section><h2>Porzioni</h2>${soft('Con tante portate conviene cucinarne meno di ciascuna.')}<div class="chips wrap">${SCALES.map(([v, t]) => chip(t, c.scale === v, 'scale', v)).join('')}</div></section>
    <section><h2>Dettagli</h2>${field('Nome', 'd-name', c.name, 'data-d="dinnerField" data-v="name" maxlength="60" autocapitalize="sentences"')}
    ${field('Data', 'd-date', c.date || '', 'type="date" data-d="dinnerField" data-v="date"')}${field('Messaggio in fondo al menù, per esempio Vi aspetto alle 20:30', 'd-note', c.note, 'data-d="dinnerField" data-v="note" maxlength="160" autocapitalize="sentences"')}</section>
    ${c.done || !c.dishes.length ? '' : `<section>${soft('Dopo la cena, tolgo dalla dispensa quello che è servito e ci metto il resto delle confezioni che hai comprato.')}<div>${btn('Cena fatta', 'dinnerClose')}</div></section>`}
    <div class="row">${btn('Copia questa cena', 'dinnerCopy', undefined, 'txt pad')}${btn('Elimina', 'dinnerDelete', undefined, 'txt pad')}</div></main>`;
}
const dinnerNote = (c, x) => x.recipe ? [x.portions !== null && x.portions !== c.guests && 'per ' + x.portions, ...L.parseLines(L.recipe(data, x.recipe).ingredients).filter(a => a.length > 1).map(a => 'con ' + L.pick(a, x.choices).name)].filter(Boolean).join(' · ') : 'senza ricetta: aggiungi tu alla spesa quello che serve';
function dinnerPick([, id, k]) {
  const c = theDinner(), q = st().q || '', want = { 4: SWEET, 5: DRINK }[k];
  const fit = r => want ? r.meals.includes(want) : !r.meals.includes(SWEET) && !r.meals.includes(DRINK);
  if (!c) return null;
  const mine = x => x.course === +k, here = r => c.dishes.some(x => mine(x) && x.recipe === r.id);
  const found = data.recipes.filter(r => matches(r, q)).sort((a, b) => fit(b) - fit(a) || b.favorite - a.favorite || byName(a, b));
  return sub(COURSES[k], btn('Fatto', 'back')) + `<main>${field('Cerca, o scrivi un piatto senza ricetta', 'q', q, 'data-i="q" type="search" enterkeyhint="search"')}${live('found', `${c.dishes.filter(mine).length ? soft('Scelti: ' + c.dishes.filter(mine).map(x => L.dinnerTitle(data, x)).join(', ')) : ''}<ul>${q.trim() ? `<li><button type="button" class="item" ${attrs('dinnerText')}>Aggiungi solo «${E(q.trim())}»<span>Senza ricetta</span></button></li>` : ''}${found.map(r => `<li class="buy"><label><input type="checkbox" id="p-${E(r.id)}" data-c="dinnerPick" data-v="${E(r.id)}" ${here(r) ? 'checked' : ''}><em>${star(r)}${E(r.name)}</em></label></li>`).join('')}</ul>`, 'class="wide"')}</main>`;
}
function dinnerDish([, id, i]) {
  const c = theDinner(), x = c?.dishes[i];
  if (!x) return null;
  const r = L.recipe(data, x.recipe), n = L.dinnerPortions(c, x);
  return sub(L.dinnerTitle(data, x), '', `<p>${COURSES[x.course]}</p>`, 'dTitle') + `<main>${field('Nome nel menù', 'x-label', L.dinnerTitle(data, x), `data-d="dishLabel" data-v="${E(i)}" maxlength="80" autocapitalize="sentences"`)}
    ${r ? `<section><h2>Per quanti</h2>${stepBy(x.portions ?? c.guests, 'dishPortions', 'persona', 'persone')}${x.portions !== null && x.portions !== c.guests ? btn(`Per tutti e ${c.guests}`, 'dishAll', undefined, 'txt') : ''}</section>
    ${L.parseLines(r.ingredients).filter(a => a.length > 1).map(a => `<section><h2>Scegli tra</h2><div class="chips wrap">${a.map(o => chip(cap(o.name), L.pick(a, x.choices) === o, 'dishChoose', JSON.stringify([a.map(y => y.name), o.name]))).join('')}</div></section>`).join('')}
    ${c.scale < 1 ? soft(`Porzioni ridotte: le quantità valgono ${String(n).replace('.', ',')} porzioni intere.`) : ''}${ingredients(r, n, x.choices)}${steps(r)}` : soft('È solo un nome nel menù: aggiungi tu alla spesa quello che serve.')}</main>`;
}
function dinnerShop([, id]) {
  const c = theDinner();
  if (!c) return null;
  const key = L.dinnerKey(id), { home, lines } = shoppingLines(key), groups = groupsOf(lines), done = lines.filter(x => x.done).length, left = l => l.filter(x => !x.done).length, also = L.dinnerStaples(data, id);
  return sub('Spesa per la cena', done < lines.length ? ic('share', 'Condividi la lista', 'share') : '', `<p>${E(c.name)}, ${people(c.guests)}</p>${lines.length ? `<progress value="${done}" max="${lines.length}" aria-hidden="true"></progress><p>${done} di ${lines.length} nel carrello</p>` : ''}`) + `<main>
    <div class="chips wrap" role="group" aria-label="Dispensa">${chip('Usa anche la dispensa', c.pantry, 'usePantry', 1)}${chip('Compra tutto', !c.pantry, 'usePantry', '')}</div>
    ${groups.map(([d, l]) => `<section class="dep"><h2>${d}<small>${left(l) ? left(l) + ' da prendere' : 'completo'}</small></h2><ul>${l.map(x => lineRow(key, x)).join('')}</ul></section>`).join('') || soft('Niente da comprare: scegli i piatti della cena, oppure aggiungi qualcosa qui sotto.')}
    ${also.length ? `<section><h2>Controlla di avere</h2>${soft(cap(also.join(', ')) + '.')}</section>` : ''}
    ${home.length ? `<section><h2>Già in casa</h2><ul>${home.map(i => `<li class="line soft"><span>${E(cap(i.name))}</span><span>${E(i.home.replace('in casa: ', ''))}</span></li>`).join('')}</ul></section>` : ''}
    <section><h2>Aggiungi altro</h2>${addForm('Per esempio vino, ghiaccio, tovaglioli')}</section></main>`;
}
/** L'immagine si prepara prima, così al tocco il telefono può aprire subito la condivisione. */
let card = null;
function dinnerCard() {
  const c = theDinner();
  if (!c) return null;
  const dark = !!st().dark, menu = L.dinnerMenu(data, c), id = JSON.stringify([c.name, c.date, c.note, menu, dark, info.color]);
  if (card?.id !== id) {
    const canvas = drawCard({ title: c.name, date: L.dinnerDate(c), note: c.note.trim(), menu }, (THEMES[info.color] || THEMES.vino).light, dark);
    card = { id, src: canvas.toDataURL('image/png') };
    const mine = card;
    canvas.toBlob(b => { mine.blob = b; }, 'image/png');
  }
  return sub('Manda il menù') + `<main><div class="chips wrap" role="group" aria-label="Stile">${chip('Chiaro', !dark, 'cardStyle', '')}${chip('Scuro', dark, 'cardStyle', 1)}</div>
    <div class="row">${btn('Manda l\'immagine', 'sendCard', undefined, 'go')}${btn('Manda come testo', 'sendMenu')}</div><img class="card wide" src="${card.src}" alt="Menù di ${E(c.name)}">${soft('I colori seguono quelli scelti nelle Impostazioni.')}</main>`;
}
async function sendImage() {
  if (!card?.blob) return say('Un attimo, preparo l\'immagine');
  await saveBlob(new File([card.blob], 'menu-cena.png', { type: 'image/png' }));
}

/** Campi salvati mentre si scrive, senza ridisegnare la schermata: altrimenti il tocco sul campo dopo andrebbe perso. */
const D = {
  dinnerField(c, v, t) { c[v] = v === 'date' ? t || null : v === 'name' ? t.trim() || 'Cena con amici' : t; },
  dishLabel(c, v, t) { const x = c.dishes[+v], l = t.trim(); x.label = l && l !== L.dinnerTitle(data, { ...x, label: null }) ? l : null; },
};
function typed(el) {
  D[el.dataset.d](theDinner(), el.dataset.v, el.value);
  saved = store(KEY, data); hush(); refresh();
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
function saveFile(text, name) {
  return saveBlob(new File([text], name, { type: 'application/json' }));
}
/** Condivide un file oppure, dove non si può, lo scarica. */
async function saveBlob(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
async function copy(text, message) {
  try { await navigator.clipboard.writeText(text); say(message); } catch { st().copy = text; render(); }
}

async function sendText(text, message) {
  if (navigator.share) try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  copy(text, message);
}
function setInfo(x) { info = { ...info, ...x }; if (!store(INFO, info)) say('Il telefono non sta salvando le preferenze'); paint(); render(); }

// ---- Disegno ----

const VIEWS = { menu: menuView, ricette: recipesView, spesa: shoppingView, dispensa: pantryView, scegli: pickView, piatto: dishView, ricetta: recipeView, nuova: editView, modifica: editView, importa: importView, quanto: buyView, cocktail: cocktailView, cucina: cookView, scorta: stockView, consumabile: stapleView, valori: foodView, copia: backupView, idee: ideasView, condividi: shareView, 'menu-salvati': menusView, 'menu-salvato': menuDetail, impostazioni: settingsView, cene: dinnersView, cena: dinnerView, 'cena-scegli': dinnerPick, 'cena-piatto': dinnerDish, 'cena-spesa': dinnerShop, 'cena-invito': dinnerCard };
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
  const [, key, slot] = parts(), r = L.recipe(data, dish.recipe);
  if (slot === OUT) { dish.portions = Math.max(1, r.portions); dish.whole = false; }
  // Si torna subito al menù: porzioni e alternative si cambiano toccando il piatto. Di solito si cucina la ricetta intera.
  const first = r && r.whole === null && r.portions > 1 && slot !== OUT;
  const change = d => { if (first) L.recipe(d, r.id).whole = true; L.addDish(d, key, slot, dish); };
  const before = JSON.stringify(data);
  change(data);
  saved = store(KEY, data);
  say(slot === OUT ? 'Aggiunto alla spesa' : 'Aggiunto al menù', before);
  back();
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
  template() { update('Menù tipo inserito', d => { L.useMenu(d, weekKey(), d.templates[L.week(d, weekKey()).shift]); }); },
  copyWeek() { update('Settimana copiata', d => { L.useMenu(d, weekKey(), L.week(d, L.addDays(weekKey(), -7)).dishes); }); },
  saveTemplate() { const w = L.week(data, weekKey()); update(`Menù tipo del ${low(SHIFTS[w.shift])} salvato`, d => { d.templates[w.shift] = L.fresh(L.planned(w.dishes)); }); },
  pick(v) { go('scegli', ...v.split('/')); },
  dish(v) { go('piatto', ...v.split('/')); },
  removeDish(v) { update(slotOf(v)[1] === OUT ? 'Tolto dalla spesa' : 'Tolto dal menù', d => L.removeDish(d, ...slotOf(v))); },
  put(v) { put({ recipe: v, whole: L.recipe(data, v).whole ?? true }); },
  putRest(v) { const [, key, slot] = parts(), b = L.leftoversFor(data, key, slot).filter(x => matches(L.recipe(data, x.recipe), st().q))[v]; put({ recipe: b.recipe, leftover: true, choices: [...b.choices] }); },
  putText() { put({ text: st().q.trim() }); },
  portions(v) {
    if (['ricetta', 'cucina'].includes(parts()[0])) { st().portions = Math.max(1, Math.min(99, st().portions + +v)); render(); return; }
    setDish((x, d) => { const top = x.cooked ? L.cookedPortions(x, L.recipe(d, x.recipe)) : 99; x.portions = Math.max(1, Math.min(top, x.portions + +v)); });
  },
  whole(v) { setDish((x, d) => { x.whole = !!v; L.recipe(d, x.recipe).whole = !!v; }); },
  choose(v) { const [all, one] = JSON.parse(v); setDish(x => { x.choices = [...x.choices.filter(c => !all.includes(c)), one]; }); },
  cook() { const { key, slot, i } = current(); finish('Tolto dalla dispensa quello che hai usato', d => L.cook(d, key, slot, i)); },
  uncook() { const { key, slot, i } = current(); update(null, d => L.uncook(d, key, slot, i)); },
  dropDish() { const { key, slot, i } = current(); finish(slot === OUT ? 'Tolto dalla spesa' : 'Tolto dal menù', d => L.removeDish(d, key, slot, i)); },
  detail() { st().detail = !st().detail; render(); },

  ideas() { st().ideas = !st().ideas; render(); },
  useMenu(v) {
    const before = JSON.stringify(data);
    L.useMenu(data, weekKey(), data.menus.find(m => m.id === v).dishes); saved = store(KEY, data);
    say('Menù inserito', before);
    if (level() > 0) history.go(-level()); else swap('menu');
  },
  replaceMenu(v) { update('Menù aggiornato', d => { d.menus.find(m => m.id === v).dishes = L.fresh(L.planned(L.week(d, weekKey()).dishes)); }); },
  dropMenu(v) { finish('Menù eliminato', d => { d.menus = d.menus.filter(m => m.id !== v); }); },
  color(v) { setInfo({ color: v }); }, mode(v) { setInfo({ mode: v }); }, shifts(v) { setInfo({ shifts: !!v }); },

  favorite(v) { const on = !L.recipe(data, v).favorite; update(null, d => { L.recipe(d, v).favorite = on; }); say(on ? 'Fra le preferite' : 'Tolta dalle preferite'); },
  newDinner() { const c = L.newDinner({}); update(null, d => { d.dinners.push(c); }); go('cena', c.id); },
  guests(v) { edit(null, c => { c.guests = Math.max(1, Math.min(99, c.guests + +v)); }); },
  scale(v) { edit(null, c => { c.scale = +v; }); },
  usePantry(v) { edit(null, c => { c.pantry = !!v; }); },
  /** Aggiunge o toglie una ricetta da una portata, restando nella scelta. */
  dinnerToggle(v) { const k = +parts()[2]; edit(null, c => { const i = c.dishes.findIndex(x => x.course === k && x.recipe === v); if (i < 0) c.dishes.push(L.newDinnerDish({ course: k, recipe: v })); else c.dishes.splice(i, 1); }); },
  dinnerText() { const k = +parts()[2], t = (st().q || '').trim(); st().q = ''; edit(`Aggiunto: ${t}`, c => { c.dishes.push(L.newDinnerDish({ course: k, text: t })); }); },
  dinnerDrop(v) { edit('Tolto dalla cena', c => { c.dishes.splice(+v, 1); }); },
  dishPortions(v) { edit(null, c => { const x = c.dishes[+parts()[2]]; x.portions = Math.max(1, Math.min(99, (x.portions ?? c.guests) + +v)); }); },
  dishAll() { edit(null, c => { c.dishes[+parts()[2]].portions = null; }); },
  dishChoose(v) { const [all, one] = JSON.parse(v); edit(null, c => { const x = c.dishes[+parts()[2]]; x.choices = [...x.choices.filter(n => !all.includes(n)), one]; }); },
  dinnerClose() { finish('Cena fatta: dispensa aggiornata', d => L.closeDinner(d, parts()[1])); },
  dinnerCopy() { const c = theDinner(); update('Cena copiata', d => { d.dinners.push(L.newDinner({ ...JSON.parse(JSON.stringify(c)), id: L.newId(), name: c.name + ' (copia)', date: null, done: false, ticked: {}, extras: c.extras.map(e => ({ ...e, id: L.newId(), done: false })) })); }); back(); },
  dinnerDelete() { const id = parts()[1]; finish('Cena eliminata', d => { d.dinners = d.dinners.filter(c => c.id !== id); }); },
  cardStyle(v) { st().dark = !!v; render(); },
  sendCard() { sendImage(); },
  sendMenu() { sendText(L.dinnerText(data, theDinner()), 'Menù copiato: incollalo in un messaggio'); },

  kind(v) { kind = v; render(); },
  sendOne(v) { sendText(L.shareText([L.recipe(data, v)], LINK), 'Ricetta copiata: incollala in un messaggio'); },
  sendRecipes() { sendText(L.shareText(data.recipes.filter(r => st().sel.includes(r.id)).sort(byName), LINK), 'Ricette copiate: incollale in un messaggio'); },
  selectAll() { const s = st(); s.sel = s.sel.length === data.recipes.length ? [] : data.recipes.map(r => r.id); render(); },
  /** Compra gli ingredienti di una ricetta senza metterla in un pasto. */
  shopRecipe(v) {
    const r = L.recipe(data, v), k = L.monday(Math.max(0, offset));
    update(`Nella spesa ${offset > 0 ? range(k) : 'di questa settimana'}`, d => L.addDish(d, k, OUT, { recipe: v, portions: st().portions || Math.max(1, r.portions) }));
  },
  async paste() {
    try { st().text = await navigator.clipboard.readText(); render(); } catch { say('Tieni premuto nel riquadro e scegli Incolla'); $('#text')?.focus(); }
  },
  recipe(v) { go('ricetta', v); },
  deleteRecipe(v) { finish('Ricetta eliminata', d => L.deleteRecipe(d, v)); },
  meal(v) { const f = st().form; f.meals = KINDS.map((_, i) => i).filter(i => f.meals.includes(i) !== (i === +v)); store(DRAFT, f); render(); },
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
  storeBought() { filter = ''; update('Messo in dispensa', d => L.storeBought(d, weekKey())); },
  storeAll() { filter = ''; update('Preso tutto: messo in dispensa', d => { L.takeAll(d, weekKey()); L.storeBought(d, weekKey()); }); },
  again(v) { const o = data.often.find(x => x.name === v); update('Aggiunto alla lista', d => d.extras.push({ id: L.newId(), text: o.text, done: false, dep: o.dep })); },
  cookStart(v) { go('cucina', v, st().portions || ''); },
  nowChoose(v) { const [all, one] = JSON.parse(v), s = st(); s.choices = [...s.choices.filter(c => !all.includes(c)), one]; render(); },
  buyMissing() { const s = st(), r = L.recipe(data, parts()[1]); let n = 0; update('', d => { n = L.buyMissing(d, r, s.portions, s.choices); }); say(n ? `${count(n, 'cosa aggiunta', 'cose aggiunte')} alla lista` : 'Sono già nella lista'); },
  cookNow() { const s = st(), r = L.recipe(data, parts()[1]); finish('Tolto dalla dispensa quello che hai usato', d => { L.cookNow(d, r, s.portions, s.choices); }); },
  classics() { const l = L.newCocktails(data); update(count(l.length, 'cocktail aggiunto', 'cocktail aggiunti'), d => l.forEach(r => L.saveRecipe(d, r))); },
  useAs(v) { if (v) offset = 0; setInfo({ list: !!v }); if (TABS.includes(parts()[0])) swap(v ? 'spesa' : 'menu'); },
  moveCellar(v) { const { name } = data.pantry[v], to = !L.inCellar(data, name); finish(to ? 'Spostato in cantina' : 'Spostato fra le scorte', d => { d.deps[low(name)] = to ? L.CELLAR : 'Dispensa'; }); },
  dropExtra(v) { update('Tolto dalla lista', d => { const o = extrasOf(d); if (o === d) L.dropExtra(d, v); else o.extras = o.extras.filter(e => e.id !== v); }); },
  clearExtras() { update('Articoli presi tolti', d => L.clearExtras(d)); },
  share() {
    const text = groupsOf(shoppingLines(listKey()).lines.filter(x => !x.done)).map(([d, l]) => d + '\n' + l.map(x => `- ${x.name}${x.qty ? ': ' + x.qty : ''}`).join('\n')).join('\n\n');
    sendText(text, 'Lista copiata');
  },
  dropPack(v) { update('Formato tolto', d => L.removePack(d, parts()[2], +v)); },
  loose() { const n = parts()[2]; update('Ora si compra sfuso', d => { d.packs[n] = { sizes: [], unit: L.packs(d, n).unit }; }); },

  staples(v) { staples = +v; st().stock = ''; render(); },
  state(v) { const [n, ...name] = v.split('/'), s = name.join('/'); update(+n ? `${cap(s)} nella spesa` : null, d => L.setStaple(d, s, +n)); },
  dropStock(v) { update('Tolto dalla dispensa', d => d.pantry.splice(+v, 1)); },
  toStaples(v) { const { name } = data.pantry[v]; finish('Spostato tra i consumabili', d => L.makeStaple(d, name)); },
  every(v) { update(null, d => L.stapleEvery(d, parts()[1], +v)); },
  moveSpice() { const n = parts()[1], s = !L.isSpice(data, n); finish(s ? 'Spostato fra le spezie' : 'Spostato fra i consumabili', d => L.setSpice(d, n, s)); },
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
      else if (v[0] === 'e') extrasOf(d).extras.find(e => e.id === id).done = on;
      else { const t = L.editTicked(d, listKey()), i = L.listItems(d, listKey()).find(x => x.key === id); if (on) t[id] = i.buy ?? 0; else delete t[id]; }
    });
  },
  cooked(v, el) { const [key, slot, i] = slotOf(v); update(el.checked ? 'Cucinato: tolto dalla dispensa' : 'Rimesso in dispensa', d => el.checked ? L.cook(d, key, slot, i) : L.uncook(d, key, slot, i)); },
  dinnerPick(v) { A.dinnerToggle(v); },
  select(v, el) { const s = st(); s.sel = el.checked ? [...s.sel, v] : s.sel.filter(x => x !== v); render(); },
  dep(v, el) { update(null, d => { d.deps[v] = el.value; }); },
  extraDep(v, el) { st().dep = el.value; },
  async file(v, el) {
    const s = st();
    try { s.restored = L.readData(JSON.parse(await el.files[0].text())); } catch { say('Questo file non è una copia dell\'app'); }
    render();
  },
};
/** Lista mostrata: quella della settimana o quella di una cena. */
const listKey = () => parts()[0] === 'cena-spesa' ? L.dinnerKey(parts()[1]) : weekKey();
const extrasOf = d => parts()[0] === 'cena-spesa' ? L.dinner(d, parts()[1]) : d;
const bad = id => { st().bad = id; render(); };
const F = {
  saveMenu() { const n = (st().menuName || '').trim(); if (!n) return; st().menuName = ''; update('Menù salvato', d => L.saveMenu(d, n, weekKey())); },
  renameMenu() { const n = (st().menuName || '').trim(), id = parts()[1]; if (n) update('Menù rinominato', d => { d.menus.find(m => m.id === id).name = n; }); },
  addExtra() { const s = st(), l = L.splitItems(s.extra || ''); if (!l.length) return; const dep = l.length === 1 && s.dep || null; s.extra = ''; s.dep = null; update(l.length === 1 ? 'Aggiunto alla lista' : `${l.length} cose aggiunte alla lista`, d => l.forEach(t => extrasOf(d).extras.push({ id: L.newId(), text: t, done: false, dep }))); },
  had() {
    const [, key, name] = parts(), a = L.parseAmount(st().had || ''), i = wanted(key, name), q = a && i && L.convert(data, name, a.qty, a.unit, i.unit);
    if (q) finish('Segnato nel carrello', d => { L.editTicked(d, key)[i.key] = q; }); else bad('had');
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
    const spice = staples === 2, cellar = staples === CANTINA;
    update(cellar ? 'Aggiunto in cantina' : staples ? spice ? 'Aggiunto alle spezie' : 'Aggiunto ai consumabili' : 'Aggiunto alla dispensa', d => l.forEach(i => {
      if (staples && !cellar) return L.makeStaple(d, i.name, spice);
      if (cellar && !L.inCellar(d, i.name)) d.deps[low(i.name)] = L.CELLAR;
      L.addHome(d, i);
    }));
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

$('#toast').addEventListener('click', e => { if (!e.target.closest('button')) hush(); }); // toccando l'avviso si toglie
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('change', e => { const { c, v } = e.target.dataset; if (c) C[c](v, e.target); });
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.s]?.(); });
document.addEventListener('input', e => {
  const { i, f, n, d } = e.target.dataset, s = st();
  if (d) return typed(e.target);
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
