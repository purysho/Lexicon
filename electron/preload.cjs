const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('electron', Object.freeze({ isElectron: true, version: '1.0.0' }));
