/**
 * Prüft die Spielregeln selbst — ohne Server, ohne Browser, ohne Glück: der
 * Zufallsgenerator wird geseedet, also ist jeder Lauf derselbe.
 *
 * Geprüft wird das, was man beim Spielen erst nach Stunden merken würde: dass
 * dreimal hintereinander Imposter selten bleibt, dass der Imposter nicht
 * ständig anfangen oder abschließen muss, und dass kein Punkt auf einem Konto
 * landet, bevor die Runde vorbei ist — ein Punktestand, der mitten in der
 * Runde steigt, verrät, wer richtig getippt hat. Und dass jedes Wort der Bank
 * einen Hinweis für den Imposter hat, der weder das Wort selbst verrät noch
 * in einer späteren Runde als Wort auftauchen kann.
 *
 *   npm run test:rules
 */

import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true },
  // Nur zwei reine Module werden geladen; der Abhängigkeits-Scanner hätte
  // hier nichts zu tun und würde beim Schließen nur Lärm machen.
  optimizeDeps: { noDiscovery: true, include: [] },
})
const { pickImposters, buildOrder } = await server.ssrLoadModule('/src/game/fairness.ts')
const state = await server.ssrLoadModule('/src/game/state.ts')
const {
  ROUNDS_PER_PLAYER,
  SETTINGS_VERSION,
  createGame,
  defaultSettings,
  isLastRound,
  makeRound,
  normaliseSettings,
  reduce,
  roundHint,
  roundWord,
  standings,
  verdict,
} = state
const { CATEGORIES } = await server.ssrLoadModule('/src/game/words.ts')

let passed = 0
let failed = 0

const check = (label, condition, detail = '') => {
  if (condition) {
    passed++
    console.log(`  ok   ${label}`)
  } else {
    failed++
    console.log(`  FAIL ${label} ${detail}`)
  }
}
const section = (title) => console.log(`\n${title}`)

/** Kleiner, deterministischer Generator, damit ein Lauf reproduzierbar ist. */
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ids = ['a', 'b', 'c', 'd', 'e']
const players = ids.map((id) => ({ id, name: id.toUpperCase(), score: 0 }))
const ROUNDS = 4000

// --------------------------------------------------------------- Rotation

section('Imposter-Rotation')

/** Spielt viele Runden und zählt, wie oft jemand dreimal in Folge dran war. */
function streaks(fairness) {
  const rnd = seeded(20260918)
  const history = []
  let triples = 0
  let repeats = 0
  for (let i = 0; i < ROUNDS; i++) {
    const picked = pickImposters(ids, 1, history, fairness, rnd)
    const [who] = picked
    const last = history[history.length - 1]
    const before = history[history.length - 2]
    if (last?.includes(who)) repeats++
    if (last?.includes(who) && before?.includes(who)) triples++
    history.push(picked)
  }
  return { triples: triples / ROUNDS, repeats: repeats / ROUNDS }
}

const plain = streaks(0)
const fair = streaks(1)

check(
  'ohne Rotation liegt die Wiederholung beim Zufall',
  Math.abs(plain.repeats - 0.2) < 0.03,
  `${(plain.repeats * 100).toFixed(1)} % statt 20 %`,
)
check(
  'mit Rotation wird die Wiederholung seltener',
  fair.repeats < plain.repeats / 2,
  `${(fair.repeats * 100).toFixed(1)} % statt ${(plain.repeats * 100).toFixed(1)} %`,
)
check(
  'dreimal hintereinander wird die Ausnahme',
  fair.triples < plain.triples / 4 && fair.triples < 0.01,
  `${(fair.triples * 100).toFixed(2)} % statt ${(plain.triples * 100).toFixed(2)} %`,
)
check('dreimal bleibt möglich', streaks(0.6).triples > 0, 'nie vorgekommen')

// --------------------------------------------------------------- Reihenfolge

section('Reihenfolge')

const isRotation = (order, base) => {
  const at = base.indexOf(order[0])
  return at >= 0 && order.every((id, i) => id === base[(at + i) % base.length])
}

