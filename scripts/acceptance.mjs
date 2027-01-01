/**
 * Abnahmelauf gegen eine laufende Instanz: spielt eine komplette Online-Partie
 * durch und prüft dabei die Dinge, die man beim Klicken nicht sieht — dass der
 * Imposter das Wort nie geschickt bekommt und die Zivilisten seinen Hinweis
 * nicht, dass eine Stimme niemanden verrät,
 * dass nur der Gastgeber die Runde taktet und dass der Stream wirklich pusht.
 *
 *   npm run test:live                     # gegen die Produktion
 *   npm run test:live -- http://localhost:5173
 */

const BASE = (process.argv[2] ?? 'https://imposter-puce.vercel.app').replace(/\/$/, '')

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

async function post(path, body) {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return res.json()
}

const act = (creds, action) => post('/api/action', { ...creds, action })
const snapshot = (creds) => post('/api/room', { op: 'snapshot', ...creds })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// --------------------------------------------------------------- room, joining

section('Raum und Beitritt')
const host = await post('/api/room', { op: 'create', name: 'Jan', lang: 'de' })
const code = host.code
check('Raum angelegt', code?.length === 4 && Boolean(host.token), JSON.stringify(host))

const players = [host]
for (const name of ['Eddy', 'Matze', 'Lara', 'Marco']) {
  players.push(await post('/api/room', { op: 'join', code, name }))
}
check('vier beigetreten', players.slice(1).every((p) => p.token))
check(
  'Name doppelt abgelehnt',
  (await post('/api/room', { op: 'join', code, name: 'jan' })).error === 'name-taken',
)
check(
  'unbekannter Code abgelehnt',
  (await post('/api/room', { op: 'join', code: 'ZZZZ', name: 'X' })).error === 'no-such-room',
)
check(
  'fremdes Token abgelehnt',
  (await act({ ...players[1], token: 'falsch' }, { type: 'ready' })).error === 'not-a-member',
)

// --------------------------------------------------------------- permissions

section('Rechte')
check('Nicht-Host startet nicht', (await act(players[1], { type: 'start' })).error === 'host-only')
check(
  'Uebernahme bei anwesendem Host abgelehnt',
  (await act(players[1], { type: 'claimHost' })).error === 'host-present',
)

// --------------------------------------------------------------- start

section('Einstellungen und Start')
await act(host, {
  type: 'settings',
  settings: {
    imposters: 1,
    imposterHint: 'word',
    rounds: 2,
    timerSeconds: 0,
    lastChance: true,
    categoryIds: ['animals', 'food', 'austria'],
    orderMode: 'rotate',
    imposterFairness: 1,
    edgeAvoidance: 0.8,
    points: {
      voteCorrect: 1,
      imposterSurvive: 1,
      imposterGuess: 1,
      clockSurvived: 1,
      civilianWin: 0,
      imposterWin: 0,
    },
  },
})
let view = await act(host, { type: 'start' })
check('Spiel gestartet', view.round?.phase === 'reveal', JSON.stringify(view).slice(0, 120))
check('gameId vergeben', Boolean(view.gameId))
check(
  'Beitritt nach Start gesperrt',
  (await post('/api/room', { op: 'join', code, name: 'Spaet' })).error === 'already-started',
)

// --------------------------------------------------------------- secrecy

section('Geheimhaltung')
const cards = []
for (const p of players) cards.push(await snapshot(p))
const imposters = cards.filter((v) => v.round.imposter)
check('genau ein Imposter', imposters.length === 1)
check('Imposter bekommt kein Wort', imposters.every((v) => v.round.word === null))
check('Imposter sieht die Kategorie', imposters.every((v) => v.round.category))
const words = new Set(cards.filter((v) => !v.round.imposter).map((v) => v.round.word))
check('Zivilisten teilen ein Wort', words.size === 1, [...words].join('/'))
check(
  'Imposter bekommt ein aehnliches Wort',
  imposters.every((v) => typeof v.round.hint === 'string' && v.round.hint.length > 0),
)
check(
  'der Hinweis ist nicht das Wort',
  imposters.every((v) => !words.has(v.round.hint)),
  imposters.map((v) => v.round.hint).join('/'),
)
// Ein Zivilist, der den Hinweis kennt, hoert ihn aus dem Imposter heraus.
check(
  'Zivilisten bekommen den Hinweis nicht',
  cards.filter((v) => !v.round.imposter).every((v) => v.round.hint === null),
)
check('Imposter-Liste verborgen', cards.every((v) => v.round.imposterIds === null))

