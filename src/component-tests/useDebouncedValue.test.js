import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import useDebouncedValue from '../hooks/useDebouncedValue';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe('useDebouncedValue custom Hook', () => {
  it('returns the initial value immediately', () => {
    // TODO 1:
    // Render the Hook with an initial value of 'Samsung'.
    const { result } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: 'Samsung' } }
    );
    // TODO 2:
    // Assert that result.current is 'Samsung'.
    expect(result.current).toBe('Samsung');
  });

  it('updates only after the debounce delay', () => {
    // TODO 3:
    // Render the Hook using renderHook and initialProps.
    // Start with the value 'S' and delay 300ms.
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: 'S' } }
    );

    // TODO 4:
    // Use rerender() to change the value to 'Sam'.
    rerender({ value: 'Sam' });

    // TODO 5:
    // Assert that the value is still 'S'.
    expect(result.current).toBe('S');

    // TODO 6:
    // Inside act(), advance fake timers by 299ms.
    act(() => vi.advanceTimersByTime(299));

    // Assert that the value is still 'S'.
    expect(result.current).toBe('S');

    // TODO 7:
    // Advance fake timers by another 1ms.
    // Assert that the value is now 'Sam'.
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe('Sam');
  });

  it('cancels the previous timeout when the value changes', () => {
    // TODO 8:
    // Render the Hook with an initial value of ''.
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: '' } }
    );

    // TODO 9:
    // Change the value to 'S'.
    rerender({ value: 'S' });

    // TODO 10:
    // Advance fake timers by 200ms.
    act(() => vi.advanceTimersByTime(200));

    // TODO 11:
    // Change the value to 'Sa'.
    rerender({ value: 'Sa' });

    // TODO 12:
    // Advance another 100ms.
    act(() => vi.advanceTimersByTime(100));

    // Verify the debounced value is still ''.
    // The original 300ms timeout should have been cancelled.
    expect(result.current).toBe('');

    // TODO 13:
    // Advance another 200ms.
    // Verify the debounced value is now 'Sa'.
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe('Sa');
  });

  it('updates only after the delay, with the latest value', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: '' } }
    );

    rerender({ value: 'Sam' });
    act(() => vi.advanceTimersByTime(200)); // not yet
    expect(result.current).toBe('');

    rerender({ value: 'Samsung' }); // restarts the timer
    act(() => vi.advanceTimersByTime(300));
    expect(result.current).toBe('Samsung'); // not 'SamSamsung'
  });

  it('can return to an empty string', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: 'Samsung' } }
    );

    rerender({ value: '' });
    act(() => vi.advanceTimersByTime(300));
    expect(result.current).toBe('');
  });
});
