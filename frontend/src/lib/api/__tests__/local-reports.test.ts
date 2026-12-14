import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReportsAPI } from '../reports';
import { api } from '../client';

vi.mock('../client', () => ({
  api: {
    get: vi.fn(),
  },
}));

describe('ReportsAPI local teacher methods', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getGroupReportData calls GET /admin/reports/group/{groupId}', async () => {
    const mockData = { group_code: 'CS-101', students: [] };
    vi.mocked(api.get).mockResolvedValueOnce({ data: mockData });

    const result = await ReportsAPI.getGroupReportData('group-1', 'second', 'subj-1');

    expect(api.get).toHaveBeenCalledWith('/admin/reports/group/group-1', {
      params: { attestation_type: 'second', subject_id: 'subj-1' },
      signal: undefined,
    });
    expect(result).toEqual(mockData);
  });

  it('getStudentReportData calls GET /admin/reports/group/{groupId}/student/{studentId}', async () => {
    const mockData = { student_name: 'Ivan Ivanov' };
    vi.mocked(api.get).mockResolvedValueOnce({ data: mockData });

    const result = await ReportsAPI.getStudentReportData('group-1', 'student-1', 'first', 'subj-2');

    expect(api.get).toHaveBeenCalledWith('/admin/reports/group/group-1/student/student-1', {
      params: { attestation_type: 'first', subject_id: 'subj-2' },
      signal: undefined,
    });
    expect(result).toEqual(mockData);
  });
});
