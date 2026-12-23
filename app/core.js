/* LeaseCore: browser port of lease.py (1 of 1 version) and lease.py (no 1 of 1 version).
   Shared file intake (readFiles) is separate from the lease sheet logic so later tools can reuse it. */
(function (root) {
'use strict';
const HELV={"chars": " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\u00a0\u00a1\u00a2\u00a3\u00a4\u00a5\u00a6\u00a7\u00a8\u00a9\u00aa\u00ab\u00ac\u00ad\u00ae\u00af\u00b0\u00b1\u00b2\u00b3\u00b4\u00b5\u00b6\u00b7\u00b8\u00b9\u00ba\u00bb\u00bc\u00bd\u00be\u00bf\u00c0\u00c1\u00c2\u00c3\u00c4\u00c5\u00c6\u00c7\u00c8\u00c9\u00ca\u00cb\u00cc\u00cd\u00ce\u00cf\u00d0\u00d1\u00d2\u00d3\u00d4\u00d5\u00d6\u00d7\u00d8\u00d9\u00da\u00db\u00dc\u00dd\u00de\u00df\u00e0\u00e1\u00e2\u00e3\u00e4\u00e5\u00e6\u00e7\u00e8\u00e9\u00ea\u00eb\u00ec\u00ed\u00ee\u00ef\u00f0\u00f1\u00f2\u00f3\u00f4\u00f5\u00f6\u00f7\u00f8\u00f9\u00fa\u00fb\u00fc\u00fd\u00fe\u00ff\u2026\u2020\u2021\u2014\u2013\u2018\u2019\u201c\u201d\u2022\u20ac\u2122", "n": [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500, 1000, 556, 556, 1000, 556, 222, 222, 333, 333, 350, 556, 1000], "b": [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556, 1000, 556, 556, 1000, 556, 278, 278, 500, 500, 350, 556, 1000]};
const HW = {}; HELV.chars.split('').forEach((ch, i) => HW[ch] = [HELV.n[i], HELV.b[i]]);
function helvWidth(s, bold, size) { let t = 0; for (const ch of s) { const w = HW[ch]; t += w ? w[bold ? 1 : 0] : 556; } return t * size / 1000; }
const DASH = '—', DAG = '†', DOT = '·', ELL = '…';

// ---------- python-compatible helpers ----------
function pyRound(x) { const f = Math.floor(x), d = x - f; if (d === 0.5) return f % 2 === 0 ? f : f + 1; return Math.round(x); }
function stk(x) { x = String(x == null ? '' : x).trim().toUpperCase().replace(/ /g, ''); return /^\d+\.0$/.test(x) ? x.slice(0, -2) : x; }
function toFloat(v) {
  const s = String(v == null ? '' : v).replace(/\$/g, '').replace(/,/g, '').trim();
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return NaN; return parseFloat(s);
}
function money(v) { const f = toFloat(v); if (isNaN(f)) throw new Error('not a number: "' + v + '"'); return '$' + pyRound(f).toLocaleString('en-US'); }
function num(m) { return parseInt(m.replace(/\$/g, '').replace(/,/g, ''), 10); }
function md(d) {
  d = String(d).split(' ')[0]; let m, dd;
  if (d.includes('-')) [, m, dd] = d.split('-'); else [m, dd] = d.split('/');
  const a = parseInt(m, 10), b = parseInt(dd, 10); if (isNaN(a) || isNaN(b)) throw new Error('bad end date "' + d + '"');
  return a + '/' + b;
}
function clean(v) { v = String(v == null ? '' : v).trim(); return ['', 'nan', 'none'].includes(v.toLowerCase()) ? '' : v; }
function title(s) { return s.toLowerCase().replace(/[a-z]+/gi, w => w[0].toUpperCase() + w.slice(1)); }
function mostCommon(arr) { const m = new Map(); for (const a of arr) m.set(a, (m.get(a) || 0) + 1); let best, n = 0; for (const [k, c] of m) if (c > n) { best = k; n = c; } return best; }
function cmpStr(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
function cmpTuple(a, b) { for (let i = 0; i < a.length; i++) { const c = typeof a[i] === 'string' ? cmpStr(a[i], b[i]) : a[i] - b[i]; if (c) return c; } return 0; }
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// "4G" -> ^4G ; "32S, 6 digits" -> ^(32S|\d{6}$) ; anything starting with ^ is used as a regex
function ruleToRegex(rule) {
  rule = String(rule || '').trim(); if (!rule) return '';
  if (rule.startsWith('^')) return rule;
  const parts = rule.split(/\s*(?:,|\bor\b)\s*/i).filter(Boolean).map(p => {
    const m = p.match(/^(\d+)\s*digits?$/i); if (m) return '\\d{' + m[1] + '}$';
    return p.replace(/^starts with\s+/i, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  });
  return parts.length === 1 ? '^' + parts[0] : '^(' + parts.join('|') + ')';
}
function makeOwner(stores) {
  // a store with no rule is the catch-all, checked last
  const rx = stores.filter(x => x[1]).concat(stores.filter(x => !x[1])).map(([n, r]) => [n, new RegExp(r, 'y')]);
  return s => { for (const [n, r] of rx) { r.lastIndex = 0; if (r.test(s)) return n; } return null; };
}

// ---------- reading files (shared intake) ----------
// Each table: {name, kind:'table', columns, rows:[{col: string}]} ; PDFs: {name, kind:'pdf', data:ArrayBuffer}
// the column-name row: the first row, unless it has no stock column and one of the next 15 rows does (title lines above the table)
// Models / Trims (Settings): the same model and trim cleanup the comparison uses, for lease sheet rows
// a trim without the cab, box, drive, engine and option-code words around it: "CREW CAB SHORT BOX ELEVATION DIESEL W/LZ0 4WD" -> "Elevation"
function trimClean(t) {
  const o = String(t || '').trim(); let x = ' ' + o + ' ';
  x = x.replace(/\bw\/\s*[a-z0-9]{2,4}\b/gi, ' ')
    .replace(/\b(crew|double|regular|reg|extended|ext|quad|mega|club|king|access|super)\s*cab\b|\bsuper\s?crew\b|\bsupercab\b/gi, ' ')
    .replace(/\b(short|standard|std|long|regular)\s*(box|bed)\b|\b\d+(\.\d+)?\s*(ft|')\s*\d*\s*"?\s*(box|bed)?\b|\b(box|bed)\b/gi, ' ')
    .replace(/\b(4wd|awd|2wd|fwd|rwd|4x4|4x2)\b/gi, ' ')
    .replace(/\b(diesel|gas|turbo\s*diesel|duramax|v6|v8|\d\.\dl)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!x) return o;
  return x === x.toUpperCase() && /[A-Z]{4,}/.test(x) ? x.split(' ').map(w => /^[A-Z]{4,}$/.test(w) ? w[0] + w.slice(1).toLowerCase() : w).join(' ') : x;
}
function modelTrimFixer(trims, trimAlt) {
  const wk = x => String(x || '').toLowerCase().replace(/[^a-z0-9+ ]/g, ' ').split(/\s+/).filter(Boolean), tk = x => String(x || '').toLowerCase().replace(/[^a-z0-9+]/g, '');
  const MODELS = Object.keys(trims || {}).map(m => [m, wk(m)]).filter(x => x[1].length).sort((a, b) => b[1].length - a[1].length);
  const TL = {}; for (const [m, l] of Object.entries(trims || {})) TL[tk(m)] = (TL[tk(m)] || []).concat(l || []);
  const TA = {}; for (const [m, o] of Object.entries(trimAlt || {})) { const d = TA[tk(m)] = TA[tk(m)] || {}; for (const [t, l] of Object.entries(o || {})) (l || []).forEach(x => d[tk(x)] = t); }
  return (model, trim) => {
    let mo = String(model || '').trim(), tr = String(trim || '').trim(); const w = wk(mo);
    if (w.length && !MODELS.some(([, mw]) => mw.join(' ') === w.join(' '))) {
      let hit = MODELS.find(([, mw]) => mw.length < w.length && mw.every((x, i) => x === w[i]));
      if (!hit) { const tw = wk(tr); for (let k = Math.min(w.length - 1, tw.length); k >= 1; k--) if (w.slice(-k).join(' ') === tw.slice(0, k).join(' ')) { const base = mo.split(/\s+/).slice(0, w.length - k).join(' '); hit = [base, wk(base)]; break; } }
      if (hit) { const extra = mo.split(/\s+/).slice(hit[1].length).join(' '); if (!wk(tr).join(' ').startsWith(wk(extra).join(' '))) tr = (extra + ' ' + tr).trim(); mo = hit[0]; }
    }
    tr = trimClean(tr);
    const l = TL[tk(mo)]; if (l) { let h = l.find(x => tk(x) === tk(tr));
      if (!h) { const tw = wk(tr);   // the longest saved trim inside a long one ("Crew Cab Short Box Elevation Diesel" -> Elevation)
        h = l.map(x => [x, wk(x)]).filter(([, xw]) => xw.length && tw.some((_, i) => xw.every((y, j) => tw[i + j] === y))).sort((a, b) => b[1].length - a[1].length).map(x => x[0])[0]; }
      if (h) tr = h; }
    const a = TA[tk(mo)]; if (a && a[tk(tr)]) tr = a[tk(tr)];
    return [mo, tr];
  };
}
function headerRow(grid) {
  const isStock = v => ALIAS['Stock #'].includes(String(v == null ? '' : v).replace(/\s+/g, ' ').trim().toLowerCase()) || String(v).trim() === 'stock_number';
  if ((grid[0] || []).some(isStock)) return 0;
  for (let i = 1; i < Math.min(grid.length, 16); i++) if ((grid[i] || []).some(isStock)) return i;
  return 0;
}
function parseCsvText(name, text, Papa) {
  text = text.replace(/^﻿/, '');
  const r = Papa.parse(text, { skipEmptyLines: true });
  const hi = headerRow(r.data), head = r.data[hi] || [], seen = {};
  const columns = head.map(h => { h = String(h); if (seen[h] != null) { seen[h]++; return h + '.' + seen[h]; } seen[h] = 0; return h; });
  const rows = r.data.slice(hi + 1).map(a => { const o = {}; columns.forEach((c, i) => o[c] = a[i] == null ? '' : String(a[i])); return o; });
  return { name, kind: 'table', ext: 'csv', columns, rows };
}
function parseXlsx(name, buf, XLSX) {
  const wb = XLSX.read(buf, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const a = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null, blankrows: false });
  const hi = headerRow(a), columns = (a[hi] || []).map((h, i) => h == null ? 'Unnamed: ' + i : String(h));
  const cell = v => v == null ? 'nan' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(v)) : v instanceof Date ? v.toISOString().slice(0, 19).replace('T', ' ') : String(v);
  const rows = a.slice(hi + 1).map(r => { const o = {}; columns.forEach((c, i) => o[c] = cell(r[i])); return o; });
  return { name, kind: 'table', ext: 'xlsx', columns, rows };
}

// pdf.js -> pdfplumber-like words and filled rects (top-based coordinates)
async function pdfPages(data, pdfjsLib, measure) {
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(data), isEvalSupported: false }).promise;
  const out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p), [vx0, vy0, vx1, vy1] = page.view, PH = vy1 - vy0;
    const tc = await page.getTextContent();
    let words = [], text = [], lastY = null;
    tc.items.forEach((it, idx) => {
      if (!('str' in it)) return;
      const [a, b, c, d, e, f] = it.transform, size = Math.hypot(c, d) || Math.abs(d) || 1;
      const st = tc.styles[it.fontName] || {}; const desc = (st.descent != null ? st.descent : -0.207) * size;
      const top = PH - (f - vy0 + desc + size), bottom = PH - (f - vy0 + desc);
      if (lastY != null && Math.abs(lastY - f) > 1) text.push('\n'); else if (text.length) text.push(' ');
      text.push(it.str); lastY = f;
      const s = it.str, total = measure(s) || s.length || 1;
      const re = /\S+/g; let m;
      while ((m = re.exec(s))) {
        const x0 = e - vx0 + it.width * (measure(s.slice(0, m.index)) / total);
        const x1 = e - vx0 + it.width * (measure(s.slice(0, m.index + m[0].length)) / total);
        words.push({ text: m[0], x0, x1, top, bottom, item: idx });
      }
    });
    // merge words from different text items that touch (pdfplumber x_tolerance=1.5)
    words.sort((u, v) => Math.round(u.top) - Math.round(v.top) || u.x0 - v.x0);
    const merged = [];
    for (const w of words) {
      const pv = merged[merged.length - 1];
      if (pv && pv.item !== w.item && Math.abs(pv.top - w.top) < 3 && w.x0 - pv.x1 <= 1.5 && w.x0 >= pv.x0) { pv.text += w.text; pv.x1 = w.x1; pv.item = w.item; }
      else merged.push(Object.assign({}, w));
    }
    // filled yellow rectangles from the operator list
    const ops = await page.getOperatorList(), O = pdfjsLib.OPS, rects = [];
    let ctm = [1, 0, 0, 1, 0, 0], fill = [0, 0, 0], stack = [], path = null;
    const mul = (m, n) => [m[0]*n[0]+m[1]*n[2], m[0]*n[1]+m[1]*n[3], m[2]*n[0]+m[3]*n[2], m[2]*n[1]+m[3]*n[3], m[4]*n[0]+m[5]*n[2]+n[4], m[4]*n[1]+m[5]*n[3]+n[5]];
    const pt = (x, y) => [ctm[0]*x + ctm[2]*y + ctm[4], ctm[1]*x + ctm[3]*y + ctm[5]];
    const toRgb = a => { if (typeof a[0] === 'string') { const h = a[0].replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255); }
      const v = Array.from(a).slice(0, 3); return v.some(x => x > 1) ? v.map(x => x / 255) : v; };
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i], args = ops.argsArray[i];
      if (fn === O.save) stack.push([ctm, fill]);
      else if (fn === O.restore) { const s = stack.pop(); if (s) [ctm, fill] = s; }
      else if (fn === O.transform) ctm = mul(args, ctm);
      else if (fn === O.setFillRGBColor) fill = toRgb(args);
      else if (fn === O.constructPath) {
        const [sub, coords] = args; let k = 0; path = path || [];
        for (const op of sub) {
          if (op === O.rectangle) { const [x, y, w, h] = coords.slice(k, k + 4); k += 4; path.push(pt(x, y), pt(x + w, y), pt(x, y + h), pt(x + w, y + h)); }
          else if (op === O.moveTo || op === O.lineTo) { path.push(pt(coords[k], coords[k + 1])); k += 2; }
          else if (op === O.curveTo) { path.push(pt(coords[k + 4], coords[k + 5])); k += 6; }
          else if (op === O.curveTo2 || op === O.curveTo3) { path.push(pt(coords[k + 2], coords[k + 3])); k += 4; }
        }
      } else if ([O.fill, O.eoFill, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke].includes(fn)) {
        if (path && path.length) { const xs = path.map(q => q[0]), ys = path.map(q => q[1]);
          rects.push({ fill: fill.slice(), x0: Math.min(...xs) - vx0, x1: Math.max(...xs) - vx0, top: PH - (Math.max(...ys) - vy0), bottom: PH - (Math.min(...ys) - vy0) }); }
        path = null;
      } else if (fn === O.stroke || fn === O.closeStroke || fn === O.endPath) path = null;
    }
    out.push({ height: PH, words: merged, text: text.join(''), rects });
  }
  return out;
}

