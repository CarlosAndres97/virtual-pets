const canvas = document.getElementById('ball')
const ctx = canvas.getContext('2d')
const shadow = document.getElementById('shadow')
const bubble = document.getElementById('bubble')

const GRAVITY = 2300
const BOUNCE = 0.68
const PAD = 1.35 // margen del lienzo para que quepa la deformación

let config = { affection: 0, size: 48, muted: false }
let mood = 'happy'
let R = 48
let texture = makeTexture(256)
const b = { x: innerWidth * 0.75, y: -60, vx: 60, vy: 0, angle: 0, spin: 0, grounded: false, squash: 0, squashV: 0 }
const mouse = { x: 0, y: 0 }
let drag = null
let hover = false
let menuOpen = false
let roll = null // paseo: { from, dist, t, dur }
let joyUntil = 0
let yawnUntil = 0
let petted = 0
let lastPetAt = 0
let nextAct = 0
let nextTalk = 0
let nextParticle = 0
let nextBlink = 3000
let restSaid = 0
let speechUntil = 0

const now = () => performance.now()
const rand = (a, z) => a + Math.random() * (z - a)
const clamp = (v, a, z) => Math.max(a, Math.min(z, v))
const floorY = () => innerHeight - R - 2

const lastPhrase = {}
function say(kind, force = true) {
  if (config.muted || (!force && now() < speechUntil)) return
  let pool = PHRASES[kind]
  if (kind === 'happy' && config.affection >= 50) pool = pool.concat(PHRASES.love)
  const options = pool.filter((p) => p !== lastPhrase[kind])
  const text = (options.length ? options : pool)[Math.floor(Math.random() * (options.length || pool.length))]
  lastPhrase[kind] = text
  bubble.textContent = text
  bubble.classList.add('show')
  speechUntil = now() + 2200 + text.length * 55
}

function particle(cls, char) {
  const el = document.createElement('span')
  el.className = `particle ${cls}`
  el.textContent = char
  el.style.left = `${b.x + rand(-R * 0.4, R * 0.6)}px`
  el.style.top = `${b.y - R * 1.3}px`
  el.style.setProperty('--dx', `${rand(-20, 30)}px`)
  el.addEventListener('animationend', () => el.remove())
  document.body.append(el)
}
const hearts = (n) => { for (let i = 0; i < n; i++) setTimeout(() => particle('heart', '♥'), i * 130) }

function resize() {
  const side = R * 2 * PAD
  canvas.width = canvas.height = Math.round(side * devicePixelRatio)
  canvas.style.width = canvas.style.height = `${side}px`
  shadow.style.width = `${R * 2}px`
  shadow.style.height = `${R * 0.36}px`
  b.x = clamp(b.x, R, Math.max(R, innerWidth - R))
  b.y = Math.min(b.y, floorY())
  b.grounded = false
}

function setConfig(c) {
  config = c
  if (c.muted) speechUntil = 0
  if (c.size !== R) { R = c.size; resize() }
}

function play(kind) {
  const wasAsleep = mood === 'asleep'
  roll = null
  joyUntil = now() + 2500
  pet.played()
  if (wasAsleep) say('wake')
  else if (Math.random() < 0.55) say(kind)
}

function kick(fromX = b.x + rand(-R, R)) {
  b.vx = clamp((b.x - fromX) / R, -1, 1) * 750 + rand(-80, 80)
  b.vy = -rand(1050, 1350)
  b.spin = b.vx / R
  b.grounded = false
  play('kick')
}

function hop(v) { b.vy = -v; b.grounded = false }

// Paseo de una vuelta exacta: termina con la carita derecha.
function stroll(dur) {
  const dist = Math.PI * 2 * R
  const right = b.x + dist < innerWidth - R
  const left = b.x - dist > R
  if (!right && !left) return
  const dir = right && left ? (Math.random() < 0.5 ? 1 : -1) : right ? 1 : -1
  roll = { from: b.x, dist: dist * dir, t: 0, dur }
}

// ---- Ratón ----
const over = () => Math.hypot(mouse.x - b.x, mouse.y - b.y) < R * 1.05

function updateHover() {
  const h = !!drag || menuOpen || over()
  if (h === hover) return
  hover = h
  petted = 0
  document.body.classList.toggle('hover', h)
  pet.interactive(h)
}

addEventListener('pointermove', (e) => {
  const moved = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y)
  mouse.x = e.clientX
  mouse.y = e.clientY
  if (drag) {
    drag.trail.push({ x: e.clientX, y: e.clientY, t: now() })
    if (drag.trail.length > 30) drag.trail.shift()
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true
  } else if (over()) {
    // Acariciar = pasar el cursor por encima de un lado a otro.
    petted += Math.min(moved, 40)
    if (petted > R * 7 && now() - lastPetAt > 2500) {
      petted = 0
      lastPetAt = now()
      hearts(4)
      play('pet')
    }
  }
})

