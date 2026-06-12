import { create } from 'zustand';
import RNFS from 'react-native-fs';
import { StorageService } from '../services/StorageService';

const DATA_FILE_PATH = `${RNFS.DocumentDirectoryPath}/offline_data/queue.json`;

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

  // Actions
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
  ) => void;
  updateFormProgress: (progress: UploadProgress | null) => void;
  incrementRetryCount: (id: string) => void;
  retryUpload: (id: string) => void;
  editForm: (
    id: string,
    updatedFields: Partial<Omit<FormSubmission, 'id' | 'status' | 'retryCount' | 'submittedAt'>>
  ) => Promise<void>;
  deleteForm: (id: string) => Promise<void>;
  refreshStorageStats: () => Promise<void>;
  loadQueueFromStorage: () => Promise<void>;
}

// Helper function to write queue to disk
const saveQueueToDisk = async (queue: FormSubmission[]) => {
  try {
    const parentDir = `${RNFS.DocumentDirectoryPath}/offline_data`;
    const dirExists = await RNFS.exists(parentDir);
    if (!dirExists) {
      await RNFS.mkdir(parentDir);
    }
    await RNFS.writeFile(DATA_FILE_PATH, JSON.stringify(queue), 'utf8');
  } catch (error) {
    console.error('Failed to save offline queue to disk:', error);
  }
};

export const useOfflineStore = create<OfflineState>((set, get) => ({
  queue: [],
  isConnected: true,
  isSyncing: false,
  uploadProgress: null,
  storageUsedBytes: 0,
  storageFreeBytes: 0,
  storageTotalBytes: 0,
  hasLoaded: false,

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

    const updatedQueue = [...get().queue, newForm];
    set({ queue: updatedQueue });
    await saveQueueToDisk(updatedQueue);
    await get().refreshStorageStats();
    return newForm.id;
  },

  updateFormStatus: (id, status, errorDetails) => {
    const updatedQueue = get().queue.map((form) => {
      if (form.id === id) {
        return {
          ...form,
          status,
          errorMessage: errorDetails?.message,
          serverResponse: errorDetails?.response,
        };
      }
      return form;
    });

    set({ queue: updatedQueue });
    saveQueueToDisk(updatedQueue);
  },

  updateFormProgress: (progress) => {
    set({ uploadProgress: progress });
  },

  incrementRetryCount: (id) => {
    const updatedQueue = get().queue.map((form) => {
      if (form.id === id) {
        return {
          ...form,
          retryCount: form.retryCount + 1,
        };
      }
      return form;
    });

    set({ queue: updatedQueue });
    saveQueueToDisk(updatedQueue);
  },

  retryUpload: (id) => {
    // Reset status back to Pending and reset retry count so it starts fresh
    const updatedQueue = get().queue.map((form) => {
      if (form.id === id) {
        return {
          ...form,
          status: 'Pending' as FormStatus,
          retryCount: 0,
          errorMessage: undefined,
          serverResponse: undefined,
        };
      }
      return form;
    });

    set({ queue: updatedQueue });
    saveQueueToDisk(updatedQueue);
  },

  editForm: async (id, updatedFields) => {
    const updatedQueue = get().queue.map((form) => {
      if (form.id === id) {
        return {
          ...form,
          ...updatedFields,
          status: 'Pending' as FormStatus, // Reset back to Pending for the queue to pick it up
          retryCount: 0,
          errorMessage: undefined,
          serverResponse: undefined,
        };
      }
      return form;
    });

    set({ queue: updatedQueue });
    await saveQueueToDisk(updatedQueue);
    await get().refreshStorageStats();
  },

  deleteForm: async (id) => {
    const targetForm = get().queue.find((f) => f.id === id);
    if (targetForm) {
      // Clean up files in storage
      const allFiles: string[] = [];
      const { images, videos, documents } = targetForm.attachments;
      [...images, ...videos, ...documents].forEach((file) => {
        allFiles.push(file.uri);
      });
      await StorageService.deleteFiles(allFiles);
    }

    const updatedQueue = get().queue.filter((form) => form.id !== id);
    set({ queue: updatedQueue });
    await saveQueueToDisk(updatedQueue);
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
      await StorageService.initializeDirectories();
      const fileExists = await RNFS.exists(DATA_FILE_PATH);
      if (fileExists) {
        const fileContent = await RNFS.readFile(DATA_FILE_PATH, 'utf8');
        const loadedQueue: FormSubmission[] = JSON.parse(fileContent);

        // Sanity check: if app was killed while in "Uploading", reset status to "Pending"
        const cleanQueue = loadedQueue.map((form) => {
          if (form.status === 'Uploading') {
            return { ...form, status: 'Pending' as FormStatus };
          }
          return form;
        });

        set({ queue: cleanQueue, hasLoaded: true });
      } else {
        set({ queue: [], hasLoaded: true });
      }
    } catch (error) {
      console.error('Failed to load queue from storage:', error);
      set({ queue: [], hasLoaded: true });
    }
    await get().refreshStorageStats();
  },
}));
