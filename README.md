# Stadtbaron 3D – Lüdenscheid-Edition

**▶ Jetzt spielen: [nickger187.github.io/stadtbaron-v2](https://nickger187.github.io/stadtbaron-v2/)**

Ein 3D-Brettspiel über Grundstücke, Häuser und Mieten – mit Straßen aus Lüdenscheid.
Läuft komplett im Browser (Three.js), auch online mit Freunden.

## Spielen

- **An einem Gerät:** 2–6 Spieler, Menschen und/oder Computer, jeder wählt seinen Sitzplatz und seine Spielfigur.
- **Spielfiguren** (Lüdenscheider Originale, immer in der Spielerfarbe): 🎩 Onkel Willi (mit Hut, Mantel und Zigarre wie die
  Bronze am Sternplatz), 🐕 Hund Felix, 🗼 Phänomenta-Turm, 💡 Glühbirne (Stadt des Lichts), 🌉 Rahmedetalbrücke und
  🛁 Herr Müller-Lüdenscheid in der Badewanne mit Quietscheente. Auswahl im Startbildschirm bzw. in der Online-Lobby.
  Onkel Willi, Felix, die Badewanne und der Phänomenta-Turm nutzen eigene 3D-Modelle (`figur-willi.stl`, `figur-felix.stl`,
  `figur-bad.stl`, `figur-turm.stl`; die großen Modelle verkleinert auf ca. 12.000–16.000 Dreiecke).
  Fehlt eine Modelldatei, erscheint automatisch die eingebaute Figur (der Turm hat keine – `figur-turm.stl` muss mit hochgeladen werden).
- **Online-Lobby:** „Neue Lobby erstellen“ → Code oder Link an Freunde schicken → Freunde treten bei → Gastgeber startet.
  Der Browser des Gastgebers führt das Spiel, die anderen verbinden sich direkt (WebRTC über PeerJS).
  Der Gastgeber muss das Fenster bis zum Spielende offen lassen.

- **📺 Gameshow-Modus:** In der Online-Lobby „Gameshow-Modus“ anhaken. Der Bildschirm des Gastgebers (z. B. ein Laptop am
  Fernseher) zeigt dann nur das Spielbrett, die Kamera wechselt zu jedem Spieler am Zug. Beim Ziehen fährt sie nah
  an die Figur heran und verfolgt sie von oben, bis sie steht – danach geht es zurück zur Übersicht. Mit 🎥 oben rechts lässt sich
  die automatische Kameraführung abschalten (dann bleibt die Ansicht, wie man sie dreht und zoomt). Alle Spieler scannen den QR-Code
  (oder geben den Code ein) und steuern ihre Züge mit dem Handy: würfeln, kaufen, bieten, Karte durchziehen, bauen, handeln.
  Das Handy zeigt Kontostand, Grundstücke und die letzten Ereignisse – kein 3D, das schont den Akku.

## Lokal starten

Doppelklick auf `Start.bat` (benötigt [Node.js](https://nodejs.org)), oder:

```
node server.js
```

Dann http://localhost:8080 öffnen.

## Auf GitHub Pages veröffentlichen

1. Auf github.com ein neues **öffentliches** Repository anlegen (z. B. `stadtbaron`).
2. „Add file“ → „Upload files“ → alle Dateien dieses Ordners hineinziehen (`index.html`, `style.css`, alle `.js`-Dateien,
   die `figur-*.stl`-, `wz-*.glb`- und `fi-*.glb`-Modelle;
   es gibt keine Unterordner) → „Commit changes“.
3. Im Repository: **Settings → Pages → Build and deployment → Source: „Deploy from a branch“**, Branch `main`, Ordner `/ (root)` → Save.
4. Nach 1–2 Minuten ist das Spiel erreichbar unter `https://DEIN-NAME.github.io/stadtbaron/`.
   Beitrittslinks sehen dann so aus: `https://DEIN-NAME.github.io/stadtbaron/?lobby=ABCDE`.

## Hinweise

- Online-Spiele brauchen eine Internetverbindung; die Verbindungsvermittlung läuft über den kostenlosen PeerJS-Server.
  In sehr restriktiven Netzwerken (manche Firmen-/Schul-WLANs) kann die direkte Verbindung scheitern.
- Verliert ein Mitspieler die Verbindung, übernimmt ein Computer seine Figur – bis er wieder beitritt.
  Nach einem Neuladen oder Verbindungsabbruch verbindet sich der Mitspieler automatisch neu (gleicher Browser).
- Das Spiel wird zu Beginn jedes Zuges automatisch im Browser gespeichert. Im Startbildschirm erscheint dann
  „Fortsetzen“. Online-Spiele startet der Gastgeber so unter demselben Code neu; die Mitspieler kommen von selbst zurück.
- Läuft auch auf Handy und Tablet (Hoch- und Querformat): ein Finger dreht die Ansicht, zwei Finger zoomen und verschieben,
  Felder antippen zeigt Details, die Kreditkarte wird mit dem Finger durchgezogen. Tipp: Seite zum Startbildschirm hinzufügen
  („Zum Home-Bildschirm“), dann startet das Spiel ohne Browserleiste.
- Soundeffekte und Hintergrundmusik werden live im Browser erzeugt (keine Audiodateien). Lautstärke und Stummschaltung
  über 🔊 oben rechts; die Einstellung wird gespeichert.
- „Stadt des Lichts“: Mit ☀️/🌙/🌗 oben rechts zwischen Tag, Nacht und automatischem Tag-Nacht-Wechsel umschalten.
  Nachts leuchten die Fenster der Häuser und Hotels.
- Häuser und Hotels sehen je nach Stadtteil anders aus (Fachwerk, Schiefer, Backstein, Glas …). Auf sieben Feldern stehen
  statt Hotels Wahrzeichen: Parktheater, Christuskirche, Nattenberg-Stadion (mit Flutlicht), Klinikum Hellersen
  (mit Hubschrauberlandeplatz und rotem Warnlicht), Phänomenta-Turm (dasselbe Modell wie die Spielfigur, aus `figur-turm.stl`),
  Rathaus mit Uhrturm und Stern-Center (mit Stern auf dem Dach). Die Wahrzeichen sind farbige 3D-Modelle (mit Meshy erzeugt,
  verkleinert auf ca. 3.000–5.500 Dreiecke): `wz-kulturhaus.glb`, `wz-kirche.glb`, `wz-stadion.glb`, `wz-klinikum.glb`,
  `wz-rathaus.glb`, `wz-stern.glb`. Nachts leuchten sie leicht von innen. Fehlt eine Datei, steht die eingebaute einfache Form da.
- Auf den Feldern stehen kleine 3D-Symbole statt Emojis (mit Meshy erzeugt, je ca. 3.000 Dreiecke, `fi-*.glb`):
  Lokomotive an den Bahnhöfen, Kleeblatt (Glück), Schatztruhe (Stadtkasse), Blitz (Stadtwerke), Wassertropfen
  (Versetalsperre), Diamant (Luxussteuer), Geldsack (Einkommensteuer), Polizeiauto (Polizeistation), Polizist
  (Ab ins Gefängnis) und Baum mit Bank (Stadtpark). Kleeblatt, Blitz, Tropfen und Diamant drehen sich langsam.
  Fehlt eine Datei, erscheint dort das alte Emoji (`fieldicons.js`).
- Gefängnis: Auf der Polizeistation steht eine Gitterzelle mit Tür und „POLIZEI“-Schild (`jail.js`). Wer ins Gefängnis muss,
  springt vor die Tür, die Tür quietscht auf, die Figur hüpft hinein, die Tür knallt zu und der Käfig rüttelt. Beim Freikommen
  geht die Tür auf, die Figur hüpft hinaus und jubelt. Das Polizeiauto parkt jetzt in der äußeren Ecke.
- Design „Stadt des Lichts“: dunkle Glasflächen mit goldenem Akzent, leuchtende Kanten an der Spielerkarte am Zug,
  goldene Hauptknöpfe (am Ende von `style.css`).
- Leben auf dem Brett: Am Klinikum landet regelmäßig ein Rettungshubschrauber, im Stadion gehen nachts die Flutlichter an,
  die Rathausuhr zeigt die echte Uhrzeit und der Stern auf dem Stern-Center dreht sich. Auf der Ringstraße innen am Brettrand
  fahren ein Stadtbus (hält an jeder Seite kurz an) und vier Autos, nachts mit Scheinwerfern (`traffic.js`).
- Brettmitte (`scenery.js`): Laternen und Bäume säumen die Ringstraße, abends gehen die Laternen nacheinander an.
  Nachts läuft auf dem Logo eine bunte Lichtshow (beim LichtRouten-Festival auch tagsüber). In den Ecken liegen die
  Versetalsperre mit Staumauer und Segelboot, die Rahmedetalbrücke über einem Tal mit Bach (sie ist über Rampen an die
  Ringstraße angeschlossen, die Autos der Innenspur nehmen die Abkürzung darüber; bei „Brücke gesperrt“ stehen Absperrungen
  an den Rampen und der Verkehr fährt wieder die normale Kurve) und Sauerland-Hügel mit Tannen. Ein Heißluftballon schwebt
  übers Brett, ab und zu zieht ein Vogelschwarm vorbei, tagsüber wandern Wolkenschatten. Am Brunnen neben dem Glück-Stapel
  sprudelt Wasser; wer die Stadtpark-Kasse gewinnt, lässt Münzen aus dem Brunnen aufsteigen. Die Würfel prallen an
  Bäumen, Hügeln, Brücke und Brunnen ab.
- Landet eine Figur auf einem Wahrzeichen, gibt es ein eigenes Geräusch: Applaus im Parktheater, Glocken an der Christuskirche,
  Jubel im Stadion, Martinshorn am Klinikum, Blubbern an der Phänomenta, Turmuhr am Rathaus, Kaufhaus-Gong im Stern-Center.
- Die Figuren strecken sich beim Hüpfen von Feld zu Feld. Bei hoher Miete (ab 150 €) jubelt der Vermieter 🎉 und der
  Zahlende schüttelt sich und läuft rot an 😠; auch bei doppeltem Gehalt und großem Stadtpark-Gewinn wird gejubelt.
- Bauen: Im Verwalten-Dialog erst alle gewünschten Häuser/Hotels mit „+“ in den Bauplan legen (↺ nimmt eins zurück),
  dann mit „💳 … bezahlen“ einmal die Karte über die Gesamtsumme ziehen. Bei Häusermangel wird weiterhin einzeln versteigert.
- Stadtpark-Kasse (Hausregel): Das Geld in der Kasse liegt als Geldscheine in der Mitte des Spielbretts.
- Die Würfel werden physikalisch simuliert (cannon-es) und prallen von Figuren, Kartenstapeln und Gebäuden ab.
- Hausregeln (im Startbildschirm bzw. vom Gastgeber in der Lobby einstellbar): Stadtpark-Kasse, doppeltes Gehalt auf START,
  keine Miete aus dem Gefängnis, keine Versteigerungen, Startgeld, Zeitlimit. Bei Zeitablauf gewinnt das höchste Vermögen.
- „⚡ Schnellstart“ (Hausregel, schneller Spielmodus): Zu Beginn werden 25, 50, 75 oder 100 % der Grundstücke gerecht verteilt
  (Auswahl „⚡ Verteilen“ bei den Hausregeln, online entscheidet der Gastgeber; der Rest wird normal gekauft) – jeder bekommt gleich
  viele (±1) mit ähnlichem Gesamtwert, niemand startet mit einer fertigen Farbgruppe, kleine Wertunterschiede gleicht die Bank
  mit Bargeld aus. Danach heißt es tauschen, Gruppen vervollständigen und bauen. Gut kombinierbar mit Zeitlimit.
- „Nur im eigenen Zug“ (Hausregel): Bauen, Hypotheken ablösen und Handel vorschlagen nur, wenn man selbst dran ist.
- „Immer versteigern“ (Hausregel): Freie Grundstücke können nicht direkt gekauft werden, sondern gehen sofort in die Versteigerung.
- Computergegner: Spielstil vorsichtig, normal oder aggressiv (bei den Hausregeln). Die Computer bewerten Farbgruppen nach
  ihrem Mietpotenzial, schlagen selbst Tauschgeschäfte vor (um Gruppen zu vervollständigen) und nehmen nur Angebote an, die
  sich für sie lohnen. Lehnen sie ab, sagen sie, zu welchem Preis sie zustimmen würden. Auf jedes Angebot kann man mit
  „Gegenangebot“ antworten.
- Zugzeit (Hausregel, 30–120 Sekunden): Ein Countdown oben zeigt die Restzeit. Ist sie um, spielt der Computer den Zug
  zu Ende (würfeln, nicht kaufen → Versteigerung, Karte durchziehen, Zug beenden). Antworten auf Handelsangebote und
  Gebote haben dieselbe Frist (dann: ablehnen bzw. aussteigen). Nach einem Pasch gibt es wieder die volle Zeit.
- Am Spielende zeigt eine Statistik Rangliste, Vermögensverlauf, Mieten, Rekorde, Erfolge und die meistbesuchten Felder.
- Erfolge: Wer z. B. das erste Wahrzeichen baut, eine Farbgruppe oder alle Bahnhöfe besitzt, 500 € Miete auf einmal kassiert,
  eine Pleite abwendet, drei Tauschgeschäfte macht oder einen Dreierpasch würfelt, schaltet einen Erfolg frei (Meldung im Spiel,
  🏆-Zähler an der Spielerkarte, Liste in der Statistik am Ende).
- 🎪 Stadt-Ereignisse (Hausregel): Alle drei Runden passiert etwas für alle – Stadtfest (doppelte Miete in einer Farbgruppe),
  Rahmedetalbrücke gesperrt (eine Runde lang 2 Felder Umweg), Stromausfall (keine Miete für Werke), Bus- und Bahnstreik
  (keine Miete an Bahnhöfen), LichtRouten-Festival (50 % mehr Miete), Schützenfest (jeder bekommt 50 €) oder Unwetter
  (25 € pro Haus, 100 € pro Hotel). Ein Banner oben zeigt, was gerade gilt.
- 👥 Teammodus (Hausregel, nur mit 4 Spielern): Spieler 1 + 3 gegen 2 + 4. Jedes Team hat eine gemeinsame Kasse mit doppeltem
  Startgeld, im eigenen Team wird keine Miete gezahlt. Reicht das Geld nicht, beschafft auch der Partner Geld; ist die Teamkasse
  trotzdem leer, scheiden beide aus. Bei Zeitlimit gewinnt das Team mit dem größeren Gesamtvermögen.
