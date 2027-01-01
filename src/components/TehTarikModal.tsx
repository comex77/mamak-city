import { useEffect, useRef, useState } from 'react';

interface TehTarikModalProps {
  onComplete: (quality: 'perfect' | 'good' | 'normal') => void;
}

export function TehTarikModal({ onComplete }: TehTarikModalProps) {
  const [pos, setPos] = useState(50);
  const [result, setResult] = useState<'perfect' | 'good' | 'normal' | null>(null);
  const posRef = useRef(10);
  const dirRef = useRef(1);
  const lockedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!lockedRef.current) {
        posRef.current += dirRef.current * dt * 135;
        if (posRef.current >= 98) {
          posRef.current = 98;
          dirRef.current = -1;
        } else if (posRef.current <= 2) {
          posRef.current = 2;
          dirRef.current = 1;
        }
        setPos(posRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handlePull = () => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    const p = posRef.current;
    const dist = Math.abs(p - 50);
    const quality: 'perfect' | 'good' | 'normal' =
      dist <= 8 ? 'perfect' : dist <= 22 ? 'good' : 'normal';
    setResult(quality);
    timerRef.current = window.setTimeout(() => onCompleteRef.current(quality), 650);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handlePull();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const foamHeight = result === 'perfect' ? 92 : result === 'good' ? 68 : 42;

  return (
    <div className="modal-backdrop">
      <div className="modal-panel" id="modal-teh-tarik" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h2>🧋 Teh Tarik Pull Challenge!</h2>
        </div>
        <div className="modal-body" style={{ textAlign: 'center', gap: 14 }}>
          <div style={{ fontSize: 13, color: '#6c5343', fontWeight: 600 }}>
            Tap <strong>TARIK!</strong> when the needle hits the gold sweet spot for{' '}
            <strong>3× RM Super Fever!</strong>
          </div>

          {/* Animated Teh Tarik Pour Stage */}
          <div className="tarik-stage">
            <div className="tarik-mug-top">🫖</div>
            <div
              className="tarik-stream"
              style={{
                height: result ? `${foamHeight}px` : `${28 + Math.sin(pos * 0.12) * 14}px`,
              }}
            />
            <div className="tarik-mug-bottom">🧋</div>
          </div>

          {/* Sweet Spot Meter */}
          <div className="tarik-meter">
            <div className="tarik-zone-good" />
            <div className="tarik-zone-perfect" />
            <div className="tarik-needle" style={{ left: `${pos}%` }} />
          </div>

          <div className="stat-row" style={{ justifyContent: 'center' }}>
            <span className="mini-chip">Normal: 2× RM</span>
            <span className="mini-chip good">Green: 2.5× RM</span>
            <span className="mini-chip" style={{ background: '#fde047', color: '#451a03' }}>
              ⭐ Gold: 3× RM!
            </span>
          </div>

          {result ? (
            <div className="tarik-result-banner">
              {result === 'perfect'
                ? '🔥 TARIK TINGGI!! 3× RM FEVER!'
                : result === 'good'
                ? '✨ TARIK MANTAP! 2.5× RM!'
                : '🧋 TEH TARIK FEVER! 2× RM!'}
            </div>
          ) : (
            <button
              id="btn-pull-teh"
              className="btn btn-warm start-launch-btn"
              onClick={handlePull}
            >
              🧋 TARIK SEKARANG! (TAP / SPACE)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
