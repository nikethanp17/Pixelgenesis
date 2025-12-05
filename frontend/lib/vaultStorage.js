import { openDB } from 'idb';

class VaultStorage {
  constructor() {
    this.dbName = 'PixelGenesisVault';
    this.version = 1;
    this.db = null;
  }

  async init() {
    this.db = await openDB(this.dbName, this.version, {
      upgrade(db) {
        // Store for encrypted credentials
        db.createObjectStore('credentials', { keyPath: 'id' });
        // Store for user keys and metadata
        db.createObjectStore('metadata', { keyPath: 'key' });
        // Store for verification proofs
        db.createObjectStore('proofs', { keyPath: 'credentialId' });
      },
    });
    return this.db;
  }

  async saveCredential(encryptedCredential) {
    const db = await this.init();
    await db.put('credentials', {
      id: encryptedCredential.id || Date.now().toString(),
      ...encryptedCredential,
      timestamp: new Date().toISOString()
    });
  }

  async getCredentials() {
    const db = await this.init();
    return await db.getAll('credentials');
  }

  async saveUserKeys(keyData) {
    const db = await this.init();
    await db.put('metadata', { key: 'userKeys', ...keyData });
  }

  async getUserKeys() {
    const db = await this.init();
    return await db.get('metadata', 'userKeys');
  }

  async exportVault() {
    const credentials = await this.getCredentials();
    const keys = await this.getUserKeys();
    return { credentials, keys, version: '1.0', exportedAt: new Date().toISOString() };
  }

  async importVault(backupData) {
    const db = await this.init();
    const tx = db.transaction(['credentials', 'metadata'], 'readwrite');
    
    await Promise.all([
      ...backupData.credentials.map(cred => tx.objectStore('credentials').put(cred)),
      tx.objectStore('metadata').put(backupData.keys)
    ]);
    
    await tx.done;
  }
}

export const vaultStorage = new VaultStorage();