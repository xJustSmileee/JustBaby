'use strict';
/* Bereich „Mehr“: Termine, Notizen, Wachstum, Erste Male, Zähne, Beikost, Milch, Checklisten, Für dich.
   Wird vor app.js geladen und benutzt dessen Helfer erst beim Aufruf. */

const LISTEN_START = {
  Wickeltasche: ['Windeln', 'Feuchttücher', 'Wickelunterlage', 'Wechselkleidung', 'Spucktuch', 'Müllbeutel', 'Schnuller', 'Essen oder Fläschchen'],
  Arzttermin: ['Gelbes Heft', 'Impfpass', 'Versichertenkarte', 'Fragen aufgeschrieben', 'Windel und Wechselkleidung', 'Kuscheltuch'],
  Reise: ['Kindersitz', 'Reisebett und Schlafsack', 'Kinderwagen oder Trage', 'Fieberthermometer', 'Medikamente', 'Sonnenhut und Sonnenschutz', 'Lieblingsspielzeug', 'Ausweis des Kindes']
};
const punkt = n => ({id:neuId(), n, ok:false});
const startListen = () => Object.entries(LISTEN_START).map(([n, p]) => ({id:neuId(), n, p:p.map(punkt)}));
// Haltbarkeit in Tagen, vorsichtig gewählt
const MILCH = {k:['Kühlschrank', 3, '3 Tage bei 4 bis 6 Grad'], f:['Tiefkühlfach', 14, 'etwa 2 Wochen im Fach des Kühlschranks'], g:['Gefriertruhe', 180, 'bis 6 Monate bei −18 Grad']};
const kann = f => !!N && typeof N[f] === 'function'; // ältere APKs haben manche Funktionen nicht
let seite = null, listeId = null;

/* ---------- Prüfen beim Laden ---------- */
function normMehr(l, o) {
  const zahl = Number.isFinite, txt = (x, n) => String(x || '').slice(0, n), li = x => Array.isArray(x) ? x.filter(Boolean) : [];
  l.listen = Array.isArray(o.listen) ? li(o.listen).filter(x => x.n).map(x => ({id:String(x.id || neuId()), n:txt(x.n, 40), p:li(x.p).filter(y => y.n).map(y => ({id:String(y.id || neuId()), n:txt(y.n, 100), ok:!!y.ok}))})) : startListen();
  l.milch = li(o.milch).filter(x => zahl(x.a) && x.ml > 0 && MILCH[x.o]).map(x => ({id:String(x.id || neuId()), a:x.a, ml:+x.ml, o:x.o, weg:zahl(x.weg) ? x.weg : 0}));
  const i = o.ich || {}, w = i.wasser || {}, k = normKind({ev:li(i.ev), meds:li(i.meds)});
  l.ich = {ev:k.ev.filter(e => e.t === 'm'), meds:k.meds.map(m => ({...m, ich:true})), wasser:{tag:txt(w.tag, 10), n:Math.max(0, Math.min(40, parseInt(w.n) || 0))}, stim:{}};
  for (const [t, s] of Object.entries(i.stim || {})) if (istTag(t) && STIM[s]) l.ich.stim[t] = s;
}

/* ---------- Übersicht mit Kacheln ---------- */
const naechsterTermin = () => D.term.filter(t => t.a > Date.now() - STD).sort((a, b) => a.a - b.a)[0];
const milchDa = () => D.milch.filter(x => !x.weg);
const milchBis = x => plusTage(x.a, MILCH[x.o][1]);
const SEITEN = {
  termine:['Termine', 'termin', () => sTermine(), () => { const t = naechsterTermin(); return t ? `${esc(t.n)}, ${dat(t.a)}` : 'Arzt, Hebamme, Kurse'; }],
  notiz:['Fragen und Notizen', 'stift', () => sNotiz(), () => { const n = D.notiz.filter(x => !x.ok).length; return n ? n + ' offen' : 'Für den Arzttermin'; }],
  wachstum:['Gewicht und Größe', 'waage', () => sWachstum(), () => { const x = letztesMass('kg'); return x ? mz('kg', x.kg) : 'Mit Kurve'; }],
  male:['Erste Male', 'herz', () => sMale(), () => D.male.length ? D.male.length + ' festgehalten' : 'Mit Datum und Foto'],
  zahn:['Zähne', 'zahn', () => sZahn(), () => Object.keys(D.zahn).length + ' von 20'],
  kost:['Beikost', 'loeffel', () => sKost(), () => D.kost.length ? D.kost.length + ' probiert' : 'Was schon probiert wurde'],
  milch:['Abpumpen', 'flasche', () => sMilch(), () => { const s = milchDa().filter(x => milchBis(x) > Date.now()).reduce((n, x) => n + x.ml, 0); return s ? s + ' ml Vorrat' : 'Menge und Vorrat'; }],
  listen:['Checklisten', 'liste', () => sListen(), () => 'Wickeltasche, Reise'],
  ich:['Für dich', 'mond', () => sIch(), () => 'Trinken, Medikamente']
};
function mehr() {
  if (!SEITEN[seite]) return `<div class="kach">${Object.entries(SEITEN).map(([k, [n, i, , s]]) => `<button data-a="seite" data-v="${k}">${ic(i)}<b>${n}</b><span class="sub">${s()}</span></button>`).join('')}</div>`;
  return `<button class="kn zurueck" data-a="seite" data-v="">${ic('links')}Zurück</button>` + SEITEN[seite][2]();
}
const kn = (a, i, t) => `<button class="big zw" style="margin-top:12px" data-a="${a}">${ic(i)}${t}</button>`;

