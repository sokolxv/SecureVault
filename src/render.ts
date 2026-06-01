declare global {
  interface Window {
    api: {
      exists: () => Promise<boolean>;
      unlock: (password: string) => Promise<{ success: boolean; data?: any[]; error?: string }>;
      create: (password: string) => Promise<{ success: boolean; data?: any[]; error?: string }>;
      addRecord: (service: string, username: string, password_val: string) => Promise<{ success: boolean; data?: any[]; error?: string }>;
      deleteRecord: (index: number) => Promise<{ success: boolean; data?: any[]; error?: string }>;
    }
  }
}

interface AppState {
  isLocked: boolean;
  vaultExists: boolean;
  records: any[];
  searchQuery: string;
  errorMsg: string;
  showAddModal: boolean;
  visiblePasswords: { [key: number]: boolean };
}

let state: AppState = {
  isLocked: true,
  vaultExists: false,
  records: [],
  searchQuery: '',
  errorMsg: '',
  showAddModal: false,
  visiblePasswords: {}
};

async function init() {
  state.vaultExists = await window.api.exists();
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
  const title = state.vaultExists ? 'Вход в Хранилище' : 'Создать новое Хранилище';
  const desc = state.vaultExists 
    ? 'Введите ваш секретный мастер-пароль для расшифровки локальной базы данных.' 
    : 'База данных не найдена. Задайте мастер-пароль. Потеря пароля приведет к полной утрате данных!';
  
  return `
    <div class="flex flex-col items-center justify-center min-h-screen px-4 bg-gray-900">
      <div class="w-full max-w-md p-8 bg-gray-800 rounded-xl shadow-2xl border border-gray-700">
        <div class="flex justify-center mb-6">
          <span class="text-4xl">🔒</span>
        </div>
        <h2 class="text-2xl font-bold text-center text-white mb-2">${title}</h2>
        <p class="text-xs text-gray-400 text-center mb-6">${desc}</p>
        
        ${state.errorMsg ? `<div class="p-3 mb-4 text-sm text-red-400 bg-red-900/30 border border-red-800 rounded-lg text-center">${state.errorMsg}</div>` : ''}
        
        <div class="space-y-4">
          <input type="password" id="master-password" placeholder="Мастер-пароль" 
            class="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all">
          <button id="auth-btn" class="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-lg hover:shadow-blue-500/20 active:scale-[0.98] transition-all">
            ${state.vaultExists ? 'Разблокировать' : 'Инициализировать'}
          </button>
        </div>
        
        <!-- Авторство -->
        <div class="mt-8 pt-4 border-t border-gray-700/50 text-center">
          <p class="text-[10px] text-gray-500 tracking-wider uppercase">Created by</p>
          <p class="text-xs text-gray-400 mt-1">
            <span class="text-gray-300 font-semibold">Anton Sokolov</span> & <span class="text-blue-400 font-semibold">Google AI</span>
          </p>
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

  return `
    <div class="flex flex-col h-screen">
      <!-- Навигация / Хедер -->
      <header class="flex items-center justify-between px-6 py-4 bg-gray-800 border-b border-gray-700">
        <div class="flex items-center space-x-2">
          <span class="text-2xl">🛡️</span>
          <h1 class="text-lg font-bold text-white tracking-wide">SecureVault Desktop</h1>
        </div>
        <button id="lock-btn" class="px-4 py-2 text-sm bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-all">
          Заблокировать 🔒
        </button>
      </header>

      <!-- Панель управления -->
      <div class="flex flex-col md:flex-row md:items-center justify-between p-6 gap-4 bg-gray-900">
        <div class="relative flex-1 max-w-md">
          <input type="text" id="search-bar" value="${state.searchQuery}" placeholder="Быстрый поиск по сервисам и логинам..." 
            class="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500">
          <span class="absolute left-3.5 top-3.5 text-gray-500">🔍</span>
        </div>
        <button id="add-modal-btn" class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg flex items-center gap-2 transition-all">
          <span>➕</span> Добавить пароль
        </button>
      </div>

      <!-- Контейнер таблицы -->
      <div class="flex-1 overflow-auto px-6 pb-6">
        <div class="w-full bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b border-gray-700 bg-gray-850 text-gray-400 text-xs uppercase tracking-wider">
                <th class="px-6 py-4 font-semibold">Сервис / Сайт</th>
                <th class="px-6 py-4 font-semibold">Логин / Email</th>
                <th class="px-6 py-4 font-semibold">Пароль</th>
                <th class="px-6 py-4 font-semibold text-right">Действия</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-700 text-sm text-gray-200">
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="4" class="px-6 py-12 text-center text-gray-500">Записей не обнаружено.</td>
                </tr>
              ` : filtered.map((rec, idx) => {
                const isVisible = !!state.visiblePasswords[idx];
                const displayedPassword = isVisible ? rec.password_val : '••••••••••••';
                return `
                  <tr class="hover:bg-gray-750/50 transition-colors">
                    <td class="px-6 py-4 font-medium text-white">${escapeHtml(rec.service)}</td>
                    <td class="px-6 py-4 flex items-center gap-2">
                      <span>${escapeHtml(rec.username)}</span>
                      <button data-copy-user="${idx}" class="text-gray-500 hover:text-blue-400 transition-colors" title="Копировать">📋</button>
                    </td>
                    <td class="px-6 py-4">
                      <span class="font-mono">${escapeHtml(displayedPassword)}</span>
                    </td>
                    <td class="px-6 py-4 text-right space-x-2">
                      <button data-toggle-pw="${idx}" class="px-2.5 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-all">
                        ${isVisible ? 'Скрыть 👁️' : 'Показать 👁️'}
                      </button>
                      <button data-copy-pw="${idx}" class="px-2.5 py-1.5 text-xs bg-blue-900/40 hover:bg-blue-800/60 text-blue-300 rounded border border-blue-800 transition-all">
                        Копировать 📋
                      </button>
                      <button data-delete="${idx}" class="px-2.5 py-1.5 text-xs bg-red-900/40 hover:bg-red-800/60 text-red-400 rounded border border-red-800 transition-all">
                        Удалить 🗑️
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Футер авторов -->
      <footer class="px-6 py-3 bg-gray-800 border-t border-gray-700 flex justify-between items-center text-xs text-gray-400">
        <div>🔒 Хранилище зашифровано локально (AES-256-GCM)</div>
        <div class="tracking-wide">
          Developed by <span class="text-white font-medium">Anton Sokolov</span> & <span class="text-blue-400 font-medium">Google AI</span>
        </div>
      </footer>

      <!-- Модальное окно -->
      ${state.showAddModal ? `
        <div class="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div class="w-full max-w-md p-6 bg-gray-800 rounded-xl border border-gray-700 shadow-2xl">
            <h3 class="text-lg font-bold text-white mb-4">Новая учетная запись</h3>
            <div class="space-y-4">
              <div>
                <label class="block text-xs text-gray-400 mb-1">Название сервиса или домен:</label>
                <input type="text" id="new-service" placeholder="github.com" class="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              </div>
              <div>
                <label class="block text-xs text-gray-400 mb-1">Логин / Email:</label>
                <input type="text" id="new-username" placeholder="user@domain.com" class="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              </div>
              <div>
                <label class="block text-xs text-gray-400 mb-1">Секретный пароль:</label>
                <input type="password" id="new-password" placeholder="••••••••••••" class="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              </div>
            </div>
            <div class="flex justify-end gap-3 mt-6">
              <button id="cancel-add-btn" class="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-all">Отмена</button>
              <button id="save-add-btn" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-all">Сохранить</button>
            </div>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

// ---- ПРИВЯЗКА СОБЫТИЙ ----

function bindAuthEvents() {
  const inputEl = document.getElementById('master-password') as HTMLInputElement;
  const btn = document.getElementById('auth-btn');

  if (inputEl) inputEl.focus();

  const handleAuth = async () => {
    const password = inputEl.value;
    if (!password) {
      updateState({ errorMsg: 'Пароль не может быть пустым.' });
      return;
    }

    updateState({ errorMsg: '' });
    
    let res;
    if (state.vaultExists) {
      res = await window.api.unlock(password);
    } else {
      res = await window.api.create(password);
    }

    if (res.success) {
      updateState({ isLocked: false, records: res.data || [], errorMsg: '' });
    } else {
      updateState({ errorMsg: res.error || 'Ошибка авторизации.' });
    }
  };

  btn?.addEventListener('click', handleAuth);
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAuth();
  });
}

function bindMainEvents() {
  document.getElementById('lock-btn')?.addEventListener('click', () => {
    updateState({ isLocked: true, visiblePasswords: {}, searchQuery: '' });
  });

  const searchEl = document.getElementById('search-bar') as HTMLInputElement;
  searchEl?.addEventListener('input', (e) => {
    state.searchQuery = (e.target as HTMLInputElement).value;
    render();
  });

  if (searchEl) {
    searchEl.focus();
    searchEl.setSelectionRange(searchEl.value.length, searchEl.value.length);
  }

  document.getElementById('add-modal-btn')?.addEventListener('click', () => {
    updateState({ showAddModal: true });
  });

  document.getElementById('cancel-add-btn')?.addEventListener('click', () => {
    updateState({ showAddModal: false });
  });

  document.getElementById('save-add-btn')?.addEventListener('click', async () => {
    const srv = (document.getElementById('new-service') as HTMLInputElement)?.value.trim();
    const usr = (document.getElementById('new-username') as HTMLInputElement)?.value.trim();
    const psw = (document.getElementById('new-password') as HTMLInputElement)?.value;

    if (!srv || !usr || !psw) {
      alert('Заполните все поля!');
      return;
    }

    const res = await window.api.addRecord(srv, usr, psw);
    if (res.success) {
      updateState({ showAddModal: false, records: res.data || [] });
    } else {
      alert('Ошибка добавления: ' + res.error);
    }
  });

  document.querySelectorAll('[data-copy-user]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt((e.currentTarget as HTMLElement).getAttribute('data-copy-user') || '', 10);
      const rec = state.records[idx];
      navigator.clipboard.writeText(rec.username);
    });
  });

  document.querySelectorAll('[data-copy-pw]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt((e.currentTarget as HTMLElement).getAttribute('data-copy-pw') || '', 10);
      const rec = state.records[idx];
      navigator.clipboard.writeText(rec.password_val);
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

  document.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const idx = parseInt((e.currentTarget as HTMLElement).getAttribute('data-delete') || '', 10);
      const rec = state.records[idx];
      if (confirm(`Вы уверены, что хотите удалить пароль для "${rec.service}"?`)) {
        const res = await window.api.deleteRecord(idx);
        if (res.success) {
          updateState({ records: res.data || [] });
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