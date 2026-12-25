import { X } from 'lucide-react';
import { INGREDIENT_LIST } from '../game/data';
import type { GameState, IngredientId } from '../game/types';

interface PasarModalProps {
  state: GameState;
  onClose: () => void;
  onBuyIngredient: (id: IngredientId) => void;
  onBuyMysteryBundle: () => void;
}

export function PasarModal({
  state,
  onClose,
  onBuyIngredient,
  onBuyMysteryBundle,
}: PasarModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-pasar" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🥥 Pasar Pagi (Malaysian Ingredients)</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close pasar">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div
            className="item-card featured"
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
          >
            <div>
              <div className="item-name">🧺 Beg Pasar Misteri (4 Random Ingredients!)</div>
              <div className="item-desc">
                Fresh morning bargain from the local pasar! Great discount for leveling up dishes.
              </div>
            </div>
            <button
              className="btn btn-warm"
              disabled={state.rm < 55}
              onClick={onBuyMysteryBundle}
            >
              Buy Bundle · RM 55
            </button>
          </div>

          <div className="card-grid-2">
            {INGREDIENT_LIST.map((ing) => {
              const owned = state.ingredients[ing.id] ?? 0;
              return (
                <div key={ing.id} className="item-card">
                  <div className="item-card-head">
                    <div className="item-title-row">
                      <div className="item-emoji-box">{ing.emoji}</div>
                      <div>
                        <div className="item-name">{ing.name}</div>
                        <div className="item-desc">{ing.malaySub}</div>
                      </div>
                    </div>
                    <span className="mini-chip good">In Pantry: {owned}</span>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={state.rm < ing.buyPrice}
                    onClick={() => onBuyIngredient(ing.id)}
                  >
                    Buy +1 · RM {ing.buyPrice}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