/* ---------- Eigene Termine ---------- */
const VOR = {b:'Tag vorher und 2 Stunden vorher', t:'Am Tag vorher um 18 Uhr', s:'2 Stunden vorher', n:'Keine Erinnerung'};
const wann = t => `${new Date(t).toLocaleDateString('de-DE', {weekday:'short', day:'numeric', month:'long'})}, ${uhr(t)} Uhr`;
function terminPlan() {
  return D.term.flatMap(t => [
    'bt'.includes(t.vor) && ['t', slotZeit(plusTage(tagVon(t.a), -1), '18:00'), `Morgen: ${t.n}`],
    'bs'.includes(t.vor) && ['s', t.a - 2 * STD, `Um ${uhr(t.a)} Uhr: ${t.n}`]
  ].filter(x => x && x[1] > Date.now()).map(([k, at, title]) => ({id:`termin-${t.id}-${k}`, tag:'termin-' + t.id, at, title, body:wann(t.a) + (t.ort ? ', ' + t.ort : ''), ch:'baby', rep:0, until:0})));
}
function sTermine() {
  const j = Date.now(), k = D.term.filter(t => t.a >= j - STD).sort((a, b) => a.a - b.a), v = D.term.filter(t => t.a < j - STD).sort((a, b) => b.a - a.a).slice(0, 5);
  const z = t => `<button class="reihe" data-a="termB" data-v="${esc(t.id)}"><span class="kr sl">${ic('termin')}</span><span class="m"><b>${esc(t.n)}</b><span class="sub">${wann(t.a)}${t.ort ? '<br>' + esc(t.ort) : ''}</span></span></button>`;
  return `<h2>Termine</h2><div class="box">${k.length ? k.map(z).join('') : `<p class="leer">Trag zum Beispiel den nächsten Termin beim Kinderarzt ein.${N ? ' Die App erinnert dich rechtzeitig.' : ''}</p>`}</div>${kn('neuTerm', 'plus', 'Termin eintragen')}${v.length ? `<h2>Vorbei</h2><div class="box">${v.map(z).join('')}</div>` : ''}${kn('termine', 'termin', 'Empfohlene Vorsorge und Impfungen')}`;
}
function fTerm(x) {
  blatt(`<h3>${x ? 'Termin ändern' : 'Termin eintragen'}</h3>${x ? '' : vorschlag(['Kinderarzt', 'Impfung', 'Hebamme', 'Rückbildung', 'Babykurs'])}<label class="f">Was?<input id="nt" maxlength="60" autocomplete="off" value="${esc(x ? x.n : '')}"></label><label class="f">Wann?<input type="datetime-local" id="tz" value="${lokal(x ? x.a : slotZeit(plusTage(tagVon(Date.now()), 1), '10:00'))}"></label><label class="f">Wo? (freiwillig)<input id="to" maxlength="100" autocomplete="off" value="${esc(x ? x.ort : '')}"></label><label class="f" ${N ? '' : 'hidden'}>Erinnerung<select id="tv">${Object.entries(VOR).map(([a, b]) => `<option value="${a}" ${(x ? x.vor : 'b') === a ? 'selected' : ''}>${b}</option>`).join('')}</select></label>${fuss('okTerm', x)}`, {l:'term', x});
}

