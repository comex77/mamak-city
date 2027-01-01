import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sound } from '../game/audio';

interface RotiTerbangModalProps {
  customerName: string;
  onComplete: (tosses: number) => void;
  onClose: () => void;
}

export function RotiTerbangModal({ customerName, onComplete, onClose }: RotiTerbangModalProps) {
  const [pos, setPos] = useState(50);
  const [tosses, setTosses] = useState(0);
  const [status, setStatus] = useState<'playing' | 'done'>('playing');
  const [feedback, setFeedback] = useState('Tap TOSS when the dough enters the gold zone!');
  const posRef = useRef(50);
  const dirRef = useRef(1);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (status !== 'playing') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = 78 + tosses * 24;
      posRef.current += dirRef.current * speed * dt;
      if (posRef.current >= 96) {
        posRef.current = 96;
        dirRef.current = -1;
      } else if (posRef.current <= 4) {
        posRef.current = 4;
        dirRef.current = 1;
      }
      setPos(posRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, tosses]);

  const handleToss = () => {
    if (status !== 'playing') return;
    const dist = Math.abs(posRef.current - 50);
    if (dist <= 20) {
      const next = tosses + 1;
      setTosses(next);
      sound.playRotiSpin(next);
      if (next >= 5) {
        setStatus('done');
        setFeedback('🔥 5× LEGENDARY ROTI TERBANG!! VIRAL SHOW!');
        timerRef.current = window.setTimeout(() => onComplete(5), 700);
      } else {
        setFeedback(`✨ ${next}× SPIN! Higher!! (+RM ${next * 24})`);
      }
    } else {
      setStatus('done');
      setFeedback(tosses > 0 ? `😅 Caught it at ${tosses}×! Nice show!` : '😅 Dough slipped! Good try!');
      timerRef.current = window.setTimeout(() => onComplete(Math.max(1, tosses)), 700);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => status === 'playing' && onClose()}>
      <div
        className="modal-panel"
        id="modal-roti-terbang"
        style={{ maxWidth: 440, textAlign: 'center' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>🥞 Roti Canai Terbang Show!</h2>
          <button
            className="modal-close"
            onClick={() => status === 'playing' && onClose()}
            disabled={status !== 'playing'}
            aria-label="Close roti show"
          >
            <X size={18} />
          </button>
        </div>
        <div className="modal-body" style={{ alignItems: 'center', gap: 14 }}>
          <div style={{ fontSize: 13, color: '#6c5343', fontWeight: 600 }}>
            <strong>{customerName}</strong> wants a live flying roti show! Hit the gold zone up to{' '}
            <strong>5×</strong> for up to <strong>+RM 120</strong>!
          </div>

          <div
            style={{
              fontSize: 48,
              transform: `translateY(${-tosses * 7}px) rotate(${pos * 5}deg)`,
              transition: 'transform 0.12s ease-out',
            }}
          >
            🥞
          </div>

          <div style={{ fontWeight: 800, color: '#9e5a10', fontSize: 15 }}>{feedback}</div>

          {/* Timing bar */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: 26,
              borderRadius: 13,
              background: '#2c1e16',
              border: '2px solid #78350f',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: '30%',
                width: '40%',
                top: 0,
                bottom: 0,
                background: 'rgba(250, 204, 21, 0.35)',
                borderLeft: '2px solid #facc15',
                borderRight: '2px solid #facc15',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `calc(${pos}% - 10px)`,
                top: 2,
                width: 20,
                height: 18,
                borderRadius: 9,
                background: '#fbbf24',
                boxShadow: '0 0 10px #f59e0b',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, width: '100%' }}>
            <button
              id="btn-roti-toss"
              className="btn btn-warm"
              style={{ flex: 2, fontSize: 16 }}
              disabled={status !== 'playing'}
              onClick={handleToss}
            >
              🥞 TOSS HIGHER! ({tosses}/5)
            </button>
            {tosses > 0 && status === 'playing' && (
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  if (timerRef.current !== null) {
                    window.clearTimeout(timerRef.current);
                    timerRef.current = null;
                  }
                  setStatus('done');
                  onComplete(tosses);
                }}
              >
                Cash Out
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