// --------------------------------------------------------------- play

section('Partie')
for (const p of players) view = await act(p, { type: 'ready' })
check('alle bereit -> Diskussion', view.round.phase === 'discuss')
check(
  'Nicht-Host schaltet nicht weiter',
  (await act(players[1], { type: 'toVote' })).error === 'host-only',
)

let roundsPlayed = 0
let secrecyChecked = false
let scoreSecrecyChecked = false
let hintSecrecyChecked = false

for (let game = 0; game < 2; game++) {
  for (;;) {
    view = await act(host, { type: 'toVote' })
    const alive = view.round.alive
    const target = alive[0]
    const voters = players.filter((p) => alive.includes(p.playerId))

    await act(voters[0], { type: 'vote', targetId: target })
    if (!secrecyChecked && voters.length > 1) {
      const other = await snapshot(voters[1])
      const firstVoter = other.players.find((p) => p.id === voters[0].playerId)
      check('Stimme sichtbar, Ziel nicht', firstVoter.voted === true && other.round.myVote === null)
      secrecyChecked = true
    }
    for (const p of voters.slice(1)) view = await act(p, { type: 'vote', targetId: target })

    check('Abstimmung aufgeloest', view.round.phase === 'ejected')
    check(
      'nur die eine Rolle aufgedeckt',
      view.round.ejectedWasImposter !== null && view.round.imposterIds === null,
    )

    view = await act(host, { type: 'resolve' })

    if (!scoreSecrecyChecked) {
      // Ein Punktestand, der mitten in der Runde steigt, verraet, wer richtig
      // getippt hat. Gebucht wird waehrend der Runde, ausgezahlt erst danach.
      check(
        'Punkte bleiben bis zum Rundenende verborgen',
        view.players.every((p) => p.score === 0),
        JSON.stringify(view.players.map((p) => p.score)),
      )
      scoreSecrecyChecked = true
    }

    if (view.round.phase === 'standoff') {
      check('Patt fragt den Gastgeber', view.round.outcome === null)
      check(
        'nur der Gastgeber entscheidet das Patt',
        (await act(players[1], { type: 'continue', as: 'vote' })).error === 'host-only',
      )
      view = await act(host, { type: 'continue', as: 'vote' })
      check('direkt abstimmen springt in die Abstimmung', view.round.phase === 'vote')
    }
    if (view.round.phase === 'lastChance') {
      if (!hintSecrecyChecked) {
        // Die Imposter stehen jetzt fest, geraten wird aber noch.
        const outsider = players.find((p) => !view.round.imposterIds.includes(p.playerId))
        const peek = await snapshot(outsider)
        check('der Hinweis bleibt bis nach dem Raten verborgen', peek.round.hint === null)
        hintSecrecyChecked = true
      }
      view = await act(host, { type: 'lastChance', correct: false })
    }
    if (view.round.phase === 'roundEnd') break
  }

  roundsPlayed++
  check(
    `Runde ${roundsPlayed} gewertet`,
    ['civilians', 'imposters'].includes(view.round.outcome) &&
      view.round.imposterIds !== null &&
      view.round.word !== null,
  )
  check(`Runde ${roundsPlayed} zeigt allen den Hinweis`, typeof view.round.hint === 'string')

  view = await act(host, { type: 'nextRound' })
  if (view.round.phase === 'gameEnd') break
  for (const p of players) await act(p, { type: 'ready' })
}

