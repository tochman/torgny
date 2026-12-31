import { describe, expect, it, vi } from 'vitest';
import { createPicturesRepository } from './picturesRepository';

function setUp({ rpc = {}, download = {}, remove = {} } = {}) {
  const calls = {
    rpc: vi.fn(async () => ({ data: null, error: null, ...rpc })),
    download: vi.fn(async () => ({ data: null, error: null, ...download })),
    remove: vi.fn(async () => ({ data: null, error: null, ...remove })),
  };
  const from = vi.fn(() => calls);
  const repository = createPicturesRepository({ rpc: calls.rpc, storage: { from } });
  return { ...calls, from, repository };
}

describe('picturesRepository', () => {
  it('asks the database whether a picture is public', async () => {
    const { repository, rpc } = setUp({ rpc: { data: true } });
    expect(await repository.isPublic('text', 'picture.jpg')).toBe(true);
    expect(rpc).toHaveBeenCalledWith('public_picture', {
      p_text: 'text',
      p_picture: 'picture.jpg',
    });
    expect(await setUp().repository.isPublic('text', 'picture.jpg')).toBe(false);
  });

  it('fetches a file from the closed storage', async () => {
    const data = new Blob(['x']);
    const { repository, from, download } = setUp({ download: { data } });
    expect(await repository.file('text', 'picture.jpg')).toBe(data);
    expect(from).toHaveBeenCalledWith('contributor-pictures');
    expect(download).toHaveBeenCalledWith('text/picture.jpg');
  });

  it.each([{ status: 400, statusCode: '404' }, { status: 404 }])(
    'knows a file that is not there from a fault: %o',
    async (error) => {
      expect(await setUp({ download: { error } }).repository.file('a', 'b.jpg')).toBeNull();
    },
  );

  it('gives only the code of a fault, never a name', async () => {
    const failing = setUp({
      rpc: { error: { code: '57014', message: 'secret' } },
      download: { error: { status: 500, message: 'secret' } },
      remove: { error: { message: 'secret' } },
    }).repository;
    await expect(failing.late()).rejects.toThrow(/^database error 57014$/);
    await expect(failing.file('a', 'b.jpg')).rejects.toThrow(/^storage error 500$/);
    await expect(failing.remove(['a'])).rejects.toThrow(/^storage error without a code$/);
  });

  it('begins, deletes and records a cleaning', async () => {
    const due = { run: 3, names: ['a', 'b'] };
    expect(await setUp({ rpc: { data: due } }).repository.begin()).toEqual(due);
    expect(await setUp().repository.begin()).toBeNull();
    const { repository, from, remove, rpc } = setUp({ remove: { data: [{}, {}] } });
    expect(await repository.remove(['a', 'b'])).toBe(2);
    expect(from).toHaveBeenLastCalledWith('contributor-pictures');
    expect(await repository.removeImages(['c'])).toBe(2);
    expect(from).toHaveBeenLastCalledWith('images');
    expect(remove.mock.calls).toEqual([[['a', 'b']], [['c']]]);
    await repository.finish(3, 2);
    expect(rpc).toHaveBeenCalledWith('pictures_deleted', { p_run: 3, p_files: 2 });
    expect(await setUp({ rpc: { data: true } }).repository.late()).toBe(true);
  });
});
