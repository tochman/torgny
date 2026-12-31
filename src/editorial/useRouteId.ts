import { useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { NEW_ARTICLE } from './paths';

/**
 * The id of what is written at this address. Something new gets its id here, so that it is the same before
 * and after its first save, when the address changes from "ny" to the id without anything on the page
 * starting over. Null for the moment before a new id is made.
 */
export function useRouteId(): { id: string; isNew: boolean } | null {
  const { id = '' } = useParams();
  const { key } = useLocation();
  const [created, setCreated] = useState({ key: '', id: '' });
  const isNew = id === NEW_ARTICLE;
  if (isNew && created.key !== key) {
    setCreated({ key, id: crypto.randomUUID() });
    return null;
  }
  return { id: isNew ? created.id : id, isNew };
}
