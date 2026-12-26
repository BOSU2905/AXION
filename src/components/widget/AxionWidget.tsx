import { format } from 'date-fns';
import {
  ArrowUpRight,
  Calendar,
  Check,
  Maximize2,
  Minimize2,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useAxionStore } from '../../stores/useAxionStore';
import { formatTimeRemaining } from '../../utils/calendar';
import {
  formatShortDate,
  getDaysUntil,
  isOverdueTask,
  isTodayTask,
} from '../../utils/dates';
import { formatMilestoneLabel } from '../../utils/reminders';
import { playReminderChime } from '../../utils/sound';
import { isTaskArchived } from '../../utils/tasks';
import { CompanionCharacter } from '../companion/CompanionCharacters';
import { CountdownPill } from '../common/CountdownPill';
import styles from './AxionWidget.module.css';

const MARGIN = 16;

export function AxionWidget() {
  const tasks = useAxionStore((s) => s.tasks);
  const events = useAxionStore((s) => s.events);
  const widgetExpanded = useAxionStore((s) => s.widgetExpanded);
  const widgetVisible = useAxionStore((s) => s.widgetVisible);
  const widgetPosition = useAxionStore((s) => s.widgetPosition);
  const widgetSoundEnabled = useAxionStore((s) => s.widgetSoundEnabled);
  const companionConcept = useAxionStore((s) => s.companionConcept);
  const activeToasts = useAxionStore((s) => s.activeToasts);

  const setWidgetExpanded = useAxionStore((s) => s.setWidgetExpanded);
  const setWidgetVisible = useAxionStore((s) => s.setWidgetVisible);
  const setWidgetPosition = useAxionStore((s) => s.setWidgetPosition);
  const resetWidgetPosition = useAxionStore((s) => s.resetWidgetPosition);
  const setWidgetSoundEnabled = useAxionStore((s) => s.setWidgetSoundEnabled);
  const toggleTaskComplete = useAxionStore((s) => s.toggleTaskComplete);
  const dismissToast = useAxionStore((s) => s.dismissToast);
  const selectTask = useAxionStore((s) => s.selectTask);
  const selectEvent = useAxionStore((s) => s.selectEvent);
  const setSelectedDate = useAxionStore((s) => s.setSelectedDate);
  const setActiveRoute = useAxionStore((s) => s.setActiveRoute);

  const anchorRef = useRef<HTMLDivElement>(null);
  const playedIdsRef = useRef<Set<string>>(new Set());
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originRight: number;
    originTop: number;
  }>({ active: false, startX: 0, startY: 0, originRight: 24, originTop: 16 });

  const [dragging, setDragging] = useState(false);
  const activeReminder = activeToasts[0] ?? null;

  // Play soft chime once per unique reminder ID when sound is enabled
  useEffect(() => {
    if (!widgetVisible || !activeReminder) return;
    if (playedIdsRef.current.has(activeReminder.id)) return;
    playedIdsRef.current.add(activeReminder.id);
    if (widgetSoundEnabled) {
      playReminderChime();
    }
  }, [activeReminder, widgetSoundEnabled, widgetVisible]);

  // Keep dragged widget inside viewport on resize or expand/collapse
  useEffect(() => {
    if (!widgetPosition) return;
    const clamp = () => {
      const el = anchorRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const maxRight = Math.max(MARGIN, window.innerWidth - rect.width - MARGIN);
      const maxTop = Math.max(MARGIN, window.innerHeight - rect.height - MARGIN);
      const nextRight = Math.min(Math.max(MARGIN, widgetPosition.x), maxRight);
      const nextTop = Math.min(Math.max(MARGIN, widgetPosition.y), maxTop);
      if (nextRight !== widgetPosition.x || nextTop !== widgetPosition.y) {
        setWidgetPosition({ x: nextRight, y: nextTop });
      }
    };
    clamp();
    window.addEventListener('resize', clamp);
    return () => window.removeEventListener('resize', clamp);
  }, [widgetPosition, widgetExpanded, setWidgetPosition]);

  const activeTasks = useMemo(
    () => tasks.filter((t) => !isTaskArchived(t)),
    [tasks]
  );

  const todayTasks = useMemo(() => {
    return activeTasks
      .filter((t) => isTodayTask(t) || isOverdueTask(t))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (a.isMainQuest && !b.isMainQuest) return -1;
        if (!a.isMainQuest && b.isMainQuest) return 1;
        return getDaysUntil(a.dueDate) - getDaysUntil(b.dueDate);
      });
  }, [activeTasks]);

  const openTodayCount = todayTasks.filter((t) => !t.completed).length;
  const completedTodayCount = todayTasks.length - openTodayCount;
  const progressPct =
    todayTasks.length === 0
      ? 100
      : Math.round((completedTodayCount / todayTasks.length) * 100);

  // Derived from the exact same active tasks shown on Calendar
  const nextDeadline = useMemo(() => {
    return (
      activeTasks
        .filter((t) => !t.completed)
        .sort((a, b) => {
          const diff = getDaysUntil(a.dueDate) - getDaysUntil(b.dueDate);
          if (diff !== 0) return diff;
          const rank = { urgent: 0, high: 1, medium: 2, low: 3 };
          return rank[a.priority] - rank[b.priority];
        })[0] ?? null
    );
  }, [activeTasks]);

  const nextEvent = useMemo(() => {
    return (
      events
        .filter((e) => getDaysUntil(e.date) >= 0)
        .sort((a, b) =>
          a.date !== b.date
            ? a.date.localeCompare(b.date)
            : a.startTime.localeCompare(b.startTime)
        )[0] ?? null
    );
  }, [events]);

  if (!widgetVisible) return null;

  const hasOverdue = activeTasks.some((t) => isOverdueTask(t));
  const statusDotClass = activeReminder
    ? styles.dotAmber
    : hasOverdue
      ? styles.dotDanger
      : nextDeadline && getDaysUntil(nextDeadline.dueDate) <= 1
        ? styles.dotAmber
        : styles.dotSage;

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originRight: window.innerWidth - rect.right,
      originTop: rect.top,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !anchorRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const rect = anchorRef.current.getBoundingClientRect();
    const maxRight = Math.max(MARGIN, window.innerWidth - rect.width - MARGIN);
    const maxTop = Math.max(MARGIN, window.innerHeight - rect.height - MARGIN);
    setWidgetPosition({
      x: Math.min(Math.max(MARGIN, dragRef.current.originRight - dx), maxRight),
      y: Math.min(Math.max(MARGIN, dragRef.current.originTop + dy), maxTop),
    });
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const openTask = (taskId: string) => {
    selectTask(taskId);
    setActiveRoute('tasks');
  };

  const openCalendar = (dateISO?: string, eventId?: string) => {
    if (dateISO) setSelectedDate(dateISO);
    selectEvent(eventId ?? null);
    setActiveRoute('calendar');
  };

  const openCompanionExploration = () => {
    setActiveRoute('settings');
    window.setTimeout(() => {
      document
        .getElementById('companion-exploration')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  const derivedMood = activeReminder
    ? 'reminder'
    : todayTasks.length > 0 && progressPct === 100
      ? 'happy'
      : widgetExpanded
        ? 'curious'
        : 'idle';

  const positionStyle = widgetPosition
    ? {
        insetBlockStart: `${widgetPosition.y}px`,
        insetInlineEnd: `${widgetPosition.x}px`,
      }
    : {
        insetBlockStart: '16px',
        insetInlineEnd: '24px',
      };

  const renderReminderStrip = (insideExpanded: boolean) => {
    if (!activeReminder) return null;
    return (
      <div
        className={`${styles.reminderStrip} ${
          insideExpanded ? styles.reminderStripExpanded : 'ax-toast-enter'
        }`}
        role="status"
      >
        <div className={styles.reminderTop}>
          <span className={styles.reminderTag}>
            {formatMilestoneLabel(activeReminder.milestone)}
            {activeReminder.simulated ? ' · Preview' : ''}
          </span>
          <button
            type="button"
            className="ax-icon-btn"
            style={{ minInlineSize: '20px', minBlockSize: '20px' }}
            onClick={() => dismissToast(activeReminder.id)}
            aria-label={`Dismiss reminder for ${activeReminder.taskTitle}`}
          >
            <X size={12} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.reminderTitle} title={activeReminder.taskTitle}>
          {activeReminder.taskTitle}
        </div>
        <p className={styles.reminderMsg}>{activeReminder.message}</p>
        <div className={styles.reminderActions}>
          <button
            type="button"
            className={styles.remBtn}
            onClick={() => {
              openTask(activeReminder.taskId);
              dismissToast(activeReminder.id);
            }}
          >
            Open
          </button>
          <button
            type="button"
            className={`${styles.remBtn} ${styles.remBtnSage}`}
            onClick={() => toggleTaskComplete(activeReminder.taskId)}
          >
            <Check
              size={11}
              strokeWidth={1.8}
              style={{ marginInlineEnd: '3px', verticalAlign: '-1px' }}
              aria-hidden="true"
            />
            Done
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={anchorRef}
      className={styles.anchor}
      style={positionStyle}
      aria-label="AXION desktop widget simulation"
    >
      <aside
        className={`${styles.widget} ${
          widgetExpanded ? styles.expanded : styles.compact
        } ${activeReminder ? styles.hasReminder : ''} ${
          dragging ? styles.dragging : ''
        }`}
      >
        <div
          className={styles.topBar}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDoubleClick={resetWidgetPosition}
          title="Drag to reposition · Double-click to restore default position"
        >
          <span className={styles.identity}>
            {companionConcept === 'neutral' ? (
              <svg
                className={styles.reticleMark}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="12" cy="12" r="2.2" fill="#F0EFE9" />
              </svg>
            ) : (
              <CompanionCharacter
                concept={companionConcept}
                mood={derivedMood}
                size={22}
                paused={!widgetVisible}
              />
            )}
            <span className={styles.wordmark}>AXION</span>
            <span
              className={`${styles.statusDot} ${statusDotClass}`}
              aria-hidden="true"
            />
            {widgetExpanded && (
              <span className={`${styles.dateLabel} tabular-nums`}>
                {format(new Date(), 'EEE, MMM d')}
              </span>
            )}
          </span>

          <div className={styles.topActions}>
            {widgetExpanded && (
              <button
                type="button"
                className="ax-icon-btn"
                style={{ minInlineSize: '22px', minBlockSize: '22px' }}
                onClick={() => setWidgetSoundEnabled(!widgetSoundEnabled)}
                aria-label={
                  widgetSoundEnabled
                    ? 'Mute reminder sound'
                    : 'Enable reminder sound'
                }
                title={widgetSoundEnabled ? 'Sound on' : 'Sound muted'}
              >
                {widgetSoundEnabled ? (
                  <Volume2 size={13} strokeWidth={1.6} aria-hidden="true" />
                ) : (
                  <VolumeX size={13} strokeWidth={1.6} aria-hidden="true" />
                )}
              </button>
            )}

            {widgetPosition && (
              <button
                type="button"
                className="ax-icon-btn"
                style={{ minInlineSize: '22px', minBlockSize: '22px' }}
                onClick={resetWidgetPosition}
                aria-label="Restore default widget position"
                title="Restore default position"
              >
                <RotateCcw size={12} strokeWidth={1.6} aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              className="ax-icon-btn"
              style={{ minInlineSize: '22px', minBlockSize: '22px' }}
              onClick={() => setWidgetExpanded(!widgetExpanded)}
              aria-expanded={widgetExpanded}
              aria-label={
                widgetExpanded ? 'Collapse AXION widget' : 'Expand AXION widget'
              }
              title={widgetExpanded ? 'Collapse' : 'Expand'}
            >
              {widgetExpanded ? (
                <Minimize2 size={12} strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <Maximize2 size={12} strokeWidth={1.6} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="ax-icon-btn"
              style={{ minInlineSize: '22px', minBlockSize: '22px' }}
              onClick={() => setWidgetVisible(false)}
              aria-label="Hide AXION widget"
              title="Hide widget"
            >
              <X size={13} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* COMPACT STATE (~280 x 154px) */}
        {!widgetExpanded ? (
          <>
            <div className={styles.compactBody}>
              {nextDeadline ? (
                <button
                  type="button"
                  className={styles.deadlineBtn}
                  onClick={() => openTask(nextDeadline.id)}
                >
                  <span className={styles.deadlineInfo}>
                    <span className={styles.deadlineTitle}>
                      {nextDeadline.title}
                    </span>
                    <span className={`${styles.deadlineRemaining} tabular-nums`}>
                      {formatShortDate(nextDeadline.dueDate)}
                      {nextDeadline.category ? ` · ${nextDeadline.category}` : ''}
                    </span>
                  </span>
                  <CountdownPill dueDate={nextDeadline.dueDate} />
                </button>
              ) : (
                <p className={styles.quietText}>Nothing urgent today.</p>
              )}

              <div className={styles.progressWrap}>
                <div className={styles.microHeader}>
                  <span>Today’s Progress</span>
                  <span className="tabular-nums">
                    {completedTodayCount}/{todayTasks.length} · {progressPct}%
                  </span>
                </div>
                <div className={styles.progressTrack} aria-hidden="true">
                  <div
                    className={styles.progressFill}
                    style={{ inlineSize: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={styles.compactFooter}>
              <button
                type="button"
                className={styles.footerLink}
                onClick={() => openCalendar()}
              >
                <Calendar size={12} strokeWidth={1.6} aria-hidden="true" />
                <span>Calendar</span>
              </button>
              <button
                type="button"
                className={styles.footerLink}
                onClick={() => setWidgetExpanded(true)}
              >
                <span>Expand</span>
                <ArrowUpRight size={12} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          /* EXPANDED STATE (~356 x <=452px) */
          <>
            <div className={`${styles.expandedBody} ax-scroll`}>
              {renderReminderStrip(true)}

              <div className={styles.progressWrap}>
                <div className={styles.microHeader}>
                  <span>Daily Progress</span>
                  <span className="tabular-nums">
                    {completedTodayCount}/{todayTasks.length} · {progressPct}%
                  </span>
                </div>
                <div className={styles.progressTrack} aria-hidden="true">
                  <div
                    className={styles.progressFill}
                    style={{ inlineSize: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className={styles.sectionBlock}>
                <div className={styles.microHeader}>
                  <span>Today’s Tasks</span>
                  <span className="tabular-nums">{openTodayCount} open</span>
                </div>
                {todayTasks.length > 0 ? (
                  <ul className={styles.taskList}>
                    {todayTasks.slice(0, 4).map((task) => (
                      <li key={task.id} className={styles.taskRow}>
                        <input
                          type="checkbox"
                          className="ax-checkbox"
                          checked={task.completed}
                          onChange={() => toggleTaskComplete(task.id)}
                          aria-label={`Toggle "${task.title}"`}
                        />
                        <button
                          type="button"
                          className={`${styles.taskBtn} ${
                            task.completed ? styles.taskBtnDone : ''
                          }`}
                          onClick={() => openTask(task.id)}
                        >
                          {task.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.quietText}>Nothing urgent today.</p>
                )}
              </div>

              <div className={styles.quickPair}>
                <button
                  type="button"
                  className={styles.pairCard}
                  disabled={!nextDeadline}
                  onClick={() => nextDeadline && openTask(nextDeadline.id)}
                >
                  <span className={styles.microHeader}>Next Deadline</span>
                  <span className={styles.pairTitle}>
                    {nextDeadline ? nextDeadline.title : 'Clear'}
                  </span>
                  <span className={`${styles.pairSub} tabular-nums`}>
                    {nextDeadline
                      ? formatTimeRemaining(nextDeadline.dueDate)
                      : 'No pending items'}
                  </span>
                </button>

                <button
                  type="button"
                  className={styles.pairCard}
                  disabled={!nextEvent}
                  onClick={() =>
                    nextEvent && openCalendar(nextEvent.date, nextEvent.id)
                  }
                >
                  <span className={styles.microHeader}>Upcoming Event</span>
                  <span className={styles.pairTitle}>
                    {nextEvent ? nextEvent.title : 'Clear'}
                  </span>
                  <span className={`${styles.pairSub} tabular-nums`}>
                    {nextEvent
                      ? `${formatShortDate(nextEvent.date)} · ${nextEvent.startTime}`
                      : 'Schedule open'}
                  </span>
                </button>
              </div>
            </div>

            <div className={styles.expandedFooter}>
              <button
                type="button"
                className={styles.footerLink}
                onClick={() => openCalendar()}
              >
                <Calendar size={12} strokeWidth={1.6} aria-hidden="true" />
                <span>Calendar</span>
              </button>
              <button
                type="button"
                className={styles.footerLink}
                onClick={openCompanionExploration}
              >
                <span>Concepts</span>
              </button>
              <button
                type="button"
                className={styles.footerLink}
                onClick={() => setActiveRoute('overview')}
              >
                <span>Dashboard</span>
                <ArrowUpRight size={12} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </aside>

      {/* Reminder card docked neatly below the compact widget */}
      {!widgetExpanded && renderReminderStrip(false)}
    </div>
  );
}
