import { eachDayOfInterval, endOfWeek, format, startOfWeek } from 'date-fns';
import { useState } from 'react';
import type { CalendarEvent, Task } from '../../types/axion';
import {
  computeRescheduledTimes,
  getActiveDeadlineTasks,
} from '../../utils/calendar';
import { getDaysUntil, getTodayISO, timeToMinutes, toISODate } from '../../utils/dates';
import type { PendingReschedule } from './RescheduleConfirmDialog';
import styles from './WeekView.module.css';

interface WeekViewProps {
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

const START_HOUR = 8;
const END_HOUR = 20;
const HOUR_HEIGHT = 48;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

function categoryClass(cat: CalendarEvent['category']): string {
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

function dotToneClass(task: Task): string {
  const days = getDaysUntil(task.dueDate);
  if (days < 0) return styles.dotOverdue;
  if (days <= 1) return styles.dotAmber;
  return styles.dotSage;
}

export function WeekView({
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
}: WeekViewProps) {
  const todayISO = getTodayISO();
  const weekStart = startOfWeek(cursorDate, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(cursorDate, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
  const activeDeadlines = getActiveDeadlineTasks(tasks);

  const [dropSlot, setDropSlot] = useState<{
    date: string;
    startTime: string;
    endTime: string;
    invalid?: boolean;
  } | null>(null);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowOffset =
    nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60
      ? ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT
      : null;

  const resolveDragged = (transferId: string): CalendarEvent | undefined => {
    const id = transferId || draggedEventId;
    if (!id) return undefined;
    return events.find((e) => e.id === id);
  };

  return (
    <div className={`${styles.weekWrap} ax-view-switch`}>
      <div className={styles.headerGrid}>
        <div aria-hidden="true" />
        {days.map((day) => {
          const iso = toISODate(day);
          const isToday = iso === todayISO;
          const isSelected = iso === selectedDate;
          return (
            <button
              key={iso}
              type="button"
              className={`${styles.dayHeader} ${
                isSelected ? styles.dayHeaderSelected : ''
              }`}
              onClick={() => onSelectDate(iso)}
            >
              <span className={styles.dayName}>{format(day, 'EEE')}</span>
              <span
                className={`${styles.dayDate} tabular-nums ${
                  isToday ? styles.dayDateToday : ''
                }`}
              >
                {format(day, 'd')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Deadlines strip */}
      <div className={styles.deadlinesStrip}>
        <span className={styles.stripLabel}>Due</span>
        {days.map((day) => {
          const iso = toISODate(day);
          const dueTasks = activeDeadlines.filter((t) => t.dueDate === iso);
          return (
            <div key={iso} className={styles.stripCell}>
              {dueTasks.slice(0, 2).map((t) => (
                <span
                  key={t.id}
                  className={styles.deadlinePill}
                  title={`${t.title} (${t.priority})`}
                >
                  <span
                    className={`${styles.pillDot} ${dotToneClass(t)}`}
                    aria-hidden="true"
                  />
                  <span className={styles.pillText}>{t.title}</span>
                </span>
              ))}
            </div>
          );
        })}
      </div>

      {/* Time grid */}
      <div className={styles.timelineScroll}>
        <div className={styles.hourLabels} aria-hidden="true">
          {HOURS.map((h) => (
            <div key={h} className={`${styles.hourLabel} tabular-nums`}>
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {days.map((day) => {
          const iso = toISODate(day);
          const isToday = iso === todayISO;
          const isSelected = iso === selectedDate;
          const dayEvents = events.filter((e) => e.date === iso);

          return (
            <div
              key={iso}
              data-date={iso}
              className={`${styles.dayColumn} ${
                isSelected ? styles.dayColumnSelected : ''
              }`}
              onClick={() => onSelectDate(iso)}
              onDragOver={(e) => {
                e.preventDefault();
                const evt = resolveDragged(e.dataTransfer.getData('text/plain'));
                if (!evt) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const offsetY = Math.max(0, e.clientY - rect.top);
                const rawMinutes = START_HOUR * 60 + (offsetY / HOUR_HEIGHT) * 60;
                const next = computeRescheduledTimes(
                  evt.startTime,
                  evt.endTime,
                  rawMinutes,
                  START_HOUR,
                  END_HOUR
                );
                const invalid = iso === evt.date && next.startTime === evt.startTime;
                e.dataTransfer.dropEffect = invalid ? 'none' : 'move';
                setDropSlot({
                  date: iso,
                  startTime: next.startTime,
                  endTime: next.endTime,
                  invalid,
                });
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDropSlot((curr) => (curr?.date === iso ? null : curr));
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const evt = resolveDragged(e.dataTransfer.getData('text/plain'));
                const rect = e.currentTarget.getBoundingClientRect();
                const offsetY = Math.max(0, e.clientY - rect.top);
                setDropSlot(null);
                onDragEventEnd();
                if (!evt) return;
                const rawMinutes = START_HOUR * 60 + (offsetY / HOUR_HEIGHT) * 60;
                const next = computeRescheduledTimes(
                  evt.startTime,
                  evt.endTime,
                  rawMinutes,
                  START_HOUR,
                  END_HOUR
                );
                if (iso === evt.date && next.startTime === evt.startTime) return;
                onRequestReschedule({
                  event: evt,
                  proposedDate: iso,
                  proposedStartTime: next.startTime,
                  proposedEndTime: next.endTime,
                });
              }}
            >
              {HOURS.map((h) => (
                <div key={h} className={styles.hourLine} />
              ))}

              {dropSlot && dropSlot.date === iso && (
                <div
                  className={`${styles.dropPreview} ${
                    dropSlot.invalid ? styles.dropPreviewInvalid : ''
                  }`}
                  style={{
                    insetBlockStart: `${
                      ((timeToMinutes(dropSlot.startTime) - START_HOUR * 60) /
                        60) *
                      HOUR_HEIGHT
                    }px`,
                    blockSize: `${Math.max(
                      24,
                      ((timeToMinutes(dropSlot.endTime) -
                        timeToMinutes(dropSlot.startTime)) /
                        60) *
                        HOUR_HEIGHT -
                        2
                    )}px`,
                  }}
                  aria-hidden="true"
                >
                  <span className={`${styles.dropPreviewLabel} tabular-nums`}>
                    {dropSlot.invalid
                      ? 'Same slot'
                      : `${dropSlot.startTime} – ${dropSlot.endTime}`}
                  </span>
                </div>
              )}

              {isToday && nowOffset !== null && (
                <div
                  className={styles.nowLine}
                  style={{ insetBlockStart: `${nowOffset}px` }}
                  aria-hidden="true"
                />
              )}

              {dayEvents.map((evt) => {
                const startMin = Math.max(
                  START_HOUR * 60,
                  timeToMinutes(evt.startTime)
                );
                const endMin = Math.min(
                  END_HOUR * 60,
                  Math.max(startMin + 30, timeToMinutes(evt.endTime))
                );
                const top = ((startMin - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                const height = Math.max(
                  26,
                  ((endMin - startMin) / 60) * HOUR_HEIGHT - 2
                );

                return (
                  <button
                    key={evt.id}
                    type="button"
                    draggable
                    data-event-id={evt.id}
                    className={`${styles.eventBlock} ${categoryClass(evt.category)} ${
                      selectedEventId === evt.id ? styles.eventBlockSelected : ''
                    } ${draggedEventId === evt.id ? styles.eventBlockDragging : ''}`}
                    style={{
                      insetBlockStart: `${top}px`,
                      blockSize: `${height}px`,
                    }}
                    title={`${evt.startTime}–${evt.endTime} · ${evt.title} — Drag to reschedule`}
                    onDragStart={(e) => {
                      e.stopPropagation();
                      onDragEventStart(evt.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', evt.id);
                    }}
                    onDragEnd={() => {
                      onDragEventEnd();
                      setDropSlot(null);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDate(iso);
                      onSelectEvent(evt);
                    }}
                  >
                    <span className={`${styles.eventBlockTime} tabular-nums`}>
                      {evt.startTime}
                    </span>
                    <span className={styles.eventBlockTitle}>{evt.title}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
