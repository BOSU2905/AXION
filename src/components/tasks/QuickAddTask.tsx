import { startOfDay } from 'date-fns';
import { Paperclip, Plus, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useAxionStore } from '../../stores/useAxionStore';
import type { Priority, TaskAttachment, TaskCategory } from '../../types/axion';
import { toISODate } from '../../utils/dates';
import { formatFileSize } from '../../utils/tasks';
import styles from './QuickAddTask.module.css';

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent'];
const CATEGORIES: TaskCategory[] = ['Study', 'Work'];

export function QuickAddTask() {
  const addTask = useAxionStore((s) => s.addTask);
  const selectTask = useAxionStore((s) => s.selectTask);

  const todayISO = toISODate(startOfDay(new Date()));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<TaskCategory | ''>('');
  const [dueDate, setDueDate] = useState(todayISO);
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [expanded, setExpanded] = useState(false);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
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
    setAttachments((prev) => [...prev, ...added]);
    setExpanded(true);
    e.target.value = '';
  };

  const removePendingAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target?.previewUrl) {
        try {
          URL.revokeObjectURL(target.previewUrl);
        } catch {
          // ignore revoke error
        }
      }
      return prev.filter((a) => a.id !== id);
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const created = addTask({
      title: trimmed,
      priority,
      category: category || undefined,
      dueDate: dueDate || todayISO,
      attachments,
    });
    setTitle('');
    setAttachments([]);
    selectTask(created.id);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} aria-label="Quick add task">
      <div className={styles.inputRow}>
        <Plus size={16} strokeWidth={1.7} className={styles.plusIcon} aria-hidden="true" />
        <label htmlFor="quick-add-title" className="visually-hidden">
          New task title
        </label>
        <input
          id="quick-add-title"
          type="text"
          className={styles.titleInput}
          placeholder="Add a task… press Enter to capture"
          value={title}
          onFocus={() => setExpanded(true)}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button
          type="submit"
          className="ax-btn ax-btn-primary"
          disabled={title.trim().length === 0}
        >
          Add task
        </button>
      </div>

      {(expanded || title.length > 0 || attachments.length > 0) && (
        <div className={styles.controlsRow}>
          <div className={styles.fieldGroup}>
            <label htmlFor="quick-add-priority" className="visually-hidden">
              Priority
            </label>
            <select
              id="quick-add-priority"
              className={styles.compactSelect}
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)} priority
                </option>
              ))}
            </select>

            <label htmlFor="quick-add-category" className="visually-hidden">
              Category (optional)
            </label>
            <select
              id="quick-add-category"
              className={styles.compactSelect}
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as TaskCategory | '')
              }
            >
              <option value="">No category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className={styles.dateField}>
              <label htmlFor="quick-add-date" className={styles.fieldHint}>
                Due
              </label>
              <input
                id="quick-add-date"
                type="date"
                aria-label="Due date"
                className={`${styles.dateInput} tabular-nums`}
                value={dueDate}
                onChange={(e) => {
                  if (e.target.value) setDueDate(e.target.value);
                }}
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="visually-hidden"
              aria-label="Attach files to new task"
              onChange={handleFileChange}
            />
            <button
              type="button"
              className={styles.attachBtn}
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Attach</span>
            </button>
          </div>
        </div>
      )}

      {attachments.length > 0 && (
        <ul className={styles.attachmentRow} aria-label="Pending task attachments">
          {attachments.map((att) => (
            <li key={att.id} className={styles.attChip}>
              <Paperclip size={11} strokeWidth={1.6} aria-hidden="true" />
              <span className={styles.attName} title={att.name}>
                {att.name}
              </span>
              <span className={`${styles.attSize} tabular-nums`}>
                {formatFileSize(att.size)}
              </span>
              <button
                type="button"
                className={styles.attRemove}
                onClick={() => removePendingAttachment(att.id)}
                aria-label={`Remove attachment ${att.name}`}
              >
                <X size={11} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