check('zwei Runden gespielt', roundsPlayed === 2)
check('Spielende erreicht', view.round.phase === 'gameEnd')
check(
  'Punkte vergeben',
  view.players.reduce((sum, p) => sum + p.score, 0) > 0,
)
// --------------------------------------------------------------- rematch

section('Neue Partie')
const rematch = await act(host, { type: 'restart' })
check('Neustart moeglich', rematch.round.phase === 'reveal')
check('Punkte zurueck auf null', rematch.players.every((p) => p.score === 0))
// Der Fehler aus dem Livetest: die neue Partie erbte die Bereitmeldungen der
// alten, stand sofort auf 5/5 und kam trotzdem nie aus dem Warten heraus.
check('niemand ist vorab bereit', rematch.players.every((p) => !p.ready))
const oneReady = await act(players[1], { type: 'ready' })
check('eine Bereitmeldung startet noch nichts', oneReady.round.phase === 'reveal')
check('sie wird aber gezaehlt', oneReady.players.filter((p) => p.ready).length === 1)

// --------------------------------------------------------------- rejoining

section('Wieder einsteigen')
const dropout = players[2]
await act(dropout, { type: 'leave' })
const back = await post('/api/room', { op: 'join', code, name: 'Matze' })
check('gleicher Platz zurueck', back.playerId === dropout.playerId, JSON.stringify(back))
check('als Rueckkehr gekennzeichnet', back.rejoined === true)
check('mit neuem Token', back.token !== dropout.token)
const seats = await snapshot(back)
check('kein zusaetzlicher Platz', seats.players.length === 5)
check(
  'das alte Token gilt nicht mehr',
  (await act(dropout, { type: 'ready' })).error === 'not-a-member',
)
check(
  'ein besetzter Name bleibt gesperrt',
  (await post('/api/room', { op: 'join', code, name: 'Matze' })).error === 'name-taken',
)
players[2] = back

// --------------------------------------------------------------- host handover

section('Gastgeber wandert')
await act(host, { type: 'leave' })
const after = await snapshot(players[1])
const names = Object.fromEntries(after.players.map((p) => [p.id, p.name]))
check('Host vererbt', names[after.hostId] !== 'Jan', names[after.hostId])
check('Platz bleibt im laufenden Spiel', after.players.length === 5)
check('neuer Host schaltet', !(await act(players[1], { type: 'toVote' })).error)

// --------------------------------------------------------------- line-up

section('Reihenfolge')
const lobby = await post('/api/room', { op: 'create', name: 'Ordner', lang: 'de' })
const guests = []
for (const name of ['Anna', 'Bert', 'Cleo']) {
  guests.push(await post('/api/room', { op: 'join', code: lobby.code, name }))
}
let lineup = await snapshot(lobby)
const wanted = lineup.players.map((p) => p.id).reverse()

check(
  'nur der Gastgeber stellt um',
  (await act(guests[0], { type: 'order', order: wanted })).error === 'host-only',
)
check(
  'eine unvollstaendige Aufstellung wird abgelehnt',
  (await act(lobby, { type: 'order', order: wanted.slice(1) })).error === 'bad-order',
)
lineup = await act(lobby, { type: 'order', order: wanted })
check('Aufstellung uebernommen', lineup.players.map((p) => p.id).join() === wanted.join())

await act(lobby, {
  type: 'settings',
  settings: { ...lineup.settings, orderMode: 'lobby', timerSeconds: 0 },
})
lineup = await act(lobby, { type: 'start' })
check('die Aufstellung ist die Reihenfolge', lineup.round.order.join() === wanted.join())

// --------------------------------------------------------------- hint levels

section('Hinweis-Stufen')
/**
 * Einstellungen sind nur in der Lobby aenderbar, also bekommt jede Stufe
 * ihren eigenen Raum. Zurueck kommt, was der Server gespeichert hat, und die
 * Karte, die der Imposter dann in der Hand haelt.
 */
