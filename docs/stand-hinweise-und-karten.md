# Stand: Imposter-Hinweise, Rollenkarten, Punkte

Stand vom 01.01.2027, geschrieben unmittelbar vor dem Merge von PR #4. Diese Datei
kommt mit diesem Merge nach `master`.

## Ziel

Der Imposter soll eine faire Chance haben, ohne das Wort geschenkt zu bekommen: ein
Hinweiswort, das in die Gegend zeigt, aber kein Zwilling des Wortes ist. Die
Rollenkarten sollen neutral sein statt rot. Und die Punkte sollen stimmen – Jan sieht
am Tisch fast immer ein Unentschieden.

## Erledigt

**Hinweise, zweite Fassung – PR #4.** Jans Einwand: „Almhütte" für „Skihütte" ist zu
nah. 168 der 200 Hinweise sind neu.

- `src/game/words.ts` – Cousin statt Zwilling: gleiche Gegend, aber weder Form noch
  Zweck noch Wortteil („Strandbar" für „Skihütte", „Giraffe" für „Elefant")
- `scripts/rules.mjs` – neue Regel: Hinweis und Wort teilen keinen Wortteil ab vier
  Buchstaben (die weibliche Endung „-in" zählt nicht). Die alte Liste fiel bei 34
  Paaren durch
- `src/game/i18n.ts` – Karte sagt „Denk in Richtung", Einstellung „Ein Wort aus der
  Nähe"

**Abzug für unschuldig Hinausgewählte – PR #4.** Jans Ansage: −1 ab jetzt.

- `src/game/state.ts` – Punktezeile `civilianEjected`, Standard 1, wird in
  `resolveEjection` als Minus gebucht; Punktestände dürfen unter null fallen
- `src/components/ui.tsx` – `Gain` zeigt „+1" grün oder „−1" rot; `Stepper` mit Vorzeichen
- `src/screens/SettingsScreen.tsx` – Zeile „Unschuldig rausgewählt"
- `scripts/rules.mjs` (58 Checks), `scripts/acceptance.mjs` (86 Checks lokal gegen den
  Dev-Server, die Zahl schwankt mit dem Spielverlauf)

**Frühere Runden, schon auf `master`:** erste Hinweis-Fassung mit drei Stufen
Aus · Kategorie · Wort (PR #2), schwarz-weiße Rollenkarten (PR #3).

## Offen

1. **Unentschieden bleiben häufig – Jans Entscheidung nötig.** Die Auszahlung ist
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

   Der Abzug allein löst es also nicht. Beide Hebel gibt es schon in den Einstellungen.
   Eine Stichregel am Spielende wäre der eigentliche Fix und ist nicht gebaut.
2. **Pluspunkt fürs richtige Raten bei „Letzte Chance"** – gibt es schon (`imposterGuess`,
   Standard 1) und wird ausgezahlt, im Browser nachgespielt. Er fällt nur nicht auf,
   weil die Zivilisten in derselben Runde auch je +1 bekommen.
3. **Blindtest der Hinweise** war beim Merge noch nicht zurück: ein Agent schreibt zu
   jedem Hinweis drei Aussagen, ohne das Wort zu kennen; gezählt wird, wie viele davon
   aufs Wort passen. Soll: etwa eine von drei.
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
  über den Hinweis sagt, soll etwa eines aufs Wort passen.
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
- **Gemergt wird nur auf ausdrückliche Ansage.** Für diese Runde: „merge bitte selbst
  auf Main, nicht nachfragen".
- **Merge per Rebase**, damit `master` linear bleibt.

## Fallstricke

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

Jan fragen, welchen Hebel er gegen die Unentschieden will (Offen, Punkt 1) – und den
Blindtest der Hinweise auswerten, sobald er da ist.
