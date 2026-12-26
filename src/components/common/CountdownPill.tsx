import { formatCountdownBadge } from '../../utils/dates';
import styles from './CountdownPill.module.css';

interface CountdownPillProps {
  dueDate: string;
  completed?: boolean;
}

export function CountdownPill({ dueDate, completed = false }: CountdownPillProps) {
  const { label, tone } = formatCountdownBadge(dueDate, completed);
  return (
    <span className={`${styles.pill} ${styles[tone]} tabular-nums`}>
      {label}
    </span>
  );
}