async function imposterCardWith(label, settings) {
  const owner = await post('/api/room', { op: 'create', name: `Stufe ${label}`, lang: 'de' })
  const seats = [owner]
  for (const name of ['Xaver', 'Yvonne']) {
    seats.push(await post('/api/room', { op: 'join', code: owner.code, name }))
  }
  const defaults = (await snapshot(owner)).settings
  const stored = (await act(owner, { type: 'settings', settings: { ...defaults, ...settings } }))
    .settings
  await act(owner, { type: 'start' })
  const hands = []
  for (const p of seats) hands.push(await snapshot(p))
  return { defaults, stored, card: hands.find((v) => v.round.imposter)?.round }
}

const onlyCategory = await imposterCardWith('K', { imposterHint: 'category' })
check('ein neuer Raum startet mit dem aehnlichen Wort', onlyCategory.defaults.imposterHint === 'word')
check(
  'Stufe Kategorie: Kategorie ja, Wort nein',
  Boolean(onlyCategory.card?.category) && onlyCategory.card?.hint === null,
  JSON.stringify(onlyCategory.card),
)

const nothing = await imposterCardWith('A', { imposterHint: 'none' })
check(
  'Stufe Aus: weder Kategorie noch Wort',
  nothing.card?.category === null && nothing.card?.hint === null,
  JSON.stringify(nothing.card),
)

// Ein Handy mit altem Code im Cache schickt noch den Schalter von frueher.
const legacyOff = await imposterCardWith('alt-aus', {
  imposterHint: undefined,
  hintForImposter: false,
})
check('alter Schalter "aus" bleibt aus', legacyOff.stored.imposterHint === 'none')
const legacyOn = await imposterCardWith('alt-an', { imposterHint: undefined, hintForImposter: true })
check(
  'alter Schalter "an" bekommt das aehnliche Wort',
  legacyOn.stored.imposterHint === 'word' && typeof legacyOn.card?.hint === 'string',
  JSON.stringify(legacyOn.stored),
)

// --------------------------------------------------------------- the penalty

section('Unschuldig rausgewaehlt')
{
  // Drei am Tisch, alle Stimmen auf eine Zivilistin: die Runde endet sofort,
  // und wer zu Unrecht fliegt, geht mit einem Punkt weniger heim.
  const owner = await post('/api/room', { op: 'create', name: 'Abzug', lang: 'de' })
  const seats = [owner]
  for (const name of ['Vera', 'Willi']) {
    seats.push(await post('/api/room', { op: 'join', code: owner.code, name }))
  }
  const defaults = (await snapshot(owner)).settings
  check('ein neuer Raum zieht den Punkt ab', defaults.points.civilianEjected === 1)
  await act(owner, { type: 'settings', settings: { ...defaults, rounds: 1 } })
  await act(owner, { type: 'start' })
  const hands = []
  for (const p of seats) hands.push({ seat: p, round: (await snapshot(p)).round })
  const victim = hands.find((h) => !h.round.imposter).seat
  const culprit = hands.find((h) => h.round.imposter).seat
  const bystander = seats.find((p) => p !== victim && p !== culprit)
  for (const p of seats) await act(p, { type: 'ready' })
  await act(owner, { type: 'toVote' })
  let table
  for (const p of seats) {
    // Niemand tippt auf den Imposter, damit kein Treffer den Abzug verdeckt.
    const targetId = p === victim ? bystander.playerId : victim.playerId
    table = await act(p, { type: 'vote', targetId })
  }
  check('die Zivilistin fliegt', table.round.ejectedWasImposter === false, JSON.stringify(table.round))
  table = await act(owner, { type: 'resolve' })
  const scoreOf = (seat) => table.players.find((p) => p.id === seat.playerId).score
  check('die Runde geht an den Imposter', table.round.outcome === 'imposters')
  check('wer unschuldig fliegt, steht bei minus eins', scoreOf(victim) === -1, String(scoreOf(victim)))
  check('wer sie hinausgewaehlt hat, verliert nichts', scoreOf(bystander) === 0, String(scoreOf(bystander)))
  check('der Imposter bekommt sein Ueberleben', scoreOf(culprit) === 1, String(scoreOf(culprit)))
  check(
    'die Rundenwertung fuehrt den Abzug',
    table.round.earned?.[victim.playerId] === -1,
    JSON.stringify(table.round.earned),
  )
}

