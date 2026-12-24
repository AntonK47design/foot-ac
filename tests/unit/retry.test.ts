import { describe, expect, it } from 'vitest';
import { retryUntilDone } from '../../src/core/retry';

describe('retryUntilDone', () => {
  it('tries again until the job works, waiting longer each time and then repeating the last delay', async () => {
    const waits: number[] = [];
    const attempts: number[] = [];
    let n = 0;
    const result = await retryUntilDone(
      () => (++n < 5 ? Promise.reject(new Error('offline')) : Promise.resolve('ok')),
      [10, 20, 30],
      (a) => attempts.push(a),
      (ms) => {
        waits.push(ms);
        return Promise.resolve();
      },
    );
    expect(result).toBe('ok');
    expect(n).toBe(5);
    expect(attempts).toEqual([1, 2, 3, 4]);
    expect(waits).toEqual([10, 20, 30, 30]);
  });

  it('does not wait or report when the first try works', async () => {
    let retries = 0;
    await retryUntilDone(() => Promise.resolve(1), [10], () => retries++, () => Promise.reject(new Error('must not wait')));
    expect(retries).toBe(0);
  });
});
