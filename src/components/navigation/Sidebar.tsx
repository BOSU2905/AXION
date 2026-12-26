import {
  Bell,
  Calendar,
  Compass,
  Crosshair,
  ListChecks,
  Orbit,
  Settings,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type FocusEvent,
} from 'react';
import { useAxionStore } from '../../stores/useAxionStore';
import type { NavDestination } from '../../types/axion';
import { isOverdueTask, isTodayTask } from '../../utils/dates';
import { isTaskArchived } from '../../utils/tasks';
import styles from './Sidebar.module.css';

interface NavEntry {
  id: NavDestination;
  label: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  preview?: boolean;
}

const PRIMARY_NAV: NavEntry[] = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'tasks', label: 'Tasks', icon: ListChecks },
  { id: 'reflex-lab', label: 'Reflex Lab', icon: Crosshair, preview: true },
];

export function Sidebar() {
  const activeRoute = useAxionStore((s) => s.activeRoute);
  const setActiveRoute = useAxionStore((s) => s.setActiveRoute);
  const tasks = useAxionStore((s) => s.tasks);
  const widgetVisible = useAxionStore((s) => s.widgetVisible);
  const setWidgetVisible = useAxionStore((s) => s.setWidgetVisible);
  const activeToasts = useAxionStore((s) => s.activeToasts);
  const reminderHistory = useAxionStore((s) => s.reminderHistory);
  const reminderDrawerOpen = useAxionStore((s) => s.reminderDrawerOpen);
  const setReminderDrawerOpen = useAxionStore((s) => s.setReminderDrawerOpen);

  const [hovered, setHovered] = useState(false);
  const [focusedWithin, setFocusedWithin] = useState(false);
  const collapseTimerRef = useRef<number | null>(null);

  const clearCollapseTimer = () => {
    if (collapseTimerRef.current !== null) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearCollapseTimer();
  }, []);

  const handlePointerEnter = () => {
    clearCollapseTimer();
    setHovered(true);
  };

  const handlePointerLeave = () => {
    clearCollapseTimer();
    collapseTimerRef.current = window.setTimeout(() => {
      setHovered(false);
    }, 130);
  };

  const handleFocus = () => {
    setFocusedWithin(true);
  };

  const handleBlur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setFocusedWithin(false);
    }
  };

  const isExpanded = hovered || focusedWithin || reminderDrawerOpen;

  const openTodayCount = tasks.filter(
    (t) =>
      !t.completed &&
      !isTaskArchived(t) &&
      (isTodayTask(t) || isOverdueTask(t))
  ).length;

  return (
    <aside
      className={`${styles.sidebar} ${isExpanded ? styles.expanded : ''}`}
      aria-label="Workspace sidebar"
      data-expanded={isExpanded ? 'true' : 'false'}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <div className={styles.top}>
        <div className={styles.brand}>
          <svg
            className={styles.brandMark}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeWidth="1.25"
              opacity="0.85"
            />
            <line
              x1="12"
              y1="2.5"
              x2="12"
              y2="6"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <line
              x1="12"
              y1="18"
              x2="12"
              y2="21.5"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <line
              x1="2.5"
              y1="12"
              x2="6"
              y2="12"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <line
              x1="18"
              y1="12"
              x2="21.5"
              y2="12"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <circle cx="12" cy="12" r="2.2" fill="#F0EFE9" />
          </svg>
          <div className={styles.brandText}>
            <span className={styles.wordmark}>AXION</span>
            <span className={styles.submark}>Workspace</span>
          </div>
        </div>

        <nav aria-label="Primary">
          <ul className={styles.navList}>
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isCurrent = activeRoute === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={styles.navItem}
                    aria-current={isCurrent ? 'page' : undefined}
                    title={item.label}
                    onClick={() => setActiveRoute(item.id)}
                  >
                    <span className={styles.navLeft}>
                      <span className={styles.iconSlot}>
                        <Icon
                          size={17}
                          strokeWidth={1.6}
                          className={styles.navIcon}
                          aria-hidden="true"
                        />
                        {item.id === 'tasks' && openTodayCount > 0 && (
                          <span
                            className={`${styles.collapsedPip} ${styles.pipSage}`}
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className={styles.labelText}>{item.label}</span>
                    </span>

                    <span className={styles.trailingMeta}>
                      {item.id === 'tasks' && openTodayCount > 0 && (
                        <span className={`${styles.navBadge} tabular-nums`}>
                          {openTodayCount}
                        </span>
                      )}
                      {item.preview && (
                        <span className={styles.phaseTag} aria-hidden="true">
                          Preview
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className={styles.footer}>
        <div className={styles.utilityRow}>
          <button
            type="button"
            className={styles.utilityBtn}
            onClick={() => setWidgetVisible(!widgetVisible)}
            aria-pressed={widgetVisible}
            title={widgetVisible ? 'Hide AXION Widget' : 'Restore AXION Widget'}
          >
            <span className={styles.navLeft}>
              <span className={styles.iconSlot}>
                <Orbit
                  size={16}
                  strokeWidth={1.6}
                  className={styles.navIcon}
                  aria-hidden="true"
                />
                {widgetVisible && (
                  <span
                    className={`${styles.collapsedPip} ${styles.pipSage}`}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className={styles.labelText}>
                {widgetVisible ? 'AXION Widget' : 'Restore Widget'}
              </span>
            </span>
            <span className={styles.trailingMeta}>
              <span
                className={widgetVisible ? styles.statusDot : styles.statusDotMuted}
                aria-hidden="true"
              />
            </span>
          </button>

          <button
            type="button"
            className={`${styles.utilityBtn} ${
              reminderDrawerOpen ? styles.utilityBtnActive : ''
            }`}
            onClick={() => setReminderDrawerOpen(!reminderDrawerOpen)}
            aria-expanded={reminderDrawerOpen}
            title="Reminders"
          >
            <span className={styles.navLeft}>
              <span className={styles.iconSlot}>
                <Bell
                  size={16}
                  strokeWidth={1.6}
                  className={styles.navIcon}
                  aria-hidden="true"
                />
                {activeToasts.length > 0 && (
                  <span
                    className={`${styles.collapsedPip} ${styles.pipAmber}`}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className={styles.labelText}>Reminders</span>
            </span>
            <span className={styles.trailingMeta}>
              {activeToasts.length > 0 ? (
                <span className={styles.statusDotAmber} aria-hidden="true" />
              ) : (
                <span className="tabular-nums">{reminderHistory.length}</span>
              )}
            </span>
          </button>
        </div>

        <nav aria-label="Workspace settings">
          <button
            type="button"
            className={styles.navItem}
            aria-current={activeRoute === 'settings' ? 'page' : undefined}
            title="Settings"
            onClick={() => setActiveRoute('settings')}
          >
            <span className={styles.navLeft}>
              <span className={styles.iconSlot}>
                <Settings
                  size={17}
                  strokeWidth={1.6}
                  className={styles.navIcon}
                  aria-hidden="true"
                />
              </span>
              <span className={styles.labelText}>Settings</span>
            </span>
          </button>
        </nav>
      </div>
    </aside>
  );
}
