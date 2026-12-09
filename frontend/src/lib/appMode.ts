export type AppMode = 'full' | 'local_teacher';

function normalizeAppMode(value: string | null | undefined): AppMode {
  return value === 'local_teacher' ? 'local_teacher' : 'full';
}

export function getAppMode(): AppMode {
  if (typeof document !== 'undefined') {
    const domValue = document.documentElement.dataset.appMode;
    if (domValue !== undefined) {
      return normalizeAppMode(domValue);
    }
  }

  if (typeof process !== 'undefined') {
    return normalizeAppMode(process.env.APP_MODE ?? process.env.NEXT_PUBLIC_APP_MODE);
  }

  return 'full';
}

export function isLocalTeacherMode(): boolean {
  return getAppMode() === 'local_teacher';
}
