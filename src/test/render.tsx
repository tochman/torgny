import { render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { type InitialEntry, MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageProvider';

export interface RenderOptions {
  /** Initial address, with what was sent along to it if that matters. */
  path?: InitialEntry;
  /** Route pattern for the element, e.g. "/articles/:slug". */
  route?: string;
}

/**
 * Renders inside the language provider and a memory router, as the app does. The
 * providers are a wrapper, so `rerender` keeps them (and the router's address).
 */
export function renderWithProviders(
  element: ReactElement,
  { path = '/', route }: RenderOptions = {},
) {
  function Providers({ children }: { children: ReactNode }) {
    return (
      <LanguageProvider>
        <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
      </LanguageProvider>
    );
  }
  const ui = route ? (
    <Routes>
      <Route path={route} element={element} />
    </Routes>
  ) : (
    element
  );
  return render(ui, { wrapper: Providers });
}

/** Stubs `matchMedia`, answering `matches` for the reduced-motion query. */
export function stubReducedMotion(reduced: boolean) {
  const listeners = new Set<() => void>();
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? reduced : false,
    media: query,
    onchange: null,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
