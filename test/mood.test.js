const test = require('node:test')
const assert = require('node:assert')
const { TIMES, computeMood } = require('../src/mood')

test('feliz mientras trabajas', () => {
  assert.equal(computeMood({ idle: 0, sincePlay: 0 }), 'happy')
})
test('aburrido cuando no haces nada', () => {
  assert.equal(computeMood({ idle: TIMES.bored, sincePlay: 100 }), 'bored')
})
test('con sueño y luego dormido si no juegas, aunque trabajes', () => {
  assert.equal(computeMood({ idle: 0, sincePlay: TIMES.sleepy }), 'sleepy')
  assert.equal(computeMood({ idle: 0, sincePlay: TIMES.asleep }), 'asleep')
})
test('se puede dormir a mano', () => {
  assert.equal(computeMood({ idle: 0, sincePlay: 0, forcedSleep: true }), 'asleep')
})
