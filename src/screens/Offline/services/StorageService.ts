import { Platform } from 'react-native';
import RNFS from 'react-native-fs';

/**
 * Resolves local file paths to handle dynamic iOS container GUID rotation on simulators
 */
export const resolveLocalUri = (uri: string): string => {
  if (!uri) return uri;
  if (Platform.OS !== 'ios') return uri;

  const targetIndicator = '/Documents/HouseApplications/';
  const index = uri.indexOf(targetIndicator);
  if (index !== -1) {
    const filename = uri.substring(index + targetIndicator.length);
    return `${RNFS.DocumentDirectoryPath}/HouseApplications/${filename}`;
  }

  const docIndicator = '/Documents/';
  const docIndex = uri.indexOf(docIndicator);
  if (docIndex !== -1) {
    const filename = uri.substring(docIndex + docIndicator.length);
    return `${RNFS.DocumentDirectoryPath}/${filename}`;
  }

  return uri;
};

const APP_FOLDER_NAME = 'HouseApplications';
const ATTACHMENTS_DIR = Platform.OS === 'android'
  ? `${RNFS.DownloadDirectoryPath}/${APP_FOLDER_NAME}`
  : `${RNFS.DocumentDirectoryPath}/${APP_FOLDER_NAME}`;
const DATA_DIR = `${RNFS.DocumentDirectoryPath}/offline_data`;

export interface StorageStats {
  usedBytes: number;
  freeBytes: number;
  totalBytes: number;
}

export const StorageService = {
  /**
   * Resolves local file paths to handle dynamic iOS container GUID rotation on simulators
   */
  resolveLocalUri(uri: string): string {
    return resolveLocalUri(uri);
  },

  /**
   * Initialize local directories for offline storage
   */
  async initializeDirectories(): Promise<void> {
    try {
      const attachmentsExists = await RNFS.exists(ATTACHMENTS_DIR);
      if (!attachmentsExists) {
        await RNFS.mkdir(ATTACHMENTS_DIR);
      }

      const dataExists = await RNFS.exists(DATA_DIR);
      if (!dataExists) {
        await RNFS.mkdir(DATA_DIR);
      }
    } catch (error) {
      console.error('Failed to initialize offline directories:', error);
    }
  },

  /**
   * Helper to clean up file path strings (remove file:// prefix, decode URI percent-encoding)
   */
  cleanPath(path: string): string {
    let cleaned = decodeURIComponent(path);
    if (cleaned.startsWith('file://')) {
      cleaned = cleaned.replace('file://', '');
    }
    return cleaned;
  },

  /**
   * Copies an attachment from its source (temporary cache URI) to a permanent app folder.
   * Returns the permanent local path to the copied file.
   */
  async saveAttachment(sourceUri: string, originalName: string): Promise<string> {
    await this.initializeDirectories();

    const cleanedSource = this.cleanPath(sourceUri);
    const sanitizedName = originalName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const timestamp = Date.now();
    const destFileName = `${timestamp}_${sanitizedName}`;
    const destinationPath = `${ATTACHMENTS_DIR}/${destFileName}`;

    try {
      // In iOS/Android, copyFile requires absolute paths or URIs
      // react-native-fs copyFile works with raw file paths
      await RNFS.copyFile(cleanedSource, destinationPath);
      return destinationPath;
    } catch (error) {
      console.error(`Failed to copy attachment from ${cleanedSource} to ${destinationPath}:`, error);
      // Fallback: if copy fails, return original clean path if accessible, or throw
      throw new Error(`Unable to save attachment locally: ${(error as Error).message}`);
    }
  },

  /**
   * Deletes a local file safely if it exists
   */
  async deleteFile(filePath: string): Promise<void> {
    try {
      const resolved = resolveLocalUri(filePath);
      const cleaned = this.cleanPath(resolved);
      const exists = await RNFS.exists(cleaned);
      if (exists) {
        await RNFS.unlink(cleaned);
      }
    } catch (error) {
      console.error(`Error deleting file at ${filePath}:`, error);
    }
  },

  /**
   * Deletes multiple files
   */
  async deleteFiles(filePaths: string[]): Promise<void> {
    await Promise.all(filePaths.map(path => this.deleteFile(path)));
  },

  /**
   * Gets details about space occupied by offline attachments and general disk info
   */
  async getStorageStats(): Promise<StorageStats> {
    await this.initializeDirectories();
    let usedBytes = 0;

    try {
      const files = await RNFS.readDir(ATTACHMENTS_DIR);
      for (const file of files) {
        if (file.isFile()) {
          usedBytes += Number(file.size);
        }
      }
    } catch (error) {
      console.error('Failed to read attachments directory size:', error);
    }

    try {
      // getFSInfo returns totalSpace and freeSpace in bytes
      const fsInfo = await RNFS.getFSInfo();
      return {
        usedBytes,
        freeBytes: fsInfo.freeSpace,
        totalBytes: fsInfo.totalSpace,
      };
    } catch (error) {
      console.error('Failed to get FS Info:', error);
      // Fallback mock stats if filesystem metrics fail in simulators
      return {
        usedBytes,
        freeBytes: 15 * 1024 * 1024 * 1024, // 15 GB
        totalBytes: 64 * 1024 * 1024 * 1024, // 64 GB
      };
    }
  },
};
