'use strict';
const N = window.BabyNative || null, MIN = 6e4, STD = 36e5, $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const VERTR = {g:'Gut vertragen', n:'Mag es nicht', u:'Bin unsicher', r:'Nicht vertragen'};
const VERSION = $('meta[name=app-version]').content;
const neuId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const p2 = n => String(n).padStart(2, '0');
const PFAD = {
 mond:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
 sonne:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>',
 flasche:'<path d="M10 2h4v3h-4zM8 5h8M9 5c0 2-2 2.5-2 5v10a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V10c0-2.500-2-3-2-5M7 12h4M7 16h4"/>',
 windel:'<path d="M3 6h18v4c0 5-4 9-9 9s-9-4-9-9zM3 10c4 0 6 3 6 8M21 10c-4 0-6 3-6 8"/>',
 pille:'<path d="M10.500 20.500a5 5 0 0 1-7-7l7-7a5 5 0 0 1 7 7zM7 10l7 7"/>',
 buch:'<path d="M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>',
 verlauf:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 rad:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 termin:'<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
 herz:'<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/>',
 waage:'<path d="M4 20V9l8-5 8 5v11zM8 16a4 4 0 0 1 8 0zM12 16l1.500-2.500"/>',
 loeffel:'<path d="M12 12v9M12 12c-2.500 0-4-2-4-4.500S9.500 3 12 3s4 2 4 4.500S14.500 12 12 12z"/>',
 kacheln:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
 links:'<path d="M15 5l-7 7 7 7"/>',
 liste:'<path d="M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M12 6h8M12 12h8M12 18h8"/>',
 zahn:'<path d="M7 3c-3 0-4 2.500-3.500 5.500S5 13 5.500 16 6.500 21 8 21s1.500-6 4-6 2.500 6 4 6 2-2 2.500-5 1.500-4.500 2-7.500S20 3 17 3s-3 1-5 1-2-1-5-1z"/>',
 stift:'<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
 thermo:'<path d="M14 14V5a2 2 0 0 0-4 0v9a4 4 0 1 0 4 0zM12 9v8"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', haken:'<path d="M5 13l4 4L19 7"/>'
};
const ic = n => LOOK[D.cfg.design] && SYMBOL[n] ? `<span class="i sy sy-${SYMBOL[n]}" aria-hidden="true"></span>` : `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${PFAD[n]}</svg>`;

/* ---------- Daten ---------- */
// Das gewählte Kind liegt direkt in D (gleiches Format wie früher), weitere Kinder in D.andere.
const FELDER = ['kid', 'baby', 'still', 'ev', 'meds', 'done', 'abst', 'mess', 'notiz', 'male', 'kost', 'term', 'zahn'];
const KIND = () => ({kid:neuId(), baby:null, still:null, ev:[], meds:[], done:{}, abst:{essen:0, windel:0}, mess:[], notiz:[], male:[], kost:[], term:[], zahn:{}});
const LEER = () => ({v:1, ...KIND(), andere:[], listen:startListen(), milch:[], ich:{ev:[], meds:[], wasser:{tag:'', n:0}, stim:{}}, cfg:{essen:0, windel:0, rS:true, rE:true, rW:true, rM:true, still:true, ruhe:true, widget:true, auto:true, von:'21:00', bis:'06:00', thema:'auto', design:'mond'}});
const nurKind = o => Object.fromEntries(FELDER.map(f => [f, o[f]]));
const istZeit = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s), istTag = s => /^\d{4}-\d\d-\d\d$/.test(s);
function normKind(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.ev) || !Array.isArray(o.meds)) return null;
  const l = KIND(), zahl = Number.isFinite, liste = (x, ok, neu) => (Array.isArray(x) ? x : []).filter(e => e && zahl(e.a) && ok(e)).map(e => ({id:String(e.id || neuId()), a:e.a, ...neu(e)})), txt = (x, n) => String(x || '').slice(0, n);
  if (/^[a-z0-9]{4,30}$/.test(o.kid || '')) l.kid = o.kid;
  if (o.baby && istTag(o.baby.geb)) l.baby = {name:txt(o.baby.name || 'Baby', 40), geb:o.baby.geb};
  l.ev = o.ev.filter(e => e && ['s','e','w','m','f'].includes(e.t) && zahl(e.a) && (e.t !== 'f' || (e.c >= 34 && e.c <= 43))).map(e => ({...e, id:String(e.id || neuId()), b: zahl(e.b) ? e.b : null}));
  l.meds = o.meds.filter(m => m && m.name && (m.art === 'fest' ? Array.isArray(m.zeiten) && m.zeiten.length && m.zeiten.every(istZeit) && istTag(m.start) : m.abstand > 0 && m.max > 0))
    .map(m => ({...m, id:String(m.id || neuId()), alle:Math.max(1, parseInt(m.alle) || 1), ende: istTag(m.ende || '') ? m.ende : '', neu: m.neu || 0}));
  const st = o.still;
  if (st && ['li','re'].includes(st.k) && [st.a, st.seit, st.li, st.re].every(zahl)) l.still = {a:st.a, k:st.k, seit:st.seit, li:st.li, re:st.re};
  if (o.done && typeof o.done === 'object') l.done = o.done;
  const ab = o.abst || o.cfg || {};
  for (const f of ['essen', 'windel']) if (zahl(ab[f]) && ab[f] > 0) l.abst[f] = ab[f];
  l.mess = liste(o.mess, e => e.kg > 0 || e.cm > 0 || e.ku > 0, e => ({kg:+e.kg || 0, cm:+e.cm || 0, ku:+e.ku || 0}));
  l.notiz = liste(o.notiz, e => e.n, e => ({n:txt(e.n, 1000), ok:!!e.ok}));
  l.male = liste(o.male, e => e.n, e => ({n:txt(e.n, 80), f:/^[a-z0-9]{4,30}$/.test(e.f || '') ? e.f : ''}));
  l.term = liste(o.term, e => e.n, e => ({n:txt(e.n, 60), ort:txt(e.ort, 100), vor:VOR[e.vor] ? e.vor : 'b'}));
  for (const [z, t] of Object.entries(o.zahn || {})) if (ALLE_Z.includes(z) && zahl(t)) l.zahn[z] = t;
  l.kost = liste(o.kost, e => e.n, e => ({n:txt(e.n, 60), v:VERTR[e.v] ? e.v : 'g', txt:txt(e.txt, 300)}));
  return l;
}
function normal(o) {
  const k = normKind(o); if (!k) return null;
  const l = {...LEER(), ...k};
  l.andere = (Array.isArray(o.andere) ? o.andere : []).map(normKind).filter(x => x && x.baby && x.kid !== l.kid);
  normMehr(l, o);
  if (o.cfg) for (const f in l.cfg) if (typeof o.cfg[f] === typeof l.cfg[f]) l.cfg[f] = o.cfg[f];
  if (!DESIGNS[l.cfg.design]) l.cfg.design = 'mond'; // auch für das frühere „Schlicht“
  return l;
}
function laden() {
  for (const f of [() => N && N.laden(), () => N && N.ladenAlt(), () => localStorage.getItem('babytakt')]) {
    try { const d = normal(JSON.parse(f() || 'null')); if (d) return d; } catch (e) {}
  }
  return LEER();
}
let D = laden();
function speichern() {
  D.ev.sort((x, y) => y.a - x.a);
  for (const f of ['mess', 'male', 'kost', 'notiz']) D[f].sort((x, y) => y.a - x.a);
  D.ich.ev.sort((x, y) => y.a - x.a);
  const j = JSON.stringify(D);
  let ok = true;
  try { localStorage.setItem('babytakt', j); } catch (e) { ok = !!N; }
  if (N && !N.speichern(j)) ok = false;
  if (!ok) melden('Speichern hat nicht geklappt. Ist der Speicher voll?');
  if (ok && D.baby && D.cfg.auto && kann('autoSichern')) N.autoSichern(j);
  planen(); zeigen();
  return ok;
}

/* ---------- Zeit ---------- */
const tagVon = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const plusTage = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const vonIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const uhr = t => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const lokal = t => iso(t) + 'T' + uhr(t);
const dat = (t, j) => new Date(t).toLocaleDateString('de-DE', {day:'numeric', month:'long', ...(j ? {year:'numeric'} : {})});
const tagName = t => { const h = tagVon(Date.now()), d = tagVon(t); return d === h ? 'Heute' : d === plusTage(h, -1) ? 'Gestern' : d === plusTage(h, 1) ? 'Morgen' : new Date(t).toLocaleDateString('de-DE', {weekday:'long', day:'numeric', month:'long'}); };
const dauer = ms => { const m = Math.max(0, Math.round(ms / MIN)); if (m < 60) return m + ' Min'; if (m < 2880) return Math.floor(m / 60) + ' Std' + (m % 60 ? ' ' + m % 60 + ' Min' : ''); return Math.floor(m / 1440) + ' Tage'; };
const kurz = ms => { const m = Math.max(0, Math.round(ms / MIN)); return m < 60 ? m + ' Min' : Math.floor(m / 60) + ':' + p2(m % 60) + ' h'; };
function plusMonate(t, n) { const d = new Date(t), z = new Date(d.getFullYear(), d.getMonth() + n, 1), l = new Date(z.getFullYear(), z.getMonth() + 1, 0).getDate(); z.setDate(Math.min(d.getDate(), l)); return z.getTime(); }
function alter(jetzt = Date.now()) {
  const g = vonIso(D.baby.geb), h = tagVon(jetzt), a = new Date(g), b = new Date(h);
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (plusMonate(g, m) > h) m--;
  m = Math.max(0, m);
  return {m, t:Math.round((h - plusMonate(g, m)) / 864e5), ges:Math.round((h - g) / 864e5)};
}
const wort = (n, e, m) => n + ' ' + (n === 1 ? e : m);
function alterText() {
  const {m, t, ges} = alter();
  if (ges === 0) return 'Heute geboren';
  if (m < 1) return ges < 14 ? wort(ges, 'Tag', 'Tage') + ' alt' : wort(Math.floor(ges / 7), 'Woche', 'Wochen') + (ges % 7 ? ' und ' + wort(ges % 7, 'Tag', 'Tage') : '') + ' alt';
  if (m && m % 12 === 0 && t === 0) return `Heute ${wort(m / 12, 'Jahr', 'Jahre')} alt. Alles Gute!`;
  const j = Math.floor(m / 12), r = m % 12, x = [];
  if (j) x.push(wort(j, 'Jahr', 'Jahre'));
  if (r) x.push(wort(r, 'Monat', 'Monate'));
  if (t) x.push(wort(t, 'Tag', 'Tage'));
  return x.join(', ') + ' alt';
}
const alterAm = t => { const {m, t:d, ges} = alter(t), j = Math.floor(m / 12); if (!ges) return 'am Tag der Geburt'; return 'mit ' + (m < 1 ? wort(ges, 'Tag', 'Tagen') : m < 24 ? wort(m, 'Monat', 'Monaten') + (d ? ' und ' + wort(d, 'Tag', 'Tagen') : '') : wort(j, 'Jahr', 'Jahren') + (m % 12 ? ' und ' + wort(m % 12, 'Monat', 'Monaten') : '')); };
const stufe = (tab, m) => tab.filter(x => x[0] <= m).pop();

