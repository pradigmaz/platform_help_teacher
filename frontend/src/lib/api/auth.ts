import { api } from './client';
import { buildAuthFingerprintHeaders } from './fingerprint-auth';
import type { AuthResponse, User } from './types';

export interface AuthStatusResponse {
  authenticated: boolean;
  user: User | null;
}

export interface AuthModeResponse {
  app_mode: 'full' | 'local_teacher';
  local_login_enabled: boolean;
}

export const AuthAPI = {
  login: async (
    otp: string,
    rememberDevice: boolean = false,
    forceSessionCookie: boolean = false,
  ) => {
    const { data } = await api.post<AuthResponse>('/auth/otp', {
      otp,
      remember_device: rememberDevice,
      force_session_cookie: forceSessionCookie,
    }, {
      headers: buildAuthFingerprintHeaders(),
    });
    return data;
  },

  devLogin: async (rememberDevice: boolean = true) => {
    const { data } = await api.post<AuthResponse>('/auth/dev-login', { remember_device: rememberDevice }, {
      headers: buildAuthFingerprintHeaders(),
    });
    return data;
  },
  
  logout: async () => {
    await api.post('/auth/logout');
  },

  status: async () => {
    const { data } = await api.get<AuthStatusResponse>('/auth/status');
    return data;
  },

  mode: async () => {
    const { data } = await api.get<AuthModeResponse>('/auth/mode');
    return data;
  },

  me: async () => {
    const { data } = await api.get<User>('/users/me');
    return data;
  }
};
