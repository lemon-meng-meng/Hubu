const { contextBridge, ipcRenderer } = require('electron');

// 暴露一个最小化的本地存储适配器给前端：Electron 用 ipc + safeStorage；Web/Android 走 localStorage。
contextBridge.exposeInMainWorld('hubuNative', {
  isNative: () => true,
  platform: () => process.platform,
  kvGet: (k) => ipcRenderer.invoke('hubu:kv-get', k),
  kvSet: (k, v) => ipcRenderer.invoke('hubu:kv-set', k, v),
});

console.error('[hubu] preload executed OK');
