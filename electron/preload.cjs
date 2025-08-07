const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  dbQuery: (query, params) => ipcRenderer.invoke('db-query', query, params),
  dbRun: (query, params) => ipcRenderer.invoke('db-run', query, params),
  
  // Authentication
  authenticateUser: (username, password) => ipcRenderer.invoke('authenticate-user', username, password),
  createUser: (userData) => ipcRenderer.invoke('create-user', userData),
  
  // Database status
  checkDbStatus: () => ipcRenderer.invoke('check-db-status'),
  
  // Window management
  openKitchenDisplay: () => ipcRenderer.invoke('open-kitchen-display'),
  openWaiterTerminal: () => ipcRenderer.invoke('open-waiter-terminal'),
  
  // Event listeners
  onNewOrder: (callback) => ipcRenderer.on('new-order', callback)
});