import { api } from './client';
import type { LinkVkResponse, RelinkTelegramResponse, User } from './types';

export interface UpdateMePayload {
  full_name?: string;
  onboarding_completed?: boolean;
}

export const UsersAPI = {
  getMe: async <T = User>(): Promise<T> => {
    const { data } = await api.get<T>('/users/me');
    return data;
  },

  updateMe: async (payload: UpdateMePayload): Promise<User> => {
    const { data } = await api.patch<User>('/users/me', payload);
    return data;
  },

  relinkTelegram: async (): Promise<RelinkTelegramResponse> => {
    const { data } = await api.post<RelinkTelegramResponse>('/users/me/relink-telegram');
    return data;
  },

  linkVk: async (): Promise<LinkVkResponse> => {
    const { data } = await api.post<LinkVkResponse>('/users/me/link-vk');
    return data;
  },
};
