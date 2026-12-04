import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchProducts } from '../api/products';
import useProductSearch from '../hooks/useProductSearch';

// Replace the real API function with a mock.
vi.mock('../api/products', () => ({
  fetchProducts: vi.fn()
}));

describe('useProductSearch — cancellation', () => {
  beforeEach(() => {
    // Reset recorded calls so each test counts from zero.
    vi.resetAllMocks();
  });

  it('aborts an in-flight request on unmount', () => {
    let capturedSignal;

    fetchProducts.mockImplementation(signal => {
      // Save the signal supplied by the Hook.
      capturedSignal = signal;

      // Return a Promise that never settles,
      // simulating a pending network request.
      return new Promise(() => {});
    });

    // Render the Hook; the effect runs and starts the request.
    const { unmount } = renderHook(() => useProductSearch());

    // The Hook made exactly one request and passed it an AbortSignal.
    expect(fetchProducts).toHaveBeenCalledTimes(1);
    expect(capturedSignal).toBeInstanceOf(AbortSignal);

    // While the request is pending, it has not been cancelled.
    expect(capturedSignal.aborted).toBe(false);

    // Unmounting runs the effect cleanup, which calls controller.abort().
    unmount();

    // The in-flight request has now been cancelled.
    expect(capturedSignal.aborted).toBe(true);
  });

  it('aborts the previous request when retry() starts a new one', () => {
    const signals = [];

    fetchProducts.mockImplementation(signal => {
      // Record every signal, one per request.
      signals.push(signal);
      return new Promise(() => {});
    });

    const { result, unmount } = renderHook(() => useProductSearch());

    // First request is in flight.
    expect(fetchProducts).toHaveBeenCalledTimes(1);
    expect(signals[0].aborted).toBe(false);

    // retry() updates state, so wrap it in act() to flush the re-render
    // and the effect cleanup + re-run.
    act(() => {
      result.current.retry();
    });

    // A second request started with a fresh signal...
    expect(fetchProducts).toHaveBeenCalledTimes(2);
    expect(signals[1]).not.toBe(signals[0]);

    // ...the first request was cancelled, and the new one is still live.
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);

    // Unmounting cancels the latest request too.
    unmount();
    expect(signals[1].aborted).toBe(true);
  });

  it('ignores an older response that resolves after a newer one', async () => {
    let resolveFirst;
    let resolveSecond;

    // Deferred Promises: each one settles only when the test calls its
    // resolver. They also ignore the AbortSignal, simulating an operation
    // that can't be cancelled and still produces a result.
    fetchProducts
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            resolveFirst = resolve;
          })
      )
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            resolveSecond = resolve;
          })
      );

    // Render the Hook; request 1 starts.
    const { result } = renderHook(() => useProductSearch());

    // Retry; request 1's effect is cleaned up (ignore = true) and request 2 starts.
    act(() => {
      result.current.retry();
    });

    expect(fetchProducts).toHaveBeenCalledTimes(2);

    // The newer request (2) finishes first.
    await act(async () => {
      resolveSecond([{ id: 2, title: 'Laptop' }]);
    });

    expect(result.current.status).toBe('success');
    expect(result.current.products).toEqual([{ id: 2, title: 'Laptop' }]);

    // The obsolete request (1) finishes late, despite being aborted.
    await act(async () => {
      resolveFirst([{ id: 1, title: 'Phone' }]);
    });

    // The ignore flag stopped the stale Phone result from overwriting Laptop.
    expect(result.current.status).toBe('success');
    expect(result.current.products).toEqual([{ id: 2, title: 'Laptop' }]);
  });

  it('ignores an older request that rejects after a newer one succeeds', async () => {
    let rejectFirst;
    let resolveSecond;

    // Request 1 can only fail; request 2 can only succeed.
    // Neither listens to the AbortSignal.
    fetchProducts
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject;
          })
      )
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            resolveSecond = resolve;
          })
      );

    // Render the Hook; request 1 starts.
    const { result } = renderHook(() => useProductSearch());

    // Retry; request 1's effect is cleaned up (ignore = true) and request 2 starts.
    act(() => {
      result.current.retry();
    });

    expect(fetchProducts).toHaveBeenCalledTimes(2);

    // The newer request (2) succeeds first.
    await act(async () => {
      resolveSecond([{ id: 2, title: 'Laptop' }]);
    });

    expect(result.current.status).toBe('success');
    expect(result.current.products).toEqual([{ id: 2, title: 'Laptop' }]);

    // The obsolete request (1) fails late with an ordinary error,
    // not an AbortError, so only the ignore flag can stop it.
    await act(async () => {
      rejectFirst(new Error('HTTP error: 500'));
    });

    // The stale error did not replace the successful result.
    expect(result.current.status).toBe('success');
    expect(result.current.error).toBe('');
    expect(result.current.products).toEqual([{ id: 2, title: 'Laptop' }]);
  });
});
