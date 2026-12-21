'use strict';
/* Nicht ganz ernste Tipps, wenn das „Baby“ schon mindestens 6 Jahre alt ist. von = Alter in Jahren. */
const ZU_ALT = 6;
const SPASS = [
 {von:6, name:'6–9 Jahre', schlaf:'etwa 10 Stunden, nach 14 Diskussionen', wach:'Wach, bis alle anderen müde sind', tipps:[
  ['Entwicklung', 'Dein Baby kann lesen. Ab jetzt also bitte keine Geheimnisse mehr auf Einkaufszettel schreiben.'],
  ['Essen', 'Nudeln ohne alles. Mit Soße daneben. Nein, nicht SO daneben.'],
  ['Schlaf', 'Durst, Pipi, noch eine Frage zu Dinosauriern. Das Abendritual dauert jetzt 90 Minuten.'],
  ['Pflege', 'Wickeln entfällt. Dafür findest du Sand in Dingen, die nie am Strand waren.']]},
 {von:10, name:'10–12 Jahre', schlaf:'etwa 9 Stunden, sagt die Theorie', wach:'Wach, sobald irgendwo WLAN ist', tipps:[
  ['Sprache', 'Der Wortschatz wächst. Du verstehst nur leider kein Wort mehr davon.'],
  ['Gefühle', 'Augenrollen ist ein wichtiger Meilenstein. Trag ihn unter „Erste Male“ ein.'],
  ['Bewegung', 'Kann allein laufen. Möchte aber gefahren werden.'],
  ['Essen', 'Der Kühlschrank wird im Stehen leer gegessen, danach gibt es angeblich nichts zu essen.']]},
 {von:13, name:'13–17 Jahre', schlaf:'etwa 9 Stunden, am liebsten ab 4 Uhr früh', wach:'Kurze Wachphasen, meist zum Essen', tipps:[
  ['Entwicklung', 'Dein Baby fremdelt wieder. Diesmal mit dir, und zwar vor der Schule.'],
  ['Schlaf', 'Schläft endlich durch. Bis 13 Uhr.'],
  ['Sprache', 'Erste Laute wie „hm“, „ja“ und „gleich“ sind normal. „Gleich“ heißt nie.'],
  ['Pflege', 'Baden wieder täglich anbieten. Lüften auch.']]},
 {von:18, name:'18–24 Jahre', schlaf:'irgendwas zwischen 3 und 14 Stunden', wach:'Tag und Nacht werden wieder verwechselt', tipps:[
  ['Essen', 'Die Beikost besteht aus Tiefkühlpizza und Nudeln mit Pesto. Reifezeichen: isst sie von einem Teller.'],
  ['Selbstständigkeit', 'Zieht aus. Kommt mit Wäsche zurück.'],
  ['Schlaf', 'Wie bei Neugeborenen: nachts wach, tagsüber quengelig.'],
  ['Alltag', 'Ruft an, um zu fragen, bei wie viel Grad man wäscht. Tief durchatmen, das ist Bindung.']]},
 {von:25, name:'25–29 Jahre', schlaf:'8 Stunden wären schön, haha', wach:'Wach dank Kaffee, nicht dank Schlaf', tipps:[
  ['Entwicklung', 'Herzlichen Glückwunsch, dein Baby ist 300 Monate alt oder mehr. Das Mobile darf langsam ab.'],
  ['Schlaf', 'Einmal zu lange wach geblieben und drei Tage im Eimer. Willkommen im neuen Lebensabschnitt.'],
  ['Bewegung', 'Macht beim Aufstehen erste Geräusche. Das geht nicht mehr weg.'],
  ['Spielen', 'Freut sich ehrlich über einen neuen Staubsauger. Alles völlig altersgerecht.'],
  ['Selbstständigkeit', 'Kann jetzt allein beim Arzt anrufen. Übt es aber vorher dreimal laut.']]},
 {von:30, name:'30–39 Jahre', schlaf:'etwa 7 Stunden, davon 2 mit Grübeln', wach:'Ab 21:30 Uhr deutliche Müdigkeitszeichen', tipps:[
  ['Bewegung', 'Falsch geschlafen, Nacken kaputt. Ja, vom Liegen.'],
  ['Schlaf', 'Achte auf Müdigkeitszeichen: gähnt, reibt sich die Augen, sagt Verabredungen ab.'],
  ['Spielen', 'Hat jetzt einen Lieblingsherd in der Küche. Vorne links.'],
  ['Gefühle', 'Wutanfälle treten vor allem an der Selbstbedienungskasse auf.']]},
 {von:40, name:'40–59 Jahre', schlaf:'etwa 7 Stunden, mit Pause um 3:12 Uhr', wach:'Nickt auf dem Sofa ein, „guckt das aber noch“', tipps:[
  ['Sehen', 'Dein Baby sieht am besten auf eine Armlänge. Wird der Arm zu kurz, hilft eine Brille.'],
  ['Sprache', 'Sagt Sätze wie „Früher war das alles Wiese“. Lächeln und nicken.'],
  ['Bewegung', 'In die Hocke gehen klappt gut. Das Hochkommen üben wir noch.'],
  ['Alltag', 'Steht im Zimmer und weiß nicht mehr, warum. Ruhig bleiben, zurückgehen, neu starten.']]},
 {von:60, name:'60–79 Jahre', schlaf:'etwa 7 Stunden plus „nur kurz die Augen zu“', wach:'Seit 5:30 Uhr, und das sollen alle wissen', tipps:[
  ['Schlaf', 'Das Mittagsschläfchen ist zurück! Diesmal ohne Protest.'],
  ['Spielen', 'Hat plötzlich weniger Zeit als vorher im Beruf. Termine bitte drei Wochen vorher anfragen.'],
  ['Sprache', 'Telefoniert auf Lautsprecher. Im Bus.'],
  ['Essen', 'Packt dir beim Abschied Kuchen ein. Widerstand ist zwecklos.']]},
 {von:80, name:'Ab 80 Jahren', schlaf:'so viel dein Baby will, das ist verdient', wach:'Wach, wenn es etwas zu erzählen gibt', tipps:[
  ['Entwicklung', 'Dein Baby hat mehr erlebt als diese App. Vielleicht sollte es uns Tipps geben.'],
  ['Essen', 'Darf Nachtisch zuerst essen. Wer soll es verbieten?'],
  ['Erziehung', 'Dafür ist es jetzt zu spät. Genieß es einfach.'],
  ['Geschenke', 'Sagt „Ich brauche nichts“. Bring trotzdem Kuchen mit.']]}
];
// [Was, ab Jahren, Antwort vorher, Antwort danach]
const SPASS_DARF = [
 ['Brei', 0, '', 'Heißt jetzt Porridge und kostet 7,90 Euro.'],
 ['Allein aufs Klo', 0, '', 'Darauf sind wir alle sehr stolz.'],
 ['Pucken', 0, '', 'Heißt jetzt „in die Decke einrollen und nicht ansprechbar sein“.'],
 ['Laute Rassel', 18, 'Bitte denk an die Nachbarn.', 'Heißt jetzt Autoschlüssel und wird ständig gesucht.'],
 ['Lange aufbleiben', 18, 'Netter Versuch.', 'Erlaubt. Will aber irgendwann keiner mehr.'],
 ['Vorn im Auto sitzen', 18, 'Je nach Größe. Wer zuerst „Vorne!“ ruft, gewinnt.', 'Sogar am Steuer, mit Führerschein.'],
 ['Selbst Termine machen', 18, 'Übt noch.', 'Erlaubt, wird aber seit März aufgeschoben.'],
 ['Mittagsschlaf', 25, 'Wird noch empört abgelehnt.', 'JA. Bitte. Sofort.'],
 ['Im Hotel Mama wohnen', 99, 'Es wird jetzt langsam über Miete gesprochen.', 'Nach 99 Jahren drücken wir ein Auge zu.']
];
const SPRUECHE = [
 'Dieses Baby ist aus der Garantie raus.',
 'Umtausch leider nicht mehr möglich.',
 'Wenn es weint: Kaffee geben und den Kontostand verstecken.',
 'Bäuerchen klappt inzwischen ganz ohne Hilfe. Leider auch bei Tisch.',
 'Größe 56 dürfte etwas spannen.',
 'Die Hebamme hat aufgelegt.',
 'Der Schnuller heißt jetzt Smartphone.',
 'Für den Kinderwagen gilt eine Höchstlast. Nur so als Hinweis.',
 'Bitte nicht mehr in die Luft werfen. Dein Rücken dankt.',
 'Wir haben nachgerechnet. Zweimal. Das ist kein Baby.'
];
let spruch = 0;
const zuAlt = () => alter().m >= ZU_ALT * 12;
function spassTipps() {
  const {m, ges} = alter(), j = Math.floor(m / 12), akt = SPASS.filter(p => j >= p.von).length - 1, i = SPASS[phase] ? phase : akt, p = SPASS[i], pj = i === akt ? j : p.von, name = esc(D.baby.name);
  let o = `<div class="box" style="margin-top:8px;padding:18px 16px"><b style="font-size:19px">Moment mal … ${j} Jahre?</b><p style="margin:8px 0 0">${name} ist seit ${ges.toLocaleString('de-DE')} Tagen auf der Welt. ${SPRUECHE[spruch]}</p><button class="big zw" style="margin-top:14px" data-a="spruch">Noch ein Spruch</button></div>`;
  o += `<h2>Tipps für sehr große Babys</h2><div class="chips">${[akt, ...SPASS.keys()].filter((k, n) => !n || k !== akt).map(k => `<button data-a="phase" data-v="${k}" aria-pressed="${k === i}">${SPASS[k].name}${k === akt ? ' (jetzt)' : ''}</button>`).join('')}</div>`;
  o += `<div class="box"><div class="reihe"><span class="kr sl">${ic('mond')}</span><span class="m"><b>Schlaf: ${p.schlaf}</b><span class="sub">${p.wach}</span></span></div>${p.tipps.map(([a, b]) => `<div class="reihe"><span class="m"><b>${a}</b>${b}</span></div>`).join('')}</div>`;
  o += `<h2>Was darf ${name} ${i === akt ? 'jetzt' : 'mit ' + pj + ' Jahren'}?</h2><div class="box">` + SPASS_DARF.map(([n, ab, vor, da]) => `<div class="reihe" style="align-items:flex-start"><span class="m"><b>${n}</b>${pj >= ab ? da : vor}</span><span class="st ${pj >= ab ? 'j' : 'n'}">${pj >= ab ? 'Ja' : 'Nein'}</span></div>`).join('') + '</div>';
  return o + '<p class="hin">Diese Seite ist nur Spaß. Für echte Babytipps trag in den Einstellungen das Geburtsdatum eines echten Babys ein.</p>';
}
TU_MEHR.spruch = () => { spruch = (spruch + 1) % SPRUECHE.length; zeigen(); };
