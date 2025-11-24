const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    readData: () => ipcRenderer.invoke('read-data'),
    saveData: (data) => ipcRenderer.invoke('save-data', data),
    toggleAlwaysOnTop: (flag) => ipcRenderer.invoke('toggle-always-on-top', flag),
});