// 1 of 1 inventory PDF -> {inv, hasPkgs, ndeal, invdate}; null if this PDF is not one
function readInventoryPdf(pages, warn) {
  if (!pages.length || !pages[0].text.includes('Stock #')) return null;
  const inv = {}; let hasPkgs = false;
  pages.forEach((p, pi) => {
    const words = p.words, sw = words.find(w => w.text === 'Stock');
    if (!sw) { warn('1 of 1 PDF page ' + (pi + 1) + ' has no Stock header; skipped'); return; }
    const hy = sw.top, H = {};
    for (const w of words) if (Math.abs(w.top - hy) < 2) H[w.text] = w.x0;
    hasPkgs = 'Packages' in H;
    const need = ['Yr', 'Trim', 'Ext.', 'Int.', hasPkgs ? 'Packages' : 'Online'];
    if (need.some(k => !(k in H))) { warn('1 of 1 PDF page ' + (pi + 1) + ' header is missing ' + need.filter(k => !(k in H)).join(', ') + '; skipped'); return; }
    const b = [H.Yr - 6, H.Trim - 2, H['Ext.'] - 2, H['Int.'] - 2, (hasPkgs ? H.Packages : H.Online) - 2, 1e4];
    const yel = p.rects.filter(r => r.fill.length >= 3 && r.fill[0] > .9 && r.fill[1] > .8 && r.fill[2] < .3);
    const lines = new Map();
    for (const w of words) if (hy + 3 < w.top && w.top < p.height - 30) { const k = pyRound(w.top); if (!lines.has(k)) lines.set(k, []); lines.get(k).push(w); }
    for (const ws of lines.values()) {
      ws.sort((u, v) => u.x0 - v.x0); const mid = (ws[0].top + ws[0].bottom) / 2, xs = [0].concat(b);
      const v = []; for (let i = 0; i < 6; i++) v.push(ws.filter(w => xs[i] <= w.x0 && w.x0 < xs[i + 1] && !w.text.startsWith('$')).map(w => w.text).join(' '));
      if (!/\d/.test(v[0]) || !v[1]) continue;
      inv[stk(v[0])] = { ext: v[3], int: v[4], pkgs: hasPkgs ? v[5] : '', yellow: yel.some(r => r.top - 1 <= mid && mid <= r.bottom + 1) };
    }
  });
  const t = pages[0].text.replace(/[ \t]+/g, ' ');
  let m = t.match(/among (\d+) area dealers/); const ndeal = m ? m[1] : '?';
  m = t.match(/as of (\w+) (\d+), (\d{4})/); let invdate = '?';
  if (m) { const mi = MONTHS.findIndex(x => x.toLowerCase().startsWith(m[1].toLowerCase().slice(0, 3))); if (mi >= 0) invdate = (mi + 1) + '/' + parseInt(m[2], 10) + '/' + m[3]; }
  return { inv, hasPkgs, ndeal, invdate };
}

