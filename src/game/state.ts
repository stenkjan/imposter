import { buildOrder, pickImposters, type OrderMode, type Rnd } from './fairness.js'
import { CATEGORIES, CATEGORY_BY_ID, type Entry, type Word } from './words.js'

/**
 * The whole game as plain, serialisable data plus a pure reducer.
 * Nothing in here touches React, the DOM or the clock, so the same module can
 * drive an online room: one device computes the next round, broadcasts the
 * action, every device reduces to the same state. Where a moment in time
 * matters — when the discussion clock starts, stops or is paused — the caller
 * passes it in rather than the reducer reading it.
 */

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 12

export type Phase =
  | 'reveal' // passing the phone around, everyone peeks at their card
  | 'discuss' // clues and argument, on the round's shared clock
  | 'vote' // the table picks someone to eject
  | 'ejected' // showing who that was
  | 'standoff' // the vote settled nothing: vote again, or another word round
  | 'lastChance' // caught imposter may still guess the word
  | 'roundEnd' // round scored
  | 'gameEnd' // all rounds played

/**
 * What a round is worth. Every line is a knob in the settings, so a table that
 * wants a different balance does not need a new build — and a line set to 0 is
 * simply switched off.
 */
export type ScoreRules = {
  /** To each civilian whose vote landed on an imposter. */
  voteCorrect: number
  /** To every imposter still in the game after a vote is resolved. */
  imposterSurvive: number
  /** To a caught imposter who still names the word. */
  imposterGuess: number
  /** To every imposter alive when the clock runs out and the vote is forced. */
  clockSurvived: number
  /**
   * Taken from a civilian the table voted out. Stored as a positive number and
   * subtracted, so every line in the settings counts up from zero. Looking
   * guilty enough to be thrown out is the one way to end a round below where
   * it started — which is also why a score may go negative.
   */
  civilianEjected: number
  /**
   * Flat bonus for the side that takes the round; off by default. It looks
   * like a cure for drawn games and is the opposite for the civilians' half:
   * everyone who never held the card collects it alike, and they finish level.
   */
  civilianWin: number
  imposterWin: number
}

/**
 * What the imposter is handed along with the card. `word` is the default: the
 * category plus a neighbour of the secret word. `category` is the game as it
 * used to be, which turned out to leave the imposter guessing blind; `none` is
 * for a table that wants no help at all.
 */
export type HintMode = 'none' | 'category' | 'word'

export const HINT_MODES: readonly HintMode[] = ['none', 'category', 'word']

/** `Settings.rounds` for a game that runs one round for each player. */
export const ROUNDS_PER_PLAYER = 0

/**
 * Goes up when a default changes and a setup saved under the old one has to
 * follow it; `normaliseSettings` does the moving.
 *
 * 2: the round count follows the table instead of being three.
 */
export const SETTINGS_VERSION = 2

export type Settings = {
  imposters: number
  imposterHint: HintMode
  /**
   * How many rounds a game runs. `ROUNDS_PER_PLAYER` is the default: with one
   * round each the card can go round the table, and players who have all held
   * it rarely finish level. A running game carries the count itself — see
   * `createGame`.
   */
  rounds: number
  /** Seconds on the discussion clock; 0 means no clock at all. */
  timerSeconds: number
  lastChance: boolean
  categoryIds: string[]
  /** How the speaking order is built from the lobby line-up. */
  orderMode: OrderMode
  /** 0…1 — how hard the draw pushes back against the same imposter twice. */
  imposterFairness: number
  /** 0…1 — how often an imposter is kept out of the first and last chair. */
  edgeAvoidance: number
  points: ScoreRules
  /** The `SETTINGS_VERSION` this setup was saved under. */
  version: number
}

export type Player = {
  id: string
  name: string
  score: number
  /**
   * The two tie-breaks, kept beside the score and never part of it. Absent on
   * a game that was already running when they were introduced.
   *
   * `asImposter`: points paid out in rounds this player held the card.
   * `suspected`: votes civilians cast against them — or, on one phone, how
   * often the table's single vote landed on them.
   */
  asImposter?: number
  suspected?: number
}

