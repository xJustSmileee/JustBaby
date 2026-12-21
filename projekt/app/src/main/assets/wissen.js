/* Wissen für JustBaby. Alle Altersangaben = vollendete Monate. Stand: Dezember 2026, Deutschland. */

// Wachzeiten in Minuten: [ab Monat, von, bis]
const WACH = [[0,45,60],[1,60,90],[2,60,105],[3,75,120],[4,90,135],[5,120,150],[6,120,165],[7,150,195],[9,165,225],[10,180,240],[12,180,270],[14,240,330],[18,270,360],[24,300,390]];
// Übliche Abstände in Minuten: [ab Monat, Minuten]
const ESSEN = [[0,150],[1,180],[4,210],[12,210]];
const WINDEL = [[0,180],[12,210]];
// Schlaf in 24 Stunden: [ab Monat, Text]
const BEDARF = [[0,'etwa 14–18 Stunden'],[3,'etwa 14–16 Stunden'],[6,'etwa 13–15 Stunden'],[12,'etwa 12–14 Stunden'],[24,'etwa 11–13 Stunden']];

const PHASEN = [
 {von:0,bis:1,name:'Neugeboren',tipps:[
  ['Essen','8 bis 12 Mahlzeiten in 24 Stunden sind normal, auch nachts. In der ersten Woche sollte keine Pause länger als 4 Stunden sein.'],
  ['Schlaf','Tag und Nacht kennt dein Baby noch nicht. Nachts wenig Licht und leise Stimme helfen ihm, den Unterschied zu lernen.'],
  ['Pflege','Der Nabelrest fällt meist in den ersten zwei Wochen ab. Halte ihn trocken und klappe die Windel darunter um.'],
  ['Gemeinsam','Viel Hautkontakt beruhigt. Dein Baby sieht am besten auf etwa 20 bis 30 cm, also dein Gesicht beim Füttern.'],
  ['Zum Arzt','Trinkt schlecht, wird immer gelber oder ist kaum wach zu bekommen: gleich ärztlich abklären lassen.']]},
 {von:1,bis:2,name:'1 Monat',tipps:[
  ['Entwicklung','Bald kommt das erste echte Lächeln. Lächle zurück und lass deinem Baby Zeit für seine Antwort.'],
  ['Weinen','Um die 6. Woche weinen viele Babys am meisten. Wenn es dir zu viel wird: Baby sicher ins Bett legen, kurz rausgehen, durchatmen. Niemals schütteln.'],
  ['Bewegung','Mehrmals am Tag kurz auf den Bauch legen, wenn dein Baby wach ist und du dabei bist.'],
  ['Schlaf','Leg es hin, sobald es gähnt, wegschaut oder sich die Augen reibt. Übermüdet schläft es schwerer ein.']]},
 {von:2,bis:3,name:'2 Monate',tipps:[
  ['Entwicklung','Dein Baby gurrt und schaut dir nach. Erzähl ihm, was du gerade machst.'],
  ['Gesundheit','Jetzt stehen die ersten großen Impfungen an. Den Zeitplan findest du unter „Termine“.'],
  ['Spielen','Langsam bewegte Tücher oder ein Mobile außer Reichweite reichen völlig aus.'],
  ['Schlaf','Ein kleines, immer gleiches Abendritual lohnt sich schon: wickeln, Schlafsack, Lied.']]},
 {von:3,bis:4,name:'3 Monate',tipps:[
  ['Entwicklung','Der Kopf wird stabiler und die Hände werden spannend. Alles wandert in den Mund.'],
  ['Spielen','Gib leichte Greiflinge ohne Kleinteile. Alles, was durch eine Klorolle passt, ist zu klein.'],
  ['Sicherheit','Lass dein Baby nie allein auf Wickeltisch oder Sofa. Das erste Drehen kommt oft überraschend.'],
  ['Essen','Milch reicht noch völlig aus. Brei hilft nicht beim Durchschlafen.']]},
 {von:4,bis:5,name:'4 Monate',tipps:[
  ['Schlaf','Viele Babys wachen jetzt wieder öfter auf, weil ihr Schlaf reift. Das ist anstrengend, geht aber vorbei.'],
  ['Essen','Brei ist jetzt frühestens möglich. Reifezeichen: hält den Kopf sicher, sitzt mit Hilfe, interessiert sich für dein Essen, schiebt den Löffel nicht mehr heraus.'],
  ['Bewegung','Viel Platz auf einer festen Decke am Boden ist das beste Training.'],
  ['Sicherheit','Sobald dein Baby sich drehen will: nicht mehr pucken.']]},
 {von:5,bis:6,name:'5 Monate',tipps:[
  ['Essen','Klassischer Start: mittags ein paar Löffel Gemüsebrei, später mit Kartoffeln und Fleisch oder Fisch. Danach weiter Milch.'],
  ['Allergien','Allergene wie Ei oder Fisch wegzulassen schützt nicht. Kleine Mengen in gut durchgegarter Form sind in Ordnung.'],
  ['Zähne','Mit dem ersten Zahn beginnt das Putzen. Frag in der Praxis, ob Fluorid aus Tablette oder Zahnpasta kommen soll. Nicht beides.'],
  ['Spielen','Kuckuck-Spiele und einfache Fingerreime sorgen für die ersten Lacher.']]},
 {von:6,bis:7,name:'6 Monate',tipps:[
  ['Essen','Spätestens jetzt braucht dein Baby zusätzlich Beikost, vor allem wegen Eisen. Gestillt werden darf es weiter.'],
  ['Sicherheit','Steckdosen sichern, heiße Getränke weit weg stellen, Kleinteile vom Boden aufheben.'],
  ['Entwicklung','Dein Baby dreht sich und greift gezielt. Setz es nicht hin, solange es das nicht selbst schafft.'],
  ['Schlaf','Meist sind es jetzt 2 bis 3 Schläfchen am Tag.']]},
 {von:7,bis:9,name:'7–8 Monate',tipps:[
  ['Essen','Etwa jeden Monat ersetzt ein weiterer Brei eine Milchmahlzeit. Dazu gibt es Wasser aus dem Becher.'],
  ['Gefühle','Fremdeln ist normal und ein gutes Zeichen für eure Bindung. Verabschiede dich kurz und immer gleich.'],
  ['Sicherheit','Treppen sichern, Regale an der Wand befestigen, Putzmittel und Medikamente wegschließen.'],
  ['Spielen','Töpfe, Holzlöffel und Dosen sind oft beliebter als Spielzeug.']]},
 {von:9,bis:12,name:'9–11 Monate',tipps:[
  ['Essen','Dein Baby darf langsam bei euch mitessen: weich, in Stücken und ohne Salz. Beim Essen immer sitzen und dabeibleiben.'],
  ['Bewegung','Es zieht sich hoch und läuft an Möbeln entlang. Barfuß oder auf rutschfesten Socken geht das am besten.'],
  ['Sprache','Benenne, worauf dein Baby zeigt. Bilderbücher anschauen reicht schon ein paar Minuten am Tag.'],
  ['Schlaf','Die meisten Babys schlafen tagsüber noch zweimal.']]},
 {von:12,bis:18,name:'12–17 Monate',tipps:[
  ['Essen','Drei Mahlzeiten und zwei kleine Zwischenmahlzeiten. Dein Kind entscheidet, wie viel es davon isst.'],
  ['Schlaf','Irgendwann zwischen 13 und 18 Monaten wird aus zwei Schläfchen eins. Zieh dann den Abend etwas vor.'],
  ['Bewegung','Laufen lernen dauert bei manchen bis 18 Monate. Schuhe braucht dein Kind nur draußen.'],
  ['Trinken','Am besten Wasser aus dem Becher. Dauernuckeln an der Flasche schadet den Zähnen.']]},
 {von:18,bis:24,name:'18–23 Monate',tipps:[
  ['Gefühle','Wutanfälle gehören dazu. Bleib in der Nähe, benenne das Gefühl und halte die Grenze ruhig ein.'],
  ['Sprache','Viele Kinder sagen mit 2 Jahren etwa 50 Wörter. Wenn du dir Sorgen machst, sprich es bei der U7 an.'],
  ['Alltag','Lass dein Kind helfen: Wäsche einräumen, Tisch abwischen, Löffel holen.'],
  ['Sicherheit','Am Wasser immer in Armlänge bleiben. Ertrinken geschieht lautlos, auch in flachem Wasser.']]},
 {von:24,bis:37,name:'2 Jahre',tipps:[
  ['Schlaf','Ein Mittagsschlaf reicht. Wird es abends sehr spät, kürze ihn langsam.'],
  ['Töpfchen','Dein Kind gibt das Tempo vor. Druck macht es meist schwerer.'],
  ['Spielen','Rollenspiele, Kneten und draußen toben: Langeweile zwischendurch ist erlaubt.'],
  ['Zähne','Zweimal am Tag mit Kinderzahnpasta putzen. Eltern putzen immer nach.']]}
];

