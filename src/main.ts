import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import { VaultManager } from './vault';

const HISTORY_PATH = path.join(os.homedir(), '.secure_vault_history.json');

interface AppHistory {
  recent_vaults: string[];
  lang?: 'ru' | 'en';
}

function readHistory(): AppHistory {
  try {
    if (fs.existsSync(HISTORY_PATH)) {
      const rawData = fs.readFileSync(HISTORY_PATH, 'utf8');
      const data = JSON.parse(rawData);
      if (Array.isArray(data)) {
        return { recent_vaults: data };
      }
      return {
        recent_vaults: Array.isArray(data.recent_vaults) ? data.recent_vaults : [],
        lang: data.lang || 'ru'
      };
    }
  } catch {}
  return { recent_vaults: [] };
}

function getRecentVaults(): string[] {
  const hist = readHistory();
  const existing = hist.recent_vaults.filter(p => fs.existsSync(p));
  return existing;
}

const recents = getRecentVaults();
const lastActivePath = recents[0] || path.join(os.homedir(), '.secure_vault_node.db');
const vault = new VaultManager(lastActivePath);
const args = process.argv.slice(app && app.isPackaged ? 1 : 2);

let clipboardTimeout: NodeJS.Timeout | null = null;
let lastCopiedSensitiveText = '';

function addRecentVault(vaultPath: string) {
  try {
    const hist = readHistory();
    let recents = hist.recent_vaults || [];
    recents = recents.filter((p: string) => p !== vaultPath);
    recents.unshift(vaultPath);
    hist.recent_vaults = recents.slice(0, 5);
    fs.writeFileSync(HISTORY_PATH, JSON.stringify(hist, null, 2), 'utf8');
  } catch {}
}

function removeRecentVault(vaultPath: string, deleteFromDisk: boolean) {
  try {
    if (deleteFromDisk && fs.existsSync(vaultPath)) {
      fs.unlinkSync(vaultPath);
    }
  } catch (e) {}

  try {
    const hist = readHistory();
    let recents = hist.recent_vaults || [];
    recents = recents.filter((p: string) => p !== vaultPath);
    hist.recent_vaults = recents;
    fs.writeFileSync(HISTORY_PATH, JSON.stringify(hist, null, 2), 'utf8');
  } catch (e) {}
}

async function runCLI(action: string) {
  console.log(`Режим CLI для действия: ${action}.`);
  process.exit(0);
}

const firstArg = args[0];
if (firstArg && ['init', 'add', 'list', 'get', 'delete'].includes(firstArg)) {
  if (app) {
    app.whenReady().then(() => runCLI(firstArg));
  } else {
    runCLI(firstArg);
  }
} else {
  let mainWindow: BrowserWindow | null = null;

  function createWindow() {
    mainWindow = new BrowserWindow({
      width: 1000,
      height: 700,
      minWidth: 850,
      minHeight: 600,
      backgroundColor: '#191715',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    mainWindow.loadFile(path.join(__dirname, '../src/index.html'));
  }

  app.whenReady().then(() => {
    createWindow();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('will-quit', () => {
    vault.lock();
  });

  // --- IPC ОБРАБОТЧИКИ ---
  ipcMain.handle('vault:exists', () => vault.exists());
  ipcMain.handle('vault:get-current-path', () => vault.getVaultPath());
  ipcMain.handle('vault:get-recents', () => getRecentVaults());

  ipcMain.handle('vault:set-path', (_, chosenPath: string) => {
    vault.setVaultPath(chosenPath);
    if (vault.exists()) {
      addRecentVault(chosenPath);
    }
    return { success: true, path: chosenPath, exists: vault.exists() };
  });

  ipcMain.handle('vault:lock', () => {
    vault.lock();
    return { success: true };
  });

  ipcMain.handle('vault:select-file', async () => {
    if (!mainWindow) return { success: false };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Открыть файл базы данных SecureVault',
      properties: ['openFile'],
      filters: [{ name: 'База данных SecureVault', extensions: ['db'] }]
    });

    if (!result.canceled && result.filePaths.length > 0) {
      const chosenPath = result.filePaths[0];
      vault.setVaultPath(chosenPath);
      if (vault.exists()) {
        addRecentVault(chosenPath);
      }
      return { success: true, path: chosenPath, exists: vault.exists() };
    }
    return { success: false };
  });

  ipcMain.handle('vault:create-file', async () => {
    if (!mainWindow) return { success: false };
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Создать новое защищенное хранилище',
      defaultPath: path.join(os.homedir(), 'new_vault.db'),
      filters: [{ name: 'База данных SecureVault', extensions: ['db'] }]
    });

    if (!result.canceled && result.filePath) {
      const chosenPath = result.filePath;
      vault.setVaultPath(chosenPath);
      return { success: true, path: chosenPath, exists: false };
    }
    return { success: false };
  });

  ipcMain.handle('vault:remove-recent', async (event, targetPath: string) => {
    if (!mainWindow) return { success: false };
    const fileName = targetPath.split(/[\\/]/).pop() || targetPath;
    const choice = await dialog.showMessageBox(mainWindow, {
      type: 'warning',
      buttons: ['Отмена', 'Убрать из списка', 'Удалить файл с диска полностью'],
      defaultId: 0,
      cancelId: 0,
      title: 'Управление хранилищем',
      message: `Вы действительно хотите удалить базу данных "${fileName}"?`,
      detail: `ВНИМАНИЕ: Физическое удаление безвозвратно уничтожит этот файл и все записанные в него пароли!`,
    });

    if (choice.response === 0) return { success: false, canceled: true };
    const deleteFromDisk = choice.response === 2;
    removeRecentVault(targetPath, deleteFromDisk);

    let currentActive = vault.getVaultPath();
    if (currentActive === targetPath) {
      const defaultPath = path.join(os.homedir(), '.secure_vault_node.db');
      vault.setVaultPath(defaultPath);
      currentActive = defaultPath;
    }

    return { success: true, recents: getRecentVaults(), currentPath: currentActive, exists: vault.exists() };
  });

  ipcMain.handle('vault:unlock', (_, masterPassword) => {
    try {
      const isRecovered = vault.unlock(masterPassword);
      addRecentVault(vault.getVaultPath());
      return { success: true, data: vault.data, recovered: isRecovered };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('vault:create', (_, masterPassword) => {
    try {
      vault.createNewVault(masterPassword);
      addRecentVault(vault.getVaultPath());
      return { success: true, data: vault.data, recovered: false };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('vault:add', (_, service, username, password) => {
    try {
      vault.addRecord(service, username, password);
      return { success: true, data: vault.data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('vault:delete', (_, index) => {
    try {
      vault.deleteRecord(index);
      return { success: true, data: vault.data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('clipboard:copy-sensitive', (event, text: string) => {
    clipboard.writeText(text);
    lastCopiedSensitiveText = text;
    if (clipboardTimeout) clearTimeout(clipboardTimeout);
    clipboardTimeout = setTimeout(() => {
      if (clipboard.readText() === lastCopiedSensitiveText) {
        clipboard.clear();
      }
    }, 30000);
    return { success: true };
  });

  ipcMain.handle('vault:get-lang', () => {
    const hist = readHistory();
    return hist.lang || 'ru';
  });

  ipcMain.handle('vault:save-lang', (_, lang: 'ru' | 'en') => {
    try {
      const hist = readHistory();
      hist.lang = lang;
      fs.writeFileSync(HISTORY_PATH, JSON.stringify(hist, null, 2), 'utf8');
      return { success: true };
    } catch {
      return { success: false };
    }
  });
}