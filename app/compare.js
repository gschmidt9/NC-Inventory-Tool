/* CompareCore: browser port of compare.py (dealer inventory comparison, Domestic + Import).
   run(files, opts) -> everything the Dealer Comparison and 1 of 1 Finder tabs show.
   files: [{name, columns, rows}] (rows are {column: string});  opts: {brand:'domestic'|'import', matches:text, focus:'Walser',
   groupFor:(fileBase, name) => group or null}. */
(function (root) {
'use strict';
const IDX_HI = 1.5, IDX_LO = 0.67, GAP = 2, COMMON = 0.80, BLANK = 0.20, CD_MAX = 0.15, MED_X = 2, DATE_GAP = 3;
// Pulls sometimes carry only the last 8 of the VIN: VINs are matched on their last 8 so a full VIN and its last 8 are the same car
const vk = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-8);
const VINYR = { L: 2020, M: 2021, N: 2022, P: 2023, R: 2024, S: 2025, T: 2026, V: 2027, W: 2028, X: 2029, Y: 2030 };
const STD = ['Dealership', 'Snapshot Date', 'Stock', 'VIN', 'Inventory Type', 'Category', 'Model', 'Model Year', 'Trim', 'Drivetrain',
  'Cab Style', 'Bed Length', 'Engine', 'Exterior', 'Interior', 'Date in Stock', 'Days in Stock', 'Packages', 'Package Groups'];

// ---------- python-like helpers ----------
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
function cmpKey(a, b) { for (let i = 0; i < a.length; i++) { const x = a[i], y = b[i]; const c = typeof x === 'number' && typeof y === 'number' ? x - y : cmp(x, y); if (c) return c; } return 0; }
const sortBy = (arr, kf) => arr.map((v, i) => [kf(v), i, v]).sort((p, q) => cmpKey(p[0], q[0]) || p[1] - q[1]).map(p => p[2]);
function maxBy(arr, kf) { let best, bk; for (const v of arr) { const k = kf(v); if (best === undefined || cmpKey(k, bk) > 0) { best = v; bk = k; } } return best; }
const isUpper = ch => !!ch && ch === ch.toUpperCase() && ch !== ch.toLowerCase();
const pyTitle = s => s.toLowerCase().replace(/[a-z]+/gi, w => w[0].toUpperCase() + w.slice(1));
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&');
function pct0(x) { const v = x * 100, f = Math.floor(v); if (Math.abs(v - f - 0.5) < 1e-9) return (f % 2 === 0 ? f : f + 1) + '%'; return Math.round(v) + '%'; }
const pyG = x => Number.isInteger(x) ? String(x) : String(+x.toPrecision(6));
function counter() { const m = new Map(); return { add(k, n = 1) { m.set(k, (m.get(k) || 0) + n); }, get: k => m.get(k) || 0, map: m,
  mostCommon() { let b = null, n = -1; for (const [k, c] of m) if (c > n) { b = k; n = c; } return b; } }; }
function mean(a) { const v = a.filter(x => x != null && !isNaN(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN; }
function median(a) { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }

function clean(s) {
  s = s == null ? '' : String(s);
  s = s.split('\\-').join('-').split('\\/').join('/').split('\\').join('').split('\u00a0').join(' ');
  s = s.replace(/\s*\/\s*/g, '/');
  s = s.replace(/\s+/g, ' ').trim();
  while (s.length > 1 && /^["“”]/.test(s) && /["“”]$/.test(s)) s = s.slice(1, -1).trim();   // a name wrapped in quotes ("WHITE/GRAY")
  return ['nan', 'none', 'null', 'n/a', '-'].includes(s.toLowerCase()) ? '' : s;
}
const FINISH = new Set(['pearl', 'pearlcoat', 'metallic', 'mica', 'clearcoat', 'tricoat', 'tintcoat', 'tri', 'coat', 'clear']);
const MATERIAL = new Set(['lthr', 'lthrette', 'cloth', 'leather', 'leatherette', 'softex', 'syntex', 'vinyl', 'seats', 'seat', 'interior', 'upholstery', 'perforated', 'trim', 'nappa']);
function toks(s) {
  s = s.toLowerCase().split('&').join(' and ');
  s = s.replace(/\bpkg\b/g, 'package');
  s = s.replace(/(?<!\d)\.|\.(?!\d)/g, ' ');
  return s.match(/[a-z0-9.]+/g) || [];
}
function key(s, field) {
  if (field === 'model') return s.toLowerCase().replace(/\s+/g, ' ').trim();
  let t = toks(s);
  if (field === 'ext' || field === 'int') {
    const j = t.join(' ').split('clear coat').join('clearcoat').split('tri coat').join('tricoat');
    const t2 = j.split(/\s+/).filter(w => w && !FINISH.has(w));
    t = t2.length ? t2 : t;
  }
  return t.join(' ');
}
const alnum = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const pad2 = n => String(n).padStart(2, '0');
function mkDate(y, m, d) { const dt = new Date(Date.UTC(y, m - 1, d)); if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null; return y + '-' + pad2(m) + '-' + pad2(d); }
function parseDate(s) {
  s = clean(s).split(' ')[0].split('T')[0]; let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { const r = mkDate(+m[1], +m[2], +m[3]); if (r) return r; }
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { const r = mkDate(+m[3], +m[1], +m[2]); if (r) return r; }
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/))) { const y = +m[3]; const r = mkDate(y < 69 ? 2000 + y : 1900 + y, +m[1], +m[2]); if (r) return r; }
  if ((m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{2})$/))) { const y = +m[3]; const r = mkDate(y < 69 ? 2000 + y : 1900 + y, +m[2], +m[1]); if (r) return r; }
  if ((m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/))) { const r = mkDate(+m[3], +m[2], +m[1]); if (r) return r; }
  return null;
}
const yearOf = d => d ? +d.slice(0, 4) : null;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longdate = d => MONTHS[+d.slice(5, 7) - 1] + ' ' + (+d.slice(8, 10)) + ', ' + d.slice(0, 4);
const ddmmyy = d => d.slice(8, 10) + '-' + d.slice(5, 7) + '-' + d.slice(2, 4);

const CITYW = new Set(['coon', 'inver', 'eden', 'apple', 'brooklyn', 'white', 'maple', 'forest', 'golden', 'st', 'st.', 'saint', 'north', 'south', 'east',
  'west', 'new', 'lake', 'grand', 'cottage', 'park', 'little', 'mounds', 'elk', 'cannon', 'red', 'twin', 'blue', 'buffalo', 'big']);
