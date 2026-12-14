'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReportsAPI, PublicReportData, ApiError } from '@/lib/api';
import { toast } from '@/components/ui/sonner';
import { ReportHeader } from '@/app/report/[code]/components/ReportHeader';
import { ReportSummaryCards } from '@/app/report/[code]/components/ReportSummaryCards';
import { ReportStudentTable } from '@/app/report/[code]/components/ReportStudentTable';
import { AttendanceChart, AttendanceTrend } from '@/app/report/[code]/components/AttendanceChart';
import { LabProgressChart } from '@/app/report/[code]/components/LabProgressChart';
import { TodayLessonsCard } from '@/app/report/[code]/components/TodayLessonsCard';
import { LoadingSkeleton, ErrorDisplay } from '@/app/report/[code]/components/PageStates';
import { ReportToolbar } from '@/app/report/[code]/components/ReportToolbar';
import { SubjectSelectionCard } from '@/app/report/[code]/components/SubjectSelectionCard';
import {
  filterStudentsBySubgroup,
  getAvailableSubgroups,
  getAttendanceDistributionForSubgroup,
  getLabProgressForSubgroup,
  type ReportSubgroupFilter,
} from '@/app/report/[code]/components/reportFilters';
import {
  parseReportAttestation,
  parseReportSubjectId,
  type ReportAttestation,
  withReportNavigation,
} from '@/app/report/[code]/reportNavigation';

interface LocalGroupReportViewProps {
  groupId: string;
}

type PageState =
  | { status: 'loading' }
  | { status: 'loaded'; data: PublicReportData }
  | { status: 'error'; error: string; errorType: 'not_found' | 'expired' | 'deactivated' | 'generic' };

