import { getDaysUntil, timeToMinutes } from './dates';
import type { ReminderMilestone, ReminderNotification, Task } from '../types/axion';

export type MilestoneStatus =
  | 'silent'
  | 'scheduled'
  | 'eligible'
  | 'triggered'
  | 'cancelled'
  | 'passed';

export interface MilestoneScheduleEntry {
  milestone: ReminderMilestone;
  label: string;
  timingDetail: string;
  status: MilestoneStatus;
}

/**
 * Determine which single reminder milestone (if any) is currently eligible
 * to fire for a task according to AXION's non-intrusive reminder rules:
 * - Completed tasks cancel all future reminders.
 * - Deadlines > 2 days away are completely silent.
 * - H-2 fires once at 2 days prior.
 * - H-1 fires once at 1 day prior.
 * - Deadline-day fires once on the due date at/after configured deadlineDayTime.
 * - Overdue tasks (< 0 days) never trigger automatic recurring notifications.
 */
export function getEligibleMilestone(
  task: Task,
  deadlineDayTime: string,
  now = new Date()
): ReminderMilestone | null {
  if (task.completed) return null;

  const daysUntil = getDaysUntil(task.dueDate, now);

  if (daysUntil > 2 || daysUntil < 0) {
    return null;
  }

  let candidate: ReminderMilestone | null = null;
  if (daysUntil === 2) {
    candidate = 'H-2';
  } else if (daysUntil === 1) {
    candidate = 'H-1';
  } else if (daysUntil === 0) {
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const configuredMinutes = timeToMinutes(deadlineDayTime);
    if (currentMinutes >= configuredMinutes) {
      candidate = 'deadline-day';
    }
  }

  if (!candidate) return null;
  if (task.triggeredMilestones.includes(candidate)) return null;

  return candidate;
}

export function buildReminderMessage(
  milestone: ReminderMilestone,
  deadlineDayTime: string
): string {
  switch (milestone) {
    case 'H-2':
      return 'Due in two days. A quiet heads-up while there is still room to plan.';
    case 'H-1':
      return 'Due tomorrow. Consider protecting a focused block before tomorrow.';
    case 'deadline-day':
      return `Due today (${deadlineDayTime} milestone). Single final nudge — no repeat alerts.`;
  }
}

export function formatMilestoneLabel(milestone: ReminderMilestone): string {
  switch (milestone) {
    case 'H-2':
      return 'H-2 Notice';
    case 'H-1':
      return 'H-1 Reminder';
    case 'deadline-day':
      return 'Deadline Day';
  }
}

export function createReminderNotification(
  task: Task,
  milestone: ReminderMilestone,
  deadlineDayTime: string,
  simulated = false
): ReminderNotification {
  return {
    id: `rem-${task.id}-${milestone}-${Date.now()}`,
    taskId: task.id,
    taskTitle: task.title,
    milestone,
    dueDate: task.dueDate,
    message: buildReminderMessage(milestone, deadlineDayTime),
    triggeredAt: new Date().toISOString(),
    simulated,
    dismissed: false,
  };
}

/**
 * Full transparent milestone breakdown for a single task (used in Task Inspector & Reminder Console).
 */
export function getTaskReminderSchedule(
  task: Task,
  deadlineDayTime: string,
  now = new Date()
): {
  summary: string;
  entries: MilestoneScheduleEntry[];
} {
  const days = getDaysUntil(task.dueDate, now);
  const triggered = new Set(task.triggeredMilestones);

  if (task.completed) {
    return {
      summary: 'Completed — all remaining reminders cancelled.',
      entries: (['H-2', 'H-1', 'deadline-day'] as ReminderMilestone[]).map((m) => ({
        milestone: m,
        label: formatMilestoneLabel(m),
        timingDetail: m === 'deadline-day' ? `Due date · ${deadlineDayTime}` : `${m} before due`,
        status: triggered.has(m) ? 'triggered' : 'cancelled',
      })),
    };
  }

  if (days < 0) {
    return {
      summary: 'Overdue — visible in workspace; no recurring overdue alerts.',
      entries: (['H-2', 'H-1', 'deadline-day'] as ReminderMilestone[]).map((m) => ({
        milestone: m,
        label: formatMilestoneLabel(m),
        timingDetail: m === 'deadline-day' ? `Due date · ${deadlineDayTime}` : `${m} before due`,
        status: triggered.has(m) ? 'triggered' : 'passed',
      })),
    };
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const configuredMinutes = timeToMinutes(deadlineDayTime);

  const resolveStatus = (m: ReminderMilestone): MilestoneStatus => {
    if (triggered.has(m)) return 'triggered';
    if (days > 2) return 'silent';
    if (m === 'H-2') {
      if (days === 2) return 'eligible';
      return 'passed';
    }
    if (m === 'H-1') {
      if (days === 1) return 'eligible';
      if (days > 1) return 'scheduled';
      return 'passed';
    }
    // deadline-day
    if (days === 0) {
      return currentMinutes >= configuredMinutes ? 'eligible' : 'scheduled';
    }
    return 'scheduled';
  };

  const summary =
    days > 2
      ? `Silent — ${days} days away. First gentle notice arrives at H-2.`
      : days === 2
        ? 'Within H-2 window — one-time advance reminder active.'
        : days === 1
          ? 'Within H-1 window — one-time day-before reminder active.'
          : `Deadline day — single milestone configured for ${deadlineDayTime}.`;

  return {
    summary,
    entries: [
      {
        milestone: 'H-2',
        label: 'H-2 Notice',
        timingDetail: '2 days prior · once',
        status: resolveStatus('H-2'),
      },
      {
        milestone: 'H-1',
        label: 'H-1 Reminder',
        timingDetail: '1 day prior · once',
        status: resolveStatus('H-1'),
      },
      {
        milestone: 'deadline-day',
        label: 'Deadline Day',
        timingDetail: `Due date at ${deadlineDayTime} · once`,
        status: resolveStatus('deadline-day'),
      },
    ],
  };
}
