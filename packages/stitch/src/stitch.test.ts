import { describe, expect, it } from 'vitest';
import { STITCH_PACKAGE } from './index';

describe('@nexs/stitch', () => {
  it('loads', () => {
    expect(STITCH_PACKAGE).toBe('@nexs/stitch');
  });
});
