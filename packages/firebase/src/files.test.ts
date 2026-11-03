import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { FileStorage } from '@nexs/core';
import { InMemoryFileStorage } from '@nexs/core/adapters';
import { openFirebase } from './app';
import { CloudFileStorage } from './files';
import { emulatorUp } from './test-support';

function fileStorageContract(make: () => FileStorage) {
  let files: FileStorage;
  let key: string;
  beforeEach(() => {
    files = make();
    key = `references/${randomUUID()}.png`;
  });

  it('returns the bytes and content type that were put', async () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 255]);
    await files.put(key, bytes, 'image/png');
    expect(await files.get(key)).toEqual({ bytes, contentType: 'image/png' });
  });

  it('returns null for a file that is not there', async () => {
    expect(await files.get(`references/${randomUUID()}.png`)).toBeNull();
  });

  it('says whether a file exists', async () => {
    expect(await files.exists(key)).toBe(false);
    await files.put(key, new Uint8Array([1]), 'image/png');
    expect(await files.exists(key)).toBe(true);
  });

  it('keeps a multi-megabyte file intact', async () => {
    const big = Uint8Array.from({ length: 2 * 1024 * 1024 }, (_, i) => i % 256);
    await files.put(key, big, 'image/jpeg');
    const found = await files.get(key);
    expect(found?.contentType).toBe('image/jpeg');
    expect(Buffer.compare(found!.bytes, big)).toBe(0);
  });
}

describe('InMemoryFileStorage', () => {
  fileStorageContract(() => new InMemoryFileStorage());
});

describe.skipIf(!emulatorUp)('CloudFileStorage', () => {
  fileStorageContract(() => new CloudFileStorage(openFirebase().bucket));
});
