import { format } from 'date-fns';
import { ChevronDown, ChevronRight, GripVertical, MapPin } from 'lucide-react';
import { useState } from 'react';
import type { CalendarEvent, Task } from '../../types/axion';
import { getActiveDeadlineTasks } from '../../utils/calendar';
import {
  formatDurationLabel,
  formatShortDate,
  getDaysUntil,
  parseISODate,
} from '../../utils/dates';
import { CountdownPill } from '../common/CountdownPill';
import { PriorityBadge } from '../common/PriorityBadge';
import styles from './SelectedDatePanel.module.css';

interface SelectedDatePanelProps {
  selectedDate: string;
  events: CalendarEvent[];
  tasks: Task[];
  draggedEventId: string | null;
  canDragToCalendar: boolean;
  onDragEventStart: (eventId: string) => void;
  onDragEventEnd: () => void;
  onEditEvent: (event: CalendarEvent) => void;
  onSelectDateAndEdit: (event: CalendarEvent) => void;
  onInspectTask: (taskId: string) => void;
}

export function SelectedDatePanel({
  selectedDate,
  events,
  tasks,
  draggedEventId,
  canDragToCalendar,
  onDragEventStart,
  onDragEventEnd,
  onEditEvent,
  onSelectDateAndEdit,
  onInspectTask,
}: SelectedDatePanelProps) {
  // Collapsed by default so selected-date schedule & deadlines command attention
  const [showUpcoming, setShowUpcoming] = useState(false);

  const dayEvents = events
    .filter((e) => e.date === selectedDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const dayTasks = getActiveDeadlineTasks(tasks)
    .filter((t) => t.dueDate === selectedDate)
    .sort((a, b) => {
      const rank = { urgent: 0, high: 1, medium: 2, low: 3 };
      return rank[a.priority] - rank[b.priority];
    });

  const upcomingEvents = events
    .filter((e) => getDaysUntil(e.date) >= 0 && e.date !== selectedDate)
    .sort((a, b) =>
      a.date !== b.date
        ? a.date.localeCompare(b.date)
        : a.startTime.localeCompare(b.startTime)
    )
    .slice(0, 6);

  const fullDateLabel = format(parseISODate(selectedDate), 'EEEE, MMMM d, yyyy');
  const shortDueLabel = format(parseISODate(selectedDate), 'MMMM d');

  return (
    <section
      className={styles.panel}
      aria-label={`Schedule and deadlines for ${fullDateLabel}`}
    >
      <div className={styles.header}>
        <div className={styles.dateBlock}>
          <span className={styles.eyebrow}>Selected Date</span>
          <h2 className={styles.dateHeading}>{fullDateLabel}</h2>
        </div>

        <span className={`${styles.summaryCounts} tabular-nums`}>
          {dayEvents.length} scheduled · {dayTasks.length}{' '}
          {dayTasks.length === 1 ? 'deadline' : 'deadlines'}
        </span>
      </div>

      <div className={styles.sectionsGrid}>
        {/* Scheduled Events */}
        <div className={styles.section}>
          <div className={styles.sectionHeaderRow}>
            <h3 className={styles.sectionTitle}>
              <span>Scheduled</span>
              <span className={`${styles.countBadge} tabular-nums`}>
                ({dayEvents.length})
              </span>
            </h3>
            {dayEvents.length > 0 && canDragToCalendar && (
              <span className={styles.dragCaption}>
                Drag to reschedule
              </span>
            )}
          </div>

          {dayEvents.length > 0 ? (
            <ul className={styles.list}>
              {dayEvents.map((evt) => (
                <li key={evt.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    draggable
                    data-event-id={evt.id}
                    data-drag-source="selected-date-panel"
                    className={`${styles.eventRow} ${
                      draggedEventId === evt.id ? styles.eventRowDragging : ''
                    }`}
                    title={`${evt.startTime}–${evt.endTime} · ${evt.title} — Drag onto calendar to reschedule or click to edit`}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', evt.id);
                      onDragEventStart(evt.id);
                    }}
                    onDragEnd={onDragEventEnd}
                    onClick={() => onEditEvent(evt)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onEditEvent(evt);
                      }
                    }}
                  >
                    <span className={styles.dragHandle} aria-hidden="true">
                      <GripVertical size={14} strokeWidth={1.6} />
                    </span>

                    <span className={styles.eventContent}>
                      <span className={styles.eventTopLine}>
                        <span className={`${styles.eventTime} tabular-nums`}>
                          {evt.startTime} – {evt.endTime}
                        </span>
                        <span className={styles.eventSeparator} aria-hidden="true">
                          —
                        </span>
                        <span className={styles.eventTitle}>{evt.title}</span>
                      </span>

                      {evt.location && (
                        <span className={styles.eventRoom}>
                          <MapPin size={14} strokeWidth={1.6} aria-hidden="true" />
                          <span>{evt.location}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatDurationLabel(evt.startTime, evt.endTime)}
                          </span>
                        </span>
                      )}

                      {evt.notes && (
                        <span className={styles.eventNotes}>{evt.notes}</span>
                      )}
                    </span>

                    <button
                      type="button"
                      className={styles.editHint}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditEvent(evt);
                      }}
                      aria-label={`Edit ${evt.title}`}
                    >
                      Edit
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyText}>
              No events scheduled on this date. Use “New Event” in the toolbar to add one.
            </p>
          )}
        </div>

        <div className={styles.sectionDivider} aria-hidden="true" />

        {/* Deadlines */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>
            <span>Deadlines</span>
            <span className={`${styles.countBadge} tabular-nums`}>
              ({dayTasks.length})
            </span>
          </h3>

          {dayTasks.length > 0 ? (
            <ul className={styles.list}>
              {dayTasks.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    className={styles.deadlineRow}
                    onClick={() => onInspectTask(task.id)}
                  >
                    <span className={styles.deadlineContent}>
                      <span className={styles.deadlineTitle}>{task.title}</span>
                      <span className={styles.deadlineMeta}>
                        <span>Due {shortDueLabel}</span>
                        <span aria-hidden="true">·</span>
                        <PriorityBadge priority={task.priority} />
                        {task.category && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{task.category}</span>
                          </>
                        )}
                      </span>
                    </span>
                    <CountdownPill dueDate={task.dueDate} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyText}>
              No open task deadlines due on this date.
            </p>
          )}
        </div>
      </div>

      {/* Collapsible Upcoming Events (collapsed by default) */}
      <div className={styles.upcomingSection}>
        <button
          type="button"
          className={styles.upcomingToggle}
          aria-expanded={showUpcoming}
          onClick={() => setShowUpcoming((v) => !v)}
        >
          {showUpcoming ? (
            <ChevronDown size={14} strokeWidth={1.7} aria-hidden="true" />
          ) : (
            <ChevronRight size={14} strokeWidth={1.7} aria-hidden="true" />
          )}
          <span>Upcoming Events ({upcomingEvents.length})</span>
        </button>

        {showUpcoming &&
          (upcomingEvents.length > 0 ? (
            <ul className={styles.list}>
              {upcomingEvents.map((evt) => (
                <li key={evt.id}>
                  <button
                    type="button"
                    className={styles.upcomingRow}
                    onClick={() => onSelectDateAndEdit(evt)}
                  >
                    <span className={styles.upcomingLeft}>
                      <span className={styles.upcomingTitle}>{evt.title}</span>
                      <span className={styles.upcomingMeta}>
                        {formatShortDate(evt.date)}
                        {evt.location ? ` · ${evt.location}` : ''}
                      </span>
                    </span>
                    <span className={`${styles.upcomingTime} tabular-nums`}>
                      {evt.startTime} – {evt.endTime}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyText}>No upcoming events.</p>
          ))}
      </div>
    </section>
  );
}
