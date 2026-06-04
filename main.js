// JARVIS FIRE - Electron main process (v1.1 - JARVIS-IA merged)
const { app, BrowserWindow, globalShortcut, Tray, Menu, shell, ipcMain, nativeImage } = require('electron');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');

let mainWin = null;
let tray = null;
let isHudVisible = true;

// Ensure single instance
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) { app.quit(); return; }
app.on('second-instance', () => { if (mainWin) { mainWin.show(); mainWin.focus(); }});

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1400, height: 900, minWidth: 1024, minHeight: 700,
    frame: false, transparent: true, backgroundColor: '#00000000',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false,
    },
  });
  mainWin.loadFile('index.html');
  mainWin.on('close', (e) => {
    if (!app.isQuiting) { e.preventDefault(); mainWin.hide(); isHudVisible = false; }
  });
  mainWin.on('show', () => { isHudVisible = true; mainWin.webContents.send('hud:visible', true); });
  mainWin.on('hide', () => { isHudVisible = false; mainWin.webContents.send('hud:visible', false); });
}

function buildTray() {
  try {
    const iconPath = path.join(__dirname, 'assets', 'icon.ico');
    tray = new Tray(iconPath);
  } catch (e) {
    tray = new Tray(nativeImage.createEmpty());
  }
  const menu = Menu.buildFromTemplate([
    { label: 'Mostra JARVIS', click: () => toggleHud(true) },
    { label: 'Nascondi', click: () => toggleHud(false) },
    { type: 'separator' },
    { label: 'Avvio automatico Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      click: (mi) => app.setLoginItemSettings({ openAtLogin: mi.checked, openAsHidden: true }) },
    { type: 'separator' },
    { label: 'Esci', click: () => { app.isQuiting = true; app.quit(); } },
  ]);
  tray.setToolTip('JARVIS FIRE');
  tray.setContextMenu(menu);
  tray.on('click', () => toggleHud());
}

function toggleHud(force) {
  if (!mainWin) return;
  const target = typeof force === 'boolean' ? force : !isHudVisible;
  if (target) { mainWin.show(); mainWin.focus(); } else { mainWin.hide(); }
}

// ----- IPC -----
ipcMain.handle('app:minimize', () => mainWin && mainWin.minimize());
ipcMain.handle('app:close', () => mainWin && mainWin.hide());
ipcMain.handle('app:quit', () => { app.isQuiting = true; app.quit(); });
ipcMain.handle('app:open-external', (_, url) => shell.openExternal(url));
ipcMain.handle('app:open-path', (_, p) => {
  let resolved = p;
  const map = {
    desktop: app.getPath('desktop'),
    documents: app.getPath('documents'),
    downloads: app.getPath('downloads'),
    pictures: app.getPath('pictures'),
    music: app.getPath('music'),
    videos: app.getPath('videos'),
    home: app.getPath('home'),
  };
  if (map[p]) resolved = map[p];
  return shell.openPath(resolved);
});
ipcMain.handle('app:toggle-hud', () => toggleHud());
ipcMain.handle('app:hud-visible', () => isHudVisible);
ipcMain.handle('app:mic-trigger', () => { if (mainWin) { mainWin.show(); mainWin.focus(); mainWin.webContents.send('mic:start'); }});
ipcMain.handle('app:autostart-get', () => app.getLoginItemSettings().openAtLogin);
ipcMain.handle('app:autostart-set', (_, on) => app.setLoginItemSettings({ openAtLogin: !!on, openAsHidden: true }));

// System info (real)
ipcMain.handle('sys:info', () => {
  const total = os.totalmem(); const free = os.freemem();
  const cpus = os.cpus();
  let user = 0, total_t = 0;
  cpus.forEach(c => {
    Object.values(c.times).forEach(t => total_t += t);
    user += c.times.user + c.times.sys;
  });
  return {
    platform: os.platform(), hostname: os.hostname(),
    arch: os.arch(), uptime: os.uptime(),
    cpuModel: cpus[0] && cpus[0].model, cpuCount: cpus.length,
    cpuLoad: user / Math.max(1, total_t),
    ramTotal: total, ramFree: free, ramUsed: total - free,
    ramUsedPct: ((total - free) / total) * 100,
  };
});

// Volume / system actions (Windows shell)
function run(cmd) { return new Promise(res => exec(cmd, () => res())); }
ipcMain.handle('sys:vol-up', () => run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]175)"'));
ipcMain.handle('sys:vol-down', () => run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]174)"'));
ipcMain.handle('sys:vol-mute', () => run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]173)"'));
ipcMain.handle('sys:media-play', () => run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]179)"'));
ipcMain.handle('sys:media-next', () => run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]176)"'));
ipcMain.handle('sys:media-prev', () => run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]177)"'));
ipcMain.handle('sys:lock', () => run('rundll32.exe user32.dll,LockWorkStation'));

app.whenReady().then(() => {
  createWindow();
  buildTray();
  globalShortcut.register('Control+Alt+J', () => toggleHud());
  globalShortcut.register('Control+Shift+Space', () => toggleHud());
  // JARVIS-IA style: Insert key opens mic instantly
  globalShortcut.register('Insert', () => {
    if (!mainWin) return;
    if (!isHudVisible) mainWin.show();
    mainWin.focus();
    mainWin.webContents.send('mic:start');
  });
});

app.on('window-all-closed', () => {});
app.on('will-quit', () => globalShortcut.unregisterAll());
