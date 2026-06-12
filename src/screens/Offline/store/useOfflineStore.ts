import { create } from 'zustand';
import NetInfo from '@react-native-community/netinfo';
import RNFS from 'react-native-fs';
import { StorageService } from '../services/StorageService';
import { DatabaseHelper } from '../services/DatabaseHelper';

const SETTINGS_FILE_PATH = `${RNFS.DocumentDirectoryPath}/offline_data/settings.json`;

const saveSettingsToDisk = async (isOfflineSimulated: boolean) => {
  try {
    const parentDir = `${RNFS.DocumentDirectoryPath}/offline_data`;
    const dirExists = await RNFS.exists(parentDir);
    if (!dirExists) {
      await RNFS.mkdir(parentDir);
    }
    await RNFS.writeFile(SETTINGS_FILE_PATH, JSON.stringify({ isOfflineSimulated }), 'utf8');
  } catch (error) {
    console.error('Failed to save settings to disk:', error);
  }
};

export interface Attachment {
  id: string;
  name: string;
  uri: string; // This will point to the saved local permanent path
  type: string;
  size: number;
}

export type FormStatus = 'Pending' | 'Uploading' | 'Uploaded' | 'Failed';

export interface FormSubmission {
  id: string;
  name: string; // Formerly title
  description: string;
  category: string; // House Type
  email: string;
  phone: string;
  address: string;
  price: string;
  notes: string;
  attachments: {
    images: Attachment[];
    videos: Attachment[];
    documents: Attachment[];
  };
  status: FormStatus;
  retryCount: number;
  errorMessage?: string;
  serverResponse?: string;
  submittedAt: string;
}

export interface UploadProgress {
  formId: string;
  activeFileName: string;
  activeFileIndex: number;
  totalFiles: number;
  fileProgress: number; // 0 - 100
  overallProgress: number; // 0 - 100
  currentFormIndex: number;
  totalForms: number;
}

interface OfflineState {
  queue: FormSubmission[];
  isConnected: boolean;
  isSyncing: boolean;
  uploadProgress: UploadProgress | null;
  storageUsedBytes: number;
  storageFreeBytes: number;
  storageTotalBytes: number;
  hasLoaded: boolean;
  isOfflineSimulated: boolean;

  // Actions
  toggleSimulateOffline: () => Promise<void>;
  setConnected: (connected: boolean) => void;
  setSyncing: (syncing: boolean) => void;
  addFormToQueue: (
    formFields: Omit<FormSubmission, 'id' | 'status' | 'retryCount' | 'submittedAt' | 'attachments'>,
    attachments: { images: Attachment[]; videos: Attachment[]; documents: Attachment[] }
  ) => Promise<string>;
  updateFormStatus: (
    id: string,
    status: FormStatus,
    errorDetails?: { message: string; response?: string }
  ) => Promise<void>;
  updateFormProgress: (progress: UploadProgress | null) => void;
  incrementRetryCount: (id: string) => Promise<void>;
  retryUpload: (id: string) => Promise<void>;
  editForm: (
    id: string,
    updatedFields: Partial<Omit<FormSubmission, 'id' | 'status' | 'retryCount' | 'submittedAt'>>
  ) => Promise<void>;
  deleteForm: (id: string) => Promise<void>;
  refreshStorageStats: () => Promise<void>;
  loadQueueFromStorage: () => Promise<void>;
}

