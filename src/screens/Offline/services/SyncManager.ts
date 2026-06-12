import NetInfo from '@react-native-community/netinfo';
import { useOfflineStore, FormSubmission, Attachment } from '../store/useOfflineStore';

let isProcessing = false;
let unsubscribeNetInfo: (() => void) | null = null;

export const SyncManager = {
  /**
   * Initialize network listener and trigger processing
   */
  initialize(): void {
    if (unsubscribeNetInfo) {
      unsubscribeNetInfo();
    }

    unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      // NetInfo status can be transient; check if connected and has internet reachability
      const isConnected = !!state.isConnected && (state.isInternetReachable === null ? true : !!state.isInternetReachable);
      const wasConnected = useOfflineStore.getState().isConnected;

      useOfflineStore.getState().setConnected(isConnected);

      // If network is restored, kick-off queue synchronization
      if (isConnected && !wasConnected) {
        console.log('Network restored. Starting offline sync queue...');
        this.processQueue();
      }
    });

    // Fetch initial network status and run queue once loaded
    NetInfo.fetch().then((state) => {
      const isConnected = !!state.isConnected && (state.isInternetReachable === null ? true : !!state.isInternetReachable);
      useOfflineStore.getState().setConnected(isConnected);
      this.processQueue();
    });
  },

  /**
   * Unsubscribe network listener
   */
  destroy(): void {
    if (unsubscribeNetInfo) {
      unsubscribeNetInfo();
      unsubscribeNetInfo = null;
    }
  },

  /**
   * Sequentially process the queue from first to last (FIFO)
   */
  async processQueue(): Promise<void> {
    if (isProcessing) {
      console.log('Queue sync is already running.');
      return;
    }

    const store = useOfflineStore.getState();
    if (!store.isConnected) {
      console.log('Device is offline. Queue processing suspended.');
      return;
    }

    isProcessing = true;
    store.setSyncing(true);

    try {
      while (true) {
        // Fetch queue fresh in every iteration
        const currentQueue = useOfflineStore.getState().queue;
        const nextPendingForm = currentQueue.find(
          (form) => form.status === 'Pending'
        );

        // Stop if there are no pending forms or connection drops
        if (!nextPendingForm || !useOfflineStore.getState().isConnected) {
          break;
        }

        console.log(`Processing form: ${nextPendingForm.name} (ID: ${nextPendingForm.id})`);
        const success = await this.uploadFormWithRetries(nextPendingForm);
        if (!success) {
          console.log(`Form ${nextPendingForm.id} failed upload cycle.`);
        } else {
          console.log(`Form ${nextPendingForm.id} uploaded successfully.`);
        }
      }
    } catch (error) {
      console.error('Critical error in offline sync queue:', error);
    } finally {
      isProcessing = false;
      useOfflineStore.getState().setSyncing(false);
      useOfflineStore.getState().updateFormProgress(null);
    }
  },

  /**
   * Handles individual form upload and coordinates the 3-attempt retry loop
   */
  async uploadFormWithRetries(form: FormSubmission): Promise<boolean> {
    const store = useOfflineStore.getState();
    const maxRetries = 3;

    // Set form status to Uploading
    store.updateFormStatus(form.id, 'Uploading');

    while (form.retryCount < maxRetries) {
      // Re-verify network status before starting an attempt
      if (!useOfflineStore.getState().isConnected) {
        store.updateFormStatus(form.id, 'Pending');
        return false;
      }

      try {
        await this.uploadFormFilesAndSubmit(form);
        store.updateFormStatus(form.id, 'Uploaded');
        return true;
      } catch (error: any) {
        const errorMsg = error?.message || 'Unknown network error';
        console.warn(`Upload attempt ${form.retryCount + 1} failed for form ${form.id}:`, errorMsg);

        store.incrementRetryCount(form.id);

        // Fetch refreshed status of the form to check retry progress
        const refreshedForm = useOfflineStore.getState().queue.find((f) => f.id === form.id);
        if (!refreshedForm) return false;
        form = refreshedForm;

        if (form.retryCount >= maxRetries) {
          // Persist error status details
          store.updateFormStatus(form.id, 'Failed', {
            message: `Failed after 3 attempts. Last error: ${errorMsg}`,
            response: error?.response || 'No additional response headers details available',
          });
          return false;
        }

        // Exponential backoff delay: Attempt 1 -> 2s, Attempt 2 -> 4s
        const backoffDelay = 2000 * form.retryCount;
        console.log(`Waiting ${backoffDelay}ms before retry attempt ${form.retryCount + 1}...`);
        await new Promise<void>((resolve) => setTimeout(resolve, backoffDelay));
      }
    }

    return false;
  },

  /**
   * Uploads form attachments one-by-one, tracks progress, and executes metadata POST
   */
  async uploadFormFilesAndSubmit(form: FormSubmission): Promise<any> {
    const store = useOfflineStore.getState();

    // Group all attachment types into a single flat array to index them easily
    const { images, videos, documents } = form.attachments;
    const allAttachments: { file: Attachment; type: 'image' | 'video' | 'document' }[] = [
      ...images.map((f) => ({ file: f, type: 'image' as const })),
      ...videos.map((f) => ({ file: f, type: 'video' as const })),
      ...documents.map((f) => ({ file: f, type: 'document' as const })),
    ];

    const totalFiles = allAttachments.length;
    const uploadedUrls: Record<string, string> = {};

    // Upload files sequentially to track progress accurately
    for (let i = 0; i < totalFiles; i++) {
      const item = allAttachments[i];
      const file = item.file;

      // Initialize status at 0%
      store.updateFormProgress({
        formId: form.id,
        activeFileName: file.name,
        activeFileIndex: i + 1,
        totalFiles,
        fileProgress: 0,
        overallProgress: Math.round((i / totalFiles) * 100),
      });

      // Upload file with XHR upload listener
      const fileUrl = await this.uploadSingleFileWithXHR(
        file.uri,
        file.name,
        file.type,
        'https://tmpfiles.org/api/v1/upload',
        (progress) => {
          store.updateFormProgress({
            formId: form.id,
            activeFileName: file.name,
            activeFileIndex: i + 1,
            totalFiles,
            fileProgress: progress,
            overallProgress: Math.round(((i + progress / 100) / totalFiles) * 100),
          });
        }
      );

      uploadedUrls[file.id] = fileUrl;
    }

    // After uploading attachments, submit the final JSON metadata payload
    // jsonplaceholder.typicode.com echoes submissions and is a perfect target for testing metadata uploads
    const metadataPayload = {
      title: form.name,
      body: JSON.stringify({
        description: form.description,
        category: form.category,
        email: form.email,
        phone: form.phone,
        address: form.address,
        price: form.price,
        notes: form.notes,
        submittedAt: form.submittedAt,
        attachments: uploadedUrls,
      }),
      userId: 1,
    };

    const response = await fetch('https://jsonplaceholder.typicode.com/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadataPayload),
    });

    if (!response.ok) {
      const responseText = await response.text();
      throw {
        message: `Metadata submission failed with status code ${response.status}`,
        response: responseText,
      };
    }

    return await response.json();
  },

  /**
   * Native-grade Multipart XMLHttp Upload with Progress Callbacks
   */
  uploadSingleFileWithXHR(
    uri: string,
    name: string,
    type: string,
    url: string,
    onProgress: (percent: number) => void
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);

      if (xhr.upload) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100);
            onProgress(percent);
          }
        };
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const res = JSON.parse(xhr.responseText);
            // tmpfiles.org response format: { status: 'success', data: { url: 'https://tmpfiles.org/123/name.png' } }
            let fileUrl = res.data?.url || res.url || xhr.responseText;
            if (fileUrl.includes('tmpfiles.org/')) {
              // Convert download URL to direct file download path (adds '/dl')
              fileUrl = fileUrl.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
            }
            resolve(fileUrl);
          } catch {
            resolve(xhr.responseText);
          }
        } else {
          reject({
            message: `Upload server returned error status ${xhr.status}`,
            response: xhr.responseText,
          });
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network transmission failure'));
      };

      xhr.ontimeout = () => {
        reject(new Error('Upload timeout exceeded (60s)'));
      };

      xhr.timeout = 60000; // 60s timeout

      const formData = new FormData();
      let cleanedUri = uri;
      if (!cleanedUri.startsWith('file://') && !cleanedUri.startsWith('content://')) {
        cleanedUri = `file://${cleanedUri}`;
      }

      formData.append('file', {
        uri: cleanedUri,
        name: name,
        type: type || 'application/octet-stream',
      } as any);

      xhr.send(formData);
    });
  },
};
