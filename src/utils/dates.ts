import {
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  startOfDay,
} from 'date-fns';
import type { Task } from '../types/axion';

export function toISODate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function parseISODate(iso: string): Date {
  const parsed = parseISO(iso);
  return isValid(parsed) ? startOfDay(parsed) : startOfDay(new Date());
}

export function getTodayISO(reference = new Date()): string {
  return toISODate(startOfDay(reference));
}

export function getDaysUntil(dueDateISO: string, reference = new Date()): number {
  const target = parseISODate(dueDateISO);
  const today = startOfDay(reference);
  return differenceInCalendarDays(target, today);
}

export function isOverdueTask(task: Task, reference = new Date()): boolean {
  return !task.completed && getDaysUntil(task.dueDate, reference) < 0;
}

export function isTodayTask(task: Task, reference = new Date()): boolean {
  return getDaysUntil(task.dueDate, reference) === 0;
}

export function isUpcomingTask(task: Task, reference = new Date()): boolean {
  return !task.completed && getDaysUntil(task.dueDate, reference) > 0;
}

export interface CountdownBadge {
  label: string;
  tone: 'danger' | 'amber' | 'sage' | 'muted';
  daysUntil: number;
}

export function formatCountdownBadge(
  dueDateISO: string,
  completed = false,
  reference = new Date()
): CountdownBadge {
  const days = getDaysUntil(dueDateISO, reference);
  if (completed) {
    return {
      label: format(parseISODate(dueDateISO), 'MMM d'),
      tone: 'muted',
      daysUntil: days,
    };
  }
  if (days < 0) {
    const abs = Math.abs(days);
    return {
      label: abs === 1 ? '1d overdue' : `${abs}d overdue`,
      tone: 'danger',
      daysUntil: days,
    };
  }
  if (days === 0) {
    return { label: 'Today', tone: 'amber', daysUntil: 0 };
  }
  if (days === 1) {
    return { label: 'H-1', tone: 'amber', daysUntil: 1 };
  }
  if (days === 2) {
    return { label: 'H-2', tone: 'sage', daysUntil: 2 };
  }
  return {
    label: format(parseISODate(dueDateISO), 'MMM d'),
    tone: 'muted',
    daysUntil: days,
  };
}

export function getGreeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 5) return 'Quiet hours.';
  if (hour < 12) return 'Good morning.';
  if (hour < 17) return 'Good afternoon.';
  if (hour < 22) return 'Good evening.';
  return 'Late evening.';
}

export function formatEditorialDate(now = new Date()): string {
  return format(now, 'EEEE · MMMM d, yyyy').toUpperCase();
}

export function formatShortDate(iso: string): string {
  return format(parseISODate(iso), 'EEE, MMM d');
}

export function formatMonthYear(date: Date): string {
  return format(date, 'MMMM yyyy');
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function formatDurationLabel(startTime: string, endTime: string): string {
  const diff = Math.max(0, timeToMinutes(endTime) - timeToMinutes(startTime));
  if (diff < 60) return `${diff}m`;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}
