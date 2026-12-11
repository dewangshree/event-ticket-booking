import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { refreshAfterWrite } from './refresh-after-write';

describe('refreshAfterWrite', () => {
  it('does not keep data read before a write, even from a query that is still loading', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let serverValue = 'before write';
    let release = () => {};
    const slowFirstRead = new Promise<void>((resolve) => (release = resolve));
    let reads = 0;

    // An active query whose first request reads the old value but answers only after the write.
    const observer = new QueryObserver(client, {
      queryKey: ['events', 'list'],
      queryFn: async () => {
        reads += 1;
        const value = serverValue;
        if (reads === 1) await slowFirstRead;
        return value;
      },
    });
    const unsubscribe = observer.subscribe(() => {});
    await Promise.resolve();
    expect(reads).toBe(1);

    serverValue = 'after write';
    const refreshing = refreshAfterWrite(client, [['events']]);
    release();
    await refreshing;

    expect(client.getQueryData(['events', 'list'])).toBe('after write');
    unsubscribe();
    client.clear();
  });
});