const rnd = seeded(7)
check(
  'rotierend behält die Aufstellung bei',
  Array.from({ length: 50 }, (_, i) => buildOrder(ids, ['a'], 'rotate', i, 0.8, rnd)).every((o) =>
    isRotation(o, ids),
  ),
)
check(
  'rotierend lässt jeden einmal anfangen',
  new Set(Array.from({ length: 5 }, (_, i) => buildOrder(ids, [], 'rotate', i, 0, rnd)[0])).size === 5,
)
check(
  'fix ist genau die Aufstellung',
  buildOrder(ids, ['a'], 'lobby', 3, 0.8, rnd).join('') === ids.join(''),
)

function edgeShare(mode, avoidance) {
  const dice = seeded(99)
  let edges = 0
  for (let i = 0; i < ROUNDS; i++) {
    const order = buildOrder(ids, ['a'], mode, i, avoidance, dice)
    if (order[0] === 'a' || order[order.length - 1] === 'a') edges++
  }
  return edges / ROUNDS
}

const openEdges = edgeShare('random', 0)
const guardedEdges = edgeShare('random', 0.8)
const rotatingEdges = edgeShare('rotate', 0.8)
check(
  'ohne Schutz sitzt der Imposter so oft am Rand wie jeder',
  Math.abs(openEdges - 0.4) < 0.03,
  `${(openEdges * 100).toFixed(1)} %`,
)
check(
  'mit 80 % Schutz deutlich seltener',
  guardedEdges < 0.12,
  `${(guardedEdges * 100).toFixed(1)} %`,
)
check('der Rand bleibt möglich', guardedEdges > 0, 'nie am Rand')
// Rotierend ist die Voreinstellung, also muss der Schutz auch dort greifen —
// und zwar ohne die Rotation aufzuheben.
check(
  'auch rotierend bleibt der Imposter meist aus dem Rand',
  rotatingEdges < 0.15,
  `${(rotatingEdges * 100).toFixed(1)} %`,
)

// --------------------------------------------------------------- Punkte

section('Punkte')

const settings = { ...defaultSettings(5), rounds: 2, lastChance: true, timerSeconds: 120 }

/** Eine Runde bis zur ersten Abstimmung, mit bekanntem Imposter. */
function opening(overrides = {}) {
  const game = createGame(players, { ...settings, ...overrides })
  const round = { ...game.round, imposterIds: ['a'], order: ids, alive: ids }
  let next = { ...game, round }
  for (let i = 0; i < players.length; i++) {
    next = reduce(next, { type: 'revealNext', deadlineAt: Date.now() + 120_000 })
  }
  return next
}

let game = opening()
check('nach dem letzten Aufdecken beginnt die Diskussion', game.phase === 'discuss')
check('die Uhr läuft ab dann', typeof game.round.deadlineAt === 'number')

// b und c tippen richtig, d und e daneben, a wählt sich selbst nicht
const votes = { b: 'a', c: 'a', d: 'e', e: 'd', a: 'd' }
game = reduce(reduce(game, { type: 'toVote' }), { type: 'eject', playerId: 'a', votes })
check('richtige Stimmen werden gebucht', game.round.earned.b === 1 && game.round.earned.c === 1)
check('falsche Stimmen bringen nichts', !game.round.earned.d && !game.round.earned.e)
check('der Imposter bekommt nichts für seine eigene Stimme', !game.round.earned.a)
check(
  'kein Punkt steht mitten in der Runde am Konto',
  game.players.every((p) => p.score === 0),
)

game = reduce(game, { type: 'resolveEjection' })
check('der letzte Imposter draußen heißt letzte Chance', game.phase === 'lastChance')

const missed = reduce(game, { type: 'lastChance', correct: false })
const byId = (g, id) => g.players.find((p) => p.id === id).score
check('erst zum Rundenende wird ausgezahlt', missed.phase === 'roundEnd' && byId(missed, 'b') === 1)
check('der erwischte Imposter geht leer aus', byId(missed, 'a') === 0)