export const useOfflineStore = create<OfflineState>((set, get) => ({
  queue: [],
  isConnected: true,
  isSyncing: false,
  uploadProgress: null,
  storageUsedBytes: 0,
  storageFreeBytes: 0,
  storageTotalBytes: 0,
  hasLoaded: false,
  isOfflineSimulated: false,

  toggleSimulateOffline: async () => {
    const nextSimulated = !get().isOfflineSimulated;
    set({ isOfflineSimulated: nextSimulated });
    await saveSettingsToDisk(nextSimulated);
    if (nextSimulated) {
      set({ isConnected: false });
    } else {
      const netState = await NetInfo.fetch();
      const realConnected = !!netState.isConnected && (netState.isInternetReachable === null ? true : !!netState.isInternetReachable);
      const wasConnected = get().isConnected;
      set({ isConnected: realConnected });
      if (realConnected && !wasConnected) {
        const { SyncManager } = require('../services/SyncManager');
        SyncManager.processQueue();
      }
    }
  },

  setConnected: (connected) => {
    set({ isConnected: connected });
  },

  setSyncing: (syncing) => {
    set({ isSyncing: syncing });
  },

  addFormToQueue: async (formFields, attachments) => {
    const newForm: FormSubmission = {
      ...formFields,
      attachments,
      id: `form_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      status: 'Pending',
      retryCount: 0,
      submittedAt: new Date().toISOString(),
    };

    await DatabaseHelper.insertOrUpdateSubmission(newForm);
    const updatedQueue = await DatabaseHelper.getAllSubmissions();
    set({ queue: updatedQueue });
    await get().refreshStorageStats();
    return newForm.id;
  },

  updateFormStatus: async (id, status, errorDetails) => {
    const currentQueue = get().queue;
    const targetForm = currentQueue.find((f) => f.id === id);
    if (!targetForm) return;

    if (status === 'Uploaded') {
      // 1. Clean up files in storage
      const allFiles: string[] = [];
      const { images, videos, documents } = targetForm.attachments;
      [...images, ...videos, ...documents].forEach((file) => {
        if (file.uri) allFiles.push(file.uri);
      });
      await StorageService.deleteFiles(allFiles);

      // 2. Delete from database
      await DatabaseHelper.deleteSubmission(id);

      // 3. Update in-memory state
      const updatedQueue = currentQueue.filter((form) => form.id !== id);
      set({ queue: updatedQueue });
    } else {
      const updatedForm: FormSubmission = {
        ...targetForm,
        status,
        errorMessage: errorDetails?.message,
        serverResponse: errorDetails?.response,
      };
      await DatabaseHelper.insertOrUpdateSubmission(updatedForm);

      const updatedQueue = currentQueue.map((form) => form.id === id ? updatedForm : form);
      set({ queue: updatedQueue });
    }
    await get().refreshStorageStats();
  },

  updateFormProgress: (progress) => {
    set({ uploadProgress: progress });
  },

  incrementRetryCount: async (id) => {
    const currentQueue = get().queue;
    const targetForm = currentQueue.find((f) => f.id === id);
    if (targetForm) {
      const updatedForm = {
        ...targetForm,
        retryCount: targetForm.retryCount + 1,
      };
      await DatabaseHelper.insertOrUpdateSubmission(updatedForm);
      
      const updatedQueue = currentQueue.map((form) => form.id === id ? updatedForm : form);
      set({ queue: updatedQueue });
    }
  },

  retryUpload: async (id) => {
    const currentQueue = get().queue;
    const targetForm = currentQueue.find((f) => f.id === id);
    if (targetForm) {
      const updatedForm = {
        ...targetForm,
        status: 'Pending' as FormStatus,
        retryCount: 0,
        errorMessage: undefined,
        serverResponse: undefined,
      };
      await DatabaseHelper.insertOrUpdateSubmission(updatedForm);
      
      const updatedQueue = currentQueue.map((form) => form.id === id ? updatedForm : form);
      set({ queue: updatedQueue });
    }
  },

  editForm: async (id, updatedFields) => {
    const currentQueue = get().queue;
    const targetForm = currentQueue.find((f) => f.id === id);
    if (targetForm) {
      const updatedForm = {
        ...targetForm,
        ...updatedFields,
        status: 'Pending' as FormStatus, // Reset back to Pending
        retryCount: 0,
        errorMessage: undefined,
        serverResponse: undefined,
      };
      await DatabaseHelper.insertOrUpdateSubmission(updatedForm);

      const updatedQueue = currentQueue.map((form) => form.id === id ? updatedForm : form);
      set({ queue: updatedQueue });
    }
    await get().refreshStorageStats();
  },

  deleteForm: async (id) => {
    const targetForm = get().queue.find((f) => f.id === id);
    if (targetForm) {
      const allFiles: string[] = [];
      const { images, videos, documents } = targetForm.attachments;
      [...images, ...videos, ...documents].forEach((file) => {
        if (file.uri) allFiles.push(file.uri);
      });
      await StorageService.deleteFiles(allFiles);
      await DatabaseHelper.deleteSubmission(id);
    }

    const updatedQueue = get().queue.filter((form) => form.id !== id);
    set({ queue: updatedQueue });
    await get().refreshStorageStats();
  },

  refreshStorageStats: async () => {
    const stats = await StorageService.getStorageStats();
    set({
      storageUsedBytes: stats.usedBytes,
      storageFreeBytes: stats.freeBytes,
      storageTotalBytes: stats.totalBytes,
    });
  },

  loadQueueFromStorage: async () => {
    try {
      // Ensure folder structure exists
      await StorageService.initializeDirectories();
      
      // Load offline simulation state from settings
      const settingsExists = await RNFS.exists(SETTINGS_FILE_PATH);
      let isSimulated = false;
      if (settingsExists) {
        try {
          const content = await RNFS.readFile(SETTINGS_FILE_PATH, 'utf8');
          const parsed = JSON.parse(content);
          isSimulated = !!parsed.isOfflineSimulated;
        } catch (e) {
          console.error('Failed to parse settings JSON:', e);
        }
      }
      
      set({ isOfflineSimulated: isSimulated });
      if (isSimulated) {
        set({ isConnected: false });
      } else {
        const netState = await NetInfo.fetch();
        const realConnected = !!netState.isConnected && (netState.isInternetReachable === null ? true : !!netState.isInternetReachable);
        set({ isConnected: realConnected });
      }

      // Clean up files older than 30 days
      const expiredFilesToDelete = await DatabaseHelper.cleanupExpiredSubmissions(30);
      if (expiredFilesToDelete.length > 0) {
        await StorageService.deleteFiles(expiredFilesToDelete);
      }

      // Load from database
      const loadedQueue = await DatabaseHelper.getAllSubmissions();

      // Sanity check: if app was killed while in "Uploading", reset status to "Pending"
      const cleanQueue = await Promise.all(
        loadedQueue.map(async (form) => {
          if (form.status === 'Uploading') {
            const updated = { ...form, status: 'Pending' as FormStatus };
            await DatabaseHelper.insertOrUpdateSubmission(updated);
            return updated;
          }
          return form;
        })
      );

      set({ queue: cleanQueue, hasLoaded: true });
    } catch (error) {
      console.error('Failed to load queue from database storage:', error);
      set({ queue: [], hasLoaded: true });
    }
    await get().refreshStorageStats();
  },
}));
