import { createContext, useContext } from 'react';
import type { Result } from '../domain/article';
import type { EditorialError } from '../resources/editorialResource';
import type { Byline } from './contributorModel';

export interface Session {
  /** The signed-in person's name. */
  name: string;
  /** Only for a contributor. Everything they save says whose it is (writing NFR1.14). */
  contributorId?: string;
  /** Only for a contributor: what readers see as the writer of their texts. */
  byline?: Byline;
  signOut: () => void;
  /** Asks again who this is: something was refused because there are new terms to accept (entry W2). */
  recheck: () => Promise<void>;
  /**
   * Waits for an answer from the resource, and shows the sign-in form or the page for accounts
   * without access when the answer says so. Every request in the tool goes through here.
   */
  run: <T>(request: Promise<Result<T, EditorialError>>) => Promise<Result<T, EditorialError>>;
}

export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession is used outside SessionProvider.');
  return session;
}
