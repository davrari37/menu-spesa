// Disegna il menù di una cena come immagine da mandare agli amici.
const W = 1080, PAD = 120, SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';

/** Divide un testo in righe che stanno nella larghezza data. */
function wrap(g, text, width) {
  const out = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && g.measureText(next).width > width) { out.push(line); line = word; } else line = next;
  }
  return [...out, line];
}

/** `menu` è l'elenco [portata, [piatti]]; `tones` i colori del tema chiaro. */
export function drawCard({ title, date, note, menu }, tones, dark) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const paint = dark ? { bg: tones.top, ink: '#ffffff', head: tones.accent, line: tones.accent } : { bg: '#fdf9f3', ink: '#2a2321', head: tones.act, line: tones.act };
  const rows = [], add = (text, font, size, color, before, extra = {}) => {
    g.font = `${font} ${size}px ${SERIF}`;
    wrap(g, text, W - PAD * 2).forEach((t, i) => rows.push({ t, font: g.font, h: size * 1.28, color, before: i ? 0 : before, size, ...extra }));
  };
  add(title, 'bold', 84, paint.ink, 0);
  if (date) add(date, 'italic', 38, paint.head, 14);
  rows.push({ rule: true, h: 28, before: 38 });
  for (const [name, dishes] of menu) {
    add(name.toUpperCase().split('').join('\u200a'), 'bold', 32, paint.head, 54);
    dishes.forEach((d, i) => add(d, 'normal', 44, paint.ink, i ? 10 : 16));
  }
  if (note) { rows.push({ rule: true, h: 28, before: 58 }); add(note, 'italic', 38, paint.ink, 34); }
  const inner = rows.reduce((a, r) => a + r.before + r.h, 0), H = Math.max(1350, Math.ceil(inner + 280));
  c.width = W; c.height = H;
  g.fillStyle = paint.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = paint.line;
  g.lineWidth = 5; g.strokeRect(42, 42, W - 84, H - 84);
  g.lineWidth = 1.5; g.strokeRect(58, 58, W - 116, H - 116);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let y = (H - inner) / 2;
  for (const r of rows) {
    y += r.before;
    if (r.rule) {
      const m = y + r.h / 2, x = W / 2;
      g.fillStyle = paint.line; g.lineWidth = 2;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 30, m); g.lineTo(x + s * 190, m); g.stroke(); }
      g.beginPath(); g.moveTo(x, m - 12); g.lineTo(x + 12, m); g.lineTo(x, m + 12); g.lineTo(x - 12, m); g.fill();
    } else { g.font = r.font; g.fillStyle = r.color; g.fillText(r.t, W / 2, y + r.size, W - PAD * 2); }
    y += r.h;
  }
  return c;
}
