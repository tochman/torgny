// What the function `access` asks the database and the account service for (US-0201). The service role may
// run these functions and nobody else may (supabase/migrations/20261231090000_contributor_writing.sql,
// 20261231100000_contributor_entry.sql and 20261231140000_leaving.sql).
import type { DatabaseClient } from './feedRepository.ts';

export type Language = 'sv' | 'en';

export interface Invitation {
  /** Chosen by the page, so that the same call sent twice invites once. */
  id: string;
  name: string;
  email: string;
  language: Language;
}

/** What an editor is told about an address that is known, or about an e-mail that is not sent. */
export type NotInvited =
  | { outcome: 'refused' | 'invalid' | 'sent' | 'is_editor' | 'limit' | 'busy' | 'state_changed' }
  | {
      outcome: 'already_invited' | 'already_active' | 'was_removed';
      contributor_id: string;
      name: string;
      since: string;
    };
export type Prepared =
  | {
      outcome: 'send';
      /** The link to choose a password, or "sign in with the one you have" (entry BR2.2). Never logged. */
      mail: 'link' | 'sign_in';
      name: string;
      email: string;
      language: Language;
    }
  | NotInvited;
/** Never told to whoever asked (entry BR3.1). The id is the contributor's or the editor's. */
export type Forgotten =
  | { outcome: 'send'; email: string; language: Language; id: string }
  | { outcome: 'no_access' | 'limit' };

/** Why a link does not work is for the log only (writing NFR1.9). */
interface Refusal {
  reason: string;
  contributor_id?: string | null;
}
export type Opened =
  | { outcome: 'invitation' | 'password'; contributor_id: string | null }
  | ({ outcome: 'invalid' } & Refusal);
export type Reserved =
  | {
      outcome: 'reserved';
      purpose: 'invitation';
      contributor_id: string;
      email: string;
      /** Whether the address has an account, and whether it was made for this contributor. */
      account: 'none' | 'ours' | 'other';
      account_id: string | null;
    }
  | {
      outcome: 'reserved';
      purpose: 'password';
      /** Null for an editor. */
      contributor_id: string | null;
      email: string;
      account: 'ours';
      /** The account that the link names (entry BR3.4). */
      account_id: string;
    }
  | { outcome: 'busy'; contributor_id: string | null }
  | ({ outcome: 'invalid' } & Refusal);
export type Finished =
  { outcome: 'done' } | { outcome: 'invalid'; reason: string; may_delete: boolean };

/** Whether an erased person's account may be deleted. Fulcrum may use it too (leaving BR3.8). */
export type AccountCheck =
  { outcome: 'delete'; account_id: string } | { outcome: 'keep' | 'uncertain' };
/** What the monitor asks: whether a deletion is late, and whether nobody can know if an account is used. */
export interface AccessStatus {
  late: boolean;
  uncertain_account: boolean;
}

export interface AccessRepository {
  invite(editor: string, invitation: Invitation, fingerprint: string): Promise<Prepared>;
  resend(editor: string, contributor: string, fingerprint: string): Promise<Prepared>;
  /** Saves a link for a forgotten password, if the address has access and no limit is reached. */
  forgot(email: string, language: Language, fingerprint: string): Promise<Forgotten>;
  /** Records that the e-mail was sent, or a code for why it was not. */
  sent(fingerprint: string, failure: string | null): Promise<void>;
  open(fingerprint: string): Promise<Opened>;
  /** Takes the link for the call with this mark, for 60 seconds. */
  reserve(fingerprint: string, mark: string): Promise<Reserved>;
  finish(fingerprint: string, mark: string, account: string): Promise<Finished>;
  release(fingerprint: string, mark: string): Promise<void>;
  /** Erased people whose account is to be deleted, at most 20 (leaving BR3.8). */
  accountsToDelete(): Promise<{ contributor_id: string }[]>;
  /** Asked again directly before the account is deleted. */
  checkAccount(contributor: string): Promise<AccountCheck>;
  accountDone(contributor: string): Promise<void>;
  status(): Promise<AccessStatus>;
}

