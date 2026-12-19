'use strict';
(() => {
/* =========================================================
   CODEX — worldbuilding hub
   ========================================================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==='x'?r:(r&3|8)).toString(16); }));
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const uniq = a => [...new Set(a)];
const now = () => new Date().toISOString();
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const initial = t => esc(String(t || '?').trim().charAt(0).toUpperCase());
const safeImg = u => (typeof u === 'string' && (/^https:\/\//.test(u) || /^data:image\/(png|jpe?g|webp|gif);/.test(u))) ? u.replace(/'/g, '%27').replace(/\)/g, '%29') : '';
const TABLES = ['worlds','entries','events','rels','arcs','maps','pins'];

/* ---------------- templates ---------------- */
const KINDS = {
  character:{n:'Character',p:'Characters',f:[['pronouns','Pronouns','s'],['age','Age','s'],['born','Born','s'],['died','Died','s'],['species','Species / race','s'],['culture','Culture / homeland','s'],['titles','Titles & epithets','s'],['allegiance','Allegiance','s'],['state','Status (alive, dead, missing…)','s'],['appearance','Appearance','l'],['personality','Personality','l'],['motivation','Wants & drives','l'],['fears','Fears & flaws','l'],['skills','Skills & fighting style','l'],['equipment','Arms & equipment','l'],['backstory','Backstory','l'],['secrets','Secrets','l'],['stats','Stat block — one per line, e.g. STR: 18','stat']]},
  location:{n:'Location',p:'Places',f:[['type','Type (city, fortress, region…)','s'],['region','Region','s'],['population','Population','s'],['ruler','Ruler','s'],['climate','Climate','s'],['founded','Founded','s'],['description','Description','l'],['landmarks','Landmarks','l'],['people','People & culture','l'],['economy','Economy & trade','l'],['defenses','Defences','l'],['history','History','l']]},
  faction:{n:'Faction',p:'Factions & orders',f:[['type','Type (house, guild, cult…)','s'],['leader','Leader','s'],['founded','Founded','s'],['seat','Seat / HQ','s'],['size','Size','s'],['sigil','Sigil & words','s'],['goals','Goals','l'],['structure','Structure & ranks','l'],['membership','Membership','l'],['relations','Allies & enemies','l'],['history','History','l']]},
  military:{n:'Military unit',p:'Armies & warbands',f:[['type','Type (legion, fleet, warband…)','s'],['commander','Commander','s'],['strength','Strength','s'],['allegiance','Allegiance','s'],['founded','Raised','s'],['organization','Organisation','l'],['equipment','Arms & armour','l'],['tactics','Tactics & doctrine','l'],['battles','Notable battles','l'],['reputation','Reputation','l']]},
  species:{n:'Species',p:'Species & races',f:[['lifespan','Lifespan','s'],['size','Size','s'],['habitat','Habitat','s'],['diet','Diet','s'],['physiology','Physiology','l'],['abilities','Abilities','l'],['society','Society','l'],['variants','Variants & subraces','l'],['history','History','l'],['stats','Typical stats — one per line','stat']]},
  creature:{n:'Creature',p:'Creatures & beasts',f:[['habitat','Habitat','s'],['size','Size','s'],['danger','Danger','s'],['diet','Diet','s'],['appearance','Appearance','l'],['behavior','Behaviour','l'],['abilities','Abilities','l'],['weaknesses','Weaknesses','l'],['lore','Lore & uses','l'],['stats','Stat block — one per line','stat']]},
  culture:{n:'Culture',p:'Cultures',f:[['region','Region','s'],['language','Language','s'],['religion','Faith','s'],['population','Population','s'],['values','Values','l'],['customs','Customs & etiquette','l'],['dress','Dress','l'],['cuisine','Food & drink','l'],['arts','Arts & music','l'],['rites','Rites of passage & death','l'],['taboos','Taboos','l'],['history','History','l']]},
  deity:{n:'Deity',p:'Gods & powers',f:[['pantheon','Pantheon','s'],['domains','Domains','s'],['symbols','Symbols','s'],['epithets','Epithets','s'],['sacred','Sacred animals & things','s'],['worshippers','Worshippers','s'],['description','Nature & aspect','l'],['myths','Myths','l'],['worship','Worship & offerings','l'],['relationships','Kin & rivals among the gods','l']]},
  religion:{n:'Faith',p:'Faiths & philosophies',f:[['type','Type (religion, philosophy, cult…)','s'],['founded','Founded','s'],['followers','Followers','s'],['leader','Head','s'],['holy_sites','Holy sites','s'],['beliefs','Beliefs & tenets','l'],['practices','Practices & rites','l'],['clergy','Clergy','l'],['holy_days','Holy days','l'],['afterlife','Afterlife','l'],['schisms','Schisms & heresies','l'],['history','History','l']]},
  magic:{n:'Magic system',p:'Magic & powers',f:[['type','Type','s'],['source','Source','s'],['practitioners','Practitioners','s'],['rarity','Rarity','s'],['mechanics','How it works','l'],['cost','Cost','l'],['limits','Limits & rules','l'],['techniques','Techniques & spells','l'],['dangers','Dangers','l'],['history','History','l']]},
  language:{n:'Language',p:'Languages',f:[['speakers','Speakers','s'],['family','Family','s'],['script','Script','s'],['state','Status','s'],['sounds','Sounds','l'],['grammar','Grammar','l'],['naming','Naming conventions','l'],['phrases','Sample phrases','l'],['lexicon','Lexicon — one per line: word = meaning','lex']]},
  item:{n:'Item',p:'Items & artifacts',f:[['type','Type','s'],['creator','Maker','s'],['owner','Bearer','s'],['material','Material','s'],['location','Where it is now','s'],['value','Value','s'],['description','Description','l'],['powers','Powers','l'],['history','History','l']]},
  technology:{n:'Technology',p:'Technology',f:[['inventor','Inventor','s'],['era','Era','s'],['availability','Availability','s'],['function','Function','l'],['workings','How it works','l'],['impact','Impact','l']]},
  lore:{n:'Lore',p:'History & legends',f:[['era','Era','s'],['date','Date','s'],['source','Source','s'],['account','The tale as told','l'],['truth','What really happened','l'],['legacy','Legacy','l']]},
  document:{n:'Document',p:'Documents & texts',f:[['author','Author','s'],['date','Written','s'],['language','Language','s'],['content','Text','l']]},
  other:{n:'Other',p:'Other',f:[]}
};
const KORDER = Object.keys(KINDS);
const BONDS = {ally:['Ally','#3fa66b'],sworn:['Sworn / liege','#c9a25c'],romance:['Romance','#d9467f'],mentor:['Mentor','#8f7bd6'],rival:['Rival','#e07b2f'],enemy:['Enemy','#c8322a'],family:['Kin','#4f8bd6'],parent:['Parent of','#4f8bd6'],spouse:['Spouse','#d9467f'],sibling:['Sibling','#5c9be3'],other:['Other','#8a8f94']};
const FAMILY = new Set(['parent','spouse','sibling']);
const EVK = {'':'Event',battle:'Battle',death:'Death',birth:'Birth',founding:'Founding',political:'Political',discovery:'Discovery',disaster:'Disaster',personal:'Personal',myth:'Myth'};
const COLORS = ['#3a1210','#1c2a33','#2a2f2a','#3d2a12','#2b1d33','#161819','#1f3a3a','#40301a'];
const VIS = {public:'Public',group:'Chosen groups',secret:'Secret (editors only)'};

/* ---------------- state ---------------- */
const DB = {}; TABLES.forEach(t => DB[t] = []); DB.members = [];
let IX = {}, TI = {};
let store = null, client = null, mode = 'local', user = null, role = 'reader', myGroups = [];
const S = {w:null, v:'lore', e:null, q:'', kind:'all', lmode:'toc', map:null, pin:null, pinMode:false, layersOff:new Set(), relCh:null, tlEntry:'', sort:'story', calYear:null, lin:null, preview:false};
let upto = {}; try { upto = JSON.parse(ls('codex-upto') || '{}') || {}; } catch (e) {}

const isEditor = () => role === 'owner' || role === 'editor';
const canEdit = () => isEditor() && !S.preview;
const lim = () => { const v = upto[S.w]; return (v === '' || v == null) ? Infinity : +v; };
function seen(r) {
  if (!r) return false;
  if (!canEdit()) {
    const v = r.visibility || 'public';
    if (v === 'secret') return false;
    if (v === 'group' && !(r.groups || []).some(g => myGroups.includes(g))) return false;
  }
  return true;
}
function vis(r) {
  if (!seen(r)) return false;
  const rv = num(r.rev ?? (r.ch !== undefined && 'title' in r && 'importance' in r ? r.ch : null));
  return rv == null || rv <= lim();
}
const W = t => DB[t].filter(r => r.world_id === S.w && vis(r));
const E = id => IX.entries?.[id];
const curWorld = () => IX.worlds?.[S.w];
function reindex() {
  IX = {}; TI = {};
  TABLES.forEach(t => { IX[t] = {}; DB[t].forEach(r => IX[t][r.id] = r); });
  DB.entries.forEach(e => {
    const m = TI[e.world_id] = TI[e.world_id] || {};
    m[String(e.title).trim().toLowerCase()] = e;
    String(e.fields?.aka || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean).forEach(a => { if (!m[a]) m[a] = e; });
  });
}
const findE = t => TI[S.w]?.[String(t).trim().toLowerCase()];

/* ---------------- stores ---------------- */
const LocalStore = {
  key: 'codex-local-v1',
  async load() { let d = {}; try { d = JSON.parse(ls(this.key) || '{}') || {}; } catch (e) {} TABLES.forEach(t => DB[t] = d[t] || []); },
  save() { const d = {}; TABLES.forEach(t => d[t] = DB[t]); try { localStorage.setItem(this.key, JSON.stringify(d)); } catch (e) { toast('Browser storage is full — export a backup.'); } },
  async put(t, row) { const i = DB[t].findIndex(r => r.id === row.id); if (i >= 0) DB[t][i] = row; else DB[t].push(row); this.save(); return row; },
  async bulk(t, rows) { for (const r of rows) { const i = DB[t].findIndex(x => x.id === r.id); if (i >= 0) DB[t][i] = r; else DB[t].push(r); } this.save(); },
  async del(t, id) {
    const drop = (tb, f) => { DB[tb] = DB[tb].filter(r => !f(r)); };
    drop(t, r => r.id === id);
    if (t === 'worlds') ['entries','events','rels','arcs','maps','pins'].forEach(tb => drop(tb, r => r.world_id === id));
    if (t === 'entries') { drop('rels', r => r.a === id || r.b === id); drop('arcs', r => r.entry_id === id); DB.entries.forEach(e => { if (e.parent_id === id) e.parent_id = null; }); DB.pins.forEach(p => { if (p.entry_id === id) p.entry_id = null; }); }
    if (t === 'maps') { drop('pins', r => r.map_id === id); DB.maps.forEach(m => { if (m.parent_id === id) m.parent_id = null; }); DB.pins.forEach(p => { if (p.submap_id === id) p.submap_id = null; }); }
    this.save();
  },
  upload(file) { return new Promise((res, rej) => { if (file.size > 1.5e6) return rej(new Error('Local mode keeps images in your browser — use one under 1.5 MB.')); const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(file); }); }
};
const SupaStore = {
  async page(t) { let all = [], from = 0; for (;;) { const { data, error } = await client.from(t).select('*').range(from, from + 999); if (error) throw error; all = all.concat(data); if (data.length < 1000) break; from += 1000; } return all; },
  async load() {
    const res = await Promise.all(TABLES.map(t => this.page(t)));
    TABLES.forEach((t, i) => DB[t] = res[i]);
    if (user) { const { data } = await client.from('members').select('*'); DB.members = data || []; } else DB.members = [];
  },
  async put(t, row) { const { data, error } = await client.from(t).upsert(row).select().single(); if (error) throw error; const i = DB[t].findIndex(r => r.id === data.id); if (i >= 0) DB[t][i] = data; else DB[t].push(data); return data; },
  async bulk(t, rows) { for (let i = 0; i < rows.length; i += 200) { const { error } = await client.from(t).upsert(rows.slice(i, i + 200)); if (error) throw error; } },
  async del(t, id) { const { error } = await client.from(t).delete().eq('id', id); if (error) throw error; await this.load(); },
  async upload(file) {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    const path = `${S.w || 'misc'}/${uid()}.${ext}`;
    const { error } = await client.storage.from('codex').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    return client.storage.from('codex').getPublicUrl(path).data.publicUrl;
  }
};

/* ---------------- text ---------------- */
function link(raw) {
  const [t, d] = raw.split('|'); const e = findE(t); const l = esc((d || t).trim());
  if (e && vis(e)) return `<button class="wl" data-act="open" data-id="${esc(e.id)}">${l}</button>`;
  if (!e && canEdit()) return `<button class="wl new" data-act="newtitle" data-t="${esc(t.trim())}" title="Create this article">${l}</button>`;
  return `<span class="wl dead">${l}</span>`;
}
function inline(t) {
  const L = []; t = String(t ?? '').replace(/\[\[([^\]]+)\]\]/g, (m, x) => { L.push(x); return '\u0001' + (L.length - 1) + '\u0001'; });
  return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*]+?)\*/g, '$1<i>$2</i>').replace(/\u0001(\d+)\u0001/g, (m, i) => link(L[i]));
}
function md(t) {
  return String(t ?? '').split(/\n\s*\n/).map(b => {
    b = b.trim(); if (!b) return '';
    if (/^### /.test(b)) return '<h4>' + inline(b.slice(4)) + '</h4>';
    if (/^## /.test(b)) return '<h3>' + inline(b.slice(3)) + '</h3>';
    const lines = b.split('\n');
    if (lines.every(l => /^\s*[-*] /.test(l))) return '<ul>' + lines.map(l => '<li>' + inline(l.replace(/^\s*[-*] /, '')) + '</li>').join('') + '</ul>';
    if (lines.every(l => /^> ?/.test(l))) return '<blockquote>' + lines.map(l => inline(l.replace(/^> ?/, ''))).join('<br>') + '</blockquote>';
    return '<p>' + lines.map(inline).join('<br>') + '</p>';
  }).join('');
}
function linksIn(t) { const ids = new Set(); String(t || '').replace(/\[\[([^\]|]+)/g, (m, x) => { const e = findE(x); if (e) ids.add(e.id); }); return [...ids]; }
const entryText = e => [e.body, e.summary, ...Object.values(e.fields || {})].join('\n');
const eBtn = e => e ? `<button class="wl" data-act="open" data-id="${esc(e.id)}">${esc(e.title)}</button>` : '';
function statsHTML(t) { const rows = String(t || '').split('\n').map(l => l.split(/[:=]/)).filter(p => p.length > 1 && p[0].trim()); return rows.length ? `<div class="stats">${rows.map(([k, ...v]) => `<div><b>${esc(v.join(':').trim())}</b><span>${esc(k.trim())}</span></div>`).join('')}</div>` : ''; }
function lexHTML(t) { const rows = String(t || '').split('\n').map(l => l.split(/\s+=\s+|\s+—\s+|\s+-\s+/)).filter(p => p[0].trim()); return rows.length ? `<table class="lex">${rows.map(([w, ...m]) => `<tr><td>${esc(w.trim())}</td><td>${inline(m.join(' = '))}</td></tr>`).join('')}</table>` : ''; }
const visBadge = r => r.visibility === 'secret' ? '<span class="badge sec">secret</span>' : r.visibility === 'group' ? `<span class="badge grp">${esc((r.groups || []).join(', ') || 'groups')}</span>` : '';

/* ---------------- calendar ---------------- */
function cal(w) { const c = (w || curWorld())?.calendar || {}; return { months: Array.isArray(c.months) ? c.months : [], weekdays: Array.isArray(c.weekdays) ? c.weekdays : [], eras: Array.isArray(c.eras) ? c.eras : [] }; }
function eraYear(y, c) { const e = [...c.eras].sort((a, b) => b.start - a.start).find(e => y >= e.start); return e ? `${y - e.start + 1} ${e.abbr || e.name}` : `Year ${y}`; }
function fmtDate(d) {
  if (!d || num(d.y) == null) return '';
  const c = cal(), m = c.months[(num(d.m) || 1) - 1]; let s = '';
  if (num(d.d) != null) s += d.d + ' ';
  if (num(d.m) != null) s += (m ? m.name : 'Month ' + d.m) + ', ';
  return s + eraYear(+d.y, c);
}
const dkey = d => (d && num(d.y) != null) ? (+d.y) * 1e4 + (num(d.m) || 0) * 100 + (num(d.d) || 0) : Infinity;

/* ---------------- header ---------------- */
function worldsVisible() { return DB.worlds.filter(w => seen(w)).sort((a, b) => (a.sort || 0) - (b.sort || 0) || String(a.name).localeCompare(b.name)); }
function renderHeader() {
  const ws = worldsVisible();
  if (!S.w || !ws.find(w => w.id === S.w)) S.w = ws[0]?.id || null;
  const sel = $('#world');
  if (document.activeElement !== sel) sel.innerHTML = ws.map(w => `<option value="${esc(w.id)}"${w.id === S.w ? ' selected' : ''}>${esc(w.name)}${w.visibility !== 'public' ? ' ⁂' : ''}</option>`).join('') || '<option>No worlds yet</option>';
  const w = curWorld();
  $('#hdr').style.setProperty('--band', /^#[0-9a-f]{6}$/i.test(w?.color || '') ? w.color : COLORS[0]);
  $('#wblurb').textContent = w ? (w.blurb || '') : 'Every saga, under one roof.';
  document.title = w ? `${w.name} · Codex` : 'Codex';
  const u = $('#upto'); if (document.activeElement !== u) u.value = upto[S.w] ?? '';
  const tabs = [['lore','Lore'],['saga','Saga'],['calendar','Calendar'],['bonds','Bonds'],['lineage','Lineage'],['arcs','Arcs'],['maps','Maps']];
  if (canEdit()) tabs.push(['todo','To-do'], ['world','World']);
  if (role === 'owner' && mode === 'supabase' && !S.preview) tabs.push(['members','Members']);
  $('#tabs').innerHTML = w ? tabs.map(([v, n]) => `<button class="tab" data-act="tab" data-v="${v}" aria-current="${S.v === v}">${n}</button>`).join('') : '';
  let t = '';
  if (isEditor()) t += S.preview ? `<button class="btn ghost sm" data-act="preview">Back to editing</button>` : `<button class="btn ghost sm" data-act="new" data-t="worlds">+ World</button><button class="btn ghost sm" data-act="preview">Reader view</button>`;
  if (mode === 'supabase') t += user ? `<button class="btn ghost sm" data-act="signout" title="${esc(user.email)}">Sign out</button>` : `<button class="btn ghost sm" data-act="signin">Sign in</button>`;
  $('#tools').innerHTML = t;
  $('#banner').innerHTML = mode === 'local' ? `<div class="note"><b>Local mode.</b> Everything is saved in this browser only, until the database is connected. Use World → Export to keep a backup.</div>` : (S.preview ? `<div class="note">You're seeing the Codex as a public reader. Secret and group-only entries are hidden.</div>` : '');
}

/* ---------------- views ---------------- */
function vLore() {
  const all = W('entries');
  const q = S.q.trim().toLowerCase();
  const e = S.e && E(S.e) && vis(E(S.e)) && E(S.e).world_id === S.w ? E(S.e) : null;
  const used = new Set(all.map(x => x.kind));
  const chips = `<button class="chip" data-act="lmode" data-m="toc" aria-pressed="${S.lmode === 'toc'}">Contents</button><button class="chip" data-act="lmode" data-m="type" aria-pressed="${S.lmode === 'type'}">By type</button>` +
    (S.lmode === 'type' ? '<br>' + [['all', 'All'], ...KORDER.filter(k => used.has(k)).map(k => [k, KINDS[k].p])].map(([k, n]) => `<button class="chip" data-act="kind" data-k="${k}" aria-pressed="${S.kind === k}">${esc(n)}</button>`).join('') : '');
  return `<div class="wiki${e ? ' has-art' : ''}"><aside>
    <input id="q" type="search" placeholder="Search this world" value="${esc(S.q)}" aria-label="Search">
    <div class="chips">${chips}</div>
    ${canEdit() ? '<button class="btn sm" data-act="new" data-t="entries">+ New article</button>' : ''}
    <div id="list">${listHTML(all, q, e)}</div></aside>
    <div class="art-col">${e ? vArticle(e) : landing(all)}</div></div>`;
}
function itemHTML(x, cur) { return `<button class="item" data-act="open" data-id="${esc(x.id)}" aria-current="${!!(cur && cur.id === x.id)}"><span class="av" style="${x.img ? `background-image:url('${safeImg(x.img)}')` : ''}">${x.img ? '' : initial(x.title)}</span><span>${esc(x.title)} ${x.status !== 'done' ? `<span class="badge stub">${esc(x.status)}</span>` : ''}${visBadge(x)}<small>${esc(x.summary || KINDS[x.kind]?.n || '')}</small></span></button>`; }
function listHTML(all, q, cur) {
  const byT = (a, b) => (a.sort || 0) - (b.sort || 0) || String(a.title).localeCompare(b.title);
  if (q) { const r = all.filter(x => [x.title, x.fields?.aka, (x.tags || []).join(' '), x.summary, x.body, x.category].join(' ').toLowerCase().includes(q)).sort(byT); return r.length ? r.map(x => itemHTML(x, cur)).join('') : '<p class="status">Nothing matches.</p>'; }
  if (!all.length) return `<p class="status">No articles yet.</p>`;
  if (S.lmode === 'type') {
    const list = all.filter(x => S.kind === 'all' || x.kind === S.kind);
    return KORDER.map(k => { const g = list.filter(x => (x.kind || 'other') === k).sort(byT); return g.length ? `<div class="grp">${esc(KINDS[k].p)}</div>` + g.map(x => itemHTML(x, cur)).join('') : ''; }).join('');
  }
  // contents tree: category folders, then parent/child nesting
  const ids = new Set(all.map(x => x.id));
  const kids = id => all.filter(x => x.parent_id === id).sort(byT);
  const node = x => `<li>${itemHTML(x, cur)}${kids(x.id).length ? `<ul>${kids(x.id).map(node).join('')}</ul>` : ''}</li>`;
  const roots = all.filter(x => !x.parent_id || !ids.has(x.parent_id));
  const tree = {};
  roots.forEach(x => { const path = String(x.category || '').split('/').map(s => s.trim()).filter(Boolean); let n = tree; for (const p of path) { n.c = n.c || {}; n = n.c[p] = n.c[p] || {}; } (n.items = n.items || []).push(x); });
  const walk = (n) => `${(n.items || []).sort(byT).map(node).join('')}${Object.entries(n.c || {}).sort(([a], [b]) => a.localeCompare(b)).map(([name, ch]) => `<li><div class="cat">${esc(name)}</div><ul>${walk(ch)}</ul></li>`).join('')}`;
  return `<div class="toc"><ul>${walk(tree)}</ul></div>`;
}
function landing(all) {
  const w = curWorld(); const counts = KORDER.map(k => [k, all.filter(x => x.kind === k).length]).filter(([, n]) => n);
  return `<div class="art"><h2>${esc(w.name)}</h2><p class="lede">${all.length ? `${all.length} article${all.length > 1 ? 's' : ''} in this world.` : canEdit() ? 'Start the wiki. Link anything with [[Name]] — missing articles show as red links you can tap to create.' : 'Nothing has been published here yet.'}</p>
   ${counts.length ? `<div class="sub"><h3>In this world</h3><div class="row">${counts.map(([k, n]) => `<button class="chip" data-act="kindgo" data-k="${k}">${esc(KINDS[k].p)} · ${n}</button>`).join('')}</div></div>` : ''}</div>`;
}
function vArticle(e) {
  const K = KINDS[e.kind] || KINDS.other, f = e.fields || {};
  const short = K.f.filter(([k, , t]) => t === 's' && f[k]);
  const long = K.f.filter(([k, , t]) => t !== 's' && f[k]);
  const chain = []; let p = E(e.parent_id), guard = 0; while (p && guard++ < 20) { if (vis(p)) chain.unshift(p); p = E(p.parent_id); }
  const crumbs = [...String(e.category || '').split('/').map(s => s.trim()).filter(Boolean).map(esc), ...chain.map(eBtn)];
  const children = W('entries').filter(x => x.parent_id === e.id).sort((a, b) => String(a.title).localeCompare(b.title));
  const rels = W('rels').filter(r => (r.a === e.id || r.b === e.id) && vis(E(r.a)) && vis(E(r.b)) && relLive(r, lim()));
  const arcs = W('arcs').filter(a => a.entry_id === e.id).sort((a, b) => (num(a.ch) ?? 1e9) - (num(b.ch) ?? 1e9));
  const evs = W('events').filter(v => linksIn(v.title + ' ' + v.body).includes(e.id)).sort(evStory);
  const back = W('entries').filter(x => x.id !== e.id && linksIn(entryText(x)).includes(e.id));
  const maps = uniq(W('pins').filter(p => p.entry_id === e.id && vis(p)).map(p => p.map_id)).map(id => IX.maps[id]).filter(vis);
  const hasFam = rels.some(r => FAMILY.has(r.kind));
  const tags = (e.tags || []).filter(Boolean);
  return `<div class="art"><button class="btn ghost sm back" data-act="back">← All articles</button>
   ${crumbs.length ? `<div class="crumbs">${crumbs.join(' › ')}</div>` : ''}
   <div class="head">${e.img ? `<div class="por" style="background-image:url('${safeImg(e.img)}')"></div>` : ''}
   <div style="flex:1 1 260px"><div class="meta"><span>${esc(K.n)}</span>${e.status !== 'done' ? `<span class="badge stub">${esc(e.status)}</span>` : ''}${visBadge(e)}${num(e.rev) != null ? `<span class="badge">from ch. ${esc(e.rev)}</span>` : ''}${tags.map(t => `<span class="badge">${esc(t)}</span>`).join('')}
   ${canEdit() ? `<span class="row sp"><button class="btn ghost sm" data-act="edit" data-t="entries" data-id="${esc(e.id)}">Edit</button><button class="btn ghost sm" data-act="child" data-id="${esc(e.id)}">+ Sub-article</button><button class="btn ghost sm" data-act="del" data-t="entries" data-id="${esc(e.id)}">Delete</button></span>` : ''}</div>
   <h2>${esc(e.title)}</h2>${f.aka ? `<div class="meta">Also known as ${esc(f.aka)}</div>` : ''}${e.summary ? `<p class="lede">${inline(e.summary)}</p>` : ''}</div></div>
   <div class="cols"><div class="body">${md(e.body)}${long.map(([k, l, t]) => `<h3>${esc(l.split(' — ')[0])}</h3>${t === 'stat' ? statsHTML(f[k]) : t === 'lex' ? lexHTML(f[k]) : md(f[k])}`).join('')}
     ${!e.body && !long.length ? `<p class="mute">${canEdit() ? 'Nothing written yet — tap Edit to fill in the template.' : 'More to come.'}</p>` : ''}</div>
     ${short.length ? `<div class="info"><h4>${esc(K.n.toUpperCase())}</h4><dl>${short.map(([k, l]) => `<dt>${esc(l.replace(/ \(.*\)$/, ''))}</dt><dd>${inline(f[k])}</dd>`).join('')}</dl></div>` : ''}</div>
   ${children.length ? `<div class="sub"><h3>Within ${esc(e.title)}</h3>${children.map(eBtn).join(' · ')}</div>` : ''}
   ${arcs.length || (canEdit() && e.kind === 'character') ? `<div class="sub"><h3>Arc</h3>${arcs.length ? `<ul class="arc">${arcs.map(a => `<li><b>${esc(a.title)}</b><small>${num(a.ch) != null ? 'Ch. ' + esc(a.ch) : ''} ${visBadge(a)}</small>${a.note ? `<div>${inline(a.note)}</div>` : ''}${canEdit() ? ` <button class="wl" data-act="edit" data-t="arcs" data-id="${esc(a.id)}">edit</button>` : ''}</li>`).join('')}</ul>` : ''}${canEdit() ? `<button class="btn ghost sm" data-act="new" data-t="arcs" data-pre='${esc(JSON.stringify({entry_id: e.id}))}'>+ Arc stage</button>` : ''}</div>` : ''}
   ${rels.length || canEdit() ? `<div class="sub"><h3>Bonds</h3>${rels.map(r => { const other = E(r.a === e.id ? r.b : r.a); const k = BONDS[r.kind] || BONDS.other; let lab = k[0]; if (r.kind === 'parent') lab = r.a === e.id ? 'Parent of' : 'Child of'; return `<div class="rl"><span class="k" style="color:${k[1]}">${lab}</span> · ${eBtn(other)}${r.label ? ` — ${inline(r.label)}` : ''} ${visBadge(r)}<p>${chRange(r)}</p></div>`; }).join('')}
     <div class="row">${hasFam ? `<button class="btn ghost sm" data-act="lineage" data-id="${esc(e.id)}">View family tree</button>` : ''}${canEdit() ? `<button class="btn ghost sm" data-act="new" data-t="rels" data-pre='${esc(JSON.stringify({a: e.id}))}'>+ Bond</button>` : ''}</div></div>` : ''}
   ${evs.length ? `<div class="sub"><h3>In the saga</h3><ul>${evs.map(v => `<li><b>${num(v.ch) != null ? 'Ch. ' + esc(v.ch) : esc(fmtDate(v.date) || '—')}</b> · ${esc(v.title)}</li>`).join('')}</ul></div>` : ''}
   ${maps.length ? `<div class="sub"><h3>On the map</h3>${maps.map(m => `<button class="wl" data-act="map" data-id="${esc(m.id)}">${esc(m.title)}</button>`).join(' · ')}</div>` : ''}
   ${back.length ? `<div class="sub"><h3>Linked from</h3>${back.map(eBtn).join(' · ')}</div>` : ''}
   ${canEdit() && e.todo_note ? `<div class="sub"><h3>To-do note</h3><p>${esc(e.todo_note)}</p></div>` : ''}</div>`;
}
const evStory = (a, b) => (num(a.ch) ?? 1e9) - (num(b.ch) ?? 1e9) || (num(a.seq) ?? 0) - (num(b.seq) ?? 0) || dkey(a.date) - dkey(b.date);
const evChron = (a, b) => dkey(a.date) - dkey(b.date) || evStory(a, b);
function evCard(v) {
  const inv = linksIn(v.title + ' ' + v.body).map(E).filter(vis);
  const when = [fmtDate(v.date), v.when_text].filter(Boolean).join(' · ');
  return `<div class="ev i${num(v.importance) || 2}"><div class="when">${esc(EVK[v.kind || ''] || 'Event')}${when ? ' · ' + esc(when) : ''}${S.sort === 'chron' && num(v.ch) != null ? ' · ch. ' + esc(v.ch) : ''}</div><h3>${esc(v.title)} ${visBadge(v)}</h3><div class="body">${md(v.body)}</div>${inv.length ? `<div class="meta">Involves: ${inv.map(eBtn).join(', ')}</div>` : ''}${canEdit() ? `<div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="edit" data-t="events" data-id="${esc(v.id)}">Edit</button><button class="btn ghost sm" data-act="del" data-t="events" data-id="${esc(v.id)}">Delete</button></div>` : ''}</div>`;
}
function vSaga() {
  const ents = W('entries').sort((a, b) => String(a.title).localeCompare(b.title));
  let evs = W('events');
  if (S.tlEntry) evs = evs.filter(v => linksIn(v.title + ' ' + v.body).includes(S.tlEntry));
  const groups = new Map();
  if (S.sort === 'chron') { evs.sort(evChron); evs.forEach(v => { const k = v.date && num(v.date.y) != null ? eraYear(+v.date.y, cal()) : 'Undated'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(v); }); }
  else { evs.sort(evStory); evs.forEach(v => { const k = num(v.ch) != null ? 'Ch. ' + v.ch : '—'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(v); }); }
  return `<div class="vh"><h2>The saga so far</h2>
    <button class="chip" data-act="sort" data-s="story" aria-pressed="${S.sort === 'story'}">Story order</button><button class="chip" data-act="sort" data-s="chron" aria-pressed="${S.sort === 'chron'}">In-world chronology</button>
    <select id="tlEntry" aria-label="Filter"><option value="">Everyone & everything</option>${ents.map(c => `<option value="${esc(c.id)}"${S.tlEntry === c.id ? ' selected' : ''}>${esc(c.title)}</option>`).join('')}</select>
    ${canEdit() ? '<button class="btn sm" data-act="new" data-t="events">+ Event</button>' : ''}</div>
    ${groups.size ? [...groups].map(([k, list]) => `<div class="ch"><div class="n">${esc(k)}<small>${list.length} event${list.length > 1 ? 's' : ''}</small></div><div class="evs">${list.map(evCard).join('')}</div></div>`).join('') : `<p class="status">${S.tlEntry ? 'No events involve this yet.' : 'No events yet.' + (canEdit() ? ' Log each story beat; tag who was involved with [[Name]].' : '')}</p>`}`;
}
function vCalendar() {
  const c = cal();
  if (!c.months.length) return `<div class="vh"><h2>Calendar</h2></div><p class="status">This world has no calendar yet.${canEdit() ? ' Set up its months, weekdays and eras in the World tab.' : ''}</p>${canEdit() ? '<p style="text-align:center"><button class="btn" data-act="tab" data-v="world">Set up the calendar</button></p>' : ''}`;
  const evs = W('events').filter(v => v.date && num(v.date.y) != null);
  const years = uniq(evs.map(v => +v.date.y)).sort((a, b) => a - b);
  if (S.calYear == null) S.calYear = years[years.length - 1] ?? 1;
  const y = S.calYear, yl = c.months.reduce((s, m) => s + (+m.days || 0), 0) || 1, wl = c.weekdays.length;
  const yEvs = evs.filter(v => +v.date.y === y).sort(evChron);
  let offset = 0;
  const months = c.months.map((m, i) => {
    const days = +m.days || 0, start = y * yl + offset; offset += days;
    const lead = wl ? ((start % wl) + wl) % wl : 0;
    const mine = yEvs.filter(v => (num(v.date.m) || 0) === i + 1);
    const cells = [...(wl ? c.weekdays.map(d => `<span class="wd">${esc(String(d).slice(0, 2))}</span>`) : []), ...Array(lead).fill('<span></span>'),
      ...Array.from({length: days}, (_, d) => { const hit = mine.filter(v => num(v.date.d) === d + 1); return hit.length ? `<span class="ev1" title="${esc(hit.map(v => v.title).join(', '))}">${d + 1}</span>` : `<span>${d + 1}</span>`; })];
    return `<div class="month"><h3>${esc(m.name)}</h3><div class="days" style="grid-template-columns:repeat(${wl || 7},minmax(0,1fr))">${cells.join('')}</div></div>`;
  }).join('');
  return `<div class="vh"><h2>${esc(eraYear(y, c))}</h2>
    <button class="btn ghost sm" data-act="year" data-d="-1">← Year</button><input id="calYear" type="number" value="${y}" style="width:110px" aria-label="Year"><button class="btn ghost sm" data-act="year" data-d="1">Year →</button>
    ${years.length ? `<select id="calJump" aria-label="Jump to a year with events"><option value="">Years with events…</option>${years.map(v => `<option value="${v}">${esc(eraYear(v, c))}</option>`).join('')}</select>` : ''}</div>
    <div class="months">${months}</div>
    <div class="calist"><h3 style="font-size:20px;margin-bottom:10px">This year</h3>${yEvs.length ? `<div class="evs">${yEvs.map(evCard).join('')}</div>` : '<p class="mute">No dated events this year.</p>'}</div>`;
}
const relLive = (r, n) => { if (FAMILY.has(r.kind)) return true; const f = num(r.from_ch), t = num(r.to_ch); return (f == null || f <= n) && (t == null || t >= n); };
const chRange = r => { if (FAMILY.has(r.kind)) return 'Family'; const f = num(r.from_ch), t = num(r.to_ch); return f == null && t == null ? 'Throughout' : `${f != null ? 'From ch. ' + f : 'Until'}${t != null ? (f != null ? ' to ch. ' : ' ch. ') + t : ' onward'}`; };
function maxCh() { let m = 0; W('events').forEach(e => m = Math.max(m, num(e.ch) || 0)); W('rels').forEach(r => m = Math.max(m, num(r.from_ch) || 0, num(r.to_ch) || 0)); return Math.min(m, lim()); }
function liveRels() { return W('rels').filter(r => relLive(r, S.relCh ?? Infinity) && vis(E(r.a)) && vis(E(r.b))); }
function vBonds() {
  const mx = maxCh(); if (S.relCh == null || S.relCh > mx) S.relCh = mx;
  return `<div class="vh"><h2>Bonds of blood &amp; oath</h2>${canEdit() ? '<button class="btn sm" data-act="new" data-t="rels">+ Bond</button>' : ''}</div>
   ${mx > 0 ? `<div class="slider"><label for="relCh">As of chapter <b id="relChN">${S.relCh}</b></label><input id="relCh" type="range" min="0" max="${mx}" value="${S.relCh}"></div>` : ''}
   <div class="rel-wrap"><div class="graph"><svg id="g" role="img" aria-label="Bonds graph"></svg><div class="legend">${Object.entries(BONDS).filter(([k]) => k !== 'family').map(([, [l, c]]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}</div></div>
   <div id="rellist">${relList()}</div></div>`;
}
function relList() {
  const rels = liveRels(); const ids = uniq(rels.map(r => r.a));
  return ids.map(E).sort((a, b) => String(a.title).localeCompare(b.title)).map(c => `<div class="grp">${esc(c.title)}</div>` + rels.filter(r => r.a === c.id).map(r => { const k = BONDS[r.kind] || BONDS.other; return `<div class="rl"><span class="k" style="color:${k[1]}">${esc(k[0])}</span> → ${eBtn(E(r.b))}${r.label ? ` — ${inline(r.label)}` : ''} ${visBadge(r)}<p>${chRange(r)}${r.notes ? ' · ' + esc(r.notes) : ''}</p>${canEdit() ? `<div class="row" style="margin-top:6px"><button class="btn ghost sm" data-act="edit" data-t="rels" data-id="${esc(r.id)}">Edit</button><button class="btn ghost sm" data-act="del" data-t="rels" data-id="${esc(r.id)}">Delete</button></div>` : ''}</div>`; }).join('')).join('') || `<p class="status">No bonds ${maxCh() > 0 ? 'at this point in the story' : 'yet'}.${canEdit() ? ' Add one to start the web; log a new bond whenever one changes.' : ''}</p>`;
}
function drawGraph() {
  const svg = $('#g'); if (!svg) return;
  const rels = liveRels(), ids = uniq(rels.flatMap(r => [r.a, r.b]));
  const w = Math.max(280, svg.clientWidth || 600), h = Math.min(600, Math.max(300, w * .8));
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  if (!ids.length) { svg.innerHTML = `<text x="${w / 2}" y="${h / 2}" text-anchor="middle" fill="currentColor" opacity=".5" font-size="14">The web appears here</text>`; return; }
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 56, P = {};
  ids.forEach((id, i) => { const t = i / ids.length * Math.PI * 2 - Math.PI / 2, one = ids.length === 1; P[id] = [cx + (one ? 0 : R * Math.cos(t)), cy + (one ? 0 : R * Math.sin(t))]; });
  const lines = rels.map(r => { const a = P[r.a], b = P[r.b], c = (BONDS[r.kind] || BONDS.other)[1]; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="3" opacity=".85"${r.kind === 'enemy' || r.kind === 'rival' ? ' stroke-dasharray="6 4"' : ''}><title>${esc(E(r.a)?.title + ' → ' + E(r.b)?.title + (r.label ? ': ' + r.label : ''))}</title></line>`; }).join('');
  const nodes = ids.map(id => { const e = E(id), [x, y] = P[id], t = String(e.title); return `<g data-act="open" data-id="${esc(id)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="20" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-family="Cinzel,serif" fill="currentColor">${initial(t)}</text><text x="${x}" y="${y + 38}" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">${esc(t.length > 18 ? t.slice(0, 17) + '…' : t)}</text></g>`; }).join('');
  svg.innerHTML = lines + nodes;
}
function famOf() {
  const R = W('rels').filter(r => FAMILY.has(r.kind) && vis(E(r.a)) && vis(E(r.b)));
  const parents = x => uniq(R.filter(r => r.kind === 'parent' && r.b === x).map(r => r.a));
  const children = x => uniq(R.filter(r => r.kind === 'parent' && r.a === x).map(r => r.b));
  const spouses = x => uniq(R.filter(r => r.kind === 'spouse' && (r.a === x || r.b === x)).map(r => r.a === x ? r.b : r.a));
  const sibs = x => uniq([...R.filter(r => r.kind === 'sibling' && (r.a === x || r.b === x)).map(r => r.a === x ? r.b : r.a), ...parents(x).flatMap(children)]).filter(y => y !== x);
  return { R, parents, children, spouses, sibs };
}
function vLineage() {
  const F = famOf(); const people = uniq(F.R.flatMap(r => [r.a, r.b])).map(E).filter(Boolean).sort((a, b) => String(a.title).localeCompare(b.title));
  if (!S.lin || !E(S.lin) || !vis(E(S.lin))) S.lin = people[0]?.id || null;
  const head = `<div class="vh"><h2>Lineage</h2>${people.length ? `<select id="linSel" aria-label="Centre on">${people.map(p => `<option value="${esc(p.id)}"${p.id === S.lin ? ' selected' : ''}>${esc(p.title)}</option>`).join('')}</select>` : ''}${canEdit() ? `<button class="btn sm" data-act="new" data-t="rels" data-pre='${esc(JSON.stringify({kind: 'parent'}))}'>+ Family link</button>` : ''}</div>`;
  if (!S.lin) return head + `<p class="status">No family links yet.${canEdit() ? ' Add bonds of kind Parent of, Spouse or Sibling and the tree builds itself.' : ''}</p>`;
  const id = S.lin, par = F.parents(id), gp = uniq(par.flatMap(F.parents)), kids = F.children(id), gk = uniq(kids.flatMap(F.children));
  const card = (pid, me) => { const e = E(pid); if (!e) return ''; return `<button class="person${me ? ' me' : ''}" data-act="lineage" data-id="${esc(pid)}"><span class="av" style="${e.img ? `background-image:url('${safeImg(e.img)}')` : ''}">${e.img ? '' : initial(e.title)}</span><span>${esc(e.title)}<small>${esc([e.fields?.born, e.fields?.died].filter(Boolean).join(' – ') || e.fields?.titles || '')}</small></span></button>`; };
  const gen = (label, ids, cls = '') => ids.length ? `<div class="gen ${cls}"><b>${label}</b><div class="ppl">${ids.map(i => card(i)).join('')}</div></div>` : '';
  const sib = F.sibs(id), sp = F.spouses(id);
  return head + `<div class="tree">${gen('Grandparents', gp)}${gen('Parents', par)}
    <div class="gen mid"><b>Generation</b><div class="ppl">${sib.map(i => card(i)).join('')}${card(id, true)}${sp.length ? '<span class="mute" style="align-self:center">⚭</span>' + sp.map(i => card(i)).join('') : ''}</div></div>
    ${gen('Children', kids)}${gen('Grandchildren', gk)}</div>
    <p class="mute" style="margin-top:14px">Tap anyone to centre the tree on them. ${eBtn(E(id))} — open article.</p>`;
}
function vArcs() {
  const arcs = W('arcs').filter(a => vis(E(a.entry_id)));
  const ids = uniq(arcs.map(a => a.entry_id));
  return `<div class="vh"><h2>Arcs</h2>${canEdit() ? '<button class="btn sm" data-act="new" data-t="arcs">+ Arc stage</button>' : ''}</div>
   ${ids.length ? `<div class="cards">${ids.map(E).sort((a, b) => String(a.title).localeCompare(b.title)).map(e => `<div class="card"><h3>${eBtn(e)}</h3><p>${esc(e.summary || '')}</p><ul class="arc">${arcs.filter(a => a.entry_id === e.id).sort((a, b) => (num(a.ch) ?? 1e9) - (num(b.ch) ?? 1e9)).map(a => `<li><b>${esc(a.title)}</b><small>${num(a.ch) != null ? 'Ch. ' + esc(a.ch) : ''} ${visBadge(a)}</small>${a.note ? `<div>${inline(a.note)}</div>` : ''}${canEdit() ? `<button class="wl" data-act="edit" data-t="arcs" data-id="${esc(a.id)}">edit</button>` : ''}</li>`).join('')}</ul></div>`).join('')}</div>` : `<p class="status">No arcs yet.${canEdit() ? ' Mark the turning points of a character — who they are at each chapter.' : ''}</p>`}`;
}
function vMaps() {
  const maps = W('maps');
  if (!maps.find(m => m.id === S.map)) S.map = maps.find(m => !m.parent_id)?.id || maps[0]?.id || null;
  const m = IX.maps[S.map];
  const roots = maps.filter(x => !x.parent_id || !maps.find(y => y.id === x.parent_id));
  const chain = []; let p = m, g = 0; while (p && g++ < 20) { chain.unshift(p); p = IX.maps[p.parent_id]; if (p && !vis(p)) break; }
  const pins = m ? W('pins').filter(x => x.map_id === m.id && !S.layersOff.has(x.layer || '') && (!x.entry_id || vis(E(x.entry_id)))) : [];
  const pop = S.pin && pins.find(x => x.id === S.pin);
  const pe = pop && E(pop.entry_id), ps = pop && IX.maps[pop.submap_id];
  const layers = m ? uniq([...(m.layers || []), ...W('pins').filter(x => x.map_id === m.id).map(x => x.layer || '')]).filter(Boolean) : [];
  const subs = m ? maps.filter(x => x.parent_id === m.id) : [];
  return `<div class="maps-h">${roots.map(x => `<button class="chip" data-act="map" data-id="${esc(x.id)}" aria-pressed="${chain[0]?.id === x.id}">${esc(x.title)}</button>`).join('')}
   ${canEdit() ? `<button class="btn sm" data-act="new" data-t="maps"${m ? ` data-pre='${esc(JSON.stringify({}))}'` : ''}>+ Map</button>${m ? `<button class="btn ghost sm" data-act="pinmode">${S.pinMode ? 'Done placing pins' : 'Place pins'}</button><button class="btn ghost sm" data-act="edit" data-t="maps" data-id="${esc(m.id)}">Edit map</button><button class="btn ghost sm" data-act="del" data-t="maps" data-id="${esc(m.id)}">Delete</button>` : ''}` : ''}</div>
   ${chain.length > 1 ? `<div class="mcrumb">${chain.map((x, i) => i < chain.length - 1 ? `<button class="wl" data-act="map" data-id="${esc(x.id)}">${esc(x.title)}</button>` : `<b>${esc(x.title)}</b>`).join(' › ')}</div>` : ''}
   ${layers.length ? `<div class="row" style="margin-bottom:10px"><span class="mute">Layers:</span>${layers.map(l => `<button class="chip" data-act="layer" data-l="${esc(l)}" aria-pressed="${!S.layersOff.has(l)}">${esc(l)}</button>`).join('')}</div>` : ''}
   ${S.pinMode && m ? '<p class="meta" style="margin:-4px 0 10px">Tap anywhere on the map to drop a pin.</p>' : ''}
   ${m ? (m.img ? `<div class="mapbox${S.pinMode ? ' pinning' : ''}"><img src="${esc(safeImg(m.img))}" alt="${esc(m.title)}" draggable="false" id="mapimg">
     ${pins.map(x => { const t = x.label || E(x.entry_id)?.title || IX.maps[x.submap_id]?.title || ''; return `<button class="pin${x.submap_id ? ' sub' : ''}" style="left:${+x.x}%;top:${+x.y}%" data-act="pin" data-id="${esc(x.id)}" aria-label="${esc(t || 'Pin')}"><b></b>${t ? `<span>${esc(t)}</span>` : ''}</button>`; }).join('')}
     ${pop ? `<div class="pop" style="left:${Math.min(80, Math.max(20, +pop.x))}%;top:${+pop.y}%"><h3>${esc(pop.label || pe?.title || ps?.title || 'Pin')}</h3>${pe ? `<p>${esc(pe.summary || KINDS[pe.kind]?.n || '')}</p>` : ''}<div class="row">${pe ? `<button class="btn sm" data-act="open" data-id="${esc(pe.id)}">Open article</button>` : ''}${ps && vis(ps) ? `<button class="btn sm" data-act="map" data-id="${esc(ps.id)}">Enter map</button>` : ''}${canEdit() ? `<button class="btn ghost sm" data-act="edit" data-t="pins" data-id="${esc(pop.id)}">Edit</button><button class="btn ghost sm" data-act="del" data-t="pins" data-id="${esc(pop.id)}">Remove</button>` : ''}</div></div>` : ''}
   </div>` : '<p class="status">This map has no image yet.</p>') + (subs.length ? `<div class="sub"><h3>Maps within ${esc(m.title)}</h3>${subs.map(x => `<button class="wl" data-act="map" data-id="${esc(x.id)}">${esc(x.title)}</button>`).join(' · ')}</div>` : '')
     : `<p class="status">No maps yet.${canEdit() ? ' Upload a map image, then place pins that open articles or zoom into smaller maps.' : ''}</p>`}`;
}
function vTodo() {
  const ents = W('entries').filter(e => e.status !== 'done').sort((a, b) => (a.status === 'stub' ? 0 : 1) - (b.status === 'stub' ? 0 : 1) || String(a.title).localeCompare(b.title));
  const miss = {};
  const scan = (txt, from) => String(txt || '').replace(/\[\[([^\]|]+)/g, (m, x) => { const k = x.trim(); if (!findE(k)) { miss[k] = miss[k] || new Set(); miss[k].add(from); } });
  W('entries').forEach(e => scan(entryText(e), e.title)); W('events').forEach(v => scan(v.title + ' ' + v.body, v.title)); W('arcs').forEach(a => scan(a.note, a.title));
  const mk = Object.keys(miss).sort();
  return `<div class="vh"><h2>To-do</h2><button class="btn sm" data-act="new" data-t="entries" data-pre='${esc(JSON.stringify({status: 'stub'}))}'>+ Stub</button></div>
   <h3 style="font-size:20px;margin-bottom:10px">Unwritten &amp; in progress · ${ents.length}</h3>
   ${ents.length ? `<div class="cards">${ents.map(e => `<div class="card"><h3>${eBtn(e)}</h3><div class="meta"><span class="badge stub">${esc(e.status)}</span><span>${esc(KINDS[e.kind]?.n || '')}</span></div><p>${esc(e.todo_note || e.summary || 'No note.')}</p><button class="btn ghost sm" data-act="edit" data-t="entries" data-id="${esc(e.id)}">Write it</button></div>`).join('')}</div>` : '<p class="mute">Nothing pending. Mark an article as a stub or draft to see it here.</p>'}
   <h3 style="font-size:20px;margin:24px 0 10px">Red links · ${mk.length}</h3>
   ${mk.length ? `<div class="cards">${mk.map(k => `<div class="card"><h3>${esc(k)}</h3><p>Linked from ${esc([...miss[k]].slice(0, 4).join(', '))}${miss[k].size > 4 ? '…' : ''}</p><button class="btn sm" data-act="newtitle" data-t="${esc(k)}">Create</button></div>`).join('')}</div>` : '<p class="mute">Every link points somewhere.</p>'}`;
}
function vWorld() {
  const w = curWorld(), c = cal();
  return `<div class="vh"><h2>World settings</h2><button class="btn sm" data-act="edit" data-t="worlds" data-id="${esc(w.id)}">Edit name, colour &amp; visibility</button></div>
   <div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">
   <div class="card" style="grid-column:1/-1"><h3>Calendar</h3><p>Months, weekdays and eras for in-world dates. Leave empty if the story uses plain years.</p>
     <form id="calform"><div class="two"><label class="fld"><span>Months — one per line: Name = days</span><textarea id="cMonths" placeholder="Frostmoon = 30&#10;Thaw = 30&#10;Sowing = 31">${esc(c.months.map(m => `${m.name} = ${m.days}`).join('\n'))}</textarea></label>
     <div><label class="fld"><span>Weekdays — comma separated</span><input id="cWeek" value="${esc(c.weekdays.join(', '))}" placeholder="Sunnudagr, Mánadagr, Týsdagr…"></label>
     <label class="fld"><span>Eras — one per line: Name | ABBR | the absolute year that counts as year 1</span><textarea id="cEras" placeholder="Age of Iron | AI | 1&#10;Age of Ash | AA | 1201">${esc(c.eras.map(e => `${e.name} | ${e.abbr || ''} | ${e.start}`).join('\n'))}</textarea></label></div></div>
     <button class="btn sm">Save calendar</button></form></div>
   <div class="card"><h3>Back up</h3><p>Download this whole world — articles, saga, bonds, arcs, maps and pins — as one JSON file.</p><button class="btn sm" data-act="export">Export world</button></div>
   <div class="card"><h3>Import</h3><p>Load a Codex JSON file into this world. Existing articles are kept; matching IDs are updated.</p><input type="file" id="importFile" accept="application/json,.json"><p class="err" id="importMsg"></p></div>
   ${role === 'owner' ? `<div class="card"><h3>Delete world</h3><p>Removes this world and everything in it, for good.</p><button class="btn ghost sm" data-act="del" data-t="worlds" data-id="${esc(w.id)}">Delete ${esc(w.name)}</button></div>` : ''}
   </div>`;
}
function vMembers() {
  const ms = DB.members.slice().sort((a, b) => ({owner: 0, editor: 1, reader: 2}[a.role] - {owner: 0, editor: 1, reader: 2}[b.role]) || String(a.email).localeCompare(b.email));
  return `<div class="vh"><h2>Members</h2></div>
   <div class="card" style="margin-bottom:16px"><h3>Add someone</h3><p>They create an account with Sign in first; then add them here. <b>Editors</b> can write and see everything. <b>Readers</b> see public pages plus anything shared with their groups.</p>
   <form id="memform"><div class="two"><label class="fld"><span>Email</span><input id="mEmail" type="email" required></label><label class="fld"><span>Role</span><select id="mRole"><option value="reader">Reader</option><option value="editor">Editor</option></select></label></div>
   <label class="fld"><span>Groups — comma separated (e.g. patrons, beta readers)</span><input id="mGroups"></label><button class="btn sm">Add member</button> <span class="err" id="memMsg"></span></form></div>
   <table class="list stack"><thead><tr><th>Email</th><th>Role</th><th>Groups</th><th></th></tr></thead><tbody>
   ${ms.map(m => `<tr><td>${esc(m.email || m.user_id)}</td><td>${esc(m.role)}</td><td>${esc((m.groups || []).join(', '))}</td><td>${m.role !== 'owner' ? `<button class="btn ghost sm" data-act="memedit" data-id="${esc(m.user_id)}">Edit</button> <button class="btn ghost sm" data-act="memdel" data-id="${esc(m.user_id)}">Remove</button>` : ''}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------------- render ---------------- */
let raf = 0, loaded = false;
const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
function render() {
  renderHeader(); writeHash();
  const main = $('#main'); if (!loaded) return;
  if (!S.w) { main.innerHTML = `<div class="empty"><h2>Raise your first world</h2><p>${canEdit() ? 'Make a world for each saga. Every world gets its own lore, timeline, calendar, bonds, lineages, arcs and maps.' : mode === 'supabase' && !user ? 'Nothing is public yet. If you have an account, sign in.' : 'Nothing has been published yet.'}</p>${canEdit() ? '<button class="btn" data-act="new" data-t="worlds">Found a world</button>' : ''}</div>`; return; }
  if (document.activeElement?.id === 'q' && S.v === 'lore') { const l = $('#list'); if (l) { const all = W('entries'), e = S.e && E(S.e); l.innerHTML = listHTML(all, S.q.trim().toLowerCase(), e); return; } }
  if ((['todo', 'world'].includes(S.v) && !canEdit()) || (S.v === 'members' && role !== 'owner')) S.v = 'lore';
  const V = {lore: vLore, saga: vSaga, calendar: vCalendar, bonds: vBonds, lineage: vLineage, arcs: vArcs, maps: vMaps, todo: vTodo, world: vWorld, members: vMembers}[S.v] || vLore;
  main.innerHTML = V();
  if (S.v === 'bonds') drawGraph();
}
new ResizeObserver(() => { if (S.v === 'bonds') drawGraph(); }).observe(document.body);

/* ---------------- routing ---------------- */
function writeHash() {
  const id = S.v === 'lore' ? S.e : S.v === 'maps' ? S.map : S.v === 'lineage' ? S.lin : '';
  const h = S.w ? '#/' + [S.w, S.v, id || ''].join('/').replace(/\/+$/, '') : '#/';
  if (location.hash !== h) history.replaceState(null, '', h);
}
function readHash(push) {
  const [w, v, id] = location.hash.replace(/^#\/?/, '').split('/');
  if (w) S.w = w; if (v) S.v = v;
  if (id) { if (S.v === 'lore') S.e = id; else if (S.v === 'maps') S.map = id; else if (S.v === 'lineage') S.lin = id; }
  else if (v === 'lore') S.e = null;
}
function nav(patch) { Object.assign(S, patch); const id = S.v === 'lore' ? S.e : S.v === 'maps' ? S.map : S.v === 'lineage' ? S.lin : ''; const h = '#/' + [S.w, S.v, id || ''].join('/').replace(/\/+$/, ''); if (location.hash !== h) history.pushState(null, '', h); schedule(); }
addEventListener('popstate', () => { readHash(); schedule(); });

/* ---------------- forms ---------------- */
const visFields = [['visibility', 'Who can see this', 'vis'], ['groups', 'Groups (when "Chosen groups") — comma separated', 'tags']];
function spec(t, v) {
  switch (t) {
    case 'worlds': return [['name', 'World name', 'text', 1], ['blurb', 'One-line description', 'text'], ['color', 'Banner colour', 'color'], ['sort', 'Sort order', 'num'], ...visFields];
    case 'entries': { const K = KINDS[v.kind] || KINDS.other; return [['kind', 'Template', 'kind'], ['title', 'Title', 'text', 1], ['f.aka', 'Also known as — comma separated (these also work as [[links]])', 'text'], ['summary', 'One-line summary', 'text'],
      {legend: K.n + ' template', fields: K.f.map(([k, l, ty]) => ['f.' + k, l, ty === 's' ? 'text' : 'area'])},
      ['body', 'Main article — [[Name]] links, ## heading, - list, > quote, **bold**, *italics*', 'long'], ['img', 'Portrait / image', 'image'],
      {legend: 'Organise', fields: [['category', 'Category folder — use / to nest, e.g. Kingdoms/The North', 'text'], ['parent_id', 'Sits under article', 'entry'], ['tags', 'Tags — comma separated', 'tags'], ['sort', 'Sort order', 'num']]},
      {legend: 'Progress', fields: [['status', 'Status', 'status'], ['todo_note', 'To-do note', 'text']]},
      {legend: 'Visibility', fields: [['rev', 'Hide from readers until chapter (blank = always)', 'num'], ...visFields]}]; }
    case 'events': return [['title', 'What happened', 'text', 1], {row: [['ch', 'Chapter', 'num'], ['seq', 'Order within chapter', 'num']]}, ['date', 'In-world date', 'date'], ['when_text', 'Date note (e.g. "the night of the long frost")', 'text'],
      {row: [['kind', 'Kind', 'evkind'], ['importance', 'Importance', 'imp']]}, ['body', 'Details — tag everyone involved with [[Name]]', 'area'], ...visFields];
    case 'rels': return [['a', 'Who', 'entry', 1], ['kind', 'Bond', 'bond'], ['b', 'Toward', 'entry', 1], ['label', 'In a few words (e.g. sworn brothers)', 'text'], {row: [['from_ch', 'From chapter', 'num'], ['to_ch', 'Until chapter (blank = still true)', 'num']]}, ['notes', 'Notes', 'area'], ...visFields];
    case 'arcs': return [['entry_id', 'Character', 'entry', 1], ['ch', 'Chapter', 'num'], ['title', 'Stage (e.g. "Oathbreaker")', 'text', 1], ['note', 'What changes', 'area'], ...visFields];
    case 'maps': return [['title', 'Map name', 'text', 1], ['img', 'Map image', 'image'], ['parent_id', 'Inside map (for zooming in)', 'map'], ['layers', 'Layers — comma separated (e.g. Political, Battles)', 'tags'], ['rev', 'Hide from readers until chapter', 'num'], ...visFields];
    case 'pins': return [['label', 'Label (optional)', 'text'], ['entry_id', 'Opens article', 'entry'], ['submap_id', 'Zooms into map', 'map'], ['layer', 'Layer', 'layer'], ...visFields];
  }
  return [];
}
let M = null;
const getv = (v, k) => k.startsWith('f.') ? (v.fields || {})[k.slice(2)] : v[k];
function fieldHTML([k, l, ty, req], v) {
  const val = getv(v, k) ?? '', id = 'f_' + k.replace('.', '__');
  const ents = DB.entries.filter(e => e.world_id === S.w).sort((a, b) => String(a.title).localeCompare(b.title));
  const opts = (list, cur) => list.map(([a, b]) => `<option value="${esc(a)}"${String(cur) === String(a) ? ' selected' : ''}>${esc(b)}</option>`).join('');
  let inp;
  switch (ty) {
    case 'color': return `<div class="fld"><span>${esc(l)}</span><div class="swatches">${COLORS.map(c => `<button type="button" class="sw" style="background:${c}" data-act="sw" data-c="${c}" aria-pressed="${val === c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>`;
    case 'image': return `<div class="fld"><span>${esc(l)}</span><div class="imgp"><span class="pv" id="pv_${k}" style="${val ? `background-image:url('${safeImg(val)}')` : ''}"></span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-img="${k}" aria-label="${esc(l)}"></div><input type="hidden" id="${id}" value="${esc(val)}"><small class="err" id="e_${k}"></small>${val ? ` <button type="button" class="wl" data-act="clearimg" data-k="${k}">Remove image</button>` : ''}</div>`;
    case 'date': { const d = val || {}, c = cal(); return `<fieldset><legend>${esc(l)}</legend><div class="two"><label class="fld"><span>Year</span><input id="f_date_y" type="number" value="${esc(d.y ?? '')}"></label>
      <label class="fld"><span>Month</span>${c.months.length ? `<select id="f_date_m"><option value="">—</option>${c.months.map((m, i) => `<option value="${i + 1}"${+d.m === i + 1 ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select>` : `<input id="f_date_m" type="number" min="1" value="${esc(d.m ?? '')}">`}</label>
      <label class="fld"><span>Day</span><input id="f_date_d" type="number" min="1" value="${esc(d.d ?? '')}"></label></div></fieldset>`; }
    case 'long': case 'area': inp = `<textarea id="${id}" class="${ty}">${esc(val)}</textarea>`; break;
    case 'kind': inp = `<select id="${id}" data-rekind>${opts(KORDER.map(x => [x, KINDS[x].n]), val)}</select>`; break;
    case 'bond': inp = `<select id="${id}">${opts(Object.entries(BONDS).map(([a, [b]]) => [a, b]), val)}</select>`; break;
    case 'evkind': inp = `<select id="${id}">${opts(Object.entries(EVK), val)}</select>`; break;
    case 'imp': inp = `<select id="${id}">${opts([[1, 'Minor'], [2, 'Normal'], [3, 'Major']], val || 2)}</select>`; break;
    case 'status': inp = `<select id="${id}">${opts([['done', 'Complete'], ['draft', 'Draft'], ['stub', 'Stub — still to write']], val || 'done')}</select>`; break;
    case 'vis': inp = `<select id="${id}">${opts(Object.entries(VIS), val || 'public')}</select>`; break;
    case 'entry': inp = `<select id="${id}"><option value="">${req ? 'Choose…' : '— none —'}</option>${opts(ents.filter(e => e.id !== v.id).map(e => [e.id, e.title]), val)}</select>`; break;
    case 'map': inp = `<select id="${id}"><option value="">— none —</option>${opts(DB.maps.filter(m => m.world_id === S.w && m.id !== v.id).map(m => [m.id, m.title]), val)}</select>`; break;
    case 'layer': { const m = IX.maps[v.map_id || S.map]; inp = `<input id="${id}" list="layerlist" value="${esc(val)}"><datalist id="layerlist">${(m?.layers || []).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`; break; }
    case 'tags': inp = `<input id="${id}" value="${esc(Array.isArray(val) ? val.join(', ') : val)}">`; break;
    default: inp = `<input id="${id}" type="${ty === 'num' ? 'number' : 'text'}"${ty === 'num' ? ' inputmode="numeric"' : ''} value="${esc(val)}">`;
  }
  return `<label class="fld"><span>${esc(l)}</span>${inp}</label>`;
}
function formBody(t, v) {
  return spec(t, v).map(s => s.legend ? (s.fields.length ? `<fieldset><legend>${esc(s.legend)}</legend>${s.fields.map(f => fieldHTML(f, v)).join('')}</fieldset>` : '') : s.row ? `<div class="two">${s.row.map(f => fieldHTML(f, v)).join('')}</div>` : fieldHTML(s, v)).join('');
}
const NAMES = {worlds: 'world', entries: 'article', events: 'event', rels: 'bond', arcs: 'arc stage', maps: 'map', pins: 'pin'};
function openForm(t, id, pre) {
  const it = id ? IX[t][id] : null;
  const v = JSON.parse(JSON.stringify({...(pre || {}), ...(it || {})}));
  if (t === 'entries') { v.kind = v.kind || 'character'; v.fields = v.fields || {}; v.status = v.status || 'done'; }
  if (t === 'worlds' && !v.color) v.color = COLORS[DB.worlds.length % COLORS.length];
  if (t === 'rels' && !v.kind) v.kind = 'ally';
  M = {t, id, v};
  $('#dlg').innerHTML = `<h2>${id ? 'Edit' : 'New'} ${NAMES[t]}</h2><form id="frm">${formBody(t, v)}<p class="err" id="ferr"></p><div class="acts"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn" id="savebtn">Save</button></div></form>`;
  $('#modal').classList.add('on'); $('#dlg').scrollTop = 0;
  setTimeout(() => $('#dlg [id^=f_]:not([type=hidden])')?.focus(), 30);
}
function collect() {
  const {t, v} = M; const o = JSON.parse(JSON.stringify(v));
  const flat = spec(t, v).flatMap(s => s.legend ? s.fields : s.row ? s.row : [s]);
  for (const [k, , ty] of flat) {
    if (ty === 'color') continue;
    if (ty === 'date') { const y = num($('#f_date_y')?.value), m = num($('#f_date_m')?.value), d = num($('#f_date_d')?.value); o.date = y == null ? null : {y, ...(m != null ? {m} : {}), ...(d != null ? {d} : {})}; continue; }
    const el = $('#f_' + k.replace('.', '__')); if (!el) continue;
    let val = el.value;
    if (ty === 'num' || ty === 'imp') val = val === '' ? null : +val;
    else if (ty === 'tags') val = val.split(',').map(s => s.trim()).filter(Boolean);
    else if (['entry', 'map'].includes(ty)) val = val || null;
    else val = val.trim();
    if (k.startsWith('f.')) { o.fields = o.fields || {}; if (val) o.fields[k.slice(2)] = val; else delete o.fields[k.slice(2)]; }
    else o[k] = val;
  }
  return o;
}
function closeForm() { $('#modal').classList.remove('on'); M = null; }
function confirmBox(txt, yes, label = 'Delete') { M = {confirm: yes}; $('#dlg').innerHTML = `<h2>Are you sure?</h2><p>${esc(txt)}</p><div class="acts"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" data-act="yes">${esc(label)}</button></div>`; $('#modal').classList.add('on'); }
async function submit() {
  const {t, id} = M; const o = collect(); const err = $('#ferr');
  const req = {worlds: 'name', entries: 'title', events: 'title', arcs: 'title', maps: 'title'}[t];
  if (req && !o[req]) { err.textContent = 'Give it a name first.'; return; }
  if (t === 'rels' && (!o.a || !o.b)) { err.textContent = 'Choose both sides of the bond.'; return; }
  if (t === 'rels' && o.a === o.b) { err.textContent = 'A bond needs two different people.'; return; }
  if (t === 'arcs' && !o.entry_id) { err.textContent = 'Choose the character.'; return; }
  if (t === 'pins' && !o.label && !o.entry_id && !o.submap_id) { err.textContent = 'Link the pin to an article or map, or give it a label.'; return; }
  if (t === 'entries' && o.parent_id === id) o.parent_id = null;
  if (!id) { o.id = uid(); o.created_at = now(); if (t !== 'worlds') o.world_id = S.w; }
  o.updated_at = now(); o.visibility = o.visibility || 'public'; o.groups = o.groups || [];
  $('#savebtn').disabled = true;
  try {
    await store.put(t, o); reindex();
    if (t === 'worlds' && !id) { S.w = o.id; S.v = 'lore'; S.e = null; }
    if (t === 'entries') { S.e = o.id; S.v = 'lore'; }
    if (t === 'maps') S.map = o.id;
    closeForm(); toast('Saved'); nav({});
  } catch (x) { err.textContent = 'Could not save: ' + (x?.message || x); $('#savebtn').disabled = false; }
}

/* ---------------- import / export ---------------- */
function exportWorld() {
  const w = curWorld(); const pick = t => DB[t].filter(r => r.world_id === w.id);
  const data = {codex: 1, exported: now(), world: w, entries: pick('entries'), events: pick('events'), rels: pick('rels'), arcs: pick('arcs'), maps: pick('maps'), pins: pick('pins')};
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}));
  a.download = String(w.name).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '-codex.json'; document.body.appendChild(a); a.click(); a.remove();
}
const isUUID = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ''));
async function importWorld(json) {
  const w = curWorld(); const map = {};
  const idFor = old => { if (old == null || old === '') return null; if (!map[old]) map[old] = isUUID(old) ? old : uid(); return map[old]; };
  const arr = k => Array.isArray(json[k]) ? json[k] : [];
  const titleIx = {}; DB.entries.filter(e => e.world_id === w.id).forEach(e => titleIx[String(e.title).toLowerCase()] = e.id);
  arr('entries').forEach(e => { e.id = idFor(e.id || uid()); titleIx[String(e.title || '').toLowerCase()] = e.id; });
  const byTitle = t => t ? titleIx[String(t).toLowerCase()] || null : null;
  const base = r => ({...r, world_id: w.id, visibility: ['public', 'group', 'secret'].includes(r.visibility) ? r.visibility : 'public', groups: Array.isArray(r.groups) ? r.groups : [], created_at: r.created_at || now(), updated_at: now()});
  const entries = arr('entries').map(e => base({id: e.id, kind: KINDS[e.kind] ? e.kind : 'other', title: String(e.title || 'Untitled'), summary: e.summary || null, body: e.body || null, fields: e.fields || {}, tags: Array.isArray(e.tags) ? e.tags : [], category: e.category || null, parent_id: e.parent_id ? idFor(e.parent_id) : byTitle(e.parent_title), img: e.img || null, rev: num(e.rev), status: ['done', 'draft', 'stub'].includes(e.status) ? e.status : 'done', todo_note: e.todo_note || null, sort: num(e.sort) || 0, visibility: e.visibility, groups: e.groups}));
  const maps = arr('maps').map(m => base({id: idFor(m.id || uid()), title: String(m.title || 'Map'), img: m.img || null, parent_id: m.parent_id ? idFor(m.parent_id) : null, layers: Array.isArray(m.layers) ? m.layers : [], rev: num(m.rev), visibility: m.visibility, groups: m.groups}));
  const events = arr('events').map(v => base({id: idFor(v.id || uid()), title: String(v.title || 'Event'), ch: num(v.ch), seq: num(v.seq), date: v.date || null, when_text: v.when_text || null, kind: v.kind || null, importance: num(v.importance) || 2, body: v.body || null, visibility: v.visibility, groups: v.groups}));
  const rels = arr('rels').map(r => base({id: idFor(r.id || uid()), a: r.a ? idFor(r.a) : byTitle(r.a_title), b: r.b ? idFor(r.b) : byTitle(r.b_title), kind: BONDS[r.kind] ? r.kind : 'other', label: r.label || null, from_ch: num(r.from_ch), to_ch: num(r.to_ch), notes: r.notes || null, visibility: r.visibility, groups: r.groups})).filter(r => r.a && r.b);
  const arcs = arr('arcs').map(a => base({id: idFor(a.id || uid()), entry_id: a.entry_id ? idFor(a.entry_id) : byTitle(a.entry_title), ch: num(a.ch), title: String(a.title || 'Stage'), note: a.note || null, visibility: a.visibility, groups: a.groups})).filter(a => a.entry_id);
  const pins = arr('pins').map(p => base({id: idFor(p.id || uid()), map_id: idFor(p.map_id), x: +p.x || 0, y: +p.y || 0, label: p.label || null, entry_id: p.entry_id ? idFor(p.entry_id) : byTitle(p.entry_title), submap_id: p.submap_id ? idFor(p.submap_id) : null, layer: p.layer || null, visibility: p.visibility, groups: p.groups})).filter(p => p.map_id);
  const levels = rows => { const done = new Set(DB[rows === entries ? 'entries' : 'maps'].map(r => r.id)), out = []; let left = rows.slice(), guard = 0; while (left.length && guard++ < 50) { const lvl = left.filter(r => !r.parent_id || done.has(r.parent_id) || !rows.find(x => x.id === r.parent_id)); if (!lvl.length) { lvl.push(...left.map(r => ({...r, parent_id: null}))); } lvl.forEach(r => done.add(r.id)); out.push(lvl); left = left.filter(r => !lvl.find(x => x.id === r.id)); } return out; };
  for (const lvl of levels(entries)) await store.bulk('entries', lvl);
  for (const lvl of levels(maps)) await store.bulk('maps', lvl);
  if (events.length) await store.bulk('events', events);
  if (rels.length) await store.bulk('rels', rels);
  if (arcs.length) await store.bulk('arcs', arcs);
  if (pins.length) await store.bulk('pins', pins);
  if (json.world && json.world.calendar && !(w.calendar?.months || []).length) await store.put('worlds', {...w, calendar: json.world.calendar, updated_at: now()});
  await store.load(); reindex();
  return `${entries.length} articles, ${events.length} events, ${rels.length} bonds, ${arcs.length} arc stages, ${maps.length} maps, ${pins.length} pins`;
}

/* ---------------- auth ---------------- */
function signinBox(msg = '') {
  M = {auth: true};
  $('#dlg').innerHTML = `<h2>Sign in</h2><p class="mute">Readers can browse public pages without an account. Sign in to edit, or to see pages shared with your group.</p>
   <form id="authform"><label class="fld"><span>Email</span><input id="aEmail" type="email" autocomplete="email" required></label>
   <label class="fld"><span>Password</span><input id="aPass" type="password" autocomplete="current-password" minlength="8" required></label>
   <p class="err" id="aMsg">${esc(msg)}</p>
   <div class="acts"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn ghost" data-act="signup">Create account</button><button class="btn">Sign in</button></div></form>`;
  $('#modal').classList.add('on'); setTimeout(() => $('#aEmail')?.focus(), 30);
}
async function afterAuth() {
  role = 'reader'; myGroups = [];
  if (user) {
    try { await client.rpc('claim_owner'); } catch (e) {}
    const { data } = await client.from('members').select('role,groups').eq('user_id', user.id).maybeSingle();
    if (data) { role = data.role; myGroups = data.groups || []; }
  }
  await store.load(); reindex(); loaded = true; schedule();
}

/* ---------------- events ---------------- */
document.addEventListener('click', async ev => {
  if (ev.target.id === 'modal') { closeForm(); return; }
  if (S.pinMode && ev.target.id === 'mapimg') { const r = ev.target.getBoundingClientRect(); openForm('pins', null, {map_id: S.map, x: +((ev.clientX - r.left) / r.width * 100).toFixed(2), y: +((ev.clientY - r.top) / r.height * 100).toFixed(2)}); return; }
  const t = ev.target.closest('[data-act]');
  if (!t) { if (S.pin && !ev.target.closest('.pop')) { S.pin = null; schedule(); } return; }
  const d = t.dataset;
  try {
    switch (d.act) {
      case 'tab': S.pin = null; S.pinMode = false; nav({v: d.v}); return;
      case 'open': S.pin = null; nav({v: 'lore', e: d.id}); scrollTo({top: 0}); return;
      case 'back': nav({e: null}); return;
      case 'lmode': S.lmode = d.m; break;
      case 'kind': S.kind = d.k; break;
      case 'kindgo': S.lmode = 'type'; S.kind = d.k; break;
      case 'sort': S.sort = d.s; break;
      case 'year': S.calYear = (S.calYear || 0) + +d.d; break;
      case 'map': S.pin = null; nav({v: 'maps', map: d.id}); return;
      case 'pin': S.pin = S.pin === d.id ? null : d.id; break;
      case 'pinmode': S.pinMode = !S.pinMode; S.pin = null; break;
      case 'layer': S.layersOff.has(d.l) ? S.layersOff.delete(d.l) : S.layersOff.add(d.l); break;
      case 'lineage': nav({v: 'lineage', lin: d.id}); return;
      case 'preview': S.preview = !S.preview; break;
      case 'new': openForm(d.t, null, d.pre ? JSON.parse(d.pre) : (d.t === 'pins' ? {map_id: S.map} : null)); return;
      case 'newtitle': openForm('entries', null, {title: d.t, status: 'stub'}); return;
      case 'child': { const p = E(d.id); openForm('entries', null, {parent_id: d.id, category: p?.category || null, kind: p?.kind === 'location' ? 'location' : 'other'}); return; }
      case 'edit': openForm(d.t, d.id); return;
      case 'del': { const it = IX[d.t][d.id]; confirmBox(`Delete “${it.title || it.name || it.label || 'this ' + NAMES[d.t]}”?${d.t === 'worlds' ? ' Every article, event, bond and map in it goes too.' : ''} This can't be undone.`, async () => { await store.del(d.t, d.id); reindex(); if (d.t === 'entries' && S.e === d.id) S.e = null; if (d.t === 'pins') S.pin = null; if (d.t === 'worlds') S.w = null; toast('Deleted'); nav({}); }); return; }
      case 'yes': { const f = M.confirm; closeForm(); await f(); return; }
      case 'close': closeForm(); return;
      case 'sw': M.v.color = d.c; $$('.sw').forEach(s => s.setAttribute('aria-pressed', s === t)); return;
      case 'clearimg': $('#f_' + d.k).value = ''; $('#pv_' + d.k).style.backgroundImage = ''; t.remove(); return;
      case 'export': exportWorld(); return;
      case 'signin': signinBox(); return;
      case 'signup': { const em = $('#aEmail').value.trim(), pw = $('#aPass').value; if (!em || pw.length < 8) { $('#aMsg').textContent = 'Enter an email and a password of at least 8 characters.'; return; } const { data, error } = await client.auth.signUp({email: em, password: pw, options: {emailRedirectTo: location.origin}}); if (error) { $('#aMsg').textContent = error.message; return; } $('#aMsg').textContent = data.session ? '' : 'Account created. Check your email to confirm it, then sign in.'; if (data.session) closeForm(); return; }
      case 'signout': await client.auth.signOut(); toast('Signed out'); return;
      case 'memdel': { const m = DB.members.find(x => x.user_id === d.id); confirmBox(`Remove ${m.email}? They keep their account but lose access to editing and group pages.`, async () => { const { error } = await client.from('members').delete().eq('user_id', d.id); if (error) throw error; await store.load(); schedule(); }, 'Remove'); return; }
      case 'memedit': { const m = DB.members.find(x => x.user_id === d.id); $('#mEmail').value = m.email || ''; $('#mRole').value = m.role; $('#mGroups').value = (m.groups || []).join(', '); $('#mEmail').focus(); return; }
    }
  } catch (x) { toast('Something went wrong: ' + (x?.message || x)); }
  schedule();
});
document.addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target;
  try {
    if (f.id === 'frm' && M?.t) return submit();
    if (f.id === 'authform') { const { error } = await client.auth.signInWithPassword({email: $('#aEmail').value.trim(), password: $('#aPass').value}); if (error) { $('#aMsg').textContent = error.message; return; } closeForm(); return; }
    if (f.id === 'calform') {
      const months = $('#cMonths').value.split('\n').map(l => l.split(/=|,/)).filter(p => p[0].trim()).map(([n, dd]) => ({name: n.trim(), days: Math.max(1, Math.min(99, parseInt(dd) || 30))}));
      const weekdays = $('#cWeek').value.split(',').map(s => s.trim()).filter(Boolean);
      const eras = $('#cEras').value.split('\n').map(l => l.split('|').map(s => s.trim())).filter(p => p[0]).map(([n, a, s]) => ({name: n, abbr: a || '', start: parseInt(s) || 0}));
      await store.put('worlds', {...curWorld(), calendar: {months, weekdays, eras}, updated_at: now()}); reindex(); toast('Calendar saved'); schedule(); return;
    }
    if (f.id === 'memform') {
      const msg = $('#memMsg'); msg.textContent = 'Adding…';
      const { data, error } = await client.rpc('add_member', {p_email: $('#mEmail').value, p_role: $('#mRole').value, p_groups: $('#mGroups').value.split(',').map(s => s.trim()).filter(Boolean)});
      if (error) { msg.textContent = error.message; return; }
      if (data === 'no_account') { msg.textContent = 'No account with that email yet — ask them to tap Sign in → Create account first.'; return; }
      msg.textContent = ''; f.reset(); await store.load(); toast('Member saved'); schedule(); return;
    }
  } catch (x) { toast('Something went wrong: ' + (x?.message || x)); }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && M) closeForm(); });
document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'q') { S.q = el.value; const l = $('#list'); if (l) l.innerHTML = listHTML(W('entries'), S.q.trim().toLowerCase(), S.e && E(S.e)); }
  if (el.id === 'relCh') { S.relCh = +el.value; $('#relChN').textContent = S.relCh; $('#rellist').innerHTML = relList(); drawGraph(); }
});
document.addEventListener('change', async ev => {
  const el = ev.target;
  if (el.id === 'world') { el.blur(); S.layersOff.clear(); nav({w: el.value, e: null, map: null, relCh: null, tlEntry: '', calYear: null, lin: null}); }
  if (el.id === 'upto') { upto[S.w] = el.value; ls('codex-upto', JSON.stringify(upto)); S.relCh = null; schedule(); }
  if (el.id === 'tlEntry') { S.tlEntry = el.value; schedule(); }
  if (el.id === 'linSel') nav({lin: el.value});
  if (el.id === 'calYear') { S.calYear = num(el.value) ?? S.calYear; schedule(); }
  if (el.id === 'calJump' && el.value) { S.calYear = +el.value; schedule(); }
  if (el.matches('[data-rekind]') && M?.t === 'entries') { const o = collect(); o.kind = el.value; M.v = o; $('#frm').innerHTML = formBody('entries', o) + `<p class="err" id="ferr"></p><div class="acts"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn" id="savebtn">Save</button></div>`; }
  if (el.dataset.img) {
    const k = el.dataset.img, file = el.files[0]; if (!file) return; const er = $('#e_' + k); er.textContent = 'Uploading…';
    try { const url = await store.upload(file); $('#f_' + k).value = url; $('#pv_' + k).style.backgroundImage = `url('${safeImg(url)}')`; er.textContent = ''; } catch (x) { er.textContent = x?.message || 'Upload failed'; }
  }
  if (el.id === 'importFile' && el.files[0]) {
    const msg = $('#importMsg'); msg.textContent = 'Importing…';
    try { const json = JSON.parse(await el.files[0].text()); const res = await importWorld(json); toast('Imported ' + res); schedule(); } catch (x) { msg.textContent = 'Import failed: ' + (x?.message || x); }
  }
});
let tt; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); }

/* ---------------- boot ---------------- */
async function boot() {
  readHash();
  let cfg = (window.CODEX_CONFIG && window.CODEX_CONFIG.url) ? window.CODEX_CONFIG : null;
  if (!cfg) { try { const r = await fetch('/api/config', {cache: 'no-store'}); if (r.ok && /json/.test(r.headers.get('content-type') || '')) cfg = await r.json(); } catch (e) {} }
  if (cfg && cfg.url && cfg.key && window.supabase) {
    mode = 'supabase'; store = SupaStore;
    client = window.supabase.createClient(cfg.url, cfg.key, {auth: {persistSession: true, autoRefreshToken: true}});
    const { data } = await client.auth.getSession(); user = data.session?.user || null;
    client.auth.onAuthStateChange((evt, session) => { const nu = session?.user || null; if ((nu?.id || null) !== (user?.id || null)) { user = nu; afterAuth().catch(x => toast(x.message)); } });
    await afterAuth();
  } else {
    mode = 'local'; store = LocalStore; role = 'owner';
    await store.load(); reindex(); loaded = true; schedule();
  }
}
boot().catch(x => { $('#main').innerHTML = `<p class="status">Couldn’t open the codex: ${esc(x?.message || x)}</p>`; });
})();
