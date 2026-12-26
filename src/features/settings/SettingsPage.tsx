import { Bell, Download, RotateCcw, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { CompanionExploration } from '../../components/companion/CompanionExploration';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useAxionStore } from '../../stores/useAxionStore';
import type { ReminderMilestone } from '../../types/axion';
import { downloadBackupJson } from '../../utils/dataIntegrity';
import { playReminderChime } from '../../utils/sound';
import styles from './SettingsPage.module.css';

const REMINDER_RULES = [
  'Silent when deadline is more than two days away',
  'First automatic heads-up at H-2 (once only)',
  'Second gentle reminder at H-1 (once only)',
  'Single deadline-day milestone at configured time',
  'Completing a task cancels all remaining reminders',
  'No recurring hourly, daily, or overdue notification spam',
];

export function SettingsPage() {
  const deadlineDayTime = useAxionStore((s) => s.deadlineDayTime);
  const setDeadlineDayTime = useAxionStore((s) => s.setDeadlineDayTime);
  const simulateReminder = useAxionStore((s) => s.simulateReminder);
  const resetSimulatedMilestones = useAxionStore(
    (s) => s.resetSimulatedMilestones
  );

  const widgetVisible = useAxionStore((s) => s.widgetVisible);
  const setWidgetVisible = useAxionStore((s) => s.setWidgetVisible);
  const widgetExpanded = useAxionStore((s) => s.widgetExpanded);
  const setWidgetExpanded = useAxionStore((s) => s.setWidgetExpanded);
  const widgetSoundEnabled = useAxionStore((s) => s.widgetSoundEnabled);
  const setWidgetSoundEnabled = useAxionStore((s) => s.setWidgetSoundEnabled);
  const resetWidgetPosition = useAxionStore((s) => s.resetWidgetPosition);

  const reflexLabGateEnabled = useAxionStore((s) => s.reflexLabGateEnabled);
  const setReflexLabGateEnabled = useAxionStore(
    (s) => s.setReflexLabGateEnabled
  );

  const particles = useAxionStore((s) => s.particles);
  const updateParticles = useAxionStore((s) => s.updateParticles);
  const resetParticles = useAxionStore((s) => s.resetParticles);

  const resetDemoData = useAxionStore((s) => s.resetDemoData);
  const prefersReducedMotion = useReducedMotion();

  const [simMessage, setSimMessage] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const handleExportBackup = () => {
    const state = useAxionStore.getState();
    downloadBackupJson({
      activeRoute: state.activeRoute,
      tasks: state.tasks,
      events: state.events,
      calendarView: state.calendarView,
      widgetVisible: state.widgetVisible,
      widgetPosition: state.widgetPosition,
      widgetSoundEnabled: state.widgetSoundEnabled,
      companionConcept: state.companionConcept,
      reflexLabGateEnabled: state.reflexLabGateEnabled,
      reflexDurationSec: state.reflexDurationSec,
      reflexLastSession: state.reflexLastSession,
      reflexHistory: state.reflexHistory,
      reflexBestScore: state.reflexBestScore,
      deadlineDayTime: state.deadlineDayTime,
      reminderHistory: state.reminderHistory,
      particles: state.particles,
    });
    setSimMessage('Downloaded JSON backup of all tasks, events, and preferences.');
  };

  const triggerSim = (milestone: ReminderMilestone) => {
    const result = simulateReminder(milestone);
    if (result.ok && result.notification) {
      setSimMessage(
        `Delivered ${milestone} reminder for "${result.notification.taskTitle}".`
      );
    } else {
      setSimMessage(result.reason ?? 'No eligible task to simulate.');
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <p className="section-eyebrow">Workspace Calibration</p>
        <h1 id="main-heading" tabIndex={-1} className={`editorial-title ${styles.title}`}>
          Settings
        </h1>
        <p className={styles.subtitle}>
          Tune reminder milestones, AXION Desktop Widget behavior, Reflex Lab policy, and the ambient particle field.
        </p>
      </header>

      {/* Non-intrusive Reminders */}
      <section className={styles.section} aria-labelledby="settings-reminders-heading">
        <h2 id="settings-reminders-heading" className="section-eyebrow">
          Non-Intrusive Reminder Policy
        </h2>
        <p className={styles.sectionIntro}>
          AXION reminders help you act without repeatedly demanding attention. Notifications below are browser-simulated for Phase 1.1 validation.
        </p>

        <div className={styles.rulesGrid}>
          {REMINDER_RULES.map((rule) => (
            <div key={rule} className={styles.ruleItem}>
              <span className={styles.ruleBullet} aria-hidden="true" />
              <span>{rule}</span>
            </div>
          ))}
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <label htmlFor="deadline-day-time" className={styles.settingTitle}>
              Deadline-day milestone time
            </label>
            <span className={styles.settingDesc}>
              Local time when the single due-day notification becomes eligible.
            </span>
          </div>
          <input
            id="deadline-day-time"
            type="time"
            className={`ax-input tabular-nums ${styles.timeInput}`}
            value={deadlineDayTime}
            onChange={(e) => {
              if (e.target.value) setDeadlineDayTime(e.target.value);
            }}
          />
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Prototype reminder simulation</span>
            <span className={styles.settingDesc}>
              Preview milestone notifications via the AXION Widget (or toast if hidden). Respects the one-time rule until reset.
            </span>
          </div>
          <div className={styles.simButtons}>
            <button
              type="button"
              className="ax-btn ax-btn-subtle"
              onClick={() => triggerSim('H-2')}
            >
              <Bell size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Simulate H-2</span>
            </button>
            <button
              type="button"
              className="ax-btn ax-btn-subtle"
              onClick={() => triggerSim('H-1')}
            >
              <Bell size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Simulate H-1</span>
            </button>
            <button
              type="button"
              className="ax-btn ax-btn-subtle"
              onClick={() => triggerSim('deadline-day')}
            >
              <Bell size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Deadline Day</span>
            </button>
            <button
              type="button"
              className="ax-btn"
              onClick={() => {
                resetSimulatedMilestones();
                setSimMessage('Reset all reminder milestones for fresh testing.');
              }}
            >
              <RotateCcw size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Reset milestones</span>
            </button>
          </div>
        </div>

        {simMessage && <p className={styles.feedback}>{simMessage}</p>}
      </section>

      {/* AXION Desktop Widget */}
      <section className={styles.section} aria-labelledby="settings-widget-heading">
        <h2 id="settings-widget-heading" className="section-eyebrow">
          AXION Desktop Widget
        </h2>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Widget visibility</span>
            <span className={styles.settingDesc}>
              Keep the simulated desktop companion visible in the upper-right viewport area.
            </span>
          </div>
          <button
            type="button"
            className="ax-btn ax-btn-subtle"
            onClick={() => setWidgetVisible(!widgetVisible)}
            aria-pressed={widgetVisible}
          >
            {widgetVisible ? 'Visible (Hide)' : 'Hidden (Restore)'}
          </button>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Widget state</span>
            <span className={styles.settingDesc}>
              Starts compact on fresh load to simulate startup behavior; expand anytime.
            </span>
          </div>
          <button
            type="button"
            className="ax-btn ax-btn-subtle"
            onClick={() => {
              if (!widgetVisible) setWidgetVisible(true);
              setWidgetExpanded(!widgetExpanded);
            }}
            aria-pressed={widgetExpanded}
          >
            {widgetExpanded ? 'Expanded (Collapse)' : 'Compact (Expand)'}
          </button>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Reminder sound cue</span>
            <span className={styles.settingDesc}>
              Plays one soft chime when a new reminder arrives. Never repeats.
            </span>
          </div>
          <div className={styles.controlGroup}>
            <button
              type="button"
              className="ax-btn ax-btn-subtle"
              aria-pressed={widgetSoundEnabled}
              onClick={() => setWidgetSoundEnabled(!widgetSoundEnabled)}
            >
              {widgetSoundEnabled ? 'Enabled' : 'Muted'}
            </button>
            <button
              type="button"
              className="ax-btn"
              onClick={() => playReminderChime()}
            >
              <Volume2 size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>Test chime</span>
            </button>
          </div>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Restore default widget position</span>
            <span className={styles.settingDesc}>
              Snap the widget back to its default upper-right anchor.
            </span>
          </div>
          <button
            type="button"
            className="ax-btn ax-btn-subtle"
            onClick={resetWidgetPosition}
          >
            Restore position
          </button>
        </div>
      </section>

      {/* Companion Character Exploration */}
      <section
        id="companion-exploration"
        className={styles.section}
        aria-labelledby="settings-companion-heading"
      >
        <h2 id="settings-companion-heading" className="section-eyebrow">
          AXION Companion Exploration
        </h2>
        <p className={styles.sectionIntro}>
          Compare three original companion concepts across six restrained expression states. No concept replaces the approved neutral reticle unless you explicitly preview or approve it.
        </p>
        <CompanionExploration />
      </section>

      {/* Reflex Lab Policy */}
      <section className={styles.section} aria-labelledby="settings-reflex-heading">
        <h2 id="settings-reflex-heading" className="section-eyebrow">
          Reflex Lab (Prototype Policy)
        </h2>
        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>
              Require daily priority completion to unlock
            </span>
            <span className={styles.settingDesc}>
              Configurable concept for Product Owner review. Disabled by default so you can test drills freely.
            </span>
          </div>
          <button
            type="button"
            className="ax-btn ax-btn-subtle"
            aria-pressed={reflexLabGateEnabled}
            onClick={() => setReflexLabGateEnabled(!reflexLabGateEnabled)}
          >
            {reflexLabGateEnabled ? 'Gate enabled' : 'Gate disabled'}
          </button>
        </div>
      </section>

      {/* Ambient Particle Field */}
      <section className={styles.section} aria-labelledby="settings-particles-heading">
        <h2 id="settings-particles-heading" className="section-eyebrow">
          Ambient Particle Field
        </h2>
        <p className={styles.sectionIntro}>
          {prefersReducedMotion
            ? 'System prefers-reduced-motion is active — particle drift is paused and rendered as a static constellation.'
            : 'Subtle dot-particle field calibrated for low visual noise and restrained pointer response.'}
        </p>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Ambient field motion</span>
            <span className={styles.settingDesc}>
              Pause or enable the ambient background field at any time.
            </span>
          </div>
          <button
            type="button"
            className="ax-btn ax-btn-subtle"
            onClick={() => updateParticles({ enabled: !particles.enabled })}
          >
            {particles.enabled ? 'Pause field' : 'Enable field'}
          </button>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <label htmlFor="particle-count" className={styles.settingTitle}>
              Particle count
            </label>
            <span className={styles.settingDesc}>Number of ambient nodes rendered on canvas.</span>
          </div>
          <div className={styles.controlGroup}>
            <input
              id="particle-count"
              type="range"
              min={16}
              max={90}
              step={2}
              className={styles.slider}
              value={particles.count}
              onChange={(e) => updateParticles({ count: Number(e.target.value) })}
            />
            <span className={`${styles.valueLabel} tabular-nums`}>
              {particles.count}
            </span>
          </div>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <label htmlFor="particle-opacity" className={styles.settingTitle}>
              Opacity
            </label>
            <span className={styles.settingDesc}>Maximum luminance of particles over the canvas.</span>
          </div>
          <div className={styles.controlGroup}>
            <input
              id="particle-opacity"
              type="range"
              min={0.08}
              max={0.45}
              step={0.02}
              className={styles.slider}
              value={particles.opacity}
              onChange={(e) => updateParticles({ opacity: Number(e.target.value) })}
            />
            <span className={`${styles.valueLabel} tabular-nums`}>
              {Math.round(particles.opacity * 100)}%
            </span>
          </div>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <label htmlFor="particle-speed" className={styles.settingTitle}>
              Drift speed
            </label>
            <span className={styles.settingDesc}>Organic drift velocity multiplier.</span>
          </div>
          <div className={styles.controlGroup}>
            <input
              id="particle-speed"
              type="range"
              min={0.1}
              max={1.0}
              step={0.05}
              className={styles.slider}
              value={particles.speed}
              onChange={(e) => updateParticles({ speed: Number(e.target.value) })}
            />
            <span className={`${styles.valueLabel} tabular-nums`}>
              {particles.speed.toFixed(2)}×
            </span>
          </div>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <label htmlFor="particle-radius" className={styles.settingTitle}>
              Pointer interaction radius
            </label>
            <span className={styles.settingDesc}>
              Distance within which particles gently respond to cursor motion.
            </span>
          </div>
          <div className={styles.controlGroup}>
            <input
              id="particle-radius"
              type="range"
              min={60}
              max={220}
              step={10}
              className={styles.slider}
              value={particles.interactionRadius}
              onChange={(e) =>
                updateParticles({ interactionRadius: Number(e.target.value) })
              }
            />
            <span className={`${styles.valueLabel} tabular-nums`}>
              {particles.interactionRadius}px
            </span>
          </div>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Subtle node connections</span>
            <span className={styles.settingDesc}>
              Ultra-faint hairlines between up to 2 nearest neighboring nodes.
            </span>
          </div>
          <div className={styles.controlGroup}>
            <button
              type="button"
              className="ax-btn ax-btn-subtle"
              aria-pressed={particles.showConnections}
              onClick={() =>
                updateParticles({ showConnections: !particles.showConnections })
              }
            >
              {particles.showConnections ? 'Enabled' : 'Disabled'}
            </button>
            <button type="button" className="ax-btn" onClick={resetParticles}>
              Restore defaults
            </button>
          </div>
        </div>
      </section>

      {/* Prototype Data */}
      <section className={styles.section} aria-labelledby="settings-data-heading">
        <h2 id="settings-data-heading" className="section-eyebrow">
          Data Protection &amp; Prototype State
        </h2>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Export data backup (JSON)</span>
            <span className={styles.settingDesc}>
              Non-destructive download of all events, tasks, deadlines, Reflex Lab history, and preferences.
            </span>
          </div>
          <button
            type="button"
            className="ax-btn ax-btn-subtle"
            onClick={handleExportBackup}
          >
            <Download size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>Export backup</span>
          </button>
        </div>

        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingTitle}>Reset prototype data</span>
            <span className={styles.settingDesc}>
              Restore initial seed tasks, calendar events, and preferences in localStorage. Requires confirmation.
            </span>
          </div>
          <div className={styles.controlGroup}>
            {confirmingReset ? (
              <>
                <button
                  type="button"
                  className="ax-btn"
                  onClick={() => setConfirmingReset(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="ax-btn ax-btn-danger"
                  onClick={() => {
                    resetDemoData();
                    setConfirmingReset(false);
                    setSimMessage('Prototype restored to initial seed state.');
                  }}
                >
                  <RotateCcw size={13} strokeWidth={1.6} aria-hidden="true" />
                  <span>Confirm reset</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="ax-btn ax-btn-danger"
                onClick={() => setConfirmingReset(true)}
              >
                <RotateCcw size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>Reset demo data</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
