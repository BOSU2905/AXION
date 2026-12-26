import { format, parseISO } from 'date-fns';
import { ChevronDown, ChevronRight, RotateCcw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { QuickAddTask } from '../../components/tasks/QuickAddTask';
import { TaskInspector } from '../../components/tasks/TaskInspector';
import { TaskRow } from '../../components/tasks/TaskRow';
import { useAxionStore } from '../../stores/useAxionStore';
import type { Priority, Task, TaskCategory } from '../../types/axion';
import { getDaysUntil, isOverdueTask, isTodayTask, isUpcomingTask } from '../../utils/dates';
import { COMPLETED_RETENTION_DAYS, isTaskArchived } from '../../utils/tasks';
import styles from './TasksPage.module.css';

const PRIORITY_FILTERS: Array<{ value: Priority | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

type CategoryFilter = TaskCategory | 'all' | 'none';

const PRIORITY_RANK: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function TasksPage() {
  const tasks = useAxionStore((s) => s.tasks);
  const selectedTaskId = useAxionStore((s) => s.selectedTaskId);
  const selectTask = useAxionStore((s) => s.selectTask);
  const toggleTaskComplete = useAxionStore((s) => s.toggleTaskComplete);
  const setMainQuest = useAxionStore((s) => s.setMainQuest);
  const deleteTask = useAxionStore((s) => s.deleteTask);
  const restoreArchivedTask = useAxionStore((s) => s.restoreArchivedTask);

  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [showCompleted, setShowCompleted] = useState(true);
  const [showArchived, setShowArchived] = useState(false);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((task) => {
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
        return false;
      }
      if (categoryFilter === 'none' && task.category !== undefined) {
        return false;
      }
      if (
        categoryFilter !== 'all' &&
        categoryFilter !== 'none' &&
        task.category !== categoryFilter
      ) {
        return false;
      }
      if (
        q &&
        !task.title.toLowerCase().includes(q) &&
        !task.notes.toLowerCase().includes(q) &&
        !(task.category ?? '').toLowerCase().includes(q) &&
        !(task.attachments ?? []).some((a) => a.name.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, query, priorityFilter, categoryFilter]);

  const sortOpen = (list: Task[]) =>
    [...list].sort((a, b) => {
      const diff = getDaysUntil(a.dueDate) - getDaysUntil(b.dueDate);
      if (diff !== 0) return diff;
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    });

  const todayTasks = useMemo(
    () =>
      sortOpen(
        filteredTasks.filter(
          (t) =>
            !t.completed &&
            !isTaskArchived(t) &&
            (isTodayTask(t) || isOverdueTask(t))
        )
      ),
    [filteredTasks]
  );

  const upcomingTasks = useMemo(
    () =>
      sortOpen(
        filteredTasks.filter((t) => !isTaskArchived(t) && isUpcomingTask(t))
      ),
    [filteredTasks]
  );

  const completedTasks = useMemo(
    () =>
      filteredTasks
        .filter((t) => t.completed && !isTaskArchived(t))
        .sort((a, b) =>
          (b.completedAt ?? b.dueDate).localeCompare(a.completedAt ?? a.dueDate)
        ),
    [filteredTasks]
  );

  const archivedTasks = useMemo(
    () =>
      filteredTasks
        .filter((t) => isTaskArchived(t))
        .sort((a, b) =>
          (b.completedAt ?? b.dueDate).localeCompare(a.completedAt ?? a.dueDate)
        ),
    [filteredTasks]
  );

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const hasFilters =
    query.trim().length > 0 || priorityFilter !== 'all' || categoryFilter !== 'all';

  const openTotal = tasks.filter((t) => !t.completed && !isTaskArchived(t)).length;
  const recentDoneTotal = tasks.filter(
    (t) => t.completed && !isTaskArchived(t)
  ).length;
  const archivedTotal = tasks.filter((t) => isTaskArchived(t)).length;

  return (
    <div className={styles.container}>
      <div className={styles.topBand}>
        <header className={styles.header}>
          <p className="section-eyebrow">Task Workspace</p>
          <h1 id="main-heading" tabIndex={-1} className={`editorial-title ${styles.title}`}>
            Tasks
          </h1>
          <p className={`${styles.summary} tabular-nums`}>
            {openTotal} active · {recentDoneTotal} completed (last {COMPLETED_RETENTION_DAYS}d)
            {archivedTotal > 0 ? ` · ${archivedTotal} archived` : ''}
          </p>
        </header>
      </div>

      <div className={styles.layout}>
        <div className={`${styles.mainPane} ax-scroll`}>
          <div className={styles.content}>
            <QuickAddTask />

            {/* Search & Filters */}
            <div className={styles.toolbar} role="search" aria-label="Filter tasks">
              <div className={styles.searchWrap}>
                <Search
                  size={14}
                  strokeWidth={1.6}
                  className={styles.searchIcon}
                  aria-hidden="true"
                />
                <label htmlFor="tasks-search" className="visually-hidden">
                  Search tasks
                </label>
                <input
                  id="tasks-search"
                  type="search"
                  className={styles.searchInput}
                  placeholder="Search tasks, notes, or files…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    className={`ax-icon-btn ${styles.clearBtn}`}
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={13} strokeWidth={1.6} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className={styles.filters}>
                <div
                  className={styles.pillGroup}
                  role="group"
                  aria-label="Filter by priority"
                >
                  {PRIORITY_FILTERS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`${styles.filterPill} ${
                        priorityFilter === opt.value ? styles.filterPillActive : ''
                      }`}
                      aria-pressed={priorityFilter === opt.value}
                      onClick={() => setPriorityFilter(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label htmlFor="tasks-category-filter" className="visually-hidden">
                  Filter by category
                </label>
                <select
                  id="tasks-category-filter"
                  className={styles.categorySelect}
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as CategoryFilter)
                  }
                >
                  <option value="all">All categories</option>
                  <option value="Study">Study</option>
                  <option value="Work">Work</option>
                  <option value="none">Uncategorized</option>
                </select>

                {hasFilters && (
                  <button
                    type="button"
                    className="ax-btn"
                    onClick={() => {
                      setQuery('');
                      setPriorityFilter('all');
                      setCategoryFilter('all');
                    }}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Groupings: Today, Upcoming, Completed (7d), Archived (>7d) */}
            <div className={styles.groups}>
              {/* Today & Overdue */}
              <section className={styles.group} aria-labelledby="group-today-heading">
                <div className={styles.groupHeader}>
                  <h2 id="group-today-heading" className="section-eyebrow">
                    Today
                  </h2>
                  <span className={`${styles.groupCount} tabular-nums`}>
                    {todayTasks.length}
                  </span>
                </div>

                {todayTasks.length > 0 ? (
                  <ul className={styles.taskList}>
                    {todayTasks.map((task) => (
                      <li key={task.id}>
                        <TaskRow
                          task={task}
                          selected={selectedTaskId === task.id}
                          onSelect={() =>
                            selectTask(selectedTaskId === task.id ? null : task.id)
                          }
                          onToggleComplete={() => toggleTaskComplete(task.id)}
                          onSetMainQuest={() => setMainQuest(task.id)}
                          onDelete={() => deleteTask(task.id)}
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.emptyGroup}>
                    {hasFilters
                      ? 'No today tasks match the active filter.'
                      : 'Nothing urgent today.'}
                  </p>
                )}
              </section>

              {/* Upcoming */}
              <section
                className={styles.group}
                aria-labelledby="group-upcoming-heading"
              >
                <div className={styles.groupHeader}>
                  <h2 id="group-upcoming-heading" className="section-eyebrow">
                    Upcoming
                  </h2>
                  <span className={`${styles.groupCount} tabular-nums`}>
                    {upcomingTasks.length}
                  </span>
                </div>

                {upcomingTasks.length > 0 ? (
                  <ul className={styles.taskList}>
                    {upcomingTasks.map((task) => (
                      <li key={task.id}>
                        <TaskRow
                          task={task}
                          selected={selectedTaskId === task.id}
                          onSelect={() =>
                            selectTask(selectedTaskId === task.id ? null : task.id)
                          }
                          onToggleComplete={() => toggleTaskComplete(task.id)}
                          onSetMainQuest={() => setMainQuest(task.id)}
                          onDelete={() => deleteTask(task.id)}
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.emptyGroup}>
                    {hasFilters
                      ? 'No upcoming tasks match the active filter.'
                      : 'No upcoming tasks scheduled.'}
                  </p>
                )}
              </section>

              {/* Completed (7-day retention) */}
              <section
                className={styles.group}
                aria-labelledby="group-completed-heading"
              >
                <div className={styles.groupHeader}>
                  <div className={styles.groupTitleGroup}>
                    <h2 id="group-completed-heading" className="section-eyebrow">
                      <button
                        type="button"
                        className={styles.groupTitleBtn}
                        onClick={() => setShowCompleted((v) => !v)}
                        aria-expanded={showCompleted}
                      >
                        {showCompleted ? (
                          <ChevronDown size={14} strokeWidth={1.6} aria-hidden="true" />
                        ) : (
                          <ChevronRight size={14} strokeWidth={1.6} aria-hidden="true" />
                        )}
                        <span>Completed</span>
                      </button>
                    </h2>
                    <span className={styles.retentionHint}>
                      Last {COMPLETED_RETENTION_DAYS} days
                    </span>
                  </div>
                  <span className={`${styles.groupCount} tabular-nums`}>
                    {completedTasks.length}
                  </span>
                </div>

                {showCompleted &&
                  (completedTasks.length > 0 ? (
                    <ul className={styles.taskList}>
                      {completedTasks.map((task) => (
                        <li key={task.id}>
                          <TaskRow
                            task={task}
                            selected={selectedTaskId === task.id}
                            onSelect={() =>
                              selectTask(selectedTaskId === task.id ? null : task.id)
                            }
                            onToggleComplete={() => toggleTaskComplete(task.id)}
                            onSetMainQuest={() => setMainQuest(task.id)}
                            onDelete={() => deleteTask(task.id)}
                          />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={styles.emptyGroup}>
                      No recently completed tasks.
                    </p>
                  ))}
              </section>

              {/* Archived (>7 days, recoverable historical record) */}
              {archivedTasks.length > 0 && (
                <section
                  className={styles.group}
                  aria-labelledby="group-archived-heading"
                >
                  <div className={styles.groupHeader}>
                    <div className={styles.groupTitleGroup}>
                      <h2 id="group-archived-heading" className="section-eyebrow">
                        <button
                          type="button"
                          className={styles.groupTitleBtn}
                          onClick={() => setShowArchived((v) => !v)}
                          aria-expanded={showArchived}
                        >
                          {showArchived ? (
                            <ChevronDown size={14} strokeWidth={1.6} aria-hidden="true" />
                          ) : (
                            <ChevronRight size={14} strokeWidth={1.6} aria-hidden="true" />
                          )}
                          <span>Archived</span>
                        </button>
                      </h2>
                      <span className={styles.retentionHint}>
                        &gt;{COMPLETED_RETENTION_DAYS} days · Retained for history
                      </span>
                    </div>
                    <span className={`${styles.groupCount} tabular-nums`}>
                      {archivedTasks.length}
                    </span>
                  </div>

                  {showArchived && (
                    <ul className={styles.taskList}>
                      {archivedTasks.map((task) => {
                        const completedLabel = task.completedAt
                          ? format(parseISO(task.completedAt), 'MMM d, yyyy')
                          : task.dueDate;
                        return (
                          <li key={task.id} className={styles.archivedRow}>
                            <div className={styles.archivedMain}>
                              <span className={styles.archivedTitle}>
                                {task.title}
                              </span>
                              <span className={`${styles.archivedMeta} tabular-nums`}>
                                Completed {completedLabel}
                                {task.category ? ` · ${task.category}` : ''}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="ax-btn ax-btn-subtle"
                              onClick={() => restoreArchivedTask(task.id)}
                            >
                              <RotateCcw size={12} strokeWidth={1.6} aria-hidden="true" />
                              <span>Restore</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>

        {selectedTask && (
          <TaskInspector task={selectedTask} onClose={() => selectTask(null)} />
        )}
      </div>
    </div>
  );
}