// --------------------------------------------------------------- the tie-break

section('Stichregel')
{
  // Vier am Tisch, eine Runde. Zwei Zivilisten enden punktgleich, aber nur
  // einer von beiden wurde von einem Zivilisten verdaechtigt.
  const owner = await post('/api/room', { op: 'create', name: 'Stich', lang: 'de' })
  const seats = [owner]
  for (const name of ['Rosa', 'Sepp', 'Toni']) {
    seats.push(await post('/api/room', { op: 'join', code: owner.code, name }))
  }
  const defaults = (await snapshot(owner)).settings
  check(
    'ein neuer Raum hat keinen Rundenbonus',
    defaults.points.civilianWin === 0 && defaults.points.imposterWin === 0,
    JSON.stringify(defaults.points),
  )
  await act(owner, { type: 'settings', settings: { ...defaults, rounds: 1, timerSeconds: 0 } })
  await act(owner, { type: 'start' })
  const hands = []
  for (const p of seats) hands.push({ seat: p, round: (await snapshot(p)).round })
  const culprit = hands.find((h) => h.round.imposter).seat
  const [doubted, trusted, doubter] = hands.filter((h) => !h.round.imposter).map((h) => h.seat)
  for (const p of seats) await act(p, { type: 'ready' })
  await act(owner, { type: 'toVote' })
  // Zwei tippen richtig, eine verdaechtigt eine Zivilistin, und der Imposter
  // stimmt taktisch gegen die andere: seine Stimme darf nicht als Verdacht zaehlen.
  const ballot = new Map([
    [doubted, culprit],
    [trusted, culprit],
    [doubter, doubted],
    [culprit, trusted],
  ])
  let table
  for (const [voter, target] of ballot) {
    table = await act(voter, { type: 'vote', targetId: target.playerId })
  }
  const of = (seat) => table.players.find((p) => p.id === seat.playerId)
  check('der Imposter fliegt', table.round.ejectedWasImposter === true, JSON.stringify(table.round))
  check(
    'mitten in der Runde ist kein Verdacht zu sehen',
    table.players.every((p) => p.suspected === 0 && p.asImposter === 0),
    JSON.stringify(table.players),
  )
  await act(owner, { type: 'resolve' })
  table = await act(owner, { type: 'lastChance', correct: false })
  check('die Runde ist gewertet', table.round.phase === 'roundEnd', table.round.phase)
  check(
    'die beiden Treffer stehen punktgleich bei eins',
    of(doubted).score === 1 && of(trusted).score === 1 && of(doubter).score === 0,
    JSON.stringify(table.players.map((p) => p.score)),
  )
  check(
    'der Verdacht einer Zivilistin zaehlt',
    of(doubted).suspected === 1 && of(culprit).suspected === 2,
    JSON.stringify(table.players.map((p) => p.suspected)),
  )
  check(
    'die Stimme des Imposters zaehlt nicht als Verdacht',
    of(trusted).suspected === 0,
    String(of(trusted).suspected),
  )
  table = await act(owner, { type: 'nextRound' })
  check(
    'der Endstand traegt beide Zaehler',
    table.round.phase === 'gameEnd' &&
      table.players.every((p) => Number.isInteger(p.suspected) && Number.isInteger(p.asImposter)),
    JSON.stringify(table.players),
  )
}

// --------------------------------------------------------------- the clock

