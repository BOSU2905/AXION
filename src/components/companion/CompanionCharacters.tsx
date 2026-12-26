import type { CompanionConcept, CompanionMood } from '../../types/axion';
import styles from './CompanionCharacters.module.css';

export interface CompanionConceptMeta {
  id: Exclude<CompanionConcept, 'neutral'>;
  index: string;
  codeName: string;
  title: string;
  category: string;
  silhouette: string;
  expression: string;
  surface: string;
  idlePotential: string;
  smallSizeLegibility: string;
}

export interface CompanionMoodMeta {
  id: CompanionMood;
  label: string;
  note: string;
}

export const COMPANION_CONCEPTS: CompanionConceptMeta[] = [
  {
    id: 'orb',
    index: '01',
    codeName: 'AETHER',
    title: 'Minimal Expressive Orb',
    category: 'Spherical optical unit',
    silhouette: 'Clean spherical body with subtle sage meridian ring.',
    expression: 'Dual recessed pill optics shift gaze, aperture, and curve.',
    surface: 'Anodized dark graphite with warm ivory optics and muted sage rim.',
    idlePotential: 'Restrained 4.8s compositor float; zero distracting bounce.',
    smallSizeLegibility: 'Very high at 44px — distinct circular visor reads immediately.',
  },
  {
    id: 'bot',
    index: '02',
    codeName: 'KINETIC',
    title: 'Small Futuristic Robot',
    category: 'Chamfered desktop bot',
    silhouette: 'Beveled telemetry head, micro collar, and twin short antennae.',
    expression: 'Geometric LED bar eyes convey mood without cartoonish clutter.',
    surface: 'Matte slate titanium casing with obsidian visor and sage sensor dot.',
    idlePotential: 'Subtle floating collar hover; antennae nudge once on reminder.',
    smallSizeLegibility: 'High at 44px — head silhouette + glowing eye bars stay crisp.',
  },
  {
    id: 'entity',
    index: '03',
    codeName: 'EIGEN',
    title: 'Abstract Scientific AI Entity',
    category: 'Orbital core geometry',
    silhouette: 'Concentric calibration ring framing a faceted diamond prism core.',
    expression: 'Central aperture iris and orbital nodes reflect state cleanly.',
    surface: 'Precision instrument hairlines in muted sage over deep charcoal.',
    idlePotential: 'Slow calm orbital drift; brief amber pulse ring for reminders.',
    smallSizeLegibility: 'Medium-high at 44px — unmistakable scientific emblem aesthetic.',
  },
];

export const COMPANION_MOODS: CompanionMoodMeta[] = [
  { id: 'idle', label: 'Idle', note: 'Calm resting presence' },
  { id: 'curious', label: 'Curious', note: 'Attentive gaze shift' },
  { id: 'thinking', label: 'Thinking', note: 'Focused scan optics' },
  { id: 'reminder', label: 'Reminder', note: 'Brief amber signal' },
  { id: 'happy', label: 'Happy', note: 'Warm sage crescent' },
  { id: 'sleeping', label: 'Sleeping', note: 'Low-energy static rest' },
];

interface CompanionCharacterProps {
  concept: Exclude<CompanionConcept, 'neutral'>;
  mood: CompanionMood;
  size?: number;
  paused?: boolean;
  label?: string;
}

function accentForMood(mood: CompanionMood): string {
  if (mood === 'reminder') return '#D6A76A';
  if (mood === 'sleeping') return '#5E6659';
  return '#A3B18A';
}

function eyeColorForMood(mood: CompanionMood): string {
  if (mood === 'reminder') return '#F2CF98';
  if (mood === 'happy') return '#B8C99A';
  if (mood === 'sleeping') return '#777D84';
  return '#F0EFE9';
}

