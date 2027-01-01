import type { Lang } from '../game/i18n.js'
import type { Phase, Settings } from '../game/state.js'

/**
 * The wire format between the phone and the room, shared by client and API so
 * a field can never drift apart. Everything here is already redacted for one
 * specific player: the imposter's word is absent from their own view, the full
 * list of imposters only appears once the round is over, and the points banked
 * during a round stay hidden until it is scored.
 */

export type PlayerView = {
  id: string
  name: string
  score: number
  /** The two tie-breaks; they only move when a round is scored, like the score. */
  asImposter: number
  suspected: number
  online: boolean
  ready: boolean
  voted: boolean
}

export type RoundView = {
  index: number
  rounds: number
  phase: Phase
  pass: number
  alive: string[]
  order: string[]
  /** The secret word — null while you are the imposter and the round runs. */
  word: string | null
  category: { emoji: string; name: string } | null
  /**
   * The neighbour word: sent to an imposter while the round runs and to the
   * whole table once it is scored, never to a civilian in between — a clue
   * that echoes it would otherwise point straight at whoever read it.
   */
  hint: string | null
  imposter: boolean
  ejectedId: string | null
  /** Only the ejected player's role is revealed, never the others'. */
  ejectedWasImposter: boolean | null
  /** Filled in at the end of a round, null while it is still running. */
  imposterIds: string[] | null
  outcome: 'civilians' | 'imposters' | null
  imposterGuessedRight: boolean
  myVote: string | null
  /** The round's shared clock, as wall-clock milliseconds. */
  deadlineAt: number | null
  pausedAt: number | null
  clockExpired: boolean
  /** Per-player points from this round — only once the round is scored. */
  earned: Record<string, number> | null
}

export type RoomView = {
  code: string
  lang: Lang
  settings: Settings
  players: PlayerView[]
  hostId: string
  youId: string
  stage: 'lobby' | 'game'
  /** Identifies the running game for the leaderboard; null in the lobby. */
  gameId: string | null
  round: RoundView | null
  version: number
}

export type ClientAction =
  /** Mark yourself done looking at your card. */
  | { type: 'ready' }
  | { type: 'vote'; targetId: string | null }
  // Host-only, below: pacing the table is one person's job.
  | { type: 'settings'; settings: Settings }
  | { type: 'lang'; lang: Lang }
  | { type: 'start' }
  | { type: 'toVote' }
  | { type: 'resolve' }
  /** After a vote that settled nothing: straight back to voting, or a new word round. */
  | { type: 'continue'; as: 'discuss' | 'vote' }
  | { type: 'lastChance'; correct: boolean }
  | { type: 'nextRound' }
  | { type: 'restart' }
  | { type: 'kick'; playerId: string }
  /** The lobby line-up, which is also the order everyone speaks in. */
  | { type: 'order'; order: string[] }
  | { type: 'pauseClock' }
  | { type: 'resumeClock' }
  /** Pushes past a phone that never answered: reveal or vote, whichever is due. */
  | { type: 'skipWaiting' }
  // Anyone may leave; anyone may take over when the host has gone away.
  | { type: 'leave' }
  | { type: 'claimHost' }

export type Credentials = { code: string; playerId: string; token: string }

export const ROOM_CODE_LENGTH = 4
/** No I/O/0/1 — they get misread when someone reads the code out loud. */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export const isValidCode = (code: string) =>
  code.length === ROOM_CODE_LENGTH && [...code].every((c) => CODE_ALPHABET.includes(c))
