import { api } from './client';

export interface ParseSchedulePayload {
  teacher_name: string;
  start_date: string;
  end_date?: string;
}

export const ScheduleAdminAPI = {
  parseSchedule: async <T = { lessons_created: number; groups_created: number }>(
    payload: ParseSchedulePayload,
  ): Promise<T> => {
    const { data } = await api.post<T>('/admin/schedule/parse', payload);
    return data;
  },

  updateLesson: async (lessonId: string, payload: Record<string, unknown>): Promise<void> => {
    await api.patch(`/admin/lessons/${lessonId}`, payload);
  },

  getParserConfig: async <T = unknown>(): Promise<T | null> => {
    const { data } = await api.get<T | null>('/admin/schedule/parser-config');
    return data;
  },

  saveParserConfig: async <T = unknown>(config: unknown): Promise<T> => {
    const { data } = await api.post<T>('/admin/schedule/parser-config', config);
    return data;
  },

  parseNow: async <T = unknown>(): Promise<T> => {
    const { data } = await api.post<T>('/admin/schedule/parse-now');
    return data;
  },

  resolveConflict: async (conflictId: string, action: 'accept' | 'reject'): Promise<void> => {
    await api.post(`/admin/schedule/conflicts/${conflictId}/resolve`, { action });
  },

  resolveAllConflicts: async (action: 'accept' | 'reject'): Promise<void> => {
    await api.post('/admin/schedule/conflicts/resolve-all', { action });
  },
};