export type Round = {
  index: number
  categoryId: string
  wordIndex: number
  imposterIds: string[]
  /** Who gives a clue in which order. */
  order: string[]
  alive: string[]
  /** How many players have already seen their card this round. */
  revealed: number
  /** 1-based discussion pass; a survived vote starts the next one. */
  pass: number
  ejectedId: string | null
  outcome: 'civilians' | 'imposters' | null
  imposterGuessedRight: boolean
  /**
   * One clock for the whole round: set when the first discussion starts and
   * never rewound, so a second word round eats into the same minutes.
   */
  deadlineAt: number | null
  pausedAt: number | null
  clockExpired: boolean
  /**
   * Points banked during the round, folded into the table only once the round
   * is scored. Keeping them here is what stops a score that ticks up mid-round
   * from telling everyone whose vote just landed on an imposter.
   */
  earned: Record<string, number>
  /**
   * Votes against each player this round, for the tie-break. Held back like
   * `earned`: a count that moved mid-round would show how many of the votes on
   * someone came from civilians — and so how many came from an imposter.
   */
  against: Record<string, number>
}

export type GameState = {
  /** Unique per game, so the leaderboard cannot count one twice. */
  id: string
  settings: Settings
  players: Player[]
  round: Round
  phase: Phase
  /** "categoryId:wordIndex" keys already used, so a session does not repeat. */
  usedWords: string[]
  /** The imposters of every round so far, oldest first. Drives the fair draw. */
  imposterHistory: string[][]
}

export type Action =
  /** `deadlineAt` starts the round clock the moment the last card is turned. */
  | { type: 'revealNext'; deadlineAt?: number | null }
  | { type: 'forceReveal'; deadlineAt?: number | null }
  | { type: 'toVote' }
  | { type: 'expireClock' }
  | { type: 'pauseClock'; at: number }
  | { type: 'resumeClock'; at: number }
  /** `votes` is voter -> target; absent on one phone, where the table votes as one. */
  | { type: 'eject'; playerId: string | null; votes?: Record<string, string> }
  | { type: 'resolveEjection' }
  | { type: 'continue'; as: 'discuss' | 'vote' }
  | { type: 'lastChance'; correct: boolean }
  | { type: 'startRound'; round: Round }
  | { type: 'endGame' }

// ---------------------------------------------------------------- helpers

export function shuffle<T>(items: readonly T[], rnd: Rnd = Math.random): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Table from the common rule sets: more players, more imposters. */
export function recommendedImposters(playerCount: number): number {
  if (playerCount >= 9) return 3
  if (playerCount >= 6) return 2
  return 1
}

/** Civilians must always outnumber imposters at the start of a round. */
export function maxImposters(playerCount: number): number {
  return Math.max(1, Math.min(3, Math.floor((playerCount - 1) / 2)))
}

export const DEFAULT_POINTS: ScoreRules = {
  voteCorrect: 1,
  imposterSurvive: 1,
  imposterGuess: 1,
  clockSurvived: 1,
  civilianEjected: 1,
  civilianWin: 0,
  imposterWin: 0,
}

export function defaultSettings(playerCount: number): Settings {
  return {
    imposters: Math.min(recommendedImposters(playerCount), maxImposters(playerCount)),
    imposterHint: 'word',
    rounds: ROUNDS_PER_PLAYER,
    timerSeconds: 120,
    lastChance: true,
    categoryIds: CATEGORIES.map((c) => c.id),
    orderMode: 'rotate',
    imposterFairness: 1,
    edgeAvoidance: 0.8,
    points: { ...DEFAULT_POINTS },
    version: SETTINGS_VERSION,
  }
}

/** The rounds a game with these settings runs at a table of this size. */
export const roundsFor = (settings: Pick<Settings, 'rounds'>, playerCount: number): number =>
  settings.rounds > 0 ? settings.rounds : playerCount

const clampNumber = (value: unknown, min: number, max: number, fallback: number): number => {
  const n = Number(value)
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback
}

/** What older builds stored, still read so a saved setup survives the update. */
type LegacySettings = { hintForImposter?: boolean }

/**
 * The hint used to be a switch, and "on" meant the category alone — the very
 * thing that proved too hard. So an old "on" moves up to the new default, and
 * only a table that had switched hints off on purpose keeps them off.
 */
function readHintMode(
  settings: (Partial<Settings> & LegacySettings) | undefined,
  fallback: HintMode,
): HintMode {
  const mode = settings?.imposterHint
  if (mode && HINT_MODES.includes(mode)) return mode
  return settings?.hintForImposter === false ? 'none' : fallback
}

/**
 * Three rounds used to be the default, and nothing marked a stored 3 as a
 * choice. So a setup saved before the count followed the table moves to the
 * new default if it still says three; any other count was picked by hand and
 * stays.
 */
function readRounds(settings: Partial<Settings> | undefined, fallback: number): number {
  const saved = Math.round(clampNumber(settings?.rounds, 0, 20, fallback))
  const savedBefore = !(Number(settings?.version) >= 2)
  return savedBefore && saved === 3 ? ROUNDS_PER_PLAYER : saved
}

