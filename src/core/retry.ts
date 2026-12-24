/** How long to wait before each new try: the last delay repeats, so it never gives up. */
export type RetryDelays = readonly [number, ...number[]];

/**
 * Runs `job` until it succeeds. For downloads the game can't start without: on a flaky connection a player waits a
 * little longer instead of being stuck on the loading bar for good.
 */
export async function retryUntilDone<T>(
  job: () => Promise<T>,
  delaysMs: RetryDelays,
  onRetry?: (attempt: number, error: unknown) => void,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await job();
    } catch (e) {
      onRetry?.(attempt, e);
      await sleep(delaysMs[Math.min(attempt, delaysMs.length) - 1] ?? delaysMs[0]);
    }
  }
}
