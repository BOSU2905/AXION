import { differenceInCalendarDays, isValid, parseISO, startOfDay } from 'date-fns';
import type { Task } from '../types/axion';

export const COMPLETED_RETENTION_DAYS = 7;

export function isTaskArchived(task: Task, now = new Date()): boolean {
  if (task.archivedAt) return true;
  if (!task.completed || !task.completedAt) return false;
  const completedDate = parseISO(task.completedAt);
  if (!isValid(completedDate)) return false;
  return (
    differenceInCalendarDays(startOfDay(now), startOfDay(completedDate)) >=
    COMPLETED_RETENTION_DAYS
  );
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}