addEventListener('pointerdown', (e) => {
  mouse.x = e.clientX
  mouse.y = e.clientY
  if (e.button !== 0 || !over()) return
  document.body.setPointerCapture(e.pointerId)
  roll = null
  drag = { dx: b.x - e.clientX, dy: b.y - e.clientY, sx: e.clientX, sy: e.clientY, moved: false, trail: [] }
  document.body.classList.add('drag')
})

function release(cancelled) {
  if (!drag) return
  const d = drag
  drag = null
  document.body.classList.remove('drag')
  b.grounded = false
  if (cancelled) return
  if (!d.moved) return kick(d.sx)
  const recent = d.trail.filter((p) => now() - p.t < 100)
  if (recent.length > 1) {
    const a = recent[0]
    const z = recent[recent.length - 1]
    const dt = Math.max(0.016, (z.t - a.t) / 1000)
    b.vx = clamp((z.x - a.x) / dt, -2600, 2600)
    b.vy = clamp((z.y - a.y) / dt, -2600, 2600)
  }
  b.spin = b.vx / R
  play('throw')
}
addEventListener('pointerup', (e) => { if (e.button === 0) release(false) })
addEventListener('pointercancel', () => release(true))
addEventListener('contextmenu', (e) => {
  e.preventDefault()
  if (!over()) return
  menuOpen = true
  pet.menu()
})

// ---- Física ----
function impact(speed) {
  if (speed > 120) b.squashV += Math.min(speed / 170, 9)
}

function physics(dt) {
  b.squashV += (-b.squash * 420 - b.squashV * 17) * dt
  b.squash = clamp(b.squash + b.squashV * dt, -0.25, 0.3)

  if (drag) {
    b.vx = b.vy = 0
    b.x = clamp(mouse.x + drag.dx, R, innerWidth - R)
    b.y = clamp(mouse.y + drag.dy, R, floorY())
    b.angle *= Math.exp(-8 * dt)
    return
  }
  if (roll) {
    roll.t = Math.min(1, roll.t + dt / roll.dur)
    const k = roll.t * roll.t * (3 - 2 * roll.t)
    b.x = roll.from + roll.dist * k
    b.angle = (roll.dist * k) / R
    if (roll.t === 1) { roll = null; b.angle = 0 }
    return
  }
  if (!b.grounded) {
    b.vy += GRAVITY * dt
    b.y += b.vy * dt
    b.angle += b.spin * dt
    if (b.y < R && b.vy < 0) { b.y = R; impact(-b.vy); b.vy *= -BOUNCE }
    if (b.y >= floorY()) {
      b.y = floorY()
      impact(b.vy)
      b.vy *= -BOUNCE
      b.vx *= 0.92
      b.spin = b.vx / R
      if (Math.abs(b.vy) < 90) { b.vy = 0; b.grounded = true }
    }
  } else {
    b.vx *= Math.exp(-1.3 * dt)
    b.angle += (b.vx / R) * dt
    if (Math.abs(b.vx) < 60) {
      // Casi quieto: se endereza solo.
      b.vx *= Math.exp(-5 * dt)
      const upright = Math.round(b.angle / (Math.PI * 2)) * Math.PI * 2
      b.angle += (upright - b.angle) * (1 - Math.exp(-6 * dt))
    }
  }
  b.x += b.vx * dt
  if (b.x < R || b.x > innerWidth - R) {
    b.x = clamp(b.x, R, innerWidth - R)
    b.vx *= -BOUNCE
    b.spin = b.vx / R
  }
}

// ---- Personalidad ----
function behave(t) {
  const calm = b.grounded && !drag && !roll && Math.abs(b.vx) < 5 && !hover
  if (mood === 'asleep') {
    if (t > nextParticle) { nextParticle = t + 1900; particle('zzz', 'z') }
    return
  }
  if (t > nextAct && calm) {
    if (mood === 'happy') {
      nextAct = t + rand(9000, 20000)
      if (Math.random() < 0.6) { hop(rand(330, 480)); particle('note', '♪') } else stroll(1.8)
    } else if (mood === 'bored') {
      nextAct = t + rand(8000, 14000)
      stroll(4)
    } else {
      nextAct = t + rand(9000, 15000)
      yawnUntil = t + 1800
    }
  }
  if (t > nextTalk) {
    nextTalk = t + (mood === 'happy' ? rand(240000, 480000) : rand(90000, 180000))
    say(mood, false)
  }
}

