declare global {
  interface Window {
    api: {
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
      lock: () => Promise<{ success: boolean }>;
      getLang: () => Promise<'ru' | 'en'>;
      saveLang: (lang: 'ru' | 'en') => Promise<{ success: boolean }>;
    }
    QRCode?: any;
  }
}

interface AppState {
  isLocked: boolean;
  vaultExists: boolean;
  currentPath: string;
  recentVaults: string[];
  records: any[];
  searchQuery: string;
  errorMsg: string;
  showAddModal: boolean;
  visiblePasswords: { [key: number]: boolean };
  masterPasswordValue: string;
  genLength: number;
  genNumbers: boolean;
  genSymbols: boolean;
  genUppercase: boolean;
  showGeneratorPanel: boolean;
  lang: 'ru' | 'en';
  showQrModal: boolean;
  qrModalText: string;
  qrModalTitle: string;
}

let state: AppState = {
  isLocked: true,
  vaultExists: false,
  currentPath: '',
  recentVaults: [],
  records: [],
  searchQuery: '',
  errorMsg: '',
  showAddModal: false,
  visiblePasswords: {},
  masterPasswordValue: '',
  genLength: 16,
  genNumbers: true,
  genSymbols: true,
  genUppercase: true,
  showGeneratorPanel: false,
  lang: 'ru',
  showQrModal: false,
  qrModalText: '',
  qrModalTitle: ''
};

let idleTimer: any = null;
let lastInteractionTime = 0; 

const ICONS = {
  shield: `<svg class="w-10 h-10 text-claude-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>`,
  lock: `<svg class="w-12 h-12 text-claude-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>`,
  search: `<svg class="w-5 h-5 text-claude-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>`,
  plus: `<svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>`,
  copy: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>`,
  eye: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>`,
  eyeOff: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 nudge l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>`,
  trash: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-14v4M1 7h22m-13-4h4" /></svg>`,
  logout: `<svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>`,
  key: `<svg class="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 7a2 2 0 012 2m-2-2a2 2 0 00-2 2m2-2V5a2 2 0 10-4 0v2m4 0h3.5a1.5 1.5 0 011.5 1.5v3.5A1.5 1.5 0 0118.5 13H15m0 0H9m6 0a3 3 0 11-6 0m6 0V9a3 3 0 00-6 0v4m0 0H5.5A1.5 1.5 0 014 11.5V8a1.5 1.5 0 011.5-1.5H9" /></svg>`,
  refresh: `<svg class="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3-3m-3 3l-3-3" /></svg>`,
  check: `<svg class="w-4 h-4 text-emerald-500 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>`,
  info: `<svg class="w-4 h-4 text-claude-accent mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
  folder: `<svg class="w-4 h-4 text-claude-accent mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-19.5 0A2.25 2.25 0 003 15.75a2.25 2.25 0 002.25 2.25h13.5A2.25 2.25 0 0021 15.75a2.25 2.25 0 00-2.25-2.25m-15 0h15" /></svg>`,
  trashMini: `<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-14v4M1 7h22m-13-4h4" /></svg>`,
  qr: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5zM21 13.5h-3.375a.375.375 0 00-.375.375V18a3.375 3.375 0 01-3.375 3.375H12M9 13.5h.008v.008H9V13.5zM12 15h.008v.008H12V15zM15 15h.008v.008H15V15zM12 18h.008v.008H12V18zM15 18h.008v.008H15V18z" /></svg>`
};

