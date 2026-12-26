import type { CalendarEvent, ReminderMilestone, Task } from '../types/axion';
import { getTodayISO } from './dates';

export const AXION_STORAGE_KEY = 'axion-phase1-2-state-v1';

export interface EventSnapshotRecord {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  notes: string;
}

export interface TaskSnapshotRecord {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
  archivedAt?: string;
  triggeredMilestones: ReminderMilestone[];
}

export interface DataIntegritySnapshot {
  capturedAt: string;
  storageKey: string;
  events: EventSnapshotRecord[];
  tasks: TaskSnapshotRecord[];
  reminderConfig: {
    deadlineDayTime: string;
    historyCount: number;
  };
}

export interface DataIntegrityReport {
  originalEventCount: number;
  finalEventCount: number;
  deletedEventCount: number;
  addedEventCount: number;
  duplicatedEventCount: number;
  eventsWithChangedDateOrTime: string[];
  eventsWithChangedLocation: string[];
  eventsWithMissingNotes: string[];
  originalTaskCount: number;
  finalTaskCount: number;
  missingOrChangedTaskDeadlines: string[];
  changedTaskCompletion: string[];
  intact: boolean;
}

export interface SnapshotSourceState {
  events: CalendarEvent[];
  tasks: Task[];
  deadlineDayTime: string;
  reminderHistory: unknown[];
}

export function createDataSnapshot(
  state: SnapshotSourceState,
  storageKey = AXION_STORAGE_KEY
): DataIntegritySnapshot {
  return {
    capturedAt: new Date().toISOString(),
    storageKey,
    events: state.events.map((evt) => ({
      id: evt.id,
      title: evt.title,
      date: evt.date,
      startTime: evt.startTime,
      endTime: evt.endTime,
      location: evt.location ?? '',
      notes: evt.notes ?? '',
    })),
    tasks: state.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      dueDate: task.dueDate,
      completed: task.completed,
      archivedAt: task.archivedAt,
      triggeredMilestones: [...(task.triggeredMilestones ?? [])],
    })),
    reminderConfig: {
      deadlineDayTime: state.deadlineDayTime,
      historyCount: Array.isArray(state.reminderHistory)
        ? state.reminderHistory.length
        : 0,
    },
  };
}

export function compareDataSnapshots(
  original: DataIntegritySnapshot,
  final: DataIntegritySnapshot
): DataIntegrityReport {
  const originalEventsById = new Map<string, EventSnapshotRecord>();
  for (const evt of original.events) {
    originalEventsById.set(evt.id, evt);
  }

  const finalEventCounts = new Map<string, number>();
  const finalEventsById = new Map<string, EventSnapshotRecord>();
  for (const evt of final.events) {
    finalEventCounts.set(evt.id, (finalEventCounts.get(evt.id) ?? 0) + 1);
    if (!finalEventsById.has(evt.id)) {
      finalEventsById.set(evt.id, evt);
    }
  }

  let deletedEventCount = 0;
  const eventsWithChangedDateOrTime: string[] = [];
  const eventsWithChangedLocation: string[] = [];
  const eventsWithMissingNotes: string[] = [];

  for (const [id, orig] of originalEventsById.entries()) {
    const next = finalEventsById.get(id);
    if (!next) {
      deletedEventCount += 1;
      continue;
    }
    if (
      orig.date !== next.date ||
      orig.startTime !== next.startTime ||
      orig.endTime !== next.endTime
    ) {
      eventsWithChangedDateOrTime.push(id);
    }
    if ((orig.location ?? '') !== (next.location ?? '')) {
      eventsWithChangedLocation.push(id);
    }
    if (orig.notes.trim().length > 0 && next.notes.trim().length === 0) {
      eventsWithMissingNotes.push(id);
    }
  }

  let addedEventCount = 0;
  let duplicatedEventCount = 0;
  for (const [id, count] of finalEventCounts.entries()) {
    if (!originalEventsById.has(id)) {
      addedEventCount += count;
    } else if (count > 1) {
      duplicatedEventCount += count - 1;
    }
  }

  const originalTasksById = new Map<string, TaskSnapshotRecord>();
  for (const task of original.tasks) {
    originalTasksById.set(task.id, task);
  }
  const finalTasksById = new Map<string, TaskSnapshotRecord>();
  for (const task of final.tasks) {
    if (!finalTasksById.has(task.id)) {
      finalTasksById.set(task.id, task);
    }
  }

  const missingOrChangedTaskDeadlines: string[] = [];
  const changedTaskCompletion: string[] = [];

  for (const [id, orig] of originalTasksById.entries()) {
    const next = finalTasksById.get(id);
    if (!next || orig.dueDate !== next.dueDate) {
      missingOrChangedTaskDeadlines.push(id);
      continue;
    }
    if (orig.completed !== next.completed) {
      changedTaskCompletion.push(id);
    }
  }

  const intact =
    deletedEventCount === 0 &&
    addedEventCount === 0 &&
    duplicatedEventCount === 0 &&
    eventsWithChangedDateOrTime.length === 0 &&
    eventsWithChangedLocation.length === 0 &&
    eventsWithMissingNotes.length === 0 &&
    missingOrChangedTaskDeadlines.length === 0 &&
    changedTaskCompletion.length === 0 &&
    original.events.length === final.events.length &&
    original.tasks.length === final.tasks.length;

  return {
    originalEventCount: original.events.length,
    finalEventCount: final.events.length,
    deletedEventCount,
    addedEventCount,
    duplicatedEventCount,
    eventsWithChangedDateOrTime,
    eventsWithChangedLocation,
    eventsWithMissingNotes,
    originalTaskCount: original.tasks.length,
    finalTaskCount: final.tasks.length,
    missingOrChangedTaskDeadlines,
    changedTaskCompletion,
    intact,
  };
}

export interface AxionBackupPayload {
  schemaVersion: string;
  storageKey: string;
  exportedAt: string;
  data: Record<string, unknown>;
}

export function exportBackupPayload(
  state: Record<string, unknown>,
  storageKey = AXION_STORAGE_KEY
): AxionBackupPayload {
  return {
    schemaVersion: '1.3',
    storageKey,
    exportedAt: new Date().toISOString(),
    data: state,
  };
}

export function downloadBackupJson(
  state: Record<string, unknown>,
  storageKey = AXION_STORAGE_KEY
): void {
  const payload = exportBackupPayload(state, storageKey);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `axion-backup-${getTodayISO()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore revoke error
    }
  }, 1000);
}