export function LocalGroupReportView({ groupId }: LocalGroupReportViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = useState<PageState>({ status: 'loading' });
  const [isReloading, setIsReloading] = useState(false);
  const [attestationType, setAttestationType] = useState<ReportAttestation>(
    () => parseReportAttestation(searchParams.get('attestation')),
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    () => parseReportSubjectId(searchParams.get('subject_id')) ?? '',
  );
  const [selectedSubgroup, setSelectedSubgroup] = useState<ReportSubgroupFilter>('all');
  const requestIdRef = useRef(0);
  const loadedDataRef = useRef<PublicReportData | null>(null);

  const loadReport = useCallback(async (
    attType: ReportAttestation,
    subjectId: string,
    options: { preserveData?: boolean; signal?: AbortSignal } = {},
  ) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const preserveData = options.preserveData ?? false;

    if (preserveData && loadedDataRef.current) {
      setIsReloading(true);
    } else {
      setState({ status: 'loading' });
    }

    try {
      const data = await ReportsAPI.getGroupReportData(
        groupId,
        attType,
        subjectId || undefined,
        options.signal,
      );
      if (requestId !== requestIdRef.current || options.signal?.aborted) {
        return;
      }
      loadedDataRef.current = data;
      setState({ status: 'loaded', data });
    } catch (err) {
      if (requestId !== requestIdRef.current || options.signal?.aborted) {
        return;
      }

      if (err instanceof ApiError) {
        if (preserveData && loadedDataRef.current) {
          toast.error(err.message || 'Ошибка загрузки отчёта');
          return;
        }
        if (err.status === 404) {
          setState({ status: 'error', error: 'Группа не найдена', errorType: 'not_found' });
        } else {
          setState({ status: 'error', error: err.message, errorType: 'generic' });
        }
      } else {
        if (preserveData && loadedDataRef.current) {
          toast.error('Ошибка загрузки отчёта');
          return;
        }
        setState({ status: 'error', error: 'Ошибка загрузки отчёта', errorType: 'generic' });
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsReloading(false);
      }
    }
  }, [groupId]);

  useEffect(() => {
    const controller = new AbortController();
    const preserveData = loadedDataRef.current !== null;
    void loadReport(attestationType, selectedSubjectId, { preserveData, signal: controller.signal });
    return () => controller.abort();
  }, [attestationType, loadReport, selectedSubjectId]);

  useEffect(() => {
    const currentAttestation = parseReportAttestation(searchParams.get('attestation'));
    const currentSubjectId = parseReportSubjectId(searchParams.get('subject_id')) ?? '';
    if (currentAttestation === attestationType && currentSubjectId === selectedSubjectId) {
      return;
    }

    const nextParams = withReportNavigation(
      new URLSearchParams(searchParams.toString()),
      attestationType,
      selectedSubjectId || null,
    );
    const nextQuery = nextParams.toString();
    const nextUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
    router.replace(nextUrl, { scroll: false });
  }, [attestationType, pathname, router, searchParams, selectedSubjectId]);

  useEffect(() => {
    const currentData = loadedDataRef.current;
    if (!currentData) {
      return;
    }

    const availableSubjectIds = new Set((currentData.available_subjects ?? []).map((subject) => subject.id));
    const normalizedSubjectId =
      currentData.selected_subject_id ??
      (availableSubjectIds.has(selectedSubjectId) ? selectedSubjectId : '');
    if (normalizedSubjectId !== selectedSubjectId) {
      setSelectedSubjectId(normalizedSubjectId);
    }

    const availableSubgroups = getAvailableSubgroups(currentData);
    if (!availableSubgroups.includes(selectedSubgroup)) {
      setSelectedSubgroup('all');
    }
  }, [selectedSubgroup, selectedSubjectId, state]);

  const data = state.status === 'loaded' ? state.data : null;
  const subgroupOptions = useMemo(
    (): ReportSubgroupFilter[] => data ? getAvailableSubgroups(data) : ['all'],
    [data],
  );
  const filteredStudents = useMemo(
    () => data ? filterStudentsBySubgroup(data.students, selectedSubgroup) : [],
    [data, selectedSubgroup],
  );
  const attendanceDistribution = useMemo(
    () => data
      ? getAttendanceDistributionForSubgroup(data.attendance_distribution, data.attendance_stats, selectedSubgroup)
      : { present: 0, late: 0, excused: 0, absent: 0 },
    [data, selectedSubgroup],
  );
  const labProgress = useMemo(
    () => data ? getLabProgressForSubgroup(data.lab_progress, data.lab_progress_by_subgroup, selectedSubgroup) : [],
    [data, selectedSubgroup],
  );

  if (state.status === 'loading') {
    return <div className="max-w-6xl mx-auto p-4 lg:p-8"><LoadingSkeleton /></div>;
  }
  if (state.status === 'error') {
    return <div className="max-w-6xl mx-auto p-4 lg:p-8"><ErrorDisplay error={state.error} errorType={state.errorType} /></div>;
  }
  if (!data) {
    return <div className="max-w-6xl mx-auto p-4 lg:p-8"><LoadingSkeleton /></div>;
  }

  const isSecondAvailable = data.is_second_available ?? false;
  const requiresSubject = Boolean(data.requires_subject);
  const subjectSelectionPending = requiresSubject && !data.selected_subject_id;

  const buildLocalStudentHref = (studentId: string) => {
    const query = new URLSearchParams();
    query.set('attestation', attestationType);
    if (data.selected_subject_id) {
      query.set('subject_id', data.selected_subject_id);
    }
    return `/admin/groups/${groupId}/reports/student/${studentId}?${query.toString()}`;
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Button variant="ghost" size="sm" onClick={() => router.push(`/admin/groups/${groupId}`)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Назад к группе
        </Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4 mr-2" />
          Сохранить PDF
        </Button>
      </div>

      <ReportHeader data={data} />

      <div className="print:hidden">
        <ReportToolbar
          attestationType={attestationType}
          onAttestationChange={(value) => setAttestationType(value as ReportAttestation)}
          isSecondAvailable={isSecondAvailable}
          selectedSubjectId={selectedSubjectId}
          onSubjectChange={setSelectedSubjectId}
          availableSubjects={data.available_subjects ?? []}
          selectedSubgroup={selectedSubgroup}
          onSubgroupChange={setSelectedSubgroup}
          subgroupOptions={subgroupOptions}
          isReloading={isReloading}
          requiresSubject={requiresSubject}
        />
      </div>

      {subjectSelectionPending ? (
        <SubjectSelectionCard
          title="Выберите предмет для аттестации"
          description="В этой аттестации у группы несколько предметов. Сначала выберите предмет, потом отчёт покажет баллы, посещаемость и список студентов."
          subjects={data.available_subjects ?? []}
          value={selectedSubjectId}
          onChange={setSelectedSubjectId}
        />
      ) : (
        <>
          <ReportSummaryCards data={data} students={filteredStudents} selectedSubgroup={selectedSubgroup} />

          {(data.show_attendance || data.show_grades) && (
            <div className="space-y-6">
              <div className="grid gap-6 md:grid-cols-3">
                {data.show_attendance && (
                  <AttendanceChart
                    distribution={attendanceDistribution}
                    stats={data.attendance_stats}
                    selectedSubgroup={selectedSubgroup}
                  />
                )}
                {data.show_grades && (
                  <div className="md:col-span-2">
                    <LabProgressChart
                      progress={labProgress}
                      selectedSubgroup={selectedSubgroup}
                    />
                  </div>
                )}
              </div>
              {data.show_attendance && <AttendanceTrend stats={data.attendance_stats} selectedSubgroup={selectedSubgroup} />}
            </div>
          )}

          {(data.today_lessons?.length || data.lesson_history?.length) && (
            <TodayLessonsCard
              todayLessons={data.today_lessons}
              lessonHistory={data.lesson_history}
              showNames={data.show_names}
            />
          )}
          <ReportStudentTable
            data={data}
            students={filteredStudents}
            code={groupId}
            attestationType={attestationType}
            buildStudentHref={buildLocalStudentHref}
          />
        </>
      )}
    </div>
  );
}
