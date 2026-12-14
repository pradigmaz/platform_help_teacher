import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { JournalAPI } from '@/lib/api/journal';

const TARGET_FILES = [
  'src/hooks/useSemesterInfo.ts',
  'src/hooks/useJournalExport.ts',
  'src/app/admin/journal/hooks/useJournalStats.ts',
  'src/app/admin/journal/hooks/useJournalGrades.ts',
  'src/app/admin/journal/hooks/useJournalAttendance.ts',
  'src/components/schedule/hooks/lessonSheetQueries.ts',
  'src/components/schedule/hooks/useLessonData.ts',
  'src/components/schedule/hooks/useLectureData.ts',
];

describe('JournalAPI', () => {
  it('exports JournalAPI methods', () => {
    expect(JournalAPI).toBeDefined();
    expect(typeof JournalAPI.getSemesterInfo).toBe('function');
    expect(typeof JournalAPI.exportJournal).toBe('function');
    expect(typeof JournalAPI.getStats).toBe('function');
    expect(typeof JournalAPI.getGrades).toBe('function');
    expect(typeof JournalAPI.upsertGrade).toBe('function');
    expect(typeof JournalAPI.deleteGrade).toBe('function');
    expect(typeof JournalAPI.getAttendance).toBe('function');
    expect(typeof JournalAPI.bulkUpdateAttendance).toBe('function');
    expect(typeof JournalAPI.deleteAttendance).toBe('function');
    expect(typeof JournalAPI.getGroupStudents).toBe('function');
    expect(typeof JournalAPI.getLabs).toBe('function');
    expect(typeof JournalAPI.saveLessonSheet).toBe('function');
    expect(typeof JournalAPI.saveGroupedLectureSheet).toBe('function');
  });

  it.each(TARGET_FILES)(
    '%s does not import @/lib/api/client or call api.(get|post|delete) directly',
    (relPath) => {
      const content = readFileSync(resolve(process.cwd(), relPath), 'utf8');
      expect(content).not.toMatch(/from\s+['"]@\/lib\/api\/client['"]/);
      expect(content).not.toMatch(/\bapi\.(get|post|delete|put|patch)\s*\(/);
    },
  );
});
