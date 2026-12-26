import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { useState } from 'react';
import type { CalendarEvent, Task } from '../../types/axion';
import { getActiveDeadlineTasks } from '../../utils/calendar';
import { getTodayISO, toISODate } from '../../utils/dates';
import type { PendingReschedule } from './RescheduleConfirmDialog';
import styles from './MonthView.module.css';

interface MonthViewProps {
  cursorDate: Date;
  selectedDate: string;
  selectedEventId: string | null;
  draggedEventId: string | null;
  events: CalendarEvent[];
  tasks: Task[];
  onSelectDate: (isoDate: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onDragEventStart: (eventId: string) => void;
  onDragEventEnd: () => void;
  onRequestReschedule: (pending: PendingReschedule) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function categoryBorderClass(cat: CalendarEvent['category']): string {
  switch (cat) {
    case 'review':
      return styles.catReview;
    case 'meeting':
      return styles.catMeeting;
    case 'study':
      return styles.catStudy;
    default:
      return '';
  }
}

export function MonthView({
  cursorDate,
  selectedDate,
  selectedEventId,
  draggedEventId,
  events,
  tasks,
  onSelectDate,
  onSelectEvent,
  onDragEventStart,
  onDragEventEnd,
  onRequestReschedule,
}: MonthViewProps) {
  const todayISO = getTodayISO();
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [dragOverInvalidDate, setDragOverInvalidDate] = useState<string | null>(null);

  const monthStart = startOfMonth(cursorDate);
  const monthEnd = endOfMonth(cursorDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const eventsByDate = new Map<string, CalendarEvent[]>();
  for (const evt of events) {
    const list = eventsByDate.get(evt.date) ?? [];
    list.push(evt);
    eventsByDate.set(evt.date, list);
  }
  for (const list of eventsByDate.values()) {
    list.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  const activeDeadlineTasks = getActiveDeadlineTasks(tasks);
  const tasksByDate = new Map<string, Task[]>();
  for (const task of activeDeadlineTasks) {
    const list = tasksByDate.get(task.dueDate) ?? [];
    list.push(task);
    tasksByDate.set(task.dueDate, list);
  }

  const resolveDraggedEvent = (transferId: string): CalendarEvent | undefined => {
    const id = transferId || draggedEventId;
    if (!id) return undefined;
    return events.find((e) => e.id === id);
  };

  return (
    <div className={`${styles.gridWrap} ax-view-switch`}>
      <div className={styles.weekdays} aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <div key={day} className={styles.weekday}>
            {day}
          </div>
        ))}
      </div>

      <div className={styles.daysGrid} role="grid" aria-label="Monthly calendar">
        {days.map((day) => {
          const iso = toISODate(day);
          const inMonth = isSameMonth(day, cursorDate);
          const isToday = iso === todayISO;
          const isSelected = iso === selectedDate;
          const isDropTarget = dragOverDate === iso;
          const isDropInvalid = dragOverInvalidDate === iso;
          const dayEvents = eventsByDate.get(iso) ?? [];
          const dayTasks = tasksByDate.get(iso) ?? [];
          const hasDeadlines = dayTasks.length > 0;
          const visibleEvents = dayEvents.slice(0, 3);
          const overflow = dayEvents.length - visibleEvents.length;

          const deadlineTooltip = hasDeadlines
            ? `${dayTasks.length} active ${
                dayTasks.length === 1 ? 'deadline' : 'deadlines'
              }:\n${dayTasks
                .map((t) => `• ${t.title} (${t.priority})`)
                .join('\n')}`
            : undefined;

          return (
            <div
              key={iso}
              role="gridcell"
              tabIndex={0}
              data-date={iso}
              data-has-deadline={hasDeadlines ? 'true' : 'false'}
              data-deadline-count={dayTasks.length}
              aria-selected={isSelected}
              title={deadlineTooltip}
              aria-label={`${format(day, 'EEEE, MMMM d, yyyy')}, ${dayEvents.length} events, ${dayTasks.length} active ${dayTasks.length === 1 ? 'deadline' : 'deadlines'}`}
              className={`${styles.cell} ${!inMonth ? styles.cellOutside : ''} ${
                hasDeadlines ? styles.cellHasDeadline : ''
              } ${isSelected ? styles.cellSelected : ''} ${
                isDropTarget ? styles.cellDropTarget : ''
              } ${isDropInvalid ? styles.cellDropInvalid : ''}`}
              onClick={() => onSelectDate(iso)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDate(iso);
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                const dragged = resolveDraggedEvent(
                  e.dataTransfer.getData('text/plain')
                );
                if (dragged && dragged.date === iso) {
                  e.dataTransfer.dropEffect = 'none';
                  if (dragOverInvalidDate !== iso) setDragOverInvalidDate(iso);
                  if (dragOverDate === iso) setDragOverDate(null);
                  return;
                }
                e.dataTransfer.dropEffect = 'move';
                if (dragOverDate !== iso) setDragOverDate(iso);
                if (dragOverInvalidDate === iso) setDragOverInvalidDate(null);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDragOverDate((curr) => (curr === iso ? null : curr));
                  setDragOverInvalidDate((curr) => (curr === iso ? null : curr));
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = resolveDraggedEvent(
                  e.dataTransfer.getData('text/plain')
                );
                setDragOverDate(null);
                setDragOverInvalidDate(null);
                onDragEventEnd();
                if (!dropped || dropped.date === iso) return;
                onRequestReschedule({
                  event: dropped,
                  proposedDate: iso,
                  proposedStartTime: dropped.startTime,
                  proposedEndTime: dropped.endTime,
                });
              }}
            >
              <div className={styles.cellTop}>
                <span
                  className={`${styles.dayNum} tabular-nums ${
                    isToday ? styles.dayNumToday : ''
                  }`}
                >
                  {format(day, 'd')}
                </span>
              </div>

              <div className={styles.markers}>
                {visibleEvents.map((evt) => (
                  <button
                    key={evt.id}
                    type="button"
                    draggable
                    data-event-id={evt.id}
                    className={`${styles.eventChip} ${categoryBorderClass(
                      evt.category
                    )} ${selectedEventId === evt.id ? styles.eventChipSelected : ''} ${
                      draggedEventId === evt.id ? styles.eventChipDragging : ''
                    }`}
                    title={`${evt.startTime}–${evt.endTime} · ${evt.title}${
                      evt.location ? ` (${evt.location})` : ''
                    } — Drag to reschedule`}
                    onDragStart={(e) => {
                      e.stopPropagation();
                      onDragEventStart(evt.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', evt.id);
                    }}
                    onDragEnd={() => {
                      onDragEventEnd();
                      setDragOverDate(null);
                      setDragOverInvalidDate(null);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDate(iso);
                      onSelectEvent(evt);
                    }}
                  >
                    <span className="tabular-nums">{evt.startTime}</span>
                    <span>{evt.title}</span>
                  </button>
                ))}
                {overflow > 0 && (
                  <span className={`${styles.moreCount} tabular-nums`}>
                    +{overflow} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
