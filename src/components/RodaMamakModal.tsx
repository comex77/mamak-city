import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sound } from '../game/audio';
import { RODA_PRIZES } from '../game/data';
import { getLocalDateKey } from '../game/simulation';
import type { GameState } from '../game/types';

interface RodaMamakModalProps {
  state: GameState;
  onClaimPrize: (prizeId: string) => void;
  onClose: () => void;
}

export function RodaMamakModal({ state, onClaimPrize, onClose }: RodaMamakModalProps) {
  const today = getLocalDateKey();
  const alreadySpunToday = state.lastSpinDate === today;
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [resultText, setResultText] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSpin = () => {
    if (spinning || alreadySpunToday) return;
    setSpinning(true);
    sound.playOrderPop();
    const idx = Math.floor(Math.random() * RODA_PRIZES.length);
    const segAngle = 360 / RODA_PRIZES.length;
    const targetDeg = 360 * 5 + (360 - idx * segAngle - segAngle / 2);
    setRotation(targetDeg);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const prize = RODA_PRIZES[idx];
      setSpinning(false);
      setResultText(`${prize.emoji} ${prize.label}`);
      onClaimPrize(prize.id);
    }, 2400);
  };

  return (
    <div className="modal-backdrop" onClick={() => !spinning && onClose()}>
      <div className="modal-panel" id="modal-roda" style={{ maxWidth: 460, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🎡 Roda Mamak — Daily Lucky Spin</h2>
          <button className="modal-close" onClick={() => !spinning && onClose()} disabled={spinning} aria-label="Close roda">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ alignItems: 'center', gap: 14 }}>
          {/* 7-Day Login Streak */}
          <div style={{ display: 'flex', gap: 5, justifyContent: 'center', flexWrap: 'wrap' }}>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => {
              const done = d <= (state.dailyStreak ?? 1);
              return (
                <span
                  key={d}
                  className={`mini-chip ${done ? 'good' : ''}`}
                  style={{ opacity: done ? 1 : 0.55 }}
                >
                  {done ? '✅' : '○'} Day {d}
                </span>
              );
            })}
          </div>

          {/* Spinning Wheel */}
          <div style={{ position: 'relative', width: 220, height: 220 }}>
            <div
              style={{
                position: 'absolute',
                top: -10,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 5,
                fontSize: 22,
              }}
            >
              🔻
            </div>
            <div
              style={{
                width: 220,
                height: 220,
                borderRadius: '50%',
                border: '6px solid #facc15',
                boxShadow: '0 10px 26px rgba(0,0,0,0.35)',
                background: `conic-gradient(${RODA_PRIZES.map(
                  (p, i) =>
                    `${p.color} ${(i * 100) / RODA_PRIZES.length}% ${((i + 1) * 100) / RODA_PRIZES.length}%`
                ).join(', ')})`,
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 2.35s cubic-bezier(0.15, 0.85, 0.25, 1)' : 'none',
                position: 'relative',
              }}
            >
              {RODA_PRIZES.map((p, i) => {
                const ang = i * (360 / RODA_PRIZES.length) + 30;
                return (
                  <div
                    key={p.id}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: `translate(-50%, -50%) rotate(${ang}deg) translateY(-68px)`,
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: 11,
                      textShadow: '0 1px 3px rgba(0,0,0,0.65)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.emoji} {p.label}
                  </div>
                );
              })}
            </div>
          </div>

          {resultText && (
            <div style={{ fontWeight: 800, fontSize: 17, color: '#15803d' }}>
              🎉 Tahniah! You won {resultText}!
            </div>
          )}

          <button
            id="btn-spin-wheel"
            className="btn btn-warm"
            style={{ width: '100%', fontSize: 16 }}
            disabled={spinning || alreadySpunToday}
            onClick={handleSpin}
          >
            {spinning
              ? '🎡 Spinning...'
              : alreadySpunToday
                ? '✅ Daily Spin Claimed — Come Back Tomorrow!'
                : '🎡 SPIN FREE DAILY RODA!'}
          </button>
        </div>
      </div>
    </div>
  );
}
