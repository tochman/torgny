// Contact resource: sends a message from the contact form (US-1013). What was written, and the name and
// address, are never logged.
import type { ContactMessage } from '../../supabase/functions/_shared/contactMessage.ts';
import { getSupabaseClient } from './supabaseClient';

/** A visitor is never left waiting for longer than this (NFR4). */
const TIMEOUT_MS = 15_000;

export type ContactResult = 'received' | 'limit' | 'failed';

/** What tells a visitor from a robot (FR4.1). */
export interface RobotCheck {
  /** The content of the hidden field, which a person leaves empty. */
  website: string;
  /** Milliseconds from when the form was shown. */
  elapsed: number;
}

/** Says how it went, and never throws: anything but a clear answer means that it failed (FR2.3). */
export async function sendContactMessage(
  message: ContactMessage,
  check: RobotCheck,
): Promise<ContactResult> {
  try {
    const { data, error } = await getSupabaseClient().functions.invoke<unknown>('contact', {
      body: { action: 'send', ...message, ...check },
      timeout: TIMEOUT_MS,
    });
    if (error) throw error;
    const outcome = (data as { outcome?: unknown } | null)?.outcome;
    if (outcome === 'received' || outcome === 'limit') return outcome;
    throw new Error('unknown answer');
  } catch (error) {
    console.error('[contactResource] the message was not sent', error);
    return 'failed';
  }
}
