# SecureVault
# 🛡️ SecureVault

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-blue.svg" alt="Version">
  <img src="https://img.shields.io/badge/license-MIT-green.svg" alt="License">
  <img src="https://img.shields.io/badge/platform-Linux%20%7C%20Windows-lightgrey.svg" alt="Platform">
  <img src="https://img.shields.io/badge/security-AES--256--GCM-red.svg" alt="Security">
</p>

---

## 📖 Оглавление | Table of Contents

- [Русский 🇷🇺](#русский-)
  - [О проекте](#о-проекте)
  - [Установка на Linux](#установка-на-linux)
  - [Установка на Windows](#установка-на-windows)
  - [Сборка из исходников](#сборка-из-исходников)
  - [Использование](#использование)
- [English 🇬🇧](#english-)
  - [About](#about)
  - [Linux Installation](#linux-installation)
  - [Windows Installation](#windows-installation)
  - [Build from Source](#build-from-source)
  - [Usage](#usage)

---

# Русский 🇷🇺

## О проекте

**SecureVault** — это офлайн-менеджер паролей с военным уровнем шифрования. Все данные хранятся локально, никаких облачных серверов и телеметрии.

### 🔒 Ключевые возможности

| Функция | Описание |
|---------|----------|
| **AES-256-GCM** | Аутентифицированное шифрование с защитой от взлома |
| **PBKDF2-SHA256** | 600,000 итераций — соответствует OWASP рекомендациям |
| **Zero-Scrubbing** | Автоматическая очистка RAM (`.fill(0)`) от следов паролей |
| **Auto-Lock** | Автоматическая блокировка при бездействии |
| **Резервное копирование** | Автоматическое восстановление данных при сбоях |
| **QR-код** | Безопасная передача паролей через Air-Gap |
| **Двуязычный GUI** | Русский / Английский интерфейс в стиле Anthropic Claude |

---

## Установка на Linux 🐧

### Требования
- Node.js 18+ или 20+
- npm или yarn

### Способ 1: Готовый бинарник (AppImage)

```bash
# Скачать последнюю версию
wget https://github.com/OxRyotooo/SecureVault/releases/latest/download/SecureVault.AppImage

# Сделать исполняемым
chmod +x SecureVault.AppImage

# Запустить
./SecureVault.AppImage
```

### Способ 2: Установка через npm

```bash
# Клонировать репозиторий
git clone https://github.com/OxRyotooo/SecureVault.git
cd SecureVault

# Установить зависимости
npm install

# Запустить
npm start
```

### Способ 3: Глобальная установка

```bash
npm install -g ./SecureVault
securevault
```

### Установка на Ubuntu/Debian (через .deb)

```bash
# Скачать .deb пакет
wget https://github.com/OxRyotooo/SecureVault/releases/latest/download/securevault.deb

# Установить
sudo dpkg -i securevault.deb
sudo apt-get install -f  # исправить зависимости если нужно
```

---

## Установка на Windows 🪟

### Требования
- Windows 10 или 11
- Node.js 18+ (если сборка из исходников)

### Способ 1: Готовый установщик (.exe)

1. Перейдите на [страницу релизов](https://github.com/OxRyotooo/SecureVault/releases/latest)
2. Скачайте `SecureVault.Setup.exe`
3. Запустите установщик и следуйте инструкциям
4. После установки запустите SecureVault из меню Пуск

### Способ 2: Портативная версия (.exe)

```powershell
# Скачать портативную версию
Invoke-WebRequest -Uri "https://github.com/OxRyotooo/SecureVault/releases/latest/download/SecureVault-portable.exe" -OutFile "SecureVault.exe"

# Запустить двойным кликом
.\SecureVault.exe
```

### Способ 3: Через npm

```cmd
git clone https://github.com/OxRyotooo/SecureVault.git
cd SecureVault
npm install
npm start
```

---

## Сборка из исходников

### Linux / macOS / WSL

```bash
# Клонирование
git clone https://github.com/OxRyotooo/SecureVault.git
cd SecureVault

# Установка зависимостей
npm install

# Сборка приложения
npm run build

# Сборка бинарника под вашу ОС
npm run package

# Готовый бинарник появится в папке ./release
```

### Windows (PowerShell)

```powershell
git clone https://github.com/OxRyotooo/SecureVault.git
cd SecureVault
npm install
npm run build
npm run package
```

---

## Использование

### Первый запуск
1. При первом запуске создайте **мастер-пароль** (минимум 12 символов)
2. SecureVault автоматически создаст зашифрованное хранилище
3. Готово! Можно добавлять пароли

---

## 🛡️ Безопасность

- **Офлайн-хранилище** — данные никогда не покидают ваш компьютер
- **Zero-scrubbing** — пароли удаляются из RAM после использования
- **Auto-lock** — хранилище автоматически блокируется через 5 минут бездействия
- **Никакой телеметрии** — приложение не отправляет никаких данных

---

## 🤝 Вклад в проект

PR и Issues приветствуются!

1. Форкните репозиторий
2. Создайте ветку: `git checkout -b feature/amazing-feature`
3. Закоммитьте изменения: `git commit -m 'Add amazing feature'`
4. Запушьте: `git push origin feature/amazing-feature`
5. Откройте Pull Request

---

## 📜 Лицензия

Распространяется под лицензией MIT. Подробнее в файле [LICENSE](LICENSE).

---

# English 🇬🇧

## About

**SecureVault** is an offline password manager with military-grade encryption. All data is stored locally — no cloud servers, no telemetry.

### 🔒 Key Features

| Feature | Description |
|---------|-------------|
| **AES-256-GCM** | Authenticated encryption with tamper protection |
| **PBKDF2-SHA256** | 600,000 iterations — OWASP compliant |
| **Zero-Scrubbing** | Automatic RAM cleanup (`.fill(0)`) for passwords |
| **Auto-Lock** | Automatic lock on idle timer |
| **Backup System** | Automatic disaster recovery with rolling backups |
| **QR Code** | Secure offline Air-Gap password transfer |
| **Dual-language GUI** | Russian / English interface with warm-dark Anthropic Claude aesthetics |

---

## Linux Installation 🐧

### Prerequisites
- Node.js 18+ or 20+
- npm or yarn

### Method 1: AppImage (recommended)

```bash
# Download latest release
wget https://github.com/OxRyotooo/SecureVault/releases/latest/download/SecureVault.AppImage

# Make executable
chmod +x SecureVault.AppImage

# Run
./SecureVault.AppImage
```

### Method 2: Install via npm

```bash
git clone https://github.com/OxRyotooo/SecureVault.git
cd SecureVault
npm install
npm start
```

### Method 3: Global installation

```bash
npm install -g ./SecureVault
securevault
```

### Ubuntu/Debian (.deb package)

```bash
wget https://github.com/OxRyotooo/SecureVault/releases/latest/download/securevault.deb
sudo dpkg -i securevault.deb
sudo apt-get install -f
```

---

## Windows Installation 🪟

### Prerequisites
- Windows 10 or 11
- Node.js 18+ (for source build)

### Method 1: Installer (.exe)

1. Go to [Releases page](https://github.com/OxRyotooo/SecureVault/releases/latest)
2. Download `SecureVault.Setup.exe`
3. Run the installer and follow the wizard
4. Launch SecureVault from Start Menu

### Method 2: Portable version

```powershell
Invoke-WebRequest -Uri "https://github.com/OxRyotooo/SecureVault/releases/latest/download/SecureVault-portable.exe" -OutFile "SecureVault.exe"

# Double-click to run
.\SecureVault.exe
```

### Method 3: Via npm

```cmd
git clone https://github.com/OxRyotooo/SecureVault.git
cd SecureVault
npm install
npm start
```

---

## Build from Source

### Linux / macOS / WSL

```bash
git clone https://github.com/OxRyotooo/SecureVault.git
cd SecureVault
npm install
npm run build
npm run package
# Binary appears in ./release folder
```

### Windows (PowerShell)

```powershell
git clone https://github.com/OxRyotooo/SecureVault.git
cd SecureVault
npm install
npm run build
npm run package
```

---

## Usage

### First Launch
1. Create a **master password** (minimum 12 characters)
2. SecureVault automatically creates an encrypted vault
3. Start adding your passwords!


---

## 🛡️ Security Highlights

- **Offline-first** — Your data never leaves your machine
- **Zero-scrubbing** — Passwords are wiped from RAM after use
- **Auto-lock** — Vault locks after 5 minutes of inactivity
- **No telemetry** — The app sends absolutely no data anywhere

---

## 🤝 Contributing

PRs and Issues are welcome!

1. Fork the repository
2. Create a branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📜 License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.

---

<p align="center">
  Made with ❤️ for privacy and security
</p>
