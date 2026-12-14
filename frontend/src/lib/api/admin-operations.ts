import { api } from './client';

export const AdminOpsAPI = {
  revokeAllStudentSessions: async (): Promise<{ sessions_revoked: number; students_count: number }> => {
    const { data } = await api.post<{ sessions_revoked: number; students_count: number }>(
      '/admin/impersonate/sessions/revoke-all-students',
    );
    return data;
  },

  getStudentProfile: async <T = unknown>(
    studentId: string,
    params?: { include_labs?: boolean },
  ): Promise<T> => {
    const { data } = await api.get<T>(`/admin/students/${studentId}`, { params });
    return data;
  },

  getStudentLabs: async <T = unknown>(studentId: string): Promise<T> => {
    const { data } = await api.get<T>(`/admin/students/${studentId}/labs`);
    return data;
  },

  resetStudentTelegram: async (studentId: string): Promise<void> => {
    await api.post(`/admin/students/${studentId}/reset-telegram`);
  },

  resetStudentSocial: async (studentId: string, platform: string): Promise<void> => {
    await api.post(`/admin/students/${studentId}/reset-social?platform=${platform}`);
  },

  listAdminSubjects: async <T = unknown>(): Promise<T> => {
    const { data } = await api.get<T>('/admin/subjects/');
    return data;
  },

  getNotificationSettings: async <T = unknown>(): Promise<T> => {
    const { data } = await api.get<T>('/student/notifications/settings');
    return data;
  },

  updateNotificationSettings: async (settings: unknown): Promise<void> => {
    await api.put('/student/notifications/settings', settings);
  },

  getPublicLab: async <T = unknown>(code: string): Promise<T> => {
    const { data } = await api.get<T>(`/labs/view/${code}`);
    return data;
  },
};