function OrbSvg({ mood }: { mood: CompanionMood }) {
  const accent = accentForMood(mood);
  const eye = eyeColorForMood(mood);
  const gazeX = mood === 'curious' ? 2.5 : mood === 'thinking' ? 1.5 : 0;
  const gazeY = mood === 'curious' ? -1.5 : mood === 'sleeping' ? 1.5 : 0;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
      {mood === 'reminder' && (
        <circle
          cx="40"
          cy="40"
          r="33"
          stroke={accent}
          strokeWidth="1.2"
          strokeOpacity="0.65"
          className={styles.signalRing}
        />
      )}

      {/* Subtle meridian arc */}
      <ellipse
        cx="40"
        cy="40"
        rx="30"
        ry="11"
        stroke={accent}
        strokeWidth="1"
        strokeOpacity={mood === 'sleeping' ? 0.16 : 0.3}
        transform="rotate(-18 40 40)"
      />

      {/* Main machined graphite sphere */}
      <circle
        cx="40"
        cy="40"
        r="24"
        fill="#22262C"
        stroke={accent}
        strokeWidth="1.6"
        strokeOpacity={mood === 'sleeping' ? 0.45 : 0.85}
      />

      {/* Upper specular sheen */}
      <path
        d="M25 27 C31 20, 45 19, 53 25"
        stroke="#F0EFE9"
        strokeWidth="1.2"
        strokeOpacity="0.16"
        strokeLinecap="round"
      />

      {/* Recessed dark visor */}
      <rect
        x="23"
        y="31"
        width="34"
        height="18"
        rx="9"
        fill="#131518"
        stroke="#34383E"
        strokeWidth="1"
      />

      {/* Expressive optics */}
      <g transform={`translate(${gazeX} ${gazeY})`}>
        {mood === 'happy' ? (
          <>
            <path
              d="M29 41 Q33 35.5 37 41"
              stroke={eye}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
            <path
              d="M43 41 Q47 35.5 51 41"
              stroke={eye}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </>
        ) : mood === 'sleeping' ? (
          <>
            <line
              x1="29.5"
              y1="40"
              x2="36.5"
              y2="40"
              stroke={eye}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="43.5"
              y1="40"
              x2="50.5"
              y2="40"
              stroke={eye}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        ) : mood === 'thinking' ? (
          <>
            <rect
              x="29.5"
              y="38.2"
              width="7.5"
              height="3.2"
              rx="1.6"
              fill={eye}
              className={styles.scanLeft}
            />
            <rect
              x="43"
              y="38.2"
              width="7.5"
              height="3.2"
              rx="1.6"
              fill={eye}
              className={styles.scanRight}
            />
          </>
        ) : mood === 'curious' ? (
          <>
            <circle cx="33" cy="40" r="3.4" fill={eye} />
            <circle cx="47" cy="39.5" r="4.2" fill={eye} />
          </>
        ) : mood === 'reminder' ? (
          <>
            <rect x="30.5" y="35.5" width="5.2" height="9" rx="2.6" fill={eye} />
            <rect x="44.3" y="35.5" width="5.2" height="9" rx="2.6" fill={eye} />
          </>
        ) : (
          <>
            <rect x="30.8" y="36.5" width="4.8" height="7" rx="2.4" fill={eye} />
            <rect x="44.4" y="36.5" width="4.8" height="7" rx="2.4" fill={eye} />
          </>
        )}
      </g>

      {/* Base shadow hint */}
      <ellipse cx="40" cy="69" rx="12" ry="2.2" fill="#0B0D10" fillOpacity="0.5" />
    </svg>
  );
}

function BotSvg({ mood }: { mood: CompanionMood }) {
  const accent = accentForMood(mood);
  const eye = eyeColorForMood(mood);
  const gazeX = mood === 'curious' ? 2.2 : mood === 'thinking' ? -1.5 : 0;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
      {mood === 'reminder' && (
        <rect
          x="10"
          y="16"
          width="60"
          height="46"
          rx="14"
          stroke={accent}
          strokeWidth="1.2"
          strokeOpacity="0.65"
          className={styles.signalRing}
        />
      )}

      {/* Twin compact antennae */}
      <line
        x1="28"
        y1="22"
        x2="25"
        y2="13"
        stroke="#565B62"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle
        cx="25"
        cy="12"
        r="2.4"
        fill={mood === 'reminder' ? accent : '#30343A'}
        stroke={accent}
        strokeWidth="1"
      />
      <line
        x1="52"
        y1="22"
        x2="55"
        y2="13"
        stroke="#565B62"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle
        cx="55"
        cy="12"
        r="2.4"
        fill={mood === 'sleeping' ? '#292D32' : accent}
      />

      {/* Side ear pods */}
      <rect x="12" y="34" width="5" height="12" rx="2.5" fill="#2F343A" stroke="#45494F" strokeWidth="1" />
      <rect x="63" y="34" width="5" height="12" rx="2.5" fill="#2F343A" stroke="#45494F" strokeWidth="1" />

      {/* Chamfered titanium head */}
      <rect
        x="17"
        y="22"
        width="46"
        height="34"
        rx="10"
        fill="#262A30"
        stroke={accent}
        strokeWidth="1.5"
        strokeOpacity={mood === 'sleeping' ? 0.45 : 0.8}
      />

      {/* Obsidian faceplate */}
      <rect
        x="22"
        y="28"
        width="36"
        height="21"
        rx="6"
        fill="#131518"
        stroke="#34383E"
        strokeWidth="1"
      />

      {/* Geometric eye bars */}
      <g transform={`translate(${gazeX} 0)`}>
        {mood === 'happy' ? (
          <>
            <path
              d="M28.5 40 Q33 34 37.5 40"
              stroke={eye}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M42.5 40 Q47 34 51.5 40"
              stroke={eye}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </>
        ) : mood === 'sleeping' ? (
          <>
            <line x1="29" y1="39" x2="36.5" y2="39" stroke={eye} strokeWidth="2" strokeLinecap="round" />
            <line x1="43.5" y1="39" x2="51" y2="39" stroke={eye} strokeWidth="2" strokeLinecap="round" />
          </>
        ) : mood === 'thinking' ? (
          <>
            <rect x="28.5" y="37" width="8.5" height="3.2" rx="1.6" fill={eye} className={styles.scanLeft} />
            <rect x="43" y="37" width="8.5" height="3.2" rx="1.6" fill={eye} className={styles.scanRight} />
          </>
        ) : mood === 'curious' ? (
          <>
            <rect x="29.5" y="34" width="6.5" height="9" rx="2.2" fill={eye} />
            <rect x="44" y="32.5" width="6.8" height="11" rx="2.2" fill={eye} />
          </>
        ) : mood === 'reminder' ? (
          <>
            <polygon points="33,33 37,42 29,42" fill={eye} />
            <polygon points="47,33 51,42 43,42" fill={eye} />
          </>
        ) : (
          <>
            <rect x="29.5" y="34.5" width="6" height="8.5" rx="2" fill={eye} />
            <rect x="44.5" y="34.5" width="6" height="8.5" rx="2" fill={eye} />
          </>
        )}
      </g>

      {/* Tiny sage status LED */}
      <circle cx="40" cy="52.5" r="1.6" fill={accent} />

      {/* Minimal floating collar base */}
      <rect x="28" y="60" width="24" height="6" rx="3" fill="#22262C" stroke="#45494F" strokeWidth="1" />
      <ellipse cx="40" cy="70" rx="13" ry="2" fill="#0B0D10" fillOpacity="0.45" />
    </svg>
  );
}