const TRANSLATIONS: { [lang: string]: { [key: string]: string } } = {
  ru: {
    title_login: 'Вход в Хранилище', title_create: 'Создать Хранилище',
    desc_login: 'Введите Мастер-пароль для расшифровки локальной базы данных.',
    desc_create: 'База данных не найдена. Задайте Мастер-пароль. Потеря пароля приведет к полной утрате данных!',
    placeholder_mp: 'Мастер-пароль', btn_unlock: 'Разблокировать сейф', btn_create: 'Инициализировать Scrypt',
    btn_lock: 'Заблокировать сейф', search_placeholder: 'Поиск по вашим записям...', btn_add: 'Добавить пароль',
    th_service: 'Сервис / Сайт', th_username: 'Логин / Email', th_password: 'Пароль', th_actions: 'Действия',
    empty_vault: 'Сейф пока пуст. Добавьте вашу первую запись.', btn_copy: 'Копировать',
    toast_unlocked: 'Хранилище успешно разблокировано', toast_locked: 'Сейф надежно заперт',
    toast_copied_user: 'Логин успешно скопирован', toast_copied_pw: 'Пароль скопирован (буфер очистится через 30 сек)',
    toast_deleted: 'Запись удалена из базы', toast_saved: 'Пароль зашифрован и сохранен на диск',
    toast_clipboard_cleared: 'Буфер обмена очищен в целях безопасности', modal_title: 'Создать защищенный ключ',
    label_service: 'Сервис или Сайт:', label_username: 'Имя пользователя / Email:', label_password: 'Пароль доступа:',
    btn_generate: 'Сгенерировать надежный', btn_hide_gen: 'Скрыть генератор', strength_empty: 'Пустой пароль',
    gen_len: 'Длина:', gen_symbols: 'символов', gen_numbers: 'Цифры (0-9)', gen_spec: 'Символы (!@#)',
    gen_upper: 'Прописные (A-Z)', btn_regen: 'Перегенерировать ключ', btn_cancel: 'Отмена', btn_save: 'Сохранить',
    confirm_delete: 'Вы уверены, что хотите стереть ключ для', toast_empty_fields: 'Заполните все пустые поля',
    toast_invalid_pw: 'Неверный мастер-пароль.', btn_lang: 'EN', title_files: 'Файлы Хранилищ',
    btn_open: '📁 Открыть файл .db', btn_create_new: '✨ Создать сейф', recents_title: 'НЕДАВНИЕ СЕЙФЫ:',
    recents_empty: 'Список пуст', active_badge: 'Активен'
  },
  en: {
    title_login: 'Unlock Vault', title_create: 'Create Vault',
    desc_login: 'Enter Master password to decrypt your local database.',
    desc_create: 'Database not found. Set Master password. Losing it will result in complete data loss!',
    placeholder_mp: 'Master Password', btn_unlock: 'Unlock Vault', btn_create: 'Initialize Scrypt',
    btn_lock: 'Lock Vault', search_placeholder: 'Search your credentials...', btn_add: 'Add Password',
    th_service: 'Service / Site', th_username: 'Username / Email', th_password: 'Password', th_actions: 'Actions',
    empty_vault: 'Vault is empty. Add your first credential.', btn_copy: 'Copy',
    toast_unlocked: 'Vault successfully unlocked', toast_locked: 'Vault securely locked',
    toast_copied_user: 'Username successfully copied', toast_copied_pw: 'Password copied (clipboard clears in 30 sec)',
    toast_deleted: 'Record deleted from database', toast_saved: 'Password encrypted and saved to disk',
    toast_clipboard_cleared: 'Clipboard cleared for security', modal_title: 'Create Secure Key',
    label_service: 'Service or Site:', label_username: 'Username / Email:', label_password: 'Access Password:',
    btn_generate: 'Generate strong', btn_hide_gen: 'Hide generator', strength_empty: 'Empty password',
    gen_len: 'Length:', gen_symbols: 'characters', gen_numbers: 'Numbers (0-9)', gen_spec: 'Symbols (!@#)',
    gen_upper: 'Uppercase (A-Z)', btn_regen: 'Regenerate key', btn_cancel: 'Cancel', btn_save: 'Save',
    confirm_delete: 'Are you sure you want to delete the key for', toast_empty_fields: 'Fill in all empty fields',
    toast_invalid_pw: 'Incorrect master password.', btn_lang: 'RU', title_files: 'Vault Files',
    btn_open: '📁 Open .db File', btn_create_new: '✨ Create Vault', recents_title: 'RECENT VAULTS:',
    recents_empty: 'List is empty', active_badge: 'Active'
  }
};

function t(key: string): string {
  const dict = TRANSLATIONS[state.lang] || TRANSLATIONS['ru'];
  return dict[key] || key;
}

function evaluatePasswordStrength(password: string): { score: number; label: string; color: string } {
  if (!password) return { score: 0, label: t('strength_empty'), color: 'bg-claude-border' };
  
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 14) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) {
    return { score, label: 'Weak', color: 'bg-red-500/80' };
  } else if (score <= 4) {
    return { score, label: 'Medium', color: 'bg-amber-500/80' };
  } else {
    return { score, label: 'Strong', color: 'bg-emerald-600/80' };
  }
}

function generateSecurePassword(length: number, num: boolean, sym: boolean, upper: boolean): string {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';

  let pool = lowercase;
  if (upper) pool += uppercase;
  if (num) pool += numbers;
  if (sym) pool += symbols;

  let password = '';
  const randomValues = new Uint32Array(length);
  window.crypto.getRandomValues(randomValues);

  for (let i = 0; i < length; i++) {
    password += pool[randomValues[i] % pool.length];
  }
  return password;
}

async function init() {
  state.lang = await window.api.getLang(); 
  state.currentPath = await window.api.getCurrentPath();
  state.recentVaults = await window.api.getRecents();
  state.vaultExists = await window.api.exists();
  
  window.api.onClipboardCleared(() => {
    showToast(t('toast_clipboard_cleared'), 'info');
  });

  render();
}

function updateState(updates: Partial<AppState>) {
  state = { ...state, ...updates };
  render();
}