/* ---------- Notizen, Wachstum, Erste Male, Beikost ---------- */
const sNotiz = () => '<h2>Fragen und Notizen für den Arzt</h2><div class="box">' + (D.notiz.length ? [...D.notiz].sort((a, b) => a.ok - b.ok || b.a - a.a).map(x => `<div class="reihe"><button class="m" style="text-align:left;min-height:44px;white-space:pre-wrap;${x.ok ? 'opacity:.65;text-decoration:line-through' : ''}" data-a="notizB" data-v="${esc(x.id)}">${esc(x.n)}</button><input type="checkbox" class="sch" data-c="notiz" data-v="${esc(x.id)}" ${x.ok ? 'checked' : ''} aria-label="Erledigt"></div>`).join('') : '<p class="leer">Schreib auf, was du beim nächsten Termin fragen willst. Offene Fragen stehen auch in der Übersicht für die Praxis.</p>') + '</div>' + kn('neuNotiz', 'stift', 'Notiz schreiben');
function sWachstum() {
  const f = messArt, l = D.mess.filter(x => x[f]);
  let o = `<h2>Gewicht und Größe</h2><div class="chips">${Object.keys(MESS).map(k => `<button data-a="messArt" data-v="${k}" aria-pressed="${k === f}">${MESS[k][0]}</button>`).join('')}</div><div class="box">`;
  if (l.length) {
    const d = l[1] ? l[0][f] - l[1][f] : 0, tg = l[1] ? Math.round((l[0].a - l[1].a) / 864e5) : 0;
    o += `<div class="reihe"><span class="kr sl">${ic('waage')}</span><span class="m"><b style="font-size:21px">${mz(f, l[0][f])}</b><span class="sub">${dat(l[0].a, 1)}, ${alterAm(l[0].a)}${l[1] ? `<br>${d < 0 ? '−' : '+'}${f === 'kg' ? Math.round(Math.abs(d) * 1000) + ' g' : mz(f, Math.abs(d))} in ${wort(tg, 'Tag', 'Tagen')}` : ''}</span></span></div>${messBild(f)}`;
  }
  return o + (D.mess.length ? D.mess.slice(0, 8).map(x => `<button class="reihe" data-a="messB" data-v="${esc(x.id)}"><span class="m">${['kg', 'cm', 'ku'].filter(k => x[k]).map(k => (k === 'ku' ? 'Kopf ' : '') + mz(k, x[k])).join(', ')}</span><span class="sub">${dat(x.a)}</span></button>`).join('') : '<p class="leer">Trag zum Beispiel die Werte aus dem gelben Heft ein. Ab der zweiten Messung siehst du eine Kurve.</p>') + '</div>' + kn('neuMess', 'waage', 'Messung eintragen');
}
const sMale = () => '<h2>Erste Male</h2><div class="box">' + (D.male.length ? D.male.map(x => { const b = x.f && foto(x.f, true); return `<button class="reihe" data-a="maleB" data-v="${esc(x.id)}">${b ? `<img class="mini" src="${b}" alt="">` : `<span class="kr me">${ic('herz')}</span>`}<span class="m"><b>${esc(x.n)}</b><span class="sub">${dat(x.a, 1)}, ${alterAm(x.a)}</span></span></button>`; }).join('') : '<p class="leer">Halte fest, wann dein Baby etwas zum ersten Mal gemacht hat, gern mit Foto.</p>') + '</div>' + kn('neuMale', 'herz', 'Erstes Mal eintragen');
function sKost() {
  const S = {g:'j', n:'t', u:'t', r:'n'};
  return `<h2>Beikost${D.kost.length ? `: ${D.kost.length} probiert` : ''}</h2><div class="box">` + (D.kost.length ? [...D.kost].sort((a, b) => (b.v === 'r') - (a.v === 'r') || b.a - a.a).map(x => `<button class="reihe" data-a="kostB" data-v="${esc(x.id)}"><span class="kr es">${ic('loeffel')}</span><span class="m"><b>${esc(x.n)}</b><span class="sub">Zuerst am ${dat(x.a)}${x.txt ? '<br>' + esc(x.txt) : ''}</span></span><span class="st ${S[x.v]}">${VERTR[x.v]}</span></button>`).join('') : `<p class="leer">${alter().m < 4 ? 'Beikost ist frühestens mit 4 Monaten dran. Danach kannst du hier alles eintragen.' : 'Trag ein, was dein Baby schon probiert hat und wie es das vertragen hat.'}</p>`) + '</div>' + kn('neuKost', 'loeffel', 'Lebensmittel eintragen');
}

/* ---------- Fotos (Handy: eigene Datei je Bild, Browser: IndexedDB) ---------- */
const FOTOS = new Map();
const fotoDb = (art, fn) => new Promise((ok, nein) => {
  const o = indexedDB.open('justbaby', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('fotos');
  o.onerror = () => nein(o.error);
  o.onsuccess = () => { const db = o.result, t = db.transaction('fotos', art), r = fn(t.objectStore('fotos')); t.oncomplete = () => { db.close(); ok(r && r.result); }; t.onabort = t.onerror = () => { db.close(); nein(t.error); }; };
});
const FOTOTEXT = d => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d) ? d : '';
async function fotosLaden() {
  if (N) return;
  try { const k = await fotoDb('readonly', s => s.getAllKeys()), w = await fotoDb('readonly', s => s.getAll()); k.forEach((x, i) => FOTOS.set(x, FOTOTEXT(w[i]))); if (k.length && !B) zeigen(); } catch (e) {}
}
function foto(id, klein) {
  if (!N) { if (!FOTOS.has(id)) { let d = ''; try { d = FOTOTEXT(localStorage.getItem('jb-foto-' + id) || ''); } catch (e) {} if (d) FOTOS.set(id, d); } return FOTOS.get(id) || ''; }
  const k = id + (klein ? 'k' : '');
  if (!FOTOS.has(k)) {
    let d = '';
    try { d = kann('foto') ? N.foto(id, !!klein) : ''; } catch (e) {}
    FOTOS.set(k, FOTOTEXT(d));
  }
  return FOTOS.get(k);
}
const fotoFeld = () => { const b = B.f && foto(B.f); return (b ? `<img class="gross" src="${b}" alt="Ausgewähltes Foto">` : '') + `<button class="big zw" data-a="fotoNeu">${b ? 'Anderes Foto' : 'Foto hinzufügen'}</button>${b ? '<button class="big zw" data-a="fotoWeg">Foto entfernen</button>' : ''}`; };
window.babyFoto = (id, ok) => { if (!B || B.fNeu !== id) return; if (!ok) return feh('Das Foto konnte nicht geladen werden.'); if (N) FOTOS.delete(id); B.f = id; $('#fv').innerHTML = fotoFeld(); };
async function fotoBrowser(id, datei) {
  try {
    const b = await createImageBitmap(datei), s = Math.min(1, 900 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * s); c.height = Math.round(b.height * s); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/jpeg', .8); await fotoDb('readwrite', s => s.put(d, id)); FOTOS.set(id, d); babyFoto(id, true);
  } catch (e) { babyFoto(id, false); }
}
// Löscht nur Bilder, die zu keinem Eintrag mehr gehören
function fotosAufraeumen() {
  const da = [D, ...D.andere].flatMap(k => k.male.map(x => x.f)).filter(Boolean);
  try {
    if (kann('fotosAufraeumen')) N.fotosAufraeumen(JSON.stringify(da));
    else if (!N) Object.keys(localStorage).filter(k => k.startsWith('jb-foto-') && !da.includes(k.slice(8))).forEach(k => localStorage.removeItem(k));
    if (!N) fotoDb('readwrite', s => { const q = s.getAllKeys(); q.onsuccess = () => q.result.filter(k => !da.includes(k)).forEach(k => s.delete(k)); }).catch(() => {});
  } catch (e) {}
}