const guessed = reduce(game, { type: 'lastChance', correct: true })
check('erratenes Wort bringt dem Imposter einen Punkt', byId(guessed, 'a') === 1)
check('die richtigen Tipps bleiben trotzdem stehen', byId(guessed, 'b') === 1)

// --------------------------------------------------------------- Überleben

section('Überleben und Uhr')

game = opening()
game = reduce(reduce(game, { type: 'toVote' }), { type: 'eject', playerId: 'e', votes: { b: 'e' } })
game = reduce(game, { type: 'resolveEjection' })
check('ein überlebter Imposter steht im Patt', game.phase === 'standoff')
check('Überleben wird gebucht', game.round.earned.a === 1)
check('die Ausgeschiedene ist raus', !game.round.alive.includes('e'))

const again = reduce(game, { type: 'continue', as: 'vote' })
check('direkt abstimmen springt in die Abstimmung', again.phase === 'vote' && again.round.pass === 2)
const talking = reduce(game, { type: 'continue', as: 'discuss' })
check('neue Wortrunde geht zurück in die Diskussion', talking.phase === 'discuss')
check(
  'die Uhr läuft weiter statt neu',
  talking.round.deadlineAt === game.round.deadlineAt && talking.round.pass === 2,
)

const expired = reduce(talking, { type: 'expireClock' })
check('abgelaufene Uhr erzwingt die Abstimmung', expired.phase === 'vote')
check('durchgehalten bringt dem Imposter einen Punkt', expired.round.earned.a === 2)
check(
  'die Uhr zahlt nur einmal',
  reduce(expired, { type: 'expireClock' }).round.earned.a === 2,
)

const paused = reduce(talking, { type: 'pauseClock', at: 1_000 })
const resumed = reduce(paused, { type: 'resumeClock', at: 4_000 })
check(
  'pausieren schiebt die Uhr nach hinten',
  resumed.round.deadlineAt === talking.round.deadlineAt + 3_000 && resumed.round.pausedAt === null,
)

// --------------------------------------------------------------- Abzug

section('Unschuldig rausgewählt')

// e ist Zivilistin und fliegt: das kostet sie einen Punkt.
let wronged = opening()
wronged = reduce(reduce(wronged, { type: 'toVote' }), {
  type: 'eject',
  playerId: 'e',
  votes: { b: 'e', c: 'e', d: 'e', a: 'e', e: 'b' },
})
check('der Abzug fällt erst, wenn die Karte aufgedeckt ist', !wronged.round.earned.e)
wronged = reduce(wronged, { type: 'resolveEjection' })
check('wer unschuldig fliegt, verliert einen Punkt', wronged.round.earned.e === -1)
check(
  'auch der Abzug steht mitten in der Runde nicht am Konto',
  wronged.players.every((p) => p.score === 0),
)
check('wer sie hinausgewählt hat, verliert nichts', !wronged.round.earned.b && !wronged.round.earned.c)

wronged = reduce(wronged, { type: 'continue', as: 'vote' })
wronged = reduce(wronged, { type: 'eject', playerId: 'a', votes: { b: 'a', c: 'a', d: 'a', a: 'b' } })
wronged = reduce(reduce(wronged, { type: 'resolveEjection' }), { type: 'lastChance', correct: false })
check('zum Rundenende steht sie im Minus', byId(wronged, 'e') === -1, String(byId(wronged, 'e')))
check('die anderen behalten ihren Punkt', byId(wronged, 'b') === 1 && byId(wronged, 'd') === 1)
check('ein erwischter Imposter zahlt keinen Abzug', byId(wronged, 'a') === 1, String(byId(wronged, 'a')))

