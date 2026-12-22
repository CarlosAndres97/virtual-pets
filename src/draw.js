// Dibujo del balón y sus expresiones. Todo en unidades de radio = 1.
const INK = '#26313f'

// Balón clásico (icosaedro truncado) proyectado, con un hexágono blanco al frente.
function makeTexture(px) {
  const p = (1 + Math.sqrt(5)) / 2
  const norm = (v) => { const l = Math.hypot(...v); return v.map((n) => n / l) }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const pent = []
  for (const a of [-1, 1]) for (const b of [-p, p]) pent.push([0, a, b], [a, b, 0], [b, 0, a])
  const P = pent.map(norm)
  const H = []
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    if (dot(P[i], P[j]) > 0.4 && dot(P[j], P[k]) > 0.4 && dot(P[i], P[k]) > 0.4) {
      H.push(norm([0, 1, 2].map((n) => P[i][n] + P[j][n] + P[k][n])))
    }
  }
  // Base: el eje z mira al centro de un hexágono; un pentágono queda arriba.
  const z = H[0]
  const near = P.reduce((a, b) => (dot(b, z) > dot(a, z) ? b : a))
  const d = dot(near, z)
  const y = norm(near.map((n, i) => n - z[i] * d))
  const x = cross(y, z)
  const faces = [...P.map((c) => [c, 2.32744, true]), ...H.map((c) => [c, 2.26728, false])]
    .map(([c, dist, dark]) => [dot(c, x) / dist, dot(c, y) / dist, dot(c, z) / dist, dark])

  const cv = document.createElement('canvas')
  cv.width = cv.height = px
  const ctx = cv.getContext('2d')
  const img = ctx.createImageData(px, px)
  const r = px / 2
  for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
    const u = (i + 0.5) / r - 1
    const v = 1 - (j + 0.5) / r
    const rr = u * u + v * v
    if (rr > 1) continue
    const w = Math.sqrt(1 - rr)
    let best = -9, second = -9, dark = false
    for (const f of faces) {
      const s = u * f[0] + v * f[1] + w * f[2]
      if (s > best) { second = best; best = s; dark = f[3] } else if (s > second) second = s
    }
    const seam = Math.min(1, (best - second) / 0.012)
    const a = [38, 49, 63]
    const b = dark ? a : [255, 253, 247]
    const o = (j * px + i) * 4
    for (let c = 0; c < 3; c++) img.data[o + c] = a[c] + (b[c] - a[c]) * seam
    img.data[o + 3] = 255 * Math.min(1, (1 - Math.sqrt(rr)) * r)
  }
  ctx.putImageData(img, 0, 0)
  return cv
}

function drawBall(ctx, texture, angle) {
  ctx.save()
  ctx.rotate(angle)
  ctx.drawImage(texture, -1, -1, 2, 2)
  ctx.restore()
  // La luz no gira con el balón.
  const g = ctx.createRadialGradient(-0.35, -0.45, 0.1, 0, 0, 1)
  g.addColorStop(0, 'rgba(255,255,255,.28)')
  g.addColorStop(0.55, 'rgba(120,140,180,0)')
  g.addColorStop(1, 'rgba(40,55,95,.42)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, 0.985, 0, 7)
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 0.05
  ctx.stroke()
}

// Trazo oscuro con borde claro: se lee también sobre los pentágonos.
function line(ctx, path, width = 0.075) {
  ctx.lineCap = 'round'
  for (const [color, w] of [['#fffdf7', width + 0.09], [INK, width]]) {
    ctx.beginPath()
    path()
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.stroke()
  }
}

// f: { eyes: 'open'|'joy'|'closed', lid: 0..1, lookX, lookY, mouth, blush, big }
function drawFace(ctx, f, angle) {
  ctx.save()
  ctx.rotate(angle)
  ctx.fillStyle = `rgba(255,105,135,${f.blush})`
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(s * 0.62, 0.2, 0.15, 0.1, 0, 0, 7)
    ctx.fill()
  }
  for (const s of [-1, 1]) {
    const x = s * 0.33
    const y = -0.1
    if (f.eyes === 'joy') { line(ctx, () => ctx.arc(x, y + 0.08, 0.17, Math.PI * 1.1, Math.PI * 1.9)); continue }
    if (f.eyes === 'closed') { line(ctx, () => ctx.arc(x, y - 0.04, 0.17, Math.PI * 0.12, Math.PI * 0.88)); continue }
    const rx = f.big ? 0.25 : 0.22
    const ry = f.big ? 0.31 : 0.27
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, 7)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.clip()
    const px = x + f.lookX * 0.08
    const py = y + 0.02 + f.lookY * 0.09
    ctx.fillStyle = INK
    ctx.beginPath()
    ctx.ellipse(px, py, 0.14, 0.17, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(px - 0.05, py - 0.07, 0.05, 0, 7)
    ctx.arc(px + 0.05, py + 0.06, 0.025, 0, 7)
    ctx.fill()
    if (f.lid > 0) {
      const ly = y - ry + f.lid * ry * 2
      ctx.fillStyle = '#e9e2d3'
      ctx.fillRect(x - 0.4, y - 0.5, 0.8, ly - y + 0.5)
      ctx.fillStyle = INK
      ctx.fillRect(x - 0.4, ly - 0.025, 0.8, 0.05)
    }
    ctx.restore()
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, 7)
    ctx.strokeStyle = INK
    ctx.lineWidth = 0.05
    ctx.stroke()
  }
  const open = (ry, rx) => {
    ctx.beginPath()
    ctx.ellipse(0, 0.4, rx, ry, 0, 0, 7)
    ctx.fillStyle = '#8d2f45'
    ctx.fill()
    ctx.strokeStyle = INK
    ctx.lineWidth = 0.05
    ctx.stroke()
  }
  if (f.mouth === 'smile') line(ctx, () => ctx.arc(0, 0.2, 0.2, Math.PI * 0.15, Math.PI * 0.85), 0.065)
  else if (f.mouth === 'flat') line(ctx, () => { ctx.moveTo(-0.13, 0.4); ctx.quadraticCurveTo(0.02, 0.33, 0.15, 0.39) }, 0.065)
  else if (f.mouth === 'o') open(0.09, 0.08)
  else if (f.mouth === 'yawn') open(0.2, 0.16)
  else if (f.mouth === 'laugh') {
    const mouth = new Path2D('M-.24 .26 Q0 .32 .24 .26 C.22 .68 -.22 .68 -.24 .26 Z')
    ctx.save()
    ctx.fillStyle = '#8d2f45'
    ctx.fill(mouth)
    ctx.clip(mouth)
    ctx.fillStyle = '#ff7f96'
    ctx.beginPath()
    ctx.ellipse(0, 0.6, 0.15, 0.12, 0, 0, 7)
    ctx.fill()
    ctx.restore()
    ctx.lineJoin = 'round'
    ctx.strokeStyle = INK
    ctx.lineWidth = 0.055
    ctx.stroke(mouth)
  }
  ctx.restore()
}