/* ---------- Zähne ---------- */
const ZN = ['', 'Mittlerer Schneidezahn', 'Seitlicher Schneidezahn', 'Eckzahn', 'Erster Backenzahn', 'Zweiter Backenzahn'], ZO = {5:'oben rechts', 6:'oben links', 7:'unten links', 8:'unten rechts'};
const ZT = {o:[0, [8, 12], [9, 13], [16, 22], [13, 19], [25, 33]], u:[0, [6, 10], [10, 16], [17, 23], [14, 18], [23, 31]]};
const zahnName = z => `${ZN[z[1]]} ${ZO[z[0]]}`, zahnZeit = z => ZT[z[0] < 7 ? 'o' : 'u'][z[1]];
const ALLE_Z = ['55','54','53','52','51','61','62','63','64','65','85','84','83','82','81','71','72','73','74','75'];
function sZahn() {
  const n = Object.keys(D.zahn).length;
  let o = `<h2>Zähne: ${n} von 20</h2><div class="box"><svg class="woche" viewBox="0 0 320 330" role="group" aria-label="Milchzähne zum Antippen"><text x="160" y="95" text-anchor="middle">Oben</text><text x="160" y="248" text-anchor="middle">Unten</text><text x="6" y="169">rechts</text><text x="314" y="169" text-anchor="end">links</text>`;
  ALLE_Z.forEach((z, i) => {
    const w = Math.PI * (1 - (i % 10 + .5) / 10), x = 160 + 122 * Math.cos(w), y = i < 10 ? 146 - 118 * Math.sin(w) : 184 + 118 * Math.sin(w), da = D.zahn[z];
    o += `<g data-a="zahn" data-v="${z}" role="button" tabindex="0" aria-label="${zahnName(z)}${da ? ', ist da' : ''}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="19" fill="transparent"/><circle cx="${x}" cy="${y}" r="${z[1] > 3 ? 16 : 14}" fill="var(--${da ? 'sl' : 'fl2'})" stroke="var(--${da ? 'sl' : 'tx2'})" stroke-width="1.5"/>${da ? `<path d="M${x - 5} ${y}l4 4 7-8" fill="none" stroke="var(--auf)" stroke-width="2.5" stroke-linecap="round"/>` : ''}</g>`;
  });
  o += '</svg><p class="sub" style="padding:0 16px 14px">Tippe auf einen Zahn, wenn er da ist. Rechts und links sind aus Sicht deines Kindes.</p></div>';
  if (n) o += '<div class="box" style="margin-top:12px">' + Object.entries(D.zahn).sort((a, b) => b[1] - a[1]).map(([z, t]) => `<button class="reihe" data-a="zahn" data-v="${z}"><span class="kr sl">${ic('zahn')}</span><span class="m"><b>${zahnName(z)}</b><span class="sub">${dat(t, 1)}, ${alterAm(t)}</span></span></button>`).join('') + '</div>';
  return o + '<p class="hin">Die ersten Zähne kommen meist mit 6 bis 12 Monaten, manchmal früher oder später. Ab dem ersten Zahn wird geputzt.</p>';
}
function fZahn(z) {
  const t = D.zahn[z], [a, b] = zahnZeit(z);
  blatt(`<h3>${zahnName(z)}</h3><p class="sub">Kommt oft mit ${a} bis ${b} Monaten.</p>${tagFeld('Durchgebrochen am', t)}${FEH}<button class="big" data-a="okZahn">${t ? 'Speichern' : 'Zahn ist da'}</button>${t ? '<button class="big zw" data-a="zahnWeg">Wieder entfernen</button>' : ''}${AB}`, {z});
}