// Drei am Tisch: fliegt die Falsche, ist die Runde sofort vorbei — der Abzug gilt trotzdem.
let short = opening()
short = { ...short, round: { ...short.round, alive: ['a', 'b', 'c'] } }
short = reduce(reduce(short, { type: 'toVote' }), { type: 'eject', playerId: 'b', votes: { c: 'b' } })
short = reduce(short, { type: 'resolveEjection' })
check(
  'der Abzug gilt auch, wenn die Runde damit endet',
  short.phase === 'roundEnd' && byId(short, 'b') === -1 && byId(short, 'a') === 1,
)

let lenient = opening({ points: { ...settings.points, civilianEjected: 0 } })
lenient = reduce(reduce(lenient, { type: 'toVote' }), { type: 'eject', playerId: 'e', votes: { b: 'e' } })
lenient = reduce(lenient, { type: 'resolveEjection' })
check('auf 0 gestellt gibt es keinen Abzug', !lenient.round.earned.e)
check(
  'gespeicherte Einstellungen ohne die Zeile bekommen den Abzug',
  normaliseSettings({ points: { voteCorrect: 2 } }, 5).points.civilianEjected === 1,
)

// --------------------------------------------------------------- Rundenbonus

section('Rundenbonus')

// Der Bonus bleibt aus: am einen Handy bekommen ihn alle, die nie die Karte
// hatten, gleich — und stehen am Ende punktgleich oben.
check(
  'der Rundenbonus ist aus, solange ihn niemand einschaltet',
  settings.points.civilianWin === 0 && settings.points.imposterWin === 0,
)
const fresh = { ...settings.points, civilianWin: 1, imposterWin: 2 }

// a wird sofort erwischt und rät daneben: die Runde gehört den Zivilisten.
let bonus = opening({ points: fresh })
bonus = reduce(reduce(bonus, { type: 'toVote' }), {
  type: 'eject',
  playerId: 'a',
  votes: { b: 'a', c: 'a', d: 'a', e: 'b', a: 'b' },
})
bonus = reduce(reduce(bonus, { type: 'resolveEjection' }), { type: 'lastChance', correct: false })
check('wer richtig tippt und gewinnt, hat zwei Punkte', byId(bonus, 'b') === 2 && byId(bonus, 'd') === 2)
check('der Bonus gilt auch für die, die daneben lag', byId(bonus, 'e') === 1)
check('der erwischte Imposter bekommt keinen Bonus', byId(bonus, 'a') === 0)

// Drei am Tisch, die Falsche fliegt: die Runde gehört dem Imposter.
let heist = opening({ points: fresh })
heist = { ...heist, round: { ...heist.round, alive: ['a', 'b', 'c'] } }
heist = reduce(reduce(heist, { type: 'toVote' }), { type: 'eject', playerId: 'b', votes: { c: 'b' } })
heist = reduce(heist, { type: 'resolveEjection' })
check(
  'der siegreiche Imposter bekommt Überleben plus Bonus',
  heist.phase === 'roundEnd' && byId(heist, 'a') === 3,
  String(byId(heist, 'a')),
)
check('die Zivilisten bekommen dann keinen', byId(heist, 'c') === 0 && byId(heist, 'b') === -1)

const chosen = normaliseSettings({ points: { civilianWin: 3, imposterWin: 0 } }, 5)
check(
  'ein selbst gewählter Bonus bleibt, wie er gespeichert ist',
  chosen.points.civilianWin === 3 && chosen.points.imposterWin === 0,
)

// --------------------------------------------------------------- Stichregel

section('Stichregel')

