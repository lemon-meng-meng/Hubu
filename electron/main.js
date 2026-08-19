const { app, BrowserWindow, ipcMain, safeStorage, session } = require('electron');
const path = require('path');
const fs = require('fs');

// 部分 Linux 环境（NVIDIA 闭源驱动 + 新版 Mesa、虚拟机、核显组合）
// 会出现 GPU 进程反复崩溃、Electron 直接 SIGTRAP 退出，渲染进程被杀，导致
// 窗口只剩下 BrowserWindow 的 backgroundColor（用户看到一片绿色背景）。
// 这里统一加上若干启动开关，让 Chromium 在 GPU 不可用时回退到软件渲染。
//
// 关键点（多方调参得到）：
//   - disableHardwareAcceleration() / disable-gpu：不再尝试硬件加速
//   - use-angle=swiftshader：用 SwiftShader 作为 GL 后端（Electron 30+ 的稳定写法），
//     已不再使用旧版 use-gl=swiftshader；并保留 use-gl=swiftshader 作老 Electron 兼容
//   - disable-gpu-compositing / disable-gpu-sandbox：减少依赖 GPU 进程的合成
//   - in-process-gpu：把 GPU 线程并进主进程，避免独立 GPU 子进程崩溃导致整机 FATAL
//   - 必须删除 disable-software-rasterizer（它会同时禁掉 SwiftShader，造成无可用光栅）
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-dev-shm-usage');
app.commandLine.appendSwitch('disable-gpu-compositing');
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('in-process-gpu');
app.commandLine.appendSwitch('use-angle', 'swiftshader');
app.commandLine.appendSwitch('use-gl', 'swiftshader');
app.commandLine.appendSwitch('use-vulkan', 'swiftshader');
app.commandLine.appendSwitch('disable-features', 'DefaultThemeColor,Vulkan');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-features', 'TranslateUI');
app.allowRendererProcessReuse = true;

let mainWindow;

// 简单的"基于 userData 目录的 JSON 文件 + safeStorage 加密"持久化
// safeStorage 在 Linux 走 libsecret/keyring；Windows 走 DPAPI；macOS 走 keychain。
// 如设备无后端可用，则降级为明文文件（仍放在用户私有目录）。
function getStorePath() {
  return path.join(app.getPath('userData'), 'hubu-store.json');
}

function loadStore() {
  const p = getStorePath();
  try {
    if (!fs.existsSync(p)) return {};
    const buf = fs.readFileSync(p);
    const text = buf.toString('utf8').trim();
    if (!text) return {};
    // 若 safeStorage 可用，密文以 base64 存放
    if (safeStorage.isEncryptionAvailable()) {
      try {
        const dec = safeStorage.decryptString(Buffer.from(text, 'base64'));
        return JSON.parse(dec);
      } catch (_) {
        // 可能是历史明文，直接解析
        return JSON.parse(text);
      }
    }
    return JSON.parse(text);
  } catch (e) {
    console.warn('[hubu] loadStore fail:', e.message);
    return {};
  }
}

function saveStore(obj) {
  const p = path.join(path.dirname(getStorePath()));
  try {
    if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
  } catch (_) {}
  let payload;
  if (safeStorage.isEncryptionAvailable()) {
    const enc = safeStorage.encryptString(JSON.stringify(obj));
    payload = enc.toString('base64');
  } else {
    payload = JSON.stringify(obj);
  }
  fs.writeFileSync(getStorePath(), payload, 'utf8');
}

const Store = {
  data: null,
  get(k) {
    if (!this.data) this.data = loadStore();
    return this.data[k];
  },
  set(k, v) {
    if (!this.data) this.data = loadStore();
    this.data[k] = v;
    try { saveStore(this.data); } catch (e) { console.warn('[hubu] saveStore fail:', e.message); }
    return true;
  },
};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: '户部',
    backgroundColor: '#0f3d2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      enableWebSQL: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, '..', 'public', 'index.html'));
  // 转发渲染进程 console 到主进程 stdout（便于调试）
  mainWindow.webContents.on('console-message', (_e, level, message, line, sourceId) => {
    console.log(`[renderer][${level}] ${message} (${sourceId}:${line})`);
  });
  mainWindow.webContents.on('render-process-gone', (_e, details) => {
    console.error('[hubu] render-process-gone:', JSON.stringify(details));
  });
  mainWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error(`[hubu] did-fail-load ${code} ${desc} url=${url}`);
  });
  mainWindow.webContents.on('preload-error', (_e, p, err) => {
    console.error('[hubu] preload-error', p, err && err.message);
  });
  mainWindow.webContents.on('did-finish-load', async () => {
    try {
      const probe = await mainWindow.webContents.executeJavaScript(`(()=>{
        return JSON.stringify({
          hasHubuNative: typeof window.hubuNative,
          appHtmlLen: (document.getElementById('app')||{}).innerHTML?.length,
          errors: window.__hubuErrors || []
        });
      })()`);
      console.log('[hubu:probe]', probe);
    } catch (e) {
      console.log('[hubu:probe-fail]', e.message);
    }
  });
  if (process.env.HUBU_DEV) mainWindow.webContents.openDevTools();
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle('hubu:kv-get', (_e, k) => Store.get(k));
ipcMain.handle('hubu:kv-set', (_e, k, v) => Store.set(k, v));