/* ---------- Vorhersagen ---------- */
const letzte = t => D.ev.find(e => e.t === t && (t !== 's' || e.b));
const laeuft = () => D.ev.find(e => e.t === 's' && !e.b);
function wachzeit() {
  const [, lo, hi] = stufe(WACH, alter().m), mitte = (lo + hi) / 2, seit = Date.now() - 7 * 864e5;
  const s = D.ev.filter(e => e.t === 's' && e.a > seit).sort((x, y) => x.a - y.a), l = [];
  for (let i = 1; i < s.length; i++) if (s[i - 1].b) { const g = (s[i].a - s[i - 1].b) / MIN; if (g >= lo * .6 && g <= hi * 1.5) l.push(g); }
  if (l.length < 5) return {min:mitte, lo, hi, gelernt:false};
  l.sort((x, y) => x - y);
  return {min:Math.min(hi, Math.max(lo, (mitte + l[l.length >> 1]) / 2)), lo, hi, gelernt:true};
}
function inRuhe(t) { const {von, bis} = D.cfg, u = uhr(t); return von <= bis ? u >= von && u < bis : u >= von || u < bis; }
const essenMin = () => D.abst.essen || stufe(ESSEN, alter().m)[1], windelMin = () => D.abst.windel || stufe(WINDEL, alter().m)[1];
// Übliche Schlafzeiten: Uhrzeiten, zu denen das Baby in den letzten 10 Tagen an mehreren Tagen eingeschlafen ist.
const abst = (a, b) => { const d = Math.abs(a - b) % 1440; return Math.min(d, 1440 - d); };
const mittig = l => [...l].sort((a, b) => a - b)[l.length >> 1];
function gewohnheit() {
  const seit = plusTage(tagVon(Date.now()), -10);
  let l = D.ev.filter(e => e.t === 's' && e.b && e.a >= seit && e.b - e.a >= 10 * MIN).map(e => { const d = new Date(e.a); return {u:d.getHours() * 60 + d.getMinutes(), tag:tagVon(e.a), d:(e.b - e.a) / MIN}; });
  const tage = new Set(l.map(x => x.tag)).size, noetig = Math.max(3, Math.ceil(tage * .5)), zeiten = [];
  while (tage >= 3) {
    let best = null;
    for (let c = 0; c < 1440; c += 5) {
      const g = l.filter(x => abst(x.u, c) <= 45), n = new Set(g.map(x => x.tag)).size, s = g.reduce((a, x) => a + abst(x.u, c), 0) / (g.length || 1);
      if (n >= noetig && (!best || n > best.n || (n === best.n && s < best.s))) best = {c, g, n, s};
    }
    if (!best) break;
    const v = mittig(best.g.map(x => ((x.u - best.c + 2160) % 1440) - 720));
    zeiten.push({u:Math.round((best.c + v + 1440) % 1440 / 5) * 5 % 1440, d:mittig(best.g.map(x => x.d)), n:best.n});
    l = l.filter(x => !best.g.includes(x) && abst(x.u, best.c) > 60);
  }
  return {tage, zeiten:zeiten.sort((a, b) => a.u - b.u)};
}
const uText = u => p2(Math.floor(u / 60)) + ':' + p2(u % 60);
function naechste() {
  const s = letzte('s'), e = D.still || letzte('e'), w = letzte('w'), z = wachzeit(), gw = gewohnheit(), j = Date.now();
  let schlaf = null, art = '';
  // Alle üblichen Zeiten von gestern bis morgen als echte Zeitpunkte
  const h = tagVon(j), ueb = [-1, 0, 1].flatMap(i => gw.zeiten.map(x => slotZeit(plusTage(h, i), uText(x.u)))).sort((a, b) => a - b);
  if (!laeuft() && s) {
    schlaf = s.b + z.min * MIN;
    const nah = ueb.filter(t => Math.abs(t - schlaf) <= 60 * MIN).sort((a, b) => Math.abs(a - schlaf) - Math.abs(b - schlaf))[0];
    if (nah) { schlaf = Math.min(s.b + z.hi * 1.25 * MIN, Math.max(s.b + z.lo * .75 * MIN, (schlaf + nah) / 2)); art = 'beides'; }
    // Lange nichts eingetragen: Dann hilft nur noch die übliche Uhrzeit weiter.
    if (j - schlaf > 3 * STD) { const t = ueb.find(x => x > j - 30 * MIN); if (t) { schlaf = t; art = 'uhrzeit'; } }
  }
  return {schlaf, art, gw, essen: e ? e.a + essenMin() * MIN : null, windel: w ? w.a + windelMin() * MIN : null, z};
}

/* ---------- Medikamente ---------- */
const slotZeit = (tag, z) => { const d = new Date(tag), [h, m] = z.split(':'); d.setHours(+h, +m, 0, 0); return d.getTime(); };
const slotId = t => lokal(t);
function slots(m, tag) {
  const st = vonIso(m.start), n = Math.round((tag - st) / 864e5);
  if (m.art !== 'fest' || n < 0 || n % m.alle || (m.ende && tag > vonIso(m.ende))) return [];
  return m.zeiten.map(z => slotZeit(tag, z)).sort((a, b) => a - b);
}
const slotEv = (m, t) => evVon(m).find(e => e.t === 'm' && e.m === m.id && e.slot === slotId(t));
// offene = nicht abgehakte Gaben der letzten 12 Stunden und heute
function offene(m) {
  const j = Date.now(), h = tagVon(j);
  return [...slots(m, plusTage(h, -1)).filter(t => t > j - 12 * STD), ...slots(m, h)].filter(t => t >= m.neu && !slotEv(m, t));
}
function naechsteGabe(m) {
  const o = offene(m); if (o.length) return o[0];
  const h = tagVon(Date.now());
  for (let i = 1; i <= m.alle + 400; i++) { const s = slots(m, plusTage(h, i)).filter(t => !slotEv(m, t)); if (s.length) return s[0]; if (m.ende && plusTage(h, i) > vonIso(m.ende)) break; }
  return null;
}
const gaben = m => evVon(m).filter(e => e.t === 'm' && e.m === m.id && !e.aus);
function bedarfAb(m) {
  const g = gaben(m); if (!g.length) return 0;
  let ab = g[0].a + m.abstand * STD;
  const im = g.filter(e => e.a > Date.now() - 24 * STD);
  if (im.length >= m.max) ab = Math.max(ab, im[m.max - 1].a + 24 * STD);
  return ab;
}
function warnung(m, slot) {
  const j = Date.now(), g = gaben(m);
  if (m.art === 'bedarf') { const ab = bedarfAb(m); return ab > j ? `Laut deinen Angaben darf ${m.name} erst ${tagName(ab).toLowerCase()} um ${uhr(ab)} Uhr wieder gegeben werden.` : ''; }
  if (g.length) {
    const z = m.zeiten.map(x => +x.slice(0, 2) * 60 + +x.slice(3)).sort((a, b) => a - b);
    const ab = z.length > 1 ? Math.min(...z.map((x, i) => i ? x - z[i - 1] : x + 1440 - z[z.length - 1])) : 1440 * m.alle;
    if (j - g[0].a < ab / 2 * MIN) return `${m.name} wurde erst vor ${dauer(j - g[0].a)} gegeben (${uhr(g[0].a)} Uhr).`;
  }
  return slot > j + STD ? `Diese Gabe ist erst ${tagName(slot).toLowerCase()} um ${uhr(slot)} Uhr dran.` : '';
}

/* ---------- Erinnerungen ---------- */
function planKind() {
  const l = [], j = Date.now(); if (!D.baby) return l;
  const n = naechste(), c = D.cfg, name = D.baby.name;
  const dazu = (id, at, title, body) => { if (at > j) l.push({id, tag:id, at, title, body, ch:'baby', rep:0, until:0}); };
  const still = t => c.ruhe && inRuhe(t);
  if (c.rS && n.schlaf && !still(n.schlaf - 10 * MIN)) dazu('schlaf', n.schlaf - 10 * MIN, `${name} wird bald müde`, `Nächster Schlaf ungefähr um ${uhr(n.schlaf)} Uhr.`);
  if (c.rE && n.essen) dazu('essen', n.essen, `Zeit zum Essen für ${name}`, `Letzte Mahlzeit um ${uhr((D.still || letzte('e')).a)} Uhr.`);
  if (c.rW && n.windel && !still(n.windel)) dazu('windel', n.windel, 'Windel prüfen', `Zuletzt gewechselt um ${uhr(letzte('w').a)} Uhr.`);
  l.push(...terminPlan());
  if (c.rM) medPlan(D.meds, l);
  return l;
}
function medPlan(meds, l) {
  const j = Date.now();
  for (const m of meds) {
    if (m.art === 'bedarf') { const ab = bedarfAb(m); if (ab > j) l.push({id:'med-' + m.id, tag:'med-' + m.id, at:ab, title:`${m.name} wäre wieder möglich`, body:'Nur geben, wenn es noch nötig ist.', ch:'med', rep:0, until:0}); continue; }
    const until = m.ende ? plusTage(vonIso(m.ende), 1) : 0, h = tagVon(j);
    m.zeiten.forEach((z, i) => {
      const kand = [];
      for (let k = -1; k <= m.alle + 1; k++) { const tag = plusTage(h, k); if (slots(m, tag).length) { const t = slotZeit(tag, z); if (!slotEv(m, t) && t >= m.neu) kand.push(t); } }
      if (!kand.length && vonIso(m.start) > h) kand.push(slotZeit(vonIso(m.start), z));
      const a = kand.find(t => t > j), b = kand.find(t => t + 30 * MIN > j), text = (m.dosis ? m.dosis + ', ' : '') + `geplant um ${z} Uhr`;
      if (a) l.push({id:`med-${m.id}-${i}`, tag:'med-' + m.id, at:a, title:`${m.name} ${m.ich ? 'nehmen' : 'geben'}`, body:text, ch:'med', rep:m.alle, until, m:m.id, name:m.name, sv:0});
      if (b) l.push({id:`med-${m.id}-${i}-n`, tag:'med-' + m.id, at:b + 30 * MIN, title:`${m.name} noch nicht abgehakt`, body:text + (m.ich ? '. Schon genommen?' : '. Schon gegeben?'), ch:'med', rep:m.alle, until, m:m.id, name:m.name, sv:30 * MIN});
    });
  }
  return l;
}
// Rechnet kurz mit den Daten eines anderen Kindes
function mitKind(k, fn) { const alt = D; D = {...alt, ...k}; try { return fn(); } finally { D = alt; } }
function plan() {
  const eins = () => planKind().map(x => ({...x, wer:D.kid, id:x.id + '-' + D.kid, tag:x.tag + '-' + D.kid, title: D.andere.length && !x.title.includes(D.baby.name) ? D.baby.name + ': ' + x.title : x.title}));
  const ich = []; if (D.baby && D.cfg.rM) medPlan(D.ich.meds, ich);
  return [...eins(), ...D.andere.flatMap(k => mitKind(k, eins)), ...ich.map(x => ({...x, wer:'ich', id:x.id + '-ich', tag:x.tag + '-ich'}))];
}
function planen() { if (N) try { N.planen(JSON.stringify(plan())); if (kann('widget')) N.widget(JSON.stringify(widgetDaten())); } catch (e) {} }
const weg = (tag, ich) => { if (N) N.wegraeumen(tag + '-' + (ich ? 'ich' : D.kid)); };