// ---------- table roles ----------
// drivetrain the way a sheet would say it: AWD, 4WD, FWD, RWD
const driveShort = d => { d = String(d || '').trim(); if (!d) return ''; return /four|4wd|4x4|4 wd/i.test(d) ? '4WD' : /all|awd/i.test(d) ? 'AWD' : /front|fwd/i.test(d) ? 'FWD' : /rear|rwd|4x2|2wd/i.test(d) ? 'RWD' : d; };
const ALIAS = {
  'Stock #': ['stock #', 'stock', 'stock number', 'stock no', 'stock no.', 'stock#', 'stock num', 'stk', 'stk #', 'stk#', 'stock id'],
  'Age': ['age', 'age (days)', 'days in stock', 'days', 'dis', 'inventory age', 'days in inventory', 'vehicle age', 'age in days', 'days on lot', 'aging', 'stock age'],
  'Online Price': ['online price', 'internet price', 'web price', 'website price', 'advertised price', 'selling price', 'sale price', 'internet selling price'],
  'Exterior Color': ['exterior color', 'exterior', 'ext color', 'ext. color', 'exterior colour', 'exterior color description', 'ext color description'],
  'Interior Color': ['interior color', 'interior', 'int color', 'int. color', 'interior colour', 'interior color description', 'int color description'],
  'Packages': ['packages', 'package', 'pkgs', 'options'],
  'Drivetrain': ['drivetrain', 'drive type', 'drive train', 'drive'],
  'Group': ['group', 'dealer group', 'auto group', 'automotive group'],
  'OneOfOne': ['1 of 1', 'is 1 of 1', 'one of one', '1of1'],
  'Status': ['status', 'stock status', 'vehicle status', 'inventory status', 'unit status', 'in transit', 'in-transit', 'intransit', 'transit', 'transit status'],
};
// in transit: a status that says so ("In Transit", "TRANSIT"), or a yes in an In Transit column
const isTransit = (val, col) => /transit/i.test(String(val)) || (/transit/i.test(String(col || '')) && /^(y|yes|true|1|x)$/i.test(String(val).trim()));
function aliased(t) {
  let cols = t.columns.map(c => String(c).replace(/\s+/g, ' ').trim()); const map = {};
  t.columns.forEach((c, i) => map[cols[i]] = c);
  const ren = {};
  for (const [k, opts] of Object.entries(ALIAS)) { const hit = cols.find(c => opts.includes(c.toLowerCase())); if (hit) ren[k] = map[hit]; else if (cols.includes(k)) ren[k] = map[k]; }
  return { has: k => k in ren, get: (r, k) => k in ren ? r[ren[k]] : '' , col: k => ren[k], cols };
}
function classify(t) {
  if (t.kind === 'pdf') return 'pdf';
  const set = new Set(t.columns);
  if (t.ext === 'csv' && ['category', 'stock_number', 'sub_category'].every(c => set.has(c))) return 'offers';
  const a = aliased(t);
  if (a.cols.includes('category')) return 'other';
  if (a.has('Stock #') && a.has('Age')) return 'audit';
  if (a.has('Stock #')) return 'oneofone';
  return 'other';
}
function fileDate(name) { const m = name.match(/(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[2]) + '/' + (+m[3]) + '/' + m[1] : null; }

// ---------- the lease sheet ----------
function abbr1(s) {
  s = s.replace(/^Rs /, '').replace(' (natural Tan)', '');
  s = s.replace(/\bJet Black\b/g, 'Jet Blk');
  s = s.replace(/\bwith\b/gi, 'w/').split('w/ ').join('w/');
  s = s.replace(/\baccents?\b|\bacce?n?$/gi, 'Acc');
  s = s.replace(/\bstitching\b/gi, 'Stitch');
  return s.split(' and ').join(' ').split('Ebony and w/').join('Ebony w/').split(' Seats w/').join(' w/').split(' Interior').join('');
}
function abbr2(s) {
  s = s.replace(/^Rs /, '').replace(' (natural Tan)', '');
  s = s.replace(/\bJet Black\b/g, 'Jet Blk');
  s = s.replace(/\bSeats?\b/gi, '').split(' Interior').join('');
  s = s.replace(/\bwith\b/gi, 'w/').split('w/ ').join('w/').split('W/').join('w/');
  s = s.replace(/\baccents?\b|\bacce?n?$/gi, 'Acc');
  s = s.replace(/\bstitch\w*\b/gi, 'Stitch');
  s = s.split(' and ').join(' ').split('Ebony and w/').join('Ebony w/');
  return s.replace(/\s+/g, ' ').trim();
}
// package names on the lease sheet, short: "Elevation Premium Package (contents vary by model)" -> "Elevation Prem"
const PK_ABBR = { premium: 'Prem', suspension: 'Susp', technology: 'Tech', equipment: 'Equip', advanced: 'Adv', assistance: 'Assist' };
const PK_GENERIC = new Set(['accessory', 'accessories', 'special', 'option', 'options']);
function pkShort(n) {
  let s = String(n || '').replace(/\([^)]*\)/g, ' ').replace(/[-–(]?\s*\$\s?[\d,]+(\.\d+)?\s*\)?/g, ' ').replace(/\bdealer[- ]?installed\b/gi, ' ').replace(/\s+/g, ' ').replace(/^[\s,;:-]+|[\s,;:-]+$/g, '').trim();
  if (!s) return String(n || '').trim();
  let w = s.split(' ').map(x => { const l = x.toLowerCase(); if (PK_ABBR[l]) return PK_ABBR[l];
    if (/^[a-z]/.test(x) || (/^[A-Z]{4,}$/.test(x))) return x[0].toUpperCase() + x.slice(1).toLowerCase(); return x; });
  const isPk = x => /^(package|pkg|pack)$/i.test(x), isEd = x => /^edition$/i.test(x);
  const rest = w.filter(x => !isPk(x) && !isEd(x));
  const generic = rest.length && rest.every(x => PK_GENERIC.has(x.toLowerCase()));
  if (generic) w = rest.map(x => x.replace(/^Accessories$/, 'Accessory')).concat(['Pack']);
  else w = w.filter(x => !isPk(x));
  return w.join(' ') || s;
}
function pk(s) {
  s = String(s || ''); if (!s || s === DASH) return s;
  return [...new Set(pkOld(s).split(/\s*;\s*/).filter(Boolean).map(pkShort))].join('; ');
}
function pkOld(s) {
  return s.split('License Plate Bracket, Front Mounting Pkg').join('Front Plate Mount Pkg')
    .split('License Plate Front Mounting Pkg').join('Front Plate Mount Pkg')
    .split('Gooseneck / 5TH Wheel Prep Pkg').join('Gooseneck/5th Wheel Prep Pkg');
}
function lname(l) { l = String(l).toUpperCase(); return l.startsWith('GMF') ? 'GM Financial' : l.startsWith('USB') ? 'U.S. Bank' : l.startsWith('ALLY') ? 'Ally' : title(l); }

