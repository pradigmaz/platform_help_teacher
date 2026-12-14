'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { type ParseScheduleResponse } from '@/lib/api';
import { ScheduleAdminAPI } from '@/lib/api/schedule-admin';
import { toast } from '@/components/ui/sonner';

interface ParserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

function getTodayIso() {
  return new Date().toISOString().split('T')[0];
}

export function ParserModal({ open, onOpenChange, onSuccess }: ParserModalProps) {
  const [teacher, setTeacher] = useState('Миронов Г.Д.');
  const [startDate, setStartDate] = useState(getTodayIso);
  const [endDate, setEndDate] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [result, setResult] = useState<ParseScheduleResponse | null>(null);

  const handleParse = async () => {
    if (!teacher.trim() || !startDate) {
      toast.error('Укажите преподавателя и дату начала');
      return;
    }
    
    setIsParsing(true);
    setResult(null);
    
    try {
      const data = await ScheduleAdminAPI.parseSchedule<ParseScheduleResponse>({
        teacher_name: teacher.trim(),
        start_date: startDate,
        ...(endDate ? { end_date: endDate } : {}),
      });
      setResult(data);
      toast.success(`Спарсено ${data.lessons_created} занятий`);
      onSuccess?.();
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      toast.error(error?.response?.data?.detail || 'Ошибка парсинга');
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Парсинг расписания
          </DialogTitle>
          <DialogDescription>
            Загрузка расписания с kis.vgltu.ru
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label>ФИО преподавателя</Label>
            <Input
              value={teacher}
              onChange={(e) => setTeacher(e.target.value)}
              placeholder="Миронов Г.Д."
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Дата начала</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Дата окончания</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Необязательно. Если пусто, backend использует текущую дату.
              </p>
            </div>
          </div>
          
          {result && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-muted text-sm space-y-1">
                <div>Спарсено: <strong>{result.total_parsed}</strong></div>
                <div>Создано занятий: <strong>{result.lessons_created}</strong></div>
                <div>Пропущено: <strong>{result.lessons_skipped}</strong></div>
                {result.conflicts_created > 0 && (
                  <div>Конфликтов: <strong>{result.conflicts_created}</strong></div>
                )}
                <div>Группы: <strong>{result.groups.join(', ')}</strong></div>
                {result.subjects && result.subjects.length > 0 && (
                  <div>Предметы: <strong>{result.subjects.join(', ')}</strong></div>
                )}
              </div>

              {result.semester_end_detected && (
                <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-sm">
                  <div className="font-medium text-yellow-600 dark:text-yellow-400 mb-1">
                    Похоже, семестр закончился
                  </div>
                  <div className="text-muted-foreground">
                    Последние пары были <strong>{result.last_lesson_date}</strong>.
                    {result.empty_weeks_count ? (
                      <> После них <strong>{result.empty_weeks_count}</strong> пустых недель.</>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Закрыть
          </Button>
          <Button onClick={handleParse} disabled={isParsing}>
            {isParsing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Парсинг...
              </>
            ) : (
              'Парсить'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
