import { RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAxionStore } from '../../stores/useAxionStore';
import type { ReminderMilestone } from '../../types/axion';
import { formatMilestoneLabel } from '../../utils/reminders';
import styles from './ReminderDrawer.module.css';

export function ReminderDrawer() {
  const open = useAxionStore((s) => s.reminderDrawerOpen);
  const setOpen = useAxionStore((s) => s.setReminderDrawerOpen);
  const deadlineDayTime = useAxionStore((s) => s.deadlineDayTime);
  const reminderHistory = useAxionStore((s) => s.reminderHistory);
  const simulateReminder = useAxionStore((s) => s.simulateReminder);
  const resetSimulatedMilestones = useAxionStore(
    (s) => s.resetSimulatedMilestones
  );

  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open) return null;

  const trigger = (m: ReminderMilestone) => {
    const res = simulateReminder(m);
    setNote(
      res.ok && res.notification
        ? `Triggered ${m} for "${res.notification.taskTitle}".`
        : (res.reason ?? 'No eligible task.')
    );
  };

  return (
    <aside
      className={`${styles.drawer} ax-toast-enter`}
      aria-label="Reminder center and simulation console"
    >
      <div className={styles.header}>
        <span className="section-eyebrow">Reminder Console</span>
        <button
          type="button"
          className="ax-icon-btn"
          onClick={() => setOpen(false)}
          aria-label="Close reminder console"
        >
          <X size={15} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>

      <div className={`${styles.body} ax-scroll`}>
        <p className={styles.philosophy}>
          Silent beyond two days. One gentle notice at H-2, one at H-1, and a single milestone on deadline day ({deadlineDayTime}). Completed tasks cancel future notices; overdue tasks never spam.
        </p>

        <div className={styles.simSection}>
          <span className="section-eyebrow">Simulate Milestone Toast</span>
          <div className={styles.simGrid}>
            <button
              type="button"
              className={styles.simBtn}
              onClick={() => trigger('H-2')}
            >
              Trigger H-2
            </button>
            <button
              type="button"
              className={styles.simBtn}
              onClick={() => trigger('H-1')}
            >
              Trigger H-1
            </button>
            <button
              type="button"
              className={styles.simBtn}
              onClick={() => trigger('deadline-day')}
            >
              Deadline Day
            </button>
          </div>
          {note && <p className={styles.statusNote}>{note}</p>}
        </div>

        <div className={styles.historyList}>
          <span className="section-eyebrow">
            Recent Milestones ({reminderHistory.length})
          </span>
          {reminderHistory.length > 0 ? (
            reminderHistory.slice(0, 8).map((item) => (
              <div key={item.id} className={styles.historyItem}>
                <div className={styles.historyTop}>
                  <span>{formatMilestoneLabel(item.milestone)}</span>
                  <span className="tabular-nums">
                    {new Date(item.triggeredAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className={styles.historyTitle}>{item.taskTitle}</div>
                <div className={styles.historyMsg}>{item.message}</div>
              </div>
            ))
          ) : (
            <p className={styles.empty}>
              Nothing urgent today — no reminders delivered yet.
            </p>
          )}
        </div>
      </div>

      <div className={styles.footer}>
        <span className={`${styles.configTime} tabular-nums`}>
          Due-day milestone: {deadlineDayTime}
        </span>
        <button
          type="button"
          className="ax-btn"
          onClick={() => {
            resetSimulatedMilestones();
            setNote('Milestones reset.');
          }}
        >
          <RotateCcw size={12} strokeWidth={1.6} aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </aside>
  );
}