/* prepare(files, stores, opts) -> everything needed to preview and draw.
   files: [{name, kind:'table'|'pdf', ...}] with PDFs already turned into pages via pdfPages (field pages).
   opts.aged: days for red (default 100). */
// lease mileage for one offer row: the file's miles column when it has one, otherwise the terms wording (7.5k miles, 7,500 miles, 7500 mi)
function offerMiles(r) {
  const m = parseFloat(String(r.miles == null ? '' : r.miles).replace(/,/g, '')); if (m > 0) return Math.round(m);
  const t = String(r.terms || ''), k = t.match(/(\d+(?:\.\d+)?)\s*k\s*mi/i); if (k) return Math.round(parseFloat(k[1]) * 1000);
  const n = t.match(/\b(\d{1,3}(?:,\d{3})+|\d{4,6})\s*(?:miles|mi)\b/i); return n ? parseInt(n[1].replace(/,/g, ''), 10) : 0; }
const milesTxt = n => n ? (n % 1000 ? (n / 1000).toFixed(1) : String(n / 1000)) + 'K' : '';
// tax wording in an offer's terms: 'inc' (includes taxes), 'exc' (plus / excludes tax), '' (not mentioned)
function offerTax(r) { const t = String(r.terms || '');
  if (/\b(?:plus|excl\w*|not\s+includ\w*|before)\s+(?:all\s+)?(?:applicable\s+)?tax/i.test(t)) return 'exc';
  return /\b(?:includ\w*|incl\.?|with)\s+(?:all\s+)?(?:applicable\s+)?tax/i.test(t) ? 'inc' : ''; }
