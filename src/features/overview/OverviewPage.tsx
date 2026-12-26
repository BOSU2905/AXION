import { ArrowUpRight } from 'lucide-react';
import { useMemo } from 'react';
import { CountdownPill } from '../../components/common/CountdownPill';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { DailyTransmission } from '../../components/overview/DailyTransmission';
import { useAxionStore } from '../../stores/useAxionStore';
import type { CalendarEvent, Task } from '../../types/axion';
import {
  formatShortDate,
  getDaysUntil,
  getTodayISO,
  isOverdueTask,
  isTodayTask,
} from '../../utils/dates';
import { isTaskArchived } from '../../utils/tasks';
import styles from './OverviewPage.module.css';

const PRIORITY_WEIGHT: Record<Task['priority'], number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function eventMarkerClass(cat: CalendarEvent['category']): string {
  switch (cat) {
    case 'deep-work':
      return styles.markerDeepWork;
    case 'review':
      return styles.markerReview;
    case 'meeting':
      return styles.markerMeeting;
    case 'study':
      return styles.markerStudy;
  }
}

export function OverviewPage() {
  const tasks = useAxionStore((s) => s.tasks);
  const events = useAxionStore((s) => s.events);
  const toggleTaskComplete = useAxionStore((s) => s.toggleTaskComplete);
  const setMainQuest = useAxionStore((s) => s.setMainQuest);
  const selectTask = useAxionStore((s) => s.selectTask);
  const setActiveRoute = useAxionStore((s) => s.setActiveRoute);
  const selectEvent = useAxionStore((s) => s.selectEvent);
  const setSelectedDate = useAxionStore((s) => s.setSelectedDate);

  const todayISO = getTodayISO();

  const activeTasks = useMemo(
    () => tasks.filter((t) => !isTaskArchived(t)),
    [tasks]
  );

  const mainQuest = useMemo(() => {
    const pinned = activeTasks.find((t) => t.isMainQuest);
    if (pinned) return pinned;
    return (
      activeTasks.find(
        (t) => !t.completed && (isTodayTask(t) || isOverdueTask(t))
      ) ?? null
    );
  }, [activeTasks]);

  const todayEvents = useMemo(() => {
    return events
      .filter((e) => e.date === todayISO)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, todayISO]);

  const todayRelevantTasks = useMemo(() => {
    return activeTasks
      .filter((t) => isTodayTask(t) || isOverdueTask(t))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const dA = getDaysUntil(a.dueDate);
        const dB = getDaysUntil(b.dueDate);
        if (dA !== dB) return dA - dB;
        return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      });
  }, [activeTasks]);

  const visibleTodayTasks = useMemo(() => {
    const filtered = todayRelevantTasks.filter((t) => t.id !== mainQuest?.id);
    return filtered.slice(0, 5);
  }, [todayRelevantTasks, mainQuest]);

  const progressStats = useMemo(() => {
    const totalToday = todayRelevantTasks.length;
    const completedToday = todayRelevantTasks.filter((t) => t.completed).length;
    const remainingOpen = totalToday - completedToday;
    const percent =
      totalToday === 0 ? 100 : Math.round((completedToday / totalToday) * 100);
    return { totalToday, completedToday, remainingOpen, percent };
  }, [todayRelevantTasks]);

  const upcomingDeadlines = useMemo(() => {
    const overdue = activeTasks
      .filter((t) => isOverdueTask(t))
      .sort((a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority])
      .slice(0, 1);

    const future = activeTasks
      .filter((t) => !t.completed && getDaysUntil(t.dueDate) > 0)
      .sort((a, b) => {
        const diff = getDaysUntil(a.dueDate) - getDaysUntil(b.dueDate);
        if (diff !== 0) return diff;
        return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      });

    return [...overdue, ...future].slice(0, 4);
  }, [activeTasks]);

  // Future events strictly after today so we do not duplicate Today's Schedule
  const upcomingEvents = useMemo(() => {
    return events
      .filter((e) => getDaysUntil(e.date) > 0)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.startTime.localeCompare(b.startTime);
      })
      .slice(0, 4);
  }, [events]);

  const openTaskInWorkspace = (taskId: string) => {
    selectTask(taskId);
    setActiveRoute('tasks');
  };

  const openEventInCalendar = (event: CalendarEvent) => {
    setSelectedDate(event.date);
    selectEvent(event.id);
    setActiveRoute('calendar');
  };

  const nextCandidateForMainQuest = useMemo(
    () =>
      activeTasks.find(
        (t) =>
          !t.completed &&
          t.id !== mainQuest?.id &&
          (isTodayTask(t) || isOverdueTask(t))
      ) ?? activeTasks.find((t) => !t.completed && t.id !== mainQuest?.id),
    [activeTasks, mainQuest]
  );

  const subtitleText =
    progressStats.remainingOpen === 0 && todayEvents.length === 0
      ? 'Nothing urgent today. Your schedule and priorities are clear.'
      : `${todayEvents.length} ${
          todayEvents.length === 1 ? 'block' : 'blocks'
        } scheduled today · ${progressStats.remainingOpen} ${
          progressStats.remainingOpen === 1 ? 'task remains' : 'tasks remain'
        }.`;

  return (
    <div className={styles.container}>
      <DailyTransmission subtitleText={subtitleText} />

      <div className={styles.columns}>
        {/* Primary Column: 1. Main Quest  2. Today's Schedule  3. Today's Tasks */}
        <div className={styles.primaryCol}>
          {/* Today's Schedule (highest priority) */}
          <section className={styles.section} aria-labelledby="today-schedule-heading">
            <div className={styles.sectionHeader}>
              <h2 id="today-schedule-heading" className="section-eyebrow">
                Today’s Schedule
              </h2>
              <button
                type="button"
                className={styles.sectionAction}
                onClick={() => {
                  setSelectedDate(todayISO);
                  selectEvent(null);
                  setActiveRoute('calendar');
                }}
              >
                <span>Calendar</span>
                <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            {todayEvents.length > 0 ? (
              <ul className={styles.scheduleList}>
                {todayEvents.map((evt) => (
                  <li key={evt.id}>
                    <button
                      type="button"
                      className={styles.scheduleRow}
                      onClick={() => openEventInCalendar(evt)}
                    >
                      <span className={`${styles.scheduleTime} tabular-nums`}>
                        {evt.startTime} – {evt.endTime}
                      </span>
                      <span className={styles.scheduleMain}>
                        <span className={styles.scheduleTitle}>{evt.title}</span>
                        {evt.location && (
                          <span className={styles.scheduleLoc}>{evt.location}</span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.quietState}>No scheduled blocks today.</p>
            )}
          </section>

          {/* Main Quest (simplified: title, priority, category, due date — no focus duration) */}
          <section className={styles.section} aria-labelledby="main-quest-heading">
            <div className={styles.sectionHeader}>
              <h2 id="main-quest-heading" className="section-eyebrow">
                Main Quest
              </h2>
              {mainQuest && (
                <button
                  type="button"
                  className={styles.sectionAction}
                  onClick={() => openTaskInWorkspace(mainQuest.id)}
                >
                  <span>Inspect</span>
                  <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                </button>
              )}
            </div>

            {mainQuest ? (
              <div
                className={`${styles.mainQuest} ${
                  mainQuest.completed ? styles.mainQuestDone : ''
                }`}
              >
                <div className={styles.mqTop}>
                  <div className={styles.mqCheckWrap}>
                    <input
                      type="checkbox"
                      className="ax-checkbox"
                      checked={mainQuest.completed}
                      onChange={() => toggleTaskComplete(mainQuest.id)}
                      aria-label={`Mark Main Quest "${mainQuest.title}" as ${
                        mainQuest.completed ? 'incomplete' : 'complete'
                      }`}
                    />
                  </div>
                  <div className={styles.mqBody}>
                    <button
                      type="button"
                      className={`${styles.mqTitleBtn} ${
                        mainQuest.completed ? styles.mqTitleCompleted : ''
                      }`}
                      onClick={() => openTaskInWorkspace(mainQuest.id)}
                    >
                      {mainQuest.title}
                    </button>
                    {mainQuest.notes && (
                      <p className={styles.mqNotes}>{mainQuest.notes}</p>
                    )}
                  </div>
                </div>

                <div className={styles.mqMeta}>
                  <PriorityBadge priority={mainQuest.priority} />
                  {mainQuest.category && (
                    <>
                      <span className={styles.metaDot} aria-hidden="true">
                        ·
                      </span>
                      <span>{mainQuest.category}</span>
                    </>
                  )}
                  <CountdownPill
                    dueDate={mainQuest.dueDate}
                    completed={mainQuest.completed}
                  />
                  {mainQuest.completed && nextCandidateForMainQuest && (
                    <button
                      type="button"
                      className="ax-btn ax-btn-primary"
                      onClick={() => setMainQuest(nextCandidateForMainQuest.id)}
                    >
                      Promote next priority
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className={styles.quietState}>
                Nothing urgent today. Designate any task as your Main Quest in Tasks.
              </p>
            )}
          </section>

          {/* Today's Tasks (max 5 visible) */}
          <section className={styles.section} aria-labelledby="today-tasks-heading">
            <div className={styles.sectionHeader}>
              <h2 id="today-tasks-heading" className="section-eyebrow">
                Today’s Tasks
              </h2>
              <button
                type="button"
                className={styles.sectionAction}
                onClick={() => setActiveRoute('tasks')}
              >
                <span>All tasks ({activeTasks.filter((t) => !t.completed).length})</span>
                <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            {visibleTodayTasks.length > 0 ? (
              <ul className={styles.taskList}>
                {visibleTodayTasks.map((task) => (
                  <li key={task.id}>
                    <div className={styles.taskItem}>
                      <input
                        type="checkbox"
                        className="ax-checkbox"
                        checked={task.completed}
                        onChange={() => toggleTaskComplete(task.id)}
                        aria-label={`Mark "${task.title}" as ${
                          task.completed ? 'incomplete' : 'complete'
                        }`}
                      />
                      <button
                        type="button"
                        className={`${styles.taskTitleBtn} ${
                          task.completed ? styles.taskTitleDone : ''
                        }`}
                        onClick={() => openTaskInWorkspace(task.id)}
                      >
                        {task.title}
                      </button>
                      {task.category && (
                        <span className={styles.taskCategory}>{task.category}</span>
                      )}
                      <PriorityBadge priority={task.priority} compact />
                      <CountdownPill
                        dueDate={task.dueDate}
                        completed={task.completed}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.quietState}>Nothing urgent today.</p>
            )}
          </section>
        </div>

        <div className={styles.columnDivider} aria-hidden="true" />

        {/* Secondary Column: Daily Progress, Upcoming Deadlines, Upcoming Events */}
        <div className={styles.secondaryCol}>
          <section className={styles.section} aria-labelledby="daily-progress-heading">
            <div className={styles.sectionHeader}>
              <h2 id="daily-progress-heading" className="section-eyebrow">
                Daily Progress
              </h2>
              <span className={`${styles.progressFraction} tabular-nums`}>
                {progressStats.completedToday} / {progressStats.totalToday} done
              </span>
            </div>

            <div className={styles.progressHeader}>
              <span className={`${styles.progressFigure} tabular-nums`}>
                {progressStats.percent}%
              </span>
            </div>

            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-valuenow={progressStats.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Daily task completion progress"
            >
              <div
                className={styles.progressFill}
                style={{ inlineSize: `${progressStats.percent}%` }}
              />
            </div>

            <div className={styles.progressStats}>
              <div className={styles.statItem}>
                <span className={`${styles.statValue} tabular-nums`}>
                  {progressStats.completedToday}
                </span>
                <span className={styles.statLabel}>Completed</span>
              </div>
              <div className={styles.statItem}>
                <span className={`${styles.statValue} tabular-nums`}>
                  {progressStats.remainingOpen}
                </span>
                <span className={styles.statLabel}>Remaining</span>
              </div>
              <div className={styles.statItem}>
                <span className={`${styles.statValue} tabular-nums`}>
                  {todayEvents.length}
                </span>
                <span className={styles.statLabel}>Scheduled</span>
              </div>
            </div>
          </section>

          <hr className="hairline-divider" />

          <section className={styles.section} aria-labelledby="deadlines-heading">
            <div className={styles.sectionHeader}>
              <h2 id="deadlines-heading" className="section-eyebrow">
                Upcoming Deadlines
              </h2>
              <button
                type="button"
                className={styles.sectionAction}
                onClick={() => setActiveRoute('tasks')}
              >
                <span>Queue</span>
                <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            {upcomingDeadlines.length > 0 ? (
              <ul className={styles.sideList}>
                {upcomingDeadlines.map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      className={styles.sideRow}
                      onClick={() => openTaskInWorkspace(task.id)}
                    >
                      <span className={styles.sideRowMain}>
                        <span className={styles.sideRowTitle}>{task.title}</span>
                        <span className={styles.sideRowSub}>
                          {task.category ? `${task.category} · ` : ''}
                          {formatShortDate(task.dueDate)}
                        </span>
                      </span>
                      <CountdownPill dueDate={task.dueDate} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.quietState}>No imminent deadlines.</p>
            )}
          </section>

          <hr className="hairline-divider" />

          <section className={styles.section} aria-labelledby="events-heading">
            <div className={styles.sectionHeader}>
              <h2 id="events-heading" className="section-eyebrow">
                Upcoming Events
              </h2>
              <button
                type="button"
                className={styles.sectionAction}
                onClick={() => setActiveRoute('calendar')}
              >
                <span>Calendar</span>
                <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            {upcomingEvents.length > 0 ? (
              <ul className={styles.sideList}>
                {upcomingEvents.map((evt) => (
                  <li key={evt.id}>
                    <button
                      type="button"
                      className={styles.sideRow}
                      onClick={() => openEventInCalendar(evt)}
                    >
                      <span className={styles.sideRowMain}>
                        <span className={styles.sideRowTitle}>
                          <span
                            className={`${styles.eventMarker} ${eventMarkerClass(
                              evt.category
                            )}`}
                            aria-hidden="true"
                          />
                          {evt.title}
                        </span>
                        <span className={styles.sideRowSub}>
                          {getDaysUntil(evt.date) === 1
                            ? 'Tomorrow'
                            : formatShortDate(evt.date)}
                          {evt.location ? ` · ${evt.location}` : ''}
                        </span>
                      </span>
                      <span className={`${styles.eventTime} tabular-nums`}>
                        {evt.startTime}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.quietState}>No upcoming events.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