/* ---------- Abpumpen ---------- */
function sMilch() {
  const j = Date.now(), da = milchDa().sort((a, b) => milchBis(a) - milchBis(b)), h = tagVon(j), summe = l => l.reduce((n, x) => n + x.ml, 0);
  const gut = o => summe(da.filter(x => o.includes(x.o) && milchBis(x) > j));
  return `<h2>Abpumpen</h2><div class="box"><div class="drei"><div class="es"><b>${summe(D.milch.filter(x => x.a >= h))} ml</b><span class="sub">Heute</span></div><div class="sl"><b>${gut('k')} ml</b><span class="sub">Gekühlt</span></div><div class="wi"><b>${gut('fg')} ml</b><span class="sub">Gefroren</span></div></div></div>${kn('neuMilch', 'plus', 'Abgepumpte Milch eintragen')}<h2>Vorrat</h2><div class="box">` +
    (da.length ? da.map(x => { const b = milchBis(x), ab = b <= j; return `<div class="reihe"><button class="m" style="text-align:left" data-a="milchB" data-v="${esc(x.id)}"><b>${+x.ml} ml, ${MILCH[x.o][0]}</b><span class="sub">Vom ${dat(x.a)}, ${uhr(x.a)} Uhr</span><br><span class="st ${ab ? 'n' : b - j < 24 * STD ? 't' : 'j'}" style="white-space:normal">${ab ? 'Abgelaufen, bitte wegschütten' : `Haltbar bis ${x.o === 'k' ? tagName(b) + ', ' + uhr(b) + ' Uhr' : dat(b)}`}</span></button><button class="kn" data-a="milchWeg" data-v="${esc(x.id)}">${ab ? 'Weg' : 'Verbraucht'}</button></div>`; }).join('') : '<p class="leer">Noch kein Vorrat. Die App zeigt dir, was zuerst verbraucht werden sollte.</p>') +
    `</div><p class="sub" style="margin:10px 4px">In den letzten 7 Tagen: ${summe(D.milch.filter(x => x.a >= plusTage(h, -6)))} ml abgepumpt.</p><p class="hin"><b>So lange hält Muttermilch</b><br>${Object.values(MILCH).map(m => `${m[0]}: ${m[2]}`).join('<br>')}<br><br>Aufgetaute Milch bleibt im Kühlschrank höchstens 24 Stunden gut. Nicht wieder einfrieren. Für Frühchen und kranke Babys gelten strengere Regeln, frag dafür in der Klinik.</p>`;
}
function fMilch(x) {
  const k = x ? x.o : 'k';
  blatt(`<h3>${x ? 'Milch ändern' : 'Abgepumpte Milch'}</h3><label class="f">Menge in ml<input id="mm" type="number" inputmode="numeric" min="1" max="1000" value="${x ? +x.ml : ''}"></label>${wahl(Object.fromEntries(Object.entries(MILCH).map(([a, b]) => [a, b[0]])), k)}${zeitFeld('za', 'Abgepumpt um', x ? x.a : Date.now())}${fuss('okMilch', x)}`, {l:'milch', x, k});
}

/* ---------- Checklisten ---------- */
const dieListe = () => D.listen.find(x => x.id === listeId) || D.listen[0];
function sListen() {
  const l = dieListe();
  let o = '<h2>Checklisten</h2>';
  if (!l) return o + '<div class="box"><p class="leer">Du hast noch keine Liste.</p></div>' + kn('listeNeu', 'plus', 'Neue Liste');
  o += `<div class="chips">${D.listen.map(x => `<button data-a="listeW" data-v="${esc(x.id)}" aria-pressed="${x === l}">${esc(x.n)}</button>`).join('')}</div><p class="sub" style="margin:0 4px 8px">${l.p.filter(x => x.ok).length} von ${l.p.length} abgehakt</p><div class="box">`;
  o += (l.p.length ? l.p.map(p => `<div class="reihe"><button class="m" style="text-align:left;min-height:32px;${p.ok ? 'opacity:.65;text-decoration:line-through' : ''}" data-a="punktB" data-v="${esc(p.id)}">${esc(p.n)}</button><input type="checkbox" class="sch" data-c="punkt" data-v="${esc(p.id)}" ${p.ok ? 'checked' : ''} aria-label="${esc(p.n)}"></div>`).join('') : '<p class="leer">Die Liste ist leer.</p>') + '</div>';
  return o + kn('punktNeu', 'plus', 'Punkt hinzufügen') + (l.p.some(x => x.ok) ? kn('hakenWeg', 'haken', 'Alle Haken entfernen') : '') + kn('listeNeu', 'liste', 'Neue Liste') + `<button class="big zw" style="margin-top:12px" data-a="listeLoe">Liste „${esc(l.n)}“ löschen</button>`;
}
const fText = (t, l, w, ok, x) => blatt(`<h3>${t}</h3><label class="f">${l}<input id="nt" maxlength="${ok === 'okListe' ? 40 : 100}" autocomplete="off" value="${esc(w)}"></label>${FEH}<button class="big" data-a="${ok}">Speichern</button>${x ? '<button class="big zw" data-a="punktWeg">Löschen</button>' : ''}${AB}`, {x});

/* ---------- Für dich ---------- */
const STIM = {g:'Gut', m:'Geht so', s:'Schlecht'};
function sIch() {
  const h = iso(Date.now()), w = D.ich.wasser.tag === h ? D.ich.wasser.n : 0, t = [...Array(14)].map((_, i) => iso(plusTage(tagVon(Date.now()), i - 13))), schlecht = t.filter(x => D.ich.stim[x] === 's').length;
  let o = `<h2>Wie geht es dir heute?</h2><div class="box" style="padding:14px"><div class="wahl drei3">${Object.entries(STIM).map(([k, n]) => `<button data-a="stim" data-v="${k}" aria-pressed="${D.ich.stim[h] === k}">${n}</button>`).join('')}</div><div class="punkte" role="img" aria-label="Die letzten 14 Tage">${t.map(x => `<i class="${{g:'j', m:'t', s:'n'}[D.ich.stim[x]] || ''}"></i>`).join('')}</div><p class="sub">Die letzten 14 Tage, rechts ist heute.</p></div>`;
  o += `<div class="hin ${schlecht >= 5 ? 'alarm' : ''}">${schlecht >= 5 ? '<b>Dir ging es zuletzt oft schlecht.</b> Bitte sprich mit jemandem darüber. ' : ''}Geht es dir länger als zwei Wochen nicht gut, sprich mit deiner Hebamme, Frauenarztpraxis oder Hausarztpraxis. Eine Wochenbettdepression ist häufig und gut behandelbar.<br><br>Elterntelefon: <b>0800 111 0550</b><br>Telefonseelsorge, Tag und Nacht: <b>0800 111 0 111</b><br>Bei Gedanken, dir oder deinem Baby etwas anzutun: <b>112</b></div>`;
  o += `<h2>Getrunken</h2><div class="box"><div class="reihe"><button class="kn" data-a="wasser" data-v="-1" aria-label="Ein Glas weniger">−</button><span class="m" style="text-align:center"><b style="font-size:24px">${wort(w, 'Glas', 'Gläser')}</b><span class="sub">heute</span></span><button class="kn" data-a="wasser" data-v="1" aria-label="Ein Glas mehr">+</button></div></div><p class="sub" style="margin:8px 4px 0">Trink nach Durst. Beim Stillen hilft ein Glas zu jeder Mahlzeit des Babys.</p>`;
  return o + medListe(D.ich.meds, true).replace('margin-top:8px', '');
}