function prepare(files, stores, opts) {
  opts = opts || {}; const AGED = opts.aged == null ? 100 : (+opts.aged || 0), warnings = [], warn = w => warnings.push(w);
  const owner = makeOwner(stores);
  const TR = new Set(); let trFound = false;   // in-transit stock numbers, from any file with a status column
  // vAuto puts IN_TRANSIT_NEW in its Tags (any column); a Status / In Transit column works too
  const readTransit = (f, a, sOf) => {
    const cols = f.columns || Object.keys(f.rows[0] || {});
    if (a.has('Status') || cols.some(k => /tag/i.test(k))) trFound = true;
    for (const r of f.rows) {
      const hit = (a.has('Status') && isTransit(a.get(r, 'Status'), a.col('Status'))) || cols.some(k => /IN[_ -]?TRANSIT/i.test(String(r[k] == null ? '' : r[k])));
      if (hit) { trFound = true; const s = sOf(r); if (s) TR.add(s); } } };
  const roles = files.map(f => ({ f, role: classify(f) }));

  // 1 of 1 sources: the comparison's Walser 1 of 1s export wins; the inventory PDF is the fallback
  let inv = {}, hasPkgs = false, ndeal = '?', invdate = '?', pdfFound = false;
  for (const { f, role } of roles) if (role === 'pdf' && f.pages) {
    const r = readInventoryPdf(f.pages, warn); if (!r) { f.role = 'unused PDF (no "Stock #" on page 1)'; continue; }
    f.role = '1 of 1 inventory PDF'; pdfFound = true; Object.assign(inv, r.inv); hasPkgs = r.hasPkgs; ndeal = r.ndeal; invdate = r.invdate;
  }
  // the 1 of 1 Finder's list: the full Walser inventory with a 1 of 1 flag; it stands in for the 1 of 1 PDF
  let listFound = false;
  for (const { f, role } of roles) if (role === 'oneofone' && f.columns.includes('Area Dealers') && aliased(f).has('OneOfOne')) {
    const a = aliased(f); f.isList = true; listFound = true; f.role = '1 of 1 Finder list';
    const linv = {};
    for (const r of f.rows) { const s = stk(a.get(r, 'Stock #')); if (!s) continue;
      linv[s] = { ext: String(a.get(r, 'Exterior Color') || ''), int: String(a.get(r, 'Interior Color') || ''), pkgs: String(a.get(r, 'Packages') || ''),
        yellow: /^(y|yes|true|1|x)$/i.test(String(a.get(r, 'OneOfOne')).trim()) }; }
    readTransit(f, a, r => stk(a.get(r, 'Stock #')));
    inv = linv; hasPkgs = a.has('Packages'); ndeal = String((f.rows[0] || {})['Area Dealers'] || '?'); invdate = String((f.rows[0] || {})['As Of'] || '?');
  }
  if (listFound) for (const { f } of roles) if (f.role === '1 of 1 inventory PDF') f.role = 'not used (1 of 1 Finder list is used instead)';
  let one = null;
  for (const { f, role } of roles) if (role === 'oneofone' && !f.isList) {
    if (listFound) { f.role = 'not used (1 of 1 Finder list is used instead)'; continue; }
    const a = aliased(f); let rows = f.rows;
    if (a.has('OneOfOne')) rows = rows.filter(r => /^(y|yes|true|1|x)$/i.test(String(a.get(r, 'OneOfOne')).trim()));
    if (a.has('Group') && rows.some(r => /walser/i.test(a.get(r, 'Group')))) rows = rows.filter(r => /walser/i.test(a.get(r, 'Group')));
    one = one || { map: {}, hasPkgs: false, date: '?', names: [] };
    one.hasPkgs = one.hasPkgs || a.has('Packages'); one.date = fileDate(f.name) || one.date; one.names.push(f.name);
    for (const r of rows) { const s = stk(a.get(r, 'Stock #')); if (s) one.map[s] = { ext: clean(a.get(r, 'Exterior Color')), int: clean(a.get(r, 'Interior Color')), pkgs: clean(a.get(r, 'Packages')) }; }
    f.role = 'Walser 1 of 1s list';
  }
  const mode = listFound ? 'pdf' : one ? 'export' : pdfFound ? 'pdf' : 'none';
  if (one && pdfFound) for (const { f } of roles) if (f.role === '1 of 1 inventory PDF') f.role = 'not used (1 of 1s list is used instead)';

  // audits (csv first, then xlsx, like the scripts)
  const aud = {}, audKinds = { tek: [], va: [] }; let AUDDATE = '?';
  const audits = roles.filter(x => x.role === 'audit');
  for (const { f } of audits.filter(x => x.f.ext === 'csv').concat(audits.filter(x => x.f.ext !== 'csv'))) {
    const tek = ['option codes', 'vehicle location', 'vin #'].some(k => f.columns.some(c => String(c).trim().toLowerCase() === k));   // Tekion export columns
    f.role = tek ? 'Tekion Report' : 'vAuto Report'; (tek ? audKinds.tek : audKinds.va).push(f.name);
    const a = aliased(f), d = fileDate(f.name); if (d) AUDDATE = d;
    readTransit(f, a, r => stk(a.get(r, 'Stock #')));
    const stocks = f.rows.map(r => stk(a.get(r, 'Stock #'))), home = mostCommon(stocks.map(owner));
    // Tekion exports keep cars that are gone (Transferred Out, Cancelled, Draft…): those don't count as in stock, so a lease
    // offer on one is flagged like a sold car
    const gone = r => { const st = String(r.Status == null ? (r['Status'] || '') : r.Status); const loc = String(r['Vehicle Location'] || '');
      return /^(cancel|draft|sold|delivered|void|deleted|wholesale|transferred)/i.test(st.trim()) || /^(sold|src-cpo)$/i.test(loc.trim()); };
    f.rows.forEach((r, i) => {
      const s = stocks[i]; if (gone(r)) return;
      const rec = { age: clean(a.get(r, 'Age')).replace(/\.0$/, ''), price: clean(a.get(r, 'Online Price')), drive: driveShort(clean(a.get(r, 'Drivetrain'))), pkgs: clean(a.get(r, 'Packages')),
        ext: title(clean(a.get(r, 'Exterior Color'))), int: clean(a.get(r, 'Interior Color')), home: home === owner(s) };
      if (!(s in aud) || rec.home) aud[s] = rec;
    });
  }
  if (!Object.keys(aud).length) warn('No vAuto or Tekion report found (need a file with Stock # and Age columns). Age and Online Price will be blank.');
  const AUDNAME = audKinds.tek.length && audKinds.va.length ? 'vAuto/Tekion report' : audKinds.tek.length ? 'Tekion report' : 'vAuto report';

  // lease offers
  let offers = [], fin = [];
  for (const { f } of roles.filter(x => x.role === 'offers')) {
    f.role = 'Dynamic Payments';
    fin = fin.concat(f.rows.filter(r => String(r.category).trim().toLowerCase() !== 'lease' && String(r.sub_category || '').trim()).map(r => Object.assign({}, r, { stock_number: stk(r.stock_number) })));
    let rows = f.rows.filter(r => String(r.category).trim().toLowerCase() === 'lease').map(r => Object.assign({}, r, { stock_number: stk(r.stock_number) }));
    if (!rows.length) { f.role = 'Dynamic Payments (no lease rows)'; continue; }
    for (const [a, b] of [['payment', 'lease_amount_per_month'], ['term', 'lease_months'], ['due_at_signing', 'lease_due_at_signing']])
      if (!f.columns.includes(a) || rows.every(r => r[a] === '')) rows.forEach(r => r[a] = r[b] != null ? r[b] : '');
    const home = mostCommon(rows.map(r => owner(r.stock_number)));
    rows.forEach(r => { r.home = home === owner(r.stock_number); r.terms = r.terms || ''; });
    readTransit({ rows }, aliased(f), r => r.stock_number);
    offers = offers.concat(rows);
  }
  if (!offers.length) throw new Error('No lease offers found. Add a Dynamic Payments Offers or Lease Offers CSV (needs category, stock_number and sub_category columns).');
  const unmatched = Array.from(new Set(offers.filter(r => owner(r.stock_number) == null).map(r => r.stock_number))).sort(cmpStr);
  const allOffers = offers.slice();   // every store's offers: the offer list doesn't depend on which stores are picked
  offers = offers.filter(r => owner(r.stock_number) != null);
  const hs = {}; for (const r of offers) (hs[r.stock_number] = hs[r.stock_number] || new Set()).add(r.home);
  const dups = Object.keys(hs).filter(s => hs[s].size > 1).sort(cmpStr);
  const dset = new Set(dups); offers = offers.filter(r => !dset.has(r.stock_number) || r.home);
  const allTerms = offers.map(r => r.terms).join(' ');
  const mm = mostCommon(Array.from(allTerms.matchAll(/(\d+)k miles/g), m => m[1]));
  const MILES = mm != null ? (parseInt(mm, 10) * 1000).toLocaleString('en-US') : '10,000';
  const dd = mostCommon(Array.from(allTerms.matchAll(/\$(\d+) Documentation/g), m => m[1]));
  const DOC = dd != null ? dd : '350';

  const OKEY = n => String(n || '').trim().toLowerCase();
  const typeCount = new Map(); for (const r of allOffers.concat(fin)) { const n = String(r.sub_category || '').trim(), k = OKEY(n); if (!n) continue; const t = typeCount.get(k) || { name: n, category: String(r.category || '').trim() || 'Lease', stocks: new Set() }; t.stocks.add(r.stock_number); typeCount.set(k, t); }
  const ORDER = ['first and fees', '10% msrp', 'sign and drive'];
  const offerTypes = Array.from(typeCount.entries()).sort((a, b) => (a[1].category.toLowerCase() === 'lease' ? 0 : 1) - (b[1].category.toLowerCase() === 'lease' ? 0 : 1)
      || ((ORDER.indexOf(a[0]) + 1 || 99) - (ORDER.indexOf(b[0]) + 1 || 99)) || cmpStr(a[1].name, b[1].name)).map(([k, t]) => ({ key: k, name: t.name, category: t.category, cars: t.stocks.size }));
  const PICK = new Set((Array.isArray(opts.offers) ? opts.offers : ['First and Fees', '10% MSRP']).map(OKEY));
  const SHORT = { 'first and fees': 'F&F', '10% msrp': '10%', 'sign and drive': 'S&D' };
  const finBy = {}; for (const r of fin) (finBy[r.stock_number] = finBy[r.stock_number] || []).push(r);
  const stores_ = stores.map(([store]) => buildStore(store));
  return { audKind: audKinds.tek.length && audKinds.va.length ? 'vAuto + Tekion reports' : audKinds.tek.length ? 'Tekion Report' : 'vAuto Report', mode, offerTypes, stores: stores_, trFound, trCount: TR.size, warnings, dups, unmatched, AUDDATE, invdate, ndeal, auditCount: Object.keys(aud).length, invCount: Object.keys(inv).length,
    oneCount: one ? Object.keys(one.map).length : 0, oneDate: one ? one.date : '?', files: files.map(f => ({ name: f.name, role: f.role || 'not used' })) };

  function buildStore(store) {
    const o = offers.filter(r => owner(r.stock_number) === store);
    const ten = o.some(r => r.sub_category === '10% MSRP');
    const vs = [], dropped = [], bad = [], transitOut = [], groupsOrder = new Map(), keepTR = opts.transit !== false, fixMT = modelTrimFixer(opts.trims, opts.trimAlt);
    for (const r of o) { if (!groupsOrder.has(r.stock_number)) groupsOrder.set(r.stock_number, []); groupsOrder.get(r.stock_number).push(r); }
    for (const [s, g] of groupsOrder) {
      let of = {};
      try { for (const r of g.concat(finBy[s] || [])) of[String(r.sub_category).trim()] = { pmt: money(r.payment), mo: r.term, due: money(r.due_at_signing), end: md(r.end_date), lender: r.lender }; }
      catch (e) { bad.push(s + ': ' + e.message); continue; }
      if (!('First and Fees' in of)) { dropped.push(s); continue; }
      if (TR.has(s) && !keepTR) { transitOut.push(s); continue; }
      const ends = Array.from(new Set(Object.entries(of).filter(([k]) => k !== 'Sign and Drive' && g.some(r => String(r.sub_category).trim() === k)).map(([, x]) => x.end)))
        .sort((a, b) => cmpTuple(a.split('/').map(Number), b.split('/').map(Number)));
      const au = aud[s], r0 = g[0];
      let price = 'N/A'; if (au && au.price) { try { price = money(au.price); } catch (e) { warn(s + ': audit price "' + au.price + '" is not a number'); } }
      const age = au && au.age ? au.age : DASH, agen = /^\d+$/.test(age) ? parseInt(age, 10) : null;
      let v;
      if (mode === 'pdf') {
        const iv = inv[s];
        const hl = (!iv || price === 'N/A') ? 'orange' : (AGED > 0 && agen != null && agen >= AGED) ? 'red' : iv.yellow ? 'yellow' : null;
        v = { one: !!(iv && iv.yellow), ext: iv ? iv.ext : DASH, int: iv ? abbr1(iv.int) : DASH, pkgs: iv ? (pk(iv.pkgs) || DASH) : DASH, hl, why: !iv ? 'not in 1 of 1 inventory (sold?)' : price === 'N/A' ? 'no online price' : '' };
      } else {
        const ov = mode === 'export' ? one.map[s] : null, yellow = !!ov;
        // orange marks every aged car; an aged 1 of 1 also gets a red border
        const aged = AGED > 0 && agen != null && agen >= AGED;
        const hl = (!au || price === 'N/A') ? 'orange' : aged ? 'red' : yellow ? 'yellow' : null;
        const ext = (ov && ov.ext ? title(ov.ext) : '') || (au ? au.ext : '');
        const int = abbr2((ov && ov.int) || (au ? au.int : ''));
        v = { one: yellow, ext: ext || DASH, int: int || DASH, pkgs: ov && ov.pkgs ? pk(ov.pkgs) : DASH, hl, why: !au ? `not in the ${AUDNAME} (sold?)` : price === 'N/A' ? 'no online price' : '' };
      }
      const xs = (opts.extra || {})[s] || {};   // packages and drivetrain from the Walser Tekion report or pulls
      if (v.pkgs === DASH) v.pkgs = pk(xs.pkgs || (au && au.pkgs) || '') || DASH;
      v.drive = driveShort(xs.drive) || (au && au.drive) || DASH;
      const [mo, tr] = fixMT(r0.model, r0.trim);
      Object.assign(v, { agedOne: v.hl === 'red' && !!v.one, stock: s, model: mo, yr: String(r0.year).slice(-2), trim: tr, price, age: TR.has(s) ? 'Transit' : age, transit: TR.has(s), end: ends[0] + (ends.length > 1 ? DAG : '') });
      const ff = of['First and Fees'], tn = of['10% MSRP'];
      Object.assign(v, { ff_due: ff.due, ff_pmt: ff.pmt, ff_mo: ff.mo, ten_due: tn ? tn.due : DASH, ten_pmt: tn ? tn.pmt : DASH, ten_mo: tn ? tn.mo : '' });
      offerTypes.forEach((t, j) => { if (t.key === 'first and fees' || t.key === '10% msrp') return; const x = Object.entries(of).find(([k]) => OKEY(k) === t.key);
        v['x' + j + '_due'] = x ? x[1].due : DASH; v['x' + j + '_pmt'] = x ? x[1].pmt : DASH; v['x' + j + '_mo'] = x ? x[1].mo : ''; });
      { const ms = g.map(offerMiles).filter(Boolean), mm = mostCommon(ms), mixed = new Set(ms).size > 1;   // lease miles per year for this car
        v.milesN = mm || 0; v.miles = mm ? milesTxt(mm) + (mixed ? DAG : '') : DASH; v.milesMixed = mixed;
        const tx = g.map(offerTax); v.tax = tx.includes('inc') ? 'inc' : tx.includes('exc') ? 'exc' : ''; }
      v.color = v.ext === DASH && v.int === DASH ? DASH : `${v.ext} | ${v.int}`;
      v.sort = [num(ff.pmt), price !== 'N/A' ? num(price) : 0, s];
      vs.push(v);
    }
    if (bad.length) warn(store + ': skipped cars with unreadable offer numbers: ' + bad.join('; '));
    const pkgCol = (mode === 'pdf' ? hasPkgs : mode === 'export' ? one.hasPkgs : false) || vs.some(v => v.pkgs !== DASH), driveCol = vs.some(v => v.drive !== DASH);
    // tax: what the offers' terms say. Most cars set the wording; cars that differ get ‡ on their payments
    const TAXMK = '\u2021', nInc = vs.filter(v => v.tax === 'inc').length, incMain = nInc * 2 > vs.length, anyExc = vs.some(v => v.tax === 'exc');
    const notTxt = anyExc ? 'Payments EXCLUDE tax' : 'Tax not included', taxTxt = incMain ? 'Payments INCLUDE tax' : notTxt;
    const odd = vs.filter(v => (v.tax === 'inc') !== incMain);
    odd.forEach(v => Object.keys(v).forEach(k => { if (/^(ff|ten|x\d+)_pmt$/.test(k) && v[k] !== DASH) v[k] = v[k] + TAXMK; }));
    const taxNote = odd.length ? ` ${DOT} ${TAXMK} = ${incMain ? (anyExc ? 'payment EXCLUDES tax' : 'tax not included') : 'payment INCLUDES tax'}` : '';
    const noMi = vs.filter(v => !v.milesN).length; if (noMi) warn(store + `: lease miles per year aren't in the offers file for ${noMi} car${noMi === 1 ? '' : 's'} (shown as ${DASH})`);
    const miNote = vs.some(v => v.milesMixed) ? ` ${DOT} ${DAG} after Lease Mi/Yr = this car's offers use different mileages; most common shown` : '';

    const lend = {}; for (const r of o) if (r.sub_category !== 'Sign and Drive') { try { (lend[lname(r.lender)] = lend[lname(r.lender)] || new Set()).add(md(r.end_date)); } catch (e) {} }
    const endtxt = Object.keys(lend).sort(cmpStr).map(k => k + ' ' + Array.from(lend[k]).sort(cmpStr).join('/')).join(', ');
    const acq = {}; for (const r of o) if (r.sub_category === 'First and Fees') { const a = toFloat(r.acquisition_fee || 0); acq[lname(r.lender)] = isNaN(a) ? 0 : Math.trunc(a); }
    const acqtxt = Object.keys(acq).sort(cmpStr).map(l => '$' + acq[l] + ' ' + l).join(' / ');
    const src = mode === 'pdf' ? `Online Price and Age from ${AUDDATE} ${AUDNAME} ${DOT} Colors from ${invdate} 1 of 1 inventory`
      : mode === 'export' ? `Online Price, Age and colors from ${AUDDATE} ${AUDNAME} ${DOT} 1 of 1s from ${one.date} Walser 1 of 1s list`
      : `Online Price, Age and colors from ${AUDDATE} ${AUDNAME}`;
    const shown = offerTypes.filter(t => PICK.has(t.key)), on = k => shown.some(t => t.key === k);
    const defs = [on('first and fees') ? 'F&F = First & Fees, $0 cap reduction (F&F Due = first pmt + doc + acq fee + registration + taxes)' : '', on('10% msrp') ? '10% MSRP = 10% of MSRP cap reduction (Due = down + first pmt + fees + taxes)' : '']
      .concat(shown.map(t => SHORT[t.key] && !['first and fees', '10% msrp'].includes(t.key) ? `${SHORT[t.key]} = ${t.name}` : '')).filter(Boolean);
    const sub = (defs.length ? defs.join(` ${DOT} `) + ` ${DOT} ` : '')
      + `${taxTxt}${taxNote} ${DOT} Ends: ${endtxt} ${DOT} ${DAG} = offers end on different dates; earliest shown${miNote} ${DOT} ${src} ${DOT} ${DASH} = not available`;
    const foot = `${taxTxt}${taxNote} ${DOT} Lease miles per year are per car (Lease Mi/Yr) ${DOT} $0 security deposit ${DOT} $${DOC} doc fee ${DOT} Acquisition fee on F&F: ${acqtxt} ${DOT} Subject to credit approval`;
    let legend = mode === 'pdf' ? [['yellow', `Purple = 1 of 1 (only one among ${ndeal} area dealers, as of ${invdate})`], ['red', `Orange = ${AGED}+ days old`], ['red', `Orange with red border = 1 of 1, ${AGED}+ days old`],
        ['orange', `Red = Sold or not advertised (not in ${invdate} inventory, or no online price)`]]
      : mode === 'export' ? [['yellow', `Purple = 1 of 1 (on the ${one.date} Walser 1 of 1s list)`], ['red', `Orange = ${AGED}+ days old`], ['red', `Orange with red border = 1 of 1, ${AGED}+ days old`],
        ['orange', `Red = Sold or not advertised (not in the ${AUDDATE} ${AUDNAME}, or no online price)`]]
      : [['red', `Orange = ${AGED} days old and over`], ['orange', `Red = Sold or not advertised (not in the ${AUDDATE} ${AUDNAME}, or no online price)`]];
    if (!(AGED > 0)) legend = legend.filter(l => l[0] !== 'red');   // no red until a day count is chosen
    legend = legend.map(([k, t]) => [k, t.replace(/^(Purple|Orange with red border|Orange|Red) = /, '').replace(/^./, x => x.toUpperCase())]);   // the swatch shows the color, so the text skips its name
    const cols = [['age', 'Age\n(Days)', 30, 'r'], ['stock', 'Stock #', 44, 'l'], ['yr', 'Yr', 13, 'l'], ['trim', 'Trim', 62, 'l'],
      ...(driveCol ? [['drive', 'Drive', 24, 'l']] : []), ['color', 'Ext. | Int. Color', 150, 'l']];
    if (pkgCol) cols.push(['pkgs', 'Packages', 120, 'l']);
    cols.push(['price', 'Online\nPrice', 42, 'r']);
    offerTypes.forEach((t, j) => { if (!shown.includes(t)) return;
      if (t.key === 'first and fees') cols.push(['ff_due', 'F&F\nDue', 40, 'r'], ['ff_pmt', 'F&F Pmt', 38, 'r'], ['ff_mo', 'Mo.', 20, 'r']);
      else if (t.key === '10% msrp') cols.push(['ten_due', '10% MSRP\nDue', 44, 'r'], ['ten_pmt', '10% Pmt', 38, 'r'], ['ten_mo', 'Mo.', 20, 'r']);
      else { const sh = SHORT[t.key] || t.name; cols.push(['x' + j + '_due', sh + '\nDue', 40, 'r', sh], ['x' + j + '_pmt', sh + ' Pmt', 38, 'r', sh], ['x' + j + '_mo', 'Mo.', 20, 'r', sh]); } });
    cols.push(['miles', 'Lease\nMi/Yr', 28, 'r'], ['end', 'Ends', 30, 'r']);
    const groups = new Map(); for (const v of vs) { if (!groups.has(v.model)) groups.set(v.model, []); groups.get(v.model).push(v); }
    const order = Array.from(groups.keys()).sort((a, b) => cmpStr(String(a).toUpperCase(), String(b).toUpperCase()))
      .map(m => [m, groups.get(m).slice().sort((a, b) => cmpTuple(a.sort, b.sort))]);
    return { store, ten, pkgCol, cols, groups: order, cars: vs, dropped, transitOut, sub, foot, legend, MILES, mode,
      noage: vs.filter(v => v.age === DASH).map(v => v.stock), noprice: vs.filter(v => v.price === 'N/A').map(v => v.stock) };
  }
}