function render() {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  if (state.isLocked) {
    appEl.innerHTML = renderAuthScreen();
    bindAuthEvents();
  } else {
    appEl.innerHTML = renderMainScreen();
    bindMainEvents();
  }
}

function renderAuthScreen(): string {
  const title = state.vaultExists ? t('title_login') : t('title_create');
  const desc = state.vaultExists ? t('desc_login') : t('desc_create');
  
  const recentItems = state.recentVaults.map(p => {
    const isCurrent = p === state.currentPath;
    const fileName = p.split(/[\\/]/).pop() || p;
    return `
      <div data-path="${escapeHtml(p)}" class="flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${isCurrent ? 'bg-claude-accent/15 border border-claude-accent/30' : 'bg-claude-bg hover:bg-claude-panelLight border border-claude-border/50'}">
        <div class="flex items-center min-w-0 flex-1">
          ${ICONS.folder}
          <div class="truncate text-left">
            <p class="text-xs font-semibold text-claude-text truncate">${escapeHtml(fileName)}</p>
            <p class="text-[9px] text-claude-muted truncate max-w-[200px]">${escapeHtml(p)}</p>
          </div>
        </div>
        
        <div class="flex items-center space-x-1.5 ml-2">
          ${isCurrent ? `<span class="text-[9px] bg-claude-accent text-claude-bg px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider scale-90">${t('active_badge')}</span>` : ''}
          <button data-remove-vault="${escapeHtml(p)}" class="p-1.5 text-claude-muted hover:text-red-400 hover:bg-claude-bg rounded-lg transition-colors" title="Remove">
            ${ICONS.trashMini}
          </button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <!-- Кнопка переключения языка -->
    <div class="absolute top-6 right-6">
      <button id="lang-toggle-btn" class="px-3.5 py-1.5 bg-claude-panel hover:bg-claude-panelLight text-claude-text text-xs font-bold rounded-xl border border-claude-border transition-all">
        ${t('btn_lang')}
      </button>
    </div>

    <div class="flex flex-col items-center justify-center min-h-screen px-4 bg-claude-bg">
      <div class="w-full max-w-lg p-8 bg-claude-panel rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.5)] border border-claude-border flex flex-col md:flex-row gap-6">
        
        <!-- Левая колонка: авторизация -->
        <div class="flex-1 space-y-4">
          <div class="flex justify-center md:justify-start">
            <div class="p-3.5 bg-claude-accent/10 rounded-2xl border border-claude-accent/20">
              ${ICONS.lock}
            </div>
          </div>
          <h2 class="text-xl font-bold text-claude-text tracking-tight font-claude-serif">${title}</h2>
          <p class="text-xs text-claude-muted leading-relaxed">${desc}</p>
          
          ${state.errorMsg ? `<div id="error-box" class="p-3 text-xs text-red-300 bg-red-950/20 border border-red-900/30 rounded-xl text-center font-medium transition-opacity duration-200">${state.errorMsg}</div>` : ''}
          
          <div class="space-y-3">
            <input type="password" id="master-password" placeholder="${t('placeholder_mp')}" value="${escapeHtml(state.masterPasswordValue)}" 
              class="w-full px-4 py-3 bg-claude-bg border border-claude-border rounded-xl text-claude-text placeholder-claude-muted/50 focus:outline-none focus:border-claude-accent focus:ring-1 focus:ring-claude-accent transition-all font-medium text-sm">
            <button id="auth-btn" class="w-full py-3 bg-claude-accent hover:bg-claude-accentHover text-claude-bg font-bold rounded-xl active:scale-[0.98] transition-all text-sm">
              ${state.vaultExists ? t('btn_unlock') : t('btn_create')}
            </button>
          </div>

          <div class="pt-4 border-t border-claude-border/50 text-center md:text-left">
            <p class="text-[9px] text-claude-muted tracking-widest uppercase font-semibold">Created by</p>
            <p class="text-xs text-claude-text/80 mt-1">
              <span class="text-claude-text font-bold">0xRyoto</span> & <span class="text-claude-accent font-bold">Google AI</span>
            </p>
          </div>
        </div>

        <div class="w-full md:w-56 flex flex-col border-t md:border-t-0 md:border-l border-claude-border/60 pt-4 md:pt-0 md:pl-6 space-y-4">
          <h4 class="text-xs font-bold text-claude-text uppercase tracking-wider text-left">${t('title_files')}</h4>
          
          <div class="space-y-2">
            <button id="select-db-btn" class="w-full py-2.5 bg-claude-bg hover:bg-claude-panelLight text-claude-text border border-claude-border rounded-xl text-xs font-semibold transition-all text-left px-3 flex items-center">
              ${t('btn_open')}
            </button>
            <button id="create-db-btn" class="w-full py-2.5 bg-claude-bg hover:bg-claude-panelLight text-claude-accent border border-claude-border rounded-xl text-xs font-semibold transition-all text-left px-3 flex items-center">
              ${t('btn_create_new')}
            </button>
          </div>

          <div class="flex-1 space-y-2 max-h-[160px] overflow-auto pr-1">
            <p class="text-[10px] text-claude-muted font-bold tracking-wider text-left">${t('recents_title')}</p>
            ${recentItems || `<p class="text-[10px] text-claude-muted italic text-left">${t('recents_empty')}</p>`}
          </div>
        </div>

      </div>
    </div>
  `;
}

function renderMainScreen(): string {
  const filtered = state.records.filter(r => 
    r.service.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
    r.username.toLowerCase().includes(state.searchQuery.toLowerCase())
  );

  const activeFileName = state.currentPath.split(/[\\/]/).pop() || state.currentPath;

  return `
    <div class="flex flex-col h-screen bg-claude-bg">
      <header class="flex items-center justify-between px-6 py-4 bg-claude-panel border-b border-claude-border shadow-md">
        <div class="flex items-center space-x-3">
          <div class="p-2 bg-claude-accent/10 rounded-xl border border-claude-accent/20">
            ${ICONS.shield}
          </div>
          <div>
            <h1 class="text-sm font-bold text-claude-text tracking-wide font-claude-serif">SecureVault Desktop</h1>
            <div class="flex items-center space-x-1.5 mt-0.5">
              <span class="relative flex h-2 w-2">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span class="text-[10px] text-claude-muted font-medium">Активный сейф: <span class="text-claude-accent font-mono">${escapeHtml(activeFileName)}</span></span>
            </div>
          </div>
        </div>
        
        <div class="flex items-center space-x-3">
          <button id="lang-toggle-btn" class="px-3.5 py-1.5 bg-claude-bg hover:bg-claude-panelLight text-claude-text text-xs font-bold rounded-xl border border-claude-border transition-all">
            ${t('btn_lang')}
          </button>

          <button id="lock-btn" class="flex items-center px-4 py-2 text-xs bg-claude-bg hover:bg-claude-panelLight text-claude-text font-medium rounded-xl border border-claude-border transition-all">
            ${ICONS.logout} ${t('btn_lock')}
          </button>
        </div>
      </header>

      <div class="flex flex-col md:flex-row md:items-center justify-between p-6 gap-4">
        <div class="relative flex-1 max-w-md">
          <span class="absolute left-3.5 top-3.5">
            ${ICONS.search}
          </span>
          <input type="text" id="search-bar" value="${state.searchQuery}" placeholder="${t('search_placeholder')}" 
            class="w-full pl-11 pr-4 py-3 bg-claude-panel border border-claude-border rounded-xl text-claude-text placeholder-claude-muted/40 focus:outline-none focus:border-claude-accent focus:ring-1 focus:ring-claude-accent transition-all">
        </div>
        
        <button id="add-modal-btn" class="px-5 py-3 bg-claude-accent hover:bg-claude-accentHover text-claude-bg font-semibold rounded-xl flex items-center transition-all active:scale-[0.98]">
          ${ICONS.plus} ${t('btn_add')}
        </button>
      </div>

      <div class="flex-1 overflow-auto px-6 pb-6">
        <div class="w-full bg-claude-panel rounded-2xl border border-claude-border shadow-xl overflow-hidden">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b border-claude-border bg-claude-bg/30 text-claude-muted text-xs uppercase tracking-wider">
                <th class="px-6 py-4.5 font-semibold">${t('th_service')}</th>
                <th class="px-6 py-4.5 font-semibold">${t('th_username')}</th>
                <th class="px-6 py-4.5 font-semibold">${t('th_password')}</th>
                <th class="px-6 py-4.5 font-semibold text-right">${t('th_actions')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-claude-border text-sm text-claude-text">
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="4" class="px-6 py-16 text-center text-claude-muted font-medium">${t('empty_vault')}</td>
                </tr>
              ` : filtered.map((rec, idx) => {
                const isVisible = !!state.visiblePasswords[idx];
                const displayedPassword = isVisible ? rec.password_val : '••••••••••••';
                return `
                  <tr class="hover:bg-claude-panelLight/40 transition-colors">
                    <td class="px-6 py-4.5 font-semibold text-white">${escapeHtml(rec.service)}</td>
                    <td class="px-6 py-4.5">
                      <div class="flex items-center gap-2">
                        <span class="font-medium text-claude-text/90">${escapeHtml(rec.username)}</span>
                        <button data-copy-user="${idx}" class="text-claude-muted hover:text-claude-accent p-1 hover:bg-claude-bg rounded transition-colors" title="Copy Login">
                          ${ICONS.copy}
                        </button>
                      </div>
                    </td>
                    <td class="px-6 py-4.5">
                      <span class="font-mono text-claude-text/80 tracking-wider">${escapeHtml(displayedPassword)}</span>
                    </td>
                    <td class="px-6 py-4.5 text-right font-sans">
                      <div class="flex items-center justify-end space-x-1.5">
                        <button data-toggle-pw="${idx}" class="p-2 bg-claude-bg hover:bg-claude-panelLight text-claude-muted hover:text-claude-text rounded-xl transition-all" title="Show/Hide">
                          ${isVisible ? ICONS.eyeOff : ICONS.eye}
                        </button>
                        <button data-qr="${idx}" class="p-2 bg-claude-bg hover:bg-claude-panelLight text-claude-muted hover:text-claude-text rounded-xl transition-all" title="QR">
                          ${ICONS.qr}
                        </button>
                        <button data-copy-pw="${idx}" class="px-3 py-2 bg-claude-accent/10 hover:bg-claude-accent/20 text-claude-accent rounded-xl border border-claude-accent/20 transition-all font-semibold text-xs flex items-center gap-1 font-sans font-medium">
                          ${ICONS.copy} ${t('btn_copy')}
                        </button>
                        <button data-delete="${idx}" class="p-2 bg-red-950/20 hover:bg-red-900/30 text-red-400 rounded-xl border border-red-500/20 transition-all" title="Delete">${ICONS.trash}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <footer class="px-6 py-4 bg-claude-panel border-t border-claude-border flex justify-between items-center text-xs text-claude-muted font-medium font-sans">
        <div class="flex items-center">
          <span class="mr-1.5 text-emerald-600">✔</span> Локальный сейф защищен (AES-256-GCM)
        </div>
        <div class="tracking-wide">
          Developed by <span class="text-claude-text font-bold">0xRyoto</span> & <span class="text-claude-accent font-bold">Google AI</span>
        </div>
      </footer>

      ${state.showAddModal ? renderAddModal() : ''}
      ${state.showQrModal ? renderQrModal() : ''}
    </div>
  `;
}

function renderAddModal(): string {
  return `
    <div class="fixed inset-0 bg-claude-bg/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div class="w-full max-w-lg p-6 bg-claude-panel rounded-2xl border border-claude-border shadow-2xl overflow-hidden max-h-[90vh] flex flex-col font-sans">
        <h3 class="text-xl font-bold text-claude-text font-claude-serif mb-4">${t('modal_title')}</h3>
        
        <div class="space-y-4 overflow-auto flex-1 pr-1">
          <div>
            <label class="block text-xs font-semibold text-claude-muted mb-1.5">${t('label_service')}</label>
            <input type="text" id="new-service" placeholder="github.com" class="w-full px-3 py-2.5 bg-claude-bg border border-claude-border rounded-xl text-claude-text focus:outline-none focus:border-claude-accent transition-all text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold text-claude-muted mb-1.5">${t('label_username')}</label>
            <input type="text" id="new-username" placeholder="user@domain.com" class="w-full px-3 py-2.5 bg-claude-bg border border-claude-border rounded-xl text-claude-text focus:outline-none focus:border-claude-accent transition-all text-sm">
          </div>
          
          <div>
            <div class="flex justify-between items-center mb-1.5">
              <label class="block text-xs font-semibold text-claude-muted">${t('label_password')}</label>
              <button id="toggle-gen-panel-btn" class="text-xs text-claude-accent hover:text-claude-text font-medium flex items-center gap-1 transition-all">
                ${ICONS.key} ${state.showGeneratorPanel ? t('btn_hide_gen') : t('btn_generate')}
              </button>
            </div>
            
            <input type="password" id="new-password" placeholder="••••••••••••" class="w-full px-3 py-2.5 bg-claude-bg border border-claude-border rounded-xl text-claude-text focus:outline-none focus:border-claude-accent transition-all text-sm font-mono">
            
            <div class="mt-2.5 space-y-1">
              <div class="h-1.5 w-full bg-claude-bg rounded-full overflow-hidden flex">
                <div id="strength-bar" class="h-full w-0 transition-all duration-300"></div>
              </div>
              <div class="flex justify-between items-center">
                <span id="strength-label" class="text-[10px] text-claude-muted font-bold uppercase tracking-wider font-sans">${t('strength_empty')}</span>
              </div>
            </div>
          </div>

          ${state.showGeneratorPanel ? `
            <div class="p-4 bg-claude-bg/60 rounded-xl border border-claude-border/80 space-y-4">
              <div class="flex justify-between items-center">
                <span class="text-xs font-bold text-claude-text">${t('gen_len')} <span id="gen-len-val" class="text-claude-accent text-sm font-bold">${state.genLength}</span> ${t('gen_symbols')}</span>
                <input type="range" id="gen-length" min="8" max="64" value="${state.genLength}" class="w-1/2 accent-claude-accent">
              </div>
              
              <div class="grid grid-cols-3 gap-2">
                <label class="flex items-center text-xs text-claude-muted select-none cursor-pointer">
                  <input type="checkbox" id="gen-numbers" ${state.genNumbers ? 'checked' : ''} class="mr-2 rounded accent-claude-accent"> ${t('gen_numbers')}
                </label>
                <label class="flex items-center text-xs text-claude-muted select-none cursor-pointer">
                  <input type="checkbox" id="gen-symbols" ${state.genSymbols ? 'checked' : ''} class="mr-2 rounded accent-claude-accent"> ${t('gen_spec')}
                </label>
                <label class="flex items-center text-xs text-claude-muted select-none cursor-pointer">
                  <input type="checkbox" id="gen-upper" ${state.genUppercase ? 'checked' : ''} class="mr-2 rounded accent-claude-accent"> ${t('gen_upper')}
                </label>
              </div>
              
              <button id="trigger-gen-btn" class="w-full py-2 bg-claude-panel hover:bg-claude-panelLight text-claude-text text-xs font-semibold rounded-lg border border-claude-border transition-all flex items-center justify-center font-sans">
                ${ICONS.refresh} ${t('btn_regen')}
              </button>
            </div>
          ` : ''}
        </div>
        
        <div class="flex justify-end gap-3 mt-6 pt-4 border-t border-claude-border/60">
          <button id="cancel-add-btn" class="px-4 py-2.5 bg-claude-bg hover:bg-claude-panelLight text-claude-text text-sm font-semibold rounded-xl transition-all font-sans">${t('btn_cancel')}</button>
          <button id="save-add-btn" class="px-4 py-2.5 bg-claude-accent hover:bg-claude-accentHover text-claude-bg text-sm font-bold rounded-xl transition-all font-sans">${t('btn_save')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderQrModal(): string {
  return `
    <div class="fixed inset-0 bg-claude-bg/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div class="w-full max-w-xs p-6 bg-claude-panel rounded-2xl border border-claude-border shadow-2xl flex flex-col items-center font-sans">
        <h3 class="text-sm font-bold text-claude-text font-claude-serif mb-4 text-center">${escapeHtml(state.qrModalTitle)}</h3>
        <div class="p-3 bg-[#f1e7d0] rounded-xl border border-claude-border mb-4 flex justify-center items-center">
          <canvas id="qr-canvas"></canvas>
        </div>
        <p class="text-[10px] text-claude-muted text-center leading-relaxed mb-4">
          Отсканируйте этот QR-код камерой вашего телефона для мгновенного и безопасного переноса пароля без использования серверов [1].
        </p>
        <button id="close-qr-btn" class="w-full py-2.5 bg-claude-bg hover:bg-claude-panelLight text-claude-text text-sm font-semibold rounded-xl transition-all">Закрыть</button>
      </div>
    </div>
  `;
}

function bindAuthEvents() {
  const inputEl = document.getElementById('master-password') as HTMLInputElement;
  const btn = document.getElementById('auth-btn');

  if (inputEl) {
    inputEl.focus();
    const len = inputEl.value.length;
    inputEl.setSelectionRange(len, len);

    inputEl.addEventListener('input', (e) => {
      state.masterPasswordValue = (e.target as HTMLInputElement).value;
      const errorBox = document.getElementById('error-box');
      if (errorBox) {
        errorBox.classList.add('hidden');
        state.errorMsg = '';
      }
    });
  }

  document.getElementById('lang-toggle-btn')?.addEventListener('click', async () => {
    const nextLang = state.lang === 'ru' ? 'en' : 'ru';
    updateState({ lang: nextLang });
    await window.api.saveLang(nextLang);
  });

  document.getElementById('select-db-btn')?.addEventListener('click', async () => {
    const res = await window.api.selectFile();
    if (res.success && res.path) {
      updateState({ currentPath: res.path, vaultExists: !!res.exists, errorMsg: '', masterPasswordValue: '' });
      showToast(state.lang === 'ru' ? 'Хранилище выбрано: ' + res.path.split(/[\\/]/).pop() : 'Vault selected: ' + res.path.split(/[\\/]/).pop());
    }
  });

  document.getElementById('create-db-btn')?.addEventListener('click', async () => {
    const res = await window.api.createFile();
    if (res.success && res.path) {
      updateState({ currentPath: res.path, vaultExists: false, errorMsg: '', masterPasswordValue: '' });
      showToast(state.lang === 'ru' ? 'Создайте пароль для нового хранилища' : 'Create master password for new vault');
    }
  });

  document.querySelectorAll('[data-path]').forEach(item => {
    item.addEventListener('click', async (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-remove-vault]')) {
        return;
      }
      const selectedPath = (e.currentTarget as HTMLElement).getAttribute('data-path') || '';
      const res = await window.api.setPath(selectedPath);
      updateState({ currentPath: res.path, vaultExists: res.exists, errorMsg: '', masterPasswordValue: '' });
      showToast(state.lang === 'ru' ? 'Загружено хранилище: ' + res.path.split(/[\\/]/).pop() : 'Loaded vault: ' + res.path.split(/[\\/]/).pop());
    });
  });

  document.querySelectorAll('[data-remove-vault]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const targetPath = (e.currentTarget as HTMLElement).getAttribute('data-remove-vault') || '';
      const res = await window.api.removeRecent(targetPath);
      if (res.success) {
        updateState({
          recentVaults: res.recents || [],
          currentPath: res.currentPath || state.currentPath,
          vaultExists: !!res.exists,
          errorMsg: '',
          masterPasswordValue: ''
        });
        showToast(state.lang === 'ru' ? 'Хранилище успешно удалено' : 'Vault successfully deleted');
      } else if (res.canceled) {
        // Отменено
      } else {
        showToast(state.lang === 'ru' ? 'Ошибка при удалении хранилища' : 'Error deleting vault', 'error');
      }
    });
  });

  const handleAuth = async () => {
    const password = inputEl.value;
    if (!password) {
      updateState({ errorMsg: t('toast_empty_fields') });
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.textContent = t('btn_unlock') + '...';
    }

    updateState({ errorMsg: '' });
    
    let res;
    if (state.vaultExists) {
      res = await window.api.unlock(password);
    } else {
      res = await window.api.create(password);
    }

    if (res.success) {
      const recovered = !!res.recovered;
      updateState({ isLocked: false, records: res.data || [], errorMsg: '', masterPasswordValue: '' });
      const recents = await window.api.getRecents();
      updateState({ recentVaults: recents });

      if (recovered) {
        showToast(t('toast_unlocked') + ' (Backup Restored)', 'info');
      } else {
        showToast(t('toast_unlocked'));
      }
    } else {
      if (btn) {
        btn.disabled = false;
        btn.textContent = state.vaultExists ? t('btn_unlock') : t('btn_create');
      }
      updateState({ errorMsg: res.error || t('toast_invalid_pw') });
    }
  };

  btn?.addEventListener('click', handleAuth);
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAuth();
  });
}

function bindMainEvents() {
  document.getElementById('lock-btn')?.addEventListener('click', async () => {
    await window.api.lock();
    updateState({ isLocked: true, visiblePasswords: {}, searchQuery: '', masterPasswordValue: '' });
    showToast(t('toast_locked'));
  });

  document.getElementById('lang-toggle-btn')?.addEventListener('click', async () => {
    const nextLang = state.lang === 'ru' ? 'en' : 'ru';
    updateState({ lang: nextLang });
    await window.api.saveLang(nextLang);
    showToast(nextLang === 'ru' ? 'Язык изменен на Русский' : 'Language changed to English', 'info');
  });

  const searchEl = document.getElementById('search-bar') as HTMLInputElement;
  searchEl?.addEventListener('input', (e) => {
    const query = (e.target as HTMLInputElement).value.toLowerCase();
    state.searchQuery = query; 

    const rows = document.querySelectorAll('tbody tr');
    rows.forEach(row => {
      const serviceCell = row.querySelector('td:first-child');
      const usernameCell = row.querySelector('td:nth-child(2) span');

      if (serviceCell && usernameCell) {
        const sText = serviceCell.textContent?.toLowerCase() || '';
        const uText = usernameCell.textContent?.toLowerCase() || '';

        if (sText.includes(query) || uText.includes(query)) {
          (row as HTMLElement).style.display = ''; 
        } else {
          (row as HTMLElement).style.display = 'none'; 
        }
      }
    });
  });

  if (searchEl) {
    searchEl.focus();
    searchEl.setSelectionRange(searchEl.value.length, searchEl.value.length);
  }

  document.getElementById('close-qr-btn')?.addEventListener('click', () => {
    updateState({ showQrModal: false });
  });

  document.getElementById('add-modal-btn')?.addEventListener('click', () => {
    updateState({ showAddModal: true, showGeneratorPanel: false });
  });

  document.getElementById('cancel-add-btn')?.addEventListener('click', () => {
    updateState({ showAddModal: false });
  });

  if (state.showAddModal) {
    const pwInput = document.getElementById('new-password') as HTMLInputElement;
    const strengthBar = document.getElementById('strength-bar');
    const strengthLabel = document.getElementById('strength-label');

    const updateStrength = () => {
      const val = pwInput.value;
      const metrics = evaluatePasswordStrength(val);
      if (strengthBar && strengthLabel) {
        strengthBar.className = `h-full ${metrics.color} transition-all duration-300`;
        const pctMap = [0, 20, 40, 60, 80, 100];
        strengthBar.style.width = `${pctMap[metrics.score]}%`;
        strengthLabel.textContent = metrics.label;
        strengthLabel.className = `text-[10px] ${val ? 'text-claude-text' : 'text-claude-muted'} font-bold uppercase tracking-wider font-sans`;
      }
    };

    pwInput?.addEventListener('input', updateStrength);

    document.getElementById('toggle-gen-panel-btn')?.addEventListener('click', () => {
      updateState({ showGeneratorPanel: !state.showGeneratorPanel });
    });

    const lenRange = document.getElementById('gen-length') as HTMLInputElement;
    lenRange?.addEventListener('input', (e) => {
      const newLen = parseInt((e.target as HTMLInputElement).value, 10);
      const lenLabel = document.getElementById('gen-len-val');
      if (lenLabel) lenLabel.textContent = newLen.toString();
      state.genLength = newLen;
    });

    const performGeneration = () => {
      const len = state.genLength;
      const useNum = (document.getElementById('gen-numbers') as HTMLInputElement)?.checked ?? true;
      const useSym = (document.getElementById('gen-symbols') as HTMLInputElement)?.checked ?? true;
      const useUp = (document.getElementById('gen-upper') as HTMLInputElement)?.checked ?? true;

      state.genNumbers = useNum;
      state.genSymbols = useSym;
      state.genUppercase = useUp;

      const generated = generateSecurePassword(len, useNum, useSym, useUp);
      if (pwInput) {
        pwInput.value = generated;
        updateStrength();
      }
    };

    document.getElementById('trigger-gen-btn')?.addEventListener('click', performGeneration);
    if (state.showGeneratorPanel && pwInput && !pwInput.value) {
      performGeneration();
    }

    document.getElementById('save-add-btn')?.addEventListener('click', async () => {
      const srv = (document.getElementById('new-service') as HTMLInputElement)?.value.trim();
      const usr = (document.getElementById('new-username') as HTMLInputElement)?.value.trim();
      const psw = pwInput?.value;

      if (!srv || !usr || !psw) {
        showToast(t('toast_empty_fields'), 'error');
        return;
      }

      const res = await window.api.addRecord(srv, usr, psw);
      if (res.success) {
        updateState({ showAddModal: false, records: res.data || [] });
        showToast(t('toast_saved'));
      } else {
        showToast(t('toast_invalid_pw') + ': ' + res.error, 'error');
      }
    });
  }

  // Действия в таблице
  document.querySelectorAll('[data-copy-user]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt((e.currentTarget as HTMLElement).getAttribute('data-copy-user') || '', 10);
      const rec = state.records[idx];
      navigator.clipboard.writeText(rec.username);
      showToast(t('toast_copied_user'));
    });
  });

  document.querySelectorAll('[data-copy-pw]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const idx = parseInt((e.currentTarget as HTMLElement).getAttribute('data-copy-pw') || '', 10);
      const rec = state.records[idx];
      await window.api.copySensitive(rec.password_val);
      showToast(t('toast_copied_pw'));
    });
  });

  document.querySelectorAll('[data-toggle-pw]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt((e.currentTarget as HTMLElement).getAttribute('data-toggle-pw') || '', 10);
      const visible = { ...state.visiblePasswords };
      visible[idx] = !visible[idx];
      updateState({ visiblePasswords: visible });
    });
  });

  // --- КЛИК ПО ИКОНКЕ QR-КОДА ---
  document.querySelectorAll('[data-qr]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt((e.currentTarget as HTMLElement).getAttribute('data-qr') || '', 10);
      const rec = state.records[idx];
      
      updateState({
        showQrModal: true,
        qrModalText: rec.password_val,
        qrModalTitle: `${t('th_password')} ${rec.service}`
      });

      const canvas = document.getElementById('qr-canvas') as HTMLCanvasElement;
      if (canvas && window.QRCode) {
        window.QRCode.toCanvas(canvas, rec.password_val, {
          width: 180,
          margin: 2,
          color: {
            dark: '#191715', 
            light: '#f1e7d0' 
          }
        }, (err: any) => {
          if (err) console.error('Ошибка рендеринга QR:', err);
        });
      }
    });
  });

  document.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const idx = parseInt((e.currentTarget as HTMLElement).getAttribute('data-delete') || '', 10);
      const rec = state.records[idx];
      if (confirm(`${t('confirm_delete')} "${rec.service}"?`)) {
        const res = await window.api.deleteRecord(idx);
        if (res.success) {
          updateState({ records: res.data || [] });
          showToast(t('toast_deleted'));
        } else {
          showToast(t('toast_invalid_pw'), 'error');
        }
      }
    });
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

window.addEventListener('DOMContentLoaded', init);