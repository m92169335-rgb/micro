const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pc', {
  info: () => ipcRenderer.invoke('info'), network: () => ipcRenderer.invoke('network'), newCode: () => ipcRenderer.invoke('newCode'), nextAddress: () => ipcRenderer.invoke('nextAddress'),
  ui: v => ipcRenderer.send('ui', v), open: k => ipcRenderer.send('open', k), latency: v => ipcRenderer.send('latency', v), quit: () => ipcRenderer.send('quit'),
  onRadio: f => ipcRenderer.on('radio', (_, m) => f(m[0], m[1])),
});
