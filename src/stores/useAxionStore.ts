import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  createSeedEvents,
  createSeedTasks,
  DEFAULT_PARTICLE_SETTINGS,
} from '../data/seedData';
import type {
  CalendarEvent,
  CalendarViewMode,
  CompanionConcept,
  NavDestination,
  ParticleSettings,
  Priority,
  ReflexDurationSec,
  ReflexSessionResult,
  ReminderMilestone,
  ReminderNotification,
  Task,
  TaskAttachment,
  TaskCategory,
  WidgetPosition,
} from '../types/axion';
import { AXION_STORAGE_KEY } from '../utils/dataIntegrity';
import { getTodayISO } from '../utils/dates';
import {
  createReminderNotification,
  getEligibleMilestone,
} from '../utils/reminders';
import { isTaskArchived } from '../utils/tasks';

export interface NewTaskInput {
  title: string;
  priority: Priority;
  category?: TaskCategory;
  dueDate: string;
  notes?: string;
  estimatedMinutes?: number;
  isMainQuest?: boolean;
  attachments?: TaskAttachment[];
}

export interface NewEventInput {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  category: CalendarEvent['category'];
  notes: string;
}

interface AxionState {
  // Navigation
  activeRoute: NavDestination;
  setActiveRoute: (route: NavDestination) => void;

  // Tasks
  tasks: Task[];
  selectedTaskId: string | null;
  selectTask: (id: string | null) => void;
  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>) => void;
  deleteTask: (id: string) => void;
  toggleTaskComplete: (id: string) => void;
  setMainQuest: (id: string) => void;
  addTaskAttachments: (taskId: string, attachments: TaskAttachment[]) => void;
  removeTaskAttachment: (taskId: string, attachmentId: string) => void;
  sweepArchivedTasks: (reference?: Date) => void;
  restoreArchivedTask: (taskId: string) => void;

  // Calendar
  events: CalendarEvent[];
  calendarView: CalendarViewMode;
  selectedDate: string;
  selectedEventId: string | null;
  setCalendarView: (view: CalendarViewMode) => void;
  setSelectedDate: (isoDate: string) => void;
  selectEvent: (id: string | null) => void;
  addEvent: (input: NewEventInput) => CalendarEvent;
  updateEvent: (id: string, patch: Partial<Omit<CalendarEvent, 'id'>>) => void;
  deleteEvent: (id: string) => void;

  // AXION Desktop Widget simulation
  widgetExpanded: boolean;
  widgetVisible: boolean;
  widgetPosition: WidgetPosition | null;
  widgetSoundEnabled: boolean;
  companionConcept: CompanionConcept;
  setWidgetExpanded: (expanded: boolean) => void;
  setWidgetVisible: (visible: boolean) => void;
  setWidgetPosition: (pos: WidgetPosition | null) => void;
  resetWidgetPosition: () => void;
  setWidgetSoundEnabled: (enabled: boolean) => void;
  setCompanionConcept: (concept: CompanionConcept) => void;

  // Reflex Lab (interactive aim training)
  reflexLabGateEnabled: boolean;
  setReflexLabGateEnabled: (enabled: boolean) => void;
  reflexDurationSec: ReflexDurationSec;
  setReflexDurationSec: (duration: ReflexDurationSec) => void;
  reflexLastSession: ReflexSessionResult | null;
  reflexHistory: ReflexSessionResult[];
  reflexBestScore: number | null;
  recordReflexSession: (result: ReflexSessionResult) => void;

  // Non-intrusive reminder simulation
  deadlineDayTime: string;
  setDeadlineDayTime: (hhmm: string) => void;
  activeToasts: ReminderNotification[];
  reminderHistory: ReminderNotification[];
  reminderDrawerOpen: boolean;
  setReminderDrawerOpen: (open: boolean) => void;
  evaluateReminders: (reference?: Date) => ReminderNotification | null;
  simulateReminder: (
    milestone: ReminderMilestone,
    taskId?: string
  ) => { ok: boolean; reason?: string; notification?: ReminderNotification };
  dismissToast: (notificationId: string) => void;
  resetSimulatedMilestones: () => void;

  // Ambient particles
  particles: ParticleSettings;
  updateParticles: (patch: Partial<ParticleSettings>) => void;
  resetParticles: () => void;

  // Prototype reset
  resetDemoData: () => void;
}

