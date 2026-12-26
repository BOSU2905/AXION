import { format } from 'date-fns';
import type { CalendarEvent, Task } from '../../types/axion';
import {
  formatDurationLabel,
  getDaysUntil,
  parseISODate,
} from '../../utils/dates';
import { CountdownPill } from '../common/CountdownPill';
import styles from './AgendaView.module.css';

interface AgendaViewProps {
  events: CalendarEvent[];
  tasks: Task[];
  selectedEventId: string | null;
  onSelectDate: (isoDate: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onInspectTask: (taskId: string) => void;
}

const CATEGORY_LABELS: Record<CalendarEvent['category'], string> = {
  'deep-work': 'Deep Work',
  meeting: 'Meeting',
  review: 'Review',
  study: 'Study',
};

export function AgendaView({
  events,
  tasks,
  selectedEventId,
  onSelectDate,
  onSelectEvent,
  onInspectTask,
}: AgendaViewProps) {
  const dateSet = new Set<string>();
  for (const e of events) {
    if (getDaysUntil(e.date) >= -1) dateSet.add(e.date);
  }
  for (const t of tasks) {
    if (!t.completed && getDaysUntil(t.dueDate) >= -1) dateSet.add(t.dueDate);
  }

  const sortedDates = Array.from(dateSet).sort();

  if (sortedDates.length === 0) {
    return (
      <p className={`${styles.empty} ax-view-switch`}>
        Nothing scheduled on the upcoming horizon.
      </p>
    );
  }

  return (
    <div className={`${styles.agenda} ax-view-switch`}>
      {sortedDates.map((iso) => {
        const dayDiff = getDaysUntil(iso);
        const dayEvents = events
          .filter((e) => e.date === iso)
          .sort((a, b) => a.startTime.localeCompare(b.startTime));
        const dayTasks = tasks.filter((t) => !t.completed && t.dueDate === iso);

        const relLabel =
          dayDiff === 0
            ? 'Today'
            : dayDiff === 1
              ? 'Tomorrow'
              : dayDiff === -1
                ? 'Yesterday'
                : format(parseISODate(iso), 'EEEE');

        return (
          <section key={iso} className={styles.dayBlock}>
            <div className={styles.dayHeadingRow}>
              <h2
                className={`${styles.dayTitle} ${
                  dayDiff === 0 ? styles.dayTitleToday : ''
                }`}
              >
                {relLabel}
              </h2>
              <span className={`${styles.daySub} tabular-nums`}>
                {format(parseISODate(iso), 'MMMM d, yyyy')}
              </span>
            </div>

            <ul className={styles.entries}>
              {dayEvents.map((evt) => (
                <li key={evt.id}>
                  <button
                    type="button"
                    className={`${styles.entryRow} ${
                      selectedEventId === evt.id ? styles.entrySelected : ''
                    }`}
                    onClick={() => {
                      onSelectDate(iso);
                      onSelectEvent(evt);
                    }}
                  >
                    <span className={`${styles.timeCol} tabular-nums`}>
                      <span>
                        {evt.startTime} – {evt.endTime}
                      </span>
                      <span className={styles.duration}>
                        {formatDurationLabel(evt.startTime, evt.endTime)}
                      </span>
                    </span>
                    <span className={styles.mainCol}>
                      <span className={styles.entryTitle}>{evt.title}</span>
                      <span className={styles.entrySub}>{evt.location}</span>
                    </span>
                    <span
                      className={`${styles.kindTag} ${
                        evt.category === 'deep-work'
                          ? styles.kindDeepWork
                          : evt.category === 'review'
                            ? styles.kindReview
                            : ''
                      }`}
                    >
                      {CATEGORY_LABELS[evt.category]}
                    </span>
                  </button>
                </li>
              ))}

              {dayTasks.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    className={styles.entryRow}
                    onClick={() => onInspectTask(task.id)}
                  >
                    <span className={styles.timeCol}>
                      <span>Deadline</span>
                      <span className={styles.duration}>{task.category ?? 'Task'}</span>
                    </span>
                    <span className={styles.mainCol}>
                      <span className={styles.entryTitle}>{task.title}</span>
                      <span className={styles.entrySub}>Task deliverable</span>
                    </span>
                    <CountdownPill dueDate={task.dueDate} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
