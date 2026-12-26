import { ArrowRight, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  getDailyQuoteIndex,
  QUOTE_THEME_LABELS,
  TRANSMISSION_QUOTES,
} from '../../data/quotes';
import { formatEditorialDate } from '../../utils/dates';
import styles from './DailyTransmission.module.css';

interface DailyTransmissionProps {
  subtitleText?: string;
}

export function DailyTransmission({ subtitleText }: DailyTransmissionProps) {
  const dailyIndex = useMemo(
    () => getDailyQuoteIndex(new Date(), TRANSMISSION_QUOTES.length),
    []
  );
  const [previewOffset, setPreviewOffset] = useState(0);

  const activeIndex =
    (dailyIndex + previewOffset) % TRANSMISSION_QUOTES.length;
  const quote = TRANSMISSION_QUOTES[activeIndex];
  const isPreviewing = previewOffset !== 0;

  const attributionParts: string[] = [];
  if (quote.attribution) attributionParts.push(quote.attribution);
  if (quote.source) attributionParts.push(quote.source);
  const attributionLine = attributionParts.join(' · ');

  return (
    <header className={styles.header}>
      <div className={styles.metaBar}>
        <div className={styles.leftMeta}>
          <span className="section-eyebrow tabular-nums">
            {formatEditorialDate()}
          </span>
          <span className={styles.metaDot} aria-hidden="true">
            ·
          </span>
          <span className={styles.themeTag}>
            {QUOTE_THEME_LABELS[quote.theme]}
          </span>
          {isPreviewing && (
            <span className={styles.previewTag}>Preview</span>
          )}
        </div>

        <div className={styles.actions}>
          {isPreviewing && (
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => setPreviewOffset(0)}
              title="Return to today's selected quote"
            >
              <RotateCcw size={12} strokeWidth={1.6} aria-hidden="true" />
              <span>Today’s</span>
            </button>
          )}
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() =>
              setPreviewOffset((prev) => (prev + 1) % TRANSMISSION_QUOTES.length)
            }
            aria-label="Preview next quote"
          >
            <span>Next</span>
            <ArrowRight size={12} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div key={quote.id} className={`${styles.headlineWrap} ax-quote-fade`}>
        <h1
          id="main-heading"
          tabIndex={-1}
          className={styles.headline}
        >
          “{quote.text}”
        </h1>
        {attributionLine && (
          <p className={styles.attribution}>— {attributionLine}</p>
        )}
      </div>

      {subtitleText && (
        <p className={styles.subtitle}>{subtitleText}</p>
      )}
    </header>
  );
}
