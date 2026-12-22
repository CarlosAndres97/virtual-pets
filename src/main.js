const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, powerMonitor, screen } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { computeMood } = require('./mood')

if (!app.requestSingleInstanceLock()) app.exit()

const file = path.join(app.getPath('userData'), 'balon.json')
const state = { affection: 0, lastSeen: 0, size: 48, muted: false }
try {
  Object.assign(state, JSON.parse(fs.readFileSync(file, 'utf8')))
} catch {
  // Primera vez, o archivo dañado: se usan los valores iniciales.
}

let win
let tray
let lastPlay = Date.now()
let forcedSleep = false
let workSeconds = 0

function save() {
  state.lastSeen = Date.now()
  try {
    fs.writeFileSync(file, JSON.stringify(state))
  } catch (err) {
    console.error('No se pudo guardar:', err.message)
  }
}

function send(channel, data) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, data)
}

function tick() {
  const idle = powerMonitor.getSystemIdleTime()
  if (idle < 60) workSeconds++
  else if (idle >= 300) workSeconds = 0 // ya tomó un descanso
  const mood = computeMood({ idle, sincePlay: (Date.now() - lastPlay) / 1000, forcedSleep })
  send('status', { mood, workSeconds })
}

function played() {
  lastPlay = Date.now()
  forcedSleep = false
  state.affection = Math.min(1000, state.affection + 1)
  send('config', state)
  tick()
}

function setOption(key, value) {
  state[key] = value
  save()
  send('config', state)
}

const loginItem = { path: process.execPath, args: app.isPackaged ? [] : [app.getAppPath()] }

function buildMenu() {
  const size = (label, value) => ({
    label, type: 'radio', checked: state.size === value, click: () => setOption('size', value)
  })
  return Menu.buildFromTemplate([
    { label: `Cariño: ${state.affection} ♥`, enabled: false },
    { type: 'separator' },
    { label: 'Jugar', click: () => { win.showInactive(); send('kick') } },
    forcedSleep
      ? { label: 'Despertar', click: played }
      : { label: 'Dormir', click: () => { forcedSleep = true; tick() } },
    { label: 'Tamaño', submenu: [size('Pequeño', 36), size('Mediano', 48), size('Grande', 66)] },
    { label: 'Silenciar frases', type: 'checkbox', checked: state.muted, click: (i) => setOption('muted', i.checked) },
    {
      label: 'Iniciar con Windows',
      type: 'checkbox',
      checked: app.getLoginItemSettings(loginItem).openAtLogin,
      click: (i) => app.setLoginItemSettings({ ...loginItem, openAtLogin: i.checked })
    },
    { label: win.isVisible() ? 'Ocultar' : 'Mostrar', click: () => (win.isVisible() ? win.hide() : win.showInactive()) },
    { type: 'separator' },
    { label: 'Salir', click: () => app.quit() }
  ])
}

function createWindow() {
  win = new BrowserWindow({
    ...screen.getPrimaryDisplay().workArea,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    skipTaskbar: true,
    focusable: false, // no roba el foco mientras trabajas
    alwaysOnTop: true,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false }
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.setIgnoreMouseEvents(true, { forward: true })
  win.loadFile(path.join(__dirname, 'index.html'))
  win.once('ready-to-show', () => win.showInactive())
}

ipcMain.handle('init', () => ({
  config: state,
  hoursAway: state.lastSeen ? (Date.now() - state.lastSeen) / 3600000 : null
}))
ipcMain.on('interactive', (_e, on) => win.setIgnoreMouseEvents(!on, { forward: true }))
ipcMain.on('played', played)
ipcMain.on('menu', () => {
  // El menú necesita foco para cerrarse al hacer clic fuera.
  win.setFocusable(true)
  win.setSkipTaskbar(true)
  win.focus()
  buildMenu().popup({
    window: win,
    callback: () => {
      win.setFocusable(false)
      send('menu-closed')
    }
  })
})
ipcMain.on('icon', (_e, dataUrl) => {
  if (tray) return
  tray = new Tray(nativeImage.createFromDataURL(dataUrl))
  tray.setToolTip('Balín')
  const open = () => tray.popUpContextMenu(buildMenu())
  tray.on('click', open)
  tray.on('right-click', open)
})

app.whenReady().then(() => {
  createWindow()
  setInterval(tick, 1000)
  setInterval(save, 60000)
  const fit = () => win.setBounds(screen.getPrimaryDisplay().workArea)
  for (const ev of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(ev, fit)
})
app.on('before-quit', save)
app.on('window-all-closed', () => app.quit())