/* ---------- Anzeige ---------- */
let tab = 'heute', phase = null, gruppe = 'Alle', verTag = 0;
const TABS = [['heute','Heute','sonne'],['medizin','Medizin','pille'],['tipps','Tipps','buch'],['verlauf','Verlauf','verlauf'],['mehr','Mehr','kacheln']];
const FK = {li:'Brust links', re:'Brust rechts', fl:'Flasche', br:'Brei oder Essen'}, WK = {n:'Nass', v:'Stuhlgang', b:'Nass und Stuhlgang'};
function thema() {
  const dk = D.cfg.thema === 'dunkel' || (D.cfg.thema === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  document.documentElement.dataset.theme = dk ? 'dark' : 'light';
  document.documentElement.dataset.design = D.cfg.design;
  look(D.cfg.design, dk);
  if (N) N.thema(dk);
  const tc = $('meta[name=theme-color]'); if (tc) tc.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (kann('farbe')) N.farbe(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
}
const istDunkel = () => document.documentElement.dataset.theme === 'dark';
const themaKnopf = () => `<button class="ib" data-a="dunkel" aria-label="${istDunkel() ? 'Helle Ansicht einschalten' : 'Dunkle Ansicht einschalten'}">${ic(istDunkel() ? 'sonne' : 'mond')}</button>`;
// Was ein gerade nicht gewähltes Kind macht: [Symbol, Text zum Vorlesen]
const tut = k => k.kid === D.kid ? ['', ''] : k.still ? [ic('flasche'), ', trinkt gerade'] : k.ev.some(e => e.t === 's' && !e.b) ? [ic('mond'), ', schläft gerade'] : ['', ''];
let sichtbar = '';
function zeigen() {
  thema();
  if (!D.baby) return start();
  $('#kopf').innerHTML = `<div class="li"><div id="kinder"><div class="chips">${kinder().map(k => `<button data-a="wechsel" data-v="${k.kid}" aria-pressed="${k.kid === D.kid}" aria-label="${esc(k.baby.name)}${tut(k)[1]}">${esc(k.baby.name)}${tut(k)[0]}</button>`).join('')}</div><button class="plus" data-a="neuKind" aria-label="Weiteres Kind anlegen">${ic('plus')}</button></div><p>${alterText()}</p></div><div style="display:flex">${themaKnopf()}<button class="ib" data-a="einst" aria-label="Einstellungen">${ic('rad')}</button></div>`;
  $('#nav').hidden = false; document.body.classList.remove('start');
  $('#nav div').innerHTML = TABS.map(([k, n, i]) => `<button data-a="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>`).join('');
  const cl = [...document.querySelectorAll('.chips')].map(c => c.scrollLeft);
  $('#inhalt').innerHTML = {heute, medizin, tipps, verlauf, mehr}[tab]();
  document.querySelectorAll('.chips').forEach((c, i) => { if (cl[i] !== undefined) c.scrollLeft = cl[i]; });
  if (sichtbar !== D.kid) { sichtbar = D.kid; $('#kinder [aria-pressed=true]').scrollIntoView({block:'nearest', inline:'nearest'}); }
}
function start() {
  $('#nav').hidden = true; document.body.classList.add('start'); $('#nav div').innerHTML = '';
  $('#kopf').innerHTML = '<div><h1>Willkommen bei JustBaby</h1></div>' + themaKnopf();
  if ($('#oName')) return;
  $('#inhalt').innerHTML = `<p class="wk" style="margin:6px 0 14px">Trag kurz ein, um wen es geht. Das Alter zählt danach von selbst weiter.</p>
  <div class="box" style="padding:6px 18px 18px"><label class="f">Name des Babys<input id="oName" maxlength="40" autocomplete="off"></label>
  <label class="f">Geburtsdatum<input id="oGeb" type="date" max="${iso(Date.now())}"></label><p class="feh" id="feh" role="alert"></p>
  <button class="big" data-a="los">Loslegen</button></div>
  <p class="sub" style="margin:16px 4px">Alle Einträge bleiben auf diesem Gerät, außer du wählst selbst einen anderen Ort für Sicherungen. Die App nutzt das Internet nur, um Updates zu laden.</p>
  <button class="big zw" data-a="importieren">Sicherung wiederherstellen</button>`;
}
const winkel = t => { const d = new Date(t); return (d.getHours() * 60 + d.getMinutes()) / 1440 * 2 * Math.PI + Math.PI / 2; };
const pkt = (w, r) => [170 + r * Math.cos(w), 170 + r * Math.sin(w)].map(x => x.toFixed(1)).join(' ');
function bogen(a, b, r) { let w1 = winkel(a), w2 = winkel(b); if (w2 <= w1) w2 += 2 * Math.PI; w2 = Math.min(w2, w1 + 6.27); return `M${pkt(w1, r)}A${r} ${r} 0 ${w2 - w1 > Math.PI ? 1 : 0} 1 ${pkt(w2, r)}`; }
function uhrbild(n) {
  const j = Date.now(), h = tagVon(j), mo = plusTage(h, 1), s = laeuft(); let x = '';
  for (let i = 0; i < 24; i += 3) x += `<text x="${pkt(i / 24 * 2 * Math.PI + Math.PI / 2, 158).split(' ')[0]}" y="${+pkt(i / 24 * 2 * Math.PI + Math.PI / 2, 158).split(' ')[1] + 4}">${i}</text>`;
  x += `<circle cx="170" cy="170" r="132" fill="none" stroke="var(--fl)" stroke-width="26"/>`;
  if (n.schlaf && n.schlaf > j - 30 * MIN && n.schlaf < mo) x += `<path d="${bogen(Math.max(h, n.schlaf - 15 * MIN), Math.min(mo - MIN, n.schlaf + 30 * MIN), 132)}" fill="none" stroke="var(--sl)" stroke-width="22" stroke-dasharray="3 4" opacity=".75"/>`;
  for (const g of n.gw.zeiten) { const a = slotZeit(h, uText(g.u)); x += `<path d="${bogen(a, a + Math.max(10, g.d) * MIN, 117)}" fill="none" stroke="var(--sl)" stroke-width="3" stroke-linecap="round" opacity=".8"/>`; }
  for (const e of D.ev) {
    if (e.t === 's') { const a = Math.max(e.a, h), b = Math.min(e.b || j, mo - MIN); if (b > a) x += `<path d="${bogen(a, Math.max(b, a + 3 * MIN), 132)}" fill="none" stroke="var(--sl)" stroke-width="26"/>`; }
    else if (e.t !== 'f' && e.a >= h && e.a < mo && !e.aus) { const r = {e:108, w:96, m:84}[e.t], f = {e:'es', w:'wi', m:'me'}[e.t]; x += `<circle cx="${pkt(winkel(e.a), r).split(' ')[0]}" cy="${pkt(winkel(e.a), r).split(' ')[1]}" r="5" fill="var(--${f})"/>`; }
  }
  x += `<path d="M${pkt(winkel(j), 116)}L${pkt(winkel(j), 148)}" stroke="var(--tx)" stroke-width="4" stroke-linecap="round"/>`;
  let o, m, u;
  if (s) { o = 'Schläft seit'; m = kurz(j - s.a); u = `eingeschlafen ${uhr(s.a)}`; }
  else if (!n.schlaf) { o = 'Nächster Schlaf'; m = '–'; u = 'Trag das erste Schläfchen ein'; }
  else if (D.cfg.ruhe && inRuhe(j) && n.art !== 'uhrzeit') { o = 'Es ist Nacht'; m = kurz(j - letzte('s').b) + ' wach'; u = 'gleich wieder hinlegen'; }
  else if (n.schlaf > j) { o = 'Nächster Schlaf in'; m = kurz(n.schlaf - j); u = n.art === 'uhrzeit' ? `meistens gegen ${uhr(n.schlaf)} Uhr` : `gegen ${uhr(n.schlaf)} Uhr`; }
  else if (j - n.schlaf < 6 * STD) { o = 'Jetzt ist Schlafenszeit'; m = uhr(n.schlaf); u = `wach seit ${kurz(j - letzte('s').b)}`; }
  else { o = 'Letzter Schlaf'; m = 'vor ' + dauer(j - letzte('s').b).replace(/ \d+ Min$/, ''); u = 'Trag ein, wenn es schläft'; }
  return `<svg class="dial" viewBox="0 0 340 340" role="img" aria-label="${esc(o + ' ' + m + ', ' + u)}">${x}<text class="b" x="170" y="142">${o}</text><text class="a" x="170" y="177" ${m.length > 9 ? 'style="font-size:23px"' : ''}>${m}</text><text class="b" x="170" y="200">${u}</text></svg>`;
}
function zeile(sym, f, titel, sub, ziel, a, ev) {
  const j = Date.now();
  const z = ziel ? (ziel > j ? `<span class="z">${uhr(ziel)}<small>in ${kurz(ziel - j)}</small></span>` : `<span class="z spaet">Jetzt<small>seit ${uhr(ziel)}</small></span>`) : '';
  return `<button class="reihe" data-a="${a}" ${ev || ''}><span class="kr ${f}">${ic(sym)}</span><span class="m"><b>${titel}</b><span class="sub">${sub}</span></span>${z}</button>`;
}
const vor = e => { const x = Date.now() - e.a; return x < MIN ? 'gerade eben' : 'vor ' + dauer(x); };
function heute() {
  const n = naechste(), s = laeuft(), e = letzte('e'), w = letzte('w');
  let o = '';
  if (N && !N.darfMelden()) o += `<div class="hin"><b>Erinnerungen sind aus</b><br>Ohne deine Erlaubnis kann dich die App nicht an Essen oder Medikamente erinnern.<br><button class="kn" style="margin-top:10px;background:var(--fl)" data-a="erlauben">Erlauben</button></div>`;
  o += uhrbild(n);
  o += `<button class="big" style="margin-top:6px" data-a="${s ? 'wach' : 'schlaf'}">${ic(s ? 'sonne' : 'mond')}${s ? 'Ist aufgewacht' : 'Schläft jetzt ein'}</button>`;
  const fw = letzte('f'), rat = fw && Date.now() - fw.a < 12 * STD ? fieberRat(fw) : null;
  if (rat && rat.stufe === 'n') o += `<div class="hin alarm"><b class="spaet">${grad(fw.c)}, gemessen ${vor(fw)}</b><br>${rat.text}</div>`;
  o += stillen();
  o += '<h2>Als Nächstes</h2><div class="box">';
  o += zeile('flasche', 'es', 'Essen', e ? `${essenText(e)}, ${vor(e)}` : 'Tippen zum Eintragen', n.essen, 'neuE');
  o += zeile('windel', 'wi', 'Windel', w ? `${WK[w.k] || 'Gewechselt'}, ${vor(w)}` : 'Tippen zum Eintragen', n.windel, 'neuW');
  const f = alleMeds().filter(m => m.art === 'fest').map(m => [m, naechsteGabe(m)]).filter(x => x[1]).sort((a, b) => a[1] - b[1]);
  if (!f.length) o += zeile('pille', 'me', 'Medikamente', D.meds.length ? 'Nichts Festes geplant' : N ? 'Erinnerung einrichten' : 'Tippen zum Einrichten', null, 'tab', 'data-v="medizin"');
  for (const [m, t] of f.slice(0, 3)) {
    const spaet = t < Date.now(), heut = t < plusTage(tagVon(Date.now()), 1);
    o += zeile('pille', 'me', esc(m.name), (m.ich ? 'Für dich' + (m.dosis ? ', ' + esc(m.dosis) : '') : esc(m.dosis || 'Medikament')) + (heut || spaet ? '' : ', ' + tagName(t)), t < Date.now() + 20 * STD ? t : null, 'gabe', `data-v="${esc(m.id)}" data-s="${t}"`);
  }
  const et = naechsterTermin();
  if (et && et.a < plusTage(tagVon(Date.now()), 8)) o += zeile('termin', 'sl', esc(et.n), wann(et.a) + (et.ort ? '<br>' + esc(et.ort) : ''), null, 'zuTermin');
  const td = dran();
  if (td.length) o += zeile('termin', 'sl', td.length > 1 ? td.length + ' Termine sind dran' : td[0].k + ' ist dran', td.map(t => `${t.k === 'Impfung' ? 'Impfung ' : ''}${t.n} bis ${dat(terminTag(t.b))}`).join('<br>'), null, 'termine');
  o += '</div>';
  const gw = n.gw, min = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); }, jm = min(Date.now());
  const nah = n.schlaf ? gw.zeiten.filter(x => abst(x.u, min(n.schlaf)) <= 75).sort((a, b) => abst(a.u, min(n.schlaf)) - abst(b.u, min(n.schlaf)))[0] : null;
  const nx = nah || gw.zeiten.find(x => x.u > jm) || gw.zeiten[0];
  o += '<h2>Übliche Schlafzeiten</h2><div class="box">' + (gw.zeiten.length ? gw.zeiten.map(x => `<div class="reihe"><span class="kr sl">${ic('mond')}</span><span class="m"><b>Gegen ${uText(x.u)} Uhr</b><span class="sub">Schläft dann meist ${dauer(Math.round(x.d / 5) * 5 * MIN)}</span></span>${x === nx ? '<span class="st sl">Als Nächstes</span>' : ''}</div>`).join('')
    : `<p class="leer">${gw.tage < 3 ? `Trag an mindestens 3 Tagen den Schlaf ein. Dann zeigt dir die App hier, wann ${esc(D.baby.name)} für gewöhnlich schläft.${gw.tage ? ` Bisher: ${wort(gw.tage, 'Tag', 'Tage')}.` : ''}` : 'Noch keine festen Zeiten erkennbar. Das ist vor allem in den ersten Monaten normal.'}</p>`) + '</div>';
  const h = D.ev.filter(x => (x.b || Date.now()) >= tagVon(Date.now()) && (x.t === 's' || x.a >= tagVon(Date.now())));
  o += '<h2>Heute eingetragen</h2><div class="box">' + (h.length ? h.map(eintrag).join('') : '<p class="leer">Noch nichts. Tippe oben auf Schlaf, Essen oder Windel.</p>') + '</div>';
  o += '<button class="big zw" style="margin-top:12px" data-a="nachS">Schlaf nachtragen</button>';
  return o;
}
const essenText = e => {
  if (e.li && e.re) return `Brust links ${+e.li} Min, rechts ${+e.re} Min`;
  return esc(FK[e.k] || 'Mahlzeit') + (e.ml ? `, ${esc(e.ml)} ml` : e.li || e.re ? `, ${+(e.li || e.re)} Min` : '');
};