function groupOfName(name, ovr) {
  for (const [k, v] of Object.entries(ovr || {})) if (name.toLowerCase().includes(k.toLowerCase())) return [v, true];
  let m = name.match(/\(([^)]+)\)/); if (m) return [m[1].trim(), true];
  const w = name.replace(/[^\w\s'’.-]/g, ' ').split(/\s+/).filter(Boolean);
  const first = w[0].replace(/['’]/g, '');
  for (const x of w.slice(1, 3)) if (/['’]s$/.test(x) && !/['’]s$/.test(w[0])) return [x.replace(/['’]s$/, ''), false];
  if (CITYW.has(w[0].toLowerCase()) && w.length > 1) return [w[0] + ' ' + w[1], false];
  return [first, true];
}

// Dealer names never carry a date, whatever the file or its Dealership column says (dates are kept for the snapshot only).
const MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const DATE_RX = new RegExp('\\b(?:\\d{4}[-/._]\\d{1,2}[-/._]\\d{1,2}|\\d{1,2}[-/._]\\d{1,2}[-/._]\\d{2,4}|' + MON + '\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{2,4}|\\d{1,2}\\s+' + MON + ',?\\s+\\d{2,4}|' + MON + '\\s+\\d{4})\\b', 'gi');
function noDate(s) { return String(s == null ? '' : s).replace(DATE_RX, ' ').replace(/\(\s*\d*\s*\)/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s\-–_·,.]+|[\s\-–_·,.]+$/g, '').trim(); }
function catOf(m) {
  m = m.toLowerCase();
  if (/silverado|sierra|colorado|canyon|f-?150|f-?250|f-?350|ranger|maverick|tacoma|tundra|frontier|titan|ridgeline|santa cruz|gladiator|\bram\b|^1500|^2500|^3500|pickup/.test(m)) return 'Truck';
  if (/\bev\b|electric|bolt|lyriq|optiq|vistiq|ioniq|mach-e|bz4x|bz\b|mx-30|prologue|hummer|equinox ev|ariya|leaf|ev\d|e-tron|\bid\./.test(m)) return 'Electric';
  if (/sedan|coupe|hatch|mazda ?3|mazda ?6|miata|mx-5|camry|corolla|prius|civic|accord|malibu|corvette|elantra|sonata|altima|sentra|versa|charger|challenger|jetta|impreza|legacy|wrx|crown|gr86|brz|forte|k5|integra/.test(m)) return 'Car';
  return 'SUV';
}
function auditConvert(rows, fname, fdate) {
  const ren = { 'Stock #': 'Stock', 'Series': 'Trim', 'Age': 'Days in Stock', 'Year': 'Model Year', 'Exterior Color': 'Exterior', 'Interior Color': 'Interior' };
  rows = rows.map(r => { const o = {}; for (const k in r) o[ren[k] || k] = r[k]; for (const c of STD.concat(['Online Price', 'Tags'])) if (!(c in o)) o[c] = ''; return o; });
  let drop = 0; const out = [];
  for (const r of rows) {
    const price = clean(r['Online Price']).replace(/[^\d.]/g, '');
    if (price === '') { drop++; continue; }
    r['Online Price'] = price;
    r.Exterior = pyTitle(clean(r.Exterior)); r._vaExt = r.Exterior; r._plainExt = !!r.Exterior;   // vAuto only gives plain colors (White, Gray, Green…)
    let x = clean(r.Interior); x = x.replace(/\bW\/\s*/gi, 'with '); x = x.replace(/\b(Seats?|Interior)\b/gi, ''); x = x.replace(/\b(with|accents|stitching)\b/gi, m => m.toLowerCase()); r.Interior = clean(x);
    const t = clean(r.Tags).toLowerCase(); r['Inventory Type'] = /ctp|service_rental|loaner/.test(t) ? 'Courtesy' : t.includes('demo') ? 'Demo' : 'New';
    r.Category = catOf(clean(r.Model));
    const mo = clean(r.Model).toLowerCase(), se = clean(r.Trim);
    let eng;
    if (catOf(mo) === 'Electric') eng = 'Electric';
    else {
      const m = se.match(/^(\d\.\d)\s*(Turbo)?/i), both = mo + ' ' + se.toLowerCase();
      const hyb = /plug|phev/.test(both) ? 'Plug-In Hybrid' : both.includes('hybrid') ? 'Hybrid' : 'Gas';
      if (!m) eng = hyb !== 'Gas' ? 'Hybrid' : '';
      else { const cyl = { '3.3': 'I6', '3.0': 'I6', '3.5': 'V6', '3.6': 'V6', '5.3': 'V8', '5.7': 'V8', '6.2': 'V8', '6.6': 'V8' }[m[1]] || 'I4';
        eng = `${m[1]}L ${cyl}${m[2] || se.toLowerCase().includes('turbo') ? ' Turbo' : ''} ${hyb}`; }
    }
    r.Engine = eng; r['Snapshot Date'] = fdate || ''; r.Dealership = fname;
    out.push(r);
  }
  return [out, drop];
}

// pickup models (built in): Cab Style and Bed Length only matter for these; Models / Trims in Settings can add or remove a model
const PICK_RX = /^(sierra|silverado|canyon|colorado|f-?\s?[1-6]50|super\s?duty|ranger|maverick|ram\b(?!\s?promaster)|ram\s?\d{4}|[1-5]500(\s?hd)?\b|gladiator|tacoma|tundra|frontier|titan|ridgeline|santa\s?cruz|cybertruck|hummer\s?ev\s?pickup|r1t|lightning)/i;
const isPickupDefault = m => PICK_RX.test(String(m || '').trim());
function run(files, opts) {
  opts = opts || {};
  const PKG = String(opts.brand || 'domestic').toLowerCase().startsWith('dom');
  // pickups get the Cab Style / Bed Length checks; everything else ignores them, whatever the pull or its Category says
  const pkey = x => String(x).toLowerCase().replace(/[^a-z0-9+]/g, '');
  const PICK_YES = new Set((opts.pickup && opts.pickup.yes || []).map(pkey)), PICK_NO = new Set((opts.pickup && opts.pickup.no || []).map(pkey));
  const isPickup = model => { const k = pkey(model); if (PICK_YES.has(k)) return true; if (PICK_NO.has(k)) return false; return PICK_RX.test(String(model || '').trim()); };
  const FOCUS = opts.focus || 'Walser';
  const problems = [], prob = s => problems.push(s);
  const namechk = counter(), nk = a => JSON.stringify(a);

  // ---------- files ----------
  const sorted = files.slice().sort((a, b) => cmp(a.name, b.name));
  const raw = [], filemeta = [], fileVins = new Map();
  for (const f of sorted) {
    const base = f.name.replace(/\.[^.]+$/, '');
    const colmap = {}; f.columns.forEach(c => colmap[c] = String(c).replace(/\s+/g, ' ').trim());
    let rows = f.rows.map(r => { const o = {}; for (const c of f.columns) o[colmap[c]] = r[c] == null ? '' : String(r[c]); return o; });
    const cols = new Set(Object.values(colmap));
    const isAudit = cols.has('Stock #') && cols.has('Series');
    let name = base.replace(/^(New[ _]Car[ _]Price[ _]Audit|NC[ _]Inventory[ _]Tool)[ _]?(V\d+)?[-_ ]*/i, '');
    const m = name.match(/(\d{4}-\d{2}-\d{2})/) || name.match(/(\d{2}-\d{2}-\d{2,4})\s*$/);
    const fdate = m ? parseDate(m[1]) : null;
    name = clean(name.replace(/[-_ ]*\d{4}-\d{2}-\d{2}.*$|\s*\d{2}-\d{2}-\d{2,4}\s*$|\s*\(\d+\)$/, '').split('_').join(' '));
    let dropped = 0;
    if (isAudit) [rows, dropped] = auditConvert(rows, name, fdate);
    else {
      const miss = STD.filter(c => !cols.has(c)), extra = [...cols].filter(c => !STD.includes(c) && c !== 'Online Price');
      rows.forEach(r => miss.forEach(c => r[c] = ''));
    }
    rows.forEach(r => { if (!('Online Price' in r)) r['Online Price'] = ''; });
    const store = noDate(rows.length && clean(rows[0].Dealership) ? clean(rows[0].Dealership) : name) || name;
    let grp, firstword;
    const forced = opts.groupFor ? opts.groupFor(base, name, store, isAudit) : null;
    if (forced) { grp = forced; firstword = true; } else [grp, firstword] = groupOfName(name, opts.groupsOverride);
    const sc = counter(); rows.forEach(r => { const d = parseDate(r['Snapshot Date']); if (d) sc.add(d); });
    const sdate = sc.mostCommon() || fdate;
    rows.forEach(r => { r._file = base; r._store = store; r._grp = grp; r._audit = isAudit; r._date = sdate; });
    raw.push(rows);
    fileVins.set(base, new Set(rows.map(r => vk(r.VIN)).filter(Boolean)));
    filemeta.push({ file: base, store, grp, date: sdate, total: rows.length, audit: isAudit, adrop: dropped, firstword, dups: 0 });
  }
  if (!raw.length) throw new Error('No dealer files to compare.');
  const found = new Set(filemeta.map(m => m.grp));
  if (!found.has(FOCUS)) throw new Error(`No ${FOCUS} file found (groups: ${[...found].sort(cmp).join(', ')})`);

  // vAuto market pricing (NC Inventory Tool report): kept on each Walser car and filled across files like the other details
  const MKT = ['Percent of Market', '% of MSRP', 'Mkt Avg Price', 'MSRP', 'MDS by Trim', 'MDS by Model', 'Last $ Change', 'Prob. to Sell'];
  const fillMkt = (to, from) => { for (const c of MKT) { const a = to[c], b = from[c]; if ((a == null || a === '' || a === 'nan' || /^n\/?a$/i.test(a)) && b != null && b !== '' && b !== 'nan' && !/^n\/?a$/i.test(b)) to[c] = b; } };

  // ---------- Walser audit + website merge ----------
  const FROMWEB = ['Trim', 'Engine', 'Drivetrain', 'Cab Style', 'Bed Length', 'Exterior', 'Interior', 'Category', 'Packages', 'Package Groups'];
  const webs = raw.filter(d => d.length && d[0]._grp === FOCUS && !d[0]._audit), used = new Set(), mergedStores = new Set(), tekAud = new Set();
  for (const d of raw) {
    if (!(d.length && d[0]._grp === FOCUS && d[0]._audit)) continue;
    const av = new Set(d.map(r => vk(r.VIN)));
    const ov = w => { const s = new Set(w.map(r => vk(r.VIN))); let n = 0; for (const v of av) if (s.has(v)) n++; return n; };
    const best = maxBy(webs, w => [ov(w)]);
    if (!best || ov(best) < 0.3 * Math.max(1, av.size)) continue;
    if (best[0] && best[0].Report === 'Tekion') {   // Tekion export: it is the full list (in-transit cars included); vAuto only adds what Tekion lacks
      const am = new Map(d.map(r => [vk(r.VIN), r])), tv = new Set(best.map(r => vk(r.VIN)));
      let np = 0; for (const r of best) { const a = am.get(vk(r.VIN)); if (!a) continue; if (!r['Online Price'] && a['Online Price']) { r['Online Price'] = a['Online Price']; np++; } if (a.Exterior) { if (r.Exterior) r._vafam = a.Exterior; else { r.Exterior = a.Exterior; r._plainExt = true; } } if (!r.Interior && a.Interior) r.Interior = a.Interior; fillMkt(r, a); }
      const only = d.filter(r => !tv.has(vk(r.VIN))); only.forEach(r => { r._noweb = true; r._store = best[0]._store; r._file = best[0]._file; });
      tekAud.add(d.__file || (d[0] && d[0]._file)); d.length = 0; only.forEach(r => d.push(r)); mergedStores.add(best[0]._store);
      continue;
    }
    const wi = new Map(); const seenV = new Set();
    for (const r of best) { if (seenV.has(vk(r.VIN))) continue; seenV.add(vk(r.VIN)); wi.set(vk(r.VIN), r); }
    let miss = 0;
    for (const r of d) { const w = wi.get(vk(r.VIN)); if (w) FROMWEB.forEach(c => r[c] = w[c] == null ? '' : w[c]); else { miss++; r._noweb = true; } }
    const nweb = best.filter(r => !av.has(vk(r.VIN))).length;
    mergedStores.add(d[0]._store);
    used.add(best);
  }
  for (const d of raw) if (d.length && d[0]._audit && !mergedStores.has(d[0]._store)) d.forEach(r => { r._noweb = true; });   // an audit with no website pull to fill it in
  const raw2 = raw.filter(d => !used.has(d));

  // ---------- combine, dedupe, model year ----------
  let V = [].concat(...raw2).map(r => { const o = Object.assign({}, r); for (const c of STD.concat(['Online Price'])) o[c] = clean(o[c]); o.VIN = o.VIN.toUpperCase(); return o; });
  // ---------- Walser files for the same store: one store, gaps filled across files ----------
  // Tekion first, then website pulls, then vAuto. A file whose cars are mostly in a higher file is the same store, so its cars take that store's name;
  // the same car in several files is kept once, with every blank filled from the other files.
  const rankOf = r => r.Report === 'Tekion' ? 0 : r._audit ? 2 : 1;
  { const files = new Map(); V.forEach(r => { if (r._grp !== FOCUS || !r.VIN) return; const f = files.get(r._file) || files.set(r._file, { file: r._file, store: r._store, rank: rankOf(r), vins: new Set() }).get(r._file); f.vins.add(vk(r.VIN)); });
    const L = [...files.values()].sort((a, b) => a.rank - b.rank || b.vins.size - a.vins.size), to = new Map();
    L.forEach((f, i) => { let best = null, bn = 0; for (const h of L.slice(0, i)) { let n = 0; for (const v of f.vins) if (h.vins.has(v)) n++; if (n > bn) { bn = n; best = h; } }
      if (best && bn >= 0.3 * f.vins.size) { let st = best.store; while (to.has(st) && to.get(st) !== st) st = to.get(st); if (st !== f.store) to.set(f.store, st); } });
    if (to.size) { V.forEach(r => { if (r._grp === FOCUS && to.has(r._store)) r._store = to.get(r._store); }); filemeta.forEach(m => { if (m.grp === FOCUS && to.has(m.store)) { m.mergedInto = to.get(m.store); m.store = m.mergedInto; } }); } }
  { const byV = new Map(); V.forEach(r => { if (!r.VIN) return; const k = r._grp + '\u0001' + vk(r.VIN); (byV.get(k) || byV.set(k, []).get(k)).push(r); });
    for (const sub of byV.values()) { if (sub.length < 2 || sub[0]._grp !== FOCUS) continue; sub.sort((a, b) => rankOf(a) - rankOf(b));
      const kr = sub[0], va = sub.find(r => r._audit && r._vaExt); if (va && !kr._audit) { if (kr.Exterior) kr._vafam = va._vaExt; else kr._plainExt = true; }
      for (const r of sub.slice(1)) { for (const c of STD.concat(['Online Price'])) if (!kr[c] && r[c]) kr[c] = r[c]; fillMkt(kr, r); }
      sub.slice(1).forEach(r => { r._drop = true; }); } }   // the filled-in car is the one kept
  const seenGV = new Set(); V.forEach(r => { r._dup = false; if (r._drop) { r._dup = true; return; } if (r.VIN) { const k = r._grp + '\u0001' + vk(r.VIN); if (seenGV.has(k)) r._dup = true; else seenGV.add(k); } });
  // a Walser file whose cars all went into another file's store shows under that store, not as an empty store of its own
  { const live = new Map(); V.forEach(r => { if (r._grp === FOCUS && !r._dup && r.VIN) (live.get(r._store) || live.set(r._store, new Set()).get(r._store)).add(vk(r.VIN)); });
    filemeta.forEach(m => { if (m.grp !== FOCUS || live.has(m.store)) return; const fv = fileVins.get(m.file) || new Set(); let best = null, bn = 0;
      for (const [st, vs] of live) { let n = 0; for (const v of fv) if (vs.has(v)) n++; if (n > bn) { bn = n; best = st; } }
      if (best) { m.mergedInto = best; m.store = best; } }); }
  const gv = new Map(); V.forEach(r => { if (!r.VIN) return; const k = r._grp + '\u0001' + vk(r.VIN); if (!gv.has(k)) gv.set(k, []); gv.get(k).push(r); });
  for (const k of [...gv.keys()].sort((a, b) => cmpKey(a.split('\u0001'), b.split('\u0001')))) {
    const sub = gv.get(k); if (sub.length < 2) continue;
    const kr = sub[0], kStock = kr.Stock, [g, vin] = k.split('\u0001');
    for (const r of sub.slice(1)) {
      if (r.Stock && r.Stock !== kStock) namechk.add(nk(['Duplicate VIN', g, 'Stock', vin, `${r.Stock} (${r._file})`, kStock || '(blank)']));
      if (!kStock && r.Stock) kr.Stock = r.Stock;
    }
  }
  const dupF = counter(), dupG = counter(); V.forEach(r => { if (r._dup) { dupF.add(r._file); dupG.add(r._grp); } });
  for (const m of filemeta) if (dupF.get(m.file)) m.dups = dupF.get(m.file);
  V = V.filter(r => !r._dup);
  // vAuto cars with no website match have no engine or drivetrain. When every other car of that model and trim in the market
  // has the same one, they get it; otherwise the field stays blank and doesn't count toward the blank checks below.
  { const fill = counter();
    for (const c of ['Engine', 'Drivetrain']) {
      const by = new Map(); V.forEach(r => { if (r._noweb || !r[c]) return; const k = alnum(r.Model) + '|' + alnum(r.Trim); if (!by.has(k)) by.set(k, new Map()); by.get(k).set(alnum(r[c]), r[c]); });
      V.forEach(r => { if (!r._noweb || r[c]) return; const m = by.get(alnum(r.Model) + '|' + alnum(r.Trim)); if (m && m.size === 1) { r[c] = [...m.values()][0]; fill.add(r._store + '\u0001' + c); } });
    }
    const nw = counter(); V.forEach(r => { if (r._noweb) nw.add(r._store); });
    for (const [st, n] of nw.map) { if (mergedStores.has(st)) continue; const f = ['Engine', 'Drivetrain'].map(c => fill.get(st + '\u0001' + c)).filter(Boolean);
      void f;} }
  const vg = new Map(); V.forEach(r => { if (r.VIN) { const k = vk(r.VIN); if (!vg.has(k)) vg.set(k, new Set()); vg.get(k).add(r._grp); } });
  const cross = [...vg.keys()].filter(v => vg.get(v).size > 1).sort(cmp);
  const nost = V.filter(r => r.Stock === '');
  // no stock # = not counted at all
  const byStore = L => { const c = counter(); L.forEach(r => c.add(r._store || r._grp)); return [...c.map.keys()].sort(cmp).map(k => `${k} (${c.get(k)})`).join(', '); };
  const plural = n => `${n} vehicle${n === 1 ? '' : 's'}`;
  if (nost.length) { prob(`${plural(nost.length)} removed · Why: no Stock # · Stores: ${byStore(nost)}`); V = V.filter(r => r.Stock !== ''); }
  const yrnote = {}; V.forEach(r => { if (!yrnote[r._grp]) yrnote[r._grp] = [0, 0]; });
  V.forEach(r => {
    const m = String(r['Model Year']).match(/\d+/); let y = m ? parseInt(m[0], 10) : null; if (y != null && y < 100) y += 2000;
    const vy = r.VIN.length >= 10 ? (VINYR[r.VIN[9]] || null) : r.VIN.length === 8 ? (VINYR[r.VIN[0]] || null) : null;   // a last-8 VIN starts at the model-year character
    if (vy != null && vy !== y) { y = vy; yrnote[r._grp][0]++; }
    const sy = yearOf(r._date);
    r._excl = y == null || (sy != null && (y < sy - 1 || y > sy + 1));
    if (r._excl) yrnote[r._grp][1]++;
    r.year = y;
  });
  V = V.filter(r => !r._excl);
  const GROUPS = [FOCUS].concat([...new Set(V.map(r => r._grp))].filter(g => g !== FOCUS).sort(cmp));
  const OTH = GROUPS.slice(1), NG = GROUPS.length;
  const TOT = {}; GROUPS.forEach(g => TOT[g] = 0); V.forEach(r => TOT[r._grp]++);
  const OTOT = OTH.reduce((s, g) => s + TOT[g], 0);
  const GDATE = {}; GROUPS.forEach(g => { const ds = V.filter(r => r._grp === g && r._date).map(r => r._date).sort(cmp); GDATE[g] = ds.length ? ds[ds.length - 1] : null; });
  const dates = Object.values(GDATE).filter(Boolean).sort(cmp);
  if (dates.length && (Date.parse(dates[dates.length - 1]) - Date.parse(dates[0])) / 864e5 > DATE_GAP) prob(`Snapshot dates far apart: ${dates[0]} to ${dates[dates.length - 1]}`);

  // ---------- sanity checks ----------
  const med = median(GROUPS.map(g => TOT[g]));

  // Data Notes keep to what can change the results: fields blank on EVERY vehicle of a group (only fields that apply:
  // Packages for domestic brands, Cab Style / Bed Length for any group with pickups, import trucks included), plus missing VINs and stock numbers.
  const chk = ['Trim', 'Exterior', 'Interior', 'Engine', 'Drivetrain', 'Days in Stock'].concat(PKG ? ['Packages'] : []);
  const NOWEBF = new Set(['Engine', 'Drivetrain', 'Packages', 'Cab Style', 'Bed Length']);
  const bl = (rs, c) => { if (NOWEBF.has(c)) rs = rs.filter(r => !r._noweb); return rs.length ? rs.filter(r => r[c] === '').length / rs.length : NaN; };
  const allG = []; GROUPS.forEach(g => {
    const s = V.filter(r => r._grp === g), tr = s.filter(r => isPickup(r.Model));
    const none = chk.filter(c => bl(s, c) === 1).concat(tr.length ? ['Cab Style', 'Bed Length'].filter(c => bl(tr, c) === 1) : []);
    if (none.length) allG.push([g, none]);
  });
  { const every = chk.concat(['Cab Style', 'Bed Length']).filter(c => allG.length === GROUPS.length && allG.every(([, n]) => n.includes(c)));
    if (every.includes('Trim')) prob('No trims in any file');   // missing everywhere: only Trim is worth a note (VINs are counted below)
    allG.forEach(([g, n]) => { const own = n.filter(c => !every.includes(c)); if (own.length) prob(`${g}: no ${own.join(', ')}`); }); }
  { const c = counter(); V.forEach(r => { if (!String(r.VIN || '').trim()) c.add(r._grp); });
    const n = [...c.map.values()].reduce((a, b) => a + b, 0); if (n) prob(`${plural(n)} without a VIN (still compared) · Stores: ${byStore(V.filter(r => !String(r.VIN || '').trim()))}`); }

  // ---------- name standardization ----------
  V.forEach(r => { r.model = r.Model; r.drive = r.Drivetrain; r.engine = r.Engine; r.cab = r['Cab Style']; r.bed = r['Bed Length']; r.ext = noColors(r.Exterior); r.int = noColors(r.Interior); });
  // a trailing "Colors" ("Black/Red Colors") is not part of the color name
  function noColors(v) { const t = String(v || '').replace(/[\s,;]+colou?rs?\s*$/i, '').trim(); return t || String(v || '').trim(); }
  const TRIMSTRIP = /\b(?:crew cab|quad cab|double cab|king cab|regular cab|sedan|hatchback|coupe|convertible|suv|wagon|van|2d|4d|4dr|2dr|2-door|4-door|fwd|awd|4wd|4x4|2wd|rwd)\b/gi;
  function trimclean(t, model) {
    let s = t.replace(TRIMSTRIP, ' ');
    s = s.replace(/\b(?:19|20)\d\d\b/g, ' ');
    s = s.replace(/\b[2-5]\s*-?\s*(?:door|dr)\b/gi, ' ').replace(/\b(?:4x4|4x2|4wd|2wd|awd|fwd|rwd)\b/gi, ' ');   // door count and drive words belong to other fields
    s = s.replace(/(?<![\w.])\d\.\d\s?L?(?![\w.])/g, ' ');
    if (model) s = s.replace(new RegExp('(?<!\\w)' + reEsc(model) + '(?!\\w)', 'gi'), ' ');
    s = s.replace(/\s+/g, ' ').replace(/^[\s\-/,]+|[\s\-/,]+$/g, '');
    return s || t;
  }
  // Models / Trims list: a model name that isn't listed but starts with a listed one (e.g. "Tucson Hybrid Limited" when only
  // "Tucson Hybrid" is listed) is cut back to the listed model, and the extra words go to the front of the trim
  { const wk = x => String(x || '').toLowerCase().replace(/[^a-z0-9+ ]/g, ' ').split(/\s+/).filter(Boolean);
    const MODELS = Object.keys(opts.trims || {}).map(m => [m, wk(m)]).filter(x => x[1].length).sort((a, b) => b[1].length - a[1].length);
    const ms = counter(); V.forEach(r => {
      const w = wk(r.Model); if (!w.length || MODELS.some(([, mw]) => mw.join(' ') === w.join(' '))) return;
      // with no list match: a model whose last words repeat the trim's first words ("Elantra N Line" / "N Line") drops them
      let hit = MODELS.find(([, mw]) => mw.length < w.length && mw.every((x, i) => x === w[i]));
      if (!hit) { const tw = wk(r.Trim); for (let k = Math.min(w.length - 1, tw.length); k >= 1; k--) if (w.slice(-k).join(' ') === tw.slice(0, k).join(' ')) { const base = String(r.Model).trim().split(/\s+/).slice(0, w.length - k).join(' '); hit = [base, wk(base)]; break; } }
      if (!hit) return;
      const extra = String(r.Model).trim().split(/\s+/).slice(hit[1].length).join(' ');
      const t = String(r.Trim || '').trim(), nt = wk(t).join(' ').startsWith(wk(extra).join(' ')) ? t : (extra + ' ' + t).trim();
      ms.add(nk([r.Model, hit[0], t, nt])); r.Model = r.model = hit[0]; r.Trim = nt; });
      for (const [k, n] of ms.map) { const [o, m, t, nt] = JSON.parse(k); namechk.add(nk(['Model list', '', 'Model', m, o, m]), n); } }
  const tc = counter();
  V.forEach(r => { const n = trimclean(r.Trim, r.Model); if (n !== r.Trim) tc.add(nk([r.Trim, n, r.Model])); r.trim = n; });
  for (const [k, c] of tc.map) { const [o, n, mo] = JSON.parse(k); namechk.add(nk(['Trim cleanup', '', 'Trim', mo, o, n]), c); }
  // saved trim list (Settings > Trims): a trim that differs from a listed one only in case, spacing or punctuation takes the listed spelling
  const tkey = x => String(x).toLowerCase().replace(/[^a-z0-9+]/g, '');
  const TL = {}; for (const [mo, l] of Object.entries(opts.trims || {})) TL[tkey(mo)] = (TL[tkey(mo)] || []).concat(l);   // model names match ignoring case, spaces and punctuation
  const listOf = mo => TL[tkey(mo || '')] || null;
  const listed = (mo, t) => { const l = listOf(mo); return !!l && l.some(x => tkey(x) === tkey(t)); };
  if (Object.keys(TL).length) { const tl = counter(); V.forEach(r => { const l = listOf(r.Model); if (!l) return; const hit = l.find(x => tkey(x) === tkey(r.trim)); if (hit && hit !== r.trim) { tl.add(nk([r.trim, hit, r.Model])); r.trim = hit; } });
    for (const [k, c] of tl.map) { const [o, n, mo] = JSON.parse(k); namechk.add(nk(['Trim list spelling', '', 'Trim', mo, o, n]), c); } }
  // other names saved for a trim (Settings > Models / Trims) become that trim
  const TA = {}; for (const [mo, m] of Object.entries(opts.trimAlt || {})) { const o = TA[tkey(mo)] = TA[tkey(mo)] || {}; for (const [t, l] of Object.entries(m || {})) (l || []).forEach(x => { o[tkey(x)] = t; }); }
  if (Object.keys(TA).length) { const ta = counter(); V.forEach(r => { const m = TA[tkey(r.Model || '')]; if (!m) return; const hit = m[tkey(r.trim)]; if (hit && hit !== r.trim) { ta.add(nk([r.trim, hit, r.Model])); r.trim = hit; } });
    for (const [k, c] of ta.map) { const [o, n, mo] = JSON.parse(k); namechk.add(nk(['Trim other name', '', 'Trim', mo, o, n]), c); } }

  // Walser's spelling is the standard: values Walser uses win over more common spellings
  const walserUses = {}; ['model', 'trim', 'drive', 'engine', 'cab', 'bed', 'ext', 'int'].forEach(c => walserUses[c] = new Set(V.filter(r => r._grp === FOCUS).map(r => r[c])));
  function standardize(col, field, label) {
    const by = new Map();
    V.forEach(r => { const v = r[col]; if (!v) return; const k0 = key(v, field), k = alnum(k0) || k0; if (!by.has(k)) by.set(k, counter()); by.get(k).add(v); });
    const canon = new Map();
    for (const cnt of by.values()) {
      const vals = [...cnt.map.keys()];
      const best = maxBy(vals, v => [walserUses[col].has(v) ? 1 : 0, cnt.get(v), v.split(/\s+/).filter(Boolean).filter(w => isUpper(w[0])).length, -v.length]);
      for (const v of vals) { canon.set(v, best);
        if (v !== best) { const why = alnum(v) === alnum(best) ? 'Case/spacing/punctuation' : (field === 'ext' || field === 'int') ? 'Finish/material word' : 'Punctuation/And/Pkg';
          namechk.add(nk([why, '', label, '', v, best]), cnt.get(v)); } }
    }
    V.forEach(r => { if (canon.has(r[col])) r[col] = canon.get(r[col]); });
  }
  [['model', 'model', 'Model'], ['trim', 'trim', 'Trim'], ['drive', 'drive', 'Drivetrain'], ['engine', 'engine', 'Engine'],
   ['cab', 'cab', 'Cab Style'], ['bed', 'bed', 'Bed Length'], ['ext', 'ext', 'Exterior'], ['int', 'int', 'Interior']].forEach(a => standardize(...a));

  // packages
  function pkgname(p) {
    p = clean(p.replace(/\$\s?[\d,]+(\.\d+)?/g, ''));
    const m = p.match(/^(.*?\b(?:package|pkg|edition|group|bundle)\b(?:\s+(?=[A-Z0-9]*\d)[A-Z0-9]{2,5}\b)?)/i);
    if (!m) return null;
    return clean(m[1].replace(/^[ ,;-]+|[ ,;-]+$/g, '')).replace(/\bpkg\b/gi, 'Package');
  }
  V.forEach(r => { r.pk = []; r.pk_teg = []; });
  if (PKG) {
    const allp = counter(), pl = [], tl = [], wp = new Set();
    V.forEach(r => {
      const P = r.Packages.split(';').map(clean).filter(Boolean);
      const G = r['Package Groups'] ? r['Package Groups'].split(';').map(clean) : [];
      const keep = [], skip = [];
      P.forEach((p, i) => {
        const n = pkgname(p); if (!n) return;
        const g = G.length === P.length ? G[i] : '';
        const bad = g ? ['Trim Equipment Group', 'Dealer/Port Accessory (LPO)'].includes(g) : /\bLPO\b|Preferred Equipment Group/.test(n);
        if (!keep.includes(n)) keep.push(n);
        if (bad && !skip.includes(n)) skip.push(n);
      });
      pl.push(keep); tl.push(skip); keep.forEach(p => { allp.add(p); if (r._grp === FOCUS) wp.add(p); });
    });
    const by = new Map(); for (const [p, c] of allp.map) { const k = key(p, 'pkg'); if (!by.has(k)) by.set(k, counter()); by.get(k).add(p, c); }
    const pc = new Map();
    for (const cnt of by.values()) { const vals = [...cnt.map.keys()]; const best = maxBy(vals, v => [wp.has(v) ? 1 : 0, cnt.get(v), -v.length]);
      for (const v of vals) { pc.set(v, best); if (v !== best) namechk.add(nk(['Case/spacing/punctuation', '', 'Package', '', v, best]), cnt.get(v)); } }
    V.forEach((r, i) => { r.pk = [...new Set(pl[i].map(p => pc.get(p)))]; r.pk_teg = tl[i].map(p => pc.get(p)); });
  }

  const NOISE = { trim: new Set(['s']), engine: new Set(['gas', 'gasoline', 'engine', 'cyl', 'cylinder']), ext: new Set([...FINISH, 'paint', 'color', 'exterior']), int: new Set([...MATERIAL, ...FINISH]) };
  const isNoiseTok = (t, f) => NOISE[f].has(t) || (f === 'engine' && /^(?:\d\.\dl?|[ivhwb]\d{1,2}|v\d{1,2})$/.test(t));
  // known name matches
  const FIELDMAP = { model: 'model', trim: 'trim', engine: 'engine', drivetrain: 'drive', exterior: 'ext', interior: 'int', 'cab style': 'cab', 'bed length': 'bed', package: 'pk' };
  let nknown = 0; const knownApplied = [];
  for (const line of String(opts.matches || '').split(/\r?\n/)) {
    const m = line.match(/^\s*-?\s*(?:(.+?)\s+)?(Model|Trim|Engine|Drivetrain|Exterior|Interior|Cab Style|Bed Length|Package)\s*:\s*"(.+)"\s*=\s*"(.+)"\s*$/i);
    if (!m || line.trim().replace(/^[- ]+/, '').startsWith('[')) continue;
    const scope = m[1], fld = FIELDMAP[m[2].toLowerCase()], a = clean(m[3]), b = clean(m[4]);
    const inScope = r => scope && fld !== 'model' ? r.model.toLowerCase() === scope.toLowerCase() : true;
    let n;
    if (fld === 'pk') { V.forEach(r => { if (inScope(r)) r.pk = [...new Set(r.pk.map(p => p.toLowerCase() === a.toLowerCase() ? b : p))]; }); n = 1; }
    else {   // the name itself, plus spellings that only add filler words (Leather, Metallic…), which would otherwise fold into it later
      const ta = new Set(toks(a)), al = a.toLowerCase();
      const hit = v => { if (v.toLowerCase() === al) return true; if (!NOISE[fld] || !ta.size) return false; const tv = toks(v); if (!tv.length) return false;
        for (const t of ta) if (!tv.includes(t)) return false; const extra = tv.filter(t => !ta.has(t)); return extra.length > 0 && extra.every(t => isNoiseTok(t, fld)); };
      n = 0; V.forEach(r => { if (inScope(r) && r[fld] && hit(r[fld])) { r[fld] = b; n++; } }); }
    namechk.add(nk(['Known match', '', pyTitle(m[2]), scope || '', a, b]), n); nknown++;
    knownApplied.push({ field: pyTitle(m[2]), scope: scope || '', from: a, to: b, vehicles: n });
  }

  // near-matches
  const REAL = { trim: new Set(['plus', 'premium', 'reserve', 'x', 'sport', 'limited', 'max', 'turbo', 'hybrid', 'electric', 'diesel', 'select', 'preferred',
      'carbon', 'signature', 'platinum', 'pro', 'off', 'road', 'touring', 'premier', 'high', 'country', 'trail', 'boss', 'bison', 'edition',
      'night', 'launch', 'black', 'custom', 'elevation', 'denali', 'ultimate', 'at4', 'z71', 'zr2', 'rs', 'ss', 'activ', 'redline', 'midnight',
      'aire', 'meridian', 'grand', 'luxury', 'value', 'base', 'range', 'extended', 'standard', 'long', 'e', 'xe']),
    engine: new Set(['turbo', 'hybrid', 'plug', 'in', 'electric', 'diesel', 'supercharged', 'twin', 'mild', 'phev', 'ev', 'flex', 'e85', 'high', 'output']), ext: new Set(), int: new Set() };
  const subset = (a, b) => { for (const x of a) if (!b.has(x)) return false; return true; };
  const unresolved = [], reviewItems = [];
  const bymyAll = new Map(); V.forEach(r => { const k = JSON.stringify([r.model, r.year]); if (!bymyAll.has(k)) bymyAll.set(k, []); bymyAll.get(k).push(r); });
  const myKeys = [...bymyAll.keys()].sort((a, b) => cmpKey(JSON.parse(a), JSON.parse(b)));
  for (const [fld, lab] of [['trim', 'Trim'], ['engine', 'Engine'], ['ext', 'Exterior'], ['int', 'Interior']]) {
    for (const k of myKeys) {
      const [mo, yr] = JSON.parse(k), sub = bymyAll.get(k);
      const use = new Map(), cnt = counter(), fuse = new Map();
      for (const r of sub) { const v = r[fld]; if (!v) continue; if (!use.has(v)) { use.set(v, new Set()); fuse.set(v, new Set()); } use.get(v).add(r._grp); cnt.add(v); fuse.get(v).add(r._file); }
      const vals = sortBy([...use.keys()], v => [toks(v).length]);
      const mp = new Map();
      vals.forEach((a, i) => {
        const ta = new Set(toks(a));
        for (const b of vals.slice(i + 1)) {
          const tb = new Set(toks(b));
          const properSub = ta.size < tb.size && subset(ta, tb);
          const ca = counter(); toks(a).forEach(t => ca.add(t)); const cb = counter(); toks(b).forEach(t => cb.add(t));
          let multi = false; for (const [t, n] of ca.map) if (n > cb.get(t)) { multi = true; break; }
          if (!ta.size || !properSub || mp.has(a) || mp.has(b) || multi) continue;
          if (fld === 'trim' && listed(mo, a) && listed(mo, b)) continue;   // both are real trims on the saved list
          const extra = [...tb].filter(t => !ta.has(t));
          let share = false; for (const f of fuse.get(a)) if (fuse.get(b).has(f)) { share = true; break; }
          if (share) continue;
          if (extra.every(t => isNoiseTok(t, fld))) {
            const wa = use.get(a).has(FOCUS), wb = use.get(b).has(FOCUS);
            const [src, dst] = wa && !wb ? [b, a] : wb && !wa ? [a, b] : cnt.get(a) < cnt.get(b) ? [a, b] : [b, a];
            mp.set(src, dst);
            namechk.add(nk(['Near-match merge', '', lab, `${mo} ${yr}`, src, dst]), cnt.get(src));
          } else if (extra.some(t => REAL[fld].has(t)) || ((fld === 'ext' || fld === 'int') && extra.length > 1)) continue;
          else {
            unresolved.push(`${lab} [${yr} ${mo}]: '${a}' (${[...use.get(a)].sort(cmp).join(', ')}) vs '${b}' (${[...use.get(b)].sort(cmp).join(', ')})`);
            reviewItems.push({ field: lab, model: mo, year: yr, a, b, ga: [...use.get(a)].sort(cmp), gb: [...use.get(b)].sort(cmp) });
          }
        }
      });
      if (mp.size) sub.forEach(r => { if (mp.has(r[fld])) r[fld] = mp.get(r[fld]); });
    }
  }
  const REALMODEL = new Set(['ev', 'hybrid', 'phev', 'plug', 'in', 'l', 'hd', 'max', 'grand', 'sport', 'cross', 'prime', 'electric', 'e', 'xl', 'ld',
    '1500', '2500', '3500', '4500', '5500', 'chassis', 'cab', 'cutaway', 'cargo', 'passenger', 'z06', 'zr1', 'e-ray', 'eray', 'rf']);
  const muse = new Map(); V.forEach(r => { if (!muse.has(r.model)) muse.set(r.model, new Set()); muse.get(r.model).add(r._grp); });
  const models = [...muse.keys()].sort(cmp), mrev = [];
  const sameSet = (a, b) => a.size === b.size && subset(a, b);
  models.forEach((a, i) => { for (const b of models.slice(i + 1)) {
    const ta = new Set(toks(a)), tb = new Set(toks(b));
    if (sameSet(muse.get(a), muse.get(b))) continue;
    if (alnum(a) === alnum(b)) { mrev.push([a, b]); continue; }
    const [small, big] = ta.size < tb.size ? [ta, tb] : [tb, ta];
    if (small.size && small.size < big.size && subset(small, big) && ![...big].filter(t => !small.has(t)).some(t => REALMODEL.has(t))) mrev.push([a, b]);
  } });
  const review = mrev.map(([a, b]) => `Model: '${a}' (${[...muse.get(a)].sort(cmp).join(', ')}) vs '${b}' (${[...muse.get(b)].sort(cmp).join(', ')})`).concat(unresolved);
  // Similar names to review: each name another dealer uses, next to the closest name Walser uses (Walser's naming is the standard)
  const noiseFor = f => f === 'ext' ? FINISH : f === 'int' ? new Set([...MATERIAL, ...FINISH]) : (NOISE[f] || new Set());
  function simScore(o, w, f) {
    const strip = x => { const t = toks(x).filter(k => !noiseFor(f).has(k)); return t.length ? t : toks(x); };
    const to = strip(o), tw = strip(w);
    if (!to.length || !tw.length) return 0;
    if (alnum(to.join('')) === alnum(tw.join(''))) return 3;
    const so = new Set(to), sw = new Set(tw);
    if (subset(so, sw) || subset(sw, so)) {
      const [sm, bg] = so.size <= sw.size ? [so, sw] : [sw, so], extra = [...bg].filter(t => !sm.has(t));
      const realSet = f === 'model' ? REALMODEL : (REAL[f] || new Set());
      if (f !== 'ext' && f !== 'int' && extra.some(t => realSet.has(t))) return 0;
      return 2;
    }
    if (to.length === tw.length && to.every((x, i) => x.startsWith(tw[i]) || tw[i].startsWith(x))) return 2;
    const ao = alnum(o), aw = alnum(w), [sh, lg] = ao.length <= aw.length ? [ao, aw] : [aw, ao];
    return sh.length >= 4 && lg.includes(sh) ? 1 : 0;
  }
  // vAuto files every paint under a plain color word ("Robust Emerald Pearl" is Green, "Ash Black" is Gray). Walser cars that are in both
  // Tekion and vAuto show which, so the table is learned fresh from every upload.
  const FAMC = new Map(); V.forEach(r => { if (r._grp !== FOCUS || !r._vafam || !r.ext || r._plainExt) return; (FAMC.get(r.ext) || FAMC.set(r.ext, counter()).get(r.ext)).add(String(r._vafam).toLowerCase()); });
  const famOf = n => { const c = FAMC.get(n); return c ? [...c.map].sort((a, b) => b[1] - a[1])[0][0] : ''; };
  // Walser cars with only vAuto's plain color take the full name when exactly one Walser color of that model is filed under that word
  { const c = counter(), byM = new Map(); V.forEach(r => { if (r._grp === FOCUS && r.ext && !r._plainExt && FAMC.has(r.ext)) (byM.get(r.model) || byM.set(r.model, new Set()).get(r.model)).add(r.ext); });
    V.forEach(r => { if (r._grp !== FOCUS || !r._plainExt || !r.ext) return; const w = r.ext.toLowerCase(), f = [...(byM.get(r.model) || [])].filter(n => famOf(n) === w);
      if (f.length === 1) { c.add(nk(['Auto match: vAuto color family', '', 'Exterior', r.model, r.ext, f[0]])); r.ext = f[0]; } });
    for (const [k, n] of c.map) namechk.add(k, n); }
  // VIN check: cars sharing VIN characters 1-8 and the model-year letter are the same model (and usually the same trim)
  const vpat = r => { const v = String(r.VIN || ''); return v.length === 17 ? v.slice(0, 8) + v[9] : ''; };
  { const PAT = new Map(), c = counter(); V.forEach(r => { const k = vpat(r); if (k) (PAT.get(k) || PAT.set(k, []).get(k)).push(r); });
    for (const rows of PAT.values()) {
      if (rows.length < 4) continue;
      const mc = counter(); rows.forEach(r => { if (r.model) mc.add(r.model); });
      const [top, n] = [...mc.map].sort((a, b) => b[1] - a[1])[0] || [];
      // the model most cars with this VIN pattern carry: at least 3 cars, 3 in 4 of them, and two different groups
      if (!top || n < 3 || n / rows.length < 0.75 || new Set(rows.filter(r => r.model === top).map(r => r._grp)).size < 2) continue;
      for (const r of rows) { if (!r.model || r.model === top) continue;
        const was = r.model, extra = toks(top).filter(t => !toks(was).includes(t));
        if (r.trim && toks(r.trim).every(t => extra.includes(t))) r.trim = '';   // "Elantra" + trim "N" -> "Elantra N", no trim
        c.add(nk(['Auto match: VIN', '', 'Model', top, was, top])); r.model = top; } }
    for (const [k, n] of c.map) namechk.add(k, n); }
  const reviewList = [];
  // Names saved in Settings (color and engine codes) are real names. Two different saved names are never offered as a pair,
  // and a name that matches a saved one apart from spacing or filler words counts as that saved name.
  const SVD = { engine: [], ext: [], int: [] };
  for (const [lab, f] of [['Engine', 'engine'], ['Exterior', 'ext'], ['Interior', 'int']]) for (const [n, m] of ((opts.saved || {})[lab] || [])) if (n) SVD[f].push([n, String(m || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean)]);
  const MODELSET = new Set(Object.keys(opts.trims || {}).map(alnum));
  // for saved names, only wording words are dropped (trim, seats, metallic…); Leather, SofTex, Cloth and Fabric still tell interiors apart
  const SOFT = { int: new Set(['trim', 'seat', 'seats', 'interior', 'upholstery', 'appointed', 'mixed', 'media', ...FINISH]), ext: FINISH };
  const bare = (v, f) => { const t = toks(v).filter(x => !(SOFT[f] ? SOFT[f].has(x) : isNoiseTok(x, f))); return (t.length ? t : toks(v)).join(''); };
  const savedName = (f, mo, v) => { const l = SVD[f]; if (!l || !l.length) return null; const m = String(mo || '').toLowerCase(), a = alnum(v), b = bare(v, f);
    const inM = l.filter(([, sm]) => !sm.length || sm.includes(m)), exact = inM.find(([n]) => alnum(n) === a); if (exact) return exact[0];
    const loose = [...new Set(inM.filter(([n]) => bare(n, f) === b).map(([n]) => n))]; return loose.length === 1 ? loose[0] : null; };   // filler words only count when one saved name fits
  const noiseOnly = (o, w, f) => { const nz = noiseFor(f), to = new Set(toks(o)), tw = new Set(toks(w)); if (!to.size || !tw.size) return false;
    const [sm, bg] = to.size <= tw.size ? [to, tw] : [tw, to]; if (!subset(sm, bg)) return false; const extra = [...bg].filter(t => !sm.has(t)); return extra.length > 0 && extra.every(t => nz.has(t) || isNoiseTok(t, f)); };
  const autoRen = counter();
  // an engine name that says less ("5.7L V8") fits a fuller one ("5.7L V8 HEMI eTorque") when size and layout agree and it adds nothing of its own
  const ENGF = v => { const t = String(v).toLowerCase(), m = t.match(/(\d{1,2}\.\d)\s*-?\s*l\b/) || t.match(/\b(\d\.\d)\b/); if (!m) return null;
    return { d: m[1], lay: (t.match(/\b([ivhwb]-?\d{1,2})\b/) || [])[1] || '', f: new Set([/super\s*charg/.test(t) && 'sc', /turbo/.test(t) && 'tb', /diesel/.test(t) && 'dsl', /plug|phev/.test(t) && 'phev', /hybrid/.test(t) && 'hyb', /etorque|e-torque|mild/.test(t) && 'mild', /\bho\b|high\s*output/.test(t) && 'ho'].filter(Boolean)) }; };
  const engFits = (o, w) => { const a = ENGF(o), b = ENGF(w); if (!a || !b || a.d !== b.d) return false; if (a.lay && b.lay && a.lay.replace('-', '') !== b.lay.replace('-', '')) return false;
    for (const x of a.f) if (!b.f.has(x)) return false; return true; };
  for (const [col, lab] of [['model', 'Model'], ['trim', 'Trim'], ['engine', 'Engine'], ['ext', 'Exterior'], ['int', 'Interior']]) {
    const scopes = col === 'model' ? [['', V]] : [...new Set(V.map(r => r.model))].sort(cmp).map(m => [m, V.filter(r => r.model === m)]);
    for (const [mo, rows] of scopes) {
      const wv = counter(), ov = new Map();
      rows.forEach(r => { const v = r[col]; if (!v) return; if (r._grp === FOCUS) wv.add(v); else { if (!ov.has(v)) ov.set(v, { g: new Set(), n: 0 }); ov.get(v).g.add(r._grp); ov.get(v).n++; } });
      if (!wv.map.size) continue;
      for (const [o, info] of ov) {
        if (wv.get(o)) continue;
        // exterior: a competitor's plain or short color ("Green", "Sapphire") is renamed when exactly one color sold in this model, by any
        // dealer in the pull, fits it, and that color is a Walser name. A color fits when the word is in its name or vAuto files it under
        // that word (Robust Emerald Pearl = Green), so a dealer and vAuto disagreeing leaves two fits and the car stays for review.
        if (col === 'ext') {
          const core = toks(o).filter(t => !FINISH.has(t)), ct = core.length ? core : toks(o), ow = toks(o).join(' ');
          const fits = [...new Set([...wv.map.keys(), ...ov.keys()])].filter(n => n !== o && alnum(n) !== alnum(o) && (ct.every(t => toks(n).includes(t)) || (famOf(n) && famOf(n) === ow)));
          if (fits.length === 1 && wv.get(fits[0])) {
            let n = 0; rows.forEach(r => { if (r._grp !== FOCUS && r[col] === o) { r[col] = fits[0]; n++; } });
            autoRen.add(nk(['Auto match: only color that fits', '', lab, mo, o, fits[0]]), n); continue;
          }
        }
        if (col === 'trim' && listed(mo, o)) continue;   // a real trim from the saved list: Walser just doesn't stock it
        const best = maxBy([...wv.map.keys()], w => [simScore(o, w, col), wv.get(w)]);
        if (!best || !simScore(o, best, col)) continue;
        if (col === 'trim') { const to = new Set(toks(o)), tb = new Set(toks(best)); if ([...to, ...tb].some(t => (to.has(t) !== tb.has(t)) && REAL.trim.has(t))) continue; }
        if (col === 'model' && MODELSET.has(alnum(o)) && MODELSET.has(alnum(best))) continue;   // both are models on the Models / Trims list
        // decide it without asking when the saved lists or the spelling settle it
        let auto = '';
        if (alnum(o) === alnum(best)) auto = 'Auto match: spacing/punctuation';
        else if (col === 'engine' && engFits(o, best) && ![...wv.map.keys()].some(w => w !== best && engFits(o, w))) auto = 'Auto match: same engine, fewer words';
        else if (col === 'trim' && listed(mo, best) && !listed(mo, o) && noiseOnly(o, best, col)) auto = 'Auto match: trim list';
        else if (SVD[col]) {
          const so = savedName(col, mo, o), sb = savedName(col, mo, best);
          if (so && sb && so !== sb) continue;   // two different saved names: real, different colors or engines
          if (so && sb && so === sb) auto = 'Auto match: saved ' + (col === 'engine' ? 'engine' : 'color') + ' codes';
          else if (!so && noiseOnly(o, best, col)) {
            const rivals = [...wv.map.keys()].filter(w => w !== best && noiseOnly(o, w, col));   // only when one Walser name fits
            const oFiles = new Set(rows.filter(r => r[col] === o).map(r => r._file));
            const sameDealer = rows.some(r => r._grp !== FOCUS && oFiles.has(r._file) && r[col] === best);   // one dealer using both names means they are different
            if (!rivals.length && !sameDealer) auto = 'Auto match: filler words';
          }
        }
        if (auto) { let n = 0; rows.forEach(r => { if (r._grp !== FOCUS && r[col] === o) { r[col] = best; n++; } }); autoRen.add(nk([auto, '', lab, mo, o, best]), n); continue; }
        // trim: each car is checked by its VIN. When every Walser-named trim on that VIN pattern is the same one, the car takes it.
        // Seat counts (7P / 8P) aren't in the VIN, so those patterns carry two trims and the car stays for review.
        let left = info.n, lg = info.g;
        if (col === 'trim') {
          const tgt = new Map();
          rows.forEach(r => { if (r._grp === FOCUS || r[col] !== o) return; const k = vpat(r); if (!k) return;
            const same = rows.filter(x => vpat(x) === k && x.trim && (x._grp === FOCUS || wv.get(x.trim)));
            const ts = new Set(same.map(x => x.trim));
            if (ts.size === 1 && same.some(x => x._grp === FOCUS)) tgt.set(r, [...ts][0]); });
          left = 0; lg = new Set();
          rows.forEach(r => { if (r._grp === FOCUS || r[col] !== o) return; const t = tgt.get(r);
            if (t && t !== o) { autoRen.add(nk(['Auto match: VIN', '', lab, mo, o, t])); r[col] = t; } else { left++; lg.add(r._grp); } });
          if (!left) continue;
        }
        reviewList.push({ field: lab, model: mo, year: '', a: o, b: best, ga: [...lg].sort(cmp), gb: [FOCUS], n: left, wn: wv.get(best) });
      }
    }
  }
  for (const [k, n] of autoRen.map) namechk.add(k, n);
  // obvious repeats that would otherwise leave cars as "might be 1 of 1":
  // an interior that names its material twice ("Black Leather Leather", "Black SofTex Leather") keeps the first one
  { const LEA = new Set(['leather', 'softex', 'leatherette', 'syntex']), c = counter();
    V.forEach(r => { const v = r.int; if (!v) return; const w = String(v).trim().split(/\s+/); if (w.length < 3 || !/^leather$/i.test(w[w.length - 1])) return;
      if (!w.slice(0, -1).some(x => LEA.has(x.toLowerCase().replace(/[^a-z]/g, '')))) return; const n = w.slice(0, -1).join(' '); c.add(nk(['Auto match: material named twice', '', 'Interior', r.model, v, n])); r.int = n; });
    for (const [k, n] of c.map) namechk.add(k, n); }
  // engines are the same engine when size, cylinder layout and the turbo / supercharged / diesel / hybrid / electric words agree;
  // brand words (HEMI, Hurricane, EcoTec…) and a missing layout don't make a different engine; eTorque and HO do.
  { const CYL = /^(?:[ivhwb]-?\d{1,2}|v\d{1,2})$/i;
    const flags = v => { const t = String(v).toLowerCase(); return [/super\s*charg/.test(t) ? 'sc' : /turbo/.test(t) ? 'tb' : '', /diesel/.test(t) ? 'dsl' : '', /plug|phev/.test(t) ? 'phev' : /hybrid/.test(t) ? 'hyb' : '', /electric|\bev\b/.test(t) && !/\d\.\d/.test(t) ? 'ev' : '', /etorque|e-torque|mild/.test(t) ? 'mild' : '', /\bho\b|high\s*output/.test(t) ? 'ho' : ''].filter(Boolean).join('+'); };
    const ek = v => { const m = String(v).match(/(\d{1,2}\.\d)\s*-?\s*l(?:iter)?\b/i) || String(v).match(/\b(\d\.\d)\b/); return m ? m[1] + '|' + flags(v) : null; };
    const lay = v => (String(v).split(/[\s,]+/).find(x => CYL.test(x)) || '').toLowerCase().replace('-', '');
    const c = counter();
    for (const mo of new Set(V.map(r => r.model))) {
      const rows = V.filter(r => r.model === mo && r.engine), grp = new Map();
      rows.forEach(r => { const k = ek(r.engine); if (!k) return; if (!grp.has(k)) grp.set(k, counter()); grp.get(k).add(r.engine); });
      for (const cnt of grp.values()) { if (cnt.map.size < 2) continue; const vals = [...cnt.map.keys()];
        if (new Set(vals.map(lay).filter(Boolean)).size > 1) continue;   // I6 vs V6: different engines
        const best = maxBy(vals, v => [rows.some(r => r._grp === FOCUS && r.engine === v) ? 1 : 0, cnt.get(v), v.length]);
        rows.forEach(r => { if (r.engine !== best && cnt.map.has(r.engine)) { c.add(nk(['Auto match: same engine', '', 'Engine', mo, r.engine, best])); r.engine = best; } }); }
    }
    for (const [k, n] of c.map) namechk.add(k, n); }

  // ---------- fields used ----------
  V.forEach(r => r.truck = isPickup(r.model || r.Model));
  let useDrive = true, useEngine = true;
  // vAuto-only cars don't count toward the engine and drivetrain checks; they never set Cab/Bed, so pickups without them still turn those off
  const gblank = (g, c, extra) => { const s = V.filter(r => r._grp === g && (!r._noweb || c === 'cab' || c === 'bed') && (!extra || extra(r))); return s.length ? s.filter(r => r[c] === '').length / s.length : NaN; };
  GROUPS.forEach(g => { if (gblank(g, 'drive') > 0.5) useDrive = false; if (gblank(g, 'engine') > 0.5) useEngine = false; });
  // a field blank at every group isn't a note: nobody has it, so it can't tip the comparison one way
  const someNot = c => GROUPS.some(g => !(gblank(g, c) > .5));
  if (!useDrive && someNot('drive')) prob('Drivetrain not compared: mostly blank at ' + GROUPS.filter(g => gblank(g, 'drive') > .5).join(', '));
  if (!useEngine && someNot('engine')) prob('Engine not compared: mostly blank at ' + GROUPS.filter(g => gblank(g, 'engine') > .5).join(', '));
  let useCab = true, useBed = true;
  for (const [c, lab] of [['cab', 'Cab Style'], ['bed', 'Bed Length']]) {
    const bad = GROUPS.filter(g => gblank(g, c, r => r.truck) > 0.5), allB = V.every(r => r[c] === '');
    if (allB || bad.length) { if (c === 'cab') useCab = false; else useBed = false; if (!allB && bad.length < GROUPS.filter(g => V.some(r => r._grp === g && r.truck)).length) prob(`${lab} not compared: mostly blank on pickups at ${bad.join(', ')}`); }
  }
  V.forEach(r => { if (!r.truck) { r.cab = ''; r.bed = ''; } });
  const BASE = ['White', 'Black', 'Gray', 'Silver', 'Blue', 'Red', 'Green', 'Beige/Brown', 'Orange', 'Yellow'];
  const FAM = [['White', 'white|snow|ivory|arctic|chalk|ice|wind chill|pearl white|ceramic|glacier|frost'], ['Black', 'black|ebony|onyx|jet|obsidian|midnight|raven'],
    ['Gray', 'gr[ae]y|graphite|charcoal|gunmetal|slate|polymetal|machine|titanium|steel|cement|granite|meteor|shadow|ash|smoke'],
    ['Silver', 'silver|platinum|chrome|sterling|quartz|ingot|moonstone|aluminum'], ['Blue', 'blue|navy|cobalt|sapphire|aqua|teal|azure|indigo|ocean|marine'],
    ['Red', 'red|crimson|ruby|garnet|cherry|burgundy|maroon|cayenne|scarlet|wine|merlot|rosso|carmine'],
    ['Green', 'green|olive|jade|sage|emerald|forest|moss|cactus|lime'], ['Beige/Brown', 'beige|brown|tan|sand|bronze|copper|mocha|khaki|champagne|zircon|desert|taupe|coffee|cocoa|earth|mojave|sandstone'],
    ['Orange', 'orange|tangerine|sunset|amber|rust'], ['Yellow', 'yellow|gold|lemon|sunburst']];
  function family(c) {
    const l = c.toLowerCase();
    for (const [b] of FAM.slice(0, 10)) if (new RegExp('\\b(' + b.toLowerCase().replace('/', '|').replace('gray', 'gr[ae]y') + ')\\b').test(l)) return b;
    for (const [b, rx] of FAM) if (new RegExp(rx).test(l)) return b;
    return c;
  }
  const famfiles = [], baseL = BASE.map(b => b.toLowerCase()).concat(['grey', 'beige', 'brown']);
  [...new Set(V.map(r => r._file))].sort(cmp).forEach(f => { const nb = V.filter(r => r._file === f && r.ext !== '');
    if (nb.length && nb.filter(r => baseL.includes(r.ext.toLowerCase())).length / nb.length >= 0.6) famfiles.push(f); });
  const COLORFAM = famfiles.length > 0;
  V.forEach(r => r.ext4 = COLORFAM ? family(r.ext) : r.ext);
  if (COLORFAM) prob('Basic exterior colors in ' + famfiles.join(', ') + ': colors compared by family');
  const toNum = s => { s = String(s).trim(); if (s === '' || !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return NaN; return parseFloat(s); };
  V.forEach((r, i) => { r.days = toNum(r['Days in Stock'].replace(/,/g, '')); r.price = toNum(r['Online Price'].replace(/[^\d.]/g, '')); r._i = i; });

  const CFG = (useDrive ? ['drive'] : []).concat(useEngine ? ['engine'] : [], useCab ? ['cab'] : [], useBed ? ['bed'] : []);
  const F3 = ['model', 'year'].concat(CFG, ['trim']), F4 = F3.concat(['ext4', 'int']);
  const cfgstr = r => CFG.map(c => r[c]).filter(Boolean).map(String).join(', ');

  // ---------- L5 setup ----------
  const L5G = [];
  if (PKG) {
    GROUPS.forEach(g => { const s = V.filter(r => r._grp === g); if (s.length && s.filter(r => r.pk.length > 0).length / s.length >= 0.5) L5G.push(g); });
    const exg = GROUPS.filter(g => !L5G.includes(g));
    if (exg.length && L5G.length) prob('Package levels skip ' + exg.join(', ') + ': too few packages');
    if (!L5G.includes(FOCUS) && L5G.length) prob(`Package levels skip ${FOCUS}: too few packages`);
  }

  // ---------- rows & labels ----------
  function makeLabel(cnt, grps, l5) {
    const W = cnt[FOCUS] || 0, oth = grps.filter(g => g !== FOCUS), have = grps.filter(g => (cnt[g] || 0) > 0);
    if (W > 0 && have.length === 1) return [FOCUS, null];
    if (W === 0) return ['Group', null];
    let idx = null;
    if (!l5 && oth.length) {
      const os_ = OTOT ? oth.reduce((s, o) => s + (cnt[o] || 0), 0) / OTOT : 0;
      idx = os_ ? (W / TOT[FOCUS]) / os_ : null;
      const avg = oth.reduce((s, o) => s + (cnt[o] || 0), 0) / oth.length;
      if (idx != null && idx >= IDX_HI && W - avg >= GAP) return [FOCUS + ' Leads', idx];
      if (idx != null && idx <= IDX_LO && avg - W >= GAP) return ['Group Leads', idx];
    }
    return [have.length === grps.length ? 'All Dealers' : 'Shared', idx];
  }
  function whoHas(cnt, grps) { const have = grps.filter(g => (cnt[g] || 0) > 0); if (have.length === grps.length) return 'All';
    return (have.includes(FOCUS) ? [FOCUS] : []).concat(have.filter(g => g !== FOCUS).sort(cmp)).join(', '); }
  const leading = cnt => maxBy(OTH, g => [TOT[g] ? (cnt[g] || 0) / TOT[g] : 0]);
  function groupRows(S, fields) { const m = new Map(); S.forEach(r => { const k = JSON.stringify(fields.map(f => r[f])); if (!m.has(k)) m.set(k, []); m.get(k).push(r._i); }); return [...m].map(([k, ix]) => [JSON.parse(k), ix]); }
  function build(level, fields, it) {
    const pkl = level === 'L5' || level === 'L6', grps = pkl ? L5G : GROUPS;
    return it.map(([k, ix]) => {
      const s = ix.map(i => V[i]), cnt = {}; s.forEach(r => cnt[r._grp] = (cnt[r._grp] || 0) + 1);
      const [label, idx] = makeLabel(cnt, grps, pkl);
      const r = {}; fields.forEach((f, j) => r[f] = k[j]);
      Object.assign(r, { level, ix, cnt, label, idx, mc: ix.length, who: whoHas(cnt, grps), dw: grps.filter(g => cnt[g]).length,
        lead: label === 'Group Leads' ? leading(cnt) : '', wdays: mean(s.filter(x => x._grp === FOCUS).map(x => x.days)), odays: mean(s.filter(x => x._grp !== FOCUS).map(x => x.days)),
        wstk: s.filter(x => x._grp === FOCUS).map(x => x.Stock).join(', '), one: '', close: '', ostk: '' });
      return r;
    });
  }
  const L1 = build('L1', ['model', 'year'], groupRows(V, ['model', 'year']));
  const VT = V.filter(r => r.trim !== '');
  if (VT.length < V.length) { const c = counter(); V.filter(r => r.trim === '').forEach(r => c.add(r._grp));
    void c; prob(`${plural(V.length - VT.length)} removed · Why: no Trim · Stores: ${byStore(V.filter(r => r.trim === ''))}`); }
  const L3 = build('L3', F3, groupRows(VT, F3));
  const F4a = F3.concat(['ext4']);   // L4a: exterior color only, before the full color level
  const L4a = build('L4a', F4a, groupRows(VT.filter(r => r.ext4 !== ''), F4a));
  const L4 = build('L4', F4, groupRows(VT.filter(r => r.ext4 !== ''), F4));
  // packages you list in Settings > Comparison Rules never make a car unique (a trailing * matches any package starting with it)
  const IGN = (opts.ignorePk || []).map(x => String(x).trim()).filter(Boolean).map(x => x.endsWith('*') ? { pre: alnum(x.slice(0, -1)) } : { eq: alnum(x) });
  const pkIgnored = p => { const a = alnum(p); return IGN.some(x => x.eq != null ? x.eq === a : a.startsWith(x.pre)); };
  let L5 = [], L6 = []; const COMMON_ROWS = [], commonByTrim = new Map();
  if (PKG && L5G.length) {
    const S5 = VT.filter(r => L5G.includes(r._grp)), prow = [];
    for (const [k, ix] of groupRows(S5, F3)) {
      const sub = ix.map(i => V[i]), tcnt = {}; sub.forEach(r => tcnt[r._grp] = (tcnt[r._grp] || 0) + 1);
      const pidx = new Map(); sub.forEach(r => r.pk.forEach(p => { if (pkIgnored(p)) return; if (!pidx.has(p)) pidx.set(p, []); pidx.get(p).push(r._i); }));
      for (const [p, pix] of pidx) {
        const pc = {}; pix.forEach(i => pc[V[i]._grp] = (pc[V[i]._grp] || 0) + 1);
        const rates = {}; Object.keys(tcnt).forEach(g => rates[g] = (pc[g] || 0) / tcnt[g]);
        if (Object.values(rates).every(v => v >= COMMON)) {
          const ck = JSON.stringify(k); if (!commonByTrim.has(ck)) commonByTrim.set(ck, new Set()); commonByTrim.get(ck).add(p);
          const row = {}; F3.forEach((f, j) => row[f] = k[j]); Object.assign(row, { pkg: p, rates, tcnt, dwt: Object.keys(tcnt).length }); COMMON_ROWS.push(row);
        } else prow.push([k.concat([p]), pix, tcnt]);
      }
    }
    L5 = build('L5', F3.concat(['pkg']), prow.map(([k, ix]) => [k, ix]));
    L5.forEach((r, j) => { r.tcnt = prow[j][2]; r.dwt = Object.keys(prow[j][2]).length; });
    // L6 Package + Color: the same package rows, split by exterior color
    const p6 = [];
    for (const [k, pix, tcnt] of prow) { const by = new Map(); pix.forEach(i => { const e = V[i].ext4; if (!e) return; if (!by.has(e)) by.set(e, []); by.get(e).push(i); }); for (const [e, ix] of by) p6.push([k.concat([e]), ix, tcnt]); }
    L6 = build('L6', F3.concat(['pkg', 'ext4']), p6.map(([k, ix]) => [k, ix]));
    L6.forEach((r, j) => { r.tcnt = p6[j][2]; r.dwt = Object.keys(p6[j][2]).length; });
  }

  // ---------- 1 of 1 verification ----------
  const CMP = ['drive', 'engine', 'trim', 'ext4', 'int'];
  const LVLF = { L3: CFG.concat(['trim']), L4a: CFG.concat(['trim', 'ext4']), L4: CFG.concat(['trim', 'ext4', 'int']), L5: CFG.concat(['trim']), L6: CFG.concat(['trim', 'ext4']) };
  const PKLV = new Set(['L5', 'L6']);   // levels that also compare packages
  const NAMEL = { drive: 'Drivetrain', engine: 'Engine', trim: 'Trim', ext4: 'Exterior', int: 'Interior', cab: 'Cab Style', bed: 'Bed Length', pkg: 'Package' };
  const MATW = new Set([...MATERIAL, ...FINISH]);
  function namingOnly(a, b, f) {
    if (!a || !b) return true;
    const S = f === 'ext4' ? FINISH : f === 'int' ? MATW : (NOISE[f] || new Set());
    let ta = toks(a).filter(t => !S.has(t)); if (!ta.length) ta = toks(a);
    let tb = toks(b).filter(t => !S.has(t)); if (!tb.length) tb = toks(b);
    if (ta.join('\u0001') === tb.join('\u0001') || alnum(ta.join('')) === alnum(tb.join(''))) return true;
    const sa = new Set(ta), sb = new Set(tb);
    if (subset(sa, sb) || subset(sb, sa)) return true;
    if (ta.length === tb.length && ta.every((x, i) => x.startsWith(tb[i]) || tb[i].startsWith(x))) return true;
    return false;
  }
  const DIST = new Set((opts.distinct || []).map(d => [d.field, String(d.model || '').toLowerCase(), String(d.a).toLowerCase(), String(d.b).toLowerCase()].join('\u0001')));
  const isDistinct = (lab, model, a, b) => { if (!DIST.size) return false; const m = String(model).toLowerCase(), x = String(a).toLowerCase(), y = String(b).toLowerCase();
    for (const mm of [m, '']) if (DIST.has([lab, mm, x, y].join('\u0001')) || DIST.has([lab, mm, y, x].join('\u0001'))) return true; return false; };
  const bymy = new Map(); VT.forEach(r => { const k = JSON.stringify([r.model, r.year]); if (!bymy.has(k)) bymy.set(k, []); bymy.get(k).push(r._i); });
  // A blank never makes a 1 of 1 on its own: a blank field could be anything, so a car only counts as a 1 of 1 when no other
  // group's car could match it with blanks treated as "could be the same". Real differences elsewhere can still make it one.
  const heldBack = new Map(), yearHeld = new Set();
  function verify(rows, level) {
    for (const r of rows) {
      if (r.mc !== 1) continue;
      const i = r.ix[0], v = V[i], lf = LVLF[level], pk = r.pkg;
      let cands = (bymy.get(JSON.stringify([v.model, v.year])) || []).filter(j => V[j]._grp !== v._grp && (!PKLV.has(level) || L5G.includes(V[j]._grp)));
      const FL = { model: 'Model', year: 'Year', drive: 'Drivetrain', engine: 'Engine', cab: 'Cab Style', bed: 'Bed Length', trim: 'Trim', ext4: 'Exterior', int: 'Interior' };
      // the next and previous model year count as the same car when Comparison Rules says so
      const near = opts.yearNear ? cands.concat(...[-1, 1].map(d => (bymy.get(JSON.stringify([v.model, typeof v.year === 'number' ? v.year + d : String(+v.year + d)])) || []).filter(j => V[j]._grp !== v._grp && (!PKLV.has(level) || L5G.includes(V[j]._grp))))) : cands;
      const maybe = near.find(j => { const c = V[j]; return lf.every(f => c[f] === v[f] || !c[f] || !v[f]) && (!PKLV.has(level) || c.pk.includes(pk) || !c.pk.length); });
      if (maybe != null) { const c = V[maybe], gap = [...new Set(lf.filter(f => c[f] !== v[f] && (!c[f] || !v[f])).map(f => FL[f] || f).concat(PKLV.has(level) && !c.pk.length ? ['Packages'] : []))];
        r.one = ''; r.close = r.uniq = `Could match ${c._grp} ${c.Stock}: ` + [c.year !== v.year ? `same setup as a ${c.year}` : '', gap.length ? `same apart from blank ${gap.join(', ')}` : ''].filter(Boolean).join('; ');
        if (c.year !== v.year) yearHeld.add(i);
        if (!heldBack.has(i)) heldBack.set(i, 'match'); if (v._grp !== FOCUS) r.ostk = `${v._grp}: ${v.Stock}`; continue; }
      if (level === 'L4' || level === 'L4a' || level === 'L6') cands = cands.filter(j => V[j].ext4);
      if (!cands.length) { r.one = 'Yes'; r.close = `No other ${v.year} ${v.model} in market`; r.uniq = `Only ${v.year} ${v.model} in market`; }
      else {
        const j = maxBy(cands, j => { const c = V[j]; return [lf.filter(f => c[f] === v[f]).length + (PKLV.has(level) && c.pk.includes(pk) ? 1 : 0), CMP.filter(f => c[f] === v[f]).length]; });
        const c = V[j], diffs = lf.filter(f => v[f] !== c[f]).map(f => [f, v[f], c[f]]);
        if (PKLV.has(level) && !c.pk.includes(pk)) diffs.push(['pkg', pk, 'no ' + pk]);
        const realTrim = (f, a, b) => { if (f !== 'trim') return false; if (listed(v.model, a) && listed(v.model, b)) return true;   // both on the saved trim list
          const ta = new Set(toks(a)), tb = new Set(toks(b)); return [...ta, ...tb].some(t => (ta.has(t) !== tb.has(t)) && REAL.trim.has(t)); };   // differ by Plus, Premium, Turbo…
        const savedDiff = (f, a, b) => { const sf = f === 'ext4' ? 'ext' : f; if (!SVD[sf]) return false; const x = savedName(sf, v.model, a), y = savedName(sf, v.model, b); return !!x && !!y && x !== y; };   // two different saved color or engine codes
        const real = diffs.some(([f, a, b]) => f === 'pkg' || !namingOnly(a, b, f) || isDistinct(NAMEL[f], v.model, a, b) || realTrim(f, a, b) || savedDiff(f, a, b));
        r.one = real || !diffs.length ? 'Yes' : 'Check';
        r.diffs = diffs.filter(([f, a, b]) => f !== 'pkg' && namingOnly(a, b, f) && !realTrim(f, a, b)); r.vs = j;
        if (real && diffs.length && diffs.every(([f, a, b]) => f !== 'pkg' && namingOnly(a, b, f) && !isDistinct(NAMEL[f], v.model, a, b) && !realTrim(f, a, b))) r.bySaved = true;   // only the saved codes made it a 1 of 1
        const PH = { trim: x => `${x} trim`, ext4: x => `${x} exterior`, int: x => `${x} interior`, engine: x => `${x} engine`, drive: x => x, cab: x => x, bed: x => `${x} bed`, pkg: x => x };
        r.uniq = diffs.length ? 'Only ' + diffs.map(([f, a]) => (PH[f] || (x => x))(f === 'pkg' ? pk : a)).join(' + ') : '';
        r.close = diffs.length ? `${c._grp} ${c.Stock}: ` + diffs.map(([f, a, b]) => `${NAMEL[f]} '${a}' vs '${b}'`).join('; ') : `${c._grp} ${c.Stock}: same values`;
      }
      if (v._grp !== FOCUS) r.ostk = `${v._grp}: ${v.Stock}`;
    }
  }
  verify(L3, 'L3'); verify(L4a, 'L4a'); verify(L4, 'L4'); verify(L5, 'L5'); verify(L6, 'L6');
  // the ladder follows the brand type: imports Trim -> Exterior -> Color Combo; domestics Trim -> Package -> Package + Color (color-only checks run after)
  const LADDER = PKG ? [['L3', L3], ['L5', L5], ['L6', L6], ['L4a', L4a], ['L4', L4]] : [['L3', L3], ['L4a', L4a], ['L4', L4]];
  const LVNAME = { L3: 'Trim', L4a: 'Exterior', L4: 'Color Combo', L5: 'Package', L6: 'Package + Color' };
  const vone = new Map();
  for (const [lv, rows] of LADDER) for (const r of rows) if (r.one) {
    const i = r.ix[0]; if (!vone.has(i)) vone.set(i, {}); const d = vone.get(i); if (!(r.one in d)) d[r.one] = [lv, r]; }
  const LO = {}; LADDER.forEach(([lv], k) => LO[lv] = k);
  function oneList(filter) {
    const yes = [], chk = [];
    for (const [i, d] of vone) { if (!filter(V[i]._grp)) continue; if (d.Yes) yes.push([i, ...d.Yes]); else chk.push([i, ...d.Check]); }
    const srt = L => sortBy(L, t => { const v = V[t[0]]; return [v._grp !== FOCUS ? v._grp : '', LO[t[1]], v.model, -v.year, v.trim]; });
    return [srt(yes), srt(chk)];
  }
  const [WY, WC] = oneList(g => g === FOCUS), [MY, MC] = oneList(g => g !== FOCUS);
  { const yes = new Set(WY.concat(MY, WC, MC).map(t => t[0])), held = [...heldBack].filter(([i]) => !yes.has(i)), c = counter(); held.forEach(([i]) => c.add(V[i]._grp));
    const yh = held.filter(([i]) => yearHeld.has(i)), bh = held.filter(([i]) => !yearHeld.has(i)), by = L => { const c = counter(); L.forEach(([i]) => c.add(V[i]._grp)); return [...c.map].sort((a, b) => cmp(a[0], b[0])).map(([g, n]) => `${g} ${n}`).join(', '); };
    void yh; void bh; void by; }
  // add the naming difference behind every Check, so each Check can be settled from Similar Names
  const COLOF = { trim: 'trim', engine: 'engine', ext4: 'ext', int: 'int', drive: 'drive', cab: 'cab', bed: 'bed' };
  const have = new Set(reviewList.map(x => [x.field, x.model, x.a, x.b].join('\u0001')));
  for (const [i, lv, r] of WC.concat(MC)) {
    const v = V[i], c = V[r.vs];
    for (const [f, a, b] of r.diffs || []) {
      if (!['trim', 'engine', 'ext4', 'int'].includes(f) || (f === 'ext4' && COLORFAM)) continue;
      if (f === 'trim' && listed(v.model, a) && listed(v.model, b)) continue;
      if (f === 'trim') { const x = v._grp === FOCUS ? c : v, k = vpat(x);
        if (k && V.some(w => w._grp === FOCUS && w !== x && vpat(w) === k && w.trim === x.trim)) continue; }   // VIN shows it's a real trim
      if (f === 'trim') { const ta = new Set(toks(a)), tb = new Set(toks(b)); if ([...ta, ...tb].some(t => (ta.has(t) !== tb.has(t)) && REAL.trim.has(t))) continue; }   // trims that differ by Plus, Premium, Turbo… are different trims
      const col = COLOF[f], lab = NAMEL[f], wset = new Set(V.filter(x => x._grp === FOCUS && x.model === v.model).map(x => x[col]));
      let o, w, og;
      if (v._grp === FOCUS) { o = b; w = a; og = c._grp; }              // Walser car: the other dealer's name joins the Walser car's name
      else if (wset.has(a) && !wset.has(b)) { o = b; w = a; og = c._grp; }
      else if (wset.has(b) && !wset.has(a)) { o = a; w = b; og = v._grp; }
      else continue;                                                       // neither name is Walser's: nothing to line up with
      const k = [lab, v.model, o, w].join('\u0001'); if (have.has(k)) continue; have.add(k);
      reviewList.push({ field: lab, model: v.model, year: '', a: o, b: w, ga: [og], gb: [FOCUS], n: 1, check: true });
    }
  }
  const YES_IX = new Set(WY.map(t => t[0]));
  // scarce: trim/setup, then package (domestic) or exterior color (import). The range's top (2 to RARE_MAX) is picked on Market Rarity,
  // so every level a car could qualify at is kept, and rareAt(max) takes the first level within that range
  const RARE_MAX = 3, RARE_TOP = 20, rareC = new Map();
  for (const [lv, rows] of (PKG ? [['L3', L3], ['L5', L5]] : [['L3', L3], ['L4a', L4a]])) for (const r of rows) if (r.mc >= 2 && r.mc <= RARE_TOP)
    for (const i of r.ix) if (!vone.has(i)) (rareC.get(i) || rareC.set(i, []).get(i)).push([lv, r]);
  function rareAt(max) { max = Math.max(2, +max || RARE_MAX); const rare = new Map();
    for (const [i, L] of rareC) { const hit = L.find(([, r]) => r.mc <= max); if (hit) rare.set(i, hit); }
    const rareList = filter => sortBy([...rare].filter(([i]) => filter(V[i]._grp)).map(([i, [lv, r]]) => [i, lv, r]), t => { const v = V[t[0]]; return [t[2].mc, LO[t[1]], v.model, -v.year, v.trim]; });
    return { WR: rareList(g => g === FOCUS), MR: rareList(g => g !== FOCUS) }; }
  const { WR, MR } = rareAt(RARE_MAX);

  // ---------- sorting ----------
  const LORD = [FOCUS, FOCUS + ' Leads', 'Shared', 'All Dealers', 'Group Leads', 'Group'];
  const sk = r => { const wv = (r.cnt[FOCUS] || 0) > 0 && r.one; const tier = wv && r.one === 'Yes' ? 0 : wv ? 1 : r.one ? 2 : 3; return [tier, LORD.indexOf(r.label), -(r.cnt[FOCUS] || 0), -r.mc]; };
  const L3s = sortBy(L3, sk), L4as = sortBy(L4a, sk), L4s = sortBy(L4, sk), L5s = sortBy(L5, sk), L6s = sortBy(L6, sk);

  // ---------- packages shown for a vehicle (same as the printable PDF) ----------
  const storeHasWeb = {}; V.filter(r => r._grp === FOCUS).forEach(r => { if (!r._audit) storeHasWeb[r._store] = true; });
  function pkText(v, all) {
    if (!PKG) return '';
    const common = commonByTrim.get(JSON.stringify(F3.map(f => v[f]))) || new Set();
    let pk = (v._grp !== FOCUS || storeHasWeb[v._store]) ? v.pk.filter(p => !common.has(p) && !v.pk_teg.includes(p)) : [];
    pk = pk.map(p => p.replace(/\bPackage\b/g, 'Pkg'));
    return all ? pk.join('; ') : pk.slice(0, 3).join('; ') + (pk.length > 3 ? ` +${pk.length - 3} more` : '');
  }

  // ---------- summary pieces ----------
  const labelCounts = {}; [['L3', L3s], ['L4a', L4as], ['L4', L4s]].concat(PKG ? [['L5', L5s], ['L6', L6s]] : []).forEach(([lv, rows]) => { const c = {}; LORD.forEach(l => c[l] = 0); rows.forEach(r => c[r.label]++); labelCounts[lv] = c; });
  const mm = sortBy(L1.filter(r => r.label === FOCUS + ' Leads' || r.label === 'Group Leads'), r => [r.label !== FOCUS + ' Leads' ? 1 : 0, r.label === FOCUS + ' Leads' ? -(r.idx || 0) : (r.idx || 0)]);
  const top15 = sortBy(L3s.concat(L4s, L5s).filter(r => r.label === FOCUS || r.label === FOCUS + ' Leads'), r => [-(r.cnt[FOCUS] || 0), r.level]).slice(0, 15);
  const desc = r => { let d = `${r.level} ${r.year} ${r.model} ${r.trim}` + (cfgstr(r) ? ` [${cfgstr(r)}]` : ''); if (r.level === 'L4') d += ` ${r.ext4}/${r.int}`; if (r.level === 'L4a') d += ` ${r.ext4}`; if (r.level === 'L6') d += ` ${r.pkg} / ${r.ext4}`; return d; };
  const standouts = sortBy(L3s.concat(L4s).filter(r => (r.label === FOCUS || r.label === FOCUS + ' Leads') && (r.cnt[FOCUS] || 0) >= 3), r => [-(r.cnt[FOCUS] || 0)]).slice(0, 5);
  const otherTop = OTH.map(g => [g, sortBy(L3s.concat(L4s).filter(r => (r.label === 'Group Leads' && r.lead === g) || (r.label === 'Group' && (r.who === 'All' || r.who.split(', ').includes(g)))), r => [-(r.cnt[g] || 0)]).slice(0, 3)]);
  const nameCheck = sortBy([...namechk.map].map(([k, n]) => JSON.parse(k).concat([n])), x => [x[0], x[2], x[4]]);
  const snap = dates.length ? dates[dates.length - 1] : null;

  return { PKG, FOCUS, GROUPS, OTH, NG, TOT, OTOT, GDATE, dates, snap, filemeta, problems, V, L1, L3: L3s, L4a: L4as, L4: L4s, L5: L5s, L6: L6s, LVNAME, LVORD: LADDER.map(x => x[0]), WR, MR, rareAt, RARE_MAX, F4a, COMMON_ROWS, commonByTrim,
    WY, WC, MY, MC, YES_IX, review, reviewList, knownApplied, nknown, labelCounts, LORD, mm, top15, standouts, otherTop, desc, cfgstr, pkText,
    nameCheck, CFG, F3, F4, COLORFAM, useDrive, useEngine, useCab, useBed, L5G, yrnote, dupG: Object.fromEntries(dupG.map), longdate, ddmmyy,
    thresholds: { IDX_HI, IDX_LO, GAP, COMMON, BLANK, CD_MAX, MED_X, DATE_GAP } };
}

const api = { run, clean, toks, key, parseDate, groupOfName, STD, isPickupDefault };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CompareCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
