export type NavDestination =
  | 'overview'
  | 'calendar'
  | 'tasks'
  | 'reflex-lab'
  | 'settings';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export type TaskCategory = 'Study' | 'Work';

export interface TaskAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  addedAt: string;
  /** Session-only object URL; stripped before persisting to localStorage */
  previewUrl?: string;
}

export type ReminderMilestone = 'H-2' | 'H-1' | 'deadline-day';

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  /** Optional category: Study or Work */
  category?: TaskCategory;
  /** ISO calendar date: YYYY-MM-DD */
  dueDate: string;
  completed: boolean;
  completedAt?: string;
  /** Set once a completed task passes the 7-day active retention window */
  archivedAt?: string;
  isMainQuest?: boolean;
  estimatedMinutes?: number;
  attachments: TaskAttachment[];
  /** Milestones that have already fired for this task (each fires at most once) */
  triggeredMilestones: ReminderMilestone[];
  createdAt: string;
}

export type EventCategory = 'deep-work' | 'meeting' | 'review' | 'study';

export interface CalendarEvent {
  id: string;
  title: string;
  /** ISO calendar date: YYYY-MM-DD */
  date: string;
  /** HH:mm 24-hour format */
  startTime: string;
  /** HH:mm 24-hour format */
  endTime: string;
  location: string;
  category: EventCategory;
  notes: string;
}

export type CalendarViewMode = 'month' | 'week' | 'agenda';

export interface WidgetPosition {
  x: number;
  y: number;
}

export interface ReminderNotification {
  id: string;
  taskId: string;
  taskTitle: string;
  milestone: ReminderMilestone;
  dueDate: string;
  message: string;
  triggeredAt: string;
  simulated?: boolean;
  dismissed?: boolean;
}

export interface ParticleSettings {
  enabled: boolean;
  count: number;
  opacity: number;
  speed: number;
  interactionRadius: number;
  showConnections: boolean;
}

export type QuoteTheme =
  | 'discipline'
  | 'courage'
  | 'love'
  | 'moving-on'
  | 'ambition'
  | 'comeback';

export interface TransmissionQuote {
  id: string;
  text: string;
  attribution?: string;
  source?: string;
  theme: QuoteTheme;
}

export type ReflexDurationSec = 60 | 90;

export type CompanionConcept = 'neutral' | 'orb' | 'bot' | 'entity';

export type CompanionMood =
  | 'idle'
  | 'curious'
  | 'thinking'
  | 'reminder'
  | 'happy'
  | 'sleeping';

export interface ReflexSessionResult {
  id: string;
  completedAt: string;
  durationSec: ReflexDurationSec;
  spawned: number;
  hits: number;
  misses: number;
  accuracy: number;
  avgReactionMs: number;
  bestReactionMs: number | null;
  score: number;
}
