import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sound } from '../game/audio';
import { KUAH_CURRIES } from '../game/data';

interface KuahBanjirModalProps {
  customerName: string;
  targetCurries: string[];
  onComplete: (matched: number) => void;
  onClose: () => void;
}

export function KuahBanjirModal({
  customerName,
  targetCurries,
  onComplete,
  onClose,
}: KuahBanjirModalProps) {
  const [picked, setPicked] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handlePick = (id: string) => {
    if (done || picked.includes(id)) return;
    sound.playSplash();
    const next = [...picked, id];
    setPicked(next);
    if (next.length >= 3) {
      setDone(true);
      const matched = next.filter((c) => targetCurries.includes(c)).length;
      timerRef.current = window.setTimeout(() => onComplete(matched), 550);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !done && onClose()}>
      <div
        className="modal-panel"
        id="modal-kuah-banjir"
        style={{ maxWidth: 460, textAlign: 'center' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>🍛 Nasi Kandar Kuah Banjir!</h2>
          <button
            className="modal-close"
            onClick={() => !done && onClose()}
            disabled={done}
            aria-label="Close kuah banjir"
          >
            <X size={18} />
          </button>
        </div>
        <div className="modal-body" style={{ alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 13.5, color: '#4a3525', fontWeight: 600 }}>
            <strong>{customerName}</strong> shouts: <em>“Boss, kuah campur banjir!”</em>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 6,
              flexWrap: 'wrap',
              justifyContent: 'center',
              padding: '8px 12px',
              background: '#fef3c7',
              borderRadius: 12,
              border: '2px solid #f59e0b',
              width: '100%',
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 800, color: '#92400e', width: '100%' }}>
              REQUESTED KUAH COMBO (Pick 3):
            </span>
            {targetCurries.map((cid) => {
              const c = KUAH_CURRIES.find((k) => k.id === cid);
              const isPicked = picked.includes(cid);
              return (
                <span
                  key={cid}
                  className="mini-chip"
                  style={{
                    background: isPicked ? '#16a34a' : '#fff',
                    color: isPicked ? '#fff' : '#2f1f15',
                    borderColor: isPicked ? '#15803d' : '#d97706',
                  }}
                >
                  {isPicked ? '✅ ' : ''}
                  {c?.emoji} {c?.name}
                </span>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: 8,
              width: '100%',
            }}
          >
            {KUAH_CURRIES.map((curry) => {
              const selected = picked.includes(curry.id);
              return (
                <button
                  key={curry.id}
                  id={`btn-kuah-${curry.id}`}
                  className={`btn btn-sm ${selected ? 'btn-warm' : 'btn-ghost'}`}
                  style={{
                    flexDirection: 'column',
                    padding: '10px 8px',
                    borderColor: selected ? curry.color : undefined,
                  }}
                  disabled={done || selected}
                  onClick={() => handlePick(curry.id)}
                >
                  <span style={{ fontSize: 22 }}>{curry.emoji}</span>
                  <span>{curry.name}</span>
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 12, color: '#6c5343', fontWeight: 700 }}>
            Ladled: {picked.length} / 3 · Perfect 3/3 = +RM 95 &amp; +25% Fever!
          </div>
        </div>
      </div>
    </div>
  );
}
