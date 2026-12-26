import type { Priority } from '../../types/axion';
import styles from './PriorityBadge.module.css';

interface PriorityBadgeProps {
  priority: Priority;
  compact?: boolean;
}

const LABELS: Record<Priority, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export function PriorityBadge({ priority, compact = false }: PriorityBadgeProps) {
  return (
    <span
      className={`${styles.badge} ${styles[priority]} ${compact ? styles.compact : ''}`}
      aria-label={`Priority: ${LABELS[priority]}`}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.label}>{LABELS[priority]}</span>
    </span>
  );
}