/* ---------- Still-Timer ---------- */
const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return (s >= 3600 ? Math.floor(s / 3600) + ':' + p2(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + p2(s % 60); };
const stillMs = (seite, st = D.still) => st[seite] + (st.k === seite ? Date.now() - st.seit : 0);
function stillen() {
  const st = D.still;
  if (st) return `<h2>Stillen</h2><div class="box" style="padding:16px"><p class="sub" style="text-align:center">${FK[st.k]}, seit ${uhr(st.a)} Uhr</p><p class="lauf es" id="stU">${mmss(stillMs(st.k))}</p><p class="sub" style="text-align:center;margin-bottom:12px" id="stG">Links ${mmss(stillMs('li'))}, rechts ${mmss(stillMs('re'))}</p><button class="big" data-a="stFertig">Fertig</button><button class="big zw" data-a="stSeite">Zu ${st.k === 'li' ? 'rechts' : 'links'} wechseln</button><button class="big zw" data-a="stWeg">Verwerfen</button></div>`;
  if (!D.cfg.still) return '';
  const l = D.ev.find(e => e.t === 'e' && (e.k === 'li' || e.k === 're')), dr = l && (l.k === 'li' ? 're' : 'li');
  return `<h2>Stillen</h2><div class="zwei">${['li', 're'].map(k => `<button class="big zw" style="margin:0;flex-direction:column;gap:0" data-a="stStart" data-v="${k}">${k === 'li' ? 'Links' : 'Rechts'} starten${dr === k ? '<span class="st es">Jetzt dran</span>' : ''}</button>`).join('')}</div>`;
}

/* ---------- Fieber ---------- */
const OK_ORT = {po:'im Po', oh:'im Ohr', st:'Stirn', ac:'unter dem Arm'};
const grad = c => (+c).toFixed(1).replace('.', ',') + ' °C';
function fieberRat(e) {
  const m = alter(e.a).m, l = D.ev.filter(x => x.t === 'f' && x.a <= e.a);
  let seit = e.a;
  if (e.c >= 38) for (const x of l) { if (x.c < 38) break; seit = x.a; }
  const lang = e.a - seit > (m < 24 ? 24 : 72) * STD;
  const not = ' Trinkt dein Kind kaum, ist es schwer zu wecken, atmet es schwer oder krampft es: 112.';
  if (m < 3 && e.c >= 38) return {stufe:'n', k:'Sofort zum Arzt', text:'Unter 3 Monaten ist das ein Notfall, auch wenn dein Baby sonst fit wirkt. Fahr sofort in die Praxis oder Kinderklinik. Nachts und am Wochenende hilft die 116 117.' + not};
  if (e.c < 36) return {stufe:'n', k:'Sehr niedrig', text:'Zieh dein Kind warm an, nimm es auf den Körper und miss gleich noch einmal im Po. Bleibt der Wert unter 36 Grad, ruf sofort in der Praxis oder unter 116 117 an.' + not};
  if (e.c >= 39) return {stufe:'n', k:'Hohes Fieber', text:'Ruf in der Kinderarztpraxis an, nachts und am Wochenende die 116 117.' + not};
  if (lang) return {stufe:'n', k:'Schon länger erhöht', text:`Die Temperatur liegt seit über ${m < 24 ? 'einem Tag' : '3 Tagen'} bei 38 Grad oder mehr. Lass dein Kind ärztlich anschauen.` + not};
  if (m < 3 && e.c >= 37.5 && e.k !== 'po') return {stufe:'t', k:'Bitte nachmessen', text:'Miss noch einmal im Po, das ist bei kleinen Babys am genauesten. Ab 38,0 Grad musst du sofort zum Arzt.'};
  if (e.c >= 38) return {stufe:'t', k:e.c >= 38.5 ? 'Fieber' : 'Leicht erhöht', text:'Gib deinem Kind viel zu trinken und zieh es leicht an. Miss in ein paar Stunden wieder. Wirkt es krank oder machst du dir Sorgen, ruf in der Praxis an.'};
  return {stufe:'j', k:'Kein Fieber', text:'Wirkt dein Kind trotzdem krank, ruf in der Praxis an.'};
}
function fieberBild() {
  const j = Date.now(), ab = j - 72 * STD, l = D.ev.filter(e => e.t === 'f' && e.a >= ab).sort((a, b) => a.a - b.a);
  if (l.length < 2) return '';
  const g = D.ev.filter(e => e.t === 'm' && !e.aus && e.a >= ab), lo = Math.min(36, ...l.map(e => e.c)), hi = Math.max(40, ...l.map(e => e.c));
  const x = t => 34 + (t - ab) / (72 * STD) * 314, y = c => 12 + (hi - c) / (hi - lo) * 118;
  let o = `<svg class="woche" style="padding-top:8px" viewBox="0 0 360 172" role="img" aria-label="Temperatur der letzten 3 Tage">`;
  for (let c = Math.ceil(lo); c <= hi; c++) o += `<line x1="34" x2="348" y1="${y(c)}" y2="${y(c)}" stroke="var(--${c === 38 ? 'no' : 'li'})" ${c === 38 ? 'stroke-dasharray="4 4"' : ''}/><text x="8" y="${y(c) + 4}">${c}°</text>`;
  for (let i = 0; i < 4; i++) { const t = plusTage(tagVon(j), i - 3); if (t >= ab) o += `<line x1="${x(t)}" x2="${x(t)}" y1="12" y2="150" stroke="var(--li)"/>`; if (x(t) > 20 && x(t) < 322) o += `<text x="${Math.max(34, x(t) + 3)}" y="166">${new Date(t).toLocaleDateString('de-DE', {weekday:'short'})}</text>`; }
  o += `<polyline points="${l.map(e => x(e.a) + ',' + y(e.c)).join(' ')}" fill="none" stroke="var(--tx)" stroke-width="2"/>` + l.map(e => `<circle cx="${x(e.a)}" cy="${y(e.c)}" r="4.500" fill="var(--${e.c >= 38 ? 'no' : 'ok'})" stroke="var(--fl)"/>`).join('');
  o += g.map(e => `<rect x="${x(e.a) - 3}" y="138" width="6" height="12" rx="3" fill="var(--me)"/>`).join('');
  return o + `</svg><div class="leg"><span>Gestrichelt: 38 Grad</span>${g.length ? '<span class="me"><i></i>Medikament gegeben</span>' : ''}</div>`;
}
function fieber() {
  const l = D.ev.filter(e => e.t === 'f'), e = l[0];
  let o = '<h2>Fieber</h2><div class="box">';
  if (e) { const r = fieberRat(e), neu = Date.now() - e.a < 24 * STD; o += `<div class="reihe"><span class="kr me">${ic('thermo')}</span><span class="m"><b style="font-size:21px">${grad(e.c)}</b><span class="sub">${tagName(e.a)}, ${uhr(e.a)} Uhr${OK_ORT[e.k] ? ', ' + OK_ORT[e.k] : ''}</span></span>${neu ? `<span class="st ${r.stufe}">${r.k}</span>` : ''}</div>${neu && r.stufe !== 'j' ? `<div class="reihe"><span class="m">${r.text}</span></div>` : ''}`; }
  o += fieberBild();
  o += e ? l.slice(1, 5).map(x => `<button class="reihe" data-a="bearb" data-v="${esc(x.id)}"><span class="m">${grad(x.c)}</span><span class="sub">${tagName(x.a)}, ${uhr(x.a)}</span></button>`).join('') : '<p class="leer">Hier siehst du die Temperatur im Verlauf und wann du ein Medikament gegeben hast.</p>';
  return o + `</div><button class="big zw" style="margin-top:12px" data-a="neuF">${ic('thermo')}Temperatur eintragen</button>`;
}

/* ---------- Mehrere Kinder ---------- */
const kinder = () => [nurKind(D), ...D.andere].sort((a, b) => a.baby.geb.localeCompare(b.baby.geb) || a.kid.localeCompare(b.kid));
function wechsel(kid) {
  const i = D.andere.findIndex(k => k.kid === kid); if (i < 0) return;
  const [neu] = D.andere.splice(i, 1, nurKind(D));
  Object.assign(D, neu);
  phase = null; verTag = 0; rueck = null; $('#meld').style.display = 'none'; // „Rückgängig“ darf nie beim falschen Kind landen
  speichern();
}
function fKind() {
  blatt(`<h3>Weiteres Kind anlegen</h3><p class="sub">Jedes Kind hat seine eigenen Einträge, Medikamente und Tipps.</p><label class="f">Name<input id="kN" maxlength="40" autocomplete="off"></label><label class="f">Geburtsdatum<input id="kG" type="date" max="${iso(Date.now())}" value="${esc(D.baby.geb)}"></label>${FEH}<button class="big" data-a="okKind">Anlegen</button>${AB}`);
}

/* ---------- Bereich Baby: Wachstum, Erste Male, Beikost, Notizen ---------- */
const MESS = {kg:['Gewicht', 'kg', 2], cm:['Größe', 'cm', 1], ku:['Kopfumfang', 'cm', 1]};
const MALE = ['Erstes Lächeln', 'Dreht sich', 'Erster Zahn', 'Erster Brei', 'Sitzt allein', 'Krabbelt', 'Steht mit Festhalten', 'Erstes Wort', 'Erste Schritte', 'Durchgeschlafen'];
const KOST = ['Karotte', 'Pastinake', 'Kürbis', 'Kartoffel', 'Zucchini', 'Brokkoli', 'Apfel', 'Birne', 'Banane', 'Haferflocken', 'Rindfleisch', 'Lachs', 'Ei', 'Erdnussmus'];
let messArt = 'kg';
const mz = (f, v) => v.toFixed(MESS[f][2]).replace('.', ',') + ' ' + MESS[f][1];
const letztesMass = f => D.mess.find(x => x[f]);
function messBild(f) {
  const l = D.mess.filter(x => x[f]).sort((a, b) => a.a - b.a); if (l.length < 2) return '';
  const g = vonIso(D.baby.geb), mon = t => (t - g) / 864e5 / 30.4375, xm = Math.max(1, Math.ceil(mon(l[l.length - 1].a) + .3)), v = l.map(x => x[f]);
  let lo = Math.min(...v), hi = Math.max(...v); const roh = Math.max(hi - lo, f === 'kg' ? .5 : 2), st = [.1, .2, .5, 1, 2, 5, 10, 20].find(s => roh / s <= 5) || 50;
  lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st + .001) * st;
  const x = t => 40 + Math.max(0, mon(t)) / xm * 306, y = c => 12 + (hi - c) / (hi - lo) * 128, sx = [1, 2, 3, 6, 12].find(s => xm / s <= 8) || 24;
  let o = `<svg class="woche" style="padding-top:8px" viewBox="0 0 360 178" role="img" aria-label="${MESS[f][0]} nach Alter">`;
  for (let c = lo; c <= hi + .001; c += st) o += `<line x1="40" x2="348" y1="${y(c)}" y2="${y(c)}" stroke="var(--li)"/><text x="34" y="${y(c) + 4}" text-anchor="end">${(Math.round(c * 10) / 10).toString().replace('.', ',')}</text>`;
  for (let m = 0; m <= xm; m += sx) o += `<text x="${40 + m / xm * 306}" y="156" text-anchor="middle">${m}</text>`;
  o += `<text x="194" y="172" text-anchor="middle">Alter in Monaten</text><polyline points="${l.map(e => x(e.a) + ',' + y(e[f])).join(' ')}" fill="none" stroke="var(--sl)" stroke-width="2.500"/>`;
  return o + l.map(e => `<circle cx="${x(e.a)}" cy="${y(e[f])}" r="4.500" fill="var(--sl)" stroke="var(--fl)"/>`).join('') + '</svg>';
}
const tagFeld = (l, t) => `<label class="f">${l}<input type="date" id="da" min="${esc(D.baby.geb)}" max="${iso(Date.now())}" value="${iso(t || Date.now())}"></label>`;
const leseTag = () => { const v = $('#da').value; if (!istTag(v)) return [0, 'Bitte gib ein Datum an.']; const t = vonIso(v); return [t, t > Date.now() ? 'Das Datum liegt in der Zukunft.' : t < vonIso(D.baby.geb) ? 'Das Datum liegt vor der Geburt.' : '']; };
const fuss = (ok, x) => `${FEH}<button class="big" data-a="${ok}">Speichern</button>${x ? '<button class="big zw" data-a="listeWeg">Löschen</button>' : ''}${AB}`;
const vorschlag = l => l.length ? `<div class="chips" style="margin:4px -20px 4px;padding:2px 20px">${l.map(x => `<button style="background:var(--fl2)" data-a="vor">${x}</button>`).join('')}</div>` : '';
function fMess(x) {
  const z = k => x && x[k] ? esc(x[k].toFixed(MESS[k][2]).replace('.', ',')) : '', fe = (k, t, p) => `<label class="f">${t}<input id="m${k}" type="text" inputmode="decimal" maxlength="6" autocomplete="off" placeholder="${p}" value="${z(k)}"></label>`;
  blatt(`<h3>${x ? 'Messung ändern' : 'Messung eintragen'}</h3><p class="sub">Du musst nicht alles ausfüllen.</p>${fe('kg', 'Gewicht in kg', 'zum Beispiel 6,45')}${fe('cm', 'Größe in cm', 'zum Beispiel 63,5')}${fe('ku', 'Kopfumfang in cm', 'zum Beispiel 41')}${tagFeld('Gemessen am', x && x.a)}${fuss('okMess', x)}`, {l:'mess', x});
}
function fNotiz(x) { blatt(`<h3>${x ? 'Notiz ändern' : 'Notiz schreiben'}</h3><label class="f">Was willst du fragen oder dir merken?<textarea id="nt" maxlength="1000">${esc(x ? x.n : '')}</textarea></label>${fuss('okNotiz', x)}`, {l:'notiz', x}); }
function fMale(x) { blatt(`<h3>${x ? 'Erstes Mal ändern' : 'Erstes Mal eintragen'}</h3>${x ? '' : vorschlag(MALE.filter(n => !D.male.some(m => m.n === n)))}<label class="f">Was war es?<input id="nt" maxlength="80" autocomplete="off" placeholder="antippen oder selbst schreiben" value="${esc(x ? x.n : '')}"></label>${tagFeld('Wann?', x && x.a)}<div id="fv"></div>${fuss('okMale', x)}`, {l:'male', x, f:x ? x.f : ''}); $('#fv').innerHTML = fotoFeld(); }
function fKost(x) { blatt(`<h3>${x ? 'Lebensmittel ändern' : 'Lebensmittel eintragen'}</h3>${x ? '' : vorschlag(KOST.filter(n => !D.kost.some(m => m.n === n)))}<label class="f">Lebensmittel<input id="nt" maxlength="60" autocomplete="off" placeholder="antippen oder selbst schreiben" value="${esc(x ? x.n : '')}"></label>${wahl(VERTR, x ? x.v : 'g')}${tagFeld('Zum ersten Mal am', x && x.a)}<label class="f">Notiz (freiwillig)<input id="kt" maxlength="300" autocomplete="off" placeholder="zum Beispiel rote Flecken am Mund" value="${esc(x ? x.txt : '')}"></label>${fuss('okKost', x)}`, {l:'kost', x, k:x ? x.v : 'g'}); }
function inListe(neu, text) { const {l, x} = B; zu(); if (x) Object.assign(x, neu); else D[l].push({id:neuId(), ...neu}); speichern(); melden(text); }

