import { X } from 'lucide-react';
import { useState } from 'react';
import {
  CATEGORY_LABELS,
  DISHES,
  DISH_MAP,
  INGREDIENTS,
  getDishPrice,
  getDishUpgradeCost,
  getDishXp,
} from '../game/data';
import type { DishCategory, GameState, IngredientId } from '../game/types';

interface MenuModalProps {
  state: GameState;
  onClose: () => void;
  onSelectDish: (category: DishCategory, dishId: string) => void;
  onUnlockDish: (dishId: string) => void;
  onUpgradeDish: (dishId: string) => void;
  onSetCombo: (foodId: string, drinkId: string) => void;
}

const CATEGORIES: DishCategory[] = ['starter', 'main', 'dessert', 'drink'];

export function MenuModal({
  state,
  onClose,
  onSelectDish,
  onUnlockDish,
  onUpgradeDish,
  onSetCombo,
}: MenuModalProps) {
  const [selectedCat, setSelectedCat] = useState<DishCategory>('main');

  const categoryDishes = DISHES.filter((d) => d.category === selectedCat);
  const activeFoods = [state.activeMenu.starter, state.activeMenu.main, state.activeMenu.dessert]
    .map((id) => DISH_MAP[id])
    .filter(Boolean);
  const activeDrink = DISH_MAP[state.activeMenu.drink];
  const comboFood = DISH_MAP[state.signatureCombo.foodId] ?? activeFoods[1] ?? activeFoods[0];
  const comboDrink = DISH_MAP[state.signatureCombo.drinkId] ?? activeDrink;
  const comboPrice = Math.round(
    (getDishPrice(comboFood.id, state.dishLevels[comboFood.id] ?? 1) +
      getDishPrice(comboDrink.id, state.dishLevels[comboDrink.id] ?? 1)) *
      1.35
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-menu" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🍛 Malaysian Menu &amp; Recipes</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Classic 4-Slot Active Menu */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#6c5343', marginBottom: 6 }}>
              ACTIVE 4-SLOT MENU (Click a slot to customize!)
            </div>
            <div className="active-menu-strip">
              {CATEGORIES.map((cat) => {
                const activeId = state.activeMenu[cat];
                const dish = DISH_MAP[activeId];
                const lv = state.dishLevels[activeId] ?? 1;
                return (
                  <button
                    key={cat}
                    className={`slot-card ${selectedCat === cat ? 'active-slot' : ''}`}
                    onClick={() => setSelectedCat(cat)}
                  >
                    <div className="slot-card-cat">{CATEGORY_LABELS[cat].title}</div>
                    <div className="slot-card-emoji">{dish?.emoji}</div>
                    <div className="slot-card-name">{dish?.name}</div>
                    <div className="slot-card-meta">
                      Lv.{lv} · RM {getDishPrice(activeId, lv)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Signature Set Jimat Combo Picker */}
          <div className="combo-banner-box" id="combo-picker">
            <div>
              <div className="item-name">
                🍱 Signature Set Jimat Combo (+35% Bill · RM {comboPrice})
              </div>
              <div className="item-desc">
                34% of customers order{' '}
                <strong>
                  {comboFood.emoji} {comboFood.name} + {comboDrink.emoji} {comboDrink.name}
                </strong>{' '}
                together!
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {activeFoods.map((f) => (
                <button
                  key={f.id}
                  className={`btn btn-sm ${
                    state.signatureCombo.foodId === f.id ? 'btn-warm' : 'btn-ghost'
                  }`}
                  onClick={() => onSetCombo(f.id, activeDrink.id)}
                >
                  {f.emoji} {f.name.split(' ')[0]} + {activeDrink.emoji}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>
              {CATEGORY_LABELS[selectedCat].emoji} {CATEGORY_LABELS[selectedCat].title} (
              {CATEGORY_LABELS[selectedCat].sub})
            </h3>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#9e5a10' }}>
              Your Balance: RM {state.rm.toLocaleString()}
            </span>
          </div>

          <div className="card-grid-2">
            {categoryDishes.map((dish) => {
              const unlocked = state.unlockedDishes.includes(dish.id);
              const isActive = state.activeMenu[dish.category] === dish.id;
              const lv = state.dishLevels[dish.id] ?? 1;
              const isMax = lv >= 10;
              const price = getDishPrice(dish.id, lv);
              const nextPrice = getDishPrice(dish.id, lv + 1);
              const xp = getDishXp(dish.id, lv);
              const upgrade = getDishUpgradeCost(dish.id, lv);

              const hasAllIngredients = Object.entries(upgrade.ingredients).every(
                ([ingId, qty]) => (state.ingredients[ingId as IngredientId] ?? 0) >= (qty ?? 0)
              );
              const canUpgrade = unlocked && !isMax && state.rm >= upgrade.rm && hasAllIngredients;
              const canUnlock =
                !unlocked && state.level >= dish.unlockLevel && state.rm >= dish.unlockCost;

              return (
                <div key={dish.id} className={`item-card ${isActive ? 'featured' : ''}`}>
                  <div className="item-card-head">
                    <div className="item-title-row">
                      <div className="item-emoji-box">{dish.emoji}</div>
                      <div>
                        <div className="item-name">{dish.name}</div>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1f6f5f' }}>
                          {unlocked ? `Level ${lv}/10 · RM ${price} · +${xp} XP` : `Unlocks at Shop Lv.${dish.unlockLevel}`}
                        </div>
                      </div>
                    </div>
                    {isActive && <span className="pop-tag">Serving Now</span>}
                  </div>

                  <div className="item-desc">{dish.flavorText}</div>

                  {unlocked ? (
                    <>
                      {!isMax ? (
                        <div className="stat-row">
                          <span className="mini-chip">Next: RM {nextPrice}</span>
                          {Object.entries(upgrade.ingredients).map(([ingId, qty]) => {
                            const ing = INGREDIENTS[ingId as IngredientId];
                            const owned = state.ingredients[ingId as IngredientId] ?? 0;
                            const enough = owned >= (qty ?? 0);
                            return (
                              <span
                                key={ingId}
                                className={`mini-chip ${enough ? 'good' : 'missing'}`}
                                title={ing.name}
                              >
                                {ing.emoji} {owned}/{qty}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="mini-chip good">⭐ MAX LEVEL MASTERED!</span>
                      )}

                      <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                        {!isActive && (
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => onSelectDish(dish.category, dish.id)}
                          >
                            Put on Menu
                          </button>
                        )}
                        {!isMax && (
                          <button
                            className="btn btn-warm btn-sm"
                            style={{ flex: 1 }}
                            disabled={!canUpgrade}
                            onClick={() => onUpgradeDish(dish.id)}
                          >
                            Upgrade · RM {upgrade.rm}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={!canUnlock}
                      onClick={() => onUnlockDish(dish.id)}
                    >
                      {state.level < dish.unlockLevel
                        ? `Requires Shop Lv.${dish.unlockLevel}`
                        : `Unlock Recipe · RM ${dish.unlockCost}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
