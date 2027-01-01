# Stand: Imposter-Hinweise, Rollenkarten, Punkte

Stand vom 01.01.2027, geschrieben unmittelbar vor dem Merge des Folge-PRs zu #4
(Blindtest-Nachbesserung). Diese Datei kommt mit diesem Merge nach `master`.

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

**Blindtest und Nachbesserung – Folge-PR.** Ein Agent schrieb zu jedem der 368 Hinweise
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

1. **Unentschieden bleiben häufig – Frage an Jan gestellt, Antwort steht aus:** Rundenbonus
   als Standard einschalten und eine Stichregel fürs Spielende bauen? Die Auszahlung ist
   richtig, die Ursache ist die Bauart: jede richtige Stimme bringt jedem Zivilisten
   denselben Punkt, und der Imposter holt mit einer überstandenen Abstimmung oder dem
   erratenen Wort genau diesen einen Punkt auf. Simulation mit dem echten Reducer,
   10.000 bis 20.000 Partien je Zeile, 5 Spieler, Tisch tippt zu 80 % richtig:

   | Variante | geteilter Sieg |
   |---|---|
   | Standard ohne Abzug | 64 % |
   | Standard mit Abzug −1 | 63 % |
   | Rundenbonus: Zivilisten +1, Imposter +2 | 55 % |
   | so viele Runden wie Spieler | 47 % |
   | beides | 37 % |

   Beide Hebel gibt es schon in den Einstellungen. Eine Stichregel ist nicht gebaut.
2. **Sind die Hinweise jetzt zu weit?** Der Blindtest kann das nicht sagen (siehe
   Fallstricke). Das zeigt nur ein echter Tisch.
3. **PR #1 ist noch offen und lässt sich nicht mergen** (vom 19.09.2026, andere Sitzung,
   Zweig `claude/player-count-nrlwuu`, Konflikte in 11 Dateien). Fehlt auf `master`:
   abgelaufene Uhr = Sieg für die Imposter, „Nochmal spielen" zurück in die Lobby,
   Weggehen mitten im Spiel. Schon da oder überholt: Nachbarwort, roter Raum.
4. **Wort-Leck bei „Letzte Chance"** (bestand schon vorher): in `api/_lib/room.ts`
   zählt `lastChance` zu `over`, also bekommt der Imposter Wort und `earned` in der
   Netzwerkantwort, bevor er rät. Fix: beides erst ab `roundEnd`/`gameEnd` schicken.
5. **`npm run test:live` gegen die Produktion** – aus der Cloud-Sitzung nicht möglich.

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
- **Nichts an der Punkte-Bauart geändert, was Jan nicht angesagt hat.** Gebaut ist −1;
  Rundenbonus, Rundenzahl und Stichregel sind seine Entscheidung.
- **Schwarz-weiße Karten statt „Schleier weg"**: das Imposter-Bild ist von sich aus
  feuerrot, ohne Angleichung verrät der Schein vom Handy die Rolle.
- **Gemergt wird nur auf ausdrückliche Ansage.** Für die Hinweis- und Punkte-Runde:
  „merge bitte selbst auf Main, nicht nachfragen". Für Neues gilt das nicht.
- **Merge per Rebase**, damit `master` linear bleibt.

## Fallstricke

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

Jans Antwort auf die Frage zu Rundenbonus und Stichregel abwarten (Offen, Punkt 1).