section('Rundenzahl')
{
  // Drei am Tisch, nichts verstellt: die Partie laeuft drei Runden.
  const owner = await post('/api/room', { op: 'create', name: 'Runde', lang: 'de' })
  const seats = [owner]
  for (const name of ['Rosa', 'Sepp']) {
    seats.push(await post('/api/room', { op: 'join', code: owner.code, name }))
  }
  const defaults = (await snapshot(owner)).settings
  check('ein neuer Raum spielt eine Runde pro Spieler', defaults.rounds === 0, String(defaults.rounds))

  // Ein Handy mit altem Stand schickt die fruehere Voreinstellung ohne Fassung.
  const { version: _version, ...old } = defaults
  const legacy = await act(owner, { type: 'settings', settings: { ...old, rounds: 3 } })
  check('alte drei Runden folgen dem Tisch', legacy.settings.rounds === 0, String(legacy.settings.rounds))
  const picked = await act(owner, { type: 'settings', settings: { ...defaults, rounds: 3 } })
  check('gewaehlte drei Runden bleiben', picked.settings.rounds === 3, String(picked.settings.rounds))

  await act(owner, { type: 'settings', settings: { ...defaults, timerSeconds: 0 } })
  const started = await act(owner, { type: 'start' })
  check('drei am Tisch: Runde 1 von 3', started.round?.rounds === 3, String(started.round?.rounds))
  const guest = await snapshot(seats[1])
  check('jeder Platz sieht dieselbe Zahl', guest.round?.rounds === 3, String(guest.round?.rounds))
  check('die Einstellung bleibt „pro Spieler"', started.settings.rounds === 0, String(started.settings.rounds))
}

section('Rundenuhr')
const timed = await post('/api/room', { op: 'create', name: 'Uhrmacher', lang: 'de' })
const watchers = [timed]
for (const name of ['Zeit', 'Geist']) {
  watchers.push(await post('/api/room', { op: 'join', code: timed.code, name }))
}
let ticking = await snapshot(timed)
await act(timed, {
  type: 'settings',
  settings: { ...ticking.settings, rounds: 1, timerSeconds: 2, lastChance: false },
})
ticking = await act(timed, { type: 'start' })
for (const p of watchers) ticking = await act(p, { type: 'ready' })
check('die Uhr startet mit der Diskussion', typeof ticking.round.deadlineAt === 'number')
check('und laeuft noch', ticking.round.clockExpired === false)

await sleep(2600)
ticking = await snapshot(timed)
check('abgelaufene Uhr erzwingt die Abstimmung', ticking.round.phase === 'vote')
check('und ist als abgelaufen vermerkt', ticking.round.clockExpired === true)

// --------------------------------------------------------------- live stream

section('Live-Stream')
const room2 = await post('/api/room', { op: 'create', name: 'Streamer', lang: 'en' })
const query = new URLSearchParams({
  code: room2.code,
  playerId: room2.playerId,
  token: room2.token,
})
const controller = new AbortController()
const events = []
const started = Date.now()

const stream = fetch(`${BASE}/api/stream?${query}`, { signal: controller.signal }).then(
  async (res) => {
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      for (const line of decoder.decode(value).split('\n')) {
        if (line.startsWith('event:')) events.push([Date.now() - started, line.slice(7).trim()])
      }
    }
  },
)

await sleep(2500)
const joinedAt = Date.now() - started
await post('/api/room', { op: 'join', code: room2.code, name: 'Zuschauer' })
await sleep(2500)
controller.abort()
await stream.catch(() => {})

const states = events.filter(([, e]) => e === 'state').map(([t]) => t)
check('erster Zustand sofort', states.length >= 1 && states[0] < 1500, `${states[0]}ms`)
check('Beitritt wird gepusht', states.length >= 2, JSON.stringify(events))
if (states.length >= 2) {
  const delay = states[1] - joinedAt
  check('Push unter 1,5 s', delay < 1500, `${delay}ms`)
}

console.log(`\n${passed} bestanden, ${failed} fehlgeschlagen`)
process.exit(failed ? 1 : 0)
