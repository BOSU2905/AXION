import { isValid, parseISO } from 'date-fns';
import type { CalendarEvent, Task } from '../types/axion';
import { getDaysUntil, timeToMinutes } from './dates';
import { isTaskArchived } from './tasks';

export function hasValidISODate(iso: string): boolean {
  return Boolean(
    iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) && isValid(parseISO(iso))
  );
}

/**
 * Single source of truth for active task deadlines across Calendar views.
 * Excludes completed tasks, archived tasks, and tasks without valid ISO dates.
 */
export function getActiveDeadlineTasks(
  tasks: Task[],
  now = new Date()
): Task[] {
  return tasks.filter(
    (task) => !task.completed && !isTaskArchived(task, now) && hasValidISODate(task.dueDate)
  );
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function snapMinutes(minutes: number, step = 30): number {
  return Math.round(minutes / step) * step;
}

export function computeRescheduledTimes(
  startTime: string,
  endTime: string,
  newStartMinutes: number,
  minHour = 8,
  maxHour = 20
): { startTime: string; endTime: string } {
  const origStart = timeToMinutes(startTime);
  const origEnd = timeToMinutes(endTime);
  const duration = Math.max(15, origEnd - origStart);

  const minMin = minHour * 60;
  const maxStart = Math.max(minMin, maxHour * 60 - duration);
  const snapped = snapMinutes(newStartMinutes, 30);
  const clampedStart = Math.max(minMin, Math.min(maxStart, snapped));

  return {
    startTime: minutesToHHMM(clampedStart),
    endTime: minutesToHHMM(clampedStart + duration),
  };
}

export function findConflictingEvents(
  events: CalendarEvent[],
  candidate: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
  }
): CalendarEvent[] {
  const candStart = timeToMinutes(candidate.startTime);
  const candEnd = timeToMinutes(candidate.endTime);

  return events
    .filter((evt) => {
      if (evt.id === candidate.id) return false;
      if (evt.date !== candidate.date) return false;
      const evtStart = timeToMinutes(evt.startTime);
      const evtEnd = timeToMinutes(evt.endTime);
      return evtStart < candEnd && candStart < evtEnd;
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export function formatTimeRemaining(
  dueDateISO: string,
  now = new Date()
): string {
  const days = getDaysUntil(dueDateISO, now);
  if (days < 0) {
    const abs = Math.abs(days);
    return abs === 1 ? '1d overdue' : `${abs}d overdue`;
  }
  if (days === 0) return 'Due today';
  if (days === 1) return 'Tomorrow · H-1';
  if (days === 2) return 'In 2 days · H-2';
  return `In ${days} days`;
}
