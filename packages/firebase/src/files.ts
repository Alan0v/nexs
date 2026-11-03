import type { FileStorage } from '@nexs/core';
import type { Bucket } from './app';

const isNotFound = (error: unknown) => typeof error === 'object' && error !== null && 'code' in error && error.code === 404;

/** Shopper uploads in Cloud Storage. Never public: the storage rules deny all clients and the app serves files itself. */
export class CloudFileStorage implements FileStorage {
  constructor(private readonly bucket: Bucket) {}

  async put(key: string, bytes: Uint8Array, contentType: string) {
    await this.bucket.file(key).save(Buffer.from(bytes), { contentType, resumable: false });
  }

  async get(key: string) {
    const file = this.bucket.file(key);
    try {
      const [[bytes], [metadata]] = await Promise.all([file.download(), file.getMetadata()]);
      return { bytes: new Uint8Array(bytes), contentType: metadata.contentType ?? 'application/octet-stream' };
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  }

  async exists(key: string) {
    const [found] = await this.bucket.file(key).exists();
    return found;
  }
}