/**
 * Fills in whatever a caller left out. Settings arrive from three places that
 * can all be out of date — this phone's localStorage, a room document written
 * by an older deploy, and a client's own request — so every field is repaired
 * on the way in rather than trusted.
 */
export function normaliseSettings(
  settings: (Partial<Settings> & LegacySettings) | undefined,
  playerCount: number,
): Settings {
  const base = defaultSettings(Math.max(playerCount, 3))
  const known = base.categoryIds
  const categoryIds = (settings?.categoryIds ?? []).filter((id) => known.includes(id))
  const points = { ...DEFAULT_POINTS }
  for (const key of Object.keys(DEFAULT_POINTS) as Array<keyof ScoreRules>) {
    points[key] = Math.round(clampNumber(settings?.points?.[key], 0, 9, DEFAULT_POINTS[key]))
  }

  // Every field is listed, so nothing a client invented rides along into the
  // room document and nothing a future version adds is silently lost either.
  return {
    ...base,
    imposters: Math.round(
      clampNumber(settings?.imposters, 1, maxImposters(Math.max(playerCount, 3)), base.imposters),
    ),
    rounds: readRounds(settings, base.rounds),
    timerSeconds: Math.round(clampNumber(settings?.timerSeconds, 0, 3600, base.timerSeconds)),
    imposterHint: readHintMode(settings, base.imposterHint),
    lastChance: Boolean(settings?.lastChance ?? base.lastChance),
    orderMode:
      settings?.orderMode === 'lobby' || settings?.orderMode === 'random'
        ? settings.orderMode
        : 'rotate',
    imposterFairness: clampNumber(settings?.imposterFairness, 0, 1, base.imposterFairness),
    edgeAvoidance: clampNumber(settings?.edgeAvoidance, 0, 1, base.edgeAvoidance),
    points,
    categoryIds: categoryIds.length ? categoryIds : known,
  }
}

export function makeRound(
  index: number,
  players: Player[],
  settings: Settings,
  usedWords: readonly string[],
  imposterHistory: readonly string[][] = [],
  rnd: Rnd = Math.random,
): Round {
  const pool = settings.categoryIds.length ? settings.categoryIds : CATEGORIES.map((c) => c.id)
  const candidates: Array<{ categoryId: string; wordIndex: number }> = []
  for (const categoryId of pool) {
    const category = CATEGORY_BY_ID.get(categoryId)
    if (!category) continue
    for (let i = 0; i < category.words.length; i++) candidates.push({ categoryId, wordIndex: i })
  }
  const fresh = candidates.filter((c) => !usedWords.includes(`${c.categoryId}:${c.wordIndex}`))
  const from = fresh.length ? fresh : candidates
  const pick = from[Math.floor(rnd() * from.length)]

  // `players` is the line-up as the host arranged it, which the order modes keep.
  const ids = players.map((p) => p.id)
  const imposterIds = pickImposters(
    ids,
    Math.min(settings.imposters, maxImposters(ids.length)),
    imposterHistory,
    settings.imposterFairness,
    rnd,
  )

  return {
    index,
    categoryId: pick.categoryId,
    wordIndex: pick.wordIndex,
    imposterIds,
    order: buildOrder(ids, imposterIds, settings.orderMode, index, settings.edgeAvoidance, rnd),
    alive: ids,
    revealed: 0,
    pass: 1,
    ejectedId: null,
    outcome: null,
    imposterGuessedRight: false,
    deadlineAt: null,
    pausedAt: null,
    clockExpired: false,
    earned: {},
    against: {},
  }
}

