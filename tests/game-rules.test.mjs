import assert from 'node:assert/strict'
import test from 'node:test'
import { Chess } from 'chess.js'
import { applyRoll, startGame } from '../lib/game.ts'
import { changeClock, checkClock, hasMatingMaterial, playMove, position, startMatch } from '../lib/chess-match.ts'
import { chooseToken, computerToken, HOME, legalTokens, newLudo, rollLudo, stepLudo } from '../lib/ludo.ts'

test('Snakes & Ladders resolves ladders, snakes, extra turns, overshoots and an exact finish', () => {
  const game = startGame(['One', 'Two'].map(name => ({ id: name, name, pos: 0 })))
  function rollFrom(pos, roll) {
    return applyRoll({ ...game, players: [{ ...game.players[0], pos }, game.players[1]] }, roll)
  }
  assert.equal(rollFrom(0, 4).players[0].pos, 14)
  assert.equal(rollFrom(12, 4).players[0].pos, 6)
  assert.equal(rollFrom(98, 6).turn, 0)
  assert.equal(rollFrom(98, 3).players[0].pos, 98)
  assert.equal(rollFrom(98, 3).turn, 1)
  for (const finished of [rollFrom(99, 1), rollFrom(79, 1)]) {
    assert.equal(finished.status, 'finished')
    assert.equal(applyRoll(finished, 6), finished)
  }
  assert.equal(applyRoll(game, 0), game)
})

test('chess clocks charge only the mover and cannot be disabled or played through after expiry', () => {
  const start = startMatch('local', 'One', 'Two', 1, 100)
  const black = playMove(start, { from: 'e2', to: 'e4' }, 5100)
  assert.deepEqual(black.remaining, { w: 55000, b: 60000 })
  assert.equal(checkClock(black, 65099), black)
  assert.equal(changeClock(black, 0, 65100).result, 'One wins on time')
  assert.equal(playMove(black, { from: 'e7', to: 'e5' }, 65100).history.length, 1)
  const untimed = changeClock(black, 0, 65099)
  assert.equal(checkClock(untimed, 999999), untimed)
})

test('chess timeout material accounts for the opponent’s possible helpmates', () => {
  const canMate = placement => hasMatingMaterial(new Chess(placement + ' w - - 0 1'), 'w')
  assert.equal(canMate('7k/8/8/8/8/8/8/K7'), false)
  assert.equal(canMate('7k/7q/8/8/8/8/8/KN6'), false)
  assert.equal(canMate('7k/7p/8/8/8/8/8/KN6'), true)
  assert.equal(canMate('7k/7r/8/8/8/8/8/KB6'), false)
  assert.equal(canMate('7k/7n/8/8/8/8/8/KB6'), true)
  assert.equal(canMate('7k/8/8/8/8/8/8/KR6'), true)
})

function playChess(squares) {
  let match = startMatch('local', '', '', 0, 0)
  for (const move of squares) {
    match = playMove(match, { from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] }, 0)
  }
  return match
}

test('chess history preserves special moves, checkmate, and repeated positions', () => {
  const castled = playChess(['e2e4','e7e5','g1f3','b8c6','f1e2','g8f6','e1g1'])
  assert.equal(position(castled.history).get('f1').type, 'r')
  const enPassant = playChess(['e2e4','a7a6','e4e5','d7d5','e5d6'])
  assert.equal(position(enPassant.history).get('d5'), undefined)
  const promoted = playChess(['a2a4','h7h5','a4a5','h5h4','a5a6','h4h3','a6b7','h3g2','b7a8n'])
  assert.equal(position(promoted.history).get('a8').type, 'n')
  const cycle = ['g1f3','g8f6','f3g1','f6g8']
  assert.equal(playChess([...cycle, ...cycle]).drawn, true)
  assert.equal(playChess(['f2f3','e7e5','g2g4','d8h4']).result, 'Black wins by checkmate')
})

function land(state, die, token) {
  let next = chooseToken(rollLudo(state, die), token)
  while (next.phase === 'moving') next = stepLudo(next)
  return next
}

test('Ludo captures on the shared track, protects stars, and requires an exact finish', () => {
  const start = newLudo(2)
  assert.equal(rollLudo(start, 2).turn, 1)
  assert.equal(land(start, 6, 0).turn, 0)
  start.seats[0].tokens[0] = 1
  start.seats[1].tokens[0] = 30
  assert.equal(land(start, 3, 0).seats[1].tokens[0], -1)
  start.seats[0].tokens[0] = 7
  start.seats[1].tokens[0] = 34
  assert.equal(land(start, 1, 0).seats[1].tokens[0], 34)
  start.seats[0].tokens = [HOME, HOME, HOME, HOME - 2]
  assert.equal(rollLudo(start, 3).turn, 1)
  const won = land(start, 2, 3)
  assert.equal(won.phase, 'finished')
  assert.equal(stepLudo(won), won)
  assert.equal(rollLudo(won, 6), won)
})

test('two-, three-, and four-seat Ludo games finish with legal computer turns', () => {
  for (const seats of [2, 3, 4]) {
    let state = newLudo(seats)
    let seed = seats
    for (let i = 0; i < 5000 && state.phase !== 'finished'; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const die = 1 + Math.floor(seed / 2 ** 32 * 6)
      state = rollLudo(state, die)
      if (state.phase === 'choose') {
        const token = computerToken(state)
        assert.ok(legalTokens(state).includes(token))
        state = chooseToken(state, token)
        while (state.phase === 'moving') state = stepLudo(state)
      }
    }
    assert.equal(state.phase, 'finished')
    assert.ok(state.seats[state.turn].tokens.every(p => p === HOME))
  }
})