/* ---------- Übersicht für die Praxis ---------- */
function fArzt() {
  const h = tagVon(Date.now()), ab = plusTage(h, -6), tage = [...Array(7)].map((_, i) => plusTage(ab, i)), komma = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const z = tage.map(t => {
    const e = D.ev.filter(x => x.a >= t && x.a < plusTage(t, 1)), w = e.filter(x => x.t === 'w'), f = e.filter(x => x.t === 'f').map(x => x.c), s = schlafAm(t);
    return {t, s, e:e.filter(x => x.t === 'e').length, ml:e.reduce((a, x) => a + (x.t === 'e' && +x.ml || 0), 0), n:w.filter(x => x.k !== 'v').length, v:w.filter(x => x.k !== 'n').length, f:f.length ? Math.max(...f) : 0, da:s > 0 || e.length > 0};
  });
  const voll = z.filter(x => x.da && x.t !== h), mit = k => { const l = voll.filter(x => x[k]); return l.length ? l.reduce((a, x) => a + x[k], 0) / l.length : 0; };
  const st = n => n ? komma(n) : '–', sz = ms => ms ? kurz(ms).replace(' h', '') .replace(/^(\d+) Min$/, (_, m) => '0:' + p2(m)) : '–';
  const g = D.ev.filter(e => e.t === 'm' && !e.aus && e.a >= ab), namen = [...new Set(g.map(e => e.m))];
  const fi = D.ev.filter(e => e.t === 'f' && e.a >= ab), kd = t => new Date(t).toLocaleDateString('de-DE', {weekday:'short', day:'numeric', month:'numeric'});
  let o = `<h3>Übersicht für die Praxis</h3><p><b>${esc(D.baby.name)}</b>, geboren am ${dat(vonIso(D.baby.geb), 1)}, ${alterText()}</p><p class="sub">${dat(ab)} bis ${dat(h, 1)}</p>`;
  const ma = Object.keys(MESS).map(k => [k, letztesMass(k)]).filter(x => x[1]), fr = D.notiz.filter(x => !x.ok), un = D.kost.filter(x => x.v === 'r');
  if (fr.length) o += '<h2>Meine Fragen</h2>' + fr.map(x => `<p style="margin-bottom:8px;white-space:pre-wrap">• ${esc(x.n)}</p>`).join('');
  if (ma.length) o += `<h2>Zuletzt gemessen</h2><table class="tab"><tbody>${ma.map(([k, x]) => `<tr><td>${MESS[k][0]}</td><td>${dat(x.a)}</td><td><b>${mz(k, x[k])}</b></td></tr>`).join('')}</tbody></table>`;
  if (un.length) o += '<h2>Nicht vertragen</h2>' + un.map(x => `<p style="margin-bottom:8px"><b>${esc(x.n)}</b>, ${dat(x.a)}${x.txt ? ': ' + esc(x.txt) : ''}</p>`).join('');
  o += '<h2>Letzte 7 Tage</h2>';
  o += `<table class="tab"><thead><tr><th>Tag</th><th>Schlaf<br>Std</th><th>Mahl-<br>zeiten</th><th>Flasche<br>ml</th><th>Nass</th><th>Stuhl</th></tr></thead><tbody>${z.map(x => `<tr><td>${kd(x.t)}</td><td>${sz(x.s)}</td><td>${st(x.e)}</td><td>${st(x.ml)}</td><td>${st(x.n)}</td><td>${st(x.v)}</td></tr>`).join('')}${voll.length > 1 ? `<tr style="font-weight:700"><td>Schnitt</td><td>${sz(mit('s'))}</td><td>${st(mit('e'))}</td><td>${mit('ml') ? Math.round(mit('ml')) : '–'}</td><td>${st(mit('n'))}</td><td>${st(mit('v'))}</td></tr>` : ''}</tbody></table>`;
  o += '<p class="sub" style="margin-top:8px">Ein Strich heißt: nichts eingetragen. Der Schnitt zählt nur Tage mit Einträgen, ohne heute.</p>';
  o += '<h2>Temperatur</h2>' + (fi.length ? `<table class="tab"><tbody>${fi.map(e => `<tr><td>${kd(e.a)}, ${uhr(e.a)}</td><td>${OK_ORT[e.k] || ''}</td><td><b class="${e.c >= 38 ? 'spaet' : ''}">${grad(e.c)}</b></td></tr>`).join('')}</tbody></table>` : '<p>Nichts eingetragen.</p>');
  o += '<h2>Gegebene Medikamente</h2>' + (namen.length ? namen.map(id => { const l = g.filter(e => e.m === id), m = D.meds.find(x => x.id === id); return `<p style="margin-bottom:12px"><b>${esc(m ? m.name : l[0].name || 'Medikament')}</b>${m && m.dosis ? ', ' + esc(m.dosis) : ''}, ${l.length}-mal<br><span class="sub">${l.map(e => kd(e.a) + ' ' + uhr(e.a)).join(' · ')}</span></p>`; }).join('') : '<p>Nichts eingetragen.</p>');
  blatt(o + '<button class="big" style="margin-top:18px" data-a="zu">Fertig</button>');
}
function eintrag(e) {
  const mm = D.meds.find(m => m.id === e.m);
  const [sym, f, t, s] = {
    s:() => ['mond', 'sl', e.b ? `Schlaf, ${dauer(e.b - e.a)}` : 'Schläft gerade', e.b ? `${uhr(e.a)} bis ${uhr(e.b)}` : `seit ${uhr(e.a)}`],
    e:() => ['flasche', 'es', essenText(e), uhr(e.a)],
    f:() => ['thermo', 'me', 'Temperatur ' + grad(e.c), uhr(e.a) + (OK_ORT[e.k] ? ', ' + OK_ORT[e.k] : '')],
    w:() => ['windel', 'wi', 'Windel: ' + (WK[e.k] || 'gewechselt'), uhr(e.a)],
    m:() => ['pille', 'me', esc(mm ? mm.name : e.name || 'Medikament') + (e.aus ? ' ausgelassen' : ''), uhr(e.a)]
  }[e.t]();
  return `<button class="reihe" data-a="bearb" data-v="${esc(e.id)}"><span class="kr ${f}">${ic(sym)}</span><span class="m"><b>${t}</b><span class="sub">${s}</span></span></button>`;
}
const medizin = () => medListe(D.meds, false);
function medListe(M, ich) {
  const j = Date.now(), h = tagVon(j); let o = `<h2 style="margin-top:8px">${ich ? 'Deine Medikamente heute' : 'Heute geben'}</h2><div class="box">`, r = '';
  const l = [];
  for (const m of M) if (m.art === 'fest') { for (const t of slots(m, h)) if (t >= m.neu || slotEv(m, t)) l.push([m, t]); for (const t of offene(m)) if (t < h) l.push([m, t]); }
  l.sort((a, b) => a[1] - b[1]);
  for (const [m, t] of l) {
    const e = slotEv(m, t);
    r += `<div class="reihe"><span class="z ${!e && t < j ? 'spaet' : ''}" style="min-width:52px;text-align:left">${uhr(t)}${t < h ? '<small>gestern</small>' : ''}</span><span class="m"><b>${esc(m.name)}</b><span class="sub">${esc(m.dosis)}</span></span>` +
      (e ? `<button class="st ${e.aus ? 't' : 'j'}" style="min-height:44px" data-a="bearb" data-v="${esc(e.id)}">${e.aus ? 'Ausgelassen' : (ich ? 'Genommen ' : 'Gegeben ') + uhr(e.a)}</button>` : `<button class="kn ${t < j + STD ? 'v' : ''}" data-a="gabe" data-v="${esc(m.id)}" data-s="${t}">${ich ? 'Nehmen' : 'Geben'}</button>`) + '</div>';
  }
  o += (r || `<p class="leer">${M.length ? 'Heute steht nichts an.' : ich ? 'Nimmst du selbst etwas, zum Beispiel Eisen? Leg es hier an' + (N ? ', dann erinnert dich die App.' : '.') : 'Leg ein Medikament an, zum Beispiel Vitamin D jeden Morgen um 8 Uhr.' + (N ? ' Die App erinnert dich dann.' : '')}</p>`) + '</div>';
  const b = M.filter(m => m.art === 'bedarf');
  if (b.length) o += '<h2>Bei Bedarf</h2><div class="box">' + b.map(m => {
    const ab = bedarfAb(m), n = gaben(m).filter(e => e.a > j - 24 * STD).length;
    return `<div class="reihe"><span class="m"><b>${esc(m.name)}</b><span class="sub">${esc(m.dosis ? m.dosis + '. ' : '')}${n} von ${esc(m.max)} in 24 Stunden</span><br><span class="st ${ab > j ? 'n' : 'j'}">${ab > j ? `Frühestens ${tagName(ab) === 'Heute' ? '' : tagName(ab).toLowerCase() + ' '}um ${uhr(ab)}` : 'Wieder möglich, falls nötig'}</span></span><button class="kn ${ab > j ? '' : 'v'}" data-a="gabe" data-v="${esc(m.id)}">${ich ? 'Nehmen' : 'Geben'}</button></div>`;
  }).join('') + '</div>';
  if (!ich) o += fieber();
  if (M.length) o += '<h2>Alle Medikamente</h2><div class="box">' + M.map(m => {
    const zu = m.ende && vonIso(m.ende) < h;
    const p = m.art === 'fest' ? (m.alle === 1 ? 'Täglich' : m.alle === 7 ? 'Jede Woche' : `Alle ${m.alle} Tage`) + ' um ' + m.zeiten.join(', ') + (zu ? ' (beendet)' : m.ende ? ' bis ' + dat(vonIso(m.ende)) : '') : `Mindestens ${m.abstand} Std Abstand, höchstens ${m.max}-mal in 24 Std`;
    return `<button class="reihe" data-a="med" data-v="${esc(m.id)}"><span class="kr me">${ic('pille')}</span><span class="m"><b>${esc(m.name)}</b><span class="sub">${esc(p)}</span></span></button>`;
  }).join('') + '</div>';
  o += `<button class="big" style="margin-top:14px" data-a="${ich ? 'medIch' : 'med'}">${ic('plus')}Medikament anlegen</button>`;
  if (ich) return o + '<p class="hin">Stillst du, frag bei jedem Medikament in der Praxis oder Apotheke nach.</p>';
  return o + '<p class="hin">Dosis und Abstände stehen auf dem Rezept oder im Beipackzettel. Hast du eine Gabe vergessen, gib nie die doppelte Menge, sondern frag in Apotheke oder Praxis.<br><br>Notfall: <b>112</b>. Giftnotruf (Berlin): <b>030 19240</b>. Ärztlicher Bereitschaftsdienst: <b>116 117</b>.</p>';
}
const terminTag = x => x.d !== undefined ? plusTage(vonIso(D.baby.geb), x.d) : plusMonate(vonIso(D.baby.geb), x.m);
const dran = () => { const h = tagVon(Date.now()); return TERMINE.filter(t => !D.done[t.id] && h >= terminTag(t.a) && h <= terminTag(t.b)); };
function tipps() {
  if (zuAlt()) return spassTipps();
  const {m} = alter(), g = vonIso(D.baby.geb), h = tagVon(Date.now());
  const akt = PHASEN.findIndex(p => m >= p.von && m < p.bis), i = phase ?? (akt < 0 ? PHASEN.length - 1 : akt), p = PHASEN[i];
  let o = `<button class="big zw" style="margin-top:8px" data-a="termine">${ic('termin')}Termine und Impfungen</button><h2>Tipps nach Alter</h2><div class="chips">${PHASEN.map((x, k) => `<button data-a="phase" data-v="${k}" aria-pressed="${k === i}">${x.name}${k === akt ? ' (jetzt)' : ''}</button>`).join('')}</div>`;
  const w = stufe(WACH, p.von);
  o += `<div class="box"><div class="reihe"><span class="kr sl">${ic('mond')}</span><span class="m"><b>${stufe(BEDARF, p.von)[1]} Schlaf am Tag</b><span class="sub">Zwischendurch meist ${dauer(w[1] * MIN)} bis ${dauer(w[2] * MIN)} wach</span></span></div>${p.tipps.map(([a, b, z]) => `<div class="reihe"><span class="m"><b>${a}</b>${b}${z ? '<br><button class="kn" style="margin-top:10px" data-a="termine">Termine ansehen</button>' : ''}</span></div>`).join('')}</div>`;
  const wm = phase === null ? m : i === akt ? m : p.von, T = {j:'Ja', t:'Mit Vorsicht', n:'Nein'};
  o += `<h2>Was darf ${esc(D.baby.name)} ${phase === null || i === akt ? 'jetzt' : 'mit ' + wm + ' Monaten'}?</h2><div class="chips">${['Alle', 'Essen', 'Schlafen', 'Alltag', 'Gesundheit'].map(x => `<button data-a="gruppe" data-v="${x}" aria-pressed="${x === gruppe}">${x}</button>`).join('')}</div><div class="box">`;
  o += DARF.filter(d => gruppe === 'Alle' || d.g === gruppe).map(d => {
    const s = stufe(d.s, wm), nx = d.s.find(x => x[0] > wm && x[1] !== s[1]);
    const wann = nx && nx[0] <= 48 ? `<br><span class="sub">${nx[1] === 'n' ? 'Nicht mehr' : nx[1] === 't' ? 'Mit Vorsicht' : 'Erlaubt'} ab ${dat(plusMonate(g, nx[0]), 1)} (${wort(nx[0], 'Monat', 'Monate')})</span>` : '';
    return `<div class="reihe" style="align-items:flex-start"><span class="m"><b>${d.n}</b>${s[2]}${wann}</span><span class="st ${s[1]}">${T[s[1]]}</span></div>`;
  }).join('') + '</div>';
  o += '<h2 id="termine">Termine und Impfungen</h2><div class="box">' + TERMINE.map(t => {
    const a = terminTag(t.a), b = terminTag(t.b), ok = D.done[t.id], jetzt = !ok && h >= a && h <= b, zu = !ok && h > b;
    return `<label class="reihe"><span class="m"><b>${t.n}</b><span class="sub">${t.k}, ${dat(a)} bis ${dat(b, 1)}<br>${t.t}</span>${jetzt ? '<br><span class="st t">Jetzt dran</span>' : zu ? '<br><span class="st n">Zeitraum vorbei, bitte in der Praxis fragen</span>' : ''}</span><input type="checkbox" class="sch" data-c="done" data-v="${t.id}" ${ok ? 'checked' : ''} aria-label="${t.n} erledigt"></label>`;
  }).join('') + '</div>';
  return o + '<p class="hin">Jedes Baby hat sein eigenes Tempo. Die Angaben sind allgemeine Empfehlungen für Deutschland (Stand 2026) und ersetzen keinen ärztlichen Rat. Kam dein Baby zu früh, frag in der Praxis, welches Alter für euch gilt.</p>';
}
const schlafAm = tag => { const e = plusTage(tag, 1); return D.ev.reduce((s, x) => x.t === 's' ? s + Math.max(0, Math.min(x.b || Date.now(), e) - Math.max(x.a, tag)) : s, 0); };
const anzahl = (t, tag) => D.ev.filter(x => x.t === t && x.a >= tag && x.a < plusTage(tag, 1)).length;
function verlauf() {
  const h = tagVon(Date.now()), X0 = 34, B = 316; let o = rueckblick() + '<h2>Letzte 7 Tage</h2><div class="box" style="padding-top:12px"><svg class="woche" viewBox="0 0 360 206" role="img" aria-label="Schlaf, Essen und Windeln der letzten 7 Tage im Tagesverlauf">';
  const px = t => { const d = new Date(t); return X0 + (d.getHours() * 60 + d.getMinutes()) / 1440 * B; };
  for (const u of [0, 6, 12, 18, 24]) o += `<text x="${X0 + u / 24 * B}" y="202" text-anchor="middle">${u}</text>`;
  for (let i = 0; i < 7; i++) {
    const t = plusTage(h, i - 6), e = plusTage(t, 1), y = 6 + i * 26;
    o += `<text x="6" y="${y + 15}">${new Date(t).toLocaleDateString('de-DE', {weekday:'short'})}</text><rect x="${X0}" y="${y}" width="${B}" height="20" rx="5" fill="var(--fl2)"/>`;
    for (const x of D.ev) {
      if (x.t === 's') { const a = Math.max(x.a, t), b = Math.min(x.b || Date.now(), e); if (b > a) { const x1 = px(a), x2 = b === e ? X0 + B : px(b); o += `<rect x="${x1}" y="${y}" width="${Math.max(1.5, x2 - x1)}" height="20" rx="2" fill="var(--sl)"/>`; } }
    }
    for (const x of D.ev) if ((x.t === 'e' || x.t === 'w') && x.a >= t && x.a < e) o += `<circle cx="${px(x.a)}" cy="${y + (x.t === 'e' ? 6 : 14)}" r="3.200" fill="var(--${x.t === 'e' ? 'es' : 'wi'})" stroke="var(--fl)"/>`;
  }
  o += '</svg><div class="leg"><span class="sl"><i></i>Schlaf</span><span class="es"><i></i>Essen</span><span class="wi"><i></i>Windel</span></div></div>';
  o += `<button class="big zw" style="margin-top:12px" data-a="arzt">${ic('termin')}Übersicht für die Praxis</button>`;
  const t = plusTage(h, -verTag), l = D.ev.filter(x => x.t === 's' ? x.a < plusTage(t, 1) && (x.b || Date.now()) > t : x.a >= t && x.a < plusTage(t, 1));
  o += `<h2>${tagName(t)}</h2><div class="zwei" style="margin-bottom:12px"><button class="big zw" data-a="tag" data-v="1">Tag davor</button><button class="big zw" style="margin:0;${verTag ? '' : 'visibility:hidden'}" data-a="tag" data-v="-1">Tag danach</button></div>`;
  o += `<div class="box"><div class="drei"><div class="sl"><b>${kurz(schlafAm(t))}</b><span class="sub">Schlaf</span></div><div class="es"><b>${anzahl('e', t)}</b><span class="sub">Mahlzeiten</span></div><div class="wi"><b>${anzahl('w', t)}</b><span class="sub">Windeln</span></div></div></div>`;
  return o + '<div class="box" style="margin-top:12px">' + (l.length ? l.map(eintrag).join('') : '<p class="leer">An diesem Tag ist nichts eingetragen.</p>') + '</div>';
}

