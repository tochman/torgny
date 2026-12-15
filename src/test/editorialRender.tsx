import type { ReactElement } from 'react';
import { vi } from 'vitest';
import { type Session, SessionContext } from '../editorial/sessionContext';
import { type RenderOptions, renderWithProviders } from './render';

/** Renders a part of the editor tool as it is for a signed-in editor. */
export function renderAsEditor(element: ReactElement, options?: RenderOptions) {
  const session: Session = { name: 'Anna', signOut: vi.fn(), run: (request) => request };
  return renderWithProviders(<SessionContext value={session}>{element}</SessionContext>, options);
}

/** A successful answer from the resource. */
export const answered = <T,>(data: T) => Promise.resolve({ ok: true as const, data });
/** A failed one. */
export const failed = <E extends string>(error: E) =>
  Promise.resolve({ ok: false as const, error });
