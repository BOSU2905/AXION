import { Compass, Paperclip, Trash2 } from 'lucide-react';
import type { Task } from '../../types/axion';
import { CountdownPill } from '../common/CountdownPill';
import { PriorityBadge } from '../common/PriorityBadge';
import styles from './TaskRow.module.css';

interface TaskRowProps {
  task: Task;
  selected: boolean;
  onSelect: () => void;
  onToggleComplete: () => void;
  onSetMainQuest: () => void;
  onDelete: () => void;
}

export function TaskRow({
  task,
  selected,
  onSelect,
  onToggleComplete,
  onSetMainQuest,
  onDelete,
}: TaskRowProps) {
  const attachmentCount = task.attachments?.length ?? 0;

  return (
    <div className={`${styles.row} ${selected ? styles.selected : ''}`}>
      <input
        type="checkbox"
        className="ax-checkbox"
        checked={task.completed}
        onChange={onToggleComplete}
        aria-label={`Mark "${task.title}" as ${
          task.completed ? 'incomplete' : 'complete'
        }`}
      />

      <button
        type="button"
        className={styles.contentBtn}
        onClick={onSelect}
        aria-pressed={selected}
      >
        {task.isMainQuest && (
          <Compass
            size={14}
            strokeWidth={1.7}
            className={styles.questIcon}
            aria-label="Main Quest"
          />
        )}
        <span
          className={`${styles.title} ${
            task.completed ? styles.completedTitle : ''
          }`}
        >
          {task.title}
        </span>
      </button>

      <div className={styles.meta}>
        {attachmentCount > 0 && (
          <span
            className={`${styles.attachMeta} tabular-nums`}
            aria-label={`${attachmentCount} ${
              attachmentCount === 1 ? 'attachment' : 'attachments'
            }`}
            title={`${attachmentCount} attached ${
              attachmentCount === 1 ? 'file' : 'files'
            }`}
          >
            <Paperclip size={12} strokeWidth={1.6} aria-hidden="true" />
            <span>{attachmentCount}</span>
          </span>
        )}
        {task.category && (
          <span className={styles.category}>{task.category}</span>
        )}
        <PriorityBadge priority={task.priority} />
        <CountdownPill dueDate={task.dueDate} completed={task.completed} />

        <div className={styles.actions}>
          {!task.isMainQuest && !task.completed && (
            <button
              type="button"
              className="ax-icon-btn"
              onClick={onSetMainQuest}
              aria-label={`Set "${task.title}" as Main Quest`}
              title="Set as Main Quest"
            >
              <Compass size={14} strokeWidth={1.6} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="ax-icon-btn"
            onClick={onDelete}
            aria-label={`Delete "${task.title}"`}
            title="Delete task"
          >
            <Trash2 size={14} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
