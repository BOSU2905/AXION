import { useEffect, useRef } from 'react';
import { AmbientParticles } from '../components/ambient/AmbientParticles';
import { Sidebar } from '../components/navigation/Sidebar';
import { AxionWidget } from '../components/widget/AxionWidget';
import { ReminderDrawer } from '../components/widget/ReminderDrawer';
import { ReminderToastHost } from '../components/widget/ReminderToastHost';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { OverviewPage } from '../features/overview/OverviewPage';
import { ReflexLabPage } from '../features/reflex-lab/ReflexLabPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { TasksPage } from '../features/tasks/TasksPage';
import { useAxionStore } from '../stores/useAxionStore';
import type { NavDestination } from '../types/axion';
import styles from './AppShell.module.css';

const PAGE_TITLES: Record<NavDestination, string> = {
  overview: 'Overview | AXION',
  calendar: 'Calendar | AXION',
  tasks: 'Tasks | AXION',
  'reflex-lab': 'Reflex Lab | AXION',
  settings: 'Settings | AXION',
};

const ROUTE_ORDER: Record<NavDestination, number> = {
  overview: 0,
  calendar: 1,
  tasks: 2,
  'reflex-lab': 3,
  settings: 4,
};

export function AppShell() {
  const activeRoute = useAxionStore((s) => s.activeRoute);
  const widgetVisible = useAxionStore((s) => s.widgetVisible);
  const setWidgetVisible = useAxionStore((s) => s.setWidgetVisible);
  const evaluateReminders = useAxionStore((s) => s.evaluateReminders);
  const sweepArchivedTasks = useAxionStore((s) => s.sweepArchivedTasks);

  const prevRouteRef = useRef<NavDestination>(activeRoute);
  const transitionClass =
    ROUTE_ORDER[activeRoute] >= ROUTE_ORDER[prevRouteRef.current]
      ? 'ax-page-forward'
      : 'ax-page-backward';

  useEffect(() => {
    prevRouteRef.current = activeRoute;
    document.title = PAGE_TITLES[activeRoute];
  }, [activeRoute]);

  useEffect(() => {
    sweepArchivedTasks();
    const timer = window.setTimeout(() => {
      evaluateReminders();
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [evaluateReminders, sweepArchivedTasks]);

  const isFullHeightPane = activeRoute === 'tasks';

  return (
    <div className={styles.shell}>
      <a href="#main-heading" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <AmbientParticles />
      <Sidebar />

      <main className={styles.workspace} aria-label="AXION Workspace">
        {isFullHeightPane ? (
          <div
            key={activeRoute}
            className={`${styles.fullHeightPane} ${transitionClass}`}
          >
            <TasksPage />
          </div>
        ) : (
          <div className={`${styles.pageScroll} ax-scroll`}>
            <div
              key={activeRoute}
              className={`${styles.pageStage} ${transitionClass}`}
            >
              {activeRoute === 'overview' && <OverviewPage />}
              {activeRoute === 'calendar' && <CalendarPage />}
              {activeRoute === 'reflex-lab' && <ReflexLabPage />}
              {activeRoute === 'settings' && <SettingsPage />}
            </div>
          </div>
        )}
      </main>

      {!widgetVisible && (
        <button
          type="button"
          className={styles.restorePill}
          onClick={() => setWidgetVisible(true)}
          aria-label="Restore AXION desktop widget"
        >
          <span className={styles.restoreDot} aria-hidden="true" />
          <span>Restore AXION Widget</span>
        </button>
      )}

      <AxionWidget />
      <ReminderDrawer />
      <ReminderToastHost />
    </div>
  );
}