// b und c tippen richtig, d verdächtigt b, a (Imposter) stimmt taktisch gegen c.
let tied = opening({ points: fresh })
tied = reduce(reduce(tied, { type: 'toVote' }), {
  type: 'eject',
  playerId: 'a',
  votes: { b: 'a', c: 'a', e: 'a', d: 'b', a: 'c' },
})
check('Stimmen von Zivilisten zählen als Verdacht', tied.round.against.a === 3 && tied.round.against.b === 1)
check('die Stimme des Imposters zählt nicht als Verdacht', !tied.round.against.c)
check(
  'mitten in der Runde steht kein Verdacht am Konto',
  tied.players.every((p) => p.suspected === 0),
)
tied = reduce(reduce(tied, { type: 'resolveEjection' }), { type: 'lastChance', correct: true })
const seat = (g, id) => g.players.find((p) => p.id === id)
check(
  'zum Rundenende wird der Verdacht gutgeschrieben',
  seat(tied, 'a').suspected === 3 && seat(tied, 'b').suspected === 1 && seat(tied, 'c').suspected === 0,
)
check(
  'Punkte aus der Imposter-Runde werden eigens gezählt',
  seat(tied, 'a').asImposter === 1 && seat(tied, 'b').asImposter === 0,
  JSON.stringify(tied.players),
)
check('und ändern den Punktestand nicht', seat(tied, 'a').score === 1 && seat(tied, 'b').score === 2)

// b, c und e stehen bei zwei Punkten; nur b wurde verdächtigt.
const call = verdict(tied.players)
check(
  'punktgleich fällt zurück, wer öfter verdächtigt wurde',
  call.level.length === 3 &&
    call.winners.map((p) => p.id).sort().join() === 'c,e' &&
    call.decidedBy === 'suspected',
  JSON.stringify(call),
)
check(
  'die Tabelle folgt derselben Reihenfolge',
  standings(tied.players).map((p) => p.id).join() === 'c,e,b,a,d',
  standings(tied.players).map((p) => p.id).join(),
)

const row = (name, score, asImposter = 0, suspected = 0) => ({ name, score, asImposter, suspected })
const clear = verdict([row('A', 5), row('B', 4, 3, 0)])
check('Punkte gehen vor jeder Stichregel', clear.winners[0].name === 'A' && clear.decidedBy === null)
const byCard = verdict([row('A', 5, 0, 0), row('B', 5, 2, 4), row('C', 3)])
check(
  'punktgleich gewinnt zuerst, wer als Imposter mehr geholt hat',
  byCard.winners.length === 1 && byCard.winners[0].name === 'B' && byCard.decidedBy === 'asImposter',
)
const byCalm = verdict([row('A', 5, 2, 3), row('B', 5, 2, 1), row('C', 5, 0, 0)])
check(
  'danach, wer seltener verdächtigt wurde',
  byCalm.winners.length === 1 && byCalm.winners[0].name === 'B' && byCalm.decidedBy === 'suspected',
)
const shared = verdict([row('A', 5, 1, 2), row('B', 5, 1, 2), row('C', 5, 0, 0)])
check(
  'wer in allem gleich ist, teilt sich den Sieg',
  shared.winners.length === 2 && shared.level.length === 3 && shared.decidedBy === 'asImposter',
)
const deadHeat = verdict([row('A', 5, 1, 2), row('B', 5, 1, 2)])
check(
  'ein echtes Unentschieden bleibt eines',
  deadHeat.winners.length === 2 && deadHeat.decidedBy === null,
)

// Eine Partie, die vor der Stichregel begonnen hat, kennt die Zähler nicht.
let older = opening({ points: fresh })
older = {
  ...older,
  players: older.players.map(({ id, name, score }) => ({ id, name, score })),
  round: (({ against, ...rest }) => rest)(older.round),
}
older = reduce(reduce(older, { type: 'toVote' }), { type: 'eject', playerId: 'a', votes: { b: 'a' } })
older = reduce(reduce(older, { type: 'resolveEjection' }), { type: 'lastChance', correct: false })
check(
  'eine laufende Partie von früher rechnet ohne Fehler weiter',
  older.phase === 'roundEnd' && seat(older, 'a').suspected === 1 && byId(older, 'b') === 2,
  JSON.stringify(older.players),
)

// --------------------------------------------------------------- ein Handy

section('Ein Handy')

let solo = opening()
solo = reduce(reduce(solo, { type: 'toVote' }), { type: 'eject', playerId: 'a' })
check(
  'ohne Stimmzettel teilt sich der Tisch den Punkt',
  ['b', 'c', 'd', 'e'].every((id) => solo.round.earned[id] === 1) && !solo.round.earned.a,
)
check(
  'die eine Stimme des Tisches zählt als ein Verdacht',
  solo.round.against.a === 1 && Object.keys(solo.round.against).length === 1,
)