const STORAGE_KEY = AXION_STORAGE_KEY;
const MAX_REFLEX_HISTORY = 20;
const VALID_COMPANION_CONCEPTS: readonly CompanionConcept[] = [
  'neutral',
  'orb',
  'bot',
  'entity',
];

function isValidCompanionConcept(value: unknown): value is CompanionConcept {
  return (
    typeof value === 'string' &&
    (VALID_COMPANION_CONCEPTS as readonly string[]).includes(value)
  );
}

function normalizeReflexSession(
  raw: Partial<ReflexSessionResult> | null | undefined
): ReflexSessionResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const hits = typeof raw.hits === 'number' && Number.isFinite(raw.hits) ? raw.hits : 0;
  const misses =
    typeof raw.misses === 'number' && Number.isFinite(raw.misses) ? raw.misses : 0;
  const completedAt =
    typeof raw.completedAt === 'string' && raw.completedAt
      ? raw.completedAt
      : new Date().toISOString();
  const durationSec: ReflexDurationSec = raw.durationSec === 90 ? 90 : 60;
  const spawned =
    typeof raw.spawned === 'number' && Number.isFinite(raw.spawned)
      ? Math.max(hits, raw.spawned)
      : hits;
  const accuracy =
    typeof raw.accuracy === 'number' && Number.isFinite(raw.accuracy)
      ? raw.accuracy
      : hits + misses > 0
        ? Math.round((hits / (hits + misses)) * 100)
        : 0;
  const avgReactionMs =
    typeof raw.avgReactionMs === 'number' && Number.isFinite(raw.avgReactionMs)
      ? raw.avgReactionMs
      : 0;
  const bestReactionMs =
    typeof raw.bestReactionMs === 'number' && Number.isFinite(raw.bestReactionMs)
      ? raw.bestReactionMs
      : null;
  const score =
    typeof raw.score === 'number' && Number.isFinite(raw.score) ? raw.score : 0;
  const id =
    typeof raw.id === 'string' && raw.id
      ? raw.id
      : `reflex-legacy-${completedAt}`;

  return {
    id,
    completedAt,
    durationSec,
    spawned,
    hits,
    misses,
    accuracy,
    avgReactionMs,
    bestReactionMs,
    score,
  };
}

function stripAttachmentPreviewUrls(tasks: Task[]): Task[] {
  return tasks.map((task) => ({
    ...task,
    attachments: (task.attachments ?? []).map(({ previewUrl: _drop, ...rest }) => rest),
  }));
}

