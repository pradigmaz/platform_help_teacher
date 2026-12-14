import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api } from '../client';
import { UsersAPI } from '../users';
import { AuthAPI } from '../auth';
import { AdminAPI } from '../admin';
import { StudentAPI } from '../student';
import LecturesAPI, { PublicLecturesAPI } from '../lectures';

vi.mock('../client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
  publicApi: {
    get: vi.fn(),
  },
}));

describe('UsersAPI & LecturesAPI consolidation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('UsersAPI.getMe calls GET /users/me', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { id: '1' } });
    const res = await UsersAPI.getMe();
    expect(api.get).toHaveBeenCalledWith('/users/me');
    expect(res).toEqual({ id: '1' });
  });

  it('UsersAPI.updateMe calls PATCH /users/me', async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({ data: { id: '1', full_name: 'Test' } });
    const res = await UsersAPI.updateMe({ full_name: 'Test' });
    expect(api.patch).toHaveBeenCalledWith('/users/me', { full_name: 'Test' });
    expect(res).toEqual({ id: '1', full_name: 'Test' });
  });

  it('AuthAPI.me, AdminAPI.getProfile, AdminAPI/StudentAPI relinkTelegram & linkVk delegate to /users/me*', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { id: '1' } });
    vi.mocked(api.post).mockResolvedValue({ data: { ok: true } });

    await AuthAPI.me();
    await AdminAPI.getProfile();
    await AdminAPI.relinkTelegram();
    await StudentAPI.relinkTelegram();
    await AdminAPI.linkVk();
    await StudentAPI.linkVk();

    expect(api.get).toHaveBeenNthCalledWith(1, '/users/me');
    expect(api.get).toHaveBeenNthCalledWith(2, '/users/me');
    expect(api.post).toHaveBeenNthCalledWith(1, '/users/me/relink-telegram');
    expect(api.post).toHaveBeenNthCalledWith(2, '/users/me/relink-telegram');
    expect(api.post).toHaveBeenNthCalledWith(3, '/users/me/link-vk');
    expect(api.post).toHaveBeenNthCalledWith(4, '/users/me/link-vk');
  });

  it('LecturesAPI and PublicLecturesAPI are exported from @/lib/api/lectures', () => {
    expect(LecturesAPI).toBeDefined();
    expect(PublicLecturesAPI).toBeDefined();
  });
});
