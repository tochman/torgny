import type { ReactElement } from 'react';
import { vi } from 'vitest';
import { type Session, SessionContext } from '../editorial/sessionContext';
import { type RenderOptions, renderWithProviders } from './render';

/** Renders a part of the editor tool as it is for a signed-in editor. */
export function renderAsEditor(element: ReactElement, options?: RenderOptions) {
  const session: Session = {
    name: 'Anna',
    signOut: vi.fn(),
    recheck: vi.fn(),
    run: (request) => request,
  };
  return renderWithProviders(<SessionContext value={session}>{element}</SessionContext>, options);
}

/** The same for a signed-in contributor (US-0201). */
export function renderAsContributor(
  element: ReactElement,
  options?: RenderOptions,
  recheck: Session['recheck'] = vi.fn(),
) {
  const session: Session = {
    name: 'Nils',
    contributorId: 'c-9',
    byline: { name: 'Nils Prov' },
    signOut: vi.fn(),
    recheck,
    run: (request) => request,
  };
  return renderWithProviders(<SessionContext value={session}>{element}</SessionContext>, options);
}

/** A successful answer from the resource. */
export const answered = <T,>(data: T) => Promise.resolve({ ok: true as const, data });
/** A failed one. */
export const failed = <E extends string>(error: E) =>
  Promise.resolve({ ok: false as const, error });