// ---------- PDF drawing (jsPDF, same geometry as the reportlab scripts) ----------
const W = 792, H = 612, MX = 28, FS = 6.5, RH = 9.4;
const C = { navy: '#1F3864', grayhdr: '#D9D9D9', green: '#008A00', agebg: '#E2EFDA', ffbg: '#DDEBF7', tenbg: '#FCE4D6', line: '#BFBFBF',
  yellow: '#C2A8F5', goldline: '#B8860B', redline: '#C00000', orange: '#FFA94D', red: '#C00000', redhl: '#FF8585' };
const HL = { yellow: C.yellow, orange: C.redhl, red: C.orange };   // key 'red' = aged (drawn orange), key 'orange' = sold / not advertised (drawn red)
const BG = { age: C.agebg, ff_due: C.ffbg, ten_due: C.tenbg }, bgOf = k => BG[k] || (/^x\d+_due$/.test(k) ? '#E2F0D9' : null);
const BOLD = new Set(['ff_pmt', 'ten_pmt', 'price', 'age']), boldOf = k => BOLD.has(k) || /^x\d+_pmt$/.test(k);
const FONT = { 'Helvetica': ['helvetica', 'normal'], 'Helvetica-Bold': ['helvetica', 'bold'], 'Helvetica-Oblique': ['helvetica', 'italic'] };