const newGameId = () => `g_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

/**
 * `history` carries the imposter rotation over from an earlier game in the
 * same room, so "play again" does not hand the card straight back to whoever
 * just had it.
 */
export function createGame(
  players: Player[],
  settings: Settings,
  history: readonly string[][] = [],
): GameState {
  const round = makeRound(0, players, settings, [], history)
  return {
    id: newGameId(),
    // The count is settled here, for this table, so nothing later has to ask
    // how many players the game started with.
    settings: { ...settings, rounds: roundsFor(settings, players.length) },
    players: players.map((p) => ({ ...p, score: 0, asImposter: 0, suspected: 0 })),
    round,
    phase: 'reveal',
    usedWords: [wordKey(round)],
    imposterHistory: [...history, round.imposterIds],
  }
}

export const wordKey = (round: Round) => `${round.categoryId}:${round.wordIndex}`

function roundEntry(round: Round): Entry {
  const category = CATEGORY_BY_ID.get(round.categoryId) ?? CATEGORIES[0]
  return category.words[round.wordIndex] ?? category.words[0]
}

export const roundWord = (round: Round): Word => roundEntry(round)

/** The neighbour the imposter is shown in place of the secret word. */
export const roundHint = (round: Round): Word => roundEntry(round).hint

export function roundCategory(round: Round) {
  return CATEGORY_BY_ID.get(round.categoryId) ?? CATEGORIES[0]
}

export const isImposter = (round: Round, playerId: string) => round.imposterIds.includes(playerId)

export const playerById = (state: GameState, id: string | null) =>
  id ? (state.players.find((p) => p.id === id) ?? null) : null

export const aliveImposters = (round: Round) =>
  round.alive.filter((id) => round.imposterIds.includes(id))

export const aliveCivilians = (round: Round) =>
  round.alive.filter((id) => !round.imposterIds.includes(id))

/** Seconds left on the round clock at moment `now`; null when there is no clock. */
export function remainingSeconds(round: Round, now: number): number | null {
  if (round.deadlineAt === null) return null
  const at = round.pausedAt ?? now
  return Math.max(0, Math.round((round.deadlineAt - at) / 1000))
}

export const clockHasRun = (round: Round, now: number): boolean =>
  round.deadlineAt !== null && round.pausedAt === null && now >= round.deadlineAt

// ---------------------------------------------------------------- scoring

/** Adds to the round's private tally; nothing reaches a score until the round ends. */
function bank(round: Round, id: string, points: number): Round {
  if (!points) return round
  return { ...round, earned: { ...round.earned, [id]: (round.earned[id] ?? 0) + points } }
}

function bankAll(round: Round, ids: readonly string[], points: number): Round {
  return ids.reduce((acc, id) => bank(acc, id, points), round)
}

/** One more vote against `id`; counted for the tie-break, never for points. */
function suspect(round: Round, id: string): Round {
  // `against` is missing on a round dealt before the tie-break existed.
  const against = round.against ?? {}
  return { ...round, against: { ...against, [id]: (against[id] ?? 0) + 1 } }
}

/** Everything the round banked, paid out in one go. */
function payOut(state: GameState, round: Round): Player[] {
  return state.players.map((p) => {
    const earned = round.earned[p.id] ?? 0
    return {
      ...p,
      score: p.score + earned,
      asImposter: (p.asImposter ?? 0) + (round.imposterIds.includes(p.id) ? earned : 0),
      suspected: (p.suspected ?? 0) + (round.against?.[p.id] ?? 0),
    }
  })
}

function finish(state: GameState, round: Round): GameState {
  const { points } = state.settings
  let scored = round
  if (round.outcome === 'civilians') {
    const civilians = state.players
      .map((p) => p.id)
      .filter((id) => !round.imposterIds.includes(id))
    scored = bankAll(scored, civilians, points.civilianWin)
  }
  if (round.outcome === 'imposters') {
    scored = bankAll(scored, round.imposterIds, points.imposterWin)
  }
  return { ...state, players: payOut(state, scored), round: scored, phase: 'roundEnd' }
}

export const isLastRound = (state: GameState) => state.round.index + 1 >= state.settings.rounds

// ---------------------------------------------------------------- reducer

export function reduce(state: GameState, action: Action): GameState {
  const { round } = state
  const points = state.settings.points

  switch (action.type) {
    case 'revealNext':
    case 'forceReveal': {
      const revealed =
        action.type === 'forceReveal' ? state.players.length : round.revealed + 1
      const done = revealed >= state.players.length
      return {
        ...state,
        // The clock starts with the discussion, not with the first card.
        round: { ...round, revealed, deadlineAt: done ? (action.deadlineAt ?? null) : null },
        phase: done ? 'discuss' : 'reveal',
      }
    }

    case 'toVote':
      if (state.phase !== 'discuss' && state.phase !== 'standoff') return state
      return { ...state, phase: 'vote' }

    case 'expireClock': {
      if (round.clockExpired || round.deadlineAt === null) return state
      // Holding out for the full clock is worth something on its own: the
      // table never managed to call a vote on them.
      const survived = bankAll(round, aliveImposters(round), points.clockSurvived)
      const next = { ...survived, clockExpired: true, pausedAt: null }
      return { ...state, round: next, phase: state.phase === 'discuss' ? 'vote' : state.phase }
    }

    case 'pauseClock':
      if (round.deadlineAt === null || round.pausedAt !== null) return state
      return { ...state, round: { ...round, pausedAt: action.at } }

    case 'resumeClock': {
      if (round.deadlineAt === null || round.pausedAt === null) return state
      const shift = action.at - round.pausedAt
      return { ...state, round: { ...round, pausedAt: null, deadlineAt: round.deadlineAt + shift } }
    }

    case 'eject': {
      let next: Round = { ...round, ejectedId: action.playerId }
      if (action.votes) {
        for (const [voter, target] of Object.entries(action.votes)) {
          // An imposter's vote is a move, not a suspicion: it earns nothing
          // and it does not count against whoever it was aimed at.
          if (!target || round.imposterIds.includes(voter)) continue
          next = suspect(next, target)
          if (round.imposterIds.includes(target)) next = bank(next, voter, points.voteCorrect)
        }
      } else if (action.playerId) {
        // One phone: the table votes as one, so the suspicion is one vote and
        // the credit is shared.
        next = suspect(next, action.playerId)
        if (round.imposterIds.includes(action.playerId)) {
          next = bankAll(next, aliveCivilians(round), points.voteCorrect)
        }
      }
      return { ...state, phase: 'ejected', round: next }
    }

    case 'resolveEjection': {
      const alive = round.ejectedId
        ? round.alive.filter((id) => id !== round.ejectedId)
        : round.alive
      const survivors = { ...round, alive }
      const impostersLeft = aliveImposters(survivors)
      const civiliansLeft = aliveCivilians(survivors)
      // Everyone still wearing the card has survived this vote.
      const survived = bankAll(survivors, impostersLeft, points.imposterSurvive)
      const wronged =
        round.ejectedId && !round.imposterIds.includes(round.ejectedId) ? round.ejectedId : null
      const next = wronged ? bank(survived, wronged, -points.civilianEjected) : survived

      if (impostersLeft.length === 0) {
        const caught = { ...next, outcome: 'civilians' as const }
        if (state.settings.lastChance) return { ...state, round: caught, phase: 'lastChance' }
        return finish(state, caught)
      }
      if (impostersLeft.length >= civiliansLeft.length) {
        return finish(state, { ...next, outcome: 'imposters' as const })
      }
      // Nobody has won yet — the host decides how the table goes on.
      return { ...state, phase: 'standoff', round: next }
    }

    case 'continue':
      if (state.phase !== 'standoff') return state
      return {
        ...state,
        phase: action.as,
        round: { ...round, pass: round.pass + 1, ejectedId: null },
      }

    case 'lastChance': {
      const next = action.correct
        ? bankAll({ ...round, imposterGuessedRight: true }, round.imposterIds, points.imposterGuess)
        : { ...round, imposterGuessedRight: false }
      return finish(state, next)
    }

    case 'endGame':
      return { ...state, phase: 'gameEnd' }

    case 'startRound':
      return {
        ...state,
        round: action.round,
        phase: 'reveal',
        usedWords: [...state.usedWords, wordKey(action.round)],
        imposterHistory: [...state.imposterHistory, action.round.imposterIds],
      }

    default:
      return state
  }
}

// ---------------------------------------------------------------- the table

/** What a ranking needs from a player; a room's view of one fits as well. */
export type Ranked = { name: string; score: number; asImposter?: number; suspected?: number }

/** Which tie-break told two players apart. */
export type TieBreak = 'asImposter' | 'suspected'

/**
 * Points first. Level on points, the one who earned more of them holding the
 * card goes ahead, because those are the hard ones; still level, the one the
 * civilians voted against less often. Whoever is level on all three played
 * the same game, and shares the place.
 */
function compare(a: Ranked, b: Ranked): number {
  return (
    b.score - a.score ||
    (b.asImposter ?? 0) - (a.asImposter ?? 0) ||
    (a.suspected ?? 0) - (b.suspected ?? 0)
  )
}

export function standings<P extends Ranked>(players: readonly P[]): P[] {
  return players.slice().sort((a, b) => compare(a, b) || a.name.localeCompare(b.name))
}

export type Verdict<P> = {
  winners: P[]
  /** Everyone on the top score — more than the winners when a tie-break decided. */
  level: P[]
  /** The tie-break that made the last cut, or null when points alone settled it. */
  decidedBy: TieBreak | null
}

export function verdict<P extends Ranked>(players: readonly P[]): Verdict<P> {
  const table = standings(players)
  const first = table[0]
  if (!first) return { winners: [], level: [], decidedBy: null }
  const level = table.filter((p) => p.score === first.score)
  const ahead = level.filter((p) => (p.asImposter ?? 0) === (first.asImposter ?? 0))
  const winners = ahead.filter((p) => (p.suspected ?? 0) === (first.suspected ?? 0))
  const decidedBy =
    winners.length < ahead.length ? 'suspected' : ahead.length < level.length ? 'asImposter' : null
  return { winners, level, decidedBy }
}

export const winners = <P extends Ranked>(players: readonly P[]): P[] => verdict(players).winners
