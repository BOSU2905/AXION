import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useAxionStore } from '../../stores/useAxionStore';
import styles from './AmbientParticles.module.css';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseVx: number;
  baseVy: number;
  radius: number;
  alphaFactor: number;
  phase: number;
  isSage: boolean;
}

function createParticles(count: number, width: number, height: number): Particle[] {
  const result: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const mag = 0.08 + Math.random() * 0.22;
    const vx = Math.cos(angle) * mag;
    const vy = Math.sin(angle) * mag;
    result.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx,
      vy,
      baseVx: vx,
      baseVy: vy,
      radius: 0.95 + Math.random() * 0.95,
      alphaFactor: 0.45 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      isSage: i % 4 === 0,
    });
  }
  return result;
}

export function AmbientParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesConfig = useAxionStore((s) => s.particles);
  const prefersReducedMotion = useReducedMotion();

  const configRef = useRef(particlesConfig);
  configRef.current = particlesConfig;

  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  const nodesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Reconcile particle count cleanly on resize or count change
      const targetCount = configRef.current.count;
      if (nodesRef.current.length === 0) {
        nodesRef.current = createParticles(targetCount, width, height);
      } else {
        for (const p of nodesRef.current) {
          if (p.x > width) p.x = Math.random() * width;
          if (p.y > height) p.y = Math.random() * height;
        }
      }
    };

    resize();

    const syncCount = () => {
      const target = configRef.current.count;
      const current = nodesRef.current;
      if (current.length < target) {
        nodesRef.current = [
          ...current,
          ...createParticles(target - current.length, width, height),
        ];
      } else if (current.length > target) {
        nodesRef.current = current.slice(0, target);
      }
    };

    syncCount();

    const drawFrame = (timeMs: number, stepMotion: boolean) => {
      const cfg = configRef.current;
      ctx.clearRect(0, 0, width, height);

      const nodes = nodesRef.current;
      const ptr = pointerRef.current;
      const radiusSq = cfg.interactionRadius * cfg.interactionRadius;
      const speedMult = cfg.speed;
      const timeSec = timeMs * 0.00025;

      if (stepMotion) {
        for (let i = 0; i < nodes.length; i++) {
          const p = nodes[i];

          // Gentle organic drift modulation
          const driftX = p.baseVx + Math.sin(timeSec + p.phase) * 0.05;
          const driftY = p.baseVy + Math.cos(timeSec * 0.85 + p.phase) * 0.05;

          // Subtle damped pointer interaction
          if (ptr.active) {
            const dx = p.x - ptr.x;
            const dy = p.y - ptr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 1 && distSq < radiusSq) {
              const dist = Math.sqrt(distSq);
              const influence = (1 - dist / cfg.interactionRadius) * 0.14;
              p.vx += (dx / dist) * influence * 0.35;
              p.vy += (dy / dist) * influence * 0.35;
            }
          }

          // Relax back toward organic base velocity
          p.vx += (driftX - p.vx) * 0.04;
          p.vy += (driftY - p.vy) * 0.04;

          p.x += p.vx * speedMult * 1.4;
          p.y += p.vy * speedMult * 1.4;

          // Wrap seamlessly across edges
          const pad = 12;
          if (p.x < -pad) p.x = width + pad;
          else if (p.x > width + pad) p.x = -pad;
          if (p.y < -pad) p.y = height + pad;
          else if (p.y > height + pad) p.y = -pad;
        }
      }

      // Very restrained, sparse hairline connections (max 2 per node)
      if (cfg.showConnections) {
        const maxLinkDist = 112;
        const maxLinkDistSq = maxLinkDist * maxLinkDist;
        ctx.lineWidth = 0.65;

        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          let links = 0;
          for (let j = i + 1; j < nodes.length && links < 2; j++) {
            const b = nodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < maxLinkDistSq) {
              const dist = Math.sqrt(dSq);
              const alpha = (1 - dist / maxLinkDist) * cfg.opacity * 0.28;
              if (alpha > 0.008) {
                ctx.strokeStyle =
                  a.isSage || b.isSage
                    ? `rgba(163, 177, 138, ${alpha.toFixed(3)})`
                    : `rgba(240, 239, 233, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
                links++;
              }
            }
          }
        }
      }

      // Render crisp small dot particles
      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];
        const alpha = Math.min(0.65, cfg.opacity * p.alphaFactor);
        ctx.fillStyle = p.isSage
          ? `rgba(163, 177, 138, ${alpha.toFixed(3)})`
          : `rgba(240, 239, 233, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    const shouldAnimate = particlesConfig.enabled && !prefersReducedMotion;
    let rafId: number | null = null;

    if (!shouldAnimate) {
      // Static calm constellation: zero background CPU loop
      drawFrame(0, false);
    } else {
      const loop = (now: number) => {
        if (document.visibilityState === 'visible') {
          drawFrame(now, true);
        }
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [
    particlesConfig.enabled,
    particlesConfig.count,
    particlesConfig.opacity,
    particlesConfig.speed,
    particlesConfig.interactionRadius,
    particlesConfig.showConnections,
    prefersReducedMotion,
  ]);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}
