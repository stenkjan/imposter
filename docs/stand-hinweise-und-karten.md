# Stand: Imposter-Hinweise, Rollenkarten, Punkte

Stand vom 01.01.2027, geschrieben unmittelbar vor dem Merge von PR #7 (Rundenzahl folgt
der Spielerzahl). Diese Datei kommt mit diesem Merge nach `master`. Jan hat danach
angesagt: abschließen und Sitzung archivieren – es läuft also nichts mehr.

## Ziel

Der Imposter soll eine faire Chance haben, ohne das Wort geschenkt zu bekommen: ein
Hinweiswort, das in die Gegend zeigt, aber kein Zwilling des Wortes ist. Die
Rollenkarten sollen neutral sein statt rot. Und die Punkte sollen stimmen – Jan sieht
am Tisch fast immer ein Unentschieden.

## Erledigt

**Hinweise, zweite Fassung – PR #4, auf `master`.** Jans Einwand: „Almhütte" für
„Skihütte" ist zu nah. 168 der 200 Hinweise neu.

- `src/game/words.ts` – Cousin statt Zwilling: gleiche Gegend, aber weder Form noch
  Zweck noch Wortteil („Strandbar" für „Skihütte", „Giraffe" für „Elefant")
- `scripts/rules.mjs` – Regel: Hinweis und Wort teilen keinen Wortteil ab vier
  Buchstaben (die weibliche Endung „-in" zählt nicht). Die alte Liste fiel bei 34
  Paaren durch
- `src/game/i18n.ts` – Karte sagt „Denk in Richtung", Einstellung „Ein Wort aus der Nähe"

**Rundenzahl folgt der Spielerzahl – PR #7.** Jans Ansage: „ja, alles nach main,
abschließen und Sitzung archivieren".

- `src/game/state.ts` – `Settings.rounds` kennt `ROUNDS_PER_PLAYER` (0) und das ist die
  Voreinstellung; `createGame` legt die Zahl für den Tisch fest (`roundsFor`), eine
  laufende Partie trägt immer die fertige Zahl
- `SETTINGS_VERSION = 2` und `readRounds`: eine gespeicherte Drei ohne Fassung war die
  alte Voreinstellung und zieht auf „Auto" um, jede andere Zahl bleibt
- `src/screens/SettingsScreen.tsx` – Auswahl „Auto | 1 | 3 | 5 | 8"
- `api/_lib/room.ts` – die Rundenanzeige kommt aus der Partie, nicht aus der Raum-Einstellung
- `scripts/rules.mjs` (94 Checks), `scripts/acceptance.mjs` (100 Checks lokal)
- Im Browser: altes gespeichertes Setup mit 3 Runden zeigt „Auto" und spielt bei vier
  Spielern „Runde 1/4", bei sechs „1/6"; gespeicherte 5 bleiben 5

**Stichregel fürs Spielende – PR #6, auf `master`.** Jans Ansage: „Ja Standard und mergen".

- `src/game/state.ts` – `Player.asImposter` und `Player.suspected`, gesammelt in
  `round.against`, gutgeschrieben in `payOut`; `verdict()`, `winners()`, `standings()`
  ordnen nach Punkten, dann Imposter-Punkten, dann weniger Verdacht
- `src/components/ui.tsx` – `TieNote`: „Punktgleich mit … Stichregel: …" oder „… teilen
  sich den Sieg", auf beiden Endständen
- `src/screens/RoomScreen.tsx` – der Online-Endstand nennt jetzt den Sieger statt „Endstand"
- `src/game/leaderboard.ts` – ein Sieg im Leaderboard folgt derselben Regel
- `api/_lib/room.ts`, `src/online/protocol.ts` – beide Zähler reisen in `PlayerView` mit
- `scripts/rules.mjs` (80 Checks), `scripts/acceptance.mjs` (89 Checks lokal)
- Im Browser nachgespielt: ein Handy (Imposter rät richtig → gewinnt die Stichregel),
  Online-Raum (zwei punktgleich → „seltener verdächtigt")

Geteilter Sieg, 10.000 simulierte Partien je Zeile, 3 Runden, Tisch tippt zu 80 % richtig:

| | nur Punkte | mit Stichregel | dazu Runden = Spieler |
|---|---|---|---|
| Online-Raum, 4 Spieler | 49 % | 6 % | 4 % |
| Online-Raum, 5 Spieler | 63 % | 9 % | 3 % |
| Ein Handy, 4 Spieler | 51 % | 24 % | 17 % |
| Ein Handy, 5 Spieler | 67 % | 37 % | 22 % |

**Blindtest und Nachbesserung – PR #5, auf `master`.** Ein Agent schrieb zu jedem der 368 Hinweise
(alt und neu gemischt, ohne Wort) drei Aussagen, ein zweiter prüfte jede gegen das Wort.

| | Schnitt von 3 | 0 | 1 | 2 | 3 |
|---|---|---|---|---|---|
| 168 ersetzte Hinweise, alte Fassung | 0,96 | 58 | 69 | 31 | 10 |
| dieselben 168, neue Fassung | 0,55 | 93 | 60 | 13 | 2 |
| 32 behaltene | 0,31 | 23 | 8 | 1 | 0 |

„Almhütte" lag bei 2 von 3, „Strandbar" bei 0. Neun Paare der neuen Fassung lagen noch
bei 2 oder 3 und sind ersetzt: Festival → Kirtag, Sumpf → Reisfeld, Frosch → Libelle,
Gießkanne → Rasensprenger, Klavierstunde → Tanzkurs, Ladekabel → Batterie, Ohrwurm →
Klingelton, Opernhaus → Kathedrale, Physiotherapeut → Krankenpfleger. Sieben mit 2 von 3
bleiben, weil es verschiedene Dinge sind (Staubsauger/Rasenmäher, Schlüsselbund/Geldbörse,
Programmierer/Übersetzer, Krokodil/Nilpferd, Gletscher/Bergsee, Handstand/Liegestütz,
Bügeleisen/Wasserkocher). Die neun Ersatzpaare sind nicht noch einmal blind geprüft.

**Abzug für unschuldig Hinausgewählte – PR #4, auf `master`.** Jans Ansage: −1 ab jetzt.

- `src/game/state.ts` – Punktezeile `civilianEjected`, Standard 1, wird in
  `resolveEjection` als Minus gebucht; Punktestände dürfen unter null fallen
- `src/components/ui.tsx` – `Gain` zeigt „+1" grün oder „−1" rot; `Stepper` mit Vorzeichen
- `src/screens/SettingsScreen.tsx` – Zeile „Unschuldig rausgewählt"
- `scripts/rules.mjs` (58 Checks), `scripts/acceptance.mjs` (86 Checks lokal gegen den
  Dev-Server, die Zahl schwankt mit dem Spielverlauf)

**Pluspunkt fürs richtige Raten bei „Letzte Chance" – geprüft, nichts geändert.** Es gibt
ihn schon (`imposterGuess`, Standard 1), er wird ausgezahlt, im Browser nachgespielt. Er
fällt nicht auf, weil die Zivilisten in derselben Runde auch je +1 bekommen.

**Frühere Runden, auf `master`:** erste Hinweis-Fassung mit drei Stufen
Aus · Kategorie · Wort (PR #2), schwarz-weiße Rollenkarten (PR #3).

## Offen

1. **Rundenbonus als Standard: von Jan freigegeben, bewusst NICHT eingeschaltet – seine
   Entscheidung steht aus.** Meine Empfehlung dazu stammte aus einer Simulation ohne
   Stichregel und nur für Online-Räume. Mit Stichregel bringt der Bonus nichts mehr, und
   die Zivilisten-Hälfte schadet: jeder, der nie die Karte hatte, bekommt sie gleich.
   Ein Handy, 5 Spieler: 37 % geteilte Siege ohne Bonus, 69 % mit +1/+2. Online 9 % gegen
   17 %. Nur Imposter +2 ist neutral (36 % / 9 %). Will Jan den Bonus trotzdem: nur die
   Imposter-Hälfte, und dann braucht es eine Übernahme für gespeicherte Einstellungen
   (die 0 steht bei jedem im localStorage; das Muster dafür ist `SETTINGS_VERSION` mit
   `readRounds` in `src/game/state.ts`).
2. **Am einen Handy bleiben auch mit einer Runde pro Spieler 17–22 % geteilte Siege.**
   Zwei, die nie die Karte hatten und nie geflogen sind, sind dort nicht zu
   unterscheiden. Weitere Hebel: eine strenge Kartenrotation oder Einzelstimmen auch am
   einen Handy. Nichts davon ist gebaut oder angefragt.
3. **Sind die Hinweise jetzt zu weit?** Der Blindtest kann das nicht sagen (siehe
   Fallstricke). Das zeigt nur ein echter Tisch.
4. **PR #1 ist noch offen und lässt sich nicht mergen** (vom 19.09.2026, andere Sitzung,
   Zweig `claude/player-count-nrlwuu`, Konflikte in 11 Dateien). Fehlt auf `master`:
   abgelaufene Uhr = Sieg für die Imposter, „Nochmal spielen" zurück in die Lobby,
   Weggehen mitten im Spiel. Schon da oder überholt: Nachbarwort, roter Raum.
5. **Wort-Leck bei „Letzte Chance"** (bestand schon vorher): in `api/_lib/room.ts`
   zählt `lastChance` zu `over`, also bekommt der Imposter Wort und `earned` in der
   Netzwerkantwort, bevor er rät. Fix: beides erst ab `roundEnd`/`gameEnd` schicken.
6. **`npm run test:live` gegen die Produktion** – aus der Cloud-Sitzung nicht möglich.

## Entscheidungen

- **Cousin, kein Zwilling.** Probe für ein Paar: von den drei Dingen, die jemand zuerst
  über den Hinweis sagt, soll höchstens eines aufs Wort passen. Vorher stand dort „etwa
  eines"; gemessen liegt die Liste bei einem halben, und die Obergrenze ist das, was zählt.
- **Harte Regeln, als Test:** kein Hinweis enthält sein Wort, teilt einen Wortteil ab
  vier Buchstaben mit ihm oder ist selbst ein Wort der Bank.
- **Der Abzug ist eine Punktezeile wie die anderen**, positiv gespeichert und
  abgezogen, damit jede Zeile in den Einstellungen von null hochzählt.
- **Minus ist erlaubt.** Eine Untergrenze bei null hätte den Abzug in Runde 1 wirkungslos
  gemacht.
- **Stichregel: Imposter-Punkte vor Verdacht.** Umgekehrt löst sie am einen Handy fast
  nichts (dort gibt es keine Einzelstimmen), online ist der Unterschied klein.
- **Die Stimme eines Imposters zählt nicht als Verdacht**, sonst könnte er einem
  Zivilisten die Stichregel verderben. Deshalb liegt der Zähler bis zum Rundenende in
  `round.against`: ein sichtbarer Zwischenstand würde zeigen, wie viele Stimmen von
  Zivilisten kamen – und damit, wer Imposter ist.
- **Keine Stechrunde.** Simuliert (noch mit Bonus +1/+2): eine Zusatzrunde löst weniger
  als die Hälfte der Gleichstände, weil die Kartenziehung gewichtet und nicht streng
  rotiert, und kostet in jeder zweiten Partie eine Runde.
- **Nichts an der Punkte-Bauart geändert, was Jan nicht angesagt hat.** Gebaut sind −1
  und die Stichregel; Rundenbonus und Rundenzahl bleiben seine Entscheidung.
- **Schwarz-weiße Karten statt „Schleier weg"**: das Imposter-Bild ist von sich aus
  feuerrot, ohne Angleichung verrät der Schein vom Handy die Rolle.
- **„Auto" ist eine Null in `rounds`, kein eigener Schalter.** Ein zweites Feld neben
  `rounds` hätte jeden Aufrufer, der nur `rounds: 2` setzt, still auf „pro Spieler"
  gelassen.
- **Keine Obergrenze für „Auto".** Zwölf am Tisch spielen zwölf Runden; wer kürzer will,
  tippt 5 oder 8. Eine Deckelung hat Jan nicht angesagt.
- **Gemergt wird nur auf ausdrückliche Ansage.** Für die Hinweis- und Punkte-Runde:
  „merge bitte selbst auf Main, nicht nachfragen"; für die Stichregel: „Ja Standard und
  mergen"; für die Rundenzahl: „ja, alles nach main". Für Neues gilt das nicht.
- **Merge per Rebase**, damit `master` linear bleibt.

## Fallstricke

- **Eine Simulation nur für Online-Räume sagt nichts über das eine Handy.** Dort stimmt
  der Tisch als Ganzes ab, alle Zivilisten bekommen dasselbe. Jede Punkte-Änderung in
  beiden Spielarten messen. Die Simulationsskripte lagen im Scratchpad der Sitzung und
  sind mit ihr weg; sie spielten 10.000 Partien je Zeile mit `reduce` und `verdict`.
- In welcher Spielart Jan spielt, ist nicht bekannt. „Alle bekommen dasselbe" spricht
  für ein Handy.

- **Der Blindtest misst nur „zu nah", nicht „zu weit".** Die Aussagen beschreiben das
  Typischste am Hinweis; ein Imposter sagt absichtlich das Allgemeine. „Delfin" für „Hai"
  hat 0 von 3 und ist trotzdem ein brauchbarer Hinweis. Beide Durchläufe waren Agenten,
  keine Menschen.
- Ersatzhinweise gegen die Wortbank prüfen: „Zirkus" und „Museum" sind selbst Wörter,
  der Regeltest fängt das.
- `vercel.app` ist aus der Cloud-Sitzung nicht erreichbar. Den Deploy-Status liefert
  `gh api repos/stenkjan/imposter/commits/<sha>/status`.
- `tsconfig.app.tsbuildinfo` und `tsconfig.node.tsbuildinfo` sind eingecheckt und ändern
  sich bei jedem Build: vor dem Commit `git checkout tsconfig.*.tsbuildinfo`.
- Einstellungen lassen sich nur in der Lobby ändern, `restart` nur bei `gameEnd` – im
  Abnahmelauf braucht jede Variante einen eigenen Raum.
- `gh pr …` geht hier nicht, nur `gh api`: bereit melden über
  `POST pulls/<n>/ccr/ready_for_review`, mergen über `PUT pulls/<n>/merge`.
- Playwright-Skripte außerhalb des Repos nur als `.cjs` mit `require('playwright')`.
- Test-Falle beim Abzug: stimmt die Hinausgewählte selbst für den Imposter, hebt ihr
  Treffer (+1) den Abzug (−1) auf.
- Memories aus anderen Repos sind in dieser Sitzung nicht lesbar; der Speicher dieses
  Repos ist leer.

## Nächster Schritt

Keiner, bis Jan sich meldet: die Sitzung ist auf seine Ansage abgeschlossen und
archiviert. Kommt er wieder, ist der wahrscheinlichste Anlass ein Eindruck vom echten
Tisch – sind die Hinweise jetzt zu weit (Offen, Punkt 3), und ist eine Runde pro Spieler
bei großen Tischen zu lang. Mitgeteilt, aber von ihm nicht entschieden: der Rundenbonus
ist nicht eingeschaltet; will er ihn trotzdem, dann nur Imposter +2 (Offen, Punkt 1).
