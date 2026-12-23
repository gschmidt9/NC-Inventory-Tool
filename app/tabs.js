// ---- Dealer Comparison + 1 of 1 Finder ----
const DOMESTIC = new Set(['Buick GMC', 'Chevrolet', 'CJDR', 'Ford']);
let COMP = null, COMP_ERR = '', CMP_BRAND = null, cmpT = null, cmpTab = 'summary', fTab = null, cmpShow = {}, lastSig = '';
function cmpInputs() {
  const pulls = PULLS.filter(p => p.parsed);
  const brands = [...new Set(pulls.map(p => (p.info = p.info || pullInfo(p)).auto.brand).filter(Boolean))];
  const auto = brands.length && brands.every(b => DOMESTIC.has(b)) ? 'domestic' : brands.length ? 'import' : 'domestic';
  const brand = CMP_BRAND || auto;
  // vAuto reports count as Walser files for import brands (the Walser audit decides which Walser vehicles count)
  const audits = brand === 'import' ? FILES.filter(f => f.parsed && f.parsed.kind === 'table' && f.parsed.columns.map(c => String(c).replace(/\s+/g, ' ').trim()).includes('Stock #') && f.parsed.columns.map(c => String(c).replace(/\s+/g, ' ').trim()).includes('Series')) : [];
  return { pulls, brands, auto, brand, audits };
}
function runCompare() {
  const { pulls, brands, auto, brand, audits } = cmpInputs();
  document.querySelectorAll('[data-brand]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.brand === brand)));
  COMP = null; COMP_ERR = '';
  if (!pulls.length) { renderCompare(); renderFinder(); run(); return; }
  const byBase = {}; pulls.forEach(p => byBase[p.name.replace(/\.[^.]+$/, '')] = p);
  try {
    COMP = CompareCore.run(pulls.map(p => p.parsed).concat(audits.map(a => a.parsed)), {
      brand, matches: S.matches || '', focus: 'Walser',
      groupFor: (base, name, store, isAudit) => isAudit ? 'Walser' : byBase[base] ? groupOf(byBase[base].info) : null });
    COMP.brandAuto = auto; COMP.brands = brands; COMP.audits = audits.map(a => a.name);
  } catch (e) { COMP_ERR = e.message; }
  renderCompare(); renderFinder(); run();
}
function compareSoon() { clearTimeout(cmpT); cmpT = setTimeout(runCompare, 250); }
document.querySelectorAll('[data-brand]').forEach(b => b.onclick = () => { CMP_BRAND = b.dataset.brand; runCompare(); });

const labCls = l => ({ 'Walser': 'Walser', 'Walser Leads': 'WL', 'Shared': 'Shared', 'All Dealers': 'All', 'Group Leads': 'GL', 'Group': 'Group' })[l] || 'Group';
const lab = l => `<span class="lab ${labCls(l)}">${esc(l)}</span>`;
const num = n => n == null || isNaN(n) ? '' : Math.round(n).toLocaleString();
function dateTxt(d) { return d ? (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)) + '/' + d.slice(0, 4) : '—'; }

