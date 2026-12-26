import { AlertTriangle, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarEvent } from '../../types/axion';
import { findConflictingEvents } from '../../utils/calendar';
import { formatDurationLabel, formatShortDate } from '../../utils/dates';
import styles from './RescheduleConfirmDialog.module.css';

export interface PendingReschedule {
  event: CalendarEvent;
  proposedDate: string;
  proposedStartTime: string;
  proposedEndTime: string;
}

interface RescheduleConfirmDialogProps {
  pending: PendingReschedule | null;
  allEvents: CalendarEvent[];
  onCancel: () => void;
  onConfirm: (updated: {
    eventId: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
  }) => void;
}

export function RescheduleConfirmDialog({
  pending,
  allEvents,
  onCancel,
  onConfirm,
}: RescheduleConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [proposedLocation, setProposedLocation] = useState('');

  useEffect(() => {
    if (pending) {
      setProposedLocation(pending.event.location);
    }
  }, [pending]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (pending) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [pending]);

  const conflicts = useMemo(() => {
    if (!pending) return [];
    return findConflictingEvents(allEvents, {
      id: pending.event.id,
      date: pending.proposedDate,
      startTime: pending.proposedStartTime,
      endTime: pending.proposedEndTime,
    });
  }, [allEvents, pending]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="reschedule-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      {pending && (
        <>
          <div className={styles.header}>
            <div className={styles.titleGroup}>
              <span className="section-eyebrow">Confirm Reschedule</span>
              <h2 id="reschedule-dialog-title" className={styles.heading}>
                Review schedule change
              </h2>
            </div>
            <button
              type="button"
              className="ax-icon-btn"
              onClick={onCancel}
              aria-label="Cancel rescheduling"
            >
              <X size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.body}>
            <div className={styles.eventSummary}>
              <span className={styles.eventTitle}>{pending.event.title}</span>
              <span className={`${styles.durationTag} tabular-nums`}>
                {formatDurationLabel(
                  pending.event.startTime,
                  pending.event.endTime
                )}
              </span>
            </div>

            <div className={styles.compareGrid}>
              <div className={styles.slotCol}>
                <span className={styles.slotLabel}>Original</span>
                <span className={`${styles.slotDate} tabular-nums`}>
                  {formatShortDate(pending.event.date)}
                </span>
                <span className={`${styles.slotTime} tabular-nums`}>
                  {pending.event.startTime} – {pending.event.endTime}
                </span>
                <span className={styles.slotRoom}>
                  {pending.event.location || 'No room set'}
                </span>
              </div>

              <ArrowRight
                size={16}
                strokeWidth={1.6}
                className={styles.arrowIcon}
                aria-hidden="true"
              />

              <div className={styles.slotCol}>
                <span className={styles.slotLabel}>Proposed</span>
                <span className={`${styles.slotDate} tabular-nums`}>
                  {formatShortDate(pending.proposedDate)}
                </span>
                <span className={`${styles.slotTime} tabular-nums`}>
                  {pending.proposedStartTime} – {pending.proposedEndTime}
                </span>
                <span className={styles.slotRoom}>
                  {proposedLocation.trim() || 'No room set'}
                </span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="reschedule-room" className={styles.label}>
                Proposed Room / Location
              </label>
              <input
                id="reschedule-room"
                type="text"
                className="ax-input"
                placeholder="Optional room or location…"
                value={proposedLocation}
                onChange={(e) => setProposedLocation(e.target.value)}
              />
            </div>

            {conflicts.length > 0 ? (
              <div className={styles.conflictBox} role="alert">
                <span className={styles.conflictHeader}>
                  <AlertTriangle size={14} strokeWidth={1.7} aria-hidden="true" />
                  <span>
                    {conflicts.length === 1
                      ? '1 potential scheduling conflict'
                      : `${conflicts.length} potential scheduling conflicts`}
                  </span>
                </span>
                <ul className={styles.conflictList}>
                  {conflicts.map((c) => (
                    <li key={c.id} className="tabular-nums">
                      {c.startTime} – {c.endTime} · {c.title}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className={styles.clearBox}>
                <CheckCircle2 size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>No scheduling conflicts detected.</span>
              </div>
            )}

            <div className={styles.footer}>
              <button type="button" className="ax-btn" onClick={onCancel}>
                Cancel
              </button>
              <button
                type="button"
                className="ax-btn ax-btn-primary"
                onClick={() =>
                  onConfirm({
                    eventId: pending.event.id,
                    date: pending.proposedDate,
                    startTime: pending.proposedStartTime,
                    endTime: pending.proposedEndTime,
                    location: proposedLocation.trim(),
                  })
                }
              >
                Confirm reschedule
              </button>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
