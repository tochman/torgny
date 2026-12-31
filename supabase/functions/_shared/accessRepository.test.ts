import { describe, expect, it, vi } from 'vitest';
import {
  type AccessClient,
  createAccessRepository,
  createAccountService,
} from './accessRepository';

type Admin = AccessClient['auth']['admin'];

function client(data: unknown = null, error: { code?: string } | null = null) {
  const rpc = vi.fn<AccessClient['rpc']>(async () => ({ data, error }));
  const admin = {
    createUser: vi.fn<Admin['createUser']>(async () => ({
      data: { user: { id: 'account-1' } },
      error: null,
    })),
    updateUserById: vi.fn<Admin['updateUserById']>(async () => ({ error: null })),
    deleteUser: vi.fn<Admin['deleteUser']>(async () => ({ error: null })),
  };
  return { rpc, admin, auth: { admin } };
}

describe('accessRepository (US-0201)', () => {
  it('asks the database with the names of its values', async () => {
    const { rpc } = client();
    const repository = createAccessRepository({ rpc });
    await repository.invite(
      'editor-1',
      { id: 'c-1', name: 'Karin', email: 'karin@example.org', language: 'sv' },
      'f',
    );
    await repository.resend('editor-1', 'c-1', 'f');
    await repository.forgot('karin@example.org', 'en', 'f');
    await repository.sent('f', 'http_500');
    await repository.open('f');
    await repository.reserve('f', 'm');
    await repository.finish('f', 'm', 'account-1');
    await repository.release('f', 'm');
    await repository.accountsToDelete();
    await repository.checkAccount('c-1');
    await repository.accountDone('c-1');
    await repository.status();
    expect(rpc.mock.calls).toEqual([
      [
        'access_invite',
        {
          p_editor: 'editor-1',
          p_id: 'c-1',
          p_name: 'Karin',
          p_email: 'karin@example.org',
          p_language: 'sv',
          p_fingerprint: 'f',
        },
      ],
      ['access_resend', { p_editor: 'editor-1', p_contributor: 'c-1', p_fingerprint: 'f' }],
      ['access_forgot', { p_email: 'karin@example.org', p_language: 'en', p_fingerprint: 'f' }],
      ['access_sent', { p_fingerprint: 'f', p_failure: 'http_500' }],
      ['access_open', { p_fingerprint: 'f' }],
      ['access_reserve', { p_fingerprint: 'f', p_mark: 'm' }],
      ['access_finish', { p_fingerprint: 'f', p_mark: 'm', p_account: 'account-1' }],
      ['access_release', { p_fingerprint: 'f', p_mark: 'm' }],
      ['access_accounts_to_delete', {}],
      ['access_account_check', { p_contributor: 'c-1' }],
      ['access_account_done', { p_contributor: 'c-1' }],
      ['access_status', {}],
    ]);
  });

  it('gives what the database answers, and only the code of an error', async () => {
    const answer = { outcome: 'busy' };
    expect(await createAccessRepository(client(answer)).open('f')).toEqual(answer);
    const error = { code: '22023', message: 'karin@example.org' };
    await expect(createAccessRepository(client(null, error)).open('f')).rejects.toThrow(
      /^database error 22023$/,
    );
  });
});

describe('the account service (US-0201)', () => {
  it('makes an account with its mark in one step (BR2.6)', async () => {
    const around = client();
    expect(
      await createAccountService(around).make('karin@example.org', 'lösenordet är långt', 'c-1'),
    ).toEqual({ outcome: 'made', id: 'account-1' });
    expect(around.admin.createUser).toHaveBeenCalledExactlyOnceWith({
      email: 'karin@example.org',
      password: 'lösenordet är långt',
      email_confirm: true,
      app_metadata: { torgny_contributor: 'c-1' },
    });
  });

  it.each([
    ['weak_password', 'refused'],
    ['email_exists', 'exists'],
  ])('says why it was not made: %s', async (code, outcome) => {
    const around = client();
    around.admin.createUser.mockResolvedValue({ data: { user: null }, error: { code } });
    expect(await createAccountService(around).make('a', 'b', 'c')).toEqual({ outcome });
  });

  it('sets a password and removes an account', async () => {
    const around = client();
    const accounts = createAccountService(around);
    expect(await accounts.setPassword('account-1', 'nytt')).toBe('done');
    expect(around.admin.updateUserById).toHaveBeenCalledExactlyOnceWith('account-1', {
      password: 'nytt',
    });
    around.admin.updateUserById.mockResolvedValue({ error: { code: 'weak_password' } });
    expect(await accounts.setPassword('account-1', 'nytt')).toBe('refused');
    await accounts.remove('account-1');
    expect(around.admin.deleteUser).toHaveBeenCalledExactlyOnceWith('account-1');
  });

  it.each([{ code: 'user_not_found' }, { status: 404 }])(
    'an account that is gone already is removed: %o (leaving NFR7.98)',
    async (error) => {
      const around = client();
      around.admin.deleteUser.mockResolvedValue({ error });
      await expect(createAccountService(around).remove('a')).resolves.toBeUndefined();
    },
  );

  it('gives only the code when it fails', async () => {
    const around = client();
    const accounts = createAccountService(around);
    const error = { status: 503, message: 'karin@example.org' };
    around.admin.createUser.mockResolvedValue({ data: { user: null }, error });
    around.admin.updateUserById.mockResolvedValue({ error });
    around.admin.deleteUser.mockResolvedValue({ error: {} });
    await expect(accounts.make('a', 'b', 'c')).rejects.toThrow(/^account error 503$/);
    await expect(accounts.setPassword('a', 'b')).rejects.toThrow(/^account error 503$/);
    await expect(accounts.remove('a')).rejects.toThrow(/^account error without a code$/);
  });
});