/* ---------- Wochenrückblick ---------- */
function rueckblick() {
  const h = tagVon(Date.now()), name = esc(D.baby.name);
  const woche = von => {
    const t = [...Array(7)].map((_, i) => plusTage(von, i)), s = t.map(schlafAm).filter(Boolean), m = k => { const l = t.map(x => anzahl(k, x)).filter(Boolean); return l.length >= 4 ? l.reduce((a, b) => a + b, 0) / l.length : 0; };
    return {n:s.length, s:s.reduce((a, b) => a + b, 0) / (s.length || 1), lang:Math.max(0, ...D.ev.filter(e => e.t === 's' && e.b && e.a >= von && e.a < plusTage(von, 7)).map(e => e.b - e.a)), e:m('e'), w:m('w')};
  };
  const ab = plusTage(h, -7), a = woche(ab), b = woche(plusTage(h, -14)), l = [], r = n => String(Math.round(n * 10) / 10).replace('.', ',');
  if (a.n >= 4) {
    const d = a.s - b.s;
    l.push(`${name} hat im Schnitt <strong>${dauer(a.s)}</strong> am Tag geschlafen` + (b.n < 4 ? '.' : Math.abs(d) < 10 * MIN ? ', etwa so viel wie in der Woche davor.' : `, ${dauer(Math.abs(d))} ${d > 0 ? 'mehr' : 'weniger'} als in der Woche davor.`));
    if (a.lang) l.push(`Der längste Schlaf am Stück war <strong>${dauer(a.lang)}</strong>${b.lang && a.lang - b.lang >= 15 * MIN ? ', länger als in der Woche davor' : ''}.`);
  }
  if (a.e || a.w) l.push('Im Schnitt pro Tag: ' + [a.e && `<strong>${r(a.e)}</strong> ${r(a.e) === '1' ? 'Mahlzeit' : 'Mahlzeiten'}`, a.w && `<strong>${r(a.w)}</strong> ${r(a.w) === '1' ? 'Windel' : 'Windeln'}`].filter(Boolean).join(' und ') + '.');
  const neu = [...D.male.filter(x => x.a >= ab).map(x => esc(x.n)), ...Object.entries(D.zahn).filter(x => x[1] >= ab).map(x => 'Neuer Zahn (' + zahnName(x[0]) + ')'), ...D.kost.filter(x => x.a >= ab).map(x => esc(x.n) + ' probiert')];
  if (neu.length) l.push('Neu: ' + neu.join(', ') + '.');
  return '<h2 style="margin-top:8px">Wochenrückblick</h2><div class="box">' + (l.length ? l.map(x => `<div class="reihe"><span class="m">${x}</span></div>`).join('') : '<p class="leer">Sobald du an mindestens 4 Tagen etwas eingetragen hast, steht hier eine kleine Zusammenfassung.</p>') + '</div>';
}

