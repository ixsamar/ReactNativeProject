import SQLite from 'react-native-sqlite-storage';
import RNFS from 'react-native-fs';
import { FormSubmission } from '../store/useOfflineStore';

SQLite.enablePromise(true);

const DATABASE_NAME = 'offline_forms.db';
const DATA_FILE_PATH = `${RNFS.DocumentDirectoryPath}/offline_data/queue.json`;

class DatabaseHelperClass {
  private db: any = null;
  private useFallback: boolean = false;
  private initialized: boolean = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    try {
      this.db = await SQLite.openDatabase({
        name: DATABASE_NAME,
        location: 'default',
      });
      await this.db.executeSql(`
        CREATE TABLE IF NOT EXISTS submissions (
          id TEXT PRIMARY KEY,
          name TEXT,
          description TEXT,
          category TEXT,
          email TEXT,
          phone TEXT,
          address TEXT,
          price TEXT,
          notes TEXT,
          attachments TEXT,
          status TEXT,
          retryCount INTEGER,
          errorMessage TEXT,
          serverResponse TEXT,
          submittedAt TEXT
        )
      `);
      console.log('[DatabaseHelper] SQLite database initialized successfully.');
      this.useFallback = false;
    } catch (error) {
      console.warn('[DatabaseHelper] SQLite failed to initialize. Falling back to JSON file storage.', error);
      this.useFallback = true;
    } finally {
      this.initialized = true;
    }
  }

  isFallback(): boolean {
    return this.useFallback;
  }

  async getAllSubmissions(): Promise<FormSubmission[]> {
    await this.init();
    if (this.useFallback) {
      return this.getAllSubmissionsFallback();
    }

    try {
      const [results] = await this.db.executeSql(
        'SELECT * FROM submissions ORDER BY submittedAt ASC'
      );
      const submissions: FormSubmission[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        submissions.push({
          id: row.id,
          name: row.name,
          description: row.description,
          category: row.category,
          email: row.email,
          phone: row.phone,
          address: row.address,
          price: row.price,
          notes: row.notes,
          attachments: JSON.parse(row.attachments || '{"images":[],"videos":[],"documents":[]}'),
          status: row.status,
          retryCount: row.retryCount,
          errorMessage: row.errorMessage || undefined,
          serverResponse: row.serverResponse || undefined,
          submittedAt: row.submittedAt,
        });
      }
      return submissions;
    } catch (error) {
      console.error('[DatabaseHelper] Error fetching submissions:', error);
      return this.getAllSubmissionsFallback();
    }
  }

  async insertOrUpdateSubmission(form: FormSubmission): Promise<void> {
    await this.init();
    if (this.useFallback) {
      return this.insertOrUpdateSubmissionFallback(form);
    }

    try {
      await this.db.executeSql(
        `INSERT OR REPLACE INTO submissions (
          id, name, description, category, email, phone, address, price, notes, attachments, status, retryCount, errorMessage, serverResponse, submittedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          form.id,
          form.name,
          form.description,
          form.category,
          form.email,
          form.phone,
          form.address,
          form.price,
          form.notes,
          JSON.stringify(form.attachments),
          form.status,
          form.retryCount,
          form.errorMessage || null,
          form.serverResponse || null,
          form.submittedAt,
        ]
      );
    } catch (error) {
      console.error('[DatabaseHelper] Error saving submission:', error);
      return this.insertOrUpdateSubmissionFallback(form);
    }
  }

  async deleteSubmission(id: string): Promise<void> {
    await this.init();
    if (this.useFallback) {
      return this.deleteSubmissionFallback(id);
    }

    try {
      await this.db.executeSql('DELETE FROM submissions WHERE id = ?', [id]);
    } catch (error) {
      console.error('[DatabaseHelper] Error deleting submission:', error);
      return this.deleteSubmissionFallback(id);
    }
  }

  async cleanupExpiredSubmissions(daysLimit = 30): Promise<string[]> {
    const expiredSubmissions = await this.getExpiredSubmissions(daysLimit);
    if (expiredSubmissions.length === 0) return [];

    const filePathsToDelete: string[] = [];
    for (const sub of expiredSubmissions) {
      const { images, videos, documents } = sub.attachments;
      [...images, ...videos, ...documents].forEach((file) => {
        if (file.uri) {
          filePathsToDelete.push(file.uri);
        }
      });

      await this.deleteSubmission(sub.id);
    }

    console.log(`[DatabaseHelper] Cleaned up ${expiredSubmissions.length} expired submissions older than ${daysLimit} days.`);
    return filePathsToDelete;
  }

  private async getExpiredSubmissions(daysLimit: number): Promise<FormSubmission[]> {
    const all = await this.getAllSubmissions();
    const now = Date.now();
    const limitMs = daysLimit * 24 * 60 * 60 * 1000;
    return all.filter((sub) => {
      const submittedTime = new Date(sub.submittedAt).getTime();
      return now - submittedTime > limitMs;
    });
  }

  // --- Fallback JSON File Operations ---
  private async getAllSubmissionsFallback(): Promise<FormSubmission[]> {
    try {
      const fileExists = await RNFS.exists(DATA_FILE_PATH);
      if (fileExists) {
        const fileContent = await RNFS.readFile(DATA_FILE_PATH, 'utf8');
        return JSON.parse(fileContent);
      }
    } catch (error) {
      console.error('[DatabaseHelper] Fallback read failed:', error);
    }
    return [];
  }

  private async insertOrUpdateSubmissionFallback(form: FormSubmission): Promise<void> {
    try {
      const queue = await this.getAllSubmissionsFallback();
      const index = queue.findIndex((q) => q.id === form.id);
      if (index > -1) {
        queue[index] = form;
      } else {
        queue.push(form);
      }
      await this.saveQueueToDiskFallback(queue);
    } catch (error) {
      console.error('[DatabaseHelper] Fallback save failed:', error);
    }
  }

  private async deleteSubmissionFallback(id: string): Promise<void> {
    try {
      const queue = await this.getAllSubmissionsFallback();
      const updated = queue.filter((q) => q.id !== id);
      await this.saveQueueToDiskFallback(updated);
    } catch (error) {
      console.error('[DatabaseHelper] Fallback delete failed:', error);
    }
  }

  private async saveQueueToDiskFallback(queue: FormSubmission[]): Promise<void> {
    try {
      const parentDir = `${RNFS.DocumentDirectoryPath}/offline_data`;
      const dirExists = await RNFS.exists(parentDir);
      if (!dirExists) {
        await RNFS.mkdir(parentDir);
      }
      await RNFS.writeFile(DATA_FILE_PATH, JSON.stringify(queue), 'utf8');
    } catch (error) {
      console.error('[DatabaseHelper] Fallback saveQueueToDisk failed:', error);
    }
  }
}

export const DatabaseHelper = new DatabaseHelperClass();
