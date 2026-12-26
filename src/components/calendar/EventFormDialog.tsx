import { Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { NewEventInput } from '../../stores/useAxionStore';
import type { CalendarEvent, EventCategory } from '../../types/axion';
import { timeToMinutes } from '../../utils/dates';
import styles from './EventFormDialog.module.css';

interface EventFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialDate: string;
  event?: CalendarEvent | null;
  onClose: () => void;
  onSave: (data: NewEventInput, eventId?: string) => void;
  onDelete?: (eventId: string) => void;
}

const CATEGORIES: Array<{ value: EventCategory; label: string }> = [
  { value: 'study', label: 'Study' },
  { value: 'deep-work', label: 'Deep Work' },
  { value: 'review', label: 'Review' },
  { value: 'meeting', label: 'Meeting' },
];

export function EventFormDialog({
  open,
  mode,
  initialDate,
  event,
  onClose,
  onSave,
  onDelete,
}: EventFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<EventCategory>('study');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Sync form fields whenever opening or changing target event
  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && event) {
      setTitle(event.title);
      setDate(event.date);
      setStartTime(event.startTime);
      setEndTime(event.endTime);
      setCategory(event.category);
      setLocation(event.location);
      setNotes(event.notes);
    } else {
      setTitle('');
      setDate(initialDate);
      setStartTime('09:00');
      setEndTime('10:00');
      setCategory('study');
      setLocation('');
      setNotes('');
    }
    setError(null);
    setConfirmDelete(false);
  }, [open, mode, initialDate, event]);

  // Control native <dialog> modal state
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) {
        el.showModal();
      }
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Event title is required.');
      return;
    }
    if (!date) {
      setError('Please select a valid date.');
      return;
    }
    if (!startTime || !endTime) {
      setError('Start time and end time are required.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('End time must be later than start time.');
      return;
    }

    onSave(
      {
        title: trimmedTitle,
        date,
        startTime,
        endTime,
        category,
        location: location.trim(),
        notes: notes.trim(),
      },
      mode === 'edit' ? event?.id : undefined
    );
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="event-form-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <span className="section-eyebrow">
            {mode === 'edit' ? 'Edit Event' : 'New Event'}
          </span>
          <h2 id="event-form-title" className={styles.heading}>
            {mode === 'edit' ? 'Update scheduled event' : 'Schedule a new event'}
          </h2>
        </div>
        <button
          type="button"
          className="ax-icon-btn"
          onClick={onClose}
          aria-label="Close event dialog"
        >
          <X size={16} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {error && (
          <div className={styles.errorBox} role="alert">
            {error}
          </div>
        )}

        <div className={styles.field}>
          <label htmlFor="ef-title" className={styles.label}>
            Event Title
          </label>
          <input
            id="ef-title"
            type="text"
            className="ax-input"
            placeholder="e.g., UAS Bayesian Data Analysis"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            required
          />
        </div>

        <div className={styles.twoCol}>
          <div className={styles.field}>
            <label htmlFor="ef-date" className={styles.label}>
              Date
            </label>
            <input
              id="ef-date"
              type="date"
              className="ax-input tabular-nums"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (error) setError(null);
              }}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="ef-category" className={styles.label}>
              Type
            </label>
            <select
              id="ef-category"
              className="ax-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.twoCol}>
          <div className={styles.field}>
            <label htmlFor="ef-start" className={styles.label}>
              Start Time
            </label>
            <input
              id="ef-start"
              type="time"
              className="ax-input tabular-nums"
              value={startTime}
              onChange={(e) => {
                setStartTime(e.target.value);
                if (error) setError(null);
              }}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="ef-end" className={styles.label}>
              End Time
            </label>
            <input
              id="ef-end"
              type="time"
              className="ax-input tabular-nums"
              value={endTime}
              onChange={(e) => {
                setEndTime(e.target.value);
                if (error) setError(null);
              }}
              required
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="ef-location" className={styles.label}>
            Room / Location
            <span className={styles.optionalHint}>(optional)</span>
          </label>
          <input
            id="ef-location"
            type="text"
            className="ax-input"
            placeholder="e.g., Anggrek · Room 601"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="ef-notes" className={styles.label}>
            Notes
            <span className={styles.optionalHint}>(optional)</span>
          </label>
          <textarea
            id="ef-notes"
            className="ax-textarea"
            placeholder="Exam instructions, agenda, or materials to bring…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className={styles.footer}>
          {mode === 'edit' && event && onDelete && (
            <div className={styles.leftActions}>
              {confirmDelete ? (
                <>
                  <button
                    type="button"
                    className="ax-btn ax-btn-danger"
                    onClick={() => {
                      onDelete(event.id);
                      onClose();
                    }}
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    className="ax-btn"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Keep
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="ax-btn ax-btn-danger"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          )}

          <div className={styles.rightActions}>
            <button type="button" className="ax-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="ax-btn ax-btn-primary">
              {mode === 'edit' ? 'Save changes' : 'Save event'}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