// --------------------------------------------------------------- Wörter

section('Wörter und Runden')

const first = createGame(players, settings)
const second = reduce(first, {
  type: 'startRound',
  round: makeRound(1, players, settings, first.usedWords, first.imposterHistory),
})
check('kein Wort zweimal', second.usedWords.length === 2 && second.usedWords[0] !== second.usedWords[1])
check('die Rotation merkt sich die Runde', second.imposterHistory.length === 2)

// --------------------------------------------------------------- Rundenzahl

section('Rundenzahl')

check(
  'die Voreinstellung ist eine Runde pro Spieler',
  defaultSettings(5).rounds === ROUNDS_PER_PLAYER,
  String(defaultSettings(5).rounds),
)
const auto = defaultSettings(5)
const five = createGame(players, auto)
check('fünf am Tisch spielen fünf Runden', five.settings.rounds === 5, String(five.settings.rounds))
const three = createGame(players.slice(0, 3), defaultSettings(3))
check('drei am Tisch spielen drei', three.settings.rounds === 3, String(three.settings.rounds))
check('die Einstellung selbst bleibt „pro Spieler"', auto.rounds === ROUNDS_PER_PLAYER)
check(
  'eine gewählte Zahl gilt unabhängig vom Tisch',
  createGame(players, { ...auto, rounds: 8 }).settings.rounds === 8 &&
    createGame(players, { ...auto, rounds: 1 }).settings.rounds === 1,
)
const atRound = (game, index) => ({ ...game, round: { ...game.round, index } })
check(
  'die letzte Runde ist die des letzten Spielers',
  !isLastRound(atRound(three, 1)) && isLastRound(atRound(three, 2)),
)
check(
  '„Nochmal spielen" behält die Zahl',
  createGame(five.players, five.settings, five.imposterHistory).settings.rounds === 5,
)

// --------------------------------------------------------------- Hinweise

section('Hinweise für den Imposter')

/** Groß/klein, Umlaute, Leer- und Satzzeichen sollen keinen Unterschied machen. */
const fold = (text) =>
  text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '')

const entries = CATEGORIES.flatMap((c) => c.words.map((w) => ({ ...w, category: c })))
const LANGS = ['de', 'en']
const bank = Object.fromEntries(LANGS.map((l) => [l, new Set(entries.map((w) => fold(w[l])))]))
/** Die Wörter, die eine Regel brechen — leer heißt bestanden. */
const offenders = (broken) =>
  entries
    .filter(broken)
    .map((w) => `${w.de} → ${w.hint?.de}`)
    .join(', ')
const holds = (label, broken) => {
  const found = offenders(broken)
  check(label, !found, found)
}

check('die Bank hat 200 Wörter', entries.length === 200, String(entries.length))
holds(
  'jedes Wort hat einen Hinweis in beiden Sprachen',
  (w) => !LANGS.every((l) => typeof w.hint?.[l] === 'string' && w.hint[l].trim()),
)
// „Minigolf" für „Golf" wäre kein Hinweis, sondern die Lösung mit Vorsilbe.
holds('kein Hinweis enthält sein Wort, kein Wort seinen Hinweis', (w) =>
  LANGS.some((l) => {
    const [word, hint] = [fold(w[l]), fold(w.hint[l])]
    return word.includes(hint) || hint.includes(word)
  }),
)
// „Almhütte" für „Skihütte" lässt nur die Vorsilbe offen: ein gemeinsamer Wortteil
// ab vier Buchstaben ist zu nah. Die weibliche Endung zählt nicht mit, sonst träfe
// es „Lehrerin" und „Reiseleiterin" allein wegen „-erin".
const sharedPart = (one, other) => {
  const both = one.endsWith('in') && other.endsWith('in')
  const [a, b] = both ? [one.slice(0, -2), other.slice(0, -2)] : [one, other]
  let best = ''
  for (let i = 0; i < a.length; i++)
    for (let j = i + best.length + 1; j <= a.length && b.includes(a.slice(i, j)); j++)
      best = a.slice(i, j)
  return best
}
holds('kein Hinweis teilt einen Wortteil mit seinem Wort', (w) =>
  LANGS.some((l) => sharedPart(fold(w[l]), fold(w.hint[l])).length >= 4),
)
// Sonst bekäme der Tisch später als Wort, was der Imposter schon gelesen hat.
holds('kein Hinweis ist selbst ein Wort der Bank', (w) =>
  LANGS.some((l) => bank[l].has(fold(w.hint[l]))),
)
// Die Kategorie steht ohnehin auf der Karte.
holds('kein Hinweis wiederholt nur die Kategorie', (w) =>
  LANGS.some((l) => fold(w.hint[l]) === fold(w.category.name[l])),
)
check(
  'die Runde liefert den Hinweis zu ihrem Wort',
  entries.some((w) => w.de === roundWord(first.round).de && w.hint.de === roundHint(first.round).de),
)