// Status: j = ja, t = teilweise / mit Vorsicht, n = nein
const DARF = [
 // Essen
 {g:'Essen',n:'Brei und Beikost',s:[[0,'n','Milch reicht noch völlig aus.'],[4,'t','Nur wenn dein Baby Reifezeichen zeigt, zum Beispiel den Kopf sicher hält.'],[6,'j','Jetzt sollte es spätestens losgehen.']]},
 {g:'Essen',n:'Wasser',s:[[0,'n','Dein Baby bekommt alle Flüssigkeit aus der Milch.'],[4,'t','Kleine Schlucke zum Brei sind in Ordnung.'],[7,'j','Zu den Mahlzeiten aus dem Becher anbieten.']]},
 {g:'Essen',n:'Honig',s:[[0,'n','Lebensgefährlich: Er kann Säuglingsbotulismus auslösen. Auch nicht gebacken oder am Schnuller.'],[12,'j','In kleinen Mengen. Er ist trotzdem Zucker.']]},
 {g:'Essen',n:'Kuhmilch',s:[[0,'n','Belastet die Nieren und liefert zu wenig Eisen.'],[6,'t','Nur im Milch-Getreide-Brei, höchstens etwa 200 ml am Tag. Nicht als Getränk.'],[12,'j','Aus dem Becher, mit Joghurt und Käse zusammen etwa 300 ml am Tag.']]},
 {g:'Essen',n:'Fingerfood',s:[[0,'n','Dein Baby kann noch nicht kauen und sicher schlucken.'],[6,'t','Weich gekocht und in Streifen, wenn es fast allein sitzt. Immer dabeibleiben.'],[10,'j','Weiche Stücke, Brot ohne harte Rinde.']]},
 {g:'Essen',n:'Ei',s:[[0,'n','Erst zusammen mit der Beikost.'],[4,'t','Kleine Mengen, nur ganz durchgegart.'],[12,'j','Durchgegart. Rohes oder weiches Ei weiter meiden.']]},
 {g:'Essen',n:'Fisch',s:[[0,'n','Erst zusammen mit der Beikost.'],[4,'t','Durchgegart und ohne Gräten, zum Beispiel einmal pro Woche im Brei.'],[12,'j','Durchgegart und ohne Gräten.']]},
 {g:'Essen',n:'Nussmus und gemahlene Nüsse',s:[[0,'n','Erst zusammen mit der Beikost.'],[4,'t','Winzige Menge in den Brei rühren. Bei starker Neurodermitis vorher in der Praxis fragen.'],[12,'j','Fein gemahlen oder dünn als Mus.']]},
 {g:'Essen',n:'Ganze Nüsse und Popcorn',s:[[0,'n','Erstickungsgefahr, wenn sie in die Lunge geraten.'],[60,'j','Im Sitzen und in Ruhe.']]},
 {g:'Essen',n:'Trauben, Kirschtomaten, Würstchen',s:[[0,'n','Erstickungsgefahr.'],[6,'t','Nur längs geviertelt, nie ganz. Würstchen wegen des Salzes besser erst nach dem 1. Geburtstag.'],[60,'j','Im Sitzen und gut gekaut.']]},
 {g:'Essen',n:'Salz und Zucker',s:[[0,'n','Nicht nachwürzen. Zu viel Salz belastet die Nieren.'],[12,'t','Sehr sparsam.']]},
 {g:'Essen',n:'Saft und gesüßter Tee',s:[[0,'n','Schadet den Zähnen und macht satt, ohne zu nähren.'],[12,'t','Nur selten. Wasser ist besser.']]},
 {g:'Essen',n:'Familienessen',s:[[0,'n','Noch nicht geeignet.'],[10,'t','Weich, kaum gewürzt und in kleinen Stücken.'],[12,'j','Fast alles. Harte, runde und rohe tierische Lebensmittel ausgenommen.']]},
 {g:'Essen',n:'Rohmilch, rohes Fleisch, roher Fisch',s:[[0,'n','Keime können kleine Kinder schwer krank machen. Dazu zählen auch Salami, Mett und Räucherlachs.'],[60,'t','Weiterhin mit Vorsicht.']]},
 // Schlafen
 {g:'Schlafen',n:'Auf dem Bauch schlafen',s:[[0,'n','Immer auf den Rücken legen. Das senkt das Risiko für den plötzlichen Kindstod deutlich.'],[12,'j','Dein Kind darf sich seine Lage selbst suchen.']]},
 {g:'Schlafen',n:'Kissen, Decke, Nestchen, Kuscheltiere im Bett',s:[[0,'n','Gefahr von Überwärmung und Ersticken. Nimm einen passenden Schlafsack.'],[12,'t','Ein kleines Kuscheltier geht. Schlafsack ist weiter die beste Wahl.'],[24,'j','Dünne Decke und flaches Kissen.']]},
 {g:'Schlafen',n:'Eigenes Bett im Elternzimmer',s:[[0,'j','Im ganzen ersten Jahr empfohlen. Rauchfrei und bei etwa 16 bis 18 Grad.'],[12,'j','Ein eigenes Zimmer ist jetzt auch in Ordnung.']]},
 {g:'Schlafen',n:'Pucken',s:[[0,'t','Nur in Rückenlage, nicht zu warm und mit Platz für die Hüfte. Sofort aufhören, wenn dein Baby sich drehen will.'],[3,'n','Dein Baby könnte sich drehen und nicht mehr befreien.']]},
 // Unterwegs und Spielen
 {g:'Alltag',n:'Bauchlage im Wachen',s:[[0,'j','Ab dem ersten Tag, kurz und unter deiner Aufsicht.']]},
 {g:'Alltag',n:'Tragetuch und Trage',s:[[0,'j','Passende Größe, Beine angehockt, Gesicht zu dir und Nase frei.']]},
 {g:'Alltag',n:'Im Buggy sitzen',s:[[0,'n','Der Rücken ist noch zu schwach. Flach liegen lassen.'],[6,'t','Kurz und mit flacher Lehne.'],[9,'j','Wenn dein Kind allein sitzen kann.']]},
 {g:'Alltag',n:'Vorwärts im Auto fahren',s:[[0,'n','Rückwärts ist viel sicherer und in i-Size-Sitzen bis 15 Monate Pflicht. Beifahrer-Airbag ausschalten!'],[15,'t','Erlaubt, aber rückwärts bis etwa 4 Jahre ist sicherer.'],[48,'j','Im passenden Sitz.']]},
 {g:'Alltag',n:'Pralle Sonne',s:[[0,'n','Im ersten Jahr immer Schatten, dünne lange Kleidung und Hut.'],[12,'t','Nur kurz, mit Hut, Kleidung und Kinder-Sonnencreme LSF 30 oder mehr. Mittags Schatten.']]},
 {g:'Alltag',n:'Babyschwimmen',s:[[0,'n','Warte, bis dein Baby den Kopf gut halten kann.'],[3,'j','In warmem Wasser um 32 Grad, höchstens 30 Minuten.']]},
 {g:'Alltag',n:'Lauflernhilfe (Gehfrei)',s:[[0,'n','Hohe Unfallgefahr, und sie hilft nicht beim Laufenlernen.']]},
 {g:'Alltag',n:'Fernsehen, Handy, Tablet',s:[[0,'n','Bis 3 Jahre am besten gar nicht.'],[36,'t','Höchstens 30 Minuten und gemeinsam.']]},
 // Gesundheit
 {g:'Gesundheit',n:'Fieber selbst behandeln',s:[[0,'n','Unter 3 Monaten ab 38,0 Grad sofort zum Arzt, auch nachts.'],[3,'t','Fiebermittel nur nach Gewicht und nach Rat aus Praxis oder Apotheke. Zum Arzt ab 39 Grad, bei Fieber über einen Tag oder wenn dein Kind krank wirkt.']]},
 {g:'Gesundheit',n:'Aspirin (ASS)',s:[[0,'n','Kann bei Kindern das gefährliche Reye-Syndrom auslösen. Nur auf ärztliche Anweisung.']]},
 {g:'Gesundheit',n:'Vitamin D',s:[[0,'j','Üblich sind 400 bis 500 I.E. am Tag, oft mit Fluorid kombiniert. Besprich das Präparat in der Praxis.'],[18,'t','Meist bis zum zweiten Frühsommer. Frag in der Praxis, wann ihr aufhören könnt.']]},
 {g:'Gesundheit',n:'Zahnpasta mit Fluorid',s:[[0,'n','Erst ab dem ersten Zahn.'],[5,'t','Ab dem ersten Zahn: 1000 ppm, so viel wie ein Reiskorn. Nicht zusätzlich zur Fluorid-Tablette.'],[24,'j','Zweimal täglich, so viel wie eine Erbse.']]}
];