function onStatus(s) {
  if (s.mood !== mood) {
    const before = mood
    mood = s.mood
    nextAct = now() + 2500
    if (mood === 'bored' || mood === 'sleepy') nextTalk = now() + 1500
    else nextTalk = now() + rand(120000, 240000)
    if (mood === 'asleep') { roll && (roll.t = 1); speechUntil = 0 }
    if (mood === 'happy' && before === 'bored' && b.grounded && !drag && !roll) hop(420)
  }
  const hours = Math.floor(s.workSeconds / 3600)
  if (hours > restSaid && mood !== 'asleep') say('rest')
  restSaid = hours
}

function face(t) {
  const dx = mouse.x - b.x
  const dy = mouse.y - b.y
  const d = Math.max(Math.hypot(dx, dy), 1)
  const reach = Math.min(1, d / 120)
  const f = { eyes: 'open', lid: 0, lookX: (dx / d) * reach, lookY: (dy / d) * reach, mouth: 'smile', blush: 0.5, big: false }
  if (drag?.moved) return { ...f, big: true, mouth: 'o' }
  if (t < joyUntil) return { ...f, eyes: 'joy', mouth: 'laugh', blush: 0.75 }
  if (mood === 'asleep') return { ...f, eyes: 'closed', mouth: 'o', blush: 0.45 }
  if (mood === 'sleepy') {
    if (t < yawnUntil) return { ...f, eyes: 'closed', mouth: 'yawn' }
    return { ...f, lid: 0.56 + Math.sin(t / 900) * 0.12, lookY: 0.7, mouth: 'smile', blush: 0.45 }
  }
  if (mood === 'bored') Object.assign(f, { lid: 0.4, lookX: Math.sin(t / 1400), lookY: 0.1, mouth: 'flat', blush: 0.2 })
  else if (hover) f.mouth = 'laugh'
  if (t > nextBlink) {
    f.eyes = 'closed'
    if (t > nextBlink + 130) nextBlink = t + rand(2500, 6000)
  }
  return f
}

function render(t) {
  const breath = mood === 'asleep' ? Math.sin(t / 750) * 0.03 : Math.sin(t / 500) * 0.01
  const s = b.squash + breath + (mood === 'bored' && !drag ? 0.04 : 0)
  const side = canvas.width
  const unit = side / 2 / PAD
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, side, side)
  // Se aplasta apoyado en el suelo.
  ctx.setTransform(unit * (1 + s * 0.8), 0, 0, unit * (1 - s), side / 2, side / 2 + unit * s)
  drawBall(ctx, texture, b.angle)
  drawFace(ctx, face(t), b.angle)

  canvas.style.transform = `translate(${b.x - R * PAD}px, ${b.y - R * PAD}px)`
  const height = clamp((floorY() - b.y) / 500, 0, 1)
  shadow.style.transform = `translate(${b.x - R}px, ${innerHeight - R * 0.2}px) scale(${1 - height * 0.5})`
  shadow.style.opacity = 1 - height * 0.8

  if (t > speechUntil) bubble.classList.remove('show')
  else {
    const w = bubble.offsetWidth
    const h = bubble.offsetHeight
    const x = clamp(b.x - w / 2, 6, innerWidth - w - 6)
    const y = Math.max(6, b.y - R * 1.2 - h - 10)
    bubble.style.transform = `translate(${x}px, ${y}px)`
    bubble.style.setProperty('--tail', `${clamp(b.x - x, 20, w - 20)}px`)
  }
}

let last = now()
let lastDraw = 0
function frame() {
  const t = now()
  const dt = Math.min((t - last) / 1000, 0.033)
  last = t
  physics(dt)
  updateHover()
  behave(t)
  // En reposo dibuja menos para gastar poca CPU.
  const moving = drag || roll || hover || !b.grounded || Math.abs(b.vx) > 1 || Math.abs(b.squashV) > 0.05
  if (moving || t - lastDraw > 50) { lastDraw = t; render(t) }
  requestAnimationFrame(frame)
}

function sendIcon() {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')
  g.setTransform(15.5, 0, 0, 15.5, 16, 16)
  drawBall(g, texture, 0)
  pet.icon(c.toDataURL())
}

pet.init().then(({ config: c, hoursAway }) => {
  setConfig(c)
  resize()
  pet.onConfig(setConfig)
  pet.onStatus(onStatus)
  pet.onKick(() => kick())
  pet.onMenuClosed(() => { menuOpen = false })
  addEventListener('resize', resize)
  sendIcon()
  nextAct = now() + 6000
  nextTalk = now() + 120000
  const h = new Date().getHours()
  const greeting = hoursAway === null ? 'first'
    : hoursAway > 20 ? 'missed'
      : h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 19 ? 'afternoon' : 'night'
  setTimeout(() => say(greeting), 1500)
  frame()
})
