import { Camera, Download, Star, X } from 'lucide-react';
import { useState } from 'react';
import { sound } from '../game/audio';
import { BRANCH_MAP } from '../game/data';
import type { GameState } from '../game/types';

interface PhotoReviewsModalProps {
  state: GameState;
  snapshotDataUrl: string | null;
  onRetake: () => void;
  onClose: () => void;
}

export function PhotoReviewsModal({
  state,
  snapshotDataUrl,
  onRetake,
  onClose,
}: PhotoReviewsModalProps) {
  const [tab, setTab] = useState<'photo' | 'reviews'>('photo');
  const branch = BRANCH_MAP[state.activeBranch ?? 'kl'] ?? BRANCH_MAP.kl;

  const handleDownload = () => {
    if (!snapshotDataUrl) return;
    sound.playShutter();
    const a = document.createElement('a');
    a.href = snapshotDataUrl;
    a.download = `${state.shopName.toLowerCase().replace(/\s+/g, '_')}_mamak_city.png`;
    a.click();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-photo-reviews" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📸 Mamak Polaroid &amp; Reviews</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close photo and reviews">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              id="tab-polaroid"
              className={`tab-pill ${tab === 'photo' ? 'active' : ''}`}
              onClick={() => setTab('photo')}
            >
              📸 Polaroid Snapshot
            </button>
            <button
              id="tab-reviews"
              className={`tab-pill ${tab === 'reviews' ? 'active' : ''}`}
              onClick={() => setTab('reviews')}
            >
              ⭐ Mamak Reviews ({state.reviews?.length ?? 0})
            </button>
          </div>

          {tab === 'photo' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  background: '#fffdf7',
                  padding: '12px 12px 18px',
                  borderRadius: 10,
                  boxShadow: '0 10px 26px rgba(32, 18, 10, 0.28)',
                  border: '2px solid #e7d8c0',
                  width: '100%',
                }}
              >
                {snapshotDataUrl ? (
                  <img
                    src={snapshotDataUrl}
                    alt="Mamak City Polaroid Snapshot"
                    style={{
                      width: '100%',
                      borderRadius: 6,
                      display: 'block',
                      border: '1px solid #d4c0a3',
                    }}
                  />
                ) : (
                  <div style={{ padding: 40, textAlign: 'center', color: '#6c5343' }}>
                    Capturing your Mamak...
                  </div>
                )}
                <div
                  style={{
                    marginTop: 10,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 6,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16, color: '#2b1b12' }}>
                      {state.shopName} · {branch.emoji} {branch.name}
                    </div>
                    <div style={{ fontSize: 12, color: '#6c5343', fontWeight: 700 }}>
                      Lv.{state.level} · ⭐ {state.popularity.toFixed(1)}/50 ·{' '}
                      {state.hygieneGrade !== 'none' ? `DBKL GRED ${state.hygieneGrade}` : 'BUKA 24 JAM'}
                    </div>
                  </div>
                  <span className="mini-chip good">🇲🇾 MAMAK CITY</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={!snapshotDataUrl}
                  onClick={handleDownload}
                >
                  <Download size={15} /> Download Polaroid PNG
                </button>
                <button className="btn btn-ghost" onClick={onRetake}>
                  <Camera size={15} /> Retake
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(state.reviews ?? []).map((rev) => (
                <div key={rev.id} className="item-card" style={{ gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 13.5 }}>{rev.author}</strong>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 2, color: '#d97706', fontWeight: 800, fontSize: 12 }}>
                      {Array.from({ length: rev.stars }).map((_, idx) => (
                        <Star key={idx} size={12} fill="#f59e0b" color="#d97706" />
                      ))}
                      <span style={{ marginLeft: 4, color: '#78716c', fontWeight: 600 }}>{rev.timeLabel}</span>
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#4a3525' }}>“{rev.text}”</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