function renderCompare() {
  const out = $('#cmpout');
  if (!PULLS.some(p => p.parsed)) { out.innerHTML = '<p class="empty">Add the dealer pull files on the Dealer Data Upload tab first. The comparison runs on its own once they are in.</p>'; return; }
  if (COMP_ERR) { out.innerHTML = `<div class="msg warn" style="margin-top:16px">${esc(COMP_ERR)}. Check the groups on the Dealer Data Upload tab: at least one file needs the Walser group.</div>`; return; }
  const R = COMP, F = R.FOCUS, lvls = ['L3', 'L4'].concat(R.PKG ? ['L5'] : []), LN = { L3: 'L3 Trim', L4: 'L4 Color', L5: 'L5 Packages' };
  const wc = {}; lvls.forEach(l => wc[l] = R.WY.filter(t => t[1] === l).length);
  const mix = R.brands.length > 1 ? `<div class="msg warn" style="margin-top:16px">Pulls from more than one brand are loaded (${esc(R.brands.join(', '))}). Compare one brand at a time for results you can trust.</div>` : '';
  const brandNote = CMP_BRAND && CMP_BRAND !== R.brandAuto ? ` (set by you; your files look ${R.brandAuto})` : ' (from your files)';
  const groupsT = `<table><thead><tr><th>Group</th><th class="r">Vehicles</th><th>Snapshot</th><th class="r">Duplicates removed</th><th>Model year</th></tr></thead><tbody>${R.GROUPS.map(g => {
    const yn = R.yrnote[g] || [0, 0]; return `<tr><td>${g === F ? '<b>' + esc(g) + '</b>' : esc(g)}</td><td class="r">${R.TOT[g]}</td><td>${dateTxt(R.GDATE[g])}</td><td class="r">${R.dupG[g] || 0}</td><td>${yn[0] || yn[1] ? `${yn[0]} fixed from VIN, ${yn[1]} excluded` : ''}</td></tr>`; }).join('')}</tbody></table>`;
  const otherOnes = R.OTH.map(g => { const y = R.MY.filter(t => R.V[t[0]]._grp === g).length, c = R.MC.filter(t => R.V[t[0]]._grp === g).length; return `<li>${esc(g)}: <b>${y}</b>${c ? ` (+${c} to check)` : ''}</li>`; }).join('');
  const labT = `<table><thead><tr><th>Label</th>${lvls.map(l => `<th class="r">${LN[l]}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>${R.LORD.map(lb => {
    const v = lvls.map(l => R.labelCounts[l][lb]); return `<tr><td>${lab(lb)}</td>${v.map(x => `<td class="r">${x}</td>`).join('')}<td class="r"><b>${v.reduce((a, b) => a + b, 0)}</b></td></tr>`; }).join('')}
    <tr><td><b>Total</b></td>${lvls.map(l => `<td class="r"><b>${Object.values(R.labelCounts[l]).reduce((a, b) => a + b, 0)}</b></td>`).join('')}<td></td></tr></tbody></table>`;
  const mmT = R.mm.length ? `<table><thead><tr><th>Model</th><th>Year</th><th class="r">${F}</th><th class="r">Others</th><th class="r">Index</th><th>Label</th><th>Leading group</th></tr></thead><tbody>${R.mm.map(r => {
    const oc = R.OTH.reduce((s, g) => s + (r.cnt[g] || 0), 0); return `<tr><td>${esc(r.model)}</td><td>${r.year}</td><td class="r">${r.cnt[F] || 0}</td><td class="r">${oc}</td><td class="r">${r.idx != null ? r.idx.toFixed(2) : ''}</td><td>${lab(r.label)}</td><td>${esc(r.lead)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="saved">No model where one side clearly leads.</p>';
  const itemTxt = r => { let s = `${r.year} ${r.model} ${r.trim}` + (R.cfgstr(r) ? ` (${R.cfgstr(r)})` : ''); if (r.level === 'L4') s += ` - ${r.ext4} / ${r.int}`; if (r.level === 'L5') s += ` - ${r.pkg}`; return s; };
  const topT = `<table><thead><tr><th>Level</th><th>Label</th><th>Item</th><th class="r">${F}</th><th class="r">Others</th><th class="r">${F} avg days</th><th class="r">Others' avg days</th></tr></thead><tbody>${R.top15.map(r =>
    `<tr><td>${r.level}</td><td>${lab(r.label)}</td><td class="w">${esc(itemTxt(r))}</td><td class="r">${r.cnt[F] || 0}</td><td class="r">${R.OTH.reduce((s, g) => s + (r.cnt[g] || 0), 0)}</td><td class="r">${num(r.wdays)}</td><td class="r">${num(r.odays)}</td></tr>`).join('') || '<tr><td colspan="7">(none)</td></tr>'}</tbody></table>`;
  const otherTop = R.otherTop.map(([g, rows]) => `<li><b>${esc(g)}</b>: ${rows.length ? rows.map(r => `${esc(R.desc(r))} (${r.cnt[g] || 0} vs ${F} ${r.cnt[F] || 0}, ${esc(r.label)})`).join(' · ') : 'nothing stands out'}</li>`).join('');

  // name matches
  const dismissed = new Set(S.notsame || []);
  const pending = R.reviewList.filter(x => !dismissed.has(rvKey(x)));
  const rv = pending.map((x, i) => `<div class="rv"><div><b>${esc(x.field)}</b>${x.model ? ` <span class="saved">${esc(x.year + ' ' + x.model)}</span>` : ''}<br>'${esc(x.a)}' <span class="saved">(${esc(x.ga.join(', '))})</span> vs '${esc(x.b)}' <span class="saved">(${esc(x.gb.join(', '))})</span></div>
    <div class="btns"><button data-rv="${i}" data-to="b" title="Treat as the same, named '${esc(x.b)}'">Same: '${esc(x.b)}'</button><button data-rv="${i}" data-to="a" title="Treat as the same, named '${esc(x.a)}'">Same: '${esc(x.a)}'</button><button data-rv="${i}" data-to="no">Not the same</button></div></div>`).join('');
  const applied = R.knownApplied.length ? `<p class="saved" style="margin:8px 0 0">${R.knownApplied.length} known match${R.knownApplied.length === 1 ? '' : 'es'} applied: ${esc(R.knownApplied.map(k => `${k.scope ? k.scope + ' ' : ''}${k.field} '${k.from}' → '${k.to}' (${k.field === 'Package' ? 'packages' : k.vehicles + ' vehicles'})`).join('; '))}</p>` : '';

  // detail tabs
  const tabs = [['summary', 'Summary'], ['L3', 'L3 Trim', R.L3.length], ['L4', 'L4 Color', R.L4.length]].concat(R.PKG ? [['L5', 'L5 Packages', R.L5.length], ['common', 'Common Packages', R.COMMON_ROWS.length]] : [], [['names', 'Name Check', R.nameCheck.length], ['rules', 'Rules']]);
  if (!tabs.some(t => t[0] === cmpTab)) cmpTab = 'summary';
  out.innerHTML = mix + `
  <div class="cards">
    <div class="box"><h3>${esc(F)} 1 of 1s</h3><div class="kpis">${lvls.map(l => `<div><b class="big">${wc[l]}</b><span>${LN[l]}</span></div>`).join('')}<div><b class="big" style="color:#ffb46b">${R.WC.length}</b><span>to check</span></div></div>
      <p class="saved" style="margin:12px 0 0">${esc(R.GROUPS.length)} groups compared · brand type ${esc(R.PKG ? 'Domestic' : 'Import')}${esc(brandNote)}${R.audits.length ? ' · vAuto: ' + esc(R.audits.join(', ')) : ''}</p></div>
    <div class="box"><h3>Other groups' 1 of 1s</h3><ul>${otherOnes || '<li>No other groups</li>'}</ul></div>
    <div class="box" style="grid-column:1/-1"><h3>Groups</h3><div class="scroll">${groupsT}</div></div>
  </div>
  <div class="cards">
    <div class="box"><h3>Similar names to review (${pending.length})</h3>
      <p class="saved" style="margin:0 0 6px">Pairs the script could not settle. Mark a pair the same and it joins your Known Name Matches below; the comparison and the 1 of 1s update right away.</p>
      ${rv || '<p>Nothing left to review.</p>'}${dismissed.size ? `<p class="saved"><button id="undis" style="min-height:32px;font-size:13px">Show ${dismissed.size} pair${dismissed.size === 1 ? '' : 's'} marked not the same</button></p>` : ''}</div>
    <div class="box"><h3>Known Name Matches</h3>
      <p class="saved" style="margin:0 0 6px">One per line, applied before matching: <code>- Model: "Corvette" = "Corvette Stingray"</code> or with a model first: <code>- Acadia Trim: "AT4 X" = "AT4X"</code>. Saved to your account.</p>
      <textarea id="matches" spellcheck="false">${esc(S.matches || '')}</textarea>${applied}</div>
  </div>
  <div class="cards"><div class="box"><h3>Data problems</h3><ul>${R.problems.map(p => `<li>${esc(p)}</li>`).join('') || '<li>none</li>'}</ul></div></div>
  <div class="subtabs" role="tablist">${tabs.map(([id, n, c]) => `<button role="tab" aria-selected="${id === cmpTab}" data-ct="${id}">${esc(n)}${c != null ? `<small>${c}</small>` : ''}</button>`).join('')}</div>
  <div class="pane" id="cpane"></div>`;
  renderPane({ labT, mmT, topT, otherTop });
}
function rvKey(x) { return [x.field, x.model, x.year, x.a, x.b].join('\u0001'); }

function levelTable(rows, level, R) {
  const F = R.FOCUS, flds = level === 'L4' ? R.F4 : level === 'L5' ? R.F3.concat(['pkg']) : R.F3;
  const HDR = { model: 'Model', year: 'Year', drive: 'Drivetrain', engine: 'Engine', cab: 'Cab', bed: 'Bed', trim: 'Trim', ext4: 'Exterior', int: 'Interior', pkg: 'Package' };
  const grps = level === 'L5' ? R.L5G : R.GROUPS;
  const st = cmpShow[level] || { label: '', q: '', n: 200 }; cmpShow[level] = st;
  const q = st.q.trim().toLowerCase();
  const list = rows.filter(r => (!st.label || r.label === st.label) && (!q || flds.map(f => r[f]).concat([r.wstk, r.who]).join(' ').toLowerCase().includes(q)));
  const head = `<tr>${flds.map(f => `<th>${HDR[f]}</th>`).join('')}${grps.map(g => `<th class="r">${esc(g)}</th>`).join('')}<th>Label</th><th>Who has it</th><th>1 of 1</th><th>Closest match</th><th>${esc(F)} stock #s</th><th>Other stock #s</th></tr>`;
  const body = list.slice(0, st.n).map(r => `<tr>${flds.map(f => `<td>${esc(r[f])}</td>`).join('')}${grps.map(g => `<td class="r">${r.cnt[g] || ''}</td>`).join('')}<td>${lab(r.label)}</td><td>${esc(r.who)}</td><td>${r.one === 'Check' ? '<b style="color:#ffb46b">Check</b>' : esc(r.one)}</td><td class="w">${esc(r.close)}</td><td class="w">${esc(r.wstk)}</td><td>${esc(r.ostk)}</td></tr>`).join('');
  return `<div class="tools"><select data-lf="${level}" aria-label="Label"><option value="">All labels</option>${R.LORD.map(l => `<option${st.label === l ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <input type="search" data-q="${level}" value="${esc(st.q)}" placeholder="Search model, trim, color, stock #" aria-label="Search"><span class="saved">${list.length.toLocaleString()} rows${list.length > st.n ? `, showing ${st.n}` : ''}</span>
    ${list.length > st.n ? `<button data-more="${level}" style="min-height:36px">Show all</button>` : ''}</div>
    <div class="dt"><table><thead>${head}</thead><tbody>${body || `<tr><td colspan="${flds.length + grps.length + 6}">(none)</td></tr>`}</tbody></table></div>`;
}
function renderPane(parts) {
  const R = COMP, p = $('#cpane'); if (!p || !R) return;
  parts = parts || renderPane.parts; renderPane.parts = parts;
  document.querySelectorAll('[data-ct]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.ct === cmpTab)));
  if (cmpTab === 'summary') p.innerHTML = `<div class="cards" style="margin-top:0"><div class="box"><h3>Labels</h3><div class="scroll">${parts.labT}</div>
      <p class="saved">"Group" = only other groups have it; "Group Leads" = another group leads.</p></div>
    <div class="box"><h3>Model Mix</h3><div class="scroll">${parts.mmT}</div></div></div>
    <div class="cards"><div class="box" style="grid-column:1/-1"><h3>Top 15 ${esc(R.FOCUS)} + ${esc(R.FOCUS)} Leads</h3><div class="scroll">${parts.topT}</div></div>
    <div class="box" style="grid-column:1/-1"><h3>Top 3 for each other group</h3><ul>${parts.otherTop}</ul></div></div>`;
  else if (cmpTab === 'L3' || cmpTab === 'L4' || cmpTab === 'L5') p.innerHTML = levelTable(R[cmpTab], cmpTab, R);
  else if (cmpTab === 'common') p.innerHTML = `<p class="saved" style="margin-top:0">Packages on ${Math.round(R.thresholds.COMMON * 100)}%+ of a trim at every group that has the trim. Left out of L5 and the printed package lists.</p><div class="dt"><table><thead><tr><th>Model</th><th>Year</th><th>Trim</th><th>Package</th><th class="r">Groups with trim</th></tr></thead><tbody>${
    R.COMMON_ROWS.slice().sort((a, b) => a.model < b.model ? -1 : a.model > b.model ? 1 : b.year - a.year || (a.trim < b.trim ? -1 : a.trim > b.trim ? 1 : a.pkg < b.pkg ? -1 : 1)).map(c => `<tr><td>${esc(c.model)}</td><td>${c.year}</td><td>${esc(c.trim)}</td><td>${esc(c.pkg)}</td><td class="r">${c.dwt}</td></tr>`).join('') || '<tr><td colspan="5">(none)</td></tr>'}</tbody></table></div>`;
  else if (cmpTab === 'names') p.innerHTML = `<p class="saved" style="margin-top:0">Every name the comparison changed, and why.</p><div class="dt"><table><thead><tr><th>Type</th><th>Group</th><th>Field</th><th>Model / scope</th><th>From</th><th>To</th><th class="r">Vehicles</th></tr></thead><tbody>${
    R.nameCheck.map(x => `<tr>${x.slice(0, 6).map(v => `<td>${esc(v)}</td>`).join('')}<td class="r">${x[6]}</td></tr>`).join('') || '<tr><td colspan="7">(none)</td></tr>'}</tbody></table></div>`;
  else if (cmpTab === 'rules') { const T = R.thresholds;
    p.innerHTML = `<div class="cards" style="margin-top:0"><div class="box"><h3>Files</h3><div class="scroll"><table><thead><tr><th>File</th><th>Dealership</th><th>Group</th><th>Snapshot</th><th class="r">Total</th><th class="r">Duplicates</th></tr></thead><tbody>${
      R.filemeta.map(m => `<tr><td>${esc(m.file)}</td><td>${esc(m.store)}</td><td>${esc(m.grp)}</td><td>${dateTxt(m.date)}</td><td class="r">${m.total}</td><td class="r">${m.dups}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="box"><h3>Settings</h3><ul><li>Brand type: ${R.PKG ? 'Domestic (packages / L5 on)' : 'Import (no package level)'}</li><li>${esc(R.FOCUS)} Leads: index ≥ ${T.IDX_HI} and ${T.GAP}+ more vehicles than the other groups' average</li>
      <li>Group Leads: index ≤ ${T.IDX_LO} and the other groups' average has ${T.GAP}+ more vehicles</li>${R.PKG ? `<li>Common package: on ${Math.round(T.COMMON * 100)}%+ at every group with the trim</li>` : ''}
      <li>Blank field flag: over ${Math.round(T.BLANK * 100)}% of a group's vehicles</li><li>Courtesy + Demo flag: over ${Math.round(T.CD_MAX * 100)}% of a group's total</li><li>Large group flag: over ${T.MED_X}x the median group total</li>
      <li>Snapshot date gap flag: over ${T.DATE_GAP} days</li><li>Matching fields (L3): ${esc(['Model', 'Model Year'].concat(R.CFG.map(c => ({ drive: 'Drivetrain', engine: 'Engine', cab: 'Cab Style', bed: 'Bed Length' })[c]), ['Trim']).join(', '))}</li>
      <li>L4 exterior: ${R.COLORFAM ? 'color family' : 'exterior name'}</li></ul></div></div>`; }
}
$('#cmpout').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ct) { cmpTab = b.dataset.ct; renderPane(); return; }
  if (b.dataset.more) { cmpShow[b.dataset.more].n = 1e9; renderPane(); return; }
  if (b.id === 'undis') { S.notsame = []; saveSettings(); renderCompare(); return; }
  if (b.dataset.rv != null) {
    const pending = COMP.reviewList.filter(x => !new Set(S.notsame || []).has(rvKey(x))), x = pending[+b.dataset.rv]; if (!x) return;
    if (b.dataset.to === 'no') { S.notsame = (S.notsame || []).concat([rvKey(x)]); saveSettings(); renderCompare(); return; }
    const [from, to] = b.dataset.to === 'b' ? [x.a, x.b] : [x.b, x.a];
    const line = x.field === 'Model' ? `- Model: "${from}" = "${to}"` : `- ${x.model} ${x.field}: "${from}" = "${to}"`;
    S.matches = (S.matches ? S.matches.replace(/\s+$/, '') + '\n' : '') + line; saveSettings(); runCompare();
  }
});
$('#cmpout').addEventListener('change', e => { const l = e.target.dataset.lf; if (l) { cmpShow[l].label = e.target.value; cmpShow[l].n = 200; renderPane(); } });
$('#cmpout').addEventListener('input', e => {
  if (e.target.id === 'matches') { S.matches = e.target.value; saveSettings(); clearTimeout(cmpT); cmpT = setTimeout(() => { const pos = e.target.selectionStart; runCompare(); const t = $('#matches'); if (t) { t.focus(); t.setSelectionRange(pos, pos); } }, 900); return; }
  const l = e.target.dataset.q; if (l) { cmpShow[l].q = e.target.value; cmpShow[l].n = 200; clearTimeout(renderPane.t); renderPane.t = setTimeout(() => { renderPane(); const i = document.querySelector(`[data-q="${l}"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
});

// ---- 1 of 1 Finder ----
function finderData() {
  const R = COMP; if (!R) return null;
  const veh = (i, lv, r) => { const v = R.V[i]; return { i, v, lv, r, stock: v.Stock, vin: v.VIN, car: `${String(v.year).slice(-2)} ${v.model} ${v.trim}`, ext: v.Exterior || v.ext, int: v.Interior || v.int, pk: R.pkText(v, true), why: r.close }; };
  const stores = new Map();
  R.filemeta.forEach(m => { const g = m.grp; if (!stores.has(m.store)) stores.set(m.store, { store: m.store, grp: g, list: [] }); });
  R.WY.concat(R.MY).forEach(([i, lv, r]) => { const v = R.V[i]; if (!stores.has(v._store)) stores.set(v._store, { store: v._store, grp: v._grp, list: [] }); stores.get(v._store).list.push(veh(i, lv, r)); });
  const tabs = [...stores.values()].sort((a, b) => (a.grp === R.FOCUS ? 0 : 1) - (b.grp === R.FOCUS ? 0 : 1) || a.grp.localeCompare(b.grp) || a.store.localeCompare(b.store));
  const check = R.WC.concat(R.MC).map(([i, lv, r]) => veh(i, lv, r));
  return { tabs, check };
}
function finderListRows() {   // the 1 of 1 source for lease sheets: every Walser vehicle, flagged when it is a 1 of 1
  const R = COMP; if (!R) return null;
  const asOf = R.snap ? dateTxt(R.snap) : '?';
  const W = R.V.filter(v => v._grp === R.FOCUS);
  const sorted = W.slice().sort((a, b) => a._store.localeCompare(b._store) || (a.model < b.model ? -1 : a.model > b.model ? 1 : 0) || b.year - a.year || (a.Trim || a.trim).localeCompare(b.Trim || b.trim));
  const columns = ['Stock #', 'Store', 'Year', 'Model', 'Trim', 'VIN', 'Exterior Color', 'Interior Color'].concat(R.PKG ? ['Packages'] : [], ['Online Price', '1 of 1', 'Area Dealers', 'As Of']);
  const rows = sorted.map(v => { const o = { 'Stock #': v.Stock, Store: v._store, Year: String(v.year), Model: v.model, Trim: v.Trim || v.trim, VIN: v.VIN, 'Exterior Color': v.Exterior, 'Interior Color': v.Interior,
    'Online Price': isNaN(v.price) ? '' : String(v.price), '1 of 1': R.YES_IX.has(v._i) ? 'Yes' : '', 'Area Dealers': String(R.NG), 'As Of': asOf }; if (R.PKG) o.Packages = R.pkText(v); return o; });
  return { name: `Walser 1 of 1 Inventory ${R.snap ? R.ddmmyy(R.snap) : ''}.csv`.replace(' .csv', '.csv'), kind: 'table', ext: 'csv', columns, rows };
}
function renderFinder() {
  const out = $('#fout');
  if (!COMP) { out.innerHTML = `<p class="empty">${COMP_ERR ? esc(COMP_ERR) + '.' : 'Add the dealer pull files on the Dealer Data Upload tab. The 1 of 1s show here once the Dealer Comparison has run.'}</p>`; return; }
  const R = COMP, d = finderData();
  if (!fTab || !(fTab === '__check' || d.tabs.some(t => t.store === fTab))) fTab = d.tabs[0] ? d.tabs[0].store : '__check';
  const head = (chk) => `<tr>${chk ? '<th>Dealer</th>' : ''}<th>Stock #</th><th>VIN</th><th>Vehicle</th><th>Exterior Color</th><th>Interior Color</th>${R.PKG ? '<th>Packages</th>' : ''}<th>Level</th>${chk ? '<th>Why it needs a look</th>' : ''}</tr>`;
  const line = (x, chk) => `<tr>${chk ? `<td>${esc(x.v._store)}</td>` : ''}<td><b>${esc(x.stock)}</b></td><td>${esc(x.vin)}</td><td>${esc(x.car)}</td><td>${esc(x.ext)}</td><td>${esc(x.int)}</td>${R.PKG ? `<td class="w">${esc(x.pk || '—')}</td>` : ''}<td>${esc(x.lv)}</td>${chk ? `<td class="w">${esc(x.why)}</td>` : ''}</tr>`;
  const cur = fTab === '__check' ? null : d.tabs.find(t => t.store === fTab);
  const list = cur ? cur.list : d.check;
  const walserN = R.WY.length;
  out.innerHTML = `<div class="finder"><div class="subtabs" role="tablist">${d.tabs.map(t => `<button role="tab" data-ft="${esc(t.store)}" aria-selected="${t.store === fTab}">${esc(t.store)}<small>${t.list.length}</small></button>`).join('')}
      <button role="tab" class="chk" data-ft="__check" aria-selected="${fTab === '__check'}">Check<small>${d.check.length}</small></button></div>
    <div class="pane">${fTab === '__check' ? '<p class="saved" style="margin-top:0">Might be 1 of 1s, but the closest match at another group differs only by naming (like "Jet Black" vs "Jet Black Leather"). Look these over; if two names are really the same, mark them on the Dealer Comparison tab.</p>' : `<p class="saved" style="margin-top:0">${esc(cur.grp)} · no other group has a vehicle that matches these at the level shown (L3 trim, L4 colors${R.PKG ? ', L5 package' : ''}).</p>`}
      <div class="dt"><table><thead>${head(fTab === '__check')}</thead><tbody>${list.map(x => line(x, fTab === '__check')).join('') || `<tr><td colspan="9">None</td></tr>`}</tbody></table></div></div></div>
    <div class="dlbar"><button class="go" id="fdl">Download</button><span class="saved" id="fmsg">Saves the 1 of 1 source for the lease sheets: every Walser vehicle (${R.V.filter(v => v._grp === R.FOCUS).length}), with its ${walserN} 1 of 1s flagged. The Lease sheets tab already uses these results while this page is open.</span></div>`;
}
$('#fout').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ft) { fTab = b.dataset.ft; renderFinder(); return; }
  if (b.id === 'fdl') {
    const t = finderListRows(), csv = Papa.unparse({ fields: t.columns, data: t.rows.map(r => t.columns.map(c => r[c] == null ? '' : r[c])) });
    const dl = await use('downloads'), msg = $('#fmsg');
    if (!dl) { msg.textContent = 'Downloads are not available in this view. Open the page on claude.ai.'; return; }
    b.disabled = true;
    try { await dl.save({ filename: t.name, data: '﻿' + csv }); msg.textContent = 'Saved ' + t.name; }
    catch (er) { msg.textContent = er && er.code === 'declined' ? 'Download cancelled' : 'Could not save (' + ((er && er.code) || 'error') + ')'; }
    b.disabled = false;
  }
});