export const useAxionStore = create<AxionState>()(
  persist(
    (set, get) => ({
      activeRoute: 'overview',
      setActiveRoute: (route) => set({ activeRoute: route }),

      tasks: createSeedTasks(),
      selectedTaskId: null,
      selectTask: (id) => set({ selectedTaskId: id }),

      addTask: (input) => {
        const newTask: Task = {
          id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: input.title.trim(),
          notes: input.notes?.trim() ?? '',
          priority: input.priority,
          category: input.category,
          dueDate: input.dueDate,
          completed: false,
          isMainQuest: Boolean(input.isMainQuest),
          estimatedMinutes: input.estimatedMinutes ?? 30,
          attachments: input.attachments ?? [],
          triggeredMilestones: [],
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          tasks: [
            newTask,
            ...state.tasks.map((t) =>
              newTask.isMainQuest ? { ...t, isMainQuest: false } : t
            ),
          ],
        }));

        return newTask;
      },

      updateTask: (id, patch) => {
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id === id) {
              const dueDateChanged =
                patch.dueDate !== undefined && patch.dueDate !== task.dueDate;
              return {
                ...task,
                ...patch,
                triggeredMilestones: dueDateChanged
                  ? []
                  : (patch.triggeredMilestones ?? task.triggeredMilestones),
              };
            }
            if (patch.isMainQuest) {
              return { ...task, isMainQuest: false };
            }
            return task;
          }),
        }));
      },

      deleteTask: (id) => {
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
          selectedTaskId: state.selectedTaskId === id ? null : state.selectedTaskId,
          activeToasts: state.activeToasts.filter((n) => n.taskId !== id),
        }));
      },

      toggleTaskComplete: (id) => {
        set((state) => {
          const target = state.tasks.find((t) => t.id === id);
          if (!target) return state;
          const nextCompleted = !target.completed;
          return {
            tasks: state.tasks.map((t) =>
              t.id === id
                ? {
                    ...t,
                    completed: nextCompleted,
                    completedAt: nextCompleted
                      ? new Date().toISOString()
                      : undefined,
                    archivedAt: undefined,
                  }
                : t
            ),
            activeToasts: nextCompleted
              ? state.activeToasts.filter((n) => n.taskId !== id)
              : state.activeToasts,
          };
        });
      },

      setMainQuest: (id) => {
        set((state) => ({
          tasks: state.tasks.map((t) => ({
            ...t,
            isMainQuest: t.id === id,
          })),
        }));
      },

      addTaskAttachments: (taskId, attachments) => {
        if (attachments.length === 0) return;
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? { ...t, attachments: [...(t.attachments ?? []), ...attachments] }
              : t
          ),
        }));
      },

      removeTaskAttachment: (taskId, attachmentId) => {
        set((state) => {
          const targetTask = state.tasks.find((t) => t.id === taskId);
          const removed = targetTask?.attachments.find((a) => a.id === attachmentId);
          if (removed?.previewUrl) {
            try {
              URL.revokeObjectURL(removed.previewUrl);
            } catch {
              // ignore revoke error
            }
          }
          return {
            tasks: state.tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    attachments: (t.attachments ?? []).filter(
                      (a) => a.id !== attachmentId
                    ),
                  }
                : t
            ),
          };
        });
      },

      sweepArchivedTasks: (reference = new Date()) => {
        set((state) => {
          let changed = false;
          const nextTasks = state.tasks.map((t) => {
            if (!t.archivedAt && t.completed && isTaskArchived(t, reference)) {
              changed = true;
              return { ...t, archivedAt: reference.toISOString() };
            }
            return t;
          });
          return changed ? { tasks: nextTasks } : state;
        });
      },

      restoreArchivedTask: (taskId) => {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  completed: false,
                  completedAt: undefined,
                  archivedAt: undefined,
                }
              : t
          ),
        }));
      },

      events: createSeedEvents(),
      calendarView: 'month',
      selectedDate: getTodayISO(),
      selectedEventId: null,

      setCalendarView: (view) => set({ calendarView: view }),
      setSelectedDate: (isoDate) => set({ selectedDate: isoDate }),
      selectEvent: (id) => set({ selectedEventId: id }),

      addEvent: (input) => {
        const created: CalendarEvent = {
          id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...input,
          title: input.title.trim(),
        };
        set((state) => ({
          events: [...state.events, created],
          selectedEventId: created.id,
          selectedDate: created.date,
        }));
        return created;
      },

      updateEvent: (id, patch) => {
        set((state) => ({
          events: state.events.map((evt) =>
            evt.id === id ? { ...evt, ...patch } : evt
          ),
        }));
      },

      deleteEvent: (id) => {
        set((state) => ({
          events: state.events.filter((evt) => evt.id !== id),
          selectedEventId:
            state.selectedEventId === id ? null : state.selectedEventId,
        }));
      },

      widgetExpanded: false,
      widgetVisible: true,
      widgetPosition: null,
      widgetSoundEnabled: true,
      companionConcept: 'neutral',

      setWidgetExpanded: (expanded) => set({ widgetExpanded: expanded }),
      setWidgetVisible: (visible) =>
        set((state) => ({
          widgetVisible: visible,
          widgetExpanded: visible ? state.widgetExpanded : false,
        })),
      setWidgetPosition: (pos) => set({ widgetPosition: pos }),
      resetWidgetPosition: () => set({ widgetPosition: null }),
      setWidgetSoundEnabled: (enabled) => set({ widgetSoundEnabled: enabled }),
      setCompanionConcept: (concept) => set({ companionConcept: concept }),

      reflexLabGateEnabled: false,
      setReflexLabGateEnabled: (enabled) => set({ reflexLabGateEnabled: enabled }),
      reflexDurationSec: 60,
      setReflexDurationSec: (duration) => set({ reflexDurationSec: duration }),
      reflexLastSession: null,
      reflexHistory: [],
      reflexBestScore: null,
      recordReflexSession: (result) =>
        set((state) => ({
          reflexLastSession: result,
          reflexHistory: [result, ...state.reflexHistory].slice(
            0,
            MAX_REFLEX_HISTORY
          ),
          reflexBestScore:
            state.reflexBestScore === null
              ? result.score
              : Math.max(state.reflexBestScore, result.score),
        })),

      deadlineDayTime: '09:00',
      setDeadlineDayTime: (hhmm) => set({ deadlineDayTime: hhmm }),
      activeToasts: [],
      reminderHistory: [],
      reminderDrawerOpen: false,
      setReminderDrawerOpen: (open) => set({ reminderDrawerOpen: open }),

      evaluateReminders: (reference = new Date()) => {
        const state = get();
        if (state.activeToasts.length > 0) return null;

        const candidates: Array<{ task: Task; milestone: ReminderMilestone }> = [];
        for (const task of state.tasks) {
          if (isTaskArchived(task, reference)) continue;
          const eligible = getEligibleMilestone(
            task,
            state.deadlineDayTime,
            reference
          );
          if (eligible) {
            candidates.push({ task, milestone: eligible });
          }
        }

        if (candidates.length === 0) return null;

        const priorityOrder: Record<ReminderMilestone, number> = {
          'deadline-day': 0,
          'H-1': 1,
          'H-2': 2,
        };
        candidates.sort(
          (a, b) => priorityOrder[a.milestone] - priorityOrder[b.milestone]
        );

        const chosen = candidates[0];
        const notification = createReminderNotification(
          chosen.task,
          chosen.milestone,
          state.deadlineDayTime,
          false
        );

        set((prev) => ({
          tasks: prev.tasks.map((t) =>
            t.id === chosen.task.id
              ? {
                  ...t,
                  triggeredMilestones: [
                    ...t.triggeredMilestones,
                    chosen.milestone,
                  ],
                }
              : t
          ),
          activeToasts: [notification],
          reminderHistory: [notification, ...prev.reminderHistory].slice(0, 20),
        }));

        return notification;
      },

      simulateReminder: (milestone, taskId) => {
        const state = get();
        const incomplete = state.tasks.filter(
          (t) => !t.completed && !isTaskArchived(t)
        );

        let target: Task | undefined;
        if (taskId) {
          target = incomplete.find((t) => t.id === taskId);
        } else {
          target =
            incomplete.find(
              (t) => !t.triggeredMilestones.includes(milestone)
            ) ?? incomplete[0];
        }

        if (!target) {
          return {
            ok: false,
            reason: 'No incomplete tasks available — quiet state active.',
          };
        }

        if (target.triggeredMilestones.includes(milestone)) {
          return {
            ok: false,
            reason: `${milestone} already fired once for "${target.title}". Reset milestones to replay.`,
          };
        }

        const notification = createReminderNotification(
          target,
          milestone,
          state.deadlineDayTime,
          true
        );

        set((prev) => ({
          tasks: prev.tasks.map((t) =>
            t.id === target!.id
              ? {
                  ...t,
                  triggeredMilestones: [...t.triggeredMilestones, milestone],
                }
              : t
          ),
          activeToasts: [
            notification,
            ...prev.activeToasts.filter((n) => n.taskId !== target!.id),
          ].slice(0, 2),
          reminderHistory: [notification, ...prev.reminderHistory].slice(0, 20),
        }));

        return { ok: true, notification };
      },

      dismissToast: (notificationId) => {
        set((state) => ({
          activeToasts: state.activeToasts.filter((n) => n.id !== notificationId),
          reminderHistory: state.reminderHistory.map((n) =>
            n.id === notificationId ? { ...n, dismissed: true } : n
          ),
        }));
      },

      resetSimulatedMilestones: () => {
        set((state) => ({
          tasks: state.tasks.map((t) => ({
            ...t,
            triggeredMilestones: [],
          })),
          activeToasts: [],
          reminderHistory: [],
        }));
      },

      particles: DEFAULT_PARTICLE_SETTINGS,
      updateParticles: (patch) =>
        set((state) => ({
          particles: { ...state.particles, ...patch },
        })),
      resetParticles: () => set({ particles: DEFAULT_PARTICLE_SETTINGS }),

      resetDemoData: () => {
        set({
          tasks: createSeedTasks(),
          selectedTaskId: null,
          events: createSeedEvents(),
          selectedDate: getTodayISO(),
          selectedEventId: null,
          widgetExpanded: false,
          widgetVisible: true,
          widgetPosition: null,
          widgetSoundEnabled: true,
          companionConcept: 'neutral',
          reflexLabGateEnabled: false,
          reflexDurationSec: 60,
          reflexLastSession: null,
          reflexHistory: [],
          reflexBestScore: null,
          deadlineDayTime: '09:00',
          activeToasts: [],
          reminderHistory: [],
          particles: DEFAULT_PARTICLE_SETTINGS,
        });
      },
    }),
    {
      name: STORAGE_KEY,
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<AxionState>;
        const normalizedLast = normalizeReflexSession(persisted.reflexLastSession);
        const normalizedHistory = Array.isArray(persisted.reflexHistory)
          ? persisted.reflexHistory
              .map((entry) => normalizeReflexSession(entry))
              .filter((entry): entry is ReflexSessionResult => entry !== null)
              .slice(0, MAX_REFLEX_HISTORY)
          : normalizedLast
            ? [normalizedLast]
            : [];

        return {
          ...currentState,
          // Preserve user-created records verbatim — never overwrite with seed fixtures
          activeRoute: persisted.activeRoute ?? currentState.activeRoute,
          tasks: Array.isArray(persisted.tasks)
            ? persisted.tasks
            : currentState.tasks,
          events: Array.isArray(persisted.events)
            ? persisted.events
            : currentState.events,
          calendarView: persisted.calendarView ?? currentState.calendarView,
          widgetExpanded: false,
          widgetVisible:
            typeof persisted.widgetVisible === 'boolean'
              ? persisted.widgetVisible
              : currentState.widgetVisible,
          widgetPosition:
            persisted.widgetPosition !== undefined
              ? persisted.widgetPosition
              : currentState.widgetPosition,
          widgetSoundEnabled:
            typeof persisted.widgetSoundEnabled === 'boolean'
              ? persisted.widgetSoundEnabled
              : currentState.widgetSoundEnabled,
          companionConcept: isValidCompanionConcept(persisted.companionConcept)
            ? persisted.companionConcept
            : 'neutral',
          reflexLabGateEnabled:
            typeof persisted.reflexLabGateEnabled === 'boolean'
              ? persisted.reflexLabGateEnabled
              : currentState.reflexLabGateEnabled,
          reflexDurationSec: persisted.reflexDurationSec === 90 ? 90 : 60,
          reflexLastSession: normalizedLast,
          reflexHistory: normalizedHistory,
          reflexBestScore:
            typeof persisted.reflexBestScore === 'number' &&
            Number.isFinite(persisted.reflexBestScore)
              ? persisted.reflexBestScore
              : currentState.reflexBestScore,
          deadlineDayTime:
            typeof persisted.deadlineDayTime === 'string' &&
            persisted.deadlineDayTime
              ? persisted.deadlineDayTime
              : currentState.deadlineDayTime,
          reminderHistory: Array.isArray(persisted.reminderHistory)
            ? persisted.reminderHistory
            : currentState.reminderHistory,
          particles: {
            ...currentState.particles,
            ...(persisted.particles ?? {}),
          },
        };
      },
      partialize: (state) => ({
        activeRoute: state.activeRoute,
        tasks: stripAttachmentPreviewUrls(state.tasks),
        events: state.events,
        calendarView: state.calendarView,
        // widgetExpanded is intentionally NOT persisted so startup simulation always opens compact
        widgetVisible: state.widgetVisible,
        widgetPosition: state.widgetPosition,
        widgetSoundEnabled: state.widgetSoundEnabled,
        companionConcept: state.companionConcept,
        reflexLabGateEnabled: state.reflexLabGateEnabled,
        reflexDurationSec: state.reflexDurationSec,
        reflexLastSession: state.reflexLastSession,
        reflexHistory: state.reflexHistory,
        reflexBestScore: state.reflexBestScore,
        deadlineDayTime: state.deadlineDayTime,
        reminderHistory: state.reminderHistory,
        particles: state.particles,
      }),
    }
  )
);
