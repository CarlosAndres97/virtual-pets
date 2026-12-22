// Reglas de ánimo. Ajusta aquí los tiempos (en segundos).
const TIMES = {
  bored: 60, // sin usar teclado/ratón -> aburrido
  sleepy: 20 * 60, // sin jugar con él -> con sueño
  asleep: 25 * 60 // sin jugar con él -> dormido
}

function computeMood({ idle, sincePlay, forcedSleep = false }, t = TIMES) {
  if (forcedSleep || sincePlay >= t.asleep) return 'asleep'
  if (sincePlay >= t.sleepy) return 'sleepy'
  if (idle >= t.bored) return 'bored'
  return 'happy'
}

module.exports = { TIMES, computeMood }
