# Stand: Imposter-Hinweise und neutrale Rollenkarten

Stand vom 31.12.2026. Diese Datei liegt auf dem Zweig von PR #3 und kommt mit dessen
Merge nach `master`.

## Ziel

Der Imposter soll es leichter haben: statt nur der Kategorie ein ähnliches Wort, das
kein direktes Synonym ist. Und die Rollenkarten von Imposter und Zivilist sollen nicht
mehr rot sein, sondern beide neutral („weiß bzw. Standard").

## Erledigt

**Hinweis-Update – gemergt und live.** PR #2, per Rebase in `master` als `6045f1f`.
Der Vercel-Produktions-Deploy meldet laut GitHub-Status Erfolg.

- `src/game/words.ts` – jedes der 200 Wörter ist ein `Entry` mit `hint: { de, en }`
- `src/game/state.ts` – `HintMode` (`none` | `category` | `word`), `Settings.imposterHint`
  ersetzt `hintForImposter`, `readHintMode()` migriert den alten Schalter, `roundHint()`
- `src/online/protocol.ts`, `api/_lib/room.ts` – `RoundView.hint`: nur für den Imposter,
  ab `roundEnd` für alle
- `src/components/RoleCard.tsx` – Imposter-Karte mit großem Hinweiswort über der Kategorie
- `src/screens/SettingsScreen.tsx` – Stufenwahl Aus · Kategorie · Wort
- `src/screens/ResultScreens.tsx`, `src/screens/RoomScreen.tsx` – Rundenwertung zeigt den
  Hinweis
- `scripts/rules.mjs` (47 Checks), `scripts/acceptance.mjs` (83 Checks, lokal gegen den
  Dev-Server), `README.md`

**Neutrale Karten – PR #3, Entwurf, nicht gemergt.** Commit `2ef7b29` auf
`claude/zealous-galileo-maqwsd`.

- `src/styles.css` – roter Schleier und roter Rahmen entfernt; beide Bilder
  `grayscale(1)`, Imposter `brightness(1.55)`, Zivilist `brightness(0.9)`
- Gemessen an Screenshots, obere Kartenhälfte: 1,9 Punkte Unterschied pro Kanal,
  mit Schleier waren es 13 bis 19
- `README.md` und der Kommentar in `RoleCard.tsx` beschreiben den neuen Ansatz

## Offen

1. **Jans Antwort: PR #3 mergen?** Screenshot wurde geschickt, die Frage ist gestellt.
2. **`npm run test:live` gegen die Produktion** – von der Cloud-Sitzung aus nicht
   möglich, muss lokal laufen.
3. **Wort-Leck bei „Letzte Chance"** (bestand schon vorher, nicht angefasst): in
   `api/_lib/room.ts` zählt `lastChance` zu `over`, also ist `hideWord` dann `false` und
   der Imposter bekommt das Geheimwort in der Netzwerkantwort, bevor er rät. Fix: `word`
   erst ab `roundEnd`/`gameEnd` schicken, dazu ein Check im Abnahmelauf.
4. **Hinweis-Paare am Tisch prüfen.** Vermutlich zu leicht: Sonnenuntergang →
   Sonnenaufgang, Star Wars → Star Trek. Eher weit: Avatar → Pocahontas.

## Entscheidungen

- **Geschwister, kein Synonym und kein Merkmal.** „Nashorn" für „Elefant", nicht
  „Rüssel": der Hinweis soll mehrere Wörter offen lassen.
- **Zwei harte Regeln, als Test:** kein Hinweis enthält sein Wort oder steckt in ihm,
  und kein Hinweis ist selbst ein Wort der Bank.
- **Drei Stufen statt Schalter**, Standard ist `word`. Ein altes „Hinweis an" wird zu
  `word` (Kategorie allein war ja zu schwer), nur ein altes „aus" bleibt `none`.
- **Zivilisten sehen den Hinweis erst in der Rundenwertung**, auch nicht bei „Letzte
  Chance" – sonst hören sie ihn aus dem Imposter heraus.
- **Schwarz-weiß statt „Schleier weg".** Das Imposter-Bild ist von sich aus feuerrot,
  das Zivilisten-Bild grau; ohne Angleichung verrät der Schein vom Handy die Rolle.
- **Kartenrückseite und App-Hintergrund behalten den roten Akzent** – für alle gleich.
- **Gemergt wird nur auf ausdrückliche Ansage.** „Gleich mergen" galt dem
  Hinweis-Update, nicht PR #3.
- **Merge per Rebase**, damit `master` linear bleibt wie bisher.

## Fallstricke

- `vercel.app` ist aus der Cloud-Sitzung nicht erreichbar – weder Produktion noch
  Preview. Den Deploy-Status liefert `gh api repos/stenkjan/imposter/commits/<sha>/status`.
- `tsconfig.app.tsbuildinfo` und `tsconfig.node.tsbuildinfo` sind eingecheckt und ändern
  sich bei jedem Build: vor dem Commit `git checkout tsconfig.*.tsbuildinfo`.
- Einstellungen lassen sich nur in der Lobby ändern (`already-started`), `restart` nur
  bei `gameEnd` – im Abnahmelauf braucht jede Hinweis-Stufe einen eigenen Raum.
- `gh pr …` geht hier nicht, nur `gh api`: bereit melden über
  `POST pulls/<n>/ccr/ready_for_review`, mergen über `PUT pulls/<n>/merge`.
- Playwright-Skripte außerhalb des Repos nur als `.cjs` mit `require('playwright')`.
- Der Regeltest hat beim ersten Lauf „Flughafen → Hafen" abgelehnt; jetzt „Fährhafen".
- Nach dem Merge von PR #2 wurde der Zweig neu von `master` gestartet und mit
  `--force-with-lease` gepusht.

## Nächster Schritt

Sagt Jan ja: PR #3 bereit melden, per Rebase mergen, danach den Vercel-Status des
neuen `master`-Commits prüfen.
