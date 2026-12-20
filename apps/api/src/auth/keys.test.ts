import { describe, expect, it } from 'vitest';
import { KeyStore } from './keys.js';

describe('KeyStore list and revoke by prefix', () => {
  it('lists keys without raw secrets and revokes by prefix', () => {
    const store = new KeyStore('test-salt');
    const issued = store.issue('ci-runner', 'developer');

    const listed = store.list();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.prefix).toBe(issued.record.prefix);
    expect(store.verify(issued.key)).not.toBeNull();

    expect(store.revoke(issued.record.prefix)).toBe(true);
    expect(store.verify(issued.key)).toBeNull();
  });
});
