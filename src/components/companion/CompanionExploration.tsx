import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useAxionStore } from '../../stores/useAxionStore';
import type { CompanionConcept, CompanionMood } from '../../types/axion';
import {
  COMPANION_CONCEPTS,
  COMPANION_MOODS,
  CompanionCharacter,
} from './CompanionCharacters';
import styles from './CompanionExploration.module.css';

export function CompanionExploration() {
  const companionConcept = useAxionStore((s) => s.companionConcept);
  const setCompanionConcept = useAxionStore((s) => s.setCompanionConcept);
  const prefersReducedMotion = useReducedMotion();

  const [activeMood, setActiveMood] = useState<CompanionMood>('idle');
  const [matrixConcept, setMatrixConcept] =
    useState<Exclude<CompanionConcept, 'neutral'>>('orb');
  const [motionPaused, setMotionPaused] = useState(false);

  const effectivelyPaused = motionPaused || prefersReducedMotion;

  return (
    <div className={styles.wrap} data-testid="companion-exploration">
      <div className={styles.topControls}>
        <div
          className={styles.moodSwitcher}
          role="group"
          aria-label="Preview companion expression state"
        >
          {COMPANION_MOODS.map((mood) => (
            <button
              key={mood.id}
              type="button"
              aria-pressed={activeMood === mood.id}
              className={`${styles.moodBtn} ${
                activeMood === mood.id ? styles.moodBtnActive : ''
              }`}
              onClick={() => setActiveMood(mood.id)}
            >
              {mood.label}
            </button>
          ))}
        </div>

        {/* Dynamic Pause/Resume label intentionally omits aria-pressed per WCAG 2.2.2 */}
        <button
          type="button"
          className="ax-btn ax-btn-subtle"
          disabled={prefersReducedMotion}
          onClick={() => setMotionPaused((p) => !p)}
        >
          {effectivelyPaused ? (
            <Play size={13} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <Pause size={13} strokeWidth={1.6} aria-hidden="true" />
          )}
          <span>
            {prefersReducedMotion
              ? 'Reduced motion active'
              : motionPaused
                ? 'Resume motion'
                : 'Pause motion'}
          </span>
        </button>
      </div>

      {/* 3 Original Concepts Side-by-Side Comparison */}
      <div className={styles.conceptGrid} data-testid="companion-concepts-grid">
        {COMPANION_CONCEPTS.map((concept) => {
          const isPreviewingInWidget = companionConcept === concept.id;
          return (
            <article
              key={concept.id}
              className={`${styles.conceptItem} ${
                isPreviewingInWidget ? styles.conceptItemActive : ''
              }`}
              data-concept-card={concept.id}
            >
              <div className={styles.conceptHeader}>
                <div className={styles.conceptTitleBlock}>
                  <span className={styles.conceptEyebrow}>
                    Concept {concept.index} · {concept.codeName}
                  </span>
                  <h3 className={styles.conceptTitle}>{concept.title}</h3>
                </div>
                <span className={styles.smallPreview} title="44px desktop scale preview">
                  <CompanionCharacter
                    concept={concept.id}
                    mood={activeMood}
                    size={36}
                    paused={effectivelyPaused}
                  />
                </span>
              </div>

              <div className={styles.stage}>
                <CompanionCharacter
                  concept={concept.id}
                  mood={activeMood}
                  size={104}
                  paused={effectivelyPaused}
                  label={`${concept.title} in ${activeMood} state`}
                />
                <span className={styles.stageCaption}>
                  State: {COMPANION_MOODS.find((m) => m.id === activeMood)?.label}
                </span>
              </div>

              <dl className={styles.specList}>
                <div className={styles.specRow}>
                  <dt>Silhouette</dt>
                  <dd>{concept.silhouette}</dd>
                </div>
                <div className={styles.specRow}>
                  <dt>Expression</dt>
                  <dd>{concept.expression}</dd>
                </div>
                <div className={styles.specRow}>
                  <dt>Surface</dt>
                  <dd>{concept.surface}</dd>
                </div>
                <div className={styles.specRow}>
                  <dt>Small size</dt>
                  <dd>{concept.smallSizeLegibility}</dd>
                </div>
              </dl>

              <div className={styles.cardFooter}>
                <button
                  type="button"
                  className={`ax-btn ${
                    isPreviewingInWidget ? 'ax-btn-primary' : 'ax-btn-subtle'
                  }`}
                  onClick={() =>
                    setCompanionConcept(
                      isPreviewingInWidget ? 'neutral' : concept.id
                    )
                  }
                >
                  {isPreviewingInWidget
                    ? 'Previewing in widget (Reset)'
                    : 'Preview in widget'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* All 6 Expression States Matrix */}
      <div className={styles.matrixSection} data-testid="companion-states-matrix">
        <div className={styles.matrixHeader}>
          <div className={styles.matrixTitleGroup}>
            <span className="section-eyebrow">Expression State Matrix</span>
            <span className={styles.matrixDesc}>
              Inspect all 6 states side-by-side. The neutral AXION reticle remains the approved default until you choose a final concept.
            </span>
          </div>

          <div className={styles.matrixTabs} role="tablist" aria-label="Select concept for state matrix">
            {COMPANION_CONCEPTS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={matrixConcept === c.id}
                className={`${styles.matrixTab} ${
                  matrixConcept === c.id ? styles.matrixTabActive : ''
                }`}
                onClick={() => setMatrixConcept(c.id)}
              >
                {c.codeName}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.stateStrip}>
          {COMPANION_MOODS.map((mood) => (
            <button
              key={mood.id}
              type="button"
              className={`${styles.stateCell} ${
                activeMood === mood.id ? styles.stateCellActive : ''
              }`}
              onClick={() => setActiveMood(mood.id)}
              data-state-cell={mood.id}
            >
              <CompanionCharacter
                concept={matrixConcept}
                mood={mood.id}
                size={68}
                paused={effectivelyPaused}
              />
              <span className={styles.stateName}>{mood.label}</span>
              <span className={styles.stateNote}>{mood.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.defaultRow}>
        <span className={styles.defaultText}>
          Active widget icon:{' '}
          <strong>
            {companionConcept === 'neutral'
              ? 'Neutral AXION reticle (Approved default)'
              : `${
                  COMPANION_CONCEPTS.find((c) => c.id === companionConcept)
                    ?.codeName ?? ''
                } (Temporary preview)`}
          </strong>
        </span>
        {companionConcept !== 'neutral' && (
          <button
            type="button"
            className="ax-btn"
            onClick={() => setCompanionConcept('neutral')}
          >
            Restore neutral default
          </button>
        )}
      </div>
    </div>
  );
}