/* ---------- Verbindung zum Android-Teil ---------- */
const evVon = m => m.ich ? D.ich.ev : D.ev;
const alleMeds = () => [...D.meds, ...D.ich.meds];
// „Gegeben“, das in der Benachrichtigung angetippt wurde, in die Einträge übernehmen
function gabenHolen() {
  if (!kann('gaben')) return;
  let l = []; try { l = JSON.parse(N.gaben()); } catch (e) {}
  if (!l.length) return;
  for (const g of l) {
    const wer = g.wer === 'ich' ? D.ich : g.wer === D.kid ? D : D.andere.find(k => k.kid === g.wer), m = wer && wer.meds.find(x => x.id === g.m), slot = slotId(g.slot);
    if (!m || wer.ev.some(e => e.t === 'm' && e.m === m.id && e.slot === slot)) continue;
    wer.ev.push({id:neuId(), t:'m', a:g.a, b:null, m:m.id, name:m.name, slot});
    wer.ev.sort((x, y) => y.a - x.a);
  }
  if (speichern()) N.gabenWeg(String(Math.max(...l.map(g => g.a))));
}
function widgetDaten() {
  if (!D.baby) return {an:D.cfg.widget, name:'', zeilen:[], meds:[], andere:[]};
  const zeiten = () => { const n = naechste(), s = laeuft(); return [s ? {t:'Schläft seit', at:s.a, seit:true} : {t:'Schlaf', at:n.schlaf || 0}, {t:'Essen', at:n.essen || 0}, {t:'Windel', at:n.windel || 0}]; };
  const j = Date.now(), h = tagVon(j), viele = D.andere.length > 0;
  const gabenVon = (meds, wer) => meds.filter(m => m.art === 'fest').flatMap(m => [...offene(m), ...[0, 1, 2].flatMap(i => slots(m, plusTage(h, i))).filter(t => t > j && !slotEv(m, t))].map(at => ({at, l:m.name + wer, m:m.id})));
  const alle = [...gabenVon(D.ich.meds, ' (du)'), ...[nurKind(D), ...D.andere].flatMap(k => mitKind(k, () => gabenVon(D.meds, viele ? ` (${D.baby.name})` : '')))];
  const einmal = [...new Map(alle.map(x => [x.m + x.at, x])).values()].sort((a, b) => a.at - b.at);
  return {an:D.cfg.widget, name:D.baby.name, zeilen:zeiten(), meds:einmal.slice(0, 15), andere:D.andere.slice(0, 2).map(k => mitKind(k, () => ({name:D.baby.name, zeilen:zeiten()})))};
}
function einstHandy(sw) {
  if (!N) return '';
  if (!kann('widget')) return '<h2>Widget, Fotos und automatische Sicherung</h2><p class="hin">Dafür brauchst du einmal die neue APK (Version 2.0). Installiere sie einfach über diese App, deine Einträge bleiben erhalten.</p>';
  let s = {}; try { s = JSON.parse(N.sicherStand()); } catch (e) {}
  const z = t => t ? `${tagName(t)}, ${uhr(t)} Uhr` : 'noch keine';
  return `<h2>Widget</h2>${sw('widget', 'Widget erlauben', 'Ausschalten entfernt es vom Startbildschirm')}${D.cfg.widget ? '<button class="big zw" style="margin-top:12px" data-a="widgetNeu">Widget auf den Startbildschirm legen</button>' : ''}
  <h2>Automatische Sicherung</h2>${sw('auto', 'Jeden Tag sichern', 'Auf dem Handy unter Dokumente, JustBaby. Letzte: ' + z(s.lokal))}
  <p class="hin">Geht das Handy kaputt, hilft nur eine Sicherung an einem anderen Ort. Wähl dafür zum Beispiel <b>Google Drive</b>. Dann liegen die Einträge auch dort in deinem Konto. Fotos sind nicht dabei.${s.ort ? `<br><br>Zweiter Ort: <b>${esc(s.ort)}</b>, letzte Sicherung: ${z(s.ortTs)}${s.fehler ? '<br><b class="spaet">Die letzte Sicherung dorthin hat nicht geklappt.</b>' : ''}` : ''}</p>
  <button class="big zw" data-a="ortNeu">${s.ort ? 'Anderen Ort wählen' : 'Zweiten Ort wählen'}</button>${s.ort ? '<button class="big zw" data-a="ortWeg">Zweiten Ort nicht mehr nutzen</button>' : ''}`;
}
window.babySicher = ok => { melden(ok ? 'Sicherung gespeichert' : 'Sichern hat nicht geklappt'); if (B && B.einst) fEinst(); };

/* ---------- Designs ---------- */
const DESIGNS = {mond:'Mond', teddy:'Teddybär', stern:'Sterne', baby:'Baby', regen:'Regenbogen', safari:'Dschungel', meer:'Meer', hase:'Häschen'};
// Symbol der App -> Bild im Look
const SYMBOL = {mond:'schlaf', flasche:'flasche', windel:'windel', pille:'medizin', sonne:'sonne', buch:'buch', verlauf:'diagramm', herz:'herz', termin:'kalender', thermo:'fieber', zahn:'zahn', loeffel:'brei', stift:'notiz', waage:'waage', liste:'liste', kacheln:'mehr'};
// Schriftfarbe auf den gemalten Knöpfen: [Hauptknopf, Schatten, Nebenknopf, Schatten]
const KNOPFTEXT = {
  teddy:['#fff', '0 1px 3px #3a1505,0 0 6px #3a1505', '#3a2010', 'none'],
  mond:['#1b1f4a', 'none', '#fff8dc', '0 1px 3px #060a24'],
  stern:['#3a2400', 'none', '#fff', '0 1px 3px #1b0d3a,0 0 5px #1b0d3a'],
  baby:['#5a1230', 'none', '#5a1230', 'none'],
  regen:['#2b2a55', 'none', '#1f3f63', 'none'],
  safari:['#3a2408', 'none', '#fff', '0 1px 3px #0c2606,0 0 5px #0c2606'],
  meer:['#3d2508', 'none', '#052a45', '0 0 4px #c4f3ff,0 0 6px #c4f3ff'],
  hase:['#3f2a55', 'none', '#2e1150', 'none']
};
let lookAn = '';
function look(d, dk) {
  const l = LOOK[d], k = d + dk, w = document.documentElement;
  if (k === lookAn) return;
  lookAn = k;
  let s = $('#look'); if (!s) { s = document.createElement('style'); s.id = 'look'; document.head.append(s); }
  if (!l) { delete w.dataset.look; s.textContent = ''; return; }
  const u = n => `url(data:image/webp;base64,${l[n] || LOOK.alle[n]})`, t = KNOPFTEXT[d], bg = getComputedStyle(w), fl = bg.getPropertyValue('--fl').trim();
  w.dataset.look = d;
  s.textContent = `:root{--hg:${u(dk ? 'dunkel' : 'hell')};--gl:${fl}e6;--rand:${bg.getPropertyValue('--li').trim()};--k1:${u('knopf')};--k2:${u('knopf2')};--sch:${u('schlaf')};--k1t:${t[0]};--k1s:${t[1]};--k2t:${t[2]};--k2s:${t[3]}}` + Object.values(SYMBOL).map(n => `.sy-${n}{background-image:${u(n)}}`).join('');
}
const designWahl = () => `<p class="sub" style="margin:0 0 8px">Design</p><div class="design">${Object.entries(DESIGNS).map(([k, n]) => `<button data-a="design" data-v="${k}" aria-pressed="${k === D.cfg.design}"><img src="${BILDER[k]}" alt="">${n}</button>`).join('')}</div>`;