section('Einstellungen aus älteren Versionen')

const hintOf = (stored) => normaliseSettings(stored, 5).imposterHint
check('das ähnliche Wort ist die Voreinstellung', defaultSettings(5).imposterHint === 'word')
check('ein altes „Hinweis an" wird zum ähnlichen Wort', hintOf({ hintForImposter: true }) === 'word')
check('ein altes „Hinweis aus" bleibt aus', hintOf({ hintForImposter: false }) === 'none')
check(
  'eine gewählte Stufe schlägt den alten Schalter',
  hintOf({ imposterHint: 'category', hintForImposter: false }) === 'category',
)
check('Unsinn fällt auf die Voreinstellung zurück', hintOf({ imposterHint: 'alles' }) === 'word')
check(
  'der alte Schalter reist nicht mit',
  !('hintForImposter' in normaliseSettings({ hintForImposter: true }, 5)),
)

// Drei Runden waren die Voreinstellung und stehen deshalb auf jedem Handy im
// Speicher, ohne dass sie jemand gewählt hätte.
const roundsOf = (stored) => normaliseSettings(stored, 5).rounds
check('gespeicherte drei Runden folgen dem Tisch', roundsOf({ rounds: 3 }) === ROUNDS_PER_PLAYER)
check(
  'eine alte, selbst gewählte Zahl bleibt',
  roundsOf({ rounds: 5 }) === 5 && roundsOf({ rounds: 1 }) === 1 && roundsOf({ rounds: 8 }) === 8,
)
check(
  'drei Runden, jetzt gewählt, bleiben drei',
  roundsOf({ rounds: 3, version: SETTINGS_VERSION }) === 3,
)
const moved = normaliseSettings({ rounds: 3 }, 5)
check('die Fassung wird mitgespeichert', moved.version === SETTINGS_VERSION, String(moved.version))
check(
  'zweimal repariert ist einmal repariert',
  normaliseSettings(moved, 5).rounds === ROUNDS_PER_PLAYER &&
    normaliseSettings(normaliseSettings({ ...moved, rounds: 3 }, 5), 5).rounds === 3,
)
check(
  'ohne Angabe gilt eine Runde pro Spieler',
  roundsOf({}) === ROUNDS_PER_PLAYER && roundsOf(undefined) === ROUNDS_PER_PLAYER,
)
check(
  'Unsinn bei den Runden bleibt im Rahmen',
  roundsOf({ rounds: 'viele', version: SETTINGS_VERSION }) === ROUNDS_PER_PLAYER &&
    roundsOf({ rounds: -4, version: SETTINGS_VERSION }) === ROUNDS_PER_PLAYER &&
    roundsOf({ rounds: 99, version: SETTINGS_VERSION }) === 20,
)

await server.close()
console.log(`\n${passed} bestanden, ${failed} fehlgeschlagen`)
process.exit(failed ? 1 : 0)
