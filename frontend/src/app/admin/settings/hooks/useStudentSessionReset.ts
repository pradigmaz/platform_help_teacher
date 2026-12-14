'use client';

import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { AdminOpsAPI } from '@/lib/api/admin-operations';

export function useStudentSessionReset() {
  const [revokeLoading, setRevokeLoading] = useState(false);

  const handleRevokeAllStudentSessions = useCallback(async () => {
    if (!confirm('Выкинуть ВСЕХ студентов из всех сессий? Им придётся заново авторизоваться.')) {
      return;
    }

    setRevokeLoading(true);
    try {
      const data = await AdminOpsAPI.revokeAllStudentSessions();
      toast.success(`Выкинуто ${data.sessions_revoked} сессий у ${data.students_count} студентов`);
    } catch {
      toast.error('Ошибка при выкидывании сессий');
    } finally {
      setRevokeLoading(false);
    }
  }, []);

  return {
    revokeLoading,
    handleRevokeAllStudentSessions,
  };
}
