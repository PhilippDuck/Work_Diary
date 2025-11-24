const { app, BrowserWindow, ipcMain } = require('electron');
console.log('Main process started');
const path = require('path');
const fs = require('fs');

const DATA_FILE = 'work-diary-data.json';
let mainWindow; // Store window reference

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    autoHideMenuBar: true,
    titleBarStyle: 'hidden', // Frameless window
    titleBarOverlay: {
      color: '#00000000', // Transparent overlay
      symbolColor: '#94a3b8', // Slate-400 for symbols
      height: 35
    }
  });

  const isDev = process.env.NODE_ENV === 'development';

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    // mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// --- Data Persistence ---

function getDataPath() {
  return path.join(app.getPath('userData'), DATA_FILE);
}

ipcMain.handle('read-data', async () => {
  const filePath = getDataPath();
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading data:', error);
  }
  return { tasks: [] }; // Default data
});

ipcMain.handle('save-data', async (event, data) => {
  const filePath = getDataPath();
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return { success: true };
  } catch (error) {
    console.error('Error saving data:', error);
    return { success: false, error: error.message };
  }
});

// --- Always on Top ---
ipcMain.handle('toggle-always-on-top', async (event, flag) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(flag);
    return flag;
  }
  return false;
});