const TU_MEHR = {
  design: v => { if (!DESIGNS[v]) return; D.cfg.design = v; speichern(); fEinst(); },
  seite: v => { seite = v || null; zeigen(); $('#haupt').scrollTop = 0; },
  neuTerm: () => fTerm(), termB: v => fTerm(D.term.find(x => x.id === v)),
  okTerm: () => {
    const n = $('#nt').value.trim(), a = new Date($('#tz').value).getTime(), {x} = B;
    if (!n) return feh('Bitte schreib auf, was für ein Termin es ist.');
    if (!Number.isFinite(a)) return feh('Bitte gib Datum und Uhrzeit an.');
    if (a < Date.now() && !(x && x.a === a)) return feh('Der Termin liegt in der Vergangenheit.');
    if (x) weg('termin-' + x.id);
    inListe({n, a, ort:$('#to').value.trim(), vor:$('#tv').value}, 'Termin gespeichert');
    if (N && !N.darfMelden()) N.erlauben();
  },
  fotoNeu: () => {
    if (N && !kann('fotoWaehlen')) return feh('Für Fotos brauchst du einmal die neue APK (Version 2.0).');
    const id = B.fNeu = neuId();
    if (N) return N.fotoWaehlen(id);
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => fotoBrowser(id, i.files[0]); i.click();
  },
  fotoWeg: () => { B.f = ''; $('#fv').innerHTML = fotoFeld(); },
  zahn: v => fZahn(v),
  okZahn: () => { const [a, f] = leseTag(); if (f) return feh(f); const {z} = B, neu = !D.zahn[z]; zu(); D.zahn[z] = a; speichern(); melden(neu ? 'Zahn eingetragen' : 'Gespeichert'); },
  zahnWeg: () => { const {z} = B; zu(); delete D.zahn[z]; speichern(); },
  neuMilch: () => fMilch(), milchB: v => fMilch(D.milch.find(x => x.id === v)),
  okMilch: () => { const ml = Math.round(+$('#mm').value), a = leseZeit('#za'), f = pruef(a); if (!(ml > 0 && ml <= 1000)) return feh('Bitte gib eine Menge bis 1000 ml an.'); if (f) return feh(f); inListe({ml, a, o:B.k, weg:B.x ? B.x.weg : 0}, 'Milch gespeichert'); },
  milchWeg: v => { const x = D.milch.find(y => y.id === v); if (!x) return; x.weg = Date.now(); speichern(); melden('Aus dem Vorrat genommen', () => { x.weg = 0; speichern(); }); },
  listeW: v => { listeId = v; zeigen(); },
  listeNeu: () => fText('Neue Liste', 'Name der Liste', '', 'okListe'),
  okListe: () => { const n = $('#nt').value.trim(); if (!n) return feh('Bitte gib einen Namen ein.'); const l = {id:neuId(), n, p:[]}; zu(); D.listen.push(l); listeId = l.id; speichern(); },
  listeLoe: () => { const l = dieListe(); frage(`Liste „${l.n}“ löschen?`, 'Alle Punkte dieser Liste werden gelöscht.', 'Löschen', () => { zu(); D.listen = D.listen.filter(x => x !== l); listeId = null; speichern(); }); },
  punktNeu: () => fText('Punkt hinzufügen', 'Was soll auf die Liste?', '', 'okPunkt'),
  punktB: v => { const p = dieListe().p.find(x => x.id === v); fText('Punkt ändern', 'Text', p.n, 'okPunkt', p); },
  okPunkt: () => { const n = $('#nt').value.trim(), {x} = B; if (!n) return feh('Bitte schreib etwas auf.'); zu(); if (x) x.n = n; else dieListe().p.push(punkt(n)); speichern(); },
  punktWeg: () => { const {x} = B, l = dieListe(); zu(); l.p = l.p.filter(y => y !== x); speichern(); },
  hakenWeg: () => { dieListe().p.forEach(p => { p.ok = false; }); speichern(); },
  stim: v => { const h = iso(Date.now()), s = D.ich.stim; if (s[h] === v) delete s[h]; else s[h] = v; const alt = iso(plusTage(tagVon(Date.now()), -60)); for (const t in s) if (t < alt) delete s[t]; speichern(); },
  wasser: v => { const h = iso(Date.now()), w = D.ich.wasser; D.ich.wasser = {tag:h, n:Math.max(0, Math.min(40, (w.tag === h ? w.n : 0) + +v))}; speichern(); },
  medIch: () => fMed(null, true),
  widgetNeu: () => { if (!N.widgetAnlegen()) melden('Halte den Startbildschirm lange gedrückt und wähle dort Widgets, JustBaby'); },
  ortNeu: () => N.sicherOrt(), ortWeg: () => { N.sicherOrtWeg(); fEinst(); }
};
