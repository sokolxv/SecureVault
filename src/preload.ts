import { contextBridge, ipcRenderer } from 'electron';

export interface IElectronAPI {
  exists: () => Promise<boolean>;
  getCurrentPath: () => Promise<string>;
  getRecents: () => Promise<string[]>;
  setPath: (path: string) => Promise<{ success: boolean; path: string; exists: boolean }>;
  selectFile: () => Promise<{ success: boolean; path?: string; exists?: boolean }>;
  createFile: () => Promise<{ success: boolean; path?: string; exists?: boolean }>;
  unlock: (password: string) => Promise<{ success: boolean; data?: any[]; error?: string; recovered?: boolean }>;
  create: (password: string) => Promise<{ success: boolean; data?: any[]; error?: string }>;
  addRecord: (service: string, username: string, password_val: string) => Promise<{ success: boolean; data?: any[]; error?: string }>;
  deleteRecord: (index: number) => Promise<{ success: boolean; data?: any[]; error?: string }>;
  copySensitive: (text: string) => Promise<{ success: true }>;
  onClipboardCleared: (callback: () => void) => void;
  removeRecent: (path: string) => Promise<{ success: boolean; recents?: string[]; currentPath?: string; exists?: boolean; canceled?: boolean }>;
  lock: () => Promise<{ success: boolean }>;
  getLang: () => Promise<'ru' | 'en'>;
  saveLang: (lang: 'ru' | 'en') => Promise<{ success: boolean }>;
}

const api: IElectronAPI = {
  exists: () => ipcRenderer.invoke('vault:exists'),
  getCurrentPath: () => ipcRenderer.invoke('vault:get-current-path'),
  getRecents: () => ipcRenderer.invoke('vault:get-recents'),
  setPath: (path: string) => ipcRenderer.invoke('vault:set-path', path),
  selectFile: () => ipcRenderer.invoke('vault:select-file'),
  createFile: () => ipcRenderer.invoke('vault:create-file'),
  unlock: (password: string) => ipcRenderer.invoke('vault:unlock', password),
  create: (password: string) => ipcRenderer.invoke('vault:create', password),
  addRecord: (service: string, username: string, password_val: string) => 
    ipcRenderer.invoke('vault:add', service, username, password_val),
  deleteRecord: (index: number) => ipcRenderer.invoke('vault:delete', index),
  copySensitive: (text: string) => ipcRenderer.invoke('clipboard:copy-sensitive', text),
  onClipboardCleared: (callback: () => void) => {
    ipcRenderer.removeAllListeners('clipboard:cleared-signal');
    ipcRenderer.on('clipboard:cleared-signal', () => callback());
  },
  removeRecent: (path: string) => ipcRenderer.invoke('vault:remove-recent', path),
  lock: () => ipcRenderer.invoke('vault:lock'),
  getLang: () => ipcRenderer.invoke('vault:get-lang'),
  saveLang: (lang) => ipcRenderer.invoke('vault:save-lang', lang)
};

contextBridge.exposeInMainWorld('api', api);