import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// The tests' browser asks for Swedish. jsdom's own answer is en-US, which would give an English site
// (US-0104 FR1.2).
Object.defineProperty(navigator, 'languages', {
  configurable: true,
  get: () => ['sv-SE', 'sv'],
});

afterEach(() => {
  cleanup();
  // Each test starts with no stored interface language (Swedish by the browser's language).
  if (typeof window !== 'undefined') window.localStorage.clear();
});
