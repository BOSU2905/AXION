import {
  addMonths,
  addWeeks,
  endOfWeek,
  format,
  isSameMonth,
  isSameWeek,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AgendaView } from '../../components/calendar/AgendaView';
import { EventFormDialog } from '../../components/calendar/EventFormDialog';
import { MonthView } from '../../components/calendar/MonthView';
import {
  RescheduleConfirmDialog,
  type PendingReschedule,
} from '../../components/calendar/RescheduleConfirmDialog';
import { SelectedDatePanel } from '../../components/calendar/SelectedDatePanel';
import { WeekView } from '../../components/calendar/WeekView';
import { useAxionStore, type NewEventInput } from '../../stores/useAxionStore';
import type { CalendarEvent, CalendarViewMode } from '../../types/axion';
import { formatMonthYear, getTodayISO, parseISODate, toISODate } from '../../utils/dates';
import { isTaskArchived } from '../../utils/tasks';
import styles from './CalendarPage.module.css';

const VIEWS: Array<{ value: CalendarViewMode; label: string }> = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'agenda', label: 'Agenda' },
];

export function CalendarPage() {
  const events = useAxionStore((s) => s.events);
  const tasks = useAxionStore((s) => s.tasks);
  const calendarView = useAxionStore((s) => s.calendarView);
  const setCalendarView = useAxionStore((s) => s.setCalendarView);
  const selectedDate = useAxionStore((s) => s.selectedDate);
  const setSelectedDate = useAxionStore((s) => s.setSelectedDate);
  const selectedEventId = useAxionStore((s) => s.selectedEventId);
  const selectEvent = useAxionStore((s) => s.selectEvent);
  const addEvent = useAxionStore((s) => s.addEvent);
  const updateEvent = useAxionStore((s) => s.updateEvent);
  const deleteEvent = useAxionStore((s) => s.deleteEvent);
  const selectTask = useAxionStore((s) => s.selectTask);
  const setActiveRoute = useAxionStore((s) => s.setActiveRoute);

  const [cursorDate, setCursorDate] = useState<Date>(() =>
    parseISODate(selectedDate)
  );
  const [formState, setFormState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    event: CalendarEvent | null;
  }>({ open: false, mode: 'create', event: null });

  const [pendingReschedule, setPendingReschedule] =
    useState<PendingReschedule | null>(null);
  const [draggedEventId, setDraggedEventId] = useState<string | null>(null);

  // Single source of truth: keep visible calendar cursor synced to selectedDate
  useEffect(() => {
    setCursorDate(parseISODate(selectedDate));
  }, [selectedDate]);

  // If navigated directly from Overview/Widget with a selected event, open edit dialog cleanly
  const activeTasks = useMemo(
    () => tasks.filter((t) => !isTaskArchived(t)),
    [tasks]
  );

  const handleSelectDate = (iso: string) => {
    setSelectedDate(iso);
    selectEvent(null);
  };

  const navigateStep = (direction: -1 | 1) => {
    const today = new Date();
    const nextCursor =
      calendarView === 'week'
        ? direction === 1
          ? addWeeks(cursorDate, 1)
          : subWeeks(cursorDate, 1)
        : direction === 1
          ? addMonths(cursorDate, 1)
          : subMonths(cursorDate, 1);

    const includesToday =
      calendarView === 'week'
        ? isSameWeek(nextCursor, today, { weekStartsOn: 0 })
        : isSameMonth(nextCursor, today);

    const nextSelected = includesToday
      ? getTodayISO(today)
      : toISODate(
          calendarView === 'week'
            ? startOfWeek(nextCursor, { weekStartsOn: 0 })
            : startOfMonth(nextCursor)
        );

    setCursorDate(nextCursor);
    setSelectedDate(nextSelected);
    selectEvent(null);
  };

  const handleToday = () => {
    const today = new Date();
    setCursorDate(today);
    setSelectedDate(getTodayISO(today));
    selectEvent(null);
  };

  const rangeLabel =
    calendarView === 'week'
      ? `${format(startOfWeek(cursorDate), 'MMM d')} – ${format(
          endOfWeek(cursorDate),
          'MMM d, yyyy'
        )}`
      : formatMonthYear(cursorDate);

  const handleInspectTask = (taskId: string) => {
    selectTask(taskId);
    setActiveRoute('tasks');
  };

  const handleOpenCreate = () => {
    setFormState({ open: true, mode: 'create', event: null });
  };

  const handleOpenEdit = (event: CalendarEvent) => {
    setSelectedDate(event.date);
    selectEvent(event.id);
    setFormState({ open: true, mode: 'edit', event });
  };

  const handleSaveEvent = (data: NewEventInput, eventId?: string) => {
    if (eventId) {
      updateEvent(eventId, data);
      setSelectedDate(data.date);
      selectEvent(eventId);
    } else {
      addEvent(data);
    }
  };

  const handleConfirmReschedule = (updated: {
    eventId: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
  }) => {
    updateEvent(updated.eventId, {
      date: updated.date,
      startTime: updated.startTime,
      endTime: updated.endTime,
      location: updated.location,
    });
    setSelectedDate(updated.date);
    selectEvent(updated.eventId);
    setPendingReschedule(null);
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <p className="section-eyebrow">Temporal Horizon</p>
        <h1 id="main-heading" tabIndex={-1} className={`editorial-title ${styles.title}`}>
          Calendar
        </h1>
        <p className={styles.rangeSubtitle}>
          Plan classes, exams, and deadlines. Drag any event to reschedule with conflict review.
        </p>
      </header>

      <div className={styles.toolbar}>
        <div className={styles.navGroup}>
          <span className={`${styles.rangeLabel} tabular-nums`}>{rangeLabel}</span>
          <button
            type="button"
            className="ax-icon-btn"
            onClick={() => navigateStep(-1)}
            aria-label={calendarView === 'week' ? 'Previous week' : 'Previous month'}
          >
            <ChevronLeft size={16} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <button type="button" className="ax-btn ax-btn-subtle" onClick={handleToday}>
            Today
          </button>
          <button
            type="button"
            className="ax-icon-btn"
            onClick={() => navigateStep(1)}
            aria-label={calendarView === 'week' ? 'Next week' : 'Next month'}
          >
            <ChevronRight size={16} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.navGroup}>
          <div
            className={styles.viewSwitcher}
            role="tablist"
            aria-label="Calendar view mode"
          >
            {VIEWS.map((view) => (
              <button
                key={view.value}
                type="button"
                role="tab"
                aria-selected={calendarView === view.value}
                className={`${styles.viewBtn} ${
                  calendarView === view.value ? styles.viewBtnActive : ''
                }`}
                onClick={() => setCalendarView(view.value)}
              >
                {view.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="ax-btn ax-btn-primary"
            onClick={handleOpenCreate}
          >
            <Plus size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>New Event</span>
          </button>
        </div>
      </div>

      <div className={styles.workspace}>
        <div className={styles.mainView}>
          {calendarView === 'month' && (
            <MonthView
              cursorDate={cursorDate}
              selectedDate={selectedDate}
              selectedEventId={selectedEventId}
              draggedEventId={draggedEventId}
              events={events}
              tasks={activeTasks}
              onSelectDate={handleSelectDate}
              onSelectEvent={handleOpenEdit}
              onDragEventStart={setDraggedEventId}
              onDragEventEnd={() => setDraggedEventId(null)}
              onRequestReschedule={(pending) => setPendingReschedule(pending)}
            />
          )}

          {calendarView === 'week' && (
            <WeekView
              cursorDate={cursorDate}
              selectedDate={selectedDate}
              selectedEventId={selectedEventId}
              draggedEventId={draggedEventId}
              events={events}
              tasks={activeTasks}
              onSelectDate={handleSelectDate}
              onSelectEvent={handleOpenEdit}
              onDragEventStart={setDraggedEventId}
              onDragEventEnd={() => setDraggedEventId(null)}
              onRequestReschedule={(pending) => setPendingReschedule(pending)}
            />
          )}

          {calendarView === 'agenda' && (
            <AgendaView
              events={events}
              tasks={activeTasks}
              selectedEventId={selectedEventId}
              onSelectDate={handleSelectDate}
              onSelectEvent={handleOpenEdit}
              onInspectTask={handleInspectTask}
            />
          )}
        </div>

        <div className={styles.divider} aria-hidden="true" />

        <SelectedDatePanel
          selectedDate={selectedDate}
          events={events}
          tasks={activeTasks}
          draggedEventId={draggedEventId}
          canDragToCalendar={calendarView === 'month' || calendarView === 'week'}
          onDragEventStart={setDraggedEventId}
          onDragEventEnd={() => setDraggedEventId(null)}
          onEditEvent={handleOpenEdit}
          onSelectDateAndEdit={handleOpenEdit}
          onInspectTask={handleInspectTask}
        />
      </div>

      <EventFormDialog
        open={formState.open}
        mode={formState.mode}
        initialDate={selectedDate}
        event={formState.event}
        onClose={() => setFormState((s) => ({ ...s, open: false }))}
        onSave={handleSaveEvent}
        onDelete={deleteEvent}
      />

      <RescheduleConfirmDialog
        pending={pendingReschedule}
        allEvents={events}
        onCancel={() => setPendingReschedule(null)}
        onConfirm={handleConfirmReschedule}
      />
    </div>
  );
}
