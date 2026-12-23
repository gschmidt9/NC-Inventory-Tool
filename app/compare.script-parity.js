/* CompareCore: browser port of compare.py (dealer inventory comparison, Domestic + Import).
   run(files, opts) -> everything the Dealer Comparison and 1 of 1 Finder tabs show.
   files: [{name, columns, rows}] (rows are {column: string});  opts: {brand:'domestic'|'import', matches:text, focus:'Walser',
   groupFor:(fileBase, name) => group or null}. */
(function (root) {
'use strict';
const IDX_HI = 1.5, IDX_LO = 0.67, GAP = 2, COMMON = 0.80, BLANK = 0.20, CD_MAX = 0.15, MED_X = 2, DATE_GAP = 3;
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
    r.Exterior = pyTitle(clean(r.Exterior));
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

function run(files, opts) {
  opts = opts || {};
  const PKG = String(opts.brand || 'domestic').toLowerCase().startsWith('dom');
  const FOCUS = opts.focus || 'Walser';
  const problems = [], prob = s => problems.push(s);
  const namechk = counter(), nk = a => JSON.stringify(a);

  // ---------- files ----------
  const sorted = files.slice().sort((a, b) => cmp(a.name, b.name));
  const raw = [], filemeta = [];
  for (const f of sorted) {
    const base = f.name.replace(/\.[^.]+$/, '');
    const colmap = {}; f.columns.forEach(c => colmap[c] = String(c).replace(/\s+/g, ' ').trim());
    let rows = f.rows.map(r => { const o = {}; for (const c of f.columns) o[colmap[c]] = r[c] == null ? '' : String(r[c]); return o; });
    const cols = new Set(Object.values(colmap));
    const isAudit = cols.has('Stock #') && cols.has('Series');
    let name = base.replace(/^New[ _]Car[ _]Price[ _]Audit[ _]?(V\d+)?[-_ ]*/i, '');
    const m = name.match(/(\d{4}-\d{2}-\d{2})/) || name.match(/(\d{2}-\d{2}-\d{2,4})\s*$/);
    const fdate = m ? parseDate(m[1]) : null;
    name = clean(name.replace(/[-_ ]*\d{4}-\d{2}-\d{2}.*$|\s*\d{2}-\d{2}-\d{2,4}\s*$|\s*\(\d+\)$/, '').split('_').join(' '));
    let dropped = 0;
    if (isAudit) [rows, dropped] = auditConvert(rows, name, fdate);
    else {
      const miss = STD.filter(c => !cols.has(c)), extra = [...cols].filter(c => !STD.includes(c) && c !== 'Online Price');
      if (miss.length) prob(`${base}: missing columns ${miss.join(', ')}`);
      if (extra.length) prob(`${base}: unexpected columns ${extra.slice(0, 4).join(', ')}`);
      rows.forEach(r => miss.forEach(c => r[c] = ''));
    }
    rows.forEach(r => { if (!('Online Price' in r)) r['Online Price'] = ''; });
    const store = rows.length && clean(rows[0].Dealership) ? clean(rows[0].Dealership) : name;
    let grp, firstword;
    const forced = opts.groupFor ? opts.groupFor(base, name, store, isAudit) : null;
    if (forced) { grp = forced; firstword = true; } else [grp, firstword] = groupOfName(name, opts.groupsOverride);
    const sc = counter(); rows.forEach(r => { const d = parseDate(r['Snapshot Date']); if (d) sc.add(d); });
    const sdate = sc.mostCommon() || fdate;
    rows.forEach(r => { r._file = base; r._store = store; r._grp = grp; r._audit = isAudit; r._date = sdate; });
    raw.push(rows);
    filemeta.push({ file: base, store, grp, date: sdate, total: rows.length, audit: isAudit, adrop: dropped, firstword, dups: 0 });
  }
  if (!raw.length) throw new Error('No dealer files to compare.');
  const found = new Set(filemeta.map(m => m.grp));
  if (!found.has(FOCUS)) throw new Error(`No ${FOCUS} file found (groups: ${[...found].sort(cmp).join(', ')})`);

  // ---------- Walser audit + website merge ----------
  const FROMWEB = ['Trim', 'Engine', 'Drivetrain', 'Cab Style', 'Bed Length', 'Exterior', 'Interior', 'Category', 'Packages', 'Package Groups'];
  const webs = raw.filter(d => d.length && d[0]._grp === FOCUS && !d[0]._audit), used = new Set();
  for (const d of raw) {
    if (!(d.length && d[0]._grp === FOCUS && d[0]._audit)) continue;
    const av = new Set(d.map(r => String(r.VIN).toUpperCase()));
    const ov = w => { const s = new Set(w.map(r => String(r.VIN).toUpperCase())); let n = 0; for (const v of av) if (s.has(v)) n++; return n; };
    const best = maxBy(webs, w => [ov(w)]);
    if (!best || ov(best) < 0.3 * Math.max(1, av.size)) continue;
    const wi = new Map(); const seenV = new Set();
    for (const r of best) { if (seenV.has(r.VIN)) continue; seenV.add(r.VIN); wi.set(String(r.VIN).toUpperCase(), r); }
    let miss = 0;
    for (const r of d) { const w = wi.get(String(r.VIN).toUpperCase()); if (w) FROMWEB.forEach(c => r[c] = w[c] == null ? '' : w[c]); else miss++; }
    const nweb = best.filter(r => !av.has(String(r.VIN).toUpperCase())).length;
    prob(`${d[0]._store}: audit + website merged; ${miss} audit vehicles not on website, ${nweb} website vehicles not in audit (excluded)`);
    used.add(best);
  }
  const raw2 = raw.filter(d => !used.has(d));
  for (const m of filemeta) if (m.audit && m.adrop) prob(`${m.store}: audit converted; ${m.adrop} vehicles without Online Price dropped`);

  // ---------- combine, dedupe, model year ----------
  let V = [].concat(...raw2).map(r => { const o = Object.assign({}, r); for (const c of STD.concat(['Online Price'])) o[c] = clean(o[c]); o.VIN = o.VIN.toUpperCase(); return o; });
  const seenGV = new Set(); V.forEach(r => { r._dup = false; if (r.VIN) { const k = r._grp + '\u0001' + r.VIN; if (seenGV.has(k)) r._dup = true; else seenGV.add(k); } });
  const gv = new Map(); V.forEach(r => { if (!r.VIN) return; const k = r._grp + '\u0001' + r.VIN; if (!gv.has(k)) gv.set(k, []); gv.get(k).push(r); });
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
  const vg = new Map(); V.forEach(r => { if (r.VIN) { if (!vg.has(r.VIN)) vg.set(r.VIN, new Set()); vg.get(r.VIN).add(r._grp); } });
  const cross = [...vg.keys()].filter(v => vg.get(v).size > 1).sort(cmp);
  if (cross.length) prob(`${cross.length} VIN(s) listed by two groups (e.g. ${cross[0]}: ${[...vg.get(cross[0])].sort(cmp).join(' & ')})`);
  const nost = V.filter(r => r.Stock === '');
  if (nost.length) { nost.forEach(r => r.Stock = 'VIN-' + r.VIN.slice(-8)); const c = counter(); nost.forEach(r => c.add(r._grp));
    prob(`${nost.length} vehicles had no stock # (shown as VIN-last 8): ` + [...c.map.keys()].sort(cmp).map(g => `${g} ${c.get(g)}`).join(', ')); }
  const yrnote = {}; V.forEach(r => { if (!yrnote[r._grp]) yrnote[r._grp] = [0, 0]; });
  V.forEach(r => {
    const m = String(r['Model Year']).match(/\d+/); let y = m ? parseInt(m[0], 10) : null; if (y != null && y < 100) y += 2000;
    const vy = r.VIN.length >= 10 ? (VINYR[r.VIN[9]] || null) : null;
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
  if (dates.length && (Date.parse(dates[dates.length - 1]) - Date.parse(dates[0])) / 864e5 > DATE_GAP) prob(`Snapshot dates span ${dates[0]} to ${dates[dates.length - 1]} (more than ${DATE_GAP} days)`);

  // ---------- sanity checks ----------
  const med = median(GROUPS.map(g => TOT[g]));
  GROUPS.forEach(g => { if (TOT[g] > MED_X * med) prob(`${g}: total ${TOT[g]} is more than ${MED_X}x the median (${pyG(med)})`); });
  const chk = ['Stock', 'Trim', 'Drivetrain', 'Engine', 'Exterior', 'Interior', 'Days in Stock'].concat(PKG ? ['Packages'] : []);
  const allblank = chk.concat(['Cab Style', 'Bed Length']).filter(c => V.every(r => r[c] === ''));
  const bl = (rs, c) => rs.length ? rs.filter(r => r[c] === '').length / rs.length : NaN;
  GROUPS.forEach(g => {
    const s = V.filter(r => r._grp === g);
    const hi = chk.filter(c => !allblank.includes(c) && bl(s, c) > BLANK);
    const tr = s.filter(r => r.Category.toLowerCase() === 'truck');
    if (tr.length) ['Cab Style', 'Bed Length'].forEach(c => { if (!allblank.includes(c) && bl(tr, c) > BLANK) hi.push(c); });
    if (hi.length) prob(`${g}: blank >${pct0(BLANK)}: ${hi.join(', ')}`);
    const cd = s.length ? s.filter(r => ['courtesy', 'demo'].includes(r['Inventory Type'].toLowerCase())).length / s.length : NaN;
    if (cd > CD_MAX) prob(`${g}: Courtesy + Demo = ${pct0(cd)} of vehicles`);
  });
  if (allblank.length) prob('Blank for every vehicle: ' + allblank.join(', '));

  // ---------- name standardization ----------
  V.forEach(r => { r.model = r.Model; r.drive = r.Drivetrain; r.engine = r.Engine; r.cab = r['Cab Style']; r.bed = r['Bed Length']; r.ext = r.Exterior; r.int = r.Interior; });
  const TRIMSTRIP = /\b(?:crew cab|quad cab|double cab|king cab|regular cab|sedan|hatchback|coupe|convertible|suv|wagon|van|2d|4d|4dr|2dr|2-door|4-door|fwd|awd|4wd|4x4|2wd|rwd)\b/gi;
  function trimclean(t, model) {
    let s = t.replace(TRIMSTRIP, ' ');
    s = s.replace(/\b(?:19|20)\d\d\b/g, ' ');
    s = s.replace(/(?<![\w.])\d\.\d\s?L?(?![\w.])/g, ' ');
    if (model) s = s.replace(new RegExp('(?<!\\w)' + reEsc(model) + '(?!\\w)', 'gi'), ' ');
    s = s.replace(/\s+/g, ' ').replace(/^[\s\-/,]+|[\s\-/,]+$/g, '');
    return s || t;
  }
  const tc = counter();
  V.forEach(r => { const n = trimclean(r.Trim, r.Model); if (n !== r.Trim) tc.add(nk([r.Trim, n, r.Model])); r.trim = n; });
  for (const [k, c] of tc.map) { const [o, n, mo] = JSON.parse(k); namechk.add(nk(['Trim cleanup', '', 'Trim', mo, o, n]), c); }

  function standardize(col, field, label) {
    const by = new Map();
    V.forEach(r => { const v = r[col]; if (!v) return; const k = key(v, field); if (!by.has(k)) by.set(k, counter()); by.get(k).add(v); });
    const canon = new Map();
    for (const cnt of by.values()) {
      const vals = [...cnt.map.keys()];
      const best = maxBy(vals, v => [cnt.get(v), v.split(/\s+/).filter(Boolean).filter(w => isUpper(w[0])).length, -v.length]);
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
    const allp = counter(), pl = [], tl = [];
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
      pl.push(keep); tl.push(skip); keep.forEach(p => allp.add(p));
    });
    const by = new Map(); for (const [p, c] of allp.map) { const k = key(p, 'pkg'); if (!by.has(k)) by.set(k, counter()); by.get(k).add(p, c); }
    const pc = new Map();
    for (const cnt of by.values()) { const vals = [...cnt.map.keys()]; const best = maxBy(vals, v => [cnt.get(v), -v.length]);
      for (const v of vals) { pc.set(v, best); if (v !== best) namechk.add(nk(['Case/spacing/punctuation', '', 'Package', '', v, best]), cnt.get(v)); } }
    V.forEach((r, i) => { r.pk = [...new Set(pl[i].map(p => pc.get(p)))]; r.pk_teg = tl[i].map(p => pc.get(p)); });
  }

  // known name matches
  const FIELDMAP = { model: 'model', trim: 'trim', engine: 'engine', drivetrain: 'drive', exterior: 'ext', interior: 'int', 'cab style': 'cab', 'bed length': 'bed', package: 'pk' };
  let nknown = 0; const knownApplied = [];
  for (const line of String(opts.matches || '').split(/\r?\n/)) {
    const m = line.match(/^\s*-?\s*(?:(.+?)\s+)?(Model|Trim|Engine|Drivetrain|Exterior|Interior|Cab Style|Bed Length|Package)\s*:\s*"(.+?)"\s*=\s*"(.+?)"/i);
    if (!m || line.trim().replace(/^[- ]+/, '').startsWith('[')) continue;
    const scope = m[1], fld = FIELDMAP[m[2].toLowerCase()], a = clean(m[3]), b = clean(m[4]);
    const inScope = r => scope && fld !== 'model' ? r.model.toLowerCase() === scope.toLowerCase() : true;
    let n;
    if (fld === 'pk') { V.forEach(r => { if (inScope(r)) r.pk = [...new Set(r.pk.map(p => p.toLowerCase() === a.toLowerCase() ? b : p))]; }); n = 1; }
    else { n = 0; V.forEach(r => { if (inScope(r) && r[fld].toLowerCase() === a.toLowerCase()) { r[fld] = b; n++; } }); }
    namechk.add(nk(['Known match', '', pyTitle(m[2]), scope || '', a, b]), n); nknown++;
    knownApplied.push({ field: pyTitle(m[2]), scope: scope || '', from: a, to: b, vehicles: n });
  }

  // near-matches
  const NOISE = { trim: new Set(['s']), engine: new Set(['gas', 'gasoline', 'engine', 'cyl', 'cylinder']), ext: new Set([...FINISH, 'paint', 'color', 'exterior']), int: new Set([...MATERIAL, ...FINISH]) };
  const REAL = { trim: new Set(['plus', 'premium', 'reserve', 'x', 'sport', 'limited', 'max', 'turbo', 'hybrid', 'electric', 'diesel', 'select', 'preferred',
      'carbon', 'signature', 'platinum', 'pro', 'off', 'road', 'touring', 'premier', 'high', 'country', 'trail', 'boss', 'bison', 'edition',
      'night', 'launch', 'black', 'custom', 'elevation', 'denali', 'ultimate', 'at4', 'z71', 'zr2', 'rs', 'ss', 'activ', 'redline', 'midnight',
      'aire', 'meridian', 'grand', 'luxury', 'value', 'base', 'range', 'extended', 'standard', 'long', 'e', 'xe']),
    engine: new Set(['turbo', 'hybrid', 'plug', 'in', 'electric', 'diesel', 'supercharged', 'twin', 'mild', 'phev', 'ev', 'flex', 'e85', 'high', 'output']), ext: new Set(), int: new Set() };
  const isNoiseTok = (t, f) => NOISE[f].has(t) || (f === 'engine' && /^(?:\d\.\dl?|[ivhwb]\d{1,2}|v\d{1,2})$/.test(t));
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
          const extra = [...tb].filter(t => !ta.has(t));
          let share = false; for (const f of fuse.get(a)) if (fuse.get(b).has(f)) { share = true; break; }
          if (share) continue;
          if (extra.every(t => isNoiseTok(t, fld))) {
            const [src, dst] = cnt.get(a) < cnt.get(b) ? [a, b] : [b, a];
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
  const reviewList = mrev.map(([a, b]) => ({ field: 'Model', model: '', year: '', a, b, ga: [...muse.get(a)].sort(cmp), gb: [...muse.get(b)].sort(cmp) })).concat(reviewItems);

  // ---------- fields used ----------
  V.forEach(r => r.truck = r.Category.toLowerCase() === 'truck');
  let useDrive = true, useEngine = true;
  const gblank = (g, c, extra) => { const s = V.filter(r => r._grp === g && (!extra || extra(r))); return s.length ? s.filter(r => r[c] === '').length / s.length : NaN; };
  GROUPS.forEach(g => { if (gblank(g, 'drive') > 0.5) useDrive = false; if (gblank(g, 'engine') > 0.5) useEngine = false; });
  if (!useDrive) prob('Drivetrain blank for >50% at ' + GROUPS.filter(g => gblank(g, 'drive') > .5).join(', ') + '; ignored for all groups');
  if (!useEngine) prob('Engine blank for >50% at ' + GROUPS.filter(g => gblank(g, 'engine') > .5).join(', ') + '; ignored for all groups');
  let useCab = true, useBed = true;
  for (const [c, lab] of [['cab', 'Cab Style'], ['bed', 'Bed Length']]) {
    const bad = GROUPS.filter(g => gblank(g, c, r => r.truck) > 0.5), allB = V.every(r => r[c] === '');
    if (allB || bad.length) { if (c === 'cab') useCab = false; else useBed = false; if (!allB) prob(`${lab} missing on trucks at ${bad.join(', ')}; ignored for all groups`); }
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
  if (COLORFAM) prob('Generic exterior colors in ' + famfiles.join(', ') + '; L4 matched on color family for all groups');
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
    if (exg.length) prob('No packages for half their vehicles (left out of L5): ' + exg.join(', '));
    if (!L5G.includes(FOCUS)) prob(`${FOCUS} has too few packages; L5 covers other groups only`);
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
    const grps = level === 'L5' ? L5G : GROUPS;
    return it.map(([k, ix]) => {
      const s = ix.map(i => V[i]), cnt = {}; s.forEach(r => cnt[r._grp] = (cnt[r._grp] || 0) + 1);
      const [label, idx] = makeLabel(cnt, grps, level === 'L5');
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
    prob(`${V.length - VT.length} vehicles with blank Trim left out of L3-L5: ` + [...c.map.keys()].sort(cmp).map(g => `${g} ${c.get(g)}`).join(', ')); }
  const L3 = build('L3', F3, groupRows(VT, F3));
  const L4 = build('L4', F4, groupRows(VT.filter(r => r.ext4 !== ''), F4));
  let L5 = []; const COMMON_ROWS = [], commonByTrim = new Map();
  if (PKG && L5G.length) {
    const S5 = VT.filter(r => L5G.includes(r._grp)), prow = [];
    for (const [k, ix] of groupRows(S5, F3)) {
      const sub = ix.map(i => V[i]), tcnt = {}; sub.forEach(r => tcnt[r._grp] = (tcnt[r._grp] || 0) + 1);
      const pidx = new Map(); sub.forEach(r => r.pk.forEach(p => { if (!pidx.has(p)) pidx.set(p, []); pidx.get(p).push(r._i); }));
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
  }

  // ---------- 1 of 1 verification ----------
  const CMP = ['drive', 'engine', 'trim', 'ext4', 'int'];
  const LVLF = { L3: CFG.concat(['trim']), L4: CFG.concat(['trim', 'ext4', 'int']), L5: CFG.concat(['trim']) };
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
  const bymy = new Map(); VT.forEach(r => { const k = JSON.stringify([r.model, r.year]); if (!bymy.has(k)) bymy.set(k, []); bymy.get(k).push(r._i); });
  function verify(rows, level) {
    for (const r of rows) {
      if (r.mc !== 1) continue;
      const i = r.ix[0], v = V[i], lf = LVLF[level], pk = r.pkg;
      let cands = (bymy.get(JSON.stringify([v.model, v.year])) || []).filter(j => V[j]._grp !== v._grp && (level !== 'L5' || L5G.includes(V[j]._grp)));
      if (level === 'L4') cands = cands.filter(j => V[j].ext4);
      if (!cands.length) { r.one = 'Yes'; r.close = `No other ${v.year} ${v.model} in market`; }
      else {
        const j = maxBy(cands, j => { const c = V[j]; return [lf.filter(f => c[f] === v[f]).length + (level === 'L5' && c.pk.includes(pk) ? 1 : 0), CMP.filter(f => c[f] === v[f]).length]; });
        const c = V[j], diffs = lf.filter(f => v[f] !== c[f]).map(f => [f, v[f], c[f]]);
        if (level === 'L5' && !c.pk.includes(pk)) diffs.push(['pkg', pk, 'no ' + pk]);
        const real = diffs.some(([f, a, b]) => f === 'pkg' || !namingOnly(a, b, f));
        r.one = real || !diffs.length ? 'Yes' : 'Check';
        r.close = diffs.length ? `${c._grp} ${c.Stock}: ` + diffs.map(([f, a, b]) => `${NAMEL[f]} '${a}' vs '${b}'`).join('; ') : `${c._grp} ${c.Stock}: same values`;
      }
      if (v._grp !== FOCUS) r.ostk = `${v._grp}: ${v.Stock}`;
    }
  }
  verify(L3, 'L3'); verify(L4, 'L4'); verify(L5, 'L5');
  const vone = new Map();
  for (const [lv, rows] of [['L3', L3], ['L4', L4], ['L5', L5]]) for (const r of rows) if (r.one) {
    const i = r.ix[0]; if (!vone.has(i)) vone.set(i, {}); const d = vone.get(i); if (!(r.one in d)) d[r.one] = [lv, r]; }
  const LO = { L3: 0, L4: 1, L5: 2 };
  function oneList(filter) {
    const yes = [], chk = [];
    for (const [i, d] of vone) { if (!filter(V[i]._grp)) continue; if (d.Yes) yes.push([i, ...d.Yes]); else chk.push([i, ...d.Check]); }
    const srt = L => sortBy(L, t => { const v = V[t[0]]; return [v._grp !== FOCUS ? v._grp : '', LO[t[1]], v.model, -v.year, v.trim]; });
    return [srt(yes), srt(chk)];
  }
  const [WY, WC] = oneList(g => g === FOCUS), [MY, MC] = oneList(g => g !== FOCUS);
  const YES_IX = new Set(WY.map(t => t[0]));

  // ---------- sorting ----------
  const LORD = [FOCUS, FOCUS + ' Leads', 'Shared', 'All Dealers', 'Group Leads', 'Group'];
  const sk = r => { const wv = (r.cnt[FOCUS] || 0) > 0 && r.one; const tier = wv && r.one === 'Yes' ? 0 : wv ? 1 : r.one ? 2 : 3; return [tier, LORD.indexOf(r.label), -(r.cnt[FOCUS] || 0), -r.mc]; };
  const L3s = sortBy(L3, sk), L4s = sortBy(L4, sk), L5s = sortBy(L5, sk);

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
  const labelCounts = {}; [['L3', L3s], ['L4', L4s]].concat(PKG ? [['L5', L5s]] : []).forEach(([lv, rows]) => { const c = {}; LORD.forEach(l => c[l] = 0); rows.forEach(r => c[r.label]++); labelCounts[lv] = c; });
  const mm = sortBy(L1.filter(r => r.label === FOCUS + ' Leads' || r.label === 'Group Leads'), r => [r.label !== FOCUS + ' Leads' ? 1 : 0, r.label === FOCUS + ' Leads' ? -(r.idx || 0) : (r.idx || 0)]);
  const top15 = sortBy(L3s.concat(L4s, L5s).filter(r => r.label === FOCUS || r.label === FOCUS + ' Leads'), r => [-(r.cnt[FOCUS] || 0), r.level]).slice(0, 15);
  const desc = r => { let d = `${r.level} ${r.year} ${r.model} ${r.trim}` + (cfgstr(r) ? ` [${cfgstr(r)}]` : ''); if (r.level === 'L4') d += ` ${r.ext4}/${r.int}`; return d; };
  const standouts = sortBy(L3s.concat(L4s).filter(r => (r.label === FOCUS || r.label === FOCUS + ' Leads') && (r.cnt[FOCUS] || 0) >= 3), r => [-(r.cnt[FOCUS] || 0)]).slice(0, 5);
  const otherTop = OTH.map(g => [g, sortBy(L3s.concat(L4s).filter(r => (r.label === 'Group Leads' && r.lead === g) || (r.label === 'Group' && (r.who === 'All' || r.who.split(', ').includes(g)))), r => [-(r.cnt[g] || 0)]).slice(0, 3)]);
  const nameCheck = sortBy([...namechk.map].map(([k, n]) => JSON.parse(k).concat([n])), x => [x[0], x[2], x[4]]);
  const snap = dates.length ? dates[dates.length - 1] : null;

  return { PKG, FOCUS, GROUPS, OTH, NG, TOT, OTOT, GDATE, dates, snap, filemeta, problems, V, L1, L3: L3s, L4: L4s, L5: L5s, COMMON_ROWS, commonByTrim,
    WY, WC, MY, MC, YES_IX, review, reviewList, knownApplied, nknown, labelCounts, LORD, mm, top15, standouts, otherTop, desc, cfgstr, pkText,
    nameCheck, CFG, F3, F4, COLORFAM, useDrive, useEngine, useCab, useBed, L5G, yrnote, dupG: Object.fromEntries(dupG.map), longdate, ddmmyy,
    thresholds: { IDX_HI, IDX_LO, GAP, COMMON, BLANK, CD_MAX, MED_X, DATE_GAP } };
}

const api = { run, clean, toks, key, parseDate, groupOfName, STD };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CompareCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