/* ---------- Fenster ---------- */
let B = null, vorher = null;
function blatt(html, daten) { B = daten || {}; vorher = vorher || document.activeElement; $('#blatt').innerHTML = html; $('#blatt').scrollTop = 0; $('#dunkel').classList.add('auf'); for (const x of ['#haupt', '#kopf', '#nav']) $(x).inert = true; }
function zu() { B = null; $('#dunkel').classList.remove('auf'); $('#blatt').innerHTML = ''; for (const x of ['#haupt', '#kopf', '#nav']) $(x).inert = false; if (vorher && vorher.isConnected) vorher.focus({preventScroll:true}); vorher = null; if (D.baby) zeigen(); }
const feh = t => { $('#feh').textContent = t; };
const FEH = '<p class="feh" id="feh" role="alert"></p>', AB = '<button class="big zw" data-a="zu">Abbrechen</button>';
let mt, rueck;
function melden(t, r) { rueck = r; $('#meld').innerHTML = `<span>${esc(t)}</span>` + (r ? '<button data-a="rueck">Rückgängig</button>' : ''); $('#meld').style.display = 'flex'; clearTimeout(mt); mt = setTimeout(() => $('#meld').style.display = 'none', r ? 6000 : 3500); }
function dazu(e, t) { e.id = neuId(); D.ev.push(e); speichern(); melden(t, () => { D.ev = D.ev.filter(x => x.id !== e.id); speichern(); }); }
const zeitFeld = (id, l, t) => `<label class="f">${l}<input type="datetime-local" id="${id}" value="${t ? lokal(t) : ''}" max="${lokal(Date.now())}"></label>`;
const leseZeit = id => { const v = $(id).value; return v ? new Date(v).getTime() : NaN; };
const wahl = (o, k) => `<div class="wahl">${Object.entries(o).map(([a, b]) => `<button data-a="wahl" data-v="${a}" aria-pressed="${a === k}">${b}</button>`).join('')}</div>`;
function fEssen(e) {
  const l = letzte('e'), k = e ? e.k : l ? ({li:'re', re:'li'}[l.k] || l.k) : 'fl';
  blatt(`<h3>${e ? 'Mahlzeit ändern' : 'Mahlzeit eintragen'}</h3>${wahl(FK, k)}<div id="mlF" ${k === 'fl' ? '' : 'hidden'}><label class="f">Menge in ml (freiwillig)<input id="ml" type="number" inputmode="numeric" min="1" max="500" value="${esc(e ? e.ml || '' : l && l.ml || '')}"></label></div><div id="brF" class="zwei" style="margin-top:14px" ${k === 'li' || k === 're' ? '' : 'hidden'}><label class="f">Minuten links<input id="mli" type="number" inputmode="numeric" min="0" max="120" value="${esc(e && e.li || '')}"></label><label class="f">Minuten rechts<input id="mre" type="number" inputmode="numeric" min="0" max="120" value="${esc(e && e.re || '')}"></label></div>${zeitFeld('za', e && (e.li || e.re) ? 'Angefangen um' : 'Wann?', e ? e.a : Date.now())}${FEH}<button class="big" data-a="okE">Speichern</button>${e ? '<button class="big zw" data-a="loesch">Löschen</button>' : ''}${AB}`, {k, e});
}
function fFieber(e) {
  const k = e ? e.k : 'po';
  blatt(`<h3>${e ? 'Temperatur ändern' : 'Temperatur eintragen'}</h3><label class="f">Temperatur in Grad<input id="fc" type="text" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="zum Beispiel 37,2" value="${e ? esc((+e.c).toFixed(1).replace('.', ',')) : ''}"></label><p class="sub" style="margin-bottom:8px">Wo gemessen? Bei Babys ist es im Po am genauesten. An anderen Stellen fällt der Wert oft niedriger aus.</p>${wahl({po:'Im Po', oh:'Im Ohr', st:'Stirn', ac:'Unter dem Arm'}, k)}${zeitFeld('za', 'Wann?', e ? e.a : Date.now())}${FEH}<button class="big" data-a="okF">Speichern</button>${e ? '<button class="big zw" data-a="loesch">Löschen</button>' : ''}${AB}`, {k, e});
}
function fWindel(e) {
  const k = e ? e.k : 'n';
  blatt(`<h3>${e ? 'Windel ändern' : 'Windel gewechselt'}</h3>${wahl(WK, k)}${zeitFeld('za', 'Wann?', e ? e.a : Date.now())}${FEH}<button class="big" data-a="okW">Speichern</button>${e ? '<button class="big zw" data-a="loesch">Löschen</button>' : ''}${AB}`, {k, e});
}
function fSchlaf(e) {
  const j = Date.now();
  blatt(`<h3>${e ? 'Schlaf ändern' : 'Schlaf nachtragen'}</h3>${zeitFeld('za', 'Eingeschlafen', e ? e.a : j - STD)}${zeitFeld('zb', 'Aufgewacht' + (e && !e.b ? ' (leer lassen, wenn es noch schläft)' : ''), e ? e.b : j)}${FEH}<button class="big" data-a="okS">Speichern</button>${e ? '<button class="big zw" data-a="loesch">Löschen</button>' : ''}${AB}`, {e});
}
function fMedEv(e) {
  const m = alleMeds().find(x => x.id === e.m);
  blatt(`<h3>${esc(m ? m.name : e.name || 'Medikament')}</h3>${zeitFeld('za', e.aus ? 'Ausgelassen um' : (m && m.ich ? 'Genommen um' : 'Gegeben um'), e.a)}${FEH}<button class="big" data-a="okM">Speichern</button><button class="big zw" data-a="loesch">Löschen</button>${AB}`, {e});
}
function fGabe(m, slot) {
  const w = warnung(m, slot);
  blatt(`<h3>${esc(m.name)}</h3><p style="font-size:18px">${esc(m.dosis || '')}</p>${w ? `<p class="hin"><b class="spaet">Achtung: ${esc(w)}</b></p>` : ''}${zeitFeld('za', m.ich ? 'Genommen um' : 'Gegeben um', Date.now())}${FEH}<button class="big ${w ? 'no' : ''}" data-a="okG">${w ? 'Trotzdem eintragen' : m.ich ? 'Genommen' : 'Gegeben'}</button>${slot ? '<button class="big zw" data-a="aus">Diese Gabe auslassen</button>' : ''}${AB}`, {m, slot});
}
function fMed(m, ich) {
  const art = m ? m.art : 'fest';
  blatt(`<h3>${m ? 'Medikament ändern' : 'Medikament anlegen'}</h3><label class="f">Name<input id="mn" maxlength="60" autocomplete="off" placeholder="zum Beispiel Vitamin D" value="${esc(m ? m.name : '')}"></label>
  <label class="f">Dosis, wie verordnet<input id="md" maxlength="60" autocomplete="off" placeholder="zum Beispiel 1 Tablette" value="${esc(m ? m.dosis : '')}"></label>
  ${wahl({fest:'Feste Zeiten', bedarf:'Nur bei Bedarf'}, art)}
  <div id="fest" ${art === 'fest' ? '' : 'hidden'}><div id="zl"></div><button class="kn" style="margin-top:4px" data-a="zeitPlus">Weitere Uhrzeit</button>
  <label class="f">Wie oft?<select id="al">${[[1,'Jeden Tag'],[2,'Alle 2 Tage'],[3,'Alle 3 Tage'],[7,'Jede Woche'],[14,'Alle 2 Wochen']].map(([a, b]) => `<option value="${a}" ${m && m.alle === a ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
  <div class="zwei"><label class="f">Ab<input id="ms" type="date" value="${esc(m && m.start || iso(Date.now()))}"></label><label class="f">Bis (freiwillig)<input id="me" type="date" value="${esc(m && m.ende || '')}"></label></div></div>
  <div id="bedarf" ${art === 'bedarf' ? '' : 'hidden'}><label class="f">Mindestabstand in Stunden<input id="mg" type="number" inputmode="decimal" min="1" max="72" step="0.5" value="${esc(m && m.abstand || '')}"></label><label class="f">Höchstens wie oft in 24 Stunden?<input id="mx" type="number" inputmode="numeric" min="1" max="24" value="${esc(m && m.max || '')}"></label><p class="sub">Beides steht im Beipackzettel oder auf dem Rezept.</p></div>
  ${FEH}<button class="big" data-a="okMed">Speichern</button>${m ? '<button class="big zw" data-a="medWeg">Medikament löschen</button>' : ''}${AB}`, {k:art, m, ich:m ? m.ich : ich, z:m && m.zeiten ? [...m.zeiten] : ['08:00']});
  zeiten();
}
function zeiten() { $('#zl').innerHTML = B.z.map((z, i) => `<div style="display:flex;gap:10px;align-items:flex-end"><label class="f" style="flex:1;margin:12px 0 6px">${B.z.length > 1 ? i + 1 + '. ' : ''}Uhrzeit<input type="time" data-z="${i}" value="${z}"></label>${B.z.length > 1 ? `<button class="kn" style="margin-bottom:8px;min-height:48px" data-a="zeitWeg" data-v="${i}">Entfernen</button>` : ''}</div>`).join(''); }
function fEinst() {
  const oben = B && B.einst ? $('#blatt').scrollTop : 0;
  const c = D.cfg, w = wachzeit(), sw = (k, t, s) => `<label class="reihe"><span class="m"><b>${t}</b>${s ? `<span class="sub">${s}</span>` : ''}</span><input type="checkbox" class="sch" data-c="cfg" data-v="${k}" ${c[k] ? 'checked' : ''}></label>`;
  const op = (id, v, auto) => `<select id="${id}" data-c="zahl"><option value="0">Automatisch nach Alter (${kurz(auto * MIN)})</option>${[60,90,120,150,180,210,240,270,300,360].map(x => `<option value="${x}" ${v === x ? 'selected' : ''}>${dauer(x * MIN)}</option>`).join('')}</select>`;
  blatt(`<h3>Einstellungen</h3><label class="f">Name<input id="eN" maxlength="40" value="${esc(D.baby.name)}"></label><label class="f">Geburtsdatum<input id="eG" type="date" max="${iso(Date.now())}" value="${esc(D.baby.geb)}"></label>${FEH}
  <button class="big" data-a="okB">Name und Datum speichern</button>${D.andere.length ? `<button class="big zw" data-a="kindWeg">${esc(D.baby.name)} entfernen</button>` : ''}
  <h2>Erinnerungen</h2>${N ? '' : '<p class="hin">Diese Version kann dich nicht erinnern. Was als Nächstes dran ist, siehst du auf der Startseite.</p>'}${N ? sw('rS', 'Schlaf', '10 Minuten vorher') + sw('rE', 'Essen') + sw('rW', 'Windel') + sw('rM', 'Medikamente', 'Mit zweiter Erinnerung nach 30 Minuten') : ''}${sw('still', 'Still-Timer', 'Auf der Startseite anzeigen')}${sw('ruhe', 'Nachtruhe', N ? 'Keine Meldungen für Schlaf und Windel' : 'Nachts keine nächste Schlafzeit anzeigen')}
  <div class="zwei" style="margin-top:12px"><label class="f">Nacht von<input id="von" type="time" data-c="zeit" value="${c.von}"></label><label class="f">bis<input id="bis" type="time" data-c="zeit" value="${c.bis}"></label></div>
  ${N ? '<button class="big zw" style="margin-top:14px" data-a="probe">Erinnerung testen</button>' : ''}
  <h2>Abstände</h2><label class="f">Zwischen den Mahlzeiten${op('essen', D.abst.essen, stufe(ESSEN, alter().m)[1])}</label><label class="f">Zwischen den Windeln${op('windel', D.abst.windel, stufe(WINDEL, alter().m)[1])}</label>
  <p class="sub">Schlaf: ungefähr alle ${kurz(w.min * MIN)}. ${w.gelernt ? 'Eure letzten 7 Tage sind schon eingerechnet.' : 'Nach ein paar Tagen lernt die App euren eigenen Rhythmus und die üblichen Uhrzeiten dazu.'} Hunger- und Müdigkeitszeichen gehen immer vor.</p>
  ${einstHandy(sw)}
  <h2>Aussehen</h2>${designWahl()}<label class="f">Hell oder dunkel<select id="thema" data-c="thema">${[['auto','Wie das Handy'],['hell','Hell'],['dunkel','Dunkel']].map(([a, b]) => `<option value="${a}" ${c.thema === a ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
  <h2>Daten</h2><button class="big zw" data-a="export">Sicherung speichern</button><button class="big zw" data-a="importieren">Sicherung wiederherstellen</button><button class="big zw" data-a="alles">Alles löschen</button><h2>Version ${VERSION}</h2>${N ? '<button class="big zw" data-a="update">Nach Update suchen</button>' : ''}<button class="big" style="margin-top:22px" data-a="zu">Fertig</button>`, {einst:true});
  $('#blatt').scrollTop = oben;
}
function frage(t, s, k, fn) { blatt(`<h3>${esc(t)}</h3><p>${esc(s)}</p><button class="big no" style="margin-top:18px" data-a="ja">${esc(k)}</button>${AB}`, {fn}); }
function pruef(a) { if (!Number.isFinite(a)) return 'Bitte eine Uhrzeit angeben.'; if (a > Date.now() + MIN) return 'Der Zeitpunkt liegt in der Zukunft.'; return ''; }
function medEv(m, e, text) { const k = m.ich ? D.ich : D; zu(); weg('med-' + m.id, m.ich); e.id = neuId(); k.ev.push(e); speichern(); melden(text, () => { k.ev = k.ev.filter(x => x.id !== e.id); speichern(); }); }
function fertig(e, neu, text, tag) { zu(); weg(tag); if (e) { Object.assign(e, neu); speichern(); melden('Gespeichert'); } else dazu(neu, text); }

const TU = {
  tab: v => { tab = v; seite = null; phase = null; verTag = 0; zeigen(); $('#haupt').scrollTop = 0; },
  los: () => { const n = $('#oName').value.trim(), g = $('#oGeb').value; if (!n) return feh('Bitte gib einen Namen ein.'); if (!istTag(g)) return feh('Bitte gib das Geburtsdatum ein.'); if (vonIso(g) > Date.now()) return feh('Das Geburtsdatum liegt in der Zukunft.'); D.baby = {name:n, geb:g}; speichern(); if (N) N.erlauben(); },
  schlaf: () => { weg('schlaf'); dazu({t:'s', a:Date.now(), b:null}, 'Schlaf gestartet'); },
  wach: () => { const s = laeuft(); if (!s) return; s.b = Math.max(Date.now(), s.a + 1000); speichern(); melden('Aufgewacht eingetragen', () => { if (!laeuft()) { s.b = null; speichern(); } }); },
  termine: () => { TU.tab('tipps'); $('#termine').scrollIntoView(); },
  wechsel, neuKind: fKind,
  okKind: () => {
    const n = $('#kN').value.trim(), g = $('#kG').value;
    if (!n) return feh('Bitte gib einen Namen ein.');
    if (!istTag(g) || vonIso(g) > Date.now()) return feh('Bitte gib ein gültiges Geburtsdatum ein.');
    const k = KIND(); k.baby = {name:n, geb:g}; D.andere.push(k); zu(); wechsel(k.kid); TU.tab('heute'); melden(n + ' ist angelegt');
  },
  kindWeg: () => { const id = D.kid; frage(`${D.baby.name} entfernen?`, 'Alle Einträge, Medikamente und Erinnerungen dieses Kindes werden gelöscht. Das lässt sich nicht rückgängig machen.', 'Entfernen', () => { zu(); wechsel(kinder().find(k => k.kid !== id).kid); D.andere = D.andere.filter(k => k.kid !== id); speichern(); fotosAufraeumen(); }); },
  messArt: v => { messArt = v; zeigen(); },
  neuMess: () => fMess(), neuNotiz: () => fNotiz(), neuMale: () => fMale(), neuKost: () => fKost(),
  messB: v => fMess(D.mess.find(x => x.id === v)), notizB: v => fNotiz(D.notiz.find(x => x.id === v)), maleB: v => fMale(D.male.find(x => x.id === v)), kostB: v => fKost(D.kost.find(x => x.id === v)),
  vor: (v, b) => { $('#nt').value = b.textContent; b.parentNode.querySelectorAll('button').forEach(x => { x.style.outline = x === b ? '2px solid var(--sl)' : ''; }); },
  listeWeg: () => { const {l, x} = B, kid = D.kid; zu(); D[l] = D[l].filter(y => y !== x); speichern(); melden('Gelöscht', () => { if (D.kid === kid) { D[l].push(x); speichern(); } }); },
  okMess: () => {
    const [a, f] = leseTag(), z = k => { const v = $('#m' + k).value.trim().replace(',', '.'); return v ? Number(v) : 0; };
    let kg = z('kg'); const cm = z('cm'), ku = z('ku');
    if (kg >= 400) kg /= 1000; // Gramm statt Kilogramm eingegeben
    if (!kg && !cm && !ku && ![kg, cm, ku].some(Number.isNaN)) return feh('Bitte gib mindestens einen Wert ein.');
    if (!(kg === 0 || (kg >= .4 && kg <= 40))) return feh('Das Gewicht passt nicht. Gib es in Kilogramm ein, zum Beispiel 6,45.');
    if (!(cm === 0 || (cm >= 25 && cm <= 130))) return feh('Die Größe passt nicht. Gib sie in Zentimetern ein.');
    if (!(ku === 0 || (ku >= 20 && ku <= 60))) return feh('Der Kopfumfang passt nicht. Gib ihn in Zentimetern ein.');
    if (f) return feh(f);
    if (!B.x && !(kg && messArt === 'kg')) messArt = kg ? 'kg' : cm ? 'cm' : 'ku';
    inListe({a, kg, cm, ku}, 'Messung gespeichert');
  },
  okNotiz: () => { const n = $('#nt').value.trim(); if (!n) return feh('Bitte schreib etwas auf.'); inListe(B.x ? {n} : {n, a:Date.now(), ok:false}, 'Notiz gespeichert'); },
  okMale: () => { const n = $('#nt').value.trim(), [a, f] = leseTag(); if (!n) return feh('Bitte schreib auf, was es war.'); if (f) return feh(f); inListe({n, a, f:B.f || ''}, 'Gespeichert'); },
  okKost: () => {
    const n = $('#nt').value.trim(), [a, f] = leseTag(), v = B.k, txt = $('#kt').value.trim();
    if (!n) return feh('Bitte gib ein Lebensmittel ein.');
    if (f) return feh(f);
    if (D.kost.some(x => x !== B.x && x.n.toLowerCase() === n.toLowerCase())) return feh(`${n} steht schon in der Liste. Tippe es dort an, um es zu ändern.`);
    inListe({n, a, v, txt}, 'Gespeichert');
    const m = alter(a).m, sag = (t, s) => { $('#meld').style.display = 'none'; blatt(`<h3 class="spaet">${t}</h3><p>${s}</p><button class="big" style="margin-top:18px" data-a="zu">Verstanden</button>`); };
    if (v === 'r') sag('Nicht vertragen', 'Gib das Lebensmittel erst einmal nicht mehr und sprich mit der Kinderarztpraxis. Bekommt dein Kind schlecht Luft, schwellen Gesicht oder Lippen an oder wird es schlapp und blass: sofort 112.');
    else if (/honig/i.test(n) && !/melone/i.test(n) && m < 12) sag('Honig ist im ersten Jahr gefährlich', 'Er kann eine schwere Vergiftung auslösen, den Säuglingsbotulismus. Gib keinen Honig mehr und ruf in der Kinderarztpraxis an. Ist dein Baby verstopft, trinkt es schwach oder wirkt es schlaff: sofort zum Arzt oder 112.');
    else if (m < 4) sag('Dafür ist es noch früh', 'Beikost ist frühestens mit 4 Monaten dran. Bis dahin reicht Milch völlig aus. Frag am besten in der Kinderarztpraxis nach.');
  },
  neuF: () => fFieber(), arzt: fArzt,
  okF: () => {
    const a = leseZeit('#za'), f = pruef(a), c = Math.round(parseFloat($('#fc').value.replace(',', '.')) * 10) / 10, alt = B.e;
    if (!(c >= 34 && c <= 43)) return feh('Bitte gib eine Temperatur zwischen 34 und 43 Grad ein.');
    if (f) return feh(f);
    const n = {t:'f', a, c, k:B.k}; fertig(alt, n, 'Temperatur eingetragen', 'fieber');
    const e = alt || n, r = fieberRat(e);
    if (e === letzte('f') && r.stufe !== 'j') { $('#meld').style.display = 'none'; blatt(`<h3 class="${r.stufe === 'n' ? 'spaet' : ''}">${grad(c)}: ${r.k}</h3><p>${r.text}</p><button class="big" style="margin-top:18px" data-a="zu">Verstanden</button>`); }
  },
  stStart: v => { if (D.still) return; const j = Date.now(); D.still = {a:j, k:v, seit:j, li:0, re:0}; weg('essen'); speichern(); },
  stSeite: () => { const s = D.still; if (!s) return; const j = Date.now(); s[s.k] += j - s.seit; s.k = s.k === 'li' ? 're' : 'li'; s.seit = j; speichern(); },
  stWeg: () => { const s = D.still; D.still = null; speichern(); melden('Verworfen', () => { if (!D.still) { D.still = s; speichern(); } }); },
  stFertig: () => {
    const s = D.still; if (!s) return;
    const min = k => { const ms = stillMs(k, s); return ms < 20000 ? 0 : Math.max(1, Math.round(ms / MIN)); }, li = min('li'), re = min('re');
    D.still = null;
    // Timer vergessen: Zeit lieber von Hand eintragen lassen
    if (li + re > 60) { const e = {id:neuId(), t:'e', a:s.a, b:null, k:s.k, ml:0, li:0, re:0}; D.ev.push(e); speichern(); fEssen(e); return feh(`Der Timer lief ${dauer((li + re) * MIN)}. Trag bitte ein, wie lange es wirklich war.`); }
    dazu({t:'e', a:s.a, b:null, k:s.k, ml:0, li, re}, 'Stillen eingetragen');
  },
  neuE: () => fEssen(), neuW: () => fWindel(), nachS: () => fSchlaf(), einst: fEinst, zu,
  zuTermin: () => { TU.tab('mehr'); TU.seite('termine'); },
  bearb: v => { const e = [...D.ev, ...D.ich.ev].find(x => x.id === v); if (e) ({s:fSchlaf, e:fEssen, w:fWindel, m:fMedEv, f:fFieber})[e.t](e); },
  wahl: (v, b) => { B.k = v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); if ($('#mlF')) { $('#mlF').hidden = v !== 'fl'; $('#brF').hidden = v !== 'li' && v !== 're'; } if ($('#fest')) { $('#fest').hidden = v !== 'fest'; $('#bedarf').hidden = v !== 'bedarf'; } },
  okE: () => { const a = leseZeit('#za'), f = pruef(a), ml = Math.round(+$('#ml').value) || 0; if (f) return feh(f); if (B.k === 'fl' && (ml < 0 || ml > 500)) return feh('Bitte eine Menge bis 500 ml angeben.'); const br = B.k === 'li' || B.k === 're', li = br ? Math.round(+$('#mli').value) || 0 : 0, re = br ? Math.round(+$('#mre').value) || 0 : 0; if (li < 0 || re < 0 || li > 120 || re > 120) return feh('Bitte höchstens 120 Minuten pro Seite angeben.'); fertig(B.e, {t:'e', a, k:B.k, ml:B.k === 'fl' ? ml : 0, li, re}, 'Mahlzeit eingetragen', 'essen'); },
  okW: () => { const a = leseZeit('#za'), f = pruef(a); if (f) return feh(f); fertig(B.e, {t:'w', a, k:B.k}, 'Windel eingetragen', 'windel'); },
  okS: () => {
    const a = leseZeit('#za'), offen = B.e && !B.e.b && !$('#zb').value, b = offen ? null : leseZeit('#zb'), f = pruef(a) || (offen ? '' : pruef(b));
    if (f) return feh(f); if (b !== null && b <= a) return feh('Aufgewacht muss nach Eingeschlafen liegen.');
    const x = D.ev.find(y => y.t === 's' && y !== B.e && y.a < (b ?? Date.now()) - MIN && (y.b || Date.now()) > a + MIN);
    if (x) return feh(`Das überschneidet sich mit dem Schlaf ab ${uhr(x.a)} Uhr.`);
    fertig(B.e, {t:'s', a, b}, 'Schlaf eingetragen', 'schlaf');
  },
  okM: () => { const a = leseZeit('#za'), f = pruef(a); if (f) return feh(f); fertig(B.e, {a}); },
  loesch: () => { const e = B.e, k = D.ich.ev.includes(e) ? D.ich : D; zu(); k.ev = k.ev.filter(x => x !== e); speichern(); melden('Gelöscht', () => { k.ev.push(e); speichern(); }); },
  gabe: (v, b) => { const m = alleMeds().find(x => x.id === v); if (m) fGabe(m, b.dataset.s ? +b.dataset.s : null); },
  okG: () => { const a = leseZeit('#za'), f = pruef(a), {m, slot} = B; if (f) return feh(f); medEv(m, {t:'m', a, m:m.id, name:m.name, slot:slot ? slotId(slot) : null}, m.name + ' eingetragen'); },
  aus: () => { const {m, slot} = B; medEv(m, {t:'m', a:Date.now(), m:m.id, name:m.name, slot:slotId(slot), aus:true}, 'Gabe ausgelassen'); },
  med: v => fMed(alleMeds().find(x => x.id === v)),
  zeitPlus: () => { if (B.z.length < 12) { B.z.push(['08:00', '20:00', '14:00', '18:00', '12:00'].find(z => !B.z.includes(z)) || '10:00'); zeiten(); } },
  zeitWeg: v => { B.z.splice(+v, 1); zeiten(); },
  okMed: () => {
    const name = $('#mn').value.trim(), dosis = $('#md').value.trim(), alt = B.m; let n;
    if (!name) return feh('Bitte gib einen Namen ein.');
    if (B.k === 'fest') {
      const z = [...new Set(B.z)].sort(), start = $('#ms').value, ende = $('#me').value;
      if (!z.length || !z.every(istZeit)) return feh('Bitte alle Uhrzeiten ausfüllen.');
      if (!istTag(start)) return feh('Bitte gib ein Startdatum an.');
      if (ende && ende < start) return feh('Das Enddatum liegt vor dem Startdatum.');
      n = {name, dosis, art:'fest', zeiten:z, alle:+$('#al').value, start, ende};
    } else {
      const abstand = +$('#mg').value.replace(',', '.'), max = parseInt($('#mx').value);
      if (!(abstand >= 1 && abstand <= 72)) return feh('Bitte gib den Mindestabstand in Stunden an.');
      if (!(max >= 1 && max <= 24)) return feh('Bitte gib an, wie oft es höchstens gegeben werden darf.');
      n = {name, dosis, art:'bedarf', abstand, max};
    }
    // Bei neuem Zeitplan zählen nur Gaben ab jetzt, sonst wären frühere Uhrzeiten sofort überfällig.
    const gleich = alt && alt.art === n.art && JSON.stringify(alt.zeiten) === JSON.stringify(n.zeiten) && alt.start === n.start && alt.alle === n.alle;
    n.id = alt ? alt.id : neuId(); n.neu = gleich ? alt.neu : Date.now() - 5 * MIN;
    const ml = B.ich ? D.ich.meds : D.meds; if (B.ich) n.ich = true;
    if (alt) ml[ml.indexOf(alt)] = n; else ml.push(n);
    zu(); speichern(); melden('Gespeichert'); if (N && !N.darfMelden()) N.erlauben();
  },
  medWeg: () => { const m = B.m; frage(`${m.name} löschen?`, (N ? 'Die App erinnert dich dann nicht mehr daran. ' : '') + 'Bisherige Einträge bleiben im Verlauf.', 'Löschen', () => { const k = m.ich ? D.ich : D; k.meds = k.meds.filter(x => x !== m); weg('med-' + m.id, m.ich); zu(); speichern(); }); },
  ja: () => B.fn(), rueck: () => { $('#meld').style.display = 'none'; const r = rueck; rueck = null; if (r) r(); },
  phase: v => { phase = +v; zeigen(); }, gruppe: v => { gruppe = v; zeigen(); },
  tag: v => { verTag = Math.max(0, verTag + +v); zeigen(); },
  okB: () => { const n = $('#eN').value.trim(), g = $('#eG').value; if (!n || !istTag(g) || vonIso(g) > Date.now()) return feh('Bitte Name und ein gültiges Geburtsdatum angeben.'); D.baby = {name:n, geb:g}; phase = null; speichern(); melden('Gespeichert'); },
  update: () => { melden('Ich schaue nach …'); N.updateSuchen(); },
  dunkel: () => { D.cfg.thema = istDunkel() ? 'hell' : 'dunkel'; speichern(); },
  erlauben: () => N && N.erlauben(),
  probe: () => { if (!N.darfMelden()) return N.erlauben(); N.probe(); melden('In 10 Sekunden kommt eine Test-Erinnerung'); },
  export: () => {
    const t = JSON.stringify(D), n = 'JustBaby-' + iso(Date.now()) + '-' + uhr(Date.now()).replace(':', '') + '.json';
    if (N) return melden(N.sichern(n, t) ? 'Gespeichert unter Dokumente, JustBaby. Fotos sind nicht dabei' : 'Sichern hat nicht geklappt');
    const datei = new File([t], n, {type:'application/json'}), laden = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = n; a.click(); };
    if (navigator.maxTouchPoints && navigator.canShare && navigator.canShare({files:[datei]})) navigator.share({files:[datei]}).catch(e => { if (e.name !== 'AbortError') laden(); });
    else laden();
  },
  importieren: () => { if (N) return N.oeffnen(); const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => babyImport(await i.files[0].text()); i.click(); },
  alles: () => frage('Wirklich alles löschen?', 'Alle Kinder, Einträge, Medikamente und Erinnerungen verschwinden. Das lässt sich nicht rückgängig machen.', 'Alles löschen', () => { D = LEER(); $('#inhalt').innerHTML = ''; tab = 'heute'; seite = null; zu(); speichern(); fotosAufraeumen(); })
};
window.babyImport = t => {
  let d = null; try { d = normal(JSON.parse(t)); } catch (e) {}
  if (!d || !d.baby) return melden('Das ist keine JustBaby-Sicherung');
  const los = () => { D = d; zu(); speichern(); melden('Sicherung wiederhergestellt'); };
  D.baby ? frage('Sicherung wiederherstellen?', `Die jetzigen Daten werden ersetzt durch die Sicherung von ${[d, ...d.andere].map(k => k.baby.name).join(', ')} mit ${wort([d, ...d.andere].reduce((n, k) => n + k.ev.length, 0), 'Eintrag', 'Einträgen')}.`, 'Ersetzen', los) : los();
};
window.babyUpdate = s => melden(s === 'aktuell' ? 'Du hast schon die neueste Version' : 'Kein Update geladen. Ist das Internet an?');
window.babyBack = () => { if (B) { zu(); return true; } if (tab === 'mehr' && seite) { TU.seite(''); return true; } if (D.baby && tab !== 'heute') { TU.tab('heute'); return true; } return false; };
window.babyResume = () => { gabenHolen(); planen(); if (!B) zeigen(); };

document.addEventListener('click', ev => {
  if (ev.target.id === 'dunkel') return zu();
  const b = ev.target.closest('[data-a]'); if (b) TU[b.dataset.a](b.dataset.v, b);
});
document.addEventListener('change', ev => {
  const x = ev.target, c = x.dataset.c;
  if (x.dataset.z) { B.z[+x.dataset.z] = x.value; return; }
  if (!c) return;
  if (c === 'punkt') { const p = dieListe().p.find(y => y.id === x.dataset.v); if (p) p.ok = x.checked; }
  else if (c === 'notiz') { const n = D.notiz.find(y => y.id === x.dataset.v); if (n) n.ok = x.checked; }
  else if (c === 'done') { if (x.checked) D.done[x.dataset.v] = Date.now(); else delete D.done[x.dataset.v]; }
  else if (c === 'cfg') { D.cfg[x.dataset.v] = x.checked; if (x.dataset.v === 'widget') { speichern(); return fEinst(); } }
  else if (c === 'zahl') D.abst[x.id] = +x.value;
  else if (c === 'thema') D.cfg.thema = x.value;
  else if (c === 'zeit') { if (!istZeit(x.value)) return; D.cfg[x.id] = x.value; }
  speichern();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && B) zu(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => B ? thema() : zeigen());
setInterval(() => { if (D.still && !B && $('#stU') && !document.hidden) { $('#stU').textContent = mmss(stillMs(D.still.k)); $('#stG').textContent = `Links ${mmss(stillMs('li'))}, rechts ${mmss(stillMs('re'))}`; } }, 1000);
setInterval(() => { if (!B && D.baby && !document.hidden) zeigen(); }, 20000);
Object.assign(TU, TU_MEHR);
gabenHolen();
fotosLaden();
if (D.baby) { fotosAufraeumen(); speichern(); } else { zeigen(); planen(); } // Speichern übernimmt ältere Daten ins neue Format
try { const v = localStorage.getItem('jb-version'); if (v && v !== VERSION && N) melden('JustBaby ist jetzt auf Version ' + VERSION); localStorage.setItem('jb-version', VERSION); } catch (e) {}
