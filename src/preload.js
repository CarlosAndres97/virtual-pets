const { contextBridge, ipcRenderer } = require('electron')

const on = (channel) => (fn) => ipcRenderer.on(channel, (_e, data) => fn(data))

contextBridge.exposeInMainWorld('pet', {
  init: () => ipcRenderer.invoke('init'),
  interactive: (v) => ipcRenderer.send('interactive', v),
  played: () => ipcRenderer.send('played'),
  menu: () => ipcRenderer.send('menu'),
  icon: (url) => ipcRenderer.send('icon', url),
  onStatus: on('status'),
  onConfig: on('config'),
  onKick: on('kick'),
  onMenuClosed: on('menu-closed')
})
