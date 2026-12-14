'use client';

import { useState, useEffect, use, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReportsAPI, StudentDetailData, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import { BlurFade } from '@/components/ui/blur-fade';
import { HeroCard } from '@/app/report/[code]/student/[studentId]/components/HeroCard';
import { ScoreBreakdown } from '@/app/report/[code]/student/[studentId]/components/ScoreBreakdown';
import { ComparisonChart } from '@/app/report/[code]/student/[studentId]/components/ComparisonChart';
import { AttendanceHistory } from '@/app/report/[code]/student/[studentId]/components/AttendanceHistory';
import { LabSubmissions } from '@/app/report/[code]/student/[studentId]/components/LabSubmissions';
import { Recommendations } from '@/app/report/[code]/student/[studentId]/components/Recommendations';
import { SubjectSelectionCard } from '@/app/report/[code]/components/SubjectSelectionCard';
import { ErrorDisplay, LoadingSkeleton } from '@/app/report/[code]/student/[studentId]/components/PageStateViews';
import { StudentReportHeader } from '@/app/report/[code]/student/[studentId]/components/StudentReportHeader';
import { AttestationComparisonCards } from '@/app/report/[code]/student/[studentId]/components/AttestationComparisonCards';
import {
  parseReportAttestation,
  parseReportSubjectId,
} from '@/app/report/[code]/reportNavigation';

interface PageProps {
  params: Promise<{ id: string; studentId: string }>;
}

type PageState =
  | { status: 'loading' }
  | { status: 'loaded'; data: StudentDetailData; firstAttestationData?: StudentDetailData | null }
  | { status: 'error'; error: string; errorType: 'not_found' | 'expired' | 'deactivated' | 'generic' };

export default function LocalStudentDetailPage({ params }: PageProps) {
  const { id: groupId, studentId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, setState] = useState<PageState>({ status: 'loading' });
  const requestIdRef = useRef(0);
  const attestationType = parseReportAttestation(searchParams.get('attestation'));
  const subjectId = parseReportSubjectId(searchParams.get('subject_id'));

  useEffect(() => {
    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    const loadStudent = async () => {
      setState({ status: 'loading' });

      try {
        const data = await ReportsAPI.getStudentReportData(
          groupId,
          studentId,
          attestationType,
          subjectId ?? undefined,
          controller.signal,
        );

        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }

        const shouldLoadFirstAttestation =
          attestationType === 'second' && !(data.requires_subject && !data.selected_subject_id);
        let firstAttestationData: StudentDetailData | null = null;

        if (shouldLoadFirstAttestation) {
          try {
            firstAttestationData = await ReportsAPI.getStudentReportData(
              groupId,
              studentId,
              'first',
              data.selected_subject_id ?? subjectId ?? undefined,
              controller.signal,
            );
            if (requestId !== requestIdRef.current || controller.signal.aborted) {
              return;
            }
          } catch {
            if (requestId !== requestIdRef.current || controller.signal.aborted) {
              return;
            }
            firstAttestationData = null;
          }
        }

        setState({ status: 'loaded', data, firstAttestationData });
      } catch (err) {
        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }

        if (err instanceof ApiError) {
          if (err.status === 404) {
            setState({ status: 'error', error: 'Студент не найден', errorType: 'not_found' });
          } else {
            setState({ status: 'error', error: err.message, errorType: 'generic' });
          }
        } else {
          setState({ status: 'error', error: 'Ошибка загрузки данных', errorType: 'generic' });
        }
      }
    };

    void loadStudent();
    return () => controller.abort();
  }, [attestationType, groupId, studentId, subjectId]);

  const buildBackHref = () => {
    const query = new URLSearchParams();
    query.set('attestation', attestationType);
    if (subjectId) {
      query.set('subject_id', subjectId);
    }
    return `/admin/groups/${groupId}/reports?${query.toString()}`;
  };

  const handleBack = () => {
    router.push(buildBackHref());
  };

  if (state.status === 'loading') {
    return <div className="max-w-6xl mx-auto p-4 lg:p-8"><LoadingSkeleton onBack={handleBack} /></div>;
  }

  if (state.status === 'error') {
    return <div className="max-w-6xl mx-auto p-4 lg:p-8"><ErrorDisplay error={state.error} errorType={state.errorType} onBack={handleBack} /></div>;
  }

  const { data, firstAttestationData } = state;
  const subjectSelectionPending = Boolean(data.requires_subject && !data.selected_subject_id);
  const hasRecommendations = Boolean(data.recommendations && data.recommendations.length > 0);
  const hasComparison = data.group_average_score !== undefined;

  if (subjectSelectionPending) {
    return (
      <div className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4 print:hidden">
          <Button variant="ghost" size="sm" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Назад к отчёту группы
          </Button>
        </div>
        <SubjectSelectionCard
          title="Выберите предмет для аттестации"
          description="У этой группы в выбранной аттестации несколько предметов. Выберите предмет, чтобы открыть детальную карточку студента."
          subjects={data.available_subjects ?? []}
          value={subjectId ?? ''}
          onChange={(nextSubjectId) => {
            const query = new URLSearchParams();
            query.set('attestation', attestationType);
            query.set('subject_id', nextSubjectId);
            router.push(`/admin/groups/${groupId}/reports/student/${studentId}?${query.toString()}`);
          }}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Button variant="ghost" size="sm" onClick={handleBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Назад к отчёту группы
        </Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4 mr-2" />
          Сохранить PDF
        </Button>
      </div>

      <BlurFade delay={0.06} inView>
        <StudentReportHeader
          data={data}
          attestationType={attestationType}
          onBack={handleBack}
        />
      </BlurFade>

      {attestationType === 'second' && firstAttestationData && (
        <BlurFade delay={0.08} inView>
          <AttestationComparisonCards
            firstAttestationData={firstAttestationData}
            currentAttestationData={data}
          />
        </BlurFade>
      )}

      <BlurFade delay={0.1} inView>
        <HeroCard data={data} attestationType={attestationType} />
      </BlurFade>

      <BlurFade delay={0.15} inView>
        <ScoreBreakdown data={data} />
      </BlurFade>

      {(hasComparison || hasRecommendations) && (
        <div
          className={cn(
            'grid gap-6',
            hasComparison && hasRecommendations ? 'xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]' : undefined,
          )}
        >
          {hasComparison && (
            <BlurFade delay={0.2} inView>
              <ComparisonChart data={data} />
            </BlurFade>
          )}
          {hasRecommendations && data.recommendations && (
            <BlurFade delay={0.25} inView>
              <Recommendations
                recommendations={data.recommendations}
                isPassing={data.is_passing}
                isEarlySemester={data.is_early_semester}
              />
            </BlurFade>
          )}
        </div>
      )}

      {data.attendance_history && data.attendance_history.length > 0 && (
        <BlurFade delay={0.28} inView>
          <AttendanceHistory
            history={data.attendance_history}
            stats={{
              present: data.present_count || 0,
              late: data.late_count || 0,
              excused: data.excused_count || 0,
              absent: data.absent_count || 0,
              total: data.total_lessons || 0,
              rate: data.attendance_rate || 0,
            }}
          />
        </BlurFade>
      )}

      {data.lab_submissions && data.lab_submissions.length > 0 && (
        <BlurFade delay={0.32} inView>
          <LabSubmissions
            submissions={data.lab_submissions}
            completed={data.labs_completed || 0}
            total={data.labs_total || 0}
            isEarlySemester={data.is_early_semester}
          />
        </BlurFade>
      )}
    </div>
  );
}
