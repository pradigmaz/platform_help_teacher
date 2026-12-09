import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAppMode, isLocalTeacherMode } from './appMode';

describe('appMode', () => {
  const originalAppMode = process.env.APP_MODE;
  const originalPublicAppMode = process.env.NEXT_PUBLIC_APP_MODE;

  afterEach(() => {
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.appMode;
    if (originalAppMode === undefined) {
      delete process.env.APP_MODE;
    } else {
      process.env.APP_MODE = originalAppMode;
    }
    if (originalPublicAppMode === undefined) {
      delete process.env.NEXT_PUBLIC_APP_MODE;
    } else {
      process.env.NEXT_PUBLIC_APP_MODE = originalPublicAppMode;
    }
    vi.unstubAllGlobals();
  });

  it('returns full and isLocalTeacherMode false by default', () => {
    delete process.env.APP_MODE;
    delete process.env.NEXT_PUBLIC_APP_MODE;
    expect(getAppMode()).toBe('full');
    expect(isLocalTeacherMode()).toBe(false);
  });

  it('returns local_teacher when document.documentElement.dataset.appMode is local_teacher', () => {
    document.documentElement.dataset.appMode = 'local_teacher';
    expect(getAppMode()).toBe('local_teacher');
    expect(isLocalTeacherMode()).toBe(true);
  });

  it('returns local_teacher on server when APP_MODE or NEXT_PUBLIC_APP_MODE is local_teacher', () => {
    vi.stubGlobal('document', undefined);
    process.env.APP_MODE = 'local_teacher';
    expect(getAppMode()).toBe('local_teacher');
    expect(isLocalTeacherMode()).toBe(true);

    delete process.env.APP_MODE;
    process.env.NEXT_PUBLIC_APP_MODE = 'local_teacher';
    expect(getAppMode()).toBe('local_teacher');
    expect(isLocalTeacherMode()).toBe(true);
  });
});
