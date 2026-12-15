// Lets a page look at the browser's back and forward buttons before the router does. Browsers call
// popstate listeners on window in the order they were added, also capturing ones, so this must be
// loaded before the router starts: App.tsx imports it.
type Guard = (event: PopStateEvent) => void;

let guard: Guard | undefined;

window.addEventListener('popstate', (event) => guard?.(event));

/** The guard can keep the event from the router with stopImmediatePropagation. */
export function setBackGuard(next: Guard | undefined): void {
  guard = next;
}