function EntitySvg({ mood }: { mood: CompanionMood }) {
  const accent = accentForMood(mood);
  const eye = eyeColorForMood(mood);
  const irisScale = mood === 'curious' ? 1.25 : mood === 'sleeping' ? 0.4 : 1;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
      {mood === 'reminder' && (
        <circle
          cx="40"
          cy="40"
          r="33"
          stroke={accent}
          strokeWidth="1.2"
          strokeDasharray="4 4"
          className={styles.signalRing}
        />
      )}

      {/* Precision calibration outer ring */}
      <g className={mood === 'sleeping' ? undefined : styles.orbitGroup}>
        <circle
          cx="40"
          cy="40"
          r="26"
          stroke={accent}
          strokeWidth="1.15"
          strokeOpacity={mood === 'sleeping' ? 0.25 : 0.65}
          strokeDasharray={mood === 'thinking' ? '8 5' : '22 7'}
        />
        <circle cx="40" cy="14" r="2.8" fill={accent} fillOpacity={mood === 'sleeping' ? 0.4 : 1} />
        <circle cx="62.5" cy="53" r="2" fill={eye} fillOpacity={mood === 'sleeping' ? 0.35 : 0.85} />
      </g>

      {/* Secondary rotated scientific reticle ring */}
      <ellipse
        cx="40"
        cy="40"
        rx="23"
        ry="12"
        stroke="#45494F"
        strokeWidth="1"
        transform={mood === 'curious' ? 'rotate(24 40 40)' : 'rotate(-32 40 40)'}
      />

      {/* Faceted octagonal prism core */}
      <polygon
        points="40,21 53.5,27 59,40 53.5,53 40,59 26.5,53 21,40 26.5,27"
        fill="#1E2126"
        stroke={accent}
        strokeWidth="1.4"
        strokeOpacity={mood === 'sleeping' ? 0.42 : 0.9}
      />
      <polygon
        points="40,27 49.5,31.5 53,40 49.5,48.5 40,53 30.5,48.5 27,40 30.5,31.5"
        fill="#131518"
        stroke="#34383E"
        strokeWidth="1"
      />

      {/* Central aperture expression */}
      {mood === 'happy' ? (
        <path
          d="M32 41 Q40 32 48 41"
          stroke={eye}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : mood === 'sleeping' ? (
        <line
          x1="33"
          y1="40"
          x2="47"
          y2="40"
          stroke={eye}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ) : mood === 'thinking' ? (
        <g>
          <circle cx="34" cy="40" r="2.2" fill={eye} className={styles.scanLeft} />
          <circle cx="40" cy="40" r="2.4" fill={accent} />
          <circle cx="46" cy="40" r="2.2" fill={eye} className={styles.scanRight} />
        </g>
      ) : (
        <g transform={`translate(40 40) scale(${irisScale}) translate(-40 -40)`}>
          <circle
            cx="40"
            cy="40"
            r={mood === 'reminder' ? 6.5 : 5.2}
            stroke={accent}
            strokeWidth="1.5"
            fill="none"
          />
          <circle
            cx={mood === 'curious' ? 42 : 40}
            cy={mood === 'curious' ? 38.5 : 40}
            r="2.6"
            fill={eye}
          />
        </g>
      )}
    </svg>
  );
}

export function CompanionCharacter({
  concept,
  mood,
  size = 80,
  paused = false,
  label,
}: CompanionCharacterProps) {
  return (
    <span
      className={styles.character}
      data-concept={concept}
      data-mood={mood}
      data-paused={paused ? 'true' : 'false'}
      style={{ inlineSize: `${size}px`, blockSize: `${size}px` }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {concept === 'orb' && <OrbSvg mood={mood} />}
      {concept === 'bot' && <BotSvg mood={mood} />}
      {concept === 'entity' && <EntitySvg mood={mood} />}
    </span>
  );
}
