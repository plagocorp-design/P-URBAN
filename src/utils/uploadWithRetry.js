import { uploadBytesResumable, getDownloadURL } from 'firebase/storage';

// Upload with retries using resumable uploads and exponential backoff.
// Returns an object: { url, snapshot }
export async function uploadWithRetry(storageRef, fileOrBlob, metadata = {}, { maxRetries = 3, baseDelayMs = 500 } = {}) {
  let attempt = 0;
  const doUpload = () => new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, fileOrBlob, metadata);
    task.on('state_changed',
      undefined,
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({ url, snapshot: task.snapshot });
        } catch {
          // If getDownloadURL fails, still resolve with snapshot; caller may persist path-only
          resolve({ url: null, snapshot: task.snapshot });
        }
      }
    );
  });

  while (true) {
    try {
      return await doUpload();
    } catch (err) {
      attempt += 1;
      if (attempt > maxRetries) throw err;
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}