const DUAL = false;   // default layout when no choice is passed: one full-width table; true = two side-by-side columns
const DUAL_KEYS = new Set(['age', 'stock', 'yr', 'trim', 'drive', 'pkgs', 'ext', 'int', 'color', 'miles', 'price', 'ff_due', 'ff_pmt', 'ff_mo', 'ten_due', 'ten_pmt', 'ten_mo', 'end']);
const DUAL_W = { age: 18, stock: 25, yr: 10, trim: 30, drive: 16, pkgs: 40, ext: 36, int: 36, color: 60, miles: 16, price: 25, ff_due: 22, ff_pmt: 19, ff_mo: 10, ten_due: 23, ten_pmt: 19, ten_mo: 10, end: 21 };
const DUAL_H = { color: 'Ext. | Int.', miles: 'Lease\nMi/Yr', ff_pmt: 'F&F\nPmt/Mo', ten_due: '10%\nDue', ten_pmt: '10%\nPmt/Mo' };
// split page only: payment and months in one cell ("299/36"), no $ in number columns, common color words shortened,
// and Ends moved to the header when every car ends on the same date
const SPLIT_ABBR = [[/\bLeatherette\b/gi, 'Lthrt'], [/\bLeather\b/gi, 'Lthr'], [/\bPearl\b/gi, 'Prl'], [/\bMetallic\b/gi, 'Met'], [/\bTwo[- ]Tone\b/gi, '2-Tone']];
function splitView(st) {
  const money = k => k === 'price' || /_(due|pmt)$/.test(k), abbr = t => SPLIT_ABBR.reduce((a, [r, w]) => a.replace(r, w), String(t));
  const ends = new Set(st.cars.map(v => String(v.end))), one = ends.size === 1 ? [...ends][0] : '', endsAll = one && !one.includes(DAG) && one !== DASH ? one : '';
  const conv = v => { const o = Object.assign({}, v);
    for (const k of Object.keys(v)) { if (money(k) && typeof v[k] === 'string') o[k] = v[k].replace(/\$/g, '');
      if (/_pmt$/.test(k)) { const mo = v[k.replace(/_pmt$/, '_mo')]; if (mo !== '' && mo != null && v[k] !== DASH) o[k] = o[k] + '/' + mo; } }
    ['color', 'ext', 'int'].forEach(k => { if (o[k] != null) o[k] = abbr(o[k]); }); return o; };
  const map = new Map(st.cars.map(v => [v, conv(v)]));
  return { endsAll, st: Object.assign({}, st, { cars: [...map.values()], groups: st.groups.map(([m, l]) => [m, l.map(v => map.get(v))]),
    cols: st.cols.filter(x => !/_mo$/.test(x[0]) && !(endsAll && x[0] === 'end')).map(x => /_pmt$/.test(x[0]) ? [x[0], x[1], x[2], x[3], x[4]] : x) }) };
}   // narrower headers for the two-column layout
function drawPdf(jsPDF, st, today, dual) {
  today = today || new Date(); dual = dual == null ? DUAL : !!dual;
  let endsAll = ''; if (dual) { const sv = splitView(st); st = sv.st; endsAll = sv.endsAll; }
  const FS = dual ? 5.6 : 6.5, RH = dual ? 8.3 : 9.4;   // the two-column sheet runs a size smaller so the colors fit
  const c = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [W, H], compress: true });
  c.setProperties({ title: st.store + ' — Lease Specials' });
  const GAP = 10, NP = dual ? 2 : 1;
  const gx = k => /^x\d+_(due|pmt|mo)$/.exec(k);
  const cols = dual ? st.cols.filter(x => DUAL_KEYS.has(x[0]) || gx(x[0])).map(x => { const g = gx(x[0]); return g ? [x[0], g[1] === 'mo' ? 'Mo.' : `${x[4]}\n${g[1] === 'due' ? 'Due' : 'Pmt/Mo'}`, { due: 22, pmt: 19, mo: 10 }[g[1]], x[3]] : [x[0], DUAL_H[x[0]] || x[1], DUAL_W[x[0]], x[3]]; }) : st.cols.map(x => x.slice());
  // text columns take only the width their longest entry needs; what's left is shared evenly by the number columns
  const FULL = dual ? (W - 2 * MX - GAP) / 2 : W - 2 * MX, TEXT = new Set(['trim', 'ext', 'int', 'color', 'pkgs']);
  const need = k => Math.max(0, ...st.cars.map(v => helvWidth(String(v[k] == null ? '' : v[k]), false, FS))) + 8;
  if (dual) cols.forEach(x => { if (TEXT.has(x[0])) return;   // split page: number, stock # and date columns always get the width they need, never cut
    const hw = Math.max(...String(x[1]).split('\n').map(l => helvWidth(l, true, FS))), cw = Math.max(0, ...st.cars.map(v => helvWidth(String(v[x[0]] == null ? '' : v[x[0]]), boldOf(x[0]), FS)));
    x[2] = Math.max(hw, cw) + 4; });
  const snug = x => TEXT.has(x[0]) ? Math.max(Math.min(x[2], 34), need(x[0])) : x[2];   // a text column's own need (at least its header)
  const fitted = cols.map(x => TEXT.has(x[0]) ? Math.max(x[2], need(x[0])) : x[2]), fsum = fitted.reduce((a, b) => a + b, 0);
  if (fsum <= FULL) { const nt = cols.filter(x => !TEXT.has(x[0])).length; cols.forEach((x, i) => { x[2] = fitted[i] + (TEXT.has(x[0]) ? 0 : (FULL - fsum) / nt); }); }
  else if (dual) {   // share what's left: short columns (trim, exterior) get all they need, the longest one gets the rest and is cut with …
    let left = FULL - cols.reduce((a, x) => a + (TEXT.has(x[0]) ? 0 : x[2]), 0);
    const tx = cols.map((x, i) => [x, fitted[i]]).filter(([x]) => TEXT.has(x[0])).sort((a, b) => a[1] - b[1]);
    tx.forEach(([x, nd], j) => { x[2] = Math.min(nd, left / (tx.length - j)); left -= x[2]; }); }
  else if (!dual && cols.some(x => x[0] === 'pkgs') && FULL - cols.reduce((a, x) => a + (x[0] === 'pkgs' ? 0 : snug(x)), 0) >= 120) {
    // full page with packages: every other column gets just what it needs, Packages takes the rest and wraps
    let o = 0; cols.forEach(x => { if (x[0] !== 'pkgs') { x[2] = snug(x); o += x[2]; } }); cols.find(x => x[0] === 'pkgs')[2] = FULL - o; }
  else {   // lots of offer columns: numbers keep their width (shrunk only if they alone would overflow); the text columns share
    // what's left, shortest need first; Ext. / Int. / Trim cut with …, Packages wraps (it gets at least 60 when possible)
    const num = cols.filter(x => !TEXT.has(x[0])), txt = cols.filter(x => TEXT.has(x[0])), MINT = 26;
    num.forEach(x => { const hw = Math.max(...String(x[1]).split('\n').map(l => helvWidth(l, true, FS))) + 5, cw = Math.max(0, ...st.cars.map(v => helvWidth(String(v[x[0]] == null ? '' : v[x[0]]), boldOf(x[0]), FS))) + 5;
      x[2] = Math.min(x[2], Math.max(hw, cw)); });   // numbers only as wide as their header or longest value
    let nsum = num.reduce((a, x) => a + x[2], 0); const room = FULL - txt.length * MINT;
    if (nsum > room) { const k = room / nsum; num.forEach(x => x[2] *= k); nsum = room; }
    let left = FULL - nsum; const hasPk = txt.some(x => x[0] === 'pkgs'), pkMin = hasPk ? Math.min(60, left / txt.length) : 0;
    const order = txt.filter(x => x[0] !== 'pkgs').map(x => [x, Math.max(MINT, need(x[0]))]).sort((a, b) => a[1] - b[1]);
    if (hasPk) left -= pkMin;
    order.forEach(([x, nd], j) => { x[2] = Math.max(MINT, Math.min(nd, left / (order.length - j))); left -= x[2]; });
    if (hasPk) txt.find(x => x[0] === 'pkgs')[2] = pkMin + Math.max(0, left); }
  const tw = cols.reduce((a, x) => a + x[2], 0);
  const font = (f, s) => { c.setFont(FONT[f][0], FONT[f][1]); c.setFontSize(s); };
  const sw = (s, f, size) => helvWidth(s, f === 'Helvetica-Bold', size);
  const text = (s, x, y, f, size, color, align) => { font(f, size); c.setTextColor(color); if (align === 'right') x -= sw(s, f, size); else if (align === 'center') x -= sw(s, f, size) / 2; c.text(s, x, H - y); };
  const rect = (x, y, w, h, fill, stroke) => { c.setFillColor(fill); if (stroke) { c.setDrawColor(stroke[0]); c.setLineWidth(stroke[1]); } c.rect(x, H - y - h, w, h, stroke ? 'FD' : 'F'); };
  const fit = (s, f, w, ell) => { if (sw(s, f, FS) <= w) return s; const e = ell ? ELL : ''; while (s && sw(s + e, f, FS) > w) s = s.slice(0, -1); return s + e; };
  const pad = n => String(n).padStart(2, '0');
  const printed = `Printed ${pad(today.getMonth() + 1)}/${pad(today.getDate())}/${today.getFullYear()}`;
  const S = { page: 0, y: 0, p: 0 }, TOP = H - 76, BOTTOM = 58, PX = p => MX + p * (tw + GAP);

  function newPage() {
    if (S.page) c.addPage([W, H], 'landscape');
    S.page++;
    text(`${st.store} — Lease Specials (Page ${S.page})`, MX, H - 31, 'Helvetica-Bold', 13, C.navy);
    if (endsAll) text(`ALL OFFERS END ${endsAll}`, W - MX, H - 31, 'Helvetica-Bold', 11, C.red, 'right');
    const ln = [''];
    for (const wd of st.sub.split(' ')) { const t = (ln[ln.length - 1] + ' ' + wd).trim(); if (sw(t, 'Helvetica-Oblique', 5.6) > W - 2 * MX) ln.push(wd); else ln[ln.length - 1] = t; }
    ln.slice(0, 2).forEach((l, j) => text(l, MX, H - 41.5 - j * 6.4, 'Helvetica-Oblique', 5.6, '#595959'));
    let x;
    for (let p = 0; p < NP; p++) { rect(PX(p), H - 74, tw, 22, C.navy); x = PX(p);
      for (const [k, h, w] of cols) { const hl = h.split('\n'); hl.forEach((l, j) => text(l, x + w / 2, H - 63 + (hl.length - 1) * (FS + .6) / 2 - j * (FS + .6) - FS * .35, 'Helvetica-Bold', FS, '#FFFFFF', 'center')); x += w; } }
    const y = 30, s = 7;
    text('LEGEND:', MX, y + 1, 'Helvetica-Bold', 6.5, '#000000');
    x = MX + 34;
    for (const [k, [col, txt]] of st.legend.entries()) {
      rect(x, y, s * 1.6, s, HL[col], (col === 'red' && st.legend.filter(l => l[0] === 'red').length > 1 && st.legend.findIndex(l => l[0] === 'red') !== k) ? [C.redline, 1.4] : ['#7F7F7F', .4]);
      text(txt, x + s * 1.6 + 4, y + 1, 'Helvetica', 6.5, '#000000');
      x += s * 1.6 + 24 + sw(txt, 'Helvetica', 6.5);
    }
    text(st.foot, MX, 16, 'Helvetica', 4.8, '#404040'); text(printed, W - MX, 16, 'Helvetica', 4.8, '#404040', 'right');
    S.y = TOP; S.p = 0;
  }
  // the next column on this page, or a new page
  function next() { if (S.p + 1 < NP) { S.p++; S.y = TOP; } else newPage(); }
  function groupRow(name) {
    rect(PX(S.p), S.y - RH, tw, RH, C.grayhdr);
    text(name, PX(S.p) + 1.5, S.y - RH * .75, 'Helvetica-Bold', FS + .3, C.navy);
    S.y -= RH;
  }
  // full page: Packages wrap onto more lines (the row grows); split page: one line, cut with …
  const pkc = cols.find(x => x[0] === 'pkgs');
  function wrapPk(t, w) { const out = [''];
    for (const wd of String(t).split(' ')) { const u = (out[out.length - 1] + ' ' + wd).trim(); if (out[out.length - 1] && sw(u, 'Helvetica', FS) > w) out.push(wd); else out[out.length - 1] = u; }
    return out; }
  const pkLines = v => (!pkc || dual) ? null : wrapPk(v.pkgs == null ? '' : v.pkgs, pkc[2] - 3);
  const rowH = v => { const l = pkLines(v); return RH * (l ? Math.max(1, l.length) : 1); };
  function row(v) {
    const RHv = rowH(v), lines = pkLines(v), base = S.y - RHv, top = base + RHv - RH;
    const X0 = PX(S.p), pi = cols.findIndex(x => x[0] === 'price');
    // red covers Age through the colors only; Online Price to the end keeps the normal look
    const part = (v.hl === 'red' || v.hl === 'yellow') && pi > 0;   // orange (aged) and gold (1 of 1) cover Age through the colors only
    const hlW = part ? cols.slice(0, pi).reduce((a, x) => a + x[2], 0) : tw;
    if (v.hl) rect(X0, base, hlW, RHv, HL[v.hl]);
    let x = X0;
    for (const [i, [k, , w, al]] of cols.entries()) {
      const lit = v.hl && (!part || i < pi);
      if (!lit && bgOf(k)) rect(x, base, w, RHv, bgOf(k));
      const f = boldOf(k) ? 'Helvetica-Bold' : 'Helvetica';
      const color = k === 'price' && !lit ? C.green : '#000000';
      if (k === 'pkgs' && lines) { lines.forEach((ln, j) => text(fit(ln, f, w - 3, true), x + 1.5, top - j * RH + RH * .26, f, FS, color)); x += w; continue; }
      const cut = ['ext', 'int', 'color', 'pkgs', 'trim', 'drive'].includes(k), t = dual && !cut ? String(v[k]) : fit(String(v[k]), f, w - 3, cut);   // split page: only text is shortened
      if (al === 'r') text(t, x + w - 1.5, top + RH * .26, f, FS, color, 'right'); else text(t, x + 1.5, top + RH * .26, f, FS, color);
      x += w;
    }
    c.setDrawColor(C.line); c.setLineWidth(.35); c.line(X0, H - base, X0 + tw, H - base);
    if (v.agedOne) { c.setDrawColor(C.redline); c.setLineWidth(1.4); c.rect(X0 + .7, H - base - RHv + .7, hlW - 1.4, RHv - 1.4, 'S'); }   // aged 1 of 1: orange with a red border
    S.y = base;
  }
  newPage();
  for (const [m, list] of st.groups) {
    if (S.y - 2 * RH < BOTTOM) next();
    groupRow(String(m).toUpperCase());
    for (const v of list) { if (S.y - rowH(v) < BOTTOM) { next(); groupRow(String(m).toUpperCase() + ' (CONT.)'); } row(v); }
  }
  const mon = today.toLocaleString('en-US', { month: 'short' });
  return { doc: c, pages: S.page, filename: `${st.store.replace(/ /g, '_')}_Lease_Sheet_${dual ? 'Splitpage' : 'FullPage'}_${mon}${pad(today.getDate())}.${today.getFullYear()}.pdf` };
}

const api = { helvWidth, stk, money, md, ruleToRegex, makeOwner, parseCsvText, parseXlsx, pdfPages, readInventoryPdf, classify, prepare, drawPdf, abbr1, abbr2, DASH };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LeaseCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