export interface AccountService {
  /** Makes an account that carries the contributor's id, or says why it was not made. */
  make(
    email: string,
    password: string,
    contributor: string,
  ): Promise<{ outcome: 'made'; id: string } | { outcome: 'refused' | 'exists' }>;
  setPassword(id: string, password: string): Promise<'done' | 'refused'>;
  /** Also done when there is no such account. */
  remove(id: string): Promise<void>;
}

interface AccountError {
  code?: string;
  status?: number;
}
/** The part of Supabase's client that is used here. */
export interface AccessClient extends DatabaseClient {
  auth: {
    admin: {
      createUser(values: {
        email: string;
        password: string;
        email_confirm: boolean;
        app_metadata: Record<string, unknown>;
      }): Promise<{ data: { user: { id: string } | null }; error: AccountError | null }>;
      updateUserById(
        id: string,
        values: { password: string },
      ): Promise<{ error: AccountError | null }>;
      deleteUser(id: string): Promise<{ error: AccountError | null }>;
    };
  };
}

export function createAccessRepository(client: DatabaseClient): AccessRepository {
  const call = async <T>(name: string, values: Record<string, unknown>): Promise<T> => {
    const { data, error } = await client.rpc(name, values);
    // Only the code: the database's own message can hold a name or an address (writing BR7.1).
    if (error) throw new Error(`database error ${error.code || 'without a code'}`);
    return data as T;
  };

  return {
    invite: (editor, { id, name, email, language }, fingerprint) =>
      call('access_invite', {
        p_editor: editor,
        p_id: id,
        p_name: name,
        p_email: email,
        p_language: language,
        p_fingerprint: fingerprint,
      }),
    resend: (editor, contributor, fingerprint) =>
      call('access_resend', {
        p_editor: editor,
        p_contributor: contributor,
        p_fingerprint: fingerprint,
      }),
    forgot: (email, language, fingerprint) =>
      call('access_forgot', { p_email: email, p_language: language, p_fingerprint: fingerprint }),
    sent: (fingerprint, failure) =>
      call('access_sent', { p_fingerprint: fingerprint, p_failure: failure }),
    open: (fingerprint) => call('access_open', { p_fingerprint: fingerprint }),
    reserve: (fingerprint, mark) =>
      call('access_reserve', { p_fingerprint: fingerprint, p_mark: mark }),
    finish: (fingerprint, mark, account) =>
      call('access_finish', { p_fingerprint: fingerprint, p_mark: mark, p_account: account }),
    release: (fingerprint, mark) =>
      call('access_release', { p_fingerprint: fingerprint, p_mark: mark }),
    accountsToDelete: () => call('access_accounts_to_delete', {}),
    checkAccount: (contributor) => call('access_account_check', { p_contributor: contributor }),
    accountDone: (contributor) => call('access_account_done', { p_contributor: contributor }),
    status: () => call('access_status', {}),
  };
}

export function createAccountService({ auth: { admin } }: AccessClient): AccountService {
  // Only the code: the service's own message can hold an address.
  const failed = ({ code, status }: AccountError) =>
    new Error(`account error ${code || status || 'without a code'}`);

  return {
    async make(email, password, contributor) {
      const { data, error } = await admin.createUser({
        email,
        password,
        // Whoever has the link has read the e-mail to this address.
        email_confirm: true,
        // In the same step as the account, and where the person cannot change it (writing BR2.6).
        app_metadata: { torgny_contributor: contributor },
      });
      if (error?.code === 'weak_password') return { outcome: 'refused' };
      if (error?.code === 'email_exists') return { outcome: 'exists' };
      if (error || !data.user) throw failed(error ?? {});
      return { outcome: 'made', id: data.user.id };
    },
    async setPassword(id, password) {
      const { error } = await admin.updateUserById(id, { password });
      if (error?.code === 'weak_password') return 'refused';
      if (error) throw failed(error);
      return 'done';
    },
    async remove(id) {
      const { error } = await admin.deleteUser(id);
      // Gone already: an earlier call did it, and its answer never arrived (leaving NFR7.98).
      if (error && error.code !== 'user_not_found' && error.status !== 404) throw failed(error);
    },
  };
}
