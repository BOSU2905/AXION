import { Bell, Compass, Paperclip, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useAxionStore } from '../../stores/useAxionStore';
import type { Priority, Task, TaskAttachment, TaskCategory } from '../../types/axion';
import { getTaskReminderSchedule, type MilestoneStatus } from '../../utils/reminders';
import { formatFileSize } from '../../utils/tasks';
import styles from './TaskInspector.module.css';

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent'];
const CATEGORIES: TaskCategory[] = ['Study', 'Work'];

function statusClass(status: MilestoneStatus): string {
  switch (status) {
    case 'triggered':
      return styles.statusTriggered;
    case 'eligible':
      return styles.statusEligible;
    case 'scheduled':
      return styles.statusScheduled;
    case 'silent':
      return styles.statusSilent;
    case 'cancelled':
      return styles.statusCancelled;
    case 'passed':
      return styles.statusPassed;
  }
}

interface TaskInspectorProps {
  task: Task;
  onClose: () => void;
}

export function TaskInspector({ task, onClose }: TaskInspectorProps) {
  const updateTask = useAxionStore((s) => s.updateTask);
  const toggleTaskComplete = useAxionStore((s) => s.toggleTaskComplete);
  const setMainQuest = useAxionStore((s) => s.setMainQuest);
  const deleteTask = useAxionStore((s) => s.deleteTask);
  const addTaskAttachments = useAxionStore((s) => s.addTaskAttachments);
  const removeTaskAttachment = useAxionStore((s) => s.removeTaskAttachment);
  const deadlineDayTime = useAxionStore((s) => s.deadlineDayTime);
  const simulateReminder = useAxionStore((s) => s.simulateReminder);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [simFeedback, setSimFeedback] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setSimFeedback(null);
  }, [task.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const schedule = getTaskReminderSchedule(task, deadlineDayTime);
  const attachments = task.attachments ?? [];

  const handleAttachFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: TaskAttachment[] = Array.from(files).map((file) => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      addedAt: new Date().toISOString(),
      previewUrl:
        typeof URL !== 'undefined' && URL.createObjectURL
          ? URL.createObjectURL(file)
          : undefined,
    }));
    addTaskAttachments(task.id, added);
    e.target.value = '';
  };

  const handleTestReminder = () => {
    const nextUnfired = (['H-2', 'H-1', 'deadline-day'] as const).find(
      (m) => !task.triggeredMilestones.includes(m)
    );
    if (!nextUnfired) {
      setSimFeedback('All milestones have already fired once for this task.');
      return;
    }
    const res = simulateReminder(nextUnfired, task.id);
    setSimFeedback(
      res.ok ? `Simulated ${nextUnfired} reminder.` : (res.reason ?? null)
    );
  };

  return (
    <aside
      className={`${styles.inspector} ax-inspector-enter`}
      aria-label="Task inspector"
    >
      <div className={styles.header}>
        <span className="section-eyebrow">Task Inspector</span>
        <button
          type="button"
          className="ax-icon-btn"
          onClick={onClose}
          aria-label="Close task inspector"
        >
          <X size={16} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>

      <div className={`${styles.body} ax-scroll`}>
        <div className={styles.titleRow}>
          <div className={styles.checkOffset}>
            <input
              type="checkbox"
              className="ax-checkbox"
              checked={task.completed}
              onChange={() => toggleTaskComplete(task.id)}
              aria-label={`Mark "${task.title}" as ${
                task.completed ? 'incomplete' : 'complete'
              }`}
            />
          </div>
          <label htmlFor="inspector-task-title" className="visually-hidden">
            Task title
          </label>
          <textarea
            id="inspector-task-title"
            rows={2}
            className={styles.titleInput}
            value={task.title}
            onChange={(e) => updateTask(task.id, { title: e.target.value })}
          />
        </div>

        <button
          type="button"
          className={`${styles.questToggle} ${
            task.isMainQuest ? styles.questToggleActive : ''
          }`}
          onClick={() =>
            task.isMainQuest
              ? updateTask(task.id, { isMainQuest: false })
              : setMainQuest(task.id)
          }
          aria-pressed={Boolean(task.isMainQuest)}
        >
          <span className={styles.questLeft}>
            <Compass size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>
              {task.isMainQuest ? 'Designated Main Quest' : 'Set as Main Quest'}
            </span>
          </span>
          <span className="section-eyebrow">
            {task.isMainQuest ? 'Active' : 'Pin'}
          </span>
        </button>

        {/* Priority */}
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Priority</span>
          <div className={styles.segmented} role="group" aria-label="Task priority">
            {PRIORITIES.map((p) => {
              const active = task.priority === p;
              const toneClass =
                active && p === 'urgent'
                  ? styles.segUrgent
                  : active && p === 'high'
                    ? styles.segHigh
                    : active
                      ? styles.segActive
                      : '';
              return (
                <button
                  key={p}
                  type="button"
                  className={`${styles.segBtn} ${toneClass}`}
                  aria-pressed={active}
                  onClick={() => updateTask(task.id, { priority: p })}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Category & Estimated Duration */}
        <div className={styles.twoCol}>
          <div className={styles.field}>
            <label htmlFor="inspector-category" className={styles.fieldLabel}>
              Category (optional)
            </label>
            <select
              id="inspector-category"
              className="ax-select"
              value={task.category ?? ''}
              onChange={(e) =>
                updateTask(task.id, {
                  category: (e.target.value as TaskCategory) || undefined,
                })
              }
            >
              <option value="">None</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="inspector-minutes" className={styles.fieldLabel}>
              Focus Est. (min)
            </label>
            <input
              id="inspector-minutes"
              type="number"
              min={5}
              max={480}
              step={5}
              className="ax-input tabular-nums"
              value={task.estimatedMinutes ?? 30}
              onChange={(e) =>
                updateTask(task.id, {
                  estimatedMinutes: Math.max(5, Number(e.target.value) || 15),
                })
              }
            />
          </div>
        </div>

        {/* Due Date (proper native date picker) */}
        <div className={styles.field}>
          <label htmlFor="inspector-due" className={styles.fieldLabel}>
            Due Date
          </label>
          <input
            id="inspector-due"
            type="date"
            className="ax-input tabular-nums"
            value={task.dueDate}
            onChange={(e) => {
              if (e.target.value) {
                updateTask(task.id, { dueDate: e.target.value });
              }
            }}
          />
        </div>

        {/* Notes */}
        <div className={styles.field}>
          <label htmlFor="inspector-notes" className={styles.fieldLabel}>
            Context & Notes
          </label>
          <textarea
            id="inspector-notes"
            className="ax-textarea"
            placeholder="Capture rationale, links, or next step…"
            value={task.notes}
            onChange={(e) => updateTask(task.id, { notes: e.target.value })}
          />
        </div>

        {/* Optional Attachments */}
        <div className={styles.field}>
          <div className={styles.attachmentsHeader}>
            <span className={styles.fieldLabel}>
              Attachments ({attachments.length})
            </span>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="visually-hidden"
              aria-label="Attach files to task"
              onChange={handleAttachFiles}
            />
            <button
              type="button"
              className={styles.attachAddBtn}
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip size={12} strokeWidth={1.6} aria-hidden="true" />
              <span>Attach files</span>
            </button>
          </div>

          {attachments.length > 0 ? (
            <ul className={styles.attachmentList}>
              {attachments.map((att) => (
                <li key={att.id} className={styles.attachmentItem}>
                  <div className={styles.attachmentMeta}>
                    <Paperclip
                      size={13}
                      strokeWidth={1.6}
                      className={styles.attachmentIcon}
                      aria-hidden="true"
                    />
                    <div className={styles.attachmentText}>
                      {att.previewUrl ? (
                        <a
                          href={att.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.attachmentLink}
                          title={att.name}
                        >
                          {att.name}
                        </a>
                      ) : (
                        <span className={styles.attachmentName} title={att.name}>
                          {att.name}
                        </span>
                      )}
                      <span className={`${styles.attachmentSize} tabular-nums`}>
                        {formatFileSize(att.size)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="ax-icon-btn"
                    style={{ minInlineSize: '24px', minBlockSize: '24px' }}
                    onClick={() => removeTaskAttachment(task.id, att.id)}
                    aria-label={`Remove attachment ${att.name}`}
                  >
                    <X size={13} strokeWidth={1.6} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyAttachments}>
              No attachments — optional.
            </p>
          )}
        </div>

        {/* Non-intrusive reminder schedule */}
        <div className={styles.reminderPanel}>
          <span className="section-eyebrow">Reminder Milestones</span>
          <p className={styles.reminderSummary}>{schedule.summary}</p>
          <ul className={styles.milestoneList}>
            {schedule.entries.map((entry) => (
              <li key={entry.milestone} className={styles.milestoneRow}>
                <div className={styles.milestoneInfo}>
                  <span className={styles.milestoneTitle}>{entry.label}</span>
                  <span className={`${styles.milestoneTiming} tabular-nums`}>
                    {entry.timingDetail}
                  </span>
                </div>
                <span className={`${styles.statusTag} ${statusClass(entry.status)}`}>
                  {entry.status}
                </span>
              </li>
            ))}
          </ul>

          {!task.completed && (
            <button
              type="button"
              className="ax-btn ax-btn-subtle"
              onClick={handleTestReminder}
            >
              <Bell size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Preview next milestone reminder</span>
            </button>
          )}
          {simFeedback && <p className={styles.reminderSummary}>{simFeedback}</p>}
        </div>
      </div>

      <div className={styles.footer}>
        {confirmDelete ? (
          <div className={styles.confirmGroup}>
            <button
              type="button"
              className="ax-btn ax-btn-danger"
              onClick={() => {
                deleteTask(task.id);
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
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="ax-btn ax-btn-danger"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>Delete task</span>
          </button>
        )}
      </div>
    </aside>
  );
}
