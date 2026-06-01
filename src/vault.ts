import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import * as os from 'os';

export interface RecordItem {
  service: string;
  username: string;
  password_val: string;
}

export class VaultManager {
  private vaultPath: string;
  private salt: Buffer | null = null;
  private key: Buffer | null = null;
  public data: RecordItem[] = [];

  constructor(customPath?: string) {
    this.vaultPath = customPath || path.join(os.homedir(), '.secure_vault_node.db');
  }

  exists(): boolean {
    return fs.existsSync(this.vaultPath);
  }

  getVaultPath(): string {
    return this.vaultPath;
  }

  setVaultPath(newPath: string): void {
    this.lock();
    this.vaultPath = newPath;
  }

  lock(): void {
    if (this.key) {
      this.key.fill(0); 
      this.key = null;
    }
    if (this.salt) {
      this.salt.fill(0);
      this.salt = null;
    }
    this.data = [];
  }

  private deriveKey(pwBuffer: Buffer, salt: Buffer): Buffer {
    return crypto.pbkdf2Sync(pwBuffer, salt, 600000, 32, 'sha256');
  }

  createNewVault(password: string): void {
    this.salt = crypto.randomBytes(16);
    const pwBuffer = Buffer.from(password, 'utf8');
    try {
      this.key = this.deriveKey(pwBuffer, this.salt);
    } finally {
      pwBuffer.fill(0); 
    }
    this.data = [];
    this.save();
  }

  unlock(password: string): boolean {
    if (!this.exists()) {
      throw new Error('Файл хранилища не существует.');
    }

    let raw: string;
    let recovered = false;

    try {
      raw = fs.readFileSync(this.vaultPath, 'utf8');
      JSON.parse(raw); 
    } catch (err) {
      const success = this.attemptAutoRecovery();
      if (success) {
        raw = fs.readFileSync(this.vaultPath, 'utf8');
        recovered = true;
      } else {
        throw new Error('База данных повреждена, резервные копии отсутствуют.');
      }
    }

    const pwBuffer = Buffer.from(password, 'utf8');
    let decrypted: Buffer | null = null;

    try {
      const parsed = JSON.parse(raw);
      this.salt = Buffer.from(parsed.salt, 'hex');
      const iv = Buffer.from(parsed.iv, 'hex');
      const ciphertext = Buffer.from(parsed.ciphertext, 'hex');
      const authTag = Buffer.from(parsed.authTag, 'hex');

      this.key = this.deriveKey(pwBuffer, this.salt);

      const decipher = crypto.createDecipheriv('aes-256-gcm', this.key, iv);
      decipher.setAuthTag(authTag);

      decrypted = decipher.update(ciphertext);
      decrypted = Buffer.concat([decrypted, decipher.final()]);

      this.data = JSON.parse(decrypted.toString('utf8'));
      return recovered;
    } catch (err: any) {
      if (err.message.includes('BAD_DECRYPT') || err.message.includes('Unsupported state') || err.message.includes('Invalid key length')) {
        throw new Error('Неверный мастер-пароль.');
      }
      throw err;
    } finally {
      pwBuffer.fill(0);
      if (decrypted) {
        decrypted.fill(0);
      }
    }
  }

  save(): void {
    if (!this.key || !this.salt) {
      throw new Error('Хранилище не разблокировано.');
    }

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv);

    let ciphertext = cipher.update(JSON.stringify(this.data), 'utf8');
    ciphertext = Buffer.concat([ciphertext, cipher.final()]);

    const authTag = cipher.getAuthTag();

    const payload = {
      salt: this.salt.toString('hex'),
      iv: iv.toString('hex'),
      ciphertext: ciphertext.toString('hex'),
      authTag: authTag.toString('hex'),
    };

    const dir = path.dirname(this.vaultPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    try {
      const tempPath = `${this.vaultPath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), 'utf8');
      fs.renameSync(tempPath, this.vaultPath);
    } catch (e) {
      fs.writeFileSync(this.vaultPath, JSON.stringify(payload, null, 2), 'utf8');
    }

    this.performBackup();
  }

  addRecord(service: string, username: string, password_val: string): void {
    this.data.push({ service, username, password_val });
    this.save();
  }

  deleteRecord(index: number): void {
    if (index >= 0 && index < this.data.length) {
      this.data.splice(index, 1);
      this.save();
    } else {
      throw new Error('Некорректный индекс.');
    }
  }

  private performBackup(): void {
    try {
      const backupsDir = path.join(os.homedir(), '.secure_vault_backups');
      if (!fs.existsSync(backupsDir)) {
        fs.mkdirSync(backupsDir, { recursive: true });
      }

      const fileName = path.basename(this.vaultPath);
      const timestamp = Date.now();
      const backupPath = path.join(backupsDir, `${fileName}.${timestamp}.bak`);

      fs.copyFileSync(this.vaultPath, backupPath);

      const files = fs.readdirSync(backupsDir);
      const prefix = `${fileName}.`;
      
      const myBackups = files
        .filter(f => f.startsWith(prefix) && f.endsWith('.bak'))
        .map(f => {
          const fullPath = path.join(backupsDir, f);
          const stats = fs.statSync(fullPath);
          return { path: fullPath, mtime: stats.mtimeMs };
        });

      myBackups.sort((a, b) => a.mtime - b.mtime);

      if (myBackups.length > 5) {
        const toDelete = myBackups.slice(0, myBackups.length - 5);
        toDelete.forEach(b => {
          try {
            fs.unlinkSync(b.path);
          } catch {}
        });
      }
    } catch (err) {
      console.error('Ошибка бэкапа:', err);
    }
  }

  private attemptAutoRecovery(): boolean {
    try {
      const backupsDir = path.join(os.homedir(), '.secure_vault_backups');
      if (!fs.existsSync(backupsDir)) return false;

      const fileName = path.basename(this.vaultPath);
      const prefix = `${fileName}.`;
      const files = fs.readdirSync(backupsDir);

      const myBackups = files
        .filter(f => f.startsWith(prefix) && f.endsWith('.bak'))
        .map(f => {
          const fullPath = path.join(backupsDir, f);
          const stats = fs.statSync(fullPath);
          return { path: fullPath, mtime: stats.mtimeMs };
        });

      if (myBackups.length === 0) return false;

      myBackups.sort((a, b) => b.mtime - a.mtime);

      const latestBackup = myBackups[0].path;
      fs.copyFileSync(latestBackup, this.vaultPath);
      return true;
    } catch {
      return false;
    }
  }
}