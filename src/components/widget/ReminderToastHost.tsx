import { Check, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useAxionStore } from '../../stores/useAxionStore';
import { formatShortDate } from '../../utils/dates';
import { formatMilestoneLabel } from '../../utils/reminders';
import styles from './ReminderToastHost.module.css';

interface AriaNotifyDocument extends Document {
  ariaNotify?: (message: string, options?: { priority?: 'normal' | 'high' }) => void;
}

export function ReminderToastHost() {
  const activeToasts = useAxionStore((s) => s.activeToasts);
  const widgetVisible = useAxionStore((s) => s.widgetVisible);
  const dismissToast = useAxionStore((s) => s.dismissToast);
  const toggleTaskComplete = useAxionStore((s) => s.toggleTaskComplete);
  const selectTask = useAxionStore((s) => s.selectTask);
  const setActiveRoute = useAxionStore((s) => s.setActiveRoute);

  const announcedIds = useRef<Set<string>>(new Set());
  const liveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    for (const toast of activeToasts) {
      if (announcedIds.current.has(toast.id)) continue;
      announcedIds.current.add(toast.id);

      const text = `${formatMilestoneLabel(toast.milestone)}: ${toast.taskTitle}. ${toast.message} Actions available.`;
      const doc = document as AriaNotifyDocument;
      if (typeof doc.ariaNotify === 'function') {
        doc.ariaNotify(text, { priority: 'normal' });
      } else if (liveRef.current) {
        liveRef.current.textContent = text;
      }
    }
  }, [activeToasts]);

  return (
    <>
      <p className="visually-hidden">Reminder notifications</p>
      <div
        ref={liveRef}
        className="visually-hidden"
        aria-live="polite"
        aria-atomic="true"
      />

      <div
        className={styles.host}
        role="region"
        aria-label="Simulated reminder notifications"
      >
        {!widgetVisible &&
          activeToasts.map((toast) => {
          const toneClass =
            toast.milestone === 'H-1'
              ? styles.toastH1
              : toast.milestone === 'deadline-day'
                ? styles.toastDeadline
                : '';

          return (
            <div
              key={toast.id}
              className={`${styles.toast} ${toneClass} ax-toast-enter`}
              role="status"
            >
              <div className={styles.topRow}>
                <div className={styles.eyebrowRow}>
                  <span className={styles.milestoneTag}>
                    {formatMilestoneLabel(toast.milestone)}
                  </span>
                  <span className={styles.simTag}>
                    · {toast.simulated ? 'Simulated preview' : 'Browser simulation'}
                  </span>
                </div>
                <button
                  type="button"
                  className="ax-icon-btn"
                  style={{ minInlineSize: '24px', minBlockSize: '24px' }}
                  onClick={() => dismissToast(toast.id)}
                  aria-label={`Dismiss reminder for ${toast.taskTitle}`}
                >
                  <X size={14} strokeWidth={1.6} aria-hidden="true" />
                </button>
              </div>

              <div className={styles.title}>{toast.taskTitle}</div>
              <p className={styles.message}>{toast.message}</p>

              <div className={styles.actions}>
                <div className={styles.actionGroup}>
                  <button
                    type="button"
                    className={styles.toastBtn}
                    onClick={() => {
                      selectTask(toast.taskId);
                      setActiveRoute('tasks');
                      dismissToast(toast.id);
                    }}
                  >
                    Open task
                  </button>
                  <button
                    type="button"
                    className={`${styles.toastBtn} ${styles.toastBtnSage}`}
                    onClick={() => toggleTaskComplete(toast.taskId)}
                  >
                    <Check
                      size={12}
                      strokeWidth={1.8}
                      style={{ marginInlineEnd: '4px', verticalAlign: '-1px' }}
                      aria-hidden="true"
                    />
                    Complete
                  </button>
                </div>
                <span className={`${styles.dueText} tabular-nums`}>
                  Due {formatShortDate(toast.dueDate)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
