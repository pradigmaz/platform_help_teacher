import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { FeedbackAPI } from '@/lib/api/feedback';
import { ScheduleAdminAPI } from '@/lib/api/schedule-admin';
import { AdminOpsAPI } from '@/lib/api/admin-operations';

const TARGET_FILES = [
  'src/app/admin/feedback/page.tsx',
  'src/components/feedback/hooks/useFeedbackForm.ts',
  'src/components/feedback/hooks/attachmentUpload.ts',
  'src/components/admin/feedback/AttachmentPreview.tsx',
  'src/components/admin/feedback/ImageGalleryModal.tsx',
  'src/app/admin/schedule/hooks/useScheduleAdminPage.ts',
  'src/app/admin/schedule/components/useAutoParserSettings.ts',
  'src/app/admin/schedule/components/ConflictResolver.tsx',
  'src/app/admin/schedule/components/ParserModal.tsx',
  'src/components/admin/OnboardingDialog.tsx',
  'src/app/admin/settings/hooks/useStudentSessionReset.ts',
  'src/app/admin/students/[id]/page.tsx',
  'src/components/lectures/admin/useLectures.ts',
  'src/app/dashboard/settings/components/NotificationsTab.tsx',
  'src/app/labs/view/[code]/page.tsx',
  'src/components/dashboard/AceternitySidebar.tsx',
];

const RAW_API_CALL_RE = /\bapi\.(get|post|put|patch|delete)\s*\(/;

describe('AdminOps, ScheduleAdmin & Feedback API consolidation', () => {
  it('exports FeedbackAPI, ScheduleAdminAPI, and AdminOpsAPI', () => {
    expect(FeedbackAPI).toBeDefined();
    expect(ScheduleAdminAPI).toBeDefined();
    expect(AdminOpsAPI).toBeDefined();
  });

  it.each(TARGET_FILES)('%s has no direct api.(get|post|put|patch|delete) calls', (relPath) => {
    const absPath = path.resolve(process.cwd(), relPath);
    const content = fs.readFileSync(absPath, 'utf-8');
    expect(content).not.toMatch(RAW_API_CALL_RE);
  });
});
