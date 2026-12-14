import { api } from './client';
import type { JournalViewResponse } from './types';

export interface JournalViewParams {
  group_id?: string;
  subject_id?: string;
  lesson_type?: string;
  week_start: string;
  week_end: string;
  attestation_period: 'all' | 'first' | 'second';
  academic_year: number;
  semester: 1 | 2;
  semester_start_date?: string | null;
  lesson_id?: string | null;
  include_attestation_scores?: boolean;
}

export interface SemesterInfoResponse {
  semester_start_date: string | null;
  academic_year: number;
  semester: 1 | 2;
}

export interface JournalExportQuery {
  group_id: string;
  subgroup?: 1 | 2;
  student_id?: string;
  period_type?: string;
  period_value?: string;
  format?: string;
  include_attendance?: boolean;
  include_grades?: boolean;
}

export interface JournalStatsQuery {
  group_id: string;
  start_date: string;
  end_date: string;
  subject_id?: string;
}

export interface JournalGradesQuery {
  lesson_ids: string[];
}

export interface JournalGradeUpsertPayload {
  lesson_id: string;
  student_id: string;
  grade: number;
  work_number?: number | null;
}

export interface JournalGradeDeleteQuery {
  lesson_id: string;
  student_id: string;
}

export interface JournalAttendanceQuery {
  group_id: string;
  lesson_ids: string[];
}

export interface JournalAttendanceBulkPayload {
  lesson_id: string;
  records: Array<{ student_id: string; status: string }>;
}

export interface JournalAttendanceDeleteQuery {
  lesson_id: string;
  student_id: string;
}

export const JournalAPI = {
  getView: async (params: JournalViewParams) => {
    const sanitizedParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== null)
    );
    const { data } = await api.get<JournalViewResponse>('/admin/journal/view', { params: sanitizedParams });
    return data;
  },

  getSemesterInfo: async (): Promise<SemesterInfoResponse> => {
    const { data } = await api.get<SemesterInfoResponse>('/public/semester-info');
    return data;
  },

  exportJournal: async (params: JournalExportQuery) => {
    return api.get<Blob>('/admin/journal/export', {
      params,
      responseType: 'blob',
    });
  },

  getStats: async <T = unknown>(params: JournalStatsQuery): Promise<T> => {
    const { data } = await api.get<T>('/admin/journal/stats', { params });
    return data;
  },

  getGrades: async <T = unknown>(params: JournalGradesQuery): Promise<T> => {
    const { data } = await api.get<T>('/admin/journal/grades', { params });
    return data;
  },

  upsertGrade: async <T = unknown>(payload: JournalGradeUpsertPayload): Promise<T> => {
    const { data } = await api.post<T>('/admin/journal/grades', payload);
    return data;
  },

  deleteGrade: async (params: JournalGradeDeleteQuery): Promise<void> => {
    await api.delete('/admin/journal/grades', { params });
  },

  getAttendance: async <T = unknown>(params: JournalAttendanceQuery): Promise<T> => {
    const { data } = await api.get<T>('/admin/journal/attendance', { params });
    return data;
  },

  bulkUpdateAttendance: async <T = unknown>(payload: JournalAttendanceBulkPayload): Promise<T> => {
    const { data } = await api.post<T>('/admin/journal/attendance/bulk', payload);
    return data;
  },

  deleteAttendance: async (params: JournalAttendanceDeleteQuery): Promise<void> => {
    await api.delete('/admin/journal/attendance', { params });
  },

  getGroupStudents: async <T = unknown>(groupId: string): Promise<T> => {
    const { data } = await api.get<T>(`/admin/groups/${groupId}/students`);
    return data;
  },

  getLabs: async <T = Array<{ number: number }>>(params: { subject_id: string; limit?: number }): Promise<T> => {
    const { data } = await api.get<T>('/admin/labs', { params });
    return data;
  },

  saveLessonSheet: async <T = unknown>(lessonId: string, payload: unknown): Promise<T> => {
    const { data } = await api.post<T>(`/admin/lessons/${lessonId}/sheet`, payload);
    return data;
  },

  saveGroupedLectureSheet: async <T = unknown>(payload: unknown): Promise<T> => {
    const { data } = await api.post<T>('/admin/lectures/grouped/sheet', payload);
    return data;
  },
};
