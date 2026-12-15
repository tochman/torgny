import { afterEach, describe, expect, it, vi } from 'vitest';
import { setBackGuard } from './backGuard';

const goBack = () => window.dispatchEvent(new PopStateEvent('popstate'));

describe('the guard for the back button (editor tool FR3.6)', () => {
  const router = vi.fn();
  // Added after the guard's own listener, as the router's is.
  window.addEventListener('popstate', router);
  afterEach(() => {
    setBackGuard(undefined);
    router.mockClear();
  });

  it('runs before the router and can stop it', () => {
    setBackGuard((event) => event.stopImmediatePropagation());
    goBack();
    expect(router).not.toHaveBeenCalled();
  });

  it('leaves the router alone when there is no guard, or when the guard lets it through', () => {
    goBack();
    const guard = vi.fn();
    setBackGuard(guard);
    goBack();
    expect(guard).toHaveBeenCalledOnce();
    expect(router).toHaveBeenCalledTimes(2);
  });
});