// d = Tage nach der Geburt, m = vollendete Monate
const TERMINE = [
 {id:'u2',n:'U2',k:'Vorsorge',a:{d:2},b:{d:9},t:'3. bis 10. Lebenstag'},
 {id:'u3',n:'U3',k:'Vorsorge',a:{d:21},b:{d:34},t:'4. bis 5. Lebenswoche'},
 {id:'rota1',n:'Rotaviren, 1. Schluckimpfung',k:'Impfung',a:{d:42},b:{d:83},t:'Ab 6 Wochen, spätestens vor Ende der 12. Lebenswoche'},
 {id:'i2',n:'6-fach, Pneumokokken, Meningokokken B',k:'Impfung',a:{m:2},b:{m:3},t:'Mit 2 Monaten. Frag auch nach der nächsten Rotaviren-Dosis.'},
 {id:'u4',n:'U4',k:'Vorsorge',a:{m:2},b:{m:4},t:'3. bis 4. Lebensmonat'},
 {id:'i4',n:'6-fach, Pneumokokken, Meningokokken B',k:'Impfung',a:{m:4},b:{m:5},t:'Mit 4 Monaten, jeweils die 2. Dosis'},
 {id:'u5',n:'U5',k:'Vorsorge',a:{m:5},b:{m:7},t:'6. bis 7. Lebensmonat'},
 {id:'u6',n:'U6',k:'Vorsorge',a:{m:9},b:{m:12},t:'10. bis 12. Lebensmonat'},
 {id:'i11',n:'6-fach, Pneumokokken, Masern-Mumps-Röteln, Windpocken',k:'Impfung',a:{m:11},b:{m:12},t:'Mit 11 Monaten'},
 {id:'i12',n:'Meningokokken B',k:'Impfung',a:{m:12},b:{m:13},t:'Mit 12 Monaten, 3. Dosis'},
 {id:'i15',n:'Masern-Mumps-Röteln, Windpocken',k:'Impfung',a:{m:15},b:{m:16},t:'Mit 15 Monaten, 2. Dosis'},
 {id:'u7',n:'U7',k:'Vorsorge',a:{m:20},b:{m:24},t:'21. bis 24. Lebensmonat'},
 {id:'u7a',n:'U7a',k:'Vorsorge',a:{m:33},b:{m:36},t:'34. bis 36. Lebensmonat'}
];
